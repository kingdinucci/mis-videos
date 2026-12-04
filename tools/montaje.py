"""Build the reel montage: video concat + voice placement + mix, with ffmpeg."""
import json, subprocess, sys, os

ROOT = sys.argv[1]                      # /home/user/mis-videos
M = f"{ROOT}/montaje"
WORK = sys.argv[2]                      # scratch dir
STEP = sys.argv[3] if len(sys.argv) > 3 else "all"

SCENES = [  # file, duration, tpad
    (f"{M}/escena1.mp4", 6.0, 0.5),
    (f"{M}/escena2.mp4", 8.0, 0.0),
    (f"{ROOT}/escena3-final.mp4", 8.0, 0.0),
    (f"{M}/escena4.mp4", 5.0, 0.0),
    (f"{ROOT}/escena5-final.mp4", 13.0, 0.0),
    (f"{ROOT}/escena6-final.mp4", 8.0, 0.0),
    (f"{ROOT}/escena7-final.mp4", 12.0, 0.0),
    (f"{M}/escena8.mp4", 15.0, 0.0),
    (f"{ROOT}/escena9-final.mp4", 14.0, 0.5),
]
starts, t = [], 0.0
for _, d, p in SCENES:
    starts.append(round(t, 3)); t += d + p
TOTAL = round(t, 3)

# voice blocks: (scene index, file, speech_start, speech_end) measured with silencedetect (-45 dB) + whisper
VP = f"{M}/voz_principal.mp3"
BLOCKS = [
    (0, VP, 0.000, 6.104), (1, VP, 6.423, 14.074), (2, VP, 14.437, 20.432),
    (3, VP, 20.824, 23.429), (4, VP, 23.714, 27.970),
    (5, f"{M}/voz_escena6.mp3", 0.000, 4.037), (6, f"{M}/voz_escena7.mp3", 0.000, 6.596),
    (7, VP, 28.317, 38.554), (8, VP, 38.996, 53.142),
]
PRE, POST, LEAD = 0.03, 0.12, 0.3
voice = []
for si, f, a, b in BLOCKS:
    cut_a = max(0.0, a - PRE)
    at = starts[si] + LEAD - (a - cut_a)          # speech starts exactly LEAD after scene start
    voice.append(dict(scene=si + 1, file=f, cut_a=round(cut_a, 3), cut_b=round(b + POST, 3),
                      place=round(at, 3), speech_on=round(starts[si] + LEAD, 3),
                      speech_off=round(starts[si] + LEAD + (b - a), 3)))

def run(cmd):
    print("+", " ".join(cmd[:6]), "...", flush=True)
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(r.stderr[-3000:]); sys.exit(1)
    return r.stderr

if STEP in ("video", "all"):
    ins, fc, cat = [], [], ""
    for i, (f, d, p) in enumerate(SCENES):
        ins += ["-i", f]
        vp = f",tpad=stop_mode=clone:stop_duration={p}" if p else ""
        fc.append(f"[{i}:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24,format=yuv420p,trim=duration={d},setpts=PTS-STARTPTS{vp},trim=duration={d+p}[v{i}]")
        fc.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=duration={d},asetpts=PTS-STARTPTS,apad=whole_dur={d+p}[a{i}]")
        cat += f"[v{i}][a{i}]"
    fc.append(f"{cat}concat=n={len(SCENES)}:v=1:a=1[v][a]")
    run(["ffmpeg", "-y", "-hide_banner", *ins, "-filter_complex", ";".join(fc), "-map", "[v]", "-c:v", "libx264", "-preset", "slow",
         "-crf", "17", "-pix_fmt", "yuv420p", "-r", "24", "-an", f"{WORK}/video.mp4", "-map", "[a]", "-c:a", "pcm_s24le", f"{WORK}/sfx.wav"])

def mix_graph():
    ins = ["-i", f"{WORK}/sfx.wav", "-i", f"{M}/base2.mp3"]
    fc = [f"[0:a]volume=-6dB,apad=whole_dur={TOTAL}[sfx]"]
    vl = []
    for k, v in enumerate(voice):
        ins += ["-i", v["file"]]
        ms = int(round(v["place"] * 1000))
        fc.append(f"[{k+2}:a]atrim={v['cut_a']}:{v['cut_b']},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={v['cut_b']-v['cut_a']-0.06:.3f}:d=0.06,"
                  f"aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[vo{k}]")
        vl.append(f"[vo{k}]")
    fc.append(f"{''.join(vl)}amix=inputs={len(vl)}:normalize=0,apad=whole_dur={TOTAL}[voice]")
    # music: -18 dB, ducked to -22 dB while the voice speaks (ramps 0.2 s in / 0.3 s out)
    duck = "0"
    for v in voice:
        a, b = v["speech_on"], v["speech_off"]
        duck = f"max({duck},clip((t-{a-0.2:.3f})/0.2,0,1)*clip(({b+0.3:.3f}-t)/0.3,0,1))"
    mdur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{M}/base2.mp3"]))
    fend = min(mdur, TOTAL)
    fc.append(f"[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{fend:.3f},"
              f"volume='pow(10,(-18-4*{duck})/20)':eval=frame,afade=t=in:d=1,afade=t=out:st={fend-2:.3f}:d=2,apad=whole_dur={TOTAL}[mus]")
    fc.append(f"[voice][sfx][mus]amix=inputs=3:normalize=0,atrim=0:{TOTAL}[mix]")
    return ins, fc, mdur

if STEP in ("mix", "all"):
    ins, fc, mdur = mix_graph()
    run(["ffmpeg", "-y", "-hide_banner", *ins, "-filter_complex", ";".join(fc), "-map", "[mix]", "-c:a", "pcm_s24le", "-ar", "48000", f"{WORK}/mix_raw.wav"])
    err = run(["ffmpeg", "-hide_banner", "-i", f"{WORK}/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"])
    meas = json.loads(err[err.rindex("{"):err.rindex("}") + 1])
    ln = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}:measured_LRA={meas['input_lra']}:"
          f"measured_thresh={meas['input_thresh']}:offset={meas['target_offset']}:linear=true")
    run(["ffmpeg", "-y", "-hide_banner", "-i", f"{WORK}/mix_raw.wav", "-af", ln + ",aresample=48000", "-c:a", "pcm_s24le", f"{WORK}/mix.wav"])
    run(["ffmpeg", "-y", "-hide_banner", "-i", f"{WORK}/video.mp4", "-i", f"{WORK}/mix.wav", "-map", "0:v", "-map", "1:a",
         "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", "-shortest", f"{ROOT}/reel-protectores-final.mp4"])
    json.dump(dict(starts=starts, total=TOTAL, voice=voice, music_dur=mdur, loudnorm_in=meas), open(f"{WORK}/montaje.json", "w"), indent=1)
    print(json.dumps(dict(starts=starts, total=TOTAL, voice=voice, music_dur=mdur), indent=1))
