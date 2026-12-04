(function () {
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // deterministic noise in [-1,1] for (seed, step)
  function noise(seed, i) { const r = mulberry32((seed * 7919 + i * 104729) | 0); r(); return r() * 2 - 1; }
  // jagged polygon path from points (closed)
  function jagPath(pts, seed, amp, step) {
    const r = mulberry32(seed); amp = amp || 4; step = step || 26; const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.round(len / step));
      const nx = -(b[1] - a[1]) / (len || 1), ny = (b[0] - a[0]) / (len || 1);
      for (let k = 0; k < n; k++) { const f = k / n; const j = (r() * 2 - 1) * amp; out.push([a[0] + (b[0] - a[0]) * f + nx * j, a[1] + (b[1] - a[1]) * f + ny * j]); }
    }
    return "M" + out.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L") + "Z";
  }
  function rect(x, y, w, h, seed, amp, step) { return jagPath([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], seed, amp, step); }
  // a horizontal band whose top edge is wavy
  function band(y, h, w, seed, wave, amp) {
    const r = mulberry32(seed); const pts = []; const n = 24;
    for (let i = 0; i <= n; i++) { const x = -20 + (w + 40) * i / n; pts.push([x, y + Math.sin(i * 0.9 + seed) * wave + (r() * 2 - 1) * wave * 0.4]); }
    pts.push([w + 20, y + h], [-20, y + h]);
    return jagPath(pts, seed + 1, amp || 3, 22);
  }
  // inject one rough-edge filter for every svg piece
  function defs() {
    if (document.getElementById("paper-defs")) return;
    const d = document.createElement("div");
    d.innerHTML = '<svg id="paper-defs" width="0" height="0" style="position:absolute"><defs><filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter><filter id="cut" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="4.5" result="d"/><feFlood flood-color="#FFF8EA"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs></svg>';
    document.body.appendChild(d.firstChild);
  }
  defs();
  const skin = "#E2B48A", skin2 = "#C99268", eye = "#2B211A", cheek = "#E8957A";
  function face(cx, cy, s) {
    s = s || 1;
    return `<circle cx="${cx - 13 * s}" cy="${cy}" r="${4.5 * s}" fill="${eye}"/><circle cx="${cx + 13 * s}" cy="${cy}" r="${4.5 * s}" fill="${eye}"/>` +
      `<ellipse cx="${cx - 22 * s}" cy="${cy + 11 * s}" rx="${7 * s}" ry="${4.5 * s}" fill="${cheek}" opacity=".75"/><ellipse cx="${cx + 22 * s}" cy="${cy + 11 * s}" rx="${7 * s}" ry="${4.5 * s}" fill="${cheek}" opacity=".75"/>` +
      `<path d="M${cx - 9 * s},${cy + 12 * s} Q${cx},${cy + 22 * s} ${cx + 9 * s},${cy + 12 * s}" stroke="${eye}" stroke-width="${3.2 * s}" fill="none" stroke-linecap="round"/>`;
  }
  function arms(col, sx, sy, hy, wl, wr) {
    // arms reaching sideways to hold hands
    return `<path d="M${sx[0]},${sy} Q${sx[0] - 30},${sy + 30} ${wl},${hy}" stroke="${col}" stroke-width="22" fill="none" stroke-linecap="round"/>` +
      `<path d="M${sx[1]},${sy} Q${sx[1] + 30},${sy + 30} ${wr},${hy}" stroke="${col}" stroke-width="22" fill="none" stroke-linecap="round"/>` +
      `<circle cx="${wl}" cy="${hy}" r="13" fill="${skin}"/><circle cx="${wr}" cy="${hy}" r="13" fill="${skin}"/>`;
  }
  function armsUp(col, sx, sy) {
    return `<path d="M${sx[0]},${sy} Q${sx[0] - 44},${sy - 10} ${sx[0] - 46},${sy - 84}" stroke="${col}" stroke-width="22" fill="none" stroke-linecap="round"/>` +
      `<path d="M${sx[1]},${sy} Q${sx[1] + 44},${sy - 10} ${sx[1] + 46},${sy - 84}" stroke="${col}" stroke-width="22" fill="none" stroke-linecap="round"/>` +
      `<circle cx="${sx[0] - 46}" cy="${sy - 86}" r="13" fill="${skin}"/><circle cx="${sx[1] + 46}" cy="${sy - 86}" r="13" fill="${skin}"/>`;
  }
  // two arm poses: .pa waving up, .pb reaching out to hold hands at height hy
  function pose(col, sx, sy, hy) {
    return `<g class="pa">${armsUp(col, sx, sy)}</g><g class="pb">${arms(col, sx, sy, hy, 8, 192)}</g>`;
  }
  const open = `<g filter="url(#cut)"><g filter="url(#rough)">`, close = `</g></g>`;
  function legs(col, shoe, x1, x2, y0, y1) {
    return `<path d="${rect(x1, y0, 24, y1 - y0, 11, 1.5, 18)}" fill="${col}"/><path d="${rect(x2, y0, 24, y1 - y0, 12, 1.5, 18)}" fill="${col}"/>` +
      `<ellipse cx="${x1 + 8}" cy="${y1 + 4}" rx="22" ry="11" fill="${shoe}"/><ellipse cx="${x2 + 16}" cy="${y1 + 4}" rx="22" ry="11" fill="${shoe}"/>`;
  }
  const chars = {
    productor: (hy) => `<svg viewBox="0 0 200 420" width="200" height="420">` + open +
      legs("#4E5652", "#5A3A22", 70, 106, 280, 398) +
      pose("#6FA84A", [66, 134], 186, hy) +
      `<path d="${rect(56, 168, 88, 128, 21, 2.5, 20)}" fill="#6FA84A"/>` +
      `<path d="M70,170 L70,296 M100,170 L100,296 M130,170 L130,296 M56,214 L144,214 M56,256 L144,256" stroke="#4F8A33" stroke-width="5" opacity=".7"/>` +
      `<rect x="88" y="150" width="24" height="24" fill="${skin2}"/>` +
      `<circle cx="100" cy="118" r="42" fill="${skin}"/>` + face(100, 124) +
      `<path d="M57,108 Q60,66 100,64 Q140,66 143,108 Z" fill="#A0764B"/><path d="M120,104 Q160,100 176,112 Q150,118 120,114 Z" fill="#6B4A2E"/><circle cx="100" cy="66" r="6" fill="#6B4A2E"/>` +
      close + `</svg>`,
    asesora: (hy) => `<svg viewBox="0 0 200 420" width="200" height="420">` + open +
      `<path d="M126,96 Q170,110 158,180 Q150,150 128,132 Z" fill="#3A2A22"/>` +
      legs("#4E5652", "#3A2A22", 72, 104, 282, 398) +
      pose("#F3E9D2", [66, 134], 186, hy) +
      `<path d="${rect(58, 168, 84, 120, 31, 2, 20)}" fill="#F3E9D2"/>` +
      `<path d="M58,172 L90,172 L96,290 L58,290 Z M110,172 L142,172 L142,290 L104,290 Z" fill="#208471"/>` +
      `<rect x="112" y="200" width="18" height="5" fill="#F3E9D2" opacity=".8"/>` +
      `<rect x="89" y="150" width="22" height="24" fill="${skin2}"/>` +
      `<circle cx="100" cy="118" r="41" fill="${skin}"/>` + face(100, 124) +
      `<path d="M58,116 Q56,70 100,70 Q146,70 142,116 Q130,90 100,92 Q74,92 58,116 Z" fill="#3A2A22"/>` +
      close + `</svg>`,
    laboratorista: (hy) => `<svg viewBox="0 0 200 420" width="200" height="420">` + open +
      legs("#4E5652", "#2B211A", 74, 104, 300, 398) +
      pose("#FFFDF6", [64, 136], 186, hy) +
      `<path d="${jagPath([[58, 168], [142, 168], [150, 328], [50, 328]], 41, 2, 20)}" fill="#FFFDF6"/>` +
      `<path d="M100,170 L100,328 M86,170 L100,206 L114,170" stroke="#D8CDB4" stroke-width="4" fill="none"/>` +
      `<rect x="116" y="220" width="10" height="30" rx="4" fill="#22BC9F"/>` +
      `<rect x="89" y="150" width="22" height="22" fill="${skin2}"/>` +
      `<circle cx="100" cy="118" r="41" fill="${skin}"/>` + face(100, 124) +
      `<circle cx="87" cy="124" r="11" stroke="#2B211A" stroke-width="3" fill="none"/><circle cx="113" cy="124" r="11" stroke="#2B211A" stroke-width="3" fill="none"/><path d="M98,124 L102,124" stroke="#2B211A" stroke-width="3"/>` +
      `<path d="M59,112 Q58,72 100,72 Q142,72 141,112 Q128,92 100,94 Q72,92 59,112 Z" fill="#7A4E2C"/><circle cx="100" cy="68" r="16" fill="#7A4E2C"/>` +
      close + `</svg>`,
    familia: (hy) => `<svg viewBox="0 0 300 420" width="300" height="420">` + open +
      legs("#6B4A2E", "#2B211A", 72, 104, 282, 398) +
      `<g class="pa"><path d="M66,186 Q22,176 20,102" stroke="#1BAE70" stroke-width="22" fill="none" stroke-linecap="round"/><circle cx="20" cy="100" r="13" fill="${skin}"/></g>` +
      `<g class="pb"><path d="M66,186 Q36,216 8,${hy}" stroke="#1BAE70" stroke-width="22" fill="none" stroke-linecap="round"/><circle cx="8" cy="${hy}" r="13" fill="${skin}"/></g>` +
      `<path d="M134,186 Q164,216 196,244" stroke="#1BAE70" stroke-width="22" fill="none" stroke-linecap="round"/><circle cx="196" cy="244" r="13" fill="${skin}"/>` +
      `<path d="${rect(58, 168, 84, 124, 51, 2, 20)}" fill="#1BAE70"/>` +
      `<rect x="89" y="150" width="22" height="22" fill="${skin2}"/>` +
      `<circle cx="100" cy="118" r="41" fill="${skin}"/>` + face(100, 124) +
      `<path d="M60,118 Q52,66 100,68 Q150,66 140,118 Q132,84 100,86 Q68,84 60,118 Z" fill="#5A3A22"/>` +
      // nene
      `<path d="${rect(206, 330, 18, 66, 61, 1.2, 14)}" fill="#4E5652"/><path d="${rect(232, 330, 18, 66, 62, 1.2, 14)}" fill="#4E5652"/>` +
      `<ellipse cx="212" cy="400" rx="16" ry="8" fill="#2B211A"/><ellipse cx="246" cy="400" rx="16" ry="8" fill="#2B211A"/>` +
      `<path d="M204,268 Q180,256 196,244" stroke="#22BC9F" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M252,266 Q278,246 290,224" stroke="#22BC9F" stroke-width="16" fill="none" stroke-linecap="round"/><circle cx="290" cy="222" r="11" fill="${skin}"/>` +
      `<path d="${rect(200, 258, 58, 80, 63, 1.5, 16)}" fill="#22BC9F"/><path d="M210,290 L248,290 L248,338 L210,338 Z" fill="#A0764B"/>` +
      `<circle cx="229" cy="226" r="31" fill="${skin}"/>` + face(229, 230, 0.75) +
      `<path d="M199,220 Q200,190 229,190 Q258,190 259,220 Q244,202 229,204 Q212,202 199,220 Z" fill="#A0764B"/>` +
      close + `</svg>`,
    lombriz: () => `<svg viewBox="0 0 220 120" width="220" height="120">` + open +
      `<path d="M18,96 Q50,52 84,92 Q118,128 150,84 Q166,62 176,56" stroke="#C98A72" stroke-width="34" fill="none" stroke-linecap="round"/>` +
      `<path d="M44,70 l10,14 M70,72 l-2,16 M100,104 l6,-14 M126,106 l-4,-16 M148,84 l14,6" stroke="#A86A55" stroke-width="4" stroke-linecap="round"/>` +
      `<circle cx="184" cy="50" r="26" fill="#D49A82"/>` +
      `<circle cx="176" cy="46" r="4.5" fill="${eye}"/><circle cx="194" cy="46" r="4.5" fill="${eye}"/><path d="M178,58 Q186,65 194,58" stroke="${eye}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      `<ellipse cx="168" cy="56" rx="5" ry="3.5" fill="${cheek}"/><ellipse cx="202" cy="56" rx="5" ry="3.5" fill="${cheek}"/>` +
      close + `</svg>`
  };
  // plant at a growth stage (1-4): base at (30, 200) in a 60x200 box
  function plant(stage, seed) {
    const h = [0, 34, 74, 122, 182][stage]; const r = mulberry32(seed);
    let s = `<path d="M30,200 Q${28 + r() * 4},${200 - h / 2} 30,${200 - h}" stroke="#4F8A33" stroke-width="${stage > 2 ? 6 : 4}" fill="none" stroke-linecap="round"/>`;
    const n = stage * 2;
    for (let i = 0; i < n; i++) {
      const y = 200 - h * (0.25 + 0.7 * i / Math.max(1, n - 1)); const side = i % 2 ? 1 : -1; const L = 14 + stage * 5 - i * 1.2;
      s += `<path d="M30,${y} Q${30 + side * L * 0.6},${y - L * 0.9} ${30 + side * L * 1.15},${y - L * 0.35} Q${30 + side * L * 0.5},${y - L * 0.1} 30,${y}" fill="${i % 3 ? '#6FA84A' : '#5E9A3C'}"/>`;
    }
    if (stage === 4) s += `<path d="M30,${200 - h} l-6,-16 M30,${200 - h} l0,-20 M30,${200 - h} l7,-15" stroke="#C9A25C" stroke-width="3" stroke-linecap="round"/><ellipse cx="37" cy="${200 - h * 0.55}" rx="6" ry="14" fill="#E2C878" transform="rotate(20 37 ${200 - h * 0.55})"/>`;
    return s;
  }
  window.paper = { mulberry32, noise, jagPath, rect, band, chars, plant, step: (t, fps) => Math.floor(t * (fps || 12) + 1e-6) / (fps || 12) };
})();
