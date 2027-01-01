// Tegningene til «Michigan angriper!»: jervene (sett forfra, de kommer jo mot deg), maiskanonen, fugleskremselet og kortene.
import { INK } from './art.js';
import { HP_ART } from './happenart.js';

const o = (w = 3, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (vb, inner) => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${inner}</svg>`;
const inner = (s) => s.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const FUR = '#6e4b33', LIGHT = '#d9b27c', MUZ = '#f3dfbf', YEL = '#ffcb2e', BLU = '#24509f';

// ---------- jervene ----------
const HAT = {
  cap: `<path d="M22 24q2-22 28-22t28 22z" fill="${BLU}" ${o()}/><path d="M20 24q30-10 60 0 4 6-2 8-28-9-56 0-6-2-2-8z" fill="${YEL}" ${o()}/><circle cx="50" cy="3" r="3.200" fill="${YEL}" ${o(2)}/>`,
  helmet: `<path d="M17 28q0-28 33-28t33 28q-33-9-66 0z" fill="${BLU}" ${o()}/><path d="M14 29q36-11 72 0" fill="none" ${o(7)}/><path d="M14 29q36-11 72 0" fill="none" ${o(2.6, YEL)}/>`,
  toque: `<path d="M20 26q0-26 30-26t30 26z" fill="${YEL}" ${o()}/><path d="M34 3q-3 10-3 20M50 0v22M66 3q3 10 3 20" fill="none" ${o(3, BLU)}/><path d="M16 22h68v10q-34-8-68 0z" fill="${BLU}" ${o()}/><circle cx="50" cy="-3" r="8" fill="#fff" ${o(2.8)}/>`,
  sombrero: `<path d="M2 26q8 9 48 9t48-9q-8-4-26-5-4-23-22-23T28 21q-18 1-26 5z" fill="#ffd98a" ${o()}/><path d="M28 21q22 6 44 0l1 6q-23 6-46 0z" fill="${BLU}" ${o(2.4)}/>`,
  beret: `<path d="M16 23q2-20 38-21 32 2 28 17-4 8-32 7-20-1-34-3z" fill="${BLU}" ${o()}/><path d="M55 2l3-6" ${o(4)}/>`,
  antenna: `<path d="M36 12L28-6M64 12L72-6" ${o(3.4)}/><circle cx="27" cy="-8" r="5" fill="${YEL}" ${o(2.6)}/><circle cx="73" cy="-8" r="5" fill="${YEL}" ${o(2.6)}/>`,
  band: `<path d="M17 25q33-12 66 0l-1 8q-32-11-64 0z" fill="#ef4f5a" ${o(2.8)}/><path d="M80 28l14-6-3 9 6 5-15-2z" fill="#ef4f5a" ${o(2.6)}/>`,
  football: `<path d="M12 40Q8-4 50-4t38 44l-7 12-9-14q-22-9-44 0l-9 14z" fill="${YEL}" ${o(3.4)}/><path d="M44-3h12v33q-6-2-12 0z" fill="${BLU}" ${o(2.4)}/><path d="M22 56h56M25 66h50M36 44v24M64 44v24" fill="none" ${o(6)}/><path d="M22 56h56M25 66h50M36 44v24M64 44v24" fill="none" ${o(2.4, '#e9ecf5')}/>`,
  prop: `<path d="M27 22q2-18 23-18t23 18q-23-7-46 0z" fill="#ef4f5a" ${o()}/><path d="M50 4q-10 4-11 16M50 4q10 4 11 16" fill="none" ${o(2)}/><path d="M50 4v-9" ${o(3.4)}/>`,
  crown: `<path d="M22 24l-5-26 16 12L50-8l17 18 16-12-5 26q-28-8-56 0z" fill="${YEL}" ${o(3.2)}/><circle cx="50" cy="13" r="4" fill="#ef4f5a" ${o(2)}/><circle cx="32" cy="16" r="3" fill="#4fd6ff" ${o(2)}/><circle cx="68" cy="16" r="3" fill="#4fd6ff" ${o(2)}/>`,
  horns: `<path d="M22 20Q2 16 4-10q12 14 24 16zM78 20Q98 16 96-10q-12 14-24 16z" fill="#fff4d8" ${o(3)}/><path d="M18 28Q18-2 50-2t32 30q-32-9-64 0z" fill="#aab3c5" ${o(3.2)}/><path d="M45-2h10v26q-5-1-10 0z" fill="#7d879c" ${o(2.4)}/>`,
  tophat: `<path d="M28 22V-14q22-7 44 0V22z" fill="#2f2a4a" ${o(3.2)}/><path d="M28 10q22 7 44 0v10q-22 6-44 0z" fill="${YEL}" ${o(2.4)}/><path d="M12 24q38 10 76 0-2-8-14-8-24 5-48 0-12 0-14 8z" fill="#2f2a4a" ${o(3)}/>`,
};
const dome = `<ellipse cx="50" cy="32" rx="45" ry="41" fill="#bfeaff" fill-opacity=".3" ${o(3)}/><path d="M17 26q4-16 19-22" fill="none" ${o(4.6, '#fff')} opacity=".85"/>`;
function jerv({ hat = 'cap', shirt = YEL, trim = BLU, arms = '', front = '', back = '', space = false, wide = 0, eyes = '' } = {}) {
  const w = wide;
  return svg('-8 -20 116 132', `${back}<ellipse cx="${35 - w * 0.4}" cy="102" rx="13" ry="7" fill="#3f2b20" ${o()}/><ellipse cx="${65 + w * 0.4}" cy="102" rx="13" ry="7" fill="#3f2b20" ${o()}/>
    <path d="M${23 - w} 98q-5-42 ${27 + w}-44 ${32 + w} 2 ${27 + w} 44-27 9-${54 + 2 * w} 0z" fill="${FUR}" ${o(3.4)}/><path d="M${26 - w} 70q${24 + w}-10 ${48 + 2 * w} 0l2 22q-${26 + w} 9-${52 + 2 * w} 0z" fill="${shirt}" ${o(2.8)}/><path d="M${25 - w} 80q${25 + w}-9 ${50 + 2 * w} 0" fill="none" ${o(6, trim)}/>
    ${arms || `<path d="M${25 - w} 68Q${10 - w} 66 ${7 - w} 50M${75 + w} 68q15-2 18-18" fill="none" ${o(15)}/><path d="M${25 - w} 68Q${10 - w} 66 ${7 - w} 50M${75 + w} 68q15-2 18-18" fill="none" ${o(9, FUR)}/><path d="M${2 - w} 46l-1-8M${7 - w} 43v-9M${12 - w} 46l3-8M${88 + w} 46l-3-8M${93 + w} 43v-9M${98 + w} 46l1-8" ${o(3.4, '#fff')}/>`}
    <circle cx="22" cy="14" r="10" fill="${FUR}" ${o()}/><circle cx="22" cy="14" r="4.600" fill="${LIGHT}"/><circle cx="78" cy="14" r="10" fill="${FUR}" ${o()}/><circle cx="78" cy="14" r="4.600" fill="${LIGHT}"/>
    <path d="M15 36Q13 6 50 5t35 31q-1 27-35 28-34-1-35-28z" fill="${FUR}" ${o(3.4)}/><path d="M19 32q3-17 17-20-4 8-3 16-6 2-10 12-4-3-4-8zM81 32q-3-17-17-20 4 8 3 16 6 2 10 12 4-3 4-8z" fill="${LIGHT}"/>
    <path d="M30 46q0-14 20-14t20 14-20 17-20-17z" fill="${MUZ}" ${o(2.4)}/><path d="M43 37q7-4 14 0-1 7-7 8-6-1-7-8z" fill="${INK}"/><path d="M35 49q15 6 30 0-1 11-15 12-14-1-15-12z" fill="#7a2230" ${o(2.4)}/><path d="M38 50.500l3 5 3-4M62 50.500l-3 5-3-4" fill="#fff" ${o(1.4)}/>
    ${eyes || `<ellipse cx="35" cy="29" rx="6.500" ry="7" fill="#fff" ${o(2.2)}/><ellipse cx="65" cy="29" rx="6.500" ry="7" fill="#fff" ${o(2.2)}/><circle cx="37" cy="31" r="3" fill="${INK}"/><circle cx="63" cy="31" r="3" fill="${INK}"/><path d="M25 19l17 7M75 19l-17 7" ${o(4.4)}/>`}
    ${HAT[hat] || ''}${space ? dome : ''}${front}`);
}
const fork = `<path d="M96 104V24" ${o(7)}/><path d="M96 104V24" ${o(3, '#b9824e')}/><path d="M86 6v13q0 6 10 6t10-6V6M96 4v20" fill="none" ${o(6.4)}/><path d="M86 6v13q0 6 10 6t10-6V6M96 4v20" fill="none" ${o(2.6, '#dfe5ef')}/>`;
const lid = `<circle cx="50" cy="80" r="29" fill="#b8c1d1" ${o(3.6)}/><circle cx="50" cy="80" r="20" fill="none" ${o(2.6, '#8993a8')}/><path d="M42 80h16" ${o(7)}/><path d="M42 80h16" ${o(3, '#e9eef6')}/><path d="M30 68q4-8 12-11" fill="none" ${o(3.6, '#fff')} opacity=".8"/>`;
const barrel = `<rect x="24" y="62" width="52" height="40" rx="8" fill="#ef4f5a" ${o(3.4)}/><path d="M24 74h52M24 90h52" ${o(3)}/><path d="M50 74l3 5 6-1-3 5 4 5-6 0-4 5-4-5-6 0 4-5-3-5 6 1z" fill="#ffe066" ${o(1.800)}/><path d="M66 62q2-12 12-13" fill="none" ${o(3.4, '#7d5a3a')}/>`;
const hug = `<path d="M23 70q-12 6-2 20M77 70q12 6 2 20" fill="none" ${o(14)}/><path d="M23 70q-12 6-2 20M77 70q12 6 2 20" fill="none" ${o(8, FUR)}/>`;
const run = `<path d="M26 70L8 82M74 70l18-16" fill="none" ${o(14)}/><path d="M26 70L8 82M74 70l18-16" fill="none" ${o(8, FUR)}/>`;
const whistle = `<path d="M34 66q16 14 32 0" fill="none" ${o(3, '#ef4f5a')}/><path d="M42 74h12a7 7 0 1 1-7 8h-5z" fill="#e9eef6" ${o(2.4)}/>`;
const ROBO = `<path d="M22 22h56v16q-28 8-56 0z" fill="#2b2350" ${o(2.4)}/><circle cx="37" cy="30" r="5.500" fill="#ff5d5d"/><circle cx="63" cy="30" r="5.500" fill="#ff5d5d"/>`;

// lue i vanlige bølger per kapittel, og sjefens hodeplagg etter hvor langt man er kommet
export const ERA_HAT = ['cap', 'helmet', 'toque', 'sombrero', 'beret', 'antenna', 'antenna'];
export const BOSS_HATS = ['cap', 'crown', 'horns', 'tophat', 'antenna'];
export const RAID_ART = {
  grunt: (era = 0) => jerv({ hat: ERA_HAT[era], back: era < 5 ? fork : '', space: era > 4, shirt: era === 6 ? '#b58cff' : YEL }),
  runner: (era = 0) => jerv({ hat: 'band', arms: run, shirt: '#fff', trim: '#ef4f5a', space: era > 4 }),
  brute: (era = 0) => jerv({ hat: 'football', wide: 13, shirt: BLU, trim: YEL, space: false, front: `<path d="M${8} 70q-6-16 14-14M92 70q6-16-14-14" fill="none" ${o(12)}/><path d="M8 70q-6-16 14-14M92 70q6-16-14-14" fill="none" ${o(6, YEL)}/>` }),
  bomb: (era = 0) => jerv({ hat: '', arms: hug, front: barrel, shirt: '#5fae4a', trim: '#3f8a35', space: era > 4 }),
  flyer: (era = 0) => jerv({ hat: 'prop', space: false, shirt: '#ff8fc3', trim: '#fff' }),
  shield: (era = 0) => jerv({ hat: 'helmet', arms: hug, front: lid, space: era > 4 }),
  bare: (era = 0) => jerv({ hat: 'helmet', space: era > 4 }),
  boss: (k = 0, era = 0) => jerv({ hat: BOSS_HATS[k % BOSS_HATS.length], wide: 9, shirt: k % 5 === 4 ? '#8993a8' : YEL, trim: BLU, front: whistle, eyes: k % 5 === 4 ? ROBO : '', space: era > 4 && k % 5 < 1 }),
  thief: () => HP_ART.raccoon(),
  ball: () => svg('0 0 80 60', `<path d="M4 30Q18 6 40 6t36 24Q62 54 40 54T4 30z" fill="#a2582c" ${o(3.4)}/><path d="M16 17q6 13 0 26M64 17q-6 13 0 26" fill="none" ${o(4, '#fff')}/><path d="M28 30h24M33 24v12M40 24v12M47 24v12" fill="none" ${o(3, '#fff')}/>`),
  cow: () => HP_ART.cow(),
  goose: () => HP_ART.goose(),
  // ---------- maiskanonen: løpet peker oppover og dreies av raid.js ----------
  barrel: () => svg('0 0 64 120', `<path d="M12 104V38Q12 8 32 4q20 4 20 34v66z" fill="${YEL}" ${o(3.8)}/>${[0, 1, 2, 3, 4, 5].map((r) => [0, 1, 2, 3].map((c) => `<ellipse cx="${18.500 + c * 9}" cy="${32 + r * 11.500}" rx="3.900" ry="4.700" fill="${(r + c) % 2 ? '#ffe27a' : '#f5b51d'}" stroke="#c98a12" stroke-width="1.200"/>`).join('')).join('')}
    <ellipse cx="32" cy="14" rx="13" ry="7" fill="#2b2350"/><ellipse cx="32" cy="13" rx="8" ry="3.600" fill="#5a4a8a"/><path d="M10 112Q2 84 12 62q8 12 9 30zM54 112q8-28-2-50-8 12-9 30z" fill="#5fbf4c" ${o(3.2)}/><path d="M18 116Q14 92 26 76q8 14 6 40zM46 116q4-24-8-40-8 14-6 40z" fill="#7bd65f" ${o(3.2)}/>`),
  cart: () => svg('0 0 150 70', `<path d="M34 34l14-20h54l14 20-8 18H42z" fill="#b9824e" ${o(3.8)}/><path d="M46 24h58M42 38h66" ${o(2.6, '#8a5a30')}/><circle cx="26" cy="44" r="21" fill="#8a5a30" ${o(4)}/><circle cx="26" cy="44" r="13.500" fill="#d9a066" ${o(3)}/><path d="M26 31v26M13 44h26" ${o(3.4, '#8a5a30')}/><circle cx="26" cy="44" r="4" fill="${INK}"/><circle cx="124" cy="44" r="21" fill="#8a5a30" ${o(4)}/><circle cx="124" cy="44" r="13.500" fill="#d9a066" ${o(3)}/><path d="M124 31v26M111 44h26" ${o(3.4, '#8a5a30')}/><circle cx="124" cy="44" r="4" fill="${INK}"/>`),
  crow: () => svg('0 0 90 120', `<path d="M45 118V52M8 64h74" ${o(9)}/><path d="M45 118V52M8 64h74" ${o(4, '#b9824e')}/><path d="M22 56h46l4 40q-27 8-54 0z" fill="#c0504d" ${o(3.4)}/><path d="M22 70h47M20 84h51M34 57v42M56 57v42" ${o(2, '#8d3330')}/><path d="M18 97l-3 12M28 100v11M62 100v11M72 97l3 12M8 58l-8-5M7 66l-9 1M82 58l8-5M83 66l9 1" ${o(4, '#ffd98a')}/>
    <circle cx="45" cy="36" r="19" fill="#f3dfbf" ${o(3.4)}/><path d="M36 32l6 6M42 32l-6 6M49 32l6 6M55 32l-6 6" ${o(3)}/><path d="M36 45q9 6 18 0" fill="none" ${o(2.6)}/><path d="M39 44v5M45 46v5M51 44v5" ${o(2)}/><path d="M18 24q27 9 54 0-4-6-12-7Q58 1 45 0 32 1 30 17q-8 1-12 7z" fill="#e0a93b" ${o(3.2)}/>`),
  mower: () => svg('0 0 150 96', `<path d="M34 66V34h30V12h34v22h20l8 32z" fill="#ef4f5a" ${o(3.8)}/><path d="M70 18h22v16H70z" fill="#bfeaff" ${o(3)}/><path d="M40 28V8" ${o(6)}/><path d="M42 44h20M42 54h20" ${o(3.4, '#b93340')}/><circle cx="52" cy="72" r="19" fill="#4a4468" ${o(4)}/><circle cx="52" cy="72" r="8" fill="${YEL}" ${o(3)}/><circle cx="98" cy="78" r="13" fill="#4a4468" ${o(4)}/><circle cx="98" cy="78" r="5" fill="${YEL}" ${o(2.6)}/>
    <g transform="translate(132 68)"><circle r="21" fill="none" ${o(5)}/><path d="M-21 0h42M0-21v42M-15-15l30 30M15-15l-30 30" ${o(5)}/><circle r="21" fill="none" ${o(2, YEL)}/><path d="M-21 0h42M0-21v42M-15-15l30 30M15-15l-30 30" ${o(2, YEL)}/><circle r="5" fill="${INK}"/></g>`),
  fence: (space) => svg('0 0 60 56', space ? `<path d="M-4 22h68M-4 40h68" ${o(7)}/><path d="M-4 22h68M-4 40h68" ${o(3, '#7ffcff')}/><path d="M22 54V10l8-8 8 8v44z" fill="#8d96b5" ${o(3.4)}/><circle cx="30" cy="16" r="4" fill="#7ffcff" ${o(2)}/>` : `<path d="M-4 20h68v9H-4zM-4 38h68v9H-4z" fill="#d9a066" ${o(3)}/><path d="M10 54V12l9-9 9 9v42zM38 54V12l9-9 9 9v42z" fill="#f0c081" ${o(3.4)}/><path d="M19 16v26M47 16v26" ${o(2, '#c98f52')}/>`),
  bale: () => svg('0 0 70 50', `<rect x="4" y="8" width="62" height="38" rx="9" fill="#f2c14e" ${o(3.4)}/><path d="M22 8v38M48 8v38" ${o(3.6, '#c0504d')}/><path d="M9 18h9M28 16h14M54 20h8M10 32h8M28 34h14M54 34h8M30 25h10" ${o(2.2, '#c98f1e')}/><path d="M2 14l-5-5M4 26h-6M68 14l5-5M66 28h6" ${o(2.6, '#c98f1e')}/>`),
};

// ---------- kortene ----------
const kern = (x, y, r = 1, c = YEL, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${r})"><path d="M0-9q8 4 8 11-1 7-8 7t-8-7q0-7 8-11z" fill="${c}" ${o(2.6 / r)}/><path d="M-3 1q0-4 3-6" fill="none" ${o(2, '#fff')} opacity=".8"/></g>`;
const flake = (x, y, r = 1) => `<g transform="translate(${x} ${y}) scale(${r})"><path d="M-9 2q-4-7 3-9 1-7 8-5 7-2 8 5 6 3 1 9 1 7-7 6-6 4-9-1-5 0-4-5z" fill="#fffbe9" ${o(2.6 / r)}/><path d="M-3-1q3-4 7 0M1 4q3 1 5-2" fill="none" ${o(1.800 / r, '#e8c36a')}/></g>`;
const small = (s, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${inner(s)}</g>`;
const CARD_ART = {
  dmg: `<path d="M10 14q14-5 28 0l3 28q-17 5-34 0z" fill="#8fd672" ${o(2.8)}/><path d="M10 14q-1-7 3-9 11 4 22 0 4 2 3 9-14-4-28 0z" fill="#fff" ${o(2.6)}/>${kern(24, 30, 1.05)}`,
  rate: `<circle cx="21" cy="28" r="14" fill="#aab3c5" ${o(2.8)}/><circle cx="21" cy="28" r="5" fill="#fff" ${o(2.4)}/><path d="M21 28L36 12" ${o(6.500)}/><path d="M21 28L36 12" ${o(2.6, '#e9eef6')}/><circle cx="38" cy="10" r="5" fill="#ef4f5a" ${o(2.6)}/><path d="M5 12q4-7 11-8M7 5l-2 8 8-1" fill="none" ${o(2.6)}/>`,
  multi: `${kern(11, 24, 0.95, YEL, -20)}${kern(24, 15, 1.1)}${kern(37, 24, 0.95, YEL, 20)}<path d="M14 42l4-7M24 44v-9M34 42l-4-7" ${o(3)}/>`,
  pop: `${flake(15, 17, 1)}${flake(33, 14, 0.9)}${flake(25, 32, 1.250)}`,
  pierce: `<circle cx="24" cy="24" r="17" fill="none" ${o(3, '#ef4f5a')}/><circle cx="24" cy="24" r="9" fill="#ffd9dc" ${o(2.6, '#ef4f5a')}/><path d="M5 43L36 12" ${o(6)}/><path d="M5 43L36 12" ${o(2.6, '#b9824e')}/>${kern(38, 10, 1, YEL, 45)}`,
  crit: `<path d="M24 2l4 9 9-4-4 9 9 4-9 4 4 9-9-4-4 9-4-9-9 4 4-9-9-4 9-4-4-9 9 4z" transform="translate(0 2)" fill="#fff1b0" ${o(2.4)}/>${kern(24, 24, 1.3, '#ffb300')}`,
  ice: `<path d="M12 16h24l-4 28H16z" fill="#bfeaff" ${o(2.8)}/><path d="M9 16q2-12 15-12t15 12z" fill="#7cc8ff" ${o(2.8)}/><path d="M28 6l6-5" ${o(3.4, '#ef4f5a')}/><path d="M24 22v14M18 25.500l12 7M18 32.500l12-7" ${o(2.6, '#fff')}/>`,
  fire: `<path d="M31 10q12 6 8 20-6 14-30 14 14-6 14-20 0-10 8-14z" fill="#ef3f3f" ${o(2.8)}/><path d="M31 10q-6-2-6-7M31 10q5-5 9-3" fill="none" ${o(4, '#3f9d35')}/><path d="M34 18q3 8-3 14" fill="none" ${o(2.600, '#fff')} opacity=".7"/>`,
  bounce: `<path d="M4 40L16 16l10 22L38 14" fill="none" ${o(3)} stroke-dasharray="1 6"/>${kern(38, 12, 1, YEL, 35)}<path d="M8 44h34" ${o(3)}/>`,
  syrup: `<path d="M18 4h12v7q8 4 8 13v18q-14 5-28 0V24q0-9 8-13z" fill="#a8551e" ${o(2.8)}/><path d="M17 3h14v6H17z" fill="#ef4f5a" ${o(2.600)}/><path d="M12 25h24v12H12z" fill="#fff4d8" ${o(2.2)}/><path d="M24 27l2 3 3-1-1 3 2 2h-4l-2 2-2-2h-4l2-2-1-3 3 1z" fill="#ef4f5a"/>`,
  hay: small(RAID_ART.bale(), 3, 9, 0.6),
  helper: small(RAID_ART.crow(), 7, 2, 0.375),
  goose: small(HP_ART.goose(), 2, 3, 0.9),
  cow: small(HP_ART.cow(), 1, 6, 0.4),
  tractor: small(RAID_ART.mower(), 1, 9, 0.305),
  storm: `<path d="M12 27q-9-1-8-9 1-7 9-7 3-8 12-7 9 0 11 8 9 0 9 8-1 7-8 7z" fill="#8d9bc4" ${o(2.8)}/><path d="M26 22L16 35h7l-4 11 14-15h-8l5-9z" fill="#ffe066" ${o(2.4)}/>`,
  rich: `<path d="M16 14q-14 14-10 26 18 7 36 0 4-12-10-26z" fill="#d9a066" ${o(2.8)}/><path d="M14 6q10 5 20 0l-2 8H16z" fill="#d9a066" ${o(2.6)}/><path d="M15 14h18" ${o(3, '#8a5a30')}/><circle cx="24" cy="29" r="8" fill="${YEL}" ${o(2.4)}/><path d="M27.500 25.500q-6.500-2.500-6.500 1 0 2 3 2.500t3 2.500q0 3.500-6.500 1M24 22.500v13" fill="none" ${o(1.900)}/>`,
};
// noen av tegningene har egne utsnitt; de legges inn med riktig størrelse
const vbOf = (s) => (/viewBox="([^"]+)"/.exec(s) || [])[1].split(' ').map(Number);
const fit = (s, size = 48) => { const [x, y, w, h] = vbOf(s), k = Math.min(size / w, size / h); return `<g transform="translate(${((size - w * k) / 2 - x * k).toFixed(2)} ${((size - h * k) / 2 - y * k).toFixed(2)}) scale(${k.toFixed(4)})">${inner(s)}</g>`; };
for (const [id, s] of [['hay', RAID_ART.bale()], ['helper', RAID_ART.crow()], ['goose', HP_ART.goose()], ['cow', HP_ART.cow()], ['tractor', RAID_ART.mower()]]) CARD_ART[id] = fit(s);
export const raidCardArt = (id) => svg('-2 -2 52 52', CARD_ART[id] || '');
// liten kanon til byen, varselet og knapper
export const cannonArt = () => svg('0 0 100 104', `<g transform="translate(20 -4) rotate(26 40 70) scale(.72)">${inner(RAID_ART.barrel())}</g><g transform="translate(4 54) scale(.62 .7)">${inner(RAID_ART.cart())}</g>`);
