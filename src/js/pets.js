// Kjæledyrene: hvem de er, hvordan man får dem, hva de gir, og hvordan de vokser. Bare regler og tekster (ingen DOM).
// Tegningene er i petart.js. Skjermen og dyrene som går i byen er i main.js.
//
// bonus: [hva, hvor mye per nivå]. Alle dyrene man har gir bonusen sin hele tiden. Favoritten går ved hovedkvarteret og hjelper til i kamp.
// how:   når dyret dukker opp (se petReady)
import { BOSSES } from './bosses.js';
const T = (nb, en) => ({ nb, en });

export const PETS = [
  { id: 'corndog', bonus: ['tap', 0.03], throw: 'corn', how: { won: 1 },
    name: T('Pinne', 'Sticky'), kind: T('Corndog-hund', 'Corn dog dog'), text: T('Hund og pølse på samme tid. Ikke spør.', 'Dog and snack at the same time. Don’t ask.'),
    get: T('Vinn den første kampen', 'Win your first battle'), say: [T('Voff! (nam)', 'Woof! (yum)'), T('Logrer med pinnen!', 'Wagging the stick!'), T('Ikke spis meg!', 'Don’t eat me!')] },
  { id: 'goose', bonus: ['loot', 0.03], throw: 'egg', how: { boss: 'goose' },
    name: T('Honk junior', 'Honk Jr.'), kind: T('Ungen til Gåsezilla', 'Goosezilla’s gosling'), text: T('Liten, gul og allerede fornærmet.', 'Small, yellow and already offended.'),
    get: T('Slå Gåsezilla', 'Beat Goosezilla'), say: [T('honk', 'honk'), T('HONK! (liten)', 'HONK! (tiny)'), T('Jeg er farlig!', 'I am dangerous!')] },
  { id: 'eagle', bonus: ['income', 0.01], throw: 'burger', how: { boss: 'eagle' },
    name: T('Visepresidenten', 'The Vice President'), kind: T('Ungen til President Ørn', 'President Eagle’s chick'), text: T('Har allerede lagt ned veto mot leggetid.', 'Already vetoed bedtime.'),
    get: T('Slå President Ørn', 'Beat President Eagle'), say: [T('Ingen kommentar.', 'No comment.'), T('Veto!', 'Veto!'), T('Hvor er burgeren min?', 'Where is my burger?')] },
  { id: 'walrus', bonus: ['offline', 0.04], throw: 'snow', how: { boss: 'walrus' },
    name: T('Prins Spekk', 'Prince Blubber'), kind: T('Ungen til Kong Hvalross', 'King Walrus’s pup'), text: T('Sover på kvitteringen for Grønland.', 'Sleeps on the receipt for Greenland.'),
    get: T('Slå Kong Hvalross', 'Beat King Walrus'), say: [T('Urk?', 'Urk?'), T('Jeg vil ha is. Mye is.', 'I want ice. Lots of ice.'), T('*ruller rundt*', '*rolls over*')] },
  { id: 'toucan', bonus: ['bubble', 0.2], throw: 'pineapple', how: { boss: 'toucan' },
    name: T('Tukanino', 'Toucanino'), kind: T('Ungen til Don Tukan', 'Don Toucan’s chick'), text: T('Tar betalt i druer.', 'Takes payment in grapes.'),
    get: T('Slå Don Tukan', 'Beat Don Toucan'), say: [T('Krra, sjef!', 'Squawk, boss!'), T('Du skylder meg en drue.', 'You owe me a grape.'), T('Familien først.', 'Family first.')] },
  { id: 'penguin', bonus: ['army', 0.01], throw: 'fish', how: { boss: 'penguin' },
    name: T('Keiserungen', 'The Little Emperor'), kind: T('Ungen til Keiserpingvinen', 'The Emperor Penguin’s chick'), text: T('Vil ha isbit til natta.', 'Wants an ice cube at bedtime.'),
    get: T('Slå Keiserpingvinen', 'Beat the Emperor Penguin'), say: [T('Pip!', 'Peep!'), T('Det er for varmt her.', 'It’s too warm here.'), T('Bukk. Vær så snill.', 'Bow. Please.')] },
  { id: 'glorp', bonus: ['happ', 0.1], throw: 'slime', how: { boss: 'glorp' },
    name: T('Blobbert', 'Blobbert'), kind: T('Ungen til Overblobb Glorp', 'Overblob Glorp’s blobling'), text: T('Tre øyne, og ingen av dem vil sove.', 'Three eyes, and none of them want to sleep.'),
    get: T('Slå Overblobb Glorp', 'Beat Overblob Glorp'), say: [T('Blorp!', 'Blorp!'), T('Jeg ser deg. Og deg. Og deg.', 'I see you. And you. And you.'), T('*klister*', '*squelch*')] },
  { id: 'zorgon', bonus: ['all', 0.01], throw: 'plasma', how: { boss: 'zorgon' },
    name: T('Baby-Zorgon', 'Baby Zorgon'), kind: T('Arving til hele galaksen', 'Heir to the whole galaxy'), text: T('Skal herske over universet rett etter luren.', 'Will rule the universe right after naptime.'),
    get: T('Slå den siste sjefen', 'Beat the final boss'), say: [T('Bøy deg! (smokk)', 'Kneel! (pacifier)'), T('Ohio er … ok.', 'Ohio is … okay.'), T('Bæ-plasma!', 'Baby plasma!')] },
  { id: 'calf', bonus: ['troops', 0.02], throw: 'milk', how: { own: ['cow', 50] },
    name: T('Kalvin', 'Calvin'), kind: T('Kalv', 'Calf'), text: T('Født i fjøset. Logrer.', 'Born in the barn. Wags a lot.'),
    get: T('Ha 50 kufjøs', 'Own 50 cow barns'), say: [T('Mø?', 'Moo?'), T('Har du melk?', 'Got milk?'), T('Jeg er en hund!', 'I am a dog!')] },
  { id: 'raccoon', bonus: ['drop', 0.01], throw: 'banana', how: { stat: ['hp_thief', 3] },
    name: T('Snik', 'Sneaky'), kind: T('Vaskebjørn', 'Raccoon'), text: T('Stjeler bare fra andre nå. Nesten.', 'Only steals from others now. Mostly.'),
    get: T('Ta tyven i byen 3 ganger', 'Catch the town thief 3 times'), say: [T('Jeg tok den ikke!', 'I didn’t take it!'), T('Fint ur du hadde.', 'Nice watch you had.'), T('*vasker mynten*', '*washes the coin*')] },
  { id: 'jerv', bonus: ['raid', 0.1], throw: 'ball', how: { raid: 5 },
    name: T('Avhopperen', 'The Defector'), kind: T('Jerveunge fra Michigan', 'Wolverine cub from Michigan'), text: T('Byttet side for en maiskolbe.', 'Switched sides for a corn cob.'),
    get: T('Slå 5 bølger med maiskanonen', 'Beat 5 waves with the corn cannon'), say: [T('Grr … nei, hei!', 'Grr … I mean hi!'), T('Ohio er best nå.', 'Ohio is the best now.'), T('Ikke si det til mamma.', 'Don’t tell mom.')] },
  { id: 'capy', bonus: ['warn', 0.02], throw: 'orange', how: { gems: 150 },
    name: T('Bare Rolig', 'Chill Bill'), kind: T('Kapybara', 'Capybara'), text: T('Ingenting haster. Aldri.', 'Nothing is urgent. Ever.'),
    get: T('Kjøp for 150 edelstener', 'Buy for 150 gems'), say: [T('…', '…'), T('Ok.', 'Ok.'), T('Pust ut.', 'Breathe out.')] },
];
export const PET_BY_ID = Object.fromEntries(PETS.map((p) => [p.id, p]));

// ---------- bonuser ----------
export const BONUS_TXT = {
  tap: T('+{n} % per trykk', '+{n}% per tap'),
  loot: T('+{n} % krigsbytte', '+{n}% war loot'),
  income: T('+{n} % inntekt', '+{n}% income'),
  offline: T('+{n} % mens du er borte', '+{n}% while you’re away'),
  bubble: T('+{n} % på myntene i byen', '+{n}% from coins in town'),
  army: T('+{n} % hærstyrke', '+{n}% army power'),
  happ: T('+{n} % når noe skjer i byen', '+{n}% from town events'),
  all: T('+{n} % inntekt og hærstyrke', '+{n}% income and army power'),
  troops: T('{n} % færre falne', '{n}% fewer fallen troops'),
  drop: T('+{n} % sjanse for powerup', '+{n}% powerup chance'),
  raid: T('+{n} % fra maiskanonen', '+{n}% from the corn cannon'),
  warn: T('+{n} % tid til å reagere', '+{n}% time to react'),
};
export const PET_MAX = 10;
const lvlOf = (s, id) => (s.pets && s.pets[id] && s.pets[id].l) || 0;
// Samlet bonus av en type, som et tillegg (0,12 = +12 %)
export function petBonus(s, kind) {
  let sum = 0;
  if (!s.pets) return sum;
  for (const p of PETS) { const l = lvlOf(s, p.id); if (l && (p.bonus[0] === kind || (p.bonus[0] === 'all' && (kind === 'income' || kind === 'army')))) sum += p.bonus[1] * l; }
  return sum;
}
export const petBonusPct = (p, lvl) => Math.round(p.bonus[1] * lvl * 100);

// ---------- mat og nivåer ----------
export const PET_NEED = [0, 2, 3, 4, 6, 8, 11, 15, 20, 26]; // godbiter fra nivå n til n + 1
export const PAT_MS = 3 * 3600e3; // et klapp gir en godbit hver tredje time
export const TREAT_PACK = { n: 10, gems: 15 };
export const petsOwned = (s) => PETS.filter((p) => lvlOf(s, p.id));
export const petLevel = lvlOf;
export const petNeed = (s, id) => { const l = lvlOf(s, id); return l > 0 && l < PET_MAX ? PET_NEED[l] - (s.pets[id].f || 0) : 0; };
export const canLevel = (s) => petsOwned(s).some((p) => { const n = petNeed(s, p.id); return n > 0 && n <= (s.treats || 0); });
// Godbiter deles bare ut når man har et dyr å gi dem til
export function addTreats(s, n) {
  if (!(n > 0) || !petsOwned(s).length) return 0;
  s.treats = (s.treats || 0) + n;
  return n;
}
// Gir dyret én godbit: 'fed', 'level' (det vokste) eller false
export function feedPet(s, id) {
  const p = s.pets && s.pets[id];
  if (!p || p.l >= PET_MAX || !(s.treats >= 1)) return false;
  s.treats--; p.f = (p.f || 0) + 1;
  s.stats.fed = (s.stats.fed || 0) + 1;
  if (p.f < PET_NEED[p.l]) return 'fed';
  p.l++; p.f = 0;
  return 'level';
}
export const patReady = (s, id, now = Date.now()) => !!(s.pets && s.pets[id]) && now - (s.pets[id].at || 0) >= PAT_MS;
export function patPet(s, id, now = Date.now()) {
  if (!s.pets || !s.pets[id]) return false;
  s.stats.pats = (s.stats.pats || 0) + 1;
  if (!patReady(s, id, now)) return 0;
  s.pets[id].at = now;
  return addTreats(s, 1);
}
export function buyTreats(s) {
  if ((s.gems || 0) < TREAT_PACK.gems || !petsOwned(s).length) return false;
  s.gems -= TREAT_PACK.gems; s.treats = (s.treats || 0) + TREAT_PACK.n;
  return true;
}

// ---------- hvem som dukker opp ----------
// gamle lagringer kan ha tatt området før sjefene fantes, så det teller også
const beat = (s, id) => (s.bosses && s.bosses[id]) > 0 || Object.keys(BOSSES).some((r) => BOSSES[r].id === id && s.conquered[r]);
const met = (s, h) => (h.won ? (s.stats.won || 0) >= h.won : h.boss ? beat(s, h.boss) : h.own ? (s.buildings[h.own[0]] || 0) >= h.own[1] : h.stat ? (s.stats[h.stat[0]] || 0) >= h.stat[1] : h.raid ? ((s.raid && s.raid.best) || 0) >= h.raid : false);
export const petReady = (s) => PETS.filter((p) => !lvlOf(s, p.id) && met(s, p.how));
// Hvor langt man er kommet mot dyret: [nå, trengs] eller null når det ikke er noe å telle
export function petProgress(s, p) {
  const h = p.how;
  if (h.own) return [Math.min(s.buildings[h.own[0]] || 0, h.own[1]), h.own[1]];
  if (h.stat) return [Math.min(s.stats[h.stat[0]] || 0, h.stat[1]), h.stat[1]];
  if (h.raid) return [Math.min((s.raid && s.raid.best) || 0, h.raid), h.raid];
  return null;
}
export function adopt(s, id) {
  if (!PET_BY_ID[id] || lvlOf(s, id)) return false;
  s.pets = { ...(s.pets || {}), [id]: { l: 1, f: 0, at: 0 } };
  if (!lvlOf(s, s.pet)) s.pet = id;
  return true;
}
export function buyPet(s, id) {
  const p = PET_BY_ID[id];
  if (!p || !p.how.gems || lvlOf(s, id) || (s.gems || 0) < p.how.gems) return false;
  s.gems -= p.how.gems;
  return adopt(s, id);
}
// ---------- i kamp ----------
export const petHit = (lvl) => 0.02 + 0.003 * lvl; // andel av det som trengs for å vinne, per kast
export const PET_FIRST_MS = 1700, PET_EVERY_MS = 3600;

// Et lagret spill: bare dyr som finnes, og bare gyldige nivåer
export function restorePets(d) {
  const out = {};
  if (d && typeof d === 'object') for (const p of PETS) {
    const x = d[p.id];
    if (!x || !(x.l >= 1)) continue;
    const l = Math.min(PET_MAX, Math.floor(x.l)), f = Number.isFinite(x.f) ? Math.max(0, Math.floor(x.f)) : 0;
    out[p.id] = { l, f: l >= PET_MAX ? 0 : Math.min(f, PET_NEED[l] - 1), at: Number.isFinite(x.at) ? x.at : 0 };
  }
  return out;
}

// ---------- andre tekster ----------
export const PET_TXT = {
  title: T('Dyrene dine', 'Your pets'),
  count: T('{n} av {m}', '{n} of {m}'),
  treats: T('Godbiter', 'Treats'),
  about: T('Alle dyrene gir bonusen sin hele tiden. Favoritten går ved hovedkvarteret og hjelper til i kamp.', 'Every pet gives its bonus all the time. Your favorite walks by the headquarters and helps in battle.'),
  earn: T('Godbiter får du når du vinner kamper, redder byen, tar det som skjer i byen og klapper dyrene.', 'You get treats by winning battles, saving the town, handling town events and petting your pets.'),
  feed: T('Mat', 'Feed'),
  level: T('Nivå {n}', 'Level {n}'),
  max: T('Utvokst', 'Fully grown'),
  fav: T('Favoritt', 'Favorite'),
  makeFav: T('Gjør til favoritt', 'Make favorite'),
  nowFav: T('{x} er favoritten din nå', '{x} is your favorite now'),
  arrive: T('Noen følger etter deg!', 'Someone is following you!'),
  arriveN: T('{n} dyr har flyttet inn!', '{n} pets have moved in!'),
  arriveTip: T('Trykk på dyrene i byen for å klappe og mate dem.', 'Tap the pets in town to pet and feed them.'),
  home: T('Ta den med hjem', 'Take it home'),
  homeN: T('Velkommen hjem', 'Welcome home'),
  up: T('{x} er på nivå {n}!', '{x} reached level {n}!'),
  upTag: T('Nivå {n}!', 'Level {n}!'), scarfTag: T('Nytt skjerf!', 'New scarf!'), capeTag: T('Ny kappe!', 'New cape!'), crownTag: T('Krone!', 'A crown!'), // på flisa i samlingen
  gotScarf: T('{x} har fått skjerf', '{x} got a scarf'),
  gotCape: T('{x} har fått kappe', '{x} got a cape'),
  gotCrown: T('{x} er utvokst og har fått krone', '{x} is fully grown and got a crown'),
  noTreats: T('Ingen godbiter igjen', 'No treats left'),
  pack: T('{n} godbiter', '{n} treats'),
  helps: T('{x} hjelper!', '{x} helps!'),
  locked: T('Ikke funnet ennå', 'Not found yet'),
  all: T('Se alle dyrene', 'See all pets'),
  close: T('Lukk', 'Close'),
  patLabel: T('Klapp {x}', 'Pet {x}'),
};
