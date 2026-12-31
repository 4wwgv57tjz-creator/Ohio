// Kulissene bak slagmarken: himmel, horisont og bakke for hvert terreng, og egne kulisser for noen av planetene.
// Alt er flate silhuetter uten kontur, så troppene (med tykk kontur) står tydelig fram.
// Horisontstripa har viewBox 0 0 400 130, og bunnen (y = 130) er horisonten.

export const seeded = (seed) => () => { seed = (seed + 0x6d2b79f5) >>> 0; let x = seed; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const f1 = (x) => x.toFixed(1);
const P = (d, c, o = 1) => `<path d="${d}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
const C = (x, y, r, c, o = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;

// Myke åser: en bølgelinje fra venstre til høyre
function hills(rnd, base, amp, c, n = 5) {
  let d = `M-10 130V${f1(base)}`;
  const w = 420 / n;
  for (let i = 0; i < n; i++) {
    const x = -10 + i * w, h = base - amp * (0.4 + rnd() * 0.6), e = base - amp * rnd() * 0.35;
    d += `C${f1(x + w * 0.3)} ${f1(h)} ${f1(x + w * 0.7)} ${f1(h)} ${f1(x + w)} ${f1(e)}`;
  }
  return P(d + 'V130z', c);
}
function peaks(rnd, base, amp, c, snow, n = 6) {
  let out = '';
  const w = 400 / n;
  for (let i = -1; i <= n; i++) {
    const x = i * w + rnd() * 20, h = base - amp * (0.55 + rnd() * 0.45), half = w * (0.8 + rnd() * 0.35);
    out += P(`M${f1(x - half)} 130L${f1(x)} ${f1(h)}L${f1(x + half)} 130z`, c);
    if (snow) { const k = 0.28; out += P(`M${f1(x)} ${f1(h)}L${f1(x + half * k)} ${f1(h + (130 - h) * k)}l${f1(-half * k * 0.5)} -5 ${f1(-half * k * 0.5)} 7 ${f1(-half * k * 0.5)} -6 ${f1(-half * k * 0.5)} 4z`, snow); }
  }
  return out;
}
function skyline(rnd, base, hMin, hMax, c, win, n = 15) {
  let out = '';
  let x = -8;
  while (x < 402) {
    const w = 400 / n * (0.7 + rnd() * 0.7), h = hMin + rnd() * (hMax - hMin), y = base - h, kind = rnd();
    out += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w + 0.6)}" height="${f1(h + 4)}" fill="${c}"/>`;
    if (kind < 0.22) out += P(`M${f1(x)} ${f1(y)}l${f1(w / 2)} -10 ${f1(w / 2)} 10z`, c);
    else if (kind < 0.4) out += `<rect x="${f1(x + w / 2 - 0.8)}" y="${f1(y - 13)}" width="1.6" height="13" fill="${c}"/>`;
    if (win) for (let wy = y + 6; wy < base - 4; wy += 8) for (let wx = x + 3; wx < x + w - 4; wx += 6) if (rnd() < 0.5) out += `<rect x="${f1(wx)}" y="${f1(wy)}" width="2.6" height="3.6" fill="${win}" opacity="${f1(0.4 + rnd() * 0.6)}"/>`;
    x += w;
  }
  return out;
}
const pine = (x, y, s, c) => P(`M${f1(x)} ${f1(y - 30 * s)}l${f1(9 * s)} ${f1(14 * s)}h${f1(-4 * s)}l${f1(8 * s)} ${f1(15 * s)}h${f1(-26 * s)}l${f1(8 * s)} ${f1(-15 * s)}h${f1(-4 * s)}z`, c);
const roundTree = (x, y, s, c, trunk) => `<rect x="${f1(x - 1.6 * s)}" y="${f1(y - 12 * s)}" width="${f1(3.2 * s)}" height="${f1(12 * s)}" fill="${trunk}"/>${C(x, y - 20 * s, 11 * s, c)}${C(x - 8 * s, y - 14 * s, 7.5 * s, c)}${C(x + 8 * s, y - 14 * s, 7.5 * s, c)}`;
const palm = (x, y, s, c, trunk) => `<path d="M${f1(x)} ${f1(y)}q${f1(5 * s)} ${f1(-18 * s)} ${f1(3 * s)} ${f1(-34 * s)}" fill="none" stroke="${trunk}" stroke-width="${f1(3.4 * s)}" stroke-linecap="round"/>${[[-20, -4], [-14, -14], [2, -17], [17, -11], [21, 1]].map(([dx, dy]) => `<path d="M${f1(x + 3 * s)} ${f1(y - 34 * s)}q${f1(dx * 0.6 * s)} ${f1((dy - 8) * s)} ${f1(dx * s)} ${f1((dy + 7) * s)}q${f1(-dx * 0.45 * s)} ${f1(-9 * s)} ${f1(-dx * s)} ${f1((-dy - 7) * s)}" fill="${c}"/>`).join('')}`;
const cactus = (x, y, s, c) => `<path d="M${f1(x)} ${f1(y)}v${f1(-30 * s)}M${f1(x)} ${f1(y - 11 * s)}h${f1(-9 * s)}v${f1(-9 * s)}M${f1(x)} ${f1(y - 15 * s)}h${f1(9 * s)}v${f1(-9 * s)}" fill="none" stroke="${c}" stroke-width="${f1(5 * s)}" stroke-linecap="round" stroke-linejoin="round"/>`;
const waves = (y, c, o = 1) => `<path class="sc-wave" d="M-40 ${y}q10-4 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity="${o}"/>`;
const starsBg = (rnd, n = 60, h = 128) => { let o = ''; for (let i = 0; i < n; i++) o += C(rnd() * 400, rnd() * h, 0.5 + rnd() * 1.1, '#fff', 0.35 + rnd() * 0.65); return o; };
const planetBg = (x, y, r, c, ring) => `${C(x, y, r, c)}${C(x - r * 0.3, y - r * 0.3, r * 0.62, '#fff', 0.14)}${ring ? `<ellipse cx="${x}" cy="${y}" rx="${r * 1.7}" ry="${r * 0.42}" fill="none" stroke="${ring}" stroke-width="${f1(r * 0.16)}" opacity=".8" transform="rotate(-16 ${x} ${y})"/>` : ''}`;
const crater = (x, y, rx, c, o) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(rx * 0.28)}" fill="${c}" opacity="${o}"/>`;

// Hvert terreng: [himmel øverst, himmel ved horisonten, bakke ved horisonten, bakke nederst, stripa på bakken, tegning]
const T = {
  city: { sky: ['#6f6bd1', '#ffc3a6'], ground: ['#a9afc2', '#8088a0'], lane: '#959db3', art: (r) => skyline(r, 130, 46, 108, '#9a86cf', '', 13) + skyline(r, 130, 22, 70, '#5f56a6', '#ffe28a', 14) },
  plains: { sky: ['#5fb8f5', '#fff2c4'], ground: ['#a8dc6a', '#74bb45'], lane: '#93cc58', art: (r) => hills(r, 104, 34, '#bfe6a0', 4) + hills(r, 118, 22, '#93cf6c', 5)
    + `<g transform="translate(64 116)">${P('M-15 0v-20l15-11 15 11v20z', '#d9675f')}${P('M-18-19L0-33l18 14-3 3L0-28l-15 12z', '#a7443f')}<rect x="-5" y="-12" width="10" height="12" fill="#fff" opacity=".75"/></g>`
    + `<g transform="translate(306 118)">${P('M-5 0l3-36h4l3 36z', '#f1ead8')}<g class="sc-spin" style="transform-origin:0 -37px">${[0, 90, 180, 270].map((a) => `<path d="M-2-37l1-24h5l-2 24z" fill="#c9b79a" transform="rotate(${a} 0 -37)"/>`).join('')}</g></g>`
    + [128, 152, 226, 372].map((x) => `<ellipse cx="${x}" cy="125" rx="9" ry="6" fill="#ecc65e"/>${C(x, 125, 2.4, '#c99b34')}`).join('') },
  forest: { sky: ['#4fb3c9', '#e2f7c9'], ground: ['#86c45c', '#549a3c'], lane: '#74b24e', art: (r) => { let o = hills(r, 106, 26, '#a4d6a0', 5); for (let i = 0; i < 26; i++) o += pine(i * 16.5 - 4 + r() * 8, 124 + r() * 3, 1 + r() * 0.7, '#6fb380'); for (let i = 0; i < 17; i++) { const x = i * 25.5 - 4 + r() * 10; o += r() < 0.6 ? pine(x, 131, 1.35 + r() * 0.6, '#3f8a56') : roundTree(x, 131, 1.3 + r() * 0.4, '#4c9a4e', '#6b4a35'); } return o; } },
  swamp: { sky: ['#6f9d8c', '#e6e2a4'], ground: ['#8ea866', '#5f7f48'], lane: '#7f9a59', art: (r) => { let o = hills(r, 112, 18, '#a9bf8d', 5); for (let i = 0; i < 9; i++) { const x = 14 + i * 47 + r() * 16, s = 0.8 + r() * 0.5; o += `<path d="M${f1(x)} 131q${f1(3 * s)}-20 0-44M${f1(x)} ${f1(131 - 28 * s)}q12-6 14-18M${f1(x)} ${f1(131 - 36 * s)}q-10-5-13-15" fill="none" stroke="#5a6a4d" stroke-width="${f1(4 * s)}" stroke-linecap="round"/>`; } for (let i = 0; i < 40; i++) { const x = r() * 400, h = 10 + r() * 16; o += `<path d="M${f1(x)} 131v${f1(-h)}" stroke="#5f8a45" stroke-width="2" stroke-linecap="round"/>${r() < 0.4 ? `<rect x="${f1(x - 1.8)}" y="${f1(131 - h - 5)}" width="3.6" height="8" rx="1.8" fill="#7a5230"/>` : ''}`; } return o + `<rect x="0" y="100" width="400" height="12" fill="#fff" opacity=".22" rx="6"/><rect x="60" y="114" width="260" height="8" fill="#fff" opacity=".2" rx="4"/>`; } },
  mountain: { sky: ['#5aa9ee', '#e8f6ff'], ground: ['#b9c0a0', '#8d9a76'], lane: '#a7af8e', art: (r) => peaks(r, 120, 116, '#b7c6de', '#ffffff', 5) + peaks(r, 126, 78, '#8a9dbd', '#eef5ff', 7) + hills(r, 124, 14, '#9fb389', 6) },
  coast: { sky: ['#53b5f4', '#fff0cf'], ground: ['#f3dca2', '#dcb96f'], lane: '#e6c988', art: (r) => `<rect y="92" width="400" height="40" fill="#4aa8e0"/><rect y="92" width="400" height="7" fill="#8fd0f2"/>${waves(106, '#bfe6fa', 0.9)}${waves(118, '#d9f2ff', 0.9)}`
    + P('M300 130q2-40 24-44t30 14q18-4 24 10t26 20z', '#c5a676') + `<g transform="translate(330 88)">${P('M-7 0l2.4-42h9.2L7 0z', '#fff')}${P('M-6 -14l1-12h10l1 12zM-4.7-36l.4-6h8.6l.4 6z', '#e5605f')}<rect x="-5.5" y="-51" width="11" height="9" fill="#ffe27a"/>${P('M-8-51L0-60l8 9z', '#b3423f')}</g>`
    + `<g class="sc-sail"><path d="M70 100h38l-7 9H77z" fill="#a4573a"/><path d="M90 98V66l20 32zM87 98V72L72 98z" fill="#fff"/></g>` },
  islands: { sky: ['#3fc0e8', '#fff3c2'], ground: ['#f6e3ae', '#e2c07c'], lane: '#ecd093', art: (r) => `<rect y="90" width="400" height="42" fill="#35bcd2"/><rect y="90" width="400" height="6" fill="#8de6ec"/>${waves(104, '#c7f7f6', 0.9)}${waves(117, '#e4fdfb', 0.9)}`
    + `<ellipse cx="92" cy="103" rx="46" ry="8" fill="#f2dc9a"/>${palm(84, 101, 1.15, '#3f9f5a', '#9a6b43')}${palm(104, 102, 0.85, '#4cb36a', '#9a6b43')}<ellipse cx="300" cy="99" rx="60" ry="8" fill="#e9d08a"/>${P('M262 98q12-34 36-36t34 14 26 22z', '#5cae62')}${palm(278, 97, 0.8, '#3f9f5a', '#9a6b43')}` },
  desert: { sky: ['#ff9a5c', '#ffe9b8'], ground: ['#f6d58c', '#e0ad5b'], lane: '#ecc377', art: (r) => `${C(292, 62, 24, '#fff3c9', 0.9)}` + P('M18 130V78h12v-9h56v8h14v53zM246 130V92h16v-10h40v11h12v37z', '#e59a63') + P('M150 130l48-52 48 52zM214 130l30-32 32 32z', '#eeb673') + P('M198 78l48 52h-30z', '#d79a5c') + hills(r, 122, 20, '#f3c67b', 4) + cactus(120, 129, 0.9, '#5f9a4f') + cactus(338, 130, 1.15, '#5f9a4f') + cactus(28, 131, 0.7, '#5f9a4f') },
  jungle: { sky: ['#3fb59a', '#e8f7bf'], ground: ['#7fc057', '#4b8f38'], lane: '#6bad4a', art: (r) => { let o = hills(r, 90, 34, '#a6d99a', 4) + P('M168 130V96h8V84h8V72h32v12h8v12h8v34z', '#b9b58a', 0.9) + `<rect x="192" y="100" width="16" height="30" fill="#7f7b5a"/>`; for (let i = 0; i < 13; i++) o += roundTree(i * 34 + r() * 12 - 6, 131, 1.25 + r() * 0.5, i % 2 ? '#3f8f4a' : '#54a657', '#6b4a35'); return o + palm(56, 130, 1.5, '#2f7d3f', '#7a5230') + palm(342, 130, 1.6, '#2f7d3f', '#7a5230'); } },
  ice: { sky: ['#5fa8dd', '#eafcff'], ground: ['#f4fbff', '#c9e4f4'], lane: '#dcf0fa', snow: true, art: (r) => `<path d="M0 34q80-30 160-6t240-10v26q-120 14-220-4T0 62z" fill="#8df0c8" opacity=".4"/><path d="M0 60q110-20 200 0t200-8v14q-110 12-200-2T0 76z" fill="#b8a4ff" opacity=".34"/>` + peaks(r, 126, 74, '#bfe0f3', '#ffffff', 6) + P('M36 130l14-34 20-10 12 20 16 24zM300 130l8-24 22-16 18 14 10 26z', '#8fc6e6') + P('M50 96l20-10 4 18-14 6zM308 106l22-16 2 20z', '#dff4ff') },
  crater: { sky: ['#0f0b2e', '#3a2c78'], ground: ['#cfc9de', '#9d96b6'], lane: '#bab3cd', space: true, art: (r) => starsBg(r, 70) + planetBg(318, 40, 24, '#4fa3ff') + P('M302 30q10-6 16 2t14-2q4 8-4 12t-18 2-8-14zM318 54q8-4 14 0-6 8-14 6z', '#5fc94a', 0.9) + hills(r, 116, 26, '#8f88ab', 5) + hills(r, 126, 14, '#b5aeca', 6) },
  gas: { sky: ['#7a3f8f', '#ffb877'], ground: ['#ffcf98', '#e39a5f'], lane: '#f3b87c', space: true, art: (r) => starsBg(r, 24, 50) + `<path d="M0 58q100-16 200 0t200-4v22q-100 14-200 0T0 80z" fill="#ffd9a6" opacity=".8"/><path d="M0 82q90 14 200-2t200 6v18q-110 10-210-2T0 102z" fill="#e58f66" opacity=".85"/><path d="M0 104q120-12 220 2t180-6v32H0z" fill="#ffc48a"/><ellipse cx="292" cy="92" rx="34" ry="13" fill="#c65b46"/><ellipse cx="292" cy="92" rx="21" ry="7.5" fill="#e98a6a"/>` },
  space: { sky: ['#0b0826', '#4a2f8f'], ground: ['#8f86c4', '#5d5596'], lane: '#7c73b4', space: true, art: (r) => starsBg(r, 90) + planetBg(76, 48, 22, '#ff9e6b', '#ffe0b0') + planetBg(332, 74, 12, '#8fd3ff') + P('M0 130v-12h40l8-9h64l8 9h52v-8h56v8h64l8-9h52l8 9h40v12z', '#3d3570') + [30, 70, 118, 160, 214, 262, 300, 352, 384].map((x) => C(x, 124, 1.8, '#7ffcff', 0.9)).join('') },
};
// Egne kulisser for planetene i Alien-galaksen
const PLANET_ART = {
  zorg: { ...T.swamp, sky: ['#173f2a', '#a6f08b'], ground: ['#a7ea7d', '#5fb34b'], lane: '#86d065', space: true, art: (r) => starsBg(r, 26, 50) + [40, 118, 214, 290, 362].map((x, i) => P(`M${x - 26} 130q-4-${40 + i * 7} 14-${50 + i * 6}t22 ${10}q14 8 12 ${40 + i * 5}z`, i % 2 ? '#4f9f45' : '#6cc257')).join('') + [60, 180, 330].map((x, i) => C(x, 92 + i * 6, 6, '#d6ffb8', 0.8)).join('') },
  krystallia: { ...T.crater, sky: ['#1f0f4a', '#c9a6ff'], ground: ['#dccaff', '#a489de'], lane: '#c4acf0', space: true, art: (r) => { let o = starsBg(r, 50); for (let i = 0; i < 12; i++) { const x = i * 36 + r() * 16, h = 34 + r() * 58, w = 9 + r() * 9; o += P(`M${f1(x - w)} 130l${f1(w * 0.4)} ${f1(-h * 0.8)}L${f1(x)} ${f1(130 - h)}l${f1(w * 0.6)} ${f1(h * 0.24)}l${f1(w * 0.4)} ${f1(h * 0.76)}z`, ['#9a78e8', '#7fd8ff', '#c78dff'][i % 3]) + P(`M${f1(x)} ${f1(130 - h)}l${f1(w * 0.6)} ${f1(h * 0.24)}l${f1(w * 0.4)} ${f1(h * 0.76)}H${f1(x)}z`, '#fff', 0.26); } return o; } },
  godteri: { ...T.plains, sky: ['#ff8fc8', '#fff0d9'], ground: ['#ffc4e2', '#ff93c4'], lane: '#ffaed5', space: true, art: (r) => hills(r, 110, 30, '#ffd9ec', 4) + hills(r, 122, 18, '#c9f2e2', 5) + [[52, '#ff5d8f'], [146, '#7a5cff'], [262, '#2fc4b2'], [352, '#ff9f1c']].map(([x, c], i) => `<rect x="${x - 2}" y="${70 + (i % 2) * 14}" width="4" height="62" fill="#fff"/>${C(x, 62 + (i % 2) * 14, 17, c)}<path d="M${x} ${62 + (i % 2) * 14}m-10 0a10 10 0 0 1 20 0a7 7 0 0 1-14 0a4 4 0 0 1 8 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`).join('') + [100, 206, 312].map((x) => `<path d="M${x} 131v-30q0-11 10-11t10 11v4" fill="none" stroke="#fff" stroke-width="6"/><path d="M${x} 131v-30q0-11 10-11t10 11v4" fill="none" stroke="#ff5d6e" stroke-width="6" stroke-dasharray="5 6"/>`).join('') },
  magmus: { ...T.desert, sky: ['#2b0d1f', '#ff7a3d'], ground: ['#7a4350', '#4b2a3c'], lane: '#693a49', space: true, ember: true, art: (r) => starsBg(r, 26, 46) + P('M40 130l44-74h26l46 74zM232 130l52-90h28l56 90z', '#4b2436') + P('M84 56h26l-6 12-7-5-6 7zM284 40h28l-5 14-8-6-8 8z', '#ffb03a') + P('M94 68l8 62h-10zM296 54l12 76h-14z', '#ff6a2b') + hills(r, 124, 14, '#6a3345', 6) + `<rect y="124" width="400" height="7" fill="#ff7a2e"/><rect y="124" width="400" height="2.4" fill="#ffd05a"/>` },
  blobbus: { ...T.islands, sky: ['#132a6b', '#8fd8ff'], ground: ['#8fd0ff', '#4a93dc'], lane: '#74bdf0', space: true, art: (r) => starsBg(r, 34, 60) + planetBg(330, 34, 14, '#ffd98a') + `<rect y="84" width="400" height="48" fill="#2f7fe0"/>${waves(94, '#9fd4ff', 0.9)}${waves(108, '#c4e6ff', 0.9)}${waves(121, '#e0f3ff', 0.9)}` + [[70, 26], [196, 34], [300, 22]].map(([x, h]) => P(`M${x - 24} 100q2-${h} 24-${h}t24 ${h}z`, '#58a9ff') + C(x - 6, 100 - h * 0.5, 4, '#fff', 0.5)).join('') },
  robotron: { ...T.city, sky: ['#141b3a', '#7f9fd6'], ground: ['#aab6cd', '#7885a3'], lane: '#939fbb', space: true, art: (r) => starsBg(r, 40, 70) + skyline(r, 130, 50, 104, '#4c5a86', '', 11) + skyline(r, 130, 20, 66, '#2c3560', '#7ffcff', 12) + [66, 210, 338].map((x) => `<path d="M${x} 66v-18" stroke="#2c3560" stroke-width="3"/>${C(x, 45, 4.4, '#ff5d6e')}`).join('') },
  mothership: { ...T.space, sky: ['#17062b', '#7a2a86'], ground: ['#6d5a8f', '#3f3163'], lane: '#5d4b7f', space: true, art: (r) => starsBg(r, 60) + planetBg(70, 40, 16, '#ff7ad1', '#ffd23f') + P('M0 130V84q60-26 200-26t200 26v46z', '#2b1c4d') + P('M0 96q70-24 200-24t200 24v9q-80-22-200-22T0 105z', '#4a3179') + [22, 62, 104, 148, 200, 252, 296, 338, 378].map((x, i) => `<ellipse cx="${x}" cy="${(112 - Math.sin((x / 400) * Math.PI) * 9).toFixed(0)}" rx="10" ry="6.4" fill="${i % 2 ? '#ffd23f' : '#7ffcff'}" opacity=".85"/>`).join('') },
};

// Kulissen for et område: fargene som CSS-variabler og horisontstripa som SVG
export function sceneFor(region) {
  const s = PLANET_ART[region.id] || T[region.terrain] || T.plains;
  return s;
}
export function sceneHTML(region) {
  const s = sceneFor(region);
  const rnd = seeded(hash(region.id));
  // småting på bakken: gresstuster, steiner eller kratre
  let bits = '';
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 400, y = 8 + rnd() * 250, k = 0.5 + (y / 260) * 0.8;
    if (s.space || region.terrain === 'crater') bits += crater(x, y, 6 + rnd() * 12 * k, '#1b1340', 0.1);
    else if (region.terrain === 'city' || region.terrain === 'desert' || region.terrain === 'coast' || region.terrain === 'islands' || region.terrain === 'ice') bits += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1((3 + rnd() * 6) * k)}" ry="${f1((1.2 + rnd() * 1.6) * k)}" fill="${region.terrain === 'ice' ? '#a9cfe6' : '#1b1340'}" opacity="${region.terrain === 'ice' ? 0.5 : 0.1}"/>`;
    else bits += `<path d="M${f1(x)} ${f1(y)}q${f1(-2 * k)} ${f1(-5 * k)} ${f1(-4 * k)} ${f1(-7 * k)}M${f1(x)} ${f1(y)}v${f1(-9 * k)}M${f1(x)} ${f1(y)}q${f1(2 * k)} ${f1(-5 * k)} ${f1(5 * k)} ${f1(-6 * k)}" fill="none" stroke="#1d5a1c" stroke-width="${f1(1.7 * k)}" stroke-linecap="round" opacity=".28"/>`;
  }
  return `<div class="bg-sky" style="background:linear-gradient(${s.sky[0]},${s.sky[1]})"></div>
    <svg class="bg-far" viewBox="0 0 400 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s.art(rnd)}</svg>
    <div class="bg-ground" style="background:linear-gradient(${s.ground[0]},${s.ground[1]})"><svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${bits}</svg></div>`;
}

// Været på slagmarken (tegnes av battlefx.js)
const WEATHER_OF = { ice: 'snow', forest: 'leaf', jungle: 'leaf', desert: 'dust', swamp: 'spore' };
const PLANET_WEATHER = { zorg: 'spore', krystallia: '', godteri: 'candy', magmus: 'ember', blobbus: '', robotron: '', mothership: '', mars: 'dust', neptune: 'snow' };
export const weatherFor = (region) => PLANET_WEATHER[region.id] ?? WEATHER_OF[region.terrain] ?? '';

// Festningsverk i korridorene: bunker, luftvern og kystbatteri. De peker mot venstre (mot troppene dine).
const K = '#2b2350';
const sw = (w = 3.6) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const PROP = {
  bunker: (c) => `<path d="M14 88V64q0-28 38-28t38 28v24z" fill="${c.wall}" ${sw()}/><path d="M30 44q10-6 22-6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
    <path d="M20 58h42v12H20z" fill="${K}"/><path d="M2 61h28v6H2z" fill="${c.gun}" ${sw(3)}/><path d="M62 88V72h14v16" fill="${c.dark}" ${sw(3)}/>
    <path d="M6 90q0-9 9-9t10 9zM22 90q0-9 9-9t10 9zM38 90q0-9 9-9t10 9z" fill="${c.bag}" ${sw(3)}/><path d="M14 90q0-8 8-8t8 8zM30 90q0-8 8-8t8 8z" fill="${c.bag}" ${sw(3)} transform="translate(0 -8)"/>
    <path d="M74 37V16" ${sw(3)}/><path d="M74 16l16 5-16 6z" fill="#e5484d" ${sw(2.6)}/>`,
  aa: (c) => `<path d="M28 88l14-20h20l14 20z" fill="${c.dark}" ${sw()}/><path d="M22 88h60" ${sw(5)}/>
    <g transform="rotate(38 52 58)"><rect x="-6" y="44" width="52" height="7" rx="2" fill="${c.gun}" ${sw(3)}/><rect x="-6" y="57" width="52" height="7" rx="2" fill="${c.gun}" ${sw(3)}/><path d="M-10 42h8v11h-8zM-10 55h8v11h-8z" fill="${c.wall}" ${sw(2.6)}/></g>
    <circle cx="54" cy="58" r="15" fill="${c.wall}" ${sw()}/><circle cx="54" cy="58" r="6" fill="${c.dark}" ${sw(2.6)}/>
    <path d="M72 62q16-2 16-18" fill="none" ${sw(3)}/><path d="M78 40q10-10 18 2-8 8-18-2z" fill="#fff" ${sw(2.6)}/>`,
  coast: (c) => `<path d="M12 88V72h76v16z" fill="${c.wall}" ${sw()}/><path d="M22 80h.1M40 80h.1M58 80h.1M76 80h.1" ${sw(4.6)}/>
    <path d="M38 72q0-30 26-30t26 30z" fill="${c.dark}" ${sw()}/><path d="M54 46L6 34l-2 12 46 14z" fill="${c.gun}" ${sw()}/><path d="M8 32l-4 16-6-2 4-16z" fill="${c.wall}" ${sw(3)}/>
    <path d="M52 52q8-5 18-3" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/><circle cx="68" cy="62" r="5" fill="#e5484d" ${sw(2.6)}/>`,
};
export const propArt = (kind, alien = false) => (PROP[kind] ? `<svg viewBox="-12 0 112 100" class="prop-art" aria-hidden="true">${PROP[kind](alien ? { wall: '#b39dff', dark: '#5a3f9c', gun: '#7ffcff', bag: '#7be05c' } : { wall: '#c3c9d6', dark: '#7f889c', gun: '#5c6478', bag: '#dcc48a' })}</svg>` : '');

// ---------- horisonten bak byen (basen), ett bilde per kapittel ----------
// Flisa er 400×130 og speilvendes annenhver gang, så ingenting unikt (planeter, skrift) kan stå her.
const TOWN_FAR = [
  (r) => T.plains.art(r),
  (r) => skyline(r, 116, 12, 54, '#f0bd8c', '', 17) + hills(r, 110, 24, '#d9dc96', 4) + [30, 92, 160, 238, 310, 374].map((x, i) => roundTree(x, 124 + (i % 2) * 3, 0.8 + (i % 3) * 0.2, '#93c46a', '#8a6a48')).join('') + hills(r, 124, 14, '#b2d67c', 6),
  (r) => T.mountain.art(r),
  (r) => T.jungle.art(r),
  (r) => skyline(r, 128, 44, 100, '#a4cdf2', '', 14) + skyline(r, 130, 20, 62, '#78aee0', '#fff3b8', 15) + hills(r, 126, 10, '#8ecb84', 6),
  (r) => peaks(r, 122, 70, '#4b3f8f', '', 6) + hills(r, 114, 30, '#6a5cb0', 5) + hills(r, 125, 14, '#a59cc9', 6),
  (r) => [26, 84, 150, 214, 282, 344].map((x, i) => P(`M${x - 13} 130q-3-${46 + (i % 3) * 16} 8-${66 + (i % 3) * 18}q5-9 10 0 11 ${20 + (i % 3) * 16} 8 ${66 + (i % 3) * 18}z`, i % 2 ? '#7a2d92' : '#92409f') + C(x - 1, 74 - (i % 3) * 18, 5, '#ffd1f7', 0.75)).join('') + hills(r, 118, 22, '#a14bb4', 5),
];
export function townFar(era) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 130" width="400" height="130">${TOWN_FAR[era](seeded(hash('town' + era)))}</svg>`;
}
// Det som henger på himmelen over basen i romkapitlene
export function townSky(era) {
  if (era === 5) return `<svg class="ts-planet" viewBox="0 0 80 80" aria-hidden="true">${planetBg(40, 40, 26, '#4fa3ff')}${P('M24 30q10-6 16 2t14-2q4 8-4 12t-18 2-8-14zM40 54q8-4 14 0-6 8-14 6z', '#5fc94a')}<circle cx="40" cy="40" r="26" fill="none" stroke="#2b2350" stroke-width="2.5"/></svg>`;
  if (era === 6) return `<svg class="ts-planet" viewBox="0 0 110 80" aria-hidden="true">${planetBg(55, 40, 21, '#ff7ad1', '#ffd23f')}<circle cx="55" cy="40" r="21" fill="none" stroke="#2b2350" stroke-width="2.5"/></svg>`;
  return '';
}
