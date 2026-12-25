/** The green valley: story, stars, clients and puzzles. It uses the county's own player, money and jobs. */
import { CHAPTERS, INTRO, PEOPLE, PRODUCTS, TASKS, type Line, type Product, type Task, type Who } from './content';
import { play, sound, wake } from './chime';
import { PICTURES } from './pictures';
import { COIN, PIECE_DEFS, portrait, STAR } from './portrait';
import { openPuzzle } from './puzzle';
import { buildVale, type Done } from './vale';
import { VALE } from './valeland';

export interface ValeSave { stars: number; level: number; done: Done; stock: Record<Product, number>; order: Record<Product, { need: number; ask: number } | null>; seen: number; intro: boolean }
export const freshVale = (): ValeSave => ({ stars: 0, level: 1, done: {}, stock: { oil: 0, gas: 0 }, order: { oil: null, gas: null }, seen: Date.now(), intro: false });
export interface Host {
  save: { money: number; muted: boolean; vale: ValeSave }; store(): void; world: Parameters<typeof buildVale>[0]; toast(text: string, who?: string): void; stop(): void;
  /** Put the player on foot at a place in the world. Returns why not, or ''. */
  bring(x: number, z: number): string; where(): { x: number; z: number }; blocks(x: number, z: number, dir: number): boolean;
}
const $ = <E extends HTMLElement>(q: string) => document.querySelector<E>(q)!, wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`, KINDS = ['oil', 'gas'] as const;

export function makeBuild(h: Host) {
  const g = h.save.vale, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, vale = buildVale(h.world);
  document.body.insertAdjacentHTML('afterbegin', PIECE_DEFS); document.querySelectorAll('#vale [data-ico]').forEach((e) => { e.innerHTML = (e as HTMLElement).dataset.ico === 'star' ? STAR : COIN; });
  let talking = false, playing = false, view: { x: number; z: number; d: number } | null = null, told = { oil: false, gas: false }, acc = 0;
  const next = () => TASKS.find((t) => !(t.id in g.done)), makes = (p: Product) => PRODUCTS[p].from in g.done, can = (t: Task) => g.stars >= t.stars && h.save.money >= (t.coins ?? 0);
  const worth = (p: Product, need: number) => Math.round((need * PRODUCTS[p].price) / 10) * 10, full = (p: Product) => makes(p) && !!g.order[p] && g.stock[p] >= g.order[p]!.need;
  const newOrder = (p: Product) => { const q = PRODUCTS[p]; g.order[p] = { need: Math.round((q.min + Math.random() * (q.max - q.min)) / 10) * 10, ask: Math.floor(Math.random() * q.asks.length) }; told[p] = false; };
  const produce = (s: number) => { for (const p of KINDS) if (makes(p)) { g.stock[p] = Math.min(PRODUCTS[p].store, g.stock[p] + PRODUCTS[p].perSecond * s); if (!g.order[p]) newOrder(p); } };
  const look = (x: number, z: number, d = 58) => { view = { x: VALE.x + x, z: VALE.z + z, d }; };

  const press = (root: string) => new Promise<number>((r) => { $(root).onclick = (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-v]'); if (!b) return; play.tap(); $(root).onclick = null; r(+b.dataset.v!); }; $(root).querySelector<HTMLElement>('[data-v]')?.focus({ preventScroll: true }); });
  const speech = (who: Who, text: string, more = '') => { const e = $('#talk'); e.innerHTML = `<div class="who">${portrait(who)}</div><div class="bubble"><b class="name">${PEOPLE[who].name}, ${PEOPLE[who].role}</b><p>${text}</p>${more}</div>`; e.hidden = false; };
  async function say(lines: Line[]) { for (const l of lines) { speech(l.who, l.text, '<button class="go" data-v="1">Next</button>'); play.talk(); await press('#talk'); } $('#talk').hidden = true; }
  async function card(html: string, button: string) { const e = $('#modal'); e.innerHTML = `<div class="card">${html}<button class="go" data-v="1">${button}</button></div>`; e.hidden = false; await press('#modal'); e.hidden = true; }
  const story = (on: boolean) => { talking = on; document.body.classList.toggle('story', on); if (on) h.stop(); else view = null; };

  async function doTask(t: Task) {
    if (!can(t) || talking || t.id in g.done) return;
    const w = h.where(); if (Math.hypot(w.x - VALE.x - t.at.x, w.z - VALE.z - t.at.z) > 22) { const no = h.bring(VALE.x + t.at.x + 3, VALE.z + t.at.z + 11); if (no) { h.toast(no); return; } }
    story(true); look(t.at.x, t.at.z + 3); await wait(calm ? 50 : 700); await say(t.before);
    if (t.quiz) { const q = t.quiz; let tried: number[] = [], note = '';
      for (;;) { speech(q.who, q.ask, `${note}${q.picture ? `<div class="pic">${PICTURES[q.picture]()}</div>` : ''}<div class="opts">${q.options.map((o, i) => `<button class="opt" data-v="${i}" ${tried.includes(i) ? 'disabled' : ''}>${o.label}</button>`).join('')}</div>`); $('#talk .bubble').scrollTop = 0; const i = await press('#talk'), o = q.options[i]; if (o.ok) { play.build(); await say([{ who: q.who, text: o.why }]); break; } play.no(); tried = [...tried, i]; note = `<p class="why"><b>${o.label}?</b> ${o.why}</p>`; } }
    let pick = 0; if (t.styles) { vale.sync({ ...g.done, [t.id]: 0 }, t.id); play.build(); for (;;) { const e = $('#styles'); e.innerHTML = `<p>Choose a look</p><div class="opts">${t.styles.map((s, i) => `<button class="style" data-v="${i}" aria-pressed="${i === pick}"><i style="background:${s.color}"></i>${s.name}</button>`).join('')}</div><button class="go" data-v="9">Build it</button>`; e.hidden = false; const i = await press('#styles'); if (i === 9) break; pick = i; vale.sync({ ...g.done, [t.id]: i }); } $('#styles').hidden = true; }
    g.stars -= t.stars; h.save.money -= t.coins ?? 0; g.done[t.id] = pick; if (t.id === 'loading') g.stock.oil = 300; if (t.id === 'power') g.stock.gas = 110; produce(0); h.store(); vale.sync(g.done, t.styles ? undefined : t.id); play.build(); await wait(calm ? 100 : 1100); await say(t.after);
    await card(`<h2>${t.title}</h2><p class="tag">In real life</p><p>${t.lesson}</p>`, 'Good to know'); const n = next();
    if (!n || n.chapter !== t.chapter) { play.win(); const c = CHAPTERS[t.chapter]; look(5, -4, 118); await card(`<p class="tag">Chapter ${t.chapter + 1} complete</p><h2>${c.name}</h2><p class="bigstars">${`<span class="on">${STAR}</span>`.repeat(3)}</p><p>${n ? `Next: ${CHAPTERS[n.chapter].name}. ${CHAPTERS[n.chapter].text}` : 'You built the whole valley, from the first licence to the last flower. The clients still want oil and gas, and there are always more puzzles.'}</p>`, n ? 'Go on' : 'Enjoy the valley'); await wait(calm ? 50 : 1800); }
    story(false);
  }
  async function puzzle() {
    if (talking || playing) return; playing = true; h.stop(); document.body.classList.add('story'); h.store(); const r = await openPuzzle(g.level, { coins: () => h.save.money, pay: (n) => { h.save.money -= n; h.store(); } }, calm); playing = false; document.body.classList.remove('story');
    if (r) { g.stars += r.stars; h.save.money += r.coins; g.level++; h.store(); } void open();
  }
  const orders = () => KINDS.filter((p) => makes(p) && g.order[p]).map((p) => { const o = g.order[p]!, q = PRODUCTS[p]; return `<article class="order" data-p="${p}"><div class="face">${portrait(q.who)}</div><div><b>${PEOPLE[q.who].name} buys ${p}</b><p class="ask">${q.asks[o.ask]}</p><p class="amount"></p><div class="bar"><i></i></div></div><button class="go" data-v="${p === 'oil' ? 4 : 5}">Deliver<br>${money(worth(p, o.need))}</button></article>`; }).join('');
  const refresh = () => document.querySelectorAll<HTMLElement>('#vale .order').forEach((e) => { const p = e.dataset.p as Product, o = g.order[p]!, f = Math.min(1, g.stock[p] / o.need); e.querySelector('.amount')!.textContent = `${Math.min(o.need, Math.floor(g.stock[p]))} of ${o.need} ${PRODUCTS[p].unit}`; e.querySelector<HTMLElement>('.bar i')!.style.width = `${f * 100}%`; e.querySelector<HTMLButtonElement>('.go')!.disabled = f < 1; });
  /** The valley window: next step, clients, puzzles and everything already built. */
  async function open(): Promise<void> {
    if (talking || playing || !$('#modal').hidden) return; wake(); h.stop();
    if (!g.intro) { story(true); look(-10, 2, 92); await wait(calm ? 50 : 500); await say(INTRO); g.intro = true; h.store(); story(false); return puzzle(); }
    for (let top = 0; ; ) {
      const t = next(), e = $('#modal'), c = t?.chapter ?? 3, pct = Math.round((Object.keys(g.done).length / TASKS.length) * 100), short = t ? [g.stars < t.stars ? `${t.stars - g.stars} more ${t.stars - g.stars === 1 ? 'star' : 'stars'}` : '', h.save.money < (t.coins ?? 0) ? `${money(t.coins! - h.save.money)} more` : ''].filter(Boolean) : [];
      e.innerHTML = `<div class="card list"><header><h2>${t ? `Chapter ${c + 1}: ${CHAPTERS[c].name}` : 'The valley is complete'}</h2><button class="x" data-v="0" aria-label="Close">×</button></header>
      <div class="purse"><span>${STAR} ${g.stars}</span><span>${COIN} ${money(h.save.money)}</span><div class="bar tall" role="img" aria-label="${pct} percent built"><i style="width:${pct}%"></i><span>${pct}% built</span></div></div>
      ${t ? `<section class="now"><div class="face">${portrait(t.before[0].who)}</div><div><b>${t.title}</b><p class="cost">${t.stars} ${STAR}${t.coins ? ` ${money(t.coins)} ${COIN}` : ''}</p></div>${short.length ? '' : '<button class="go" data-v="1">Do it</button>'}</section>${short.length ? `<p class="short">You need ${short.join(' and ')}. ${g.stars < t.stars ? 'Win stars with puzzles or field jobs.' : `${makes('oil') ? 'Deliver to your clients or do' : 'Do'} field jobs.`}</p>` : ''}` : ''}
      <button class="go wide${short.length || !t ? '' : ' plain'}" data-v="2">Play puzzle, level ${g.level}</button>${orders()}
      <h3>All steps</h3><ol>${TASKS.map((q) => `<li class="${q.id in g.done ? 'done' : q === t ? 'cur' : ''}">${q.id in g.done ? `<details><summary>${q.title}</summary><p>${q.lesson}</p></details>` : q.title}</li>`).join('')}</ol></div>`;
      refresh(); e.hidden = false; e.firstElementChild!.scrollTop = top; const r = await press('#modal'); top = e.firstElementChild!.scrollTop; e.hidden = true;
      if (r === 1 && t) return doTask(t); if (r === 2) return puzzle(); if (r < 4) return;
      const p = KINDS[r - 4], o = g.order[p]; if (!o || g.stock[p] < o.need) continue;
      g.stock[p] -= o.need; h.save.money += worth(p, o.need); play.coin(); if (p === 'oil') vale.sendTruck(); else vale.sendGas(); newOrder(p); h.store();
    }
  }
  produce(makes('oil') ? Math.min(36000, Math.max(0, Date.now() - g.seen) / 1000) : 0); vale.sync(g.done);
  return {
    open: () => void open(), next, tasks: TASKS,
    /** The next step, if you can pay for it, as a place in the world. */
    goal() { const t = next(); return t && g.intro && can(t) ? { x: VALE.x + t.at.x, z: VALE.z + t.at.z, name: t.title } : null; },
    start() { const t = next(); if (t) void doTask(t); },
    /** Field jobs earn stars for the valley too. */
    reward(n: number) { g.stars += n; },
    get on() { return talking || playing || !$('#modal').hidden; }, get puzzle() { return playing; }, get view() { return view; }, get call() { const t = next(); return !g.intro || (!!t && can(t)) || full('oil') || full('gas'); },
    tick(t: number, dt: number) {
      sound.on = !h.save.muted; produce(dt); g.seen = Date.now(); const w = h.where(); if (view || Math.hypot(w.x - VALE.x, w.z - VALE.z) < 330) vale.tick(t, dt, calm, h.blocks);
      if ((acc += dt) > 0.5) { acc = 0; if (!$('#modal').hidden) refresh(); for (const p of KINDS) if (full(p) && !told[p]) { told[p] = true; if (!talking) h.toast(`Your ${p} order is full. Tap Valley to deliver it.`, PEOPLE[PRODUCTS[p].who].name); } }
    },
  };
}
