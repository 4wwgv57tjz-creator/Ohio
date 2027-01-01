// Slagmarken: tropper, skudd, eksplosjoner og sjefer tegnes på et lerret (canvas) oppå kulissen fra scenery.js.
// Modulen kjenner ikke reglene i spillet. Den får vite hvor langt kampen er kommet (set) og hva som skjer
// (skudd, treff, sperreild, stormangrep, evner), og viser det. All tid er i sekunder og alle mål i CSS-piksler.
import { INK } from './art.js';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const backOut = (k) => { const c = 1.9; const q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; };

// ---------- figurer ----------
// SVG-tegningene gjøres om til små lerreter én gang, så de kan tegnes raskt 60 ganger i sekundet.
// Skyggen i tegningen fjernes; slagmarken tegner sin egen på bakken, så hopp og fly ser riktige ut.
const SHADOW = /<ellipse[^>]*fill="#1b1340"[^>]*\/>/;
const GLOW = { gold: '#ffd23f', lava: '#ff5a1f', neon: '#20e3c8', shine: '#ffffff', galaxy: '#c28dff', stars: '#7a5cff', sparkle: '#ffffff' };
export function svgURL(svg, w, h, hue = 0) {
  let src = svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `).replace(SHADOW, '');
  if (hue) {
    const i = src.indexOf('>') + 1;
    // regnbue-skins: fargene dreies med et SVG-filter (lerretets egne filtre finnes ikke i Safari)
    src = `${src.slice(0, i)}<filter id="hq" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="${hue}"/></filter><g filter="url(#hq)">${src.slice(i, src.lastIndexOf('</svg>'))}</g></svg>`;
  }
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
}
export function makeSprite(svg, px, dpr, o = {}) {
  const vb = ((/viewBox="([^"]+)"/.exec(svg) || [])[1] || '0 0 100 100').trim().split(/[\s,]+/).map(Number);
  const w = Math.max(8, Math.round(px * dpr)), h = Math.max(8, Math.round((w * vb[3]) / vb[2]));
  const pad = o.glow ? Math.ceil(w * 0.13) : 0;
  const s = { c: null, white: null, ar: vb[3] / vb[2], pad: pad / w, failed: false };
  const img = new Image();
  s.wait = new Promise((done) => {
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = w + 2 * pad; c.height = h + 2 * pad;
      const g = c.getContext('2d');
      if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = pad * 0.75; g.drawImage(img, pad, pad, w, h); g.shadowBlur = pad * 0.3; }
      g.drawImage(img, pad, pad, w, h);
      s.c = c;
      if (o.white) { // hvit silhuett som blinker når figuren blir truffet
        const c2 = document.createElement('canvas');
        c2.width = c.width; c2.height = c.height;
        const g2 = c2.getContext('2d');
        g2.drawImage(c, 0, 0);
        g2.globalCompositeOperation = 'source-in';
        g2.fillStyle = o.white; g2.fillRect(0, 0, c2.width, c2.height);
        s.white = c2;
      }
      done(true);
    };
    img.onerror = () => { s.failed = true; done(false); };
  });
  img.src = svgURL(svg, w, h, o.hue);
  return s;
}

const BURST = (() => { const p = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, r = i % 2 ? 0.62 + ((i * 7) % 5) * 0.03 : 0.94 + ((i * 5) % 7) * 0.02; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; })();
const WEATHER = {
  snow: { n: 34, c: ['#ffffff', '#eaf6ff'], r: [1.4, 3.4], vx: [-26, -8], vy: [28, 62] },
  ember: { n: 22, c: ['#ffb03a', '#ff6a2b', '#ffd05a'], r: [1.2, 2.8], vx: [-10, 22], vy: [-62, -24] },
  leaf: { n: 12, c: ['#5fae4a', '#a8c84a', '#d9a441'], r: [2.6, 4], vx: [-42, -16], vy: [16, 36], leaf: true },
  dust: { n: 16, c: ['#f6e0b0', '#e8c98a'], r: [1.2, 2.6], vx: [40, 110], vy: [-4, 6] },
  candy: { n: 18, c: ['#ff5d8f', '#7a5cff', '#2fc4b2', '#ffd23f'], r: [1.8, 3], vx: [-14, 10], vy: [22, 46], leaf: true },
  spore: { n: 18, c: ['#d6ffb8', '#a7f084'], r: [1.4, 3], vx: [-10, 10], vy: [-22, -8] },
};

/**
 * Lager slagmarken inne i `host` (.battle). o = {
 *   field: elementet slagmarken dekker, lanes: [{ share, me: [{ svg, cls, n, shot, fx, id }], foe: [...] }],
 *   boss: { svg, spots } | null, flag: svg, missile: svg, weather, dirt, lane (farge på stripa), reduced, colors }
 */
export function createField(host, o) {
  const cv = document.createElement('canvas');
  cv.className = 'battle-cv';
  cv.setAttribute('aria-hidden', 'true');
  host.insertBefore(cv, o.before || null);
  const g = cv.getContext('2d');
  const calm = !!o.reduced;
  const colors = o.colors || ['#ffd23f', '#ff8a3d', '#ff5d8f', '#7ffcff'];
  const occ = o.lanes.map((x, i) => i).filter((i) => o.lanes[i].share > 0);
  const K = occ.length; // antall korridorer i bruk
  let W = 0, H = 0, fx = 0, fy = 0, fw = 0, fh = 0, hz = 0, dpr = 1, unit = 60, gh = 100;
  const geo = {}; // korridor → { y0, y1, s }
  let raf = 0, last = 0, t = 0, dead = false, shake = 0, slow = 0, quality = 1;
  let prog = 0, hp = 1, phase = 'in', endKind = '';
  let shieldOn = false, shieldK = 0, alarm = null, beam = null, flagAt = null, star = null;
  const marks = []; // svake punkter på sjefen som er i bruk akkurat nå
  const units = [], shots = [], booms = [], parts = [], texts = [], decals = [], drops = [], weather = [];

  // ---------- mål og plassering ----------
  function layout() {
    const hr = host.getBoundingClientRect(), fr = o.field.getBoundingClientRect();
    if (!hr.width || !fr.width) return;
    W = hr.width; H = hr.height;
    fx = fr.left - hr.left; fy = fr.top - hr.top; fw = fr.width; fh = fr.height;
    dpr = Math.min(quality < 1 ? 1.25 : 2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    hz = fy + Math.max(38, fh * (K === 1 ? 0.3 : 0.17));
    gh = fy + fh - hz;
    const parts2 = K === 1 ? [1] : K === 2 ? [0.45, 0.55] : [0.285, 0.33, 0.385];
    let y = hz + gh * 0.02;
    occ.forEach((l, i) => { const h = gh * 0.98 * parts2[i]; geo[l] = { y0: y, y1: y + h, s: 0 }; y += h; });
    unit = K === 1 ? clamp(gh * 0.36, 50, 96) : K === 2 ? clamp(gh * 0.27, 46, 86) : clamp(gh * 0.225, 38, 80);
    unit = Math.min(unit, fw * 0.2);
    for (const l of occ) { const q = geo[l]; q.s = lerp(0.84, 1.14, clamp(((q.y0 + q.y1) / 2 - hz) / gh, 0, 1)); if (K === 1) q.s = 1; }
    host.style.setProperty('--hz', hz.toFixed(1) + 'px');
  }

  // ---------- figurlager ----------
  const sprites = new Map();
  const load = [];
  const spr = (svg, px, opt = {}) => {
    const key = Math.round(px) + (opt.glow || '') + (opt.hue || 0) + (opt.white || '') + svg;
    let s = sprites.get(key);
    if (!s) { s = makeSprite(svg, px, dpr, opt); sprites.set(key, s); load.push(s.wait); }
    return s;
  };
  const SIZE = { inf: 1, veh: 1.2, air: 1.14, sea: 1.3, prop: 1.12 };
  const kindOf = (d) => { // gjør en troppetype klar: figur(er), størrelse og skudd
    const size = (d.size || SIZE[d.cls] || 1);
    const px = unit * size * 1.2;
    const k = { ...d, size, frames: null, spr: null };
    if (d.fx === 'rainbow' || d.fx === 'holo') { k.frames = calm ? null : [0, 60, 120, 180, 240, 300].map((hue) => spr(d.svg, px, { hue })); k.spr = spr(d.svg, px); k.fps = d.fx === 'holo' ? 2.7 : 1.5; } else k.spr = spr(d.svg, px, { glow: GLOW[d.fx] || '' });
    return k;
  };

  // ---------- oppstilling ----------
  // Hver korridor har opptil to rader (tre når det bare er én korridor) med de minste foran og de største bak.
  const rows = K === 1 ? 3 : 2, cols = 3;
  const groups = {}; // korridor → { me: { slots, kinds, n }, foe: { … } }
  const ORDER = { inf: 0, prop: 1, veh: 2, air: 3, sea: 4 };
  function arrange(list, side) {
    const cap = rows * cols;
    const kinds = list.map(kindOf).sort((a, b) => (ORDER[a.cls] ?? 1) - (ORDER[b.cls] ?? 1));
    const want = kinds.map((k) => k.show || clamp(Math.round(1.2 + Math.log2(Math.max(1, k.n || 1)) * 0.85), 1, k.cls === 'inf' ? cap : k.cls === 'prop' ? 1 : 3));
    let sum = want.reduce((a, x) => a + x, 0);
    while (sum > cap) { let m = 0; want.forEach((x, i) => { if (x > want[m]) m = i; }); want[m]--; sum--; }
    const slots = [];
    let c = 0, r = 0;
    kinds.forEach((k, i) => { for (let j = 0; j < want[i]; j++) { slots.push({ k, col: c, row: r }); if (++r >= rows) { r = 0; c++; } } });
    return { slots, n: slots.length, side };
  }
  const front = (side, l) => { // hvor fronten til en side står nå (andel av bredden)
    const push = clamp(prog, 0, 1) * 0.17 - clamp(1 - hp, 0, 1) * 0.12;
    if (side > 0) return phase === 'won' ? 0.74 : clamp(0.38 + push, 0.2, 0.6);
    if (o.boss) return clamp(0.56 + push * 0.7, 0.44, 0.68);
    return phase === 'lost' ? 0.3 : clamp(0.62 + push, 0.46, 0.84);
  };
  const homeOf = (u) => {
    const q = geo[u.l];
    const step = unit * q.s * (o.boss && u.side < 0 ? 0.5 : 0.62);
    const rowK = rows === 1 ? 0.8 : lerp(rows === 3 ? 0.42 : 0.56, 0.96, u.row / (rows - 1));
    const x = fx + fw * front(u.side, u.l) - u.side * (u.col * step + (u.row % 2) * step * 0.42 + u.jx * step), edge = unit * q.s * u.k.size * 0.4;
    return [phase === 'won' || phase === 'lost' ? x : clamp(x, fx + edge * (1 + u.jx * 2), fx + fw - edge * (1 + u.jx * 2)), lerp(q.y0, q.y1, rowK) - 2];
  };
  function addUnit(side, l, slot, inPlace = false) {
    const u = { side, l, k: slot.k, col: slot.col, row: slot.row, jx: rand(-0.12, 0.12), ph: rand(0, TAU), sp: rand(0.88, 1.16), x: 0, y: 0, z: 0, vx: 0, vy: 0, rot: 0, vr: 0, a: 1, st: 'hold', move: 0, rec: 0, fl: 0, pop: 0, age: 0, tg: false };
    const [tx, ty] = homeOf(u);
    u.y = ty;
    u.x = inPlace ? tx : side > 0 ? Math.min(fx - unit * (0.6 + u.col * 0.5 + rand(0, 0.8)), tx) : Math.max(fx + fw + unit * (0.5 + u.col * 0.4 + rand(0, 0.9)), tx);
    units.push(u);
    return u;
  }
  const alive = (side, l) => units.filter((u) => u.side === side && (l == null || u.l === l) && u.st === 'hold' && !u.cap);
  // ønsket antall i korridoren ut fra hvor det står i kampen
  const wanted = (side, l) => {
    const n = groups[l][side > 0 ? 'me' : 'foe'].n;
    if (!n) return 0;
    if (side > 0) return phase === 'lost' ? 0 : Math.max(1, Math.ceil(n * (0.25 + 0.75 * clamp(hp * 1.05, 0, 1))));
    return phase === 'won' ? 0 : Math.max(1, Math.ceil(n * (1 - clamp(prog, 0, 1) * 0.85)));
  };
  let nextFlow = 0;
  function flow() { // forsterkninger løper inn, og tropper faller, så antallet følger kampen
    for (const l of occ) {
      for (const side of [1, -1]) {
        const grp = groups[l][side > 0 ? 'me' : 'foe'];
        if (!grp.n) continue;
        const list = alive(side, l), w = wanted(side, l);
        if (list.length > w) {
          const c = list.filter((u) => !u.tg).sort((a, b) => a.col - b.col)[0];
          if (c && phase === 'fight') { if (side < 0 && Math.random() < 0.35) flee(c); else fling(c); puff(c.x, c.y - unit * 0.4, 0.8); }
        } else if (list.length < w && (phase === 'fight' || phase === 'in')) {
          const used = new Set(list.map((u) => u.col + ':' + u.row));
          const slot = grp.slots.find((x) => !used.has(x.col + ':' + x.row)) || pick(grp.slots);
          addUnit(side, l, slot);
        }
      }
    }
  }

  // ---------- effekter ----------
  const mid = (u) => [u.x, u.y - u.z - unit * geo[u.l].s * u.k.size * 0.42];
  function fling(u, power = 1) {
    if (u.st !== 'hold') return;
    u.age = 0;
    if (calm) { u.st = 'fade'; return; }
    u.st = 'fling';
    u.vx = -u.side * rand(150, 320) * power; u.vy = rand(300, 460) * power; u.vr = -u.side * rand(6, 12);
  }
  function flee(u, cash = false) { if (u.st !== 'hold') return; u.st = calm ? 'fade' : 'flee'; u.age = 0; u.cash = cash; u.vx = -u.side * rand(0.42, 0.62) * fw; }
  function puff(x, y, k = 1, c = '#ffffff') {
    const n = calm ? 2 : Math.round(5 * quality * k) + 2;
    for (let i = 0; i < n; i++) parts.push({ x: x + rand(-8, 8), y: y + rand(-6, 6), vx: rand(-46, 46) * k, vy: rand(-54, 6) * k, r: rand(4, 10) * k, g: 18 * k, c, a: 0.62, t: 0, d: rand(0.35, 0.7) });
  }
  function debris(x, y, k = 1) {
    if (calm) return;
    for (let i = 0; i < Math.round(8 * k * quality); i++) parts.push({ x, y, vx: rand(-170, 170) * k, vy: rand(-280, -90) * k, r: rand(2, 4.6) * k, g: 0, gr: 760, c: i % 3 ? o.dirt || '#7a5a3c' : '#ffd23f', a: 1, t: 0, d: rand(0.45, 0.85) });
  }
  function boom(x, y, k = 1, word = '') {
    booms.push({ x, y, k, c: pick(colors), rot: rand(-0.3, 0.3), t: 0, d: 0.55, word });
    puff(x, y, k, 'rgba(120,112,140,0.9)');
    debris(x, y, k * 0.8);
    if (k > 0.75) scorch(x, y + unit * 0.25, k);
  }
  function scorch(x, y, k) { if (y < hz + 6) return; decals.push({ x, y, r: unit * 0.42 * k, a: 0.26 }); if (decals.length > 16) decals.shift(); }
  const bump = (v) => { if (!calm) shake = Math.max(shake, v); };
  function text(x, y, s, cls = '', size = 0) {
    const C = { good: '#b8ffcf', bad: '#ff9c9c', gold: '#ffe680' };
    const big = size || (cls === 'bad' ? 27 : cls ? 23 : 21);
    texts.push({ x: clamp(x, fx + 26, fx + fw - 26), y: clamp(y, fy + 14, fy + fh - 6), s, c: C[cls] || '#ffffff', size: big, t: 0, d: 0.9 });
    if (texts.length > 14) texts.shift();
  }

  // ---------- skudd ----------
  const SPEED = { bullet: 0.2, shell: 0.46, missile: 0.42, laser: 0.14, flak: 0.26 };
  function shoot(u, v, quiet = false) {
    if (!u || !v) return;
    const kind = u.k.shot || 'bullet';
    const [x1, y1] = mid(v);
    const [mx, my] = mid(u);
    const x0 = mx + u.side * unit * 0.42 * u.k.size, y0 = my - unit * 0.04;
    u.rec = 1; u.fl = 1;
    shots.push({ kind, x0, y0, x1: x1 + rand(-10, 10), y1: y1 + rand(-10, 10), t: 0, d: SPEED[kind] * rand(0.9, 1.15), arc: kind === 'shell' ? -rand(26, 58) : kind === 'missile' ? -rand(8, 24) : 0, foe: u.side < 0, alien: u.k.alien, quiet });
  }
  let nextAuto = 0;
  function autoFire(now) {
    if (now < nextAuto || phase !== 'fight') return;
    nextAuto = now + rand(0.07, 0.17) / quality;
    const side = Math.random() < 0.56 ? 1 : -1;
    const l = pick(occ);
    const a = alive(side, l), b = alive(-side, l);
    if (a.length && (b.length || (o.boss && side > 0))) shoot(pick(a), b.length && (!o.boss || Math.random() < 0.4) ? pick(b) : bossMark());
  }
  function impact(s) {
    if (s.kind === 'shell' || s.kind === 'missile') { booms.push({ x: s.x1, y: s.y1, k: 0.42, c: s.foe ? '#ff8a8a' : '#ffd23f', rot: rand(-1, 1), t: 0, d: 0.32, word: '' }); puff(s.x1, s.y1, 0.6, 'rgba(120,112,140,0.8)'); } else if (Math.random() < 0.6) parts.push({ x: s.x1, y: s.y1, vx: 0, vy: 0, r: 5, g: 26, c: s.kind === 'laser' ? (s.alien || s.foe ? '#c8ff9f' : '#b5fffd') : '#fff3b0', a: 0.9, t: 0, d: 0.16 });
    if (s.boss && boss) boss.hit = Math.max(boss.hit, 0.35);
  }

  // ---------- sjefen ----------
  let boss = null;
  function bossMark() { if (!boss) return null; const sp = pick(o.boss.spots); return { boss: true, x: boss.x + (sp[0] - 0.5) * boss.w + rand(-10, 10), y: boss.y - boss.h * (1 - sp[1]) + unit * 0.42, z: 0, l: occ[0], k: { size: 1 } }; }
  function placeBoss() {
    const h = Math.min(gh * 1.06, fw * 0.64), w = h;
    boss = { x: fx + fw * 0.755, y: hz + gh * 0.84, w, h, dx: fw * 0.6, hit: 0, sq: 0, rage: 0, st: 'in', age: 0, spr: spr(o.boss.svg, w, { white: '#ffffff' }), red: spr(o.boss.svg, w * 0.5, { white: '#ff2d3d' }), hop: 0 };
  }

  // ---------- det sjefen eller fienden sender mot deg ----------
  let salvo = null; // sperreild på vei ned
  const captains = [];

  // ---------- tegning ----------
  function drawSprite(s, w, sx = 1, sy = 1, img = null) {
    const c = img || s.c;
    if (!c) return;
    const full = w * (1 + 2 * s.pad), hh = w * s.ar, fullH = hh + w * 2 * s.pad;
    g.scale(sx, sy);
    g.drawImage(c, -full / 2, -hh * 0.93 - w * s.pad, full, fullH);
  }
  function shadowAt(x, y, w, a = 0.2) { g.globalAlpha = a; g.fillStyle = '#1b1340'; g.beginPath(); g.ellipse(x, y, w * 0.34, w * 0.085, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  function drawUnit(u) {
    const q = geo[u.l], w = unit * q.s * u.k.size * (u.cap ? 1.5 : 1);
    if (u.x < -w || u.x > W + w) return;
    const s = u.k.frames && u.k.frames[Math.floor(t * u.k.fps + u.ph) % 6].c ? u.k.frames[Math.floor(t * u.k.fps + u.ph) % 6] : u.k.spr;
    if (u.k.cls === 'sea' && u.st === 'hold') { // skipene har med seg sin egen sjø
      g.globalAlpha = 0.9 * u.a; g.fillStyle = '#58b7ee'; g.beginPath(); g.ellipse(u.x, u.y - 2, w * 0.52, w * 0.13, 0, 0, TAU); g.fill();
      g.strokeStyle = '#dff4ff'; g.lineWidth = 2; g.beginPath(); for (let i = -2; i <= 2; i++) { const wx = u.x + i * w * 0.19 + Math.sin(t * 3 + u.ph) * 3; g.moveTo(wx - w * 0.06, u.y - 2); g.quadraticCurveTo(wx, u.y - 6, wx + w * 0.06, u.y - 2); } g.stroke(); g.globalAlpha = 1;
    } else shadowAt(u.x, u.y - 1, w * clamp(1 - u.z / 160, 0.4, 1), 0.2 * u.a);
    g.save();
    g.globalAlpha = u.a;
    g.translate(u.x - u.side * u.rec * w * 0.09, u.y - u.z);
    if (u.st === 'fling') { g.translate(0, -w * 0.4); g.rotate(u.rot); g.translate(0, w * 0.4); } else g.rotate(u.rot);
    const p = 1 + u.pop * 0.16 + u.fl * 0.05;
    drawSprite(s, w, (u.st === 'flee' ? -1 : 1) * p, p);
    g.restore();
    if (u.fl > 0.35 && u.st === 'hold') { // munningsflamme
      const mx = u.x + u.side * w * 0.46, my = u.y - u.z - w * 0.44, r = w * 0.17 * u.fl;
      g.fillStyle = u.side > 0 ? '#ffe066' : '#ff9a6b'; g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(mx, my, r * 0.5, 0, TAU); g.fill();
    }
    if (u.st === 'flee') whiteFlag(u.x + u.side * w * 0.1, u.y - u.z - w * 0.72, w * 0.5, u.cash);
    g.globalAlpha = 1;
  }
  function whiteFlag(x, y, s, cash) {
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 14) * 0.18);
    g.strokeStyle = INK; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, s * 0.5); g.lineTo(0, -s * 0.5); g.stroke();
    g.fillStyle = cash ? '#7be08a' : '#fff'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(0, -s * 0.5); g.quadraticCurveTo(s * 0.3, -s * 0.62, s * 0.62, -s * 0.44); g.lineTo(s * 0.62, -s * 0.06); g.quadraticCurveTo(s * 0.3, -s * 0.2, 0, -s * 0.08); g.closePath(); g.fill(); g.stroke();
    if (cash) { g.fillStyle = INK; g.font = `900 ${Math.round(s * 0.36)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', s * 0.32, -s * 0.28); }
    g.restore();
  }
  function drawBoss() {
    if (!boss || boss.st === 'gone') return;
    const b = boss;
    if (b.st !== 'launch') shadowAt(b.x + b.dx, b.y, b.w * 1.05, 0.22);
    g.save();
    const breathe = calm ? 0 : Math.sin(t * 2.4) * 0.014;
    g.translate(b.x + b.dx + (b.st === 'shake' || b.rage > 0.5 ? Math.sin(t * 60) * (b.st === 'shake' ? 5 : 1.6) : 0), b.y - b.hop);
    if (b.st === 'launch') { g.translate(0, -b.h * 0.45 * b.k); g.rotate(b.rot); g.scale(b.k, b.k); g.translate(0, b.h * 0.45); }
    const sx = 1 + b.sq * 0.12 - breathe, sy = 1 - b.sq * 0.12 + breathe;
    g.save(); drawSprite(b.spr, b.w, sx, sy); g.restore();
    if (b.rage > 0 && b.red.white) { g.save(); g.globalAlpha = b.rage * (0.16 + 0.12 * Math.sin(t * 9)); drawSprite(b.red, b.w, sx, sy, b.red.white); g.restore(); }
    if (b.hit > 0 && b.spr.white) { g.save(); g.globalAlpha = Math.min(0.75, b.hit); drawSprite(b.spr, b.w, sx, sy, b.spr.white); g.restore(); }
    g.restore();
  }
  function drawShot(s) {
    const k = clamp(s.t / s.d, 0, 1);
    const x = lerp(s.x0, s.x1, k), y = lerp(s.y0, s.y1, k) + s.arc * Math.sin(k * Math.PI);
    if (s.kind === 'laser') {
      g.globalAlpha = 1 - k * 0.6; g.lineCap = 'round';
      g.strokeStyle = s.foe ? (s.alien ? 'rgba(123,224,92,.45)' : 'rgba(255,93,93,.45)') : 'rgba(127,252,255,.5)'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(lerp(s.x0, s.x1, Math.max(0, k - 0.4)), lerp(s.y0, s.y1, Math.max(0, k - 0.4))); g.lineTo(x, y); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; return;
    }
    const kb = Math.max(0, k - (s.kind === 'bullet' ? 0.2 : 0.12));
    const bx = lerp(s.x0, s.x1, kb), by = lerp(s.y0, s.y1, kb) + s.arc * Math.sin(kb * Math.PI);
    g.lineCap = 'round';
    if (s.kind === 'shell') {
      g.fillStyle = INK; g.beginPath(); g.arc(x, y, 5.6, 0, TAU); g.fill();
      g.fillStyle = s.foe ? '#ff6b6b' : '#ffb03a'; g.beginPath(); g.arc(x - 1.2, y - 1.4, 3.2, 0, TAU); g.fill();
      if (Math.random() < 0.5) parts.push({ x: bx, y: by, vx: 0, vy: -6, r: 3, g: 7, c: '#ffffff', a: 0.5, t: 0, d: 0.3 });
    } else if (s.kind === 'missile') {
      const a = Math.atan2(y - by, x - bx);
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = INK; g.fillRect(-13, -4.6, 20, 9.2); g.fillStyle = s.foe ? '#ffb3b3' : '#fff'; g.fillRect(-11, -2.6, 14, 5.2);
      g.fillStyle = '#ff5d5d'; g.beginPath(); g.moveTo(5, -4); g.lineTo(12, 0); g.lineTo(5, 4); g.closePath(); g.fill();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-13, -3); g.lineTo(-21 - Math.random() * 6, 0); g.lineTo(-13, 3); g.closePath(); g.fill();
      g.restore();
      parts.push({ x: bx, y: by, vx: 0, vy: -4, r: 3.4, g: 10, c: '#ffffff', a: 0.55, t: 0, d: 0.36 });
    } else {
      g.strokeStyle = s.foe ? 'rgba(255,80,80,.55)' : 'rgba(255,190,40,.6)'; g.lineWidth = 7; g.beginPath(); g.moveTo(bx, by); g.lineTo(x, y); g.stroke();
      g.strokeStyle = s.foe ? '#ffd0d0' : '#fff7c4'; g.lineWidth = 3; g.stroke();
    }
  }
  function drawBoom(b) {
    const k = b.t / b.d, r = unit * 0.62 * b.k * (k < 0.35 ? backOut(k / 0.35) : 1 + (k - 0.35) * 0.35);
    g.save(); g.translate(b.x, b.y); g.rotate(b.rot);
    g.globalAlpha = k < 0.6 ? 1 : clamp(1 - (k - 0.6) / 0.4, 0, 1);
    g.beginPath(); BURST.forEach(([x, y], i) => (i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r))); g.closePath();
    g.fillStyle = b.c; g.fill(); g.lineJoin = 'round'; g.lineWidth = Math.max(2, 3.4 * b.k); g.strokeStyle = INK; g.stroke();
    if (k < 0.5) { g.globalAlpha = 1 - k * 1.6; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * 0.5, 0, TAU); g.fill(); }
    g.restore();
  }
  function drawWord(b) { // ordene tegnes etter alle smellene, så de aldri blir dekket
    const k = b.t / b.d;
    g.save(); g.translate(b.x, b.y); g.rotate(b.rot * 0.7);
    g.globalAlpha = k < 0.7 ? 1 : clamp(1 - (k - 0.7) / 0.3, 0, 1);
    label(0, 0, b.word, Math.max(15, unit * 0.31 * Math.min(1.5, b.k)), '#fff');
    g.restore();
  }
  function label(x, y, s, size, c) {
    g.font = `400 ${Math.round(size)}px 'Luckiest Guy', 'Arial Black', sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = Math.max(3, size * 0.2); g.strokeStyle = INK; g.strokeText(s, x, y);
    g.fillStyle = c; g.fillText(s, x, y);
  }
  function drawShield() {
    if (shieldK <= 0.02) return;
    for (const l of occ) {
      if (!groups[l].me.n) continue;
      const q = geo[l], w = unit * q.s * 2.9, h = (q.y1 - q.y0) * 1.02, cx = fx + fw * front(1, l) - w * 0.36, cy = q.y1 - 1;
      g.save(); g.globalAlpha = shieldK; g.translate(cx, cy); g.scale(1, lerp(0.7, 1, shieldK));
      const gr = g.createLinearGradient(0, -h, 0, 0); gr.addColorStop(0, 'rgba(190,255,255,.62)'); gr.addColorStop(1, 'rgba(90,220,255,.22)');
      g.beginPath(); g.ellipse(0, 0, w * 0.62, h * 1.05, 0, Math.PI, TAU); g.closePath(); g.fillStyle = gr; g.fill(); g.lineWidth = 3.4; g.strokeStyle = '#7ffcff'; g.stroke();
      g.lineCap = 'round'; g.lineWidth = 4.5; g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(0, 0, w * 0.52, h * 0.88, 0, Math.PI * 1.12, Math.PI * 1.34); g.stroke();
      g.restore();
    }
  }
  function drawSalvo() {
    if (!salvo) return;
    const k = clamp((t - salvo.t0) / salvo.d, 0, 1);
    for (const m of salvo.marks) { // hvor granatene lander
      g.save(); g.translate(m.x, m.y); g.scale(1, 0.36);
      g.globalAlpha = 0.35 + 0.4 * k + 0.2 * Math.sin(t * 12); g.strokeStyle = '#ff2d3d'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, unit * lerp(0.75, 0.34, k), 0, TAU); g.stroke();
      g.globalAlpha = 0.22; g.fillStyle = '#ff2d3d'; g.fill(); g.restore();
      const p = clamp((k - m.lag) / (1 - m.lag), 0, 1);
      if (p <= 0) continue;
      const x = lerp(m.x0, m.x, p), y = lerp(m.y0, m.y - unit * 0.2, p) - Math.sin(p * Math.PI) * m.top;
      g.save(); g.translate(x, y); g.rotate(t * 9 + m.lag * 20);
      if (salvo.spr && salvo.spr.c) drawSprite(salvo.spr, unit * 0.62, 1, 1); else { g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(-2, -2, 5.4, 0, TAU); g.fill(); }
      g.restore();
      if (!calm && Math.random() < 0.5) parts.push({ x, y, vx: 0, vy: -8, r: 3, g: 9, c: '#ffffff', a: 0.5, t: 0, d: 0.35 });
    }
  }
  function drawBeam(dt) {
    if (!beam) return;
    beam.t += dt;
    const k = clamp(beam.t / beam.d, 0, 1), x = lerp(fx + fw * 0.5, fx + fw * 0.97, easeOut(k)), w = unit * 0.42 * (1 + Math.sin(t * 40) * 0.12);
    const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, 'rgba(255,93,214,0)'); gr.addColorStop(0.3, 'rgba(255,93,214,.75)'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(0.7, 'rgba(127,252,255,.8)'); gr.addColorStop(1, 'rgba(127,252,255,0)');
    g.fillStyle = gr; g.fillRect(x - w, 0, w * 2, fy + fh * 0.98);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x, fy + fh * 0.96, w * 1.5, w * 0.4, 0, 0, TAU); g.fill();
    if (!calm) { debris(x, hz + gh * rand(0.2, 0.95), 0.5); bump(3); }
    for (const u of units) if (u.side < 0 && u.st === 'hold' && !u.tg && Math.abs(u.x - x) < w) { u.fl = 0; puff(u.x, u.y - unit * 0.4, 0.7, '#ffd0f4'); if (Math.random() < 0.5) fling(u, 0.9); }
    if (k >= 1) beam = null;
  }
  const drawBand = () => { // stripene troppene står på, og rødt varsel der fienden slår til
    occ.forEach((l) => {
      const q = geo[l];
      if (o.lane) { g.globalAlpha = 0.5; g.fillStyle = o.lane; g.beginPath(); g.ellipse(fx + fw / 2, q.y1 - (q.y1 - q.y0) * 0.26, Math.max(fw * 0.62, W * 0.5), (q.y1 - q.y0) * 0.3, 0, 0, TAU); g.fill(); }
      if (alarm === l) { const cy = (q.y0 + q.y1) / 2 + 6, h = (q.y1 - q.y0) * 0.62; g.save(); g.translate(fx + fw * 0.22, cy); g.scale(1, h / (fw * 0.44)); const gr = g.createRadialGradient(0, 0, 0, 0, 0, fw * 0.44); gr.addColorStop(0, '#ff2d3d'); gr.addColorStop(0.55, 'rgba(255,45,61,.7)'); gr.addColorStop(1, 'rgba(255,45,61,0)'); g.globalAlpha = 0.42 + 0.2 * Math.sin(t * 12); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, fw * 0.44, 0, TAU); g.fill(); g.restore(); }
    });
    g.globalAlpha = 1;
  };
  function drawFlag(dt) {
    if (!flagAt) return;
    flagAt.t += dt;
    const k = clamp(flagAt.t / 0.5, 0, 1), hgt = unit * 1.9 * (calm ? 1 : backOut(k)), x = flagAt.x, y = flagAt.y;
    shadowAt(x, y, unit * 0.7);
    g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - hgt); g.stroke();
    g.strokeStyle = '#ffd98a'; g.lineWidth = 3; g.stroke();
    const s = flagAt.spr;
    if (!s.c || k < 0.25) return;
    const w = unit * 1.35, h = w * s.ar, n = 14, top = y - hgt + 3; // flagget deles i strimler som bølger i vinden
    for (let i = 0; i < n; i++) g.drawImage(s.c, (s.c.width / n) * i, 0, s.c.width / n + 0.5, s.c.height, x + 2 + (w / n) * i, top + (calm ? 0 : Math.sin(t * 7 - i * 0.5) * (i / n) * 5), w / n + 0.6, h);
  }

  // ---------- løkka ----------
  function stepUnit(u, dt) {
    u.age += dt;
    u.rec = Math.max(0, u.rec - dt * 7); u.fl = Math.max(0, u.fl - dt * 9);
    u.pop = lerp(u.pop, u.tg ? 1 : 0, Math.min(1, dt * 12));
    const s = geo[u.l].s;
    if (u.st === 'hold') {
      let tx, ty;
      if (u.cap) { const k = clamp((t - u.t0) / u.d, 0, 1); tx = lerp(u.x0, u.x1, k * k * 0.6 + k * 0.4); ty = u.y; u.x = tx; u.move = 1; } else {
        [tx, ty] = homeOf(u);
        if (o.boss && u.side < 0 && phase === 'won') tx += fw;
        const max = fw * (phase === 'in' ? 0.95 : phase === 'won' && u.side > 0 ? 0.62 : u.age < 1.6 ? 0.8 : 0.3) * u.sp;
        const v = clamp((tx - u.x) * 5, -max, max);
        u.x += v * dt; u.y = lerp(u.y, ty, Math.min(1, dt * 5));
        u.move = lerp(u.move, Math.min(1, Math.abs(v) / (fw * 0.25)), Math.min(1, dt * 10));
      }
      const c = u.k.cls, cheer = (phase === 'won' && u.side > 0) || (phase === 'lost' && u.side < 0);
      if (calm) { u.z = c === 'air' ? unit * 0.26 : 0; u.rot = 0; } else if (cheer && u.move < 0.4) { u.z = (c === 'air' ? unit * 0.26 : 0) + Math.abs(Math.sin(t * 6 * u.sp + u.ph)) * unit * 0.26; u.rot = Math.sin(t * 6 * u.sp + u.ph) * 0.08; } else if (c === 'air') { u.z = unit * s * 0.24 + Math.sin(t * 2.8 * u.sp + u.ph) * 3.4; u.rot = u.side * 0.06 * u.move + Math.sin(t * 2 + u.ph) * 0.03; } else if (c === 'veh') { u.z = Math.abs(Math.sin(t * 17 + u.ph)) * (0.4 + 1.6 * u.move); u.rot = Math.sin(t * 13 + u.ph) * 0.012 * (1 + 2 * u.move) - u.side * u.rec * 0.05; } else if (c === 'sea') { u.z = Math.sin(t * 2.3 + u.ph) * 2 + 2; u.rot = Math.sin(t * 1.8 + u.ph) * 0.05; } else if (c === 'prop') { u.z = 0; u.rot = 0; } else { u.z = Math.abs(Math.sin(t * 8.5 * u.sp + u.ph)) * (1.4 + 6.5 * u.move) * s; u.rot = Math.sin(t * 8.5 * u.sp + u.ph) * (0.02 + 0.1 * u.move); }
    } else if (u.st === 'fling') {
      u.x += u.vx * dt; u.z += u.vy * dt; u.vy -= 1150 * dt; u.rot += u.vr * dt;
      if (u.z < 0 && u.vy < 0) { u.z = 0; u.vy *= -0.36; u.vx *= 0.6; u.vr *= 0.5; puff(u.x, u.y, 0.5); }
      u.a = clamp((1.15 - u.age) / 0.35, 0, 1);
    } else if (u.st === 'flee') {
      u.x += u.vx * dt; u.z = Math.abs(Math.sin(u.age * 13)) * 7; u.rot = Math.sin(u.age * 13) * 0.12; u.a = clamp((2.2 - u.age) / 0.4, 0, 1);
      if (!calm && Math.random() < dt * 9) parts.push({ x: u.x - u.side * -8, y: u.y - unit * 0.75, vx: u.side * 40, vy: -60, r: 2.6, g: 0, gr: 420, c: '#8fd3ff', a: 0.95, t: 0, d: 0.4 });
    } else u.a = clamp(1 - u.age / 0.35, 0, 1);
  }
  function stepBoss(dt) {
    const b = boss;
    if (!b) return;
    b.age += dt;
    b.hit = Math.max(0, b.hit - dt * 3.6); b.sq = lerp(b.sq, 0, Math.min(1, dt * 7));
    if (b.st === 'in') { b.dx = lerp(b.dx, 0, Math.min(1, dt * 4.2)); b.hop = calm ? 0 : Math.abs(Math.sin(b.age * 7)) * 18 * clamp(b.dx / (fw * 0.25), 0, 1); if (b.dx < 1.5) { b.dx = 0; b.hop = 0; b.st = 'idle'; } } else if (b.st === 'roar') { b.hop = calm ? 0 : Math.max(0, Math.sin(Math.min(1, b.age / 0.5) * Math.PI)) * unit * 0.5; if (b.age > 0.5) { b.st = 'idle'; b.hop = 0; b.sq = 1; bump(9); puff(b.x - b.w * 0.2, b.y, 1.4); puff(b.x + b.w * 0.2, b.y, 1.4); } } else if (b.st === 'shake') { b.rage = 0; if (Math.random() < dt * 16) { boom(b.x + rand(-0.35, 0.35) * b.w, b.y - rand(0.15, 0.85) * b.h, rand(0.6, 1)); b.hit = 0.6; } if (b.age > 0.75) { b.st = 'launch'; b.age = 0; b.k = 1; b.rot = 0; b.vx = fw * 0.16; b.vy = -(b.y - fy * 0.45) * 1.9; bump(11); puff(b.x, b.y, 2.2); } } else if (b.st === 'launch') { b.x += b.vx * dt; b.y += b.vy * dt; b.vy *= 1 - dt * 1.2; b.rot += dt * 11; b.k = Math.max(0.05, b.k - dt * 1.15); if (b.k <= 0.06 || b.y < 14) { star = { x: clamp(b.x, 20, W - 24), y: Math.max(26, b.y - b.h * 0.4 * b.k), t: 0 }; b.st = 'gone'; o.onStar && o.onStar(); } }
    if (b.rage && !calm && Math.random() < dt * 7) parts.push({ x: b.x + rand(-0.24, 0.24) * b.w, y: b.y - b.h * 0.9, vx: rand(-20, 20), vy: -70, r: 6, g: 16, c: '#ffffff', a: 0.6, t: 0, d: 0.7 });
  }
  function stepParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t >= p.d) { parts.splice(i, 1); continue; } p.vy += (p.gr || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += (p.g || 0) * dt; }
    if (parts.length > 220) parts.splice(0, parts.length - 220);
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt; if (s.t >= s.d) { impact(s); shots.splice(i, 1); } }
    for (let i = booms.length - 1; i >= 0; i--) if ((booms[i].t += dt) >= booms[i].d) booms.splice(i, 1);
    for (let i = texts.length - 1; i >= 0; i--) if ((texts[i].t += dt) >= texts[i].d) texts.splice(i, 1);
    for (let i = drops.length - 1; i >= 0; i--) { // granater, nøtter og penger som faller fra himmelen
      const d = drops[i]; d.t += dt;
      if (d.t < 0) continue;
      const k = d.t / d.d;
      if (k >= 1) { d.hit && d.hit(d); drops.splice(i, 1); }
    }
    for (let i = units.length - 1; i >= 0; i--) { const u = units[i]; stepUnit(u, dt); if ((u.st !== 'hold' && u.a <= 0) || (u.st === 'flee' && (u.x < -80 || u.x > W + 80))) units.splice(i, 1); }
  }
  function drawDrops() {
    for (const d of drops) {
      if (d.t < 0) continue;
      const k = clamp(d.t / d.d, 0, 1), x = lerp(d.x0, d.x1, k), y = lerp(d.y0, d.y1, k) - Math.sin(k * Math.PI) * (d.arc || 0);
      g.save(); g.translate(x, y);
      if (d.kind === 'nut') { g.rotate(t * 8 + d.x1); g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 9.5, 0, TAU); g.fill(); g.fillStyle = '#7a4320'; g.beginPath(); g.arc(0, 0, 7.4, 0, TAU); g.fill(); g.fillStyle = '#e8c79a'; g.beginPath(); g.ellipse(2, -2.4, 4, 3, 0.4, 0, TAU); g.fill(); } else if (d.kind === 'bill') { g.rotate(Math.sin(d.t * 6 + d.x1) * 0.6); g.fillStyle = INK; g.fillRect(-13, -8, 26, 16); g.fillStyle = '#7be08a'; g.fillRect(-11, -6, 22, 12); g.fillStyle = '#2f9b4a'; g.beginPath(); g.arc(0, 0, 3.8, 0, TAU); g.fill(); } else if (d.kind === 'rocket') { g.rotate(Math.atan2(d.y1 - d.y0, d.x1 - d.x0)); if (d.spr && d.spr.c) { const w = unit * 1.15; g.drawImage(d.spr.c, -w / 2, -w / 2, w, w); } parts.push({ x: x - 16, y: y - 8, vx: -20, vy: -10, r: 5, g: 14, c: '#ffffff', a: 0.6, t: 0, d: 0.4 }); } else { g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.fillStyle = '#ffb03a'; g.beginPath(); g.arc(-2, -2, 4.6, 0, TAU); g.fill(); if (Math.random() < 0.6) parts.push({ x, y, vx: 0, vy: -6, r: 3, g: 9, c: '#ffffff', a: 0.5, t: 0, d: 0.35 }); }
      g.restore();
    }
  }
  function drawWeather(dt) {
    for (const p of weather) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < -10) p.x = W + 8; if (p.x > W + 10) p.x = -8; if (p.y > H + 8) p.y = -8; if (p.y < -10) p.y = H + 6;
      g.globalAlpha = 0.8; g.fillStyle = p.c;
      if (p.leaf) { g.save(); g.translate(p.x, p.y); g.rotate(t * 2 + p.ph); g.beginPath(); g.ellipse(0, 0, p.r * 1.5, p.r * 0.7, 0, 0, TAU); g.fill(); g.restore(); } else { g.beginPath(); g.arc(p.x + Math.sin(t * 1.6 + p.ph) * 5, p.y, p.r, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  function frame(now) {
    if (dead) return;
    if (!cv.isConnected) { destroy(); return; }
    raf = requestAnimationFrame(frame);
    const raw = last ? (now - last) / 1000 : 0.016;
    last = now;
    const dt = Math.min(0.05, raw);
    t += dt;
    // trege telefoner: færre partikler og lavere oppløsning i stedet for hakking
    slow = lerp(slow, raw > 0.03 && raw < 0.5 ? 1 : 0, 0.03);
    if (slow > 0.6 && quality === 1 && t > 1) { quality = 0.55; weather.length = Math.min(weather.length, 8); layout(); }
    if (phase === 'fight' && t >= nextFlow) { flow(); nextFlow = t + 0.13; }
    autoFire(t);
    stepBoss(dt);
    stepParts(dt);
    shieldK = lerp(shieldK, shieldOn ? 1 : 0, Math.min(1, dt * 14));
    for (const d of decals) d.a = Math.max(0, d.a - dt * 0.022);
    shake = Math.max(0, shake - dt * 26);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (shake > 0.2) g.translate(rand(-1, 1) * shake, rand(-1, 1) * shake * 0.7);
    drawBand();
    for (const d of decals) { g.globalAlpha = d.a; g.fillStyle = '#1b1340'; g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 0.32, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    // de bakerste først
    const list = units.slice().sort((a, b) => a.y - b.y);
    let bossDrawn = !boss, flagDrawn = !flagAt;
    for (const u of list) {
      if (!bossDrawn && u.y > boss.y - unit * 0.9) { drawBoss(); bossDrawn = true; }
      if (!flagDrawn && u.y > flagAt.y) { drawFlag(dt); flagDrawn = true; }
      drawUnit(u);
    }
    if (!bossDrawn) drawBoss();
    if (!flagDrawn) drawFlag(dt);
    drawShield();
    drawSalvo();
    for (const s of shots) drawShot(s);
    drawDrops();
    drawBeam(dt);
    for (const p of parts) { g.globalAlpha = p.a * clamp(1 - p.t / p.d, 0, 1); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, Math.max(0.4, p.r), 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    for (const b of booms) drawBoom(b);
    for (const b of booms) if (b.word) drawWord(b);
    if (weather.length) drawWeather(dt);
    for (const x of texts) { const k = x.t / x.d; g.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; label(x.x, x.y - k * 38, x.s, x.size * (k < 0.15 ? 0.6 + (k / 0.15) * 0.4 : 1), x.c); }
    g.globalAlpha = 1;
    if (star) { star.t += dt; const k = star.t / 0.7; if (k >= 1) star = null; else { const r = Math.sin(k * Math.PI) * 22; g.fillStyle = '#fff'; g.save(); g.translate(star.x, star.y); g.rotate(k * 1.4); g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, q = i % 2 ? r * 0.2 : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.restore(); } }
  }

  // ---------- det kampen kan be om ----------
  const foePoint = (l) => { const a = alive(-1, l); if (a.length) return mid(pick(a)); const q = geo[l ?? pick(occ)]; return [fx + fw * rand(0.62, 0.9), lerp(q.y0, q.y1, 0.6)]; };
  const strike = (x, y, k, word) => { boom(x, y, k, word); for (const u of units) if (u.side < 0 && u.st === 'hold' && !u.tg && !u.cap && Math.hypot(u.x - x, u.y - unit * 0.4 - y) < unit * 0.62 * k && Math.random() < 0.7) fling(u); if (boss && Math.abs(x - boss.x) < boss.w * 0.5) { boss.hit = 0.6; boss.sq = 0.6; } };
  const api = {
    ready: Promise.resolve(),
    get t() { return t; },
    set(p, h) { prog = p; hp = h; },
    // kampen begynner: fra nå av skyter de på hverandre
    fight() { if (phase === 'in') phase = 'fight'; },
    alarm(l) { alarm = l; },
    shield(on) { shieldOn = on; },
    // en salve fra en bestemt troppetype (lyden spilles av den som kaller)
    fire(l, id) { const a = alive(1, l).filter((u) => u.k.id === id); const u = pick(a.length ? a : alive(1, l)); const b = alive(-1, l); if (u) shoot(u, b.length ? pick(b) : bossMark()); },
    foeFire(l) { const a = alive(-1, l), b = alive(1, l); if (a.length && b.length) shoot(pick(a), pick(b)); },
    // mål spilleren kan trykke på: en fiende i korridoren, eller et svakt punkt på sjefen
    target() {
      if (boss && boss.st === 'idle' && Math.random() < 0.72) { const used = marks.map((m) => m.i); const free = o.boss.spots.map((s, i) => i).filter((i) => !used.includes(i)); if (free.length) { const m = { boss: true, i: pick(free) }; marks.push(m); return m; } }
      const list = units.filter((u) => u.side < 0 && u.st === 'hold' && !u.tg && !u.cap && u.k.cls !== 'prop' && u.x < fx + fw - unit * 0.3);
      let u = list.length ? pick(list) : null;
      if (!u) { const l = pick(occ), grp = groups[l].foe; if (!grp.n) return null; u = addUnit(-1, l, pick(grp.slots)); }
      u.tg = true;
      return u;
    },
    // midten av målet i forhold til slagmarken
    pos(u) {
      if (u.boss) { const s = o.boss.spots[u.i]; return { x: boss.x + boss.dx + (s[0] - 0.5) * boss.w - fx, y: boss.y - boss.hop - boss.h * (1 - s[1]) * 0.97 - fy, r: unit * 0.55 }; }
      const [x, y] = mid(u);
      return { x: x - fx, y: y - fy, r: unit * geo[u.l].s * u.k.size * (u.cap ? 0.75 : 0.5) };
    },
    release(u) { if (u.boss) { const i = marks.indexOf(u); if (i >= 0) marks.splice(i, 1); } else u.tg = false; },
    // treff på et mål
    hit(u, word) {
      const p = api.pos(u);
      boom(p.x + fx, p.y + fy, 1, word);
      bump(3);
      if (u.boss) { api.release(u); boss.hit = 0.8; boss.sq = 0.8; } else { u.tg = false; fling(u, 1.15); }
      const l = u.boss ? pick(occ) : u.l;
      const a = alive(1, l); if (a.length) { const s = pick(a); s.rec = 1; s.fl = 1; }
      return p;
    },
    // tekst og smell på et punkt i slagmarken
    text: (x, y, s, cls) => text(x + fx, y + fy, s, cls),
    boom: (x, y, k, word) => { boom(x + fx, y + fy, k, word); bump(3 * k); },
    get size() { return { w: fw, h: fh }; },
    foePoint(l) { const [x, y] = foePoint(l); return { x: x - fx, y: y - fy }; },
    // stormangrep: en kaptein løper mot troppene dine og er framme etter ms
    captain(l, ms) {
      const grp = groups[l].foe;
      const slot = grp.slots.find((s) => s.k.cls !== 'prop') || grp.slots[0];
      if (!slot) return null;
      const u = addUnit(-1, l, slot, true);
      Object.assign(u, { cap: true, tg: true, t0: t, d: ms / 1000, x0: fx + fw * (o.boss ? 0.7 : 0.86), x1: fx + fw * (front(1, l) + 0.02), y: geo[l].y1 - 3 });
      u.x = u.x0;
      captains.push(u);
      return u;
    },
    captainHit(u) { u.x0 = Math.min(fx + fw * 0.94, u.x0 + fw * 0.05); u.rec = -1.4; const [x, y] = mid(u); boom(x, y, 0.7); bump(3); },
    captainEnd(u, stopped) {
      const [x, y] = mid(u);
      u.cap = stopped ? u.cap : false;
      if (stopped) { boom(x, y, 1.3); fling(u, 1.5); } else { fling(u, 0.7); api.hurt(u.l, false); }
    },
    // sperreild: granater på vei ned mot en korridor, framme etter ms
    barrage(l, ms) {
      const a = alive(1, l), q = geo[l];
      const marks2 = [0, 1, 2, 3].map((i) => { const u = a[i % Math.max(1, a.length)]; const x = clamp((u ? u.x : fx + fw * 0.25) + rand(-0.5, 0.5) * unit, fx + 12, fx + fw * 0.52); return { x, y: lerp(q.y0, q.y1, rand(0.62, 0.94)), x0: boss ? boss.x - boss.w * 0.2 : fx + fw * rand(0.8, 1), y0: boss ? boss.y - boss.h * 0.6 : lerp(q.y0, q.y1, 0.5), top: rand(0.7, 1) * (q.y1 - fy * 0.7), lag: 0.12 + i * 0.07 }; });
      salvo = { l, t0: t, d: ms / 1000, marks: marks2, spr: o.throwSvg ? spr(o.throwSvg, unit * 0.62) : null };
      if (boss) boss.sq = 0.9;
    },
    barrageEnd(blocked) {
      if (!salvo) return;
      const s = salvo;
      salvo = null;
      s.marks.forEach((m) => { if (blocked) { const y = m.y - unit * 0.9; booms.push({ x: m.x, y, k: 0.6, c: '#b5fffd', rot: rand(-1, 1), t: 0, d: 0.4, word: '' }); puff(m.x, y, 0.8, '#d6ffff'); } });
      if (!blocked) api.hurt(s.l, true, s.marks); else bump(4);
    },
    // noe traff troppene dine
    hurt(l, many = true, marks2 = null) {
      const q = geo[l ?? pick(occ)], a = alive(1, l);
      const pts = marks2 || [0, 1].map(() => ({ x: fx + fw * rand(0.14, 0.38), y: lerp(q.y0, q.y1, rand(0.5, 0.95)) }));
      pts.forEach((m, i) => boom(m.x, m.y - unit * 0.3, i ? 0.8 : 1.15, i ? '' : 'BOOM!'));
      a.slice(0, many ? 2 : 1).forEach((u) => fling(u, 0.9));
      bump(11);
    },
    artillery(n, cb) {
      let first = true;
      for (let i = 0; i < n; i++) {
        const [x, y] = boss && Math.random() < 0.6 ? [boss.x + rand(-0.3, 0.3) * boss.w, boss.y - rand(0.2, 0.7) * boss.h] : foePoint();
        drops.push({ kind: 'shell', x0: fx - 20 + i * 8, y0: fy + fh, x1: x + rand(-14, 14), y1: y, arc: fh * rand(0.45, 0.8), t: -i * 0.09, d: 0.48, hit: (d) => { strike(d.x1, d.y1, 1.15, i === 0 ? 'BOOM!' : ''); bump(6); if (first) { first = false; cb && cb(d.x1 - fx, d.y1 - fy); } } });
      }
      alive(1).forEach((u) => { if (u.k.cls === 'veh' || u.k.cls === 'sea') { u.rec = 1; u.fl = 1; } });
    },
    airstrike(cb) {
      const m = spr(o.missile, unit * 1.15);
      let first = true;
      for (let i = 0; i < 6; i++) {
        const [x, y] = boss && i % 2 ? [boss.x + rand(-0.3, 0.3) * boss.w, boss.y - rand(0.15, 0.7) * boss.h] : foePoint(occ[i % K]);
        drops.push({ kind: 'rocket', spr: m, x0: x - fw * 0.75, y0: -40 - i * 12, x1: x, y1: y, t: -i * 0.09, d: 0.46, hit: (d) => { strike(d.x1, d.y1, 1.5, i % 2 ? '' : 'KABOOM!'); bump(12); if (first) { first = false; cb && cb(d.x1 - fx, d.y1 - fy); } } });
      }
    },
    laser(d = 0.8) { beam = { t: 0, d }; },
    nuts() { for (let i = 0; i < 20; i++) { const [x, y] = foePoint(); drops.push({ kind: 'nut', x0: x + rand(-60, 20), y0: -20 - rand(0, 60), x1: x + rand(-20, 20), y1: y, t: -i * 0.035, d: rand(0.42, 0.6), hit: (q) => { puff(q.x1, q.y1, 0.6, '#e8c79a'); bump(2); if (i % 4 === 0) strike(q.x1, q.y1, 0.7); } }); } },
    bribe() {
      for (let i = 0; i < 22; i++) drops.push({ kind: 'bill', x0: fx + fw * rand(0.45, 1), y0: -20 - rand(0, 80), x1: fx + fw * rand(0.5, 0.98), y1: hz + gh * rand(0.2, 0.95), t: -i * 0.04, d: rand(0.8, 1.3), hit: null });
      let n = 0;
      for (const u of alive(-1)) if (!u.tg && u.k.cls !== 'prop' && n < 5 && Math.random() < 0.6) { flee(u, true); n++; }
    },
    // sjefen
    boss: o.boss ? {
      roar() { if (boss && (boss.st === 'idle' || boss.st === 'in')) { boss.st = 'roar'; boss.age = 0; boss.dx = 0; } },
      rage(v) { if (boss) boss.rage = v; },
      throwFrom() { boss.sq = 1; return { x: boss.x - boss.w * 0.28 - fx, y: boss.y - boss.h * 0.62 - fy }; },
      hit(k = 0.7) { if (boss) { boss.hit = k; boss.sq = k; } },
      head() { return { x: boss.x - fx, y: boss.y - boss.h * 0.98 - fy, w: boss.w }; },
      defeat() { if (boss && boss.st !== 'gone') { boss.st = 'shake'; boss.age = 0; boss.dx = 0; boss.hop = 0; marks.length = 0; } },
      laugh() { if (boss) { boss.st = 'roar'; boss.age = 0; } },
    } : null,
    end(kind) {
      endKind = kind;
      salvo = null; alarm = null; shieldOn = false;
      for (const u of units) { u.tg = false; if (u.cap) { u.cap = false; } }
      if (kind === 'win') {
        phase = 'won';
        units.filter((u) => u.side < 0 && u.st === 'hold').forEach((u, i) => { if (u.k.cls === 'prop') { boom(u.x, u.y - unit * 0.4, 1); fling(u); } else if (i % 2) flee(u); else fling(u); });
        const l = occ[Math.floor(K / 2)], q = geo[l];
        flagAt = { x: fx + fw * 0.64, y: lerp(q.y0, q.y1, 0.7), t: calm ? 0 : -0.45, spr: spr(o.flag, unit * 1.5) };
      } else {
        phase = 'lost';
        units.filter((u) => u.side > 0 && u.st === 'hold').forEach((u) => flee(u));
      }
    },
    relayout: () => { layout(); if (boss && boss.st !== 'gone') { const st = boss.st, rage = boss.rage; placeBoss(); boss.st = st === 'in' ? 'in' : 'idle'; if (st !== 'in') boss.dx = 0; boss.rage = rage; } },
    get counts() { return { me: alive(1).length, foe: alive(-1).length, phase, endKind, quality, sprites: sprites.size, failed: [...sprites.values()].filter((s) => s.failed).length, W, H, fx, fy, fw, fh, hz, unit, dpr }; },
    destroy,
  };
  function destroy() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
    for (const s of sprites.values()) { if (s.c) s.c.width = 0; if (s.white) s.white.width = 0; }
    sprites.clear();
    cv.remove();
  }
  const onResize = () => api.relayout();

  // ---------- start ----------
  layout();
  for (const l of occ) groups[l] = { me: arrange(o.lanes[l].me, 1), foe: arrange(o.lanes[l].foe, -1) };
  if (o.boss) placeBoss();
  for (const l of occ) { for (const s of groups[l].me.slots) addUnit(1, l, s, calm); for (const s of groups[l].foe.slots) addUnit(-1, l, s, calm); }
  const wx = WEATHER[o.weather];
  if (wx && !calm) for (let i = 0; i < wx.n; i++) weather.push({ x: rand(0, W), y: rand(0, H), vx: rand(...wx.vx), vy: rand(...wx.vy), r: rand(...wx.r), c: pick(wx.c), ph: rand(0, TAU), leaf: wx.leaf });
  api.ready = Promise.all(load);
  window.addEventListener('resize', onResize);
  raf = requestAnimationFrame(frame);
  return api;
}
