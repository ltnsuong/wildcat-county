/** The green valley: story, stars, clients and puzzles. It uses the county's own player, money and jobs. */
import { CHAPTERS, INTRO, PEOPLE, PERKS, PRODUCTS, TASKS, type Line, type Perk, type Product, type Task, type Who } from './content';
import { play, sound, wake } from './chime';
import { GAMES } from './games';
import { PICTURES } from './pictures';
import { COIN, PIECE_DEFS, portrait, STAR } from './portrait';
import { makeJourney, type JourneySave } from './journey';
import { openPuzzle } from './puzzle';
import { makeTown } from './town';
import { buildVale, SOURCES, type Done, type Source } from './vale';
import { VALE } from './valeland';

export interface ValeSave { stars: number; level: number; done: Done; stock: Record<Product, number>; order: Partial<Record<Product, { need: number; ask: number } | null>>; seen: number; intro: boolean; ready?: Record<string, number>; up?: Partial<Record<Product, number>> }
export const freshVale = (): ValeSave => ({ stars: 0, level: 1, done: {}, stock: { oil: 0, gas: 0, condensate: 0, fuel: 0, lng: 0 }, order: {}, seen: Date.now(), intro: false });
export interface Host {
  save: { money: number; muted: boolean; vale: ValeSave; stars: Record<string, number>; world?: JourneySave }; store(): void; world: Parameters<typeof buildVale>[0]; toast(text: string, who?: string): void; stop(): void;
  /** Put the player on foot at a place in the world. Returns why not, or ''. */
  bring(x: number, z: number): string; where(): { x: number; z: number }; blocks(x: number, z: number, dir: number): boolean;
  /** Where a point of the world is on the screen. */
  screen(x: number, y: number, z: number): { x: number; y: number; ok: boolean };
}
const $ = <E extends HTMLElement>(q: string) => document.querySelector<E>(q)!, wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`, KINDS = Object.keys(PRODUCTS) as Product[];

const UPGRADE: Record<Product, number> = { oil: 1200, gas: 1500, condensate: 900, fuel: 1800, lng: 3000 };
export function makeBuild(h: Host) {
  const g = h.save.vale; g.stock = { ...freshVale().stock, ...g.stock }; const ready = (g.ready ??= {});
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, vale = buildVale(h.world);
  document.body.insertAdjacentHTML('afterbegin', PIECE_DEFS); document.querySelectorAll('#vale [data-ico]').forEach((e) => { e.innerHTML = (e as HTMLElement).dataset.ico === 'star' ? STAR : COIN; });
  let away = 0, talking = false, playing = false, view: { x: number; z: number; d: number } | null = null, told: Partial<Record<Product, boolean>> = {}, gaming = false, acc = 0;
  const next = () => TASKS.find((t) => !(t.id in g.done)), makes = (p: Product) => PRODUCTS[p].from in g.done, perk = (p: Perk) => TASKS.some((t) => t.hire && t.id in g.done && t.hire.people[g.done[t.id]]?.perk === p),
    cost = (t: Task) => Math.round(((t.coins ?? 0) * (perk('cheap') && t.game === 'deepcasing' ? 0.75 : 1)) / 10) * 10, can = (t: Task) => g.stars >= t.stars && h.save.money >= cost(t), stand = (t: Task) => ({ x: VALE.x + (t.stand?.x ?? t.at.x + 3), z: VALE.z + (t.stand?.z ?? t.at.z + 11) });
  /** Every product can be upgraded without end. From level 2 on, it fills the tanks and sells by itself. */
  const ups = (g.up ??= {}), up = (p: Product) => ups[p] ?? 1, auto = (p: Product) => makes(p) && up(p) > 1, grow = (p: Product) => 1.2 ** (up(p) - 1), cap = (o: Source) => Math.round(o.cap * grow(o.p)), room = (p: Product) => Math.round(PRODUCTS[p].store * grow(p)), upCost = (p: Product) => Math.round((UPGRADE[p] * 1.7 ** (up(p) - 1)) / 100) * 100;
  const pace = (p: Product) => PRODUCTS[p].perSecond * grow(p) * (perk('output') ? 1.25 : 1) * (p === 'fuel' && perk('yield') ? 1.4 : 1);
  const worth = (p: Product, need: number) => Math.round((need * PRODUCTS[p].price * (perk('sales') ? 1.15 : 1) * (p === 'fuel' && perk('brand') ? 1.25 : 1)) / 10) * 10, full = (p: Product) => makes(p) && !!g.order[p] && g.stock[p] >= g.order[p]!.need;
  const newOrder = (p: Product) => { const q = PRODUCTS[p]; g.order[p] = { need: Math.max(10, Math.round((auto(p) ? pace(p) * (16 + Math.random() * 14) : q.min + Math.random() * (q.max - q.min)) / 10) * 10), ask: Math.floor(Math.random() * q.asks.length) }; told[p] = false; };
  /** Every source fills its own pile. The refinery only takes crude oil that is not promised to a client. */
  const produce = (sec: number) => { for (const o of SOURCES) if (makes(o.p)) { const q = PRODUCTS[o.p], have = ready[o.id] ?? 0; let n = Math.min(Math.max(0, cap(o) - have), (pace(o.p) * sec) / SOURCES.filter((x) => x.p === o.p).length); if (q.uses) { n = Math.min(n, Math.max(0, g.stock.oil - (g.order.oil?.need ?? 0), Math.min(g.stock.oil, pace('oil') * 0.4 * sec)) / q.uses); g.stock.oil -= Math.max(0, n) * q.uses; } ready[o.id] = have + Math.max(0, n); vale.fill(o.id, ready[o.id] / cap(o)); if (!g.order[o.p]) newOrder(o.p); } };
  const collect = (o: Source) => { const n = Math.min(Math.floor(ready[o.id] ?? 0), Math.floor(room(o.p) - g.stock[o.p])); if (n < 1) return 0; ready[o.id] -= n; g.stock[o.p] += n; told[o.p] = true; h.store(); return n; };
  const wants = (): Product[] => { const c = next()?.chapter ?? 5; return KINDS.filter((p) => makes(p) || (g.intro && TASKS.find((t) => t.id === PRODUCTS[p].from)!.chapter <= Math.max(1, c))); };
  const sell = (p: Product) => { const o = g.order[p]!, pay = worth(p, o.need), quiet = auto(p); g.stock[p] -= o.need; h.save.money += pay; newOrder(p); trip.gain(quiet ? 2 : 10); if (!quiet) h.store(); return pay; };
  async function upgrade(p: Product) {
    for (;;) { const c = upCost(p), n = up(p), ok = h.save.money >= c, q = PRODUCTS[p], e = $('#modal'), rate = (l: number) => ((pace(p) / grow(p)) * 1.2 ** (l - 1) * 60).toFixed(0);
      e.innerHTML = `<div class="card"><header class="end"><button class="x" data-v="0" aria-label="Close">×</button></header><h2>${q.label[0].toUpperCase() + q.label.slice(1)}, level ${n}</h2><p class="odds"><span>Now<b>${rate(n)}/min</b></span><span>Level ${n + 1}<b>${rate(n + 1)}/min</b></span></p><p>${n < 2 ? `<b>Level 2 is automatic:</b> your ${q.label} goes to the tanks and sells by itself.` : `Automatic: your ${q.label} sells by itself.`}</p><button class="go" data-v="1" ${ok ? '' : 'disabled'}>Upgrade for ${money(c)}</button>${ok ? '' : `<p class="short">You need ${money(c - h.save.money)} more.</p>`}</div>`;
      e.hidden = false; const r = await press('#modal'); e.hidden = true; if (!r) return; h.save.money -= c; ups[p] = n + 1; if (n === 1) newOrder(p); trip.gain(15); h.store(); play.build(); if (n === 1) { town.tip(`Automatic! Your ${q.label} now sells by itself.`, 6000); return; } }
  }
  const sold: Partial<Record<Product, number>> = {}; let now = 0, scan = 0;
  /** Upgraded products need no taps. In the view from above a client has to be there; elsewhere sales go on in the background. */
  const automatic = () => { for (const o of SOURCES) if (auto(o.p) && (ready[o.id] ?? 0) >= cap(o) * 0.35) { if (town.on) town.bring(o); else collect(o); } for (const p of KINDS) if (auto(p) && full(p)) { if (town.on) town.serve(p); else if (now - (sold[p] ?? -99) > 12) { sold[p] = now; sell(p); } } };
  const town = makeTown({
    stars: () => g.stars, coins: () => h.save.money, level: () => g.level, task: next, cost, stock: (p) => g.stock[p], ready: (o) => (makes(o.p) ? ready[o.id] ?? 0 : 0), clients: wants, collect, calm, cap, auto, up, upCost, upgrade: (p) => void upgrade(p), screen: h.screen,
    short: (t) => { const a = [g.stars < t.stars ? `${t.stars - g.stars} more ${t.stars - g.stars === 1 ? 'star' : 'stars'}` : '', h.save.money < cost(t) ? `${money(cost(t) - h.save.money)} more` : ''].filter(Boolean); return a.length ? `You need ${a.join(' and ')}` : ''; },
    deal: (p) => { const o = g.order[p]; return makes(p) && o ? { need: o.need, have: Math.min(o.need, Math.floor(g.stock[p])), pay: worth(p, o.need), ask: PRODUCTS[p].asks[o.ask] } : null; },
    sell: (p) => sell(p),
    badge: () => trip.badge(), rank: () => trip.rank(),
    act(what) { if (what === 'world') void trip.world(); else if (what === 'games') void trip.room(); else if (what === 'leave') enter(false); else if (what === 'steps') void steps(); else if (what === 'puzzle') void puzzle(); else { const t = next(); if (t) void doTask(t); } },
  }, vale);
  const trip = makeJourney({ save: h.save, store: h.store, calm, screen: h.screen, toast: (t) => { if (!inTown) h.toast(t); }, home: (on) => { if (on && !inTown) town.home(); enter(on); }, leave: () => enter(false),
    async card(html) { const e = $('#modal'); e.innerHTML = html; e.hidden = false; const r = await press('#modal'); e.hidden = true; return r; },
    async puzzle() { h.store(); const r = await openPuzzle(g.level, purse(), calm); if (r) { g.stars += r.stars; h.save.money += r.coins; g.level++; h.store(); } return r?.stars ?? 0; } });
  const purse = () => ({ coins: () => h.save.money, pay: (n: number) => { h.save.money -= n; h.store(); }, extra: perk('moves') ? 3 : 0 });
  let inTown = false; const enter = (on: boolean) => { inTown = on; if (on) { h.stop(); vale.clients(wants()); } town.show(on); };
  const look = (x: number, z: number, d = 58) => { view = { x: VALE.x + x, z: VALE.z + z, d }; };

  const press = (root: string) => new Promise<number>((r) => { $(root).onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-v]'); if (!b) return; play.tap(); $(root).onclick = null; r(+b.dataset.v!); }; $(root).querySelector<HTMLElement>('[data-v]')?.focus({ preventScroll: true }); });
  const speech = (who: Who, text: string, more = '') => { const e = $('#talk'); e.innerHTML = `<div class="who">${portrait(who)}</div><div class="bubble"><b class="name">${PEOPLE[who].name}, ${PEOPLE[who].role}</b><p>${text}</p>${more}</div>`; e.hidden = false; };
  async function say(lines: Line[]) { for (const l of lines) { speech(l.who, l.text, '<button class="go" data-v="1">Next</button>'); play.talk(); await press('#talk'); } $('#talk').hidden = true; }
  async function card(html: string, button: string) { const e = $('#modal'); e.innerHTML = `<div class="card">${html}<button class="go" data-v="1">${button}</button></div>`; e.hidden = false; await press('#modal'); e.hidden = true; }
  const story = (on: boolean) => { talking = on; document.body.classList.toggle('story', on); if (on) { h.stop(); town.show(false); } else { view = null; if (inTown) { vale.clients(wants()); town.home(); town.show(true); } } };

  async function doTask(t: Task) {
    if (!can(t) || talking || t.id in g.done) return;
    const w = h.where(); const to = stand(t); if (Math.hypot(w.x - to.x, w.z - to.z) > 26) { const no = h.bring(to.x, to.z); if (no) { if (inTown) town.tip(no); else h.toast(no); return; } }
    story(true); look(t.at.x, t.at.z + 3, t.d); await wait(calm ? 50 : 700); await say(t.before); let won = 0;
    if (t.game) { gaming = true; won = await GAMES[t.game](); gaming = false; if (!won) { story(false); if (inTown) town.tip('You can try this step again at any time.'); else h.toast('You can try this step again at any time.'); return; } if (perk('study') && t.chapter !== 3 && ['landshots', 'seashots', 'logs', 'model', 'seamodel'].includes(t.game)) won++; if (perk('steady') && t.game.endsWith('casing')) won++; }
    if (t.quiz) { const q = t.quiz; let tried: number[] = [], note = '';
      for (;;) { speech(q.who, q.ask, `${note}${q.picture ? `<div class="pic">${PICTURES[q.picture]()}</div>` : ''}<div class="opts">${q.options.map((o, i) => `<button class="opt" data-v="${i}" ${tried.includes(i) ? 'disabled' : ''}>${o.label}</button>`).join('')}</div>`); $('#talk .bubble').scrollTop = 0; const i = await press('#talk'), o = q.options[i]; if (o.ok) { play.build(); await say([{ who: q.who, text: o.why }]); break; } play.no(); tried = [...tried, i]; note = `<p class="why"><b>${o.label}?</b> ${o.why}</p>`; } }
    let pick = 0; if (t.hire) { speech(t.before[0].who, `Choose your ${t.hire.role}.`, `<div class="opts">${t.hire.people.map((q, i) => `<button class="opt" data-v="${i}"><b>${q.name}</b><br>${PERKS[q.perk]}</button>`).join('')}</div>`); pick = await press('#talk'); $('#talk').hidden = true; }
    if (t.styles) { vale.sync({ ...g.done, [t.id]: 0 }, t.id); play.build(); for (;;) { const e = $('#styles'); e.innerHTML = `<p>Choose a look</p><div class="opts">${t.styles.map((s, i) => `<button class="style" data-v="${i}" aria-pressed="${i === pick}"><i style="background:${s.color}"></i>${s.name}</button>`).join('')}</div><button class="go" data-v="9">Build it</button>`; e.hidden = false; const i = await press('#styles'); if (i === 9) break; pick = i; vale.sync({ ...g.done, [t.id]: i }); } $('#styles').hidden = true; }
    h.save.money -= cost(t); g.stars += won - t.stars; trip.gain(45); g.done[t.id] = pick; for (const p of KINDS) if (PRODUCTS[p].from === t.id) { for (const o of SOURCES) if (o.p === p) ready[o.id] = o.cap; g.order[p] = { need: PRODUCTS[p].first, ask: 0 }; told[p] = true; } h.store(); vale.sync(g.done, t.styles ? undefined : t.id); play.build(); await wait(calm ? 100 : 1100); await say(t.after);
    await card(`<h2>${t.title}</h2>${won ? `<p class="reward">You won ${won} ${STAR}</p>` : ''}<p class="tag">In real life</p><p>${t.lesson}</p>`, 'Good to know'); const n = next();
    if (!n || n.chapter !== t.chapter) { play.win(); const c = CHAPTERS[t.chapter], q = n && CHAPTERS[n.chapter]; look(5, -4, 118); await card(`<p class="tag">Chapter ${t.chapter + 1} complete</p><h2>${c.name}</h2><p class="bigstars">${`<span class="on">${STAR}</span>`.repeat(3)}</p><p>${n ? 'A new client is waiting.' : 'You built it all, from the first licence to the last flower, on land and at sea. Now the world is waiting. Tap World and build your next country.'}</p>`, n ? 'Go on' : 'Enjoy the valley'); if (q) await say([{ who: q.who, text: q.text }]); else await wait(calm ? 50 : 1800); }
    story(false);
  }
  async function puzzle() {
    if (talking || playing) return; playing = true; h.stop(); town.show(false); document.body.classList.add('story'); h.store(); const r = await openPuzzle(g.level, purse(), calm); playing = false; document.body.classList.remove('story');
    if (r) { g.stars += r.stars; h.save.money += r.coins; g.level++; trip.gain(12 * r.stars); h.store(); } void open();
  }
  const wish = (c: number) => { const q = CHAPTERS[c]; return `<div class="wish"><div class="face">${portrait(q.who)}</div><p><b>${PEOPLE[q.who].name}, ${PEOPLE[q.who].role}</b><br>${q.text}</p></div>`; };
  /** The valley from above. The first time, the story explains it. */
  async function open(): Promise<void> {
    if (talking || playing || !$('#modal').hidden) return; wake(); h.stop(); if (trip.on) return; if (!inTown) town.home();
    if (!g.intro) { story(true); look(-10, 2, 92); await wait(calm ? 50 : 500); await say(INTRO); g.intro = true; h.store(); story(false); return puzzle(); }
    enter(true); if (away) { town.tip(`While you were away, your valley earned ${money(away)}.`, 6000); away = 0; }
  }
  /** The list of all steps, with what each one teaches. */
  async function steps() {
    const t = next(), e = $('#modal'), c = t?.chapter ?? 5, pct = Math.round((Object.keys(g.done).length / TASKS.length) * 100);
    e.innerHTML = `<div class="card list"><header><h2>${t ? `Chapter ${c + 1}: ${CHAPTERS[c].name}` : 'The valley is complete'}</h2><button class="x" data-v="0" aria-label="Close">×</button></header><div class="bar tall" role="img" aria-label="${pct} percent built"><i style="width:${pct}%"></i><span>${pct}% built</span></div>${t ? wish(c) : ''}
      <ol>${TASKS.map((q, i) => `${i && TASKS[i - 1].chapter === q.chapter ? '' : `<li class="head">${q.chapter + 1}. ${CHAPTERS[q.chapter].name}</li>`}<li class="${q.id in g.done ? 'done' : q === t ? 'cur' : ''}">${q.id in g.done ? `<details><summary>${q.title}</summary><p>${q.hire ? `${q.hire.people[g.done[q.id]].name}: ${PERKS[q.hire.people[g.done[q.id]].perk]}. ` : ''}${q.lesson}</p></details>` : q.title}</li>`).join('')}</ol></div>`;
    e.hidden = false; await press('#modal'); e.hidden = true;
  }
  // Automatic sales while the game was closed: two hours at most, at a fifth of the speed
  { const s = Math.min(7200, Math.max(0, Date.now() - g.seen) / 1000), n = Math.floor(KINDS.reduce((a, p) => a + (auto(p) ? pace(p) * worth(p, 1000) / 1000 : 0), 0) * s * 0.2); if (n >= 50) { h.save.money += n; away = n; } }
  vale.sync(g.done); vale.clients(wants()); produce(Math.min(36000, Math.max(0, Date.now() - g.seen) / 1000));
  return {
    open: () => void open(), next, tasks: TASKS,
    /** The next step, if you can pay for it, as a place in the world. */
    goal() { const t = next(); return t && g.intro && can(t) ? { x: stand(t).x, z: stand(t).z - (t.stand ? 0 : 11), name: t.title } : null; },
    /** Play goes on in the country where the player was last. */
    resume() { wake(); h.stop(); if (!trip.resume()) void open(); }, trip,
    get started() { return g.intro; },
    start() { const t = next(); if (t) void doTask(t); },
    /** Field jobs earn stars for the valley too. */
    reward(n: number) { g.stars += n; trip.gain(20 * n); },
    get on() { return talking || playing || inTown || trip.on || trip.busy || !$('#modal').hidden; }, get puzzle() { return playing || gaming || trip.playing; }, get view() { return trip.on ? trip.view : view ?? (inTown ? town.view : null); }, get town() { return town.on || trip.on; }, get abroad() { return trip.on ? trip.scene : null; }, draw(dt: number) { if (trip.on) trip.draw(dt); else { if (!talking && $('#modal').hidden) trip.party(); town.draw(dt); } }, get call() { const t = next(); return !g.intro || (!!t && can(t)) || KINDS.some((p) => full(p) && !auto(p)) || SOURCES.some((o) => makes(o.p) && !auto(o.p) && (ready[o.id] ?? 0) >= cap(o)); },
    tick(t: number, dt: number) {
      sound.on = !h.save.muted; produce(dt); g.seen = Date.now(); if ((now += dt) > scan) { scan = now + 0.4; automatic(); } if (trip.on) { trip.tick(t, dt); return; } const w = h.where(); if (view || Math.hypot(w.x - VALE.x, w.z - VALE.z) < 560) vale.tick(t, dt, calm, h.blocks);
      if ((acc += dt) > 0.5) { acc = 0; for (const p of KINDS) if (full(p) && !told[p] && !auto(p)) { told[p] = true; if (!talking && !inTown) h.toast(`Your ${PRODUCTS[p].label} order is ready. Tap Valley to sell it.`, PEOPLE[PRODUCTS[p].who].name); } }
    },
  };
}
