// Påfunn i byen: små ting som skjer mens man er på basen, og som man må gjøre noe med.
// Ett om gangen, 7–14 sekunder langt. Man får penger når man klarer det, og mister aldri noe når man ikke gjør det.
// Alt flyttes med transform for hvert bilde, så det følger byen når man sveiper.
import { HP_ART as ART } from './happenart.js';

const T = (nb, en) => ({ nb, en });
export const HAPPENINGS = [
  { id: 'ufo', w: 3, name: T('UFO', 'UFO'),
    hi: T('En UFO! Trykk på den før den tar kua!', 'A UFO! Tap it before it takes the cow!'), hiSpace: T('En UFO! Trykk på den før den tar gåsa!', 'A UFO! Tap it before it takes the goose!'),
    win: [T('Dyret er trygt. Det later som ingenting.', 'The animal is safe. It is acting casual.'), T('UFO-en skylder på naboen.', 'The UFO blames the neighbor.'), T('Romvesenet ville bare ha noen å snakke med.', 'The alien just wanted someone to talk to.')],
    lose: [T('Dyret bor på Mars nå. Det skriver kort.', 'The animal lives on Mars now. It sends postcards.'), T('Ble med frivillig, sier UFO-en.', 'It came willingly, says the UFO.')] },
  { id: 'thief', w: 3, name: T('Vaskebjørn', 'Raccoon'), hi: T('Tyv! Trykk på vaskebjørnen!', 'Thief! Tap the raccoon!'),
    win: [T('Sekken er hjemme igjen.', 'The bag is home again.'), T('Vaskebjørnen ba om kvittering.', 'The raccoon asked for a receipt.'), T('Han slapp sekken og litt av stoltheten.', 'He dropped the bag and some of his pride.')],
    lose: [T('Han stakk. Sekken var full av knapper.', 'He got away. The bag was full of buttons.'), T('Vaskebjørnen vinket da han løp.', 'The raccoon waved as he ran.')] },
  { id: 'goose', w: 3, name: T('Gullgås', 'Golden goose'), hi: T('En gullgås! Trykk så fort du kan!', 'A golden goose! Tap as fast as you can!'),
    win: [T('{n} honk! Gåsa er fornøyd.', '{n} honks! The goose is satisfied.'), T('{n} honk! Nå er hun dronning.', '{n} honks! She is queen now.')],
    lose: [T('Gåsa ble fornærmet og dro.', 'The goose was offended and left.')] },
  { id: 'fire', w: 2.5, name: T('Brann', 'Fire'), need: 'plot', hi: T('Det brenner! Trykk på flammene!', 'Fire! Tap the flames!'),
    win: [T('Slukket. Maisen er popcorn nå.', 'Put out. The corn is popcorn now.'), T('Brannvesenet (en gås) er imponert.', 'The fire brigade (a goose) is impressed.')],
    lose: [T('Det brant ut av seg selv. Flaks.', 'It burned itself out. Lucky.'), T('Naboen slukket det med suppe.', 'The neighbor put it out with soup.')] },
  { id: 'balloon', w: 2.5, name: T('Luftballong', 'Hot-air balloon'), hi: T('En ballong med gave! Trykk hull på den!', 'A balloon with a gift! Pop it!'),
    win: [T('Det var visst til deg.', 'It was for you, apparently.'), T('Ballongen er på vei til Indiana alene.', 'The balloon is off to Indiana alone.')],
    lose: [T('Ballongen fløy til Indiana. Stakkars ballong.', 'The balloon flew to Indiana. Poor balloon.')] },
  { id: 'parcel', w: 2.5, name: T('Mystisk pakke', 'Mystery parcel'), hi: T('En pakke. Det står at du ikke skal trykke.', 'A parcel. It says you should not tap it.'),
    win: [T('Den advarte deg jo.', 'It did warn you.'), T('Pakker hele veien ned.', 'Parcels all the way down.')],
    lose: [T('Pakka fikk nok og gikk hjem.', 'The parcel had enough and walked home.')] },
  { id: 'moles', w: 2.5, name: T('Muldvarper', 'Moles'), hi: T('Muldvarper i plenen! Trykk på dem!', 'Moles in the lawn! Tap them!'), hiSpace: T('Romormer! Trykk på dem!', 'Space worms! Tap them!'),
    win: [T('{n} sendt ned igjen. De tok det pent.', '{n} sent back down. They took it well.'), T('{n} stykker! Plenen er din igjen.', '{n} of them! The lawn is yours again.')],
    lose: [T('Plenen er deres nå.', 'The lawn is theirs now.')] },
  { id: 'rain', w: 2.5, name: T('Maisregn', 'Corn rain'), hi: T('Det regner mais! Fang den!', 'It is raining corn! Catch it!'), hiSpace: T('Det regner ost! Fang den!', 'It is raining cheese! Catch it!'),
    win: [T('{n} fanget. Middagen er løst.', '{n} caught. Dinner is sorted.'), T('{n} fanget. Meteorologen gråter.', '{n} caught. The weather reporter is crying.')],
    lose: [T('Alt traff bakken. Den er mett.', 'It all hit the ground. The ground is full.')] },
  { id: 'stars', w: 2, name: T('Stjerneskudd', 'Shooting stars'), dark: true, hi: T('Stjerneskudd! Fang dem!', 'Shooting stars! Catch them!'),
    win: [T('{n} ønsker. Du ønsket deg penger.', '{n} wishes. You wished for money.')],
    lose: [T('Stjernene fortsatte til Kentucky.', 'The stars moved on to Kentucky.')] },
];
export const HAPPENING_BY_ID = Object.fromEntries(HAPPENINGS.map((x) => [x.id, x]));

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[Math.floor(Math.random() * l.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const side = () => (Math.random() < 0.5 ? -1 : 1);
const GROUND = 44, ROAD = 15; // høyde over bunnen av scenen

export function createHappen(api) {
  let cur = null;
  const recent = [];
  const X = (h, px) => h.v.vw / 2 + px * h.v.z - h.v.off;
  const Y = (h, b) => h.H - b * h.v.z;
  const text = (x, n) => (x[api.lang()] || x.en).replace('{n}', n);

  // ---------- figurer og småbiter ----------
  function actor(h, cls, html, w, tap) {
    const n = document.createElement(tap ? 'button' : 'span'), a = { n, w, x: -999, y: 0, r: 0, sx: 1, sy: 1, op: 1 };
    n.className = 'hp ' + cls; n.style.width = w.toFixed(1) + 'px'; n.innerHTML = html;
    if (tap) {
      n.type = 'button'; n.setAttribute('aria-label', text(h.d.name, ''));
      const go = (e) => {
        e.preventDefault(); e.stopPropagation();
        if (cur !== h || a.dead) return;
        const b = n.getBoundingClientRect(), l = h.layer.getBoundingClientRect();
        api.tapped(e); tap(a, b.left + b.width / 2 - l.left, b.top + b.height / 2 - l.top);
      };
      n.addEventListener('pointerdown', go);
      n.addEventListener('click', (e) => { if (e.detail === 0) go(e); });
    }
    h.layer.appendChild(n); h.actors.push(a);
    return a;
  }
  function put(a) {
    a.n.style.transform = `translate3d(${(a.x - a.w / 2).toFixed(1)}px,${a.y.toFixed(1)}px,0) translateY(-100%) rotate(${a.r.toFixed(1)}deg) scale(${a.sx.toFixed(3)},${a.sy.toFixed(3)})`;
    if (a.op !== a.op0) { a.n.style.opacity = a.op.toFixed(2); a.op0 = a.op; }
  }
  const drop = (h, a) => { a.dead = true; a.n.remove(); h.actors.splice(h.actors.indexOf(a), 1); };
  // Småbiter som spretter ut fra et punkt: vanndråper, jord, fjær, stjerner og røyk
  function bits(h, x, y, n, kind) {
    if (!h.layer.animate || h.layer.childElementCount > 70) return;
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i'), a = Math.random() * Math.PI * 2, r = rnd(16, kind === 'smoke' ? 26 : 46), dy = kind === 'smoke' ? -rnd(14, 40) : -rnd(4, 34);
      b.className = 'hp-bit b-' + kind;
      h.layer.appendChild(b);
      b.animate([{ transform: `translate(${x}px,${y}px) scale(.5)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r * 0.6 + dy}px) rotate(${a * 60}deg) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${x + Math.cos(a) * r * 1.3}px,${y + Math.sin(a) * r * 0.6 + (kind === 'smoke' ? dy * 1.7 : 22)}px) rotate(${a * 120}deg) scale(${kind === 'smoke' ? 1.5 : 0.4})`, opacity: 0 }], { duration: rnd(420, 720), easing: 'ease-out' }).onfinish = () => b.remove();
    }
  }
  // Figuren rykker til når den blir truffet
  const jolt = (a, k = 1) => a.n.firstElementChild?.animate?.([{ transform: 'none' }, { transform: `translate(${4 * k}px,-3px) rotate(${7 * k}deg) scale(1.1,.9)` }, { transform: `translate(${-4 * k}px,0) rotate(${-5 * k}deg) scale(.94,1.06)` }, { transform: 'none' }], { duration: 230, easing: 'ease-out' });
  function bar(a, hp) { const b = document.createElement('i'); b.className = 'hp-bar'; b.innerHTML = '<b></b>'; a.n.appendChild(b); a.hp = a.max = hp; }
  function hurt(a) { a.hp--; const b = a.n.querySelector('.hp-bar b'); if (b) b.style.width = Math.max(0, (a.hp / a.max) * 100) + '%'; return a.hp <= 0; }
  function msg(h, s, cls = '') {
    h.msg?.remove();
    const m = h.msg = document.createElement('div');
    m.className = 'hp-msg ' + cls; m.textContent = s; m.setAttribute('role', 'status');
    h.layer.parentElement?.parentElement?.appendChild(m);
  }
  const pay = (h, share, x, y, big) => { h.sum += api.pay(h.base * share, x, y, big); };
  // Ferdig: vis hva som skjedde, og la figurene gå ut av bildet
  function finish(h, win, left = 1.9) {
    if (h.over) return;
    h.over = true; h.won = win; h.endAt = h.t + left;
    msg(h, text(pick(win ? h.d.win : h.d.lose), h.n), win ? 'win' : 'lose');
    api.sfx.hap(win ? 'win' : 'lose');
    api.done(h.id, win, h.n);
  }
  // Innholdet i gaver og pakker
  function treasure(h, x, y, share) {
    const r = Math.random();
    bits(h, x, y, 12, 'star');
    if (r < 0.1) api.crate(x, y); else if (r < 0.34) api.gems(4 + Math.floor(Math.random() * 6), x, y);
    pay(h, r < 0.34 ? share * 0.4 : share, x, y, true);
  }

  // ---------- hvert påfunn: start(h) setter opp, tick(h, dt) kjører for hvert bilde ----------
  const RUN = {
    ufo: {
      start(h) {
        const z = h.v.z;
        h.side = side(); h.k = 0; h.px = (h.v.off + rnd(-0.18, 0.18) * h.v.vw) / z;
        h.uy = Math.max(86 * z, h.H - 196 * z);
        h.beam = actor(h, 'hp-beam', '', 104 * z); h.beam.n.style.height = Y(h, GROUND) - h.uy + 'px';
        h.cow = actor(h, 'hp-cow', h.space ? ART.goose() : ART.cow(), (h.space ? 58 : 76) * z);
        h.ufo = actor(h, 'hp-ufo', ART.ufo(), 138 * z, (a, x, y) => {
          if (h.over) return;
          jolt(a, h.side); bits(h, x, y, 5, 'star'); h.k = Math.max(0, h.k - 0.05);
          if (!hurt(a)) {
            api.sfx.hap('zap'); pay(h, 0.05, x, y);
            if (a.hp % 3 === 0) { const m = (h.v.vw / 2 - 74 * z) / z, c = h.v.off / z; h.to = clamp(h.px + (h.px > c ? -1 : 1) * rnd(70, 130), c - m, c + m); }
            return;
          }
          a.dead = true; h.vy = 0; h.n = 1; api.sfx.hap('crash'); bits(h, x, y, 12, 'smoke');
          pay(h, 0.95, h.cow.x, h.cow.y - 20, true); finish(h, true, 2.3);
        });
        bar(h.ufo, 9); h.to = h.px; api.sfx.hap('ufo');
      },
      tick(h, dt) {
        const { ufo, cow, beam } = h, z = h.v.z, x = X(h, h.px), g = Y(h, GROUND), e = 1 - (1 - clamp(h.t / 1.1, 0, 1)) ** 3;
        if (!h.over) {
          h.px += (h.to - h.px) * Math.min(1, dt * 5);
          ufo.x = x + (1 - e) * h.side * h.v.vw * 0.8; ufo.y = h.uy + Math.sin(h.t * 3.2) * 4; ufo.r = (1 - e) * -14 * h.side + Math.sin(h.t * 2.1) * 2 + clamp((h.to - h.px) * 0.25, -16, 16);
          if (h.t > 1.1) h.k = Math.min(1, h.k + dt / 7.5);
          cow.x = x + Math.sin(h.t * 5) * 3 * (h.k > 0 ? 1 : 0); cow.y = g - h.k * (g - h.uy - 6 * z); cow.r = h.k > 0 ? Math.sin(h.t * 6) * 13 : 0; cow.sx = cow.sy = 1 - 0.4 * h.k;
          beam.x = x; beam.y = g; beam.sy = h.t > 1 ? 1 : 0; beam.op = 0.75 + Math.sin(h.t * 14) * 0.12;
          if (h.t > 1.2 && !h.moo) { h.moo = true; if (h.space) api.sfx.citizen('goose'); else api.sfx.building('cow'); }
          if (h.k >= 1) { cow.op = 0; ufo.dead = true; api.sfx.hap('ufo'); finish(h, false, 2.1); }
        } else {
          beam.op = 0;
          if (h.won) {
            h.vy += 1500 * dt; cow.y += h.vy * dt; cow.r *= 0.9; cow.sx = cow.sy = 1; cow.x = x;
            if (cow.y > g) { cow.y = g; if (h.vy > 160) { h.vy *= -0.38; api.sfx.hap('thud'); } else h.vy = 0; }
            ufo.x += h.side * 190 * dt; ufo.y -= 60 * dt; ufo.r += h.side * 330 * dt;
            h.puff = (h.puff || 0) - dt; if (h.puff <= 0) { h.puff = 0.1; bits(h, ufo.x, ufo.y - 20, 1, 'smoke'); }
          } else { h.vy = (h.vy || 60) * (1 + 3 * dt); ufo.y -= h.vy * dt; ufo.x += h.side * h.vy * 1.4 * dt; }
        }
      },
    },

    thief: {
      start(h) {
        const z = h.v.z;
        h.dir = side(); h.sp = 92; h.stun = 0; h.px = (h.v.off - h.dir * (h.v.vw / 2 + 50)) / z;
        h.a = actor(h, 'hp-thief run', ART.raccoon(), 98 * z, (a, x, y) => {
          if (h.over) return;
          jolt(a, -h.dir); bits(h, x, y, 4, 'dust'); h.stun = 0.3; h.sp *= 1.1; api.sfx.hap('ouch', a.max - a.hp);
          if (!hurt(a)) { pay(h, 0.14, x, y); return; }
          a.dead = true; a.n.classList.add('empty'); h.n = 1;
          h.bag = actor(h, 'hp-bagdrop', ART.bag(), 44 * z); h.bag.x = x - h.dir * 14 * z; h.bag.y = y; h.vy = -260; h.bagPx = (h.bag.x - h.v.vw / 2 + h.v.off) / z;
          finish(h, true, 2.2);
        });
        bar(h.a, 5); api.sfx.hap('thief');
      },
      tick(h, dt) {
        const a = h.a, z = h.v.z;
        h.stun = Math.max(0, h.stun - dt);
        if (!h.stun) h.px += h.dir * h.sp * (h.over ? 2.4 : 1) * dt;
        a.x = X(h, h.px); a.sx = h.dir; a.y = Y(h, ROAD) - (h.stun ? 0 : Math.abs(Math.sin(h.t * 11)) * 7 * z); a.r = h.stun ? 0 : Math.sin(h.t * 11) * 3;
        if (!h.over && (h.dir * (a.x - h.v.vw / 2) > h.v.vw / 2 + 50 * z || h.t > 15)) { a.dead = true; finish(h, false); }
        if (h.bag) {
          const g = Y(h, ROAD + 4); h.vy += 1400 * dt; h.bag.y += h.vy * dt; h.bag.x = X(h, h.bagPx); h.bag.r += 260 * dt * (h.vy ? 1 : 0);
          if (h.bag.y > g) { h.bag.y = g; if (!h.paid) { h.paid = true; h.vy = 0; h.bag.r = 0; api.sfx.hap('thud'); bits(h, h.bag.x, g - 20, 10, 'star'); pay(h, 0.85, h.bag.x, g - 30, true); } h.vy = 0; }
          if (h.paid) h.bag.op = Math.max(0, h.bag.op - dt * 0.9);
        }
      },
    },

    goose: {
      start(h) {
        h.dir = side(); h.sp = 80; h.turn = 1.2; h.jump = 0; h.b = 34; h.db = 0; h.x = h.v.vw / 2 - h.dir * h.v.vw * 0.42;
        h.a = actor(h, 'hp-goose', ART.goose(), 78 * h.v.z, (a, x, y) => {
          if (h.over) return;
          h.n++; h.jump = 1; h.sp = Math.min(230, h.sp * 1.05 + 4); if (Math.random() < 0.4) h.dir *= -1;
          jolt(a, h.dir); bits(h, x, y, 3, 'feather'); api.sfx.hap('honk', h.n);
          if (h.n <= 30) pay(h, 0.05, x + rnd(-34, 34), y - rnd(6, 40));
        });
        api.sfx.hap('honk', 0);
      },
      tick(h, dt) {
        const a = h.a, z = h.v.z, edge = 34 * z;
        h.turn -= dt; h.jump = Math.max(0, h.jump - dt * 3.4);
        if (h.over) { h.b += 210 * dt; h.x += h.dir * 120 * dt; } else {
          if (h.turn <= 0) { h.turn = rnd(0.5, 1.2); if (Math.random() < 0.55) h.dir *= -1; h.db = rnd(-26, 26); }
          h.x += h.dir * h.sp * z * dt; h.b = clamp(h.b + h.db * dt, 18, 60);
          if (h.x < edge) { h.x = edge; h.dir = 1; } else if (h.x > h.v.vw - edge) { h.x = h.v.vw - edge; h.dir = -1; }
          if (h.t > 8) { a.dead = true; finish(h, h.n > 0); if (h.n > 14) api.gems(2, h.x, Y(h, h.b + 40)); }
        }
        a.x = h.x; a.sx = h.dir; a.y = Y(h, h.b) - Math.sin(h.jump * Math.PI) * 26 * z; a.r = Math.sin(h.t * (h.over ? 24 : 12)) * (h.over ? 12 : 5);
      },
    },

    fire: {
      start(h) {
        const z = h.v.z, near = api.plots().sort((a, b) => Math.abs(X(h, a.x) - h.v.vw / 2) - Math.abs(X(h, b.x) - h.v.vw / 2)).slice(0, 3);
        const p = pick(near);
        h.px = p.x; h.again = 1.6;
        if (Math.abs(X(h, p.x) - h.v.vw / 2) > h.v.vw / 2 - 70 * z) api.scrollTo(p.x);
        h.fl = [[-44, 60], [-14, 54], [16, 54], [45, 60], [-29, 98], [2, 108], [32, 96]].map(([dx, b], i) => {
          const f = actor(h, 'hp-flame', ART.flame(), 44 * z, (a, x, y) => {
            if (h.over || !a.lit) return;
            a.lit = false; a.wait = 1.3; a.n.classList.add('out'); bits(h, x, y, 7, 'drop'); api.sfx.hap('splash', h.n); h.n++;
            if (h.n <= 12) pay(h, 0.04, x, y);
            if (h.fl.every((f2) => !f2.lit)) { bits(h, X(h, h.px), Y(h, 90), 8, 'smoke'); pay(h, 0.8, X(h, h.px), Y(h, 110), true); finish(h, true); }
          });
          f.dx = dx; f.b = b; f.lit = true; f.grow = -i * 0.12; f.wait = 0;
          return f;
        });
        api.sfx.hap('fire');
      },
      tick(h, dt) {
        const z = h.v.z;
        h.again -= dt; h.crack = (h.crack || 1.4) - dt;
        if (h.crack <= 0 && !h.over) { h.crack = 1.6; api.sfx.hap('fire'); }
        const lit = h.fl.filter((f) => f.lit);
        if (!h.over && h.again <= 0 && lit.length) {
          h.again = 1.15;
          const f = pick(h.fl.filter((x) => !x.lit && x.wait <= 0));
          if (f) { f.lit = true; f.grow = 0; f.n.classList.remove('out'); }
        }
        for (const f of h.fl) {
          f.wait -= dt; f.grow = Math.min(1, f.grow + dt * 2.6);
          const g = f.lit ? Math.max(0, f.grow) * (0.86 + Math.sin(h.t * 9 + f.dx) * 0.08) * (1 + Math.min(0.25, h.t * 0.025)) : 0;
          f.x = X(h, h.px + f.dx); f.y = Y(h, f.b); f.sx = Math.max(0.001, g); f.sy = Math.max(0.001, g * (1 + Math.sin(h.t * 13 + f.dx) * 0.08)); f.r = Math.sin(h.t * 7 + f.dx) * 4;
        }
        if (!h.over && h.t > 11) { h.fl.forEach((f) => { f.lit = false; f.dead = true; }); finish(h, false); }
      },
    },

    balloon: {
      start(h) {
        const z = h.v.z;
        h.dir = side(); h.x = h.dir > 0 ? -60 * z : h.v.vw + 60 * z; h.top = Math.max(136 * z, h.H - 158 * z); h.s = 1;
        h.gift = actor(h, 'hp-gift', ART.gift(), 38 * z);
        h.a = actor(h, 'hp-balloon', ART.balloon(), 84 * z, (a, x, y) => {
          if (h.over || h.pop) return;
          jolt(a, h.dir); h.s *= 0.94; api.sfx.hap('psss'); bits(h, x, y - 10, 3, 'smoke');
          if (!hurt(a)) { pay(h, 0.06, x, y); return; }
          h.pop = h.t; a.dead = true; h.vy = -120; h.n = 1; api.sfx.hap('raspberry'); bits(h, x, y, 8, 'feather');
          h.gpx = (h.gift.x - h.v.vw / 2 + h.v.off) / z;
        });
        bar(h.a, 6); api.sfx.whoosh();
      },
      tick(h, dt) {
        const { a, gift } = h, z = h.v.z;
        if (!h.pop) {
          h.x += h.dir * ((h.v.vw + 120 * z) / 12.5) * dt;
          a.x = h.x; a.y = h.top + Math.sin(h.t * 1.7) * 9 * z; a.r = Math.sin(h.t * 1.7) * 4; a.sx = a.sy = h.s;
          gift.x = h.x + Math.sin(h.t * 1.7 - 0.6) * 5 * z; gift.y = a.y + 32 * z; gift.r = -a.r * 2;
          if (h.dir * (h.x - h.v.vw / 2) > h.v.vw / 2 + 56 * z && !h.over) { a.dead = true; finish(h, false, 1.5); }
          return;
        }
        // ballongen spretter av gårde som en ballong uten knute, og gaven faller
        const q = h.t - h.pop;
        a.x += (Math.sin(q * 13) * 260 + h.dir * 130) * dt; a.y += (Math.cos(q * 11) * 210 - 130) * dt; a.r += Math.sin(q * 9) * 900 * dt; a.sx = a.sy = Math.max(0.12, h.s * (1 - q * 0.5)); a.op = clamp(1.9 - q, 0, 1);
        const g = Y(h, GROUND - 4);
        if (!h.open) { h.vy += 1300 * dt; gift.y += h.vy * dt; gift.x = X(h, h.gpx); gift.r *= 0.92; if (gift.y >= g) { gift.y = g; if (h.vy > 200) { h.vy *= -0.4; api.sfx.hap('thud'); } else { h.open = h.t; } } } else {
          const u = h.t - h.open; gift.x = X(h, h.gpx); gift.sx = 1 + Math.sin(u * 40) * 0.08; gift.sy = 1 + u * 0.5;
          if (u > 0.4 && !h.over) { gift.op = 0; api.sfx.crateOpen(); treasure(h, gift.x, g - 20, 1.05); finish(h, true, 2); }
        }
      },
    },

    parcel: {
      start(h) {
        const z = h.v.z;
        h.px = (h.v.off + rnd(-0.24, 0.24) * h.v.vw) / z; h.left = 3 + Math.floor(Math.random() * 3); h.s = 1; h.vy = 0; h.hop = 0; h.dir = side();
        h.a = actor(h, 'hp-parcel', ART.parcel(api.lang() === 'nb' ? 'IKKE TRYKK' : 'DO NOT TAP'), 92 * z, (a, x, y) => {
          if (h.over || h.land === undefined) return;
          h.n++; h.left--; bits(h, x, y, 7, 'dust'); api.sfx.paper(); jolt(a, h.n % 2 ? 1 : -1);
          if (h.left > 0) { h.s *= 0.8; h.hop = 1; pay(h, 0.07, x, y); return; }
          a.dead = true; a.op = 0;
          if (Math.random() < 0.3) { h.bird = actor(h, 'hp-goose', ART.goose(), 60 * z); h.bird.x = x; h.bird.y = y; api.sfx.hap('honk', 2); } else api.sfx.crateOpen();
          treasure(h, x, y, 1.1); finish(h, true);
        });
        h.a.y = -20;
      },
      tick(h, dt) {
        const a = h.a, z = h.v.z, g = Y(h, GROUND - 6);
        if (h.land === undefined) { h.vy += 1500 * dt; a.y += h.vy * dt; a.r = 8; if (a.y >= g) { h.land = h.t; api.sfx.hap('thud'); bits(h, X(h, h.px), g, 6, 'dust'); jolt(a); } a.x = X(h, h.px); return; }
        h.hop = Math.max(0, h.hop - dt * 3.2);
        if (h.over && !h.won) { h.px += h.dir * 110 * dt; a.r = Math.sin(h.t * 14) * 7; a.y = g - Math.abs(Math.sin(h.t * 14)) * 5 * z; a.x = X(h, h.px); return; }
        // den rister litt når ingen trykker
        const nag = Math.max(0, Math.sin(h.t * 2.2)) ** 8;
        a.x = X(h, h.px); a.y = g - Math.sin(h.hop * Math.PI) * 34 * z; a.r = nag * Math.sin(h.t * 46) * 5; a.sx = a.sy = h.s;
        if (h.bird) { h.bird.y -= 250 * dt; h.bird.x += h.dir * 150 * dt; h.bird.sx = h.dir; h.bird.r = Math.sin(h.t * 24) * 12; }
        if (!h.over && h.t > 11.5) { a.dead = true; a.n.classList.add('walk'); finish(h, false, 3.4); }
      },
    },

    moles: {
      start(h) {
        const z = h.v.z, w = 66 * z, step = Math.min(84 * z, (h.v.vw - 30) / 5);
        h.pops = 10; h.wait = 1; h.up = Math.max(0.95, 1.3 - h.era * 0.05);
        h.holes = [-2, -1, 0, 1, 2].map((i) => {
          const o = { px: (h.v.off + i * step + rnd(-6, 6)) / z, b: 46 + (i & 1 ? 26 : 0), k: 0, on: 0 };
          o.a = actor(h, 'hp-hole', '<span class="hp-mole"></span>', w, (a, x, y) => {
            if (h.over || !o.on || o.hit) return;
            o.hit = 0.32; h.n++; api.sfx.hap('bonk', h.n); bits(h, x, y - 8, o.gold ? 9 : 4, 'star'); pay(h, o.gold ? 0.36 : 0.1, x, y - 10, o.gold);
          });
          o.a.n.style.height = w * 0.92 + 'px'; o.m = o.a.n.firstElementChild;
          o.d = actor(h, 'hp-dirt', ART.dirt(h.space), 84 * z);
          return o;
        });
      },
      tick(h, dt) {
        h.wait -= dt;
        if (h.pops > 0 && h.wait <= 0) {
          const o = pick(h.holes.filter((x) => !x.on && x.k < 0.05));
          if (o) { h.pops--; h.wait = rnd(0.55, 0.85); o.on = h.up; o.hit = 0; o.gold = Math.random() < 0.14; o.m.innerHTML = (h.space ? ART.worm : ART.mole)(o.gold); api.sfx.hap('moleUp'); bits(h, X(h, o.px), Y(h, o.b), 3, 'dust'); }
        }
        for (const o of h.holes) {
          if (o.hit) { o.hit -= dt; if (o.hit <= 0) { o.hit = 0; o.on = 0; } } else if (o.on) o.on = Math.max(0, o.on - dt);
          o.k += ((o.on && !o.hit ? 1 : o.hit ? 0.62 : 0) - o.k) * Math.min(1, dt * 13);
          o.m.style.transform = `translateY(${((1 - o.k) * 104).toFixed(1)}%) scaleY(${o.hit ? 0.7 : 1})`;
          o.a.x = o.d.x = X(h, o.px); o.a.y = Y(h, o.b); o.d.y = Y(h, o.b - 5);
          if (h.over) o.d.op = o.a.op = clamp((h.endAt - h.t) * 1.4, 0, 1); else o.d.sx = o.d.sy = clamp(h.t * 3, 0.01, 1);
        }
        if (!h.over && !h.pops && h.holes.every((o) => !o.on && !o.hit)) { h.holes.forEach((o) => { o.a.dead = true; }); if (h.n >= 9) api.gems(3, h.v.vw / 2, Y(h, 90)); finish(h, h.n > 0); }
      },
    },

    rain: {
      start(h) { h.left = 22; h.wait = 0.8; h.list = []; api.sfx.whoosh(); },
      tick(h, dt) {
        const z = h.v.z;
        h.wait -= dt;
        if (h.left > 0 && h.wait <= 0) {
          h.left--; h.wait = rnd(0.2, 0.4);
          const it = { x: rnd(0.09, 0.91) * h.v.vw, vy: (h.H + 40) / rnd(1.9, 2.7), sp: rnd(-90, 90), g: rnd(24, 60) };
          it.a = actor(h, 'hp-rain', h.space ? ART.cheese() : ART.corn(), (h.space ? 48 : 36) * z, (a, x, y) => {
            h.n++; a.dead = true; it.got = 1; api.sfx.hap('catch', h.n); bits(h, x, y, 5, 'star'); pay(h, 0.055, x, y);
          });
          it.a.y = -6; it.a.r = rnd(0, 360); h.list.push(it);
        }
        for (const it of [...h.list]) {
          const a = it.a;
          a.x = it.x;
          if (it.got) { it.got -= dt * 5; a.sx = a.sy = 1 + (1 - it.got) * 0.7; a.op = Math.max(0, it.got); } else if (it.flat) { it.flat -= dt * 2.4; a.op = clamp(it.flat, 0, 1); } else {
            a.y += it.vy * dt; a.r += it.sp * dt;
            if (a.y > Y(h, it.g)) { a.y = Y(h, it.g); a.dead = true; a.r = 0; a.sx = 1.35; a.sy = 0.4; it.flat = 1; bits(h, a.x, a.y, 3, 'dust'); }
          }
          if ((it.got !== undefined && it.got <= 0) || (it.flat !== undefined && it.flat <= 0)) { drop(h, a); h.list.splice(h.list.indexOf(it), 1); }
        }
        if (!h.over && !h.left && !h.list.length) { if (h.n >= 16) pay(h, 0.4, h.v.vw / 2, h.H * 0.4, true); finish(h, h.n > 0); }
      },
    },

    stars: {
      start(h) { h.left = 8; h.wait = 0.7; h.list = []; },
      tick(h, dt) {
        const z = h.v.z;
        h.wait -= dt;
        if (h.left > 0 && h.wait <= 0) {
          h.left--; h.wait = rnd(0.6, 1);
          const it = { d: side(), k: 0, sp: 1 / rnd(1.7, 2.3), y0: rnd(0.16, 0.34) * h.H, y1: rnd(0.4, 0.66) * h.H };
          it.a = actor(h, 'hp-star', `<i class="hp-tail"></i>${ART.star()}`, 40 * z, (a, x, y) => {
            h.n++; a.dead = true; it.got = 1; api.sfx.hap('catch', h.n + 4); bits(h, x, y, 8, 'star'); pay(h, 0.12, x, y); if (h.n % 3 === 0) api.gems(1, x, y);
          });
          it.a.n.classList.toggle('left', it.d < 0);
          h.list.push(it); api.sfx.swish();
        }
        for (const it of [...h.list]) {
          const a = it.a;
          if (it.got) { it.got -= dt * 5; a.sx = a.sy = 1 + (1 - it.got) * 0.8; a.op = Math.max(0, it.got); } else {
            it.k += it.sp * dt; const u = it.k;
            a.x = h.v.vw / 2 + it.d * (u - 0.5) * (h.v.vw + 110 * z); a.y = it.y0 + (it.y1 - it.y0) * u * u;
          }
          if (it.k > 1 || (it.got !== undefined && it.got <= 0)) { drop(h, a); h.list.splice(h.list.indexOf(it), 1); }
        }
        if (!h.over && !h.left && !h.list.length) finish(h, h.n > 0);
      },
    },
  };

  // ---------- styring ----------
  function choose() {
    const c = api.ctx();
    const ok = HAPPENINGS.filter((x) => (!x.dark || c.dark) && (x.need !== 'plot' || api.plots().length) && !recent.includes(x.id));
    let r = Math.random() * ok.reduce((a, x) => a + x.w * (x.dark ? 1.6 : 1), 0);
    for (const x of ok) { r -= x.w * (x.dark ? 1.6 : 1); if (r <= 0) return x.id; }
    return ok[0].id;
  }
  function start(id = choose(), speed = 1) {
    stop();
    const stage = api.stage(), d = HAPPENING_BY_ID[id];
    if (!stage || !d || !stage.clientHeight) return null;
    const c = api.ctx(), layer = document.createElement('div');
    layer.className = 'happen h-' + id;
    stage.appendChild(layer);
    const h = cur = { id, d, layer, actors: [], t: 0, n: 0, sum: 0, over: false, H: stage.clientHeight, v: api.view(), space: c.space, era: c.era, base: api.base(), speed };
    recent.push(id); if (recent.length > 4) recent.shift();
    msg(h, text(h.space && d.hiSpace ? d.hiSpace : d.hi, ''));
    RUN[id].start(h);
    h.actors.forEach(put);
    return id;
  }
  function stop() { if (!cur) return; cur.layer.remove(); cur.msg?.remove(); cur = null; }
  function tick(dt) {
    const h = cur;
    if (!h) return;
    if (!h.layer.isConnected) { h.msg?.remove(); cur = null; return; }
    dt = Math.min(0.05, dt) * h.speed;
    h.t += dt; h.v = api.view();
    RUN[h.id].tick(h, dt);
    for (const a of h.actors) put(a);
    if (!h.over && h.t > 2.4 && !h.quiet) { h.quiet = true; h.msg?.classList.add('bye'); }
    if (h.over && h.t > h.endAt) stop();
  }
  // basen er tegnet på nytt mens noe pågår: flytt det over til den nye scenen
  function attach() { const s = api.stage(); if (cur && s) { s.appendChild(cur.layer); if (cur.msg) s.parentElement.appendChild(cur.msg); cur.H = s.clientHeight || cur.H; } }
  return { start, stop, tick, attach, active: () => (cur ? cur.id : null), info: () => cur && { id: cur.id, t: cur.t, n: cur.n, over: cur.over, won: !!cur.won, sum: cur.sum } };
}
