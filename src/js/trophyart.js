// Tegningene av trofeene: medalje med bånd (bronse og sølv), pokal (gull og diamant),
// og jakttrofé på treplate for sjefene.
import { wrap, icon, INK } from './art.js';
import { bossArt } from './bossart.js';

const st = (w = 3.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const METAL = [
  { a: '#eca468', b: '#bd6c2c', hi: '#ffdcb8', ribbon: '#e2504f' }, // bronse
  { a: '#dde5f4', b: '#98a5c2', hi: '#ffffff', ribbon: '#3d7bff' }, // sølv
  { a: '#ffd23f', b: '#e39a13', hi: '#fff3b0' }, // gull
  { a: '#9beeff', b: '#4aa6ea', hi: '#ffffff' }, // diamant
];
const inset = (svg, x, y, size) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${size}" height="${size}" `);

function medal(m, ico) {
  return `<path d="M27 4h17l11 34-16 7z" fill="${m.ribbon}" ${st()}/><path d="M73 4H56L45 38l16 7z" fill="${m.ribbon}" ${st()}/>
    <path d="M35 6l10 32M65 6L55 38" stroke="#fff" stroke-width="3.4" opacity=".55"/>
    <circle cx="50" cy="63" r="32" fill="${m.a}" ${st(4)}/><circle cx="50" cy="63" r="24" fill="${m.hi}" stroke="${m.b}" stroke-width="3.4"/>
    <path d="M26 54a26 26 0 0 1 13-15" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    ${inset(icon(ico), 32, 45, 36)}`;
}
function cup(m, ico, shiny) {
  return `<path d="M24 18H11q-2 28 21 33M76 18h13q2 28-21 33" fill="none" ${st(11)}/><path d="M24 18H11q-2 28 21 33M76 18h13q2 28-21 33" fill="none" stroke="${m.a}" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M43 62h14v16H43z" fill="${m.b}" ${st()}/>
    <path d="M22 8h56v24q0 27-28 34Q22 59 22 32z" fill="${m.a}" ${st(4)}/>
    ${shiny ? `<path d="M22 24l14-16M22 42l34-34M34 58l44-44M52 65l26-26" stroke="#fff" stroke-width="2.6" opacity=".4"/>` : `<path d="M66 9h11v23q0 20-19 30 8-14 8-30z" fill="${m.b}" opacity=".5"/>`}
    <path d="M30 15v18q0 10 6 16" fill="none" stroke="#fff" stroke-width="4.6" stroke-linecap="round" opacity=".75"/>
    <circle cx="50" cy="33" r="18" fill="#fff" ${st(3)}/>${inset(icon(ico), 36.5, 19.5, 27)}
    <path d="M30 78h40l5 16H25z" fill="#6a4fb0" ${st()}/><path d="M37 86h26" stroke="${m.a}" stroke-width="5" stroke-linecap="round"/>
    ${shiny ? `<path d="M88 2l2.4 6.6L97 11l-6.6 2.4L88 20l-2.4-6.6L79 11l6.6-2.4zM10 62l1.8 5.2L17 69l-5.2 1.8L10 76l-1.8-5.2L3 69l5.2-1.8z" fill="#fff" ${st(2)}/>` : ''}`;
}
function plaque(m, boss) {
  return `<path d="M50 3q14 9 38 9 6 44-9 64-11 15-29 21-18-6-29-21Q6 56 12 12 36 12 50 3z" fill="#9a5f32" ${st(4)}/>
    <path d="M50 12q13 7 30 8 4 34-8 51-8 11-22 16-14-5-22-16Q16 54 20 20q17-1 30-8z" fill="#c98a4f" stroke="#74421f" stroke-width="2.4"/>
    ${inset(bossArt(boss), 14, 12, 72)}
    <rect x="30" y="82" width="40" height="12" rx="4" fill="${m.a}" ${st(3)}/><path d="M38 88h24" stroke="${m.b}" stroke-width="3" stroke-linecap="round"/>`;
}
// x: et trofé fra goals.js
export function trophyArt(x) {
  const m = METAL[x.tier];
  return wrap(x.boss ? plaque(m, x.boss) : x.tier < 2 ? medal(m, x.ico) : cup(m, x.ico, x.tier === 3), '0 0 100 100', 'trophy-art');
}
