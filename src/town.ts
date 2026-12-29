/** The valley from above: clients walk up and buy, wells put out barrels, and you tap to collect and sell. */
import { CHAPTERS, PEOPLE, PRODUCTS, type Product, type Task, type Who } from './content';
import { play } from './chime';
import { GOLD } from './shop';
import { HOUSE } from './homeland';
import { COIN } from './portrait';
import { portrait } from './photo';
import { makeBoard } from './board';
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
  coins(): number; prize(): string; open(): boolean; task(): Task | undefined; cost(t: Task): number; short(t: Task): string;
  /** The open order of a product; null when it cannot be made yet. */
  deal(p: Product): Deal | null; clients(): Product[]; ready(s: Source): number; stock(p: Product): number;
  /** Moves what is waiting at a source into the tanks. Returns how much fitted. */
  collect(s: Source): number; sell(p: Product): number;
  act(what: 'do' | 'games' | 'pay' | 'steps' | 'leave' | 'world' | 'home'): void; badge(): string; rank(): string; cap(o: Source): number; auto(p: Product): boolean; up(p: Product): number; upCost(p: Product): number; upgrade(p: Product): void;
  screen(x: number, y: number, z: number): { x: number; y: number; ok: boolean }; calm: boolean;
}
const num = (n: number) => Math.floor(n).toLocaleString('en-US');
export const GLOBE = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#2f9fe0"/><path d="M10 13q9-8 17-6l-2 8-8 3 2 7-6 5-8-5q0-7 5-12zM29 22l10-3 4 6-4 10-9 5-3-9z" fill="#58b34b"/></svg>';
export const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 10h-5v8H8v-8H3z" fill="#fff"/></svg>';
const PAD = '<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M13 3h22c8 0 11 10 12 20 0 9-8 10-12 3l-2-3H15l-2 3C9 33 1 32 1 23 2 13 5 3 13 3z" fill="#6a4bc4"/><path d="M13 9v10M8 14h10" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><circle cx="33" cy="17" r="2.9" fill="#ffc928"/><circle cx="38" cy="11" r="2.9" fill="#ff7a5c"/></svg>';
/** A game whenever the player likes, for money: the middle of the bar, the same place everywhere. */
const MINI = `<button class="mini" data-do="games" aria-label="Mini games">${PAD}<b>Games</b><i></i></button>`;
export const CLIENTS = '<svg viewBox="0 0 48 46" class="prod" aria-hidden="true"><circle cx="17" cy="14" r="8" fill="#7a3f8c"/><path d="M3 41c0-20 28-20 28 0z" fill="#7a3f8c"/><circle cx="34" cy="17" r="7" fill="#e8503a"/><path d="M27 41c0-6-1-11-3-14 10-5 21 0 21 14z" fill="#e8503a"/></svg>';
const WALKER = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="27" cy="7" r="5" fill="#e8a33a"/><path d="M26 14l-3 14 7 7 3 10M23 28l-3 8-8 7M25 16l-9 5-2 8M27 17l5 7 7 2" fill="none" stroke="#17685f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>', CAR = '<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M3 25v-8q0-3 3-3h15l7-9h9q3 0 4 3l3 7q2 1 2 4v6z" fill="#e8622e"/><path d="M27 14l5-6h5l2 6z" fill="#cfe8f2"/><circle cx="13" cy="26" r="6" fill="#22262c"/><circle cx="36" cy="26" r="6" fill="#22262c"/><circle cx="13" cy="26" r="2.3" fill="#c9ced6"/><circle cx="36" cy="26" r="2.3" fill="#c9ced6"/></svg>', LIST = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 8h30v36H9z" fill="#17685f"/><path d="M13 13h22v27H13z" fill="#fff"/><path d="M18 4h12v8H18z" fill="#e8a33a"/><path d="M17 21h14M17 27h14M17 33h9" stroke="#8796a3" stroke-width="3"/></svg>', FIELD = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 40Q14 20 26 32t20-6v18H2z" fill="#4d8a3f"/><path d="M15 36L24 7l9 29M18 27h12M20 18h8" fill="none" stroke="#46525e" stroke-width="3.4" stroke-linejoin="round"/></svg>';
/** Pictures for the buttons of the field on foot, so that every place speaks the same language. */
export const TOOLS = { valley: `${FIELD}<b>Valley</b>`, travel: `${CAR}<b>Travel</b>`, jobs: `${LIST}<b>Jobs</b>`, games: `${PAD}<b>Games</b>` };
export const MUTE = '<button class="mute" aria-label="Sound" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="#46525e"/><path class="wave" d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="#46525e" stroke-width="2" stroke-linecap="round"/><path class="cross" d="M16.5 9.5l5 5M21.5 9.5l-5 5" stroke="#d9342b" stroke-width="2.2" stroke-linecap="round"/></svg></button>';
/** One frame for every view from above. Top: what you have. Bottom card: what to do now. Bar: where to go, always in the same order. */
export const frame = (chips: string, left: [string, string, string][], right: [string, string, string][]) => { const tab = ([d, i, t]: [string, string, string]) => `<button data-${d === 'clients' ? 'pin="store:clients"' : `do="${d}"`}>${i}<b>${t}</b></button>`; return `<div class="pins"></div><button class="gold" data-do="shop" aria-label="Shop and coins">${GOLD}<b></b><i>+</i></button><header><button class="walk lv" data-do="level"></button><b class="where"></b>${chips}${MUTE}</header><div class="stores"></div><p class="b-tip" role="status"></p><footer><div class="nowbar"></div></footer><nav class="side">${left.map(tab).join('')}${MINI}${right.map(tab).join('')}</nav>`; };
/** The goods in the tanks, under the money. */
export const goodsRow = (list: { id: string; art: string; name: string }[]) => list.map((g) => `<button class="store" data-p="${g.id}" data-pin="store:${g.id}" aria-label="${g.name} in the tanks">${g.art}<b></b></button>`).join('');

export function makeTown(s: Shop, vale: Vale) {
  const root = document.querySelector<HTMLElement>('#town')!;
  root.innerHTML = frame(`<span class="chip" id="t-coins">${COIN}<b></b></span>`, [['world', GLOBE, 'World'], ['home', HOUSE, 'Home']], [['clients', CLIENTS, 'Clients'], ['leave', WALKER, 'Walk']]); root.querySelector('.where')!.textContent = 'Wildcat valley';
  let barKey = '', helped = 0; const far = () => vale.has('subsea') || vale.has('lng');
  const b = makeBoard(root, { screen: s.screen, calm: s.calm, origin: vale.world, dist: () => (innerWidth < innerHeight ? (s.clients().length > 3 ? 62 : 56) : 50), click: (k, id, from) => pick[k](id, from),
    clamp(goal) { const f = far(), a = vale.has('airport'); goal.x = Math.min(88, Math.max(f ? -240 : a ? -150 : -58, goal.x)); goal.z = Math.min(f && goal.x < -150 ? 185 : 48, Math.max(-44, goal.z)); } }), { q, tip, fly, bump } = b;
  const store = (p: Product) => q(`.store[data-p="${p}"]`);
  const sale = (p: Product, from: DOMRect, quiet: boolean) => { if (!vale.serve(p)) return 0; const pay = s.sell(p), e = b.pins.get(`client:${p}`)?.getBoundingClientRect() ?? from; fly(store(p).getBoundingClientRect(), e, icon(p), quiet ? 2 : 5, () => { if (!quiet) play.coin(); fly(e, q('#t-coins').getBoundingClientRect(), COIN, quiet ? 3 : 7, () => { bump(q('#t-coins')); if (!quiet) play.coin(); }); }); return pay; };
  const pick: Record<string, (id: string, from: DOMRect) => void> = {
    up(id) { s.upgrade(id as Product); },
    source(id, from) {
      const o = SOURCES.find((x) => x.id === id)!, n = s.collect(o); if (!n) { play.no(); tip(`Your ${PRODUCTS[o.p].label} tanks are full. Sell some first.`); return; }
      play.pop(2); vale.empty(o.id); fly(from, store(o.p).getBoundingClientRect(), icon(o.p), 5, () => { bump(store(o.p)); play.coin(); }); helped |= 1;
    },
    client(id, from) {
      const p = id as Product, o = s.deal(p), c = PRODUCTS[p], name = PEOPLE[c.who].name;
      if (!o) { play.talk(); tip(`${name}: I would like to buy ${c.label}. Can you make some?`); return; }
      if (o.have < o.need) { play.talk(); tip(`${name}: ${o.ask} I need ${num(o.need - o.have)} more ${c.unit}. ${p === 'fuel' ? 'The refinery uses crude oil that is not promised to Marta.' : ''}`); return; }
      const pay = sale(p, from, false); if (!pay) return; helped |= 2; tip(`${name} paid $${num(pay)}. Thank you!`, 2600);
    },
    task() { const t = s.task(); if (!t) return; const no = s.short(t); s.act(no ? 'pay' : 'do'); },
    store(id) { if (id === 'clients') { b.look(MARKET.x + 4, 15); return; } const o = SOURCES.filter((x) => x.p === id).sort((a, c) => s.ready(c) - s.ready(a))[0]; b.look(o.x, o.z + 4); },
    do(id) { play.tap(); if (id === 'level') tip(s.rank()); else s.act(id as 'do'); },
  };
  return {
    get on() { return b.on; }, get view() { return b.view; }, tip,
    show(v: boolean) { b.show(v); vale.big(v); },
    home() { const made = SOURCES.some((o) => s.ready(o) > 0); b.look(MARKET.x + (s.clients().length > 3 ? 7 : made ? 13 : 1), innerWidth < innerHeight ? 4 : 8.5, true); },
    /** Automatic work: the goods still fly to the tanks and the client still pays, but nobody has to tap. */
    bring(o: Source) { if (!store(o.p) || !s.collect(o)) return; vale.empty(o.id); const p = s.screen(vale.world.x + o.x, 3, vale.world.z + o.z); if (p.ok && p.x > 0 && p.x < innerWidth && p.y > 50 && p.y < innerHeight) fly(new DOMRect(p.x - 17, p.y - 17, 34, 34), store(o.p).getBoundingClientRect(), icon(o.p), 2, () => bump(store(o.p))); },
    serve(p: Product) { if (store(p) && vale.guest(p)) sale(p, store(p).getBoundingClientRect(), true); },
    /** Runs after the camera has moved, so that the bubbles stay in place. */
    draw(dt: number) {
      if (!b.on) return; b.begin(dt); root.classList.toggle('first', !s.open());
      for (const o of SOURCES) { const n = s.ready(o), c = s.cap(o); if (!s.auto(o.p) && n >= c * 0.2) b.pin(`source:${o.id}`, n >= c ? 'give full' : 'give', `${icon(o.p)}<b>${num(n)}</b>`, `Collect ${num(n)} ${PRODUCTS[o.p].unit} of ${PRODUCTS[o.p].label}`, o.x, 3.4, o.z); }
      for (const p of s.clients()) if (s.deal(p)) { const o = SOURCES.find((x) => x.p === p)!, n = s.up(p); b.pin(`up:${p}`, s.coins() >= s.upCost(p) ? 'up can' : 'up', `${ARROW}<b>${n > 1 ? n : 'Auto'}</b>`, `${PRODUCTS[p].label}, level ${n}, upgrade`, o.fx - 3, 0.5, o.fz + 5); }
      for (const p of s.clients()) { const c = vale.guest(p); if (!c) continue; const o = s.deal(p), ok = !!o && o.have >= o.need, w: Who = PRODUCTS[p].who; b.pin(`client:${p}`, ok ? 'buy ok' : 'buy', `<i class="face">${portrait(w)}</i>${icon(p)}<b>${!o ? 'Wanted' : ok ? `$${num(o.pay)}` : `${num(o.have)}/${num(o.need)}`}</b>${o && !ok ? `<em style="--f:${Math.round((o.have / o.need) * 20) * 5}%"></em>` : ''}${o && s.auto(p) ? '<u class="auto">Automatic</u>' : ''}`, `${PEOPLE[w].name} wants ${PRODUCTS[p].label}${ok ? ', ready to sell' : ''}`, c.x, 5.4, c.z); }
      const t = s.task(); if (t && !s.short(t)) b.pin('task:x', 'must', HAMMER, t.title, t.at.x, 7, t.at.z);
      b.end();
      const made = s.clients().filter((p) => s.deal(p)), cheap = made.filter((p) => s.coins() >= s.upCost(p)).sort((x, y) => s.upCost(x) - s.upCost(y)), lift = !t || s.short(t) ? cheap.find((p) => s.up(p) < 2) ?? (t ? undefined : cheap[0]) : undefined, key = [lift, lift && s.up(lift), t?.id, t && s.short(t), s.open(), made.join(), s.prize()].join('|');
      if (key !== barKey) { barKey = key; const no = t && s.short(t);
        q('.stores').innerHTML = goodsRow(made.map((p) => ({ id: p, art: icon(p), name: PRODUCTS[p].label }))); q('.side [data-pin]').hidden = !made.length;
        q('.nowbar').innerHTML = `${lift ? `<div class="now idea"><i class="art">${icon(lift)}</i><div><b>Upgrade ${PRODUCTS[lift].label} to level ${s.up(lift) + 1}</b><p>${s.up(lift) < 2 ? 'It will sell by itself.' : 'It will produce 20% more.'}</p></div><button class="go" data-pin="up:${lift}">Upgrade<br>$${num(s.upCost(lift))}</button></div>` : t ? `<div class="now idea"><button class="face art" data-do="steps" aria-label="Your steps so far">${portrait(t.before[0].who)}</button><div><b>${t.title}</b><p>${no ? `${no} A quick game pays up to ${s.prize()}.` : CHAPTERS[t.chapter].name}</p></div><button class="go" data-do="${no ? 'pay' : 'do'}">${no ? `Play<br>${s.prize()}` : `Do it<br>$${num(s.cost(t))}`}</button></div>` : `<div class="now idea"><i class="art">${HOUSE}</i><div><b>The valley is complete</b><p>Now build your own country.</p></div><button class="go" data-do="home">Fly home</button></div>`}`; }
      b.text([['.mini i', `+${s.prize()}`], ['#t-coins b', `$${num(b.roll(s.coins(), dt))}`], ['.lv', s.badge()], ...made.map((p): [string, string] => [`.store[data-p="${p}"] b`, num(s.stock(p))])]);
      b.hint(!made.length ? ((t?.id === 'camp' || t?.id === 'licence') && s.short(t) === '' ? 'Marta is waiting for oil. Tap Do it to take the next step.' : '') : !(helped & 1) && SOURCES.some((o) => !s.auto(o.p) && s.ready(o) >= s.cap(o) * 0.2) ? 'The wells are producing. Tap the barrels to collect them.' : !(helped & 2) && made.some((p) => s.deal(p)!.have >= s.deal(p)!.need) ? 'A client is happy to pay. Tap the green bubble to sell.' : made.every((p) => !s.auto(p)) && made.some((p) => s.coins() >= s.upCost(p)) ? '' : '');
    },
  };
}
