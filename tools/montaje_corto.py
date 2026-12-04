"""Short reel 'Protectores del suelo argentino': speed-adjusted scenes + voz2 + base2 + jingle."""
import json, subprocess, sys

ROOT = sys.argv[1]                      # repo root
WORK = sys.argv[2]                      # scratch dir
M = f"{ROOT}/montaje"
OUT = f"{ROOT}/reel-protectores-corto.mp4"

# file, in, out (source seconds), speed  -> duration = (out-in)/speed
SCENES = [
    (f"{M}/escena1.mp4",         0.0,  6.0,  1.0),
    (f"{M}/escena2.mp4",         0.0,  8.0,  4 / 3),
    (f"{ROOT}/escena3-final.mp4", 0.0,  7.0,  1.0),
    (f"{M}/escena4.mp4",         0.0,  5.0,  1.25),
    (f"{ROOT}/escena5-final.mp4", 0.0, 11.7,  1.5),
    (f"{ROOT}/escena6-final.mp4", 0.0,  7.5,  1.5),
    (f"{ROOT}/escena7-final.mp4", 0.0, 10.5,  1.5),
    (f"{M}/escena8.mp4",         0.3, 13.8,  1.5),
    (f"{ROOT}/escena9-v2.mp4",   0.0, 17.85, 1.0),
]
dur = [round((b - a) / s, 4) for _, a, b, s in SCENES]
starts, t = [], 0.0
for d in dur:
    starts.append(round(t, 4)); t += d
TOTAL = round(t, 4)

# voz2 speech spans (silencedetect -45 dB): leading/trailing silence removed, internal pauses kept
V = [(0.000, 5.515), (0.053, 3.704), (0.000, 4.581), (0.000, 3.007), (0.000, 4.265),
     (0.000, 3.703), (0.071, 4.067), (0.196, 5.393), (0.067, 6.885)]
LEAD, PRE, POST = 0.25, 0.02, 0.10
voice = []
for i, (a, b) in enumerate(V):
    ca = max(0.0, a - PRE)
    voice.append(dict(n=i + 1, file=f"{M}/voz2/v{i+1}.mp3", cut_a=ca, cut_b=b + POST,
                      place=starts[i] + LEAD - (a - ca), on=starts[i] + LEAD, off=starts[i] + LEAD + (b - a)))

J_IN = starts[8] + 7.15            # jingle entry inside escena9-v2 (after v9)
J_LEN, J_FADE = 9.2, 0.4           # end of 2nd verse (whisper + beat grid), 0.4 s fade
J_OUT = J_IN + J_LEN

def run(cmd):
    print("+", " ".join(cmd[:4]), "...", flush=True)
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(r.stderr[-3000:]); sys.exit(1)
    return r.stderr

def atempo(s):
    return f"atempo={s:.6f}" if abs(s - 1) > 1e-6 else "anull"

# ---- video + scene sfx ----
ins, fc, cat = [], [], ""
for i, ((f, a, b, s), d) in enumerate(zip(SCENES, dur)):
    ins += ["-i", f]
    fc.append(f"[{i}:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{s:.6f},scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,"
              f"setsar=1,fps=24,format=yuv420p,tpad=stop_mode=clone:stop_duration=1,trim=duration={d}[v{i}]")
    fc.append(f"[{i}:a]atrim={a}:{b},asetpts=PTS-STARTPTS,{atempo(s)},aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur={d},atrim=duration={d}[a{i}]")
    cat += f"[v{i}][a{i}]"
fc.append(f"{cat}concat=n={len(SCENES)}:v=1:a=1[v][a]")
run(["ffmpeg", "-y", "-hide_banner", *ins, "-filter_complex", ";".join(fc),
     "-map", "[v]", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-r", "24", "-an", f"{WORK}/c_video.mp4",
     "-map", "[a]", "-c:a", "pcm_s24le", f"{WORK}/c_sfx.wav"])

# ---- mix ----
ins = ["-i", f"{WORK}/c_sfx.wav", "-i", f"{M}/base2.mp3", "-i", f"{M}/jingle.mp3"]
fc = [f"[0:a]volume=-8dB,apad=whole_dur={TOTAL}[sfx]"]
vl = []
for k, v in enumerate(voice):
    ins += ["-i", v["file"]]
    ms = int(round(v["place"] * 1000)); L = v["cut_b"] - v["cut_a"]
    fc.append(f"[{k+3}:a]atrim={v['cut_a']:.3f}:{v['cut_b']:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st={L-0.05:.3f}:d=0.05,"
              f"aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[vo{k}]")
    vl.append(f"[vo{k}]")
fc.append(f"{''.join(vl)}amix=inputs={len(vl)}:normalize=0,apad=whole_dur={TOTAL}[voice]")
duck = "0"
for v in voice:
    duck = f"max({duck},clip((t-{v['on']-0.2:.3f})/0.2,0,1)*clip(({v['off']+0.3:.3f}-t)/0.3,0,1))"
m_end = J_IN                         # music fades out over the second before the jingle and does not return
fc.append(f"[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{m_end:.3f},volume='pow(10,(-18-5*{duck})/20)':eval=frame,"
          f"afade=t=in:d=1,afade=t=out:st={m_end-1:.3f}:d=1,apad=whole_dur={TOTAL}[mus]")
jms = int(round(J_IN * 1000))
fc.append(f"[2:a]atrim=0:{J_LEN},asetpts=PTS-STARTPTS,afade=t=out:st={J_LEN-J_FADE}:d={J_FADE},aresample=48000,aformat=channel_layouts=stereo,"
          f"volume=-3dB,adelay={jms}|{jms},apad=whole_dur={TOTAL}[jin]")
fc.append(f"[voice][sfx][mus][jin]amix=inputs=4:normalize=0,atrim=0:{TOTAL}[mix]")
run(["ffmpeg", "-y", "-hide_banner", *ins, "-filter_complex", ";".join(fc), "-map", "[mix]", "-c:a", "pcm_s24le", "-ar", "48000", f"{WORK}/c_mix_raw.wav"])
err = run(["ffmpeg", "-hide_banner", "-i", f"{WORK}/c_mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"])
me = json.loads(err[err.rindex("{"):err.rindex("}") + 1])
ln = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={me['input_i']}:measured_TP={me['input_tp']}:measured_LRA={me['input_lra']}:"
      f"measured_thresh={me['input_thresh']}:offset={me['target_offset']}:linear=true,aresample=48000")
run(["ffmpeg", "-y", "-hide_banner", "-i", f"{WORK}/c_mix_raw.wav", "-af", ln, "-c:a", "pcm_s24le", f"{WORK}/c_mix.wav"])
run(["ffmpeg", "-y", "-hide_banner", "-i", f"{WORK}/c_video.mp4", "-i", f"{WORK}/c_mix.wav", "-map", "0:v", "-map", "1:a",
     "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest", OUT])
info = dict(starts=starts, durations=dur, total=TOTAL, voice=[{k: round(v[k], 3) if isinstance(v[k], float) else v[k] for k in ("n", "on", "off")} for v in voice],
            jingle=[round(J_IN, 3), round(J_OUT, 3)], music_fade=[round(m_end - 1, 3), round(m_end, 3)])
json.dump(info, open(f"{WORK}/corto.json", "w"), indent=1)
print(json.dumps(info))
