// Spilltester i en ekte nettleser. Hver test spiller i sitt eget vindu, og flere går samtidig.
// Kjør: npm run build && npm run test:play            (alle)
//       npm run test:play -- kamper musikk            (bare noen)
//       BILDER=mappe npm run test:play -- skjermer    (lagrer skjermbilder også)
//       GAME=dist/artifact.html npm run test:play     (en annen versjon: en fil eller en adresse)
// Krever Playwright: npm i -g playwright && npx playwright install chromium
const path = require('path'), fs = require('fs'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Fant ikke Playwright. Installer med: npm i -g playwright && npx playwright install chromium'); process.exit(2); }
const GAME = process.env.GAME || path.join(__dirname, '..', '..', 'docs', 'index.html');
let PAGE = GAME;
// Filer deles ut over http, slik spillerne får dem. (For sider åpnet rett fra disk mister Chromium av og til
// localStorage når siden lastes på nytt, også på en helt tom side.)
const serve = () => new Promise((done) => {
  if (/^https?:/.test(GAME)) return done(null);
  const file = path.resolve(GAME.replace(/^file:\/\//, ''));
  if (!fs.existsSync(file)) { console.log(`Fant ikke ${file}. Kjør «npm run build» først.`); process.exit(2); }
  const srv = http.createServer((q, r) => {
    if (q.url.split(/[?#]/)[0] !== '/') { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); fs.createReadStream(file).pipe(r);
  });
  srv.listen(0, '127.0.0.1', () => { PAGE = `http://127.0.0.1:${srv.address().port}/`; done(srv); });
});
const SHOTS = process.env.BILDER || '';
const SAVE_KEY = 'totw-ohio-save-v1';
const FIRST = ['lima', 'midwest', 'caribbean', 'colombia', 'norden', 'moon', 'zorg'];
const BOSSES = ['columbus', 'capital', 'greenland', 'brasil', 'antarctica', 'pluto', 'mothership'];
const SONGS = ['ohio', 'usa', 'na', 'sa', 'world', 'solar', 'galaxy'];
const TABS = ['base', 'build', 'army', 'map', 'shop', 'top'];

// ---------- hjelpere ----------
class Play {
  constructor(name) { this.name = name; this.lines = []; this.bad = 0; this.errors = []; }
  ok(what, cond, extra = '') { if (!cond) this.bad++; this.lines.push(`   ${cond ? 'ok  ' : 'FEIL'} ${what}${extra !== '' && (!cond || process.env.ALT) ? '  → ' + extra : ''}`); return cond; }
  async open({ size = '390x664', lang = 'nb', hash = '#debug&noauto', save = null, calm = false } = {}) {
    const [width, height] = size.split('x').map(Number);
    this.b = await chromium.launch();
    this.ctx = await this.b.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion: calm ? 'reduce' : 'no-preference', deviceScaleFactor: SHOTS ? 2 : 1, serviceWorkers: 'block' });
    if (save) await this.ctx.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [SAVE_KEY, JSON.stringify(save)]);
    this.size = size; this.w = width; this.h = height; this.lang = lang;
    const p = (this.p = await this.ctx.newPage());
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => this.errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) this.errors.push(m.text()); });
    await p.goto(PAGE + hash);
    await p.waitForFunction(() => window.__ohio);
    return p;
  }
  wait(ms) { return this.p.waitForTimeout(ms); }
  run(f, a) { return this.p.evaluate(f, a); }
  state(f = '') { return this.run((f) => { const s = window.__ohio.state(); return f ? s[f] : s; }, f); }
  async shot(n) { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await this.p.screenshot({ path: path.join(SHOTS, `${this.name}-${n}.png`) }); } }
  // lukker vinduer slik en spiller gjør det, og fjerner dem som ikke har lukkeknapp
  clear() { return this.run(() => { for (let i = 0; i < 6; i++) { const m = [...document.querySelectorAll('.modal-back')].pop(); if (!m) break; const c = m.querySelector('[data-action="close"], [data-action="collect"], [data-action="note-ok"], [data-action="goto-build"]'); if (c) c.click(); m.remove(); } }); }
  async start({ gen = 'drip', name = 'Lima', stay = false } = {}) {
    const p = this.p;
    if (this.lang === 'en') await p.click('[data-action="intro-lang"][data-lang="en"]');
    await p.click(`[data-action="intro-general"][data-id="${gen}"]`);
    await p.fill('#village-name', name);
    await p.click('[data-action="intro-start"]');
    if (!stay) await p.click('.era-intro [data-action="close"]'); // tegneserien kan hoppes over med en gang
  }
  // rett inn i kapittel e med noen bygninger og tropper
  async chapter(e, extra = {}) {
    await this.run(([e, extra]) => {
      const o = window.__ohio; o.era(e); const s = o.state();
      s.tut = 9; s.stats.won = 9; s.settings.vibrate = false;
      const b = ['corn', 'cow', 'gas', 'factory', 'oil', 'burger', 'bank', 'coffee', 'goldmine', 'tech', 'rocketbase', 'mooncheese', 'asteroid', 'antimatter', 'dyson'], n = [3, 5, 7, 9, 11, 13, 15][e];
      s.buildings = Object.fromEntries(b.slice(0, n).map((id, i) => [id, Math.max(2, 34 - i * 2)]));
      s.units = { militia: 30, hunter: 24, truck: 16, ...(e > 0 ? { soldier: 20, tank: 11, heli: 6 } : {}), ...(e > 1 ? { jet: 9, ship: 5 } : {}) };
      s.money = 4000 * 40 ** e; Object.assign(s, extra); o.town(); o.render();
    }, [e, extra]);
    await this.clear();
  }
  // en kamp fra start til man er tilbake i spillet
  async fight(id, power, { watch = 350 } = {}) {
    const p = this.p, err = await this.run(([id, k]) => window.__ohio.fight(id, k), [id, power]);
    if (err) throw new Error(`${id}: ${err}`);
    await this.wait(watch);
    await p.locator('.battle [data-ab="skip"]').click({ force: true });
    await p.waitForSelector('.battle .result-card', { timeout: 9000 });
    await this.wait(650);
    const card = await this.run(() => { const c = document.querySelector('.result-card'), r = c.getBoundingClientRect(); return { win: c.classList.contains('win'), stars: c.querySelectorAll('.result-stars .on').length, text: c.innerText.replace(/\s+/g, ' '), fits: r.top >= -50 && r.bottom <= innerHeight }; });
    await this.shot('kort-' + id);
    await p.locator('[data-action="battle-done"]').click({ force: true });
    await this.wait(250);
    return card;
  }
  async done() { this.ok('ingen feil i konsollen', !this.errors.length, this.errors.slice(0, 3).join(' | ')); await this.b?.close(); }
}

// Ser etter ting som stikker utenfor skjermen, knapper med avkuttet tekst og tekst som ikke er ferdig utfylt
const lint = () => {
  const out = [], W = innerWidth, seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const scr = document.querySelector('.screen:not([hidden])'), roots = [...document.querySelectorAll('.modal-back, .hud, .tabbar, nav'), scr].filter(Boolean);
  if (document.documentElement.scrollWidth > W) out.push(`siden er ${document.documentElement.scrollWidth} px bred`);
  if (scr && scr.scrollWidth > scr.clientWidth + 1) out.push(`skjermen ruller sidelengs (${scr.scrollWidth}/${scr.clientWidth})`);
  for (const root of roots) {
    const txt = root.innerText || '';
    const m = txt.match(/undefined|NaN|\[object|\{\w+\}|null/); if (m) out.push(`«${m[0]}» i teksten: ${txt.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ')}`);
    for (const b of root.querySelectorAll('.btn, .buy-btn, .chip, .mode-switch button, .tab')) {
      if (!seen(b)) continue;
      const r = b.getBoundingClientRect();
      if (r.left < -1 || r.right > W + 1) { if (!b.closest('.town, .hscroll, [data-scroll-x]') && getComputedStyle(b.parentElement).overflowX !== 'auto') out.push(`knapp utenfor kanten: ${b.innerText.trim().slice(0, 30)} (${Math.round(r.left)}–${Math.round(r.right)})`); }
      if (b.scrollWidth > b.clientWidth + 3) out.push(`avkuttet knapp: ${b.innerText.trim().replace(/\s+/g, ' ').slice(0, 30)} (${b.scrollWidth}/${b.clientWidth})`);
    }
  }
  return [...new Set(out)];
};

// ---------- testene ----------
const TESTS = {
  // En helt ny spiller følger generalen fra første trykk til Lima er tatt
  async forste(T, size, lang) {
    const p = await T.open({ size, lang, hash: '#debug' });
    const intro = await T.run(() => { const m = document.querySelector('.intro-modal'), r = document.querySelector('[data-action="intro-start"]').getBoundingClientRect(); return { roll: m.scrollHeight - m.clientHeight, end: r.bottom, H: innerHeight, focus: document.activeElement?.id }; });
    T.ok('startskjermen får plass uten rulling', intro.roll <= 0 && intro.end <= intro.H, JSON.stringify(intro));
    T.ok('tastaturet spretter ikke opp av seg selv', intro.focus !== 'village-name');
    await T.start({ name: 'Maisby' }); await T.wait(400);
    const hq = await p.locator('#hq').boundingBox();
    const tap = async (n) => { for (let i = 0; i < n; i++) { await p.locator('#hq').dispatchEvent('pointerdown', { clientX: hq.x + hq.width / 2, clientY: hq.y + hq.height / 2, pointerType: 'touch' }); await T.wait(40); } };
    await tap(8);
    T.ok('åtte trykk: neste steg er å bygge', (await T.state('tut')) === 1);
    await p.click('#tab-build'); await p.click('[data-action="buy"][data-id="corn"]'); await T.wait(150);
    T.ok('maisåker kjøpt: neste steg er hæren', (await T.state('tut')) === 2);
    for (let i = 0; i < 8 && (await T.state('tut')) === 2; i++) { await p.click('#tab-base'); await tap(16); await p.click('#tab-army'); for (let k = 0; k < 3; k++) await p.locator('[data-action="buy"][data-id="militia"]').click({ force: true }); await T.wait(120); }
    T.ok('nok milits: klar for kamp', (await T.state('tut')) === 3);
    await p.click('#tab-map'); await T.wait(500);
    await p.locator('#map-attack [data-action="attack"]').click({ force: true });
    await p.locator('#deploy [data-dep="auto"]').click({ force: true });
    await p.locator('#deploy [data-dep="go"]').click({ force: true });
    await p.waitForSelector('.battle [data-ab="skip"]'); await T.wait(600);
    await p.locator('.battle [data-ab="skip"]').click({ force: true });
    await p.waitForSelector('.battle .result-card'); await T.wait(650);
    await p.locator('[data-action="battle-done"]').click({ force: true }); await T.wait(900);
    const s = await T.state(); T.ok('Lima er tatt', !!s.conquered.lima);
    T.ok('ingen ukjente tekster', !(await T.run(lint)).length, (await T.run(lint)).join(' | '));
  },
  // Alle faner i alle kapitler: ingenting stikker ut, er avkuttet eller mangler tekst
  async skjermer(T, size, lang) {
    const p = await T.open({ size, lang }); await T.start({ gen: 'buckeye' });
    const bad = [], foreign = [];
    for (let e = 0; e < 7; e++) {
      await T.chapter(e, { prestige: e === 6 ? 2 : 0 });
      for (const tab of TABS) {
        await p.click('#tab-' + tab); await T.wait(120);
        for (const x of await T.run(lint)) bad.push(`kapittel ${e + 1} ${tab}: ${x}`);
        if (lang === 'en') { const m = (await T.run(() => document.querySelector('.screen:not([hidden])').innerText)).match(/[^\n]*[æøåÆØÅ][^\n]*/); if (m) foreign.push(`${tab}: ${m[0].slice(0, 60)}`); }
        if (e === 1 || e === 6) await T.shot(`${size}-${lang}-${e + 1}-${tab}`);
      }
    }
    T.ok('alt får plass, og alle tekster er utfylt', !bad.length, [...new Set(bad)].slice(0, 8).join(' | '));
    if (lang === 'en') T.ok('ingen norske ord på engelsk', !foreign.length, [...new Set(foreign)].slice(0, 5).join(' | '));
  },
  // Seier og tap i alle kapitler
  async kamper(T, size, lang) {
    await T.open({ size, lang }); await T.start({ gen: lang === 'en' ? 'zorgon' : 'drip' });
    for (let e = 0; e < 7; e++) {
      await T.chapter(e);
      if (e % 2 === (lang === 'en' ? 1 : 0)) {
        const id = e ? FIRST[e] : 'cleveland'; // Lima er så liten at én jeger slår den
        const lost = await T.fight(id, 0.12), s = await T.state();
        T.ok(`kapittel ${e + 1}: tap svekker fienden, og området er ikke tatt`, !lost.win && !s.conquered[id] && s.damage[id] > 0, lost.text.slice(0, 90)); await T.clear();
      }
      const won = await T.fight(FIRST[e], 6), s = await T.state();
      T.ok(`kapittel ${e + 1}: overmakt gir seier og stjerner`, won.win && won.stars >= 2 && !!s.conquered[FIRST[e]], `${won.stars} stjerner: ${won.text.slice(0, 90)}`);
      T.ok(`kapittel ${e + 1}: kortet får plass`, won.fits);
      if (lang === 'en') T.ok(`kapittel ${e + 1}: kortet er på engelsk`, !/[æøå]/i.test(won.text), won.text.slice(0, 120));
      await T.clear();
    }
  },
  // Sjefene: slipper alltid noe, og kapitlet er ferdig når sjefen er slått
  async sjefer(T, from, to) {
    const p = await T.open(); await T.start({ gen: 'drip' });
    for (let e = Number(from); e < Number(to); e++) {
      await T.chapter(e);
      await T.run((e) => { const o = window.__ohio, s = o.state(); o.win(1); s.settings.sound = false; }, e);
      const before = await T.run(() => { const s = window.__ohio.state(); return { pu: Object.values(s.pu.inv).reduce((a, n) => a + n, 0), crates: Object.values(s.crates.inv).reduce((a, n) => a + n, 0) }; });
      const won = await T.fight(BOSSES[e], 5, { watch: 1300 });
      const s = await T.run(() => { const s = window.__ohio.state(); return { pu: Object.values(s.pu.inv).reduce((a, n) => a + n, 0), crates: Object.values(s.crates.inv).reduce((a, n) => a + n, 0), bosses: s.bosses }; });
      T.ok(`${BOSSES[e]}: seier gir powerup og kasse`, won.win && s.pu === before.pu + 1 && s.crates === before.crates + (e < 6 ? 2 : 1), // sjefens kasse, og gullkassa man får for et ferdig kapittel
        JSON.stringify([before, s]));
      T.ok(`${BOSSES[e]}: kapitlet er ferdig`, await p.locator('.modal-back').count() > 0, await T.run(() => document.querySelector('.modal')?.innerText.slice(0, 80)));
      await T.clear();
    }
  },
  // Oppdrag og trofeer
  async oppdrag(T) {
    const p = await T.open(); await T.start();
    await T.run(() => { const s = window.__ohio.state(); s.tut = 9; s.money = 4000; s.buildings = { corn: 3 }; window.__ohio.render(); }); await T.wait(1200);
    T.ok('tre oppdrag', (await T.run(() => window.__ohio.goals())).list.length === 3);
    await p.click('#tab-build'); for (let i = 0; i < 5; i++) await p.click('[data-action="buy"][data-id="corn"]');
    await T.wait(1200); T.ok('beskjed når oppdraget er klart', (await p.locator('.toast.gold').count()) > 0);
    await p.click('#tab-base'); await T.wait(300);
    const g0 = await T.state('gems'); await p.locator('.goal-strip.done').click({ force: true }); await T.wait(300);
    const g = await T.run(() => window.__ohio.goals()); T.ok('edelstener og nytt oppdrag', (await T.state('gems')) > g0 && g.done === 1 && g.list.length === 3, JSON.stringify(g));
    await T.run(() => { Object.assign(window.__ohio.state().stats, { taps: 2600, crits: 70, won: 34, stars3: 12, bubbles: 40 }); window.__ohio.state().bosses = { goose: 1, eagle: 1 }; });
    const inc = await T.run(() => window.__ohio.income()); await T.wait(1300);
    T.ok('nye trofeer gir varsel og mer inntekt', (await p.locator('.trophy-toast').count()) === 1 && (await T.run(() => window.__ohio.income())) > inc);
    const news = () => p.locator('.trophy-toast small').innerText().catch(() => ''), was = await news();
    await T.run(() => window.__ohio.fight('lima', 6)); await T.wait(60); T.ok('beskjeden dekker ikke kampen', (await p.locator('.toast').count()) === 0);
    await p.locator('.battle [data-ab="skip"]').click({ force: true }); await p.waitForSelector('.result-card'); await T.wait(650); await p.locator('[data-action="battle-done"]').click({ force: true });
    await p.waitForSelector('.trophy-toast', { timeout: 2500 }).catch(() => {}); const now = await news(), num = (x) => Number((x.match(/\d+/) || [1])[0]);
    T.ok('trofeene vises igjen etter kampen', !!now && num(now) >= num(was), `${was} → ${now}`); await T.clear();
    // knappen ser ulik ut på høye og lave skjermer
    await T.run(() => document.querySelector('[data-action="goals"]').click()); await T.wait(300); await p.locator('[data-action="goals-tab"][data-tab="trophies"]').click(); await T.wait(300);
    T.ok('trofeskapet viser vunne trofeer', (await T.run(() => Object.keys(window.__ohio.state().trophies).length)) >= 6 && !(await T.run(lint)).length, (await T.run(lint)).join(' | '));
    await T.shot('skap');
  },
  // Riktig låt til riktig tid
  async musikk(T) {
    const p = await T.open(), mu = () => T.run(() => window.__ohio.music());
    T.ok('stille på startskjermen', (await mu()).playing === '');
    await T.start();
    for (let e = 0; e < 7; e++) { await T.chapter(e); await T.wait(1150); const m = await mu(); T.ok(`kapittel ${e + 1} spiller ${SONGS[e]}`, m.playing === SONGS[e], m.playing); }
    for (const [e, id, song] of [[0, 'dayton', 'battle'], [5, 'mars', 'space'], [0, 'columbus', 'boss']]) {
      await T.chapter(e); const err = await T.run((id) => window.__ohio.fight(id, 2), id); await T.wait(350);
      T.ok(`${id}: ${song}`, (await mu()).playing === song, err || (await mu()).playing);
      await p.locator('.battle [data-ab="skip"]').click({ force: true }); await p.waitForSelector('.battle .result-card'); T.ok('stille på resultatkortet', (await mu()).playing === ''); await T.wait(650);
      await p.locator('[data-action="battle-done"]').click({ force: true }); await T.wait(200); await T.clear();
    }
    await T.chapter(1); await p.locator('[data-action="settings"]').first().click(); await p.click('[data-key="music"]'); T.ok('kan slås av', !(await mu()).on && (await mu()).playing === '');
    await p.click('[data-key="sound"]'); await p.click('[data-key="music"]'); await T.wait(150); T.ok('kan spille selv om lydeffektene er av', (await mu()).playing === 'usa', JSON.stringify(await mu()));
  },
  // Ohio-Posten: stativet, avisa, varselet etter seier og utklippet på kartet
  async avis(T, size, lang) {
    const p = await T.open({ size, lang }); await T.start(); await T.chapter(0); await T.wait(300);
    T.ok('ny utgave i stativet', (await p.locator('.paper-box.fresh').count()) === 1);
    await p.locator('.paper-box').click({ force: true }); await T.wait(500);
    const fit = () => T.run(() => { const m = document.querySelector('.newspaper'); return m ? m.scrollHeight - m.clientHeight : 99; });
    T.ok('avisa åpnes og får plass', (await fit()) <= 0, await fit()); await T.shot('avis-' + size);
    await p.locator('.newspaper .btn').click(); await T.wait(150); T.ok('utgaven er lest', (await p.locator('.paper-box.fresh').count()) === 0);
    await T.fight('lima', 6); await p.waitForSelector('.paper-toast', { timeout: 12000 }); T.ok('overskrift etter seier', /Lima/.test(await p.locator('.paper-toast').innerText()));
    await p.locator('.paper-toast .news-clip').click(); await T.wait(300); T.ok('trykk på overskriften åpner avisa', (await p.locator('.newspaper').count()) === 1); await p.locator('.newspaper .btn').click();
    await p.click('#tab-map'); await T.wait(500); const r = await p.locator('#map-svg [data-id="lima"]').first().boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await T.wait(300);
    T.ok('utklipp på kartet', (await p.locator('#region-sheet .news-clip').count()) === 1);
    let hit = 0; await p.click('#tab-base'); for (let i = 0; i < 12; i++) { await T.wait(120); hit += await T.run(() => { const r = document.querySelector('.paper-box').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && e.closest('.paper-box') ? 1 : 0; }); }
    T.ok('ingen innbyggere stjeler trykket', hit === 12, hit + '/12');
  },
  // Hold inne for å kjøpe, og merket på beste kjøp
  async kjop(T) {
    const p = await T.open(); await T.start(); await T.chapter(0, { buildings: { corn: 7, cow: 4, gas: 2 }, money: 3000 });
    const own = () => T.run(() => window.__ohio.state().buildings.corn), rich = () => T.run(() => { window.__ohio.state().money = 1e9; });
    await p.click('#tab-build'); await T.wait(300); T.ok('ett kort er beste kjøp', (await p.locator('.screen:not([hidden]) .best-tag').count()) === 1);
    const b = p.locator('.screen:not([hidden]) .buy-btn[data-id="corn"]'), bx = await b.boundingBox(), x = bx.x + bx.width / 2, y = bx.y + bx.height / 2; await rich();
    const a0 = await own(); await p.mouse.move(x, y); await p.mouse.down(); await T.wait(1400); await p.mouse.up(); const a1 = await own(); await T.wait(400);
    T.ok('hold inne kjøper mange', a1 - a0 >= 6, `${a0} → ${a1}`); T.ok('stopper når man slipper', (await own()) === a1);
    await b.click(); T.ok('ett trykk kjøper én', (await own()) === a1 + 1);
    const cdp = await T.ctx.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await T.wait(1200); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); const a2 = await own(); await T.wait(300);
    T.ok('virker med finger', a2 - a1 >= 5 && (await own()) === a2, `${a1} → ${a2}`);
    await T.run(() => { const s = window.__ohio.state(); s.buildings.corn = 10; s.money = 200; }); await T.wait(200); await p.mouse.down(); await T.wait(1100); await p.mouse.up(); T.ok('stopper når pengene er slutt', (await T.state('money')) >= 0);
    await T.wait(700); T.ok('ingen teller blir hengende', (await p.locator('#hold-n, .holding').count()) === 0);
    await p.click('#tab-army'); await T.wait(300); T.ok('beste kjøp i hæren', (await p.locator('.screen:not([hidden]) .best-tag').count()) === 1);
  },
  // Byen: tomter, panel, mynter og sveiping
  async byen(T) {
    const p = await T.open(); await T.start(); await T.chapter(0, { buildings: {}, money: 5000 }); await T.wait(300);
    T.ok('tre tomter til salgs og én som kommer', (await p.locator('.spot.sale').count()) === 3 && (await p.locator('.spot.soon').count()) === 1);
    await p.locator('.spot[data-id="corn"]').tap({ force: true }); await T.wait(300); await p.locator('#town-panel .buy-btn').tap(); await T.wait(300);
    T.ok('kjøpt på tomta, og huset står der', (await T.run(() => window.__ohio.state().buildings.corn)) === 1 && (await p.locator('.spot.own[data-id="corn"] .bld').count()) === 1);
    for (let i = 0; i < 4; i++) await p.locator('#town-panel .buy-btn').tap(); await T.wait(250); T.ok('fem åkrer gir to hus og ny tittel på bygda', (await p.locator('.spot[data-id="corn"] .bld').count()) === 2 && (await T.state('rank')) === 1);
    await p.locator('.town-panel .tp-x').tap(); T.ok('panelet lukkes', !(await p.locator('#town-panel').isVisible()));
    await p.waitForSelector('.coin-bub', { timeout: 9000 }); const m = await T.state('money'); await p.locator('.coin-bub').first().tap({ force: true }); await T.wait(200); T.ok('mynten gir penger', (await T.state('money')) > m);
    const cdp = await T.ctx.newCDPSession(p), off = () => T.run(() => document.querySelector('#town').scrollLeft);
    const swipe = async (x1, y1, x2, y2) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] }); for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + ((x2 - x1) * i) / 10, y: y1 + ((y2 - y1) * i) / 10 }] }); await T.wait(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await T.wait(450); };
    const o = await off(); await swipe(195, 330, 130, 334); T.ok('sveip på hovedkvarteret flytter ikke byen', Math.abs((await off()) - o) < 2); await swipe(370, 262, 120, 264); T.ok('sveip på byen flytter den', (await off()) - o > 100, (await off()) - o);
  },
  // Michigan angriper: alarmen, siktet, kortene, videoen som gir nye hjerter, premiene, og at ingenting kan gå tapt
  async michigan(T, size, lang) {
    const p = await T.open({ size, lang }); await T.start({ gen: lang === 'en' ? 'zorgon' : 'drip' }); await T.chapter(lang === 'en' ? 5 : 1, { trophies: {} }); await T.wait(500); await T.clear();
    const R = (c, a, b) => T.run(([c, a, b]) => window.__ohio.raid(c, a, b), [c, a, b]), W = Number(size.split('x')[0]);
    // alarmen: å la være koster ingenting
    const m0 = await T.state('money'); await R('alarm'); await T.wait(300); T.ok('alarmen vises', (await p.locator('.raid-alarm').innerText()).length > 20); T.ok('kanonen varsler', await p.locator('.cannon-spot.alarm').count() === 1);
    await R('end'); await T.wait(300); T.ok('å la være koster ingenting', !(await p.locator('.raid-alarm').count()) && (await T.state('money')) >= m0 && !(await R()));
    // på ordentlig: trykk på alarmen, sikt med fingeren
    await R('alarm'); await T.wait(500); await p.locator('.raid-alarm').click(); await T.wait(700); T.ok('trykk på alarmen starter forsvaret', !!(await R()) && await p.locator('.raid-hint').isVisible());
    const cd = await T.ctx.newCDPSession(p), touch = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', W * 0.2, 300); await T.wait(350); const left = (await R()).ang; await touch('touchMove', W * 0.5, 280); await touch('touchMove', W * 0.85, 300); await T.wait(450); const right = (await R()).ang; await touch('touchEnd');
    T.ok('kanonen følger fingeren', left < -1.75 && right > -1.4, `${left.toFixed(2)} → ${right.toFixed(2)}`); await T.wait(400); T.ok('hintet forsvinner', !(await p.locator('.raid-hint').isVisible()));
    // roboten sikter, vi velger kort med trykk
    await R('bot', { react: 0.12, err: 6 }); await R('speed', 5); const bad = []; let cards = 0, x;
    for (let i = 0; i < 300; i++) {
      x = await R(); if (!x || x.ended || x.cleared >= 5) break;
      if (x.panel === 'cards') { await T.wait(420); for (const q of await T.run(lint)) bad.push(q); const box = await p.locator('.raid-panel').boundingBox(); if (box.y < 0 || box.y + box.height > T.h) bad.push('kortene får ikke plass: ' + JSON.stringify(box)); if (lang === 'en') { const w = (await p.locator('.raid-panel').innerText()).match(/[^\n]*[æøåÆØÅ][^\n]*/); if (w) bad.push(w[0]); } await T.shot('kort' + x.wave); await p.locator('.raid-card').nth(i % 3).click(); cards++; await T.wait(450); }
      await T.wait(110);
    }
    T.ok('fem bølger redder byen', x && x.cleared === 5, JSON.stringify(x)); T.ok('ett kort etter hver bølge', cards === 4, cards); T.ok('kortene ser riktige ut', !bad.length, [...new Set(bad)].slice(0, 4).join(' | '));
    const g0 = await T.state('gems'), c0 = Object.values((await T.state('crates')).inv).reduce((a, n) => a + n, 0);
    await T.wait(1700); await p.locator('.rp-stop').click(); await T.wait(500); const end = await p.locator('.raid-panel.end').innerText(); T.ok('resultatet viser rekorden og premiene', /rekord|record/i.test(end) && /\+15/.test(end), end.replace(/\s+/g, ' ').slice(0, 160)); await T.shot('slutt'); if (lang === 'en') T.ok('resultatet er på engelsk', !/[æøå]/i.test(end));
    let s = await T.state(); T.ok('edelstener, kasse og rekord er lagret', s.gems === g0 + 25 && Object.values(s.crates.inv).reduce((a, n) => a + n, 0) === c0 + 1 && s.raid.best === 5 && s.raid.n === 1 && s.raid.saved === 1 && s.money > m0, JSON.stringify([s.gems - g0, s.raid]));
    await p.locator('[data-r="done"]').click(); await T.wait(500); T.ok('tilbake i byen', !(await p.locator('.raid').count()) && await p.locator('#hq').isVisible()); await T.clear();
    // øvelse fra kanonen: å tape koster ingenting, og en video gir tre nye hjerter
    await p.locator('.cannon-spot').click({ force: true }); await T.wait(300); T.ok('kanonen viser rekorden', /5/.test(await p.locator('.cannon-modal').innerText())); await p.locator('[data-action="raid-practice"]').click(); await T.wait(1100);
    await R('bot', { react: 9, err: 1 }); await R('wave', 12); await R('hurt', 4); const m1 = await T.state('money'); await R('speed', 6); for (let i = 0; i < 80 && (await R()).panel !== 'end'; i++) await T.wait(100);
    x = await R(); T.ok('når gjerdet ryker, er det slutt', x.ended && x.hearts === 0); await T.wait(450);
    if (await p.locator('[data-r="video"]').count()) { await p.locator('[data-r="video"]').click(); for (let i = 0; i < 90 && (await R()).ended; i++) { const b = p.locator('[data-action="ad-close"], .ad-close, [data-ad="close"], [data-ad="done"]'); if (await b.count()) await b.first().click({ timeout: 400 }).catch(() => {}); await T.wait(150); } x = await R(); T.ok('video gir nye hjerter', !x.ended && x.hearts > 0, JSON.stringify(x)); for (let i = 0; i < 80 && !(await R()).ended; i++) await T.wait(100); await T.wait(700); T.ok('videoen tilbys bare én gang', !(await p.locator('[data-r="video"]').count())); }
    await p.locator('[data-r="done"]').click(); await T.wait(400); s = await T.state(); T.ok('å tape koster ingenting', s.money >= m1 && s.raid.best >= 5 && s.raid.n === 2 && s.raid.saved === 1, JSON.stringify(s.raid)); T.ok('ingenting ligger igjen', !(await p.locator('.raid').count()) && !(await R()));
  },
  // en som trykker uten stans og ikke svarer innbyggeren, skal også få se det som skjer av seg selv
  async travel(T) {
    const p = await T.open({ size: '375x548', lang: 'nb', hash: '#debug' }); await T.start({ gen: 'buckeye' }); await T.chapter(0, { stats: { ...(await T.state('stats')), won: 1 } }); await T.clear();
    await T.run(() => { const s = window.__ohio.state(); window.__ohio.event('hunger'); s.ev.cur.at -= 60e3; window.__ohio.raid('wait', 999); });
    for (let i = 0; i < 30 && !(await p.locator('.daily-modal').count()); i++) await T.wait(100); await T.clear(); // den daglige bonusen kommer først
    const q = await p.locator('#hq').boundingBox(), x = q.x + q.width / 2, y = q.y + q.height * 0.6, tap = async () => { await p.touchscreen.tap(x, y); await T.wait(70); }, t0 = Date.now(); let n = 0;
    while (Date.now() - t0 < 26e3 && !(await p.locator('.pet-modal').count())) { await tap(); n++; }
    const secs = (Date.now() - t0) / 1000; T.ok('kjæledyret kommer selv om man trykker hele tiden', await p.locator('.pet-modal').count() === 1 && secs < 25, `${secs.toFixed(1)} s, ${n} trykk`); for (let i = 0; i < 12; i++) await tap(); T.ok('trykkene lukker ikke vinduet', await p.locator('.pet-modal').count() === 1); await p.locator('.pet-modal .btn').click(); await T.wait(300);
    await T.run(() => { window.__ohio.state().stats.won = 2; window.__ohio.raid('wait', 0.1); }); for (let i = 0; i < 160 && !(await p.locator('.raid-alarm').count()); i++) await T.wait(100); T.ok('alarmen kommer selv om innbyggeren ikke har fått svar', await p.locator('.raid-alarm').count() === 1 && await p.locator('.ev-citizen').count() === 1); await T.wait(700);
    await T.run(() => window.__ohio.goalDone(0)); await p.waitForSelector('.toast', { timeout: 6000 }); await T.wait(450); const a = await p.locator('.raid-alarm').boundingBox(), b = await p.locator('.toast').first().boundingBox(); T.ok('beskjedene dekker ikke alarmen', b.y >= a.y + a.height - 1, `alarm til ${Math.round(a.y + a.height)}, beskjed fra ${Math.round(b.y)}`); await T.shot('alarm');
    await p.click('#tab-build'); await T.wait(150); T.ok('ellers ligger de øverst', (await T.run(() => document.querySelector('#toasts').style.top)) === '');
    // og påfunnene kommer selv om man bare er innom basen et par sekunder om gangen
    await T.run(() => { window.__ohio.raid('end'); window.__ohio.raid('wait', 999); window.__ohio.happen('wait', 4); }); await p.click('#tab-base'); await T.wait(300); let seen = ''; for (let i = 0; i < 8 && !seen; i++) { await p.click('#tab-build'); await T.wait(900); await p.click('#tab-base'); for (let k = 0; k < 9 && !seen; k++) { await T.wait(200); seen = await T.run(() => { const h = window.__ohio.happening(); return h ? h.id || 'ja' : ''; }); } } T.ok('noe skjer i byen selv om man er på farten', !!seen, seen);
  },
  // dyrene: dukker opp av seg selv, kan klappes og mates, og favoritten hjelper til i kamp
  async dyr(T, size, lang) {
    const en = lang === 'en', p = await T.open({ size, lang, hash: en ? '#debug&noauto' : '#debug' }); await T.start({ gen: en ? 'buckeye' : 'drip' }); await T.chapter(en ? 2 : 0, { trophies: {} });
    const P = (...a) => T.run((a) => window.__ohio.pets(...a), a), bad = [], look = async (n) => { for (const q of await T.run(lint)) bad.push(`${n}: ${q}`); if (en) { const w = (await p.locator('.modal').last().innerText().catch(() => '')).match(/[^\n]*[æøåÆØÅ][^\n]*/); if (w) bad.push(`${n}: ${w[0]}`); } };
    // de dukker opp av seg selv når det er rolig i byen
    if (en) { await T.run(() => { const s = window.__ohio.state(); Object.assign(s.bosses, { goose: 1, eagle: 1, walrus: 1, toucan: 1, penguin: 1, glorp: 1, zorgon: 1 }); s.stats.hp_thief = 3; s.raid.best = 5; s.buildings.cow = 50; }); await P('welcome'); } else for (let i = 0; i < 60 && !(await p.locator('.pet-modal').count()); i++) { await T.wait(200); await T.run(() => { const m = [...document.querySelectorAll('.modal-back')].pop(); if (m && !m.querySelector('.pet-modal')) (m.querySelector('[data-action="close"], [data-action="note-ok"]') || { click() { m.remove(); } }).click(); }); }
    await p.waitForSelector('.pet-modal', { timeout: 4000 }); await T.wait(450); const want = en ? 11 : 1, btn = await p.locator('.pet-modal .btn').boundingBox();
    T.ok('dyrene melder seg', (await P()).treats >= 2 && Object.keys((await P()).pets).length === want, JSON.stringify(Object.keys((await P()).pets))); T.ok('knappen er synlig med en gang', btn && btn.y + btn.height <= T.h, JSON.stringify(btn)); await look('velkommen'); await T.shot('velkommen');
    await p.locator('.pet-modal .btn').click(); await T.wait(350); T.ok('og går i byen', await p.locator('.walker.pet').count() === want && await p.locator('.pet-strip').count() === 1 && !(await p.locator('.pet-modal').count()));
    // klapp: et vanlig trykk på dyret der det går
    await T.run(() => { window.__ohio.state().money = 10; }); const poke = () => T.run(() => { const r = document.querySelector('.walker.pet.fav .w-in').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.6, e = document.elementFromPoint(x, y); return { x, y, hit: !!e?.closest('.walker.pet'), top: (e?.className?.baseVal ?? e?.className) + '' }; });
    const t0 = (await P()).treats; let q = null; for (let i = 0; i < 12; i++) { q = await poke(); if (q.hit) { await p.touchscreen.tap(q.x, q.y); await T.wait(160); if (await p.locator('.walker.pet .say-pop').count()) break; } await T.wait(250); }
    T.ok('dyret svarer når man klapper det', await p.locator('.walker.pet .say-pop').count() === 1, JSON.stringify(q)); T.ok('og gir en godbit', (await P()).treats === t0 + 1, `${t0} → ${(await P()).treats}`); T.ok('panelet viser hvem det er', /1/.test(await p.locator('#town-panel .tp-body b').innerText()) && await p.locator('#town-panel .pet-feed').isVisible());
    await p.locator('.walker.pet.fav .w-in').evaluate((b) => b.click()); T.ok('bare én godbit per klapp i timen', (await P()).treats === t0 + 1);
    // mat: trykk og hold
    const id = (await P()).pet; await p.locator('#town-panel .pet-feed').click(); await p.locator('#town-panel .pet-feed').click(); await T.wait(120); let x = await P(); T.ok('to godbiter gir nivå 2', x.pets[id].l === 2 && x.treats === t0 - 1, JSON.stringify(x.pets[id]));
    await P('treats', 40); const hold = async (sel, ms) => { const b = await p.locator(sel).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await T.wait(ms); await p.mouse.up(); await T.wait(80); }; await hold('#town-panel .pet-feed', 1500); x = await P(); const left = x.treats; T.ok('hold inne for å mate mer', left < 37 && x.pets[id].l > 2, `${left} igjen, nivå ${x.pets[id].l}`); await T.wait(700); T.ok('og slipp for å slutte', (await P()).treats === left);
    await p.locator('#town-panel .tp-x').click(); await T.wait(100); T.ok('panelet lukkes', !(await p.locator('#town-panel').isVisible()));
    // samlingen
    await P('give', 'eagle', 6); await p.locator('.pet-strip').click(); await T.wait(450); T.ok('samlingen viser alle tolv', await p.locator('.pet-tile').count() === 12 && await p.locator('.pet-tile.locked').count() === 12 - Object.keys((await P()).pets).length); await look('samlingen'); await T.shot('samlingen');
    const l0 = (await P()).pets.eagle, k0 = (await P()).treats; await T.run(() => document.querySelector('.pet-tile[data-pet="eagle"]').scrollIntoView({ block: 'center' })); await T.wait(120); await hold('.pet-tile[data-pet="eagle"] .pet-feed', 1400); x = await P(); T.ok('mat i samlingen', x.treats < k0 - 2 && (x.pets.eagle.l > l0.l || x.pets.eagle.f > l0.f), JSON.stringify(x.pets.eagle)); T.ok('tallene følger med', (await p.locator('.pet-tile[data-pet="eagle"] .pet-feed span').innerText()).trim() === String(x.treats) && (await p.locator('.pets-top .pt-t').innerText()).trim() === String(x.treats));
    await p.locator('.pet-tile[data-pet="eagle"] .pt-star').click(); await T.wait(150); T.ok('ny favoritt', (await P()).pet === 'eagle' && await p.locator('.pet-tile.fav').count() === 1 && await p.locator('.walker.pet.fav[data-pet="eagle"]').count() === 1);
    await T.run(() => { window.__ohio.state().gems = 15; }); await p.locator('[data-action="pet-pack"]').click(); await T.wait(120); T.ok('pakken med godbiter', (await P()).treats === x.treats + 10 && (await T.state('gems')) === 0);
    await T.run(() => { window.__ohio.state().gems = 149; }); await p.locator('[data-action="pet-buy"]').click(); await T.wait(150); T.ok('kapybaraen er ikke gratis', !(await P()).pets.capy); await T.run(() => { window.__ohio.state().gems = 150; }); await p.locator('[data-action="pet-buy"]').click(); await T.wait(500); x = await P(); T.ok('men kan kjøpes', !!x.pets.capy && (await T.state('gems')) < 150 && await p.locator('.pet-modal').count() === 1 && !(await p.locator('.pets-modal').count())); await p.locator('.pet-modal .btn').click(); await T.wait(300);
    T.ok('ingenting stikker utenfor, og alt er oversatt', !bad.length, [...new Set(bad)].slice(0, 4).join(' | '));
    // favoritten kaster i kamp, og seieren gir en godbit
    const reg = en ? 'caribbean' : 'lima', tr = (await P()).treats; await T.run((r) => { window.__ammo = 0; new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.className === 'b-ammo') window.__ammo++; }))).observe(document.body, { childList: true, subtree: true }); window.__ohio.fight(r, 3); }, reg);
    await T.wait(900); T.ok('favoritten står på slagmarken', await p.locator('.b-pet').count() === 1); let thrown = 0; for (let i = 0; i < 40 && !thrown; i++) { await T.wait(200); thrown = await T.run(() => window.__ammo); } await T.wait(800); await p.locator('.battle [data-ab="skip"]').click({ force: true }).catch(() => {}); await p.waitForSelector('.battle .result-card', { timeout: 15000 }); await T.wait(900); T.ok('og kaster ting på fienden', thrown >= 1, thrown); T.ok('seieren gir en godbit', (await P()).treats === tr + 1 && (en ? /treat/ : /godbit/).test(await p.locator('.result-card').innerText()), `${tr} → ${(await P()).treats}`); await T.shot('kamp');
    await p.locator('[data-action="battle-done"]').click({ force: true }); await T.wait(300); await T.clear();
    // ved maiskanonen, og etter at siden er lastet på nytt
    await T.run(() => window.__ohio.raid('go')); await T.wait(700); T.ok('favoritten er med ved maiskanonen', !!(await T.run(() => window.__ohio.raid()))); await T.run(() => window.__ohio.raid('close')); await T.wait(300); await T.clear(); await T.wait(900); T.ok('ingenting ligger igjen', await T.run(() => document.querySelectorAll('.b-pet, .b-ammo, .pet-pop, .pet-modal').length) === 0);
    const before = await P(); await p.reload(); await p.waitForFunction(() => window.__ohio); await T.wait(500); await T.clear(); x = await P(); T.ok('dyrene er der fortsatt', JSON.stringify(x.pets) === JSON.stringify(before.pets) && x.pet === 'eagle' && x.treats === before.treats, JSON.stringify(x).slice(0, 200));
  },
  // tegneserien og kapittelskiftene: rutene dukker opp av seg selv, og kjeden fra sjef til nytt kapittel og nytt univers henger sammen
  async tegneserie(T, size, lang) {
    const en = lang === 'en', p = await T.open({ size, lang }); await T.start({ gen: en ? 'zorgon' : 'buckeye', stay: true }); await p.waitForSelector('.comic');
    const on = () => p.locator('.cx-panel.on').count(), btn = p.locator('.comic .btn'), title = async () => (await p.locator('.comic .h2').innerText()).trim(), close = async () => { await btn.click(); await T.wait(220); }, regions = (e) => T.run((e) => window.__ohio.ids(e), e);
    T.ok('man kan hoppe over med en gang', /Hopp over|Skip/i.test(await btn.innerText())); for (let i = 0; i < 45 && (await on()) < 4; i++) await T.wait(200); T.ok('rutene dukker opp av seg selv', (await on()) === 4); await T.wait(450); T.ok('og så er det bare å sette i gang', /La oss gå|Let.s go/i.test(await btn.innerText())); await T.shot('start');
    await close(); T.ok('byen venter', !(await p.locator('.comic').count()) && await p.locator('#hq').isVisible());
    await T.run(() => window.__ohio.comic(1)); for (let i = 0; i < 6; i++) { await p.locator('.cx-page').click({ position: { x: 90, y: 60 } }); await T.wait(50); } T.ok('et trykk viser neste rute', (await on()) === 5); await close();
    // alle stripene med alle generalene: ingenting stikker ut av rutene eller ligger oppå noe annet
    const bad = []; for (const g of ['drip', 'buckeye', 'zorgon']) for (let i = 0; i < 9; i++) {
      await T.run(([g, i]) => { window.__ohio.state().general = g; window.__ohio.render(); window.__ohio.comic(i, true); }, [g, i]); await T.wait(30);
      for (const q of await T.run((en) => { const out = [], m = document.querySelector('.modal.comic'); if (m.scrollHeight > m.clientHeight + 1) out.push('må rulles'); if (en && /[æøåÆØÅ]/.test(m.innerText)) out.push('ikke oversatt'); document.querySelectorAll('.cx-panel').forEach((q, n) => { const P = q.getBoundingClientRect(), l = [...q.querySelectorAll('.cx-say, .cx-cap')].map((e) => [e.textContent.slice(0, 18), e.getBoundingClientRect()]); l.forEach(([t, r], a) => { if (r.right > P.right + 1 || r.left < P.left - 1 || r.bottom > P.bottom + 1 || r.top < P.top - 1) out.push(`rute ${n + 1}: «${t}» stikker ut`); for (const [u, o] of l.slice(a + 1)) if (r.left < o.right && o.left < r.right && r.top < o.bottom && o.top < r.bottom) out.push(`rute ${n + 1}: «${t}» over «${u}»`); }); }); return out; }, en)) bad.push(`${g} ${i + 1}: ${q}`);
      await T.run(() => document.querySelector('.comic .btn').click());
    }
    T.ok('alle 27 sidene er ryddige', !bad.length, bad.slice(0, 5).join(' | '));
    // fra siste sjef i kapitlet til neste kapittel
    const own = async (e) => Object.fromEntries((await regions(e)).slice(0, -1).map((id) => [id, true])), last = async (e) => (await regions(e)).at(-1);
    await T.chapter(0, { conquered: await own(0), general: en ? 'zorgon' : 'buckeye' }); const w = await T.fight(await last(0), 5); T.ok('sjefen i kapittel 1 slått', w.win); await p.click('[data-action="era-next"]'); await p.waitForSelector('.comic', { timeout: 12000 }); T.ok('ny stripe før kapittel 2', (await title()) === 'USA', await title()); await close();
    T.ok('så er man på kartet til neste kapittel', (await T.state('era')) === 1 && await p.locator('#scr-map').isVisible()); await T.clear();
    await p.click('[data-action="mapview"][data-view="tree"]'); await T.wait(250); T.ok('snakkebobler på reisen for det man har lest', await p.locator('.tree-comic').count() === 2); await p.locator('.tree-comic').first().click(); await T.wait(200); T.ok('stripa kan leses om igjen', await p.locator('.comic.still .cx-panel').count() === 5 && /Lukk|Close/.test(await btn.innerText())); await close();
    // siste sjef: slutten, et nytt univers og forfra igjen
    await p.click('#tab-base'); await T.chapter(6, { conquered: await own(6) }); const z = await T.fight(await last(6), 5, { watch: 1200 }); T.ok('siste sjef slått', z.win); await p.waitForSelector('.comic', { timeout: 6000 }); T.ok('slutten får sin egen stripe', /Slutten|The end/i.test(await title()), await title()); await T.shot('slutten'); await close();
    await p.waitForSelector('.final-logo'); await p.click('[data-action="prestige-ask"]'); await T.wait(200); await p.click('[data-action="prestige"]'); await T.wait(350); await p.locator('.modal.celebrate [data-action="close"]').last().click(); await p.waitForSelector('.comic'); T.ok('og det nye universet også', /Nytt univers|New universe/i.test(await title()), await title()); await close();
    const s = await T.state(); T.ok('et nytt univers', s.prestige === 1 && s.era === 0 && !s.finished && !Object.keys(s.conquered).length); await T.clear(); await p.click('#tab-map'); await T.wait(150); if (!(await p.locator('.tree-comic').count())) await p.click('[data-action="mapview"][data-view="tree"]'); await T.wait(200); T.ok('nå kan hele tegneserien leses om igjen', await p.locator('.tree-comic').count() === 9);
  },
  // vriene i kampene: forklares første gang, kan aldri snu en kamp man har fått lovet, og kan spilles med vanlige trykk
  async vrier(T, ids, lang) {
    const p = await T.open({ lang }); await T.start(); const S0 = { cows: ['toledo', 0], drops: ['midwest', 1], ice: ['alaska', 1], monkey: ['colombia', 3], wall: ['peru', 3], meteors: ['moon', 5], bubble: ['zorg', 6] };
    // styrken der spillet akkurat lover 100 %
    const sure = (id) => T.run((id) => { for (let w = 1; w < 6; w += 0.05) if (window.__ohio.army(id, w) >= 1) return w; return 6; }, id);
    const hp = () => T.run(() => parseFloat(document.querySelector('.bbar.me .bbar-fill')?.style.width) || 0);
    const back = async () => { await T.wait(600); await p.locator('[data-action="battle-done"]').click({ force: true }); await T.wait(250); await T.clear(); };
    for (const id of ids.split(',')) {
      const [reg, e] = S0[id]; await T.chapter(e, { conquered: {}, damage: {} });
      T.ok(`${id}: området har vrien`, (await T.run((r) => window.__ohio.twist(r), reg)) === id);
      // uten å gjøre noe
      const w = await sure(reg); await T.run(([r, w]) => window.__ohio.fight(r, w), [reg, w]); await T.wait(300);
      const card = await T.run(() => document.querySelector('.tw-intro')?.innerText || ''); T.ok(`${id}: forklares første gang`, card.length > 40 && (lang !== 'en' || !/[æøå]/i.test(card)), card.replace(/\s+/g, ' ').slice(0, 120));
      await p.waitForSelector('.battle .result-card', { timeout: 25000 }); T.ok(`${id}: 100 % er 100 %, også når man ikke gjør noe`, !!(await T.state('conquered'))[reg], 'styrke ' + w.toFixed(2)); await back();
      // med trykk
      await T.chapter(e, { conquered: {}, damage: {} }); await T.run(([r, w]) => window.__ohio.fight(r, w), [reg, w]); const seen = {}; let cow = null;
      for (let i = 0; i < 260 && !(await p.locator('.battle .result-card').count()); i++) {
        const q = await T.run((id) => {
          const l = [...document.querySelectorAll('.battle .tw-item:not(.gone):not(.got):not(.back), .battle .tw-monkey, .battle .target:not(.hit):not(.gone):not(.closed)')].filter((b) => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return r.width > 8 && x > 6 && x < innerWidth - 6 && document.elementFromPoint(x, y)?.closest('button') === b; });
          const b = l.find((b) => b.matches('.tw-item, .tw-monkey')) || l[0]; if (!b) return null; const r = b.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2, k: (b.className.match(/tw-(cow|drop|monkey|wall|meteor)/) || (b.matches('.iced:not(.cracked)') ? ['', 'ice'] : b.matches('.bubbled') ? ['', 'open'] : ['', 'target']))[1] };
        }, id);
        if (q) { const h = q.k === 'cow' && !cow ? await hp() : 0; await p.touchscreen.tap(q.x, q.y); seen[q.k] = (seen[q.k] || 0) + 1; if (h) cow = [h, await hp()]; }
        await T.wait(80);
      }
      const key = { cows: 'cow', drops: 'drop', ice: 'ice', monkey: 'monkey', wall: 'wall', meteors: 'meteor', bubble: 'open' }[id];
      T.ok(`${id}: vrien dukker opp og kan trykkes på`, seen[key] > 0, JSON.stringify(seen)); if (cow) T.ok('cows: å treffe kua koster litt liv', cow[1] < cow[0], cow.join(' → '));
      const s = await T.state(); T.ok(`${id}: seier telles`, !!s.conquered[reg] && s.stats['tww_' + id] === 1 && s.stats['twn_' + id] === 2, JSON.stringify([!!s.conquered[reg], s.stats['tww_' + id], s.stats['twn_' + id]])); T.ok(`${id}: ingenting ligger igjen`, !(await p.locator('.tw-item, .tw-monkey').count())); await back();
    }
  },
  // En ekte lagring fra før de store endringene
  // påfunnene i byen: hvert av dem skal gå over av seg selv uten å koste noe, og kunne klares med vanlige trykk
  async pafunn(T, ids, e, lang) {
    const p = await T.open({ lang }); await T.start(); await T.chapter(Number(e), { trophies: {} }); await T.wait(700); await T.clear();
    const now = () => T.run(() => window.__ohio.happening()), money = () => T.state('money');
    for (const id of ids.split(',')) {
      const m0 = await money(), g0 = await T.state('gems');
      await T.run((id) => window.__ohio.happen(id, 4), id); let last = null;
      for (let i = 0; i < 90; i++) { const x = await now(); if (!x) break; last = x; await T.wait(100); }
      T.ok(`${id}: går over av seg selv`, last && last.over && !last.won && !(await now()) && !(await p.locator('.happen, .hp-msg').count()), JSON.stringify(last)); T.ok(`${id}: koster ingenting`, (await money()) >= m0 && (await T.state('gems')) >= g0);
      const wins = (await T.state('stats')).happ || 0; await T.run((id) => window.__ohio.happen(id), id); T.ok(`${id}: sier hva man skal gjøre`, (await p.locator('.hp-msg').innerText()).length > 8);
      // et bomtrykk på noe bak skal ikke åpne et vindu, for det ville avbrutt påfunnet
      for (const q of ['.cannon-spot', '[data-action="spot"]', '#paper-slot [data-action]']) { const l = p.locator(q).first(); if (await l.count()) await l.dispatchEvent('click', { detail: 1 }); } T.ok(`${id}: bomtrykk avbryter ikke`, !!(await now()) && !(await p.locator('.modal').count()) && !(await p.locator('#town-panel').isVisible()));
      for (let i = 0; i < 160; i++) {
        const x = await now(); if (!x) break; last = x;
        // trykk på noe man kan nå, slik en spiller ville gjort
        const q = !x.over && await T.run(() => {
          const l = [...document.querySelectorAll('.happen button.hp')].filter((b) => {
            const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, up = (b.firstElementChild?.style.transform || '').match(/translateY\((-?[\d.]+)%/);
            return x > 8 && x < innerWidth - 8 && y > 60 && r.width > 6 && !b.matches('.out') && !(b.matches('.hp-hole') && (!up || +up[1] > 45)) && document.elementFromPoint(x, y)?.closest('button') === b;
          });
          if (!l.length) return null;
          const r = l[Math.floor(Math.random() * l.length)].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
        });
        if (q) await p.touchscreen.tap(q[0], q[1]); await T.wait(90);
      }
      T.ok(`${id}: klart med trykk`, last && last.won && last.sum > 0 && ((await T.state('stats')).happ || 0) === wins + 1, JSON.stringify(last)); T.ok(`${id}: trykket gikk ikke gjennom til huset bak`, !(await p.locator('#town-panel').isVisible())); await T.clear();
    }
    // går man et annet sted mens noe skjer, er det bare borte
    await T.run(() => window.__ohio.happen('goose')); await T.wait(400); await p.click('#tab-shop'); await T.wait(250); T.ok('borte når man går til en annen fane', !(await now()) && !(await p.locator('.happen').count()));
  },
  // døgn og vær: himmelen skifter, det går an å lese teksten, og alt er borte på de andre fanene
  async himmel(T) {
    const p = await T.open(); await T.start(); await T.chapter(1); await T.clear(); const sky = (k) => T.run((k) => window.__ohio.sky(k), k), op = (s) => T.run((s) => Number(getComputedStyle(document.querySelector(s)).opacity), s);
    T.ok('dagen er lys', (await sky()).join() === 'day,' && (await op('.sky-night')) === 0); await p.addStyleTag({ content: '*,*::before,*::after{transition-duration:.01s!important;transition-delay:0s!important}' });
    await sky('night'); await T.wait(200); T.ok('natta er mørk, med lys i husene', (await op('.sky-night')) === 1 && (await op('.town-lights')) === 1 && (await op('.moon')) === 1); T.ok('statuslinja er mørk om natta', (await T.run(() => document.querySelector('meta[name="theme-color"]').content)) === '#15123f');
    await p.click('#tab-build'); await T.wait(150); T.ok('de andre fanene er lyse om natta', (await T.run(() => getComputedStyle(document.querySelector('.sky-night')).display)) === 'none' && (await T.run(() => document.querySelector('meta[name="theme-color"]').content)) !== '#15123f'); await p.click('#tab-base');
    await sky('rain'); await T.wait(200); T.ok('det regner', (await op('.town-wet')) === 1 && (await T.run(() => !document.querySelector('#gen-say').hidden))); await sky('dry'); await sky('day'); await sky('bow'); await T.wait(200); T.ok('regnbue etterpå', (await op('.town-bow')) > 0.5 && (await op('.town-wet')) === 0);
    await T.chapter(5); await sky('night'); T.ok('i rommet er det bare rommet', (await T.run(() => document.querySelector('#app').dataset.sky)) === 'space' && !(await p.locator('.town-night, .town-wet').count()));
  },
  async gammel(T, size, lang) {
    const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'save-v1.json'), 'utf8')); old.lastSeen = Date.now() - 3 * 3600e3; old.settings.lang = lang;
    const p = await T.open({ size, lang, save: old }); await T.wait(600);
    T.ok('nyhetsnotatet vises og får plass', await T.run(() => { const m = document.querySelector('.note-modal'); return !!m && m.scrollHeight <= m.clientHeight; })); await T.shot('notat');
    const g = await T.state('gems'); await p.click('[data-action="note-ok"]'); await T.wait(400); T.ok('50 edelstener i gave', (await T.state('gems')) === g + 50);
    T.ok('så kommer pengene man tjente mens man var borte', (await p.locator('.modal.welcome').count()) === 1); await p.click('[data-action="collect"]'); await T.wait(300);
    const s = await T.state(); T.ok('ingenting er borte', s.name === old.name && s.era === old.era && Object.keys(old.buildings).every((k) => s.buildings[k] >= old.buildings[k]));
    for (const t of TABS) { await p.click('#tab-' + t); await T.wait(150); const l = await T.run(lint); T.ok('fanen ' + t, !l.length, l.join(' | ')); }
    await p.reload(); await p.waitForFunction(() => window.__ohio); await T.wait(400); T.ok('notatet kommer ikke igjen', (await p.locator('.note-modal').count()) === 0);
  },
  // Alle knappene i utviklerpanelet
  async utvikler(T, part, parts) {
    const p = await T.open({ hash: '#debug&noauto&dev' }); await T.start(); await T.chapter(1);
    const open = async () => { if (!(await p.locator('.dev-modal').count())) await T.run(() => document.querySelector('[data-action="dev-open"]').click()); };
    await open();
    const ids = (await T.run(() => [...new Set([...document.querySelectorAll('.dev-modal [data-dev]')].map((b) => b.dataset.dev))])).filter((x) => !['off', 'reset', 'importgo', 'snd'].includes(x)).filter((_, i) => i % Number(parts) === Number(part));
    const bad = [];
    for (const id of ids) {
      const n = T.errors.length;
      await open(); await T.run((id) => document.querySelector(`.dev-modal [data-dev="${id}"]`).click(), id); await T.wait(330);
      if (id === 'bossfight') { await p.waitForSelector('.battle [data-ab="skip"]'); await T.wait(300); await p.locator('.battle [data-ab="skip"]').click({ force: true }); await p.waitForSelector('.result-card'); await T.wait(650); await p.locator('[data-action="battle-done"]').click({ force: true }); await T.wait(300); }
      if (id.startsWith('ad')) await T.wait(400);
      const s = await T.run(() => { const s = window.__ohio.state(); return Number.isFinite(s.money) && Number.isFinite(s.gems) && !!document.querySelector('#tab-base'); });
      if (T.errors.length > n || !s) bad.push(id);
      await T.run(() => { document.querySelectorAll('.ad-overlay, .demo-ad').forEach((x) => x.remove()); }); await T.clear();
    }
    T.ok(`${ids.length} knapper virker`, ids.length > 5 && !bad.length, bad.join() || ids.join());
    if (Number(part) === 0) {
      await open(); const snd = await T.run(() => { const bs = [...document.querySelectorAll('.dev-modal [data-dev="snd"]')]; bs.forEach((b) => b.click()); return bs.length; }); await T.wait(500); T.ok(`${snd} lyder kan spilles`, snd > 40 && !T.errors.length, T.errors[0]);
    }
  },
  // Rolig modus (prefers-reduced-motion): ingenting går i ring, men alt virker
  async rolig(T) {
    await T.open({ calm: true });
    const loops = () => T.run(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).map((a) => a.animationName || '?'));
    T.ok('startskjermen står stille', !(await loops()).length, [...new Set(await loops())].join());
    await T.start(); await T.run(() => { for (const id of ['corndog', 'goose', 'eagle']) window.__ohio.pets('give', id, 4); }); await T.chapter(1); await T.wait(400); T.ok('basen står stille', !(await loops()).length, [...new Set(await loops())].join());
    for (const t of TABS) { await T.p.click('#tab-' + t); await T.wait(250); const l = await loops(); T.ok(`fanen ${t} står stille`, !l.length, [...new Set(l)].join()); }
    const won = await T.fight('midwest', 5); T.ok('kamp virker', won.win); await T.clear(); const b = await T.fight('capital', 5, { watch: 1500 }); T.ok('sjefskamp virker', b.win);
  },
  // I en låst ramme uten lagring, slik en delt side kan bli vist. Kommer det en ny versjon mens man spiller, lastes siden
  // på nytt, og da skal man fortsette der man var
  async ramme(T, size) {
    const [width, height] = size.split('x').map(Number); T.b = await chromium.launch(); T.ctx = await T.b.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'save-v1.json'), 'utf8'));
    const show = async (data) => {
      const p = await T.ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => T.errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) T.errors.push(m.text()); });
      await p.addInitScript((data) => { if (window.top !== window.self) window.claude = { hot: { ready: (f) => setTimeout(() => f(data || {}), 30), snapshot: (f) => { window.__snap = f; } } }; }, data);
      await p.setContent(`<!doctype html><style>*{margin:0}html,body{height:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe sandbox="allow-scripts" src="${PAGE}#debug&noauto"></iframe>`);
      let f = null; for (let i = 0; i < 60 && !f; i++) { await p.waitForTimeout(100); f = p.frames().find((x) => x.url().startsWith(PAGE)); if (f && !(await f.evaluate(() => !!window.__ohio).catch(() => false))) f = null; }
      if (!f) throw new Error('spillet åpnet seg ikke i rammen'); return { p, f };
    };
    const a = await show(null), f = a.f; T.ok('lagringen er sperret', await f.evaluate(() => { try { return !localStorage; } catch { return true; } }));
    await f.click('[data-action="intro-general"][data-id="buckeye"]'); await f.fill('#village-name', 'Ramme'); await f.click('[data-action="intro-start"]'); await f.click('.era-intro [data-action="close"]');
    await f.evaluate(() => { window.__ohio.give(4321); window.__ohio.render(); }); await f.click('#tab-build'); await f.click('#tab-base');
    const snap = await f.evaluate(() => JSON.parse(JSON.stringify(window.__snap()))); T.ok('spillet gir fra seg lagringen', snap.save?.village === 'Ramme' || JSON.stringify(snap.save).includes('Ramme')); await a.p.close();
    const b = await show(snap), s = await b.f.evaluate(() => window.__ohio.state()); T.ok('fortsetter der man var', JSON.stringify(s).includes('Ramme') && s.money >= 4321, JSON.stringify({ money: s.money })); T.ok('ingen startskjerm igjen', (await b.f.locator('.intro-back').count()) === 0); await b.p.close();
    // den som hadde den gamle versjonen åpen
    const c = await show({ save: { ...old, lastSeen: Date.now() - 2000 } }), m = await c.f.evaluate(() => { const s = window.__ohio.state(); return { won: Object.keys(s.conquered).length, note: document.querySelectorAll('.note-modal').length }; });
    T.ok('gammel versjon åpen: områdene er med', m.won === Object.keys(old.conquered).length, JSON.stringify(m)); T.ok('gammel versjon åpen: notatet vises', m.note === 1); await c.f.click('[data-action="note-ok"]'); await c.p.waitForTimeout(400);
    T.p = c.f; await T.clear(); const id = await c.f.evaluate((first) => { const s = window.__ohio.state(); return first[s.era]; }, FIRST); T.ok('kan kjempe videre', (await T.fight(id, 5)).win);
  },
  // Bilder per sekund i tunge situasjoner, med prosessoren bremset til en firedel
  async ytelse(T) {
    const p = await T.open(); await T.start(); await T.chapter(6); const cdp = await T.ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const fps = (scroll) => T.run((scroll) => new Promise((done) => { const t = [], el = document.querySelector('#town'); let l = performance.now(), k = 0; const f = (n) => { t.push(n - l); l = n; if (scroll && el) el.scrollLeft += k++ % 80 < 40 ? 9 : -9; if (t.length < 120) requestAnimationFrame(f); else { t.sort((a, b) => a - b); done({ midt: +t[60].toFixed(1), treg: +t[112].toFixed(1) }); } }; requestAnimationFrame(f); }), scroll);
    await T.run(() => { for (const id of ['corndog', 'goose', 'eagle', 'walrus', 'toucan', 'penguin', 'glorp', 'zorgon', 'calf', 'raccoon', 'jerv', 'capy']) window.__ohio.pets('give', id, 10); }); // alle dyrene i byen samtidig
    await T.wait(2000); const town = await fps(true); T.ok('byen flyter', town.midt < 40, JSON.stringify(town));
    // det tyngste byen kan by på: natt, regn og et påfunn samtidig
    await T.chapter(3); await T.run(() => { const o = window.__ohio; o.sky('night'); o.sky('rain'); o.happen('rain'); }); await T.wait(1500); const wet = await fps(true); T.ok('natt, regn og påfunn flyter', wet.midt < 45, JSON.stringify(wet)); T.lines.push(`        natt, regn og påfunn ${wet.midt} ms per bilde`); await T.chapter(6);
    // sent i kanonspillet, med mange jerver og alle kortene på banen
    await T.run(() => { const r = window.__ohio.raid; r('go'); for (const c of ['multi', 'pop', 'goose', 'storm', 'cow', 'tractor', 'helper', 'fire', 'ice', 'syrup']) r('card', c, 3); r('wave', 14); r('bot', { react: 0.2, err: 12 }); }); await T.wait(4200); const corn = await fps(false); T.ok('maiskanonen flyter', corn.midt < 45, JSON.stringify(corn)); T.lines.push(`        maiskanonen, bølge 14: ${corn.midt} ms per bilde (treg ${corn.treg})`); await T.run(() => window.__ohio.raid('close')); await T.wait(400);
    await T.run(() => window.__ohio.fight('mothership', 1.1)); await T.wait(2500); const war = await fps(false); T.ok('sjefskampen flyter', war.midt < 50, JSON.stringify(war)); T.lines.push(`        byen ${town.midt} ms per bilde, siste sjefskamp ${war.midt} ms (prosessor ×¼)`);
  },
};
const RUNS = [
  ['skjermer', '375x548', 'nb'], ['skjermer', '390x664', 'en'], ['skjermer', '430x800', 'nb'], ['skjermer', '1280x800', 'nb'],
  ['kamper', '390x664', 'nb'], ['kamper', '375x548', 'en'], ['sjefer', '0', '4'], ['sjefer', '4', '7'],
  ['forste', '390x664', 'nb'], ['forste', '375x548', 'en'], ['musikk'], ['avis', '390x664', 'nb'], ['avis', '375x548', 'en'], ['kjop'], ['byen'], ['oppdrag'],
  ['pafunn', 'ufo,thief,goose', '0', 'nb'], ['pafunn', 'fire,balloon,parcel', '2', 'en'], ['pafunn', 'moles,rain,stars', '5', 'nb'], ['himmel'],
  ['michigan', '390x664', 'nb'], ['michigan', '375x548', 'en'], ['dyr', '390x664', 'nb'], ['dyr', '375x548', 'en'], ['travel'], ['tegneserie', '390x664', 'nb'], ['tegneserie', '375x548', 'en'],
  ['vrier', 'cows,drops', 'nb'], ['vrier', 'ice,monkey', 'en'], ['vrier', 'wall,meteors', 'nb'], ['vrier', 'bubble', 'en'],
  ['gammel', '390x664', 'nb'], ['gammel', '375x548', 'en'], ['utvikler', '0', '3'], ['utvikler', '1', '3'], ['utvikler', '2', '3'], ['rolig'], ['ramme', '390x664'],
];
const ALONE = [['ytelse']]; // måler fart, så den får maskinen for seg selv

(async () => {
  const want = process.argv.slice(2), pick = (r) => !want.length || want.includes(r[0]) || want.includes(r.join(' '));
  const none = want.filter((w) => ![...RUNS, ...ALONE].some((r) => r[0] === w || r.join(' ') === w)); if (none.length) { console.log('FEIL: ingen test heter ' + none.join(', ')); process.exit(1); } // ellers ser en skrivefeil ut som at alt er bra
  await serve();
  const t0 = Date.now(); let bad = 0, n = 0;
  const one = async (r) => {
    const T = new Play(r.join('-')), t = Date.now();
    try { await TESTS[r[0]](T, ...r.slice(1)); } catch (e) { T.ok('kom gjennom hele testen', false, e.message.split('\n')[0]); await T.shot('krasj').catch(() => {}); }
    await T.done().catch(() => {});
    n++; bad += T.bad; console.log(`${T.bad ? 'FEIL' : 'ok  '} ${r.join(' ')} (${((Date.now() - t) / 1000).toFixed(0)} s)`); for (const l of T.lines) if (process.env.ALT || !l.startsWith('   ok')) console.log(l);
  };
  const queue = RUNS.filter(pick);
  await Promise.all(Array.from({ length: Number(process.env.SAMTIDIG || 4) }, async () => { while (queue.length) await one(queue.shift()); }));
  for (const r of ALONE.filter(pick)) await one(r);
  console.log(`\n${n} tester på ${((Date.now() - t0) / 1000).toFixed(0)} s: ${bad ? bad + ' FEIL' : 'alt ok'}`);
  process.exit(bad ? 1 : 0);
})();
