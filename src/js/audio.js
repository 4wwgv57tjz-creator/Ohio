// Små lydeffekter laget med Web Audio (ingen lydfiler)
let ctx = null;
let enabled = true;
let master = null;

let meter = null;
let comp = null; // felles kompressor, så musikk og lydeffekter ikke sprekker sammen

export function setSound(on) { enabled = on; }
// Lydkjeden: alle lyder → master (volum) → høyttaleren
function build(c) {
  ctx = c;
  noiseBuf = null;
  meter = null;
  master = ctx.createGain();
  master.gain.value = 0.48;
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.knee.value = 10;
  comp.ratio.value = 5;
  comp.attack.value = 0.003;
  comp.release.value = 0.15;
  master.connect(comp).connect(ctx.destination);
}
export function unlockAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    build(new AC());
  } catch { ctx = null; }
}
// For utviklermodus og tester: status for lyden, et nivåmål, og lyd inn i en annen lydkontekst (offline-måling)
export const audioState = () => (ctx ? ctx.state : 'none');
export function audioLevel() {
  if (!ctx) return 0;
  if (!meter) { meter = ctx.createAnalyser(); meter.fftSize = 1024; master.connect(meter); }
  const a = new Float32Array(meter.fftSize);
  meter.getFloatTimeDomainData(a);
  let peak = 0;
  for (const x of a) peak = Math.max(peak, Math.abs(x));
  return peak;
}
export function useAudioContext(c) { build(c); }
// Der musikken kobles inn (null før lyden er låst opp av et trykk)
export const audioGraph = () => (ctx ? { ctx, out: comp } : null);
// Lyden stopper helt når spillet er i bakgrunnen
export function pauseAudio(yes) { if (!ctx) return; try { (yes ? ctx.suspend() : ctx.resume()).catch(() => {}); } catch { /* ikke støttet */ } }

function tone(freq, dur, { type = 'square', vol = 0.3, slide = 0, delay = 0, attack = 0.005 } = {}) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
let noiseBuf = null;
function noise(dur, { vol = 0.4, freq = 900, delay = 0 } = {}) {
  if (!ctx || !enabled) return;
  ensureNoise();
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(freq, t0);
  f.frequency.exponentialRampToValueAtTime(80, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

function ensureNoise() {
  if (noiseBuf) return;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function burst(dur, { vol = 0.8, freq = 3000, q = 0.8, delay = 0 } = {}) {
  if (!ctx || !enabled) return;
  ensureNoise();
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0, Math.random() * 0.25);
  src.stop(t0 + dur + 0.02);
}
// Et skudd: knall (støy i diskanten) + kropp (tone med overtoner som faller) + hale for store våpen
function shot(o = {}) {
  const d = o.delay || 0;
  burst(o.crackDur ?? 0.05, { vol: o.crackVol ?? 0.9, freq: o.crack ?? 3500, q: o.q ?? 0.8, delay: d });
  if (o.body) tone(o.body, o.bodyDur ?? 0.12, { type: o.bodyType || 'square', vol: o.bodyVol ?? 0.18, slide: (o.bodyTo ?? o.body * 0.3) - o.body, delay: d, attack: 0.002 });
  if (o.tail) burst(o.tail, { vol: o.tailVol ?? 0.5, freq: o.tailFreq ?? 1200, q: 0.6, delay: d + 0.015 });
}
// Båndpass-filtrert støy som sveiper fra én frekvens til en annen (sus, vind og «whoosh»)
function sweep(dur, { vol = 0.25, from = 400, to = 3000, delay = 0, q = 1.2 } = {}) {
  if (!ctx || !enabled) return;
  ensureNoise();
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t0);
  f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}
const sparkle = (n = 6, delay = 0) => { for (let i = 0; i < n; i++) tone(1800 + Math.random() * 1600, 0.07, { type: 'triangle', vol: 0.06, delay: delay + i * 0.05 }); };

export const sfx = {
  // ----- oppdrag og trofeer -----
  goalReady() { [659, 880].forEach((f, i) => tone(f, 0.11, { type: 'triangle', vol: 0.2, delay: i * 0.09 })); tone(1319, 0.2, { type: 'triangle', vol: 0.14, delay: 0.19 }); },
  goalClaim() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.1, { type: 'square', vol: 0.09, delay: i * 0.055 })); sparkle(7, 0.2); },
  trophy() {
    [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.34]].forEach(([f, d]) => { tone(f, d > 0.3 ? 0.5 : 0.12, { type: 'square', vol: 0.1, delay: d }); tone(f * 1.5, d > 0.3 ? 0.5 : 0.12, { type: 'triangle', vol: 0.1, delay: d }); });
    burst(0.35, { vol: 0.12, freq: 7000, delay: 0.34 });
    sparkle(9, 0.42);
  },

  // ----- grensesnitt -----
  pop() { tone(420, 0.09, { type: 'sine', vol: 0.16, slide: 520 }); },
  swish() { sweep(0.18, { vol: 0.16, from: 900, to: 3800 }); },
  tab() { tone(740, 0.035, { type: 'triangle', vol: 0.12 }); tone(1110, 0.05, { type: 'triangle', vol: 0.1, delay: 0.035 }); },
  whoosh() { sweep(0.45, { vol: 0.18, from: 2500, to: 300 }); },
  equip() {
    noise(0.04, { vol: 0.2, freq: 4000 });
    tone(523, 0.07, { type: 'square', vol: 0.1, delay: 0.02 });
    tone(784, 0.08, { type: 'square', vol: 0.1, delay: 0.08 });
    [1568, 2093, 2637].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.07, delay: 0.16 + i * 0.05 }));
  },
  // ----- kasser -----
  crateShake() { [0, 0.12, 0.24].forEach((d) => noise(0.07, { vol: 0.22, freq: 700, delay: d })); tone(110, 0.12, { type: 'sine', vol: 0.25, slide: -30 }); },
  crateOpen() { sweep(0.35, { vol: 0.22, from: 300, to: 3500 }); tone(160, 0.25, { type: 'sine', vol: 0.3, slide: -90, delay: 0.25 }); noise(0.2, { vol: 0.25, freq: 2500, delay: 0.25 }); },
  // avsløring – større lyd jo sjeldnere skinnet er (0 = vanlig … 4 = mytisk)
  reveal(rank = 0) {
    if (rank <= 0) { tone(880, 0.12, { type: 'triangle', vol: 0.16 }); tone(1320, 0.16, { type: 'triangle', vol: 0.12, delay: 0.08 }); return; }
    if (rank === 1) { [988, 1319, 1760].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.15, delay: i * 0.07 })); sparkle(4, 0.2); return; }
    if (rank === 2) { [659, 831, 988, 1319].forEach((f, i) => tone(f, 0.14, { type: 'square', vol: 0.11, delay: i * 0.08 })); tone(1319, 0.4, { type: 'triangle', vol: 0.12, delay: 0.32 }); sparkle(6, 0.3); return; }
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.5 : 0.13, { type: 'square', vol: 0.13, delay: i * 0.1 }));
    [262, 330, 392].forEach((f) => tone(f, 0.6, { type: 'triangle', vol: 0.12, delay: 0.3 }));
    sparkle(10, 0.35);
    if (rank >= 4) { [1047, 1319, 1568, 2093].forEach((f) => tone(f, 0.7, { type: 'triangle', vol: 0.08, delay: 0.75 })); sparkle(10, 0.8); }
  },
  // ----- basen -----
  // generalen «prater» når den sier noe (Drip mørkt og kult, Buckeye midt på, Zorgon romvesen-vibrato)
  talk(gen = 'drip') {
    const [lo, hi, type] = gen === 'drip' ? [170, 300, 'square'] : gen === 'zorgon' ? [380, 760, 'sine'] : [300, 520, 'triangle'];
    for (let i = 0; i < 5; i++) tone(lo + Math.random() * (hi - lo), 0.05, { type, vol: 0.06, delay: i * 0.075, slide: gen === 'zorgon' ? 120 : 0 });
  },
  citizen(kind) {
    switch (kind) {
      case 'goose': tone(330, 0.14, { type: 'sawtooth', vol: 0.13, slide: -80 }); tone(310, 0.16, { type: 'sawtooth', vol: 0.13, slide: -90, delay: 0.18 }); break;
      case 'robot': [880, 660, 990, 740].forEach((f, i) => tone(f, 0.06, { type: 'square', vol: 0.09, delay: i * 0.07 })); break;
      case 'alien': tone(500, 0.25, { type: 'sine', vol: 0.14, slide: 400 }); tone(900, 0.25, { type: 'sine', vol: 0.12, slide: -500, delay: 0.22 }); break;
      case 'kid': [1200, 1450, 1300, 1550].forEach((f, i) => tone(f, 0.05, { type: 'triangle', vol: 0.11, delay: i * 0.06 })); break;
      case 'granny': tone(392, 0.2, { type: 'sine', vol: 0.14, slide: 80 }); tone(330, 0.25, { type: 'sine', vol: 0.12, delay: 0.2 }); break;
      case 'farmer': tone(1100, 0.12, { type: 'sine', vol: 0.12, slide: 400 }); tone(1500, 0.18, { type: 'sine', vol: 0.12, slide: -300, delay: 0.14 }); break;
      case 'chef': tone(1480, 0.25, { type: 'square', vol: 0.06 }); tone(2220, 0.25, { type: 'triangle', vol: 0.06 }); noise(0.05, { vol: 0.2, freq: 5000 }); break;
      case 'soldier': [392, 523, 659].forEach((f, i) => tone(f, i === 2 ? 0.22 : 0.09, { type: 'square', vol: 0.11, delay: i * 0.1 })); break;
      case 'mayor': tone(196, 0.12, { type: 'sawtooth', vol: 0.08, slide: 40 }); tone(220, 0.16, { type: 'sawtooth', vol: 0.08, delay: 0.14 }); break;
      case 'scientist': for (let i = 0; i < 6; i++) tone(500 + Math.random() * 500, 0.05, { type: 'sine', vol: 0.09, slide: 300, delay: i * 0.06 }); break;
      default: tone(660, 0.08, { type: 'triangle', vol: 0.12 });
    }
  },
  // hver bygning i byen har sin egen lyd når man trykker på den
  building(id) {
    switch (id) {
      case 'corn': [0, 0.06, 0.11].forEach((d, i) => burst(0.07, { vol: 0.5, freq: 3200 + i * 900, q: 1.6, delay: d })); tone(740, 0.1, { type: 'triangle', vol: 0.1, slide: 260, delay: 0.1 }); break;
      case 'cow': tone(210, 0.75, { type: 'sawtooth', vol: 0.12, slide: -55, attack: 0.09 }); tone(422, 0.7, { type: 'triangle', vol: 0.13, slide: -110, attack: 0.09 }); tone(640, 0.5, { type: 'sine', vol: 0.07, slide: -160, attack: 0.1, delay: 0.04 }); break;
      case 'gas': [0, 0.2].forEach((d) => { tone(1245, 0.24, { type: 'triangle', vol: 0.16, delay: d }); tone(2490, 0.16, { type: 'sine', vol: 0.06, delay: d }); }); break;
      case 'factory': [0, 0.17].forEach((d) => { burst(0.05, { vol: 0.8, freq: 2300, q: 3, delay: d }); tone(560, 0.12, { type: 'square', vol: 0.08, slide: -140, delay: d }); }); sweep(0.35, { vol: 0.16, from: 3800, to: 1200, delay: 0.34 }); break;
      case 'oil': tone(330, 0.3, { type: 'sawtooth', vol: 0.08, slide: 210, attack: 0.05 }); tone(520, 0.3, { type: 'sawtooth', vol: 0.08, slide: -210, attack: 0.05, delay: 0.32 }); tone(240, 0.16, { type: 'sine', vol: 0.2, slide: 320, delay: 0.6 }); break;
      case 'burger': sweep(0.5, { vol: 0.3, from: 6000, to: 4200, q: 0.7 }); tone(988, 0.09, { type: 'square', vol: 0.1, delay: 0.34 }); tone(1319, 0.14, { type: 'square', vol: 0.1, delay: 0.43 }); break;
      case 'bank': burst(0.04, { vol: 0.6, freq: 4200, q: 2 }); tone(1568, 0.09, { type: 'square', vol: 0.1, delay: 0.05 }); tone(2093, 0.36, { type: 'triangle', vol: 0.15, delay: 0.12 }); tone(2637, 0.3, { type: 'triangle', vol: 0.08, delay: 0.12 }); break;
      case 'coffee': sweep(0.42, { vol: 0.42, from: 700, to: 2600, q: 5 }); tone(520, 0.16, { type: 'sine', vol: 0.14, slide: 180, delay: 0.42 }); tone(440, 0.24, { type: 'sine', vol: 0.14, slide: -90, delay: 0.56 }); break;
      case 'goldmine': [0, 0.2, 0.4].forEach((d, i) => { burst(0.03, { vol: 0.8, freq: 5200, q: 4, delay: d }); tone(2200 + i * 330, 0.13, { type: 'triangle', vol: 0.12, delay: d }); }); break;
      case 'tech': [784, 1175, 988, 1568].forEach((f, i) => tone(f, 0.07, { type: 'sine', vol: 0.16, delay: i * 0.075 })); break;
      case 'rocketbase': sweep(0.7, { vol: 0.5, from: 300, to: 2400, q: 0.8 }); tone(300, 0.65, { type: 'triangle', vol: 0.14, slide: 900 }); break;
      case 'mooncheese': tone(900, 0.13, { type: 'sine', vol: 0.18, slide: 700 }); tone(1500, 0.13, { type: 'sine', vol: 0.16, slide: -500, delay: 0.14 }); tone(1100, 0.16, { type: 'sine', vol: 0.16, slide: 600, delay: 0.28 }); break;
      case 'asteroid': [1760, 2217, 2637, 3520].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.1, delay: i * 0.06 })); burst(0.05, { vol: 0.5, freq: 2600, q: 2 }); break;
      case 'antimatter': tone(440, 0.6, { type: 'sawtooth', vol: 0.06, slide: 440, attack: 0.1 }); tone(446, 0.6, { type: 'sawtooth', vol: 0.06, slide: 452, attack: 0.1 }); tone(1760, 0.3, { type: 'sine', vol: 0.1, delay: 0.4 }); break;
      case 'dyson': [523, 784, 1047, 1568].forEach((f, i) => tone(f, 0.7, { type: 'triangle', vol: 0.09, attack: 0.08, delay: i * 0.05 })); sparkle(6, 0.25); break;
      default: tone(660, 0.1, { type: 'triangle', vol: 0.15 });
    }
  },
  build() { [0, 0.13, 0.26].forEach((d, i) => { burst(0.045, { vol: 0.75, freq: 2400 + i * 300, q: 2.5, delay: d }); tone(620 + i * 90, 0.06, { type: 'square', vol: 0.09, slide: -160, delay: d }); }); sweep(0.25, { vol: 0.2, from: 500, to: 2600, delay: 0.36 }); tone(784, 0.1, { type: 'triangle', vol: 0.16, delay: 0.42 }); tone(1175, 0.22, { type: 'triangle', vol: 0.16, delay: 0.5 }); },
  // hold inne for å kjøpe: korte klikk som stiger i tone
  buyTick(n = 1) { const f = 620 * Math.pow(2, Math.min(n, 30) / 24); tone(f, 0.045, { type: 'square', vol: 0.1 }); tone(f * 1.5, 0.06, { type: 'triangle', vol: 0.11, delay: 0.02 }); },
  paper() { [0, 0.07, 0.16].forEach((d, i) => burst(0.06 + i * 0.02, { vol: 0.5, freq: 3000 + i * 900, q: 0.9, delay: d })); tone(880, 0.09, { type: 'triangle', vol: 0.1, delay: 0.24 }); },
  bubble(chain = 0, gold = false) {
    const k = Math.pow(1.122, Math.min(chain, 10));
    tone(988 * k, 0.05, { type: 'square', vol: 0.11 }); tone(1480 * k, 0.16, { type: 'triangle', vol: 0.17, delay: 0.045 });
    if (gold) { [1, 1.26, 1.5, 2].forEach((m, i) => tone(1047 * m, 0.16, { type: 'triangle', vol: 0.13, delay: 0.12 + i * 0.07 })); sparkle(8, 0.3); }
  },
  rankUp() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i === 4 ? 0.5 : 0.12, { type: 'square', vol: 0.11, delay: i * 0.09 })); [523, 659, 784].forEach((f) => tone(f, 0.5, { type: 'triangle', vol: 0.1, delay: 0.38 })); sparkle(8, 0.45); },
  good() { [523, 659, 784].forEach((f, i) => tone(f, 0.1, { type: 'square', vol: 0.12, delay: i * 0.09 })); tone(1047, 0.45, { type: 'square', vol: 0.12, delay: 0.27 }); tone(523, 0.45, { type: 'triangle', vol: 0.12, delay: 0.27 }); },
  bad() { tone(311, 0.3, { type: 'sawtooth', vol: 0.11, slide: -20 }); tone(294, 0.3, { type: 'sawtooth', vol: 0.11, slide: -20, delay: 0.32 }); tone(277, 0.6, { type: 'sawtooth', vol: 0.11, slide: -60, delay: 0.64 }); },
  daily() { [784, 988, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.15, delay: i * 0.07 })); tone(1568, 0.5, { type: 'triangle', vol: 0.1, delay: 0.38 }); sparkle(6, 0.4); },
  drop() { tone(1400, 0.6, { type: 'sine', vol: 0.06, slide: -900 }); },
  powerup() { tone(300, 0.35, { type: 'sine', vol: 0.15, slide: 900 }); tone(1319, 0.2, { type: 'triangle', vol: 0.13, delay: 0.32 }); sparkle(4, 0.4); },
  expire() { [784, 659, 523].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.1, delay: i * 0.1 })); },
  // flagget plantes i et nytt område, og fyrverkeri over byen
  flag() { tone(260, 0.16, { type: 'triangle', vol: 0.3, slide: -150 }); burst(0.07, { vol: 0.8, freq: 1500, q: 0.7 }); [784, 1175].forEach((f, i) => tone(f, 0.14, { type: 'square', vol: 0.1, delay: 0.09 + i * 0.09 })); sweep(0.3, { vol: 0.16, from: 1200, to: 3600, delay: 0.1 }); },
  firework(i = 0) { tone(560 + (i % 3) * 90, 0.36, { type: 'sine', vol: 0.07, slide: 1500, attack: 0.05 }); burst(0.32, { vol: 0.75, freq: 1500, q: 0.5, delay: 0.37 }); for (let k = 0; k < 7; k++) burst(0.03, { vol: 0.32, freq: 4600 + Math.random() * 3400, q: 2, delay: 0.46 + Math.random() * 0.45 }); },
  // ----- påfunn i byen (happen.js) -----
  hap(kind, n = 0) {
    const up = Math.pow(1.0595, Math.min(n, 14));
    switch (kind) {
      case 'ufo': for (let i = 0; i < 7; i++) { tone(i % 2 ? 640 : 430, 0.17, { type: 'sine', vol: 0.15, slide: i % 2 ? -190 : 190, delay: i * 0.14 }); tone(i % 2 ? 1290 : 870, 0.17, { type: 'triangle', vol: 0.05, slide: i % 2 ? -380 : 380, delay: i * 0.14 }); } break;
      case 'zap': burst(0.05, { vol: 0.7, freq: 4200, q: 2 }); tone(1180, 0.13, { type: 'square', vol: 0.12, slide: -760 }); break;
      case 'crash': tone(980, 0.9, { type: 'sawtooth', vol: 0.11, slide: -820 }); tone(1460, 0.9, { type: 'triangle', vol: 0.1, slide: -1200 }); burst(0.5, { vol: 0.8, freq: 1300, q: 0.5, delay: 0.05 }); break;
      case 'thief': for (let i = 0; i < 6; i++) tone(820 + (i % 3) * 170, 0.045, { type: 'square', vol: 0.1, slide: 160, delay: i * 0.065 }); break;
      case 'ouch': burst(0.04, { vol: 0.8, freq: 1900, q: 1 }); tone((760 + n * 90), 0.15, { type: 'sawtooth', vol: 0.13, slide: -330 }); break;
      case 'honk': tone(330 * up, 0.12, { type: 'sawtooth', vol: 0.17, slide: -60 * up }); tone(662 * up, 0.12, { type: 'square', vol: 0.07, slide: -110 * up }); break;
      case 'fire': for (let i = 0; i < 9; i++) burst(0.03, { vol: 0.2 + Math.random() * 0.35, freq: 1500 + Math.random() * 3500, q: 2.5, delay: Math.random() * 0.7 }); sweep(0.8, { vol: 0.14, from: 500, to: 900, q: 0.7 }); break;
      case 'splash': sweep(0.24, { vol: 0.5, from: 3400, to: 700, q: 0.8 }); tone(520 * up, 0.12, { type: 'sine', vol: 0.18, slide: 420 }); break;
      case 'psss': sweep(0.38, { vol: 0.42, from: 6400, to: 3600, q: 1 }); tone(300, 0.07, { type: 'triangle', vol: 0.2, slide: -120 }); break;
      case 'raspberry': for (let i = 0; i < 16; i++) tone(250 - i * 7 + (i % 2) * 26, 0.06, { type: 'sawtooth', vol: 0.13, slide: -30, delay: 0.05 + i * 0.055 }); burst(0.08, { vol: 1, freq: 2600, q: 0.6 }); break;
      case 'thud': tone(170, 0.17, { type: 'triangle', vol: 0.36, slide: -100 }); burst(0.06, { vol: 0.7, freq: 850, q: 0.7 }); break;
      case 'moleUp': tone(360, 0.08, { type: 'sine', vol: 0.16, slide: 330 }); break;
      case 'bonk': burst(0.03, { vol: 0.9, freq: 2500, q: 1.4 }); tone(610 * up, 0.1, { type: 'triangle', vol: 0.28, slide: -260 }); tone(1240 * up, 0.17, { type: 'sine', vol: 0.13, delay: 0.04 }); break;
      case 'catch': tone(784 * up, 0.06, { type: 'square', vol: 0.09 }); tone(1175 * up, 0.13, { type: 'triangle', vol: 0.17, delay: 0.045 }); break;
      case 'win': [659, 784, 988, 1319].forEach((f, i) => tone(f, i === 3 ? 0.34 : 0.09, { type: 'square', vol: 0.1, delay: i * 0.075 })); tone(988, 0.34, { type: 'triangle', vol: 0.12, delay: 0.225 }); sparkle(6, 0.3); break;
      default: [[392, 0.17], [370, 0.17], [330, 0.42]].forEach(([f, d], i) => tone(f, d, { type: 'triangle', vol: 0.18, slide: i === 2 ? -90 : -14, delay: i * 0.19 }));
    }
  },
  page(n = 0) { burst(0.09, { vol: 0.34, freq: 2600 - n * 160, q: 0.6 }); tone(330 + n * 55, 0.09, { type: 'sine', vol: 0.2, slide: 210, delay: 0.05 }); }, // ei ny rute i tegneserien
  // ----- kjæledyrene (petui.js) -----
  pet(id) {
    const r = 0.95 + Math.random() * 0.1;
    switch (id) {
      case 'corndog': [0, 0.14].forEach((d) => { tone(520 * r, 0.085, { type: 'square', vol: 0.15, slide: -230, delay: d }); burst(0.05, { vol: 0.4, freq: 900, q: 0.9, delay: d }); }); break;
      case 'goose': [0, 0.13].forEach((d) => tone(640 * r, 0.1, { type: 'sawtooth', vol: 0.14, slide: -130, delay: d })); break;
      case 'eagle': tone(1480 * r, 0.3, { type: 'sawtooth', vol: 0.08, slide: -720 }); tone(1530 * r, 0.3, { type: 'square', vol: 0.05, slide: -740 }); break;
      case 'walrus': tone(170 * r, 0.32, { type: 'sawtooth', vol: 0.18, slide: -55 }); tone(340 * r, 0.22, { type: 'square', vol: 0.06, slide: -90 }); break;
      case 'toucan': [0, 0.09, 0.18].forEach((d, i) => tone((760 + i * 70) * r, 0.06, { type: 'square', vol: 0.12, slide: -270, delay: d })); break;
      case 'penguin': [0, 0.11].forEach((d) => tone(1240 * r, 0.085, { type: 'triangle', vol: 0.26, slide: 350, delay: d })); break;
      case 'glorp': tone(240 * r, 0.17, { type: 'sine', vol: 0.4, slide: 430 }); tone(300 * r, 0.15, { type: 'sine', vol: 0.34, slide: 520, delay: 0.14 }); break;
      case 'zorgon': tone(900 * r, 0.2, { type: 'square', vol: 0.08, slide: -620 }); tone(450 * r, 0.27, { type: 'sine', vol: 0.26, slide: 520, delay: 0.1 }); break;
      case 'jerv': tone(210 * r, 0.24, { type: 'sawtooth', vol: 0.17, slide: 95 }); burst(0.18, { vol: 0.3, freq: 520, q: 0.8 }); break;
      case 'raccoon': [0, 0.06, 0.12, 0.18].forEach((d, i) => tone((1100 + (i % 2) * 260) * r, 0.045, { type: 'square', vol: 0.09, slide: -150, delay: d })); break;
      case 'calf': tone(300 * r, 0.42, { type: 'sawtooth', vol: 0.13, slide: -75, attack: 0.05 }); tone(305 * r, 0.42, { type: 'triangle', vol: 0.16, slide: -75, attack: 0.05 }); break;
      default: tone(520 * r, 0.3, { type: 'sine', vol: 0.3, slide: 65, attack: 0.04 }); // kapybaraen: ett rolig pip
    }
  },
  munch() { [0, 0.075, 0.15].forEach((d) => burst(0.035, { vol: 0.62, freq: 1700 + Math.random() * 800, q: 1.1, delay: d })); },
  petUp() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.34 : 0.1, { type: 'square', vol: 0.11, delay: i * 0.08 })); sparkle(7, 0.3); },
  // ----- «Michigan angriper!» (raid.js) -----
  raid(kind, n = 0) {
    const r = 0.94 + Math.random() * 0.12;
    switch (kind) {
      case 'corn': tone(430 * r, 0.055, { type: 'triangle', vol: 0.15, slide: -190 }); burst(0.022, { vol: 0.32, freq: 2300 + n * 250, q: 1.4 }); break;
      case 'gold': tone(980 * r, 0.09, { type: 'square', vol: 0.09, slide: 420 }); burst(0.03, { vol: 0.4, freq: 3600, q: 1.6 }); break;
      case 'pea': tone(640 * r, 0.05, { type: 'triangle', vol: 0.1, slide: -240 }); break;
      case 'hit': burst(0.03, { vol: 0.3, freq: 850 * r, q: 1.1 }); break;
      case 'pop': tone(360 * r, 0.05, { type: 'triangle', vol: 0.13, slide: 420 }); burst(0.03, { vol: 0.34, freq: 1500 * r, q: 1 }); break;
      case 'kill': tone(300 * 1.09 ** n, 0.1, { type: 'square', vol: 0.09, slide: 260 }); burst(0.05, { vol: 0.42, freq: 1300, q: 0.9 }); break;
      case 'breach': burst(0.16, { vol: 1, freq: 620, q: 0.7 }); burst(0.07, { vol: 0.7, freq: 1900, q: 1.2, delay: 0.03 }); tone(150, 0.26, { type: 'square', vol: 0.18, slide: -80 }); tone(330, 0.24, { type: 'sawtooth', vol: 0.09, slide: -190, delay: 0.06 }); break;
      case 'wave': [196, 262].forEach((f, i) => { tone(f, i ? 0.5 : 0.17, { type: 'sawtooth', vol: 0.12, delay: i * 0.19, attack: 0.02 }); tone(f * 1.5, i ? 0.5 : 0.17, { type: 'triangle', vol: 0.08, delay: i * 0.19, attack: 0.02 }); }); break;
      case 'boss': [131, 131, 104].forEach((f, i) => { tone(f, i === 2 ? 0.8 : 0.2, { type: 'sawtooth', vol: 0.17, delay: i * 0.24, attack: 0.02 }); tone(f * 1.5, i === 2 ? 0.8 : 0.2, { type: 'square', vol: 0.06, delay: i * 0.24, attack: 0.02 }); }); noise(0.9, { vol: 0.5, freq: 420, delay: 0.5 }); break;
      case 'clear': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.1, delay: i * 0.075 })); break;
      case 'card': [392, 587, 784].forEach((f, i) => tone(f, 0.16, { type: 'triangle', vol: 0.2, delay: i * 0.06 })); sparkle(5, 0.14); break;
      case 'bolt': burst(0.06, { vol: 1, freq: 5200, q: 0.6 }); noise(0.7, { vol: 0.85, freq: 700, delay: 0.03 }); break;
      case 'mower': [0, 0.09, 0.18, 0.27, 0.36, 0.45, 0.54, 0.63, 0.72].forEach((d, i) => tone(72 + (i % 2) * 11, 0.1, { type: 'sawtooth', vol: 0.15, delay: d })); noise(0.9, { vol: 0.28, freq: 900 }); break;
      case 'alarm': [0, 0.42].forEach((d) => { tone(520, 0.21, { type: 'sawtooth', vol: 0.13, slide: 330, delay: d }); tone(850, 0.21, { type: 'sawtooth', vol: 0.13, slide: -330, delay: d + 0.21 }); }); break;
      default: [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.2, { type: 'sawtooth', vol: 0.12, slide: i === 3 ? -40 : 0, delay: i * 0.21, attack: 0.02 }));
    }
  },
  // ----- vriene i kampene (twists.js) -----
  tw(kind) {
    switch (kind) {
      case 'crack': [0, 0.03, 0.07].forEach((d, i) => { burst(0.04, { vol: 0.7, freq: 5200 + i * 1400, q: 3, delay: d }); tone(2350 + i * 620, 0.1, { type: 'triangle', vol: 0.12, slide: -420, delay: d }); }); break;
      case 'klang': tone(1240, 0.24, { type: 'square', vol: 0.08, slide: -40 }); tone(1863, 0.3, { type: 'triangle', vol: 0.15, slide: -60 }); tone(2790, 0.16, { type: 'sine', vol: 0.09 }); burst(0.03, { vol: 0.7, freq: 4200, q: 2 }); break;
      case 'monkey': [0, 0.13, 0.27, 0.36].forEach((d, i) => tone(i < 2 ? 520 : 860, i < 2 ? 0.1 : 0.08, { type: 'triangle', vol: 0.24, slide: i < 2 ? 240 : -260, delay: d })); break;
      case 'stone': burst(0.09, { vol: 0.95, freq: 780, q: 0.8 }); burst(0.05, { vol: 0.6, freq: 2100, q: 1.4, delay: 0.02 }); tone(190, 0.13, { type: 'square', vol: 0.12, slide: -90 }); break;
      default: sweep(0.7, { vol: 0.24, from: 3200, to: 500, q: 1.4 }); tone(1500, 0.7, { type: 'sine', vol: 0.06, slide: -1100 });
    }
  },
  // ----- kamp -----
  hit() { noise(0.08, { vol: 0.3, freq: 1800 }); tone(180, 0.1, { type: 'sine', vol: 0.25, slide: -80 }); },
  shield() { tone(523, 0.3, { type: 'triangle', vol: 0.15, slide: 260 }); tone(784, 0.35, { type: 'triangle', vol: 0.12, slide: 390, delay: 0.04 }); sparkle(4, 0.12); },
  shieldUp() { sweep(0.3, { vol: 0.14, from: 500, to: 3000 }); tone(440, 0.3, { type: 'sine', vol: 0.12, slide: 440 }); },
  alarm() { [0, 0.22].forEach((d) => { tone(700, 0.11, { type: 'square', vol: 0.11, slide: 250, delay: d }); tone(950, 0.11, { type: 'square', vol: 0.11, slide: -250, delay: d + 0.11 }); }); },
  laser() { tone(2200, 0.7, { type: 'sawtooth', vol: 0.08, slide: -1900 }); tone(1100, 0.7, { type: 'square', vol: 0.05, slide: -900 }); },
  nuts() { for (let i = 0; i < 8; i++) { tone(300 + Math.random() * 400, 0.04, { type: 'square', vol: 0.09, delay: i * 0.05 }); noise(0.03, { vol: 0.15, freq: 2000, delay: i * 0.05 }); } },
  bribe() { noise(0.05, { vol: 0.2, freq: 3000 }); tone(1568, 0.1, { type: 'square', vol: 0.1, delay: 0.05 }); tone(2093, 0.3, { type: 'triangle', vol: 0.12, delay: 0.12 }); },
  toss() { sweep(0.35, { vol: 0.3, from: 500, to: 2600 }); tone(420, 0.3, { type: 'triangle', vol: 0.12, slide: 520 }); },
  whistle() { tone(1900, 0.42, { type: 'sine', vol: 0.12, slide: -1200 }); tone(1420, 0.42, { type: 'triangle', vol: 0.05, slide: -900, delay: 0.05 }); },
  // sjefen skytes ut i verdensrommet og blir til en stjerne
  launch() { sweep(0.8, { vol: 0.5, from: 400, to: 4200 }); tone(320, 0.85, { type: 'triangle', vol: 0.2, slide: 1500 }); burst(0.12, { vol: 0.9, freq: 900, q: 0.6 }); },
  // sjefenes brøl. lost = lyden når de taper (samme stemme, men synkende)
  roar(id, lost = false) {
    const k = lost ? 0.8 : 1, bend = lost ? -1.6 : 1;
    switch (id) {
      case 'goose': [0, 0.24, 0.5].forEach((d, i) => { const f = (330 - i * 14) * k, dur = i === 2 ? 0.5 : 0.17; tone(f, dur, { type: 'sawtooth', vol: 0.2, slide: -90 * Math.abs(bend), delay: d }); tone(f * 2.02, dur, { type: 'square', vol: 0.09, slide: -170, delay: d }); tone(f * 3.1, dur * 0.8, { type: 'sawtooth', vol: 0.05, slide: -200, delay: d }); }); break;
      case 'eagle': [0, 0.2].forEach((d) => { tone(2500 * k, 0.34, { type: 'sawtooth', vol: 0.09, slide: -1100, delay: d }); tone(2560 * k, 0.34, { type: 'square', vol: 0.05, slide: -1150, delay: d }); burst(0.28, { vol: 0.3, freq: 3200, q: 2.5, delay: d }); }); break;
      case 'walrus': [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach((d, i) => tone((150 + (i % 2) * 34) * k, 0.16, { type: 'sawtooth', vol: 0.2, slide: -30, delay: d })); tone(460 * k, 0.62, { type: 'square', vol: 0.07, slide: -180 }); burst(0.6, { vol: 0.35, freq: 620, q: 1 }); break;
      case 'toucan': [0, 0.13, 0.26, 0.46].forEach((d, i) => { tone((880 - (i % 2) * 190) * k, 0.1, { type: 'sawtooth', vol: 0.15, slide: -260, delay: d }); burst(0.07, { vol: 0.4, freq: 2400, q: 1.6, delay: d }); }); break;
      case 'penguin': [0, 0.14, 0.28, 0.42, 0.56].forEach((d, i) => { tone((420 + i * 46) * k, 0.13, { type: 'square', vol: 0.12, slide: 60 * bend, delay: d }); tone((840 + i * 90) * k, 0.12, { type: 'sawtooth', vol: 0.06, slide: -120, delay: d }); }); break;
      case 'glorp': for (let i = 0; i < 7; i++) tone((260 + Math.random() * 420) * k, 0.13, { type: 'sine', vol: 0.24, slide: 420 * bend, delay: i * 0.085 }); tone(190 * k, 0.7, { type: 'triangle', vol: 0.2, slide: 130 * bend }); break;
      default: for (let i = 0; i < 5; i++) { tone((300 - i * 18) * k, 0.12, { type: 'sawtooth', vol: 0.17, slide: -70, delay: i * 0.13 }); tone((604 - i * 34) * k, 0.12, { type: 'square', vol: 0.08, slide: -120, delay: i * 0.13 }); } tone(1240 * k, 0.75, { type: 'sine', vol: 0.05, slide: -500 }); // Keiser Zorgon ler
    }
  },
  // skytelyd for hver troppetype (og fiendens skudd). Laget for å høres også på små mobilhøyttalere:
  // knallet ligger i diskanten, og kroppen er en tone med overtoner i stedet for dyp bass.
  gun(unit) {
    switch (unit) {
      case 'militia': shot({ crack: 2600, crackVol: 1.0, crackDur: 0.06, body: 320, bodyTo: 90, bodyVol: 0.2, bodyDur: 0.1, tail: 0.18, tailVol: 0.45, tailFreq: 1300 }); break; // gammelt gevær
      case 'hunter': shot({ crack: 2200, crackVol: 1.3, crackDur: 0.09, q: 0.5, body: 240, bodyTo: 60, bodyType: 'sawtooth', bodyVol: 0.25, bodyDur: 0.16, tail: 0.3, tailVol: 0.7, tailFreq: 1600 }); break; // hagle
      case 'truck': for (let i = 0; i < 6; i++) shot({ delay: i * 0.065, crack: 3000, crackVol: 0.8, crackDur: 0.035, body: 520, bodyTo: 180, bodyVol: 0.12, bodyDur: 0.045 }); break; // maskingevær
      case 'soldier': for (let i = 0; i < 3; i++) shot({ delay: i * 0.09, crack: 4200, crackVol: 0.9, crackDur: 0.04, body: 700, bodyTo: 220, bodyVol: 0.13, bodyDur: 0.05, tail: 0.06, tailVol: 0.3, tailFreq: 2000 }); break; // automatgevær
      case 'tank': shot({ crack: 1600, crackVol: 1.3, crackDur: 0.1, q: 0.6, body: 300, bodyTo: 55, bodyType: 'sawtooth', bodyVol: 0.3, bodyDur: 0.36, tail: 0.42, tailVol: 0.7, tailFreq: 900 }); break; // kanon
      case 'heli': for (let i = 0; i < 12; i++) shot({ delay: i * 0.032, crack: 3600, crackVol: 0.6, crackDur: 0.022, body: 900, bodyTo: 500, bodyVol: 0.06, bodyDur: 0.02 }); break; // minigun
      case 'jet': sweep(0.3, { vol: 0.5, from: 700, to: 3800 }); shot({ delay: 0.26, crack: 1900, crackVol: 1.1, crackDur: 0.08, body: 260, bodyTo: 70, bodyType: 'sawtooth', bodyVol: 0.22, bodyDur: 0.25, tail: 0.3, tailVol: 0.6, tailFreq: 1300 }); break; // rakett
      case 'ship': shot({ crack: 1300, crackVol: 1.4, crackDur: 0.14, q: 0.5, body: 200, bodyTo: 40, bodyType: 'sawtooth', bodyVol: 0.32, bodyDur: 0.5, tail: 0.5, tailVol: 0.75, tailFreq: 750 }); burst(0.22, { vol: 0.3, freq: 1000, q: 0.6, delay: 0.22 }); break; // skipskanon med ekko
      case 'drone': tone(900, 0.08, { type: 'square', vol: 0.14, slide: 1500 }); tone(2400, 0.1, { type: 'sawtooth', vol: 0.12, slide: -1800, delay: 0.08 }); burst(0.03, { vol: 0.5, freq: 6000, delay: 0.08 }); break; // summende zap
      case 'carrier': sweep(0.55, { vol: 0.6, from: 400, to: 5000 }); tone(300, 0.5, { type: 'sawtooth', vol: 0.08, slide: 700 }); break; // flyene letter
      case 'mech': tone(160, 0.1, { type: 'square', vol: 0.25, slide: -90 }); burst(0.06, { vol: 0.8, freq: 800 }); shot({ delay: 0.12, crack: 1800, crackVol: 1.2, crackDur: 0.09, body: 300, bodyTo: 60, bodyType: 'sawtooth', bodyVol: 0.28, bodyDur: 0.3, tail: 0.32, tailVol: 0.65, tailFreq: 1000 }); break; // skritt og kanon
      case 'rocket': sweep(0.5, { vol: 0.55, from: 300, to: 3200 }); for (let i = 0; i < 5; i++) burst(0.02, { vol: 0.5, freq: 4000, delay: 0.05 + i * 0.08 }); shot({ delay: 0.5, crack: 1700, crackVol: 1.2, crackDur: 0.09, body: 280, bodyTo: 60, bodyType: 'sawtooth', bodyVol: 0.26, bodyDur: 0.3, tail: 0.4, tailVol: 0.8, tailFreq: 1100 }); break; // rakettbatteri
      case 'spacemarine': for (let i = 0; i < 2; i++) { tone(2200, 0.1, { type: 'square', vol: 0.16, slide: -1500, delay: i * 0.12 }); tone(3400, 0.08, { type: 'sine', vol: 0.1, slide: -2200, delay: i * 0.12 }); } break; // lasergevær
      case 'spacefighter': for (let i = 0; i < 3; i++) { tone(1600, 0.09, { type: 'sawtooth', vol: 0.16, slide: -1200, delay: i * 0.085 }); burst(0.02, { vol: 0.4, freq: 6000, delay: i * 0.085 }); } break; // blaster
      case 'laser': tone(600, 0.45, { type: 'sawtooth', vol: 0.12, slide: 60 }); tone(612, 0.45, { type: 'sawtooth', vol: 0.12, slide: 40 }); tone(1200, 0.45, { type: 'sine', vol: 0.1, slide: -300 }); burst(0.4, { vol: 0.25, freq: 3000, q: 2 }); break; // laserkanon
      case 'megamech': shot({ crack: 1400, crackVol: 1.5, crackDur: 0.15, q: 0.5, body: 260, bodyTo: 35, bodyType: 'sawtooth', bodyVol: 0.34, bodyDur: 0.6, tail: 0.55, tailVol: 0.8, tailFreq: 800 }); tone(1500, 0.25, { type: 'square', vol: 0.08, delay: 0.04 }); tone(2250, 0.25, { type: 'triangle', vol: 0.08, delay: 0.04 }); break; // megakanon
      case 'ohiostar': sweep(0.45, { vol: 0.5, from: 3800, to: 700 }); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.12, delay: 0.05 + i * 0.05 })); sparkle(6, 0.1); break; // kosmisk stråle
      case 'foe': shot({ crack: 1500, crackVol: 0.55, crackDur: 0.05, body: 260, bodyTo: 100, bodyVol: 0.1, bodyDur: 0.07 }); break; // fiendens skudd
      default: shot({});
    }
  },
  star(i = 1) { const k = Math.pow(1.26, i - 1); tone(880 * k, 0.18, { type: 'triangle', vol: 0.16 }); tone(1760 * k, 0.12, { type: 'triangle', vol: 0.06, delay: 0.03 }); },
  // ----- fra før -----
  // tonen stiger med kombotrinnet
  tap(tier = 0) { tone(620 + tier * 90 + Math.random() * 120, 0.07, { type: 'triangle', vol: 0.22, slide: 260 }); },
  crit(mega = false) {
    tone(mega ? 1568 : 1319, 0.08, { type: 'square', vol: 0.14 });
    tone(mega ? 2093 : 1760, 0.16, { type: 'square', vol: 0.13, delay: 0.06 });
    noise(mega ? 0.3 : 0.14, { vol: mega ? 0.35 : 0.2, freq: 3000 });
    if (mega) [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.12, delay: 0.14 + i * 0.07 }));
  },
  comboUp(tier = 1) { [0, 1, 2].forEach((i) => tone(523 * Math.pow(1.26, tier + i * 0.5), 0.09, { type: 'square', vol: 0.11, delay: i * 0.06 })); },
  event() { tone(880, 0.12, { type: 'triangle', vol: 0.2 }); tone(1175, 0.18, { type: 'triangle', vol: 0.2, delay: 0.14 }); tone(988, 0.24, { type: 'triangle', vol: 0.16, delay: 0.3 }); },
  buy() { tone(660, 0.08, { type: 'square', vol: 0.14 }); tone(990, 0.12, { type: 'square', vol: 0.14, delay: 0.07 }); },
  recruit() { tone(330, 0.07, { type: 'square', vol: 0.16 }); tone(495, 0.1, { type: 'square', vol: 0.16, delay: 0.06 }); },
  nope() { tone(180, 0.16, { type: 'sawtooth', vol: 0.12, slide: -60 }); },
  coin() { tone(988, 0.06, { type: 'square', vol: 0.12 }); tone(1319, 0.18, { type: 'square', vol: 0.12, delay: 0.06 }); },
  click() { tone(880, 0.04, { type: 'triangle', vol: 0.15 }); },
  warn() { tone(740, 0.1, { type: 'square', vol: 0.13 }); tone(554, 0.14, { type: 'square', vol: 0.13, delay: 0.13 }); },
  boom() { noise(0.45, { vol: 0.5, freq: 1400 }); tone(90, 0.3, { type: 'sine', vol: 0.4, slide: -50 }); },
  pew() { tone(1400, 0.12, { type: 'square', vol: 0.08, slide: -1100 }); },
  march() { noise(0.06, { vol: 0.25, freq: 500 }); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.5 : 0.14, { type: 'square', vol: 0.16, delay: i * 0.12 })); },
  defeat() { [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.22, { type: 'triangle', vol: 0.22, delay: i * 0.22 })); },
  fanfare() {
    const n = [523, 523, 523, 659, 784, 659, 784, 1047];
    const d = [0, 0.12, 0.24, 0.36, 0.6, 0.84, 0.96, 1.2];
    n.forEach((f, i) => tone(f, i === 7 ? 0.8 : 0.16, { type: 'square', vol: 0.15, delay: d[i] }));
    n.forEach((f, i) => tone(f / 2, i === 7 ? 0.8 : 0.16, { type: 'triangle', vol: 0.18, delay: d[i] }));
  },
  crate() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.16, delay: i * 0.06 })); },
  milestone() { [660, 880, 1100].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.12, delay: i * 0.08 })); },
};

export function buzz(ms = 10) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* ikke støttet */ }
}
