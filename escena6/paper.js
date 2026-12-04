(function () {
  var d = document.createElement('div');
  d.innerHTML = '<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>' +
    '<filter id="rough" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    '</defs></svg>';
  document.body.appendChild(d.firstChild);
  function h(n) {
    n = (n | 0) ^ 0x9e3779b9;
    n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
    n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
    n ^= n >>> 16;
    return (n >>> 0) / 4294967296 * 2 - 1;
  }
  var P = {
    BEAT: 0.6,
    k: function (t) { return Math.floor(t * 12 + 1e-4); },
    q: function (t) { return t; },
    ss: function (p) { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); },
    sio: function (p) { p = Math.max(0, Math.min(1, p)); return 0.5 - 0.5 * Math.cos(Math.PI * p); },
    h: h,
    wig: function (seed, t, amp) { return 0; },
    tf: function (el, o) {
      var sx = o.sx != null ? o.sx : (o.s != null ? o.s : 1);
      var sy = o.sy != null ? o.sy : (o.s != null ? o.s : 1);
      el.style.transform = 'translate(' + (o.x || 0) + 'px,' + (o.y || 0) + 'px) rotate(' + (o.r || 0) + 'deg) scale(' + sx + ',' + sy + ')';
    },
    pulse: function (t, beats, dur) {
      var v = 0;
      for (var i = 0; i < beats.length; i++) { var dd = t - beats[i]; if (dd >= 0 && dd < dur) v = Math.max(v, 1 - dd / dur); }
      return v;
    },
    last: function (t, beats) { var idx = -1; for (var i = 0; i < beats.length; i++) if (t >= beats[i] - 1e-4) idx = i; return idx; },
    lerp: function (a, b, p) { return a + (b - a) * p; },
    cl: function (p) { return Math.max(0, Math.min(1, p)); }
  };
  window.paper = P;
})();
