// Reglene for «Michigan angriper!»: maiskanonen, jervene, bølgene og oppgraderingene.
// Ren simulering uten grafikk og lyd, så den kan kjøres i testene. Det som skjer, legges i g.ev, og raid.js tegner og spiller av.
//
// Banen er alltid 360 bred. Høyden følger skjermen, men fiendene bruker like lang tid ned uansett hvor høy den er.
export const RW = 360;
export const GOAL = 5; // så mange bølger må til for at byen er reddet. Etterpå kan man fortsette så lenge man klarer
export const HEARTS = 5;

// hp: treff som skal til i bølge 1 · sec: sekunder fra horisonten til gjerdet · r: størrelse · bite: hjerter den tar · cost: hvor mye av bølgen den bruker
export const FOES = {
  grunt: { hp: 1.35, sec: 13.5, r: 17, bite: 1, cost: 1, from: 1, sway: 8 },
  runner: { hp: 1, sec: 7.6, r: 15, bite: 1, cost: 1.2, from: 2, sway: 46, f: 2.3 },
  brute: { hp: 9, sec: 20, r: 27, bite: 2, cost: 4.2, from: 3, sway: 5 },
  bomb: { hp: 1.7, sec: 11.5, r: 18, bite: 2, cost: 1.5, from: 3, sway: 10 },
  flyer: { hp: 1.9, sec: 10.5, r: 17, bite: 1, cost: 1.7, from: 4, sway: 64, f: 1.25, air: true },
  shield: { hp: 2.6, sec: 15, r: 18, bite: 1, cost: 2.6, from: 6, sway: 6, shield: 4 },
  thief: { hp: 4, sec: 5.4, r: 17, bite: 0, cost: 0, from: 2, cross: true },
  ball: { hp: 1.3, sec: 4.6, r: 14, bite: 1, cost: 0, from: 5, ball: true },
  boss: { hp: 150, sec: 60, r: 50, bite: 5, cost: 9, from: 5, boss: true },
};

// max: hvor mange ganger man kan ta den · w: hvor ofte den dukker opp
export const CARDS = [
  { id: 'dmg', max: 8, w: 10 }, { id: 'rate', max: 6, w: 10 }, { id: 'multi', max: 4, w: 8 }, { id: 'pop', max: 5, w: 8 },
  { id: 'pierce', max: 3, w: 6 }, { id: 'crit', max: 4, w: 7 }, { id: 'ice', max: 3, w: 6 }, { id: 'fire', max: 4, w: 7 },
  { id: 'bounce', max: 3, w: 6 }, { id: 'syrup', max: 3, w: 5 }, { id: 'hay', max: 9, w: 6 }, { id: 'helper', max: 2, w: 6 },
  { id: 'goose', max: 4, w: 6 }, { id: 'cow', max: 3, w: 5 }, { id: 'tractor', max: 3, w: 5 }, { id: 'storm', max: 3, w: 5 }, { id: 'rich', max: 3, w: 4 },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const hpAt = (w) => 1.31 ** (w - 1) * 1.05 ** Math.max(0, w - GOAL);
export const bossHp = (w) => 175 * 3.3 ** (w / GOAL - 1);
export const isBossWave = (w) => w % GOAL === 0;
// så mange sekunder inntekt bølgen er verdt hvis man treffer alt
export const waveSeconds = (w) => 9 + 2 * Math.min(w, 20);

export function createRaid({ H = 620, top = 0.17, foot = 128, rnd = Math.random } = {}) {
  const g = {
    t: 0, H, hz: H * top, wall: H - foot, gun: { x: RW / 2, y: H - foot + 20 }, wave: 0, phase: 'ready', wt: 0,
    hearts: HEARTS, max: HEARTS, foes: [], shots: [], pets: [], mowers: [], cards: {}, offer: [], ev: [],
    ang: -Math.PI / 2, want: -Math.PI / 2, cool: 0, kills: 0, cleared: 0, list: [], spent: 0, budget: 1, timers: { cow: 0, tractor: 0, storm: 0, helper: [0, 0] }, n: 0, over: false,
  };
  const lv = (id) => g.cards[id] || 0;
  const emit = (k, o) => g.ev.push(Object.assign({ k }, o));
  const D = () => 0.7 * (1 + 0.35 * lv('dmg')) * [1, 0.72, 0.6, 0.53, 0.49][lv('multi')];
  const DF = () => 1 + 0.35 * lv('dmg'); // skaden til hjelperne påvirkes ikke av dobbeltløp
  const span = () => g.wall - g.hz;
  const prog = (f) => clamp((f.y - g.hz) / span(), 0, 1);
  g.scale = (y) => 0.72 + 0.4 * clamp((y - g.hz) / span(), 0, 1.15);
  const mid = (f) => ({ x: f.x, y: f.y - f.r * g.scale(f.y) * (f.air ? 2.3 : 1) });
  g.mid = mid;
  g.interval = () => 1 / (6.7 * (1 + 0.26 * lv('rate')));

  // ---------- bølgene ----------
  function plan(w) {
    const kinds = Object.keys(FOES).filter((k) => FOES[k].cost && !FOES[k].boss && FOES[k].from <= w), boss = isBossWave(w), out = [];
    let left = (8 + 4 * w) * (boss ? 0.5 : 1);
    g.budget = left + (boss ? FOES.boss.cost : 0);
    // en ny type får vise seg fram i den første bølgen den er med i
    const fresh = kinds.filter((k) => FOES[k].from === w && w > 1);
    for (const k of fresh) { out.push(k); left -= FOES[k].cost; }
    while (left > 0.4) {
      const fit = kinds.filter((k) => FOES[k].cost <= left + 0.6), k = fit.length ? fit[Math.floor(rnd() ** (w > 3 ? 1 : 1.5) * fit.length)] : 'grunt';
      out.push(k); left -= FOES[k].cost;
    }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    // de kommer i flokker: noen få side om side, så en liten pause
    const dur = 9 + Math.min(10, w * 0.7), list = [], per = w < 3 ? 3 : 4 + Math.min(3, Math.floor(w / 5)), flocks = Math.max(2, Math.round(out.length / per));
    out.forEach((k, i) => { const c = Math.min(flocks - 1, Math.floor((i / out.length) * flocks)); list.push({ k, c, at: 0.4 + (c / Math.max(1, flocks - 1)) * dur + rnd() * 0.9 }); });
    const mids = Array.from({ length: flocks }, () => 70 + rnd() * (RW - 140)); for (const x of list) x.x = clamp(mids[x.c] + (rnd() - 0.5) * 150, 28, RW - 28);
    if (boss) list.push({ k: 'boss', at: 1.2 });
    if (w >= 2 && w % 2 === 0) list.push({ k: 'thief', at: 3 + rnd() * dur * 0.6 });
    return list.sort((a, b) => a.at - b.at);
  }
  function add(k, o = {}) {
    const F = FOES[k], hp = F.boss ? bossHp(g.wave) : F.hp * hpAt(g.wave), f = { id: ++g.n, k, r: F.r, hp, max: hp, x: 40 + rnd() * (RW - 80), y: g.hz + 2, ph: rnd() * 6.28, sway: F.sway || 0, f: F.f || 1.5, air: !!F.air, sh: F.shield ? Math.round(F.shield * (1 + g.wave * 0.12)) : 0, slow: 0, burn: 0, bd: 0, born: g.t, dir: 1, ...o };
    f.x0 = f.x;
    if (F.cross) { f.dir = rnd() < 0.5 ? 1 : -1; f.x = f.dir > 0 ? -24 : RW + 24; f.y = g.hz + span() * (0.3 + rnd() * 0.35); }
    if (F.boss) { f.x = f.x0 = RW / 2; f.throwAt = g.t + 4; f.mode = 0; }
    g.foes.push(f); emit('spawn', { f });
    return f;
  }
  g.start = () => { g.wave++; g.phase = 'wave'; g.wt = 0; g.list = plan(g.wave); g.total = g.list.length; g.gone = 0; g.shots = []; g.mowers = []; emit('wave', { w: g.wave, boss: isBossWave(g.wave) }); };

  // ---------- skade ----------
  function kill(f, how) {
    if (f.dead) return;
    f.dead = true; g.gone++; if (how !== 'ball') g.kills++;
    emit('kill', { f, how, share: f.k === 'thief' ? 0.16 : f.k === 'ball' ? 0.01 : FOES[f.k].cost / g.budget });
    if (f.k === 'bomb') { const p = mid(f); emit('blast', { x: p.x, y: p.y, r: 66 }); splash(p.x, p.y, 66, 5 * hpAt(g.wave), f); }
    if (f.k === 'thief' && rnd() < 0.5 && g.hearts < g.max) { g.hearts++; emit('heart', { x: f.x, y: f.y }); }
    if (f.k === 'boss') for (const b of g.foes) if (b.k === 'ball') kill(b, 'ball');
  }
  function hurt(f, v, how, crit) {
    if (f.dead) return;
    if (f.sh > 0 && how === 'corn') { f.sh--; f.flash = g.t; emit('klang', { f, broke: f.sh === 0 }); return; }
    if (f.slow > g.t) v *= 1.3; // frosne jerver tåler mindre
    f.hp -= v; f.flash = g.t;
    emit('hit', { f, v, how, crit });
    if (f.hp <= 0) kill(f, how);
  }
  function splash(x, y, r, v, not) { for (const f of g.foes) { if (f === not || f.dead) continue; const m = mid(f); if (Math.hypot(m.x - x, m.y - y) < r + f.r * g.scale(f.y) * 0.6) hurt(f, v, 'pop'); } }
  const nearest = (x, y, max, skip) => { let b = null, d = max; for (const f of g.foes) { if (f.dead || (skip && skip.includes(f.id))) continue; const m = mid(f), q = Math.hypot(m.x - x, m.y - y); if (q < d) { d = q; b = f; } } return b; };
  // den farligste: nærmest gjerdet
  const first = () => { let b = null, k = -1; for (const f of g.foes) { if (f.dead || f.k === 'thief') continue; const q = prog(f) + (f.k === 'ball' ? 0.15 : 0) - (f.k === 'boss' ? 0.2 : 0); if (q > k) { k = q; b = f; } } return b; };
  g.first = first;

  // ---------- skudd ----------
  const V = 640;
  function shoot(x, y, a, v, o = {}) { const s = { x, y, vx: Math.cos(a) * (o.v || V), vy: Math.sin(a) * (o.v || V), d: v, r: 7, hit: [], p: lv('pierce'), b: lv('bounce'), kind: 'corn', ...o }; g.shots.push(s); return s; }
  g.muzzle = (a = g.ang) => ({ x: g.gun.x + Math.cos(a) * 46, y: g.gun.y - 12 + Math.sin(a) * 46 });
  function fire() {
    const n = 1 + lv('multi'), m = g.muzzle(); let gold = false;
    for (let i = 0; i < n; i++) {
      const crit = rnd() < 0.12 * lv('crit'); gold = gold || crit;
      shoot(m.x, m.y, g.ang + (i - (n - 1) / 2) * 0.1 + (rnd() - 0.5) * 0.035, D() * (crit ? 3.5 : 1), { crit });
    }
    emit('shot', { n, gold, a: g.ang });
  }
  function land(s, f) {
    const m = mid(f); s.hit.push(f.id);
    if (s.kind === 'cow') { hurt(f, s.d, 'cow'); emit('bump', { x: m.x, y: m.y }); return; }
    hurt(f, s.d, 'corn', s.crit);
    if (lv('ice') && !s.weak) { f.slow = g.t + 1.8; f.slowK = 0.34 + 0.12 * lv('ice'); }
    if (lv('fire') && !s.weak) { f.burn = g.t + 3; f.bd = DF() * 0.42 * lv('fire'); }
    if (lv('pop')) { const r = 40 + 9 * lv('pop'); emit('pop', { x: s.x, y: s.y, r }); splash(s.x, s.y, r, s.d * (0.5 + 0.18 * lv('pop')), f); }
    if (s.b > 0) { const o = nearest(s.x, s.y, 150, s.hit); if (o) { const q = mid(o), a = Math.atan2(q.y - s.y, q.x - s.x); s.b--; s.d *= 0.75; s.vx = Math.cos(a) * V; s.vy = Math.sin(a) * V; emit('bounce', { x: s.x, y: s.y }); return; } }
    if (s.p > 0) { s.p--; return; }
    s.dead = true;
  }

  // ---------- kortene ----------
  function deal() {
    const pool = CARDS.filter((c) => lv(c.id) < c.max && !(c.id === 'hay' && g.hearts >= g.max && g.max >= 10)), out = [];
    // er man såret, er det alltid mulig å reparere gjerdet
    if (g.hearts <= 2 && rnd() < 0.75) out.push('hay');
    // de første gangene kommer minst ett rent angrepskort
    if (g.cleared <= 2) { const a = ['dmg', 'rate', 'multi', 'pop'].filter((k) => !out.includes(k)); out.push(a[Math.floor(rnd() * a.length)]); }
    while (out.length < 3 && out.length < pool.length) {
      const rest = pool.filter((c) => !out.includes(c.id)); let r = rnd() * rest.reduce((a, c) => a + c.w, 0);
      out.push((rest.find((c) => (r -= c.w) < 0) || rest[0]).id);
    }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  g.pick = (id) => {
    if (g.phase !== 'cards' || !g.offer.includes(id)) return false;
    g.cards[id] = lv(id) + 1; g.offer = [];
    if (id === 'hay') { g.max = Math.min(10, g.max + 2); g.hearts = Math.min(g.max, g.hearts + 4); }
    if (id === 'goose') g.pets.push({ x: g.gun.x + (rnd() - 0.5) * 90, y: g.wall + 14, bite: 0, ph: rnd() * 6 });
    emit('card', { id, n: g.cards[id] });
    g.start();
    return true;
  };
  g.revive = (n = 3) => { if (g.phase !== 'over') return false; g.over = false; g.phase = 'wave'; g.hearts = n; g.revived = true; for (const f of g.foes) if (f.k !== 'boss') kill(f, 'revive'); else f.y = Math.min(f.y, g.hz + span() * 0.45); g.foes = g.foes.filter((f) => !f.dead); emit('revive', {}); return true; };
  g.aim = (x, y) => { const ty = Math.min(y, g.gun.y - 110); g.want = clamp(Math.atan2(ty - (g.gun.y - 12), x - g.gun.x), -Math.PI + 0.12, -0.12); };

  // ---------- ett steg ----------
  g.step = (dt) => {
    g.t += dt;
    const turn = clamp(g.want - g.ang, -9 * dt, 9 * dt); g.ang += turn;
    if (g.phase !== 'wave') return;
    g.wt += dt;
    while (g.list.length && g.list[0].at <= g.wt) { const n = g.list.shift(); add(n.k, n.x ? { x: n.x } : {}); }
    // fiendene
    const zone = 1 - 0.36, syrup = lv('syrup');
    for (const f of g.foes) {
      const F = FOES[f.k], slow = (f.slow > g.t ? 1 - f.slowK * (f.k === 'boss' ? 0.4 : 1) : 1) * (syrup && !f.air && prog(f) > zone ? 1 - 0.2 * syrup : 1);
      if (f.burn > g.t) { f.hp -= f.bd * dt; if (f.hp <= 0) { kill(f, 'fire'); continue; } }
      if (F.cross) { f.x += f.dir * (RW / F.sec) * slow * dt; if (f.x < -30 || f.x > RW + 30) { f.dead = true; g.gone++; emit('fled', { f }); } continue; }
      if (F.boss) {
        // sjefen går til midten, går fram og tilbake og kaster fotballer, og går løs på gjerdet til slutt
        const age = g.t - f.born, rage = age > 38;
        if (prog(f) < 0.34 || rage) f.y += (span() / (rage ? 24 : 15)) * slow * dt;
        f.x0 = f.x = RW / 2 + Math.sin(age * 0.55) * (RW / 2 - 66);
        if (g.t > f.throwAt) { f.throwAt = g.t + Math.max(1.5, 3.1 - g.wave * 0.05); const b = add('ball', { x: f.x, y: f.y - 20 }); b.x0 = f.x; b.tx = 50 + rnd() * (RW - 100); b.y0 = b.y; b.t0 = g.t; emit('throw', { f }); }
      } else if (F.ball) {
        const k = clamp((g.t - f.t0) / F.sec, 0, 1); f.y = f.y0 + (g.wall - f.y0) * k; f.x = f.x0 + (f.tx - f.x0) * k;
      } else {
        f.y += (span() / F.sec) * (0.72 + 0.5 * prog(f)) * slow * Math.min(1.45, 1 + g.wave * 0.018) * dt;
        f.x = clamp(f.x0 + Math.sin((g.t - f.born) * f.f + f.ph) * f.sway, 20, RW - 20);
      }
      if (f.y >= g.wall) {
        f.dead = true; g.gone++; g.hearts = Math.max(0, g.hearts - F.bite); emit('breach', { f, n: F.bite });
        if (g.hearts <= 0) { g.phase = 'over'; g.over = true; emit('over', {}); return; }
      }
    }
    // kanonen
    g.cool -= dt;
    if (g.cool <= 0 && g.foes.length) { g.cool = g.interval(); fire(); }
    // skuddene
    for (const s of g.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.rot = (s.rot || 0) + dt * 14;
      if (s.x < -30 || s.x > RW + 30 || s.y < g.hz - 26 || s.y > g.H) { s.dead = true; continue; }
      const sc = g.scale(s.y);
      for (const f of g.foes) {
        if (f.dead || s.hit.includes(f.id)) continue;
        const m = mid(f), q = f.r * g.scale(f.y) + s.r * sc;
        if ((m.x - s.x) ** 2 + (m.y - s.y) ** 2 < q * q) { land(s, f); if (s.dead) break; }
      }
    }
    // hjelperne
    const T = g.timers;
    if (lv('cow')) { T.cow += dt; if (T.cow > 7.6 - 1.3 * lv('cow') && g.foes.length) { T.cow = 0; const m = g.muzzle(); shoot(m.x, m.y, g.ang, 7 * DF(), { kind: 'cow', r: 25, v: 380 }); emit('cow', {}); } }
    if (lv('storm')) { T.storm += dt; if (T.storm > 4.3 && g.foes.length) { T.storm = 0; [...g.foes].filter((f) => !f.dead).sort((a, b) => b.hp - a.hp).slice(0, lv('storm') + 1).forEach((f) => { emit('bolt', mid(f)); hurt(f, 4.6 * DF(), 'bolt'); }); } }
    if (lv('tractor')) { T.tractor += dt; if (T.tractor > 10.5 - 2.2 * lv('tractor') && g.foes.some((f) => prog(f) > 0.4)) { T.tractor = 0; const dir = rnd() < 0.5 ? 1 : -1; g.mowers.push({ x: dir > 0 ? -50 : RW + 50, y: g.wall - 26, dir, hit: [] }); emit('mower', {}); } }
    for (const m of g.mowers) { m.x += m.dir * 235 * dt; for (const f of g.foes) if (!f.dead && !m.hit.includes(f.id) && Math.abs(f.x - m.x) < 42 && f.y > m.y - 66 && !f.air) { m.hit.push(f.id); hurt(f, 17 * DF(), 'mower'); } if (m.x < -60 || m.x > RW + 60) m.dead = true; }
    for (let i = 0; i < lv('helper'); i++) {
      T.helper[i] += dt; const f = T.helper[i] > 0.58 && first(); if (!f) continue;
      T.helper[i] = 0; const x = i ? RW - 52 : 52, y = g.wall + 2, m = mid(f), dist = Math.hypot(m.x - x, m.y - y), lead = dist / V;
      const a = Math.atan2(m.y + (span() / FOES[f.k].sec) * lead - y, m.x - x); shoot(x, y - 14, a, 0.85 * DF(), { weak: true, kind: 'pea', r: 6 }); emit('pea', { i, a });
    }
    for (const p of g.pets) {
      const f = p.on && !p.on.dead && g.foes.includes(p.on) ? p.on : (p.on = nearest(p.x, p.y, 999)); p.bite -= dt; p.ph += dt;
      const q = f ? mid(f) : { x: g.gun.x + Math.sin(p.ph) * 90, y: g.wall - 8 }, d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d > 14) { const k = Math.min(1, (225 * dt) / d); p.dir = q.x > p.x ? 1 : -1; p.x += (q.x - p.x) * k; p.y += (q.y - p.y) * k; } else if (f && p.bite <= 0) { p.bite = 0.52; hurt(f, 1.15 * DF(), 'goose'); emit('bite', { x: p.x, y: p.y }); }
    }
    g.foes = g.foes.filter((f) => !f.dead); g.shots = g.shots.filter((s) => !s.dead); g.mowers = g.mowers.filter((m) => !m.dead);
    if (!g.list.length && !g.foes.length) { g.cleared = g.wave; g.phase = 'cards'; g.offer = deal(); g.shots = []; emit('clear', { w: g.wave }); }
  };
  return g;
}

// En enkel spiller til testene: sikter på den nærmeste fienden, litt etter og litt skjevt slik folk gjør
export function botStep(g, dt, b) {
  b.lag = (b.lag || 0) - dt;
  if (b.lag <= 0) {
    b.lag = b.react ?? 0.25; const f = g.first();
    if (f) { const m = g.mid(f), d = Math.hypot(m.x - g.gun.x, m.y - g.gun.y) / 640, F = FOES[f.k]; const err = b.err ?? 14; b.x = m.x + (Math.random() - 0.5) * 2 * err; b.y = m.y + ((g.wall - g.hz) / F.sec) * d + (Math.random() - 0.5) * err; }
  }
  if (b.x !== undefined) { const a = Math.atan2(b.y - (g.gun.y - 12), b.x - g.gun.x); g.want = clamp(a, -Math.PI + 0.12, -0.12); }
}
