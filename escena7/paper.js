(function () {
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hash = (a, b) => mulberry(((a + 11) * 7919) ^ ((b + 5) * 104729) ^ 0x5bd1e995)();
  const lerp = (a, b, p) => a + (b - a) * p;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (!document.getElementById("pf-defs")) {
    document.body.insertAdjacentHTML("afterbegin", '<svg id="pf-defs" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs>' +
      '<filter id="pf-rough" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="pf-rough-s" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '</defs></svg>');
  }
  function el(root, cls, style, html) {
    const d = document.createElement("div");
    d.className = cls;
    if (style) d.style.cssText = style;
    if (html) d.innerHTML = html;
    root.appendChild(d);
    return d;
  }
  // night-green paper wall, the same in every scene
  function wall(root) {
    const w = el(root, "lab-wall", "position:absolute;inset:0");
    el(w, "lab-ground ppr dkp");
    el(w, "lab-sheet ppr dkp cut-l", "left:-40px;top:-40px;width:620px;height:1260px;background-color:#08291F");
    el(w, "lab-sheet ppr dkp cut-l", "left:540px;top:-40px;width:620px;height:1260px;background-color:#062419");
    el(w, "lab-sheet ppr dkp cut", "left:-40px;top:930px;width:1160px;height:300px;background-color:#0B3529");
    return w;
  }
  // machines slide along the bench: in from the right, out to the left
  function slideX(tg, inAt, outAt) {
    let x = 0;
    if (inAt != null) x += motion.tween(tg, inAt, 1.0, 820, 0, "inOut");
    if (outAt != null) x += motion.tween(tg, outAt, 1.0, 0, -820, "inOut");
    return x;
  }
  // soil piles
  const PILES = [
    { name: "Arena", base: "#D6B077", cols: ["#EBCB91", "#C79A5B", "#AE7F47", "#F3DDAE"], n: 120, r: [6.5, 10.5], stroke: "#8A6236" },
    { name: "Limo", base: "#A5805A", cols: ["#BA946D", "#8F6B48", "#7B5A3C", "#C9A57F"], n: 480, r: [3.2, 4.8], stroke: null },
    { name: "Arcilla", base: "#7B4C33", cols: ["#8C5A3E", "#6C412A", "#966A4F"], n: 1300, r: [1.1, 1.8], stroke: null }
  ];
  const MOUND = "M2 188 C 26 122 84 32 140 28 C 196 32 254 122 278 188 Z";
  function pileSVG(k, uid, w, h) {
    const P = PILES[k], rnd = mulberry(91 + k * 37);
    let s = '<svg viewBox="0 0 280 190" width="' + w + '" height="' + h + '"><defs><clipPath id="' + uid + '"><path d="' + MOUND + '"/></clipPath></defs>' +
      '<path d="' + MOUND + '" fill="' + P.base + '"/><g clip-path="url(#' + uid + ')">';
    for (let i = 0; i < P.n; i++) {
      const x = rnd() * 280, y = 20 + rnd() * 175, r = lerp(P.r[0], P.r[1], rnd());
      const c = P.cols[Math.floor(rnd() * P.cols.length)];
      if (k === 0) {
        const pts = [];
        for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2 + rnd() * 0.5, rr = r * (0.75 + rnd() * 0.4); pts.push((x + Math.cos(a) * rr).toFixed(1) + "," + (y + Math.sin(a) * rr).toFixed(1)); }
        s += '<polygon points="' + pts.join(" ") + '" fill="' + c + '" stroke="' + P.stroke + '" stroke-width="1.2"/>';
      } else s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(2) + '" fill="' + c + '"/>';
    }
    return s + "</g></svg>";
  }
  // shared beats (video seconds)
  const PILE_X = [535, 700, 862];
  const LETTER_T = (i) => 0.4 + 0.45 * i;
  const PILE_T = (k) => 9.3 + 0.3 * k;
  window.paper = { hash, mulberry, lerp, clamp, el, wall, slideX, PILES, pileSVG, PILE_X, LETTER_T, PILE_T };
})();
