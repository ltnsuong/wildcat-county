/** The valley from above: clients walk up and buy, wells put out barrels, and you tap to collect and sell. */
import { PEOPLE, PRODUCTS, type Product, type Task, type Who } from './content';
import { play } from './chime';
import { COIN, portrait, STAR } from './portrait';
import { MARKET, SOURCES, type Source, type Vale } from './vale';

const BARREL = (a: string, b: string) => `<path d="M8 7q16-6 32 0v34q-16 6-32 0z" fill="${a}"/><path d="M6 15h36v4H6zM6 29h36v4H6z" fill="${b}"/><ellipse cx="24" cy="7.500" rx="16" ry="4" fill="${b}"/><path d="M12 11v28" stroke="#fff" stroke-width="3" opacity=".35"/>`;
const ART: Record<Product, string> = {
  oil: `${BARREL('#30343f', '#59606e')}<path d="M24 14c5 6 7 8 7 12a7 7 0 0 1-14 0c0-4 2-6 7-12z" fill="#ffb52e"/>`,
  condensate: `${BARREL('#f0a01e', '#c97a08')}<path d="M24 14c5 6 7 8 7 12a7 7 0 0 1-14 0c0-4 2-6 7-12z" fill="#fff3c4"/>`,
  fuel: `${BARREL('#1f7fc4', '#125a90')}<path d="M13 27l22-9-3 6 4 5-5 1-4 5-2-6z" fill="#fff"/>`,
  gas: '<path d="M25 2c3 9 15 14 15 27a16 16 0 0 1-32 0c0-8 5-11 7-17 3 2 4 5 4 8 4-4 7-10 6-18z" fill="#2f9fe0"/><path d="M25 21c2 5 8 7 8 13a9 9 0 0 1-18 0c0-6 7-8 10-13z" fill="#c8f0ff"/>',
  lng: '<circle cx="24" cy="23" r="18" fill="#eef6fb" stroke="#7fa6c0" stroke-width="3"/><path d="M24 11v24M13.600 17l20.800 12M34.400 17L13.600 29" stroke="#1f8fd0" stroke-width="3.500" stroke-linecap="round"/><path d="M10 41l4-7M38 41l-4-7" stroke="#5b7486" stroke-width="4"/>',
};
export const icon = (p: Product) => `<svg viewBox="0 0 48 46" class="prod" aria-hidden="true">${ART[p]}</svg>`;
const HAMMER = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M27 17L9 38l5 5 19-20z" fill="#8a5a34"/><path d="M19 9l12-4 13 13-5 6-6-5-4 4-7-7z" fill="#46525e"/></svg>';

export interface Deal { need: number; have: number; pay: number; ask: string }
export interface Shop {
  stars(): number; coins(): number; level(): number; task(): Task | undefined; cost(t: Task): number; short(t: Task): string;
  /** The open order of a product; null when it cannot be made yet. */
  deal(p: Product): Deal | null; clients(): Product[]; ready(s: Source): number; stock(p: Product): number;
  /** Moves what is waiting at a source into the tanks. Returns how much fitted. */
  collect(s: Source): number; sell(p: Product): number;
  act(what: 'do' | 'puzzle' | 'steps' | 'leave'): void;
  screen(x: number, y: number, z: number): { x: number; y: number; ok: boolean }; calm: boolean;
}
const num = (n: number) => Math.floor(n).toLocaleString('en-US');

export function makeTown(s: Shop, vale: Vale) {
  const root = document.querySelector<HTMLElement>('#town')!, q = <E extends HTMLElement = HTMLElement>(k: string) => root.querySelector<E>(k)!;
  root.innerHTML = `<div class="pins"></div><header><button class="walk" data-do="leave">Walk</button><span class="chip" id="t-stars">${STAR}<b></b></span><span class="chip" id="t-coins">${COIN}<b></b></span><button class="walk" data-do="steps">Steps</button></header><p id="t-tip" role="status"></p><footer><div class="stores"></div><div class="nowbar"></div></footer>`;
  const pins = new Map<string, HTMLButtonElement>(), at = { x: MARKET.x + 11, z: 3 }, goal = { ...at }, touch = new Map<number, { x: number; y: number }>();
  let zoom = 1, moved = 0, tipUntil = 0, on = false, barKey = '', helped = 0, clock = 0; const d = () => (innerWidth < innerHeight ? (s.clients().length > 3 ? 62 : 56) : 50) * zoom;
  const tip = (t: string, ms = 5000) => { const e = q('#t-tip'); e.textContent = t; e.classList.toggle('show', !!t); tipUntil = clock + ms / 1000; };
  const far = () => vale.has('subsea') || vale.has('lng');
  const clamp = () => { const f = far(), a = vale.has('airport'); goal.x = Math.min(88, Math.max(f ? -240 : a ? -150 : -58, goal.x)); goal.z = Math.min(f && goal.x < -150 ? 185 : 48, Math.max(-44, goal.z)); };

  /** Throws a few pictures from one place on the screen to another. */
  const fly = (from: DOMRect, to: DOMRect, art: string, n: number, land?: () => void) => {
    if (s.calm) { land?.(); return; }
    for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'fly'; e.innerHTML = art; root.append(e); const x = from.x + from.width / 2 - 17, y = from.y + from.height / 2 - 17, X = to.x + to.width / 2 - 17, Y = to.y + to.height / 2 - 17, sx = (Math.random() - 0.5) * 90, sy = -30 - Math.random() * 50;
      e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)` }, { transform: `translate(${x + sx}px,${y + sy}px) scale(1.15)`, offset: 0.35, easing: 'ease-in' }, { transform: `translate(${X}px,${Y}px) scale(.7)` }], { duration: 650 + i * 70, easing: 'ease-out', fill: 'both' }).onfinish = () => { e.remove(); if (i === n - 1) land?.(); }; }
  };
  const bump = (e: Element) => { if (!s.calm) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 260); };
  const store = (p: Product) => q(`.store[data-p="${p}"]`);

  const pick: Record<string, (id: string, from: DOMRect) => void> = {
    source(id, from) {
      const o = SOURCES.find((x) => x.id === id)!, n = s.collect(o); if (!n) { play.no(); tip(`Your ${PRODUCTS[o.p].label} tanks are full. Sell some first.`); return; }
      play.pop(2); vale.empty(o.id); fly(from, store(o.p).getBoundingClientRect(), icon(o.p), 5, () => { bump(store(o.p)); play.coin(); }); helped |= 1;
    },
    client(id, from) {
      const p = id as Product, o = s.deal(p), c = PRODUCTS[p], name = PEOPLE[c.who].name;
      if (!o) { play.talk(); tip(`${name}: I would like to buy ${c.label}. Can you make some?`); return; }
      if (o.have < o.need) { play.talk(); tip(`${name}: ${o.ask} I need ${num(o.need - o.have)} more ${c.unit}. ${p === 'fuel' ? 'The refinery uses crude oil that is not promised to Marta.' : ''}`); return; }
      if (!vale.serve(p)) return; const pay = s.sell(p), e = pins.get(`client:${p}`)?.getBoundingClientRect() ?? from;
      fly(store(p).getBoundingClientRect(), e, icon(p), 5, () => { play.coin(); fly(e, q('#t-coins').getBoundingClientRect(), COIN, 7, () => { bump(q('#t-coins')); play.coin(); }); }); helped |= 2; tip(`${name} paid $${num(pay)}. Thank you!`, 2600);
    },
    task() { const t = s.task(); if (!t) return; const no = s.short(t); if (no) { play.no(); tip(no); } else s.act('do'); },
    store(id) { if (id === 'clients') { goal.x = MARKET.x + 4; goal.z = 15; return; } const o = SOURCES.filter((x) => x.p === id).sort((a, b) => s.ready(b) - s.ready(a))[0]; goal.x = o.x; goal.z = o.z + 4; clamp(); },
    do(id) { play.tap(); s.act(id as 'do'); },
  };
  root.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do],[data-pin]'); if (!b || moved > 9) return; if (b.dataset.do) pick.do(b.dataset.do, b.getBoundingClientRect()); else { const [k, id] = b.dataset.pin!.split(':'); pick[k](id, b.getBoundingClientRect()); } });
  // One finger moves the map, two fingers zoom
  root.addEventListener('pointerdown', (e) => { if (!touch.size) moved = 0; touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  addEventListener('pointermove', (e) => {
    const o = touch.get(e.pointerId); if (!o || !on) return; const dx = e.clientX - o.x, dy = e.clientY - o.y, gap = () => { const [a, b] = [...touch.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    if (touch.size === 2) { const a = gap(); Object.assign(o, { x: e.clientX, y: e.clientY }); zoom = Math.min(1.9, Math.max(0.6, zoom * (a / Math.max(20, gap())))); moved = 99; return; }
    if (touch.size > 2) return; moved += Math.hypot(dx, dy); Object.assign(o, { x: e.clientX, y: e.clientY }); if (moved < 6) return;
    const w = vale.world, p = s.screen(w.x + at.x, 0, w.z + at.z), a = s.screen(w.x + at.x + 4, 0, w.z + at.z), b = s.screen(w.x + at.x, 0, w.z + at.z + 4); goal.x -= (dx * 4) / Math.max(4, a.x - p.x); goal.z -= (dy * 4) / Math.max(4, b.y - p.y); clamp(); at.x = goal.x; at.z = goal.z;
  });
  for (const k of ['pointerup', 'pointercancel'] as const) addEventListener(k, (e) => touch.delete(e.pointerId));
  root.addEventListener('wheel', (e) => { zoom = Math.min(1.9, Math.max(0.6, zoom * (1 + e.deltaY * 0.001))); }, { passive: true });

  const pin = (key: string, cls: string, html: string, label: string, x: number, y: number, z: number, used: Set<string>) => {
    const p = s.screen(vale.world.x + x, y, vale.world.z + z); if (!p.ok) return; used.add(key);
    let e = pins.get(key); if (!e) { e = document.createElement('button'); e.dataset.pin = key; pins.set(key, e); q('.pins').append(e); }
    if (e.dataset.html !== html) { e.dataset.html = html; e.innerHTML = `<span>${html}</span>`; e.setAttribute('aria-label', label); } if (e.className !== `pin ${cls}`) e.className = `pin ${cls}`;
    const k = Math.min(1.1, Math.max(0.78, 1 / zoom)); e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%) scale(${k})`;
  };
  return {
    get on() { return on; }, get view() { return { x: vale.world.x + at.x, z: vale.world.z + at.z, d: d() }; }, tip,
    show(v: boolean) { on = v; root.hidden = !v; document.body.classList.toggle('town', v); vale.big(v); if (!v) touch.clear(); },
    home() { const made = SOURCES.some((o) => s.ready(o) > 0); Object.assign(goal, { x: MARKET.x + (s.clients().length > 3 ? 7 : made ? 13 : 1), z: innerWidth < innerHeight ? 4 : 8.5 }); Object.assign(at, goal); },
    /** Runs after the camera has moved, so that the bubbles stay in place. */
    draw(dt: number) {
      clock += dt; if (!on) return; const f = Math.min(1, dt * 6); at.x += (goal.x - at.x) * f; at.z += (goal.z - at.z) * f; const used = new Set<string>();
      for (const o of SOURCES) { const n = s.ready(o); if (n >= o.cap * 0.2) pin(`source:${o.id}`, n >= o.cap ? 'give full' : 'give', `${icon(o.p)}<b>${num(n)}</b>`, `Collect ${num(n)} ${PRODUCTS[o.p].unit} of ${PRODUCTS[o.p].label}`, o.x, 3.4, o.z, used); }
      for (const p of s.clients()) { const c = vale.guest(p); if (!c) continue; const o = s.deal(p), ok = !!o && o.have >= o.need, w: Who = PRODUCTS[p].who; pin(`client:${p}`, ok ? 'buy ok' : 'buy', `<i class="face">${portrait(w)}</i>${icon(p)}<b>${!o ? 'Wanted' : ok ? `$${num(o.pay)}` : `${num(o.have)}/${num(o.need)}`}</b>${o && !ok ? `<em style="--f:${Math.round((o.have / o.need) * 20) * 5}%"></em>` : ''}`, `${PEOPLE[w].name} wants ${PRODUCTS[p].label}${ok ? ', ready to sell' : ''}`, c.x, 5.4, c.z, used); }
      const t = s.task(); if (t && !s.short(t)) pin('task:x', 'job', HAMMER, t.title, t.at.x, 7, t.at.z, used);
      for (const [k, e] of pins) if (!used.has(k)) { e.remove(); pins.delete(k); }
      const made = s.clients().filter((p) => s.deal(p)), key = [t?.id, t && s.short(t), s.level(), made.join()].join('|');
      if (key !== barKey) { barKey = key; const no = t && s.short(t);
        q('.stores').innerHTML = made.length ? `<button class="store" data-pin="store:clients" aria-label="Go to the clients"><svg viewBox="0 0 48 46" class="prod" aria-hidden="true"><circle cx="17" cy="14" r="8" fill="#7a3f8c"/><path d="M3 41c0-20 28-20 28 0z" fill="#7a3f8c"/><circle cx="34" cy="17" r="7" fill="#e8503a"/><path d="M27 41c0-6-1-11-3-14 10-5 21 0 21 14z" fill="#e8503a"/></svg><b>Clients</b></button>${made.map((p) => `<button class="store" data-p="${p}" data-pin="store:${p}" aria-label="${PRODUCTS[p].label} in the tanks">${icon(p)}<b></b></button>`).join('')}` : '';
        q('.nowbar').innerHTML = `${t ? `<div class="now"><div class="face">${portrait(t.before[0].who)}</div><div><b>${t.title}</b><p class="cost">${no || `${t.stars} ${STAR}${t.coins ? ` $${num(s.cost(t))} ${COIN}` : ''}`}</p></div>${no ? '' : '<button class="go" data-do="do">Do it</button>'}</div>` : ''}<button class="go puz${no || !t ? '' : ' plain'}" data-do="puzzle">Puzzle<br>${s.level()}</button>`; }
      for (const [e, v] of [[q('#t-stars b'), num(s.stars())], [q('#t-coins b'), `$${num(s.coins())}`], ...made.map((p) => [q(`.store[data-p="${p}"] b`), num(s.stock(p))])] as [HTMLElement, string][]) if (e.textContent !== v) e.textContent = v;
      if (clock > tipUntil) { const hint = !made.length ? (t?.chapter === 0 && s.short(t) === '' ? 'Marta is waiting for oil. Tap Do it to take the next step.' : '') : !(helped & 1) && SOURCES.some((o) => s.ready(o) >= o.cap * 0.2) ? 'The wells are producing. Tap the barrels to collect them.' : !(helped & 2) && made.some((p) => s.deal(p)!.have >= s.deal(p)!.need) ? 'A client is happy to pay. Tap the green bubble to sell.' : ''; const e = q('#t-tip'); if (e.textContent !== hint) e.textContent = hint; e.classList.toggle('show', !!hint); }
    },
  };
}
