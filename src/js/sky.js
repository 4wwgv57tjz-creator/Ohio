// Døgnet og været over byen. Klokka går bare mens man står på basen, og alt er lag som tones inn og ut,
// så det koster nesten ingenting å tegne. I rommet er det alltid natt, og der gjør vi ingenting.
const PHASES = [['day', 150], ['dusk', 15], ['night', 85], ['dawn', 15]];
const PHASE_ID = PHASES.map((p) => p[0]);

// det generalen sier når lyset eller været skifter (Drip har sine egne i voice.js)
const V = (nb, en) => ({ nb, en });
export const SKY_SAY = {
  night: [V('Mørkt nå. Perfekt for hemmelige planer.', 'Dark now. Perfect for secret plans.'), V('Fienden sover. Det gjør ikke vi.', 'The enemy sleeps. We do not.'), V('Hvem skrudde av sola?', 'Who switched off the sun?')],
  rain: [V('Regn! Bra for maisen. Dårlig for frisyren.', 'Rain! Good for the corn. Bad for the hair.'), V('Kanonene får seg en dusj.', 'The cannons are getting a shower.')],
  snow: [V('Snø! Alle mann lager snøgeneral.', 'Snow! Everyone builds a snow general.'), V('Snø. Fienden kan aldri finne oss nå.', 'Snow. The enemy will never find us now.')],
  bow: [V('En regnbue. Den er vår nå.', 'A rainbow. It is ours now.'), V('Send noen til enden av den. Det skal ligge gull der.', 'Send someone to the end of it. There should be gold.')],
};

export function createSky(api) {
  let i = 0, left = 45 + Math.random() * 60; // det er alltid dag når man åpner spillet
  let wet = '', wetLeft = 0, wetWait = 110 + Math.random() * 120, bow = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function apply() {
    const a = api.app();
    if (!a) return;
    const sky = api.space() ? 'space' : PHASES[i][0], w = api.space() ? '' : wet, b = !w && bow > 0 && sky === 'day' ? '1' : '';
    if (a.dataset.sky !== sky) { a.dataset.sky = sky; api.changed?.(); }
    if (a.dataset.wet !== w) a.dataset.wet = w;
    if ((a.dataset.bow || '') !== b) a.dataset.bow = b;
  }
  function setWet(kind, secs = rnd(28, 45)) { wet = kind; wetLeft = kind ? secs : 0; if (kind) bow = 0; apply(); if (kind) api.say?.(kind); }
  function tick(dt) {
    if (api.space()) return;
    left -= dt;
    if (left <= 0) { i = (i + 1) % PHASES.length; left = PHASES[i][1]; apply(); if (PHASES[i][0] === 'night') api.say?.('night'); }
    if (wet) {
      wetLeft -= dt;
      if (wetLeft <= 0) { const rain = wet === 'rain'; wet = ''; wetWait = rnd(190, 330); bow = rain ? 26 : 0; apply(); if (bow && PHASES[i][0] === 'day') api.say?.('bow'); }
    } else {
      wetWait -= dt;
      if (bow > 0) { bow -= dt; if (bow <= 0) apply(); }
      if (wetWait <= 0) setWet(api.snowy() ? 'snow' : 'rain');
    }
  }
  return {
    tick, apply, setWet,
    set(id) { const k = PHASE_ID.indexOf(id); if (k >= 0) { i = k; left = PHASES[k][1]; apply(); } },
    bow() { wet = ''; bow = 26; apply(); },
    phase: () => PHASES[i][0],
    night: () => PHASES[i][0] === 'night',
    wet: () => wet,
  };
}
