// Anima's effects: window.fx, pure functions of t (seconds). Load after motion.js, call them
// from the render(t) of motion.drive. Ported from motion-studio; tested there, so do not rewrite them.
// Each writes the individual scale/translate/rotate properties, filter, clip-path or opacity,
// never transform, so it stacks on GSAP's transforms. Pass inner wrappers, never a .clip:
// whip and zoomThrough set visibility. The API, one line each (this header is the whole doc):
//
//   fx.punch(el, t, { at, amount = 0.06, attack = 0.06, release = 0.45 }): a zoom kick that peaks on at (a time or an array of beat times) and settles back. Sets scale.
//   fx.zoom(el, t, { at, dur = 0.5, from = 1, to = 1.3, ease = 'expoOut', blur = 0 }): a snap zoom from one scale to another, with optional blur (px) at its fastest. Sets scale.
//   fx.shake(el, t, { at, amount = 14, dur = 0.45, freq = 22 }): a smooth, decaying impact shake (px) starting at at (a time or an array). Sets translate and rotate.
//   fx.zoomThrough(a, b, t, { at, dur = 0.5 }): shot a zooms toward camera and blurs away while shot b lands from behind; at is the cut's midpoint. Owns scale, opacity, visibility and blur of a and b.
//   fx.whip(a, b, t, { at, dur = 0.4, dir = 'left' | 'right' | 'up' | 'down' }): a whips off screen with directional motion blur and b whips in; at is the midpoint. Owns translate, visibility and motion blur of a and b.
//   fx.glitch(el, t, { at, dur = 0.35, amount = 1 }): a stuttering burst of displaced slices and RGB split starting at at (a time or an array, ideally on cuts). Sets filter.
//   fx.chroma(el, px = 3): splits the red and cyan channels px apart; animate px for a pulse. Sets filter.
//   fx.grain(t, { amount = 0.12, size = 1, fps = 24 }): a fine, moving grain overlay on the whole frame; call it every frame.
//   fx.focus(el, t, { at, dur = 0.5, from = 12, to = 0, ease }) pulls focus between blur radii (px); fx.focus(el, t, { blur }) holds one. Sets filter.
//   fx.depth(t, [{ el, z }], { focus = 0, strength = 14, x = 0, y = 0 }): layers at depths z (0 near, 1 far) blur by their distance from focus, and x, y move the camera with parallax; tween focus for a rack focus. Sets filter and translate.
//   fx.reveal(el, t, { at, dur = 0.6, from = 'bottom' | 'top' | 'left' | 'right' | 'center', ease = 'expoOut' }): reveals el behind a moving mask. Sets clip-path.
//   fx.words(el, t, [{ w, t }], { dur = 0.3, rise = 0.3, active, color }): sets el's text to the words and eases each in at its time; active colours the word being spoken. el is a plain text block (not flex or grid), and it owns el's text.
//   fx.type(el, t, { at, text, cps = 22, caret = true }): types text on at cps characters a second with a blinking caret. Owns el's text.
//   fx.scramble(el, t, { at, dur = 0.8, text, glyphs }): random glyphs resolve into text from left to right. Owns el's text.
//   fx.glass(el, { blur = 14, dark = false, tint }): frosts whatever is behind el, with a top sheen, a bright rim and a lift shadow; put a photo or moving colour behind it, since glass on a flat colour shows nothing.
//   fx.split(text, "words" | "grapheme"): words, or visible characters, in any script.
//   fx.bloom(el, t, { amount = 0.6, radius = 14, threshold = 0.6 }): only what is brighter than threshold (0..1) glows: it is cut out, blurred at radius and radius*3 and added on top. Put it on a scene or the root with an opaque background, not on each letter. Sets filter.
//   fx.env(t, at, { decay = 0.15, attack = 0 }): 0..1, jumps to 1 on each time of at (a time or beat times) and falls off exponentially. Drive any number with it: an amount, a scale, a blur.
//   fx.audio(t, band = 'low' | 'mid' | 'high' | 'level', { music = 'music', offset = 0, start, mediaStart }): 0..1, how loud that band of the music is at t, from the audio-envelope.js that `.anima/beats.mjs --envelope` writes. Follows the <audio id="music">'s data-start and data-media-start (or pass start, mediaStart). In a scene, pass offset: the scene's start in video time.
//
// An ease option takes what motion.tween takes: a name of motion.ease ('expoOut', 'inOut', 'soft',
// 'out', 'in', 'linear'), a GSAP ease string ('expo.out', 'back.out(1.4)') or a function.
(function () {
  var EASES = window.motion.ease;
  var clamp01 = function (p) { return p < 0 ? 0 : p > 1 ? 1 : p; };

  // Effects write the individual scale, translate and rotate properties, filter, clip-path and opacity, never
  // transform, so they stack on top of the document's own transforms. Every one is a pure function of t.
  var hash = function (n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  var noise = function (x, seed) {
    var i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f);
    return (hash(i + seed * 101) * (1 - s) + hash(i + 1 + seed * 101) * s) * 2 - 1;
  };
  var times = function (at) { return Array.isArray(at) ? at : [at || 0]; };
  // A restored version can keep a motion.js from before easeOf: its own table then, as before.
  var easeOf = window.motion.easeOf || function (name) { return typeof name === "function" ? name : EASES[name] || EASES.inOut; };
  var ease = function (name, p) { return easeOf(name)(clamp01(p)); };
  var filterParts = new WeakMap();
  var setFilter = function (el, key, value) {
    var parts = filterParts.get(el);
    if (!parts) filterParts.set(el, (parts = {}));
    parts[key] = value;
    var out = [];
    for (var k in parts) if (parts[k]) out.push(parts[k]);
    el.style.filter = out.join(" ");
  };
  var svgRoot = null, svgCount = 0, svgFilters = new WeakMap();
  var svgFilter = function (el, key, markup) {
    var map = svgFilters.get(el);
    if (!map) svgFilters.set(el, (map = {}));
    if (map[key]) return map[key];
    if (!svgRoot) {
      svgRoot = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svgRoot.setAttribute("width", "0");
      svgRoot.setAttribute("height", "0");
      svgRoot.style.position = "absolute";
      document.body.appendChild(svgRoot);
    }
    var id = "fx-" + key + "-" + ++svgCount;
    var wrap = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    wrap.innerHTML = '<filter id="' + id + '" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">' + markup + "</filter>";
    var node = wrap.firstChild;
    svgRoot.appendChild(node);
    return (map[key] = { id: id, node: node, q: function (sel) { return node.querySelector(sel); } });
  };
  var GLITCH =
    '<feTurbulence type="fractalNoise" baseFrequency="0.00001 0.05" numOctaves="1" seed="1" result="n"/>' +
    '<feComponentTransfer in="n" result="bands"><feFuncR type="discrete" tableValues="0.5 0.5 0 1 0.5 0.3 0.5 0.8"/><feFuncG type="discrete" tableValues="0.5"/></feComponentTransfer>' +
    '<feDisplacementMap in="SourceGraphic" in2="bands" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
    '<feColorMatrix in="d" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>' +
    '<feOffset in="r" dx="0" result="ro"/>' +
    '<feColorMatrix in="d" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0" result="gb"/>' +
    '<feOffset in="gb" dx="0" result="gbo"/>' +
    '<feBlend in="ro" in2="gbo" mode="screen"/>';
  var rgbSplit = function (el, dx, slices, seed) {
    if (!dx && !slices) return setFilter(el, "glitch", "");
    var f = svgFilter(el, "glitch", GLITCH);
    f.q("feTurbulence").setAttribute("seed", String(seed));
    f.q("feDisplacementMap").setAttribute("scale", String(slices));
    var offsets = f.node.querySelectorAll("feOffset");
    offsets[0].setAttribute("dx", String(dx));
    offsets[1].setAttribute("dx", String(-dx));
    setFilter(el, "glitch", "url(#" + f.id + ")");
  };
  var dirBlur = function (el, x, y) {
    if (x < 0.3 && y < 0.3) return setFilter(el, "motion", "");
    var f = svgFilter(el, "motion", '<feGaussianBlur stdDeviation="0 0"/>');
    f.q("feGaussianBlur").setAttribute("stdDeviation", x.toFixed(2) + " " + y.toFixed(2));
    setFilter(el, "motion", "url(#" + f.id + ")");
  };
  // Thai, Lao, Myanmar, Khmer, kana and Han are written without spaces between words.
  var UNSPACED = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
  var RTL_TEXT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
  var segmenters = {};
  var segments = function (text, granularity) {
    if (window.Intl && Intl.Segmenter) {
      var seg = segmenters[granularity] || (segmenters[granularity] = new Intl.Segmenter(document.documentElement.lang || undefined, { granularity: granularity }));
      return Array.from(seg.segment(text));
    }
    return Array.from(text).map(function (s) { return { segment: s, isWordLike: /[\p{L}\p{N}]/u.test(s) }; });
  };
  // Graphemes keep accents, Indic conjuncts and emoji whole, so typing and scrambling never show half a character.
  var graphemeCache = new Map();
  var graphemes = function (text) {
    if (!graphemeCache.has(text)) graphemeCache.set(text, segments(text, "grapheme").map(function (s) { return s.segment; }));
    return graphemeCache.get(text);
  };
  var splitWords = function (text) {
    if (!UNSPACED.test(text)) return text.split(/\s+/).filter(Boolean);
    var out = [], lead = "";
    segments(text, "word").forEach(function (s) {
      var piece = s.segment.trim();
      if (!piece) return;
      if (s.isWordLike) { out.push(lead + piece); lead = ""; }
      else if (/^[\p{Ps}\p{Pi}]/u.test(piece) || !out.length) lead += piece;
      else out[out.length - 1] += piece;
    });
    if (lead) out.length ? (out[out.length - 1] += lead) : out.push(lead);
    return out;
  };
  // Arabic or Hebrew in a left-to-right block would lay word spans out in the wrong order.
  var readsRtl = function (el, text) {
    if (RTL_TEXT.test(text) && getComputedStyle(el).direction !== "rtl") el.style.direction = "rtl";
  };
  var built = new WeakMap();
  var spans = function (el, key, pieces) {
    var cached = built.get(el);
    if (cached && cached.key === key) return cached.spans;
    var joined = pieces.join(""), gap = UNSPACED.test(joined) ? "" : " ";
    readsRtl(el, joined);
    el.textContent = "";
    var list = pieces.map(function (text, i) {
      var span = document.createElement("span");
      span.textContent = text;
      span.style.display = "inline-block";
      span.style.whiteSpace = "pre";
      el.appendChild(span);
      if (gap && i < pieces.length - 1) el.appendChild(document.createTextNode(gap));
      return span;
    });
    built.set(el, { key: key, spans: list });
    return list;
  };
  var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/";
  var LATIN = /^[\s\p{Script=Latin}\p{N}\p{P}\p{S}]*$/u;
  var grainLayer = null;
  var BLOOM =
    '<feComponentTransfer in="SourceGraphic" result="hi"><feFuncR type="linear"/><feFuncG type="linear"/><feFuncB type="linear"/></feComponentTransfer>' +
    '<feGaussianBlur in="hi" result="near"/>' +
    '<feGaussianBlur in="hi" result="far"/>' +
    '<feComposite in="near" in2="far" operator="arithmetic" k2="0.65" k3="0.75" result="glow"/>' +
    '<feComposite in="SourceGraphic" in2="glow" operator="arithmetic" k2="1" k3="0"/>';
  // audio-envelope.js: one string per band, one character per frame, 64 levels.
  var LEVELS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
  var bandValue = function (s, i) { var v = LEVELS.indexOf(s.charAt(i)); return v < 0 ? 0 : v / 63; };

  window.fx = {
    punch: function (el, t, o) {
      o = o || {};
      var amount = o.amount == null ? 0.06 : o.amount, attack = o.attack || 0.06, release = o.release || 0.45, k = 0;
      times(o.at).forEach(function (at) {
        if (t >= at - attack && t < at) k = Math.max(k, ease("out", (t - at + attack) / attack));
        else if (t >= at && t < at + release) k = Math.max(k, 1 - ease("out", (t - at) / release));
      });
      el.style.scale = String(1 + amount * k);
    },
    zoom: function (el, t, o) {
      o = o || {};
      var at = o.at || 0, dur = o.dur || 0.5, from = o.from == null ? 1 : o.from, to = o.to == null ? 1.3 : o.to;
      var p = clamp01((t - at) / dur);
      el.style.scale = String(from + (to - from) * ease(o.ease || "expoOut", p));
      setFilter(el, "zoom", o.blur && p > 0 && p < 1 ? "blur(" + (o.blur * Math.sin(Math.PI * Math.pow(p, 0.6))).toFixed(2) + "px)" : "");
    },
    shake: function (el, t, o) {
      o = o || {};
      var amount = o.amount == null ? 14 : o.amount, dur = o.dur || 0.45, freq = o.freq || 22, x = 0, y = 0, r = 0;
      times(o.at).forEach(function (at, i) {
        var p = (t - at) / dur;
        if (p < 0 || p >= 1) return;
        var k = Math.pow(1 - p, 2) * amount, s = (t - at) * freq;
        x += noise(s, i * 3 + 1) * k;
        y += noise(s, i * 3 + 2) * k;
        r += noise(s, i * 3 + 3) * k * 0.08;
      });
      el.style.translate = x.toFixed(2) + "px " + y.toFixed(2) + "px";
      el.style.rotate = r.toFixed(3) + "deg";
    },
    zoomThrough: function (a, b, t, o) {
      o = o || {};
      var dur = o.dur || 0.5, p = clamp01((t - (o.at || 0) + dur / 2) / dur);
      var out = ease("in", p / 0.55), into = ease("expoOut", (p - 0.4) / 0.6), cross = clamp01((p - 0.38) / 0.22);
      a.style.scale = String(1 + 2.2 * out);
      a.style.opacity = String(1 - cross);
      a.style.visibility = cross >= 1 ? "hidden" : "";
      setFilter(a, "zoom", p > 0 ? "blur(" + (18 * out).toFixed(2) + "px)" : "");
      b.style.scale = String(0.72 + 0.28 * into);
      b.style.opacity = String(cross);
      b.style.visibility = cross <= 0 ? "hidden" : "";
      setFilter(b, "zoom", p < 1 ? "blur(" + (14 * (1 - into)).toFixed(2) + "px)" : "");
    },
    whip: function (a, b, t, o) {
      o = o || {};
      var dur = o.dur || 0.4, p = clamp01((t - (o.at || 0) + dur / 2) / dur);
      var dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[o.dir || "left"];
      var w = (o.distance || (dir[0] ? innerWidth : innerHeight)) * 1.1;
      var out = ease("in", p / 0.5), into = ease("expoOut", (p - 0.5) / 0.5);
      var speedOut = p < 0.5 ? 3 * Math.pow(p / 0.5, 2) : 0, speedIn = p >= 0.5 ? Math.pow(2, -10 * ((p - 0.5) / 0.5)) * 7 : 0;
      a.style.translate = (dir[0] * w * out).toFixed(1) + "px " + (dir[1] * w * out).toFixed(1) + "px";
      a.style.visibility = p >= 0.5 ? "hidden" : "";
      dirBlur(a, Math.abs(dir[0]) * speedOut * 12, Math.abs(dir[1]) * speedOut * 12);
      b.style.translate = (-dir[0] * w * (1 - into)).toFixed(1) + "px " + (-dir[1] * w * (1 - into)).toFixed(1) + "px";
      b.style.visibility = p < 0.5 ? "hidden" : "";
      dirBlur(b, Math.abs(dir[0]) * speedIn * 12, Math.abs(dir[1]) * speedIn * 12);
    },
    glitch: function (el, t, o) {
      o = o || {};
      var amount = o.amount == null ? 1 : o.amount, dur = o.dur || 0.35, step = Math.floor(t * 30), k = 0;
      times(o.at).forEach(function (at) {
        var p = (t - at) / dur;
        if (p >= 0 && p < 1) k = Math.max(k, 1 - p * p);
      });
      if (!k || hash(step * 7.3) < 0.25) return rgbSplit(el, 0, 0, 0);
      var jolt = 0.4 + 0.6 * hash(step * 3.1);
      rgbSplit(el, (hash(step) > 0.5 ? 1 : -1) * 9 * amount * k * jolt, 70 * amount * k * jolt, step % 97);
    },
    chroma: function (el, px) {
      rgbSplit(el, px == null ? 3 : px, 0, 0);
    },
    focus: function (el, t, o) {
      o = o || {};
      var px = o.blur != null ? o.blur : (o.from == null ? 12 : o.from) + ((o.to || 0) - (o.from == null ? 12 : o.from)) * ease(o.ease || "inOut", ((t - (o.at || 0)) / (o.dur || 0.5)));
      setFilter(el, "focus", px > 0.05 ? "blur(" + px.toFixed(2) + "px)" : "");
    },
    depth: function (t, layers, o) {
      o = o || {};
      var focus = o.focus || 0, strength = o.strength == null ? 14 : o.strength, cx = o.x || 0, cy = o.y || 0;
      layers.forEach(function (layer) {
        var z = layer.z || 0, px = Math.abs(z - focus) * strength;
        setFilter(layer.el, "depth", px > 0.05 ? "blur(" + px.toFixed(2) + "px)" : "");
        if (cx || cy) layer.el.style.translate = (cx * (1 - z)).toFixed(2) + "px " + (cy * (1 - z)).toFixed(2) + "px";
      });
    },
    reveal: function (el, t, o) {
      o = o || {};
      var p = ease(o.ease || "expoOut", (t - (o.at || 0)) / (o.dur || 0.6)), h = ((1 - p) * 100).toFixed(2) + "%";
      var from = o.from || "bottom";
      var inset = from === "bottom" ? h + " 0 0 0" : from === "top" ? "0 0 " + h + " 0" : from === "left" ? "0 " + h + " 0 0" : from === "right" ? "0 0 0 " + h : ((1 - p) * 50).toFixed(2) + "%";
      el.style.clipPath = p >= 1 ? "" : "inset(" + inset + ")";
    },
    grain: function (t, o) {
      o = o || {};
      if (!grainLayer) {
        var c = document.createElement("canvas");
        c.width = c.height = 256;
        var g = c.getContext("2d"), img = g.createImageData(256, 256);
        for (var i = 0; i < img.data.length; i += 4) {
          var v = Math.floor(hash(i * 0.25 + 0.5) * 255);
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
        g.putImageData(img, 0, 0);
        grainLayer = document.createElement("div");
        grainLayer.style.cssText = "position:fixed;inset:-50%;pointer-events:none;z-index:2147483647;mix-blend-mode:overlay;background-image:url(" + c.toDataURL() + ")";
        document.body.appendChild(grainLayer);
      }
      var step = Math.floor(t * (o.fps || 24)), size = 256 * (o.size || 1);
      grainLayer.style.backgroundSize = size + "px " + size + "px";
      grainLayer.style.opacity = String(o.amount == null ? 0.12 : o.amount);
      grainLayer.style.backgroundPosition = Math.floor(hash(step) * size) + "px " + Math.floor(hash(step + 0.5) * size) + "px";
    },
    words: function (el, t, words, o) {
      o = o || {};
      var dur = o.dur || 0.3, rise = o.rise == null ? 0.3 : o.rise;
      var list = spans(el, words.map(function (w) { return w.w; }).join("\u0001"), words.map(function (w) { return w.w; }));
      list.forEach(function (span, i) {
        var p = ease("out", (t - words[i].t) / dur), next = words[i + 1] ? words[i + 1].t : Infinity;
        span.style.opacity = String(p);
        span.style.translate = "0 " + ((1 - p) * rise).toFixed(3) + "em";
        if (o.active) span.style.color = t >= words[i].t && t < next ? o.active : o.color || "";
      });
    },
    type: function (el, t, o) {
      o = o || {};
      var text = o.text != null ? String(o.text) : el.dataset.fxText || (el.dataset.fxText = el.textContent);
      var chars = graphemes(text), cps = o.cps || (UNSPACED.test(text) ? 12 : 22);
      var n = Math.max(0, Math.min(chars.length, Math.floor((t - (o.at || 0)) * cps)));
      var caret = o.caret === false ? "" : (n < chars.length || Math.floor((t - (o.at || 0)) * 1.8) % 2 === 0) && t >= (o.at || 0) - 0.6 ? "\u258C" : "";
      var shown = chars.slice(0, n).join("");
      if (el.textContent !== shown + caret) {
        readsRtl(el, text);
        el.textContent = shown;
        if (caret) {
          var c = document.createElement("span");
          c.textContent = caret;
          c.style.cssText = "font-weight:400;opacity:0.85;margin-inline-start:0.04em";
          el.appendChild(c);
        }
      }
    },
    scramble: function (el, t, o) {
      o = o || {};
      var text = o.text != null ? String(o.text) : el.dataset.fxText || (el.dataset.fxText = el.textContent);
      var chars = graphemes(text), at = o.at || 0, dur = o.dur || 0.8, step = Math.floor(t * 30), out = "";
      // Outside Latin the stand-ins come from the text itself: its glyphs are the ones whose fonts are loaded.
      var glyphs = o.glyphs ? graphemes(String(o.glyphs)) : LATIN.test(text) ? GLYPHS.split("") : chars.filter(function (ch, i) { return /\S/.test(ch) && chars.indexOf(ch) === i; });
      for (var i = 0; i < chars.length; i++) {
        var ch = chars[i], space = !/\S/.test(ch), done = at + dur * ((i + 1) / chars.length);
        if (space || t >= done) out += t >= at || space ? ch : "";
        else out += t >= at - 0.05 ? glyphs[Math.floor(hash(step * 13 + i) * glyphs.length)] : "";
      }
      if (el.textContent !== out) {
        readsRtl(el, text);
        el.textContent = out;
      }
    },
    split: function (text, granularity) {
      return granularity === "grapheme" ? graphemes(String(text)).slice() : splitWords(String(text));
    },
    glass: function (el, o) {
      o = o || {};
      var blur = o.blur == null ? 14 : o.blur, dark = !!o.dark;
      el.style.backdropFilter = el.style.webkitBackdropFilter = "blur(" + blur + "px) saturate(1.6)";
      el.style.background = o.tint || (dark ? "rgba(20,20,24,0.32)" : "rgba(255,255,255,0.34)");
      el.style.boxShadow = [
        "inset 0 1.5px 0 rgba(255,255,255," + (dark ? 0.35 : 0.85) + ")",
        "inset 0 0 0 1px rgba(255,255,255," + (dark ? 0.18 : 0.55) + ")",
        "inset 0 -10px 24px -16px rgba(255,255,255,0.5)",
        "0 18px 40px -14px rgba(0,0,0," + (dark ? 0.5 : 0.22) + ")",
        "0 2px 6px rgba(0,0,0,0.06)",
      ].join(",");
    },
    bloom: function (el, t, o) {
      o = o || {};
      var amount = o.amount == null ? 0.6 : o.amount;
      if (!(amount > 0.001)) return setFilter(el, "bloom", "");
      var radius = o.radius == null ? 14 : o.radius;
      var th = Math.min(0.98, Math.max(0, o.threshold == null ? 0.6 : o.threshold));
      var slope = 1 / (1 - th), f = svgFilter(el, "bloom", BLOOM);
      f.node.querySelectorAll("feFuncR,feFuncG,feFuncB").forEach(function (fn) {
        fn.setAttribute("slope", slope.toFixed(4));
        fn.setAttribute("intercept", (-th * slope).toFixed(4));
      });
      var blurs = f.node.querySelectorAll("feGaussianBlur");
      blurs[0].setAttribute("stdDeviation", radius.toFixed(2));
      blurs[1].setAttribute("stdDeviation", (radius * 3).toFixed(2));
      f.node.querySelectorAll("feComposite")[1].setAttribute("k3", amount.toFixed(4));
      setFilter(el, "bloom", "url(#" + f.id + ")");
    },
    env: function (t, at, o) {
      o = o || {};
      var decay = o.decay || 0.15, attack = o.attack || 0, v = 0;
      times(at).forEach(function (s) {
        var d = t - s, e = d < 0 ? (attack > 0 && d > -attack ? 1 + d / attack : 0) : Math.exp(-d / decay);
        if (e > v) v = e;
      });
      return v;
    },
    audio: function (t, band, o) {
      o = o || {};
      var data = window.__animaAudio, music = document.getElementById(o.music || "music");
      var lane = data && data.bands && data.bands[band || "low"];
      if (!lane) return 0;
      var attr = function (name) { return music ? parseFloat(music.getAttribute(name)) : NaN; };
      // A scene's render(t) gets its local time: offset is the scene's start in video time.
      var at = t + (o.offset || 0);
      var start = o.start != null ? o.start : attr("data-start") || 0;
      var from = o.mediaStart != null ? o.mediaStart : attr("data-media-start") || 0;
      var length = attr("data-duration");
      if (at < start || (length > 0 && at > start + length)) return 0;
      var x = (at - start + from) * data.fps, i = Math.floor(x), p = x - i;
      if (i < 0 || i >= lane.length) return 0;
      return bandValue(lane, i) * (1 - p) + bandValue(lane, Math.min(lane.length - 1, i + 1)) * p;
    }
  };

})();
