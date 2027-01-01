// Tegneserien: én stripe før hvert kapittel (0–6), én når galaksen er vunnet (7) og én når man begynner på nytt (8).
// Rutene settes sammen av tegningene fra resten av spillet, så generalen har på seg det spilleren har valgt.
// Fila rører ikke skjermen: comicHTML gir teksten, og main.js viser den (openComic).
import { mascot, hq, unitArt, enemyArt, citizenArt, planet, burgee } from './art.js';
import { bossArt } from './bossart.js';
import { petArt } from './petart.js';
import { RAID_ART } from './raidart.js';
import { HP_ART } from './happenart.js';
import { townFar } from './scenery.js';
import { ERAS } from './data.js';

const T = (nb, en) => ({ nb, en });
const INK = '#2b2350', H = 170;
export const PANEL_W = { 6: 360, 4: 238, 3: 177, 2: 116 }; // bredden ei rute er tegnet i, etter hvor mange sjettedeler den tar
const S = (w = 2.6) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

// ---------- tegningene ----------
// x er midten, y er der føttene står, h er høyden. Klasser og størrelser fra originalen fjernes, så stilarkene ikke rører dem.
const FEET = { gen: 0.94, face: 0.99, boss: 0.975, pet: 0.94, jerv: 0.985, hq: 0.94, unit: 0.92, foe: 0.92, enemy: 0.92, cit: 0.93, planet: 0.97, hp: 0.97, prop: 1 };
function put(svg, x, y, h, feet, { flip, r, sy } = {}) {
  const vb = /viewBox="([^"]+)"/.exec(svg)[1].split(/[ ,]+/).map(Number), w = (h * vb[2]) / vb[3], n = (v) => +v.toFixed(1);
  const inner = svg.replace(/^\s*<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  return `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''}${flip || sy ? ` scale(${flip ? -1 : 1} ${sy || 1})` : ''}"><svg x="${n(-w / 2)}" y="${n(-h * feet)}" width="${n(w)}" height="${n(h)}" viewBox="${vb.join(' ')}" overflow="visible">${inner}</svg></g>`;
}
const svg = (vb, inner) => `<svg viewBox="${vb}">${inner}</svg>`;
const sign = (lang, begin) => {
  const t = (begin ? T('BEGYNNER HER', 'STARTS HERE') : T('SLUTTER HER', 'ENDS HERE'))[lang];
  return svg('0 0 120 110', `<path d="M54 50h12v60H54z" fill="#a8703c" ${S(3)}/><path d="M5 10l108-5 2 50-109 5z" fill="#e0aa68" ${S(3.4)}/><path d="M7 27l107-4M7 44l107-4" stroke="#c58a4a" stroke-width="2"/><circle cx="13" cy="17" r="2.400" fill="${INK}"/><circle cx="106" cy="13" r="2.400" fill="${INK}"/>
    <g font-family="var(--font-display)" text-anchor="middle" fill="${INK}" transform="rotate(-2 60 32)"><text x="60" y="33" font-size="25">OHIO</text><text x="60" y="50" font-size="13.500">${t}</text></g>`);
};
const PROP = {
  sign: (l) => sign(l), begin: (l) => sign(l, true),
  phone: () => svg('0 0 100 84', `<path d="M22 44q28-16 56 0l12 32q2 6-6 6H16q-8 0-6-6z" fill="#e5484d" ${S(3.2)}/><circle cx="50" cy="60" r="13" fill="#fff" ${S(2.6)}/><circle cx="50" cy="60" r="4.500" fill="#ffd23f" ${S(2)}/><path d="M6 30q0-18 44-18t44 18v6q0 5-6 5H76q-6 0-6-6v-5q-20-5-40 0v5q0 6-6 6H12q-6 0-6-5z" fill="#ff7a7f" ${S(3.2)}/>`),
  receipt: (l) => svg('0 0 64 92', `<path d="M4 4h56v82l-7-6-7 6-7-6-7 6-7-6-7 6-7-6-7 6z" fill="#fffdf5" ${S(3)}/><g font-family="var(--font-display)" fill="${INK}" text-anchor="middle"><text x="32" y="22" font-size="${l === 'en' ? 9.5 : 10.5}">${T('GRØNLAND', 'GREENLAND')[l]}</text><text x="32" y="38" font-size="9">${T('1 STK', '1 PC')[l]}</text></g><path d="M12 46h40M12 53h28" stroke="#b9b2d0" stroke-width="2.400"/><g transform="rotate(-12 32 68)"><rect x="9" y="59" width="46" height="16" rx="3" fill="none" stroke="#e5484d" stroke-width="2.600"/><text x="32" y="71" font-size="10.500" text-anchor="middle" fill="#e5484d" font-family="var(--font-display)">${T('BETALT', 'PAID')[l]}</text></g>`),
  floe: () => svg('0 0 140 40', `<path d="M6 16l22-12 40 3 34-5 32 12-10 18-34 4-46-2-30 2z" fill="#d6efff" ${S(3)}/><path d="M8 17l22-9 38 3 34-4 28 9-30 6-50-2z" fill="#fff"/>`),
  cube: () => svg('0 0 60 30', `<path d="M4 9l16-6 24 1 12 7-4 15H10z" fill="#d6efff" ${S(3)}/><path d="M7 10l14-4 22 1 9 5-20 3z" fill="#fff"/>`),
  palm: () => { const leaf = (r) => `<path d="M50 40q20-26 44-16-12 5-15 12-14-6-29 4z" fill="#4fb843" ${S(2.8)} transform="rotate(${r} 50 40)"/>`, side = leaf(44) + leaf(8) + leaf(-34); return svg('0 0 100 120', `<path d="M8 120q8-16 42-16t42 16z" fill="#ffe0a0" ${S(3)}/><path d="M42 108q-6-36 4-68h9q-7 34 1 68z" fill="#a8703c" ${S(3)}/><g transform="translate(100 0) scale(-1 1)">${side}</g>${side}<circle cx="44" cy="45" r="5" fill="#8a5a30" ${S(2.2)}/><circle cx="56" cy="46" r="5" fill="#8a5a30" ${S(2.2)}/>`); },
  scope: () => svg('0 0 120 110', `<path d="M58 62L36 106M58 62l24 44M58 62v44" ${S(8)} fill="none"/><path d="M58 62L36 106M58 62l24 44M58 62v44" stroke="#a8703c" stroke-width="3.600" stroke-linecap="round" fill="none"/><g transform="rotate(-28 58 56)"><rect x="12" y="44" width="78" height="22" rx="4" fill="#4f7df0" ${S(3.2)}/><rect x="84" y="39" width="18" height="32" rx="4" fill="#ffd23f" ${S(3.2)}/><rect x="2" y="48" width="14" height="14" rx="3" fill="#ffd23f" ${S(3)}/></g>`),
  cup: () => svg('0 0 40 40', `<path d="M8 12h22v16q0 8-8 8h-6q-8 0-8-8z" fill="#fff" ${S(2.8)}/><path d="M30 16h3q5 0 5 5t-5 5h-3" fill="none" ${S(2.8)}/><path d="M9.500 13h19v4h-19z" fill="#7a4a24"/><path d="M14 8q-2-3 0-6M22 8q-2-3 0-6" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/>`),
  white: () => svg('0 0 60 90', `<path d="M8 4v84" ${S(6)}/><path d="M8 4v84" stroke="#a8703c" stroke-width="2.600"/><path d="M9 6q12-6 24 0t22 0v28q-12 6-22 0t-24 0z" fill="#fff" ${S(2.8)}/>`),
  puff: () => svg('0 0 120 70', `<path d="M14 62q-14-4-10-18 2-10 14-10 2-20 22-20 12 0 18 10 8-8 20-4 12 4 12 16 18-4 22 10 2 14-12 16z" fill="#fff" ${S(3)}/><path d="M26 56q-8-4-4-12M62 58q-10-4-6-16M92 56q8-4 6-12" fill="none" stroke="#cfd6e6" stroke-width="3" stroke-linecap="round"/>`),
  portal: () => svg('0 0 120 120', `${[['#2b2350', 58], ['#7a3ff0', 54], ['#b06bff', 42], ['#ff8be0', 30], ['#fff3c4', 16]].map(([c, r]) => `<circle cx="60" cy="60" r="${r}" fill="${c}"/>`).join('')}<path d="M60 12q34 6 40 40M22 84q-16-30 8-56M100 76q-16 32-50 30" fill="none" stroke="#fff" stroke-width="3.400" stroke-linecap="round" opacity=".7"/><circle cx="60" cy="60" r="58" fill="none" ${S(3.4)}/>`),
  tear: () => svg('0 0 20 28', `<path d="M10 2q9 12 7 18-2 6-7 6t-7-6q-2-6 7-18z" fill="#7fd3ff" ${S(2.4)}/>`),
  sun: () => svg('0 0 60 60', `<circle cx="30" cy="30" r="20" fill="#ffe066" ${S(3)}/>${Array.from({ length: 8 }, (_, i) => `<path d="M30 5V1" stroke="#ffe066" stroke-width="4" stroke-linecap="round" transform="rotate(${i * 45} 30 30)"/>`).join('')}`),
};
const ART = {
  gen: (v) => mascot(v), face: (v) => mascot(v, { crop: true }), boss: (v) => bossArt(v), pet: (v) => petArt(v, 1), jerv: (v) => RAID_ART.grunt(v), hq: (v) => hq(v),
  unit: (v) => unitArt(v), foe: (v) => unitArt(v, 'foe'), enemy: (v) => enemyArt(v), cit: (v) => citizenArt(v), planet: (v) => planet(v), hp: (v) => HP_ART[v](), prop: (v, l) => PROP[v](l),
};

// ---------- bakgrunnene ----------
const dots = (w, o) => `<rect width="${w}" height="${H}" fill="url(#cx-dots)" opacity="${o}"/>`;
const stars = (w, n = 26) => Array.from({ length: n }, (_, i) => `<circle cx="${((i * 97 + 13) % (w * 10)) / 10 * 1 + ((i * 53) % w) * 0.9 % w}" cy="${(i * 37 + 11) % 150}" r="${0.8 + (i % 3) * 0.5}" fill="#fff" opacity="${0.5 + (i % 4) * 0.14}"/>`).join('');
const BG = {
  // landskapet fra kapittel e. o.x skyver det sidelengs, o.sky gir en annen himmel
  land(w, e, o = {}) {
    const t = ERAS[e].theme, far = townFar(e).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    return `<rect width="${w}" height="${H}" fill="${o.sky || t.sky1}"/><ellipse cx="${w / 2}" cy="132" rx="${w * 0.8}" ry="82" fill="${o.glow || t.sky2}" opacity=".85"/>${dots(w, 0.35)}${e > 4 ? stars(w) : ''}<g transform="translate(${-(o.x || 20)} -2)">${far}<g transform="translate(400 0)">${far}</g></g><rect y="126" width="${w}" height="50" fill="${t.ground}"/><path d="M0 127h${w}" stroke="${INK}" stroke-width="2.400" opacity=".55"/><path d="M0 148h${w}v24H0z" fill="${INK}" opacity=".07"/>`;
  },
  snow: (w, o = {}) => `<rect width="${w}" height="${H}" fill="#a9dcff"/><ellipse cx="${w / 2}" cy="120" rx="${w * 0.8}" ry="70" fill="#e6f6ff"/>${dots(w, 0.5)}<path d="M${-(o.x || 0)} 126l46-58 22 24 30-44 52 74 26-34 34 38 30-50 54 54 30-36 46 32v12z" fill="#b9cfe8" ${S(2)} stroke-opacity=".35"/><path d="M0 124q${w / 4}-12 ${w / 2} 0t${w / 2} 0v50H0z" fill="#fff" ${S(2.4)} stroke-opacity=".5"/><path d="M0 150q${w / 3}-8 ${w} 2v20H0z" fill="#dcecf8"/>`,
  sea: (w) => `<rect width="${w}" height="${H}" fill="#8fd3ff"/><ellipse cx="${w * 0.6}" cy="116" rx="${w * 0.7}" ry="64" fill="#e2f6ff"/>${dots(w, 0.45)}<rect y="112" width="${w}" height="60" fill="#3fa0ea"/><path d="M0 113h${w}" stroke="${INK}" stroke-width="2.400" opacity=".5"/>${[122, 138, 156].map((y, k) => Array.from({ length: Math.ceil(w / 60) + 1 }, (_, i) => `<path d="M${i * 62 - k * 21} ${y}q9-7 18 0t18 0" fill="none" stroke="#bfe6ff" stroke-width="2.600" stroke-linecap="round"/>`).join('')).join('')}`,
  space: (w, c = '#2a1f66', g = '#5b3fb0') => `<rect width="${w}" height="${H}" fill="${c}"/><ellipse cx="${w * 0.6}" cy="150" rx="${w * 0.75}" ry="90" fill="${g}" opacity=".75"/>${dots(w, 0.1)}${stars(w, 34)}`,
  burst(w, a, b) { const cx = w / 2, cy = 104; return `<rect width="${w}" height="${H}" fill="${a}"/>${Array.from({ length: 12 }, (_, i) => { const p = (k) => { const r = ((i * 30 + k) * Math.PI) / 180; return `${(cx + Math.cos(r) * 320).toFixed(0)} ${(cy + Math.sin(r) * 320).toFixed(0)}`; }; return `<path d="M${cx} ${cy}L${p(0)} ${p(15)}z" fill="${b}"/>`; }).join('')}${dots(w, 0.22)}`; },
};

// ---------- stripene ----------
// Ei rute: w (sjettedeler), bg [navn, …], art [[type, hva, x, y, h, {flip, r}]], cap [tekst, 'b' = nederst], say [[tekst, x %, y %, hale, bredde %]] og fx [tekst, x, y, vinkel, størrelse, farge].
// x under 0 måles fra høyre. Halen peker ned til venstre (bl), ned til høyre (br), til venstre (l) eller til høyre (r).
const G = (drip, buckeye, zorgon) => ({ drip, buckeye, zorgon }); // generalen sier det på sin egen måte
export const STRIPS = [
  { // 0: Ohio
    p: [
      { w: 6, bg: ['land', 0], art: [['hq', 0, 282, 150, 112], ['gen', 'happy', 92, 160, 88], ['hp', 'cow', 176, 158, 46], ['cit', 'goose', 346, 163, 40, { flip: 1 }]], cap: [T('Ohio. En helt vanlig tirsdag.', 'Ohio. A completely normal Tuesday.')], say: [[T('Stille i dag.', 'Quiet today.'), 33, 24, 'bl']] },
      { w: 3, bg: ['burst', '#2f5fc4', '#3f74e0'], art: [['jerv', 0, 90, 168, 112]], cap: [T('Nabo: Michigan', 'Rival: Michigan'), 'b'], say: [[T('Ohio er kjedelig!', 'Ohio is boring!'), 5, 4, 'br']] },
      { w: 3, bg: ['burst', '#d64550', '#ea6a72'], art: [['face', 'sad', 88, 172, 118]], say: [[T('… kjedelig?', '… boring?'), 6, 4, 'br']] },
      { w: 6, bg: ['land', 0, { sky: '#ffb36b', glow: '#ffe9c2', x: 120 }], art: [['unit', 'truck', 312, 160, 74, { flip: 1 }], ['unit', 'militia', 62, 158, 66], ['unit', 'hunter', 112, 162, 66], ['unit', 'militia', 252, 158, 66, { flip: 1 }], ['gen', 'happy', 182, 162, 98]], say: [[G(T('Wallah, da tar vi hele verden!', 'Bet. Then we take the whole world!'), T('Greit. Da tar vi verden. Før middag.', 'Fine. Then we take the world. Before dinner.'), T('Uhøflig. Da tar vi planeten deres.', 'Rude. Then we take their planet.')), 3, 5, 'br'], [T('JA! … vent, hva?', 'YEAH! … wait, what?'), -3, 19, 'bl']] },
    ],
  },
  { // 1: USA, etter Gåsezilla
    p: [
      { w: 4, bg: ['land', 0], art: [['boss', 'goose', 132, 166, 122], ['prop', 'white', 206, 164, 74], ['pet', 'goose', 40, 163, 42]], cap: [T('Gåsezilla ga seg. Motvillig.', 'Goosezilla gave up. Sort of.')], say: [['HONK.', 6, 27, 'br']] },
      { w: 2, bg: ['land', 0, { x: 210 }], art: [['prop', 'sign', 58, 160, 96]] },
      { w: 2, bg: ['burst', '#ffc93d', '#ffdf7a'], art: [['gen', 'happy', 36, 168, 88], ['prop', 'sign', 74, 138, 62, { r: 15 }]], fx: [T('RYKK!', 'YOINK!'), 58, 44, -8, 27, '#e5484d'] },
      { w: 4, bg: ['land', 1], art: [['gen', 'happy', 62, 164, 92], ['prop', 'sign', 112, 150, 78, { r: 16 }]], say: [[G(T('Skiltet var bare et forslag, bror.', 'That sign was just a suggestion, bro.'), T('Da slutter Ohio et annet sted.', 'Then Ohio ends somewhere else.'), T('Grenser er for små planeter.', 'Borders are for small planets.')), -3, 5, 'bl']] },
      { w: 6, bg: ['land', 1, { x: 90 }], art: [['boss', 'eagle', 306, 164, 112], ['unit', 'tank', 64, 160, 76], ['unit', 'soldier', 130, 162, 66], ['unit', 'soldier', 168, 158, 62], ['unit', 'heli', 196, 92, 74]], cap: [T('49 stater venter. Ingen av dem vet det ennå.', '49 states to go. None of them know it yet.')] },
    ],
  },
  { // 2: Nord-Amerika, etter President Ørn
    p: [
      { w: 6, bg: ['land', 1], art: [['boss', 'eagle', 86, 166, 112, { flip: 1 }], ['gen', 'happy', 314, 163, 88]], say: [[T('Jeg legger ned veto!', 'I veto this!'), 4, 4, 'bl'], [T('Mot hva?', 'Against what?'), -5, 8, 'br'], [T('… Alt.', '… Everything.'), 42, 44, 'l']] },
      { w: 3, bg: ['snow'], art: [['enemy', 'bear', 92, 166, 98]], cap: [T('Canada', 'Canada'), 'b'], say: [[T('Unnskyld at vi er i veien.', 'Sorry for being in the way.'), 5, 4, 'bl']] },
      { w: 3, bg: ['snow', { x: 90 }], art: [['gen', 'happy', 50, 166, 90], ['prop', 'sign', 124, 158, 88]], say: [[G(T('Litt lenger, bror.', 'A bit further, bro.'), T('Bare litt lenger.', 'Just a bit further.'), T('Lenger.', 'Further.')), 6, 4, 'bl']] },
      { w: 6, bg: ['sea'], art: [['unit', 'carrier', 252, 162, 104], ['unit', 'ship', 96, 164, 84], ['unit', 'jet', 58, 94, 50], ['unit', 'jet', 148, 106, 42], ['gen', 'happy', 246, 122, 46]], cap: [T('Nå med fly, båter og altfor mye sirup.', 'Now with jets, boats and far too much syrup.')] },
    ],
  },
  { // 3: Sør-Amerika, etter Kong Hvalross
    p: [
      { w: 4, bg: ['snow'], art: [['boss', 'walrus', 142, 170, 112]], say: [[T('Grønland er ikke til salgs!', 'Greenland is not for sale!'), 4, 4, 'bl']] },
      { w: 2, bg: ['burst', '#56b7f2', '#7fcdfa'], art: [['gen', 'happy', 38, 168, 88], ['prop', 'receipt', 84, 158, 76, { r: 8 }]], say: [[T('Jeg har kvittering.', 'I have a receipt.'), 5, 4, 'bl']] },
      { w: 3, bg: ['sea'], art: [['prop', 'sun', 150, 62, 44], ['prop', 'floe', 88, 170, 34], ['gen', 'happy', 62, 158, 58], ['prop', 'sign', 114, 158, 50]], cap: [T('Tre uker senere', 'Three weeks later')], say: [[T('Er vi framme?', 'Are we there yet?'), 5, 27, 'bl']] },
      { w: 3, bg: ['sea'], art: [['prop', 'palm', 132, 138, 88], ['prop', 'cube', 60, 164, 24], ['gen', 'sad', 60, 152, 82]], fx: [T('PLOPP', 'PLOP'), 56, 56, -8, 26, '#fff'] },
      { w: 6, bg: ['land', 3, { sky: '#2f8f7a', glow: '#8fe3c0' }], art: [['enemy', 'gator', 60, 164, 92, { flip: 1 }], ['enemy', 'gator', 312, 164, 92], ['boss', 'toucan', 180, 166, 124]], say: [[T('Vi har ventet på deg. Sett deg.', 'We have been expecting you. Sit down.'), -3, 6, 'bl']] },
    ],
  },
  { // 4: verden, etter Don Tukan
    p: [
      { w: 6, bg: ['land', 3], art: [['boss', 'toucan', 88, 167, 110, { flip: 1 }], ['gen', 'happy', 316, 163, 88]], say: [[T('Familien er imponert.', 'The family is impressed.'), 4, 3, 'bl'], [T('Hvilken familie?', 'Which family?'), -4, 8, 'br'], [T('Fruktfamilien.', 'The fruit family.'), 42, 46, 'l']] },
      { w: 3, bg: ['space', '#3b7fd0', '#8fd0ff'], art: [['planet', 'earth', 116, 184, 160], ['flag', 0, 92, 72, 1.1], ['flag', 0, 100, 104, 1], ['gen', 'happy', 32, 168, 70]], say: [[T('Hvor mye er igjen?', 'How much is left?'), 5, 4, 'bl']] },
      { w: 3, bg: ['burst', '#9a6bd6', '#b38ae6'], art: [['cit', 'scientist', 90, 168, 112]], say: [[T('Resten.', 'The rest.'), 8, 5, 'br']] },
      { w: 6, bg: ['land', 4], art: [['unit', 'mech', 44, 162, 84], ['unit', 'rocket', 92, 116, 60], ['foe', 'soldier', 150, 162, 66], ['foe', 'tank', 206, 160, 72], ['enemy', 'kangaroo', 268, 163, 78], ['enemy', 'penguin', 324, 163, 62], ['prop', 'cup', 130, 166, 22], ['prop', 'cup', 236, 166, 22], ['prop', 'cup', 300, 167, 22]], cap: [T('Resten ba om betenkningstid. De fikk en kaffe.', 'The rest wanted to think. They got coffee.')] },
    ],
  },
  { // 5: solsystemet, etter Keiserpingvinen
    p: [
      { w: 6, bg: ['space'], art: [['planet', 'earth', 180, 190, 200], ['flag', 0, 142, 64, 1.1], ['flag', 0, 190, 54, 1.1], ['flag', 0, 208, 92, 1.1], ['flag', 0, 130, 104, 1.1], ['flag', 0, 172, 122, 1.1], ['flag', 0, 168, 84, 1.1], ['planet', 'moon', 318, 92, 44], ['hp', 'ufo', 50, 128, 30]], cap: [T('Jorda er ferdig. Alt er Ohio nå.', 'Earth is finished. It is all Ohio now.')] },
      { w: 3, bg: ['snow'], art: [['pet', 'penguin', 26, 166, 44], ['gen', 'sad', 74, 166, 88], ['prop', 'sign', 138, 158, 78]], say: [[T('Hva gjør vi nå?', 'What do we do now?'), 6, 4, 'bl']] },
      { w: 3, bg: ['land', 0, { sky: '#2a1f66', glow: '#5b3fb0', x: 150 }], art: [['beam', 0, 108, 74, 96], ['hp', 'cow', 108, 114, 32, { r: -14 }], ['hp', 'ufo', 108, 78, 46], ['gen', 'sad', 26, 168, 62]], say: [[T('Hei! Den er vår!', 'Hey! That’s ours!'), -3, 72, 'l']] },
      { w: 6, bg: ['land', 0, { sky: '#3a2a80', glow: '#ff9fa8', x: 40 }], art: [['planet', 'moon', 326, 74, 50], ['hq', 0, 300, 152, 70], ['prop', 'puff', 74, 172, 60], ['prop', 'puff', 134, 176, 50], ['unit', 'rocket', 196, 142, 124], ['prop', 'sign', 222, 98, 48, { r: 42 }]], cap: [T('Ohio i verdensrommet. Ingen spurte hvorfor.', 'Ohio in space. Nobody asked why.')], fx: ['VROOOM!', 90, 92, -12, 31, '#ffd23f'] },
    ],
  },
  { // 6: galaksen, etter Overblobb Glorp
    p: [
      { w: 4, bg: ['space'], art: [['planet', 'pluto', 138, 172, 118], ['eyes', 0, 138, 108, 1], ['prop', 'tear', 112, 142, 20]], say: [[T('Er jeg en planet nå?', 'Am I a planet now?'), 4, 4, 'br']] },
      { w: 2, bg: ['space', '#35287a'], art: [['gen', 'happy', 58, 166, 92]], say: [[T('Nei. Du er Ohio.', 'No. You are Ohio.'), 5, 4, 'bl']] },
      { w: 2, bg: ['space', '#35287a', '#8a3fb0'], art: [['prop', 'sign', 60, 146, 92, { r: -10 }]] },
      { w: 4, bg: ['burst', '#4a1560', '#651d80'], art: [['boss', 'zorgon', 118, 170, 126]], say: [[T('Hvem satte skilt i galaksen MIN?', 'Who put a sign in MY galaxy?'), 3, 3, 'bl']] },
      { w: 6, bg: ['land', 6], art: [['unit', 'ohiostar', 282, 132, 104], ['unit', 'spacefighter', 222, 84, 46], ['unit', 'megamech', 158, 166, 92], ['unit', 'spacemarine', 328, 164, 66], ['gen', 'happy', 64, 165, 88]], cap: [T('Siste stopp: alt sammen.', 'Last stop: everything.')], say: [[G(T('Bror, nå tar vi alt.', 'Bro, now we take it all.'), T('Det var visst meg.', 'That would be me.'), T('Hei, pappa.', 'Hi, dad.')), 24, 26, 'bl']] },
    ],
  },
  { // 7: etter moderskipet
    title: T('Slutten?', 'The end?'), sub: T('Galaksen er vunnet', 'The galaxy is won'),
    p: [
      { w: 6, bg: ['land', 6], art: [['planet', 'mothership', 246, 186, 130, { r: 12 }], ['prop', 'puff', 206, 172, 40], ['prop', 'puff', 282, 176, 46], ['gen', 'happy', 234, 106, 66], ['prop', 'begin', 92, 162, 94], ['pet', 'zorgon', 156, 164, 44]], cap: [T('Galaksen er Ohio. Hele greia.', 'The galaxy is Ohio. The whole thing.')] },
      { w: 3, bg: ['burst', '#ffc93d', '#ffdf7a'], art: [['prop', 'phone', 88, 160, 82]], fx: ['RIIING!', 88, 52, -8, 36, '#e5484d'] },
      { w: 3, bg: ['burst', '#2f5fc4', '#3f74e0'], art: [['jerv', 1, 90, 170, 110]], cap: [T('Michigan', 'Michigan'), 'b'], say: [[T('Ohio er FORTSATT kjedelig.', 'Ohio is STILL boring.'), 5, 4, 'br']] },
      { w: 6, bg: ['land', 0, { sky: '#2a1f66', glow: '#5b3fb0', x: 60 }], art: [['prop', 'portal', 300, 92, 84], ['prop', 'scope', 196, 162, 82], ['gen', 'sad', 118, 162, 96]], say: [[G(T('Wallah. Finnes det flere univers?', 'Bro. Are there more universes?'), T('Finnes det flere univers?', 'Are there any more universes?'), T('Da tar vi det neste universet også.', 'Then we take the next universe too.')), 3, 5, 'br', 53]] },
    ],
  },
  { // 8: nytt univers
    title: T('Nytt univers', 'New universe'), sub: T('Samme Ohio', 'Same Ohio'),
    p: [
      { w: 6, bg: ['land', 0, { sky: '#c9a2ff', glow: '#ffe6fb' }], art: [['hq', 0, 282, 150, 112], ['gen', 'happy', 92, 160, 88], ['hp', 'cow', 176, 158, 46], ['cit', 'goose', 346, 163, 40, { flip: 1 }], ['prop', 'sun', 30, 78, 32], ['prop', 'sun', 58, 90, 22]], cap: [T('Et nytt univers. En helt vanlig tirsdag.', 'A new universe. A normal Tuesday.')], say: [[T('Stille i dag.', 'Quiet today.'), 33, 26, 'bl']] },
      { w: 3, bg: ['burst', '#2f5fc4', '#3f74e0'], art: [['jerv', 0, 90, 168, 112]], say: [[T('Ohio er …', 'Ohio is …'), 6, 4, 'br']] },
      { w: 3, bg: ['burst', '#d64550', '#ea6a72'], art: [['face', 'sad', 88, 172, 118]], say: [[G(T('Ikke si det, bror.', 'Don’t say it, bro.'), T('Ikke si det.', 'Don’t say it.'), T('Våg ikke.', 'Don’t you dare.')), 6, 4, 'br']] },
      { w: 6, bg: ['land', 0, { sky: '#ffb36b', glow: '#ffe9c2', x: 120 }], art: [['jerv', 0, 52, 165, 84], ['unit', 'truck', 318, 160, 74, { flip: 1 }], ['unit', 'militia', 262, 158, 66, { flip: 1 }], ['unit', 'hunter', 146, 162, 66, { flip: 1 }], ['gen', 'happy', 204, 162, 96]], say: [[T('… kjedelig.', '… boring.'), 4, 8, 'bl']], fx: [T('ANGRIP!', 'CHARGE!'), 262, 62, 7, 36, '#ffd23f'] },
    ],
  },
];
export const COMIC_TXT = {
  skip: T('Hopp over', 'Skip'), next: T('Videre', 'Continue'), close: T('Lukk', 'Close'),
  open: T('Les tegneserien', 'Read the comic'), hint: T('Trykk på snakkeboblene for å lese historien om igjen.', 'Tap the speech bubbles to read the story again.'),
};

// ---------- sammensetting ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const text = (x, lang, gen) => (typeof x === 'string' ? x : x.nb ? x[lang] : (x[gen] || x.buckeye)[lang]);
export function panelSVG(p, lang) {
  const w = PANEL_W[p.w], [b, ...rest] = p.bg;
  const art = p.art.map(([k, v, x, y, h, o]) => {
    if (k === 'flag') return burgee(x, y, h);
    if (k === 'beam') return `<path d="M${x - 12} ${y}h24l26 ${h}h-76z" fill="#c8fff2" opacity=".55"/>`;
    if (k === 'eyes') return `<g transform="translate(${x} ${y})"><path d="M-30-10q8-6 15-1M30-10q-8-6-15-1" fill="none" ${S(3)}/><ellipse cx="-20" cy="6" rx="8" ry="10" fill="#fff" ${S(2.6)}/><ellipse cx="20" cy="6" rx="8" ry="10" fill="#fff" ${S(2.6)}/><circle cx="-20" cy="9" r="4.500" fill="${INK}"/><circle cx="20" cy="9" r="4.500" fill="${INK}"/><path d="M-9 30q9-8 18 0" fill="none" ${S(3.2)}/></g>`;
    return put(ART[k](v, lang), x, y, h, FEET[k], o);
  }).join('');
  const f = p.fx ? `<text x="${p.fx[1]}" y="${p.fx[2]}" font-size="${p.fx[4]}" fill="${p.fx[5]}" transform="rotate(${p.fx[3]} ${p.fx[1]} ${p.fx[2]})" text-anchor="middle" font-family="var(--font-display)" stroke="${INK}" stroke-width="6" paint-order="stroke" stroke-linejoin="round">${esc(text(p.fx[0], lang))}</text>` : '';
  return `<svg viewBox="0 0 ${w} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${BG[b](w, ...rest)}${art}${f}</svg>`;
}
export function panelHTML(p, lang, gen) {
  const at = (v, a, z) => (v < 0 ? `${z}:${-v}%` : `${a}:${v}%`);
  return `<div class="cx-panel" style="--w:${p.w}">${panelSVG(p, lang)}${p.cap ? `<span class="cx-cap ${p.cap[1] || ''}">${esc(text(p.cap[0], lang, gen))}</span>` : ''}${(p.say || []).map(([t, x, y, tail, max]) => `<span class="cx-say ${tail}" style="${at(x, 'left', 'right')};top:${y}%${max ? `;max-width:${max}%` : ''}">${esc(text(t, lang, gen))}</span>`).join('')}</div>`;
}
export const COMIC_DEFS = '<svg class="cx-defs" width="0" height="0" aria-hidden="true"><defs><pattern id="cx-dots" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4.500" cy="4.500" r="1.700" fill="#fff"/></pattern></defs></svg>';
export const comicHTML = (i, lang, gen) => STRIPS[i].p.map((p) => panelHTML(p, lang, gen)).join('');
// Hvilke striper man har opplevd
export const comicSeen = (s, i) => (i === 8 ? (s.prestige || 0) > 0 : i === 7 ? (s.prestige || 0) > 0 || !!s.finished : (s.prestige || 0) > 0 || s.era >= i);
