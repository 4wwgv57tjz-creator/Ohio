// Vriene i kampene: hvert kapittel har sin egen, og noen dukker opp igjen senere.
// En vri gjør kampen annerledes å spille, men kan aldri snu en kamp man ellers ville vunnet:
// livet man mister til en vri, får man tilbake hvis det er det som avgjør (se st.lent i showBattle).
import { INK } from './art.js';
import { HP_ART } from './happenart.js';

const T = (nb, en) => ({ nb, en });
const o = (w = 2.8, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (vb, inner, clip = '') => `<svg viewBox="${vb}"${clip && ' style="overflow:hidden"'} aria-hidden="true" focusable="false">${inner}</svg>`;
const rnd = (a, b) => a + Math.random() * (b - a);

const crateIcon = {
  boom: `<circle cx="40" cy="80" r="8.500" fill="#3b3363" ${o(2.2)}/><path d="M45 73l5-6" ${o(2.6, '#8a5a30')}/><path d="M50 62l1.500 3.500 3.500 1-3 2 .5 3.500-3-2-3 1.500 1-3.500-2.500-2.500h3.500z" fill="#ffd23f"/><circle cx="37" cy="77" r="2" fill="#fff" opacity=".7"/>`,
  heart: '<path d="M40 90c-16-11-12-22-5-22 3 0 4.500 2 5 4 .5-2 2-4 5-4 7 0 11 11-5 22z" fill="#ef4f5a" stroke="#2b2350" stroke-width="2.2" stroke-linejoin="round"/>',
  x2: `<text x="40" y="87" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" stroke="${INK}" stroke-width="4" paint-order="stroke" font-family="inherit">×2</text>`,
};
export const TW_ART = {
  cow: HP_ART.cow,
  crate: (kind = 'boom') => svg('0 0 80 104', `<path d="M8 40L26 62M40 42v20M72 40L54 62" ${o(2)}/><path d="M4 40C4 16 20 4 40 4s36 12 36 36q-6-6-12 0-6-6-12 0-6-6-12 0-6-6-12 0-6-6-12 0-6-6-12 0z" fill="#ff5d5d" ${o(3)}/><path d="M28 40C27 22 33 8 40 4c7 4 13 18 12 36q-6-6-12 0-6-6-12 0z" fill="#fff4d8" ${o(2.4)}/>
    <rect x="21" y="62" width="38" height="36" rx="4" fill="${kind === 'heart' ? '#bff0c0' : kind === 'x2' ? '#ffb347' : '#d9a066'}" ${o(3)}/><path d="M21 70h6M21 90h6M53 70h6M53 90h6" ${o(2)}/>${crateIcon[kind]}`),
  monkey: () => svg('0 0 100 96', `<path d="M24 70Q2 72 8 50q4-9 11-4" fill="none" ${o(8)}/><path d="M24 70Q2 72 8 50q4-9 11-4" fill="none" ${o(3.4, '#9a6237')}/><path d="M28 90q-4-30 22-32 26 2 22 32z" fill="#9a6237" ${o(3)}/><path d="M38 90q-2-20 12-21 14 1 12 21z" fill="#f0c795"/>
    <circle cx="22" cy="34" r="9.500" fill="#9a6237" ${o(2.8)}/><circle cx="22" cy="34" r="4.500" fill="#f0c795"/><circle cx="78" cy="34" r="9.500" fill="#9a6237" ${o(2.8)}/><circle cx="78" cy="34" r="4.500" fill="#f0c795"/>
    <path d="M24 34q0-28 26-28t26 28-26 27-26-27z" fill="#9a6237" ${o(3)}/><path d="M31 33q0-13 10-13 7 0 9 5 2-5 9-5 10 0 10 13 0 7-4 9 0 14-15 14t-15-14q-4-2-4-9z" fill="#f0c795"/>
    <circle cx="42" cy="32" r="4.600" fill="#fff" ${o(1.8)}/><circle cx="58" cy="32" r="4.600" fill="#fff" ${o(1.8)}/><circle cx="43" cy="33" r="2" fill="${INK}"/><circle cx="57" cy="33" r="2" fill="${INK}"/><path d="M41 45q9 9 18 0-2 8-9 8t-9-8z" fill="#7a2d2d" ${o(2)}/><path d="M48 40h1M51 40h1" ${o(2)}/>
    <path d="M30 72q-12 4-6 14M70 72q12 4 6 14" fill="none" ${o(8)}/><path d="M30 72q-12 4-6 14M70 72q12 4 6 14" fill="none" ${o(3.4, '#9a6237')}/><g transform="translate(50 82) rotate(-14)"><path d="M-20-8h26q12 2 16 8-4 6-16 8h-26z" fill="#ffd23f" ${o(2.8)}/><path d="M-20-8h7V8h-7z" fill="#ef4f5a" ${o(2.4)}/></g>`),
  wall: () => svg('0 0 104 116', `<path d="M6 112V22h14V8h18v14h12V8h18v14h12V8h18v104z" fill="#b9b2c8" ${o(3.4)}/><path d="M6 46h92M6 68h92M6 90h92M34 24v22M70 24v22M20 46v22M52 46v22M84 46v22M34 68v22M70 68v22M20 90v20M52 90v20M84 90v20" stroke="#857d9c" stroke-width="2.600"/><path d="M11 28h10M26 14h6M57 14h6" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>
    <g class="wc c1"><path d="M50 30l-8 16 9 9-6 14" fill="none" ${o(4)}/></g><g class="wc c2"><path d="M76 34l-9 14 12 10-6 18 9 12M44 69l-12 8 4 14" fill="none" ${o(4)}/></g><g class="wc c3"><path d="M20 30l8 14-10 12 10 12M52 78l10 10-6 16M88 60l-10 6" fill="none" ${o(4)}/></g>`),
  meteor: () => svg('0 0 72 72', `<path d="M36 6l16 5 12 12 3 17-9 16-18 10-17-4L9 48 6 30l11-15z" fill="#8a6f8f" ${o(3.2)}/><circle cx="28" cy="28" r="6.500" fill="#6a5270"/><circle cx="49" cy="38" r="5" fill="#6a5270"/><circle cx="32" cy="50" r="4" fill="#6a5270"/><path d="M20 18q6-6 14-6" stroke="#c9b3cf" stroke-width="3.400" stroke-linecap="round" fill="none"/>`),
  ice: () => svg('0 0 70 70', `<path d="M14 12l20-7 22 6 9 22-5 23-25 9-24-6-7-25z" fill="#bfefff" fill-opacity=".78" ${o(3)}/><path d="M14 12l14 14 28-15M28 26l-6 33M28 26l32 30M28 26L4 34" fill="none" stroke="#fff" stroke-width="2.600" stroke-linejoin="round" opacity=".9"/><path class="ic" d="M35 5l-5 15 10 10-8 12 10 10-6 13M40 30l22 4M32 42L10 46" fill="none" ${o(3.2)}/>`),
};
// små merker til kart, kort og kamp
const ICON = {
  cows: () => svg('61 -3 53 53', HP_ART.cow().replace(/^<svg[^>]*>|<\/svg>$/g, ''), true),
  drops: () => TW_ART.crate('boom'),
  ice: () => svg('0 0 24 24', `<path d="M12 2v20M3.300 7l17.400 10M3.300 17L20.700 7" ${o(4.6)}/><path d="M12 2v20M3.300 7l17.400 10M3.300 17L20.700 7M9 3.500l3 3 3-3M9 20.500l3-3 3 3M3 11l4-1-1-4M21 13l-4 1 1 4M3 13l4 1-1 4M21 11l-4-1 1-4" fill="none" stroke="#8fe3ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`),
  monkey: () => svg('10 0 80 66', TW_ART.monkey().replace(/^<svg[^>]*>|<\/svg>$/g, ''), true),
  wall: () => TW_ART.wall(),
  meteors: () => svg('0 0 72 72', `<path d="M70 2L40 20l10 14z" fill="#ff9a3d" ${o(3)}/><path d="M66 4L44 22l5 8z" fill="#ffe066"/><g transform="translate(2 16) scale(.74)">${TW_ART.meteor().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`),
  bubble: () => svg('0 0 48 48', `<circle cx="24" cy="24" r="20" fill="#d6a8ff" fill-opacity=".55" ${o(3)}/><path d="M12 18q3-8 11-9" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="24" cy="26" r="7" fill="#7be07b" ${o(2.4)}/><circle cx="21.500" cy="25" r="1.800" fill="${INK}"/><circle cx="26.500" cy="25" r="1.800" fill="${INK}"/>`),
};

export const TWISTS = [
  { id: 'cows', color: '#c8f0a0', name: T('Kuer på banen', 'Cows on the field'), how: T('Ikke trykk på kuene!', 'Do not tap the cows!'), long: T('Det går kuer på slagmarken. Treffer du ei ku, mister du komboen og litt liv.', 'Cows wander across the battlefield. Hit one and you lose your combo and some health.') },
  { id: 'drops', color: '#ffd9a0', name: T('Forsyninger', 'Supply drops'), how: T('Trykk på kassene i fallskjerm!', 'Tap the crates with parachutes!'), long: T('Kassene gir kanonskudd, reparasjon eller dobbel skade.', 'The crates hold cannon fire, repairs or double damage.') },
  { id: 'ice', color: '#c4f1ff', name: T('Snøstorm', 'Snowstorm'), how: T('Målene er frosset. Trykk to ganger!', 'The targets are frozen. Tap twice!'), long: T('Knus isen først. Da gjør treffet nesten dobbel skade.', 'Crack the ice first. Then the hit does almost double damage.') },
  { id: 'monkey', color: '#f0d3ad', name: T('Apekatter', 'Monkeys'), how: T('Apene stjeler artilleriet. Jag dem vekk!', 'Monkeys steal your artillery. Chase them off!'), long: T('Jager du apa, kaster den kanonkula på fienden.', 'Chase the monkey away and it throws the shell at the enemy.') },
  { id: 'wall', color: '#d9d2ea', name: T('Festningsmur', 'Fortress wall'), how: T('Knus muren først!', 'Smash the wall first!'), long: T('Så lenge muren står, gjør trykkene dine halv skade. Artilleri knuser den med én gang.', 'While the wall stands, your taps do half damage. Artillery smashes it at once.') },
  { id: 'meteors', color: '#ffc6a8', name: T('Meteorregn', 'Meteor shower'), how: T('Slå meteorene tilbake!', 'Knock the meteors back!'), long: T('Trykk på en meteor før den lander, så treffer den fienden i stedet for deg.', 'Tap a meteor before it lands and it hits the enemy instead of you.') },
  { id: 'bubble', color: '#e2c8ff', name: T('Romskjold', 'Space shields'), how: T('Trykk når skjoldet er nede!', 'Tap when the shield is down!'), long: T('Skjoldene går av og på. Treffer du når de er nede, gjør det ekstra skade.', 'The shields flicker on and off. Hit while they are down for extra damage.') },
];
export const TWIST_BY_ID = Object.fromEntries(TWISTS.map((x) => [x.id, x]));
export const twistIcon = (id) => `<span class="tw-ico">${ICON[id]()}</span>`;

// Hvor man møter dem. Den aller første kampen og sjefene har ingen.
const WHERE = {
  cows: 'toledo athens akron plains argentina',
  drops: 'midwest northeast texas westcoast caribbean savanna steppes oceania mercury godteri',
  ice: 'alaska canada_w canada_n norden russia neptune',
  monkey: 'central colombia venezuela amazonas southasia',
  wall: 'peru westeu nafrica mideast eastasia',
  meteors: 'moon mars jupiter saturn magmus',
  bubble: 'desert zorg krystallia blobbus robotron',
};
const OF = Object.fromEntries(Object.entries(WHERE).flatMap(([id, l]) => l.split(' ').map((r) => [r, id])));
export const twistOf = (r) => TWIST_BY_ID[OF[typeof r === 'string' ? r : r.id]] || null;
export const TWIST_REGIONS = Object.keys(OF);

// ---------- vrien i kampen ----------
// a = { fx, st, live, artyBtn, inner, tapBtn, dmg, bump, breakCombo, hurt, sfx, vib, words, say }
export function createTwist(id, a) {
  const { fx, st } = a, items = [];
  const put = (it) => { it.b.style.transform = `translate(${(it.x - it.size / 2).toFixed(1)}px,${(it.y - it.size / 2).toFixed(1)}px) rotate(${(it.r || 0).toFixed(1)}deg) scale(${(it.sx || 1).toFixed(3)},${(it.sy || 1).toFixed(3)})`; };
  const make = (cls, html, size, onHit) => { const it = { size, x: -200, y: -200, r: 0 }; it.b = a.tapBtn('tw-item ' + cls, a.label, html, size, () => onHit(it)); items.push(it); put(it); return it; };
  const drop = (it, cls = 'gone', ms = 240) => { const i = items.indexOf(it); if (i >= 0) items.splice(i, 1); it.b.classList.add(cls); setTimeout(() => it.b.remove(), ms); };
  const jolt = (b) => b.firstElementChild?.animate?.([{ transform: 'none' }, { transform: 'rotate(9deg) scale(1.12,.88)' }, { transform: 'rotate(-7deg) scale(.92,1.08)' }, { transform: 'none' }], { duration: 230, easing: 'ease-out' });
  const busy = () => st.done || st.t < 0;
  let next = 0;

  const K = {
    cows: {
      init() { next = 900; },
      tick(d) {
        const z = fx.size;
        if (st.t > next && items.length < 2) {
          next = st.t + rnd(1900, 3000);
          const it = make('tw-cow', TW_ART.cow(), 84, (c) => {
            if (busy() || c.hit) return;
            c.hit = true; c.b.classList.add('scared'); c.vy = -340; c.v *= 3; jolt(c.b);
            a.sfx.building('cow'); a.vib(40); a.breakCombo(); a.hurt(0.03); fx.text(c.x, c.y - 34, a.say('moo'), 'bad');
          });
          it.dir = Math.random() < 0.5 ? -1 : 1; it.x = it.dir > 0 ? -50 : z.w + 50; it.v = z.w / rnd(3300, 4400); it.y0 = z.h * rnd(0.38, 0.84); it.y = it.y0; it.vy = 0; it.sx = it.dir;
        }
        for (const it of [...items]) {
          it.x += it.dir * it.v * d; it.r = Math.sin(st.t / 90) * 3;
          if (it.hit) { it.vy += 1.5 * d; it.y = Math.min(it.y0, it.y + (it.vy * d) / 1000); if (it.y >= it.y0) it.vy = -160; } else it.y = it.y0 - Math.abs(Math.sin(st.t / 130)) * 5;
          if (it.x < -60 || it.x > z.w + 60) drop(it, 'gone', 0);
        }
      },
    },

    drops: {
      init() { next = 700; },
      tick(d) {
        const z = fx.size;
        if (st.t > next && items.length < 2) {
          next = st.t + rnd(2300, 3400);
          const kind = st.hp < 0.6 && Math.random() < 0.6 ? 'heart' : ['boom', 'x2', 'boom', 'heart'][Math.floor(Math.random() * 4)];
          const it = make('tw-drop', TW_ART.crate(kind), 80, (c) => {
            if (busy() || c.got) return;
            c.got = true; a.sfx.crate(); a.vib(20); a.bump(0.1); drop(c, 'got');
            if (kind === 'heart') { st.hp = Math.min(1, st.hp + 0.09); fx.text(c.x, c.y, '+9 %', 'good'); a.sfx.powerup(); } else if (kind === 'x2') { st.dbl = st.t + 3600; fx.text(c.x, c.y, a.say('double'), 'gold'); a.sfx.comboUp(2); } else { a.sfx.whistle(); fx.artillery(2, (x, y) => { if (!st.done) { a.dmg(0.04, x, y - 24); a.sfx.boom(); } }); }
          });
          it.x0 = z.w * rnd(0.14, 0.62); it.y = -50; it.v = (z.h * 0.86 + 50) / rnd(2600, 3300);
        }
        for (const it of [...items]) {
          it.y += it.v * d; it.x = it.x0 + Math.sin(st.t / 420 + it.x0) * 22; it.r = Math.sin(st.t / 420 + it.x0 + 1) * 10;
          if (it.y > z.h * 0.86) drop(it);
        }
        a.ov.classList.toggle('tw-double', st.t < (st.dbl || 0));
      },
      mult: () => (st.t < (st.dbl || 0) ? 2 : 1),
    },

    ice: {
      dress(m) { m.ice = true; m.until += 750; m.b.classList.add('iced'); m.b.insertAdjacentHTML('beforeend', `<span class="tw-ice">${TW_ART.ice()}</span>`); },
      block(m) {
        if (!m.ice) return false;
        m.ice = false; m.until = Math.max(m.until, st.t + 1000); m.b.classList.add('cracked'); a.sfx.tw('crack'); a.vib(8); st.lastHit = Math.max(st.lastHit, st.t - 700);
        return true;
      },
      mult: () => 1.9,
    },

    monkey: {
      init() { next = 1500; },
      tick() {
        const m = this.m;
        if (!m && st.t > next && st.t < next + 9000) {
          next = st.t + 6500;
          const b = document.createElement('button'), size = Math.min(86, a.artyBtn.offsetWidth * 0.86);
          b.type = 'button'; b.className = 'tw-monkey'; b.setAttribute('aria-label', a.label); b.innerHTML = TW_ART.monkey(); b.style.width = size + 'px';
          b.style.left = a.artyBtn.offsetLeft + (a.artyBtn.offsetWidth - size) / 2 + 'px'; b.style.top = a.artyBtn.offsetTop - size * 0.5 + 'px';
          const mk = this.m = { b, left: 3, until: st.t + 5200 };
          const hit = (e) => {
            e.preventDefault(); e.stopPropagation();
            if (busy() || this.m !== mk) return;
            mk.left--; jolt(b); a.sfx.tw('monkey'); a.vib(14);
            if (mk.left > 0) return;
            this.leave(); st.artyReady = Math.min(st.artyReady, st.t); a.bump(0.15);
            const p = fx.foePoint(); fx.text(fx.size.w * 0.42, fx.size.h * 0.3, a.say('monkey'), 'good'); a.sfx.whistle();
            fx.artillery(2, (x, y) => { if (!st.done) { a.dmg(0.045, x, y - 24); a.sfx.boom(); a.vib(25); } }, p);
          };
          b.addEventListener('pointerdown', hit); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') hit(e); });
          a.artyBtn.parentElement.appendChild(b); a.sfx.tw('monkey');
          b.animate?.([{ transform: 'translateY(-70vh) rotate(-30deg)' }, { transform: 'translateY(0) rotate(8deg)', offset: 0.75 }, { transform: 'translateY(-14px)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.6,.5,1)' });
        }
        if (this.m && st.t > this.m.until) this.leave();
      },
      leave() { const m = this.m; if (!m) return; this.m = null; next = st.t + 5200; m.b.style.pointerEvents = 'none'; const x = m.b.animate?.([{ transform: 'none' }, { transform: 'translate(-50px,-80vh) rotate(-80deg)' }], { duration: 480, easing: 'ease-in', fill: 'forwards' }); if (x) x.onfinish = () => m.b.remove(); else m.b.remove(); },
      holds() { return !!this.m; },
      end() { this.m?.b.remove(); this.m = null; },
    },

    wall: {
      init() { next = 350; this.n = 0; },
      tick() {
        const z = fx.size;
        if (!items.length && st.t > next) {
          const it = make('tw-wall', TW_ART.wall(), 104, (w) => { if (busy() || w.dead) return; w.left--; jolt(w.b); w.b.dataset.crack = Math.min(3, 5 - w.left); a.sfx.tw('stone'); a.vib(14); st.lastHit = st.t; if (w.left <= 0) this.smash(w); });
          it.left = 5; it.x = z.w * 0.47; it.y = z.h * [0.6, 0.42, 0.74][this.n++ % 3]; it.t0 = st.t; a.sfx.tw('stone');
        }
        for (const it of items) { it.sy = Math.min(1, (st.t - it.t0) / 260); it.b.style.transformOrigin = '50% 100%'; }
      },
      smash(w) { if (w.dead) return; w.dead = true; next = st.t + rnd(3600, 4600); fx.boom(w.x, w.y, 1.2, a.words[2]); a.dmg(0.085, w.x, w.y - 40); a.bump(0.15); a.sfx.boom(); a.vib(40); drop(w, 'got'); },
      arty() { const w = items[0]; if (w) setTimeout(() => { if (!st.done) this.smash(w); }, 420); },
      mult: () => (items.length ? 0.5 : 1),
    },

    meteors: {
      init() { next = 600; },
      tick(d) {
        const z = fx.size;
        if (st.t > next && items.length < 3) {
          next = st.t + rnd(1250, 2000);
          const it = make('tw-meteor', `<i class="tw-flame"></i>${TW_ART.meteor()}`, 74, (m) => {
            if (busy() || m.back) return;
            m.back = true; m.k = 0; m.fx = m.x; m.fy = m.y; const p = fx.foePoint(); m.tx = p.x; m.ty = p.y; m.dur = 330; m.b.classList.add('back'); a.sfx.tw('klang'); a.vib(18); a.bump(0.1); st.lastHit = st.t;
          });
          it.fx = z.w * rnd(0.55, 1.1); it.fy = -60; it.tx = z.w * rnd(0.1, 0.42); it.ty = z.h * rnd(0.42, 0.88); it.k = 0; it.dur = rnd(1700, 2200); it.sp = rnd(-0.3, 0.3); a.sfx.tw('meteor');
          it.b.style.setProperty('--a', (Math.atan2(it.ty - it.fy, it.tx - it.fx) * 180) / Math.PI + 'deg');
        }
        for (const it of [...items]) {
          it.k += d / it.dur; const u = Math.min(1, it.k);
          it.x = it.fx + (it.tx - it.fx) * u; it.y = it.fy + (it.ty - it.fy) * u - (it.back ? Math.sin(u * Math.PI) * 60 : 0); it.sx = it.sy = it.back ? 1 - u * 0.3 : 0.7 + u * 0.35;
          if (it.k < 1) continue;
          fx.boom(it.x, it.y, 1, it.back ? a.words[1] : ''); a.sfx.boom();
          if (it.back) a.dmg(0.045, it.x, it.y - 24); else { a.hurt(0.025); a.breakCombo(); fx.text(it.x, it.y - 20, '-2 %', 'bad'); }
          drop(it, 'gone', 0);
        }
      },
    },

    bubble: {
      dress(m) { m.t0 = st.t - 360; m.until += 1350; m.b.classList.add('bubbled'); m.b.insertAdjacentHTML('beforeend', '<span class="tw-dome"></span>'); },
      closed: (m) => m.t0 !== undefined && (st.t - m.t0) % 1300 < 640,
      tick() { for (const m of a.live) if (m.t0 !== undefined) m.b.classList.toggle('closed', this.closed(m)); },
      block(m) {
        if (!this.closed(m)) return false;
        a.sfx.tw('klang'); a.vib(10); a.breakCombo(); m.b.classList.remove('nope'); void m.b.offsetWidth; m.b.classList.add('nope');
        return true;
      },
      mult: () => 1.5,
    },
  };
  const k = K[id];
  k.init?.();
  return {
    id,
    tick(d) { k.tick?.(d); for (const it of items) put(it); },
    dress: (m) => k.dress?.(m),
    block: (m) => !!k.block?.(m),
    mult: (m) => (k.mult ? k.mult(m) : 1),
    holds: () => !!k.holds?.(),
    arty: () => k.arty?.(),
    end() { k.end?.(); items.length = 0; a.ov.classList.remove('tw-double'); },
    count: () => items.length,
  };
}
