// Take over the world Ohio – brukergrensesnitt, spill-løkke og lagring.
import * as E from './engine.js';
import { ERAS, BUILDINGS, BUILDING_BY_ID, UNITS, REGIONS, REGION_BY_ID, UNIT_BY_ID, regionsOfEra, SPACE_HOMES, TERRAINS, CLASSES, TACTICS, TACTIC_IDS, DOCTRINES, DOC_MAX, docCost, LANE_TYPES } from './data.js';
import * as PU from './powerups.js';
import * as EV from './events.js';
import * as D from './daily.js';
import { voice } from './voice.js';
import * as C from './cosmetics.js';
import * as M from './monetize.js';
import { initSocial, social, onSocialChange, LOGIN_PROVIDERS } from './social.js';
import { formatCode } from './social-common.js';
import { MAPS } from './mapdata.js';
import * as A from './art.js';
import { t, L, fmt, money, duration, setLang, getLang } from './i18n.js';
import { sfx, unlockAudio, setSound, buzz, audioState, audioLevel, pauseAudio } from './audio.js';
import { playMusic, setMusic, muteMusic, musicTempo, musicState, SONG_IDS } from './music.js';
import { BOSSES, bossOf, bossName } from './bosses.js';
import { bossArt, throwArt } from './bossart.js';
import { sceneFor, sceneHTML, weatherFor, propArt, townFar, townSky } from './scenery.js';
import { plotsOf, townHalf, landSVG, SPOTS, PLOT_W, HQ_HALF, population, RANKS, rankOf, paperBoxSVG } from './town.js';
import { createField } from './battlefx.js';
import { createHappen, HAPPENINGS } from './happen.js';
import { HP_ART } from './happenart.js';
import { createSky, SKY_SAY } from './sky.js';
import { openRaid, raidText } from './raid.js';
import { STRIPS, COMIC_TXT, COMIC_DEFS, comicHTML, comicSeen, panelSVG } from './comics.js';
import * as PT from './pets.js';
import { petArt } from './petart.js';
import { createPets, petAmmo } from './petui.js';
import { GOAL as RAID_GOAL, waveSeconds } from './raidsim.js';
import { cannonArt, RAID_ART } from './raidart.js';
import { RAID_SAY } from './raidtext.js';
import { TWISTS, twistOf, twistIcon, createTwist, TWIST_REGIONS } from './twists.js';
import * as G from './goals.js';
import { trophyArt } from './trophyart.js';
import * as NEWS from './news.js';

const SAVE_KEY = 'totw-ohio-save-v1';
const MODES = [1, 10, 100, 'max'];
let S = null;
let tab = 'base';
let selected = null;
let modalCount = 0;
let installEvt = null;
let lastSig = {};
let nextCrate = Date.now() + 35000;
let coachTimer = 0;
let viewBox = null; // kartets synlige utsnitt [x, y, w, h]
let shopView = 'store';
let skinCat = 'army';
let mapView = 'map';
let lastBattle = null;
let topView = 'friends';
let armyView = 'units';
let showAllSkins = false;
let boardCache = { kind: '', rows: null, at: 0 };
let introGeneral = C.DEFAULT_GENERAL;
// trykk: kombo bygges opp av raske trykk og faller når man slutter
let combo = 0, lastTapAt = 0, comboShownTier = 0;
// basen: daglig bonus vises automatisk én gang per økt, generalen sier noe av og til
let dailyAutoShown = false, nextQuip = performance.now() + 18000, sayTimer = 0, sayId = 0;
// #noauto (for tester): ingen automatiske hendelser eller daglig bonus-vindu
const NOAUTO = /[?#&]noauto/.test(location.href);
// Utviklermodus: slås på ved å trykke 7 ganger på versjonen i innstillingene (eller #dev i adressen)
/* global __BUILD__, __DEV_TOOLS__ */
const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev';
const DEV_OK = typeof __DEV_TOOLS__ === 'undefined' || __DEV_TOOLS__;
const DEV_KEY = 'totw-ohio-dev';
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* privat modus */ } };
let devOn = DEV_OK && (lsGet(DEV_KEY) === '1' || /[?#&]dev\b/.test(location.href));
let devHud = devOn && lsGet(DEV_KEY + '-hud') === '1';
let devTaps = 0, devTapAt = 0, devCrit = 0, fpsAvg = 60;
const AD_GEMS = 30;
// Musikken: én låt per kapittel, og egne låter i kamp og mot sjefen. Stille på resultatskjermen, så fanfaren får plass.
const ERA_SONGS = ['ohio', 'usa', 'na', 'sa', 'world', 'solar', 'galaxy'];
let devSong = ''; // låt valgt i utviklerpanelet
function songNow() {
  if (!S) return '';
  if (devSong) return devSong;
  const ov = document.querySelector('.battle');
  if (ov) return ov.classList.contains('ending') || ov.classList.contains('done') ? '' : ov.dataset.song;
  return ERA_SONGS[S.era] || '';
}
const music = () => playMusic(songNow());
const AD_GEMS_PER_DAY = 8;
const FREE_CRATE_COOLDOWN = 30 * 60 * 1000;
const TIME_SKIPS = [{ id: 'skip1', hours: 1, gems: 120 }, { id: 'skip4', hours: 4, gems: 400 }];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ico = (n, c) => A.icon(n, c);
const pm = () => E.prestigeMult(S);
const fill = (str, vars) => { let out = str; if (vars) for (const k in vars) out = out.split('{' + k + '}').join(vars[k]); return out; };
// Replikk fra generalen hvis den har en egen (General Drip snakker slang), ellers standardteksten
const say = (key, fallbackKey, vars) => { const v = S && voice(S.general, key); return v ? fill(L(v), vars) : t(fallbackKey, vars); };

// ---------------- lagring ----------------
function loadSave() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) return JSON.parse(raw); } catch { /* blokkert lagring */ }
  return null;
}
function persist() {
  if (!S) return;
  S.lastSeen = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* blokkert lagring */ }
}

// ---------------- hjelpere ----------------
function chanceClass(c) { return c >= 1 ? 'c-sure' : c >= 0.7 ? 'c-good' : c >= 0.4 ? 'c-risky' : c > 0 ? 'c-bad' : 'c-none'; }
function chanceLabel(c) { return c >= 1 ? t('chance_sure') : c >= 0.7 ? t('chance_good') : c >= 0.4 ? t('chance_risky') : c > 0 ? t('chance_bad') : t('chance_none'); }
const pct = (c) => Math.round(c * 100) + '%';
const buyMode = () => (MODES.includes(S.settings.buyMode) ? S.settings.buyMode : 1);
function itemArt(it) { return BUILDINGS.includes(it) ? A.buildingArt(it.id) : A.unitArt(it.id, 'me'); }

const ALIEN_COLORS = ['#7be07b', '#ff9ed2', '#8fd3ff', '#ffd23f', '#b38cff'];
const UFO_COLORS = ['#ff5dd6', '#56e0ff', '#ffd23f'];
// Bildet av fienden på kort og kart: sjefen hvis området har en, ellers en av soldatene
function enemyArtFor(r) {
  const boss = bossOf(r.id);
  if (boss) return bossArt(boss.id);
  if (r.enemy === 'army') return A.unitArt(UNITS.find((u) => u.era === r.era).id, 'foe');
  if (r.enemy === 'alien') return A.enemyArt('alien', ALIEN_COLORS[r.id.length % ALIEN_COLORS.length]);
  if (r.enemy === 'ufo') return A.enemyArt('ufo', UFO_COLORS[0]);
  return A.enemyArt(r.enemy) || A.unitArt('soldier', 'foe');
}

// Merke som viser at området har en sjef (siste kamp i hvert kapittel)
const bossChip = (r) => { const b = bossOf(r.id); return b ? `<span class="boss-chip">${ico('crown')} ${t('boss_here', { b: esc(L(bossName(b, S.general))) })}</span>` : ''; };

// ---------------- skall og tema ----------------
function buildShell() {
  const tabs = [['base', 'base'], ['build', 'build'], ['army', 'army'], ['map', 'map'], ['shop', 'shop'], ['top', 'trophy']];
  $('#app').innerHTML = `
  <div class="sky-night"></div><div class="sky-glow"></div>
  <header class="hud">
    <div class="hud-card">
      <button class="hud-money" type="button" data-action="tab" data-tab="build">${ico('coin')}<span id="hud-money">$0</span><span id="hud-income">+$0/s</span></button>
      <div class="hud-stats">
        <button class="hud-stat" type="button" data-action="tab" data-tab="army">${ico('swords')}<span id="hud-power">0</span></button>
        <button class="hud-stat" type="button" data-action="tab" data-tab="shop">${ico('gem')}<span id="hud-gems">0</span></button>
      </div>
    </div>
    <button class="icon-btn" id="btn-settings" type="button" data-action="settings">${ico('gear')}</button>
    <div class="boost-bar" id="boost-bar" hidden></div>
  </header>
  <main>
    ${tabs.map(([k]) => `<section class="screen" id="scr-${k}" ${k === 'base' ? '' : 'hidden'}></section>`).join('')}
    <div id="crates"></div>
  </main>
  <nav class="tabbar">
    <div class="coach" id="coach" hidden>${A.mascot('happy', { crop: true })}<div class="coach-bubble" id="coach-text"></div></div>
    ${tabs.map(([k, i]) => `<button class="tab ${k === 'base' ? 'active' : ''}" id="tab-${k}" type="button" data-action="tab" data-tab="${k}">${ico(i)}<span class="tab-label"></span><span class="badge" hidden></span></button>`).join('')}
  </nav>
  <div id="toasts"></div>
  <div id="overlay-root"></div>`;
  if (!$('#fx')) { const fx = document.createElement('div'); fx.id = 'fx'; document.body.appendChild(fx); }
}
function applyTheme() {
  const era = ERAS[S ? S.era : 0];
  const app = $('#app');
  for (const [k, v] of Object.entries(era.theme)) app.style.setProperty('--' + k, v);
  app.classList.toggle('space', !!era.space);
  document.documentElement.style.setProperty('--sky1', era.theme.sky1);
  sky.apply();
  barColor();
}
// fargen på statuslinja følger himmelen, også om natta
function barColor() {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tab === 'base' && sky.night() && !$('#app').classList.contains('space') ? '#15123f' : ERAS[S ? S.era : 0].theme.sky1);
}

function applySkins() {
  if (!S) return;
  A.setArmySkin(C.equippedSkin(S, 'army'));
  const flag = C.equippedSkin(S, 'flag');
  A.setFlagDesign(flag.design);
  A.setHat(C.equippedSkin(S, 'hat').hat);
  A.setLook('buckeye', null, C.equippedSkin(S, 'hat').fx);
  for (const g of ['drip', 'zorgon']) { const k = C.equippedSkin(S, g); A.setLook(g, k.look, k.fx); }
  A.setGeneral(S.general);
  const app = $('#app');
  app.style.setProperty('--own', flag.own);
  app.classList.toggle('own-rainbow', flag.fx === 'rainbow');
  const cm = $('#coach svg.mascot');
  if (cm) cm.outerHTML = A.mascot('happy', { crop: true });
  refreshGeneral();
}
// Liten general (overkropp) til små ruter
const miniGeneral = (mood = 'happy') => A.mascot(mood, { crop: true });
const hqFx = () => C.equippedSkin(S, 'hq').fx || '';
const pBadge = (n, cls = '') => (n > 0 ? `<span class="pstar ${cls}" title="${t('prestige_level', { n })}">★${n > 1 ? n : ''}</span>` : '');
const rowFlag = (id) => A.flagSvg('row-flag', (C.SKIN_BY_ID[id] && C.SKIN_BY_ID[id].design) || 'ohio');
const rarityChip = (r) => `<span class="rarity r-${r}">${esc(L(C.RARITY[r].name))}</span>`;
function skinPreview(k) {
  if (k.cat === 'army') return A.unitArt('soldier', 'me', k);
  if (k.cat === 'flag') return A.flagSvg('flag-prev', k.design);
  if (k.cat === 'hat') return A.mascot('happy', { gen: 'buckeye', hat: k.hat, fx: k.fx || '' });
  if (k.cat === 'drip' || k.cat === 'zorgon') return A.mascot('happy', { gen: k.cat, look: k.look, fx: k.fx || '' });
  if (k.cat === 'tap') return A.tapPreview(k.burst);
  return `<span class="hq-prev hq-fx-${k.fx}">${A.hq(ERAS[S.era].hq)}</span>`;
}

function renderShellText() {
  document.documentElement.lang = getLang() === 'nb' ? 'nb' : 'en';
  $$('.tabbar [data-tab]').forEach((b) => { $('.tab-label', b).textContent = t('tab_' + b.dataset.tab); });
  $('#btn-settings').setAttribute('aria-label', t('settings'));
}

function setTab(name) {
  if (name === 'map' && tab !== 'map' && S) mapEra = S.era; // kartet åpner alltid på kapittelet du er i
  if (name === 'base' && tab !== 'base') { town.off = 0; town.sel = ''; } // basen åpner alltid ved hovedkvarteret
  tab = name;
  $('#app').dataset.tab = name;
  barColor();
  $$('.tabbar [data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  $$('.screen').forEach((s) => { s.hidden = s.id !== 'scr-' + name; });
  if (name === 'build') S.seenBuild = S.era;
  if (name === 'army') S.seenArmy = S.era;
  if (name === 'shop') S.seenShop = Date.now();
  renderTab();
  $('#scr-' + name).scrollTop = 0;
  updateTutorial();
}

function renderTab() {
  lastSig = {};
  if (tab === 'base') renderBase();
  else if (tab === 'build') renderList('b');
  else if (tab === 'army') { if (armyView === 'school') { S.seenMedals = S.medals || 0; renderSchool(); } else renderList('u'); }
  else if (tab === 'shop') renderShop();
  else if (tab === 'top') renderTop();
  else renderMap();
  updateBadges();
}

// ---------------- HUD ----------------
function updateHUD() {
  $('#hud-money').textContent = money(S.money);
  $('#hud-income').textContent = '+' + money(E.incomePerSec(S)) + '/s';
  $('#hud-power').textContent = fmt(E.armyPower(S));
  $('#hud-gems').textContent = fmt(S.gems || 0);
  const left = Math.ceil(((S.boostUntil || 0) - Date.now()) / 1000);
  const bb = $('#boost-bar');
  if (left > 0) { bb.hidden = false; bb.textContent = '⚡ ' + t('boost_left', { s: left }); } else bb.hidden = true;
}

function updateBadges() {
  $('#tab-base .badge').hidden = !(S.tut >= 5 && (EV.currentEvent(S) || !D.dailyStatus(S).claimed || G.missionsReady(S)));
  const canWin = !S.finished && regionsOfEra(S.era).some((r) => !S.conquered[r.id] && E.chanceFor(S, r) >= 1);
  $('#tab-map .badge').hidden = !canWin;
  $('#tab-build .badge').hidden = !(S.era > 0 && (S.seenBuild ?? 0) < S.era);
  // en prikk betyr noe nytt siden sist du var innom: medaljer du ikke har sett på, eller en gratis kasse som er blitt klar
  const canSpend = (S.medals || 0) > (S.seenMedals || 0) && DOCTRINES.some((d) => E.docLevel(S, d.id) < DOC_MAX && (S.medals || 0) >= docCost(E.docLevel(S, d.id)));
  $('#tab-army .badge').hidden = !((S.era > 0 && (S.seenArmy ?? 0) < S.era) || canSpend);
  const freeAt = S.ads.freeCrateAt || 1, freeCrate = M.adsEnabled() && Date.now() >= freeAt && (S.seenShop || 0) < freeAt;
  $('#tab-shop .badge').hidden = !(S.tut >= 5 && (freeCrate || C.cratesOwned(S) > 0));
}

// ---------------- BASE ----------------
// ----- livet i basen: generalen inne i hovedkvarteret, innbyggere, hendelser og daglig bonus -----
const QUIPS = {
  all: [
    { nb: 'Jeg har en plan. Den involverer mais.', en: 'I have a plan. It involves corn.' },
    { nb: 'Har noen sett gåsa? Den skylder meg penger.', en: 'Has anyone seen the goose? It owes me money.' },
    { nb: 'Noen dager er jeg general. Andre dager er jeg bare en lyd.', en: 'Some days I am a general. Other days I am just a sound.' },
    { nb: 'Kartet sier at Ohio er overalt.', en: 'The map says Ohio is everywhere.' },
    { nb: 'I natt drømte jeg at jeg var en låve.', en: 'Last night I dreamt I was a barn.' },
    { nb: 'Trykker du fort nok, kan du høre fargen grønn.', en: 'If you tap fast enough, you can hear the colour green.' },
    { nb: 'Strategi er bare planlegging med hatt.', en: 'Strategy is just planning with a hat.' },
    { nb: 'Jeg har aldri tapt en kamp jeg vant.', en: 'I have never lost a battle I won.' },
    { nb: 'Fienden er redd. Jeg er også litt redd. Det er greit.', en: 'The enemy is scared. I am a little scared too. That is fine.' },
    { nb: 'I dag føles som en erobringsdag.', en: 'Today feels like a conquering day.' },
    { nb: 'Pulten min er laget av gamle fredsavtaler.', en: 'My desk is made of old peace treaties.' },
    { nb: 'Hvis veggene kunne snakke, hadde de krevd lønn.', en: 'If these walls could talk, they would demand wages.' },
    { nb: 'Jeg teller soldatene hver morgen. I dag var det én for mye.', en: 'I count the soldiers every morning. Today there was one too many.' },
    { nb: 'Noen har spist kartet over Indiana. Igjen.', en: 'Someone has eaten the map of Indiana. Again.' },
  ],
  buckeye: [
    { nb: 'Jeg er en hard nøtt å knekke. Bokstavelig talt.', en: 'I am a tough nut to crack. Literally.' },
    { nb: 'Ingen ekorn kommer forbi denne generalen.', en: 'No squirrel gets past this general.' },
    { nb: 'Ohio er ikke en stat. Det er en følelse.', en: 'Ohio is not a state. It is a feeling.' },
    { nb: 'Hatten min har sett ting.', en: 'My hat has seen things.' },
  ],
  zorgon: [
    { nb: 'På min planet kalles dette en mandag.', en: 'On my planet, this is called a Monday.' },
    { nb: 'Jeg savner galaksen min av og til. Den hadde bedre wifi.', en: 'I miss my galaxy sometimes. It had better wifi.' },
    { nb: 'Monokkelen min ser fire dimensjoner. Den femte er Ohio.', en: 'My monocle sees four dimensions. The fifth is Ohio.' },
    { nb: 'Jordboere er så … myke.', en: 'Earthlings are so … squishy.' },
  ],
};
const TOWN = [['farmer', 'granny', 'kid', 'chef', 'goose', 'mayor'], ['soldier', 'farmer', 'mayor', 'kid', 'granny', 'chef', 'goose'], ['soldier', 'scientist', 'mayor', 'kid', 'granny', 'chef'], ['robot', 'alien', 'scientist', 'soldier', 'kid']];
const EMOTES = ['♪', '♥', '?', '!', 'z', '…', '☆', '♪♪'];
// det innbyggerne sier når man trykker på dem
const CIT_SAY = {
  goose: { nb: 'HONK!', en: 'HONK!' },
  robot: { nb: 'BIP BOOP', en: 'BEEP BOOP' },
  alien: { nb: 'Blørk!', en: 'Blörk!' },
  kid: { nb: 'Hihi!', en: 'Hehe!' },
  granny: { nb: 'Å, så søtt!', en: 'Oh, how sweet!' },
  farmer: { nb: 'Hei, sjef!', en: 'Howdy, boss!' },
  chef: { nb: 'Mmm, suppe!', en: 'Mmm, soup!' },
  soldier: { nb: 'Javel, sjef!', en: 'Yes, sir!' },
  mayor: { nb: 'Ahem.', en: 'Ahem.' },
  scientist: { nb: 'Eureka!', en: 'Eureka!' },
};
function pokeCitizen(btn) {
  const k = btn.dataset.kind;
  unlockAudio();
  E.bump(S, 'greets');
  if (k === 'goose') E.bump(S, 'geese');
  sfx.citizen(k);
  if (S.settings.vibrate) buzz(10);
  const w = btn.closest('.walker');
  if (w && !w.querySelector('.say-pop')) {
    const b = document.createElement('span');
    b.className = 'say-pop';
    b.textContent = L(CIT_SAY[k] || CIT_SAY.farmer);
    w.appendChild(b);
    setTimeout(() => b.remove(), 1500);
  }
  if (btn.animate && !reducedMotion()) btn.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-14px) scale(1.12)' }, { transform: 'translateY(0) scale(1)' }], { duration: 380, easing: 'ease-out' });
}
const pickN = (arr, n) => arr.slice().sort(() => Math.random() - 0.5).slice(0, n);
const multTxt = (m) => '×' + String(m).replace('.', getLang() === 'nb' ? ',' : '.');
const genMood = () => (EV.currentEvent(S) ? 'sad' : 'happy');
function hqInsideHTML(era) {
  const w = A.hqWindow(era.hq);
  const pos = `left:${w.x / 2}%;top:${(w.y / 172) * 100}%;width:${w.w / 2}%;height:${(w.h / 172) * 100}%`;
  const ry = ((w.w / 2 / w.h) * 100).toFixed(2);
  const rad = w.shape === 'circle' ? ';border-radius:50%' : w.shape === 'arch' ? `;border-radius:50% 50% 0 0/${ry}% ${ry}% 0 0` : '';
  return `<span class="hq-win k-${w.kind} s-${w.shape}" style="${pos}${rad}"><span class="hq-gen g-${A.getGeneral()}" id="hq-gen"><span class="hq-gen-in">${A.mascotWindow(genMood())}</span></span><span class="hq-desk"></span></span>
    <span class="gen-say" id="gen-say" style="left:${(w.x + w.w / 2) / 2}%;bottom:${(1 - w.y / 172) * 100 + 3}%" hidden></span>`;
}
function refreshGeneral() {
  const g = $('#hq-gen');
  if (!g || !S) return;
  g.className = 'hq-gen g-' + A.getGeneral();
  $('.hq-gen-in', g).innerHTML = A.mascotWindow(genMood());
}
function genSay(text, ms = 3800, talk = false) {
  const b = $('#gen-say');
  if (!b || !text) return;
  if (talk) sfx.talk(S.general);
  const id = ++sayId;
  b.textContent = text;
  b.hidden = false;
  b.classList.remove('out');
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => { b.classList.add('out'); setTimeout(() => { if (id === sayId) b.hidden = true; }, 300); }, ms);
}
function genReact(kind) {
  const g = $('#hq-gen');
  if (!g || !g.animate || reducedMotion()) return;
  const K = {
    bob: [{ transform: 'translateY(0)' }, { transform: 'translateY(-5%)' }, { transform: 'translateY(0)' }],
    jump: [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-16%) scale(1.08)' }, { transform: 'translateY(0) scale(1)' }],
    spin: [{ transform: 'rotate(0) scale(1)' }, { transform: 'translateY(-14%) rotate(-14deg) scale(1.14)' }, { transform: 'translateY(-8%) rotate(12deg) scale(1.1)' }, { transform: 'rotate(0) scale(1)' }],
  };
  g.animate(K[kind] || K.bob, { duration: kind === 'bob' ? 170 : kind === 'jump' ? 380 : 620, easing: 'ease-out' });
}
function maybeQuip(now) {
  if (!S || S.tut < 5 || tab !== 'base' || modalCount > 0 || document.hidden || now < nextQuip) return;
  nextQuip = now + 22000 + Math.random() * 22000;
  if (EV.currentEvent(S)) { genSay(say('evSpawn', 'ev_spawn_say'), 3800, true); return; }
  const own = voice(S.general, 'quip'); // Drip snakker slang hele tiden
  if (own) { genSay(L(own), 3800, true); return; }
  const pool = [...QUIPS.all, ...(QUIPS[S.general] || [])];
  genSay(L(pool[Math.floor(Math.random() * pool.length)]), 3800, true);
}
function townsfolkHTML() {
  const pool = TOWN[S.era <= 0 ? 0 : S.era <= 3 ? 1 : S.era === 4 ? 2 : 3];
  const evOn = !!EV.currentEvent(S);
  const built = town.plots.filter((p) => p.kind === 'own');
  const n = Math.min(9, 2 + Math.floor(built.reduce((a, p) => a + p.copies, 0) / 3));
  // de to første går ved hovedkvarteret, resten ved bygningene
  const spots = [-168, 158, ...pickN(built, n - 2).map((p) => p.x + (Math.random() - 0.5) * 60)].slice(0, n);
  return spots.map((x, i) => {
    const k = pool[Math.floor(Math.random() * pool.length)];
    const d = (22 + Math.random() * 30) * (Math.random() < 0.5 ? -1 : 1);
    const dur = 9 + Math.random() * 7;
    return `<div class="walker w${i}${i === 0 && evOn ? ' away' : ''}" style="--px:${x.toFixed(0)};--d:${d.toFixed(0)}px;--dur:${dur.toFixed(1)}s;animation-delay:-${(Math.random() * dur).toFixed(1)}s">
      <button type="button" class="w-in" data-action="citizen" data-kind="${k}" aria-label="${t('citizen')}">${A.citizenArt(k)}</button><span class="emote" style="animation-delay:${(2 + Math.random() * 9).toFixed(1)}s">${EMOTES[Math.floor(Math.random() * EMOTES.length)]}</span></div>`;
  }).join('');
}
function eventSpotHTML() {
  const x = EV.currentEvent(S);
  if (!x) return '';
  return `<button type="button" class="ev-citizen" data-action="event-open" aria-label="${t('ev_open')}"><span class="ev-who">${A.citizenArt(x.who)}</span><span class="ev-bang">!</span></button>`;
}
function refreshEventSpot() {
  const spot = $('#ev-spot');
  if (spot) spot.innerHTML = eventSpotHTML();
  $('#townsfolk .w0')?.classList.toggle('away', !!EV.currentEvent(S));
  refreshGeneral();
}
function dailyBtnHTML() {
  if (S.tut < 5) return '';
  const st = D.dailyStatus(S);
  return `<button type="button" class="stage-btn daily-btn ${st.claimed ? '' : 'ready'}" data-action="daily-open" aria-label="${t('daily_title')}">${ico('gift')}<span class="dot"></span></button>`;
}
function refreshDailyBtn() {
  const b = $('#daily-slot');
  if (b) b.innerHTML = dailyBtnHTML();
}
function evBuffsHTML() {
  const now = Date.now();
  const out = [];
  for (const [k, lbl] of [['inc', 'ev_buff_inc'], ['tap', 'ev_buff_tap']]) {
    const b = S.ev.buff && S.ev.buff[k];
    if (!b || b.until <= now) continue;
    out.push(`<span class="ev-chip ${b.m >= 1 ? 'good' : 'bad'}">${t(lbl, { m: multTxt(b.m) })} <b>${clock(b.until - now)}</b></span>`);
  }
  return out.join('');
}
function updateEvBuffs() {
  const el = $('#ev-buffs');
  if (!el) return;
  const h = evBuffsHTML();
  if (el.innerHTML !== h) el.innerHTML = h;
}
function updateCombo() {
  const el = $('#combo');
  if (!el) return;
  const c = Math.floor(combo);
  const tier = E.comboTier(c);
  comboShownTier = Math.min(comboShownTier, tier);
  if (c < 5) { el.hidden = true; return; }
  const T = E.COMBO_TIERS, next = T[tier + 1];
  el.hidden = false;
  el.className = 'tap-combo t' + tier;
  $('#combo-x', el).textContent = multTxt(T[tier].m);
  $('#combo-n', el).textContent = c;
  $('#combo-fill', el).style.width = (next ? Math.min(100, ((c - T[tier].n) / (next.n - T[tier].n)) * 100) : 100) + '%';
}
function shakeStage(big) {
  const st = $('#stage');
  if (!st || !st.animate || reducedMotion()) return;
  const a = big ? 6 : 3;
  st.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-a}px,${a / 2}px)` }, { transform: `translate(${a}px,${-a / 2}px)` }, { transform: `translate(${-a / 2}px,${a / 3}px)` }, { transform: 'translate(0,0)' }], { duration: big ? 420 : 240 });
  if (big) { const f = document.createElement('div'); f.className = 'stage-flash'; st.appendChild(f); setTimeout(() => f.remove(), 500); }
}

function paradeHTML() {
  const owned = UNITS.filter((u) => S.units[u.id] > 0);
  if (!owned.length) return '';
  const total = owned.reduce((a, u) => a + S.units[u.id], 0);
  const slots = Math.min(9, Math.max(1, total));
  const list = [];
  const ranked = owned.slice().sort((a, b) => E.unitPower(S, b) - E.unitPower(S, a));
  for (let i = 0; i < slots; i++) list.push(ranked[i % Math.min(ranked.length, 4)].id);
  const dur = 16;
  return list.map((id, i) => `<div class="marcher" style="animation-delay:${(-i * dur) / slots}s;animation-duration:${dur}s"><div class="m-in" style="animation-delay:${i * 0.13}s">${A.unitArt(id, 'me')}</div></div>`).join('');
}

// ---------------- STRATEGI ----------------
const twChip = (r) => { const w = twistOf(r); return w ? `<span class="terrain-chip tw-chip" style="--tc:${w.color}">${twistIcon(w.id)}${esc(L(w.name))}</span>` : ''; };
function terrainHTML(r) {
  const T = TERRAINS[r.terrain], w = twistOf(r);
  if (!T) return '';
  return (w ? `<div class="terrain-row tw-row">${twChip(r)}<span class="tw-how">${esc(L(w.how))}</span></div>` : '') + `<div class="terrain-row"><span class="terrain-chip" style="--tc:${T.color}">${esc(L(T.name))}</span><span class="terrain-best">${t('strong_here')}</span>${Object.entries(T.bonus).map(([c, b]) => `<span class="cls-chip">${ico('cls_' + c)}${esc(L(CLASSES[c].name))} +${Math.round(b * 100)} %</span>`).join('')}</div>`;
}
const LANE_KEYS = ['lane_0', 'lane_1', 'lane_2'];
function lanesPreviewHTML(r) {
  const lanes = E.enemyLanes(r);
  return `<div class="lanes-preview"><span class="lp-title">${t('enemy_lineup')}</span>${lanes.map((ln, l) => (ln.share
    ? `<span class="lp-lane">${ico(LANE_TYPES[ln.type].icon)}<b>${esc(L(LANE_TYPES[ln.type].name))}</b><small>${Math.round(ln.share * 100)} %</small></span>`
    : `<span class="lp-lane empty">${t(LANE_KEYS[l])}: –</span>`)).join('')}</div>`;
}
function tacticHTML(r) {
  const cur = E.tacticId(S);
  return `<div class="tactic-pick" role="radiogroup" aria-label="${t('tactic')}">${TACTIC_IDS.map((id) => {
    const ch = E.chanceFor(S, r, id);
    return `<button type="button" class="tactic ${cur === id ? 'on' : ''}" role="radio" aria-checked="${cur === id}" data-action="tactic" data-t="${id}"><b>${esc(L(TACTICS[id].name))}</b><span class="tactic-ch ${chanceClass(ch)}">${pct(ch)}</span></button>`;
  }).join('')}</div><p class="tactic-desc">${esc(L(TACTICS[cur].desc))}</p>`;
}

function targetCardHTML() {
  if (S.finished) {
    return `<div class="tc-head"><div class="tc-art">${A.logo()}</div><div class="tc-info"><div class="eyebrow">${t('final_title')}</div><h3>${t('universe_yours')}</h3><p class="flavor">${t('final_text')}</p></div></div>
    ${prestigeRewardsHTML(S.prestige + 1)}
    <div class="tc-actions one"><button class="btn btn-gold" data-action="prestige-ask">${ico('star')} ${t('take_prestige', { n: S.prestige + 1 })}</button></div>`;
  }
  const r = E.chosenTarget(S);
  if (!r) return `<div class="tc-head"><div class="tc-art">${miniGeneral()}</div><div class="tc-info"><h3>${esc(L(ERAS[S.era].won))}</h3></div></div>
    <div class="tc-actions"><button class="btn btn-gold" data-action="era-done">${ico('star')} ${t('continue')}</button></div>`;
  const P = E.battlePower(S, r), D = E.battleDef(S, r), ch = E.winChance(P, D);
  const fill = Math.min(100, (P / (D * E.SAFE_RATIO)) * 100);
  const pick = S.tut >= 5 && E.eraProgress(S).total - E.eraProgress(S).done > 1;
  return `<div class="tc-top"><div class="tc-art">${enemyArtFor(r)}</div>
      <div class="tc-info"><div class="eyebrow">${S.target === r.id ? t('chosen_enemy') : t('next_target')}</div><h3 style="--n:${Math.max(...L(r.name).split(' ').map((w) => w.length))}">${esc(L(r.name))}</h3>
        ${pick ? `<button type="button" class="link-btn pick-enemy" data-action="pick-target">${ico('swords')} ${t('switch_enemy')}</button>` : bossChip(r)}</div>
      <button class="btn btn-attack tc-go" data-action="attack" data-id="${r.id}" ${ch <= 0 ? 'disabled' : ''}>${ico('swords')}<span>${t('attack')}</span></button></div>
    <div class="tc-vs"><span class="vs-me">${ico('swords')}<b>${fmt(P)}</b></span><div class="meter"><div class="meter-fill ${chanceClass(ch)}" style="width:${fill}%"></div><span>${pct(ch)} ${t('win_chance')}</span></div><span class="vs-foe"><b>${fmt(D)}</b>${ico('skull')}</span></div>
    ${pick ? bossChip(r) : ''}
    <p class="flavor">${esc(L(r.flavor))}</p>
    ${terrainHTML(r)}
    ${tacticHTML(r)}
    <div class="tc-actions one">
      <button class="btn btn-soft" data-action="tab" data-tab="${ch >= 1 ? 'map' : 'army'}">${ch >= 1 ? t('to_map') : t('to_army')}</button>
    </div>`;
}

function tapCardHTML() {
  const max = S.tapLevel >= E.TAP_MAX;
  const cost = E.tapCost(S.tapLevel);
  return `<div class="item-card tap-card">
    <div class="item-art tap-art">${ico('tap')}<span class="count">${S.tapLevel}</span></div>
    <div class="item-body"><div class="item-name">${t('tap_power')}</div><div class="item-desc">${t('tap_desc')}</div>
    <div class="item-stat">${t('tap_value', { v: money(E.tapValue(S)) })}</div>
    <div class="item-desc crit-info">${t('tap_crit_info', { c: Math.round(E.CRIT.chance * 100), m: E.CRIT.mult, x: multTxt(E.COMBO_TIERS[E.COMBO_TIERS.length - 1].m) })}</div></div>
    <button class="buy-btn ${!max && S.money >= cost ? '' : 'cant'}" data-action="buytap" ${max ? 'disabled' : ''}><span class="lbl">${max ? t('max') : t('upgrade')}</span><span class="price">${max ? '★' : money(cost)}</span></button>
  </div>`;
}

// ---------------- BYEN ----------------
// Bygningene du eier står på tomter rundt hovedkvarteret. Byen er bredere enn skjermen og kan sveipes.
const BUB_MS = 8000, BUB_MAX = 5; // en mynt dukker opp omtrent hvert 8. sekund, høyst fem samtidig
const PARADE_GAP = 74, PARADE_SPEED = 0.045; // avstand mellom troppene (px) og fart (px per ms)
const town = { off: 0, vw: 0, z: 1, half: 0, plots: [], sel: '', bubs: {}, nextBub: 0, chain: 0, chainAt: 0, seen: null, seenKey: '', raf: 0, march: [] };
const plotOf = (id) => town.plots.find((p) => p.id === id);

function baseHeadHTML(era) {
  const pr = E.eraProgress(S);
  const regs = regionsOfEra(S.era), last = regs[regs.length - 1];
  const bossWon = !!S.conquered[last.id];
  const small = pr.done - (bossWon ? 1 : 0);
  return `<div class="base-head pad">
    <div class="bh-title"><div class="eyebrow">${t('chapter', { n: S.era + 1 })}${S.prestige ? ` · <span title="${esc(t('prestige_info', { p: S.prestige * 50 }))}">${ico('star')} ${t('prestige_short', { p: S.prestige * 50 })}</span>` : ''}</div>
      <h1 class="era-title" style="font-size:${Math.min(34, Math.max(20, 300 / L(era.title).length)).toFixed(1)}px">${esc(L(era.title))}</h1></div>
    <button type="button" class="bh-prog" data-action="open-tree" aria-label="${t('conquered_of', { a: pr.done, b: pr.total })}. ${t('open_tree')}">
      <span class="bh-n">${t('conquered_of', { a: pr.done, b: pr.total })}</span>
      <span class="bh-seg">${regs.slice(0, -1).map((_, i) => `<i class="${i < small ? 'on' : ''}"></i>`).join('')}<i class="boss ${bossWon ? 'on' : ''}">${ico('crown')}</i></span>
      <span class="bh-more">${t('open_tree')} ›</span>
    </button>
  </div>`;
}
function bubHTML(id) {
  const p = plotOf(id), b = town.bubs[id];
  return p && b ? `<button type="button" class="coin-bub ${b.gold ? 'gold' : ''}" data-action="bub" data-id="${id}" style="--px:${p.x}" aria-label="${t('bub_collect')}">${ico(b.gold ? 'star' : 'coin')}</button>` : '';
}
function spotHTML(p, fresh = false) {
  const b = BUILDING_BY_ID[p.id], art = A.buildingArt(p.id), left = `--px:${p.x}`;
  if (p.kind === 'soon') return `<div class="spot soon" style="${left}"><span class="bld ghost">${art}</span><span class="spot-sign"><b>${t('soon_sign')}</b><i>${t('chapter', { n: p.era + 1 })}</i></span></div>`;
  if (p.kind === 'sale') return `<button type="button" class="spot sale" data-action="spot" data-id="${p.id}" style="${left}" aria-label="${esc(L(b.name))}: ${t('for_sale')}"><span class="bld ghost">${art}</span><span class="spot-sign"><b>${t('for_sale')}</b><i>${money(E.costFor('b', p.id, 0, 1))}</i></span></button>`;
  return `<button type="button" class="spot own${fresh ? ' fresh' : ''}${ERAS[S.era].space && p.era < 5 ? ' dome' : ''}${town.sel === p.id ? ' sel' : ''}" data-action="spot" data-id="${p.id}" style="${left}" aria-label="${esc(L(b.name))} ×${fmt(p.n)}">${SPOTS[p.copies].map(([x, y, s], i) => `<span class="bld${i < p.copies - 1 ? ' still' : ' last'}" style="--x:${x}px;--y:${y}px;--s:${s}">${art}</span>`).join('')}${fresh ? '<span class="puff"></span>' : ''}<span class="spot-n">×${fmt(p.n)}</span></button>`;
}
function signHTML() {
  const pop = population(S);
  return `${A.flagSvg('sign-flag')}<span class="vs-txt"><b>${esc(S.name)}</b><small>${esc(L(RANKS[rankOf(pop)].name))} · ${t('people', { n: fmt(pop) })}</small></span>${pBadge(S.prestige, 'small')}`;
}
function townHTML(era) {
  town.plots = plotsOf(S);
  town.half = townHalf(town.plots);
  const seen = town.seenKey === S.era + ':' + S.prestige ? town.seen : null;
  const fresh = (p) => !!seen && p.copies > (seen[p.id] || 0);
  const first = seen && town.plots.find((p) => p.copies && !seen[p.id]); // en helt ny bygning: flytt byen så den synes
  if (first) town.show = first.x; // vis det nye bygget
  const html = `<div class="stage-wrap"><div class="stage ${era.space ? 'space' : ''}" id="stage">
    <div class="town-sky">${era.space ? `<div class="stars"></div><div class="stars s2"></div>${townSky(S.era)}` : '<div class="town-stars"></div><div class="sun"></div><div class="moon"></div><div class="town-bow"></div><div class="cloud c1"></div><div class="cloud c2"></div><div class="cloud c3"></div>'}</div>
    <div class="town-far" id="town-far" style="--far:url(&quot;data:image/svg+xml,${encodeURIComponent(townFar(S.era))}&quot;)"><i></i><i></i><i></i><i></i></div>
    <div class="town" id="town"><div class="town-world" id="town-world" style="--w:${town.half * 2}">
      ${landSVG(S.era, town.half, S.name, { hi: t('town_hi'), bye: t('town_bye') })}
      ${town.plots.map((p) => spotHTML(p, fresh(p))).join('')}
      <button class="hq hq-fx-${hqFx()}" id="hq" type="button" aria-label="${t('tap_hint')}">${A.hq(era.hq)}${hqInsideHTML(era)}</button>
      <span id="paper-slot">${paperBoxHTML()}</span>
      <span id="cannon-slot">${cannonHTML()}</span>
      <div class="townsfolk" id="townsfolk">${townsfolkHTML()}</div>
      <div class="petsfolk" id="petsfolk">${pets.walkersHTML()}</div>
      <div class="hq-spot" id="stage-extras">${stageExtrasHTML()}</div>
      <div id="town-bubs">${Object.keys(town.bubs).map(bubHTML).join('')}</div>
    </div></div>
    <div class="road-parade" id="parade" aria-hidden="true">${roadParadeHTML()}</div>
    ${era.space ? '' : `<div class="town-night"></div><div class="town-lights" id="town-lights">${lightsHTML()}</div><div class="town-wet"><i></i><i></i></div>`}
    <div class="village-sign" id="village-sign">${signHTML()}</div>
    <div class="stage-row"><span id="daily-slot">${dailyBtnHTML()}</span><span id="goals-slot">${goalsBtnHTML()}</span><span class="ev-buffs" id="ev-buffs">${evBuffsHTML()}</span></div>
    <div id="ev-spot">${eventSpotHTML()}</div>
    <div class="tap-hint" id="tap-hint">${S.tut < 5 ? t('tap_hint') : ico('tap')} <b id="tap-val">+${money(E.tapValue(S))}</b></div>
    <div class="tap-combo" id="combo" hidden><b id="combo-x">×1</b><span class="combo-lbl">${t('tap_combo')} <i id="combo-n">0</i></span><span class="combo-bar"><i id="combo-fill"></i></span></div>
    <button type="button" class="town-nav left" data-action="town-nav" data-dir="-1" aria-label="${t('town_left')}"></button>
    <button type="button" class="town-nav right" data-action="town-nav" data-dir="1" aria-label="${t('town_right')}"></button>
  </div>
  <div class="town-panel" id="town-panel" hidden></div></div>`;
  if (town.plots.some(fresh)) setTimeout(() => sfx.build(), 120);
  town.seenKey = S.era + ':' + S.prestige;
  town.seen = Object.fromEntries(town.plots.map((p) => [p.id, p.copies]));
  return html;
}
// Om natta lyser det fra husene du eier, og ildfluene kommer fram
function lightsHTML() {
  const own = town.plots.filter((p) => p.kind === 'own');
  const glow = (px, b, s) => `<i style="--px:${px};--b:${b};--s:${s}"></i>`;
  return glow(0, 92, 120) + own.map((p) => glow(p.x, 84, 104)).join('') +
    Array.from({ length: 7 }, (_, i) => `<i class="fly" style="--px:${Math.round((i - 3) * 74 + (i * 37) % 30)};--b:${58 + (i * 29) % 46};--dur:${(2.6 + (i * 0.7) % 2).toFixed(1)}s"></i>`).join('');
}
// Troppene marsjerer langs veien. De flyttes for hvert bilde, så de følger byen når man sveiper.
function roadParadeHTML() {
  const owned = UNITS.filter((u) => S.units[u.id] > 0).sort((a, b) => E.unitPower(S, b) - E.unitPower(S, a)).slice(0, 4);
  if (!owned.length) return '';
  const n = Math.min(E.armySize(S), Math.ceil(((($('#scr-base').clientWidth || 390) + 130) / (PARADE_GAP * 0.84))));
  return Array.from({ length: n }, (_, i) => `<div class="rp"><div class="m-in" style="animation-delay:${(i * 0.13).toFixed(2)}s">${A.unitArt(owned[i % owned.length].id, 'me')}</div></div>`).join('');
}
function moveParade(now) {
  const n = town.march.length;
  if (!n) return;
  const gap = PARADE_GAP * town.z, span = Math.max(n * gap, town.vw + 130);
  for (let i = 0; i < n; i++) {
    const x = (((i * gap + (reducedMotion() ? 0 : now * PARADE_SPEED) - town.off) % span) + span) % span - 66;
    town.march[i].style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
  }
}
// Parallakse bak byen, og piler i kantene som viser hvor det er mer å se (og om det ligger mynter der)
function syncTown() {
  const el = $('#town');
  if (!el) return;
  town.off = el.scrollLeft - (town.half * town.z - town.vw / 2);
  const far = $('#town-far');
  if (far) far.style.transform = `translate3d(${(-town.off * 0.28).toFixed(1)}px,0,0)`;
  const lights = $('#town-lights');
  if (lights) lights.style.transform = `translate3d(${(-town.off).toFixed(1)}px,0,0)`;
  const edge = { '-1': el.scrollLeft > 12, 1: el.scrollLeft < el.scrollWidth - el.clientWidth - 12 };
  $$('.town-nav').forEach((b) => {
    const dir = Number(b.dataset.dir);
    const n = Object.keys(town.bubs).filter((id) => { const p = plotOf(id); return p && (p.x * town.z - town.off) * dir > town.vw / 2 + 4; }).length;
    const home = -town.off * dir > town.vw * 0.62;
    const html = `${home ? ico('base') : ''}<span class="chev">${dir < 0 ? '‹' : '›'}</span>${n ? `<span class="nav-n">${ico('coin')}${n}</span>` : ''}`;
    b.hidden = !edge[dir];
    if (b.dataset.sig !== html) { b.dataset.sig = html; b.innerHTML = html; }
  });
}
function scrollTown(off, smooth = true) {
  const el = $('#town');
  if (el) el.scrollTo({ left: town.half * town.z - town.vw / 2 + off, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' });
}
function setupTown() {
  const el = $('#town');
  if (!el.clientWidth) return; // skjult bak en kamp
  town.vw = el.clientWidth;
  // størrelsen på byen følger skjermen, men de nærmeste tomtene skal alltid stikke fram på hver side
  town.z = Math.max(0.84, Math.min(1.4, el.clientHeight / 262, (town.vw / 2 + 14) / (HQ_HALF + PLOT_W / 2)));
  $('#stage').style.setProperty('--z', town.z.toFixed(3));
  town.march = $$('#parade .rp');
  if (town.show) { town.off = town.show * town.z - Math.sign(town.show) * Math.max(0, town.vw / 2 - 88 * town.z); town.show = 0; }
  el.scrollLeft = town.half * town.z - town.vw / 2 + town.off;
  syncTown();
  moveParade(performance.now());
  el.addEventListener('scroll', () => { if (!town.raf) town.raf = requestAnimationFrame(() => { town.raf = 0; syncTown(); }); }, { passive: true });
  // dra med mus (finger sveiper av seg selv)
  let drag = null;
  el.addEventListener('pointerdown', (e) => { drag = e.pointerType === 'mouse' && !e.button ? { x: e.clientX, s: el.scrollLeft, on: false } : null; });
  el.addEventListener('pointermove', (e) => {
    if (!drag || !(e.buttons & 1)) return;
    if (!drag.on && Math.abs(e.clientX - drag.x) > 7) { drag.on = true; el.classList.add('dragging'); }
    if (drag.on) el.scrollLeft = drag.s - (e.clientX - drag.x);
  });
  const end = () => { el.classList.remove('dragging'); setTimeout(() => { drag = null; }, 0); };
  el.addEventListener('pointerup', end); el.addEventListener('pointerleave', end);
  el.addEventListener('click', (e) => {
    if (drag && drag.on) { e.stopPropagation(); e.preventDefault(); return; }
    if (!e.target.closest('[data-action], #hq')) closeTownPanel();
  }, true);
}
function townNav(dir) {
  sfx.click();
  const goHome = -town.off * dir > town.vw * 0.62;
  scrollTown(goHome ? 0 : town.off + dir * Math.max(PLOT_W * 1.5 * town.z, town.vw * 0.7));
}
// Mynter over bygningene: en liten bonus til den som er i byen
function addBub(id, gold = Math.random() < 0.05) {
  town.bubs[id] = { gold };
  const box = $('#town-bubs');
  if (box) box.insertAdjacentHTML('beforeend', bubHTML(id));
}
function townTick(now) {
  if (S.tut >= 5 && !document.hidden) {
    if (!town.nextBub) town.nextBub = now + 2500;
    // kommer man tilbake til byen etter en stund, ligger det flere og venter
    while (now >= town.nextBub) {
      town.nextBub += BUB_MS * (0.7 + Math.random() * 0.6);
      const free = town.plots.filter((p) => p.kind === 'own' && !town.bubs[p.id]);
      if (Object.keys(town.bubs).length >= BUB_MAX || !free.length) { town.nextBub = Math.max(town.nextBub, now + BUB_MS * 0.5); break; }
      free.sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
      addBub(free[Math.floor(Math.random() ** 1.7 * free.length)].id);
      syncTown();
    }
  }
  $$('.spot.sale').forEach((b) => b.classList.toggle('can', S.money >= E.costFor('b', b.dataset.id, 0, 1)));
  if (town.sel) updateBuyButtons();
}
function collectBub(btn) {
  const id = btn.dataset.id, b = town.bubs[id];
  if (!b) return;
  delete town.bubs[id];
  const now = performance.now();
  town.chain = now - town.chainAt < 2500 ? town.chain + 1 : 0;
  town.chainAt = now;
  const v = E.collectBubble(S, b.gold);
  const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  sfx.bubble(town.chain, b.gold);
  if (S.settings.vibrate) buzz(b.gold ? 40 : 10);
  floatText(x, y - 14, '+' + money(v), b.gold ? 'ft-crit' : 'ft-money');
  coinsToHud(x, y, b.gold ? 9 : 3);
  btn.classList.add('pop'); setTimeout(() => btn.remove(), 180);
  syncTown(); updateHUD();
}
// Mynter som flyr fra et punkt på skjermen og opp til pengene øverst
function coinsToHud(x, y, n = 3, what = 'coin') {
  const fx = $('#fx'), to = what === 'gem' ? $('#hud-gems').parentElement.querySelector('.ico') : $('.hud-money .ico');
  if (!fx || !to || !document.body.animate || reducedMotion() || fx.childElementCount > 40) return;
  const r = to.getBoundingClientRect(), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'coin-fly'; c.innerHTML = ico(what); c.style.left = x + 'px'; c.style.top = y + 'px';
    fx.appendChild(c);
    const sx = (Math.random() - 0.5) * 70, sy = -20 - Math.random() * 40;
    c.animate([{ transform: 'translate(-50%,-50%) scale(.5)' }, { transform: `translate(calc(-50% + ${sx}px),calc(-50% + ${sy}px)) scale(1)`, offset: 0.3 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.7)` }], { duration: 620 + i * 55, easing: 'cubic-bezier(.4,0,.7,1)' }).onfinish = () => c.remove();
  }
}
// Trykk på en tomt: bygningen spretter og lager sin egen lyd, og panelet nederst viser hva den gir og hva neste koster
function tapSpot(btn) {
  const id = btn.dataset.id, p = plotOf(id);
  if (!p) return;
  const bub = town.bubs[id] && $(`.coin-bub[data-id="${id}"]`);
  if (bub) collectBub(bub);
  if (S.settings.vibrate) buzz(10);
  if (p.n) {
    sfx.building(id);
    if (!bub) { const r = btn.getBoundingClientRect(); floatText(r.left + r.width / 2, r.top + 12, `+${money(E.buildingIncome(S, BUILDING_BY_ID[id]))}/s`, 'ft-money'); }
    if (btn.animate && !reducedMotion()) $$('.bld', btn).forEach((el, i) => { const base = getComputedStyle(el).transform; el.animate([{ transform: base }, { transform: base + ' scale(1.14,.84)' }, { transform: base + ' translateY(-13px) scale(.94,1.1)' }, { transform: base }], { duration: 380, delay: i * 35, easing: 'ease-out' }); });
  } else sfx.click();
  openTownPanel(id);
}
function townPanelHTML(id) {
  const b = BUILDING_BY_ID[id], n = E.owned(S, 'b', id);
  const nxt = E.nextMilestone(n), prev = E.prevMilestone(n);
  return `<span class="tp-art">${A.buildingArt(id)}</span>
    <span class="tp-body"><b>${esc(L(b.name))}${n ? ` ×${fmt(n)}` : ''}</b>
      <small>${n ? t('total_income', { v: money(E.buildingIncome(S, b)) }) : t('each_income', { v: money(b.income * pm()) })}</small>
      <span class="ms"><span class="ms-fill" style="width:${nxt ? ((n - prev) / (nxt - prev)) * 100 : 100}%"></span><span>${nxt ? t('milestone_short', { n: nxt - n }) : t('milestone_done')}</span></span></span>
    <button type="button" class="buy-btn" data-action="buy" data-kind="b" data-id="${id}"><span class="lbl"></span><span class="price"></span></button>
    <button type="button" class="tp-x" data-action="town-close" aria-label="${t('close')}">×</button>`;
}
function openTownPanel(id) {
  town.sel = id;
  $$('.spot').forEach((el) => el.classList.toggle('sel', el.dataset.id === id));
  const el = $('#town-panel');
  if (!el) return;
  el.innerHTML = townPanelHTML(id);
  el.hidden = false;
  updateBuyButtons();
  // flytt byen litt hvis tomta ligger halvveis utenfor skjermen
  const x = plotOf(id).x * town.z, d = x - town.off, lim = town.vw / 2 - 84 * town.z;
  if (Math.abs(d) > lim) scrollTown(x - Math.sign(d) * Math.max(0, lim));
}
function closeTownPanel() {
  town.sel = '';
  const el = $('#town-panel');
  if (el) el.hidden = true;
  $$('.spot.sel').forEach((x) => x.classList.remove('sel'));
}
// Etter et kjøp mens man står i byen: tegn tomta på nytt, med støvsky når det kommer et nytt hus
function townBought(id) {
  const old = plotOf(id);
  if (!old || !$('#town')) return;
  const x = old.x, was = old.copies;
  town.plots = plotsOf(S);
  const p = plotOf(id);
  p.x = x;
  const el = $(`.spot[data-id="${id}"]`);
  if (el) el.outerHTML = spotHTML(p, p.copies > was);
  if (p.copies > was) sfx.build();
  town.seen = Object.fromEntries(town.plots.map((q) => [q.id, q.copies]));
  if (town.sel === id) { swapParts($('#town-panel'), townPanelHTML(id), ['.tp-body']); updateBuyButtons(); }
  refreshSign();
}
function refreshSign() { const el = $('#village-sign'); if (el) el.innerHTML = signHTML(); }
// Byen får en ny tittel når folketallet passerer en grense (Grend, Landsby, By …)
function checkTownRank() {
  const r = rankOf(population(S));
  if (r <= (S.rank || 0)) return;
  S.rank = r;
  S.gems = (S.gems || 0) + RANK_GEMS;
  setTimeout(() => sfx.rankUp(), 260);
  toast(t('rank_up', { town: S.name, rank: L(RANKS[r].name), n: RANK_GEMS }), 'gold');
  const el = $('#village-sign');
  if (el) { refreshSign(); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}
const RANK_GEMS = 3;

function renderBase() {
  const era = ERAS[S.era];
  $('#scr-base').innerHTML = `${baseHeadHTML(era)}
  <div class="base-line pad" id="base-line">${goalStripHTML()}</div>
  ${townHTML(era)}
  <div class="pad stack">
    <div class="card target-card" id="target-card">${targetCardHTML()}</div>
    <div id="pet-strip">${pets.stripHTML()}</div>
    ${S.tut >= 5 ? `<div class="card pu-card" id="pu-card">${puCardHTML()}</div>` : ''}
    ${S.tut >= 5 ? `<div id="boost-wrap">${boostCardHTML()}</div>` : ''}
    <div id="tap-card-wrap">${tapCardHTML()}</div>
  </div>`;
  setupTown();
  happen.attach();
  if (raidOn) showAlarm();
  const petSel = pets.openId();
  if (petSel) pets.panel(petSel); else if (town.sel && plotOf(town.sel)) openTownPanel(town.sel); else town.sel = '';
  const hq = $('#hq');
  hq.addEventListener('pointerdown', onTap);
  hq.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(e); } });
}

// ---------------- PÅFUNN I BYEN ----------------
// UFO, vaskebjørn, gullgås, brann … (se happen.js). De teller bare ned mens man faktisk står på basen.
const sky = createSky({ app: () => $('#app'), space: () => !S || !!ERAS[S.era].space, snowy: () => S.era === 2 || (S.era === 4 && Math.random() < 0.5), changed: () => barColor(), say: (k) => { if (S && S.tut >= 5 && tab === 'base' && !modalCount) genSay(L(voice(S.general, 'sky_' + k) || SKY_SAY[k][Math.floor(Math.random() * SKY_SAY[k].length)]), 3800, true); } });
const darkSky = () => !!ERAS[S.era].space || sky.night();
const happen = createHappen({
  stage: () => $('#stage'),
  view: () => ({ z: town.z, off: town.off, vw: town.vw }),
  ctx: () => ({ era: S.era, space: !!ERAS[S.era].space, dark: darkSky() }),
  plots: () => town.plots.filter((p) => p.kind === 'own'),
  scrollTo: (px) => scrollTown(px * town.z),
  lang: getLang,
  sfx,
  base: () => Math.max(20, E.baseIncome(S) * 24 + E.tapValue(S) * 10) * (1 + PT.petBonus(S, 'happ')),
  tapped: (e) => { hpTap = { x: e.clientX, y: e.clientY, at: performance.now() }; unlockAudio(); lastTapAt = performance.now(); if (S.settings.vibrate) buzz(12); },
  pay(v, x, y, big) {
    const p = stagePoint(x, y);
    S.money += v; S.totalEarned += v;
    floatText(p.x, p.y - 12, '+' + money(v), big ? 'ft-crit' : 'ft-money');
    coinsToHud(p.x, p.y, big ? 9 : 2);
    updateHUD();
    return v;
  },
  gems(n, x, y) { const p = stagePoint(x, y); S.gems += n; floatText(p.x, p.y - 40, '+' + n + ' 💎', 'ft-money big'); coinsToHud(p.x, p.y, Math.min(6, n), 'gem'); updateHUD(); },
  crate(x, y) { const p = stagePoint(x, y); C.addCrate(S, 'wood'); floatText(p.x, p.y - 40, '+1 📦', 'ft-money big'); toast(t('hp_crate'), 'gold'); },
  done(id, win) {
    if (win) { S.stats.happ = (S.stats.happ || 0) + 1; S.stats['hp_' + id] = (S.stats['hp_' + id] || 0) + 1; genReact('jump'); if (PT.addTreats(S, 1)) pets.strip(); }
    persist(); checkGoals();
  },
});
// Trykket på et påfunn skal ikke også åpne huset bak når figuren er borte før fingeren løftes
let hpTap = null;
document.addEventListener('click', (e) => {
  // et bomtrykk mens noe skjer skal ikke åpne huset, avisa eller kanonen bak: et vindu ville avbrutt hele påfunnet
  if (e.detail && happen.active() && e.target.closest?.('[data-action="spot"],[data-action="paper"],[data-action="cannon"],[data-action="pet"]')) { hpTap = null; e.stopPropagation(); e.preventDefault(); return; }
  if (!hpTap || !e.detail || performance.now() - hpTap.at > 700 || Math.hypot(e.clientX - hpTap.x, e.clientY - hpTap.y) > 26) return;
  hpTap = null; e.stopPropagation(); e.preventDefault();
}, true);
const stagePoint = (x, y) => { const r = $('#stage')?.getBoundingClientRect() || { left: 0, top: 0 }; return { x: r.left + x, y: r.top + y }; };
let hpWait = 18 + Math.random() * 10; // sekunder til neste påfunn. Tiden går også i de andre fanene, så det gjerne skjer noe når man kommer hjem
let modalGone = 0; // når det siste vinduet ble lukket
function runHappen(dt) {
  const calm = tab === 'base' && !modalCount && !document.hidden && !$('.battle');
  if (calm) sky.tick(dt);
  runRaid(dt, calm);
  if (!NOAUTO) pets.tick(dt, calm && !happen.active() && !raidOn && !town.sel && S.tut >= 5 && performance.now() - modalGone > 5e3); // ikke rett etter et annet vindu
  if (happen.active()) { if (calm) happen.tick(dt); else { happen.stop(); hpWait = Math.max(hpWait, 14); } return; }
  if (NOAUTO || S.tut < 5 || reducedMotion() || raidOn || document.hidden) return;
  hpWait -= dt;
  if (!calm) { hpWait = Math.max(hpWait, 1.2); return; } // et øyeblikk til å se seg om først
  if (hpWait > 0) return;
  hpWait = 48 + Math.random() * 34;
  happen.start();
}

// ---------------- KJÆLEDYR ----------------
// Dyrene går i byen, kan klappes og mates, og favoritten hjelper til i kamp. Skjermdelen er i petui.js.
const pets = createPets({
  $, $$, L, esc, ico, sfx, state: () => S, modal: openModal, closeModal: () => closeModal(), toast, persist, hud: updateHUD, goals: () => checkGoals(), reduced: () => reducedMotion(), hush: hushToasts,
  vib: (n) => { if (S.settings.vibrate) buzz(n); }, unlock: unlockAudio, plots: () => town.plots, lastTap: () => lastTapAt, fx: () => $('#fx'),
  redraw: () => { if (tab === 'base' && !$('.battle')) renderTab(); }, noGems: () => toast(t('not_enough_gems')),
  sel: () => town.sel, setSel: (v) => { town.sel = v; $$('.spot.sel').forEach((x) => x.classList.remove('sel')); },
});

// ---------------- MICHIGAN ANGRIPER ----------------
// Hvert sjuende minutt eller så kommer jervene fra Michigan for å ta maisen. Da ringer alarmen, og man kan forsvare byen med
// maiskanonen (raid.js). Lar man være, skjer det ingenting. Kanonen står ved siden av hovedkvarteret, så man kan øve når man vil.
const RAID_ALARM = 55; // så lenge alarmen varer, i sekunder på basen
const RAID_PRIZES = [[3, 5, ''], [5, 15, 'wood'], [8, 12, ''], [10, 25, 'gold'], [13, 20, ''], [15, 50, 'gold'], [20, 80, 'cosmic']]; // første gang man når bølgen: edelstener og kasse
let raidOn = 0, raidWait = 90 + Math.random() * 60, raid = null;
const raidTx = (k, v) => raidText(getLang(), k, v);
const raidOpen = () => S.tut >= 5 && S.stats.won >= 2;
const cannonHTML = () => (raidOpen() ? `<button type="button" class="cannon-spot${raidOn ? ' alarm' : ''}" data-action="cannon" aria-label="${raidTx('cannon')}">${cannonArt()}<i>!</i></button>` : '');
function refreshCannon() { const el = $('#cannon-slot'), h = cannonHTML(); if (el && el.dataset.on !== `${!!h}${!!raidOn}`) { el.dataset.on = `${!!h}${!!raidOn}`; el.innerHTML = h; } }
function raidAlarm() {
  raidOn = RAID_ALARM; closeTownPanel(); hushToasts(); refreshCannon(); sfx.raid('alarm'); if (S.settings.vibrate) buzz(60);
  genSay(L((RAID_SAY[S.general] || RAID_SAY.buckeye).start), 4200, true); genReact('jump');
  showAlarm();
}
function showAlarm() {
  $('.raid-alarm')?.remove();
  const w = $('.stage-wrap'); if (!w || !raidOn) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'raid-alarm'; b.dataset.action = 'raid-go';
  b.innerHTML = `<span class="ra-art">${RAID_ART.grunt(S.era)}</span><span class="ra-txt"><b>${raidTx(ERAS[S.era].space ? 'alarmSpace' : 'alarm')}</b><small>${raidTx('alarmSub')}</small></span><span class="ra-go">${raidTx('defend')}</span><i class="ra-bar"><i style="width:${(raidOn / RAID_ALARM) * 100}%"></i></i>`;
  w.appendChild(b);
  toastsLow = false; lowToasts(true);
}
// Beskjedene legger seg under alarmen så lenge den vises (den stikker 30 px ned i byen, se raid.css)
let toastsLow = false;
function lowToasts(on) {
  if (on === toastsLow) return;
  const a = on && $('.raid-alarm'); toastsLow = !!a;
  $('#toasts').style.top = a ? Math.round(a.parentElement.getBoundingClientRect().top - $('#app').getBoundingClientRect().top + 39) + 'px' : '';
}
function endAlarm() { raidOn = 0; $('.raid-alarm')?.remove(); lowToasts(false); refreshCannon(); }
function runRaid(dt, calm) {
  if (raidOn) {
    lowToasts(calm);
    if (!calm) return;
    raidOn -= dt;
    const i = $('.ra-bar i'); if (i) i.style.width = Math.max(0, (raidOn / RAID_ALARM) * 100) + '%'; else showAlarm();
    if (raidOn <= 0) { endAlarm(); raidWait = 260 + Math.random() * 120; toast(raidTx('gone')); }
    return;
  }
  if (NOAUTO || !raidOpen() || document.hidden || $('.battle')) return;
  raidWait -= dt;
  if (raidWait > 0 || !calm || happen.active() || town.sel || (EV.currentEvent(S) && Date.now() - S.ev.cur.at < 30e3)) return; // ikke to nye ting på én gang
  raidWait = 380 + Math.random() * 120;
  refreshCannon(); raidAlarm();
}
const nextPrize = () => RAID_PRIZES.find(([w]) => w > (S.raid.best || 0));
function openCannon() {
  if (raidOn) { startRaid(false); return; }
  const p = nextPrize(), best = S.raid.best;
  openModal(`<div class="modal-head"><h2 class="h2">${raidTx('cannon')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <div class="cannon-top"><span class="ct-art">${cannonArt()}</span><div><b>${best ? raidTx('best', { n: best }) : raidTx('noBest')}</b>${p ? `<span class="ct-next">${raidTx('next', { n: p[0] })}<em>${ico('gem')}${p[1]}${p[2] ? ` + ${ico('crate')}` : ''}</em></span>` : ''}</div></div>
    <p class="muted">${raidTx('cannonText')}</p><button type="button" class="btn btn-gold wide" data-action="raid-practice">${ico('target')} ${raidTx('practice')}</button>`, 'cannon-modal');
}
function startRaid(practice) {
  if (raid || $('.battle')) return;
  endAlarm(); happen.stop(); unlockAudio(); closeTownPanel();
  if (!practice) raidWait = 380 + Math.random() * 120;
  modalCount++; hushToasts();
  const era = ERAS[S.era], base = Math.max(12, E.baseIncome(S)), here = regionsOfEra(S.era), r = here.filter((x) => S.conquered[x.id]).pop() || here[0];
  const own = BUILDINGS.filter((b) => S.buildings[b.id] > 0).slice(-4).map((b) => A.buildingArt(b.id)), town4 = [own[0] || '', own[2] || '', A.hq(era.hq), own[1] || '', own[3] || ''];
  const first = !S.raid.n; let sum = 0;
  raid = openRaid({
    root: $('#overlay-root'), region: r, era: S.era, space: !!era.space, reduced: reducedMotion(), lang: getLang(), gen: S.general, body: A.mascot('happy'), pet: PT.petLevel(S, S.pet) ? petArt(S.pet, PT.petLevel(S, S.pet)) : '', face: (m) => miniGeneral(m === 'win' ? 'happy' : 'sad'), town: town4, ico, sfx, practice, first,
    vib: (n) => { if (S.settings.vibrate) buzz(n); },
    pay(share, wave, rich) { const v = base * waveSeconds(wave) * share * (practice ? 1 : 3) * (1 + 0.4 * rich) * (1 + PT.petBonus(S, 'raid')); S.money += v; S.totalEarned += v; sum += v; return '+' + money(v); },
    total: () => money(sum),
    music: () => music(),
    video: M.adsEnabled() ? (go) => watchAd('raid', go) : null,
    finish(res) {
      const lines = [], old = S.raid.best || 0;
      S.raid.n++; S.raid.best = Math.max(old, res.waves); if (res.won && !practice) S.raid.saved++;
      S.stats.raidWaves = (S.stats.raidWaves || 0) + res.waves; S.stats.raidKills = (S.stats.raidKills || 0) + res.kills;
      for (const [w, n, crate] of RAID_PRIZES) if (w > old && w <= res.waves) { S.gems += n; lines.push(`${raidTx('wave', { n: w })}: ${ico('gem')}+${n}`); if (crate) { C.addCrate(S, crate); lines.push(`${ico('crate')} ${esc(L(C.CRATE_BY_ID[crate].name))}`); } }
      if (res.won && !practice) { S.gems += 5; lines.push(`${ico('gem')}+5`); }
      const tr = PT.addTreats(S, Math.min(8, Math.ceil(res.waves / 2)));
      if (tr) lines.push(`${ico('treat')}+${tr}`);
      persist();
      return { record: res.waves > old && res.waves > 0, lines };
    },
    close(again) {
      raid = null; modalCount = Math.max(0, modalCount - 1); hideBehind(false);
      if (again) { startRaid(true); return; }
      renderTab(); updateHUD(); updateBadges(); music(); persist(); checkGoals(); maybeInterstitial();
    },
  });
  setTimeout(() => { if (raid) hideBehind(true); }, 320);
}

// ---------------- OPPDRAG OG TROFEER ----------------
// Linja under kapittelet viser oppdraget du er nærmest å bli ferdig med. Trykk på den for å se alle tre, eller for å hente belønningen.
let goalsTab = 'missions', trophySel = '';
const goalsOn = () => S.tut >= 5;
const missionTxt = (m) => esc(G.missionText(S, m, getLang(), fmt, money));
const goalNums = (m, p) => { const f = G.MISSION_BY_ID[m.id].cash ? money : fmt; return `${f(p.v)} / ${f(p.n)}`; };
const pctTxt = (n) => `+${n} %`;
function goalStripHTML() {
  if (!goalsOn()) return `<span class="era-goal">${esc(L(ERAS[S.era].goal))}</span>`;
  G.ensureMissions(S);
  const i = G.topMission(S), m = S.missions.list[i];
  if (!m) return '';
  const p = G.missionProgress(S, m);
  return `<button type="button" class="goal-strip${p.done ? ' done' : ''}" data-action="${p.done ? 'goal-claim' : 'goals'}" data-i="${i}" data-sig="${i}:${m.id}:${m.n}:${p.done ? 1 : 0}">
    <i class="gs-fill" style="width:${(p.frac * 100).toFixed(1)}%"></i>${ico(p.done ? 'gift' : G.MISSION_BY_ID[m.id].ico)}<b class="gs-t">${missionTxt(m)}</b>
    <span class="gs-n">${p.done ? t('goal_claim') : goalNums(m, p)}</span><span class="gs-r">${ico('gem')}${m.gems}</span></button>`;
}
// Bare det som har endret seg skrives på nytt, så linja kan trykkes på mens tallene løper
function refreshGoalStrip() {
  const box = $('#base-line'), strip = box && box.querySelector('.goal-strip');
  if (!box || (!strip && !goalsOn())) return;
  const i = G.topMission(S), m = S.missions.list[i];
  if (!m) return;
  const p = G.missionProgress(S, m);
  if (!strip || strip.dataset.sig !== `${i}:${m.id}:${m.n}:${p.done ? 1 : 0}`) {
    box.innerHTML = goalStripHTML();
    const slot = $('#goals-slot');
    if (slot) slot.innerHTML = goalsBtnHTML();
    return;
  }
  if (p.done) return;
  const w = (p.frac * 100).toFixed(1) + '%', txt = goalNums(m, p), fill = $('.gs-fill', strip), n = $('.gs-n', strip);
  if (fill.style.width !== w) fill.style.width = w;
  if (n.textContent !== txt) n.textContent = txt;
}
// Rund knapp på små skjermer, der det ikke er plass til linja
function goalsBtnHTML() {
  if (!goalsOn()) return '';
  const n = G.missionsReady(S);
  return `<button type="button" class="stage-btn goals-btn ${n ? 'ready' : ''}" data-action="goals" aria-label="${t('goals_title')}">${ico('target')}<span class="dot"></span></button>`;
}
// Sjekkes hvert sekund (ikke midt i en kamp): oppdrag som er klare, og nye trofeer
function checkGoals() {
  if (!goalsOn() || $('.battle')) return;
  const ready = G.latchMissions(S);
  if (ready.length) {
    sfx.goalReady();
    if ((tab !== 'base' || modalCount) && !$('.modal.quiet')) toast(t('goal_ready', { x: G.missionText(S, ready[0], getLang(), fmt, money) }), 'gold');
  }
  const fresh = G.checkTrophies(S);
  heldTrophies = [...heldTrophies, ...fresh];
  if (heldTrophies.length && !$('.modal.quiet')) { const show = heldTrophies; heldTrophies = []; trophyToast(show); } // vent til slike vinduer er lukket
  if (ready.length || fresh.length) { updateHUD(); persist(); }
  if ($('.goals-modal') && goalsTab === 'missions') refreshGoalsModal();
}
// Beskjeder fra rett før kampen ville dekket livmålerne. De tas bort, og trofeene vises på nytt etterpå
let shownTrophies = [], heldTrophies = [];
function hushToasts() {
  if ($('.trophy-toast:not(.out)')) heldTrophies = shownTrophies;
  $('#toasts').replaceChildren();
}
function trophyToast(list) {
  const x = list[list.length - 1], many = list.length > 1;
  shownTrophies = list;
  sfx.trophy();
  $$('.trophy-toast').forEach((x) => x.remove());
  toast('', 'trophy-toast', `<span class="tt-art">${trophyArt(x)}</span><span class="tt-txt"><small>${many ? t('trophy_many', { n: list.length }) : t('trophy_new')}</small><b>${esc(L(x.name))}</b><i>${t('trophy_gives', { p: pctTxt(list.length) })} · ${ico('gem')}${list.reduce((a, q) => a + G.TIER_GEMS[q.tier], 0)}</i></span>`, 3600);
  const m = $('.goals-modal');
  if (m && goalsTab === 'trophies') m.innerHTML = goalsHTML();
}
const fromEl = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
function claimGoal(i, btn) {
  const at = btn ? fromEl(btn) : [innerWidth / 2, innerHeight / 2];
  const res = G.claimMission(S, i);
  if (!res) return;
  sfx.goalClaim();
  if (S.settings.vibrate) buzz(20);
  floatText(at[0], at[1] - 8, `+${res.gems}`, 'ft-gem');
  coinsToHud(at[0], at[1], Math.min(8, res.gems), 'gem');
  if (res.crate) setTimeout(() => { sfx.fanfare(); toast(t('goal_chest_got', { c: L(C.CRATE_BY_ID[res.crate].name) }), 'gold'); }, 450);
  updateHUD();
  updateBadges();
  persist();
  const m = $('.goals-modal');
  if (m) m.innerHTML = goalsHTML(i);
  if (tab === 'base') { $('#base-line').innerHTML = goalStripHTML(); $('#base-line .goal-strip')?.classList.add('fresh'); $('#goals-slot').innerHTML = goalsBtnHTML(); }
}
function goGoal(i) {
  const m = S.missions.list[i], go = m && G.MISSION_BY_ID[m.id].go;
  if (!go) return;
  $$('.goals-modal').forEach((x) => closeModal(x));
  if (go === 'school') { armyView = 'school'; setTab('army'); return; }
  if (go === 'army') armyView = 'units';
  if (go === 'map') mapView = 'map';
  if (m.id === 'crate') shopView = 'mine';
  setTab(go);
  const card = $(`[data-card="${go === 'build' ? 'b' : 'u'}:${m.arg}"]`);
  if (card) { card.scrollIntoView({ block: 'center' }); card.classList.add('point'); setTimeout(() => card.classList.remove('point'), 1800); }
}
function goalsHTML(fresh = -1) {
  const won = G.trophiesWon(S), ready = G.missionsReady(S);
  return `<div class="modal-head"><h2 class="h2">${ico('target')} ${goalsTab === 'missions' ? t('goals_title') : t('trophies_title')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <div class="mode-switch wide goals-tabs"><button type="button" class="${goalsTab === 'missions' ? 'on' : ''}" data-action="goals-tab" data-tab="missions">${t('goals_title')}${ready ? `<span class="n-dot">${ready}</span>` : ''}</button><button type="button" class="${goalsTab === 'trophies' ? 'on' : ''}" data-action="goals-tab" data-tab="trophies">${t('trophies_title')} ${won}/${G.TROPHIES.length}</button></div>
    ${goalsTab === 'missions' ? missionsHTML(fresh) : trophiesHTML()}`;
}
function missionsHTML(fresh) {
  const done = S.missions.done, step = done % G.CHEST_EVERY, next = done - step + G.CHEST_EVERY, left = next - done, wait = G.swapLeft(S);
  return `<div class="goal-list">${S.missions.list.map((m, i) => {
    const p = G.missionProgress(S, m), d = G.MISSION_BY_ID[m.id];
    return `<div class="goal-card${p.done ? ' done' : ''}${i === fresh ? ' fresh' : ''}" data-goal="${i}"><span class="gc-ico">${ico(p.done ? 'gift' : d.ico)}</span>
      <div class="gc-body"><b>${missionTxt(m)}</b><div class="ms"><div class="ms-fill" style="width:${(p.frac * 100).toFixed(1)}%"></div><span>${goalNums(m, p)}</span></div>
        <div class="gc-row"><span class="gc-gems">${ico('gem')}${m.gems}</span>${p.done ? '' : `<button type="button" class="link-btn gc-swap" data-action="goal-swap" data-i="${i}" ${wait ? 'disabled' : ''}>${ico('swap')} ${t('goal_swap')}</button>`}</div></div>
      ${p.done ? `<button type="button" class="btn btn-gold" data-action="goal-claim" data-i="${i}">${t('goal_claim')}</button>` : `<button type="button" class="btn btn-soft" data-action="goal-go" data-i="${i}">${t('goal_go')}</button>`}</div>`;
  }).join('')}</div>
  <p class="small muted center" id="swap-wait" ${wait ? '' : 'hidden'}>${t('goal_swap_wait', { t: clock(wait) })}</p>
  <div class="goal-chest"><span class="gch-art">${A.crateArt(G.chestFor(next))}</span><div><b>${left === 1 ? t('goal_chest_1') : t('goal_chest', { n: left })}</b><span class="gch-seg">${Array.from({ length: G.CHEST_EVERY }, (_, k) => `<i class="${k < step ? 'on' : ''}"></i>`).join('')}</span><small>${t('goals_done', { n: fmt(done) })}</small></div></div>`;
}
function refreshGoalsModal() {
  const wait = G.swapLeft(S), w = $('#swap-wait');
  if (w) { w.hidden = !wait; w.textContent = t('goal_swap_wait', { t: clock(wait) }); }
  S.missions.list.forEach((m, i) => {
    const c = $(`.goal-card[data-goal="${i}"]`), p = G.missionProgress(S, m);
    if (!c) return;
    if (p.done !== c.classList.contains('done')) { $('.goals-modal').innerHTML = goalsHTML(); return; }
    $('.ms-fill', c).style.width = (p.frac * 100).toFixed(1) + '%';
    $('.ms span', c).textContent = goalNums(m, p);
    const b = $('.gc-swap', c);
    if (b) b.disabled = !!wait;
  });
}
const secsTxt = (v) => duration(v);
function trophyNums(x, p) { const f = x.cash ? money : x.secs ? secsTxt : fmt; return `${f(p.v)} / ${f(p.n)}`; }
function trophiesHTML() {
  const won = G.trophiesWon(S);
  const sel = G.TROPHY_BY_ID[trophySel] || G.nearestTrophy(S) || G.TROPHIES[0];
  const p = G.trophyProgress(S, sel), hide = sel.secret && !p.done;
  return `<div class="tro-sel ${p.done ? 'won' : ''}"><span class="tro-big">${hide ? '<b>?</b>' : trophyArt(sel)}</span><div>
      ${trophySel ? '' : `<div class="eyebrow">${t('trophy_next')}</div>`}<b>${hide ? t('trophy_secret') : esc(L(sel.name))}</b><p>${hide ? t('trophy_secret_hint') : esc(L(sel.desc))}</p>
      ${p.done ? `<small>${ico('check')} ${t('trophy_won_at', { d: new Date(S.trophies[sel.id]).toLocaleDateString(getLang() === 'nb' ? 'nb-NO' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' }) })}</small>` : hide ? '' : `<div class="ms"><div class="ms-fill" style="width:${(p.frac * 100).toFixed(1)}%"></div><span>${trophyNums(sel, p)}</span></div>`}</div></div>
    <p class="tro-sum">${t('trophy_sum', { a: won, b: G.TROPHIES.length, p: pctTxt(won) })}</p>
    <div class="tro-cab">${G.TROPHIES.map((x) => { const q = G.trophyProgress(S, x), h = x.secret && !q.done; return `<button type="button" class="tro t${x.tier}${q.done ? ' won' : ''}${x.id === sel.id ? ' sel' : ''}" data-action="trophy" data-id="${x.id}" aria-label="${h ? t('trophy_secret') : esc(L(x.name))}">${h ? '<span class="tro-q">?</span>' : trophyArt(x)}${q.done || h ? '' : `<i class="tro-bar"><i style="width:${(q.frac * 100).toFixed(0)}%"></i></i>`}</button>`; }).join('')}</div>`;
}
function openGoals(which = 'missions') {
  goalsTab = which;
  trophySel = '';
  G.ensureMissions(S);
  $$('.goals-modal').forEach((x) => closeModal(x));
  openModal(goalsHTML(), 'goals-modal');
}
function pickTrophy(id) {
  trophySel = id;
  sfx.tab();
  const m = $('.goals-modal'), top = $('.tro-cab', m)?.scrollTop || 0;
  m.innerHTML = goalsHTML();
  $('.tro-cab', m).scrollTop = top;
}
function trophyCardHTML() {
  const won = G.trophiesWon(S), last = G.TROPHIES.filter((x) => S.trophies[x.id]).sort((a, b) => S.trophies[b.id] - S.trophies[a.id]).slice(0, 5);
  return `<button type="button" class="card tro-card" data-action="trophies"><span class="tc-head2"><b>${ico('trophy')} ${t('trophies_title')}</b><span>${won}/${G.TROPHIES.length} ›</span></span>
    ${last.length ? `<span class="tro-row">${last.map((x) => `<span>${trophyArt(x)}</span>`).join('')}</span>` : ''}<small>${t('trophy_sum', { a: won, b: G.TROPHIES.length, p: pctTxt(won) })}</small></button>`;
}

// ---------------- POWERUPS I HOVEDKVARTERET ----------------
const clock = (ms) => { const sec = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
// Gullstatuen er en statue av generalen din
const puArt = (id) => (id === 'statue' ? `<span class="pu-statue-wrap">${A.powerupArt('pedestal')}<span class="pu-statue">${A.mascot()}</span></span>` : A.powerupArt(id));
function stageExtrasHTML() {
  const now = Date.now();
  const items = PU.SLOTS && S.pu ? S.pu.slots.map((x, i) => (x && x.until > now ? `<div class="pu-on slot-${i}" data-id="${x.id}">${puArt(x.id)}</div>` : '')).join('') : '';
  return `${PU.isActive(S, 'shield', now) ? '<div class="shield-dome"></div>' : ''}${items}`;
}
const puSig = () => S.pu.slots.map((x) => (x && x.until > Date.now() ? x.id : '-')).join(',') + '|' + JSON.stringify(S.pu.inv);
function puCardHTML() {
  const now = Date.now();
  const price = PU.boxPrice(E.baseIncome(S));
  const inv = Object.entries(S.pu.inv).filter(([, n]) => n > 0);
  return `<div class="pu-head"><div><div class="eyebrow">${t('pu_title')}</div><h3>${t('pu_sub')}</h3></div><button type="button" class="link-btn" data-action="pu-odds">${ico('info')} ${t('see_odds')}</button></div>
  <div class="pu-slots">${S.pu.slots.map((x, i) => {
    if (x && x.until > now) {
      const q = PU.PU_BY_ID[x.id];
      const left = x.until - now;
      return `<button type="button" class="pu-slot on r-${q.rarity}" data-action="pu-slot" data-i="${i}"><span class="pu-slot-art">${puArt(q.id)}</span><b>${esc(L(q.name))}</b><span class="pu-time" data-i="${i}">${clock(left)}</span><span class="pu-bar"><span data-i="${i}" style="width:${(left / x.total) * 100}%"></span></span></button>`;
    }
    return `<button type="button" class="pu-slot empty" data-action="pu-slot" data-i="${i}"><span class="pu-plus">${ico('plus')}</span><span>${t('pu_empty')}</span></button>`;
  }).join('')}</div>
  ${inv.length ? `<div class="pu-inv-title">${t('pu_stock')}</div><div class="pu-inv">${inv.map(([id, n]) => {
    const q = PU.PU_BY_ID[id];
    return `<button type="button" class="pu-chip r-${q.rarity}${PU.isActive(S, id, now) ? ' active' : ''}" data-action="pu-install" data-id="${id}"><span class="pu-chip-art">${puArt(id)}</span><b>${esc(L(q.name))}</b><span class="pu-n">×${n}</span></button>`;
  }).join('')}</div>` : ''}
  <div class="pu-buy">
    <button type="button" class="btn btn-gold pu-buy-money ${S.money >= price ? '' : 'cant'}" data-action="pu-buy" data-kind="money"><span>${ico('crate')} ${t('pu_buy')}</span><small id="pu-price">${money(price)}</small></button>
    <button type="button" class="btn btn-gem ${(S.gems || 0) >= PU.GEM_BOX ? '' : 'cant'}" data-action="pu-buy" data-kind="gems"><span>${t('pu_super')}</span><small>${ico('gem')} ${PU.GEM_BOX}</small></button>
  </div>`;
}
function refreshPu() {
  if (!S || tab !== 'base') return;
  const c = $('#pu-card');
  if (c) c.innerHTML = puCardHTML();
  const x = $('#stage-extras');
  if (x) x.innerHTML = stageExtrasHTML();
  lastSig.pu = puSig();
}
function updatePuLive() {
  const now = Date.now();
  S.pu.slots.forEach((x, i) => {
    if (!x) return;
    const el = $(`.pu-time[data-i="${i}"]`);
    if (el) el.textContent = clock(x.until - now);
    const bar = $(`.pu-bar span[data-i="${i}"]`);
    if (bar) bar.style.width = Math.max(0, (x.until - now) / x.total) * 100 + '%';
  });
  const price = PU.boxPrice(E.baseIncome(S));
  const pe = $('#pu-price');
  if (pe) { const txt = money(price); if (pe.textContent !== txt) pe.textContent = txt; }
  $('.pu-buy-money')?.classList.toggle('cant', S.money < price);
  $('.pu-card .btn-gem')?.classList.toggle('cant', (S.gems || 0) < PU.GEM_BOX);
}
function buyPowerupFlow(kind) {
  unlockAudio();
  const price = PU.boxPrice(E.baseIncome(S));
  const q = PU.buyBox(S, kind, price);
  if (!q) { sfx.nope(); toast(kind === 'gems' ? t('not_enough_gems') : t('pu_need_money')); return; }
  persist(); updateHUD(); refreshPu(); sfx.crate();
  const reel = [];
  for (let i = 0; i < 16; i++) reel.push(PU.POWERUPS[Math.floor(Math.random() * PU.POWERUPS.length)]);
  reel.push(q);
  const m = openModal(`<div class="pu-roll-head"><div class="eyebrow">${kind === 'gems' ? t('pu_super') : t('pu_box')}</div><h2 class="h2">${t('pu_rolling')}</h2></div>
    <div class="pu-reel-wrap"><div class="pu-reel">${reel.map((x) => `<div class="pu-reel-item r-${x.rarity}">${puArt(x.id)}</div>`).join('')}</div><div class="pu-reel-mark"></div></div>
    <div class="pu-result"></div>`, 'pu-modal');
  const el = $('.pu-reel', m);
  const fast = reducedMotion();
  if (!fast) {
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translateX(calc(var(--pu-item) * -${reel.length - 1}))`; }));
    let k = 0;
    const tick = () => { if (k++ < 9 && m.isConnected) { sfx.click(); setTimeout(tick, 60 + k * 22); } };
    tick();
  } else el.style.transform = `translateX(calc(var(--pu-item) * -${reel.length - 1}))`;
  setTimeout(() => showPuResult(m, q), fast ? 50 : 1650);
}
function showPuResult(m, q) {
  if (!m.isConnected) return;
  const now = Date.now();
  const canNow = PU.freeSlot(S, now) >= 0 && !PU.isActive(S, q.id, now);
  sfx.milestone();
  m.querySelector('.modal').classList.add('pu-done');
  $('.pu-roll-head h2', m).textContent = t('pu_got', { p: L(q.name) });
  $('.pu-result', m).innerHTML = `${rarityChip(q.rarity)}<p class="pu-desc"><b>${esc(L(q.desc))}</b><br>${t('pu_lasts', { m: q.mins })}</p>
    ${canNow ? `<button type="button" class="btn btn-gold big" data-action="pu-install" data-id="${q.id}">${t('pu_install_now')}</button><button type="button" class="btn btn-soft" data-action="close">${t('pu_keep')}</button>`
    : `<p class="small">${PU.isActive(S, q.id, now) ? t('pu_already_toast') : t('pu_full_kept')}</p><button type="button" class="btn btn-gold big" data-action="close">OK</button>`}`;
}
function puSlotFlow(i) {
  const now = Date.now();
  const x = S.pu.slots[i];
  if (x && x.until > now) {
    const q = PU.PU_BY_ID[x.id];
    openModal(`<div class="modal-head"><h2 class="h2">${esc(L(q.name))}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
      <div class="pu-big">${puArt(q.id)}</div>${rarityChip(q.rarity)}
      <p class="pu-desc"><b>${esc(L(q.desc))}</b><br>${t('pu_left', { t: clock(x.until - now) })}</p>
      <button type="button" class="btn btn-gold big" data-action="close">OK</button>`, 'pu-modal');
    return;
  }
  const inv = Object.entries(S.pu.inv).filter(([, n]) => n > 0);
  const price = PU.boxPrice(E.baseIncome(S));
  openModal(`<div class="modal-head"><h2 class="h2">${t('pu_choose')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    ${inv.length ? `<div class="pu-choose">${inv.map(([id, n]) => {
      const q = PU.PU_BY_ID[id];
      const on = PU.isActive(S, id, now);
      return `<button type="button" class="pu-choice r-${q.rarity}" data-action="pu-install" data-id="${id}" data-slot="${i}" ${on ? 'disabled' : ''}><span class="pu-choice-art">${puArt(id)}</span><span class="pu-choice-txt"><b>${esc(L(q.name))}</b><span>${esc(L(q.desc))} · ${q.mins} min</span><span class="pu-n">×${n}${on ? ' · ' + t('pu_already') : ''}</span></span></button>`;
    }).join('')}</div>` : `<p class="speech">${t('pu_none')}</p>`}
    <div class="pu-buy">
      <button type="button" class="btn btn-gold ${S.money >= price ? '' : 'cant'}" data-action="pu-buy" data-kind="money"><span>${ico('crate')} ${t('pu_buy')}</span><small>${money(price)}</small></button>
      <button type="button" class="btn btn-gem ${(S.gems || 0) >= PU.GEM_BOX ? '' : 'cant'}" data-action="pu-buy" data-kind="gems"><span>${t('pu_super')}</span><small>${ico('gem')} ${PU.GEM_BOX}</small></button>
    </div>`, 'pu-modal');
}
function installPowerup(id, slot) {
  const now = Date.now();
  const q = PU.PU_BY_ID[id];
  if (!q) return false;
  if (PU.isActive(S, id, now)) { sfx.nope(); toast(t('pu_already_toast')); return false; }
  const at = Number.isInteger(slot) && slot >= 0 && (!S.pu.slots[slot] || S.pu.slots[slot].until <= now) ? slot : PU.freeSlot(S, now);
  if (at < 0) { sfx.nope(); toast(t('pu_full')); return false; }
  if (!PU.install(S, id, now, at)) { sfx.nope(); return false; }
  persist();
  sfx.powerup();
  toast(t('pu_installed', { p: L(q.name) }), 'boost');
  refreshPu();
  updateHUD();
  const el = $(`#stage-extras .pu-on.slot-${at}`);
  if (el) el.classList.add('pop');
  return true;
}
function showPuOdds() {
  openModal(`<div class="modal-head"><h2 class="h2">${t('pu_odds_title')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <table class="odds-table pu-odds"><thead><tr><th></th><th>${t('pu_box')}</th><th>${t('pu_super')}</th></tr></thead><tbody>
    ${Object.keys(PU.PU_RARITIES).map((r) => `<tr><td>${rarityChip(r)}</td><td>${PU.BOX_ODDS[r]} %</td><td>${PU.GEM_BOX_ODDS[r]} %</td></tr>`).join('')}</tbody></table>
    <div class="pu-list">${PU.POWERUPS.map((q) => `<div class="pu-li r-${q.rarity}"><span class="pu-li-art">${puArt(q.id)}</span><span><b>${esc(L(q.name))}</b><span>${esc(L(q.desc))} · ${q.mins} min</span></span></div>`).join('')}</div>
    <p class="small">${t('pu_stack_note')}</p>`, 'pu-modal');
}

function onTap(e) {
  if (e.cancelable) e.preventDefault();
  unlockAudio();
  const now = performance.now();
  if (now - lastTapAt > E.COMBO_GAP * 3) combo = 0;
  combo = Math.floor(combo) + 1;
  lastTapAt = now;
  const r = E.doTap(S, Date.now(), combo, devCrit ? (devCrit === 2 ? () => 0 : () => 0.004) : Math.random);
  devCrit = 0;
  const skin = C.equippedSkin(S, 'tap');
  const hq = $('#hq');
  if (hq && hq.animate) hq.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06,.9)' }, { transform: 'scale(.97,1.05)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
  let x, y;
  if (e.clientX) { x = e.clientX; y = e.clientY; } else { const b = hq.getBoundingClientRect(); x = b.left + b.width / 2; y = b.top + b.height / 3; }
  if (r.crit) {
    sfx.crit(r.crit === 2);
    if (S.settings.vibrate) buzz(r.crit === 2 ? 60 : 25);
    floatText(x, y - 30, `${r.crit === 2 ? t('mega_crit') : t('crit')} +${money(r.v)}`, r.crit === 2 ? 'ft-mega' : 'ft-crit');
    tapBurst(x, y, r.crit === 2 ? 14 : 8, skin.burst);
    shakeStage(r.crit === 2);
    genReact(r.crit === 2 ? 'spin' : 'jump');
    if (r.crit === 2) { const v = voice(S.general, 'mega'); if (v) genSay(L(v), 1500); }
  } else {
    sfx.tap(r.tier);
    if (S.settings.vibrate) buzz(8);
    floatText(x + (Math.random() * 30 - 15), y - 10, '+' + money(r.v), 'ft-money ' + (skin.ft || ''));
    if (Math.random() < 0.3 + r.tier * 0.12) tapBurst(x, y, 3, skin.burst);
    genReact('bob');
  }
  if (r.tier > comboShownTier) {
    comboShownTier = r.tier;
    E.bump(S, 'combo' + r.tier);
    const b = hq.getBoundingClientRect();
    floatText(b.left + b.width / 2, b.top + 10, t('combo_up', { m: multTxt(r.mult / (r.crit === 2 ? E.CRIT.megaMult : r.crit ? E.CRIT.mult : 1)) }), 'ft-combo');
    sfx.comboUp(r.tier);
    if (r.tier >= 3) genSay(say('combo' + Math.min(4, r.tier), 'combo_say_' + Math.min(4, r.tier)), 1600);
  }
  updateCombo();
  updateHUD();
  if (S.tut === 0) updateTutorial();
}

// ---------------- OHIO-POSTEN ----------------
let paperDue = ''; // område avisa skal melde om når skjermen er ledig
const paperFresh = () => NEWS.edition(S) >= (S.paper || 0);
const paperBoxHTML = () => (S.tut < 5 ? '' : `<button type="button" class="paper-box ${paperFresh() ? 'fresh' : ''}" data-action="paper" aria-label="${paperFresh() ? t('paper_fresh') : t('paper_name')}">${paperBoxSVG(paperFresh())}</button>`);
const paperClipHTML = (id) => (NEWS.HEADLINES[id] ? `<button type="button" class="news-clip" data-action="paper" data-id="${id}"><i>${t('paper_name')}</i><b>${esc(L(NEWS.HEADLINES[id]))}</b></button>` : '');
const PAPER_LEADS = [
  { nb: '{g} tok {r} i går. Skiltene skal byttes i løpet av uka.', en: '{g} took {r} yesterday. The signs will be changed during the week.' },
  { nb: 'Slaget var over før pausen. {g} takker moren sin og maisen.', en: 'The battle was over before half-time. {g} thanks their mother and the corn.' },
  { nb: '«Vi hadde egentlig tenkt oss et annet sted», sier {g}.', en: '“We were actually heading somewhere else,” says {g}.' },
  { nb: 'Innbyggerne får beholde navnene sine, men stedet heter nå Ohio.', en: 'The locals may keep their names, but the place is now called Ohio.' },
  { nb: '{g} holdt seierstale i 40 minutter. Ingen turte å gå.', en: '{g} gave a victory speech for 40 minutes. Nobody dared to leave.' },
  { nb: 'Alt gikk etter planen, sier {g}. Planen er ikke funnet.', en: 'Everything went to plan, says {g}. The plan has not been found.' },
];
const PAPER_LEAD0 = { nb: '{g} har flyttet inn i låven i {v} og peker på et kart.', en: '{g} has moved into the barn in {v} and keeps pointing at a map.' };
function openPaper(id) {
  const past = id && S.conquered[id] ? Object.keys(S.conquered).indexOf(id) + 1 + (S.prestige || 0) * REGIONS.length : 0;
  const p = past ? NEWS.frontPage(S, id, past) : NEWS.frontPage(S);
  const g = L(C.GENERAL_BY_ID[S.general].name), r = p.region;
  const lead = fill(L(r ? PAPER_LEADS[p.no % PAPER_LEADS.length] : PAPER_LEAD0), { g, r: r ? L(r.name) : '', v: S.name });
  const vars = { n: fmt(population(S)), a: fmt(E.armySize(S)), m: money(S.money), k: fmt(NEWS.edition(S)) };
  const best = UNITS.filter((u) => S.units[u.id] > 0).pop() || UNITS[0];
  if (!past || past === NEWS.edition(S)) { S.paper = NEWS.edition(S) + 1; persist(); refreshPaper(); }
  sfx.paper();
  openModal(`<div class="np-top"><span>${t('paper_no', { n: p.no })}</span><span>${t('paper_since')}</span><span>${t('paper_price')}</span></div>
    <h2 class="np-mast">${t('paper_name')}</h2>
    <h3 class="np-head">${esc(L(p.head))}</h3>
    <figure class="np-pic"><div><span class="np-l">${r ? enemyArtFor(r) : A.buildingArt('cow')}</span>${A.flagSvg('np-flag')}<span class="np-r">${r ? A.unitArt(best.id, 'me') : miniGeneral()}</span></div><figcaption>${esc(L(p.caption))}</figcaption></figure>
    <p class="np-lead">${esc(lead)}</p>
    <div class="np-notes">${p.notes.map(([a, b]) => `<div><b>${esc(L(a))}</b><p>${esc(fill(L(b), vars))}</p></div>`).join('')}</div>
    <button type="button" class="btn btn-soft" data-action="close">${t('paper_close')}</button>`, 'newspaper');
}
function refreshPaper() { const el = $('#paper-slot'); if (el) el.innerHTML = paperBoxHTML(); }
// Etter en erobring dukker overskriften opp øverst når skjermen er ledig. Trykk på den for å lese avisa.
function paperNews() {
  if (!paperDue || modalCount || (tab !== 'base' && tab !== 'map') || $('.toast') || document.hidden) return;
  const id = paperDue;
  paperDue = '';
  if (!NEWS.HEADLINES[id] || !S.conquered[id]) return;
  sfx.paper();
  toast('', 'paper-toast', paperClipHTML(id), 4600);
  refreshPaper();
}

// ---------------- NYTT I SPILLET ----------------
// Vises én gang for dem som har spilt før. Øk NOTE_ID når det kommer noe stort nytt.
const NOTE_ID = 2, NOTE_GEMS = 50;
const noteDue = () => (S.flags.note || 0) < NOTE_ID && S.tut >= 5;
function showNote(then) {
  G.checkTrophies(S); // trofeene man alt har gjort seg fortjent til, telles med her i stedet for å regne ned etterpå
  const won = S.flags.note ? 0 : Object.keys(S.trophies).length, ready = PT.petReady(S).length;
  const row = (art, k, extra = '') => `<div class="note-row"><span class="note-art">${art}</span><span><b>${t('note_' + k)}</b><small>${t('note_' + k + '_p')}${extra}</small></span></div>`;
  const panel = panelSVG({ w: 3, bg: ['burst', '#ffd23f', '#ffb100'], art: [['face', 'happy', 88, 172, 158]] }, getLang()); // generalen din i ei rute
  openModal(`${COMIC_DEFS}<h2 class="big-title">${t('note_title')}</h2>
    <p class="note-intro">${esc(t('note_intro', { v: S.name }))}${S.flags.rebased && !S.flags.note ? ' ' + t('note_rebased') : ''}${won ? ' ' + (won === 1 ? t('note_won_1') : t('note_won', { n: won })) : ''}</p>
    <div class="note-list">
      ${row(HP_ART.ufo(), 'life')}
      ${row(RAID_ART.grunt(0), 'raid')}
      ${row(petArt('goose', 1), 'pets', ready ? ` <i>${t('note_pets_n', { n: ready })}</i>` : '')}
      ${row(twistIcon('monkey'), 'twist')}
      ${row(`<span class="note-cx">${panel}</span>`, 'comic')}
    </div>
    <button type="button" class="btn btn-gold big" data-action="note-ok">${ico('gem')} ${t('note_btn', { n: NOTE_GEMS })}</button>`, 'note-modal', then);
  persist();
}
function noteOk(btn) {
  const r = btn.getBoundingClientRect();
  S.flags.note = NOTE_ID;
  S.gems += NOTE_GEMS;
  persist();
  sfx.goalClaim();
  coinsToHud(r.left + r.width / 2, r.top + r.height / 2, 8, 'gem');
  closeModal(btn);
  updateHUD();
}

// ---------------- LISTER (bygg / hær) ----------------
function itemCardHTML(kind, it) {
  const n = E.owned(S, kind, it.id);
  const mult = E.milestoneMult(n) * pm();
  const each = (kind === 'b' ? it.income : it.power) * mult;
  const total = kind === 'b' ? E.buildingIncome(S, it) : E.unitPower(S, it);
  const nxt = E.nextMilestone(n), prev = E.prevMilestone(n);
  const msW = nxt ? ((n - prev) / (nxt - prev)) * 100 : 100;
  const isNew = it.era === S.era && S.era > 0 && n === 0;
  return `<div class="item-card" data-card="${kind}:${it.id}">
    <div class="item-art">${itemArt(it)}<span class="count">${fmt(n)}</span>${isNew ? `<span class="new-tag">${t('new_badge')}</span>` : ''}</div>
    <div class="item-body">
      <div class="item-name">${esc(L(it.name))}${kind === 'u' && it.cls ? `<span class="cls-tag">${ico('cls_' + it.cls)}${esc(L(CLASSES[it.cls].name))}</span>` : ''}</div>
      <div class="item-desc">${esc(L(it.desc))}</div>
      <div class="item-stat">${kind === 'b' ? t('each_income', { v: money(each) }) : t('each_power', { v: fmt(each) })}${n ? ` · <b>${kind === 'b' ? t('total_income', { v: money(total) }) : t('total_power', { v: fmt(total) })}</b>` : ''}</div>
      <div class="ms"><div class="ms-fill" style="width:${msW}%"></div><span>${nxt ? t('milestone', { n, m: nxt }) : t('milestone_done')}</span></div>
    </div>
    <button class="buy-btn" data-action="buy" data-kind="${kind}" data-id="${it.id}"><span class="lbl"></span><span class="price"></span></button>
  </div>`;
}

function renderList(kind) {
  const items = kind === 'b' ? BUILDINGS : UNITS;
  const avail = items.filter((it) => it.era <= S.era).sort((a, b) => b.era - a.era || a.cost - b.cost);
  const teaser = items.find((it) => it.era === S.era + 1);
  const head = kind === 'b'
    ? `<div class="screen-head"><div><div class="eyebrow">${t('build_title')}</div><div class="big-num">${ico('coin')}+${money(E.incomePerSec(S))}/s</div></div>${modeSwitch()}</div>`
    : `${armyToggle()}<div class="screen-head"><div><div class="eyebrow">${t('army_title')} · ${t('units_count', { n: fmt(E.armySize(S)) })}</div><div class="big-num">${ico('swords')}${fmt(E.armyPower(S))}</div></div>${modeSwitch()}</div>`;
  const el = $(kind === 'b' ? '#scr-build' : '#scr-army');
  el.innerHTML = `<div class="pad stack">${head}
    ${kind === 'u' && E.armySize(S) ? `<div class="mini-parade">${paradeHTML()}</div>` : ''}
    ${avail.map((it) => itemCardHTML(kind, it)).join('')}
    ${teaser ? `<div class="item-card locked"><div class="item-art">${itemArt(teaser)}</div><div class="item-body"><div class="item-name">???</div><div class="item-desc">${ico('lock')} ${t('locked_until', { era: esc(L(ERAS[teaser.era].title)) })}</div></div></div>` : ''}
    ${kind === 'b' ? tapCardHTML() : ''}
  </div>`;
  updateBuyButtons();
}

function armyToggle() {
  const canSpend = DOCTRINES.some((d) => E.docLevel(S, d.id) < DOC_MAX && (S.medals || 0) >= docCost(E.docLevel(S, d.id)));
  return `<div class="mode-switch wide army-toggle" role="group">
    <button type="button" class="${armyView === 'units' ? 'on' : ''}" data-action="armyview" data-view="units">${ico('army')} ${t('army_units')}</button>
    <button type="button" class="${armyView === 'school' ? 'on' : ''}" data-action="armyview" data-view="school">${ico('medal')} ${t('army_school')}${canSpend ? ' <span class="count-dot">!</span>' : ''}</button>
  </div>`;
}
// ---------------- KRIGSSKOLEN ----------------
function renderSchool() {
  const g = C.GENERAL_BY_ID[S.general];
  const ab = g.perk && g.perk.ability ? C.ABILITIES[g.perk.ability] : null;
  $('#scr-army').innerHTML = `<div class="pad stack">${armyToggle()}
    <div class="screen-head"><div><div class="eyebrow">${t('school_title')}</div><div class="big-num">${ico('medal')}${fmt(S.medals || 0)}</div></div></div>
    <p class="school-intro">${t('school_intro')}</p>
    <div class="card gen-perk-card"><div class="gp-art">${miniGeneral()}</div><div class="gp-txt"><b>${esc(L(g.name))}</b><span>${esc(L(g.style))}</span>${ab ? `<span class="gp-ab">${t('ability')}: <b>${esc(L(ab.name))}</b> – ${esc(L(ab.desc))}</span>` : ''}</div></div>
    <div class="doc-grid">${DOCTRINES.map((d) => docCardHTML(d)).join('')}</div>
    <div class="school-foot"><span>${t('medals_earned', { n: fmt(S.medalsEarned || 0) })}</span>
      <button type="button" class="btn btn-soft" data-action="doc-respec" ${E.docSpent(S) ? '' : 'disabled'}>${t('respec')} · ${ico('gem')} ${E.RESPEC_GEMS}</button></div>
  </div>`;
}
function docCardHTML(d) {
  const lvl = E.docLevel(S, d.id);
  const max = lvl >= DOC_MAX;
  const cost = docCost(lvl);
  return `<div class="doc-card ${max ? 'max' : ''}"><div class="doc-ico">${ico(d.icon)}</div>
    <div class="doc-body"><b>${esc(L(d.name))}</b><span>${esc(L(d.desc))}</span>
      <div class="doc-pips" aria-label="${lvl}/${DOC_MAX}">${Array.from({ length: DOC_MAX }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('')}</div></div>
    <button type="button" class="buy-btn doc-btn ${!max && (S.medals || 0) >= cost ? '' : 'cant'}" data-action="doc-up" data-id="${d.id}" ${max ? 'disabled' : ''}><span class="lbl">${max ? t('max') : t('upgrade')}</span>${max ? '' : `<span class="price">${ico('medal')}${cost}</span>`}</button>
  </div>`;
}

function modeSwitch() {
  const m = buyMode();
  return `<div class="mode-switch" role="group">${MODES.map((x) => `<button type="button" class="${x === m ? 'on' : ''}" data-action="mode" data-mode="${x}">${x === 'max' ? t('max') : '×' + x}</button>`).join('')}</div>`;
}

function updateBuyButtons() {
  const mode = buyMode();
  $$('.buy-btn[data-action="buy"]').forEach((b) => {
    const kind = b.dataset.kind, id = b.dataset.id;
    const p = E.purchasePlan(S, kind, id, mode);
    b.classList.toggle('cant', !p.ok);
    const lbl = (kind === 'b' ? t('buy') : t('recruit')) + (p.qty > 1 || mode !== 1 ? ' ×' + fmt(p.qty) : '');
    const price = money(p.cost);
    const l = $('.lbl', b), pr = $('.price', b);
    if (l.textContent !== lbl) l.textContent = lbl;
    if (pr.textContent !== price) pr.textContent = price;
  });
  const tb = $('[data-action="buytap"]');
  if (tb && S.tapLevel < E.TAP_MAX) tb.classList.toggle('cant', S.money < E.tapCost(S.tapLevel));
  markBest();
}

// Merker det kortet som gir mest igjen for pengene akkurat nå
let bestId = '';
function markBest() {
  const kind = tab === 'build' ? 'b' : tab === 'army' && armyView === 'units' ? 'u' : '';
  if (!kind) return;
  const b = S.tut >= 5 ? E.bestBuy(S, kind, E.chosenTarget(S), bestId) : null;
  bestId = b ? b.id : '';
  const extra = !b ? '' : b.q > 1 ? t('best_double', { n: b.q }) : kind === 'b' ? t('best_payback', { t: duration(Math.max(1, b.secs)) }) : '';
  const txt = t('best_buy') + (extra ? ' · ' + extra : '');
  $$('.screen:not([hidden]) .item-card[data-card]').forEach((c) => {
    const on = c.dataset.card === kind + ':' + bestId;
    let tag = $('.best-tag', c);
    c.classList.toggle('best', on);
    if (!on) { tag?.remove(); return; }
    if (!tag) { tag = document.createElement('div'); tag.className = 'best-tag'; c.appendChild(tag); }
    if (tag.dataset.t !== txt) { tag.dataset.t = txt; tag.innerHTML = ico('star') + esc(txt); }
  });
}

function refreshCard(kind, id) {
  const card = $(`[data-card="${kind}:${id}"]`);
  const it = kind === 'b' ? BUILDINGS.find((x) => x.id === id) : UNITS.find((x) => x.id === id);
  if (card && it) swapParts(card, itemCardHTML(kind, it), ['.item-art', '.item-body']);
  const head = $('.screen:not([hidden]) .big-num');
  if (head) head.innerHTML = kind === 'b' ? `${ico('coin')}+${money(E.incomePerSec(S))}/s` : `${ico('swords')}${fmt(E.armyPower(S))}`;
  const eb = $('.screen:not([hidden]) .screen-head .eyebrow');
  if (eb && kind === 'u') eb.textContent = `${t('army_title')} · ${t('units_count', { n: fmt(E.armySize(S)) })}`;
  if (kind === 'u' && !hold.n) { const mp = $('.mini-parade'); if (mp) mp.innerHTML = paradeHTML(); }
  updateBuyButtons();
}
// Bytter innholdet i deler av et element, men lar resten (kjøpsknappen fingeren ligger på) stå urørt
function swapParts(el, html, parts) {
  if (!el) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  for (const p of parts) { const a = $(p, el), b = $(p, tmp); if (a && b) a.innerHTML = b.innerHTML; }
}

function doBuy(kind, id, btn, rep = 0) {
  unlockAudio();
  const before = E.owned(S, kind, id);
  const got = E.buy(S, kind, id, buyMode());
  if (!got && rep) return 0;
  if (!got) { sfx.nope(); if (btn && btn.animate) btn.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 220 }); return 0; }
  if (rep > 1) sfx.buyTick(rep); else kind === 'b' ? sfx.buy() : sfx.recruit();
  if (S.settings.vibrate) buzz(rep > 1 ? 5 : 12);
  const after = E.owned(S, kind, id);
  if (E.milestoneMult(after) > E.milestoneMult(before)) {
    const it = (kind === 'b' ? BUILDINGS : UNITS).find((x) => x.id === id);
    setTimeout(() => sfx.milestone(), 150);
    toast(t('milestone_toast', { name: L(it.name) }), 'gold');
  }
  if (btn && !rep) { const r = btn.getBoundingClientRect(); floatText(r.left + r.width / 2, r.top, '+' + fmt(got), 'ft-buy'); }
  refreshCard(kind, id);
  if (kind === 'b') { if (tab === 'base') townBought(id); checkTownRank(); }
  updateHUD();
  if (!rep) { updateBadges(); updateTutorial(); persist(); } // når man holder inne, gjøres dette til slutt
  return got;
}
// Hold inne en kjøpsknapp for å kjøpe i fart
const hold = { on: false, kind: '', id: '', btn: null, n: 0, total: 0, timer: 0, x: 0, y: 0, end: 0 };
let quickBuys = 0, lastBuyAt = 0;
function holdStart(e) {
  const btn = e.target.closest && e.target.closest('.buy-btn[data-action="buy"], .pet-feed');
  holdStop();
  if (!btn || e.button > 0) return;
  Object.assign(hold, { on: true, kind: btn.dataset.kind || 'pet', id: btn.dataset.id, btn, n: 0, total: 0, x: e.clientX, y: e.clientY });
  hold.timer = setTimeout(holdTick, 360);
  e.target.addEventListener('touchend', holdStop, { once: true }); // kommer alltid fram, også om knappen skulle forsvinne
}
function holdTick() {
  if (!hold.on || !hold.btn.isConnected) { holdStop(); return; }
  const pet = hold.kind === 'pet', got = pet ? (++hold.n, pets.feed(hold.id, true)) : doBuy(hold.kind, hold.id, hold.btn, ++hold.n);
  if (!got) { hold.n--; if (hold.n) sfx.nope(); holdStop(); return; }
  hold.total += got;
  hold.btn.classList.add('holding');
  const fx = $('#fx'), r = hold.btn.getBoundingClientRect();
  let b = $('#hold-n');
  if (!b && fx) { b = document.createElement('div'); b.id = 'hold-n'; fx.appendChild(b); }
  if (b) { b.style.left = r.left + r.width / 2 + 'px'; b.style.top = r.top - 4 + 'px'; b.textContent = '+' + fmt(hold.total); }
  hold.timer = setTimeout(holdTick, pet ? 170 : Math.max(55, 200 - hold.n * 10));
}
function holdStop() {
  if (!hold.on) return;
  clearTimeout(hold.timer);
  hold.on = false;
  hold.btn.classList.remove('holding');
  if (!hold.n) return;
  hold.n = 0;
  hold.end = performance.now();
  if (hold.kind !== 'pet') S.flags.holdTip = 1; // kan det allerede
  const b = $('#hold-n');
  if (b) { b.id = ''; b.className = 'hold-n out'; setTimeout(() => b.remove(), 500); }
  if (hold.kind === 'pet') { pets.held(); checkGoals(); return; }
  refreshCard(hold.kind, hold.id);
  updateBadges(); updateTutorial(); persist();
}
const holdMove = (e) => { if (hold.on && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 26) holdStop(); };
// Den som trykker mange ganger på rad, får vite at det går an å holde inne
function holdTip() {
  const now = performance.now();
  quickBuys = now - lastBuyAt < 900 ? quickBuys + 1 : 0;
  lastBuyAt = now;
  if (quickBuys < 5 || S.flags.holdTip || S.tut < 5) return;
  S.flags.holdTip = 1;
  toast(t('hold_tip'), 'boost', '', 4000);
}

function doBuyTap() {
  unlockAudio();
  if (!E.buyTap(S)) { sfx.nope(); return; }
  sfx.buy();
  const w = $('#tap-card-wrap');
  if (w) w.innerHTML = tapCardHTML();
  else { const c = $('.screen:not([hidden]) .tap-card'); if (c) c.outerHTML = tapCardHTML(); }
  updateHUD();
  persist();
}

// ---------------- KART ----------------
// Kartet kan zoomes ut og inn mellom kapitlene: inn = tidligere kapitler (erobret), ut = kommende (ikke låst opp).
let mapEra = 0; // kapittelet kartet viser nå
let mapEraBase = -1; // S.era da mapEra sist ble nullstilt (et nytt kapittel viser det nye kartet)
let levelBusy = false; // en zoom-overgang mellom kapitler spilles
let vbAnim = 0; // avbryter gamle kart-animasjoner
const levelKind = (i) => (i < S.era ? 'past' : i > S.era ? 'future' : 'now');
// Hvordan et kapittel henger sammen med det forrige: 'nest' = forrige kart ligger inni hjemområdet,
// 'slide' = nabokart (Sør-Amerika ligger sør for Nord-Amerika), 'scale' = vanlig zoom uten fast punkt.
const LEVEL_LINK = { usa: 'nest', na: 'nest', sa: 'slide', world: 'scale', solar: 'nest', galaxy: 'nest' };
const SPACE_W = 1000, SPACE_H = 1300;
const TOUCH = !!window.matchMedia?.('(pointer: coarse)').matches; // på mobil settes ikke fokus av seg selv (det gir en blå ramme rundt knappen)
const reducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mapSize = (i) => (ERAS[i].space ? [SPACE_W, SPACE_H] : [MAPS[ERAS[i].map].w, MAPS[ERAS[i].map].h]);
const mapSVG = (i) => (ERAS[i].space ? spaceMapSVG(i) : geoMapSVG(i));

function mapToggle() {
  return `<div class="mode-switch" role="group">
    <button type="button" class="${mapView === 'map' ? 'on' : ''}" data-action="mapview" data-view="map">${ico('map')} ${t('map_view_map')}</button>
    <button type="button" class="${mapView === 'tree' ? 'on' : ''}" data-action="mapview" data-view="tree">${ico('tree')} ${t('map_view_tree')}</button>
  </div>`;
}
function renderMap() {
  if (mapView === 'tree') { renderTree(); return; }
  if (mapEraBase !== S.era || !ERAS[mapEra]) { mapEra = S.era; mapEraBase = S.era; }
  $('#scr-map').innerHTML = `<div class="pad"><div class="screen-head compact" id="map-head">${mapHeadHTML()}</div></div>
  <div class="${mapWrapClass()}" id="map-wrap"><div class="map-layer">${mapSVG(mapEra)}</div><div id="map-ui">${mapUiHTML()}</div></div>
  <div class="pad map-attack-slot" id="map-attack">${mapAttackHTML()}</div>
  <div class="pad stack" id="map-below">${mapBelowHTML()}</div>`;
  setupMapGestures();
}
function mapWrapClass() { return `map-wrap lvl-${levelKind(mapEra)}${ERAS[mapEra].space ? ' space' : ''}`; }
function mapHeadHTML() {
  const kind = levelKind(mapEra);
  let status;
  if (kind === 'now') { const pr = E.eraProgress(S); status = t('conquered_of', { a: pr.done, b: pr.total }); }
  else status = kind === 'past' ? t('lvl_conquered') : mapEra === S.era + 1 ? t('lvl_next') : t('lvl_locked');
  return `<div><div class="eyebrow">${t('chapter', { n: mapEra + 1 })} · ${status}</div><h2 class="h2">${esc(L(ERAS[mapEra].title))}</h2></div>${mapToggle()}`;
}
function mapUiHTML() {
  const kind = levelKind(mapEra);
  const tag = kind === 'past' ? `<span class="map-tag past">${ico('check')} ${t('lvl_conquered')}</span>`
    : kind === 'future' ? `<span class="map-tag future">${ico('lock')} ${mapEra === S.era + 1 ? t('lvl_next') : t('lvl_locked')}</span>` : '';
  const zoomed = !ERAS[mapEra].space && viewBox && viewBox.v[2] < mapSize(mapEra)[0] * 0.98;
  const dots = ERAS.map((e, i) => `<button type="button" class="zb-dot ${levelKind(i)}${i === mapEra ? ' on' : ''}" data-action="lvl" data-i="${i}" aria-label="${esc(t('chapter', { n: i + 1 }) + ': ' + L(e.title))}"${i === mapEra ? ' aria-current="true"' : ''}></button>`).join('');
  return `${tag}<div class="zoom-bar" role="group" aria-label="${esc(t('zoom_levels'))}">
    <button type="button" class="zb-btn" data-action="lvl-in" aria-label="${esc(t('zoom_in_lvl'))}" ${mapEra === 0 ? 'disabled' : ''}>${ico('plus')}</button>
    <div class="zb-dots">${dots}</div>
    <button type="button" class="zb-btn" data-action="lvl-out" aria-label="${esc(t('zoom_out_lvl'))}" ${mapEra === ERAS.length - 1 && !zoomed ? 'disabled' : ''}>${ico('minus')}</button>
  </div>`;
}
// Angrepslinja rett under kartet: fienden du har valgt i kapittelet og «Angrip!». Den står fast nederst på skjermen
// til du ruller forbi den, så du kan angripe fra kartet uten å lete etter knappen lenger nede (kartet ruller ikke siden).
function mapAttackHTML() {
  if (levelKind(mapEra) !== 'now' || S.finished) return '';
  const r = E.chosenTarget(S);
  if (!r) return '';
  const ch = E.winChance(E.battlePower(S, r), E.battleDef(S, r));
  return `<div class="map-attack">
    <button type="button" class="ma-info" data-action="map-details" data-id="${r.id}" aria-label="${esc(t('map_details', { r: L(r.name) }))}">
      <span class="ma-art">${enemyArtFor(r)}</span>
      <span class="ma-txt"><span class="eyebrow">${bossOf(r.id) ? ico('crown') + t('boss_fight') : S.target === r.id ? t('chosen_enemy') : t('next_target')}</span>
        <span class="ma-row"><span class="ma-name">${esc(L(r.name))}</span><span class="ma-ch ${chanceClass(ch)}">${pct(ch)}</span></span></span>
    </button>
    <button type="button" class="btn btn-attack" data-action="attack" data-id="${r.id}" ${ch <= 0 ? 'disabled' : ''}>${ico('swords')} ${t('attack')}</button>
  </div>`;
}
const refreshMapAttack = () => { const el = $('#map-attack'); if (el) el.innerHTML = mapAttackHTML(); };
function mapBelowHTML() {
  const kind = levelKind(mapEra);
  const tip = kind === 'now' && S.tut >= 5 && !S.flags.mapZoom ? `<p class="map-tip">${ico('info')} <span>${t('map_zoom_tip')}</span></p>` : '';
  return `${kind === 'now' ? tip : levelCardHTML(kind)}
    <div class="card region-sheet" id="region-sheet">${sheetHTML()}</div>
    <div class="region-list" id="region-list">${regionListHTML()}</div>`;
}
function levelCardHTML(kind) {
  const text = kind === 'past' ? t('lvl_past_text', { n: regionsOfEra(mapEra).length })
    : mapEra === S.era + 1 ? t('lvl_next_text', { c: L(ERAS[S.era].title) }) : t('lvl_future_text', { c: L(ERAS[mapEra - 1].title) });
  return `<div class="level-card ${kind}"><span class="level-ico">${ico(kind === 'past' ? 'check' : 'lock')}</span><p>${esc(text)}</p>
    <button type="button" class="btn btn-soft" data-action="lvl-now">${ico('map')} ${t('lvl_back', { n: S.era + 1 })}</button></div>`;
}
function updateMapChrome() {
  const wrap = $('#map-wrap');
  if (wrap) {
    wrap.classList.toggle('space', !!ERAS[mapEra].space);
    ['past', 'now', 'future'].forEach((k) => wrap.classList.toggle('lvl-' + k, levelKind(mapEra) === k));
  }
  const head = $('#map-head'); if (head) head.innerHTML = mapHeadHTML();
  const ui = $('#map-ui'); if (ui) ui.innerHTML = mapUiHTML();
  const below = $('#map-below'); if (below) below.innerHTML = mapBelowHTML();
  refreshMapAttack();
}

function geoMapSVG(i) {
  const era = ERAS[i];
  const m = MAPS[era.map];
  const kind = levelKind(i);
  // hjemområdet er hele det forrige kapittelet – ditt når du har kommet så langt
  const homeOwn = i === 0 || levelKind(i - 1) !== 'future';
  const own = (id) => (id === era.home ? homeOwn : kind === 'past' || !!S.conquered[id]);
  if (!viewBox || viewBox.map !== era.map) viewBox = { map: era.map, v: [0, 0, m.w, m.h] };
  const v = viewBox.v;
  let paths = '', labels = '';
  for (const [id, g] of Object.entries(m.regions)) {
    const r = REGION_BY_ID[id];
    const o = own(id);
    const fill = o ? 'var(--own)' : r ? r.color : '#ddd5c2';
    paths += `<path class="reg${o ? ' own' : ''}${selected === id ? ' sel' : ''}" data-id="${id}" d="${g.d}" style="fill:${fill}"/>`;
  }
  for (const [id, g] of Object.entries(m.regions)) {
    const isHome = id === era.home;
    const r = REGION_BY_ID[id];
    if (!g.l || (!isHome && !r)) continue;
    const o = own(id);
    const big = g.b[2] - g.b[0] > m.w * 0.13 && g.b[3] - g.b[1] > m.w * 0.06;
    const [x, y] = g.l;
    const name = isHome ? (i === 0 ? S.name : '') : L(r.name);
    if (o) labels += `<g class="pin" transform="translate(${x} ${y - (big && name ? 26 : 0)})"><g class="flag-in" data-flag="${id}">${A.burgee(-6, -20, 1.25)}<path d="M-6 -20v26" stroke="#2b2350" stroke-width="3"/></g></g>`;
    else if (!isHome) labels += `<g class="pin" transform="translate(${x} ${y - (big ? 30 : 0)})">${pinInner(kind === 'future' ? 0 : E.chanceFor(S, r), 17, bossOf(r.id))}</g>`;
    if (big && name) labels += `<text x="${x}" y="${y + 12}" text-anchor="middle" class="map-label">${esc(name)}</text>`;
  }
  return `<svg class="map" id="map-svg" viewBox="${v.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(L(era.title))}">
    <rect x="-3000" y="-3000" width="${m.w + 6000}" height="${m.h + 6000}" class="sea"/>
    <g class="land-shadow" transform="translate(0 7)"><path d="${m.context}" /> ${Object.values(m.regions).map((g) => `<path d="${g.d}"/>`).join('')}</g>
    <path d="${m.context}" class="land-ctx"/>
    ${paths}${labels}
  </svg>`;
}

function pinInner(ch, r, boss = null) {
  const inner = ch >= 1 ? `<path d="M-7 0l5 5 9-10" fill="none" stroke="#2b2350" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
    : ch > 0 ? `<text y="6.5" text-anchor="middle" class="pin-txt">${Math.round(ch * 100)}</text>`
    : `<rect x="-6.5" y="-2" width="13" height="10" rx="2" fill="#2b2350"/><path d="M-4 -2v-3a4 4 0 0 1 8 0v3" fill="none" stroke="#2b2350" stroke-width="2.6"/>`;
  const crown = boss ? `<path class="pin-crown" d="M-13 ${-r + 1}l-4 -16 9.5 7 7.5 -12 7.5 12 9.5 -7 -4 16z" fill="#ffd23f" stroke="#2b2350" stroke-width="3" stroke-linejoin="round"/>` : '';
  return `${crown}<circle r="${r}" class="${chanceClass(ch)}"/>${inner}`;
}
function seeded(n) { let x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); }
function spaceMapSVG(i) {
  const W = SPACE_W, H = SPACE_H;
  const era = ERAS[i];
  const kind = levelKind(i);
  const regs = regionsOfEra(i);
  const home = SPACE_HOMES[era.map];
  const homeOwn = levelKind(i - 1) !== 'future';
  let stars = '';
  for (let k = 0; k < 90; k++) stars += `<circle cx="${(seeded(k) * W).toFixed(0)}" cy="${(seeded(k + 500) * H).toFixed(0)}" r="${(1 + seeded(k + 900) * 2.6).toFixed(1)}" fill="#fff" opacity="${(0.35 + seeded(k + 77) * 0.6).toFixed(2)}"/>`;
  const pts = [home.pos, ...regs.map((r) => r.pos)];
  const route = 'M' + pts.map((p) => p.join(' ')).join('L');
  const flag = (size, id) => `<g transform="translate(${size * 0.4} ${-size * 0.5})"><g class="flag-in" data-flag="${id}">${A.burgee(0, -10, 1.3)}<path d="M0 -10v30" stroke="#2b2350" stroke-width="3"/></g></g>`;
  const node = (pos, size, kindName, cls, id, label, sub) => `<g class="node ${cls}" ${id ? `data-id="${id}"` : ''} transform="translate(${pos[0]} ${pos[1]})">
    <circle r="${size * 0.62}" class="node-hit"/>
    ${cls.includes('sel') ? `<circle r="${size * 0.62 + 10}" class="node-ring"/>` : ''}
    <g transform="scale(${(size / 60).toFixed(3)})">${A.planet(kindName, { raw: true })}</g>
    <text y="${size * 0.62 + 34}" text-anchor="middle" class="map-label space-label">${esc(label)}</text>
    ${sub}
  </g>`;
  let nodes = node(home.pos, home.size, home.planet, `${homeOwn ? 'own' : ''}${selected === era.home ? ' sel' : ''}`, era.home, L(home.name), homeOwn ? flag(home.size, era.home) : '');
  for (const r of regs) {
    const own = kind === 'past' || S.conquered[r.id];
    const sub = own ? flag(r.size, r.id) : `<g class="pin" transform="translate(${r.size * 0.5} ${-r.size * 0.45})">${pinInner(kind === 'future' ? 0 : E.chanceFor(S, r), 19, bossOf(r.id))}</g>`;
    nodes += node(r.pos, r.size, r.planet, (own ? 'own ' : '') + (selected === r.id ? 'sel' : ''), r.id, L(r.name), sub);
  }
  return `<svg class="map space-map" id="map-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(L(era.title))}">
    <defs><radialGradient id="spacebg" gradientUnits="userSpaceOnUse" cx="300" cy="260" r="1150"><stop offset="0" stop-color="#4a2f9a"/><stop offset=".7" stop-color="#120c35"/></radialGradient>
    <radialGradient id="neb1"><stop offset="0" stop-color="#ff5dd6" stop-opacity=".35"/><stop offset="1" stop-color="#ff5dd6" stop-opacity="0"/></radialGradient>
    <radialGradient id="neb2"><stop offset="0" stop-color="#56e0ff" stop-opacity=".3"/><stop offset="1" stop-color="#56e0ff" stop-opacity="0"/></radialGradient></defs>
    <rect x="-1500" y="-1500" width="${W + 3000}" height="${H + 3000}" fill="url(#spacebg)"/>
    <circle cx="820" cy="300" r="320" fill="url(#neb1)"/><circle cx="160" cy="900" r="360" fill="url(#neb2)"/>
    ${stars}
    <path d="${route}" class="route"/>
    ${nodes}
  </svg>`;
}

function sheetHTML() {
  const era = ERAS[mapEra];
  const kind = levelKind(mapEra);
  let id = selected;
  if (id && id !== era.home && REGION_BY_ID[id]?.era !== mapEra) id = null;
  if (!id && kind === 'now') id = E.chosenTarget(S)?.id;
  if (!id) return `<p class="muted">${kind !== 'now' ? t('lvl_pick') : S.finished ? t('universe_yours') : t('pick_region')}</p>`;
  if (id === era.home) return homeSheetHTML();
  const r = REGION_BY_ID[id];
  const inc = money(r.income * pm());
  if (kind === 'past' || S.conquered[id]) {
    return `<div class="sheet-top"><div class="sheet-art">${enemyArtFor(r)}</div><div class="sheet-info"><div class="eyebrow">${ico('check')} ${t('conquered')}${S.stars[r.id] ? ' ' + starRow(S.stars[r.id], 'sheet-stars') : ''}</div><h3>${esc(L(r.name))}</h3>${bossChip(r)}<p class="flavor">${esc(L(r.flavor))}</p></div></div>
    ${S.conquered[id] ? paperClipHTML(id) : ''}
    <div class="reward-row">${ico('coin')} +${inc}/s</div>`;
  }
  if (kind === 'future') {
    return `<div class="sheet-top"><div class="sheet-art">${enemyArtFor(r)}</div><div class="sheet-info"><div class="eyebrow">${ico('lock')} ${t('region_locked', { n: mapEra + 1 })}</div><h3>${esc(L(r.name))}</h3>${bossChip(r)}<p class="flavor">${esc(L(r.flavor))}</p></div></div>
    <div class="locked-stats"><span class="vs-foe">${ico('skull')}<b>${fmt(E.regionDef(S, r))}</b></span><span class="reward-row">${t('reward')}: ${ico('coin')} +${inc}/s</span></div>
    ${terrainHTML(r)}
    ${lanesPreviewHTML(r)}`;
  }
  const P = E.battlePower(S, r), D = E.battleDef(S, r), ch = E.winChance(P, D);
  const left = E.eraProgress(S).total - E.eraProgress(S).done;
  return `<div class="sheet-top"><div class="sheet-art">${enemyArtFor(r)}</div><div class="sheet-info"><h3>${esc(L(r.name))}</h3>${bossChip(r)}<p class="flavor">${esc(L(r.flavor))}</p>
    ${left > 1 ? `<button type="button" class="link-btn pick-enemy" data-action="pick-target">${ico('swords')} ${t('switch_enemy')}</button>` : ''}</div></div>
    <div class="vs-row"><span class="vs-me">${ico('swords')}<b>${fmt(P)}</b></span><span class="vs-mid">${t('vs')}</span><span class="vs-foe"><b>${fmt(D)}</b>${ico('skull')}${S.damage[id] ? `<em>${t('weakened')}</em>` : ''}</span></div>
    <div class="meter"><div class="meter-fill ${chanceClass(ch)}" style="width:${ch * 100}%"></div><span>${pct(ch)} ${t('win_chance')} · ${chanceLabel(ch)}</span></div>
    ${terrainHTML(r)}
    ${lanesPreviewHTML(r)}
    ${tacticHTML(r)}
    <div class="sheet-foot"><div class="reward-row">${t('reward')}: ${ico('coin')} +${inc}/s</div>
    <button class="btn btn-attack" data-action="attack" data-id="${id}" ${ch <= 0 ? 'disabled' : ''}>${ico('swords')} ${t('attack')}</button></div>`;
}
// Hjemområdet på et kart er hele det forrige kapittelet – herfra kan man zoome inn til det
function homeSheetHTML() {
  if (mapEra === 0) return `<div class="sheet-top"><div class="sheet-art">${miniGeneral()}</div><div class="sheet-info"><div class="eyebrow">${t('home')}</div><h3>${esc(S.name)}</h3></div></div>`;
  const prev = mapEra - 1, pk = levelKind(prev);
  const status = pk === 'past' ? t('home_done', { n: prev + 1 }) : pk === 'now' ? t('home_now', { n: prev + 1 }) : t('home_locked', { n: prev + 1 });
  const title = esc(L(ERAS[prev].title));
  return `<div class="sheet-top"><div class="sheet-art">${miniGeneral()}</div><div class="sheet-info"><div class="eyebrow">${ico(pk === 'past' ? 'check' : pk === 'now' ? 'flag' : 'lock')} ${status}</div><h3>${title}</h3></div></div>
    <button type="button" class="btn btn-soft zoom-into" data-action="lvl-in">${ico('plus')} ${t('zoom_into', { c: title })}</button>`;
}

function regionListHTML() {
  const kind = levelKind(mapEra);
  const regs = regionsOfEra(mapEra).slice().sort((a, b) => a.def - b.def);
  return regs.map((r) => {
    const done = kind === 'past' || !!S.conquered[r.id];
    const locked = !done && kind === 'future';
    const ch = done || locked ? 0 : E.chanceFor(S, r);
    const tail = done ? `${S.stars[r.id] ? starRow(S.stars[r.id], 'rstars') : ''}<span class="rinc">+${money(r.income * pm())}/s</span>${ico('check')}`
      : `<span class="rdef">${ico('skull')}${fmt(E.regionDef(S, r))}</span>${locked ? `<span class="rlock">${ico('lock')}</span>` : `<span class="rchance ${chanceClass(ch)}">${pct(ch)}</span>`}`;
    return `<button type="button" class="region-row${done ? ' done' : ''}${locked ? ' locked' : ''}${selected === r.id ? ' sel' : ''}" data-action="select" data-id="${r.id}">
      <span class="swatch" style="background:${done ? 'var(--own)' : r.color}"></span>
      <span class="rname">${bossOf(r.id) ? ico('crown') : ''}${esc(L(r.name))}</span>${tail}
    </button>`;
  }).join('');
}

function selectRegion(id) {
  selected = id;
  // et område i kapittelet du er i, som ikke er erobret ennå, blir fienden du har valgt
  const sr = REGION_BY_ID[id];
  if (sr && sr.era === S.era && !S.conquered[id] && S.target !== id) { S.target = id; lastSig.target = null; persist(); }
  const era = ERAS[mapEra];
  $$('#map-svg .reg, #map-svg .node').forEach((p) => p.classList.toggle('sel', p.dataset.id === id));
  if (era.space && !levelBusy) { const l = $('#map-wrap .map-layer'); if (l) { l.innerHTML = spaceMapSVG(mapEra); setupMapGestures(); } }
  const sh = $('#region-sheet');
  if (sh) sh.innerHTML = sheetHTML();
  refreshMapAttack();
  $$('#region-list .region-row').forEach((b) => b.classList.toggle('sel', b.dataset.id === id));
  if (!era.space) zoomToRegion(id);
  sfx.click();
  updateTutorial();
}

// ----- zoom og panorering innenfor ett kart -----
function setViewBox(v) {
  if (!viewBox || ERAS[mapEra].space) return;
  const [mw, mh] = mapSize(mapEra);
  let [x, y, w] = v;
  w = Math.max(mw * 0.22, Math.min(mw, w));
  const h = w * (mh / mw);
  if (w >= mw * 0.999) { x = 0; y = 0; }
  x = Math.max(-w * 0.15, Math.min(mw - w * 0.85, x));
  y = Math.max(-h * 0.15, Math.min(mh - h * 0.85, y));
  viewBox.v = [x, y, w, h];
  const svg = $('#map-svg');
  if (svg) svg.setAttribute('viewBox', viewBox.v.map((n) => n.toFixed(1)).join(' '));
  const zb = $('#map-ui [data-action="lvl-out"]');
  if (zb) zb.disabled = mapEra >= ERAS.length - 1 && w >= mw * 0.98;
}
function animateViewBox(target, ms = 380) {
  if (!viewBox) return;
  const from = viewBox.v.slice(), map = viewBox.map, id = ++vbAnim;
  const t0 = performance.now();
  const step = (now) => {
    if (id !== vbAnim || levelBusy || !viewBox || viewBox.map !== map) return;
    const k = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);
    setViewBox(from.map((f, i) => f + (target[i] - f) * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function zoomToRegion(id) {
  const era = ERAS[mapEra];
  if (era.space) return;
  const m = MAPS[era.map];
  const g = m.regions[id];
  if (!g) return;
  const [x0, y0, x1, y1] = g.b;
  let w = Math.max((x1 - x0) * 2.4, (y1 - y0) * 2.4 * (m.w / m.h), m.w * 0.5); // nabolandene skal fortsatt synes
  w = Math.min(w, m.w);
  const h = w * (m.h / m.w);
  animateViewBox([(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h]);
}

// ----- zoom mellom kapitler -----
// Rammen rundt det største stykket av et område (så Alaska og småøyer ikke drar rammen ut)
const mainBoxCache = {};
function mainBox(key, d) {
  if (mainBoxCache[key]) return mainBoxCache[key];
  const rings = [];
  let ring = null, x = 0, y = 0;
  for (const [, c, args] of d.matchAll(/([MmLlZz])([^MmLlZz]*)/g)) {
    if (c === 'Z' || c === 'z') { if (ring && ring.length) [x, y] = ring[0]; continue; }
    const n = (args.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);
    for (let i = 0; i + 1 < n.length; i += 2) {
      const abs = c === 'M' || c === 'L';
      x = abs ? n[i] : x + n[i]; y = abs ? n[i + 1] : y + n[i + 1];
      if (i === 0 && (c === 'M' || c === 'm')) { ring = []; rings.push(ring); }
      ring.push([x, y]);
    }
  }
  let best = null, bestA = -1;
  for (const p of rings) {
    let a = 0;
    for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; a += x1 * y2 - x2 * y1; }
    if (Math.abs(a) > bestA) { bestA = Math.abs(a); best = p; }
  }
  const xs = best.map((q) => q[0]), ys = best.map((q) => q[1]);
  return (mainBoxCache[key] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
}
// Hvor det forrige kapittelets kart ligger på kart nr. i
function homeBox(i) {
  const era = ERAS[i];
  if (era.space) { const h = SPACE_HOMES[era.map], r = h.size * 0.7; return [h.pos[0] - r, h.pos[1] - r, h.pos[0] + r, h.pos[1] + r]; }
  return mainBox(era.id, MAPS[era.map].regions[era.home].d);
}
// Et utsnitt med kartets egne proporsjoner som rommer boksen b
function fitBox(b, i, pad = 1.12) {
  const [w, h] = mapSize(i);
  const ratio = h / w;
  let bw = (b[2] - b[0]) * pad, bh = (b[3] - b[1]) * pad;
  if (bh > bw * ratio) bw = bh / ratio; else bh = bw * ratio;
  return [(b[0] + b[2]) / 2 - bw / 2, (b[1] + b[3]) / 2 - bh / 2, bw, bh];
}
const readViewBox = (svg) => (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
// Glidende zoom: bredden endres jevnt (logaritmisk) og midtpunktet følger med, så målet blir stående i ro
function tweenViewBox(svg, from, to, ms) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const ratio = to[3] / to[2];
    const c0 = [from[0] + from[2] / 2, from[1] + from[3] / 2], c1 = [to[0] + to[2] / 2, to[1] + to[3] / 2];
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      const w = from[2] * Math.pow(to[2] / from[2], e);
      const f = Math.abs(to[2] - from[2]) < 1e-6 ? e : (w - from[2]) / (to[2] - from[2]);
      const cx = c0[0] + (c1[0] - c0[0]) * f, cy = c0[1] + (c1[1] - c0[1]) * f, h = w * ratio;
      svg.setAttribute('viewBox', `${(cx - w / 2).toFixed(2)} ${(cy - h / 2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
      if (k < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
}
async function goLevel(to) {
  if (!S || levelBusy) return;
  to = Math.max(0, Math.min(ERAS.length - 1, to));
  if (to === mapEra) return;
  const from = mapEra;
  const wrap = $('#map-wrap');
  const oldLayer = wrap && $('.map-layer', wrap);
  const oldSvg = oldLayer && $('svg', oldLayer);
  if (!S.flags.mapZoom) { S.flags.mapZoom = 1; persist(); }
  vbAnim++;
  sfx.whoosh();
  if (!oldSvg || reducedMotion() || tab !== 'map' || mapView !== 'map') { mapEra = to; selected = null; viewBox = null; renderMap(); return; }
  levelBusy = true;
  const out = to > from;
  const big = Math.max(from, to);
  const link = Math.abs(to - from) === 1 ? LEVEL_LINK[ERAS[big].id] || 'scale' : 'scale';
  try {
    oldLayer.classList.add('zooming');
    // zoom inn: kameraet flyr inn i hjemområdet før kartet byttes ut med det mindre kartet
    if (link === 'nest' && !out) await tweenViewBox(oldSvg, readViewBox(oldSvg), fitBox(homeBox(big), big), 520);
    const bord = wrap.offsetHeight - wrap.clientHeight;
    const h0 = wrap.offsetHeight;
    mapEra = to; selected = null; viewBox = null;
    oldSvg.removeAttribute('id');
    const layer = document.createElement('div');
    layer.className = 'map-layer zooming';
    layer.innerHTML = mapSVG(to);
    if (out) oldLayer.before(layer); else oldLayer.after(layer);
    wrap.classList.add('lvl-anim');
    wrap.style.height = h0 + 'px';
    const h1 = layer.offsetHeight + bord;
    const svg = $('svg', layer);
    const full = [0, 0, ...mapSize(to)];
    // zoom ut: det større kartet starter inni hjemområdet (der vi nettopp var) og trekker seg tilbake
    const start = link === 'nest' && out ? fitBox(homeBox(to), to) : null;
    if (start) svg.setAttribute('viewBox', start.join(' '));
    updateMapChrome();
    const D = link === 'nest' ? (out ? 760 : 320) : 540;
    const set = (el, tr, op) => { el.style.transform = tr; el.style.opacity = op; };
    if (link === 'slide') { set(oldLayer, 'translateY(0)', 1); set(layer, `translateY(${out ? h0 : -h1}px)`, 1); }
    else if (link === 'scale') { set(oldLayer, 'scale(1)', 1); set(layer, out ? 'scale(1.5)' : 'scale(.65)', 0); }
    else if (!out) set(layer, 'scale(.97)', 0);
    void wrap.offsetHeight;
    const ease = `${D}ms cubic-bezier(.45,0,.2,1)`;
    wrap.style.transition = `height ${ease}`;
    wrap.style.height = h1 + 'px';
    oldLayer.style.transition = layer.style.transition = `transform ${ease}, opacity ${ease}`;
    if (link === 'slide') { set(oldLayer, `translateY(${out ? -h0 : h1}px)`, 1); set(layer, 'translateY(0)', 1); }
    else if (link === 'scale') { set(oldLayer, out ? 'scale(.65)' : 'scale(1.5)', 0); set(layer, 'scale(1)', 1); }
    else if (out) { oldLayer.style.transition = 'opacity 260ms ease'; oldLayer.style.opacity = 0; }
    else set(layer, 'scale(1)', 1);
    if (start) await tweenViewBox(svg, start, full, D); else await sleep(D + 30);
    oldLayer.remove();
    layer.removeAttribute('style');
    wrap.classList.remove('lvl-anim');
    wrap.style.height = ''; wrap.style.transition = '';
    if (!ERAS[to].space) { svg.setAttribute('viewBox', full.join(' ')); viewBox = { map: ERAS[to].map, v: full }; }
    requestAnimationFrame(() => layer.classList.remove('zooming'));
    setupMapGestures();
  } catch (err) {
    console.warn('zoom', err);
    renderMap();
  } finally {
    levelBusy = false;
  }
}

function setupMapGestures() {
  const svg = $('#map-svg');
  if (!svg) return;
  const space = !!ERAS[mapEra].space;
  const [mw] = mapSize(mapEra);
  const minW = mw * 0.22;
  const pts = new Map();
  let start = null, moved = false, fired = false;
  // skjermpunkt → kartkoordinater for et gitt utsnitt (kartet kan være sentrert med marg på sidene)
  const mapPt = (v, cx, cy) => {
    const r = svg.getBoundingClientRect();
    const k = Math.max(v[2] / r.width, v[3] / r.height);
    return [(cx - r.left - (r.width - v[2] / k) / 2) * k + v[0], (cy - r.top - (r.height - v[3] / k) / 2) * k + v[1], k];
  };
  const onHome = (cx, cy) => {
    const el = document.elementFromPoint(cx, cy);
    const reg = el && el.closest && el.closest('[data-id]');
    return !!reg && svg.contains(reg) && reg.dataset.id === ERAS[mapEra].home;
  };
  const jump = (d) => { if (fired) return; fired = true; goLevel(mapEra + d); };
  const snapshot = () => ({ v: viewBox && !space ? viewBox.v.slice() : null, pts: new Map([...pts].map(([k, p]) => [k, { ...p }])) });
  svg.addEventListener('pointerdown', (e) => {
    if (levelBusy) return;
    if (e.isPrimary) pts.clear();
    if (!space) { try { svg.setPointerCapture(e.pointerId); } catch { /* pekeren er allerede borte */ } }
    if (pts.size === 0) { fired = false; moved = false; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start = snapshot();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId) || !start || fired || levelBusy) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      if (space) return;
      const p0 = start.pts.get(e.pointerId);
      if (!p0) return;
      const dx = e.clientX - p0.x, dy = e.clientY - p0.y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      const k = mapPt(start.v, 0, 0)[2];
      if (moved && start.v[2] < mw * 0.98) setViewBox([start.v[0] - dx * k, start.v[1] - dy * k, start.v[2], start.v[3]]);
    } else if (pts.size === 2) {
      moved = true;
      const [a, b] = [...pts.values()];
      const [a0, b0] = [...start.pts.values()];
      if (!a0 || !b0) return;
      const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y), d1 = Math.hypot(a.x - b.x, a.y - b.y);
      if (d0 < 10 || d1 < 1) return;
      const scale = d0 / d1; // over 1 = fingrene nærmer seg hverandre = zoom ut
      const cx = (a0.x + b0.x) / 2, cy = (a0.y + b0.y) / 2;
      if (space) { if (scale > 1.35) jump(1); else if (scale < 0.72) jump(-1); return; }
      const wantW = start.v[2] * scale;
      // knip forbi hele kartet → neste kapittel; knip helt inn på hjemområdet → forrige kapittel
      if (wantW > mw * 1.3 && mapEra < ERAS.length - 1) { jump(1); return; }
      if (wantW < minW * 0.68 && mapEra > 0 && onHome(cx, cy)) { jump(-1); return; }
      const [mx, my] = mapPt(start.v, cx, cy);
      setViewBox([mx - (mx - start.v[0]) * scale, my - (my - start.v[1]) * scale, start.v[2] * scale, start.v[3] * scale]);
    }
  });
  const end = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!space && !moved && !fired && !levelBusy && pts.size === 0 && start) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const reg = el && el.closest && el.closest('[data-id]');
      if (reg && svg.contains(reg)) selectRegion(reg.dataset.id);
    }
    if (pts.size === 0) start = null;
    else start = snapshot();
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  if (space) svg.addEventListener('pointerleave', end);
  let wheelAcc = 0, wheelT = 0;
  svg.addEventListener('wheel', (e) => {
    if (space && !e.ctrlKey) return; // romkartet: vanlig musehjul ruller siden
    e.preventDefault();
    if (levelBusy) return;
    const now = performance.now();
    if (now - wheelT > 400) wheelAcc = 0;
    wheelT = now;
    // knip på styreplate (ctrl + hjul) forbi grensen bytter kapittel; vanlig musehjul gjør det ikke
    const over = (d) => { wheelAcc += e.deltaY; if (Math.abs(wheelAcc) > 120) { wheelAcc = 0; goLevel(mapEra + d); } };
    if (space) { over(e.deltaY > 0 ? 1 : -1); return; }
    const v = viewBox.v;
    const zoomOut = e.deltaY > 0;
    if (e.ctrlKey && zoomOut && v[2] >= mw * 0.98 && mapEra < ERAS.length - 1) { over(1); return; }
    if (e.ctrlKey && !zoomOut && v[2] <= minW * 1.02 && mapEra > 0 && onHome(e.clientX, e.clientY)) { over(-1); return; }
    const [mx, my] = mapPt(v, e.clientX, e.clientY);
    const s = zoomOut ? 1.15 : 1 / 1.15;
    setViewBox([mx - (mx - v[0]) * s, my - (my - v[1]) * s, v[2] * s, v[3] * s]);
  }, { passive: false });
  if (!space) setViewBox(viewBox.v);
}
// Romkart: trykk på planetene
document.addEventListener('click', (e) => {
  const node = !levelBusy && e.target.closest && e.target.closest('.space-map .node[data-id]');
  if (node) selectRegion(node.dataset.id);
});

// ---------------- KAMP ----------------

// ---------------- UTPLASSERING ----------------
// Før hver kamp plasserer du troppene i tre korridorer. Fienden har en type i hver korridor (med en svakhet),
// og du vinner ved å vinne korridorer med over halvparten av fiendens styrke.
let dep = null; // { r, plan, sel: valgt enhetstype, take: hvor mange deler som skal flyttes }
let lastPlan = null; // forrige plan (i minnet), så neste angrep går raskere
function openDeploy(id) {
  const r = REGION_BY_ID[id];
  if (!r || S.conquered[id]) return;
  unlockAudio();
  if (!E.squadsOf(S, r).length) { sfx.nope(); toast(t('no_troops')); return; }
  // brukte man Auto sist, står troppene klare med en gang
  const auto = !!S.settings.autoPlan;
  dep = { r, plan: auto ? E.autoDeploy(S, r) : {}, sel: null, take: 0, auto };
  const m = openModal('<div class="deploy" id="deploy"></div>', 'deploy-modal', () => { dep = null; });
  renderDeploy();
  wireDeploy(m);
}
const laneAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('#deploy .dlane:not(.empty)') : null; };
// Troppene vises samlet: ett kort per enhetstype i «Dine tropper» og ett per enhetstype i hver korridor.
// Hver type består av opptil tre deler, så den kan spres på flere korridorer.
function groupSquads(list) {
  const map = new Map();
  for (const q of list) {
    let g = map.get(q.unit);
    if (!g) { g = { unit: q.unit, cls: q.cls, keys: [], counts: [], count: 0, power: 0 }; map.set(q.unit, g); }
    g.keys.push(q.key); g.counts.push(q.count); g.count += q.count; g.power += q.power;
  }
  return [...map.values()];
}
const unitOfKey = (key) => key.slice(0, key.lastIndexOf(':'));
function squadChip(g, lane = null) {
  const placed = lane !== null;
  const sel = !placed && dep && dep.sel === g.unit;
  return `<button type="button" class="squad${placed ? ' placed' : ''}${sel ? ' sel' : ''}" data-unit="${g.unit}"${placed ? ` data-lane="${lane}"` : ''} aria-label="${esc(L(UNIT_BY_ID[g.unit].name))} ×${g.count}">
    <span class="sq-art">${A.unitArt(g.unit, 'me')}</span><span class="sq-n">×${fmt(g.count)}</span>${placed ? '' : `<span class="sq-p">${ico('cls_' + g.cls)}${fmt(g.power)}</span>`}</button>`;
}
// Velg hvor mange som skal sendes når en enhetstype har flere deler: alle, to tredjedeler eller en tredjedel
function takeRowHTML(g) {
  if (!g || g.keys.length < 2) return '';
  const opts = [];
  for (let j = g.keys.length; j >= 1; j--) {
    const n = g.counts.slice(0, j).reduce((a, x) => a + x, 0);
    opts.push(`<button type="button" class="take${dep.take === j ? ' on' : ''}" data-take="${j}">${j === g.keys.length ? t('take_all', { n: fmt(n) }) : '×' + fmt(n)}</button>`);
  }
  return `<div class="take-row"><span>${t('take_how_many', { u: esc(L(UNIT_BY_ID[g.unit].name)) })}</span>${opts.join('')}</div>`;
}
function renderDeploy() {
  const el = $('#deploy');
  if (!el || !dep) return;
  const { r, plan } = dep;
  const ev = E.laneEval(S, r, plan);
  const T = TERRAINS[r.terrain];
  const free = groupSquads(ev.squads.filter((q) => !Number.isInteger(plan[q.key])));
  const selG = dep.sel ? free.find((g) => g.unit === dep.sel) : null;
  if (dep.sel && !selG) dep.sel = null;
  const tid = E.tacticId(S);
  const sc = $('.deploy-body', el)?.scrollTop || 0;
  const over = E.overmatch(ev.P, ev.D, ev.chance);
  el.innerHTML = `<div class="modal-head"><h2 class="h2">${t('deploy_title')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <div class="deploy-body">
    <div class="deploy-sub"><b>${esc(L(r.name))}</b>${bossChip(r)}${T ? `<span class="terrain-chip" style="--tc:${T.color}">${esc(L(T.name))}</span>` : ''}${twChip(r)}<span class="deploy-rule">${t('deploy_rule')}</span></div>
    <div class="deploy-field">${ev.lanes.map((ln, l) => {
      if (!ln.share) return `<div class="dlane empty" data-lane="${l}"><div class="dlane-name">${t(LANE_KEYS[l])}</div><div class="dlane-emptytxt">${t('lane_empty')}</div></div>`;
      const LT = LANE_TYPES[ln.type];
      const mine = groupSquads(ev.squads.filter((q) => plan[q.key] === l));
      return `<div class="dlane${dep.sel ? ' armed' : ''}" data-lane="${l}">
        <div class="dlane-name">${t(LANE_KEYS[l])} <small>${Math.round(ln.share * 100)} %</small></div>
        <div class="dlane-foe"><span class="ltype">${ico(LT.icon)}${esc(L(LT.name))}</span><span class="lstr">${ico('skull')}${fmt(ln.D)}</span>
          <span class="lweak">${t('weak_vs')} ${ico('cls_' + LT.weak)}</span>${LT.bad ? `<span class="lbad">${ico('cls_' + LT.bad)}−50 %</span>` : ''}</div>
        <div class="dlane-vs"><span class="lch ${chanceClass(ln.chance)}">${pct(ln.chance)}</span></div>
        <div class="dlane-me">${mine.map((g) => squadChip(g, l)).join('') || `<span class="dlane-drop">${t('lane_drop')}</span>`}</div>
        <div class="lstr me">${ico('swords')}${fmt(ln.P)}</div>
      </div>`;
    }).join('')}</div>
    <div class="meter deploy-meter"><div class="meter-fill ${chanceClass(ev.chance)}" style="width:${ev.chance * 100}%"></div><span>${pct(ev.chance)} ${t('win_chance')}</span></div>
    <div class="tactic-pick">${TACTIC_IDS.map((id) => {
      const ch = ev.placed ? E.laneEval(S, r, plan, id).chance : 0;
      return `<button type="button" class="tactic ${tid === id ? 'on' : ''}" data-dt="${id}"><b>${esc(L(TACTICS[id].name))}</b><span class="tactic-ch ${chanceClass(ch)}">${pct(ch)}</span></button>`;
    }).join('')}</div>
    <div class="deploy-tray-head"><b>${t('your_troops')}</b><span>${free.length ? t('tray_hint') : dep.auto && ev.chance < 1 ? t('auto_nudge') : t('all_placed')}</span></div>
    ${takeRowHTML(selG)}
    <div class="deploy-tray">${free.map((g) => squadChip(g)).join('')}</div>
    ${lastPlan || ev.placed ? `<div class="deploy-actions">
      ${lastPlan ? `<button type="button" class="btn btn-soft" data-dep="last">${t('last_plan')}</button>` : ''}
      ${ev.placed ? `<button type="button" class="btn btn-soft" data-dep="clear">${t('clear')}</button>` : ''}
    </div>` : ''}
    <p class="small deploy-note">${t('home_note')}</p>
    </div>
    <div class="deploy-go">${over >= 1.25 ? `<p class="over-note">${ico('boost')} ${t('overmatch_hint', { n: fmt(Math.round(over * 10) / 10) })}</p>` : ''}
      <div class="dg-row"><button type="button" class="btn ${ev.placed ? 'btn-soft' : 'btn-gold'}" data-dep="auto">${ico('star')} ${t('auto_deploy')}</button>
      <button type="button" class="btn btn-attack big" data-dep="go" ${ev.placed ? '' : 'disabled'}>${ico('swords')} ${t('to_battle')}</button></div></div>`;
  const body = $('.deploy-body', el);
  if (body) body.scrollTop = sc;
}
// Sender take deler av en enhetstype fra «Dine tropper» til korridoren l (alle hvis take mangler)
function placeGroup(unit, l, take = Infinity) {
  if (!dep) return;
  const lanes = E.enemyLanes(dep.r);
  if (!lanes[l] || !lanes[l].share) return;
  const free = E.squadsOf(S, dep.r).filter((q) => q.unit === unit && !Number.isInteger(dep.plan[q.key]));
  free.slice(0, take || Infinity).forEach((q) => { dep.plan[q.key] = l; });
  dep.sel = null;
  dep.take = 0;
  sfx.recruit();
  renderDeploy();
}
// Flytter hele gruppen av en enhetstype fra én korridor til en annen (to = null: tilbake til «Dine tropper»)
function moveLaneGroup(unit, from, to) {
  if (!dep || from === to) return;
  if (to !== null) { const lanes = E.enemyLanes(dep.r); if (!lanes[to] || !lanes[to].share) return; }
  for (const [k, l] of Object.entries(dep.plan)) {
    if (l !== from || unitOfKey(k) !== unit) continue;
    if (to === null) delete dep.plan[k]; else dep.plan[k] = to;
  }
  to === null ? sfx.click() : sfx.recruit();
  renderDeploy();
}
function wireDeploy(m) {
  let drag = null;
  m.addEventListener('pointerdown', (e) => {
    const sq = e.target.closest('.squad');
    if (!sq || !dep) return;
    drag = { unit: sq.dataset.unit, from: sq.dataset.lane != null ? Number(sq.dataset.lane) : null, x: e.clientX, y: e.clientY, moved: false, ghost: null, src: sq };
    try { sq.setPointerCapture(e.pointerId); } catch { /* pekeren er allerede borte */ }
  });
  m.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.ghost = drag.src.cloneNode(true);
      drag.ghost.classList.add('ghost');
      document.body.appendChild(drag.ghost);
    }
    drag.ghost.style.left = e.clientX + 'px';
    drag.ghost.style.top = e.clientY + 'px';
    const lane = laneAt(e.clientX, e.clientY);
    $$('#deploy .dlane').forEach((x) => x.classList.toggle('over', x === lane));
  });
  const up = (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.ghost) d.ghost.remove();
    $$('#deploy .dlane').forEach((x) => x.classList.remove('over'));
    if (!dep) return;
    if (d.moved) {
      const lane = laneAt(e.clientX, e.clientY);
      const to = lane ? Number(lane.dataset.lane) : null;
      if (d.from !== null) moveLaneGroup(d.unit, d.from, to);
      else if (to !== null) placeGroup(d.unit, to, dep.sel === d.unit ? dep.take : Infinity);
      return;
    }
    if (d.from !== null) { moveLaneGroup(d.unit, d.from, null); return; }
    const occ = E.enemyLanes(dep.r).map((x, i) => (x.share ? i : -1)).filter((i) => i >= 0);
    if (occ.length === 1) { placeGroup(d.unit, occ[0]); return; }
    if (dep.sel === d.unit) { dep.sel = null; dep.take = 0; } else {
      dep.sel = d.unit;
      dep.take = E.squadsOf(S, dep.r).filter((q) => q.unit === d.unit && !Number.isInteger(dep.plan[q.key])).length; // alle
    }
    sfx.click();
    renderDeploy();
  };
  m.addEventListener('pointerup', up);
  m.addEventListener('pointercancel', () => { if (drag && drag.ghost) drag.ghost.remove(); drag = null; });
  m.addEventListener('click', (e) => {
    if (!dep) return;
    const lane = e.target.closest('.dlane:not(.empty)');
    if (lane && dep.sel && !e.target.closest('.squad')) { placeGroup(dep.sel, Number(lane.dataset.lane), dep.take); return; }
    const b = e.target.closest('[data-dep],[data-dt],[data-take]');
    if (!b) return;
    if (b.dataset.take) { dep.take = Number(b.dataset.take); sfx.click(); renderDeploy(); return; }
    if (b.dataset.dt) {
      if (TACTICS[b.dataset.dt]) { S.settings.tactic = b.dataset.dt; persist(); sfx.click(); renderDeploy(); }
      return;
    }
    const a = b.dataset.dep;
    if (a === 'auto') { dep.plan = E.autoDeploy(S, dep.r); dep.sel = null; dep.auto = true; sfx.buy(); renderDeploy(); }
    else if (a === 'last' && lastPlan) {
      const keys = new Set(E.squadsOf(S, dep.r).map((q) => q.key));
      const lanes = E.enemyLanes(dep.r);
      dep.plan = {};
      for (const [k, l] of Object.entries(lastPlan)) if (keys.has(k) && lanes[l] && lanes[l].share) dep.plan[k] = l;
      sfx.click();
      renderDeploy();
    } else if (a === 'clear') { dep.plan = {}; dep.sel = null; dep.auto = false; sfx.click(); renderDeploy(); }
    else if (a === 'go') {
      const plan = { ...dep.plan };
      const id = dep.r.id;
      if (!Object.keys(plan).length) return;
      lastPlan = plan;
      S.settings.autoPlan = !!dep.auto;
      dep = null;
      closeModal(b);
      startBattle(id, plan);
    }
  });
}

// Interaktiv kamp: hæren din har liv som tappes av fiendens ild. Fienden varsler spesialangrep – kanonsalve
// (stopp den med Skjold) og stormangrep (trykk på kapteinen tre ganger) – og sjefene kaster ting (trykk dem vekk).
// Treff på rad gir kombo. Uten innsats blir utfallet som vinnersjansen; god innsats gir seier oftere, færre tap
// og flere stjerner. Reglene står i engine.js. Troppene, skuddene og eksplosjonene tegnes av battlefx.js.
const PRE_MS = 1000;
const TWIST_PRE_MS = 3300;
const BOSS_PRE_MS = 3000;
const TAP_DMG = 0.022;
const THROW_DMG = 0.014;
const ARTY_DMG = 0.05;
const AIR_DMG = 0.25;
const SHIELD_MS = 1300;
const SHIELD_CD = 4200;
const COUNTER_DMG = 0.04;
const COMBO_MAX = 1.75;
const ABILITY_DMG = { bribe: 0.2, nuts: 0.1, laser: 0.22 };
const TARGET_PX = 70; // trykkflaten rundt et mål
const starRow = (n, cls = '') => `<span class="stars-row ${cls}">${[1, 2, 3].map((i) => `<span class="st ${i <= n ? 'on' : ''}">${ico('star')}</span>`).join('')}</span>`;
function startBattle(id, plan = null) {
  const r = REGION_BY_ID[id];
  if (!r || S.conquered[id]) return;
  unlockAudio();
  const prep = E.prepareBattle(S, id, undefined, Math.random, Date.now(), plan);
  if (!prep) { sfx.nope(); toast(t('no_troops')); return; }
  showBattle(r, prep);
}

// Hva slags skudd hver troppetype sender over slagmarken (lyden kommer fra sfx.gun)
const SHOT = { militia: 'bullet', hunter: 'bullet', truck: 'bullet', soldier: 'bullet', heli: 'bullet', tank: 'shell', ship: 'shell', mech: 'shell', megamech: 'shell', jet: 'missile', rocket: 'missile', carrier: 'missile', drone: 'laser', spacemarine: 'laser', spacefighter: 'laser', laser: 'laser', ohiostar: 'laser' };
const UNIT_SIZE = { carrier: 1.45, megamech: 1.4, ohiostar: 1.4, laser: 1.28, mech: 1.3 };
const topUnit = (cls, era) => UNITS.filter((u) => u.cls === cls && u.era <= era).pop();
// Fiendene i en korridor: soldater (eller dyr og romvesener) foran, og kjøretøy, fly eller et festningsverk
// etter hva korridoren er forsvart med – så man kan se hva man møter
function laneFoes(r, type, l, few) {
  const unit = (u) => ({ id: u.id, svg: A.unitArt(u.id, 'foe'), cls: u.cls, shot: SHOT[u.id], size: UNIT_SIZE[u.id] });
  const space = r.era >= 5;
  const grunt = (i) => {
    if (r.enemy === 'army') return unit(r.era === 0 && i % 2 === 0 ? UNIT_BY_ID.militia : topUnit('inf', r.era));
    if (space || r.enemy === 'alien') return { id: 'alien', svg: A.enemyArt('alien', ALIEN_COLORS[(i + r.id.length) % ALIEN_COLORS.length]), cls: 'inf', shot: 'laser', alien: true };
    return { id: r.enemy, svg: A.enemyArt(r.enemy), cls: 'inf', shot: 'bullet', size: 1.1 };
  };
  const ufo = (i) => ({ id: 'ufo', svg: A.enemyArt('ufo', UFO_COLORS[i % UFO_COLORS.length]), cls: 'air', shot: 'laser', alien: true });
  const veh = space ? { ...unit(UNIT_BY_ID.laser), alien: true } : unit(topUnit('veh', r.era));
  const air = space ? ufo(l) : topUnit('air', r.era) ? unit(topUnit('air', r.era)) : veh;
  const prop = (k, shot) => ({ id: k, svg: propArt(k, space), cls: 'prop', shot, show: 1 });
  const n = (k, show) => ({ ...k, show: few ? Math.min(show, 2) : show });
  switch (type) {
    case 'tank': return [n(veh, 2), n(grunt(l), 3)];
    case 'air': return [n(air, 3), n(grunt(l), 2)];
    case 'bunker': return [prop('bunker', 'bullet'), n(grunt(l), 4)];
    case 'aa': return [prop('aa', 'flak'), n(grunt(l), 4)];
    case 'coast': return [prop('coast', 'shell'), ...(topUnit('sea', r.era) ? [n(unit(topUnit('sea', r.era)), 1)] : []), n(grunt(l), 3)];
    // nabobygda Lima har en veldig sint gås
    default: return r.id === 'lima' ? [n(grunt(0), 4), n(grunt(1), 2), { id: 'goose', svg: A.enemyArt('goose'), cls: 'inf', shot: 'bullet', show: 1 }] : [n(grunt(l), 4), n(grunt(l + 1), 2)];
  }
}
// Utviklermodus og tester: en passe blandet hær med power × styrken området krever
function devArmy(id, power) {
  const r = REGION_BY_ID[id];
  if (!r) return 'ukjent område: ' + id;
  delete S.conquered[id];
  S.units = {};
  const pool = ['inf', 'veh', 'air', 'sea'].map((cls) => topUnit(cls, r.era)).filter(Boolean);
  const ratio = () => { const q = E.prepareBattle(S, id); return q ? q.P / q.D : 0; };
  // én troppetype om gangen i små steg, så milepælene (som dobler styrken) ikke skyter over målet.
  // Ber man om overmakt, skal det også være nok tropper til å fylle korridorene.
  for (let i = 0; i < 900 && (ratio() < power || (power >= 1.5 && E.chanceFor(S, id) < 0.9)); i++) { const u = pool[i % pool.length]; S.units[u.id] = (S.units[u.id] || 0) + Math.max(1, Math.round((S.units[u.id] || 0) * 0.04)); }
  return null;
}
let battleFx = null; // slagmarken i kampen som pågår (for utviklermodus og tester)
// Kampen dekker hele skjermen. Byen med alle animasjonene skjules imens, ellers bruker mobilen en tredel av kreftene på noe ingen ser.
let hiddenTop = 0;
function hideBehind(yes) {
  const app = $('#app'), scr = $('#scr-' + tab);
  if (app.classList.contains('in-battle') === yes) return;
  if (yes) hiddenTop = scr.scrollTop;
  app.classList.toggle('in-battle', yes);
  if (!yes && scr.scrollTop !== hiddenTop) scr.scrollTop = hiddenTop; // noen nettlesere glemmer hvor langt man hadde rullet
}
function showBattle(r, prep) {
  modalCount++;
  updateTutorial();
  const boss = prep.boss;
  const bName = boss ? L(bossName(boss, S.general)) : '';
  const scene = sceneFor(r);
  const T = TERRAINS[r.terrain];
  const ab = prep.ability ? C.ABILITIES[prep.ability] : null;
  const twist = boss ? null : twistOf(r), met = twist ? S.stats['twn_' + twist.id] || 0 : 0;
  const teach = !!twist && met < 2; // de to første gangene man møter en vri, forklares den før kampen starter
  if (twist) S.stats['twn_' + twist.id] = met + 1;
  const pre = boss ? BOSS_PRE_MS : teach ? TWIST_PRE_MS : PRE_MS;
  const ov = document.createElement('div');
  ov.className = 'battle live' + (scene.space ? ' space' : '') + (boss ? ' bossfight' : '');
  ov.dataset.song = boss ? 'boss' : r.era >= 5 ? 'space' : 'battle';
  // troppene i hver korridor, sterkeste type først
  const armyFx = C.equippedSkin(S, 'army').fx || '';
  const mine = prep.lanes.map((ln, l) => {
    const m = new Map();
    for (const q of prep.squads) if (prep.plan[q.key] === l) m.set(q.unit, (m.get(q.unit) || 0) + q.count);
    return [...m].slice(0, 3).map(([id, n]) => ({ id, n, svg: A.unitArt(id, 'me'), cls: UNIT_BY_ID[id].cls, shot: SHOT[id], size: UNIT_SIZE[id], fx: armyFx }));
  });
  const petL = PT.petLevel(S, S.pet), pet = petL ? PT.PET_BY_ID[S.pet] : null; // favoritten hjelper til
  const title = boss ? bName : L(r.name);
  const call = say('call', 'battle_go');
  const callHTML = `<div class="battle-call${call.length > 8 ? ' long' : ''}">${esc(call)}</div>`;
  const showHint = boss || twist || S.stats.won + S.stats.lost < 8;
  ov.innerHTML = `<div class="battle-bg">${sceneHTML(r)}</div>
  <div class="battle-inner">
    <div class="battle-top">
      <button type="button" class="bt-corner" data-ab="retreat">${ico('flag')}<span>${t('ab_retreat')}</span></button>
      <div class="battle-head"><h2${title.length > 11 ? ' class="long"' : ''}>${esc(title)}</h2><div class="eyebrow">${boss ? esc(L(r.name)) + ' · ' : ''}${esc(L(TACTICS[prep.tactic].name))}${twist ? ' · ' + esc(L(twist.name)) : T && !boss ? ' · ' + esc(L(T.name)) : ''}</div></div>
      <button type="button" class="bt-corner" data-ab="skip">${ico('ffwd')}<span>${t('ab_skip')}</span></button>
    </div>
    <div class="battle-bars">
      <div class="bbar me"><div class="bbar-label">${ico('swords')}${fmt(prep.P)}</div><div class="bbar-track"><div class="bbar-fill"></div></div></div>
      <div class="bvs">${t('vs')}</div>
      <div class="bbar foe${boss ? ' boss' : ''}"><div class="bbar-label">${fmt(prep.D)}${ico(boss ? 'crown' : 'skull')}</div><div class="bbar-track"><div class="bbar-fill"></div></div></div>
    </div>
    <div class="battlefield">
      <div class="battle-status"><span class="combo" hidden></span>${starRow(3, 'live-stars')}</div>
      <div class="targets"></div>
      <div class="warn" hidden><span class="warn-txt"></span><span class="warn-bar"><span></span></span></div>
      <div class="boss-say" hidden></div>${pet ? `<span class="b-pet">${petArt(pet.id, petL)}</span>` : ''}
      ${boss ? `<div class="boss-intro"><span class="bi-tag">${ico('crown')} ${t('boss_fight')}</span><b>${esc(bName)}</b><i>${esc(L(boss.tag))}</i></div>` : teach ? `<div class="boss-intro tw-intro" style="--tc:${twist.color}"><span class="bi-tag">${t('tw_new')}</span><span class="tw-big">${twistIcon(twist.id)}<b>${esc(L(twist.name))}</b></span><strong>${esc(L(twist.how))}</strong><i>${esc(L(twist.long))}</i></div>` : callHTML}
    </div>
    ${showHint ? `<p class="battle-hint">${boss ? t('boss_hint') : twist ? esc(L(twist.how)) : prep.specials.length ? t('battle_hint2') : t('battle_hint')}</p>` : ''}
    <div class="ability-bar">
      <button type="button" class="ability arty" data-ab="arty"><span class="ab-ico">${ico('boom')}</span><b>${t('ab_arty')}</b><span class="ab-cd"></span></button>
      <button type="button" class="ability shield" data-ab="shield"><span class="ab-ico">${ico('shield')}</span><b>${t('ab_shield')}</b><span class="ab-cd"></span></button>
      ${ab ? `<button type="button" class="ability gen" data-ab="gen"><span class="ab-ico gen-face">${miniGeneral()}</span><b>${esc(L(ab.name))}</b></button>` : ''}
      ${prep.airstrike ? `<button type="button" class="ability air" data-ab="air"><span class="ab-ico">${ico('rocket')}</span><b>${t('ab_air')}</b></button>` : ''}
    </div>
  </div>`;
  $('#overlay-root').appendChild(ov);
  hushToasts();
  setTimeout(() => { if (ov.isConnected) hideBehind(true); }, 320); // når kampen har tonet inn
  music();
  const meFill = $('.bbar.me .bbar-fill', ov), foeFill = $('.bbar.foe .bbar-fill', ov);
  const field = $('.battlefield', ov), targets = $('.targets', ov), sayEl = $('.boss-say', ov);
  const warnEl = $('.warn', ov), warnTxt = $('.warn-txt', ov), warnBar = $('.warn-bar span', ov);
  const comboEl = $('.combo', ov), liveStars = $$('.live-stars .st', ov);
  const artyBtn = $('[data-ab="arty"]', ov), artyCd = $('.ab-cd', artyBtn);
  const shieldBtn = $('[data-ab="shield"]', ov), shieldCd = $('.ab-cd', shieldBtn);
  const fx = createField(ov, {
    field, before: $('.battle-inner', ov), reduced: reducedMotion(),
    lanes: prep.lanes.map((ln, l) => ({ share: ln.share, me: ln.share ? mine[l] : [], foe: ln.share ? laneFoes(r, ln.type, l, !!boss) : [] })),
    boss: boss ? { svg: bossArt(boss.id), spots: boss.spots } : null, throwSvg: boss ? throwArt(boss.throw) : '',
    flag: A.flagSvg('flag-svg'), missile: A.missileArt(), weather: twist && twist.id === 'ice' ? 'snow' : weatherFor(r), lane: scene.lane, dirt: scene.ground[1],
    onStar: () => sfx.star(3),
  });
  battleFx = fx;
  const st = {
    t: -pre, last: 0, score: 0, hp: 1, done: false, combo: 1, bestCombo: 1, lastHit: -1e9, hits: 0, arty: 0,
    artyReady: 400, shieldUntil: -1, shieldReady: 0, nextSp: 0, warn: null, blocked: 0, missed: 0, phase: 1, roared: false, called: !boss && !teach, lent: 0,
    genUsed: false, air: false, stunUntil: -1, cancelled: {}, nextSpawn: 150, nextVolley: 60, nextFoe: 700, nextPet: PT.PET_FIRST_MS,
  };
  const words = getLang() === 'en' ? ['POW!', 'BOOM!', 'BANG!', 'ZAP!', 'CRASH!', 'WHAM!'] : ['POW!', 'BOOM!', 'BANG!', 'ZAP!', 'KRASJ!', 'PANG!'];
  const early = () => (prep.early && st.t < prep.early ? 2 : 1);
  const vib = (ms) => { if (S.settings.vibrate) buzz(ms); };
  const myLanes = prep.lanes.map((ln, l) => l).filter((l) => prep.lanes[l].share && mine[l].length);
  const foeLanes = prep.lanes.map((ln, l) => l).filter((l) => prep.lanes[l].share);
  // salve: en tropp i en korridor skyter med sin egen lyd
  const volley = () => {
    if (!myLanes.length) return;
    const l = myLanes[Math.floor(Math.random() * myLanes.length)];
    const k = mine[l][Math.floor(Math.random() * mine[l].length)];
    sfx.gun(k.id);
    fx.fire(l, k.id);
  };
  const foeVolley = () => { sfx.gun('foe'); fx.foeFire(foeLanes[Math.floor(Math.random() * foeLanes.length)]); };
  const laneGun = (l) => (mine[l] && mine[l][0] && mine[l][0].id) || 'soldier';
  let raf = 0, sayT = 0;
  requestAnimationFrame(() => ov.classList.add('go'));
  const bossSay = (key, ms = 2400) => {
    if (!boss) return;
    sayEl.textContent = L(boss.say[key]);
    sayEl.hidden = false;
    sayEl.classList.remove('in'); void sayEl.offsetWidth; sayEl.classList.add('in');
    clearTimeout(sayT);
    sayT = setTimeout(() => { sayEl.hidden = true; }, ms);
  };
  const dmg = (v, x, y) => { st.score += v; fx.text(x, y, '-' + Math.max(1, Math.round((v / prep.need) * 100)) + '%'); };
  const showCombo = () => {
    comboEl.hidden = st.combo < 1.1;
    comboEl.textContent = t('combo', { n: fmt(Math.round(st.combo * 100) / 100) });
    comboEl.classList.remove('bump'); void comboEl.offsetWidth; comboEl.classList.add('bump');
  };
  const bump = (inc) => { st.combo = Math.min(COMBO_MAX, st.combo + inc); st.bestCombo = Math.max(st.bestCombo, st.combo); showCombo(); };
  const breakCombo = () => { if (st.combo > 1) { st.combo = 1; showCombo(); } };

  // ----- mål: en ring rundt en fiende (eller et svakt punkt på sjefen) som følger figuren på slagmarken -----
  const live = [];
  const place = (m) => {
    const p = m.p = fx.pos(m.u), z = fx.size, half = m.size / 2;
    const x = Math.max(-6, Math.min(z.w - m.size + 6, p.x - half)), y = Math.max(-10, Math.min(z.h - m.size + 10, p.y - half));
    m.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  };
  const drop = (m, cls, ms = 260) => { const i = live.indexOf(m); if (i >= 0) live.splice(i, 1); m.b.classList.add(cls); setTimeout(() => m.b.remove(), ms); };
  const tapBtn = (cls, label, html, size, onHit) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.setAttribute('aria-label', label);
    b.style.width = b.style.height = size + 'px';
    b.innerHTML = html;
    const go = (e) => { e.preventDefault(); e.stopPropagation(); onHit(); };
    b.addEventListener('pointerdown', go);
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    targets.appendChild(b);
    return b;
  };
  const hitTarget = (m, force) => {
    if (m.dead || st.done || st.t < 0) return;
    if (tw && force !== true && tw.block(m)) return;
    m.dead = true;
    st.hits++;
    if (st.t - st.lastHit <= 1400) bump(0.15); else { st.combo = 1; bump(0); }
    st.lastHit = st.t;
    const lane = m.u.boss ? myLanes[st.hits % Math.max(1, myLanes.length)] : m.u.l;
    const p = fx.hit(m.u, words[st.hits % words.length]);
    dmg(TAP_DMG * st.combo * early() * (tw ? tw.mult(m) : 1), p.x, p.y - 20);
    sfx.hit();
    sfx.gun(laneGun(lane));
    vib(12);
    drop(m, 'hit');
  };
  const spawnTarget = () => {
    if (live.filter((m) => !m.cap).length >= (st.phase === 3 ? 4 : 3)) return;
    const u = fx.target();
    if (!u) return;
    const m = { u, size: TARGET_PX, until: st.t + 1500 };
    m.b = tapBtn('target' + (u.boss ? ' weak' : ''), t('target_label'), '<span class="target-ring"></span>', m.size, () => hitTarget(m));
    tw?.dress(m);
    live.push(m);
    place(m);
  };

  // ----- kjæledyret kaster noe på fienden med jevne mellomrom -----
  const petThrow = () => {
    const el = $('.b-pet', ov), to = fx.foePoint(), v = PT.petHit(petL) * prep.need;
    if (!el) return;
    const land = () => { if (st.done || !ov.isConnected) return; fx.boom(to.x, to.y, 0.6); dmg(v, to.x, to.y - 22); sfx.hit(); };
    sfx.pet(pet.id);
    if (!el.animate || reducedMotion()) { land(); return; }
    el.firstElementChild.animate([{ transform: 'none' }, { transform: 'scale(1.14,.84)' }, { transform: 'translateY(-15px) rotate(10deg) scale(.96,1.08)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
    const a = document.createElement('span'), x0 = el.offsetLeft + 46, y0 = el.offsetTop + 18;
    a.className = 'b-ammo'; a.innerHTML = petAmmo(pet.throw);
    field.appendChild(a);
    const frames = Array.from({ length: 9 }, (_, i) => { const k = i / 8; return { transform: `translate(${(x0 + (to.x - x0) * k).toFixed(1)}px,${(y0 + (to.y - y0) * k - Math.sin(k * Math.PI) * 70).toFixed(1)}px) rotate(${Math.round(k * 540)}deg) scale(${(0.7 + k * 0.5).toFixed(2)})` }; });
    a.animate(frames, { duration: 560, delay: 130, fill: 'both' }).onfinish = () => { a.remove(); land(); };
  };

  // ----- vrien i kampen (twists.js) -----
  // livet man mister til en vri, telles for seg selv, så en vri aldri kan snu en kamp man ellers ville vunnet
  const tw = twist ? createTwist(twist.id, {
    fx, st, live, ov, artyBtn, tapBtn, dmg, bump, breakCombo, sfx, vib, words, label: L(twist.name), say: (k) => t('tw_' + k),
    hurt: (v) => { st.hp -= v; st.lent += v; ov.classList.remove('hurt'); void ov.offsetWidth; ov.classList.add('hurt'); },
  }) : null;

  // ----- fiendens spesialangrep -----
  // stormangrep: kapteinen må treffes tre ganger før han er framme
  const spawnCaptain = (w) => {
    const u = fx.captain(w.lane, w.impact - st.t);
    if (!u) return;
    const m = { u, size: 98, cap: true, until: Infinity };
    let left = 3;
    m.b = tapBtn('target captain', t('captain_label'), '<span class="target-ring"></span><span class="cap-n">3</span>', m.size, () => {
      if (!st.warn || st.warn !== w || st.done) return;
      left--;
      m.b.querySelector('.cap-n').textContent = Math.max(0, left);
      m.b.classList.remove('hurt'); void m.b.offsetWidth; m.b.classList.add('hurt');
      sfx.pew();
      vib(15);
      if (left <= 0) { w.stopped = true; resolveWarn(); } else fx.captainHit(u);
    });
    live.push(m);
    place(m);
    w.cap = m;
  };
  // sjefen kaster ting mot deg: trykk dem vekk før de lander (eller hold opp skjoldet)
  const spawnThrow = (w) => {
    const n = st.phase === 3 ? 4 : 3, z = fx.size;
    w.items = [];
    for (let i = 0; i < n; i++) {
      const it = { from: fx.boss.throwFrom(), to: { x: z.w * (0.12 + 0.3 * Math.random()), y: z.h * (0.34 + (0.52 * (i + Math.random() * 0.6)) / n) }, t0: st.t + i * 190, t1: w.impact - (n - 1 - i) * 70, spin: (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 260), size: 66 };
      it.b = tapBtn('thrown', t('thrown_label'), throwArt(boss.throw), it.size, () => {
        if (it.hit || st.warn !== w || st.done) return;
        it.hit = true;
        it.b.classList.add('hit');
        setTimeout(() => it.b.remove(), 220);
        fx.boom(it.x, it.y, 0.8, words[(st.hits + i) % words.length]);
        dmg(THROW_DMG * st.combo * early(), it.x, it.y - 24);
        bump(0.1);
        st.lastHit = st.t;
        sfx.pew();
        sfx.hit();
        vib(14);
        if (w.items.every((x) => x.hit)) { w.stopped = true; resolveWarn(); }
      });
      it.b.style.visibility = 'hidden';
      w.items.push(it);
    }
    sfx.toss();
  };
  const moveThrown = (w) => {
    const z = fx.size;
    for (const it of w.items) {
      if (it.hit) continue;
      const k = Math.max(0, Math.min(1, (st.t - it.t0) / Math.max(1, it.t1 - it.t0)));
      it.b.style.visibility = st.t >= it.t0 ? 'visible' : 'hidden';
      it.x = it.from.x + (it.to.x - it.from.x) * k;
      it.y = it.from.y + (it.to.y - it.from.y) * k - Math.sin(k * Math.PI) * z.h * 0.24;
      it.b.style.transform = `translate(${(it.x - it.size / 2).toFixed(1)}px,${(it.y - it.size / 2).toFixed(1)}px) scale(${(0.62 + 0.62 * k).toFixed(3)}) rotate(${(it.spin * k).toFixed(0)}deg)`;
    }
  };
  const startWarn = (k) => {
    const sp = prep.specials[k];
    const w = { k, type: sp.type, impact: Math.max(sp.at, st.t + 1100), from: st.t, lane: sp.lane };
    st.warn = w;
    warnEl.hidden = false;
    warnEl.className = 'warn ' + sp.type;
    const laneName = t('lane_full_' + (sp.lane ?? 1));
    warnTxt.textContent = sp.type === 'throw' ? t('warn_throw', { b: bName }) : sp.type === 'barrage' ? t('warn_barrage_lane', { lane: laneName }) : t('warn_charge_lane', { lane: laneName });
    if (sp.type === 'throw') spawnThrow(w); else fx.alarm(sp.lane);
    if (sp.type === 'charge') spawnCaptain(w);
    if (sp.type === 'barrage') fx.barrage(sp.lane, w.impact - st.t);
    shieldBtn.classList.toggle('alert', sp.type === 'barrage');
    sfx.alarm();
    vib(20);
  };
  const resolveWarn = () => {
    const w = st.warn;
    if (!w) return;
    st.warn = null;
    st.nextSp = w.k + 1;
    warnEl.hidden = true;
    shieldBtn.classList.remove('alert');
    fx.alarm(null);
    const cancelled = !!st.cancelled[w.k];
    const shielded = st.t <= st.shieldUntil;
    const miss = w.items ? w.items.filter((x) => !x.hit).length : 0;
    const ok = cancelled || w.stopped || (w.type !== 'charge' && shielded);
    if (w.cap) { fx.captainEnd(w.cap.u, ok); drop(w.cap, ok ? 'hit' : 'gone'); }
    if (w.type === 'barrage') fx.barrageEnd(ok);
    if (w.items) { w.items.filter((x) => !x.hit).forEach((x) => { if (ok) fx.boom(x.x, x.y, 0.6); x.b.remove(); }); if (!ok) fx.hurt(w.lane, miss > 1); }
    if (cancelled) return;
    const z = fx.size;
    if (ok) {
      st.blocked++;
      st.score += COUNTER_DMG;
      bump(0.3);
      fx.text(z.w * 0.4, z.h * 0.3, t('blocked'), 'good');
      sfx.shield();
    } else {
      const loss = w.items ? (E.SP_HP * miss) / w.items.length : E.SP_HP;
      st.missed++;
      st.hp -= loss;
      st.combo = 1;
      showCombo();
      fx.text(z.w * 0.24, z.h * 0.3, '-' + Math.round(loss * 100) + ' %', 'bad');
      ov.classList.remove('hurt'); void ov.offsetWidth; ov.classList.add('hurt');
      sfx.boom();
      vib(90);
    }
  };
  // sjefen blir sintere når den er nede på to tredjedeler og en tredjedel av livet
  const bossPhase = () => {
    const p = st.score / prep.need;
    const ph = p >= 2 / 3 ? 3 : p >= 1 / 3 ? 2 : 1;
    if (ph <= st.phase || p >= 1) return;
    st.phase = ph;
    fx.boss.roar();
    musicTempo(ph === 3 ? 1.12 : 1.05); // musikken skynder seg når sjefen blir sint
    if (ph === 3) { fx.boss.rage(1); ov.classList.add('enraged'); }
    bossSay(ph === 3 ? 'p3' : 'p2');
    sfx.roar(boss.id);
    vib(60);
  };
  const finish = (kind) => {
    if (st.done) return;
    st.done = true;
    cancelAnimationFrame(raf);
    let perf;
    if (kind === 'skip') {
      const a = E.finishAuto(prep, { t: Math.max(0, st.t), score: st.score, hp: st.hp + st.lent, nextSp: st.warn ? st.warn.k : st.nextSp, cancelled: st.cancelled });
      perf = { score: a.score, hp: a.hp };
    } else perf = { score: st.score, hp: st.hp, retreat: kind === 'retreat' };
    tw?.end();
    targets.innerHTML = '';
    warnEl.hidden = true;
    ov.classList.remove('enraged');
    ov.classList.add('ending');
    music();
    const res = E.resolveBattle(S, prep, perf);
    if (!res) { ov.remove(); hideBehind(false); modalCount = Math.max(0, modalCount - 1); renderTab(); return; }
    Object.assign(res, { hits: st.hits, arty: st.arty, bestCombo: st.bestCombo, blocked: st.blocked, specials: st.blocked + st.missed });
    S.stats.blocked = (S.stats.blocked || 0) + st.blocked;
    if (twist && res.win) { S.stats.twists = (S.stats.twists || 0) + 1; S.stats['tww_' + twist.id] = 1; }
    lastBattle = res;
    persist();
    foeFill.style.width = res.win ? '0%' : Math.max(6, (1 - Math.min(1, res.score / prep.need)) * 100) + '%';
    meFill.style.width = Math.max(4, res.hp * 100) + '%';
    const quick = kind === 'skip' || kind === 'retreat';
    $('.battle-call', ov)?.remove();
    $('.boss-intro', ov)?.remove();
    fx.set(res.win ? 1 : Math.min(0.9, res.score / prep.need), res.hp);
    fx.fight();
    fx.end(res.win ? 'win' : 'lose');
    if (boss) {
      if (res.win) { fx.boss.defeat(); bossSay('lose', 3200); sfx.roar(boss.id, true); setTimeout(() => { if (ov.isConnected) sfx.launch(); }, 760); } else { fx.boss.laugh(); bossSay('win', 3200); }
    } else if (res.win && res.over >= 2.4 && !quick) field.insertAdjacentHTML('beforeend', `<div class="battle-call over">${t('overmatch')}</div>`);
    if (res.win && !quick) { sfx.boom(); vib(40); }
    setTimeout(() => { if (ov.isConnected) showBattleResult(ov, r, res); }, quick ? (boss && res.win ? 1700 : 450) : res.win ? (boss ? 2500 : 1300) : 1350);
  };
  const step = (now) => {
    if (st.done || !ov.isConnected) return;
    const dt = st.last ? Math.min(100, now - st.last) : 16;
    st.last = now;
    const prev = st.t;
    st.t += dt;
    if (boss && !st.roared && st.t > -pre + 900) { st.roared = true; fx.boss.roar(); sfx.roar(boss.id); bossSay('start', 2200); }
    if (!st.called && st.t > -520) { st.called = true; $('.boss-intro', ov)?.remove(); field.insertAdjacentHTML('beforeend', callHTML); }
    if (prev < 0 && st.t >= 0) { ov.classList.add('fighting'); fx.fight(); }
    if (st.t >= 0) {
      const d = st.t - Math.max(0, prev);
      st.score += prep.autoRate * d;
      if (st.t > st.stunUntil) st.hp -= prep.drain * d;
      if (st.t >= st.nextSpawn) { spawnTarget(); st.nextSpawn = st.t + (st.phase === 3 ? 400 : 520) + Math.random() * 260; }
      if (st.t >= st.nextVolley) { volley(); st.nextVolley = st.t + 420 + Math.random() * 380; }
      if (st.t >= st.nextFoe && st.t > st.stunUntil) { foeVolley(); st.nextFoe = st.t + 900 + Math.random() * 600; }
      for (const m of [...live]) { if (st.t > m.until) { fx.release(m.u); drop(m, 'gone', 250); breakCombo(); } else place(m); }
      while (!st.warn && st.nextSp < prep.specials.length && st.cancelled[st.nextSp]) st.nextSp++;
      if (!st.warn && st.nextSp < prep.specials.length && st.t >= prep.specials[st.nextSp].at - prep.warnMs) startWarn(st.nextSp);
      if (st.warn) {
        const w = st.warn;
        warnBar.style.width = Math.max(0, Math.min(1, (w.impact - st.t) / Math.max(1, w.impact - w.from))) * 100 + '%';
        if (w.items) moveThrown(w);
        if (st.t >= w.impact) resolveWarn();
      }
      if (pet && st.t >= st.nextPet && !tw?.holds()) { st.nextPet = st.t + PT.PET_EVERY_MS; petThrow(); }
      if (boss) bossPhase();
      tw?.tick(d);
      if (st.hp <= 0 && st.lent > 0) { st.hp += st.lent; st.lent = 0; fx.text(fx.size.w * 0.3, fx.size.h * 0.3, t('tw_last'), 'good'); sfx.shieldUp(); }
    }
    fx.set(Math.min(1, st.score / prep.need), Math.max(0, st.hp));
    fx.shield(st.t <= st.shieldUntil && st.t >= 0);
    foeFill.style.width = Math.max(0, 1 - st.score / prep.need) * 100 + '%';
    meFill.style.width = Math.max(0, st.hp) * 100 + '%';
    const stars = E.starsFor(st.hp);
    liveStars.forEach((x, i) => x.classList.toggle('on', i < stars));
    const cd = st.artyReady - st.t;
    artyBtn.disabled = cd > 0 || st.t < 0 || !!tw?.holds();
    artyBtn.classList.toggle('ready', cd <= 0 && st.t >= 0);
    artyCd.textContent = cd > 0 && st.t >= 0 ? Math.ceil(cd / 1000) : '';
    const sc = st.shieldReady - st.t;
    shieldBtn.disabled = sc > 0 || st.t < 0;
    shieldCd.textContent = sc > 0 && st.t >= 0 ? Math.ceil(sc / 1000) : '';
    if (st.score >= prep.need) { finish('win'); return; }
    if (st.hp <= 0) { finish('lose'); return; }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  // sjefens innledning og forklaringen av en vri kan trykkes bort
  if (boss || teach) ov.addEventListener('pointerdown', () => { if (st.t < -560 && st.t > -pre + 500) st.t = -560; });
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ab]');
    if (!b || st.done) return;
    const id = b.dataset.ab;
    if (id === 'skip') { sfx.click(); finish('skip'); return; }
    if (id === 'retreat') { sfx.click(); finish('retreat'); return; }
    if (st.t < 0) return;
    if (id === 'arty' && st.t >= st.artyReady && !tw?.holds()) {
      st.artyReady = st.t + prep.artyCd;
      st.arty++;
      tw?.arty();
      sfx.whistle();
      fx.artillery(4, (x, y) => {
        if (st.done) return;
        dmg(ARTY_DMG * prep.artyMult * early(), x, y - 26);
        sfx.boom();
        vib(30);
      });
    } else if (id === 'shield' && st.t >= st.shieldReady) {
      st.shieldUntil = st.t + SHIELD_MS;
      st.shieldReady = st.t + SHIELD_CD;
      sfx.shieldUp();
    } else if (id === 'air' && !st.air) {
      st.air = true;
      b.disabled = true;
      b.classList.add('used');
      sfx.whoosh();
      fx.airstrike((x, y) => {
        if (st.done) return;
        dmg(AIR_DMG, x, y - 30);
        sfx.boom();
        vib(60);
      });
    } else if (id === 'gen' && !st.genUsed) {
      st.genUsed = true;
      b.disabled = true;
      b.classList.add('used');
      const kind = prep.ability, z = fx.size, p = fx.foePoint();
      if (kind === 'bribe') {
        const cost = Math.floor(S.money * 0.05);
        S.money -= cost;
        updateHUD();
        // fienden hopper over neste spesialangrep
        if (st.warn) { st.cancelled[st.warn.k] = true; resolveWarn(); } else if (st.nextSp < prep.specials.length) st.cancelled[st.nextSp] = true;
        fx.bribe();
        fx.text(z.w * 0.4, z.h * 0.2, '-' + money(cost), 'gold');
        fx.text(z.w * 0.66, z.h * 0.42, t('bribed'), 'good');
        dmg(ABILITY_DMG.bribe, p.x, p.y);
        sfx.bribe();
      } else if (kind === 'nuts') {
        [...live].filter((m) => !m.cap).forEach((m) => hitTarget(m, true));
        fx.nuts();
        dmg(ABILITY_DMG.nuts, p.x, p.y);
        sfx.nuts();
      } else if (kind === 'laser') {
        fx.laser(0.8);
        sfx.laser();
        setTimeout(() => {
          if (st.done) return;
          st.stunUntil = st.t + 2000;
          dmg(ABILITY_DMG.laser, p.x, p.y);
          fx.text(z.w * 0.66, z.h * 0.5, t('stunned'), 'good');
          sfx.boom();
        }, 800);
      }
    }
  });
}

const medalsTxt = (n) => (n === 1 ? t('medals_won_1') : t('medals_won', { n }));
function showBattleResult(ov, r, res) {
  if (res.win && res.stars === 3) sfx.fanfare(); else res.win ? sfx.victory() : sfx.defeat();
  if (res.win) for (let i = 1; i <= res.stars; i++) setTimeout(() => sfx.star(i), 380 + i * 220); // en «pling» per stjerne
  ov.classList.add('done');
  const boss = res.boss, bName = boss ? esc(L(bossName(boss, S.general))) : '', rName = esc(L(r.name));
  const card = document.createElement('div');
  card.className = 'result-card ' + (res.win ? 'win s' + res.stars : 'lose');
  const weak = !res.win && res.dealt > 0 ? Math.max(1, Math.round((res.dealt / r.def) * 100)) : 0;
  const line = voice(S.general, res.win ? 'win' : 'lose');
  card.innerHTML = `<div class="result-mascot">${miniGeneral(res.win ? 'happy' : 'sad')}</div>
    ${line ? `<div class="result-say">${esc(L(line))}</div>` : ''}
    <h2 class="result-title">${res.win ? t('victory') : res.retreat ? t('retreated') : t('defeat')}</h2>
    ${res.win ? `<div class="result-stars">${[1, 2, 3].map((i) => `<span class="rs ${i <= res.stars ? 'on' : ''}" style="--i:${i}">${ico('star')}</span>`).join('')}</div>` : ''}
    <p>${res.win ? (boss ? t('victory_boss', { b: bName, r: rName }) : t('victory_text', { r: rName })) : res.retreat ? t('retreat_text', { r: rName }) : boss ? t('defeat_boss', { b: bName, r: rName }) : t('defeat_text', { r: rName })}</p>
    ${res.win ? `<div class="loot-list">
      <div class="loot-row">${ico('coin')}<span>${t('new_income', { v: money(r.income * pm()) })}</span></div>
      ${res.spoils > 0 ? `<div class="loot-row">${ico('crate')}<span>${t('spoils', { v: money(res.spoils) })}</span></div>` : ''}
      <div class="loot-row">${ico('medal')}<span>${medalsTxt(res.medals)}</span></div>
      <div class="loot-row">${ico('gem')}<span>${t('gems_won', { n: res.gems })}</span></div>
      ${res.treats ? `<div class="loot-row">${ico('treat')}<span>${t(res.treats > 1 ? 'treats_won' : 'treat_won', { n: res.treats })}</span></div>` : ''}
      ${res.drop ? `<div class="loot-row drop"><span class="loot-pu">${puArt(res.drop.id)}</span><span>${t('drop_won', { p: esc(L(res.drop.name)) })}</span></div>` : ''}
      ${res.crate ? `<div class="loot-row drop"><span class="loot-pu">${A.crateArt(res.crate)}</span><span>${t('crate_won', { c: esc(L(C.CRATE_BY_ID[res.crate].name)) })}</span></div>` : ''}
    </div>` : weak ? `<p class="result-weak">${t('enemy_weakened', { p: weak })}</p>` : ''}
    ${res.laneWon && !res.win ? `<div class="lane-result">${E.enemyLanes(r).map((ln, l) => (ln.share ? `<span class="${res.laneWon[l] ? 'won' : 'lost'}">${ico(res.laneWon[l] ? 'check' : 'close')}${t(LANE_KEYS[l])}</span>` : '')).join('')}</div>` : ''}
    <p class="result-loss">${res.lostTotal ? t('lost_units', { n: fmt(res.lostTotal) }) : t('lost_none')}${res.healed ? ` <b class="result-heal">${t('healed', { n: fmt(res.healed) })}</b>` : ''}</p>
    ${res.hits ? `<p class="result-stats">${t(res.specials ? 'battle_stats2' : 'battle_stats', { h: res.hits, c: fmt(Math.round((res.bestCombo || 1) * 100) / 100), b: res.blocked || 0, n: res.specials || 0 })}</p>` : ''}
    ${res.win && res.stars < 3 ? `<p class="tip">${t('star_tip')}</p>` : ''}
    ${!res.win ? `<p class="tip">${t('defeat_tip')}</p>` : ''}
    ${!res.win && res.lostTotal && M.adsEnabled() ? `<button class="btn btn-ad big" type="button" data-action="ad-revive">${ico('ad')} ${t('revive', { n: fmt(res.lostTotal) })}</button>` : ''}
    <button class="btn btn-gold big" type="button" data-action="battle-done">${t('continue')}</button>`;
  // den som trykker ivrig i kampen skal ikke komme til å trykke «Fortsett» i det kortet dukker opp
  card.style.pointerEvents = 'none';
  setTimeout(() => { card.style.pointerEvents = ''; }, 550);
  $('.battle-inner', ov).appendChild(card);
  if (res.win) { confetti(ov, res.stars === 3 ? 90 : 40); paperDue = r.id; }
  ov.dataset.era = res.eraDone ? '1' : '';
  if (!TOUCH) setTimeout(() => $('button.btn-gold', card)?.focus({ preventScroll: true }), 50);
}

function battleDone(btn) {
  social()?.submit(true).catch?.(() => {});
  const ov = btn.closest('.battle');
  const eraDone = ov && ov.dataset.era === '1';
  ov?.remove();
  hideBehind(false);
  modalCount = Math.max(0, modalCount - 1);
  selected = null;
  music();
  if (eraDone) { showEraComplete(); return; }
  renderTab();
  updateHUD();
  updateTutorial();
  if (lastBattle && lastBattle.win) celebrate(lastBattle.region);
  maybeInterstitial();
}

// ---------------- SEIERSFEIRING ----------------
// På kartet ser man området bli sitt: fargen slår om, og flagget faller på plass. På basen blir det fyrverkeri over byen.
function celebrate(r) {
  if (!r || reducedMotion() || modalCount) return;
  if (tab === 'map') conquerOnMap(r);
  else if (tab === 'base') {
    fireworks(5);
    genReact('jump');
    const on = $$('.bh-seg i.on'), seg = on[on.length - 1];
    seg?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.5, 2.6)', background: '#fff' }, { transform: 'scale(1)' }], { duration: 620, delay: 250, easing: 'ease-out' });
  }
}
function conquerOnMap(r) {
  const el = $(`#map-svg [data-id="${r.id}"]`), flag = $(`#map-svg [data-flag="${r.id}"]`);
  if (!el || !el.animate) return;
  if (el.tagName === 'path') el.animate([{ fill: r.color }, { fill: r.color, offset: 0.3 }, { fill: '#ffffff', offset: 0.55 }, { fill: getComputedStyle(el).fill }], { duration: 1000, easing: 'ease-out' });
  if (flag) flag.animate([{ transform: 'translateY(-170px) rotate(-12deg) scale(3.4)', opacity: 0 }, { transform: 'translateY(-170px) rotate(-12deg) scale(3.4)', opacity: 1, offset: 0.3 }, { transform: 'translateY(0) rotate(0) scale(2)', offset: 0.66 }, { transform: 'translateY(-12px) rotate(7deg) scale(1.7)', offset: 0.8 }, { transform: 'translateY(0) rotate(0) scale(1)' }], { duration: 1050, easing: 'cubic-bezier(.5,0,.7,1)', fill: 'backwards' });
  setTimeout(() => {
    if (!flag || !flag.isConnected || tab !== 'map') return;
    const b = flag.getBoundingClientRect();
    sfx.flag();
    tapBurst(b.left + b.width * 0.3, b.top + b.height * 0.8, 9, 'star');
    if (S.settings.vibrate) buzz(30);
  }, 715);
}
const SPARKS = ['#ffd23f', '#ff5d8f', '#56e0ff', '#7be07b', '#b38cff', '#ff8a3d'];
function fireworks(n = 4) {
  const stage = $('.stage');
  if (!stage || !stage.animate || reducedMotion()) return;
  const box = document.createElement('div');
  box.className = 'fireworks';
  stage.appendChild(box);
  const w = stage.clientWidth, h = stage.clientHeight;
  for (let i = 0; i < n; i++) {
    setTimeout(() => {
      if (!box.isConnected) return;
      const x = w * (0.14 + 0.72 * ((i * 0.37 + 0.2 + Math.random() * 0.12) % 1)), y = h * (0.14 + Math.random() * 0.2), col = SPARKS[Math.floor(Math.random() * SPARKS.length)], col2 = SPARKS[(i * 2 + 1) % SPARKS.length];
      const rk = document.createElement('b');
      rk.style.background = col;
      box.appendChild(rk);
      rk.animate([{ transform: `translate(${x - 18}px,${h * 0.62}px)`, opacity: 1 }, { transform: `translate(${x}px,${y}px)`, opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => rk.remove();
      sfx.firework(i);
      setTimeout(() => {
        if (!box.isConnected) return;
        const R = 62 + Math.random() * 34;
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2, q = k % 2 ? 1 : 0.6, s = document.createElement('i');
          s.style.background = k % 2 ? col : col2;
          box.appendChild(s);
          s.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * R * q}px,${y + Math.sin(a) * R * q}px) scale(1)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x + Math.cos(a) * R * q * 1.16}px,${y + Math.sin(a) * R * q * 1.16 + 24}px) scale(.3)`, opacity: 0 }], { duration: 880 + Math.random() * 260, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'forwards' });
        }
      }, 370);
    }, 160 + i * 330);
  }
  setTimeout(() => box.remove(), 160 + n * 330 + 1700);
}

// ---------------- MODALER ----------------
function openModal(html, cls = '', onClose) {
  modalCount++;
  sfx.pop();
  const m = document.createElement('div');
  m.className = 'modal-back';
  m.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  m._onClose = onClose;
  $('#overlay-root').appendChild(m);
  updateTutorial();
  if (!TOUCH && !cls.includes('intro-modal')) setTimeout(() => ($('.btn', m) || $('button', m))?.focus({ preventScroll: true }), 60);
  return m;
}
function closeModal(el) {
  const m = el ? el.closest('.modal-back') : $$('.modal-back').pop();
  if (!m) return;
  m.remove();
  modalCount = Math.max(0, modalCount - 1); modalGone = performance.now();
  m._onClose && m._onClose();
  updateTutorial();
}

function confetti(root, n = 60) {
  const box = document.createElement('div');
  box.className = 'confetti';
  const cols = ['#ffd23f', '#ff5d8f', '#56e0ff', '#7be07b', '#b38cff', '#ff8a3d'];
  box.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${Math.random() * 0.8}s;animation-duration:${1.6 + Math.random() * 1.6}s;transform:rotate(${Math.random() * 360}deg)"></i>`).join('');
  root.appendChild(box);
  setTimeout(() => box.remove(), 4000);
}

// Startskjermen: en levende scene med hæren du kommer til å bygge, og alt du må velge uten å rulle
const INTRO_MARCH = ['militia', 'hunter', 'truck', 'soldier', 'tank', 'mech', 'spacemarine', 'megamech'].filter(A.hasUnitArt);
function showIntro() {
  const march = INTRO_MARCH.map((id, i) => `<span style="--i:${i}">${A.unitArt(id, 'me')}</span>`).reverse().join('') + `<span class="ih-goose">${A.citizenArt('goose')}</span>`;
  const m = openModal(`<div class="intro">
    <div class="intro-hero">
      <div class="sun"></div><div class="cloud c1"></div><div class="cloud c2"></div>
      <div class="town-far" style="--far:url(&quot;data:image/svg+xml,${encodeURIComponent(townFar(0))}&quot;)" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="ih-land" aria-hidden="true"><span class="ih-b b1">${A.buildingArt('cow')}</span><span class="ih-b b2">${A.buildingArt('corn')}</span><span class="ih-b b3">${A.buildingArt('corn')}</span></div>
      <div class="ih-road" aria-hidden="true"><div class="ih-march">${march}${march}</div></div>
      <div class="ih-lang lang-row" role="group" aria-label="${t('language')}">
        <button type="button" class="chip ${getLang() === 'nb' ? 'on' : ''}" data-action="intro-lang" data-lang="nb">Norsk</button>
        <button type="button" class="chip ${getLang() === 'en' ? 'on' : ''}" data-action="intro-lang" data-lang="en">English</button>
      </div>
      <div class="intro-logo">${A.logo()}</div>
      <h1 class="game-title"><span>Take over the world</span><b>OHIO</b></h1>
      <p class="intro-tag">${t('intro_tag')}</p>
    </div>
    <div class="intro-form">
      <div class="gen-pick" role="radiogroup" aria-label="${t('pick_general')}">${C.GENERALS.map((g) => `<button type="button" class="gen-card ${g.id === introGeneral ? 'on' : ''}" role="radio" aria-checked="${g.id === introGeneral}" data-action="intro-general" data-id="${g.id}">
        <span class="gen-art">${A.mascot('happy', { gen: g.id })}</span><b>${esc(L(g.name))}</b></button>`).join('')}</div>
      <p class="gen-line" id="gen-line">${esc(L(C.GENERAL_BY_ID[introGeneral].style))}</p>
      <label class="field-label" for="village-name">${t('intro_q')}</label>
      <input id="village-name" class="text-input" maxlength="22" autocomplete="off" placeholder="${esc(t('intro_placeholder'))}">
      <button type="button" class="btn btn-gold big" data-action="intro-start">${t('intro_start')}</button>
    </div>
  </div>`, 'intro-modal');
  m.classList.add('intro-back');
  $('#village-name', m).addEventListener('keydown', (e) => { if (e.key === 'Enter') startGame(); });
}
function startGame() {
  setTimeout(devChrome, 0);
  unlockAudio();
  const input = $('#village-name');
  const name = (input && input.value.trim()) || t('intro_placeholder');
  S = E.newState(name.slice(0, 22));
  S.general = introGeneral;
  S.settings.lang = getLang();
  S.seenIntro = 0;
  S.flags.note = NOTE_ID;
  persist();
  closeModal($('.intro-modal'));
  applySkins();
  applyTheme();
  renderShellText();
  setTab('base');
  updateHUD();
  sfx.fanfare();
  showEraIntro(0);
}
function showEraIntro(e) {
  const era = ERAS[e];
  if (S && S.seenIntro < e) { S.seenIntro = e; persist(); }
  openComic(e === 0 && S && S.prestige > 0 ? 8 : e, { goal: era.goal, after: updateTutorial });
}
// Tegneserien (comics.js). Rutene dukker opp én og én, et trykk viser den neste, og knappen nederst virker hele tiden.
// again: stripa leses om igjen fra reisen, og da vises alt med en gang
function openComic(i, { goal, after, again } = {}) {
  const c = STRIPS[i], still = again || reducedMotion(), end = L(again ? COMIC_TXT.close : i === 7 ? COMIC_TXT.next : { nb: t('lets_go'), en: t('lets_go') });
  let timer = 0, k = 0;
  const m = openModal(`${COMIC_DEFS}<div class="cx-head"><h2 class="h2">${esc(L(c.title || ERAS[i].title))}</h2><div class="eyebrow">${c.sub ? esc(L(c.sub)) : t('chapter', { n: i + 1 })}</div>${goal ? `<p class="cx-goal">${esc(L(goal))}</p>` : ''}</div>
    <div class="cx-page">${comicHTML(i, getLang(), S ? S.general : 'buckeye')}</div>
    <button type="button" class="btn ${still ? 'btn-gold' : 'btn-soft'} big" data-action="close">${still ? end : L(COMIC_TXT.skip)}</button>`, `comic quiet${still ? ' still' : ''}${i === 7 ? '' : ' era-intro'}`, () => { clearTimeout(timer); if (after) after(); });
  if (still) return m;
  const panels = $$('.cx-panel', m), btn = $('.btn', m);
  const next = () => {
    clearTimeout(timer);
    if (!m.isConnected || k >= panels.length) return;
    const p = panels[k++];
    p.classList.add('on'); sfx.page(k);
    const read = $$('.cx-say, .cx-cap', p).reduce((n, e) => n + e.textContent.length, 0);
    if (k < panels.length) { timer = setTimeout(next, Math.min(2400, 750 + read * 22)); return; } // lengre tid til ruter med mye tekst
    btn.textContent = end; btn.classList.replace('btn-soft', 'btn-gold'); btn.classList.add('ready');
  };
  m.addEventListener('click', (e) => { if (!e.target.closest('button')) next(); });
  timer = setTimeout(next, 160);
  return m;
}

function showEraComplete() {
  const cur = ERAS[S.era];
  const next = ERAS[S.era + 1];
  sfx.fanfare();
  M.happytime();
  if (!next) { const first = !S.finished; S.finished = true; persist(); if (first) openComic(7, { after: showFinal }); else showFinal(); return; }
  if (!S.flags['eraCrate' + S.era]) { S.flags['eraCrate' + S.era] = true; C.addCrate(S, 'gold'); persist(); }
  const unlocks = [...BUILDINGS, ...UNITS].filter((it) => it.era === S.era + 1);
  const m = openModal(`<div class="modal-mascot">${A.mascot()}</div>
    <h2 class="big-title">${esc(L(cur.won))}</h2>
    <p class="result-reward gems center-row">${ico('gem')} ${t('gems_won', { n: E.gemsForEra(S.era) })} · ${ico('medal')} ${medalsTxt(5)} · ${ico('crate')} 1 × ${esc(L(C.CRATE_BY_ID.gold.name))}</p>
    <p class="speech">${esc(L(next.intro))}</p>
    <div class="unlock-title">${t('era_unlocked')}</div>
    <div class="unlock-grid">${unlocks.map((it) => `<div class="unlock"><div class="unlock-art">${itemArt(it)}</div><span>${esc(L(it.name))}</span></div>`).join('')}</div>
    <button type="button" class="btn btn-gold big" data-action="era-next">${t('era_next', { era: esc(L(next.name)) })}</button>`, 'celebrate');
  confetti(m, 70);
}
async function eraNext(btn) {
  closeModal(btn);
  E.advanceEra(S);
  S.seenIntro = S.era;
  selected = null;
  viewBox = null;
  applyTheme();
  persist();
  setTab('map');
  updateHUD();
  if (interstitialAllowed(M.CONFIG.ads.interstitialMinGap)) await showInterstitial('new_chapter');
  openComic(S.era, { goal: ERAS[S.era].goal });
}

function prestigeRewardsHTML(level) {
  const r = E.prestigeRewards(level);
  const skins = r.skins.map((id) => C.SKIN_BY_ID[id]).filter(Boolean);
  return `<div class="prestige-box">
    <div class="prestige-head">${pBadge(level, 'big')}<b>${t('prestige_level', { n: level })}</b></div>
    <ul class="prestige-list">
      <li>${ico('boost')} ${t('pr_mult', { p: Math.round(E.PRESTIGE_BONUS * level * 100) })}</li>
      <li>${ico('gem')} ${t('pr_gems', { n: r.gems })}</li>
      <li>${ico('crate')} ${t('pr_crate', { c: esc(L(C.CRATE_BY_ID[r.crate].name)) })}</li>
      <li>${ico('star')} ${t('pr_star')}</li>
      ${skins.map((skin) => `<li class="pr-skin"><span class="pr-skin-art">${skinPreview(skin)}</span><span>${t('pr_skin', { s: esc(L(skin.name)) })}</span></li>`).join('')}
    </ul>
  </div>`;
}
function showFinal() {
  const st = S.stats;
  const m = openModal(`<div class="final-logo">${A.logo()}</div>
    <h2 class="big-title">${t('final_title')}</h2>
    <p class="speech">${t('final_text')}</p>
    <div class="stat-grid">
      <div><b>${duration(st.playTime)}</b><span>${t('stat_time')}</span></div>
      <div><b>${fmt(st.won)}</b><span>${t('stat_won')}</span></div>
      <div><b>${fmt(st.taps)}</b><span>${t('stat_taps')}</span></div>
    </div>
    ${prestigeRewardsHTML(S.prestige + 1)}
    <button type="button" class="btn btn-gold big" data-action="prestige-ask">${ico('star')} ${t('take_prestige', { n: S.prestige + 1 })}</button>
    <button type="button" class="btn btn-soft" data-action="close">${t('final_stay')}</button>`, 'celebrate');
  confetti(m, 90);
}
function askPrestige(btn) {
  if (!E.canPrestige(S)) return;
  if (btn && btn.closest('.modal')) closeModal(btn);
  const n = S.prestige + 1;
  openModal(`<div class="modal-head"><h2 class="h2">${t('take_prestige', { n })}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <p class="speech">${t('prestige_confirm')}</p>
    <div class="keep-box"><b>${t('prestige_keep_title')}</b><p>${t('prestige_keep')}</p></div>
    ${prestigeRewardsHTML(n)}
    <button type="button" class="btn btn-gold big" data-action="prestige">${ico('star')} ${t('prestige_go', { n })}</button>
    <button type="button" class="btn btn-soft" data-action="close">${t('cancel')}</button>`, 'prestige-modal');
}
function doPrestige(btn) {
  if (!E.canPrestige(S)) return;
  if (btn) closeModal(btn);
  S = E.prestigeReset(S);
  selected = null; viewBox = null; mapView = 'map';
  persist();
  applySkins();
  applyTheme();
  setTab('base');
  updateHUD();
  updateBadges();
  sfx.fanfare();
  M.happytime();
  social()?.submit(true).catch?.(() => {});
  const r = E.prestigeRewards(S.prestige);
  const skins = r.skins.map((id) => C.SKIN_BY_ID[id]).filter(Boolean);
  const m = openModal(`<div class="prestige-star-big">★${S.prestige > 1 ? `<small>${S.prestige}</small>` : ''}</div>
    <h2 class="big-title">${t('prestige_done', { n: S.prestige })}</h2>
    <p class="speech">${t('prestige_done_text', { p: Math.round(E.PRESTIGE_BONUS * S.prestige * 100) })}</p>
    ${skins.length ? `<div class="prestige-skins">${skins.map((skin) => `<div class="loot-card r-prestige small-card"><span class="loot-new">${t('new_skin')}</span><div class="loot-art">${skinPreview(skin)}</div>${rarityChip('prestige')}<h3>${esc(L(skin.name))}</h3></div>`).join('')}</div>` : ''}
    <p class="result-reward gems center-row">${ico('gem')} +${r.gems} · ${ico('crate')} 1 × ${esc(L(C.CRATE_BY_ID[r.crate].name))}</p>
    <button type="button" class="btn btn-gold big" data-action="close">${t('lets_go')}</button>`, 'celebrate', () => showEraIntro(0));
  confetti(m, 80);
}

function checkOffline({ secs, earned } = E.offlineGain(S)) {
  S.lastSeen = Date.now();
  if (secs < 60 || earned < 1) return;
  openModal(`<div class="modal-mascot">${A.mascot()}</div>
    <h2 class="big-title">${esc(say('welcome', 'welcome_back'))}</h2>
    <p class="speech">${esc(say('away', 'away_text', { t: duration(secs) }))}</p>
    <div class="big-money">${ico('coin')} ${money(earned)}</div>
    <button type="button" class="btn btn-gold big" data-action="collect" data-amount="${earned}">${t('collect')}</button>
    ${M.adsEnabled() && S.tut >= 5 ? `<button type="button" class="btn btn-ad big" data-action="ad-double" data-amount="${earned}">${ico('ad')} ${t('double_reward')} · ${money(earned * 2)}</button>` : ''}`, 'welcome');
}

function showSettings() {
  const st = S.stats;
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const canInstall = !standalone && !window.claude && window.top === window.self;
  openModal(`<div class="modal-head"><h2 class="h2">${t('settings')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <div class="set-row"><span>${ico(S.settings.sound ? 'sound' : 'mute')} ${t('sound')}</span><button type="button" class="toggle ${S.settings.sound ? 'on' : ''}" data-action="toggle" data-key="sound" aria-pressed="${S.settings.sound}">${S.settings.sound ? t('on') : t('off')}</button></div>
    <div class="set-row"><span>${ico('note')} ${t('music')}</span><button type="button" class="toggle ${S.settings.music ? 'on' : ''}" data-action="toggle" data-key="music" aria-pressed="${S.settings.music}">${S.settings.music ? t('on') : t('off')}</button></div>
    <div class="set-row"><span>${ico('vibrate')} ${t('vibration')}</span><button type="button" class="toggle ${S.settings.vibrate ? 'on' : ''}" data-action="toggle" data-key="vibrate" aria-pressed="${S.settings.vibrate}">${S.settings.vibrate ? t('on') : t('off')}</button></div>
    <div class="set-row"><span>${ico('globe')} ${t('language')}</span><div class="lang-row"><button type="button" class="chip ${getLang() === 'nb' ? 'on' : ''}" data-action="lang" data-lang="nb">Norsk</button><button type="button" class="chip ${getLang() === 'en' ? 'on' : ''}" data-action="lang" data-lang="en">English</button></div></div>
    <label class="field-label" for="rename">${t('village_name')}</label>
    <div class="rename-row"><input id="rename" class="text-input" maxlength="22" value="${esc(S.name)}"><button type="button" class="btn btn-soft" data-action="rename">${t('save_name')}</button></div>
    ${canInstall ? `<div class="install-box"><b>${ico('download')} ${t('install')}</b><p>${installEvt ? '' : ios ? t('install_ios') : t('install_other')}</p>${installEvt ? `<button type="button" class="btn btn-gold" data-action="install">${t('install_btn')}</button>` : ''}</div>` : ''}
    ${socialSettingsHTML()}
    <div class="stats-box"><b>${ico('shop')} ${t('store_section')}</b>
      <p class="small">${S.adFree ? '✓ ' + t('adfree_active') : M.isDemoAds() ? t('ads_demo_mode') : t('ads_live_mode', { p: M.CONFIG.ads.provider })}</p>
      ${M.paymentsEnabled() ? `<button type="button" class="link-btn" data-action="restore">${t('restore_purchases')}</button>` : ''}
      ${M.privacyOptionsAvailable() ? `<button type="button" class="link-btn" data-action="ad-choices">${t('ad_choices')}</button>` : ''}
      ${M.CONFIG.privacyUrl ? `<button type="button" class="link-btn" data-action="privacy">${t('privacy_policy')}</button>` : ''}
    </div>
    <div class="stats-box"><b>${t('stats')}</b>
      <div class="stat-list">
        <span>${t('stat_time')}</span><b>${duration(st.playTime)}</b>
        <span>${t('stat_taps')}</span><b>${fmt(st.taps)}</b>
        <span>${t('stat_won')}</span><b>${fmt(st.won)}</b>
        <span>${t('stat_lost')}</span><b>${fmt(st.lost)}</b>
        <span>${t('stat_units_lost')}</span><b>${fmt(st.unitsLost)}</b>
        <span>${t('stat_crates')}</span><b>${fmt(st.crates)}</b>
        ${st.wins ? `<span>${t('stat_wins')}</span><b>${fmt(st.wins)}</b>` : ''}
        <span>${t('stat_prestige')}</span><b>${S.prestige ? pBadge(S.prestige) : '–'}</b>
      </div></div>
    <div class="danger-zone" id="danger"><button type="button" class="btn btn-danger" data-action="reset">${t('reset')}</button></div>
    ${devOn ? `<div class="stats-box dev-box"><b>${ico('wrench')} ${t('dev_title')}</b><p class="small">${t('dev_note')}</p><div class="row2"><button type="button" class="btn btn-gold" data-action="dev-open">${t('dev_open')}</button><button type="button" class="btn btn-soft" data-action="dev" data-dev="off">${t('dev_turn_off')}</button></div></div>` : ''}
    <p class="credits">${t('credits')}</p>
    <button type="button" class="version-line" data-action="dev-tap">${t('version')} ${esc(BUILD)}${devOn ? ' · ' + t('dev_title') : ''}</button>`, 'settings');
}


// ---------------- BUTIKK, SKINS OG LOOTKASSER ----------------
const today = () => new Date().toISOString().slice(0, 10);
function gemAdsLeft() {
  if (S.ads.gemDay !== today()) { S.ads.gemDay = today(); S.ads.gemCount = 0; }
  return Math.max(0, AD_GEMS_PER_DAY - (S.ads.gemCount || 0));
}
const productPrice = (id) => esc(L(M.PRODUCT_BY_ID[id].price));
const adBtn = (action, disabled) => `<button type="button" class="btn btn-ad" data-action="${action}" ${disabled ? 'disabled' : ''}>${ico('ad')} ${t('watch')}</button>`;

function renderShop() {
  $('#scr-shop').innerHTML = `<div class="pad stack">
    <div class="screen-head"><div><div class="eyebrow">${t('shop_title')}</div><div class="big-num">${ico('gem')}${fmt(S.gems || 0)}</div></div>
      <div class="mode-switch" role="group">
        <button type="button" class="${shopView === 'store' ? 'on' : ''}" data-action="shopview" data-view="store">${t('shop_store')}</button>
        <button type="button" class="${shopView === 'mine' ? 'on' : ''}" data-action="shopview" data-view="mine">${t('shop_mine')}${C.cratesOwned(S) ? ` <span class="count-dot">${C.cratesOwned(S)}</span>` : ''}</button>
      </div></div>
    ${shopView === 'store' ? storeHTML() : mineHTML()}
  </div>`;
}

function storeHTML() {
  const now = Date.now();
  const freeLeft = (S.ads.freeCrateAt || 0) - now;
  const gemLeft = gemAdsLeft();
  return `
  ${M.adsEnabled() ? `<div class="section-title">${t('free_rewards')}</div>
  <div class="offer-list">
    <div class="offer"><div class="offer-art">${A.crateArt('wood')}</div><div class="offer-body"><b>${t('free_crate')}</b><span>${freeLeft > 0 ? t('ready_in', { t: duration(freeLeft / 1000) }) : t('free_crate_desc')}</span></div>${adBtn('ad-crate', freeLeft > 0)}</div>
    <div class="offer"><div class="offer-art gem-art">${ico('gem')}</div><div class="offer-body"><b>+${AD_GEMS} ${t('gems')}</b><span>${t('left_today', { n: gemLeft })}</span></div>${adBtn('ad-gems', gemLeft <= 0)}</div>
  </div>` : ''}
  <div class="section-title">${t('loot_crates')}</div>
  <div class="crate-list">${C.CRATES.map((c) => `<div class="crate-card crate-${c.id}">
    <div class="crate-card-art">${A.crateArt(c.id)}</div>
    <div class="crate-card-body"><b>${esc(L(c.name))}</b>
      <span>${c.items === 1 ? t('crate_items_1') : t('crate_items_n', { n: c.items })}${c.guarantee ? ' · ' + t('crate_guarantee', { r: esc(L(C.RARITY[c.guarantee].name)) }) : ''}</span>
      <button type="button" class="link-btn" data-action="odds" data-id="${c.id}">${ico('info')} ${t('see_odds')}</button></div>
    <button type="button" class="buy-btn gem-btn ${S.gems >= c.price ? '' : 'cant'}" data-action="crate" data-id="${c.id}"><span class="lbl">${t('buy')}</span><span class="price">${ico('gem')}${c.price}</span></button>
  </div>`).join('')}</div>
  ${C.cratesOwned(S) ? `<button type="button" class="btn btn-soft" data-action="shopview" data-view="mine">${ico('crate')} ${t('you_have_crates', { n: C.cratesOwned(S) })}</button>` : ''}
  <p class="pity-note">${ico('star')} ${t('pity', { n: Math.max(1, C.PITY - (S.crates.pity || 0)) })}</p>
  ${E.baseIncome(S) > 0 ? `<div class="section-title">${t('time_skips')}</div>
  <div class="offer-list">${TIME_SKIPS.map((k) => `<div class="offer"><div class="offer-art ffwd-art">${ico('ffwd')}</div>
    <div class="offer-body"><b>${t('skip_title', { h: k.hours })}</b><span>+${money(E.baseIncome(S) * k.hours * 3600)}</span></div>
    <button type="button" class="buy-btn gem-btn ${S.gems >= k.gems ? '' : 'cant'}" data-action="skip" data-id="${k.id}"><span class="lbl">${t('buy')}</span><span class="price">${ico('gem')}${k.gems}</span></button></div>`).join('')}</div>` : ''}
  ${M.paymentsEnabled() ? paidHTML() : ''}`;
}

function paidHTML() {
  const packs = M.PRODUCTS.filter((p) => p.id.startsWith('gems_'));
  return `
  <div class="section-title">${t('adfree_title')}</div>
  ${S.adFree ? `<div class="adfree-card owned">${ico('check')}<b>${t('adfree_owned')}</b></div>` : `<div class="adfree-card">
    <div class="adfree-ico">${ico('adfree')}</div>
    <div class="adfree-body"><b>${t('adfree_name')}</b><ul><li>${t('adfree_b1')}</li><li>${t('adfree_b2')}</li><li>${t('adfree_b3', { n: M.PRODUCT_BY_ID.adfree.gems })}</li></ul></div>
    <button type="button" class="btn btn-gold" data-action="iap" data-id="adfree">${productPrice('adfree')}</button>
  </div>`}
  ${S.purchases.includes('starter') ? '' : `<div class="starter-card"><span class="tag">${t('one_time')}</span>
    <div class="starter-art">${A.crateArt('cosmic')}</div>
    <div class="starter-body"><b>${t('starter_name')}</b><span>${t('starter_desc2')}</span></div>
    <button type="button" class="btn btn-gold" data-action="iap" data-id="starter">${productPrice('starter')}</button></div>`}
  <div class="section-title">${t('buy_gems')}</div>
  <div class="gem-grid">${packs.map((p) => `<button type="button" class="gem-pack" data-action="iap" data-id="${p.id}">
    ${p.tag ? `<span class="tag">${t('tag_' + p.tag)}</span>` : ''}<span class="gem-ico">${ico('gem')}</span><b>${fmt(p.gems)}</b><span class="gem-price">${productPrice(p.id)}</span></button>`).join('')}</div>
  <p class="demo-note">${ico('info')} ${t('demo_store_note')}</p>`;
}

function mineHTML() {
  const total = C.SKINS.length, own = C.ownedCount(S);
  const list = C.SKINS.filter((k) => k.cat === skinCat && (showAllSkins || S.skins.owned[k.id])).sort((a, b) => C.RARITY[a.rarity].rank - C.RARITY[b.rarity].rank);
  const crates = C.CRATES.filter((c) => C.crateCount(S, c.id) > 0);
  return `
  <div class="section-title">${t('my_crates')}</div>
  ${crates.length ? `<div class="crate-list">${crates.map((c) => `<div class="crate-card crate-${c.id} owned">
    <div class="crate-card-art">${A.crateArt(c.id)}<span class="count">×${C.crateCount(S, c.id)}</span></div>
    <div class="crate-card-body"><b>${esc(L(c.name))}</b><span>${c.items === 1 ? t('crate_items_1') : t('crate_items_n', { n: c.items })}${c.guarantee ? ' · ' + t('crate_guarantee', { r: esc(L(C.RARITY[c.guarantee].name)) }) : ''}</span>
      <button type="button" class="link-btn" data-action="odds" data-id="${c.id}">${ico('info')} ${t('see_odds')}</button></div>
    <button type="button" class="buy-btn" data-action="open-crate" data-id="${c.id}"><span class="lbl">${t('open')}</span><span class="price">×${C.crateCount(S, c.id)}</span></button>
  </div>`).join('')}</div>` : `<div class="empty-card">${A.crateArt('wood')}<p>${t('no_crates')}</p><button type="button" class="btn btn-gold" data-action="shopview" data-view="store">${t('to_store')}</button></div>`}
  <div class="section-title">${t('your_general')}</div>
  <div class="gen-pick mine" role="radiogroup" aria-label="${t('your_general')}">${C.GENERALS.map((g) => `<button type="button" class="gen-card ${g.id === S.general ? 'on' : ''}" role="radio" aria-checked="${g.id === S.general}" data-action="pick-general" data-id="${g.id}">
    <span class="gen-art">${A.mascotOf(g.id)}</span><b>${esc(L(g.name))}</b><span class="gen-style">${esc(L(g.style))}</span>${g.perk.ability ? `<span class="gen-desc">${t('ability')}: ${esc(L(C.ABILITIES[g.perk.ability].name))}</span>` : ''}${g.id === S.general ? `<span class="gen-on">${ico('check')} ${t('chosen')}</span>` : ''}</button>`).join('')}</div>
  <p class="gen-note">${E.genSwitchLeft(S) > 0 ? t('general_wait', { t: clock(E.genSwitchLeft(S)) }) : t('general_switch_note')}</p>
  <div class="section-title">${t('my_skins')}</div>
  <div class="progress"><div class="progress-fill" style="width:${(own / total) * 100}%"></div><span>${t('collection', { a: own, b: total })}</span></div>
  ${(() => { const d = C.dupeTotals(S); return d.n ? `<div class="dupe-card"><span>${ico('swap')} ${t('dupes_summary', { n: d.n })}</span><button type="button" class="btn btn-soft" data-action="sell-dupes">${ico('gem')} ${t('sell_all_dupes', { g: fmt(d.gems) })}</button></div>` : ''; })()}
  <div class="trade-card"><div class="trade-ico">${ico('swap')}</div><div class="trade-body"><b>${t('trade_title')}</b><span>${t('trade_sub', { n: C.TRADE_COST })}</span></div><button type="button" class="btn btn-gold" data-action="trade-open">${t('trade_open')}</button></div>
  <div class="chip-row" role="group">${C.CATEGORIES.map((c) => `<button type="button" class="chip ${c.id === skinCat ? 'on' : ''}" data-action="skincat" data-cat="${c.id}">${esc(L(c.name))} <small>${C.SKINS.filter((k) => k.cat === c.id && S.skins.owned[k.id]).length}</small></button>`).join('')}</div>
  <div class="skin-grid">${list.map((k) => {
    const owned = !!S.skins.owned[k.id];
    const on = S.skins.equipped[k.cat] === k.id;
    const n = C.copiesOf(S, k.id);
    return `<button type="button" class="skin-card r-${k.rarity} ${owned ? '' : 'locked'} ${on ? 'on' : ''}" data-action="${owned ? 'skin-open' : 'skin-locked'}" data-id="${k.id}">
      ${n > 1 ? `<span class="skin-copies">×${n}</span>` : ''}
      <span class="skin-art">${skinPreview(k)}</span>
      <span class="skin-name">${esc(L(k.name))}</span>
      ${rarityChip(k.rarity)}
      <span class="skin-state">${on ? ico('check') + t('equipped') : owned ? t('equip') : k.prestige ? ico('lock') + t('prestige_unlock', { n: k.prestige }) : ico('lock') + t('locked')}</span>
    </button>`;
  }).join('')}</div>
  <button type="button" class="btn btn-soft" data-action="toggle-allskins">${showAllSkins ? t('show_owned') : t('show_all_skins', { n: total - own })}</button>
  <p class="demo-note">${t('skins_cosmetic')}</p>`;
}

function showOdds(id) {
  const c = C.CRATE_BY_ID[id];
  openModal(`<div class="modal-head"><h2 class="h2">${t('odds_title', { c: esc(L(c.name)) })}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <div class="odds-art">${A.crateArt(c.id)}</div>
    <div class="odds-list">${C.RARITIES.filter((r) => (c.odds[r.id] || 0) > 0).map((r) => `<div class="odds-row r-${r.id}">${rarityChip(r.id)}<div class="odds-bar"><i style="width:${Math.max(1.5, c.odds[r.id])}%"></i></div><b>${String(c.odds[r.id]).replace('.', getLang() === 'nb' ? ',' : '.')} %</b></div>`).join('')}</div>
    ${c.guarantee ? `<p class="small center">${t('odds_guarantee', { r: esc(L(C.RARITY[c.guarantee].name)) })}</p>` : ''}
    <p class="small center">${t('odds_note')}</p>
    <p class="small center">${t('odds_pity', { n: C.PITY })}</p>`, 'odds-modal');
}

function buyTimeSkip(id) {
  const k = TIME_SKIPS.find((x) => x.id === id);
  if (!k) return;
  if (S.gems < k.gems) { sfx.nope(); toast(t('not_enough_gems')); return; }
  const amount = E.baseIncome(S) * k.hours * 3600;
  S.gems -= k.gems; S.money += amount; S.totalEarned += amount;
  sfx.coin();
  toast('+' + money(amount), 'gold');
  updateHUD(); persist(); renderShop();
}

// ----- kjøpe kasse til «Mine ting» -----
function gotCrateModal(crateId, n = 1) {
  const c = C.CRATE_BY_ID[crateId];
  sfx.crate();
  const m = openModal(`<div class="got-crate">${A.crateArt(c.id)}</div>
    <h2 class="big-title">${t('got_crate', { c: esc(L(c.name)) })}</h2>
    <p class="speech">${t('got_crate_text', { n: C.cratesOwned(S) })}</p>
    <div class="row2"><button type="button" class="btn btn-gold" data-got="open">${t('open_now')}</button><button type="button" class="btn btn-soft" data-got="later">${t('save_later')}</button></div>`, 'got-modal');
  m.querySelector('[data-got="open"]').addEventListener('click', (e) => { closeModal(e.target); openCrateFlow(crateId); });
  m.querySelector('[data-got="later"]').addEventListener('click', (e) => { closeModal(e.target); if (tab === 'shop') renderShop(); updateBadges(); });
}
function buyCrateFlow(crateId) {
  if (!C.buyCrate(S, crateId)) { sfx.nope(); toast(t('not_enough_gems')); return; }
  persist(); updateHUD(); updateBadges();
  if (tab === 'shop') renderShop();
  gotCrateModal(crateId);
}

// ----- åpne kasse -----
// Trykk for å åpne. Skinsene avsløres ett og ett (eller «Vis alle»). Etterpå kan man trykke på hvert skin,
// bla gjennom dem med pilene, ved å sveipe eller med piltastene, og ta dem i bruk med en gang.
function openCrateFlow(crateId, { free = false } = {}) {
  const c = C.CRATE_BY_ID[crateId];
  const items = C.openCrate(S, crateId, { free });
  if (!items) { sfx.nope(); toast(t('not_enough_gems')); return; }
  persist();
  updateHUD();
  lootFlow(items, { art: A.crateArt(c.id) });
}
// Viser skins man har fått: lukket kasse først (art), eller rett til avsløringen (closed: false, fra byttebua)
function lootFlow(items, { art = '', closed = true } = {}) {
  modalCount++;
  const ov = document.createElement('div');
  ov.className = 'crate-open';
  ov.innerHTML = `<div class="crate-stage"><div class="crate-rays"></div>${closed ? `<div class="crate-big">${art}</div><p class="crate-hint">${t('tap_to_open')}</p>` : ''}</div>`;
  $('#overlay-root').appendChild(ov);
  if (closed) sfx.crateShake();
  updateTutorial();
  const stage = ov.querySelector('.crate-stage');
  let idx = -1; // siste avslørte skin
  let cur = 0; // skinnet som vises når man blar
  let browsing = false;
  let busy = false;
  const catOf = (k) => C.CATEGORIES.find((x) => x.id === k.cat);
  const isOn = (k) => S.skins.equipped[k.cat] === k.id;
  const genOf = (k) => { const g = catOf(k).gen; return g && g !== S.general ? C.GENERAL_BY_ID[g] : null; };
  const cardHTML = (it) => `<div class="loot-card r-${it.rarity}">
      ${it.dup ? '' : `<span class="loot-new">${t('new_skin')}</span>`}
      ${isOn(it.skin) ? `<span class="loot-on">${ico('check')} ${t('equipped')}</span>` : ''}
      <div class="loot-art">${skinPreview(it.skin)}</div>
      ${rarityChip(it.rarity)}
      <h3>${esc(L(it.skin.name))}</h3>
      <p class="loot-cat">${esc(L(catOf(it.skin).name))}</p>
      ${it.dup ? `<p class="loot-dup">${it.sold ? `${ico('gem')} ${t('sold_label', { g: C.sellValue(it.skin) })}` : `${ico('swap')} ${t('dupe_stored', { n: C.copiesOf(S, it.skin.id) })}`}</p>` : ''}
    </div>`;
  const keys = (e) => {
    if (e.key === 'Escape') { close(); return; }
    if (browsing && e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); }
    if (browsing && e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); }
  };
  const close = () => { document.removeEventListener('keydown', keys); ov.remove(); modalCount = Math.max(0, modalCount - 1); updateHUD(); updateBadges(); if (tab === 'shop') renderShop(); updateTutorial(); };
  document.addEventListener('keydown', keys);
  // bla-visning: stort kort med piler, alle skinsene som små knapper under, og «Bruk»
  const show = (i, quiet = false) => {
    browsing = true;
    const n = items.length;
    cur = ((i % n) + n) % n;
    const it = items[cur];
    if (!quiet) sfx.swish();
    const g = genOf(it.skin);
    stage.innerHTML = `<div class="crate-rays r-${it.rarity}"></div>
      <div class="loot-browse">
        ${n > 1 ? `<button type="button" class="lb-nav prev" data-nav="-1" aria-label="${t('loot_prev')}">‹</button>` : ''}
        ${cardHTML(it)}
        ${n > 1 ? `<button type="button" class="lb-nav next" data-nav="1" aria-label="${t('loot_next')}">›</button>` : ''}
      </div>
      ${n > 1 ? `<div class="loot-summary">${items.map((x, k) => `<button type="button" class="loot-mini r-${x.rarity}${k === cur ? ' on' : ''}" data-pick="${k}" aria-label="${esc(L(x.skin.name))}" aria-pressed="${k === cur}">${skinPreview(x.skin)}${isOn(x.skin) ? `<span class="lm-on">${ico('check')}</span>` : ''}</button>`).join('')}</div>
      <p class="lb-hint">${cur + 1} / ${n} · ${t('loot_browse_hint')}</p>` : ''}
      <div class="loot-actions">
        <div class="row2">${isOn(it.skin) ? `<span class="lb-on">${ico('check')} ${t('equipped')}</span>` : `<button type="button" class="btn btn-gold" data-crate="equip">${t('equip')}</button>`}<button type="button" class="btn btn-soft" data-crate="done">${t('done')}</button></div>
        ${it.dup && !it.sold && C.dupesOf(S, it.skin.id) > 0 ? `<button type="button" class="link-btn lb-sell" data-crate="sell">${ico('gem')} ${t('sell_dupe_crate', { g: C.sellValue(it.skin) })}</button>` : ''}
        ${g ? `<p class="lb-note">${t('skin_for_gen', { g: esc(L(g.name)) })}</p>` : ''}
      </div>`;
  };
  const sellCur = () => {
    const it = items[cur];
    const g = it.dup && !it.sold && C.dupesOf(S, it.skin.id) > 0 ? C.sellSkin(S, it.skin.id, 1) : 0;
    if (!g) { sfx.nope(); return; }
    it.sold = true;
    persist(); sfx.coin(); updateHUD();
    toast(t('sold_toast', { n: 1, name: L(it.skin.name), g }), 'boost');
    show(cur, true);
  };
  const equipCur = () => {
    const it = items[cur];
    if (!C.equip(S, it.skin.id)) { sfx.nope(); return; }
    applySkins(); persist(); sfx.equip();
    if (S.settings.vibrate) buzz(15);
    const g = genOf(it.skin);
    toast(g ? t('skin_equipped_gen_toast', { name: L(it.skin.name), g: L(g.name) }) : t('skin_equipped_toast', { name: L(it.skin.name) }), 'boost');
    show(cur, true);
  };
  const reveal = (it) => {
    const rank = C.RARITY[it.rarity].rank;
    sfx.reveal(rank);
    if (S.settings.vibrate) buzz(rank >= 3 ? 60 : 20);
    if (idx === items.length - 1) show(idx, true); // det siste skinnet vises rett i bla-visningen
    else {
      stage.innerHTML = `<div class="crate-rays r-${it.rarity}"></div>${cardHTML(it)}
        <p class="crate-hint">${t('tap_next')} · ${idx + 1}/${items.length}</p>
        <button type="button" class="link-btn loot-skip" data-crate="all">${t('show_all')}</button>`;
    }
    if (rank >= 3) confetti(ov, 70);
  };
  // sveip til siden for å bla
  let sx = null, sy = 0;
  ov.addEventListener('pointerdown', (e) => { if (browsing && !e.target.closest('button')) { sx = e.clientX; sy = e.clientY; } });
  ov.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    sx = null;
    if (items.length > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) show(cur + (dx < 0 ? 1 : -1));
  });
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && b.dataset.nav) { show(cur + Number(b.dataset.nav)); return; }
    if (b && b.dataset.pick) { show(Number(b.dataset.pick)); return; }
    if (b && b.dataset.crate === 'equip') { equipCur(); return; }
    if (b && b.dataset.crate === 'sell') { sellCur(); return; }
    if (b && b.dataset.crate === 'done') { close(); return; }
    if (b && b.dataset.crate === 'all') { idx = items.length - 1; show(0); return; }
    if (browsing || busy || b) return;
    if (idx === -1) {
      busy = true;
      ov.classList.add('opening');
      sfx.crateOpen();
      setTimeout(() => { busy = false; idx = 0; reveal(items[0]); }, 650);
      return;
    }
    idx++;
    reveal(items[idx]);
  });
  if (!closed) { idx = 0; reveal(items[0]); }
}

// ----- et skin på lageret: ta i bruk, eller selg for edelstener (velg hvor mange) -----
let skinSheet = null; // { id, n }
function skinSheetHTML() {
  const k = C.SKIN_BY_ID[skinSheet.id];
  const own = !!S.skins.owned[k.id];
  const on = S.skins.equipped[k.cat] === k.id;
  const total = C.copiesOf(S, k.id), d = C.dupesOf(S, k.id), spare = C.spareCopies(S, k);
  const cat = C.CATEGORIES.find((x) => x.id === k.cat);
  const g = cat.gen && cat.gen !== S.general ? C.GENERAL_BY_ID[cat.gen] : null;
  const n = Math.max(1, Math.min(spare, skinSheet.n || 1));
  const val = C.sellValue(k);
  return `<div class="modal-head"><h2 class="h2">${esc(L(k.name))}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <div class="ss-top r-${k.rarity}"><div class="ss-art">${skinPreview(k)}</div>
      <div class="ss-info">${rarityChip(k.rarity)}<span class="ss-cat">${esc(L(cat.name))}</span>
        <b class="ss-have">${d === 1 ? t('skin_have_d1', { n: total }) : d ? t('skin_have_d', { n: total, d }) : t('skin_have', { n: total })}</b>
        ${val ? `<span class="ss-val">${ico('gem')} ${t('sell_each', { g: val })}</span>` : ''}</div></div>
    <div class="ss-equip">${!own ? '' : on ? `<span class="lb-on">${ico('check')} ${t('equipped')}</span>` : `<button type="button" class="btn btn-gold big" data-action="equip" data-id="${k.id}">${t('equip')}</button>`}
      ${g ? `<p class="small">${t('skin_for_gen', { g: esc(L(g.name)) })}</p>` : ''}</div>
    ${spare && val ? `<div class="ss-sell"><b>${t('sell_title')}</b>
      ${spare > 1 ? `<div class="ss-qty"><button type="button" class="qty-btn" data-action="sell-qty" data-d="-1" aria-label="−" ${n <= 1 ? 'disabled' : ''}>−</button><span class="qty-n">${n}</span><button type="button" class="qty-btn" data-action="sell-qty" data-d="1" aria-label="+" ${n >= spare ? 'disabled' : ''}>+</button>
        ${d && d < spare ? `<button type="button" class="chip ${n === d ? 'on' : ''}" data-action="sell-qty" data-set="${d}">${t('sell_dupes_only', { n: d })}</button>` : ''}<button type="button" class="chip ${n === spare ? 'on' : ''}" data-action="sell-qty" data-set="${spare}">${t('sell_all', { n: spare })}</button></div>` : ''}
      <button type="button" class="btn btn-gem big" data-action="sell-go">${t('sell_btn', { n, g: fmt(n * val) })} ${ico('gem')}</button>
      <p class="small">${spare < total ? t('sell_keep_note') : t('sell_last_note')}</p></div>` : `<p class="small ss-nosell">${k.prestige ? t('sell_prestige') : k.def ? t('sell_default') : on ? t('sell_equipped') : ''}</p>`}
    ${C.NEXT_RARITY[k.rarity] && spare ? `<button type="button" class="link-btn" data-action="trade-open" data-r="${k.rarity}">${ico('swap')} ${t('to_trade')}</button>` : ''}`;
}
function openSkinSheet(id) {
  if (!C.SKIN_BY_ID[id] || !S.skins.owned[id]) return;
  skinSheet = { id, n: 1 };
  sfx.click();
  openModal(skinSheetHTML(), 'skin-sheet', () => { skinSheet = null; });
}
function renderSkinSheet() {
  const md = $('.skin-sheet');
  if (!md || !skinSheet) return;
  if (!S.skins.owned[skinSheet.id]) { closeModal(md); return; }
  md.innerHTML = skinSheetHTML();
}
function sellQty(btn) {
  if (!skinSheet) return;
  const k = C.SKIN_BY_ID[skinSheet.id];
  const spare = C.spareCopies(S, k);
  skinSheet.n = btn.dataset.set ? Number(btn.dataset.set) : Math.max(1, Math.min(spare, (skinSheet.n || 1) + Number(btn.dataset.d)));
  sfx.click();
  renderSkinSheet();
}
function sellGo() {
  if (!skinSheet) return;
  const k = C.SKIN_BY_ID[skinSheet.id];
  const n = Math.max(1, Math.min(C.spareCopies(S, k), skinSheet.n || 1));
  const g = C.sellSkin(S, k.id, n);
  if (!g) { sfx.nope(); return; }
  persist(); sfx.coin(); if (S.settings.vibrate) buzz(15);
  updateHUD();
  toast(t('sold_toast', { n, name: L(k.name), g }), 'boost');
  skinSheet.n = 1;
  renderSkinSheet();
  if (tab === 'shop') { const sc = $('#scr-shop').scrollTop; renderShop(); $('#scr-shop').scrollTop = sc; }
}
function sellAllDupesFlow() {
  const d = C.dupeTotals(S);
  if (!d.n) return;
  openModal(`<div class="modal-head"><h2 class="h2">${ico('gem')} ${t('sell_all_dupes', { g: fmt(d.gems) })}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <p class="speech">${t('sell_all_confirm', { n: d.n, g: fmt(d.gems) })}</p>
    <div class="row2"><button type="button" class="btn btn-soft" data-action="close">${t('cancel')}</button><button type="button" class="btn btn-gem" data-action="sell-dupes-go">${t('confirm_sell')}</button></div>`, 'sell-confirm');
}

// ----- byttebua: bytt inn 5 skins av samme sjeldenhet mot ett sjeldnere -----
let trade = null; // { r: sjeldenheten du bytter inn, sel: Map(skin → antall eksemplarer), cat: ønsket kategori (null = alt) }
const tradeSelCount = () => (trade ? [...trade.sel.values()].reduce((a, n) => a + n, 0) : 0);
function tradeTiersHTML() {
  return `<div class="modal-head"><h2 class="h2">${ico('swap')} ${t('trade_title')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <p class="small">${t('trade_sub', { n: C.TRADE_COST })}</p>
    <div class="trade-tiers">${Object.keys(C.NEXT_RARITY).map((r) => {
      const n = C.tradableCopies(S, r);
      return `<button type="button" class="trade-tier" data-action="trade-tier" data-r="${r}" ${n < C.TRADE_COST ? 'disabled' : ''}>
        <span class="tt-row">${C.TRADE_COST} × ${rarityChip(r)} ${ico('swap')} 1 × ${rarityChip(C.NEXT_RARITY[r])}</span>
        <small>${t('trade_have', { n })}${n < C.TRADE_COST ? ' · ' + t('trade_need', { n: C.TRADE_COST - n }) : ''}</small></button>`;
    }).join('')}</div>
    <p class="small trade-note">${t('trade_note')}</p>`;
}
function tradePickHTML() {
  const { r, sel, cat } = trade;
  const next = C.NEXT_RARITY[r];
  const list = C.tradable(S, r);
  const cats = C.CATEGORIES.filter((x) => C.SKINS.some((k) => k.cat === x.id && k.rarity === next && !k.prestige));
  const count = tradeSelCount();
  const full = count === C.TRADE_COST;
  return `<div class="modal-head"><h2 class="h2">${ico('swap')} ${t('trade_title')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <div class="trade-head">${C.TRADE_COST} × ${rarityChip(r)} ${ico('swap')} 1 × ${rarityChip(next)}</div>
    <div class="trade-pick-head"><b>${t('trade_pick', { n: C.TRADE_COST })}</b><span class="trade-count ${full ? 'full' : ''}">${count}/${C.TRADE_COST}</span><button type="button" class="link-btn" data-action="trade-auto">${t('trade_auto')}</button>${count ? `<button type="button" class="link-btn" data-action="trade-clear">${t('trade_clear')}</button>` : ''}</div>
    <p class="small trade-tap-note">${t('trade_tap_note')}</p>
    <div class="trade-grid">${list.map((k) => {
      const have = C.spareCopies(S, k), pick = sel.get(k.id) || 0;
      return `<button type="button" class="trade-skin r-${k.rarity}${pick ? ' on' : ''}" data-action="trade-toggle" data-id="${k.id}" aria-pressed="${!!pick}">
      ${have > 1 ? `<span class="skin-copies">×${have}</span>` : ''}
      <span class="skin-art">${skinPreview(k)}</span><span class="skin-name">${esc(L(k.name))}</span><span class="ts-cat">${esc(L(C.CATEGORIES.find((x) => x.id === k.cat).name))}</span><span class="ts-tick${pick > 1 ? ' num' : ''}">${pick > 1 ? pick : ico('check')}</span></button>`;
    }).join('')}</div>
    <div class="trade-want"><b>${t('trade_want')}</b><div class="chip-row">
      <button type="button" class="chip ${!cat ? 'on' : ''}" data-action="trade-cat" data-cat="">${t('trade_any')} <small>${C.missingOf(S, next).length}</small></button>
      ${cats.map((x) => `<button type="button" class="chip ${cat === x.id ? 'on' : ''}" data-action="trade-cat" data-cat="${x.id}">${esc(L(x.name))} <small>${C.missingOf(S, next, x.id).length}</small></button>`).join('')}</div>
      <p class="small">${t('trade_missing_note')}</p></div>
    <div class="row2"><button type="button" class="btn btn-soft" data-action="trade-back">${t('trade_back')}</button><button type="button" class="btn btn-gold" data-action="trade-go" ${full ? '' : 'disabled'}>${t('trade_go')}</button></div>`;
}
function openTrade() {
  trade = null;
  openModal(tradeTiersHTML(), 'trade-modal', () => { trade = null; });
}
function renderTrade() {
  const md = $('.trade-modal');
  if (!md) return;
  const sc = md.scrollTop;
  md.innerHTML = trade ? tradePickHTML() : tradeTiersHTML();
  md.scrollTop = trade ? sc : 0;
}
function tradeAction(a, btn) {
  if (a === 'open') {
    $$('.skin-sheet').forEach((x) => closeModal(x));
    openTrade();
    if (btn.dataset.r && C.tradableCopies(S, btn.dataset.r) >= C.TRADE_COST) { trade = { r: btn.dataset.r, sel: new Map(), cat: null }; renderTrade(); }
    return;
  }
  if (a === 'tier') { trade = { r: btn.dataset.r, sel: new Map(), cat: null }; sfx.click(); renderTrade(); return; }
  if (!trade) return;
  if (a === 'back') { trade = null; sfx.click(); renderTrade(); return; }
  if (a === 'toggle') {
    // hvert trykk legger til ett eksemplar (duplikater først); når alle er valgt, nullstilles skinnet
    const id = btn.dataset.id;
    const have = C.spareCopies(S, C.SKIN_BY_ID[id]);
    const cur = trade.sel.get(id) || 0;
    if (cur < have && tradeSelCount() < C.TRADE_COST) trade.sel.set(id, cur + 1);
    else if (cur) trade.sel.delete(id);
    else { sfx.nope(); return; }
    sfx.click();
    renderTrade();
    return;
  }
  if (a === 'clear') { trade.sel = new Map(); sfx.click(); renderTrade(); return; }
  if (a === 'auto') {
    trade.sel = new Map();
    for (const id of C.autoPick(S, trade.r)) trade.sel.set(id, (trade.sel.get(id) || 0) + 1);
    sfx.swish();
    renderTrade();
    return;
  }
  if (a === 'cat') { trade.cat = btn.dataset.cat || null; sfx.click(); renderTrade(); return; }
  if (a === 'go') {
    const ids = [];
    for (const [id, n] of trade.sel) for (let i = 0; i < n; i++) ids.push(id);
    const res = C.tradeUp(S, ids, trade.cat);
    if (!res) { sfx.nope(); toast(t('trade_failed')); return; }
    persist();
    sfx.crateOpen();
    closeModal(btn);
    trade = null;
    lootFlow([res], { closed: false });
    updateHUD();
    if (tab === 'shop') renderShop();
  }
}

// ----- kjøp (demo eller ekte butikk) -----
function confirmPurchase(p) {
  return new Promise((resolve) => {
    let ok = false;
    const lines = [];
    if (p.adFree) lines.push(`<li>${ico('adfree')} ${t('adfree_name')}</li>`);
    if (p.gems) lines.push(`<li>${ico('gem')} ${fmt(p.gems)} ${t('gems')}</li>`);
    if (p.crate) lines.push(`<li>${ico('crate')} 1 × ${esc(L(C.CRATE_BY_ID[p.crate].name))}</li>`);
    const m = openModal(`<div class="modal-head"><h2 class="h2">${t('confirm_purchase')}</h2></div>
      <ul class="iap-lines">${lines.join('')}</ul>
      <p class="demo-warning">${ico('info')} ${t('demo_purchase_text')}</p>
      <div class="row2"><button type="button" class="btn btn-gold" data-iap="yes">${t('demo_buy', { p: esc(L(p.price)) })}</button><button type="button" class="btn btn-soft" data-iap="no">${t('cancel')}</button></div>`, 'iap-modal', () => resolve(ok));
    m.querySelector('[data-iap="yes"]').addEventListener('click', (e) => { ok = true; closeModal(e.target); });
    m.querySelector('[data-iap="no"]').addEventListener('click', (e) => closeModal(e.target));
  });
}
async function buyProduct(id) {
  const p = M.PRODUCT_BY_ID[id];
  if (!p) return;
  if (p.once && S.purchases.includes(id)) return;
  const ok = await M.purchase(id);
  if (!ok) return;
  if (p.gems) S.gems += p.gems;
  if (p.adFree) S.adFree = true;
  if (p.crate) { C.addCrate(S, p.crate); S.flags.starterCrate = true; }
  S.purchases.push(id);
  persist();
  sfx.fanfare();
  toast(t('purchase_done'), 'gold');
  updateHUD(); updateBadges();
  renderTab();
  if (p.crate) gotCrateModal(p.crate);
}

// ----- reklame -----
let adSoundWas = null;
function onAdStart() { adSoundWas = S ? S.settings.sound : null; setSound(false); muteMusic(true); M.gameplayStop(); }
function onAdEnd() { if (adSoundWas !== null) setSound(adSoundWas); adSoundWas = null; muteMusic(false); M.gameplayStart(); }
// Belønningsvideoer krever alltid en reklame, også for dem som har kjøpt reklamefri
// (reklamefri fjerner bare mellomreklamen).
async function watchAd(placement, reward) {
  unlockAudio();
  const res = await M.rewardedAd(placement);
  if (res === 'ok') {
    S.ads.watched = (S.ads.watched || 0) + 1;
    reward();
    persist();
    return true;
  }
  toast(res === 'skipped' ? t('ad_skipped') : t('ad_none'));
  return false;
}
// Mellomreklame – bare for dem som ikke har kjøpt reklamefri. Den kommer i naturlige pauser: etter kamper,
// når et kapittel er ferdig, og ved fanebytte når det har gått en stund siden forrige reklame.
// Aldri i opplæringen, de første minuttene eller mens et vindu er åpent.
function interstitialAllowed(minGapSec) {
  if (!S || S.adFree || !M.adsEnabled()) return false;
  if (S.tut < 5 || S.stats.playTime < 240 || modalCount > 0) return false;
  return Date.now() - (S.ads.lastInterstitial || 0) >= minGapSec * 1000;
}
async function showInterstitial(placement) {
  S.ads.lastInterstitial = Date.now();
  S.ads.battlesSince = 0;
  S.ads.interstitials = (S.ads.interstitials || 0) + 1;
  persist();
  try { await M.interstitialAd(placement); } catch { /* en reklame som feiler, skal aldri stoppe spillet */ }
}
async function maybeInterstitial() {
  if (!S || S.adFree || !M.adsEnabled()) return;
  S.ads.battlesSince = (S.ads.battlesSince || 0) + 1;
  if (S.ads.battlesSince < M.CONFIG.ads.interstitialEvery) return;
  if (!interstitialAllowed(M.CONFIG.ads.interstitialMinGap)) return;
  await showInterstitial('after_battle');
}
// Tidsstyrt: ved fanebytte etter interstitialTimer sekunder uten reklame (0 slår det av)
function maybeTimedInterstitial(placement) {
  const sec = Number(M.CONFIG.ads.interstitialTimer) || 0;
  if (sec <= 0 || !interstitialAllowed(Math.max(sec, M.CONFIG.ads.interstitialMinGap))) return;
  showInterstitial(placement);
}
const FAKE_ADS = [
  { art: () => A.buildingArt('burger'), title: 'Ohio Burger', text: { nb: 'Nå med ekstra mais! Prøv Columbus-menyen i dag.', en: 'Now with extra corn! Try the Columbus meal today.' }, color: '#ff8a3d' },
  { art: () => A.colaArt(), title: 'Buckeye Cola', text: { nb: 'Brusen generaler drikker. 100 % nøttefri!', en: 'The soda generals drink. 100% nut-free!' }, color: '#e5484d' },
  { art: () => A.buildingArt('tech'), title: 'OhioPhone 99', text: { nb: 'Tre kameraer. Null dekning i Ohio.', en: 'Three cameras. Zero signal in Ohio.' }, color: '#3559d6' },
  { art: () => A.buildingArt('mooncheese'), title: 'Måneost™', text: { nb: 'Hentet fersk fra månen. Pass deg for romvesener!', en: 'Fresh from the Moon. Watch out for aliens!' }, color: '#f0a91c' },
];
function demoAd(type) {
  return new Promise((resolve) => {
    modalCount++;
    onAdStart();
    const ad = FAKE_ADS[Math.floor(Math.random() * FAKE_ADS.length)];
    const secs = type === 'rewarded' ? 5 : 3;
    const ov = document.createElement('div');
    ov.className = 'ad-overlay';
    ov.innerHTML = `<div class="ad-top"><span class="ad-label">${t('ad_label')}</span><button type="button" class="ad-close" disabled>${secs}</button></div>
      <div class="ad-card" style="--ad:${ad.color}"><div class="ad-art">${ad.art()}</div><h3>${esc(ad.title)}</h3><p>${esc(L(ad.text))}</p></div>
      <p class="ad-foot">${t('ad_demo_note')}</p>
      <div class="ad-actions">${type === 'rewarded' ? `<button type="button" class="link-btn ad-skip">${t('ad_skip')}</button>` : ''}
      ${type === 'interstitial' && M.paymentsEnabled() ? `<button type="button" class="btn btn-soft ad-remove">${ico('adfree')} ${t('remove_ads')}</button>` : ''}</div>`;
    $('#overlay-root').appendChild(ov);
    const btn = $('.ad-close', ov);
    let left = secs;
    const iv = setInterval(() => {
      left--;
      if (left > 0) btn.textContent = left;
      else { clearInterval(iv); btn.disabled = false; btn.classList.add('ready'); btn.innerHTML = type === 'rewarded' ? t('ad_claim') : ico('close'); }
    }, 1000);
    const end = (v) => { clearInterval(iv); ov.remove(); modalCount = Math.max(0, modalCount - 1); onAdEnd(); resolve(v); };
    btn.addEventListener('click', () => end('ok'));
    $('.ad-skip', ov)?.addEventListener('click', () => end('skipped'));
    $('.ad-remove', ov)?.addEventListener('click', () => { end('ok'); shopView = 'store'; setTab('shop'); });
  });
}
function boostCardHTML() {
  if (!M.adsEnabled()) return '';
  const left = Math.ceil(((S.adBoostUntil || 0) - Date.now()) / 1000);
  if (left > 0) {
    return `<div class="item-card boost-card active"><div class="item-art boost-art">${ico('boost')}</div>
      <div class="item-body"><div class="item-name">${t('boost_active')}</div><div class="item-desc">${t('boost_left2', { t: duration(left) })}</div></div></div>`;
  }
  return `<div class="item-card boost-card"><div class="item-art boost-art">${ico('boost')}</div>
    <div class="item-body"><div class="item-name">${t('boost_title')}</div><div class="item-desc">${t('boost_desc')}</div></div>
    ${adBtn('ad-boost', false)}</div>`;
}

// ---------------- REISEN (hele spillet som et tre) ----------------
function wrapLabel(name, max = 15) {
  if (name.length <= max) return [name];
  const words = name.split(' ');
  let a = '';
  while (words.length && (a + ' ' + words[0]).trim().length <= max) a = (a + ' ' + words.shift()).trim();
  if (!a) a = words.shift();
  return [a, words.join(' ')];
}
// Snakkeboble ved siden av kapitlet: les stripa om igjen
const comicDot = (i, x, y) => `<g class="tree-comic" data-action="comic" data-i="${i}" role="button" tabindex="0" aria-label="${esc(L(COMIC_TXT.open))}"><circle cx="${x}" cy="${y}" r="24" fill="transparent"/><circle cx="${x}" cy="${y}" r="17" fill="#ffe48a" stroke="#2b2350" stroke-width="3"/>${ico('comic').replace('<svg ', `<svg x="${x - 10.5}" y="${y - 10}" width="21" height="21" `)}</g>`;
function treeHTML() {
  const total = REGIONS.length;
  const done = REGIONS.filter((r) => S.conquered[r.id]).length;
  const W = 360, X = 180, FR = 40, CH = 96;
  const rows = [];
  rows.push({ kind: 'top', h: 96 });
  for (let e = ERAS.length - 1; e >= 0; e--) {
    const rs = regionsOfEra(e).slice().reverse();
    rs.forEach((r, i) => rows.push({ kind: 'fruit', r, e, side: (rs.length - i) % 2 ? -1 : 1, h: FR }));
    rows.push({ kind: 'chapter', e, h: CH + 54 });
  }
  rows.push({ kind: 'root', h: 156 });
  let y = 0;
  for (const row of rows) { row.y = y + row.h / 2; y += row.h; }
  const H = y;
  const next = E.chosenTarget(S);
  const here = rows.find((r) => r.kind === 'fruit' && next && r.r.id === next.id) || rows.find((r) => r.kind === 'chapter' && r.e === S.era);
  const hereY = S.finished ? rows[0].y : here ? here.y : H - 60;
  let svg = '';
  // stamme: lys bakgrunn, mørkere der du har vært
  const trunk = (y0, y1, w, color) => `<path d="M${X} ${y1}C${X - 10} ${(y0 * 2 + y1) / 3} ${X + 10} ${(y0 + y1 * 2) / 3} ${X} ${y0}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  svg += trunk(rows[0].y, H - 70, 22, '#2b2350') + trunk(rows[0].y, H - 70, 15, '#d9cbb8');
  svg += trunk(hereY, H - 70, 15, '#9b6334');
  for (const row of rows) {
    if (row.kind === 'fruit') {
      const { r, e, side } = row;
      const fx = X + side * 46, fy = row.y;
      const own = S.conquered[r.id];
      const isNext = next && r.id === next.id;
      const future = e > S.era;
      const fill = own ? 'var(--own)' : future ? '#d8d2e6' : r.color;
      svg += `<path d="M${X} ${fy + 12}Q${X + side * 22} ${fy + 10} ${fx - side * 12} ${fy}" fill="none" stroke="#2b2350" stroke-width="7" stroke-linecap="round"/><path d="M${X} ${fy + 12}Q${X + side * 22} ${fy + 10} ${fx - side * 12} ${fy}" fill="none" stroke="${own || e <= S.era ? '#9b6334' : '#d9cbb8'}" stroke-width="3.6" stroke-linecap="round"/>`;
      svg += `<path d="M${fx - side * 2} ${fy - 13}q${side * 8} -8 ${side * 14} -2q${-side * 6} 6 ${-side * 14} 2z" fill="${future ? '#c9d6c0' : '#5fc94a'}" stroke="#2b2350" stroke-width="1.8"/>`;
      const go = e === S.era && !own ? `data-action="tree-go" data-id="${r.id}" class="tree-tap"` : '';
      svg += `<g ${go}>${isNext ? `<circle cx="${fx}" cy="${fy}" r="20" class="tree-ring"/>` : ''}<circle cx="${fx}" cy="${fy}" r="14" fill="${fill}" stroke="#2b2350" stroke-width="3"/>`;
      if (own) svg += `<path d="M${fx - 6} ${fy}l4 4 8-9" fill="none" stroke="#2b2350" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
      else if (future) svg += `<rect x="${fx - 5}" y="${fy - 1}" width="10" height="7" rx="1.5" fill="#8a82a6"/><path d="M${fx - 3} ${fy - 1}v-2.5a3 3 0 0 1 6 0v2.5" fill="none" stroke="#8a82a6" stroke-width="2"/>`;
      else if (isNext) svg += `<path d="M${fx - 5} ${fy - 5}l10 10M${fx + 5} ${fy - 5}l-10 10" stroke="#2b2350" stroke-width="2.6" stroke-linecap="round"/>`;
      const lines = wrapLabel(L(r.name));
      const lx = fx + side * 22, anchor = side < 0 ? 'end' : 'start';
      svg += `<text x="${lx}" y="${fy + (lines.length > 1 ? -2 : 4)}" text-anchor="${anchor}" class="tree-label ${future ? 'dim' : ''} ${isNext ? 'next' : ''}">${lines.map((l, i) => `<tspan x="${lx}" dy="${i ? 13 : 0}">${esc(l)}</tspan>`).join('')}</text></g>`;
      if (isNext) svg += `<g id="tree-here" transform="translate(${fx + side * -2} ${fy - 30})"><rect x="-34" y="-11" width="68" height="20" rx="10" fill="#ef4f5a" stroke="#2b2350" stroke-width="2.4"/><text y="4" text-anchor="middle" class="tree-here">${t('tree_here')}</text></g>`;
    } else if (row.kind === 'chapter') {
      const e = row.e, era = ERAS[e], cy = row.y;
      const pr = E.eraProgress(S, e);
      const state = pr.done === pr.total ? 'done' : e === S.era ? 'now' : e < S.era ? 'done' : 'locked';
      const art = e <= 4 ? A.hq(era.hq) : A.planet(e === 5 ? 'saturn' : 'mothership');
      const ny = cy - 26;
      svg += `<circle cx="${X}" cy="${ny}" r="34" fill="${state === 'locked' ? '#ece8f4' : '#fff'}" stroke="#2b2350" stroke-width="3.4"/>`;
      svg += art.replace('<svg ', `<svg x="${X - 27}" y="${ny - 27}" width="54" height="54" ${state === 'locked' ? 'opacity=".35" ' : ''}`);
      const title = L(era.title);
      const meta = state === 'done' ? '✓ ' + t('ch_done') : state === 'now' ? t('ch_now') + ` · ${pr.done}/${pr.total}` : `${t('ch_locked')} · ${pr.total} ${t('areas')}`;
      const pw = Math.min(330, Math.max(150, title.length * 10.8 + 34, meta.length * 6.6 + 30));
      const py = ny + 42;
      svg += `<rect x="${X - pw / 2}" y="${py}" width="${pw}" height="58" rx="14" fill="${state === 'locked' ? '#f4f1fa' : state === 'now' ? '#fff6cf' : '#fff'}" stroke="#2b2350" stroke-width="3"/>`;
      if (comicSeen(S, e)) svg += comicDot(e, X + 58, ny);
      svg += `<text x="${X}" y="${py + 16}" text-anchor="middle" class="tree-ch-eyebrow">${esc(t('chapter', { n: e + 1 }))}</text>`;
      svg += `<text x="${X}" y="${py + 35}" text-anchor="middle" class="tree-ch-title ${state === 'locked' ? 'dim' : ''}">${esc(title)}</text>`;
      svg += `<text x="${X}" y="${py + 50}" text-anchor="middle" class="tree-ch-meta">${esc(meta)}</text>`;
    } else if (row.kind === 'top') {
      const cy = row.y;
      svg += `<circle cx="${X}" cy="${cy}" r="30" fill="${S.finished ? 'var(--own)' : '#fff6cf'}" stroke="#2b2350" stroke-width="3.4"/>`;
      svg += `<path d="M${X - 18} ${cy + 8}l4-20 9 9 5-14 5 14 9-9 4 20z" fill="#ffd23f" stroke="#2b2350" stroke-width="2.6" stroke-linejoin="round"/>`;
      if (comicSeen(S, 7)) svg += comicDot(7, X + 54, cy);
      svg += `<text x="${X}" y="${cy + 50}" text-anchor="middle" class="tree-ch-title">${esc(t('tree_end'))}</text>`;
    } else if (row.kind === 'root') {
      const cy = row.y - 2;
      svg += `<path d="M${X} ${cy - 10}q-30 20-62 26M${X} ${cy - 10}q30 20 62 26M${X} ${cy - 10}q-8 26-24 40M${X} ${cy - 10}q10 26 26 40" fill="none" stroke="#2b2350" stroke-width="7" stroke-linecap="round"/><path d="M${X} ${cy - 10}q-30 20-62 26M${X} ${cy - 10}q30 20 62 26M${X} ${cy - 10}q-8 26-24 40M${X} ${cy - 10}q10 26 26 40" fill="none" stroke="#9b6334" stroke-width="3.4" stroke-linecap="round"/>`;
      svg += `<ellipse cx="${X}" cy="${cy + 10}" rx="120" ry="20" fill="var(--ground, #6cc551)" opacity=".55"/>`;
      svg += A.hq(0).replace('<svg ', `<svg x="${X - 32}" y="${cy - 64}" width="64" height="56" `);
      if (comicSeen(S, 8)) svg += comicDot(8, X + 62, cy - 34);
      svg += `<text x="${X}" y="${cy + 46}" text-anchor="middle" class="tree-ch-meta">${esc(t('tree_start', { name: S.name }))}</text>`;
    }
  }
  return `<div class="card tree-summary">
      <div class="eyebrow">${t('tree_title')}</div>
      <div class="tree-big">${t('tree_counts', { c: ERAS.length, r: total })}</div>
      <div class="progress"><div class="progress-fill" style="width:${(done / total) * 100}%"></div><span>${t('tree_progress', { p: Math.round((done / total) * 100) })} · ${done}/${total}</span></div>
      <p class="small">${t('tree_where', { ch: S.era + 1, n: ERAS.length })} ${L(COMIC_TXT.hint)}</p>
    </div>
    <div class="tree-wrap"><svg class="tree" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('tree_title'))}">${svg}</svg></div>`;
}
function renderTree() {
  const pr = E.eraProgress(S);
  $('#scr-map').innerHTML = `<div class="pad stack"><div class="screen-head compact"><div><div class="eyebrow">${t('chapter', { n: S.era + 1 })} · ${t('conquered_of', { a: pr.done, b: pr.total })}</div><h2 class="h2">${t('map_view_tree')}</h2></div>${mapToggle()}</div>
    ${treeHTML()}</div>`;
}
function scrollTreeToHere() {
  requestAnimationFrame(() => {
    const scr = $('#scr-map'), here = $('#tree-here') || $('.tree-ring');
    if (!scr || !here) return;
    const a = here.getBoundingClientRect(), b = scr.getBoundingClientRect();
    scr.scrollTop += a.top - b.top - scr.clientHeight / 2;
  });
}


// ---------------- TOPPLISTE OG VENNER ----------------
const fbLogo = '<svg viewBox="0 0 24 24" class="brand" aria-hidden="true"><path fill="#fff" d="M13.5 22v-8.2h2.8l.4-3.3h-3.2V8.4c0-.9.3-1.6 1.6-1.6h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.3h2.8V22z"/></svg>';
const appleLogo = '<svg viewBox="0 0 24 24" class="brand" aria-hidden="true"><path fill="#fff" d="M16.4 12.7c0-2.5 2.1-3.7 2.2-3.8-1.2-1.7-3-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.2zM13.9 5.3c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z"/></svg>';
const providerBadge = (p) => (p === 'facebook' ? `<span class="pbadge fb">${fbLogo}</span>` : p === 'apple' ? `<span class="pbadge apple">${appleLogo}</span>` : '');
const providerName = (p) => (p === 'facebook' ? 'Facebook' : p === 'apple' ? 'Apple' : t('guest'));

function renderTop() {
  const so = social();
  const st = so ? so.state() : { ready: false, demo: true, signedIn: false, provider: 'guest', code: '' };
  $('#scr-top').innerHTML = `<div class="pad stack">
    <div class="screen-head"><div><div class="eyebrow">${t('top_eyebrow')}</div><h2 class="h2">${t('top_title')}</h2></div>
      <div class="mode-switch" role="group">
        <button type="button" class="${topView === 'friends' ? 'on' : ''}" data-action="topview" data-view="friends">${t('top_friends')}</button>
        <button type="button" class="${topView === 'global' ? 'on' : ''}" data-action="topview" data-view="global">${t('top_global')}</button>
      </div></div>
    ${trophyCardHTML()}
    <div class="card profile-card">
      <div class="profile-row"><div class="avatar">${miniGeneral()}</div>
        <div class="profile-info"><b>${A.flagSvg('row-flag')}${esc(S.name)}${pBadge(S.prestige)}</b><span>${st.signedIn ? t('signed_in_with', { p: providerName(st.provider) }) : t('playing_as_guest')}</span></div>
        ${providerBadge(st.provider)}</div>
      ${st.signedIn ? '' : `<div class="login-buttons">${LOGIN_PROVIDERS.map((p) => `<button type="button" class="btn-login ${p === 'facebook' ? 'fb' : 'apple'}" data-action="login" data-p="${p}">${p === 'facebook' ? fbLogo : appleLogo}<span>${p === 'facebook' ? t('login_facebook') : t('login_apple')}</span></button>`).join('')}
        <p class="small muted">${t('login_why')}</p></div>`}
      <div class="friend-code"><span>${t('your_code')}</span><b id="my-code">${st.code ? formatCode(st.code) : '…'}</b>
        <button type="button" class="btn btn-soft" data-action="copy-code" ${st.code ? '' : 'disabled'}>${t('copy')}</button></div>
    </div>
    ${topView === 'friends' ? `<div class="add-friend"><label class="field-label" for="friend-code">${t('add_friend_label')}</label>
      <div class="rename-row"><input id="friend-code" class="text-input" maxlength="12" placeholder="OHIO-ABC123" autocomplete="off" autocapitalize="characters">
      <button type="button" class="btn btn-gold" data-action="add-friend">${t('add_friend')}</button></div></div>` : ''}
    <div class="board" id="board"><p class="muted center">${t('loading')}</p></div>
    ${st.demo ? `<p class="demo-note">${ico('info')} ${t('social_demo_note')}</p>` : ''}
    ${st.error && !st.demo ? `<p class="demo-note">${ico('info')} ${t('social_error')}</p>` : ''}
  </div>`;
  loadBoard();
}
async function loadBoard() {
  const so = social();
  const el = $('#board');
  if (!so || !el) return;
  const kind = topView;
  let rows = boardCache.kind === kind && Date.now() - boardCache.at < 20000 ? boardCache.rows : null;
  if (!rows) {
    try { rows = await so.board(kind); boardCache = { kind, rows, at: Date.now() }; } catch (e) { rows = []; console.warn(e); }
  }
  if (tab !== 'top' || topView !== kind || !$('#board')) return;
  const onlyMe = rows.length <= 1;
  $('#board').innerHTML = `${rows.map((r) => `<div class="board-row ${r.me ? 'me' : ''} ${r.place && r.place <= 3 ? 'p' + r.place : ''}">
      <span class="place">${r.place ?? '–'}</span>
      <span class="row-flag-wrap">${rowFlag(r.flag)}</span>
      <span class="who"><b><span class="nm">${esc(r.name || '?')}</span>${pBadge(r.prestige)}${r.me ? ` <em>(${t('you_lower')})</em>` : ''}</b>
        <small>${t('chapter', { n: (r.era || 0) + 1 })}${r.demo ? ` · ${t('example')}` : ''}</small></span>
      ${providerBadge(r.provider)}
      <span class="score">${ico('flag')}${fmt(r.score)}</span>
      ${kind === 'friends' && !r.me ? `<button type="button" class="icon-btn small-x" data-action="remove-friend" data-id="${esc(r.id)}" aria-label="${t('remove_friend')}">${ico('close')}</button>` : ''}
    </div>`).join('')}
    ${kind === 'friends' && onlyMe ? `<div class="empty-card">${miniGeneral()}<p>${t('no_friends')}</p></div>` : ''}
    <p class="small muted center">${t('score_explain')}</p>`;
}
async function doLogin(p) {
  const so = social();
  if (!so) return;
  unlockAudio();
  if (so.demo) {
    const m = openModal(`<div class="modal-head"><h2 class="h2">${p === 'facebook' ? t('login_facebook') : t('login_apple')}</h2></div>
      <p class="speech">${t('demo_login_text', { p: providerName(p) })}</p>
      <div class="row2"><button type="button" class="btn btn-gold" data-dl="yes">${t('demo_login_try')}</button><button type="button" class="btn btn-soft" data-dl="no">${t('cancel')}</button></div>`, 'login-modal');
    m.querySelector('[data-dl="yes"]').addEventListener('click', async (e) => { closeModal(e.target); await so.login(p); persist(); toast(t('login_done', { p: providerName(p) }), 'gold'); renderTop(); });
    m.querySelector('[data-dl="no"]').addEventListener('click', (e) => closeModal(e.target));
    return;
  }
  const res = await so.login(p);
  if (res.ok) { if (!res.redirect) { toast(t('login_done', { p: providerName(p) }), 'gold'); sfx.fanfare(); } }
  else if (res.error !== 'auth/popup-closed-by-user' && res.error !== 'auth/cancelled-popup-request') toast(t('login_failed'));
  boardCache = { kind: '', rows: null, at: 0 };
  persist();
  renderTop();
}
async function doLogout(btn) {
  if (btn && btn.closest('.modal')) closeModal(btn);
  await social()?.logout();
  persist();
  toast(t('logged_out'));
  if (tab === 'top') renderTop();
}
async function doDeleteOnline(btn) {
  if (btn && btn.closest('.modal')) closeModal(btn);
  const res = await social()?.deleteAccount();
  persist();
  toast(res && res.ok ? t('online_deleted') : t('login_failed'));
  if (tab === 'top') renderTop();
}
function copyCode() {
  const code = $('#my-code')?.textContent || '';
  if (!code || code === '…') return;
  const done = () => toast(t('copied', { c: code }), 'gold');
  try {
    navigator.clipboard.writeText(code).then(done, () => { selectText($('#my-code')); toast(code); });
  } catch { selectText($('#my-code')); toast(code); }
}
function selectText(el) {
  if (!el) return;
  try { const r = document.createRange(); r.selectNodeContents(el); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } catch { /* */ }
}
async function addFriendFlow() {
  const input = $('#friend-code');
  const res = await social()?.addFriend(input ? input.value : '');
  if (!res) return;
  if (res.ok) {
    sfx.recruit();
    toast(t('friend_added', { n: res.friend ? res.friend.name : '' }), 'gold');
    persist();
    boardCache = { kind: '', rows: null, at: 0 };
    renderTop();
  } else {
    sfx.nope();
    toast(t('friend_err_' + (['bad_code', 'self', 'already', 'not_found'].includes(res.error) ? res.error : 'other')));
  }
}
async function removeFriendFlow(id) {
  await social()?.removeFriend(id);
  persist();
  boardCache = { kind: '', rows: null, at: 0 };
  renderTop();
}
function socialSettingsHTML() {
  const so = social();
  if (!so) return '';
  const st = so.state();
  return `<div class="stats-box"><b>${ico('trophy')} ${t('online_section')}</b>
    <p class="small">${st.signedIn ? t('signed_in_with', { p: providerName(st.provider) }) : t('playing_as_guest')}${st.code ? ` · ${t('your_code')} ${formatCode(st.code)}` : ''}</p>
    ${st.signedIn ? `<div class="row2"><button type="button" class="btn btn-soft" data-action="logout">${t('logout')}</button><button type="button" class="btn btn-danger" data-action="delete-online">${t('delete_online')}</button></div>` : `<button type="button" class="link-btn" data-action="tab" data-tab="top">${t('login_from_top')}</button>`}
  </div>`;
}

// ---------------- utviklermodus ----------------
// Snarveier for å gå rundt i spillet og lete etter feil. Lagringen merkes (flags.dev), så den holdes unna det
// globale leaderboardet.
const DEV_SOUNDS = [
  ['Skudd', [...UNITS.map((u) => 'gun:' + u.id), 'gun:foe']],
  ['Kamp', ['hit', 'pew', 'boom', 'alarm', 'shield', 'shieldUp', 'laser', 'nuts', 'bribe', 'star:1', 'star:3', 'march', 'victory', 'defeat', 'fanfare']],
  ['Kjæledyr', [...PT.PETS.map((p) => 'pet:' + p.id), 'munch', 'petUp']],
  ['Maiskanonen', ['corn', 'gold', 'pea', 'hit', 'pop', 'kill', 'breach', 'wave', 'boss', 'clear', 'card', 'bolt', 'mower', 'alarm', 'lose'].map((k) => 'raid:' + k)],
  ['Vrier', ['crack', 'klang', 'monkey', 'stone', 'meteor'].map((k) => 'tw:' + k)],
  ['Musikk (trykk igjen for å stoppe)', SONG_IDS.map((id) => 'song:' + id)],
  ['Sjefene', [...Object.values(BOSSES).map((b) => 'roar:' + b.id), 'toss', 'whistle', 'launch']],
  ['Kasser', ['crateShake', 'crateOpen', 'reveal:0', 'reveal:1', 'reveal:2', 'reveal:3', 'reveal:4', 'equip', 'swish', 'crate']],
  ['Basen', ['tap', 'crit', 'crit:mega', 'comboUp:2', 'talk:drip', 'talk:buckeye', 'talk:zorgon', 'citizen:goose', 'citizen:robot', 'citizen:alien', 'citizen:kid', 'citizen:granny', 'citizen:farmer', 'citizen:chef', 'citizen:soldier', 'citizen:mayor', 'citizen:scientist', 'event', 'good', 'bad', 'daily', 'drop', 'powerup', 'expire', 'bubble:1', 'build', 'rankUp', 'paper', 'buyTick:1', 'buyTick:20', 'goalReady', 'goalClaim', 'trophy']],
  ['Påfunn', ['ufo', 'zap', 'crash', 'thief', 'ouch', 'honk', 'fire', 'splash', 'psss', 'raspberry', 'thud', 'moleUp', 'bonk', 'catch', 'win', 'lose'].map((k) => 'hap:' + k)],
  ['Grensesnitt', ['click', 'tab', 'pop', 'whoosh', 'page', 'buy', 'recruit', 'coin', 'nope', 'milestone', 'warn']],
];
const soundLabel = (k) => { const [a, b] = k.split(':'); return a === 'gun' ? (b === 'foe' ? 'Fiende' : L(UNIT_BY_ID[b].name)) : b ? `${a} ${b}` : a; };
function playSound(k) {
  const [a, b] = k.split(':');
  unlockAudio();
  if (a === 'song') { devSong = devSong === b ? '' : b; music(); return; }
  if (!sfx[a]) return;
  sfx[a](b === undefined ? undefined : b === 'mega' ? true : /^\d+$/.test(b) ? Number(b) : b);
}
function devInfoHTML() {
  const ev = S.ev && S.ev.cur ? 'venter' : S.ev && S.ev.next ? Math.max(0, Math.round((S.ev.next - Date.now()) / 1000)) + ' s' : '–';
  const dl = D.dailyStatus(S);
  return `<span>Kapittel <b>${S.era + 1}</b></span><span>Opplæring <b>${S.tut}</b></span><span>Spilt <b>${duration(S.stats.playTime)}</b></span>
    <span>Penger <b>${money(S.money)}</b></span><span>Inntekt <b>${money(E.incomePerSec(S))}/s</b></span><span>Styrke <b>${fmt(E.armyPower(S))}</b></span>
    <span>Edelstener <b>${fmt(S.gems)}</b></span><span>Medaljer <b>${S.medals || 0}</b></span><span>Prestisje <b>${S.prestige || 0}</b></span>
    <span>Hendelse <b>${ev}</b></span><span>Daglig <b>${dl.claimed ? 'hentet' : 'dag ' + (dl.idx + 1)}</b></span><span>Lyd <b>${audioState()}</b></span>
    <span>FPS <b>${Math.round(fpsAvg)}</b></span><span>Valgt fiende <b>${esc(E.chosenTarget(S) ? L(E.chosenTarget(S).name) : '–')}</b></span>`;
}
function devPanelHTML() {
  const sec = (title, body) => `<div class="dev-sec"><b>${title}</b><div class="dev-grid">${body}</div></div>`;
  const btn = (id, label, extra = '') => `<button type="button" class="dev-btn" data-action="dev" data-dev="${id}"${extra}>${label}</button>`;
  return `<div class="modal-head"><h2 class="h2">${ico('wrench')} ${t('dev_title')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <div class="dev-info" id="dev-info">${devInfoHTML()}</div>
    ${sec('Ressurser', btn('money1h', '+1 time inntekt') + btn('money1d', '+1 døgn inntekt') + btn('gems', '+1000 edelstener') + btn('medals', '+10 medaljer') + btn('crates', '+3 av hver kasse') + btn('pus', 'Alle powerups ×3') + btn('skins', 'Alle skins') + btn('tapmax', 'Maks trykk-kraft'))}
    ${sec('Hær og kamp', btn('army10', '+10 beste enhet') + btn('army100', '+100 beste enhet') + btn('armywin', 'Nok hær til 100 %') + btn('armyweak', 'Nesten ingen hær') + btn('conquer', 'Ta valgt fiende nå') + btn('bossfight', 'Kjemp mot sjefen'))}
    ${sec('Tegneserien', STRIPS.map((x, i) => btn('comic', x.title ? L(x.title) : 'Kapittel ' + (i + 1), ` data-i="${i}"`)).join(''))}
    ${sec('Kjæledyr', btn('pets', 'Nytt dyr', ' data-p="new"') + btn('pets', 'Alle 12', ' data-p="all"') + btn('pets', 'Alle nivå 4', ' data-p="4"') + btn('pets', 'Alle nivå 10', ' data-p="10"') + btn('pets', '+50 godbiter', ' data-p="treats"') + btn('pets', 'Klapp igjen', ' data-p="pat"') + btn('pets', 'Fjern alle', ' data-p="none"'))}
    ${sec('Michigan angriper', btn('raid', 'Alarm', ' data-r="alarm"') + btn('raid', 'Angrep', ' data-r="go"') + btn('raid', 'Øvelse', ' data-r="practice"') + btn('raid', 'Bølge 5 (sjef)', ' data-r="5"') + btn('raid', 'Bølge 10 med kort', ' data-r="10"') + btn('raid', 'Robot spiller', ' data-r="bot"'))}
    ${sec('Kamp med vri', TWISTS.map((x) => btn('twist', esc(L(x.name)), ` data-w="${x.id}"`)).join(''))}
    ${sec('Kapittel', ERAS.map((e, i) => btn('era', `${i + 1}. ${esc(L(e.name))}`, ` data-n="${i}"`)).join('') + btn('winall1', 'Ta alle unntatt én') + btn('finishera', 'Fullfør kapittelet') + btn('prestige', 'Klar for prestisje') + btn('prestigeplus', 'Prestisje +1'))}
    ${sec('Basen', `<select id="dev-ev" class="dev-select" aria-label="Hendelse">${EV.EVENTS.map((x) => `<option value="${x.id}">${esc(L(x.title))}</option>`).join('')}</select>` + btn('event', 'Start hendelsen') + btn('eventrnd', 'Tilfeldig hendelse') + btn('daily', 'Daglig bonus igjen') + btn('daily7', 'Dag 7 i dag') + btn('crate', 'Forsyningskasse') + btn('quip', 'Generalen sier noe') + btn('combo', 'Kombo ×3') + btn('crit', 'Neste trykk: kritisk') + btn('mega', 'Neste trykk: mega') + btn('away1', 'Borte i 1 time') + btn('away8', 'Borte i 8 timer') + btn('goalsdone', 'Oppdragene er klare') + btn('trophies', 'Alle trofeer'))}
    ${sec('Påfunn i byen', HAPPENINGS.map((x) => btn('happen', esc(L(x.name)), ` data-h="${x.id}"`)).join(''))}
    ${sec('Døgn og vær', [['day', 'Dag'], ['dusk', 'Solnedgang'], ['night', 'Natt'], ['rain', 'Regn'], ['snow', 'Snø'], ['bow', 'Regnbue'], ['dry', 'Opphold']].map(([k, n]) => btn('sky', n, ` data-k="${k}"`)).join(''))}
    ${sec('Generaler', C.GENERALS.map((g) => btn('gen', esc(L(g.name)), ` data-g="${g.id}"`)).join(''))}
    ${sec('Reklame', btn('adinter', 'Vis mellomreklame') + btn('adreward', 'Vis belønningsreklame') + btn('adfree', S.adFree ? 'Reklamefri: på' : 'Reklamefri: av') + btn('adreset', 'Nullstill reklametidtakere'))}
    <div class="dev-sec"><b>Lyd</b><div class="dev-audio"><span>Status: <b id="dev-astate">${audioState()}</b></span><span class="dev-meter"><i id="dev-level"></i></span>${btn('unlock', 'Lås opp lyd')}</div>
      ${DEV_SOUNDS.map(([g, list]) => `<div class="dev-sub">${g}</div><div class="dev-grid snd">${list.map((k) => `<button type="button" class="dev-btn" data-action="dev" data-dev="snd" data-snd="${k}">${esc(soundLabel(k))}</button>`).join('')}</div>`).join('')}</div>
    ${sec('Visning', btn('lang', getLang() === 'nb' ? 'English' : 'Norsk') + btn('allskins', showAllSkins ? 'Alle skins i butikken: på' : 'Alle skins i butikken: av') + btn('hud', devHud ? 'Info-overlay: på' : 'Info-overlay: av'))}
    ${sec('Lagring', btn('export', 'Kopier lagringen') + btn('import', 'Lim inn en lagring') + btn('tut', 'Opplæringen på nytt') + btn('reset', 'Nytt spill'))}
    <div class="dev-save-box" id="dev-save-box" hidden><textarea id="dev-save" class="dev-save" spellcheck="false"></textarea>${btn('importgo', 'Last inn lagringen')}</div>
    <p class="small dev-foot">${t('dev_note')} ${t('version')} ${esc(BUILD)}</p>`;
}
function openDevPanel() {
  if (!devOn) return;
  $$('.dev-modal').forEach((x) => closeModal(x));
  openModal(devPanelHTML(), 'dev-modal', () => { devSong = ''; music(); });
}
function refreshDevPanel() {
  const md = $('.dev-modal');
  if (!md) return;
  const sc = md.scrollTop;
  const ev = $('#dev-ev', md)?.value;
  md.innerHTML = devPanelHTML();
  if (ev && $('#dev-ev', md)) $('#dev-ev', md).value = ev;
  md.scrollTop = sc;
}
function updateDevLive() {
  const info = $('#dev-info');
  if (info) info.innerHTML = devInfoHTML();
  const lv = $('#dev-level');
  if (lv) lv.style.width = Math.min(100, audioLevel() * 300) + '%';
  const as = $('#dev-astate');
  if (as) as.textContent = audioState();
  const hud = $('#dev-hud');
  if (hud) hud.textContent = `FPS ${Math.round(fpsAvg)} · ${money(S.money)} · +${money(E.incomePerSec(S))}/s · ⚔ ${fmt(E.armyPower(S))} · kap ${S.era + 1} · tut ${S.tut} · ${tab}`;
}
function devChrome() {
  $('#dev-fab')?.remove();
  $('#dev-hud')?.remove();
  if (!devOn || !S) return;
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.id = 'dev-fab';
  fab.className = 'dev-fab';
  fab.dataset.action = 'dev-open';
  fab.setAttribute('aria-label', t('dev_title'));
  fab.innerHTML = ico('wrench');
  $('#app').appendChild(fab);
  if (devHud) { const h = document.createElement('div'); h.id = 'dev-hud'; h.className = 'dev-hud'; $('#app').appendChild(h); }
}
function devTap() {
  if (!DEV_OK) return;
  const now = Date.now();
  devTaps = now - devTapAt < 1500 ? devTaps + 1 : 1;
  devTapAt = now;
  if (devOn) return;
  if (devTaps >= 7) {
    devOn = true;
    devTaps = 0;
    lsSet(DEV_KEY, '1');
    sfx.milestone();
    toast(t('dev_on'), 'gold');
    devChrome();
    closeModal($('.modal.settings'));
    showSettings();
  } else if (devTaps >= 3) toast(t('dev_taps', { n: 7 - devTaps }));
}
const bestUnitNow = () => UNITS.filter((u) => u.era <= S.era).pop();
function devEra(e) {
  for (const r of REGIONS) {
    if (r.era < e) S.conquered[r.id] = true;
    else delete S.conquered[r.id];
  }
  S.era = e;
  S.finished = false;
  S.target = '';
  if (S.tut < 5) S.tut = 9;
  S.seenIntro = e;
  mapEra = e;
  viewBox = null;
  selected = null;
  applyTheme();
}
function devAction(id, btn) {
  if (!devOn || !S) return;
  const cheat = !['snd', 'unlock', 'hud', 'lang', 'allskins', 'export', 'import', 'importgo', 'off', 'reset'].includes(id);
  if (cheat) S.flags.dev = true;
  let close = false;
  switch (id) {
    case 'money1h': case 'money1d': { const v = Math.max(1000, E.incomePerSec(S) * (id === 'money1h' ? 3600 : 86400)); S.money += v; S.totalEarned += v; toast('+' + money(v)); break; }
    case 'gems': S.gems += 1000; break;
    case 'medals': S.medals = (S.medals || 0) + 10; S.medalsEarned = (S.medalsEarned || 0) + 10; break;
    case 'crates': for (const c of C.CRATES) C.addCrate(S, c.id, 3); break;
    case 'pus': for (const q of PU.POWERUPS) S.pu.inv[q.id] = (S.pu.inv[q.id] || 0) + 3; refreshPu(); break;
    case 'skins': for (const k of C.SKINS) S.skins.owned[k.id] = S.skins.owned[k.id] || Date.now(); toast(C.SKINS.length + ' skins'); break;
    case 'tapmax': S.tapLevel = E.TAP_MAX; break;
    case 'army10': case 'army100': { const u = bestUnitNow(); S.units[u.id] = (S.units[u.id] || 0) + (id === 'army10' ? 10 : 100); toast(`+${id === 'army10' ? 10 : 100} ${L(u.name)}`); break; }
    case 'armywin': {
      const r = E.chosenTarget(S);
      if (!r) break;
      const u = bestUnitNow();
      for (let n = 1, i = 0; i < 40 && E.chanceFor(S, r) < 1; i++, n *= 2) S.units[u.id] = (S.units[u.id] || 0) + n;
      toast(`${pct(E.chanceFor(S, r))} mot ${L(r.name)}`);
      break;
    }
    case 'armyweak': S.units = { militia: 1 }; break;
    case 'conquer': {
      const r = E.chosenTarget(S);
      if (!r) break;
      S.conquered[r.id] = true;
      S.stars[r.id] = 3;
      delete S.damage[r.id];
      S.target = '';
      toast('✓ ' + L(r.name));
      if (E.eraComplete(S) && !S.finished) { close = true; setTimeout(showEraComplete, 120); }
      break;
    }
    case 'bossfight': { const b = regionsOfEra(S.era).find((r) => bossOf(r.id)); delete S.conquered[b.id]; S.finished = false; devArmy(b.id, 1.6); close = true; setTimeout(() => startBattle(b.id), 150); break; }
    case 'goalsdone': S.missions.list.forEach((m) => { m.ok = 1; }); close = true; setTab('base'); break;
    case 'trophies': for (const x of G.TROPHIES) S.trophies[x.id] = S.trophies[x.id] || Date.now(); break;
    case 'era': devEra(Number(btn.dataset.n)); break;
    case 'winall1': { const rs = regionsOfEra(S.era); rs.slice(0, rs.length - 1).forEach((r) => { S.conquered[r.id] = true; }); break; }
    case 'finishera': regionsOfEra(S.era).forEach((r) => { S.conquered[r.id] = true; }); close = true; setTimeout(showEraComplete, 120); break;
    case 'prestige': devEra(ERAS.length - 1); regionsOfEra(S.era).forEach((r) => { S.conquered[r.id] = true; }); S.finished = true; close = true; setTab('base'); break;
    case 'prestigeplus': S.prestige = (S.prestige || 0) + 1; break;
    case 'event': case 'eventrnd': {
      if (S.tut < 5) S.tut = 9;
      EV.startEvent(S, Date.now(), Math.random, id === 'event' ? $('#dev-ev')?.value : null);
      close = true;
      setTab('base');
      setTimeout(() => { onEventSpawn(); openEvent(); }, 150);
      break;
    }
    case 'daily': S.daily = { ...S.daily, last: D.prevDay(new Date()) }; refreshDailyBtn(); break;
    case 'daily7': S.daily = { last: D.prevDay(new Date()), streak: 6, total: S.daily.total || 0 }; refreshDailyBtn(); close = true; setTimeout(openDaily, 150); break;
    case 'crate': nextCrate = 0; close = true; break;
    case 'comic': { const i = +btn.dataset.i; close = true; setTimeout(() => openComic(i, { goal: i < 7 ? ERAS[i].goal : null }), 120); break; }
    case 'pets': {
      const k = btn.dataset.p, all = () => PT.PETS.forEach((p) => PT.adopt(S, p.id));
      S.tut = Math.max(S.tut, 5);
      if (k === 'new') { const p = PT.PETS.find((x) => !PT.petLevel(S, x.id)); if (p) { close = true; setTab('base'); setTimeout(() => pets.welcome([p]), 250); } } else if (k === 'treats') { if (!PT.petsOwned(S).length) PT.adopt(S, 'corndog'); S.treats += 50; } else if (k === 'pat') Object.values(S.pets).forEach((p) => { p.at = 0; }); else if (k === 'none') { S.pets = {}; S.pet = ''; S.treats = 0; } else { all(); if (+k) Object.values(S.pets).forEach((p) => { p.l = +k; p.f = 0; }); }
      if (k !== 'new') renderTab();
      break;
    }
    case 'raid': {
      const k = btn.dataset.r; close = true; S.tut = Math.max(S.tut, 5); S.stats.won = Math.max(2, S.stats.won); setTab('base');
      setTimeout(() => {
        if (k === 'alarm') { refreshCannon(); raidAlarm(); return; }
        startRaid(k === 'practice');
        if (k === '10') for (const c of ['dmg', 'rate', 'multi', 'pop', 'goose', 'storm', 'cow', 'tractor', 'helper']) raid.card(c, 2);
        if (+k) raid.wave(+k); if (k === 'bot') raid.bot({ react: 0.25, err: 14, cards: true });
      }, 250);
      break;
    }
    case 'twist': { const id2 = TWIST_REGIONS.find((q) => twistOf(q).id === btn.dataset.w); S.stats['twn_' + btn.dataset.w] = 0; devEra(REGION_BY_ID[id2].era); devArmy(id2, 1.15); close = true; setTimeout(() => startBattle(id2), 200); break; }
    case 'happen': { const hid = btn.dataset.h; close = true; setTab('base'); setTimeout(() => happen.start(hid), 250); break; }
    case 'sky': { const k = btn.dataset.k; close = true; setTab('base'); if (k === 'rain' || k === 'snow') sky.setWet(k, 40); else if (k === 'bow') sky.bow(); else if (k === 'dry') sky.setWet(''); else sky.set(k); break; }
    case 'quip': nextQuip = 0; close = true; setTab('base'); setTimeout(() => maybeQuip(performance.now()), 200); break;
    case 'combo': close = true; setTab('base'); setTimeout(() => { combo = 120; lastTapAt = performance.now() + 2500; updateCombo(); }, 150); break;
    case 'crit': devCrit = 1; close = true; setTab('base'); toast('Trykk på hovedkvarteret'); break;
    case 'mega': devCrit = 2; close = true; setTab('base'); toast('Trykk på hovedkvarteret'); break;
    case 'away1': case 'away8': S.lastSeen = Date.now() - (id === 'away1' ? 3600 : 8 * 3600) * 1000; close = true; setTimeout(checkOffline, 150); break;
    case 'gen': S.general = btn.dataset.g; S.genSwitchAt = 0; applySkins(); break;
    case 'adinter': close = true; setTimeout(() => M.interstitialAd('dev'), 150); break;
    case 'adreward': close = true; setTimeout(() => watchAd('dev', () => toast('Belønning gitt!', 'boost')), 150); break;
    case 'adfree': S.adFree = !S.adFree; break;
    case 'adreset': S.ads.freeCrateAt = 0; S.ads.gemCount = 0; S.ads.lastInterstitial = 0; S.ads.battlesSince = 0; break;
    case 'unlock': unlockAudio(); setTimeout(() => sfx.coin(), 60); break;
    case 'snd': playSound(btn.dataset.snd); return;
    case 'lang': { const l = getLang() === 'nb' ? 'en' : 'nb'; S.settings.lang = l; setLang(l); renderShellText(); break; }
    case 'allskins': showAllSkins = !showAllSkins; break;
    case 'hud': devHud = !devHud; lsSet(DEV_KEY + '-hud', devHud ? '1' : null); devChrome(); break;
    case 'export': {
      const box = $('#dev-save-box'), ta = $('#dev-save');
      if (!box || !ta) break;
      box.hidden = false;
      ta.value = JSON.stringify(S);
      ta.focus(); ta.select();
      try { navigator.clipboard.writeText(ta.value).then(() => toast('Kopiert!'), () => toast('Merk teksten og kopier den')); } catch { toast('Merk teksten og kopier den'); }
      return;
    }
    case 'import': { const box = $('#dev-save-box'), ta = $('#dev-save'); if (box && ta) { box.hidden = false; ta.value = ''; ta.focus(); } return; }
    case 'importgo': {
      try {
        const data = JSON.parse($('#dev-save').value);
        S = E.restore(data);
        S.flags.dev = true;
        persist();
        location.reload();
      } catch { sfx.nope(); toast('Det var ikke en gyldig lagring'); }
      return;
    }
    case 'tut': S.tut = 0; S.stats.taps = 0; setTab('base'); close = true; break;
    case 'reset': if (window.confirm(t('reset_confirm'))) { lsSet(SAVE_KEY, null); window.onpagehide = null; location.reload(); } return;
    case 'off': devOn = false; devHud = false; lsSet(DEV_KEY, null); lsSet(DEV_KEY + '-hud', null); devChrome(); $$('.dev-modal').forEach((x) => closeModal(x)); toast(t('dev_off')); if ($('.modal.settings')) { closeModal($('.modal.settings')); showSettings(); } return;
    default: return;
  }
  sfx.click();
  persist();
  updateHUD();
  updateBadges();
  lastSig = {};
  renderTab();
  updateTutorial();
  if (close) $$('.dev-modal').forEach((x) => closeModal(x));
  else refreshDevPanel();
}

// ---------------- velg fiende ----------------
// Alle fiendene i kapittelet du er i (samme nivå). Ta dem i den rekkefølgen du vil.
function openEnemyPicker() {
  const cur = E.chosenTarget(S);
  const list = regionsOfEra(S.era).filter((r) => !S.conquered[r.id]).sort((a, b) => E.regionDef(S, a) - E.regionDef(S, b));
  openModal(`<div class="modal-head"><h2 class="h2">${t('pick_enemy')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <p class="small">${t('pick_enemy_sub', { n: list.length, c: S.era + 1 })}</p>
    <div class="enemy-list">${list.map((r) => {
      const ch = E.chanceFor(S, r);
      const T = TERRAINS[r.terrain];
      return `<button type="button" class="enemy-pick${cur && cur.id === r.id ? ' on' : ''}" data-action="set-target" data-id="${r.id}" aria-pressed="${!!(cur && cur.id === r.id)}">
        <span class="ep-art">${enemyArtFor(r)}</span>
        <span class="ep-info"><b>${esc(L(r.name))}</b>${bossChip(r)}<span class="ep-flavor">${esc(L(r.flavor))}</span>
          <span class="ep-row"><span class="ep-def">${ico('skull')}${fmt(E.battleDef(S, r))}</span>${T ? `<span class="terrain-chip" style="--tc:${T.color}">${esc(L(T.name))}</span>` : ''}<span class="ep-rew">${ico('coin')}+${money(r.income * pm())}/s</span>${twChip(r)}</span></span>
        <span class="ep-ch ${chanceClass(ch)}">${pct(ch)}</span>
      </button>`;
    }).join('')}</div>`, 'enemy-modal');
}
function setTarget(btn) {
  const r = REGION_BY_ID[btn.dataset.id];
  if (!r || r.era !== S.era || S.conquered[r.id]) return;
  S.target = r.id;
  selected = r.id;
  persist();
  sfx.click();
  closeModal(btn);
  lastSig.target = null;
  if (tab === 'map') { mapEra = S.era; selectRegion(r.id); }
  const c = $('#target-card');
  if (c) { c.innerHTML = targetCardHTML(); c.classList.remove('picked'); void c.offsetWidth; c.classList.add('picked'); }
  toast(t('enemy_set', { r: L(r.name) }));
}

// ---------------- hendelser i basen ----------------
function onEventSpawn() {
  sfx.event();
  if (tab === 'base') { refreshEventSpot(); genSay(say('evSpawn', 'ev_spawn_say'), 3800, true); }
  updateBadges();
}
function openEvent() {
  const x = EV.currentEvent(S);
  if (!x) { refreshEventSpot(); return; }
  unlockAudio();
  sfx.click();
  openModal(`<div class="ev-head"><div class="ev-art">${A.citizenArt(x.who)}</div><div class="ev-ttl"><div class="eyebrow">${t('ev_eyebrow', { v: esc(S.name) })}</div><h2 class="h2">${esc(L(x.title))}</h2></div></div>
    <p class="ev-q">${esc(L(x.q))}</p>
    <div class="ev-answers">${S.ev.cur.order.map((idx, pos) => `<button type="button" class="ev-ans" data-action="ev-answer" data-pos="${pos}"><span class="ev-n">${'ABC'[pos]}</span><span>${esc(L(x.a[idx].t))}</span></button>`).join('')}</div>
    <button type="button" class="link-btn ev-later" data-action="close">${t('ev_later')}</button>`, 'ev-modal');
}
function fxLabel(res) {
  const n = res.amount;
  switch (res.kind) {
    case 'cash': return `${ico('coin')} +${money(n)}`;
    case 'loss': return `${ico('coin')} −${money(n)}`;
    case 'gems': return `${ico('gem')} ${t('fx_gems', { n })}`;
    case 'buff': case 'slump': return `${ico('boost')} ${t('fx_buff', { m: multTxt(n), n: res.val })}`;
    case 'tap': case 'tapdown': return `${ico('tap')} ${t('fx_tap', { m: multTxt(n), n: res.val })}`;
    case 'pu': return `${ico('star')} ${t('fx_pu', { p: L(res.pu.name) })}`;
    case 'crate': return `${ico('crate')} ${t('fx_crate', { n })}`;
    case 'medal': return `${ico('medal')} ${t('fx_medal', { n })}`;
    case 'troops': return `${ico('army')} +${fmt(n)} ${esc(L(res.unit.name))}`;
    case 'desert': return `${ico('army')} −${fmt(n)} ${esc(L(res.unit.name))}`;
    default: return '';
  }
}
function answerEvent(btn) {
  const out = EV.answerEvent(S, Number(btn.dataset.pos));
  const modal = btn.closest('.modal');
  if (!out) { closeModal(btn); refreshEventSpot(); return; }
  const { event: x, answer: a, res } = out;
  persist();
  if (res.good) { sfx.good(); if (S.settings.vibrate) buzz(20); } else { sfx.bad(); if (S.settings.vibrate) buzz(40); }
  modal.classList.add('ev-done', res.good ? 'good' : 'bad');
  modal.innerHTML = `<div class="ev-head"><div class="ev-art">${A.citizenArt(x.who)}</div><div class="ev-ttl"><div class="eyebrow">${esc(L(x.title))}</div><h2 class="h2">${esc(res.good ? say('evGood', 'ev_good') : say('evBad', 'ev_bad'))}</h2></div></div>
    <p class="ev-chosen">«${esc(L(a.t))}»</p>
    <p class="ev-r">${esc(L(a.r))}</p>
    <div class="ev-fx ${res.good ? 'good' : 'bad'}">${fxLabel(res)}</div>
    <button type="button" class="btn ${res.good ? 'btn-gold' : 'btn-soft'} big" data-action="close">OK</button>`;
  if (res.good) confetti(modal, 36);
  updateHUD(); updateBadges(); updateEvBuffs(); refreshEventSpot();
  if (res.kind === 'pu') refreshPu();
  if (tab === 'base') { const c = $('#target-card'); if (c) c.innerHTML = targetCardHTML(); }
}

// ---------------- daglig bonus ----------------
const dailyArt = (r) => (r.kind === 'cash' ? ico('coin') : r.kind === 'gems' ? ico('gem') : r.kind === 'pu' ? ico('star') : A.crateArt(r.crate));
function dailyLabel(r) {
  if (r.kind === 'cash') return t('daily_cash', { v: money(D.dailyValue(S, r)) });
  if (r.kind === 'gems') return '+' + r.n;
  if (r.kind === 'pu') return t('daily_pu');
  if (r.kind === 'crate') return L(C.CRATE_BY_ID[r.crate].name);
  return `${L(C.CRATE_BY_ID[r.crate].name)} + ${r.n}`;
}
function dailyHTML(got = null) {
  const st = D.dailyStatus(S);
  const tiles = D.DAILY.map((r, i) => {
    const state = i < st.idx || (st.claimed && i === st.idx) ? 'done' : i === st.idx ? 'today' : 'next';
    return `<div class="dl-tile ${state}${i === 6 ? ' big' : ''}"><span class="dl-day">${t('day_n', { n: i + 1 })}</span><span class="dl-art">${dailyArt(r)}</span><b>${esc(dailyLabel(r))}</b>${state === 'done' ? `<span class="dl-check">${ico('check')}</span>` : ''}</div>`;
  }).join('');
  let gotHTML = '';
  if (got) {
    const parts = [];
    if (got.money) parts.push(`${ico('coin')} +${money(got.money)}`);
    if (got.gems) parts.push(`${ico('gem')} +${got.gems}`);
    if (got.crates) parts.push(`${ico('crate')} ${got.crates} × ${esc(L(C.CRATE_BY_ID[got.crate].name))}`);
    got.pu.forEach((p) => parts.push(`${ico('star')} ${esc(L(p.name))}`));
    gotHTML = `<div class="dl-got"><b>${t('daily_got', { n: got.idx + 1 })}</b>${parts.map((x) => `<span>${x}</span>`).join('')}${got.crates ? `<small>${t('daily_crate_where')}</small>` : ''}</div>`;
  }
  return `<div class="modal-head"><h2 class="h2">${ico('gift')} ${t('daily_title')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
    <p class="dl-sub">${st.claimed ? t('daily_come_back') : st.broken ? t('daily_broken') : t('daily_sub', { n: st.idx + 1 })}</p>
    <div class="dl-grid">${tiles}</div>
    ${gotHTML}
    ${st.claimed ? `<button type="button" class="btn btn-gold big" data-action="close">OK</button>`
    : `<div class="dl-actions"><button type="button" class="btn btn-gold big" data-action="daily-claim">${t('claim')}</button>${M.adsEnabled() ? `<button type="button" class="btn btn-ad" data-action="daily-claim2">${ico('ad')} ${t('daily_double')}</button>` : ''}</div>`}`;
}
function openDaily() {
  unlockAudio();
  openModal(dailyHTML(), 'daily-modal');
}
function claimDaily(btn, mult = 1) {
  const got = D.claimDaily(S, new Date(), mult);
  const modal = btn && btn.isConnected ? btn.closest('.modal') : $('.daily-modal');
  if (!got) { if (modal) modal.innerHTML = dailyHTML(); return; }
  persist();
  sfx.daily();
  if (S.settings.vibrate) buzz(30);
  if (modal) { modal.innerHTML = dailyHTML(got); confetti(modal, 50); }
  updateHUD(); updateBadges(); refreshDailyBtn();
  if (got.pu.length) refreshPu();
}
function maybeAutoDaily() {
  if (NOAUTO || dailyAutoShown || !S || S.tut < 5 || tab !== 'base' || modalCount > 0 || document.hidden) return;
  dailyAutoShown = true;
  if (!D.dailyStatus(S).claimed) openDaily();
}

// ---------------- små effekter ----------------
function floatText(x, y, text, cls = '') {
  const fx = $('#fx');
  if (!fx || fx.childElementCount > 24) return;
  const el = document.createElement('div');
  el.className = 'float-text ' + cls;
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  fx.appendChild(el);
  setTimeout(() => el.remove(), 900);
}
const coinBurst = (x, y) => tapBurst(x, y, 3, 'coin');
function tapBurst(x, y, n = 3, kind = 'coin') {
  const fx = $('#fx');
  if (!fx || fx.childElementCount > 48) return;
  const spread = n > 3 ? 230 : 140;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.className = 'coin-fly';
    c.innerHTML = A.particleArt(kind || 'coin');
    c.style.left = x + 'px'; c.style.top = y + 'px';
    fx.appendChild(c);
    const dx = (Math.random() - 0.5) * spread, dy = -60 - Math.random() * (n > 3 ? 110 : 60);
    if (c.animate) c.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(calc(-50% + ${dx * 1.3}px), calc(-50% + ${dy + 80}px)) scale(.8)`, opacity: 0 }], { duration: 700, easing: 'ease-out' });
    setTimeout(() => c.remove(), 700);
  }
}
function toast(text, kind = '', html = '', ms = 2300) {
  const root = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  if (html) el.innerHTML = html; else el.textContent = text;
  root.appendChild(el);
  while (root.childElementCount > 3) root.firstElementChild.remove();
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 400);
}

// ---------------- forsyningskasser ----------------
function maybeCrate(now) {
  if (now < nextCrate) return;
  nextCrate = now + (45000 + Math.random() * 50000) / PU.puEffect(S, 'crates');
  if (modalCount > 0 || document.hidden || !S || S.tut < 4) return;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'crate';
  el.setAttribute('aria-label', 'Supply crate');
  el.innerHTML = ico('crate', 'crate-ico');
  el.style.left = 8 + Math.random() * 68 + '%';
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (el.dataset.got) return;
    el.dataset.got = '1';
    unlockAudio();
    collectCrate(e.clientX, e.clientY);
    el.classList.add('got');
    setTimeout(() => el.remove(), 300);
  });
  el.addEventListener('animationend', () => el.remove());
  $('#crates').appendChild(el);
  sfx.drop();
}
function collectCrate(x, y) {
  S.stats.crates++;
  sfx.crate();
  if (S.settings.vibrate) buzz(30);
  if (Math.random() < 0.14) {
    const g = 10 + Math.floor(Math.random() * 16);
    S.gems += g;
    floatText(x, y, '+' + g + ' 💎', 'ft-money big');
    toast(t('crate_gems', { n: g }), 'boost');
  } else if (Math.random() < 0.62 || E.boostActive(S)) {
    const amount = Math.max(25, E.baseIncome(S) * 40 + E.tapValue(S) * 15);
    S.money += amount; S.totalEarned += amount;
    floatText(x, y, '+' + money(amount), 'ft-money big');
    toast(t('crate_money', { v: money(amount) }), 'gold');
  } else {
    S.boostUntil = Date.now() + E.BOOST_SECS * 1000;
    toast(t('crate_boost'), 'boost');
  }
  updateHUD();
  persist();
}

// ---------------- opplæring ----------------
function updateTutorial() {
  if (!S) return;
  const prev = S.tut;
  if (S.tut === 0 && S.stats.taps >= 5) S.tut = 1;
  if (S.tut === 1 && (S.buildings.corn || 0) >= 1) S.tut = 2;
  if (S.tut === 2 && E.chanceFor(S, 'lima') >= 1) S.tut = 3;
  if (S.tut <= 3 && S.conquered.lima) S.tut = 4;
  if (S.tut !== prev) persist();
  $$('.hint').forEach((el) => el.classList.remove('hint'));
  const coach = $('#coach');
  if (modalCount > 0 || S.tut >= 5) { coach.hidden = true; $('#app').classList.remove('coach-on'); return; }
  let text = '', target = null;
  if (S.tut === 0) { text = say('tut0', 'tut0'); target = tab === 'base' ? $('#hq') : $('#tab-base'); }
  else if (S.tut === 1) { text = say('tut1', 'tut1'); target = tab === 'build' ? $('[data-action="buy"][data-id="corn"]') : $('#tab-build'); }
  else if (S.tut === 2) { text = say('tut2', 'tut2'); target = tab === 'army' ? $('[data-action="buy"][data-id="militia"]') : $('#tab-army'); }
  else if (S.tut === 3) { text = say('tut3', 'tut3'); target = tab === 'map' ? $('#map-attack [data-action="attack"]') || $('#region-sheet [data-action="attack"]') : $('#tab-map'); }
  else if (S.tut === 4) {
    text = say('tut4', 'tut4');
    if (!coachTimer) coachTimer = setTimeout(() => { S.tut = 5; coachTimer = 0; persist(); updateTutorial(); }, 7000);
  }
  if (target) target.classList.add('hint');
  const bubble = $('#coach-text');
  if (bubble.textContent !== text) bubble.textContent = text;
  coach.hidden = !text;
  $('#app').classList.toggle('coach-on', !!text);
}

// ---------------- løkke ----------------
let lastFrame = performance.now();
let liveAcc = 0, saveAcc = 0, badgeAcc = 0;
function updateLive() {
  updateHUD();
  if (tab === 'base') {
    const tv = $('#tap-val');
    if (tv) tv.textContent = '+' + money(E.tapValue(S));
    const r = E.chosenTarget(S);
    const sig = r ? r.id + ':' + Math.floor(Math.log10(E.armyPower(S) + 1) * 40) + ':' + E.chanceFor(S, r).toFixed(2) : 'none';
    if (sig !== lastSig.target) { lastSig.target = sig; const c = $('#target-card'); if (c) c.innerHTML = targetCardHTML(); }
    const tb = $('[data-action="buytap"]');
    if (tb && S.tapLevel < E.TAP_MAX) tb.classList.toggle('cant', S.money < E.tapCost(S.tapLevel));
    updatePuLive();
    refreshGoalStrip();
    townTick(performance.now());
    const bw = $('#boost-wrap');
    if (bw) { const bs = E.adBoostActive(S) ? Math.ceil((S.adBoostUntil - Date.now()) / 1000) : -1; if (bs !== lastSig.boost) { lastSig.boost = bs; bw.innerHTML = boostCardHTML(); } }
  } else if (tab === 'build' || tab === 'army') {
    updateBuyButtons();
  } else if (tab === 'shop') {
    const g = S.gems + ':' + Math.floor(Date.now() / 30000);
    if (g !== lastSig.shop) { lastSig.shop = g; const sc = $('#scr-shop').scrollTop; renderShop(); $('#scr-shop').scrollTop = sc; }
  }
}
function frame(now) {
  const dt = Math.min(1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (dt > 0) fpsAvg = fpsAvg * 0.95 + (1 / dt) * 0.05;
  if (S) {
    E.tick(S, dt);
    liveAcc += dt; saveAcc += dt; badgeAcc += dt;
    if (liveAcc >= 0.12) { liveAcc = 0; updateLive(); }
    if (tab === 'base' && !modalCount) moveParade(now);
    runHappen(dt);
    if (combo > 0 && now - lastTapAt > E.COMBO_GAP) {
      combo = Math.max(0, combo - dt * Math.max(14, combo * 1.6));
      if (combo < 1) combo = 0;
      updateCombo();
    }
    if (badgeAcc >= 1) {
      badgeAcc = 0;
      if (!NOAUTO && EV.eventDue(S)) { EV.startEvent(S); persist(); onEventSpawn(); }
      if (tab === 'base') { updateEvBuffs(); maybeQuip(now); maybeAutoDaily(); }
      if (devOn) updateDevLive();
      checkGoals();
      music();
      paperNews();
      updateBadges();
      if (S.tut === 2) updateTutorial();
      const gone = PU.expirePowerups(S);
      if (gone.length) { gone.forEach((id) => toast(t('pu_expired', { p: L(PU.PU_BY_ID[id].name) }))); if (!document.hidden) sfx.expire(); refreshPu(); persist(); }
    }
    if (saveAcc >= 5) { saveAcc = 0; persist(); social()?.submit().catch?.(() => {}); }
    maybeCrate(Date.now());
  }
  requestAnimationFrame(frame);
}

// ---------------- hendelser ----------------
function onAction(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  const a = btn.dataset.action;
  if (a !== 'buy' && a !== 'buytap') unlockAudio();
  switch (a) {
    case 'tab': { const from = tab; sfx.tab(); setTab(btn.dataset.tab); if (from !== tab) maybeTimedInterstitial('tab_change'); break; }
    case 'buy': if (performance.now() - hold.end < 350) break; doBuy(btn.dataset.kind, btn.dataset.id, btn); holdTip(); break; // et hold skal ikke avsluttes med et ekstra kjøp
    case 'buytap': doBuyTap(); break;
    case 'mode': {
      const v = btn.dataset.mode;
      S.settings.buyMode = v === 'max' ? 'max' : Number(v);
      $$('.mode-switch button').forEach((b) => b.classList.toggle('on', b.dataset.mode === v));
      sfx.click();
      updateBuyButtons();
      persist();
      break;
    }
    case 'attack': openDeploy(btn.dataset.id); break;
    case 'note-ok': noteOk(btn); break;
    case 'cannon': sfx.click(); openCannon(); break;
    case 'raid-go': startRaid(false); break;
    case 'raid-practice': closeModal(btn); startRaid(true); break;
    case 'paper': if (modalCount) break; btn.closest('.toast')?.remove(); openPaper(btn.dataset.id || ''); break;
    case 'select': selectRegion(btn.dataset.id); break;
    case 'spot': tapSpot(btn); break;
    case 'bub': collectBub(btn); break;
    case 'town-nav': townNav(Number(btn.dataset.dir)); break;
    case 'town-close': sfx.click(); closeTownPanel(); break;
    case 'map-details': {
      // trykk på fienden i angrepslinja: vis områdearket med terreng, korridorer og taktikk
      const id = btn.dataset.id;
      if (selected !== id) selectRegion(id); else sfx.click();
      const sh = $('#region-sheet');
      if (sh) sh.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
      break;
    }
    case 'lvl-in': goLevel(mapEra - 1); break;
    case 'lvl-out': {
      // først helt ut på dette kartet, så videre til neste kapittel
      const [mw, mh] = mapSize(mapEra);
      if (!levelBusy && !ERAS[mapEra].space && viewBox && viewBox.v[2] < mw * 0.98) { sfx.click(); animateViewBox([0, 0, mw, mh]); break; }
      goLevel(mapEra + 1);
      break;
    }
    case 'lvl': goLevel(Number(btn.dataset.i)); break;
    case 'lvl-now': goLevel(S.era); break;
    case 'battle-done': battleDone(btn); break;
    case 'era-next': eraNext(btn); break;
    case 'era-done': if (E.eraComplete(S) && modalCount === 0) showEraComplete(); break;
    case 'settings': sfx.click(); showSettings(); break;
    case 'close': sfx.click(); closeModal(btn); break;
    case 'collect': {
      const amt = Number(btn.dataset.amount) || 0;
      S.money += amt; S.totalEarned += amt;
      sfx.coin();
      const r = btn.getBoundingClientRect();
      coinBurst(r.left + r.width / 2, r.top); coinBurst(r.left + r.width / 3, r.top);
      closeModal(btn);
      updateHUD(); persist();
      break;
    }
    case 'toggle': {
      const k = btn.dataset.key;
      S.settings[k] = !S.settings[k];
      if (k === 'sound') setSound(S.settings.sound);
      if (k === 'music') { setMusic(S.settings.music); music(); }
      btn.classList.toggle('on', S.settings[k]);
      btn.textContent = S.settings[k] ? t('on') : t('off');
      btn.setAttribute('aria-pressed', S.settings[k]);
      if (k === 'sound' && S.settings.sound) sfx.coin();
      if (k === 'vibrate' && S.settings.vibrate) buzz(40);
      persist();
      break;
    }
    case 'lang':
      setLang(btn.dataset.lang); S.settings.lang = getLang(); persist();
      closeModal(btn); renderShellText(); renderTab(); updateHUD(); updateTutorial(); showSettings();
      break;
    case 'intro-lang': {
      setLang(btn.dataset.lang);
      const v = $('#village-name')?.value || '';
      closeModal(btn);
      showIntro();
      $('#village-name').value = v;
      renderShellText();
      break;
    }
    case 'intro-start': startGame(); break;
    case 'armyview': armyView = btn.dataset.view === 'school' ? 'school' : 'units'; sfx.click(); renderTab(); $('#scr-army').scrollTop = 0; break;
    case 'doc-up': {
      const d = DOCTRINES.find((x) => x.id === btn.dataset.id);
      if (d && E.upgradeDoc(S, d.id)) {
        persist(); sfx.buy(); updateHUD(); updateBadges();
        toast(t('doc_up', { d: L(d.name), n: E.docLevel(S, d.id) }), 'boost');
        const sc = $('#scr-army').scrollTop; renderSchool(); $('#scr-army').scrollTop = sc;
      } else { sfx.nope(); toast(t('need_medals')); }
      break;
    }
    case 'doc-respec': {
      if (E.respecDoc(S)) { persist(); sfx.coin(); updateHUD(); updateBadges(); toast(t('respec_done'), 'boost'); renderSchool(); }
      else { sfx.nope(); toast((S.gems || 0) < E.RESPEC_GEMS ? t('not_enough_gems') : t('need_medals')); }
      break;
    }
    case 'tactic': {
      if (!TACTICS[btn.dataset.t]) break;
      S.settings.tactic = btn.dataset.t;
      persist();
      sfx.click();
      if (tab === 'map') { const sc = $('#scr-map').scrollTop; renderMap(); $('#scr-map').scrollTop = sc; }
      else { const c = $('#target-card'); if (c) c.innerHTML = targetCardHTML(); lastSig.target = null; }
      break;
    }
    case 'pu-buy': buyPowerupFlow(btn.dataset.kind === 'gems' ? 'gems' : 'money'); break;
    case 'pu-slot': puSlotFlow(Number(btn.dataset.i)); break;
    case 'pu-odds': showPuOdds(); break;
    case 'pu-install': {
      const ok = installPowerup(btn.dataset.id, btn.dataset.slot != null ? Number(btn.dataset.slot) : undefined);
      if (ok && btn.closest('.modal')) closeModal(btn);
      break;
    }
    case 'intro-general': {
      introGeneral = btn.dataset.id;
      $$('.gen-pick .gen-card').forEach((b) => { const on = b.dataset.id === introGeneral; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      if ($('#gen-line')) $('#gen-line').textContent = L(C.GENERAL_BY_ID[introGeneral].style);
      unlockAudio();
      sfx.talk(introGeneral);
      break;
    }
    case 'pick-general': {
      if (!C.GENERAL_BY_ID[btn.dataset.id] || btn.dataset.id === S.general) break;
      if (!E.switchGeneral(S, btn.dataset.id)) { sfx.nope(); toast(t('general_wait', { t: clock(E.genSwitchLeft(S)) })); break; }
      skinCat = C.GENERAL_BY_ID[S.general].cat;
      applySkins(); persist(); sfx.buy();
      toast(t('general_picked', { g: L(C.GENERAL_BY_ID[S.general].name) }));
      const sc = $('#scr-shop').scrollTop; renderShop(); $('#scr-shop').scrollTop = sc;
      break;
    }
    case 'rename': {
      const v = ($('#rename')?.value || '').trim();
      if (v) { S.name = v.slice(0, 22); persist(); toast('✓ ' + S.name); renderTab(); }
      break;
    }
    case 'reset': {
      $('#danger').innerHTML = `<p>${t('reset_confirm')}</p><div class="row2"><button type="button" class="btn btn-danger" data-action="reset-yes">${t('reset_yes')}</button><button type="button" class="btn btn-soft" data-action="reset-no">${t('cancel')}</button></div>`;
      break;
    }
    case 'reset-no': $('#danger').innerHTML = `<button type="button" class="btn btn-danger" data-action="reset">${t('reset')}</button>`; break;
    case 'reset-yes': {
      const lang = getLang();
      try { localStorage.removeItem(SAVE_KEY); } catch { /* */ }
      closeModal(btn);
      S = null; selected = null; viewBox = null; tab = 'base';
      $$('.screen').forEach((s) => { s.innerHTML = ''; });
      setLang(lang);
      applyTheme();
      showIntro();
      break;
    }
    case 'prestige': doPrestige(btn.closest('.modal') ? btn : null); break;
    case 'prestige-ask': askPrestige(btn); break;
    case 'shopview': shopView = btn.dataset.view; sfx.click(); renderShop(); $('#scr-shop').scrollTop = 0; break;
    case 'skincat': skinCat = btn.dataset.cat; sfx.click(); renderShop(); break;
    case 'equip': {
      if (C.equip(S, btn.dataset.id)) {
        applySkins(); persist(); sfx.equip();
        toast(t('skin_equipped_toast', { name: L(C.SKIN_BY_ID[btn.dataset.id].name) }));
        const sc = $('#scr-shop').scrollTop; renderShop(); $('#scr-shop').scrollTop = sc;
        renderSkinSheet();
      }
      break;
    }
    case 'skin-locked': { const k = C.SKIN_BY_ID[btn.dataset.id]; sfx.nope(); toast(k && k.prestige ? t('skin_locked_prestige', { n: k.prestige }) : t('skin_locked_toast')); break; }
    case 'crate': buyCrateFlow(btn.dataset.id); break;
    case 'open-crate': openCrateFlow(btn.dataset.id); break;
    case 'toggle-allskins': showAllSkins = !showAllSkins; sfx.click(); renderShop(); break;
    case 'topview': topView = btn.dataset.view; sfx.click(); renderTop(); break;
    case 'login': doLogin(btn.dataset.p); break;
    case 'logout': doLogout(btn); break;
    case 'delete-online': doDeleteOnline(btn); break;
    case 'copy-code': copyCode(); break;
    case 'add-friend': addFriendFlow(); break;
    case 'remove-friend': removeFriendFlow(btn.dataset.id); break;
    case 'refresh-board': boardCache = { kind: '', rows: null, at: 0 }; renderTop(); break;
    case 'odds': showOdds(btn.dataset.id); break;
    case 'skip': buyTimeSkip(btn.dataset.id); break;
    case 'iap': buyProduct(btn.dataset.id); break;
    case 'restore': toast(t('restore_done')); break;
    case 'ad-choices': M.showPrivacyOptions(); break;
    case 'privacy':
      openModal(`<div class="modal-head"><h2 class="h2">${t('privacy_policy')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${t('close')}">${ico('close')}</button></div>
        <iframe class="privacy-frame" src="${esc(M.CONFIG.privacyUrl)}" title="${t('privacy_policy')}"></iframe>`, 'privacy-modal');
      break;
    case 'ad-crate':
      if (Date.now() < (S.ads.freeCrateAt || 0)) break;
      watchAd('free_crate', () => { S.ads.freeCrateAt = Date.now() + FREE_CRATE_COOLDOWN; C.addCrate(S, 'wood'); persist(); updateBadges(); if (tab === 'shop') renderShop(); gotCrateModal('wood'); });
      break;
    case 'ad-gems':
      if (gemAdsLeft() <= 0) break;
      watchAd('gems', () => { gemAdsLeft(); S.ads.gemCount++; S.gems += AD_GEMS; toast(t('gems_toast', { n: AD_GEMS }), 'boost'); sfx.coin(); updateHUD(); renderShop(); });
      break;
    case 'ad-boost':
      watchAd('boost', () => { S.adBoostUntil = Date.now() + E.AD_BOOST_SECS * 1000; toast(t('boost_toast'), 'boost'); sfx.milestone(); lastSig.boost = null; updateHUD(); });
      break;
    case 'ad-double': {
      const amt = Number(btn.dataset.amount) || 0;
      watchAd('offline_double', () => {
        S.money += amt * 2; S.totalEarned += amt * 2;
        sfx.coin();
        closeModal(btn); updateHUD(); persist();
      });
      break;
    }
    case 'event-open': openEvent(); break;
    case 'pick-target': openEnemyPicker(); break;
    case 'trade-open': case 'trade-tier': case 'trade-back': case 'trade-toggle': case 'trade-auto': case 'trade-clear': case 'trade-cat': case 'trade-go': tradeAction(a.slice(6), btn); break;
    case 'skin-open': openSkinSheet(btn.dataset.id); break;
    case 'sell-qty': sellQty(btn); break;
    case 'sell-go': sellGo(); break;
    case 'sell-dupes': sellAllDupesFlow(); break;
    case 'sell-dupes-go': {
      const d = C.sellAllDupes(S);
      persist(); sfx.coin(); updateHUD();
      closeModal(btn);
      toast(t('sold_all_toast', { n: d.n, g: fmt(d.gems) }), 'boost');
      if (tab === 'shop') { const sc = $('#scr-shop').scrollTop; renderShop(); $('#scr-shop').scrollTop = sc; }
      break;
    }
    case 'dev-tap': devTap(); break;
    case 'dev-open': openDevPanel(); break;
    case 'dev': devAction(btn.dataset.dev, btn); break;
    case 'set-target': setTarget(btn); break;
    case 'citizen': pokeCitizen(btn); break;
    case 'pet': pets.tap(btn); break;
    case 'pet-feed': if (performance.now() - hold.end < 350) break; if (pets.feed(btn.dataset.id)) { persist(); checkGoals(); } break;
    case 'pet-fav': pets.fav(btn.dataset.id); break;
    case 'pet-buy': pets.buy(btn.dataset.id); break;
    case 'pet-pack': pets.pack(); break;
    case 'pets-open': if (!modalCount) pets.open(); break;
    case 'comic': if (!modalCount) openComic(+btn.dataset.i, { again: true }); break;
    case 'ev-answer': answerEvent(btn); break;
    case 'daily-open': openDaily(); break;
    case 'goals': sfx.tab(); openGoals('missions'); break;
    case 'trophies': sfx.tab(); openGoals('trophies'); break;
    case 'goals-tab': goalsTab = btn.dataset.tab; trophySel = ''; sfx.tab(); $('.goals-modal').innerHTML = goalsHTML(); break;
    case 'goal-claim': claimGoal(Number(btn.dataset.i), btn); break;
    case 'goal-go': goGoal(Number(btn.dataset.i)); break;
    case 'goal-swap': if (G.swapMission(S, Number(btn.dataset.i))) { sfx.swish(); persist(); $('.goals-modal').innerHTML = goalsHTML(Number(btn.dataset.i)); refreshGoalStrip(); } break;
    case 'trophy': pickTrophy(btn.dataset.id); break;
    case 'daily-claim': claimDaily(btn, 1); break;
    case 'daily-claim2': watchAd('daily_double', () => claimDaily(btn, 2)); break;
    case 'ad-revive': {
      const res = lastBattle;
      if (!res || !res.lostTotal) break;
      watchAd('revive', () => {
        const n = E.restoreUnits(S, res.lost);
        res.lostTotal = 0;
        btn.remove();
        toast(t('revived', { n: fmt(n) }), 'boost');
        sfx.recruit(); updateHUD(); persist();
      });
      break;
    }
    case 'mapview': mapView = btn.dataset.view; sfx.click(); renderMap(); if (mapView === 'tree') scrollTreeToHere(); else $('#scr-map').scrollTop = 0; break;
    case 'open-tree': mapView = 'tree'; setTab('map'); scrollTreeToHere(); break;
    case 'tree-go': mapView = 'map'; mapEra = S.era; selected = btn.dataset.id; renderMap(); $('#scr-map').scrollTop = 0; zoomToRegion(selected); break;
    case 'install':
      if (installEvt) { installEvt.prompt(); installEvt.userChoice?.finally(() => { installEvt = null; }); closeModal(btn); }
      break;
    default: break;
  }
}

function onVisibility() {
  pauseAudio(document.hidden);
  if (!S) return;
  if (document.hidden) { persist(); social()?.submit(true).catch?.(() => {}); return; }
  const away = (Date.now() - (S.lastSeen || Date.now())) / 1000;
  lastFrame = performance.now();
  if (away > 60 && modalCount === 0) checkOffline();
  else {
    if (away > 1) { const g = E.offlineGain(S).earned; S.money += g; S.totalEarned += g; }
    S.lastSeen = Date.now();
  }
}

// ---------------- oppstart ----------------
function boot(hotData) {
  let data = loadSave();
  const hs = hotData && hotData.save;
  if (hs && (!data || (hs.lastSeen || 0) >= (data.lastSeen || 0))) data = hs;
  S = data ? E.restore(data) : null;
  setLang(S ? S.settings.lang : 'nb');
  buildShell();
  document.addEventListener('click', onAction);
  document.addEventListener('pointerdown', holdStart);
  for (const ev of ['pointerup', 'pointercancel', 'dragstart']) document.addEventListener(ev, holdStop);
  document.addEventListener('pointermove', holdMove, { passive: true });
  window.addEventListener('blur', holdStop);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('.buy-btn')) e.preventDefault(); });
  document.addEventListener('touchend', unlockAudio, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', persist);
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  applyTheme();
  renderShellText();
  M.initMonetization({ demoAd, confirmPurchase, onAdStart, onAdEnd }).then(() => M.gameplayStart());
  onSocialChange(() => { boardCache = { kind: '', rows: null, at: 0 }; if (tab === 'top') renderTop(); });
  initSocial(() => S, E.scoreEntry);
  if (!S) showIntro();
  else {
    if (S.purchases.includes('starter') && !S.flags.starterCrate) {
      // startpakken ga tidligere ikke kassen den lovet – gi den nå
      C.addCrate(S, 'cosmic');
      S.flags.starterCrate = true;
      persist();
      setTimeout(() => toast(t('starter_fix'), 'gold'), 1200);
    }
    for (const [lvl, ids] of Object.entries(C.PRESTIGE_SKINS)) for (const id of ids) if ((S.prestige || 0) >= Number(lvl) && !S.skins.owned[id]) S.skins.owned[id] = Date.now();
    applySkins();
    setSound(S.settings.sound);
    setMusic(S.settings.music);
    setTab('base');
    updateHUD();
    const away = E.offlineGain(S); // regnes ut før noe lagres, ellers går fraværspengene tapt mens notatet er oppe
    if (noteDue()) showNote(() => checkOffline(away)); else { S.flags.note = NOTE_ID; checkOffline(away); }
    if (S.seenIntro < 0) showEraIntro(S.era);
    if (E.eraComplete(S) && !S.finished) showEraComplete();
    devChrome();
  }
  requestAnimationFrame(frame);
  if (/[?#&]debug/.test(location.href)) {
    window.__ohio = {
      state: () => S,
      give: (m) => { S.money += m; updateHUD(); },
      render: renderTab,
      win: (keep = 1) => { const rs = regionsOfEra(S.era); rs.slice(0, rs.length - keep).forEach((r) => { S.conquered[r.id] = true; }); renderTab(); },
      power: (n) => { const u = UNITS.filter((x) => x.era <= S.era).pop(); S.units[u.id] = (S.units[u.id] || 0) + n; renderTab(); updateHUD(); },
      era: (e) => { for (let i = 0; i < e; i++) regionsOfEra(i).forEach((r) => { S.conquered[r.id] = true; }); S.era = e; S.tut = 9; applyTheme(); viewBox = null; selected = null; renderTab(); updateTutorial(); },
      offline: (secs) => { S.lastSeen = Date.now() - secs * 1000; checkOffline(); },
      crate: () => { nextCrate = 0; },
      happen: (id, speed) => { if (id === 'wait') hpWait = speed; else happen.start(id, speed); },
      happening: () => happen.info(),
      sky: (id) => { if (id === 'rain' || id === 'snow') sky.setWet(id, 40); else if (id === 'bow') sky.bow(); else if (id === 'dry') sky.setWet(''); else if (id) sky.set(id); return [sky.phase(), sky.wet()]; },
      gems: (n) => { S.gems += n; updateHUD(); },
      social: () => social(),
      playtime: (secs) => { S.stats.playTime = secs; },
      event: (id) => { EV.startEvent(S, Date.now(), Math.random, id || null); persist(); onEventSpawn(); return S.ev.cur; },
      daily: (last = '', streak = 0) => { S.daily = { last, streak, total: S.daily.total || 0 }; refreshDailyBtn(); updateBadges(); },
      combo: (n) => { combo = n; lastTapAt = performance.now(); updateCombo(); },
      town: () => { town.seen = null; town.seenKey = ''; town.off = 0; town.sel = ''; town.bubs = {}; }, // glem hva som sto i byen (tester)
      income: () => E.incomePerSec(S),
      lang: (l) => { S.settings.lang = l; setLang(l); renderShellText(); renderTab(); },
      goals: () => ({ list: S.missions.list, done: S.missions.done, trophies: Object.keys(S.trophies) }),
      goalDone: () => { S.missions.list.forEach((m) => { m.ok = 1; }); checkGoals(); },
      gen: (g) => { S.general = g; applySkins(); renderTab(); },
      quip: () => { nextQuip = 0; maybeQuip(performance.now()); return $('#gen-say')?.textContent; },
      sounds: () => ({ ...played }),
      music: () => musicState(),
      // start en kamp direkte: styrken settes til power × det området krever, fordelt på de beste troppetypene
      fight: (id, power = 1) => { const e = devArmy(id, power); if (e) return e; startBattle(id); return null; },
      field: () => battleFx && battleFx.counts,
      army: (id, power) => { devArmy(id, power); return E.chanceFor(S, id); },
      twist: (id) => twistOf(id)?.id || '',
      ids: (e) => regionsOfEra(e).map((r) => r.id),
      comic: (i, again) => { openComic(i, { again, goal: i < 7 ? ERAS[i].goal : null }); },
      pets: (cmd, a, b) => {
        if (cmd === 'give') { PT.adopt(S, a); if (b) S.pets[a].l = b; if (tab === 'base') renderTab(); } else if (cmd === 'treats') { S.treats = a; pets.refresh(); } else if (cmd === 'ready') return PT.petReady(S).map((p) => p.id); else if (cmd === 'welcome') pets.welcome(PT.petReady(S)); else if (cmd === 'open') pets.open(); else if (cmd === 'tick') pets.tick(2, true);
        return { pets: S.pets, pet: S.pet, treats: S.treats };
      },
      raid: (cmd, a, b) => { if (cmd === 'alarm') { refreshCannon(); raidAlarm(); } else if (cmd === 'go' || cmd === 'practice') startRaid(cmd === 'practice'); else if (cmd === 'left') return raidOn; else if (cmd === 'wait') raidWait = a; else if (cmd === 'end') raidOn = 0.01; else if (raid && cmd) return raid[cmd]?.(a, b); return raid ? raid.info() : null; },
      ownAll: () => { for (const k of C.SKINS) if (!k.prestige) S.skins.owned[k.id] = S.skins.owned[k.id] || 1; },
    };
    // teller hvilke lyder som spilles (for automatiske tester)
    const played = {};
    for (const k of Object.keys(sfx)) { const f = sfx[k]; sfx[k] = (...a) => { played[k] = (played[k] || 0) + 1; return f(...a); }; }
  }
  try {
    const hot = window.claude && window.claude.hot;
    if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ save: S }));
  } catch { /* ikke i en viewer */ }
  if ('serviceWorker' in navigator && !window.claude && window.top === window.self && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

const hot = window.claude && window.claude.hot;
if (hot && typeof hot.ready === 'function') hot.ready(boot);
else boot((hot && hot.data) || {});
