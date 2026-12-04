// Anima's motion helper: pure functions of t (seconds). Load after vendor/gsap.min.js.
(function () {
  var clamp01 = function (p) { return p < 0 ? 0 : p > 1 ? 1 : p; };
  var EASES = {
    linear: function (p) { return p; },
    inOut: function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
    soft: function (p) { return -(Math.cos(Math.PI * p) - 1) / 2; },
    out: function (p) { return 1 - Math.pow(1 - p, 3); },
    expoOut: function (p) { return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); },
    in: function (p) { return p * p * p; }
  };
  // An ease: a function of p, one of the names above, or a GSAP ease string ("expo.out",
  // "sine.inOut", "back.out(1.4)"), the names a brand kit's motion profile stores. A name this
  // table lacks goes to GSAP's own parser, which every page loads first; anything else, or a GSAP
  // that does not know it, eases as "inOut", as before. Never throws. Parsed once per name: a
  // configured ease ("back.out(1.4)") is a new function on each parse, and tween runs every frame.
  var parsed = {};
  var easeOf = function (ease) {
    if (typeof ease === "function") return ease;
    if (!ease) return EASES.inOut;
    if (Object.prototype.hasOwnProperty.call(EASES, ease)) return EASES[ease];
    if (typeof ease !== "string") return EASES.inOut;
    if (Object.prototype.hasOwnProperty.call(parsed, ease)) return parsed[ease];
    var gsap = window.gsap, fn = null;
    try { fn = gsap && typeof gsap.parseEase === "function" ? gsap.parseEase(ease) : null; } catch (e) { fn = null; }
    if (typeof fn !== "function") return EASES.inOut;
    parsed[ease] = fn;
    return fn;
  };
  var mix = function (a, b, k) {
    if (typeof a === "number") return a + (b - a) * k;
    var out = Array.isArray(a) ? [] : {};
    for (var key in a) out[key] = mix(a[key], b[key], k);
    return out;
  };
  var channel = function (keys, name, t) {
    var n = keys.length, i = 0;
    if (t <= keys[0].t) return keys[0][name];
    if (t >= keys[n - 1].t) return keys[n - 1][name];
    while (t > keys[i + 1].t) i++;
    var slope = function (k) {
      if (k <= 0 || k >= n - 1) return 0;
      var h0 = keys[k].t - keys[k - 1].t, h1 = keys[k + 1].t - keys[k].t;
      var d0 = (keys[k][name] - keys[k - 1][name]) / h0, d1 = (keys[k + 1][name] - keys[k][name]) / h1;
      if (d0 * d1 <= 0) return 0;
      var p = (d0 * h1 + d1 * h0) / (h0 + h1);
      return (d0 > 0 ? 2 : -2) * Math.min(Math.abs(d0), Math.abs(d1), 0.5 * Math.abs(p));
    };
    var a = keys[i], b = keys[i + 1], h = b.t - a.t, s = (t - a.t) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * a[name] + (s3 - 2 * s2 + s) * h * slope(i) + (-2 * s3 + 3 * s2) * b[name] + (s3 - s2) * h * slope(i + 1);
  };
  var springBasis = function (d, w, z) {
    if (Math.abs(z - 1) < 1e-4) { var e = Math.exp(-w * d); return [e * (1 + w * d), d * e]; }
    if (z < 1) {
      var wd = w * Math.sqrt(1 - z * z), decay = Math.exp(-z * w * d), c = Math.cos(wd * d), s = Math.sin(wd * d);
      return [decay * (c + (z * w / wd) * s), (decay * s) / wd];
    }
    var r = w * Math.sqrt(z * z - 1), r1 = -z * w + r, r2 = -z * w - r, a = Math.exp(r1 * d), b = Math.exp(r2 * d);
    return [(r2 * a - r1 * b) / (r2 - r1), (a - b) / (r1 - r2)];
  };
  var springChannel = function (t, keys, o) {
    var start = keys[0].from == null ? keys[0].to : keys[0].from, value = start;
    if (t < keys[0].t) return start;
    for (var i = 0; i < keys.length && keys[i].t <= t; i++) {
      var k = keys[i], freq = k.freq || o.freq || 2, z = k.damping != null ? k.damping : o.damping != null ? o.damping : 0.75;
      var basis = springBasis(t - k.t, 2 * Math.PI * freq, z);
      value += (k.to - (i ? keys[i - 1].to : start)) * (1 - basis[0]) + (k.v || 0) * basis[1];
    }
    return value;
  };
  var spring = function (t, keys, o) {
    o = o || {};
    var to = keys[0].to;
    if (typeof to === "number") return springChannel(t, keys, o);
    var out = Array.isArray(to) ? [] : {};
    for (var name in to) {
      out[name] = spring(t, keys.map(function (k) {
        return { t: k.t, to: k.to[name], from: k.from == null ? null : k.from[name], v: k.v == null ? 0 : k.v[name], freq: k.freq, damping: k.damping };
      }), o);
    }
    return out;
  };
  // Gradient text (background-clip: text) paints only inside its box, and a heavy, tight or italic
  // face draws past it: the round "o" closing a word loses its edge. Pad the box so the paint
  // reaches the glyphs, without moving the text: in flow an equal negative margin gives the space
  // back; centred with a percentage translate (-50%) the translate grows with the box and already
  // keeps it in place, so that axis takes no margin. An `auto` margin is left alone.
  var INK = "0.12em";
  var inkClip = function (style) { return style.webkitBackgroundClip || style.backgroundClip; };
  var centredBy = function (el, style) {
    var m = style.transform && style.transform !== "none" ? new DOMMatrixReadOnly(style.transform) : null;
    var near = function (a, b) { return Math.abs(a - b) <= 1; };
    return {
      x: !!m && near(m.m41, -el.offsetWidth / 2),
      y: !!m && near(m.m42, -el.offsetHeight / 2)
    };
  };
  var ink = function (root) {
    var base = root || document.body;
    // The node passed in is often the new gradient text itself, and querySelectorAll skips it.
    var all = [base].concat(Array.prototype.slice.call(base.querySelectorAll("*")));
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.hasAttribute("data-ink") || inkClip(getComputedStyle(el)) !== "text") continue;
      var cs = getComputedStyle(el), centred = centredBy(el, cs);
      el.setAttribute("data-ink", "");
      ["Left", "Right", "Top", "Bottom"].forEach(function (side) {
        el.style["padding" + side] = "calc(" + cs["padding" + side] + " + " + INK + ")";
        var axisCentred = side === "Left" || side === "Right" ? centred.x : centred.y;
        var margin = cs["margin" + side];
        if (!axisCentred && /px$/.test(margin)) el.style["margin" + side] = "calc(" + margin + " - " + INK + ")";
      });
    }
  };
  // A display line marked data-fit shrinks until its widest line fits: measured in this browser with
  // the real face, where a characters × size estimate guessed wrong and the review fixed overflow by
  // hand. data-fit="" fits the parent's content width, "0.85" a share of it, "900" pixels.
  // data-fit-text measures another string (a counter's widest value). It only ever shrinks, from the
  // size the CSS gives (kept in data-fit-base), so it runs again safely once the fonts load.
  var fitRoom = function (el) {
    var value = parseFloat(el.getAttribute("data-fit"));
    if (value > 1) return value;
    var parent = el.parentElement, ps = getComputedStyle(parent);
    var inner = parent.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight);
    return inner * (value > 0 ? value : 1);
  };
  var fitWidth = function (el) {
    var probe = el.cloneNode(true);
    var text = el.getAttribute("data-fit-text");
    if (text !== null) probe.textContent = text;
    [probe].concat(Array.prototype.slice.call(probe.querySelectorAll("[id], [data-fit]"))).forEach(function (n) {
      n.removeAttribute("id");
      n.removeAttribute("data-fit");
    });
    probe.setAttribute("aria-hidden", "true");
    var s = probe.style;
    s.position = "absolute"; s.visibility = "hidden"; s.left = "0"; s.top = "0"; s.display = "inline-block";
    s.width = "auto"; s.maxWidth = "none"; s.whiteSpace = "nowrap"; s.transform = "none"; s.fontSize = el.style.fontSize;
    el.parentNode.insertBefore(probe, el.nextSibling);
    var width = probe.offsetWidth;
    probe.remove();
    return width;
  };
  var fit = function (root) {
    var base = root || document.body;
    var all = [base].concat(Array.prototype.slice.call(base.querySelectorAll("[data-fit]")));
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!el.hasAttribute || !el.hasAttribute("data-fit") || !el.parentElement) continue;
      if (!el.hasAttribute("data-fit-base")) el.setAttribute("data-fit-base", getComputedStyle(el).fontSize);
      var size = parseFloat(el.getAttribute("data-fit-base"));
      el.style.fontSize = size + "px";
      var room = fitRoom(el);
      // Twice: a letter-spacing or padding in px does not scale with the size.
      for (var pass = 0; pass < 2 && room > 0; pass++) {
        var width = fitWidth(el);
        if (width <= room) break;
        size = Math.floor(size * (room / width) * 100) / 100;
        el.style.fontSize = size + "px";
      }
      el.setAttribute("data-fit-size", String(size));
    }
  };
  var onLoad = function () {
    ink();
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); });
    // fonts.ready resolves once: a scene mounted later loads its own face after it, and the line
    // measured with the fallback overflowed once the face arrived (Malayalam captions in prod).
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { fit(); });
    // Scenes arrive after load, as sub-compositions mounted into their hosts.
    if (window.MutationObserver) {
      new MutationObserver(function (records) {
        records.forEach(function (record) {
          Array.prototype.forEach.call(record.addedNodes, function (node) {
            if (node.nodeType === 1 && node.isConnected && (node.hasAttribute("data-fit") || node.querySelector("[data-fit]"))) fit(node);
          });
        });
      }).observe(document.documentElement, { childList: true, subtree: true });
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onLoad);
  else onLoad();
  window.motion = {
    ease: EASES,
    // The ease function for a name, a GSAP ease string or a function, as tween and fx read them.
    easeOf: easeOf,
    // Pads gradient text under root so its glyphs are not clipped; runs on load, call it for text added later.
    ink: ink,
    // Shrinks every data-fit line under root to fit; runs on load and whenever a font loads, call it for text changed later.
    fit: fit,
    tween: function (t, start, duration, from, to, ease) {
      return mix(from, to, easeOf(ease)(clamp01(duration > 0 ? (t - start) / duration : 1)));
    },
    path: function (t, keys) {
      var out = {};
      for (var name in keys[0]) if (name !== "t") out[name] = channel(keys, name, t);
      return out;
    },
    spring: spring,
    camera: function (el, c) {
      el.style.transformOrigin = "50% 50%";
      el.style.transform = "translate3d(" + (c.x || 0) + "px," + (c.y || 0) + "px,0) rotate(" + (c.rotate || 0) + "deg) scale(" + (c.scale == null ? 1 : c.scale) + ")";
    },
    // Calls render(t) on every seek of tl, with t in seconds from the timeline's start.
    drive: function (tl, duration, render) {
      var clock = { t: 0 };
      tl.to(clock, { t: duration, duration: duration, ease: "none", onUpdate: function () { render(clock.t); } }, 0);
      render(0);
    }
  };
})();
