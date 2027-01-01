// Regeltester uten nettleser: tekster, avis, oppdrag, trofeer, musikk, kamp, kjøpsråd og gamle lagringer.
// Kjør: npm test  (eller bare noen av gruppene: npm test -- kamp lagring)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as E from '../../src/js/engine.js';
import * as G from '../../src/js/goals.js';
import * as DATA from '../../src/js/data.js';
import * as NEWS from '../../src/js/news.js';
import * as BOSS from '../../src/js/bosses.js';
import * as EV from '../../src/js/events.js';
import * as PU from '../../src/js/powerups.js';
import * as C from '../../src/js/cosmetics.js';
import * as VOICE from '../../src/js/voice.js';
import * as TOWN from '../../src/js/town.js';
import * as MU from '../../src/js/music.js';
import * as RS from '../../src/js/raidsim.js';
import { CARD_TXT, FOE_TIP, BOSS_NAMES, RAID_SAY, RAID_TXT } from '../../src/js/raidtext.js';
import { raidCardArt, RAID_ART, ERA_HAT } from '../../src/js/raidart.js';
import { TWISTS, TWIST_REGIONS, twistOf, twistIcon } from '../../src/js/twists.js';
import * as PT from '../../src/js/pets.js';
import * as CX from '../../src/js/comics.js';
import { petArt } from '../../src/js/petart.js';
import { petAmmo } from '../../src/js/petui.js';
import { STR } from '../../src/js/i18n.js';
import { REF } from '../../src/js/balance.js';

const { REGIONS, BUILDINGS, UNITS, ERAS, regionsOfEra } = DATA;
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
let bad = 0, count = 0;
const ok = (name, cond, extra = '') => { count++; if (!cond) { bad++; console.log('  FEIL  ' + name + (extra !== '' ? '  → ' + extra : '')); } };
const only = process.argv.slice(2).map((x) => x.toLowerCase());
const group = (name, f) => { if (only.length && !only.some((x) => name.toLowerCase().includes(x))) return; const b = bad, n = count, t = performance.now(); f(); console.log(`${bad === b ? 'ok  ' : 'FEIL'}  ${name} (${count - n} sjekker, ${Math.round(performance.now() - t)} ms)`); };
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; // samme «tilfeldigheter» hver gang
const holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
// Et spill midt i kapittel e, med hæren og bygningene man vanligvis har da
function midgame(e, taken = 4) {
  const s = E.newState('Lima');
  s.era = e; s.tut = 9; s.stats.won = 9; s.stats.playTime = 5000; s.medals = 6; s.missions.given = 9;
  let done = 0;
  for (let i = 0; i < e; i++) for (const r of regionsOfEra(i)) { s.conquered[r.id] = true; done++; }
  const here = regionsOfEra(e).slice(0, taken);
  for (const r of here) s.conquered[r.id] = true;
  const ref = REF[Math.min(REF.length - 1, done + here.length)];
  BUILDINGS.forEach((b, i) => { if (ref[0][i]) s.buildings[b.id] = ref[0][i]; });
  UNITS.forEach((u, i) => { if (ref[1][i]) s.units[u.id] = ref[1][i]; });
  s.tapLevel = ref[2];
  return s;
}

group('Tekster: norsk og engelsk har de samme nøklene og de samme plassholderne', () => {
  for (const k in STR.nb) {
    ok('mangler på engelsk: ' + k, k in STR.en);
    if (k in STR.en && typeof STR.nb[k] === 'string') ok('ulike plassholdere: ' + k, holes(STR.nb[k]) === holes(STR.en[k]), `{${holes(STR.nb[k])}} / {${holes(STR.en[k])}}`);
  }
  for (const k in STR.en) ok('mangler på norsk: ' + k, k in STR.nb);
  // samme nøkkel to ganger i samme språk: den siste vinner i stillhet, og den første blir aldri vist
  const src = readFileSync(here('../../src/js/i18n.js'), 'utf8'), cut = src.search(/^ {2}en: \{/m);
  for (const [lang, part] of [['nb', src.slice(0, cut)], ['en', src.slice(cut)]]) {
    const seen = new Set();
    for (const m of part.matchAll(/^ {4}(\w+):/gm)) { ok(`${m[1]} står to ganger på ${lang}`, !seen.has(m[1])); seen.add(m[1]); }
    ok('fant nøklene i kildekoden', seen.size > 300, seen.size);
  }
});

group('Data: alt som har norsk tekst, har engelsk tekst også', () => {
  const seen = new Set();
  const walk = (x, path) => {
    if (!x || typeof x !== 'object' || seen.has(x)) return;
    seen.add(x);
    if ('nb' in x || 'en' in x) for (const l of ['nb', 'en']) ok(`${path} mangler ${l}`, Array.isArray(x[l]) ? x[l].length > 0 : typeof x[l] === 'string' ? x[l].trim() !== '' : !!x[l]);
    for (const k in x) walk(x[k], path + '.' + k);
  };
  for (const [n, m] of Object.entries({ DATA, NEWS, BOSS, EV, PU, C, VOICE, G, TOWN })) for (const k in m) walk(m[k], n + '.' + k);
  ok('60 områder', REGIONS.length === 60, REGIONS.length);
  for (let e = 0; e < ERAS.length; e++) { const rs = regionsOfEra(e); ok('siste område i kapittel ' + (e + 1) + ' har en sjef', !!BOSS.bossOf(rs.at(-1).id)); ok('bare én sjef i kapittel ' + (e + 1), rs.filter((r) => BOSS.bossOf(r.id)).length === 1); }
  for (const r of REGIONS) ok('tall for ' + r.id, r.def > 0 && r.income > 0);
});

group('Ohio-Posten: én overskrift per område, og ingen hull i teksten', () => {
  for (const r of REGIONS) {
    const x = NEWS.HEADLINES[r.id];
    ok('overskrift for ' + r.id, !!x);
    if (x) for (const l of ['nb', 'en']) ok(`for lang overskrift: ${r.id} ${l}`, x[l].length <= 80, x[l].length);
  }
  for (const id in NEWS.HEADLINES) ok('overskrift uten område: ' + id, REGIONS.some((r) => r.id === id));
  const s = E.newState('Lima');
  ok('førsteutgaven finnes', NEWS.frontPage(s).head === NEWS.FIRST);
  for (const r of REGIONS) { s.conquered[r.id] = true; const f = NEWS.frontPage(s); ok('siste nytt er ' + r.id, f.id === r.id); ok('tre småsaker', f.notes.length === 3 && new Set(f.notes).size === 3); }
  ok('utgave nr. 60', NEWS.edition(s) === 60);
});

group('Oppdrag: passer kapitlet, har tekst og belønning, og byttes ut', () => {
  const rnd = seeded(7);
  for (let e = 0; e < ERAS.length; e++) {
    const s = midgame(e), kinds = new Set();
    for (let k = 0; k < 150; k++) {
      s.missions.list = []; s.missions.last = [];
      for (const m of G.ensureMissions(s, rnd)) {
        const txt = G.missionText(s, m, 'nb') + G.missionText(s, m, 'en');
        kinds.add(m.id);
        ok('oppdrag ' + m.id, m.n > 0 && m.gems > 0 && !/undefined|NaN|\{/.test(txt), txt);
      }
      ok('tre ulike oppdrag', new Set(s.missions.list.map((m) => m.id)).size === 3);
    }
    ok('variasjon i kapittel ' + (e + 1), kinds.size >= 8, kinds.size);
  }
  const s = E.newState('Lima'); let crates = 0;
  G.ensureMissions(s, rnd);
  for (let k = 0; k < 20; k++) { const m = s.missions.list[0]; m.ok = 1; const g = s.gems, r = G.claimMission(s, 0, rnd); ok('belønning', !!r && s.gems === g + r.gems); if (r?.crate) crates++; ok('ikke samme type rett igjen', r?.next.id !== m.id); }
  ok('kasse på hvert femte oppdrag', crates === 20 / G.CHEST_EVERY, crates);
  s.missions.list = [{ id: 'finnesikke', n: 3, from: 0, gems: 5 }, { id: 'have', n: 5, from: 0, gems: 5, arg: 'tull' }, null];
  const r = E.restore(JSON.parse(JSON.stringify(s))); G.ensureMissions(r, rnd);
  ok('ugyldige oppdrag byttes ut', r.missions.list.length === 3 && r.missions.list.every((m) => m && G.MISSION_BY_ID[m.id]));
  ok('ett bytte, så pause', !!G.swapMission(r, 0, 1000, rnd) && !G.swapMission(r, 1, 2000, rnd) && !!G.swapMission(r, 1, 1000 + G.SWAP_MS + 1, rnd));
});

group('Trofeer: unike, mulige, og gir inntekt', () => {
  ok('unike', new Set(G.TROPHIES.map((x) => x.id)).size === G.TROPHIES.length);
  const s = E.newState('Lima');
  ok('ingen trofeer fra start', G.checkTrophies(s).length === 0);
  for (const x of G.TROPHIES) { const v = x.val(s) || 0; ok('måltall for ' + x.id, Number.isFinite(v) && x.need > 0, v); }
  const before = E.incomeMult(s), gems = s.gems;
  s.conquered.lima = true; s.stats.won = 1; s.bosses = { goose: 1 };
  const got = G.checkTrophies(s);
  ok('trofeer for seier og sjef', got.length >= 2, got.map((x) => x.id).join());
  ok('edelstener og 1 % inntekt per trofé', s.gems === gems + got.reduce((a, x) => a + G.TIER_GEMS[x.tier], 0) && Math.abs(E.incomeMult(s) / before - (1 + E.TROPHY_PCT * got.length)) < 1e-9);
  ok('samme trofé gis bare én gang', G.checkTrophies(s).length === 0);
});

group('Musikk: hele takter, kjente deler, og toner som passer akkordene', () => {
  for (const [id, s] of Object.entries(MU.SONGS)) {
    let hit = 0, tot = 0;
    for (const k of new Set(s.order.split(' '))) {
      const p = s.parts[k];
      ok(`${id}: delen ${k} finnes`, !!p);
      if (!p) continue;
      const ch = p.ch.split(' '), lines = p.lead.split('|');
      ok(`${id} ${k}: like mange akkorder som takter`, ch.length === lines.length, `${ch.length} / ${lines.length}`);
      lines.forEach((l, i) => { const n = (l.match(/\d[#b]?[',]*|[._]/g) || []).length; ok(`${id} ${k}: takt ${i + 1} er full`, [3, 4, 6, 8, 16].includes(n), n); });
      for (const n of MU.parseLine(p.lead)) {
        if (Math.abs((n.at * (s.beats || 4)) % 1) > 1e-6 || n.len < 0.12) continue;
        const c = MU.chordOf(s, ch[n.bar]), pc = (((MU.midiOf(s, n) - c.root) % 12) + 12) % 12;
        tot++; if (c.tones.some((x) => x % 12 === pc)) hit++;
      }
    }
    ok(`${id}: tonene på slagene passer akkorden`, hit / tot > (id === 'boss' ? 0.5 : 0.8), (100 * hit / tot).toFixed(0) + ' %'); // sjefslåta skal skurre litt
  }
});

group('Kamp: mer hær gir bedre sjanse og flere stjerner, og sjefen gir belønning', () => {
  const rnd = seeded(11);
  for (let e = 0; e < ERAS.length; e++) {
    const r = regionsOfEra(e)[0], boss = regionsOfEra(e).at(-1);
    // den vanlige hæren på dette stedet i spillet, mot et forsvar som gir nøyaktig det styrkeforholdet vi vil prøve
    const start = midgame(e, 0);
    const play = (r, k, times) => {
      const def = r.def, v = E.laneEval(start, r, E.autoDeploy(start, r));
      r.def *= v.P / v.D / k;
      let won = 0, stars = 0, last = null; const chance = E.chanceFor(start, r);
      for (let i = 0; i < times; i++) {
        const s = structuredClone(start), prep = E.prepareBattle(s, r.id, 'normal', rnd);
        E.finishAuto(prep);
        const res = E.resolveBattle(s, prep, {}, rnd);
        if (res.win) { won++; stars += res.stars; }
        last = { s, res };
      }
      r.def = def;
      return { won: won / times, stars: won ? stars / won : 0, last, chance };
    };
    const weak = play(r, 0.6, 200), even = play(r, 1.3, 400), strong = play(r, 3.5, 100);
    ok(`kapittel ${e + 1}: svak hær taper nesten alltid`, weak.won < 0.15, weak.won);
    ok(`kapittel ${e + 1}: jevn kamp kan gå begge veier`, even.won > 0.2 && even.won < 0.95, even.won);
    ok(`kapittel ${e + 1}: sjansen på kortet stemmer med hvor ofte man vinner`, Math.abs(even.won - even.chance) < 0.1, `${even.chance.toFixed(2)} vist, ${even.won.toFixed(2)} vunnet`);
    ok(`kapittel ${e + 1}: overmakt vinner alltid og får flere stjerner`, strong.won === 1 && strong.stars > even.stars, `${strong.won} ${strong.stars.toFixed(2)} mot ${even.stars.toFixed(2)}`);
    const b = play(boss, 4, 3), B = BOSS.bossOf(boss.id);
    ok(`kapittel ${e + 1}: ${B.id} gir kasse og powerup`, b.won === 1 && !!b.last.res.drop && !!b.last.res.crate && b.last.s.bosses[B.id] === 1, JSON.stringify({ d: !!b.last.res.drop, c: b.last.res.crate }));
  }
});

group('Kjøpsråd: «Beste kjøp» er noe man kan kjøpe, og lønner seg', () => {
  for (let e = 0; e < ERAS.length; e++) for (const hours of [0, 0.01, 0.2]) {
    const s = midgame(e); s.money = E.incomePerSec(s) * 3600 * hours;
    for (const kind of ['b', 'u']) {
      const x = E.bestBuy(s, kind), it = (kind === 'b' ? BUILDINGS : UNITS).find((q) => q.id === x?.id);
      ok(`kapittel ${e + 1} ${kind}: finnes og er låst opp`, !!it && E.isAvailable(s, it), x?.id);
      ok(`kapittel ${e + 1} ${kind}: helt antall`, Number.isInteger(x.q) && x.q >= 1, x.q);
    }
    // har man bygd alt i bunn, frister det neste kapitlet – men det er låst
    const rich = structuredClone(s); rich.money = 1e90;
    for (const b of BUILDINGS) if (E.isAvailable(s, b)) rich.buildings[b.id] = 950;
    for (const u of UNITS) if (E.isAvailable(s, u)) rich.units[u.id] = 950;
    for (const kind of ['b', 'u']) ok(`kapittel ${e + 1} ${kind}: anbefaler aldri noe som er låst`, E.isAvailable(rich, (kind === 'b' ? BUILDINGS : UNITS).find((q) => q.id === E.bestBuy(rich, kind).id)));
    // å følge rådet skal gi mer inntekt på en time enn alltid å kjøpe det billigste
    const run = (pick) => { const q = structuredClone(s); let left = 3600, n = 0; while (left > 0 && n++ < 4000) { const id = pick(q); const cost = E.costFor('b', id, q.buildings[id] || 0, 1), inc = E.incomePerSec(q); const wait = Math.max(0, cost - q.money) / inc; if (wait > left) break; left -= wait; q.money += wait * inc - cost; q.buildings[id] = (q.buildings[id] || 0) + 1; } return E.incomePerSec(q); };
    const open = BUILDINGS.filter((b) => E.isAvailable(s, b));
    const smart = run((q) => E.bestBuy(q, 'b').id), cheap = run((q) => open.reduce((a, b) => (E.costFor('b', b.id, q.buildings[b.id] || 0, 1) < E.costFor('b', a.id, q.buildings[a.id] || 0, 1) ? b : a)).id);
    ok(`kapittel ${e + 1}: rådet slår det billigste`, smart >= cheap, `${smart.toPrecision(3)} mot ${cheap.toPrecision(3)}`);
  }
});

group('Lagring: gamle og ødelagte lagringer åpnes trygt', () => {
  const old = JSON.parse(readFileSync(here('save-v1.json'), 'utf8'));
  const s = E.restore(structuredClone(old));
  ok('ny versjon', s.v === E.SAVE_VERSION);
  ok('navn, kapittel og områder er med', s.name === old.name && s.era === old.era && Object.keys(s.conquered).length === Object.keys(old.conquered).length);
  for (const k in old.buildings) ok('ingen mister ' + k, (s.buildings[k] || 0) >= old.buildings[k], s.buildings[k]);
  ok('edelstener og skins er med', s.gems === old.gems && Object.keys(old.skins.owned).every((k) => s.skins.owned[k]));
  const next = E.chosenTarget(s) || regionsOfEra(s.era).find((r) => !s.conquered[r.id]);
  ok('neste kamp kan vinnes, men ikke gratis', E.battlePower(s, next) / E.battleDef(s, next) > 0.8, (E.battlePower(s, next) / E.battleDef(s, next)).toFixed(2));
  const again = E.restore(JSON.parse(JSON.stringify(s)));
  ok('flyttes bare én gang', JSON.stringify(again.buildings) === JSON.stringify(s.buildings) && JSON.stringify(again.units) === JSON.stringify(s.units));
  for (const junk of [{}, { era: 99 }, { era: -3, money: 'tull' }, { buildings: null, units: 5, conquered: [], stats: 7 }, { v: 2, missions: 'x', trophies: null, paper: NaN, settings: null }, { money: 1e400, gems: null, skins: [], crates: 'nei' }]) {
    let r = null; try { r = E.restore(structuredClone(junk)); E.incomePerSec(r); E.armyPower(r); G.ensureMissions(r); G.checkTrophies(r); E.bestBuy(r, 'b'); } catch (e) { ok('ødelagt lagring ' + JSON.stringify(junk), false, e.message); continue; }
    ok('gyldige tall av ' + JSON.stringify(junk), Number.isFinite(r.money) && Number.isFinite(r.gems) && Number.isFinite(E.incomePerSec(r)) && r.era >= 0 && r.era < ERAS.length, `${r.money} ${r.gems} ${r.era}`);
  }
  const full = midgame(6, 99); full.trophies = { x: 1 }; full.paper = 61; full.flags.note = 1; full.missions.done = 12;
  const p = E.prestigeReset(full);
  ok('nytt univers: trofeer, avis og oppdrag følger med, resten starter på nytt', p.prestige === 1 && p.trophies.x === 1 && p.paper === 61 && p.flags.note === 1 && p.missions.done === 12 && p.era === 0 && !Object.keys(p.conquered).length);
});

group('Michigan angriper', () => {
  const both = (n, x) => ok(`${n}: på begge språk`, x && x.nb && x.en && !/[æøå]/i.test(x.en), JSON.stringify(x));
  for (const c of RS.CARDS) { ok(`${c.id}: har tekst og tegning`, CARD_TXT[c.id]?.length === 2 && /<svg/.test(raidCardArt(c.id)) && !/undefined|NaN/.test(raidCardArt(c.id))); CARD_TXT[c.id].forEach((x) => both(c.id, x)); }
  Object.entries(FOE_TIP).forEach(([k, x]) => both(k, x)); BOSS_NAMES.forEach((x, i) => both('sjef ' + i, x)); Object.entries(RAID_TXT).forEach(([k, x]) => both(k, x));
  for (const g of ['drip', 'buckeye', 'zorgon']) for (const k of ['start', 'hurt', 'boss', 'card', 'win', 'lose']) both(`${g} ${k}`, RAID_SAY[g][k]);
  ERAS.forEach((_, e) => { for (const k of ['grunt', 'runner', 'brute', 'bomb', 'flyer', 'shield', 'bare']) ok(`tegning ${k} i kapittel ${e + 1}`, !/undefined|NaN/.test(RAID_ART[k](e)) && ERA_HAT[e]); });
  const play = (seed, { bot = { react: 0.3, err: 18 }, stop = 60, H = 620 } = {}) => {
    const g = RS.createRaid({ H, rnd: seeded(seed) }), kinds = new Set(), b = { ...bot }; let odd = '', boss = 0; g.start();
    while (g.phase !== 'over' && g.t < 900 && g.cleared < stop) {
      if (bot) RS.botStep(g, 1 / 40, b); g.step(1 / 40);
      for (const e of g.ev) { if (e.k === 'spawn') { kinds.add(e.f.k); if (e.f.k === 'boss') boss++; } if (e.k === 'kill' && !(e.share >= 0 && e.share <= 1)) odd ||= 'andel ' + e.share; } g.ev.length = 0;
      if (!odd && (g.hearts > g.max || g.hearts < 0 || !Number.isFinite(g.ang) || g.foes.some((f) => !Number.isFinite(f.x + f.y + f.hp)) || g.shots.length > 160 || g.foes.length > 90)) odd = JSON.stringify([g.wave, g.hearts, g.max, g.ang, g.shots.length, g.foes.length]);
      if (g.phase === 'cards') { if (g.offer.length !== 3 || new Set(g.offer).size !== 3 || g.offer.some((id) => (g.cards[id] || 0) >= RS.CARD_BY_ID[id].max)) odd ||= 'kort ' + g.offer; if (g.pick('finnesikke')) odd ||= 'godtok et kort som ikke finnes'; g.pick(g.offer[seed % 3]); }
    }
    return { g, kinds, odd, boss };
  };
  const runs = Array.from({ length: 24 }, (_, i) => play(i * 97 + 5)), waves = runs.map((r) => r.g.cleared).sort((a, b) => a - b);
  ok('ingenting blir ugyldig underveis', runs.every((r) => !r.odd), runs.map((r) => r.odd).filter(Boolean)[0]);
  ok('de fleste redder byen', waves.filter((w) => w >= RS.GOAL).length >= 20, waves.join()); ok('men det er ikke uendelig', waves.at(-1) < 26 && waves[12] <= 15, waves.join());
  ok('alle typene dukker opp', Object.keys(RS.FOES).every((k) => runs.some((r) => r.kinds.has(k))), [...new Set(runs.flatMap((r) => [...r.kinds]))].join());
  ok('sjefen kommer hver femte bølge', runs.every((r) => r.boss === Math.floor(r.g.wave / RS.GOAL)));
  const still = Array.from({ length: 8 }, (_, i) => play(i + 3, { bot: null }).g.cleared); ok('man må sikte selv', still.every((w) => w < RS.GOAL), still.join());
  for (const H of [500, 620, 760]) { const w = Array.from({ length: 10 }, (_, i) => play(i * 31 + 7, { H }).g.cleared), a = w.reduce((x, y) => x + y, 0) / w.length; ok(`like vanskelig på en skjerm som er ${H} høy`, a > 6 && a < 14, a.toFixed(1)); }
  const g = RS.createRaid({ rnd: seeded(4) }); g.start(); while (g.phase !== 'over' && g.t < 200) g.step(1 / 30); ok('nye hjerter etter en video', g.phase === 'over' && g.revive(3) && g.hearts === 3 && g.phase === 'wave' && !g.revive(3));
});
group('dyrene', () => {
  const both = (n, x) => ok(`${n}: på begge språk`, x && x.nb && x.en && !/[æøå]/i.test(x.en) && holes(x.nb) === holes(x.en), JSON.stringify(x));
  Object.entries(PT.PET_TXT).forEach(([k, x]) => both(k, x)); Object.entries(PT.BONUS_TXT).forEach(([k, x]) => both('bonus ' + k, x));
  for (const p of PT.PETS) {
    for (const k of ['name', 'kind', 'text', 'get']) both(`${p.id} ${k}`, p[k]);
    ok(`${p.id}: tre ting å si`, p.say.length === 3); p.say.forEach((x) => both(`${p.id} sier`, x));
    const art = [1, 4, 7, 10].map((l) => petArt(p.id, l)); ok(`${p.id}: er tegnet, og skjerf, kappe og krone synes`, art.every((a) => /<svg/.test(a) && !/undefined|NaN/.test(a)) && new Set(art).size === 4);
    ok(`${p.id}: har noe å kaste`, /<svg/.test(petAmmo(p.throw)) && !/undefined|NaN/.test(petAmmo(p.throw))); ok(`${p.id}: har en bonus som finnes`, !!PT.BONUS_TXT[p.bonus[0]] && PT.petBonusPct(p, 1) >= 1);
  }
  // hvem som dukker opp, og når
  const ready = (f) => { const s = E.newState('Lima'); f(s); return PT.petReady(s).map((p) => p.id).join(); }, owned = (...ids) => { const s = E.newState('Lima'); ids.forEach((id) => PT.adopt(s, id)); return s; };
  ok('ingen dyr i et nytt spill', ready(() => {}) === ''); ok('den første kommer etter første seier', ready((s) => { s.stats.won = 1; }) === 'corndog');
  for (const [region, b] of Object.entries(BOSS.BOSSES)) { const kid = PT.PETS.find((p) => p.how.boss === b.id)?.id; ok(`${b.id}: ungen kommer når sjefen er slått`, !!kid && ready((s) => { s.bosses[b.id] = 1; }) === kid); ok(`${b.id}: også i gamle lagringer, fra før sjefene fantes`, ready((s) => { s.conquered[region] = true; }) === kid); }
  ok('kalven kommer med 50 av bygningen', ready((s) => { s.buildings.cow = 49; }) === '' && ready((s) => { s.buildings.cow = 50; }) === 'calf'); ok('vaskebjørnen kommer når tre tyver er tatt', ready((s) => { s.stats.hp_thief = 2; }) === '' && ready((s) => { s.stats.hp_thief = 3; }) === 'raccoon'); ok('jerven kommer etter fem bølger', ready((s) => { s.raid.best = 4; }) === '' && ready((s) => { s.raid.best = 5; }) === 'jerv');
  const cap = PT.PET_BY_ID.capy, s1 = owned('goose'); s1.gems = cap.how.gems - 1; ok('kapybaraen koster edelstener', !PT.buyPet(s1, 'capy') && !PT.petLevel(s1, 'capy')); s1.gems++; ok('og kjøpes én gang', PT.buyPet(s1, 'capy') && s1.gems === 0 && !PT.buyPet(s1, 'capy') && PT.petLevel(s1, 'capy') === 1); ok('bare den kan kjøpes', !PT.buyPet({ ...E.newState('x'), gems: 9999 }, 'eagle'));
  ok('alle har en måte å få dem på', PT.PETS.every((p) => Object.keys(p.how).length === 1) && new Set(PT.PETS.map((p) => p.id)).size === 12); ok('den første blir favoritten', owned('walrus', 'goose').pet === 'walrus');
  // mat og klapp
  const f = owned('goose'); ok('uten dyr får man ingen godbiter', PT.addTreats(E.newState('x'), 5) === 0); f.treats = 200; let ups = 0, fed = 0; for (let i = 0; i < 300; i++) { const r = PT.feedPet(f, 'goose'); if (r) fed++; if (r === 'level') ups++; }
  ok('95 godbiter til nivå 10, og ikke en til', fed === 95 && ups === 9 && f.treats === 105 && PT.petLevel(f, 'goose') === 10 && !PT.canLevel(f) && f.stats.fed === 95, `${fed} ${ups}`); ok('man kan ikke mate et dyr man ikke har', !PT.feedPet(f, 'eagle'));
  const t0 = 1e12, g = owned('goose'); ok('et klapp gir en godbit hver tredje time', PT.patPet(g, 'goose', t0) === 1 && PT.patPet(g, 'goose', t0 + 60e3) === 0 && PT.patPet(g, 'goose', t0 + PT.PAT_MS) === 1 && g.treats === 2 && g.stats.pats === 3); g.gems = 20; ok('pakken med godbiter', PT.buyTreats(g) && g.treats === 12 && g.gems === 5 && !PT.buyTreats(g));
  // hver bonus virker i motoren, og er akkurat så stor som det står
  const now = Date.now(), base = midgame(2, 3), top = (kind) => { const s = structuredClone(base), p = PT.PETS.find((p) => p.bonus[0] === kind); s.pets = { [p.id]: { l: 10, f: 0, at: 0 } }; return [s, p.bonus[1] * 10]; };
  const calc = { tap: (s) => E.tapValue(s, now), income: (s) => E.incomePerSec(s, now), army: (s) => E.armyPower(s), bubble: (s) => { const m = s.money; E.collectBubble(s, false, now); return s.money - m; }, offline: (s) => { s.lastSeen = now - 3600e3; return E.offlineGain(s, now).earned; } };
  for (const k in calc) { const [s, b] = top(k), q = calc[k](s) / calc[k](structuredClone(base)); ok(`bonus: ${k}`, Math.abs(q - 1 - b) < 1e-6, `${q.toFixed(4)}, ventet ${1 + b}`); }
  const [za, zb] = top('all'); ok('bonus: inntekt og hær samtidig', Math.abs(calc.income(za) / calc.income(base) - 1 - zb) < 1e-6 && Math.abs(calc.army(za) / calc.army(base) - 1 - zb) < 1e-6);
  const r = regionsOfEra(2)[3], def = r.def, fight = (s, seed) => { s = structuredClone(s); const rnd = seeded(seed), prep = E.prepareBattle(s, r.id, 'normal', rnd); E.finishAuto(prep); return { prep, res: E.resolveBattle(s, prep, {}, rnd), s }; }, sum = (o) => Object.values(o || {}).reduce((a, n) => a + n, 0); r.def = E.armyPower(base) / 3;
  { const [s, b] = top('loot'), a = fight(s, 7).res, c = fight(base, 7).res; ok('bonus: krigsbytte', a.win && c.win && Math.abs(a.spoils / c.spoils - 1 - b) < 0.01, `${(a.spoils / c.spoils).toFixed(3)}, ventet ${1 + b}`); }
  { const [s, b] = top('troops'), many = (x) => { x = structuredClone(x); for (const u in x.units) x.units[u] *= 400; r.def = E.armyPower(x) / 3; return sum(fight(x, 7).res.lost); }, q = many(s) / many(base); ok('bonus: færre falne', Math.abs(1 - q - b) < 0.02, `${q.toFixed(3)}, ventet ${1 - b}`); r.def = E.armyPower(base) / 3; }
  { const [s, b] = top('warn'), w = (x) => fight(x, 7).prep.warnMs; ok('bonus: tid til å reagere', Math.abs(w(s) / w(base) - 1 - b) < 0.01, `${w(s)} mot ${w(base)}`); }
  { const [s, b] = top('drop'), n = 1500, hit = (x) => { let k = 0; for (let i = 0; i < n; i++) if (fight(x, i * 13 + 5).res.drop) k++; return k / n; }, q = hit(s) - hit(base); ok('bonus: sjanse for powerup', Math.abs(q - b) < 0.045, `${q.toFixed(3)}, ventet ${b}`); }
  { const s = owned('goose'); Object.assign(s, { era: base.era, units: base.units, buildings: base.buildings, conquered: base.conquered }); const a = fight(s, 7); ok('en seier gir en godbit, men bare når man har dyr', a.res.treats === 1 && a.s.treats === 1 && fight(base, 7).res.treats === 0, JSON.stringify([a.res.treats, a.s.treats])); } r.def = def;
  ok('kastene avgjør ikke kampen alene', PT.petHit(10) * (18000 / PT.PET_EVERY_MS) < 0.3, PT.petHit(10));
  // lagring
  const s = midgame(6, 99); s.pets = { goose: { l: 5, f: 2, at: 123 }, capy: { l: 10, f: 0, at: 0 } }; s.pet = 'capy'; s.treats = 7; const same = (x) => JSON.stringify([x.pets, x.pet, x.treats]) === JSON.stringify([s.pets, s.pet, s.treats]);
  ok('dyrene lagres', same(E.restore(JSON.parse(JSON.stringify(s))))); ok('dyrene blir med til et nytt univers', same(E.prestigeReset(structuredClone(s))));
  const j = E.restore({ ...JSON.parse(JSON.stringify(s)), pets: { goose: { l: 99, f: -4, at: 'x' }, finnesikke: { l: 3 }, calf: 'tull', eagle: { l: 2.9, f: 50 } }, pet: 'finnesikke', treats: -5 }); ok('ødelagte dyr ryddes opp i', JSON.stringify(j.pets) === JSON.stringify({ goose: { l: 10, f: 0, at: 0 }, eagle: { l: 2, f: 2, at: 0 } }) && j.pet === 'goose' && j.treats === 0, JSON.stringify([j.pets, j.pet, j.treats]));
  for (const bad of [null, 5, 'x', [], { goose: null }]) ok('tåler ' + JSON.stringify(bad), JSON.stringify(E.restore({ pets: bad, pet: 7, treats: 'mange' }).pets) === '{}');
});
group('tegneserien', () => {
  const both = (n, x) => ok(`${n}: på begge språk`, typeof x === 'string' || (x && x.nb && x.en && !/[æøå]/i.test(x.en)), JSON.stringify(x)), all = (x) => (typeof x === 'string' || x.nb ? [x] : [x.drip, x.buckeye, x.zorgon]);
  ok('én stripe per kapittel, én når galaksen er vunnet og én i et nytt univers', CX.STRIPS.length === ERAS.length + 2); Object.entries(CX.COMIC_TXT).forEach(([k, x]) => both(k, x));
  const room = { 6: 46, 4: 30, 3: 18, 2: 10 }; // så mange tegn får plass på én linje i den gule ruta
  CX.STRIPS.forEach((c, i) => {
    let w = 0, rows = 0; for (const p of c.p) { w += p.w; if (w === 6) { rows++; w = 0; } } ok(`stripe ${i + 1}: tre fulle rader`, rows === 3 && w === 0, `${rows} rader, ${w} til overs`);
    for (const p of c.p) { for (const [x] of p.say || []) all(x).forEach((q) => both(`stripe ${i + 1}`, q)); if (p.cap) { both(`stripe ${i + 1}`, p.cap[0]); ok(`stripe ${i + 1}: teksten får plass på én linje`, Math.max(p.cap[0].nb.length, p.cap[0].en.length) <= room[p.w], `${p.cap[0].nb} (${p.cap[0].nb.length}) / ${p.cap[0].en} (${p.cap[0].en.length})`); } if (p.fx) both(`stripe ${i + 1}`, p.fx[0]); }
    for (const lang of ['nb', 'en']) for (const gen of ['drip', 'buckeye', 'zorgon']) { const h = CX.comicHTML(i, lang, gen), m = h.match(/undefined|NaN|\[object|>null/); ok(`stripe ${i + 1} (${lang}, ${gen}): alle rutene er tegnet`, !m && h.split('class="cx-panel"').length - 1 === c.p.length && (lang === 'nb' || !/[æøå]|SLUTTER|BEGYNNER/i.test(h)), m ? h.slice(m.index - 60, m.index + 30) : ''); }
  });
  const seen = (f) => { const s = E.newState('Lima'); f(s); return CX.STRIPS.map((_, i) => (CX.comicSeen(s, i) ? i : '')).join(''); };
  ok('man kan bare lese det man har opplevd', seen(() => {}) === '0' && seen((s) => { s.era = 3; }) === '0123' && seen((s) => { s.era = 6; s.finished = true; }) === '01234567' && seen((s) => { s.prestige = 1; }) === '012345678');
});
group('vrier', () => {
  const bosses = ERAS.map((_, e) => regionsOfEra(e).at(-1).id);
  for (const x of TWISTS) {
    for (const k of ['name', 'how', 'long']) { ok(`${x.id}: ${k} på begge språk`, x[k].nb && x[k].en && x[k].nb !== x[k].en); ok(`${x.id}: ${k} har ikke norske tegn på engelsk`, !/[æøå]/i.test(x[k].en), x[k].en); }
    ok(`${x.id}: vises i kampen uten å bli for lang`, x.how.nb.length <= 46 && x.how.en.length <= 46, x.how.nb.length + '/' + x.how.en.length);
    ok(`${x.id}: finnes på minst fire områder`, TWIST_REGIONS.filter((r) => twistOf(r) === x).length >= 4);
    ok(`${x.id}: har et merke`, /<svg/.test(twistIcon(x.id)) && !/undefined|NaN/.test(twistIcon(x.id)));
  }
  for (const id of TWIST_REGIONS) ok(`${id}: finnes og er ikke en sjef eller en av de to første`, REGIONS.some((r) => r.id === id) && !bosses.includes(id) && !['lima', 'dayton'].includes(id));
  ERAS.forEach((_, e) => { const l = regionsOfEra(e).slice(0, -1), n = l.filter((r) => twistOf(r)).length; ok(`kapittel ${e + 1}: vrier i minst to områder, men ikke i alle`, n >= 2 && (n < l.length || e > 3), `${n} av ${l.length}`); });
});
console.log(bad ? `\n${bad} av ${count} sjekker feilet` : `\nAlle ${count} sjekker ok`);
process.exit(bad ? 1 : 0);
