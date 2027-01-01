// Kjæledyrene på skjermen: de som går i byen, panelet når man trykker på ett, samlingen og «Noen følger etter deg!».
// Reglene er i pets.js og tegningene i petart.js. main.js gir det som trengs fra resten av spillet gjennom api.
import * as P from './pets.js';
import { petArt, petThrowArt } from './petart.js';
import { throwArt } from './bossart.js';

export const petAmmo = (kind) => petThrowArt(kind) || throwArt(kind);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const HEART = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C4 14 1.500 10 2 6.500 2.600 2.500 8 .8 12 5.500 16 .8 21.400 2.500 22 6.500c.5 3.500-2 7.500-10 13.500z" fill="#ff5d7d" stroke="#2b2350" stroke-width="2" stroke-linejoin="round"/><path d="M6 7q.4-2.200 2.400-2.500" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/></svg>';

/* api = { $, $$, state(), L, esc, ico, sfx, t, modal(html, cls, onClose), toast(text, cls), persist(), hud(), goals(), reduced(), vib(ms), unlock(),
 *         hush() → ta bort beskjedene øverst, plots(), lastTap(), fx() → elementet det tegnes effekter i, redraw(), noGems() } */
export function createPets(api) {
  const { $, $$, L, esc, ico, sfx } = api;
  const tx = (k, v = {}) => { let s = L(P.PET_TXT[k]); for (const x in v) s = s.replace(`{${x}}`, v[x]); return s; };
  const bonus = (p, lvl) => L(P.BONUS_TXT[p.bonus[0]]).replace('{n}', P.petBonusPct(p, lvl));
  const lvl = (id) => P.petLevel(api.state(), id);
  const size = (l) => 43 + 1.5 * l; // de vokser i byen også

  // ---------- i byen ----------
  function walkersHTML() {
    const s = api.state(), own = P.petsOwned(s);
    if (!own.length) return '';
    const built = api.plots().filter((p) => p.kind === 'own'), rest = own.filter((p) => p.id !== s.pet);
    const one = (p, x, d) => {
      const dur = 8 + Math.random() * 6;
      return `<div class="walker pet${p.id === s.pet ? ' fav' : ''}" data-pet="${p.id}" style="--px:${x.toFixed(0)};--d:${d.toFixed(0)}px;--dur:${dur.toFixed(1)}s;--ps:${size(lvl(p.id))};animation-delay:-${(Math.random() * dur).toFixed(1)}s">
        <button type="button" class="w-in" data-action="pet" data-id="${p.id}" aria-label="${esc(tx('patLabel', { x: L(p.name) }))}">${petArt(p.id, lvl(p.id))}</button>${P.patReady(s, p.id) ? `<span class="pet-heart">${HEART}</span>` : ''}</div>`;
    };
    const fav = P.PET_BY_ID[s.pet];
    // favoritten holder seg ved hovedkvarteret, resten går mellom husene
    return (fav && lvl(s.pet) ? one(fav, 80, -24) : '') + rest.map((p, i) => one(p, built.length ? built[(i * 2 + 1) % built.length].x + (i % 2 ? 40 : -40) + (Math.random() - 0.5) * 20 : (i % 2 ? 1 : -1) * (172 + 44 * i), (20 + Math.random() * 26) * (Math.random() < 0.5 ? -1 : 1))).join('');
  }
  const walkers = () => { const el = $('#petsfolk'); if (el) el.innerHTML = walkersHTML(); };

  // hjerter, smuler og «+1» som spretter opp
  function pop(x, y, html, cls, n = 1, spread = 34) {
    const fx = api.fx();
    if (!fx || !document.body.animate || fx.childElementCount > 40) return;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span');
      e.className = 'pet-pop ' + cls; e.innerHTML = html; e.style.left = x + 'px'; e.style.top = y + 'px';
      fx.appendChild(e);
      const dx = (Math.random() - 0.5) * 2 * spread, dy = -26 - Math.random() * 34;
      e.animate(cls === 'crumb'
        ? [{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy * 0.5}px))`, offset: 0.4 }, { transform: `translate(calc(-50% + ${dx * 1.3}px), calc(-50% + 22px))`, opacity: 0 }]
        : [{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: `translate(calc(-50% + ${dx * 0.7}px), calc(-50% + ${dy}px)) scale(1.1)`, offset: 0.45 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy * 1.7}px)) scale(.9)`, opacity: 0 }],
      { duration: (cls === 'plus' ? 1150 : 620) + i * 70, easing: 'ease-out' }).onfinish = () => e.remove();
    }
  }
  const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
  function hop(el, big) {
    if (!el || !el.animate || api.reduced()) return;
    el.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(2px) scale(1.12,.86)' }, { transform: `translateY(${big ? -20 : -12}px) scale(.95,1.1)${big ? ' rotate(8deg)' : ''}` }, { transform: 'translateY(0) scale(1)' }], { duration: big ? 520 : 360, easing: 'ease-out' });
  }

  function tap(btn) {
    const s = api.state(), id = btn.dataset.id, p = P.PET_BY_ID[id];
    if (!p || !lvl(id)) return;
    api.unlock(); sfx.pet(id); api.vib(10);
    const got = P.patPet(s, id), w = btn.closest('.walker'), [x, , r] = mid(btn);
    if (w) {
      $('.pet-heart', w)?.remove(); $('.say-pop', w)?.remove();
      const b = document.createElement('span');
      b.className = 'say-pop'; b.textContent = L(pick(p.say));
      w.appendChild(b); setTimeout(() => b.remove(), 1500);
    }
    hop($('svg', btn));
    pop(x, r.top + 6, HEART, 'love', got ? 5 : 2);
    if (got) { pop(x, r.top, '+1' + ico('treat'), 'plus', 1, 4); api.persist(); }
    panel(id); strip();
    api.goals();
  }

  // ---------- panelet nederst i byen ----------
  const bar = (id) => {
    const l = lvl(id), max = l >= P.PET_MAX, need = P.PET_NEED[l], f = (api.state().pets[id] || {}).f || 0;
    return `<span class="ms"><span class="ms-fill" style="width:${max ? 100 : (f / need) * 100}%"></span><span>${max ? tx('max') : `${f} / ${need}`}</span></span>`;
  };
  const feedBtn = (id) => (lvl(id) >= P.PET_MAX ? `<span class="pet-max">${ico('crown')}</span>` : `<button type="button" class="pet-feed${api.state().treats > 0 ? '' : ' off'}" data-action="pet-feed" data-id="${id}"><b>${tx('feed')}</b><span>${ico('treat')}${api.state().treats}</span></button>`);
  function panelHTML(id) {
    const p = P.PET_BY_ID[id], l = lvl(id);
    return `<button type="button" class="tp-art pet-open" data-action="pets-open" aria-label="${tx('all')}">${petArt(id, l)}</button>
      <span class="tp-body"><b>${esc(L(p.name))} · ${tx('level', { n: l })}</b><small>${bonus(p, l)}</small>${bar(id)}</span>${feedBtn(id)}
      <button type="button" class="tp-x" data-action="town-close" aria-label="${tx('close')}">×</button>`;
  }
  const openId = () => { const s = api.sel(); return s.startsWith('pet:') ? s.slice(4) : ''; };
  function panel(id) {
    const el = $('#town-panel');
    if (!el || !lvl(id)) return;
    api.setSel('pet:' + id);
    el.innerHTML = panelHTML(id); el.hidden = false;
  }

  // ---------- mat ----------
  // hold: knappen holdes inne. Gir 1 når dyret fikk noe
  function feed(id, hold) {
    const s = api.state(), r = P.feedPet(s, id);
    if (!r) {
      if (!hold && lvl(id) && lvl(id) < P.PET_MAX) { sfx.nope(); api.toast(tx('noTreats')); }
      return 0;
    }
    sfx.munch(); api.vib(8);
    for (const el of [$(`.pet-tile[data-pet="${id}"] .pt-art svg`), !$('.pets-modal') && $('#town-panel .pet-open svg'), !$('.pets-modal') && $(`.walker[data-pet="${id}"] .w-in svg`)]) {
      if (!el) continue;
      const [x, y] = mid(el);
      hop(el, r === 'level'); pop(x, y + 4, '', 'crumb', 3, 22);
      if (r === 'level') pop(x, y - 10, '★', 'star', 7, 52);
    }
    if (r === 'level') grew(id);
    refresh(id);
    return 1;
  }
  function grew(id) {
    const l = lvl(id), p = P.PET_BY_ID[id], x = L(p.name);
    sfx.petUp(); api.vib(40);
    const k = l === 4 ? 'Scarf' : l === 7 ? 'Cape' : l >= P.PET_MAX ? 'Crown' : '', art = $(`.pet-tile[data-pet="${id}"] .pt-art`);
    if (art) { // samlingen er åpen: si det på flisa, så beskjeden ikke legger seg over vinduet
      $('.pt-up', art.parentElement)?.remove();
      const b = document.createElement('span');
      b.className = 'pt-up'; b.textContent = tx(k ? k.toLowerCase() + 'Tag' : 'upTag', { n: l });
      art.before(b); setTimeout(() => b.remove(), 1500);
    } else api.toast(tx(k ? 'got' + k : 'up', { x, n: l }) + ' · ' + bonus(p, l), 'gold');
    const w = $(`.walker[data-pet="${id}"]`);
    if (w) { w.style.setProperty('--ps', size(l)); $('.w-in', w).innerHTML = petArt(id, l); }
    api.hud(); api.goals(); api.persist();
  }

  // ---------- samlingen ----------
  function tile(p) {
    const s = api.state(), l = lvl(p.id), fav = s.pet === p.id;
    if (!l) {
      const g = P.petProgress(s, p);
      return `<div class="pet-tile locked" data-pet="${p.id}"><span class="pt-art">${petArt(p.id, 1)}</span><b>???</b><small>${esc(L(p.get))}</small>${g ? `<span class="ms"><span class="ms-fill" style="width:${(g[0] / g[1]) * 100}%"></span><span>${g[0]} / ${g[1]}</span></span>` : ''}${p.how.gems ? `<button type="button" class="btn btn-gem pt-buy${s.gems < p.how.gems ? ' cant' : ''}" data-action="pet-buy" data-id="${p.id}">${ico('gem')} ${p.how.gems}</button>` : ''}</div>`;
    }
    return `<div class="pet-tile${fav ? ' fav' : ''}" data-pet="${p.id}"><button type="button" class="pt-star" data-action="pet-fav" data-id="${p.id}" aria-pressed="${fav}" aria-label="${tx(fav ? 'fav' : 'makeFav')}">${ico('star')}</button><span class="pt-lv">${l}</span>
      <span class="pt-art">${petArt(p.id, l)}</span><b>${esc(L(p.name))}</b><small>${esc(L(p.text))}</small><span class="pt-bonus">${bonus(p, l)}</span><span class="pt-row">${bar(p.id)}${feedBtn(p.id)}</span></div>`;
  }
  const topHTML = () => { const s = api.state(); return `<span class="pt-n">${ico('paw')} ${tx('count', { n: P.petsOwned(s).length, m: P.PETS.length })}</span><span class="pt-t">${ico('treat')} ${s.treats}</span><button type="button" class="btn btn-gem${s.gems < P.TREAT_PACK.gems ? ' cant' : ''}" data-action="pet-pack">+${P.TREAT_PACK.n}${ico('treat')} ${ico('gem')}${P.TREAT_PACK.gems}</button>`; };
  const order = () => { const s = api.state(); return [...P.petsOwned(s), ...P.PETS.filter((p) => !P.petLevel(s, p.id))]; };
  function open() {
    if ($('.pets-modal')) return;
    sfx.click();
    api.modal(`<div class="modal-head"><h2 class="h2">${tx('title')}</h2><button type="button" class="icon-btn" data-action="close" aria-label="${tx('close')}">${ico('close')}</button></div>
      <div class="pets-top">${topHTML()}</div><p class="muted">${tx('about')}</p><div class="pets-grid">${order().map(tile).join('')}</div><p class="muted pets-earn">${tx('earn')}</p>`, 'pets-modal');
  }
  function refresh(id) {
    const m = $('.pets-modal');
    if (m) {
      $('.pets-top', m).innerHTML = topHTML();
      for (const p of P.PETS) {
        const el = $(`.pet-tile[data-pet="${p.id}"]`, m);
        if (!el) continue;
        if (id && p.id !== id) { const f = $('.pet-feed', el); if (f) { f.classList.toggle('off', !(api.state().treats > 0)); $('span', f).innerHTML = ico('treat') + api.state().treats; } continue; }
        // knappen som holdes inne må bli stående, så bare delene rundt byttes
        const box = document.createElement('div'); box.innerHTML = tile(p); const n = box.firstElementChild;
        el.className = n.className;
        const keep = $('.pet-feed', el), fresh = $('.pet-feed', n);
        if (keep && fresh) { $('.pt-lv', el).textContent = $('.pt-lv', n).textContent; if ($('.pt-art', el).innerHTML !== $('.pt-art', n).innerHTML) $('.pt-art', el).innerHTML = $('.pt-art', n).innerHTML; $('.pt-bonus', el).innerHTML = $('.pt-bonus', n).innerHTML; $('.ms', el).replaceWith($('.ms', n)); $('.pt-star', el).replaceWith($('.pt-star', n)); keep.className = fresh.className; $('span', keep).innerHTML = $('span', fresh).innerHTML; } else el.replaceWith(n);
      }
    }
    const cur = openId(), pan = $('#town-panel');
    if (cur && pan && !pan.hidden && (!id || id === cur || !m)) {
      const box = document.createElement('div'); box.innerHTML = panelHTML(cur);
      const keep = $('.pet-feed', pan), fresh = $('.pet-feed', box);
      if (keep && fresh) { $('.pet-open', pan).innerHTML = $('.pet-open', box).innerHTML; $('.tp-body', pan).replaceWith($('.tp-body', box)); keep.className = fresh.className; $('span', keep).innerHTML = $('span', fresh).innerHTML; } else pan.innerHTML = panelHTML(cur);
    }
    strip();
  }
  function fav(id) {
    const s = api.state();
    if (!lvl(id) || s.pet === id) return;
    s.pet = id; sfx.pet(id); api.toast(tx('nowFav', { x: L(P.PET_BY_ID[id].name) }), 'gold');
    refresh(); walkers(); api.persist();
    hop($(`.pet-tile[data-pet="${id}"] .pt-art svg`));
  }
  function pack() { if (!P.buyTreats(api.state())) { sfx.nope(); api.noGems(); return; } sfx.buy(); api.hud(); refresh(); api.persist(); }
  function buy(id) {
    if (!P.buyPet(api.state(), id)) { sfx.nope(); api.noGems(); return; }
    api.closeModal(); welcome([P.PET_BY_ID[id]]);
  }

  // ---------- raden på basen ----------
  function stripHTML() {
    const s = api.state(), own = P.petsOwned(s);
    if (!own.length) return '';
    const fav0 = own.filter((p) => p.id === s.pet), list = [...fav0, ...own.filter((p) => p.id !== s.pet)];
    return `<button type="button" class="card pet-strip" data-action="pets-open"><span class="ps-faces">${list.slice(0, 5).map((p) => `<span>${petArt(p.id, lvl(p.id))}</span>`).join('')}</span><span class="ps-txt"><b>${tx('title')}</b><small>${tx('count', { n: own.length, m: P.PETS.length })}<i>${ico('treat')}${s.treats}</i></small></span>${P.canLevel(s) ? '<span class="dot"></span>' : ''}</button>`;
  }
  function strip() { const el = $('#pet-strip'); if (el) el.innerHTML = stripHTML(); }

  // ---------- noen følger etter deg ----------
  function welcome(list) {
    const s = api.state(), one = list.length === 1 ? list[0] : null;
    list.forEach((p) => P.adopt(s, p.id));
    s.treats = (s.treats || 0) + (one ? 2 : list.length); // noe å by på med en gang
    api.persist(); api.hud(); api.hush(); sfx.fanfare();
    setTimeout(() => sfx.pet(list[0].id), 620);
    const m = api.modal(one
      ? `<div class="pet-new"><div class="eyebrow">${tx('arrive')}</div><span class="pn-art">${petArt(one.id, 1)}</span><h2 class="h2">${esc(L(one.name))}</h2><small>${esc(L(one.kind))}</small><p>${esc(L(one.text))}</p><span class="pt-bonus">${bonus(one, 1)}</span><p class="muted">${tx('arriveTip')}</p><button type="button" class="btn btn-gold wide" data-action="close">${tx('home')}</button></div>`
      : `<div class="pet-new many"><h2 class="h2">${tx('arriveN', { n: list.length })}</h2><div class="pn-grid">${list.map((p) => `<span>${petArt(p.id, 1)}<b>${esc(L(p.name))}</b><i>${bonus(p, 1)}</i></span>`).join('')}</div><p class="muted">${tx('arriveTip')}</p><div class="pn-foot"><button type="button" class="btn btn-gold wide" data-action="close">${tx('homeN')}</button></div></div>`,
    'pet-modal quiet', () => { api.redraw(); api.goals(); });
    m.style.pointerEvents = 'none'; setTimeout(() => { m.style.pointerEvents = ''; }, 600); // trykk som var ment for hovedkvarteret, skal ikke lukke vinduet
  }
  // Et nytt dyr venter på en pause i trykkingen. Den som trykker uten stans, møter det likevel etter ti sekunder.
  let calmFor = 0, look = 0, waited = 0;
  function tick(dt, calm) {
    if (!calm) { calmFor = 0; return; }
    calmFor += dt; look -= dt;
    if (look > 0) return;
    look = 0.5;
    const list = P.petReady(api.state());
    if (!list.length) { waited = 0; return; }
    waited += 0.5;
    if (calmFor < 1.4 || performance.now() - api.lastTap() < (waited < 5 ? 1800 : waited < 10 ? 700 : 0)) return;
    waited = 0; welcome(list);
  }
  return { walkersHTML, walkers, stripHTML, strip, tap, panel, feed, fav, pack, buy, open, refresh, tick, welcome, openId, held: () => { api.persist(); strip(); } };
}
