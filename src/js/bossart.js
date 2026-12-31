// Tegningene av de sju sjefene. De ser mot venstre (mot troppene dine) og står på y ≈ 188 i en 200 × 200-rute.
import { INK, wrap } from './art.js';

const st = (w = 4.4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const shadow = (cx = 100, rx = 66) => `<ellipse cx="${cx}" cy="188" rx="${rx}" ry="8" fill="#1b1340" opacity=".16"/>`;
const eye = (x, y, r, dx = -0.3, dy = 0.05, iris = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${st(3)}/><circle cx="${x + r * dx}" cy="${y + r * dy}" r="${r * 0.52}" fill="${iris}"/><circle cx="${x + r * dx - r * 0.16}" cy="${y + r * dy - r * 0.18}" r="${r * 0.16}" fill="#fff"/>`;
const brow = (d, w = 6) => `<path d="${d}" fill="none" ${st(w)}/>`;
const tube = (d, w, c) => `<path d="${d}" fill="none" ${st(w + 8)}/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const BOSS = {
  // Gåsezilla: den sinte gåsa fra Lima har vokst og tatt over hovedstaden
  goose: () => `${shadow(112, 64)}
    <path d="M96 156l-6 24M134 156l4 24" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M96 156l-6 24M134 156l4 24" stroke="#ff9f1c" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M66 188q4-12 24-12 8 4 10 12-6-3-11 0-6-3-11 0-7-3-12 0zM114 188q4-12 24-12 8 4 10 12-6-3-11 0-6-3-11 0-7-3-12 0z" fill="#ff9f1c" ${st(4)}/>
    <path d="M60 128c0-32 28-46 60-44 26 2 46 4 72-20 4 40-14 96-68 100-40 3-64-10-64-36z" fill="#fff" ${st()}/>
    <path d="M168 84l22-8M164 96l24-4M158 108l24 0" fill="none" stroke="#c9d3e2" stroke-width="4" stroke-linecap="round"/>
    <path d="M72 100l74 58 12-8-72-60z" fill="#3a6fe0" ${st(3)}/><path d="M112 122l3 6 7 1-5 5 1 7-6-4-6 3 1-7-5-5 7-1z" fill="#ffd23f" ${st(2)}/>
    <path d="M112 112c18-12 50-8 60 8-8 22-34 32-56 22-14-6-16-20-4-30z" fill="#eef3fa" ${st()}/>
    <path d="M128 140q4-10 0-18M144 140q4-10 0-20M158 132q3-8 0-14" fill="none" stroke="#b9c6d8" stroke-width="3.6" stroke-linecap="round"/>
    ${tube('M74 128C42 108 82 82 60 52', 27, '#fff')}
    <ellipse cx="58" cy="46" rx="26" ry="22" fill="#fff" ${st()}/>
    <path d="M64 62q10 14 4 30" fill="none" stroke="#fff" stroke-width="24"/>
    <path d="M38 50L6 58q2 10 34 8z" fill="#c4452f" ${st(3)}/>
    <path d="M12 58l5 6 5-7 5 7 5-7 4 6" fill="#fff" ${st(1.8)}/>
    <path d="M38 34Q14 34 2 48q12 8 38 6z" fill="#ff9f1c" ${st()}/>
    <path d="M36 60Q16 66 10 74q16 2 32-4z" fill="#ff9f1c" ${st()}/>
    <circle cx="20" cy="44" r="1.8" fill="${INK}"/>
    ${eye(54, 40, 8)}${brow('M40 26l22 7')}
    <path d="M42 24L36 2l13 9L60 -6l9 16 14-7-5 23q-18-7-36-2z" fill="#ffd23f" ${st()} transform="translate(0 4)"/><circle cx="60" cy="16" r="3.6" fill="#ef4f5a" ${st(2)}/>
    <circle cx="70" cy="56" r="4" fill="#ffb3c1" opacity=".8"/>`,

  // President Ørn: ørn i dress med solbriller
  eagle: () => `${shadow(100, 58)}
    <path d="M70 100C38 78 22 78 6 56c-2 26 8 34 6 42 8 8 14 6 16 14 9 6 15 3 20 10 10 3 20-3 28-10zM130 100c32-22 48-22 64-44 2 26-8 34-6 42-8 8-14 6-16 14-9 6-15 3-20 10-10 3-20-3-28-10z" fill="#7a4e2d" ${st()}/>
    <path d="M22 78q16 12 42 28M30 98q14 6 34 12M178 78q-16 12-42 28M170 98q-14 6-34 12" fill="none" stroke="#5a371e" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M78 148h18v26H78zM104 148h18v26h-18z" fill="#22305f" ${st()}/>
    <path d="M68 188q2-13 18-14 12 2 14 14-6-4-10 0-5-4-10 0-6-4-12 0zM100 188q2-13 18-14 12 2 14 14-6-4-10 0-5-4-10 0-6-4-12 0z" fill="#ffc22e" ${st(4)}/>
    <path d="M62 112q0-26 38-26t38 26v30q0 16-16 16H78q-16 0-16-16z" fill="#2f4596" ${st()}/>
    <path d="M82 88h36l-18 42z" fill="#fff" ${st(3)}/><path d="M100 94l8 9-5 34-3 7-3-7-5-34z" fill="#e5384a" ${st(3)}/><circle cx="100" cy="112" r="2" fill="#fff"/><circle cx="100" cy="124" r="2" fill="#fff"/>
    <path d="M80 88l-6 16 14 6 12 26M120 88l6 16-14 6-12 26" fill="none" ${st(3.4)}/>
    <path d="M124 124l2 5 6 .6-4.4 4 1.2 5.8-4.8-3-5 3 1.2-5.8-4.4-4 6-.6z" fill="#ffd23f" ${st(2)}/>
    <path d="M64 64c-4-34 10-52 38-52s42 20 38 50c-1 12-4 20-8 30l-8-8-6 12-9-10-9 12-9-12-9 10-6-12-8 8c-2-9-3-18-4-28z" fill="#fff" ${st()}/>
    <path d="M120 24q10 8 12 22M112 18q6 2 10 6" fill="none" stroke="#c9d3e2" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M84 56C62 44 40 50 34 70c-3 11 2 20 10 24 0-10 8-14 18-14 11 0 19-4 25-10z" fill="#ffb020" ${st()}/>
    <path d="M40 74q18-10 44-6" fill="none" ${st(3.4)}/><path d="M52 58q8-4 16-3" fill="none" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/>
    <path d="M62 40h70" ${st(5)}/><path d="M68 40h28q2 20-13 20T68 40zM102 40h28q0 20-14 20t-14-20z" fill="#1d1b29" ${st(3.4)}/><path d="M74 46q3 7 8 8M108 46q3 7 8 8" fill="none" stroke="#8fd3ff" stroke-width="3" stroke-linecap="round" opacity=".9"/>
    ${brow('M64 30l28 6M132 30l-26 6', 5.4)}`,

  // Kong Hvalross: alle vil ha Grønland, men han bor der
  walrus: () => `${shadow(100, 84)}
    <path d="M28 186c-10-52 8-98 42-116h66c36 18 50 64 40 116z" fill="#8f7a6d" ${st()}/>
    <path d="M58 186c0-36 14-54 42-54s46 18 46 54z" fill="#c9b5a5"/><path d="M72 160q28-12 58 0M68 174q32-10 66 0" fill="none" stroke="#ab9686" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M34 150C12 154 2 168 2 184q22 8 46-4zM170 150c22 4 30 18 28 34q-22 8-44-4z" fill="#7d6a5e" ${st()}/><path d="M12 178l6-8M22 182l5-8M188 178l-6-8M178 182l-5-8" ${st(3)}/>
    <path d="M42 112q60 34 120-2l4 18q-64 38-128 2z" fill="#e5384a" ${st()}/><path d="M138 124l22 38-20 6-16-38z" fill="#e5384a" ${st()}/><path d="M142 166l-3-7M150 164l-3-7M158 161l-3-7" ${st(2.6)}/>
    <path d="M52 62q0-38 48-38t48 38q2 44-48 48-50-4-48-48z" fill="#a28c7e" ${st()}/>
    <path d="M72 98q-10 34 0 56 13-16 14-52zM114 102q0 36 13 52 11-22 1-56z" fill="#fffbe9" ${st()}/><path d="M76 118q-2 14 1 24M124 118q2 14-1 24" fill="none" stroke="#e2d9b8" stroke-width="3.4" stroke-linecap="round"/>
    <ellipse cx="78" cy="88" rx="25" ry="20" fill="#e8d9cc" ${st()}/><ellipse cx="121" cy="88" rx="25" ry="20" fill="#e8d9cc" ${st()}/>
    <path d="M64 84h.1M72 92h.1M62 96h.1M78 82h.1M136 84h.1M128 92h.1M138 96h.1M122 82h.1" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M52 90L24 84M52 97l-28 4M147 90l28-6M147 97l28 4" ${st(2.6)}/>
    <ellipse cx="99" cy="72" rx="13" ry="9" fill="#4b3a3a" ${st(3)}/><path d="M93 69q4-3 8-2" fill="none" stroke="#a78f8f" stroke-width="3" stroke-linecap="round"/>
    ${eye(76, 54, 8)}${eye(120, 54, 8)}${brow('M62 40l22 9M136 40l-22 9')}
    <path d="M56 34L46 0l20 14L80-6l18 16L116-6l14 20 20-14-10 34q-42-14-84 0z" fill="#aeeaff" ${st()} transform="translate(0 6)"/>
    <path d="M66 34l-6-16M98 30V18M132 34l6-16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" transform="translate(0 2)"/>`,

  // Don Tukan: fuglemafiaens sjef
  toucan: () => `${shadow(112, 56)}
    <path d="M140 146l46 32-12 12-48-22z" fill="#1b1830" ${st()}/><path d="M152 156l24 18" fill="none" stroke="#4a4470" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M100 168v12M124 168v12" ${st(9)}/><path d="M100 168v12M124 168v12" stroke="#5fb6e8" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M84 188q2-10 15-10 12 2 14 10zM112 188q2-10 14-10 12 2 14 10z" fill="#5fb6e8" ${st(4)}/>
    <path d="M94 176c-30-8-40-40-30-74 8-26 34-40 62-32 32 8 48 40 40 72-6 24-24 40-72 34z" fill="#2a2642" ${st()}/>
    <path d="M74 96c-12 28-6 60 20 72 20-10 26-44 12-72-8-12-26-12-32 0z" fill="#fff" ${st(3.4)}/>
    <path d="M70 118q22 20 40 0" fill="none" ${st(8)}/><path d="M70 118q22 20 40 0" fill="none" stroke="#ffd23f" stroke-width="4.4" stroke-linecap="round" stroke-dasharray="1 6.4"/><circle cx="91" cy="138" r="10" fill="#ffd23f" ${st(3.4)}/><text x="91" y="143" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="13" fill="${INK}">D</text>
    <path d="M124 104c28-2 46 20 42 52-24 6-44-8-48-30-2-10 0-18 6-22z" fill="#3a3560" ${st()}/><path d="M136 126q4 14 16 20M144 118q4 14 14 20" fill="none" stroke="#5d5790" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="98" cy="66" r="33" fill="#2a2642" ${st()}/><path d="M72 76q2 24 28 26 18 0 24-14-10-22-30-24-16 0-22 12z" fill="#ffe14d" ${st(3.4)}/>
    <path d="M84 58C50 34 10 44 2 74c-3 13 3 24 14 28 6-14 26-14 44-12l28-4z" fill="#ff9f1c" ${st()}/>
    <path d="M2 74c-3 13 3 24 14 28 3-7 9-11 16-12-8-10-11-22-8-34C12 60 4 66 2 74z" fill="#1b1830" ${st(3)}/>
    <path d="M22 80q30-14 64-8" fill="none" ${st(3.6)}/><path d="M36 58q20-8 38 0" fill="none" stroke="#ffe08a" stroke-width="5" stroke-linecap="round"/><path d="M58 74q4 6 2 14M70 73q4 6 2 13" fill="none" stroke="#e5384a" stroke-width="4" stroke-linecap="round"/>
    <circle cx="98" cy="58" r="13" fill="#4fb3ff" ${st(3.4)}/><circle cx="97" cy="60" r="7.4" fill="#fff" ${st(2.4)}/><circle cx="94" cy="61" r="3.8" fill="${INK}"/><path d="M85 57q12-9 26 0l-2-8q-11-6-22 0z" fill="#2a2642" ${st(3)}/>
    <path d="M66 32q0-34 34-32 32 2 32 36z" fill="#e8e2d2" ${st()}/><path d="M67 27q32 8 65 4v8q-34 4-66-2z" fill="#e5384a" ${st(3)}/>
    <ellipse cx="98" cy="38" rx="50" ry="9" fill="#e8e2d2" ${st()} transform="rotate(3 98 38)"/><path d="M84 8q14-6 28 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,

  // Keiserpingvinen: med kappe, krone og et septer med fisk
  penguin: () => `${shadow(104, 80)}
    <path d="M62 80C26 112 16 150 18 184h170c2-34-10-72-46-104z" fill="#c72f4b" ${st()}/><path d="M36 184c0-28 8-56 26-80M168 184c0-28-8-56-24-80" fill="none" stroke="#8f1d35" stroke-width="4" stroke-linecap="round"/>
    <path d="M16 174h174v14H16z" fill="#fff" ${st()}/><path d="M28 181h.1M48 181h.1M160 181h.1M178 181h.1" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M68 188q4-14 20-14 12 2 14 14zM104 188q4-14 20-14 12 2 14 14z" fill="#ff9f1c" ${st(4)}/>
    <path d="M56 116c0-40 18-62 46-62s50 22 50 62-14 62-48 62-48-22-48-62z" fill="#2b2d42" ${st()}/>
    <path d="M64 124c0-28 10-42 30-42s36 16 36 44-10 46-34 46-32-20-32-48z" fill="#fff"/>
    <path d="M62 96q8 14 22 8l-4-22zM136 96q-6 14-18 8l4-22z" fill="#ffc83d"/>
    <path d="M56 80q44 24 96 0l6 14q-52 28-108 0z" fill="#fff" ${st()}/><path d="M66 90h.1M84 96h.1M104 98h.1M124 96h.1M142 90h.1" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="104" cy="98" r="7" fill="#ffd23f" ${st(3)}/>
    <circle cx="100" cy="50" r="34" fill="#2b2d42" ${st()}/><path d="M74 54q6-18 26-16 22 0 24 18-8 18-26 18-18-2-24-20z" fill="#fff"/>
    <path d="M80 52L42 58l34 14q12-2 14-12z" fill="#ff9f1c" ${st()}/><path d="M48 61l32 2" ${st(3)}/>
    ${eye(86, 44, 7.4)}${eye(110, 44, 7.4)}${brow('M72 32l20 7M124 32l-20 7', 5.4)}
    <path d="M66 26L58-6l19 12L88-14l13 16 14-16 10 20 19-12-8 32q-34-12-70 0z" fill="#ffd23f" ${st()} transform="translate(0 6)"/><circle cx="101" cy="18" r="4.6" fill="#56c2ff" ${st(2.4)}/><circle cx="80" cy="21" r="3.6" fill="#ef4f5a" ${st(2.2)}/><circle cx="122" cy="21" r="3.6" fill="#ef4f5a" ${st(2.2)}/>
    <path d="M24 176V60" ${st(11)}/><path d="M24 176V60" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>
    <path d="M8 44q16-18 34 0-18 18-34 0zM40 44l12-11v22z" fill="#6fb8e8" ${st(3.6)}/><circle cx="17" cy="42" r="2.4" fill="${INK}"/>
    <path d="M60 104c-22 0-36 12-44 28 8 8 18 8 26 2 10-6 18-8 24-8z" fill="#2b2d42" ${st()}/><path d="M148 108c18 6 26 24 24 44-12 2-22-6-26-20z" fill="#2b2d42" ${st()}/>`,

  // Overblobb Glorp: slimkongen som tok Pluto
  glorp: () => `<ellipse cx="100" cy="186" rx="70" ry="9" fill="#7ffcff" opacity=".4"/>
    <path d="M60 160l-12 26h104l-12-26z" fill="#b5fffd" opacity=".4"/>
    ${tube('M60 84Q52 50 50 40', 9, '#62c94f')}${tube('M100 74V26', 10, '#62c94f')}${tube('M140 84q10-34 10-44', 9, '#62c94f')}
    <path d="M40 138c-10-54 20-86 60-86s70 32 60 86z" fill="#7be05c" ${st()}/><path d="M58 92q10-22 30-26" fill="none" stroke="#c4ff9f" stroke-width="7" stroke-linecap="round"/>
    <circle cx="140" cy="84" r="6" fill="#a7f084"/><circle cx="128" cy="70" r="3.6" fill="#a7f084"/><circle cx="60" cy="118" r="4.6" fill="#a7f084"/>
    <path d="M58 98q42 14 84-2-4 36-44 36-34 0-40-34z" fill="#2a1240" ${st()}/><path d="M64 101l7 11 8-8 8 10 9-9 9 9 9-10 8 8 8-12M72 126l8-9 8 11 9-10 9 10 8-11 8 9" fill="#fff" ${st(2.4)}/><path d="M84 130q14-10 28 0-14 5-28 0z" fill="#ff5d8f"/>
    ${eye(48, 34, 16)}${eye(100, 20, 19)}${eye(152, 34, 16)}
    <path d="M30 26q16-14 36-4l-1 9q-17-7-34 3zM79 10q20-16 42-2l-2 9q-19-9-38 2zM134 28q16-14 36-2l-1 8q-18-7-34 3z" fill="#4fae3c" ${st(3.4)}/>
    <path d="M12 146c0-14 40-24 88-24s88 10 88 24-40 26-88 26-88-12-88-26z" fill="#b8c2d3" ${st()}/><path d="M14 148q84 30 172 0" fill="none" stroke="#ff5dd6" stroke-width="8"/>
    <path d="M46 126q-2 18 6 18t6-12q4 22 12 14 4-6 2-16zM126 128q0 16 7 15t6-12q4 14 10 10 4-6 1-15z" fill="#7be05c" ${st(3.4)}/>
    ${[30, 58, 100, 142, 170].map((x, i) => `<circle cx="${x}" cy="${[152, 160, 163, 160, 152][i]}" r="5" fill="${i % 2 ? '#7ffcff' : '#fff59a'}" ${st(2.4)}/>`).join('')}
    <path d="M20 132L-2 120l-2 14 20 10z" fill="#6f7a8e" ${st()}/><circle cx="-2" cy="127" r="6" fill="#ff5dd6" ${st(3)}/>`,

  // Keiser Zorgon på den svevende tronen
  zorgon: () => `<ellipse cx="100" cy="188" rx="68" ry="8" fill="#ff5dd6" opacity=".4"/>
    <path d="M58 168l-10 18h104l-10-18z" fill="#ffb8f0" opacity=".5"/>
    <path d="M36 164V62L22 30l28 16 14-34 36 18L136 12l14 34 28-16-14 32v102z" fill="#3b1f63" ${st()}/><path d="M48 160V66l-8-20M152 160V66l8-20M66 32l34 12 34-12" fill="none" stroke="#ffd23f" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M52 122L24 62c34 4 60 20 76 46 16-26 42-42 76-46l-28 60z" fill="#d6294f" ${st()}/><path d="M36 70q30 8 52 34M164 70q-30 8-52 34" fill="none" stroke="#8f1433" stroke-width="4" stroke-linecap="round"/>
    <path d="M62 116h76l10 50H52z" fill="#2a1846" ${st()}/><path d="M74 118l-6 46M126 118l6 46" ${st(3)}/><path d="M84 124h32l-20 24h22l-3 10H80l21-24H82z" fill="#ffd23f" ${st(3)}/>
    <path d="M76 36Q66 14 54 8M124 36q10-22 22-28" fill="none" ${st(5)}/><circle cx="52" cy="6" r="7" fill="#ff5dd6" ${st(3.4)}/><circle cx="148" cy="6" r="7" fill="#ff5dd6" ${st(3.4)}/>
    <path d="M100 24c38 0 54 22 50 46-4 22-26 44-50 44S54 92 50 70c-4-24 12-46 50-46z" fill="#b38cff" ${st()}/><path d="M66 42q12-10 28-10" fill="none" stroke="#dcc8ff" stroke-width="6" stroke-linecap="round"/>
    <path d="M60 60c16-4 28 4 34 20-16 8-32 0-34-20zM140 60c-16-4-28 4-34 20 16 8 32 0 34-20z" fill="#1b0f33" ${st(3)}/><path d="M68 66q10 0 17 10-11 2-17-10zM132 66q-10 0-17 10 11 2 17-10z" fill="#ff3d5e"/><circle cx="74" cy="69" r="2.4" fill="#fff"/><circle cx="126" cy="69" r="2.4" fill="#fff"/>
    ${brow('M54 52l36 14M146 52l-36 14', 6)}
    <path d="M84 96q16-10 32 0-6 9-16 9t-16-9z" fill="#3b1150" ${st(3)}/><path d="M88 96l4 5 4-6 4 6 4-6 4 6 4-5" fill="#fff" ${st(1.8)}/>
    <path d="M64 32L56-4l20 14 10-20 14 16 14-16 10 20 20-14-8 36q-36-14-72 0z" fill="#ffd23f" ${st()} transform="translate(0 8)"/><circle cx="100" cy="22" r="5.4" fill="#ff3d5e" ${st(2.6)}/><circle cx="78" cy="26" r="3.8" fill="#56e0ff" ${st(2.2)}/><circle cx="122" cy="26" r="3.8" fill="#56e0ff" ${st(2.2)}/>
    <path d="M22 168c0-10 34-16 78-16s78 6 78 16-34 18-78 18-78-8-78-18z" fill="#6f7a8e" ${st()}/><path d="M26 170q74 22 148 0" fill="none" stroke="#7ffcff" stroke-width="5"/>
    ${tube('M58 124q-20 4-30 14', 9, '#b38cff')}${tube('M142 124q20 4 30 14', 9, '#b38cff')}
    <circle cx="20" cy="134" r="17" fill="#ff5dd6" opacity=".4"/><circle cx="20" cy="134" r="11" fill="#ff9df0" ${st(3.4)}/><circle cx="16" cy="130" r="3.4" fill="#fff"/>
    <circle cx="180" cy="134" r="17" fill="#ff5dd6" opacity=".4"/><circle cx="180" cy="134" r="11" fill="#ff9df0" ${st(3.4)}/><circle cx="176" cy="130" r="3.4" fill="#fff"/>`,
};
export const BOSS_ART_IDS = Object.keys(BOSS);
// Ruta er litt større enn 200 × 200, så kroner og antenner får plass over hodet
export const bossArt = (id, cls = 'boss-art') => wrap(BOSS[id] ? BOSS[id]() : '', '-10 -18 220 220', cls);

// Det sjefene kaster (må trykkes bort): én tegning per sjef, og vanlige granater for andre fiender
const TH = {
  egg: () => `<ellipse cx="50" cy="54" rx="30" ry="37" fill="#fff8e6" ${st(6)}/><path d="M34 40q6-14 16-16" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="62" r="5" fill="#e5cf9f"/><circle cx="42" cy="70" r="4" fill="#e5cf9f"/><circle cx="58" cy="42" r="3.4" fill="#e5cf9f"/>`,
  burger: () => `<path d="M14 46q0-30 36-30t36 30z" fill="#f6a945" ${st(6)}/><path d="M12 50q8-7 15 0t15 0 15 0 15 0 15 0" fill="none" stroke="#5fbf3c" stroke-width="9" stroke-linecap="round"/><rect x="14" y="54" width="72" height="12" rx="6" fill="#8a4b2a" ${st(5)}/><path d="M16 68h68q2 18-14 18H30Q14 86 16 68z" fill="#f6a945" ${st(6)}/><path d="M34 30l3 2M50 25l3 2M64 32l3 2" stroke="#fff6dd" stroke-width="5" stroke-linecap="round"/>`,
  snow: () => `<circle cx="50" cy="52" r="34" fill="#f4fbff" ${st(6)}/><path d="M32 40q8-14 22-14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M42 74q18 6 30-10" fill="none" stroke="#b9dcf0" stroke-width="7" stroke-linecap="round"/><circle cx="58" cy="50" r="4" fill="#b9dcf0"/>`,
  pineapple: () => `<path d="M50 34Q34 26 30 8q14 2 20 14Q52 8 62 2q6 12 0 22 10-10 18-8-4 14-22 20z" fill="#4fae3c" ${st(5)}/><ellipse cx="50" cy="62" rx="26" ry="32" fill="#ffc22e" ${st(6)}/><path d="M32 46l36 32M28 60l26 26M46 36l28 26M68 46L32 78M72 60L46 86M54 36L28 62" stroke="#c98a12" stroke-width="4" stroke-linecap="round"/>`,
  fish: () => `<path d="M8 52q24-34 58-8l24-20v56L66 60Q32 86 8 52z" fill="#6fb8e8" ${st(6)}/><circle cx="28" cy="48" r="5" fill="${INK}"/><path d="M42 40q8 12 0 26" fill="none" ${st(4.4)}/><path d="M50 56h12M54 48h10" stroke="#d6eeff" stroke-width="5" stroke-linecap="round"/>`,
  slime: () => `<path d="M50 12c18 18 34 32 32 52-2 18-16 28-32 28S20 82 18 64c-2-20 14-34 32-52z" fill="#7be05c" ${st(6)}/><path d="M32 58q2-12 12-20" fill="none" stroke="#d6ffb8" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="68" r="6" fill="#4fae3c"/><circle cx="46" cy="76" r="4" fill="#4fae3c"/>`,
  plasma: () => `<circle cx="50" cy="50" r="42" fill="#ff5dd6" opacity=".35"/><circle cx="50" cy="50" r="29" fill="#ff9df0" ${st(6)}/><circle cx="42" cy="40" r="9" fill="#fff"/><path d="M34 62q16 12 32 0" fill="none" stroke="#c72fa8" stroke-width="6" stroke-linecap="round"/>`,
  grenade: () => `<rect x="42" y="8" width="16" height="16" rx="3" fill="#9aa3b5" ${st(5)}/><path d="M56 14h20l6 16" fill="none" ${st(6)}/><ellipse cx="50" cy="60" rx="29" ry="34" fill="#4f7d3a" ${st(6)}/><path d="M24 50h52M22 66h56M42 28v64M60 28v64" stroke="#33582a" stroke-width="4.4"/><path d="M34 42q4-8 10-10" fill="none" stroke="#a3d58a" stroke-width="6" stroke-linecap="round"/>`,
};
export const throwArt = (kind) => wrap((TH[kind] || TH.grenade)(), '0 0 100 100', 'throw-art');
export const THROW_IDS = Object.keys(TH);
