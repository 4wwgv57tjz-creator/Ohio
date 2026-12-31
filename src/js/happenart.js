// Tegningene til påfunnene i byen (happen.js). Samme strek som resten av spillet.
import { INK, citizenArt } from './art.js';

const o = (w = 2.8, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (vb, inner) => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${inner}</svg>`;
const mirror = (inner, x) => `${inner}<g transform="matrix(-1 0 0 1 ${2 * x} 0)">${inner}</g>`;

export const HP_ART = {
  ufo: () => svg('0 0 130 76', `<path d="M39 38q0-30 26-30t26 30z" fill="#c9f6ff" ${o(3)}/>
    <path d="M50 39q15-11 30 0z" fill="#7a5cff" ${o(2.2)}/><ellipse cx="65" cy="25" rx="11" ry="9.500" fill="#7be07b" ${o(2.2)}/><ellipse cx="60.500" cy="25" rx="3" ry="4.200" fill="${INK}" transform="rotate(-16 60 25)"/><ellipse cx="69.500" cy="25" rx="3" ry="4.200" fill="${INK}" transform="rotate(16 70 25)"/><circle cx="59.800" cy="23.400" r="1.100" fill="#fff"/><circle cx="68.800" cy="23.400" r="1.100" fill="#fff"/>
    <ellipse cx="65" cy="47" rx="60" ry="17" fill="#c5b4ff" ${o(3.2)}/><path d="M7 50q58 24 116 0-9 13.500-58 14T7 50z" fill="#8f76ee"/><path d="M20 40q14-6 30-7" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>
    <ellipse cx="65" cy="63.500" rx="18" ry="5.500" fill="#7ffcff" ${o(2.6)}/>${[19, 39, 91, 111].map((x, i) => `<circle cx="${x}" cy="${i % 3 ? 55 : 51}" r="4.200" fill="#ffe066" ${o(2)} class="blink" style="animation-delay:${i * 0.18}s"/>`).join('')}
    <path d="M47 17q4-5 10-6" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`),

  cow: () => svg('0 0 112 80', `<path d="M15 32Q3 34 6 50" fill="none" ${o(3)}/><path d="M3 48h6l-2 9z" fill="${INK}" ${o(2)}/>
    <g class="hp-legs">${[24, 36, 62, 74].map((x) => `<path d="M${x} 52h8v18h-8z" fill="#fff" ${o(2.6)}/><path d="M${x} 66h8v6h-8z" fill="${INK}"/>`).join('')}</g>
    <path d="M14 34q0-12 14-12h42q15 0 15 14v8q0 13-15 13H29q-15 0-15-13z" fill="#fff" ${o(3)}/>
    <path d="M24 23.500q15-3 17 6t-11 9-12-6 6-9zM58 45q8-7 15-1t-2 12H60q-9-3-2-11z" fill="${INK}"/><path d="M50 57q0 9 7 9t7-9z" fill="#ff9db5" ${o(2.4)}/>
    <path d="M79 14q-3-9 4-12M99 14q4-9-3-12" fill="none" ${o(5)}/><path d="M79 14q-3-9 4-12M99 14q4-9-3-12" fill="none" stroke="#f3e6c8" stroke-width="2" stroke-linecap="round"/>
    <path d="M76 20l-12-3q1 9 11 10z" fill="${INK}" ${o(2)}/><path d="M102 20l9-3q0 9-9 10z" fill="${INK}" ${o(2)}/>
    <rect x="75" y="11" width="28" height="28" rx="10" fill="#fff" ${o(3)}/><path d="M89 12q10-1 12 7t-7 6-5-13z" fill="${INK}"/>
    <path d="M73 31q16-6 32 0v5q0 10-16 10t-16-10z" fill="#ffb3c4" ${o(2.8)}/><circle cx="82" cy="36" r="1.900" fill="${INK}"/><circle cx="96" cy="36" r="1.900" fill="${INK}"/>
    <circle cx="82" cy="23" r="4.200" fill="#fff" ${o(2)}/><circle cx="95" cy="23" r="4.200" fill="#fff" ${o(2)}/><circle cx="82.600" cy="23.600" r="1.700" fill="${INK}"/><circle cx="94.400" cy="23.600" r="1.700" fill="${INK}"/>
    <circle cx="86" cy="51" r="5" fill="#ffd23f" ${o(2.2)}/><path d="M86 51v4" ${o(1.8)}/>`),

  raccoon: () => svg('0 0 120 96', `<path d="M22 62Q2 58 4 38q2-14 14-9 1 16 16 22z" fill="#8a93a6" ${o(3)}/><path d="M6 44l11-6M12 54l9-9M8 33l9 0" stroke="${INK}" stroke-width="4.500" stroke-linecap="round"/>
    <g class="hp-run"><path d="M46 74l-8 13h-7" fill="none" ${o(9)}/><path d="M46 74l-8 13h-7" fill="none" ${o(4, '#6d7688')}/><path d="M74 74l8 12h7" fill="none" ${o(9)}/><path d="M74 74l8 12h7" fill="none" ${o(4, '#6d7688')}/></g>
    <g class="hp-run r2"><path d="M54 75l7 12h7" fill="none" ${o(9)}/><path d="M54 75l7 12h7" fill="none" ${o(4, '#8a93a6')}/><path d="M68 75l-7 12h-7" fill="none" ${o(9)}/><path d="M68 75l-7 12h-7" fill="none" ${o(4, '#8a93a6')}/></g>
    <ellipse cx="61" cy="64" rx="25" ry="16" fill="#8a93a6" ${o(3)}/><path d="M46 72q14 9 30 0-4 8-15 8t-15-8z" fill="#c5ccd9"/>
    <g class="hp-bag"><path d="M36 21Q16 32 17 50q1 14 21 14t21-14q0-18-14-29z" fill="#f2cf8a" ${o(3)}/><path d="M36 21l-6-10 9 3 7-6 0 13z" fill="#f2cf8a" ${o(2.8)}/><path d="M34 22h13" ${o(4)}/><path d="M43 37q-3-3-7-1.500t-1 5.500q5 2 7 4t-1 5.500-8-1.500M38 32v24" fill="none" stroke="#3f9a63" stroke-width="3.400" stroke-linecap="round"/></g>
    <path d="M78 33l-5-17 13 7h13l13-7-4 17q7 13-4 21-12 7-22 0-11-8-4-21z" fill="#8a93a6" ${o(3)}/><path d="M77 21l5 4M108 21l-5 4" stroke="#ffb3c4" stroke-width="3" stroke-linecap="round"/>
    <path d="M82 50q11-7 22 0-2 9-11 9t-11-9z" fill="#fff"/><path d="M75 39q9-8 18-1 9-7 18 1 0 10-9 10-7 0-9-5-2 5-9 5-9 0-9-10z" fill="${INK}"/>
    <circle cx="85" cy="41" r="4" fill="#fff"/><circle cx="102" cy="41" r="4" fill="#fff"/><circle cx="86.500" cy="41" r="1.900" fill="${INK}"/><circle cx="103.500" cy="41" r="1.900" fill="${INK}"/><ellipse cx="94" cy="50" rx="4" ry="3" fill="${INK}"/><path d="M90 55q4 3 8-1" fill="none" ${o(1.8)}/>`),

  bag: () => svg('14 6 48 62', `<path d="M36 21Q16 32 17 50q1 14 21 14t21-14q0-18-14-29z" fill="#f2cf8a" ${o(3)}/><path d="M36 21l-6-10 9 3 7-6 0 13z" fill="#f2cf8a" ${o(2.8)}/><path d="M34 22h13" ${o(4)}/><path d="M43 37q-3-3-7-1.500t-1 5.500q5 2 7 4t-1 5.500-8-1.500M38 32v24" fill="none" stroke="#3f9a63" stroke-width="3.400" stroke-linecap="round"/>`),

  goose: () => citizenArt('goose').replace(/fill="#fff"/, 'fill="#ffcf33"').replace(/#f4f7fb/g, '#ffe27a').replace(/#c8d2e0/g, '#d99a1c').replace(/stroke="#fff"/g, 'stroke="#ffcf33"').replace(/(<circle cx="62" cy="28" r="8" )fill="#fff"/, '$1fill="#ffcf33"'),

  flame: () => svg('0 0 44 58', `<path d="M23 3q2 12 11 19 8 8 8 17a20 17 0 0 1-40 0q0-10 7-17 1 6 5 8-1-16 9-27z" fill="#ff7a2f" ${o(3)}/><path d="M24 27q1 7 7 11 3 4 3 8a12 9 0 0 1-24 0q0-6 5-10 1 4 4 4-1-8 5-13z" fill="#ffd23f"/><path d="M22 42q0 4 4 6 1 2 0 4-4 2-7-1-1-5 3-9z" fill="#fff6c9"/>`),

  balloon: () => svg('0 0 110 146', `<path d="M55 4C25 4 7 26 7 51c0 26 27 44 34 56h28c7-12 34-30 34-56C103 26 85 4 55 4z" fill="#ff5d5d"/><path d="M55 4C38 14 31 32 31 52c0 22 10 43 14 55h20c4-12 14-33 14-55 0-20-7-38-24-48z" fill="#fff4d8"/><path d="M55 4c-8 12-10 28-10 48s5 43 7 55h6c2-12 7-35 7-55S63 16 55 4z" fill="#56b8ff"/>
    <path d="M55 4C25 4 7 26 7 51c0 26 27 44 34 56h28c7-12 34-30 34-56C103 26 85 4 55 4z" fill="none" ${o(3.4)}/><path d="M18 42q3-16 16-24" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7"/>
    <path d="M44 108l3 15M66 108l-3 15" ${o(2.6)}/><path d="M41 122h28l-3 20H44z" fill="#b97f45" ${o(3)}/><path d="M43 129h24M44 135h22" stroke="#8a5a30" stroke-width="2"/>`),

  gift: () => svg('0 0 60 60', `<rect x="8" y="24" width="44" height="32" rx="4" fill="#a77bff" ${o(3)}/><rect x="4" y="15" width="52" height="13" rx="4" fill="#c4a3ff" ${o(3)}/><path d="M25 15h10v41H25z" fill="#ffd23f" ${o(2.2)}/><path d="M30 15Q14 1 12 9q-1 7 18 6 19 1 18-6-2-8-18 6z" fill="#ffd23f" ${o(2.6)}/>`),

  parcel: (txt) => svg('0 0 88 80', `<g class="hp-pleg"><path d="M30 68v9h-6M58 68v9h6" fill="none" ${o(4)}/></g><path d="M6 23L20 9h48l14 14v47H6z" fill="#d9a066" ${o(3.2)}/><path d="M6 23h76v5H6z" fill="#b97f45"/><path d="M6 23h76" ${o(3)}/><path d="M37 9l-3 14v12h20V23L51 9z" fill="#f3d9ae" ${o(2.4)}/>
    <rect x="13" y="42" width="62" height="19" rx="4" fill="#fff" ${o(2.4)}/><text x="44" y="55.500" text-anchor="middle" font-size="${txt.length > 10 ? 8.6 : 10}" font-weight="800" fill="#e5484d" font-family="inherit" textLength="54" lengthAdjust="spacingAndGlyphs">${txt}</text>`),

  mole: (gold) => svg('0 0 76 70', `<path d="M11 74V40q0-29 27-29t27 29v34z" fill="${gold ? '#ffcf33' : '#86634f'}" ${o(3)}/><ellipse cx="38" cy="43" rx="15" ry="11" fill="${gold ? '#fff0b0' : '#e8b89a'}"/><path d="M34 47h8v8h-8zM38 47v8" fill="#fff" ${o(1.8)}/><ellipse cx="38" cy="38" rx="7" ry="5" fill="#ff8fa8" ${o(2.2)}/>
    <circle cx="25" cy="32" r="3.400" fill="${INK}"/><circle cx="51" cy="32" r="3.400" fill="${INK}"/><circle cx="24" cy="31" r="1.100" fill="#fff"/><circle cx="50" cy="31" r="1.100" fill="#fff"/><path d="M12 25q0-21 26-21t26 21z" fill="${gold ? '#ff8a3d' : '#ffd23f'}" ${o(3)}/><path d="M7 25h62" ${o(5)}/><circle cx="38" cy="14" r="5.500" fill="#fffbe0" ${o(2.2)}/>
    ${mirror(`<path d="M5 66q0-11 9-11t9 11z" fill="#e8b89a" ${o(2.4)}/>`, 38)}`),
  worm: (gold) => svg('0 0 76 70', `<path d="M17 74V34q0-26 21-26t21 26v40z" fill="${gold ? '#ffcf33' : '#ff8fd0'}" ${o(3)}/><path d="M18 50q20 8 40 0M18 62q20 8 40 0" fill="none" stroke="${gold ? '#d99a1c' : '#d65fa8'}" stroke-width="3" stroke-linecap="round"/>
    ${[[28, 24, 6], [48, 24, 6], [38, 15, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${o(2.2)}/><circle cx="${x + 1}" cy="${y + 1}" r="2.300" fill="${INK}"/>`).join('')}<path d="M30 38q8 7 16 0z" fill="#7a2d62" ${o(2)}/><path d="M35 38.500l2 3.500 2-3.500z" fill="#fff"/>`),
  dirt: (space) => svg('0 0 100 28', `<path d="M4 28Q8 8 25 11q7-10 22-8t20 8q21-4 29 17z" fill="${space ? '#8d86a6' : '#8a5f3c'}" ${o(3)}/><path d="M24 21l4-4M50 14l5 3M70 20l5-3" stroke="${space ? '#b9b2cf' : '#b58255'}" stroke-width="3" stroke-linecap="round"/>`),

  corn: () => svg('0 0 44 70', `<path d="M22 3q13 9 13 31T22 62Q9 55 9 34T22 3z" fill="#ffd23f" ${o(3)}/><path d="M22 6v50M15.500 15v36M28.500 15v36M11 24h22M10 34h24M11 44h22M14 15h16" stroke="#e0a41c" stroke-width="2"/><path d="M22 66Q2 60 4 33q12 8 18 33zM22 66q20-6 18-33-12 8-18 33z" fill="#6cc04a" ${o(3)}/>`),
  cheese: () => svg('0 0 64 52', `<path d="M4 27L46 5q13 6 14 22z" fill="#ffe88f" ${o(3)}/><path d="M4 27h56v18H4z" fill="#ffc933" ${o(3)}/><circle cx="20" cy="37" r="4.500" fill="#e09f17"/><circle cx="42" cy="34" r="3.200" fill="#e09f17"/><circle cx="50" cy="41" r="2.500" fill="#e09f17"/><ellipse cx="42" cy="18" rx="4.500" ry="3" fill="#f0c04a"/>`),
  star: () => svg('0 0 60 60', `<path d="M30 4l7.800 16.400 18 2.300-13.200 12.500 3.300 17.800L30 44.300 14.100 53l3.300-17.800L4.200 22.700l18-2.300z" fill="#ffe066" ${o(3.4)}/><circle cx="24" cy="28" r="2.400" fill="${INK}"/><circle cx="36" cy="28" r="2.400" fill="${INK}"/><path d="M25 35q5 5 10 0" fill="none" ${o(2.2)}/>`),
};
