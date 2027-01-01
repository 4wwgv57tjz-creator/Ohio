// Oppdrag og trofeer – ren logikk uten DOM, så den kan testes i Node.
//
// Oppdrag: tre om gangen, små ting å gjøre akkurat nå. Hvert gir edelstener, og hvert femte gir en kasse.
// Trofeer: varer for alltid. Hvert trofé gir +1 % inntekt (TROPHY_PCT i engine.js), også etter prestisje.
// Framgangen regnes ut fra tellerne i s.stats og resten av lagringen, så ingenting må «meldes inn» når noe skjer.
import * as E from './engine.js';
import { BUILDINGS, UNITS, BUILDING_BY_ID, UNIT_BY_ID, REGION_BY_ID, TACTICS, TACTIC_IDS, DOCTRINES, DOC_MAX, docCost, regionsOfEra } from './data.js';
import { RANKS, rankOf, population } from './town.js';
import { BOSSES, bossOf, bossName } from './bosses.js';
import { SKINS, addCrate, cratesOwned } from './cosmetics.js';

const sum = (o) => Object.values(o || {}).reduce((a, n) => a + (n || 0), 0);
const stat = (k) => (s) => s.stats[k] || 0;
const pick = (rnd, xs) => xs[Math.min(xs.length - 1, Math.floor(rnd() * xs.length))];
const fighting = (s) => !s.finished && !E.eraComplete(s);
// runder av til to gjeldende sifre, så oppdraget sier «Tjen $12 000» og ikke «Tjen $11 873»
const neat = (v) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.ceil(v / p) * p; };

// Neste dobling som er innen rekkevidde for en av de nyeste tingene du eier
function nearMilestones(s, kind) {
  const bag = kind === 'b' ? s.buildings : s.units, purse = s.money + E.incomePerSec(s) * 420;
  return (kind === 'b' ? BUILDINGS : UNITS).filter((x) => x.era <= s.era && x.era >= s.era - 1 && bag[x.id] > 0)
    .map((x) => ({ id: x.id, at: E.nextMilestone(bag[x.id]), have: bag[x.id] }))
    .filter((x) => x.at && x.at - x.have >= 2 && E.costFor(kind, x.id, x.have, x.at - x.have) <= purse);
}
const steps = (rnd, list) => { const [n, gems] = pick(rnd, list); return { n, gems }; };

// ---------- oppdragene ----------
// w: hvor ofte det trekkes   ok: om det passer nå   make: antall og belønning   val: telleren   abs: teller fra null, ikke fra nå
// go: hvor «Gå dit» fører    text: {n} = antall, {x} = navnet på tingen
export const MISSIONS = [
  { id: 'build', w: 3, ico: 'build', go: 'build', ok: () => true, val: stat('built'), make: (s, r) => steps(r, s.era ? [[15, 5], [25, 7], [40, 9]] : [[6, 4], [10, 5], [15, 7]]), text: { nb: 'Kjøp {n} bygninger', en: 'Buy {n} buildings' } },
  { id: 'train', w: 3, ico: 'army', go: 'army', ok: () => true, val: stat('trained'), make: (s, r) => steps(r, s.era ? [[15, 5], [25, 7], [40, 9]] : [[6, 4], [10, 5], [15, 7]]), text: { nb: 'Skaff {n} nye soldater og kjøretøy', en: 'Recruit {n} new troops' } },
  { id: 'have', w: 3, abs: true, ico: 'boost', go: 'build', ok: (s) => nearMilestones(s, 'b').length > 0, val: (s, a) => s.buildings[a] || 0, make: (s, r) => { const x = pick(r, nearMilestones(s, 'b')); return { n: x.at, arg: x.id, gems: 8 }; }, x: (a) => BUILDING_BY_ID[a].name, text: { nb: 'Ha {n} × {x}', en: 'Own {n} × {x}' } },
  { id: 'haveu', w: 2, abs: true, ico: 'boost', go: 'army', ok: (s) => nearMilestones(s, 'u').length > 0, val: (s, a) => s.units[a] || 0, make: (s, r) => { const x = pick(r, nearMilestones(s, 'u')); return { n: x.at, arg: x.id, gems: 8 }; }, x: (a) => UNIT_BY_ID[a].name, text: { nb: 'Ha {n} × {x}', en: 'Own {n} × {x}' } },
  { id: 'win', w: 4, ico: 'swords', go: 'map', ok: fighting, val: stat('won'), make: (s, r) => steps(r, [[1, 5], [2, 9], [3, 13]]), one: { nb: 'Vinn en kamp', en: 'Win a battle' }, text: { nb: 'Vinn {n} kamper', en: 'Win {n} battles' } },
  { id: 'star', w: 2, ico: 'star', go: 'map', ok: fighting, val: stat('stars3'), make: (s, r) => steps(r, [[1, 8], [2, 14]]), one: { nb: 'Vinn en kamp med tre stjerner', en: 'Win a battle with three stars' }, text: { nb: 'Vinn {n} kamper med tre stjerner', en: 'Win {n} battles with three stars' } },
  { id: 'tactic', w: 1.5, ico: 'map', go: 'map', ok: (s) => fighting(s) && s.stats.won >= 3, val: (s, a) => s.stats['w_' + a] || 0, make: (s, r) => ({ n: 1, arg: pick(r, TACTIC_IDS.slice(1)), gems: 8 }), x: (a) => TACTICS[a].name, text: { nb: 'Vinn en kamp med taktikken {x}', en: 'Win a battle using {x}' } },
  { id: 'block', w: 1.5, ico: 'shield', go: 'map', ok: (s) => fighting(s) && s.era >= 1, val: stat('blocked'), make: (s, r) => steps(r, [[2, 6], [4, 10]]), text: { nb: 'Stopp {n} spesialangrep i kamp', en: 'Stop {n} special attacks in battle' } },
  { id: 'boss', w: 6, abs: true, ico: 'crown', go: 'map', ok: (s) => fighting(s) && !!bossLeft(s), val: (s, a) => (s.conquered[a] ? 1 : 0), make: (s) => ({ n: 1, arg: bossLeft(s), gems: 20 }), x: (a, s) => bossName(bossOf(a), s.general), text: { nb: 'Slå {x}', en: 'Defeat {x}' } },
  { id: 'tap', w: 2, ico: 'tap', go: 'base', ok: () => true, val: stat('taps'), make: (s, r) => steps(r, [[60, 3], [120, 5], [200, 7]]), text: { nb: 'Trykk {n} ganger på hovedkvarteret', en: 'Tap the headquarters {n} times' } },
  { id: 'crit', w: 1.5, ico: 'boom', go: 'base', ok: () => true, val: stat('crits'), make: (s, r) => steps(r, [[4, 4], [8, 6], [12, 8]]), text: { nb: 'Få {n} kritiske treff', en: 'Land {n} critical hits' } },
  { id: 'combo', w: 1.5, ico: 'tap', go: 'base', ok: () => true, val: (s, a) => s.stats['combo' + a] || 0, make: (s, r) => { const [arg, gems] = pick(r, [[2, 4], [3, 6], [4, 9]]); return { n: 1, arg, gems }; }, x: (a) => { const m = '×' + E.COMBO_TIERS[a].m; return { nb: m.replace('.', ','), en: m }; }, text: { nb: 'Trykk deg opp i {x}-kombo', en: 'Tap your way to a {x} combo' } },
  { id: 'bub', w: 2.5, ico: 'coin', go: 'base', ok: (s) => sum(s.buildings) > 0, val: stat('bubbles'), make: (s, r) => steps(r, [[4, 4], [8, 6]]), text: { nb: 'Hent {n} mynter i byen', en: 'Collect {n} coins in town' } },
  { id: 'earn', w: 2, ico: 'coin', go: 'build', cash: true, ok: (s) => E.incomePerSec(s) > 5, val: (s) => s.totalEarned, make: (s, r) => { const [secs, gems] = pick(r, [[180, 5], [300, 7], [420, 9]]); return { n: neat(E.baseIncome(s) * E.incomeMult(s) * secs), gems }; }, text: { nb: 'Tjen {n}', en: 'Earn {n}' } },
  { id: 'event', w: 1.5, ico: 'info', go: 'base', ok: (s) => s.stats.playTime > 150, val: stat('events'), make: () => ({ n: 1, gems: 8 }), text: { nb: 'Hjelp en som roper utenfor basen', en: 'Help someone calling outside the base' } },
  { id: 'feed', w: 2, ico: 'treat', go: 'base', ok: (s) => Object.values(s.pets || {}).some((p) => p.l < 10), val: stat('fed'), make: (s, r) => steps(r, [[2, 4], [5, 7]]), one: { nb: 'Gi et kjæledyr en godbit', en: 'Give a pet a treat' }, text: { nb: 'Gi kjæledyrene {n} godbiter', en: 'Give your pets {n} treats' } },
  { id: 'raidw', w: 2, ico: 'target', go: 'base', ok: (s) => (s.raid?.n || 0) > 0, val: stat('raidWaves'), make: (s, r) => steps(r, [[3, 5], [6, 9]]), one: { nb: 'Slå en bølge med maiskanonen', en: 'Beat a wave with the corn cannon' }, text: { nb: 'Slå {n} bølger med maiskanonen', en: 'Beat {n} waves with the corn cannon' } },
  { id: 'happ', w: 2, ico: 'boom', go: 'base', ok: (s) => (s.stats.happ || 0) > 0, val: stat('happ'), make: (s, r) => steps(r, [[1, 5], [2, 9]]), one: { nb: 'Ordne opp i et påfunn i byen', en: 'Sort out a happening in town' }, text: { nb: 'Ordne opp i {n} påfunn i byen', en: 'Sort out {n} happenings in town' } },
  { id: 'greet', w: 1, ico: 'star', go: 'base', ok: () => true, val: stat('greets'), make: (s, r) => steps(r, [[3, 3], [6, 5]]), text: { nb: 'Hils på {n} innbyggere i byen', en: 'Say hi to {n} townsfolk' } },
  { id: 'crate', w: 1.5, ico: 'crate', go: 'shop', ok: (s) => cratesOwned(s) > 0, val: (s) => s.crates.opened, make: () => ({ n: 1, gems: 4 }), text: { nb: 'Åpne en skin-kasse', en: 'Open a skin crate' } },
  { id: 'school', w: 2, ico: 'medal', go: 'school', ok: (s) => DOCTRINES.some((d) => E.docLevel(s, d.id) < DOC_MAX && (s.medals || 0) >= docCost(E.docLevel(s, d.id))), val: stat('drills'), make: () => ({ n: 1, gems: 6 }), text: { nb: 'Lær noe nytt på Krigsskolen', en: 'Learn something new at the War School' } },
  { id: 'tapup', w: 1.5, ico: 'tap', go: 'base', ok: (s) => s.tapLevel < E.TAP_MAX && E.tapCost(s.tapLevel) <= s.money + E.incomePerSec(s) * 300, val: (s) => s.tapLevel, make: () => ({ n: 1, gems: 5 }), text: { nb: 'Oppgrader trykk-kraften', en: 'Upgrade your tap power' } },
  { id: 'rank', w: 3, abs: true, ico: 'flag', go: 'build', ok: (s) => { const p = population(s), k = RANKS[rankOf(p) + 1]; return !!k && p >= k.at * 0.4; }, val: population, make: (s) => { const i = rankOf(population(s)) + 1; return { n: RANKS[i].at, arg: i, gems: 12 }; }, x: (a) => RANKS[a].name, text: { nb: 'La byen vokse: {x}', en: 'Grow your town: {x}' } },
];
export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
// Sjefen i kapittelet, når det er høyst tre områder igjen
function bossLeft(s) {
  const left = regionsOfEra(s.era).filter((r) => !s.conquered[r.id]);
  const b = left.find((r) => bossOf(r.id));
  return b && left.length <= 3 ? b.id : '';
}

export const MISSION_SLOTS = 3;
export const CHEST_EVERY = 5; // hvert femte oppdrag gir en kasse
export const SWAP_MS = 3 * 60 * 1000;
export const chestFor = (n) => (n % 20 === 0 ? 'gold' : 'wood');
// De tre første er alltid de samme, så nye spillere blir kjent med byen, byggingen og kartet
const FIRST = [{ id: 'build', n: 5, gems: 5 }, { id: 'bub', n: 3, gems: 5 }, { id: 'win', n: 1, gems: 5 }];

function create(s, id, spec) {
  const m = MISSION_BY_ID[id];
  const out = { id, n: spec.n, gems: spec.gems, from: m.abs ? 0 : m.val(s, spec.arg) };
  if (spec.arg !== undefined) out.arg = spec.arg;
  return out;
}
export function newMission(s, rnd = Math.random) {
  const ms = s.missions, busy = new Set(ms.list.filter(Boolean).map((m) => m.id));
  const first = FIRST[ms.given || 0];
  ms.given = (ms.given || 0) + 1;
  if (first && s.era === 0 && !busy.has(first.id)) return create(s, first.id, first);
  const recent = new Set(ms.last);
  let pool = MISSIONS.filter((m) => !busy.has(m.id) && !recent.has(m.id) && m.ok(s));
  if (!pool.length) pool = MISSIONS.filter((m) => !busy.has(m.id) && m.ok(s));
  let r = rnd() * pool.reduce((a, m) => a + m.w, 0);
  const m = pool.find((x) => (r -= x.w) <= 0) || pool[pool.length - 1];
  return create(s, m.id, m.make(s, rnd));
}
// Et lagret oppdrag er gyldig hvis typen finnes og tingen det handler om finnes
function valid(s, m) {
  const d = m && MISSION_BY_ID[m.id];
  if (!d || !(m.n > 0) || !Number.isFinite(m.from) || !(m.gems > 0) || m.gems > 50) return false;
  if (!d.x) return true;
  try { return !!d.x(m.arg, s); } catch { return false; }
}
// Fyller opp til tre oppdrag (nye spillere, etter prestisje og etter at noe er fjernet fra spillet)
export function ensureMissions(s, rnd = Math.random) {
  const ms = s.missions;
  ms.list = ms.list.filter((m) => valid(s, m)).slice(0, MISSION_SLOTS);
  while (ms.list.length < MISSION_SLOTS) ms.list.push(newMission(s, rnd));
  return ms.list;
}
export function missionProgress(s, m) {
  const v = m.ok ? m.n : Math.max(0, Math.min(m.n, MISSION_BY_ID[m.id].val(s, m.arg) - m.from));
  return { v, n: m.n, frac: v / m.n, done: v >= m.n - 1e-9 };
}
// Merker oppdrag som nettopp ble ferdige (så de forblir ferdige selv om tallet synker igjen), og gir dem tilbake
export function latchMissions(s) {
  const fresh = s.missions.list.filter((m) => !m.ok && missionProgress(s, m).done);
  for (const m of fresh) m.ok = 1;
  return fresh;
}
// Oppdraget som vises på basen: et som er klart, ellers det som er nærmest ferdig
export function topMission(s) {
  let best = -1, bf = -1;
  s.missions.list.forEach((m, i) => { const p = missionProgress(s, m), f = p.done ? 2 : p.frac; if (f > bf) { bf = f; best = i; } });
  return best;
}
export const missionsReady = (s) => s.missions.list.filter((m) => missionProgress(s, m).done).length;
const forget = (ms, id) => { ms.last = [...ms.last, id].slice(-4); };
export function claimMission(s, i, rnd = Math.random) {
  const ms = s.missions, m = ms.list[i];
  if (!m || !missionProgress(s, m).done) return null;
  s.gems = (s.gems || 0) + m.gems;
  ms.done++;
  const crate = ms.done % CHEST_EVERY === 0 ? chestFor(ms.done) : '';
  if (crate) addCrate(s, crate);
  forget(ms, m.id);
  ms.list[i] = null;
  ms.list[i] = newMission(s, rnd);
  return { mission: m, gems: m.gems, crate, next: ms.list[i] };
}
export const swapLeft = (s, now = Date.now()) => Math.max(0, (s.missions.swapAt || 0) - now);
export function swapMission(s, i, now = Date.now(), rnd = Math.random) {
  const ms = s.missions, m = ms.list[i];
  if (!m || swapLeft(s, now) > 0 || missionProgress(s, m).done) return null;
  ms.swapAt = now + SWAP_MS;
  forget(ms, m.id);
  ms.list[i] = null;
  ms.list[i] = newMission(s, rnd);
  return ms.list[i];
}
// Teksten på ett språk. num: slik tall skrives, cash: slik penger skrives
export function missionText(s, m, lang, num = String, cash = String) {
  const d = MISSION_BY_ID[m.id], src = (m.n === 1 && d.one) || d.text;
  const x = d.x ? d.x(m.arg, s) : null;
  return src[lang].replace('{n}', d.cash ? cash(m.n) : num(m.n)).replace('{x}', x ? x[lang] : '');
}

// ---------- trofeene ----------
// tier: 0 bronse, 1 sølv, 2 gull, 3 diamant   need: hvor mye som skal til   val: telleren   secret: skjult til du har det
export const TIER_GEMS = [5, 10, 20, 40];
const owns = (s) => Object.keys(s.skins.owned).length;
const T = (id, tier, ico, need, val, nb, en, dnb, den, extra) => ({ id, tier, ico, need, val, name: { nb, en }, desc: { nb: dnb, en: den }, ...extra });
const BOSS_LINES = {
  goose: ['Gåsestek', 'Roast goose'], eagle: ['Riksrett', 'Impeached'], walrus: ['Isen er brutt', 'The ice is broken'],
  toucan: ['Et tilbud han ikke kunne avslå', 'An offer he couldn’t refuse'], penguin: ['Kald avslutning', 'A cold finish'],
  glorp: ['Tre øyne, null sjanse', 'Three eyes, zero chance'], zorgon: ['Universet er ditt', 'The universe is yours'],
};
const pets = (s) => Object.keys(s.pets || {}).length;
export const TROPHIES = [
  T('tap1', 0, 'tap', 100, stat('taps'), 'Tommelmuskel', 'Thumb muscle', 'Trykk 100 ganger på hovedkvarteret', 'Tap the headquarters 100 times'),
  T('tap2', 1, 'tap', 2500, stat('taps'), 'Gikt i fingeren', 'Finger cramp', 'Trykk 2500 ganger', 'Tap 2,500 times'),
  T('tap3', 2, 'tap', 15000, stat('taps'), 'Bionisk pekefinger', 'Bionic finger', 'Trykk 15 000 ganger', 'Tap 15,000 times'),
  T('crit1', 0, 'boom', 25, stat('crits'), 'Au!', 'Ouch!', 'Få 25 kritiske treff', 'Land 25 critical hits'),
  T('crit2', 2, 'boom', 500, stat('crits'), 'Kirurgisk presisjon', 'Surgical precision', 'Få 500 kritiske treff', 'Land 500 critical hits'),
  T('combo', 1, 'boost', E.COMBO_TIERS[4].n, stat('bestCombo'), 'Helt i hundre', 'Absolutely buzzing', 'Trykk deg opp i ×3-kombo', 'Tap your way to a ×3 combo'),
  T('bub1', 0, 'coin', 30, stat('bubbles'), 'Myntplukker', 'Coin picker', 'Hent 30 mynter i byen', 'Collect 30 coins in town'),
  T('bub2', 2, 'coin', 600, stat('bubbles'), 'Ingen mynt er for liten', 'No coin too small', 'Hent 600 mynter i byen', 'Collect 600 coins in town'),

  T('hap1', 0, 'boom', 5, stat('happ'), 'Alt under kontroll', 'All under control', 'Ordne opp i 5 påfunn i byen', 'Sort out 5 happenings in town'),
  T('hap2', 1, 'boom', 40, stat('happ'), 'Nabovakt', 'Neighborhood watch', 'Ordne opp i 40 påfunn i byen', 'Sort out 40 happenings in town'),
  T('hap3', 3, 'boom', 200, stat('happ'), 'Ingenting overrasker deg', 'Nothing surprises you', 'Ordne opp i 200 påfunn i byen', 'Sort out 200 happenings in town'),
  T('cow', 1, 'star', 10, stat('hp_ufo'), 'Kuas beste venn', 'The cow\'s best friend', 'Stopp 10 UFO-er', 'Stop 10 UFOs'),
  T('pet1', 0, 'paw', 3, pets, 'Dyrevenn', 'Animal Friend', 'Ha 3 kjæledyr', 'Have 3 pets'),
  T('pet2', 1, 'paw', 7, pets, 'Dyrepasser', 'Zookeeper', 'Ha 7 kjæledyr', 'Have 7 pets'),
  T('pet3', 3, 'paw', 12, pets, 'Noas ark', 'Noah’s Ark', 'Ha alle de 12 kjæledyrene', 'Have all 12 pets'),
  T('pet4', 2, 'treat', 10, (s) => Math.max(0, ...Object.values(s.pets || {}).map((p) => p.l)), 'Bortskjemt', 'Spoiled Rotten', 'Mat et kjæledyr til nivå 10', 'Feed a pet to level 10'),
  T('raid1', 0, 'target', 5, (s) => s.raid?.best || 0, 'Ikke vår mais', 'Not our corn', 'Slå 5 bølger på rad med maiskanonen', 'Beat 5 waves in a row with the corn cannon'),
  T('raid2', 1, 'target', 10, (s) => s.raid?.best || 0, 'Maiskongen', 'The Corn King', 'Slå 10 bølger på rad med maiskanonen', 'Beat 10 waves in a row with the corn cannon'),
  T('raid3', 3, 'target', 15, (s) => s.raid?.best || 0, 'Michigan hvem?', 'Michigan who?', 'Slå 15 bølger på rad med maiskanonen', 'Beat 15 waves in a row with the corn cannon'),
  T('raid4', 2, 'target', 1000, stat('raidKills'), 'Jervefri sone', 'Wolverine-free zone', 'Send 1000 jerver hjem til Michigan', 'Send 1,000 wolverines home to Michigan'),
  T('tw1', 1, 'swords', 8, stat('twists'), 'Vrien', 'Twist and shout', 'Vinn 8 kamper med en vri', 'Win 8 battles with a twist'),
  T('tw2', 3, 'swords', 7, (s) => ['cows', 'drops', 'ice', 'monkey', 'wall', 'meteors', 'bubble'].filter((k) => s.stats['tww_' + k]).length, 'Sett alt', 'Seen it all', 'Vinn mot alle de sju vriene', 'Win against all seven twists'),
  T('rank1', 0, 'flag', RANKS[2].at, population, 'Bygda våkner', 'It takes a village', 'La byen din bli en landsby', 'Grow your town into a village'),
  T('rank2', 1, 'flag', RANKS[5].at, population, 'Nå er det kø', 'Now there is traffic', 'La byen din bli en ordentlig by', 'Grow your town into a real city'),
  T('rank3', 2, 'flag', RANKS[7].at, population, 'Boligkrise', 'Housing crisis', 'La byen din bli en metropol', 'Grow your town into a metropolis'),
  T('rank4', 3, 'flag', RANKS[9].at, population, 'Universets navle', 'Centre of the universe', 'La byen din bli galaktisk hovedstad', 'Grow your town into the galactic capital'),
  T('mono', 1, 'build', 100, (s) => Math.max(0, ...Object.values(s.buildings)), 'Litt ensidig', 'A bit one-sided', 'Ha 100 av samme bygning', 'Own 100 of the same building'),
  T('allb', 2, 'build', BUILDINGS.length, (s) => BUILDINGS.filter((b) => s.buildings[b.id] > 0).length, 'Full pakke', 'The full set', 'Ha minst én av alle bygningene samtidig', 'Own at least one of every building at once'),
  T('greet', 0, 'star', 25, stat('greets'), 'Folkelig', 'Down to earth', 'Hils på 25 innbyggere', 'Say hi to 25 townsfolk'),
  T('goose', 1, 'info', 10, stat('geese'), 'Gåsehvisker', 'Goose whisperer', 'Trykk på gåsa 10 ganger. Honk.', 'Tap the goose 10 times. Honk.', { secret: true }),

  T('army1', 0, 'army', 100, (s) => E.armySize(s), 'Ikke lenger bare en gjeng', 'No longer just a gang', 'Ha en hær på 100', 'Have an army of 100'),
  T('army2', 2, 'army', 800, (s) => E.armySize(s), 'Hvem lager middag til alle?', 'Who cooks for everyone?', 'Ha en hær på 800', 'Have an army of 800'),
  T('allu', 2, 'army', UNITS.length, (s) => UNITS.filter((u) => s.units[u.id] > 0).length, 'Litt av hvert', 'A bit of everything', 'Ha minst én av alle troppetypene samtidig', 'Own at least one of every troop type at once'),
  T('lost', 1, 'skull', 200, stat('unitsLost'), 'Det var ikke planen', 'That was not the plan', 'Mist 200 soldater og kjøretøy', 'Lose 200 troops'),
  T('school', 1, 'medal', 10, (s) => sum(s.doc), 'Professor i krig', 'Professor of war', 'Ha 10 nivåer på Krigsskolen', 'Have 10 levels at the War School'),

  T('win1', 0, 'swords', 1, stat('won'), 'Nybegynnerflaks', 'Beginner’s luck', 'Vinn din første kamp', 'Win your first battle'),
  T('win2', 1, 'swords', 30, stat('won'), 'Det er blitt en vane', 'It became a habit', 'Vinn 30 kamper', 'Win 30 battles'),
  T('win3', 2, 'swords', 120, stat('won'), 'Naboene har flyttet', 'The neighbours moved out', 'Vinn 120 kamper', 'Win 120 battles'),
  T('star1', 1, 'star', 10, stat('stars3'), 'Stjerneklart', 'Starry night', 'Vinn 10 kamper med tre stjerner', 'Win 10 battles with three stars'),
  T('star2', 2, 'star', 50, stat('stars3'), 'Melkeveien', 'The Milky Way', 'Vinn 50 kamper med tre stjerner', 'Win 50 battles with three stars'),
  T('perfect', 2, 'map', regionsOfEra(0).length, (s) => regionsOfEra(0).filter((r) => s.stars[r.id] >= 3).length, 'Perfekt Ohio', 'Perfect Ohio', 'Ta alle områdene i Ohio med tre stjerner', 'Take every area in Ohio with three stars'),
  T('block', 1, 'shield', 40, stat('blocked'), 'Skjoldmester', 'Shield master', 'Stopp 40 spesialangrep i kamp', 'Stop 40 special attacks in battle'),
  T('upset', 2, 'target', 1, stat('upsets'), 'Flaks er også en taktikk', 'Luck is a tactic too', 'Vinn en kamp med under 35 % vinnersjanse', 'Win a battle with less than a 35% chance'),
  T('flaw', 1, 'check', 5, stat('flawless'), 'Ikke en skramme', 'Not a scratch', 'Vinn 5 kamper uten å miste noen', 'Win 5 battles without losing anyone'),
  T('loser', 0, 'info', 1, stat('lost'), 'Også et resultat', 'Also a result', 'Tap en kamp', 'Lose a battle', { secret: true }),
  T('flee', 0, 'swap', 3, stat('retreats'), 'Taktisk tilbaketrekning', 'Tactical retreat', 'Trekk deg tilbake 3 ganger', 'Retreat 3 times'),

  ...Object.entries(BOSSES).map(([region, b], i) => {
    const line = BOSS_LINES[b.id];
    return T('boss_' + b.id, i < 2 ? 1 : i < 6 ? 2 : 3, 'crown', 1, (s) => (s.bosses && s.bosses[b.id]) || (s.conquered[region] ? 1 : 0), line[0], line[1], `Slå ${b.name.nb}`, `Defeat ${b.name.en}`, { boss: b.id });
  }),

  T('skin1', 0, 'palette', 25, owns, 'Klesskap', 'Wardrobe', 'Eie 25 skins', 'Own 25 skins'),
  T('skin2', 2, 'palette', 120, owns, 'Motehus', 'Fashion house', 'Eie 120 skins', 'Own 120 skins'),
  T('mythic', 3, 'gem', 1, (s) => SKINS.filter((k) => k.rarity === 'mythic' && s.skins.owned[k.id]).length, 'Finnes den på ordentlig?', 'Is that even real?', 'Få tak i en mytisk skin', 'Get hold of a mythic skin'),
  T('crate', 1, 'crate', 25, (s) => s.crates.opened, 'Bare én til', 'Just one more', 'Åpne 25 skin-kasser', 'Open 25 skin crates'),
  T('trade', 1, 'swap', 5, stat('trades'), 'Byttehandel', 'Swap meet', 'Bytt opp skins 5 ganger', 'Trade up skins 5 times'),

  T('event1', 0, 'info', 10, stat('events'), 'Merkelig nok', 'Strangely enough', 'Svar på 10 rare spørsmål i basen', 'Answer 10 strange questions at the base'),
  T('event2', 2, 'info', 60, stat('events'), 'Ohio-borgermester', 'Mayor of Ohio', 'Svar på 60 rare spørsmål i basen', 'Answer 60 strange questions at the base'),
  T('streak', 2, 'gift', 7, (s) => (s.daily && s.daily.streak) || 0, 'Hver eneste dag', 'Every single day', 'Hent daglig bonus 7 dager på rad', 'Claim the daily bonus 7 days in a row'),
  T('todo1', 0, 'target', 10, (s) => s.missions.done, 'Pliktoppfyllende', 'Dutiful', 'Fullfør 10 oppdrag', 'Complete 10 missions'),
  T('todo2', 2, 'target', 75, (s) => s.missions.done, 'Ferdig med lista', 'To-do list: done', 'Fullfør 75 oppdrag', 'Complete 75 missions'),
  T('rich1', 0, 'coin', 1e6, (s) => E.lifetimeEarned(s), 'Millionær', 'Millionaire', 'Tjen en million til sammen', 'Earn a million in total', { cash: true }),
  T('rich2', 2, 'coin', 1e15, (s) => E.lifetimeEarned(s), 'Tallet har sluttet å gi mening', 'The number stopped making sense', 'Tjen $1Qa til sammen', 'Earn $1Qa in total', { cash: true }),
  T('time', 1, 'clock', 5 * 3600, stat('playTime'), 'Drikk litt vann', 'Drink some water', 'Spill i fem timer til sammen', 'Play for five hours in total', { secs: true }),
  T('again1', 2, 'trophy', 1, (s) => s.prestige || 0, 'En gang til!', 'One more time!', 'Ta over universet og start på nytt', 'Take over the universe and start again'),
  T('again2', 3, 'trophy', 5, (s) => s.prestige || 0, 'Evig general', 'Eternal general', 'Nå prestisje 5', 'Reach prestige 5'),
];
export const TROPHY_BY_ID = Object.fromEntries(TROPHIES.map((x) => [x.id, x]));
export function trophyProgress(s, x) {
  const v = Math.max(0, Math.min(x.need, x.val(s) || 0));
  return { v, n: x.need, frac: v / x.need, done: !!s.trophies[x.id] };
}
export const trophiesWon = (s) => TROPHIES.filter((x) => s.trophies[x.id]).length;
// Deler ut nye trofeer og edelstenene som hører til. Gir tilbake de som er nye.
export function checkTrophies(s, now = Date.now()) {
  const fresh = TROPHIES.filter((x) => !s.trophies[x.id] && (x.val(s) || 0) >= x.need);
  for (const x of fresh) { s.trophies[x.id] = now; s.gems = (s.gems || 0) + TIER_GEMS[x.tier]; }
  return fresh;
}
// Trofeet du er nærmest (de hemmelige røper vi ikke)
export function nearestTrophy(s) {
  let best = null, bf = -1;
  for (const x of TROPHIES) { if (s.trophies[x.id] || x.secret) continue; const f = trophyProgress(s, x).frac; if (f > bf) { bf = f; best = x; } }
  return best;
}
