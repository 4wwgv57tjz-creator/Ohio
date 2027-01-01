// Tegningene av kjæledyrene: ungene til sjefene og noen som bare dukket opp. 100 × 100, og de står på y ≈ 93.
// Nivået synes på dem: skjerf fra nivå 4, kappe fra nivå 7 og krone på nivå 10.
import { INK, wrap } from './art.js';

const o = (w = 2.8, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const shadow = (cx = 50, rx = 27) => `<ellipse cx="${cx}" cy="94" rx="${rx}" ry="4" fill="#1b1340" opacity=".16"/>`;
const eye = (x, y, r = 5.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.36}" r="${(r * 0.38).toFixed(2)}" fill="#fff"/><circle cx="${x - r * 0.36}" cy="${y + r * 0.36}" r="${(r * 0.18).toFixed(2)}" fill="#fff"/>`;
const cheek = (x, y, r = 4) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="#ff8fa6" opacity=".75"/>`;
const limb = (d, w, c) => `<path d="${d}" fill="none" ${o(w + 5)}/><path d="${d}" fill="none" ${o(w, c)}/>`;
const FUR = '#7a5439', LIGHT = '#e0bb85', MUZ = '#f6e4c6';

// n: halsen [x, y, bredde], h: toppen av hodet [x, y, størrelse], side: sett fra siden (kappa flagrer bakover), hat: eget hodeplagg
const PET = {
  // Corndog: hund og pølse på samme tid
  corndog: { n: [66, 50, 24], h: [75, 18, 0.86], side: true, body: () => `${shadow(48, 36)}
    <path d="M12 60H-3" ${o(8)}/><path d="M12 60H-3" ${o(3.6, '#e9c48d')}/>
    ${limb('M25 74v15M37 76v14M58 76v14M69 74v15', 6.4, '#a85f24')}
    <path d="M25 44h36q18 0 18 17t-18 17H25Q8 78 8 61t17-17z" fill="#dd9032" ${o()}/><path d="M16 55q3-6 10-6h16" fill="none" ${o(3.6, '#ffcf8a')}/><path d="M22 72h.1M40 73h.1M54 70h.1M33 53h.1" ${o(3, '#b8701c')}/>
    <path d="M17 64q5-10 10 0t10 0 10 0 10 0" fill="none" ${o(7.4)}/><path d="M17 64q5-10 10 0t10 0 10 0 10 0" fill="none" ${o(4, '#ffdf2e')}/>
    <path d="M57 42q-2-27 20-27 18 0 19 17 7 2 6 9-2 9-15 9-5 8-15 7-13-1-15-15z" fill="#b9692b" ${o()}/><path d="M82 36q15-3 20 4-1 9-13 9-9-2-7-13z" fill="#e8ad76" ${o(2.4)}/><ellipse cx="99" cy="37" rx="4.800" ry="3.800" fill="${INK}"/>
    <path d="M87 47q5 3 10 0-1 7-6 7-4-1-4-7z" fill="#ff7d93" ${o(2)}/>
    <path d="M68 19q-15-1-16 19 1 13 9 13 9-2 10-16z" fill="#8c4a1c" ${o()}/>${eye(82, 29, 4.800)}${cheek(75, 41, 3.800)}` },

  // Honk junior: ungen til Gåsezilla, med litt eggeskall igjen på hodet
  goose: { n: [58, 52, 17], h: [63, 18, 0.8], side: true, hat: `<path d="M46 27l2-16q14-15 29 0l3 15-6-5-5 6-6-6-6 6-5-5z" fill="#fff8e6" ${o(2.6)}/><path d="M55 12q4-4 9-4" fill="none" ${o(3, '#fff')}/><circle cx="70" cy="15" r="1.800" fill="#e5cf9f"/>`, body: () => `${shadow(44, 27)}
    ${limb('M38 80v10M52 80v10', 2.6, '#ff9f1c')}<path d="M32 93q2-5 7-5 5 1 7 5zM47 93q2-5 7-5 5 1 7 5z" fill="#ff9f1c" ${o(2.2)}/>
    <path d="M13 58q-4-10 2-14 8 8 18 9 8-4 20-3 20 3 20 19-4 17-30 16-26-2-30-27z" fill="#ffe57f" ${o()}/><path d="M28 62q14-9 26 2-4 13-18 11-9-3-8-13z" fill="#ffd44f" ${o(2.4)}/><path d="M36 69q4 2 9 0" fill="none" ${o(2.2, '#d99a1c')}/>
    <path d="M50 56q2-10 0-18" fill="none" stroke="#ffe57f" stroke-width="13"/><circle cx="62" cy="34" r="19" fill="#ffe57f" ${o()}/><path d="M47 47q0 5-4 8M71 51q3 4 2 9" fill="none" ${o(2.6)}/><path d="M50 50q10 6 20 0v8H49z" fill="#ffe57f"/>
    <path d="M78 31q17-2 19 6-8 7-21 4z" fill="#ff9f1c" ${o(2.6)}/><path d="M78 37q9 2 17-1" fill="none" ${o(1.800)}/>${eye(68, 31, 4.800)}<path d="M62 22l10 3" ${o(3)}/>${cheek(61, 42, 4)}` },

  // Visepresidenten: ørneunge med pappas solbriller
  eagle: { n: [50, 60, 30], h: [50, 12, 0.92], body: () => `${shadow(50, 26)}
    <path d="M30 93q1-8 9-8 8 1 9 8-3-2-5 0-2-2-4 0-3-2-9 0zM52 93q1-8 9-8 8 1 9 8-3-2-5 0-2-2-4 0-3-2-9 0z" fill="#ffc22e" ${o(2.2)}/>
    <path d="M26 62q-15 2-16 17 9 2 18-5zM74 62q15 2 16 17-9 2-18-5z" fill="#6b4325" ${o()}/>
    <path d="M24 66q2-20 26-20t26 20q0 21-26 22-26-1-26-22z" fill="#8a5a34" ${o()}/><path d="M36 76q4 3 7 0M57 76q4 3 7 0M46 82q4 3 8 0" fill="none" ${o(2.2, '#5f3c20')}/>
    <path d="M50 60l5 4-3 15-2 3-2-3-3-15z" fill="#e5384a" ${o(2)}/><path d="M38 58l12 5 12-5-3 8-9-3-9 3z" fill="#fff" ${o(2.2)}/>
    <path d="M25 40q-2-25 13-29l2-6 6 4 5-7 4 7 7-4 1 7q14 5 12 28-3 20-25 20T25 40z" fill="#fff" ${o()}/><path d="M31 48q2 6 7 9M69 48q-2 6-7 9" fill="none" ${o(2.2, '#ccd5e3')}/>
    <path d="M41 42q9-7 18 0-1 13-9 16-8-3-9-16z" fill="#ffb020" ${o(2.6)}/><path d="M42 46q8 4 16 0" fill="none" ${o(2)}/>
    <path d="M23 29h54" ${o(4)}/><path d="M26 29h21q1 14-9 14T26 29zM53 29h21q0 14-10 14T53 29z" fill="#1d1b29" ${o(2.6)}/><path d="M31 33q2 5 5 6M58 33q2 5 5 6" fill="none" ${o(2.4, '#8fd3ff')}/>` },

  // Prins Spekk: hvalrossunge
  walrus: { n: [50, 66, 40], h: [50, 17, 1], body: () => `${shadow(50, 34)}
    <path d="M17 91q-3-36 33-38 36 2 33 38-33 5-66 0z" fill="#93796a" ${o()}/><path d="M30 91q0-22 20-23 20 1 20 23-20 3-40 0z" fill="#cdb7a6"/>
    <path d="M20 76Q7 78 5 91q9 3 18-3zM80 76q13 2 15 15-9 3-18-3z" fill="#7f675a" ${o()}/>
    <path d="M21 43q0-27 29-27t29 27q-1 23-29 25-28-2-29-25z" fill="#a98f80" ${o()}/><path d="M30 26q5-6 13-6" fill="none" ${o(3.4, '#c9b3a6')}/>
    <path d="M38 58q-3 10 1 17 5-5 6-16zM62 58q3 10-1 17-5-5-6-16z" fill="#fffbe9" ${o(2.4)}/>
    <path d="M28 53q0-9 11-10 8 0 11 4 3-4 11-4 11 1 11 10-1 9-12 9-7 0-10-4-3 4-10 4-11 0-12-9z" fill="#eadcd0" ${o(2.6)}/><path d="M35 52h.1M40 56h.1M36 58h.1M65 52h.1M60 56h.1M64 58h.1" ${o(2.8)}/><ellipse cx="50" cy="45" rx="6" ry="4.200" fill="#4b3a3a" ${o(1.800)}/>
    ${eye(35, 36, 5)}${eye(65, 36, 5)}${cheek(27, 46, 3.800)}${cheek(73, 46, 3.800)}` },

  // Tukanino: tar betalt i druer
  toucan: { n: [43, 60, 30], h: [42, 18, 0.9], side: true, hat: `<ellipse cx="42" cy="21" rx="24" ry="4.600" fill="#f2ecdc" ${o(2.6)} transform="rotate(-7 42 21)"/><path d="M27 20Q26 3 41 2q15 0 16 15-15 6-30 3z" fill="#f2ecdc" ${o(2.6)}/><path d="M27 15q15 4 30-1v4q-15 5-30 2z" fill="#e5384a" ${o(1.800)}/>`, body: () => `${shadow(44, 24)}
    ${limb('M37 82v8M51 82v8', 2.8, '#5fb6e8')}<path d="M30 93q2-5 8-5 5 1 7 5zM46 93q2-5 7-5 6 1 8 5z" fill="#5fb6e8" ${o(2.2)}/>
    <path d="M22 76L5 88l7 5 20-9z" fill="#1b1830" ${o(2.6)}/>
    <path d="M18 66q-1-22 24-24 25 2 25 24-1 19-25 20-23-1-24-20z" fill="#332d52" ${o()}/><path d="M36 62q0-14 14-14 13 2 13 18-2 14-14 15-12-3-13-19z" fill="#fff" ${o(2.2)}/>
    <path d="M22 60q12-2 17 12-2 9-11 9-9-6-6-21z" fill="#4a4373" ${o(2.4)}/>
    <circle cx="43" cy="39" r="22" fill="#332d52" ${o()}/><path d="M42 54q-3-9 3-17 9-6 18 2 3 12-7 18-9 2-14-3z" fill="#ffe14d" ${o(2.2)}/>
    <path d="M56 32q20-12 37 1 9 8 4 20-11-7-41-5-6-9 0-16z" fill="#ff9f1c" ${o()}/><path d="M93 33q9 8 4 20-4-3-10-4 3-9-2-20 5 1 8 4z" fill="#1b1830" ${o(2.2)}/><path d="M57 42q17-4 32 0" fill="none" ${o(2.2)}/><path d="M64 33q9-4 17-2" fill="none" ${o(3.2, '#ffd58a')}/>
    <circle cx="48" cy="34" r="8.600" fill="#4fb3ff" ${o(2.4)}/>${eye(49, 34, 5)}${cheek(47, 48, 3.600)}` },

  // Keiserungen: pingvinunge med grå dun
  penguin: { n: [50, 57, 34], h: [50, 13, 0.92], body: () => `${shadow(50, 28)}
    <path d="M28 93q1-7 10-7 8 1 9 7zM53 93q1-7 9-7 9 1 10 7z" fill="#ff9f1c" ${o(2.4)}/>
    <path d="M25 58Q9 62 8 78q9 1 19-8zM75 58q16 4 17 20-9 1-19-8z" fill="#8f9bb3" ${o()}/>
    <path d="M22 68q0-22 28-22t28 22q-1 21-28 21T22 68z" fill="#b6c1d4" ${o()}/><path d="M33 72q0-14 17-14t17 14q-1 14-17 14T33 72z" fill="#e6ecf5"/><path d="M42 74q3 3 6 0M53 79q3 3 6 0" fill="none" ${o(2, '#b6c1d4')}/>
    <path d="M25 35q0-24 25-24t25 24q-1 23-25 24-24-1-25-24z" fill="#2b2d42" ${o()}/><path d="M30 38q0-14 11-15 7 0 9 6 2-6 9-6 11 1 11 15-2 17-20 18-18-1-20-18z" fill="#fff"/>
    <path d="M44 42q6-4 12 0-2 8-6 8t-6-8z" fill="#ff9f1c" ${o(2.2)}/>${eye(39, 36, 5.400)}${eye(61, 36, 5.400)}${cheek(34, 46)}${cheek(66, 46)}<path d="M46 12q0-7 5-9M52 12q2-5 6-6" fill="none" ${o(3, '#2b2d42')}/>` },

  // Blobbert: tre øyne, og ingen av dem vil sove
  glorp: { n: [50, 76, 54], h: [50, 3, 0.62], body: () => `${shadow(50, 34)}
    ${limb('M33 50Q28 36 27 28M50 46V24M67 50q5-14 6-22', 5, '#62c94f')}
    <path d="M15 88q-5-44 35-46 40 2 35 46-4 6-11 2-5 6-12 1-6 5-12 0-6 5-12 0-7 5-12-1-7 4-11-2z" fill="#7be05c" ${o()}/><path d="M27 62q5-10 15-12" fill="none" ${o(4.400, '#c4ff9f')}/><circle cx="74" cy="66" r="3" fill="#a7f084"/><circle cx="69" cy="58" r="2" fill="#a7f084"/>
    <path d="M33 66q17 7 34-1-1 16-17 16-15-1-17-15z" fill="#2a1240" ${o(2.400)}/><path d="M41 69l2.500 5 3-4.500" fill="#fff" ${o(1.400)}/><path d="M43 78q7-5 14 0-7 4-14 0z" fill="#ff5d8f"/>${cheek(27, 72, 4)}${cheek(73, 72, 4)}
    ${[[26, 24, 9], [50, 16, 11], [74, 24, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${o(2.600)}/>${eye(x, y + 0.6, r * 0.56)}`).join('')}` },

  // Baby-Zorgon i gåstol som flyr
  zorgon: { n: [50, 66, 26], h: [50, 11, 0.86], body: () => `<ellipse cx="50" cy="94" rx="30" ry="4" fill="#ff5dd6" opacity=".4"/>
    <path d="M28 88l-5 7h54l-5-7z" fill="#ffb8f0" opacity=".55"/>
    <path d="M37 18Q33 8 26 5M63 18q4-10 11-13" fill="none" ${o(3.600)}/><circle cx="25" cy="5" r="4.400" fill="#ff5dd6" ${o(2.200)}/><circle cx="75" cy="5" r="4.400" fill="#ff5dd6" ${o(2.200)}/>
    <path d="M33 62h34l5 22H28z" fill="#4a2b7c" ${o()}/><path d="M43 70h13l-8 8h9" fill="none" ${o(4.800)}/><path d="M43 70h13l-8 8h9" fill="none" ${o(2.400, '#ffd23f')}/>
    <path d="M50 12c21 0 31 12 29 26-2 15-14 27-29 27S23 53 21 38c-2-14 8-26 29-26z" fill="#b38cff" ${o()}/><path d="M31 22q7-5 15-5" fill="none" ${o(3.600, '#dcc8ff')}/>
    <path d="M27 36q11-3 18 11-11 6-18-11zM73 36q-11-3-18 11 11 6 18-11z" fill="#1b0f33" ${o(2.200)}/><circle cx="33" cy="40" r="2.200" fill="#fff"/><circle cx="67" cy="40" r="2.200" fill="#fff"/>${cheek(28, 50)}${cheek(72, 50)}
    <circle cx="50" cy="56" r="7" fill="#56e0ff" ${o(2.400)}/><circle cx="50" cy="56" r="3" fill="#fff" ${o(1.800)}/><path d="M44 62q6 9 12 0" fill="none" ${o(2.400)}/>
    <path d="M10 84c0-5 17-8 40-8s40 3 40 8-17 9-40 9-40-4-40-9z" fill="#8490a6" ${o()}/><path d="M13 85q37 10 74 0" fill="none" ${o(3.200, '#7ffcff')}/><circle cx="30" cy="81" r="1.800" fill="#fff59a"/><circle cx="50" cy="80" r="1.800" fill="#fff59a"/><circle cx="70" cy="81" r="1.800" fill="#fff59a"/>` },

  // Avhopperen: jerveunge som byttet side for en maiskolbe
  jerv: { n: [50, 62, 32], h: [50, 10, 0.96], body: () => `${shadow(50, 27)}
    <path d="M76 82q18-2 16-20-10 1-18 12z" fill="${FUR}" ${o()}/><path d="M85 69q4-3 6-5" fill="none" ${o(3, LIGHT)}/>
    <ellipse cx="38" cy="91" rx="10" ry="5" fill="#4a3324" ${o(2.400)}/><ellipse cx="62" cy="91" rx="10" ry="5" fill="#4a3324" ${o(2.400)}/>
    <path d="M26 88q-4-30 24-32 28 2 24 32-24 6-48 0z" fill="${FUR}" ${o()}/><path d="M28 72q22-7 44 0l1 13q-23 6-46 0z" fill="#e5384a" ${o(2.400)}/><circle cx="50" cy="78" r="6" fill="none" ${o(5.400)}/><circle cx="50" cy="78" r="6" fill="none" ${o(2.600, '#fff')}/>
    <circle cx="27" cy="20" r="9" fill="${FUR}" ${o()}/><circle cx="27" cy="20" r="4" fill="${LIGHT}"/><circle cx="73" cy="20" r="9" fill="${FUR}" ${o()}/><circle cx="73" cy="20" r="4" fill="${LIGHT}"/>
    <path d="M19 38q0-26 31-27 31 1 31 27-1 24-31 25-30-1-31-25z" fill="${FUR}" ${o()}/><path d="M23 36q2-15 15-18-3 8-2 14-6 2-9 11-4-3-4-7zM77 36q-2-15-15-18 3 8 2 14 6 2 9 11 4-3 4-7z" fill="${LIGHT}"/>
    <path d="M33 48q0-12 17-12t17 12-17 13-17-13z" fill="${MUZ}" ${o(2.200)}/><path d="M45 41q5-3 10 0-1 5-5 6-4-1-5-6z" fill="${INK}"/><path d="M42 50q4 4 8 0 4 4 8 0" fill="none" ${o(2.200)}/><path d="M46 52.500v4.500h4v-4" fill="#fff" ${o(1.400)}/>
    ${eye(36, 33, 5)}${eye(64, 33, 5)}` },

  // Snik: vaskebjørnen som stjal så ofte at den like godt kunne flytte inn
  raccoon: { n: [50, 61, 32], h: [50, 12, 0.94], body: () => `${shadow(50, 28)}
    <path d="M72 84q24 2 24-20-1-10-9-11-3 16-17 18z" fill="#8d95a8" ${o()}/><path d="M93 60l-9-3M94 71l-10-5M86 80l-7-8" ${o(5, '#3b3f52')}/>
    <ellipse cx="38" cy="91" rx="9" ry="4.600" fill="#3b3f52" ${o(2.400)}/><ellipse cx="62" cy="91" rx="9" ry="4.600" fill="#3b3f52" ${o(2.400)}/>
    <path d="M27 88q-3-29 23-31 26 2 23 31-23 5-46 0z" fill="#98a0b3" ${o()}/><path d="M36 88q-1-18 14-19 15 1 14 19-14 3-28 0z" fill="#dfe4ee"/>
    <path d="M25 27L21 7q12 1 17 9zM75 27l4-20q-12 1-17 9z" fill="#98a0b3" ${o()}/><path d="M27 20l-2-8q5 1 8 4zM73 20l2-8q-5 1-8 4z" fill="#3b3f52"/>
    <path d="M18 40q3-26 32-27 29 1 32 27-7 21-32 22-25-1-32-22z" fill="#98a0b3" ${o()}/><path d="M47 14h6l1 15h-8z" fill="#3b3f52"/>
    <path d="M19 41q8-14 22-9 6 3 5 9-3 11-13 11-9-2-14-11zM81 41q-8-14-22-9-6 3-5 9 3 11 13 11 9-2 14-11z" fill="#3b3f52"/><path d="M22 34q7-8 18-5M78 34q-7-8-18-5" fill="none" ${o(3.600, '#fff')}/>
    <circle cx="34" cy="40" r="6.400" fill="#fff"/><circle cx="66" cy="40" r="6.400" fill="#fff"/>${eye(35, 40, 4.400)}${eye(65, 40, 4.400)}<path d="M38 52q3-7 12-7t12 7q-2 8-12 8t-12-8z" fill="#f3f5fa" ${o(2)}/><ellipse cx="50" cy="48" rx="4.600" ry="3.400" fill="${INK}"/><path d="M45 54q5 4 10 0" fill="none" ${o(2)}/>
    ${limb('M31 68q3 9 12 9M69 68q-3 9-12 9', 5.400, '#98a0b3')}<circle cx="50" cy="77" r="8.600" fill="#ffd23f" ${o(2.400)}/><path d="M53 73.500q-6-2-6 1.500 0 2 3 2t3 2.300q0 3-6 1M50 71v12" fill="none" ${o(1.800, '#a86a08')}/>` },

  // Kalvin: født i fjøset, logrer
  calf: { n: [50, 62, 32], h: [50, 15, 0.94], body: () => `${shadow(50, 28)}
    <path d="M75 72q14 0 15 14" fill="none" ${o(5.400)}/><path d="M75 72q14 0 15 14" fill="none" ${o(2.400, '#fff')}/><path d="M86 85q4-3 8 0 1 7-4 9-5-3-4-9z" fill="#3a3350" ${o(2)}/>
    ${limb('M33 82v7M43 84v6M57 84v6M67 82v7', 6.600, '#fff')}<path d="M28.500 89h9v4h-9zM38.500 89h9v4h-9zM52.500 89h9v4h-9zM62.500 89h9v4h-9z" fill="#4b4560" ${o(1.800)}/>
    <path d="M24 72q0-16 26-17 26 1 26 17 0 14-26 14T24 72z" fill="#fff" ${o()}/><path d="M26 66q7-9 15-8 4 7-2 13-8 3-13-5zM62 84q1-9 12-9-1 7-12 9z" fill="#3a3350"/>
    <path d="M23 28Q8 23 5 32q7 10 19 7zM77 28q15-5 18 4-7 10-19 7z" fill="#fff" ${o()}/><path d="M20 31q-7-2-10 2 5 4 11 2zM80 31q7-2 10 2-5 4-11 2z" fill="#ffb3c1"/><path d="M87 31l8 1-1 10-8-2z" fill="#ffd23f" ${o(2)}/>
    <path d="M35 17q-4-6-1-12 6 2 7 10zM65 17q4-6 1-12-6 2-7 10z" fill="#ffe9c2" ${o(2.400)}/>
    <path d="M24 33q1-20 26-20t26 20q0 27-26 29-26-2-26-29z" fill="#fff" ${o()}/><path d="M25 30q2-16 18-17 4 13-2 24-9 5-15 1-2-3-1-8z" fill="#3a3350"/>
    <path d="M30 50q2-9 20-9t20 9q-2 13-20 13T30 50z" fill="#ffb3c1" ${o(2.400)}/><path d="M43 48v2M57 48v2" ${o(3.600)}/><path d="M43 56q7 4 14 0" fill="none" ${o(2.200)}/>
    <circle cx="36" cy="33" r="6.800" fill="#fff"/>${eye(36, 33, 5.200)}${eye(64, 33, 5.200)}` },

  // Bare Rolig: kapybaraen
  capy: { n: [68, 56, 26], h: [70, 21, 0.84], side: true, hat: `<circle cx="69" cy="12" r="10.400" fill="#ff9a2e" ${o(2.600)}/><path d="M69 3q3-6 10-5-1 7-9 6z" fill="#5fbf3c" ${o(2)}/><path d="M63 8q2-3 5-3" fill="none" ${o(2.400, '#ffd29a')}/>`, body: () => `${shadow(48, 36)}
    ${limb('M22 78v11M35 80v10M59 80v10M71 78v11', 7, '#8c5f3d')}
    <path d="M9 64q0-24 34-25 34 0 37 22 1 21-35 22Q9 83 9 64z" fill="#b98556" ${o()}/><path d="M17 58q5-10 17-12" fill="none" ${o(3.600, '#dbb083')}/><path d="M26 66l5 1M36 71l5 0M22 74l5 1M46 64l5 0" ${o(2.200, '#8c5f3d')}/>
    <path d="M50 24q-1-9 6-9 6 1 7 8z" fill="#8c5f3d" ${o(2.400)}/>
    <path d="M47 44q-2-22 21-23 12 0 20 7 9 5 9 16-1 13-13 14-14 3-24 1-11-3-13-15z" fill="#b98556" ${o()}/><path d="M83 31q14 3 14 14-2 12-13 12-7-2-7-12 0-11 6-14z" fill="#a06f45" ${o(2.400)}/><path d="M88 38h.1M93 40h.1" ${o(3.400)}/><path d="M84 50q5 2 10-1" fill="none" ${o(2.200)}/>
    <path d="M65 37q4 3 9 0" fill="none" ${o(3.400)}/>${cheek(67, 46, 4)}` },
};
export const PET_ART_IDS = Object.keys(PET);

const RED = '#e5384a';
function scarf([x, y, w]) {
  const l = x - w / 2, r = x + w / 2, d = w * 0.16 + 2;
  return `<path d="M${r - w * 0.2} ${y + 3}l5 15 5-4 5 2 1-17z" fill="${RED}" ${o(2.200)}/><path d="M${r - w * 0.2 + 4} ${y + 12}l9-2" ${o(2.400, '#fff')}/><path d="M${l} ${y - 3}q${w / 2} ${d * 2} ${w} 0l1.500 7.500q-${w / 2 + 1.5} ${d * 2} -${w + 3} 0z" fill="${RED}" ${o(2.400)}/>`;
}
function cape([x, y, w], side) {
  if (side) { const k = Math.min(1, (x + 2) / 70); return `<g transform="translate(${x - w * 0.1} ${y - 2}) scale(${k.toFixed(2)} 1)"><path d="M0 0q-34-4-60 14-3 14-10 20 14 2 20-3 6 7 16 1 20 2 36-16z" fill="#4f5fe0" ${o(2.800)}/><path d="M-48 22q12-10 28-12" fill="none" ${o(2.400, '#8c98ff')}/></g>`; }
  return `<path d="M${x - w / 2} ${y - 4}Q${x - w / 2 - 20} ${y + 8} ${x - w / 2 - 22} 90q8 3 14-1 ${w / 2 + 8} 5 ${w + 16} 0 6 4 14 1Q${x + w / 2 + 20} ${y + 8} ${x + w / 2} ${y - 4}z" fill="#4f5fe0" ${o(2.800)}/>`;
}
const crown = ([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-20 4l-4-20 12 8L0-23l12 15 12-8-4 20Q0-3-20 4z" fill="#ffd23f" ${o(3)}/><circle cx="0" cy="-5" r="3.200" fill="#ef4f5a" ${o(1.800)}/><circle cx="-12" cy="-4" r="2.400" fill="#56c2ff" ${o(1.600)}/><circle cx="12" cy="-4" r="2.400" fill="#56c2ff" ${o(1.600)}/></g>`;

// Hele dyret på et gitt nivå. Ruta har litt luft over hodet til hatt og krone.
export function petArt(id, lvl = 1, cls = 'pet-art') {
  const p = PET[id];
  if (!p) return '';
  return wrap(`${lvl >= 7 ? cape(p.n, p.side) : ''}${p.body()}${lvl >= 4 ? scarf(p.n) : ''}${lvl >= 10 ? crown(p.h) : p.hat || ''}`, '-6 -14 112 112', cls);
}

// Det de kaster i kamp når sjefene ikke alt har tegnet det (se throwArt i bossart.js)
const TH = {
  corn: `<path d="M30 78Q14 50 34 26 50 8 66 18 78 34 62 62 50 80 36 84z" fill="#ffcf33" ${o(6)}/><path d="M40 30l22 14M34 42l22 16M32 56l16 12M52 22L36 74M62 26L46 74" fill="none" ${o(3.400, '#d99a1c')}/><path d="M36 84Q12 82 12 54q14 6 24 30zM36 84q24 8 40-14-18-6-40 14z" fill="#5fbf3c" ${o(5)}/>`,
  banana: `<path d="M20 20q8 40 56 50 6 12-6 14Q14 82 10 26z" fill="#ffe14d" ${o(6)}/><path d="M10 26l2-12 8 6z" fill="#7a5230" ${o(4)}/><path d="M24 44q14 24 40 30" fill="none" ${o(4, '#fff6b8')}/>`,
  ball: `<path d="M8 62Q14 18 62 10q30-4 30 6Q92 66 42 88 10 94 8 62z" fill="#a2582c" ${o(6)}/><path d="M36 64l28-28M40 48l12 12M50 38l12 12" fill="none" ${o(5, '#fff')}/><path d="M14 46q20 4 34 40M52 14q4 20 38 30" fill="none" ${o(5, '#fff')}/>`,
  milk: `<path d="M34 8h32v14q14 10 14 26v34q0 10-10 10H30q-10 0-10-10V48q0-16 14-26z" fill="#eaf4ff" ${o(6)}/><path d="M23 52q27 8 54 0v30q0 7-7 7H30q-7 0-7-7z" fill="#fff"/><path d="M34 8h32v10H34z" fill="#4f7cff" ${o(5)}/><path d="M26 60q8-6 14 0 2 8-6 10-8-2-8-10zM56 68q10-4 16 2-1 10-9 10-8-3-7-12z" fill="#3a3350"/>`,
  orange: `<circle cx="50" cy="56" r="33" fill="#ff9a2e" ${o(6)}/><path d="M50 26q6-20 26-18-2 20-24 20z" fill="#5fbf3c" ${o(5)}/><path d="M28 48q4-12 14-16" fill="none" ${o(6, '#ffd29a')}/><path d="M60 72h.1M48 66h.1M66 56h.1" ${o(5, '#d9741a')}/>`,
};
export const petThrowArt = (kind) => (TH[kind] ? wrap(TH[kind], '0 0 100 100', 'throw-art') : '');
export const PET_THROWS = Object.keys(TH);
