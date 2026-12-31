// Byen rundt hovedkvarteret: tomtene, bygningene du eier, folketallet og landskapet.
// Bare rene funksjoner (ingen DOM). main.js tegner byen og tar imot trykk.
import { BUILDINGS } from './data.js';
import { seeded, hash } from './scenery.js';

const INK = '#2b2350';
const r1 = (x) => Math.round(x * 10) / 10;

// ---------- tomter ----------
export const COPY_STEPS = [1, 5, 10, 25, 50]; // så mange du må eie for at 1, 2, 3, 4 og 5 hus står i byen
export const copiesFor = (n) => COPY_STEPS.filter((k) => n >= k).length;
export const nextCopyAt = (n) => COPY_STEPS.find((k) => k > n) ?? null;
// Plassen til hvert hus i klyngen: [x, y opp fra bakken, størrelse]. De bakerste står først.
export const SPOTS = {
  1: [[0, 0, 1.06]],
  2: [[-30, 20, 0.8], [22, 0, 0.95]],
  3: [[-38, 23, 0.72], [37, 25, 0.72], [0, 0, 0.92]],
  4: [[-44, 27, 0.66], [6, 32, 0.66], [44, 9, 0.76], [-18, 0, 0.86]],
  5: [[-47, 29, 0.62], [1, 35, 0.62], [48, 29, 0.62], [-27, 4, 0.78], [27, 0, 0.78]],
};
export const PLOT_W = 152; // bredden på én tomt
export const HQ_HALF = 116; // halve plassen til hovedkvarteret i midten

// Alle tomtene i byen. De nyeste bygningene står nærmest hovedkvarteret, annenhver på høyre og venstre side.
// kind: 'own' = du eier den, 'sale' = kan kjøpes nå, 'soon' = kommer i neste kapittel
export function plotsOf(s) {
  const now = BUILDINGS.filter((b) => b.era === s.era);
  const old = BUILDINGS.filter((b) => b.era < s.era).reverse();
  const list = [...now, ...old].map((b) => {
    const n = s.buildings[b.id] || 0;
    return { id: b.id, era: b.era, n, copies: copiesFor(n), kind: n > 0 ? 'own' : 'sale' };
  });
  const next = BUILDINGS.find((b) => b.era === s.era + 1);
  if (next) list.push({ id: next.id, era: next.era, n: 0, copies: 0, kind: 'soon' });
  list.forEach((p, i) => { p.x = (i % 2 ? -1 : 1) * (HQ_HALF + PLOT_W * (Math.floor(i / 2) + 0.5)); });
  return list;
}
// Halve bredden av hele byen (hovedkvarteret står i midten)
export const townHalf = (plots) => HQ_HALF + PLOT_W * Math.ceil(plots.length / 2) + 86;

// ---------- folketall og størrelse ----------
const PEOPLE = [4, 3, 8, 40, 30, 90, 80, 400, 350, 2500, 1500, 9000, 7000, 40000, 60000]; // innbyggere per bygning
export const population = (s) => BUILDINGS.reduce((a, b, i) => a + (s.buildings[b.id] || 0) * PEOPLE[i], 0);
export const RANKS = [
  { at: 0, name: { nb: 'Gårdsplass', en: 'Farmyard' } },
  { at: 12, name: { nb: 'Grend', en: 'Hamlet' } },
  { at: 60, name: { nb: 'Landsby', en: 'Village' } },
  { at: 250, name: { nb: 'Tettsted', en: 'Small town' } },
  { at: 1000, name: { nb: 'Småby', en: 'Town' } },
  { at: 4000, name: { nb: 'By', en: 'City' } },
  { at: 15000, name: { nb: 'Storby', en: 'Big city' } },
  { at: 60000, name: { nb: 'Metropol', en: 'Metropolis' } },
  { at: 300000, name: { nb: 'Megaby', en: 'Megacity' } },
  { at: 2000000, name: { nb: 'Galaktisk hovedstad', en: 'Galactic capital' } },
];
export const rankOf = (pop) => { let i = 0; for (let k = 0; k < RANKS.length; k++) if (pop >= RANKS[k].at) i = k; return i; };

// ---------- landskapet ----------
const o = (w = 2.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const at = (x, y, k, inner) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${r1(k)})">${inner}</g>`;
const DECOR = {
  tree: (c) => `<path d="M-3.5 0v-15h7V0z" fill="#8a5a30" ${o()}/><path d="M-15-13a10 10 0 0 1-2-18a11 11 0 0 1 10-13a11.5 11.5 0 0 1 18 2a10 10 0 0 1 7 14a9 9 0 0 1-3 15z" fill="${c}" ${o()}/><path d="M-9-31q2-6 8-7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>`,
  pine: (c) => `<path d="M-3 0v-8h6v8z" fill="#7a5230" ${o()}/><path d="M0-50l12 17h-6l9 14h-5l9 13h-38l9-13h-5l9-14h-6z" fill="${c}" ${o()}/>`,
  palm: (c) => `<path d="M-3 0q6-20 1-40h6q5 20 0 40z" fill="#b98350" ${o()}/><path d="M2-40q-14-12-24 2 10-3 14 1-9 1-11 11 9-8 21-10 12 2 21 11-2-10-11-12 5-4 14 0-10-14-24-3z" fill="${c}" ${o()}/>`,
  bush: (c) => `<path d="M-16 0a8 8 0 0 1 1-13a9 9 0 0 1 14-6a9 9 0 0 1 14 5a8 8 0 0 1 3 14z" fill="${c}" ${o()}/>`,
  fern: (c) => `<path d="M0 0q-4-14-17-13 7 3 9 9-10-2-15 4 12-2 23 0 11-2 23 0-5-6-15-4 2-6 9-9Q4-14 0 0z" fill="${c}" ${o()}/>`,
  hay: () => `<ellipse cx="0" cy="-11" rx="15" ry="11" fill="#f2cf62" ${o()}/><path d="M-6-11a6 5 0 1 1 6 5M0-11a2.4 2 0 1 0-2.4-2" fill="none" stroke="#c99b34" stroke-width="2" stroke-linecap="round"/>`,
  fence: () => `<path d="M-26-10h52M-26-4h52" stroke="${INK}" stroke-width="6.5" stroke-linecap="round"/><path d="M-26-10h52M-26-4h52" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>${[-22, -11, 0, 11, 22].map((x) => `<path d="M${x - 3} 1v-15l3-4 3 4V1z" fill="#fff" ${o(2.2)}/>`).join('')}`,
  mail: () => `<path d="M-2 0v-16h4V0z" fill="#8a5a30" ${o(2)}/><path d="M-9-16v-7a7 7 0 0 1 7-7h6a7 7 0 0 1 7 7v7z" fill="#4f7cff" ${o()}/><path d="M8-28v-8h7v4H8" fill="#ff5d5d" ${o(2)}/>`,
  hydrant: () => `<path d="M-6 0v-15a6 6 0 0 1 12 0V0zM-9-10h18M-8 0H8" fill="#ff5d5d" ${o()}/><circle cx="0" cy="-10" r="2.4" fill="#ffd23f" ${o(1.6)}/>`,
  lamp: () => `<circle cx="0" cy="-49" r="13" fill="#ffe680" opacity=".35"/><path d="M-2 0v-42h4V0z" fill="#4b5568" ${o(2)}/><circle cx="0" cy="-49" r="6.5" fill="#fff3b8" ${o(2.2)}/><path d="M-6 0H6" ${o(4)}/>`,
  bench: () => `<path d="M-14 0v-9M14 0v-9" ${o(3.5)}/><path d="M-18-9h36v-4h-36zM-17-16h34v-5h-34z" fill="#c98a4f" ${o(2)}/>`,
  rock: () => `<path d="M-15 0l3-11 9-6 10 4 8 13z" fill="#aaa3c4" ${o()}/><path d="M-6-11l5-2" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>`,
  crater: () => `<ellipse cx="0" cy="-3" rx="24" ry="6" fill="#857da3" ${o(2)}/><ellipse cx="0" cy="-1.6" rx="17" ry="3.4" fill="#6f688d"/>`,
  dish: () => `<path d="M-7 0l7-16 7 16z" fill="#e3e9f2" ${o(2.2)}/><path d="M-16-32q2 18 22 19z" fill="#fff" ${o()}/><path d="M-6-22l9-10" ${o(2.2)}/><circle cx="4" cy="-33" r="2.6" fill="#ff5d5d" ${o(1.6)}/>`,
  solar: () => `<path d="M-2 0v-10h4V0z" fill="#4b5568" ${o(2)}/><path d="M-19-9l5-19h31l5 19z" fill="#3d63d6" ${o()}/><path d="M-3-28l-2 19M8-28l2 19M-17-18h36" stroke="#8fb2ff" stroke-width="1.6"/>`,
  eye: () => `<path d="M-3 0q-7-18 0-36h6q7 18 0 36z" fill="#6bd48a" ${o()}/><circle cx="0" cy="-43" r="11" fill="#fff" ${o()}/><circle cx="2" cy="-43" r="5.4" fill="#7a2d92"/><circle cx="3.4" cy="-44.6" r="1.8" fill="#fff"/>`,
  crystal: () => `<path d="M-13 0l-3-17 7-10 7 10-2 17z" fill="#7ffcff" ${o(2.2)}/><path d="M-3 0l-3-28 8-13 9 13-3 28z" fill="#ff9ee8" ${o()}/><path d="M2-36v32" stroke="#fff" stroke-width="2" opacity=".6"/>`,
  flower: () => [[-9, '#ff77c8'], [0, '#ffd23f'], [9, '#ff8a3d']].map(([x, c], i) => `<path d="M${x} 0v-${7 + i * 2}" stroke="#3f8f3a" stroke-width="2.4" stroke-linecap="round"/><circle cx="${x}" cy="${-9 - i * 2}" r="4" fill="${c}" ${o(1.8)}/>`).join(''),
};
const LAND = [
  { g: ['#a9dd6c', '#6fb943'], road: ['#dcb279', '#bf935a'], tuft: '#4f9a34', leaf: '#5cb548', back: ['tree', 'tree', 'hay', 'tree'], front: ['fence', 'bush', 'flower', 'hay'] },
  { g: ['#afdc7d', '#74bd53'], road: ['#9399ac', '#747a8f'], dash: '#ffe28a', tuft: '#54983b', leaf: '#62b84e', back: ['tree', 'tree', 'lamp', 'tree'], front: ['mail', 'bush', 'hydrant', 'flower'] },
  { g: ['#bfe297', '#8abf66'], road: ['#a59a88', '#86796a'], dash: '#fff3d0', tuft: '#5f9a4a', leaf: '#3f9a63', back: ['pine', 'pine', 'rock', 'pine'], front: ['bush', 'rock', 'lamp', 'flower'] },
  { g: ['#8fd163', '#529e3f'], road: ['#cf9762', '#ab7646'], tuft: '#37803a', leaf: '#35a857', back: ['palm', 'palm', 'fern', 'palm'], front: ['fern', 'flower', 'bush', 'fern'] },
  { g: ['#a3da88', '#6cae58'], road: ['#80869b', '#636980'], dash: '#ffffff', tuft: '#4d9447', leaf: '#53b562', back: ['lamp', 'tree', 'tree', 'lamp'], front: ['bench', 'bush', 'hydrant', 'flower'] },
  { g: ['#cfc9de', '#9d96b6'], road: ['#8f88ac', '#726b91'], dash: '#7ffcff', leaf: '#aaa3c4', back: ['rock', 'dish', 'rock', 'solar'], front: ['crater', 'rock', 'crater', 'rock'] },
  { g: ['#bd74d6', '#8145a2'], road: ['#5f327d', '#46225f'], dash: '#ff8fe0', leaf: '#6bd48a', back: ['eye', 'crystal', 'eye', 'eye'], front: ['crystal', 'crater', 'crystal', 'eye'] },
];
// Avisstativet ved hovedkvarteret. En ny utgave stikker opp til den er lest.
export const paperBoxSVG = (fresh) => `<svg viewBox="0 0 48 64" aria-hidden="true">${fresh ? '<g class="pb-new"><path d="M13 22V5h22v17z" fill="#fffdf2" stroke="#2b2350" stroke-width="2.4" stroke-linejoin="round"/><path d="M17 9h14M17 13h8M17 17h14" stroke="#2b2350" stroke-width="2" stroke-linecap="round"/></g>' : ''}<path d="M13 60V48M35 60V48" stroke="#2b2350" stroke-width="4" stroke-linecap="round"/><path d="M7 26q17-14 34 0z" fill="#ff8a8a" stroke="#2b2350" stroke-width="2.6" stroke-linejoin="round"/><path d="M7 25h34v25H7z" fill="#e5484d" stroke="#2b2350" stroke-width="2.6" stroke-linejoin="round"/><rect x="12" y="29" width="24" height="16" rx="2" fill="#fffdf2" stroke="#2b2350" stroke-width="2"/><path d="M15 33h18M15 37h8M15 41h8" stroke="#2b2350" stroke-width="1.8" stroke-linecap="round"/><path d="M26 36h7v6h-7z" fill="#b9b3cc"/></svg>`;
export const LAND_H = 190; // høyden på landskapet i piksler
export const HORIZON = 118; // så høyt over bunnen ligger horisonten

function welcomeSign(x, name, bye, texts) {
  const lines = [bye ? texts.bye : texts.hi, name.length > 13 ? name.slice(0, 12) + '…' : name];
  const E2 = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return at(x, 132, 1, `<path d="M-30 0v-30h6V0zM24 0v-30h6V0z" fill="#8a5a30" ${o()}/><path d="M-47-68h94v41h-94z" fill="#3f9a63" ${o(3)}/><path d="M-42.500-63.500h85v32h-85z" fill="none" stroke="#fff" stroke-width="1.800"/>
    <text x="0" y="-51" text-anchor="middle" font-size="9.500" font-weight="700" fill="#fff" font-family="inherit">${E2(lines[0])}</text><text x="0" y="-37" text-anchor="middle" font-size="13" font-weight="800" fill="#ffe680" font-family="inherit">${E2(lines[1])}</text>`);
}

// Hele bakken som én SVG: gress, vei, trær og småting mellom tomtene, og skilt i hver ende
export function landSVG(era, half, name, texts) {
  const L = LAND[era], rnd = seeded(hash('land' + era));
  const H = LAND_H, top = H - HORIZON;
  let hill = `M${-half} ${top + 6}`;
  for (let x = -half; x < half; x += 200) hill += `q50-11 100 0t100 0`;
  let out = `<defs><linearGradient id="tg${era}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L.g[0]}"/><stop offset="1" stop-color="${L.g[1]}"/></linearGradient></defs>
    <path d="${hill}V${H}H${-half}z" fill="url(#tg${era})"/>`;
  // stier fra tomtene ned til veien
  for (let k = 0; HQ_HALF + PLOT_W * (k + 0.5) < half - 80; k++) for (const side of [-1, 1]) {
    const x = side * (HQ_HALF + PLOT_W * (k + 0.5));
    out += `<ellipse cx="${x}" cy="128" rx="66" ry="13" fill="#000" opacity=".09"/><path d="M${x - 11} 128h22l5 20h-32z" fill="${L.road[0]}" opacity=".75"/>`;
  }
  // gresstuster eller små kratre
  for (let i = 0; i < half / 9; i++) {
    const x = -half + rnd() * 2 * half, y = top + 14 + rnd() * 48;
    out += L.tuft ? `<path d="M${r1(x)} ${r1(y)}l-3-6M${r1(x)} ${r1(y)}v-8M${r1(x)} ${r1(y)}l3-6" stroke="${L.tuft}" stroke-width="1.800" stroke-linecap="round" opacity=".6"/>` : `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(4 + rnd() * 9)}" ry="2.4" fill="#1b1340" opacity=".13"/>`;
  }
  // trær og ting bak, mellom tomtene
  for (let k = 0; HQ_HALF + PLOT_W * k < half - 40; k++) for (const side of [-1, 1]) {
    const x = side * (HQ_HALF + PLOT_W * k), n = k * 2 + (side > 0 ? 1 : 0);
    out += at(x + (rnd() - 0.5) * 18, top + 22 + rnd() * 8, 0.86 + rnd() * 0.2, DECOR[L.back[n % L.back.length]](L.leaf));
    if (k) out += at(x + (rnd() - 0.5) * 26, 134 + rnd() * 3, 0.8, DECOR[L.front[(n + 1) % L.front.length]](L.leaf));
  }
  // veien
  out += `<path d="M${-half} 144h${2 * half}v33h${-2 * half}z" fill="${L.road[0]}"/><path d="M${-half} 168h${2 * half}v9h${-2 * half}z" fill="${L.road[1]}"/><path d="M${-half} 144h${2 * half}M${-half} 177h${2 * half}" ${o(2.5)}/>`;
  if (L.dash) out += `<path d="M${-half} 158.500h${2 * half}" stroke="${L.dash}" stroke-width="3" stroke-dasharray="22 18" opacity=".85"/>`;
  else for (let i = 0; i < half / 22; i++) out += `<ellipse cx="${r1(-half + rnd() * 2 * half)}" cy="${r1(149 + rnd() * 18)}" rx="${r1(2 + rnd() * 3)}" ry="1.500" fill="${L.road[1]}"/>`;
  out += welcomeSign(-half + 50, name, false, texts) + welcomeSign(half - 50, name, true, texts);
  return `<svg class="town-land" viewBox="${-half} 0 ${2 * half} ${H}" width="${2 * half}" height="${H}" aria-hidden="true" focusable="false">${out}</svg>`;
}
