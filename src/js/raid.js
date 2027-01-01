// «Michigan angriper!»: spillskjermen. Reglene er i raidsim.js, tegningene i raidart.js og tekstene i raidtext.js.
// Denne filen tegner det som skjer på et lerret, tar imot fingeren og viser kortene og resultatet.
import { INK } from './art.js';
import { makeSprite } from './battlefx.js';
import { RAID_ART, raidCardArt } from './raidart.js';
import { CARD_TXT, FOE_TIP, BOSS_NAMES, RAID_SAY, RAID_TXT } from './raidtext.js';
import { createRaid, botStep, RW, GOAL, CARD_BY_ID, isBossWave } from './raidsim.js';
import { sceneHTML } from './scenery.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];
const heart = (on) => `<svg class="rh${on ? '' : ' off'}" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C2 13 2 9 2 7c0-6 8-7 10-2 2-5 10-4 10 2 0 2 0 6-10 13z" fill="${on ? '#ef4f5a' : '#6d668c'}" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/>${on ? '<path d="M6 7q0-2 2-2.500" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/>' : ''}</svg>`;
export const raidText = (lang, k, v = {}) => { let s = (RAID_TXT[k] || {})[lang] || (RAID_TXT[k] || {}).en || k; for (const q in v) s = s.replace('{' + q + '}', v[q]); return s; };

/**
 * api = { root, region, era, space, reduced, lang, gen, face(mood), body, town: [svg], ico, sfx, vib, practice, best, first,
 *         pay(share, wave, rich) → tekst, total() → tekst, finish(res) → [linjer], video(cb) | null, close(again) }
 */
export function openRaid(api) {
  const { era, space, reduced, lang, sfx } = api, L = (x) => x[lang] || x.en, tx = (k, v) => raidText(lang, k, v);
  const ov = document.createElement('div');
  ov.className = 'battle raid' + (space ? ' space' : '');
  ov.dataset.song = space ? 'space' : 'battle';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', tx(space ? 'titleSpace' : 'title'));
  ov.innerHTML = `<div class="battle-bg">${sceneHTML(api.region)}</div><div class="raid-town">${api.town.map((s, i) => `<span class="rt-b${i === 2 ? ' mid' : ''}">${s}</span>`).join('')}</div><canvas class="raid-cv" aria-hidden="true"></canvas>
    <div class="raid-top"><button type="button" class="bt-corner" data-r="quit">${api.ico('flag')}<span>${tx('quit')}</span></button>
      <div class="battle-head"><h2 class="raid-wave">${tx('waveOf', { n: 1, m: GOAL })}</h2><div class="raid-hearts" role="img"></div></div>
      <div class="raid-cash"><span>${api.ico('coin')}<b>0</b></span></div>
      <div class="raid-bar"><i></i><span></span></div></div>
    <div class="raid-tip" role="status" hidden></div><div class="raid-call" hidden></div><div class="raid-say" hidden></div>
    <div class="raid-hint" ${api.first ? '' : 'hidden'}><span class="rh-hand"><svg viewBox="0 0 40 48"><path d="M14 26V8q0-5 4.500-5T23 8v13l11 3q4 1 3 6l-2 12q-1 4-5 4H18q-3 0-5-3L4 31q-2-4 1-5t6 2z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg></span><b>${tx('hint')}</b></div>
    <div class="raid-panel" hidden></div>`;
  api.root.appendChild(ov);
  const $ = (s) => ov.querySelector(s), cv = $('.raid-cv'), c = cv.getContext('2d');
  const waveEl = $('.raid-wave'), heartsEl = $('.raid-hearts'), cashEl = $('.raid-cash b'), bar = $('.raid-bar'), barI = $('.raid-bar i'), barT = $('.raid-bar span'), tipEl = $('.raid-tip'), callEl = $('.raid-call'), sayEl = $('.raid-say'), hintEl = $('.raid-hint'), panel = $('.raid-panel');

  // ---------- mål ----------
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = ov.clientWidth, HH = ov.clientHeight, k = Math.min(W, 540) / RW, ox = (W - RW * k) / 2;
  const box = ov.getBoundingClientRect(), uiB = $('.raid-top').getBoundingClientRect().bottom - box.top;
  const g = createRaid({ H: HH / k, top: Math.max(0.15, (uiB + 20) / HH), foot: HH / k < 560 ? 116 : 128 });
  function size() {
    W = ov.clientWidth; HH = ov.clientHeight; k = HH / g.H; ox = (W - RW * k) / 2;
    cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr);
    ov.style.setProperty('--hz', ((g.hz / g.H) * 100).toFixed(2) + '%'); ov.style.setProperty('--k', k.toFixed(4)); ov.style.setProperty('--ox', ox.toFixed(1) + 'px'); ov.style.setProperty('--foot', ((g.H - g.wall) * k).toFixed(1) + 'px');
  }
  size();
  const ro = window.ResizeObserver ? new ResizeObserver(size) : null; ro?.observe(ov);

  // ---------- figurer ----------
  const cache = {};
  const spr = (id, svg, px, o) => cache[id] || (cache[id] = makeSprite(svg, px * k, dpr, o));
  const foeSpr = (kind) => spr(kind, RAID_ART[kind](kind === 'boss' ? Math.floor(g.wave / GOAL) - 1 : era, era), kind === 'boss' ? 170 : kind === 'brute' ? 94 : kind === 'thief' ? 60 : kind === 'ball' ? 36 : 62, { white: '#fff' });
  const own = { barrel: spr('barrel', RAID_ART.barrel(), 34), cart: spr('cart', RAID_ART.cart(), 84), fence: spr('fence', RAID_ART.fence(space), 48), gen: spr('gen', api.body, 78), pet: api.pet ? spr('pet', api.pet, 58) : null };
  for (const f of ['grunt', 'runner']) foeSpr(f);
  // tegner en figur med føttene i (x, y). w: bredde i banens mål
  function img(s, x, y, w, { r = 0, sx = 1, sy = 1, white = 0, a = 1, foot = 1 } = {}) {
    if (!s || !s.c) return;
    const h = w * s.ar;
    c.save(); c.translate(x, y); if (r) c.rotate(r); if (sx !== 1 || sy !== 1) c.scale(sx, sy); if (a < 1) c.globalAlpha = a;
    c.drawImage(s.c, -w / 2, -h * foot, w, h);
    if (white && s.white) { c.globalAlpha = white * a; c.drawImage(s.white, -w / 2, -h * foot, w, h); }
    c.restore();
  }
  const shadow = (x, y, w, a = 0.2) => { c.fillStyle = `rgba(27,19,64,${a})`; c.beginPath(); c.ellipse(x, y, w, w * 0.3, 0, 0, TAU); c.fill(); };

  // ---------- småting som spretter ----------
  const bits = [], fallen = [], texts = [], bolts = [];
  const MAX = reduced ? 40 : 150;
  const bit = (kind, x, y, o = {}) => { if (bits.length < MAX) bits.push({ kind, x, y, vx: 0, vy: 0, g: 0, t: 0, d: 0.5, r: 4, rot: rnd(0, 6), vr: rnd(-8, 8), ...o }); };
  const spray = (kind, x, y, n, sp, o = {}) => { for (let i = 0; i < (reduced ? n / 2 : n); i++) { const a = rnd(0, TAU), v = sp * rnd(0.4, 1); bit(kind, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), ...o, d: (o.d || 0.5) * rnd(0.7, 1.2) }); } };
  const text = (x, y, s, col = '#fff', big = 15) => { if (texts.length > 14) texts.shift(); texts.push({ x, y, s, col, big, t: 0 }); };
  const DRAW = {
    flake(b, q) { c.fillStyle = '#fffbe9'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 4; i++) { const a = b.rot + (i / 4) * TAU; c.moveTo(b.x + Math.cos(a) * b.r * 0.6 + b.r * 0.62, b.y + Math.sin(a) * b.r * 0.6); c.arc(b.x + Math.cos(a) * b.r * 0.6, b.y + Math.sin(a) * b.r * 0.6, b.r * 0.62, 0, TAU); } c.stroke(); c.fill(); },
    dot(b, q) { c.globalAlpha = 1 - q; c.fillStyle = b.c || '#fff'; c.beginPath(); c.arc(b.x, b.y, b.r * (b.grow ? 0.5 + q * b.grow : 1 - q * 0.5), 0, TAU); c.fill(); },
    ring(b, q) { c.globalAlpha = (1 - q) * 0.8; c.strokeStyle = b.c || '#fff'; c.lineWidth = 4 * (1 - q) + 1; c.beginPath(); c.arc(b.x, b.y, b.r * (0.3 + 0.7 * (1 - (1 - q) ** 3)), 0, TAU); c.stroke(); },
    coin(b, q) { c.save(); c.translate(b.x, b.y); c.scale(Math.cos(b.rot * 1.6) || 0.1, 1); c.fillStyle = '#ffd23f'; c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, b.r, 0, TAU); c.fill(); c.stroke(); c.restore(); },
    star(b, q) { c.save(); c.translate(b.x, b.y); c.rotate(b.rot); c.globalAlpha = 1 - q * q; c.fillStyle = b.c || '#ffe066'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? b.r * 0.45 : b.r; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.restore(); },
    burst(b, q) { const s = b.r * (q < 0.25 ? q * 4 : 1 + (q - 0.25) * 0.2); c.save(); c.translate(b.x, b.y); c.rotate(b.rot * 0.1); c.globalAlpha = q > 0.6 ? (1 - q) / 0.4 : 1; for (const [m, col] of [[1, b.c || '#ff9a3d'], [0.62, '#ffe066']]) { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = m === 1 ? 3 : 0.01; c.beginPath(); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = s * m * (i % 2 ? 0.66 : 1 + ((i * 7) % 5) * 0.03); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); if (m === 1) c.stroke(); } c.restore(); },
    chunk(b, q) { c.save(); c.translate(b.x, b.y); c.rotate(b.rot); c.globalAlpha = 1 - q * q; c.fillStyle = b.c || '#d9a066'; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.rect(-b.r, -b.r * 0.4, b.r * 2, b.r * 0.8); c.fill(); c.stroke(); c.restore(); },
  };

  // ---------- tilstand for visningen ----------
  let recoil = 0, flashT = 0, shake = 0, fenceHit = 0, slow = 1, speed = 1, shotAt = 0, now = 0, ended = false, said = 0, aimed = !api.first, bossF = null, genMood = '', crowKick = [0, 0], seen = {}, killsAt = 0, streak = 0, pointer = false, bot = null, closing = false, ready = 0;
  const flat = (f) => ({ x: f.x, y: f.y });
  const later = (ms, f) => setTimeout(() => { if (ov.isConnected && !closing) f(); }, ms);
  function setHearts(pop) { heartsEl.innerHTML = Array.from({ length: g.max }, (_, i) => heart(i < g.hearts)).join(''); heartsEl.setAttribute('aria-label', tx('hearts', { n: g.hearts })); if (pop) { heartsEl.classList.remove('pop'); void heartsEl.offsetWidth; heartsEl.classList.add('pop'); } }
  function call(s, cls = '') { callEl.hidden = false; callEl.className = 'raid-call ' + cls; callEl.textContent = s; void callEl.offsetWidth; callEl.classList.add('go'); clearTimeout(call.t); call.t = setTimeout(() => { callEl.hidden = true; }, 1500); }
  function tip(s) { tipEl.hidden = false; tipEl.textContent = s; tipEl.classList.remove('go'); void tipEl.offsetWidth; tipEl.classList.add('go'); clearTimeout(tip.t); tip.t = setTimeout(() => { tipEl.hidden = true; }, 3400); }
  function say(key, min = 5) { if (now - said < min && key !== 'boss') return; said = now; sayEl.hidden = false; sayEl.textContent = L((RAID_SAY[api.gen] || RAID_SAY.buckeye)[key]); clearTimeout(say.t); say.t = setTimeout(() => { sayEl.hidden = true; }, 2600); }
  const quiet = (id, gap) => { const t = performance.now(); if (t - (quiet[id] || 0) < gap) return false; quiet[id] = t; return true; };
  const snd = (kind, gap = 60, n = 0) => { if (quiet(kind, gap)) sfx.raid(kind, n); };
  const cash = (v, f, big) => { const s = api.pay(v, g.wave, g.cards.rich || 0); cashEl.textContent = api.total(); if (big && s) text(f.x, f.y - 40, s, '#ffe066', big); return s; };

  // ---------- det som skjer i reglene ----------
  function drain() {
    for (const e of g.ev) {
      const f = e.f;
      switch (e.k) {
        case 'wave': {
          bossF = null; cache.boss = undefined; setHearts();
          waveEl.textContent = g.wave <= GOAL ? tx('waveOf', { n: g.wave, m: GOAL }) : tx('wave', { n: g.wave });
          call(e.boss ? L(BOSS_NAMES[(g.wave / GOAL - 1) % BOSS_NAMES.length]) + '!' : tx('wave', { n: g.wave }), e.boss ? 'boss' : '');
          sfx.raid(e.boss ? 'boss' : 'wave'); if (e.boss) later(500, () => say('boss', 0)); else if (g.wave === 1) later(300, () => say('start', 0));
          bar.classList.toggle('boss', e.boss); barT.textContent = e.boss ? L(BOSS_NAMES[(g.wave / GOAL - 1) % BOSS_NAMES.length]) : '';
          break;
        }
        case 'spawn': if (f.k === 'boss') bossF = f; if (!seen[f.k]) { seen[f.k] = 1; if (FOE_TIP[f.k]) tip(L(FOE_TIP[f.k])); } foeSpr(f.k === 'shield' ? 'shield' : f.k); if (f.k === 'shield') foeSpr('bare'); break;
        case 'shot': recoil = 1; flashT = 0.06; snd(e.gold ? 'gold' : 'corn', 85, g.cards.multi || 0); break;
        case 'hit': { const m = g.mid(f); if (e.crit) { text(m.x, m.y - 16, Math.round(e.v * 10) + '!', '#ffb300', 17); spray('star', m.x, m.y, 3, 90, { r: 5, d: 0.4 }); } else if (e.how === 'corn') spray('dot', m.x, m.y, 2, 70, { r: 2.6, c: '#ffe27a', d: 0.3 }); snd('hit', 70); break; }
        case 'klang': { const m = g.mid(f); spray('star', m.x, m.y, 2, 80, { r: 4, c: '#fff', d: 0.3 }); if (quiet('kl', 90)) sfx.tw('klang'); if (e.broke) { spray('chunk', m.x, m.y, 7, 150, { r: 6, c: '#b8c1d1', g: 320, d: 0.7 }); sfx.tw('stone'); } break; }
        case 'pop': spray('flake', e.x, e.y, 4, 120, { r: rnd(3.4, 5), g: 260, d: 0.42, up: 40 }); bit('ring', e.x, e.y, { r: e.r, d: 0.26, c: '#fffbe9' }); snd('pop', 60); break;
        case 'bounce': spray('dot', e.x, e.y, 2, 60, { r: 2.4, c: '#fff', d: 0.25 }); break;
        case 'kill': {
          const m = g.mid(f), side = f.x < RW / 2 ? -1 : 1;
          if (f.k !== 'ball') fallen.push({ id: f.k === 'shield' ? 'bare' : f.k, x: f.x, y: f.y, r: f.r, vx: side * rnd(40, 130), vy: -rnd(190, 300), rot: 0, vr: side * rnd(5, 11), t: 0, d: f.k === 'boss' ? 1.3 : 0.75, dir: f.dir }); else spray('chunk', m.x, m.y, 4, 110, { r: 4, c: '#a2582c', g: 260, d: 0.5 });
          spray('dot', m.x, m.y, 5, 110, { r: 5, c: 'rgba(255,255,255,.9)', grow: 1.4, d: 0.36 });
          streak = now - killsAt < 0.9 ? streak + 1 : 0; killsAt = now;
          const big = { brute: 17, thief: 20, boss: 28, bomb: 0 }[f.k] || 0; cash(e.share, f, big);
          spray('coin', m.x, m.y - 6, f.k === 'boss' ? 16 : big ? 6 : 1, 120, { r: 5, g: 420, up: 110, d: 0.6 }); snd('kill', 45, Math.min(8, streak));
          if (f.k === 'thief') { sfx.coin?.(); }
          if (f.k === 'boss') { slow = 0.25; shake = 14; for (let i = 0; i < 5; i++) later(i * 130, () => { bit('burst', m.x + rnd(-44, 44), m.y + rnd(-40, 30), { r: rnd(26, 48), d: 0.45, c: pick(['#ff9a3d', '#ff5d8f', '#4fd6ff']) }); sfx.boom(); }); api.vib(60); bossF = null; }
          break;
        }
        case 'blast': bit('burst', e.x, e.y, { r: e.r * 0.9, d: 0.5, c: '#ff5d5d' }); spray('star', e.x, e.y, 10, 210, { r: 6, d: 0.6, c: '#ffe066' }); spray('star', e.x, e.y, 5, 160, { r: 5, d: 0.6, c: '#7ce0ff' }); shake = Math.max(shake, 7); sfx.boom(); api.vib(20); break;
        case 'heart': text(e.x, e.y - 34, '+♥', '#ff8f9b', 26); setHearts(true); sfx.powerup(); break;
        case 'fled': break;
        case 'throw': sfx.whistle?.(); break;
        case 'cow': sfx.building('cow'); recoil = 1.8; break;
        case 'bump': spray('star', e.x, e.y, 3, 110, { r: 5, d: 0.35 }); snd('hit', 60); shake = Math.max(shake, 2.5); break;
        case 'bolt': bolts.push({ x: e.x, y: e.y, t: 0, p: Array.from({ length: 7 }, (_, i) => [i ? rnd(-13, 13) : 0]) }); bit('burst', e.x, e.y, { r: 24, d: 0.3, c: '#fff6b0' }); if (quiet('bolt', 200)) sfx.raid('bolt'); break;
        case 'mower': sfx.raid('mower'); break;
        case 'pea': crowKick[e.i] = 1; snd('pea', 120); break;
        case 'bite': spray('dot', e.x, e.y, 2, 60, { r: 2.6, c: '#fff', d: 0.3 }); if (quiet('honk', 900)) sfx.citizen('goose'); break;
        case 'breach': {
          fenceHit = 1; shake = 10; setHearts(true); bit('burst', f.x, g.wall - 8, { r: 30, d: 0.4, c: '#ff5d5d' }); spray('chunk', f.x, g.wall, 8, 170, { r: 7, g: 380, up: 90, d: 0.8, c: space ? '#7ffcff' : '#d9a066' });
          text(f.x, g.wall - 44, '−' + e.n + ' ♥', '#ff8f9b', 22); sfx.raid('breach'); api.vib(45); ov.classList.remove('hurt'); void ov.offsetWidth; ov.classList.add('hurt'); say('hurt', 7);
          break;
        }
        case 'clear': clear(e.w); break;
        case 'over': over(); break;
        case 'card': setHearts(e.id === 'hay'); break;
        case 'revive': setHearts(true); for (let i = 0; i < 6; i++) bit('burst', rnd(30, 330), rnd(g.hz + 60, g.wall - 30), { r: rnd(26, 44), d: 0.5 }); sfx.boom(); break;
      }
    }
    g.ev.length = 0;
  }

  // ---------- kortene ----------
  const confetti = () => { for (let i = 0; i < (reduced ? 12 : 60); i++) bit(i % 3 ? 'chunk' : 'star', rnd(20, 340), rnd(-30, 60), { vx: rnd(-40, 40), vy: rnd(60, 190), g: 60, r: rnd(4, 7), d: rnd(1.4, 2.6), c: pick(['#ff5d8f', '#4fd6ff', '#ffd23f', '#7bd65f', '#b58cff']) }); };
  const cardHTML = (id) => { const [n, d] = CARD_TXT[id], lv = g.cards[id] || 0, max = CARD_BY_ID[id].max; return `<button type="button" class="raid-card" data-card="${id}"><span class="rc-art">${raidCardArt(id)}</span><span class="rc-txt"><b>${L(n)}</b><small>${L(d)}</small></span><span class="rc-lv${lv ? '' : ' new'}">${lv ? tx('level', { n: lv + 1 }) : tx('fresh')}</span>${max < 9 ? `<span class="rc-pips">${Array.from({ length: max }, (_, i) => `<i class="${i < lv ? 'on' : i === lv ? 'next' : ''}"></i>`).join('')}</span>` : ''}</button>`; };
  function clear(w) {
    const saved = w === GOAL; barI.style.width = '100%'; genMood = saved ? 'win' : '';
    if (saved) { confetti(); sfx.fanfare(); say('win', 0); } else sfx.raid('clear');
    later(saved ? 1300 : 650, () => {
      panel.hidden = false; panel.className = 'raid-panel cards'; ready = performance.now() + 380;
      panel.innerHTML = `<div class="rp-head"><b>${saved ? tx('saved') : tx('clear', { n: w })}</b><span>${saved ? tx('savedSub') : tx('choose')}</span></div>${g.offer.map(cardHTML).join('')}${w >= GOAL ? `<button type="button" class="link-btn rp-stop" data-r="stop">${tx('stop')}</button>` : ''}`;
    });
  }
  function choose(id) {
    if (performance.now() < ready || !g.offer.includes(id)) return;
    sfx.raid('card'); api.vib(12);
    const b = panel.querySelector(`[data-card="${id}"]`); panel.classList.add('picked'); b?.classList.add('sel'); ready = Infinity;
    later(330, () => { panel.hidden = true; said = now - 99; if (Math.random() < 0.6) say('card', 0); g.pick(id); drain(); });
  }

  // ---------- slutt ----------
  let res = null;
  function over() { say('lose', 0); genMood = 'lose'; slow = 0.35; later(900, () => { slow = 1; end(false); }); }
  function end(quit) {
    if (ended) return;
    const canVideo = !quit && !g.revived && api.video;
    ended = true; ov.classList.add('ending'); api.music();
    res = { waves: g.cleared, kills: g.kills, won: g.cleared >= GOAL, practice: api.practice, quit };
    const show = (final) => {
      const r = final ? api.finish(res) : null, good = res.won || (quit && res.waves > 0);
      panel.hidden = false; panel.className = 'raid-panel end' + (good ? ' win' : ''); ready = performance.now() + 350;
      panel.innerHTML = `<div class="re-face">${api.face(good ? 'win' : 'lose')}</div><h3>${good ? tx(res.won ? 'saved' : 'ended') : tx('over')}</h3><p class="re-say">«${L((RAID_SAY[api.gen] || RAID_SAY.buckeye)[good ? 'win' : 'lose'])}»</p>
        <div class="re-rows"><div><span>${tx('waves')}</span><b>${res.waves}</b></div><div><span>${tx('kills')}</span><b>${res.kills}</b></div><div><span>${tx('earned')}</span><b class="money">${api.ico('coin')}${api.total()}</b></div></div>
        ${r && r.record ? `<div class="re-record">${api.ico('trophy')} ${tx('record')}</div>` : ''}${r && r.lines.length ? `<div class="re-loot">${r.lines.map((l) => `<span>${l}</span>`).join('')}</div>` : ''}
        ${!final ? `<button type="button" class="btn btn-ad big" data-r="video">${api.ico('ad')} ${tx('video')}</button><button type="button" class="btn btn-soft" data-r="final">${tx('done')}</button>` : `<div class="re-btns">${api.practice ? `<button type="button" class="btn btn-soft" data-r="again">${tx('again')}</button>` : ''}<button type="button" class="btn btn-gold big" data-r="done">${tx('done')}</button></div>`}`;
      if (final) sfx[good ? 'fanfare' : 'raid'](good ? undefined : 'lose');
    };
    end.show = show; show(!canVideo);
  }
  function close(again) { if (closing) return; closing = true; cancelAnimationFrame(raf); ro?.disconnect(); window.removeEventListener('keydown', key); ov.classList.add('out'); setTimeout(() => ov.remove(), 220); api.close(again); }

  // ---------- fingeren ----------
  const aim = (e) => { const r = ov.getBoundingClientRect(); g.aim((e.clientX - r.left - ox) / k, (e.clientY - r.top) / k - (e.pointerType === 'touch' ? 34 : 0)); pointer = true; if (!aimed) { aimed = true; hintEl.classList.add('out'); setTimeout(() => { hintEl.hidden = true; }, 300); } };
  ov.addEventListener('pointerdown', (e) => { if (e.target.closest('button, .raid-panel')) return; e.preventDefault(); try { ov.setPointerCapture(e.pointerId); } catch { /* */ } aim(e); });
  ov.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' ? !e.target.closest('.raid-panel') : e.buttons && !e.target.closest('button, .raid-panel')) aim(e); });
  ov.addEventListener('contextmenu', (e) => e.preventDefault());
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.card) { choose(b.dataset.card); return; }
    if (performance.now() < ready && b.dataset.r !== 'quit') return;
    switch (b.dataset.r) {
      case 'quit': if (!ended) { sfx.click(); g.phase = 'done'; panel.hidden = true; if (!g.cleared && !g.kills) close(false); else end(true); } break;
      case 'stop': sfx.click(); end(true); break;
      case 'video': api.video(() => { ended = false; ov.classList.remove('ending'); panel.hidden = true; genMood = ''; g.revive(3); drain(); api.music(); }); break;
      case 'final': sfx.click(); end.show(true); break;
      case 'done': sfx.click(); close(false); break;
      case 'again': sfx.click(); close(true); break;
    }
  });
  const keys = {};
  function key(e) { if (!ov.isConnected) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { keys[e.key] = performance.now(); g.want = Math.max(-Math.PI + 0.12, Math.min(-0.12, g.want + (e.key === 'ArrowLeft' ? -0.12 : 0.12))); e.preventDefault(); aimed = true; hintEl.hidden = true; } else if (/^[123]$/.test(e.key) && !panel.hidden && g.offer[+e.key - 1]) choose(g.offer[+e.key - 1]); }
  window.addEventListener('keydown', key);

  // ---------- tegning ----------
  function kernel(s) {
    const sc = g.scale(s.y), r = (s.crit ? 9.5 : s.kind === 'pea' ? 5 : 6.6) * sc, a = Math.atan2(s.vy, s.vx) + Math.PI / 2;
    c.save(); c.translate(s.x, s.y); c.rotate(a); c.fillStyle = s.crit ? '#ff9d1e' : s.kind === 'pea' ? '#fff0b8' : g.cards.fire ? '#ff8a3d' : g.cards.ice ? '#bff0ff' : '#ffd23f'; c.strokeStyle = INK; c.lineWidth = 2.1;
    c.beginPath(); c.moveTo(0, -r * 1.35); c.quadraticCurveTo(r, -r * 0.4, r * 0.86, r * 0.4); c.quadraticCurveTo(0, r * 1.5, -r * 0.86, r * 0.4); c.quadraticCurveTo(-r, -r * 0.4, 0, -r * 1.35); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  function foe(f) {
    const sc = g.scale(f.y), t = now - f.born, hit = Math.max(0, 1 - (g.t - (f.flash ?? -9)) / 0.11), slowed = f.slow > g.t, w = f.r * 3.4 * sc, sp = slowed ? 0.5 : 1;
    if (f.k === 'ball') { shadow(f.x, f.y + 6, 9 * sc, 0.16); img(foeSpr('ball'), f.x, f.y - f.r * sc + 9, 30 * sc, { r: t * 9, white: hit, foot: 0.5 }); return; }
    if (f.k === 'thief') { const hop = Math.abs(Math.sin(t * 13)) * 5; shadow(f.x, f.y, 17 * sc); img(foeSpr('thief'), f.x, f.y - hop, 56 * sc, { sx: f.dir, r: Math.sin(t * 13) * 0.07, white: hit }); return; }
    const step = { runner: 13, brute: 5.5, boss: 4, flyer: 3 }[f.k] || 8, ph = t * step * sp + f.ph, hop = f.air ? 22 * sc + Math.sin(t * 3) * 4 : Math.abs(Math.sin(ph)) * (f.k === 'brute' || f.k === 'boss' ? 2.5 : 4.5) * sc, tilt = f.air ? Math.sin(t * f.f + f.ph) * 0.22 : Math.sin(ph) * (f.k === 'runner' ? 0.12 : 0.07);
    shadow(f.x, f.y, f.r * 0.95 * sc, f.air ? 0.13 : 0.22);
    if (f.air) { c.strokeStyle = INK; c.lineWidth = 2; const px = f.x + Math.sin(tilt) * w * 0.86, py = f.y - hop - w * 1.02, q = Math.abs(Math.cos(t * 34)) * 15 * sc + 3; img(foeSpr('flyer'), f.x, f.y - hop, w, { r: tilt, white: hit }); c.fillStyle = '#ffe066'; c.beginPath(); c.ellipse(px, py, q, 3.4 * sc, tilt, 0, TAU); c.fill(); c.stroke(); }
    else img(foeSpr(f.k === 'shield' && !(f.sh > 0) ? 'bare' : f.k), f.x, f.y - hop + 2 * sc, w, { r: tilt, sx: 1 + hit * 0.08, sy: 1 - hit * 0.08, white: hit * (f.k === 'boss' ? 0.55 : 0.85) });
    if (slowed) { c.globalAlpha = 0.42; c.fillStyle = '#8fe3ff'; c.beginPath(); c.ellipse(f.x, f.y - hop - f.r * sc * 0.95, f.r * 1.15 * sc, f.r * 1.3 * sc, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
    if (f.burn > g.t && Math.random() < 0.22) bit('dot', f.x + rnd(-8, 8) * sc, f.y - f.r * sc * rnd(0.6, 2), { r: rnd(3, 6), vy: -46, c: pick(['#ff8a3d', '#ffd23f', '#ff5d3d']), d: 0.4 });
    if (f.k === 'bomb' && Math.random() < 0.3) bit('dot', f.x + 14 * sc, f.y - hop - 26 * sc, { r: 2.6, vy: -30, vx: rnd(-20, 20), c: '#ffe066', d: 0.25 });
    if ((f.k === 'brute' || f.k === 'shield') && f.hp < f.max) { const bw = f.r * 1.7 * sc, x = f.x - bw / 2, y = f.y - hop - f.r * 3 * sc; c.fillStyle = INK; c.fillRect(x - 2, y - 2, bw + 4, 7); c.fillStyle = '#ef4f5a'; c.fillRect(x, y, bw * Math.max(0, f.hp / f.max), 3); }
  }
  function draw() {
    const sx = reduced ? 0 : rnd(-1, 1) * shake * 0.5, sy = reduced ? 0 : rnd(-1, 1) * shake * 0.5;
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox + sx), dpr * sy); c.clearRect(-ox / k - 20, -20, W / k + 40, g.H + 40); c.globalAlpha = 1; c.lineJoin = 'round'; c.lineCap = 'round';
    if (g.cards.syrup) { const y0 = g.hz + (g.wall - g.hz) * 0.64; c.fillStyle = `rgba(150,78,24,${0.2 + g.cards.syrup * 0.07})`; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(20 + i * 41 + (i % 2) * 8, y0 + 22 + ((i * 37) % 60), 34 + (i % 3) * 7, 8 + (i % 2) * 3, 0, 0, TAU); c.fill(); } }
    // siktelinje
    if (g.phase === 'wave' && pointer) { c.fillStyle = 'rgba(255,255,255,.5)'; const m = g.muzzle(); for (let i = 1; i < 9; i++) { c.beginPath(); c.arc(m.x + Math.cos(g.ang) * i * 26, m.y + Math.sin(g.ang) * i * 26, 2.7 - i * 0.2, 0, TAU); c.fill(); } }
    const list = [...g.foes, ...g.mowers].sort((a, b) => a.y - b.y);
    for (const f of list) if (f.k) foe(f); else { shadow(f.x, f.y + 14, 40, 0.2); img(spr('mower', RAID_ART.mower(), 108), f.x, f.y + 18 + Math.sin(now * 40) * 1.2, 104, { sx: f.dir }); }
    for (const p of g.pets) { shadow(p.x, p.y + 22, 10, 0.14); img(spr('goose', RAID_ART.goose(), 40), p.x, p.y + 8 + Math.sin(p.ph * 9) * 3, 38, { sx: p.dir || 1, sy: 1 + Math.sin(p.ph * 22) * 0.1 }); }
    for (const s of g.shots) if (s.kind === 'cow') img(spr('cow', RAID_ART.cow(), 74), s.x, s.y, 70 * g.scale(s.y), { r: s.rot * 0.6, foot: 0.5 }); else kernel(s);
    for (const f of fallen) { const q = f.t / f.d; img(cache[f.id], f.x, f.y, f.r * 3.4 * g.scale(f.y), { r: f.rot, a: q > 0.65 ? (1 - q) / 0.35 : 1, foot: 0.6, sx: f.dir || 1 }); }
    // gjerdet
    const fy = g.wall + 13;
    if (g.cards.hay) { const b = spr('bale', RAID_ART.bale(), 52); for (let i = 0; i < Math.min(7, g.cards.hay * 2 + 1); i++) img(b, 28 + ((i * 150) % 310), fy + 3, 50); }
    for (let i = 0; i < 8; i++) img(own.fence, 22.5 + i * 45, fy + (fenceHit ? Math.sin(now * 60 + i) * 4 * fenceHit : 0), 48.5, { r: fenceHit ? Math.sin(now * 50 + i * 2) * 0.05 * fenceHit : 0 });
    for (let i = 0; i < (g.cards.helper || 0); i++) img(spr('crow', RAID_ART.crow(), 50), i ? RW - 50 : 50, g.wall + 40, 50, { r: crowKick[i] * (i ? 0.1 : -0.1), sy: 1 - crowKick[i] * 0.06 });
    // generalen og kanonen
    const gx = g.gun.x, gy = g.gun.y, hopG = genMood === 'win' ? Math.abs(Math.sin(now * 7)) * 12 : Math.sin(now * 2.6) * 1.2;
    shadow(gx, gy + 28, 46, 0.24); shadow(gx - 72, gy + 38, 24, 0.24); img(own.gen, gx - 72, gy + 40 - hopG, 76, { r: genMood === 'lose' ? -0.08 : 0 });
    // favoritten blant kjæledyrene heier fra den andre siden
    if (own.pet) { shadow(gx + 74, gy + 38, 22, 0.24); img(own.pet, gx + 74, gy + 41 - (genMood === 'lose' ? 0 : Math.abs(Math.sin(now * (genMood === 'win' ? 9 : 4))) * (genMood === 'win' ? 10 : 3)), 56); }
    const m = g.muzzle(); c.save(); c.translate(gx - Math.cos(g.ang) * recoil * 6, gy - 12 - Math.sin(g.ang) * recoil * 6); c.rotate(g.ang + Math.PI / 2); img(own.barrel, 0, 16, 36, { sy: 1 - recoil * 0.06 }); c.restore();
    img(own.cart, gx, gy + 30, 84);
    if (flashT > 0) { c.save(); c.translate(m.x + Math.cos(g.ang) * 5, m.y + Math.sin(g.ang) * 5); c.rotate(now * 30); c.fillStyle = '#fff6b0'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = i % 2 ? 5 : 13; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.restore(); }
    for (const b of bits) { c.globalAlpha = 1; DRAW[b.kind](b, b.t / b.d); } c.globalAlpha = 1;
    for (const b of bolts) { c.globalAlpha = 1 - b.t / 0.22; for (const [w, col] of [[8, INK], [4.5, '#fff6b0']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); b.p.forEach((p, i) => c.lineTo(b.x + (i === 6 ? 0 : p[0]), (b.y * i) / 6)); c.stroke(); } } c.globalAlpha = 1;
    c.textAlign = 'center';
    for (const x of texts) { const q = x.t / 0.9; c.globalAlpha = q > 0.6 ? (1 - q) / 0.4 : 1; c.font = `800 ${x.big}px ${font}`; c.lineWidth = x.big * 0.3; c.strokeStyle = INK; c.strokeText(x.s, x.x, x.y - q * 26); c.fillStyle = x.col; c.fillText(x.s, x.x, x.y - q * 26); } c.globalAlpha = 1;
  }
  const font = getComputedStyle(ov).fontFamily || 'sans-serif';
  const fade = (l, dt) => { for (let i = l.length - 1; i >= 0; i--) { const b = l[i]; b.t += dt; if (b.t >= (b.d || (l === bolts ? 0.22 : 0.9))) { l.splice(i, 1); continue; } if (b.vx !== undefined) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (l === fallen ? 620 : b.g || 0) * dt; b.rot += b.vr * dt; } } };

  // ---------- løkka ----------
  let last = performance.now(), raf = 0, hearT = -1;
  function frame(tNow) {
    raf = requestAnimationFrame(frame);
    if (!ov.isConnected) { cancelAnimationFrame(raf); return; }
    const real = Math.min(0.05, Math.max(0, (tNow - last) / 1000)); last = tNow;
    const dt = real * slow * speed; if (slow < 1 && g.phase !== 'over') slow = Math.min(1, slow + real * 1.1);
    now += dt;
    if (!ended && (aimed || g.phase !== 'ready')) { const n = Math.max(1, Math.ceil(dt / (1 / 75))); for (let i = 0; i < n; i++) { if (bot) botStep(g, dt / n, bot); g.step(dt / n); } drain(); }
    recoil = Math.max(0, recoil - dt * 9); flashT -= dt; shake = Math.max(0, shake - real * 26); fenceHit = Math.max(0, fenceHit - dt * 2.4); crowKick = crowKick.map((x) => Math.max(0, x - dt * 6));
    fade(bits, dt); fade(fallen, dt); fade(texts, dt); fade(bolts, dt);
    if (g.phase === 'wave') { const p = bossF ? 1 - bossF.hp / bossF.max : g.total ? g.gone / g.total : 0; barI.style.width = Math.round((bossF ? 1 - p : p) * 100) + '%'; }
    if (bot && bot.cards && !panel.hidden && g.phase === 'cards' && performance.now() > ready) choose(pick(g.offer));
    draw();
  }
  setHearts(); cashEl.textContent = api.total(); api.music();
  raf = requestAnimationFrame(frame);
  later(api.first ? 500 : 900, function go() { if (!aimed) { setTimeout(() => { if (ov.isConnected && !closing) go(); }, 200); return; } if (g.phase === 'ready') { g.start(); drain(); } });
  return {
    el: ov, close,
    info: () => ({ wave: g.wave, phase: g.phase, hearts: g.hearts, max: g.max, cleared: g.cleared, kills: g.kills, foes: g.foes.length, offer: [...g.offer], cards: { ...g.cards }, ended, panel: panel.hidden ? '' : panel.className.replace('raid-panel ', ''), boss: bossF ? bossF.hp / bossF.max : null, ang: g.ang, first: g.first() ? (() => { const m = g.mid(g.first()); return { x: ox + m.x * k, y: m.y * k }; })() : null }),
    speed: (n) => { speed = n; }, bot: (o) => { bot = o; aimed = true; hintEl.hidden = true; }, card: (id, n = 1) => { g.cards[id] = Math.min(CARD_BY_ID[id].max, (g.cards[id] || 0) + n); if (id === 'goose') g.pets.push({ x: 180, y: g.wall, bite: 0, ph: 0 }); },
    wave: (n) => { g.wave = n - 1; g.foes = []; g.shots = []; g.start(); drain(); }, hurt: (n) => { g.hearts = Math.max(1, g.hearts - n); setHearts(); }, game: g, isBoss: () => isBossWave(g.wave),
  };
}
