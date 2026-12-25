/** The endless part: player level, the world map, the games room, and every country after the first valley. */
import { areaAt, makeAbroad, plotAt, SITE } from './abroad';
import { makeBoard, type Screen } from './board';
import { play } from './chime';
import type { Who } from './content';
import { ideas, keyOf, type Idea } from './advice';
import * as L from './land';
import { ENDLESS, ENDLESS_IDS, type Endless } from './more';
import { COIN, portrait, STAR } from './portrait';
import { ARROW, GLOBE, icon, PAD, side } from './town';

export interface JourneySave { xp: number; level: number; at: number; lands: Record<number, L.Land>; lv: Partial<Record<Endless, number>>; n: number; met: number[] }
export interface JourneyHost {
  save: { money: number; vale: { stars: number; level: number; done: Record<string, number> }; stars: Record<string, number>; world?: JourneySave }; store(): void; calm: boolean; screen: Screen; toast(t: string): void;
  /** Shows a card and gives back the number of the button. */
  card(html: string): Promise<number>; home(on: boolean): void; puzzle(): Promise<number>; leave(): void;
}
const WHO: Record<L.Good, Who> = { oil: 'marta', gas: 'anton', fuel: 'linh', lng: 'kaito' }, NAME: Record<L.Good, [string, string]> = { oil: ['crude oil', 'barrels'], gas: ['gas', 'thousand m³'], fuel: ['fuel', 'barrels'], lng: ['LNG', 'tonnes'] };
const FACE: Record<L.Good, Who[]> = { oil: ['linh', 'rosa', 'marta', 'linh', 'rosa', 'marta', 'priya', 'priya'], gas: ['anton', 'omar', 'anton', 'anton', 'omar', 'anton', 'omar', 'omar'], fuel: ['priya', 'priya', 'marta', 'linh', 'marta', 'rosa', 'rosa', 'linh'], lng: ['kaito', 'kaito', 'kaito', 'kaito', 'kaito', 'kaito', 'kaito', 'kaito'] };
const LENS = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="20" cy="20" r="13" fill="#d9f0f8" stroke="#46525e" stroke-width="5"/><path d="M30 30l13 13" stroke="#8a5a34" stroke-width="7" stroke-linecap="round"/></svg>', BIT = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M20 3h8v20h-8z" fill="#8d9aa6"/><path d="M12 22h24l-12 22z" fill="#d23c2e"/><path d="M15 28l16-4M19 36l10-4" stroke="#fff" stroke-width="3"/></svg>', LOCK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 22v-7a10 10 0 0 1 20 0v7" fill="none" stroke="#46525e" stroke-width="5"/><rect x="9" y="21" width="30" height="22" rx="5" fill="#f0a01e"/></svg>', WRENCH = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M40 12a11 11 0 0 1-15 13L12 40a5 5 0 0 1-6-6l15-13A11 11 0 0 1 34 6l-7 7 1 6 6 1z" fill="#fff"/></svg>', UP = ARROW, CRANE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 44V8h28v5H17v31z" fill="#f0a01e"/><path d="M34 13v10" stroke="#46525e" stroke-width="3"/><path d="M26 23h16v11H26z" fill="#1f7fc4"/><path d="M5 40h38v5H5z" fill="#46525e"/></svg>';
/** A small landscape for the world map. */
const scenery = (b: L.Biome | 'home', sea: boolean) => { const c = { tropic: ['#bfe7f5', '#5d9d4e', '#86c25a'], desert: ['#f8dcae', '#c98a50', '#e2b878'], snow: ['#cfe2ee', '#9fb6c4', '#f3f8fa'], steppe: ['#d8e6ec', '#9c9a5e', '#c2bb6a'], jungle: ['#cdebe0', '#2f7a3c', '#5fa848'], home: ['#cfeaf3', '#d58a55', '#86c25a'] }[b]; return `<svg viewBox="0 0 120 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h120v76H0z" fill="${c[0]}"/><circle cx="94" cy="17" r="8" fill="#ffe27a"/><path d="M0 48q22-30 44-8 20-26 44-4 16-14 32 0v40H0z" fill="${c[1]}"/><path d="M0 56q50-12 120 0v20H0z" fill="${sea ? '#1f9fbd' : c[2]}"/>${sea ? '<path d="M44 58l3-18h26l3 18" fill="none" stroke="#d23c2e" stroke-width="4"/><path d="M40 36h40v6H40z" fill="#46525e"/><path d="M54 36l5-20 5 20z" fill="none" stroke="#fff" stroke-width="3"/>' : '<path d="M48 62l8-20 8 20" fill="none" stroke="#46525e" stroke-width="4"/><path d="M38 47l36-11v8l6 2v-14l-5-3-37 12z" fill="#d23c2e"/>'}</svg>`; };
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], $n = (n: number) => `$${L.short(n)}`;

export function makeJourney(h: JourneyHost) {
  const v = h.save.vale, first = !h.save.world, w: JourneySave = (h.save.world ??= { xp: 0, level: 1, at: -1, lands: {}, lv: {}, n: 0, met: [] });
  if (first) { w.xp = 45 * Object.keys(v.done).length + 25 * (v.level - 1) + 60 * Object.keys(h.save.stars).length; w.level = L.levelOf(w.xp); }
  const root = document.querySelector<HTMLElement>('#land')!, view = makeAbroad(); let mend = 0, scan = 0, land: L.Land | null = null, busy = false, gaming = false, trouble = 0, helped = 0, barKey = '', saveIn = 5, clock = 0;
  root.innerHTML = `<div class="pins"></div><header><button class="walk lv" data-do="level"></button><span class="chip" id="l-stars">${STAR}<b></b></span><span class="chip" id="l-coins">${COIN}<b></b></span><b class="where"></b></header>${side([['world', GLOBE, 'World'], ['games', PAD, 'Games']])}<p class="b-tip" role="status"></p><footer><div class="stores"></div><div class="nowbar"></div></footer>`;
  const b = makeBoard(root, { screen: h.screen, calm: h.calm, origin: { x: 0, z: 0 }, dist: () => (innerWidth < innerHeight ? 60 : 50), clamp(g) { g.x = Math.min(52, Math.max(-52, g.x)); g.z = Math.min(56, Math.max(-46, g.z)); }, click: (k, id, from) => { if (!busy) act[k]?.(id, from); },
    ground(x, y) { if (busy || !land) return; const l = land, far = (p: { x: number; z: number }) => { const s = h.screen(p.x, 1.5, p.z); return s.ok ? Math.hypot(s.x - x, s.y - y) : 999; }, all: [number, () => void][] = l.plots.slice(0, l.areas * L.PER).map((_, k) => [far(plotAt(k)), () => void plotSheet(k)]); for (const id of Object.keys(l.b) as L.BuildId[]) all.push([far({ x: SITE[id][0], z: SITE[id][1] }), () => void buildSheet(id)]); const top = all.sort((p, q) => p[0] - q[0])[0]; if (top && top[0] < 46) top[1](); } });
  const { q, tip } = b, store = (g: L.Good) => q(`.store[data-p="${g}"]`), open = () => 'loading' in v.done, unlocked = (i: number) => open() && (i === 0 || (!!w.lands[i - 1] && L.finished(w.lands[i - 1]))), rich = (c: number, s = 0) => h.save.money >= c && v.stars >= s, top = () => Math.max(0, ...Object.keys(w.lands).map(Number));
  const lack = (c: number, s = 0) => [v.stars < s ? `${s - v.stars} more stars` : '', h.save.money < c ? `${$n(c - h.save.money)} more` : ''].filter(Boolean).join(' and ');
  /** Only one card at a time; the world behind it keeps running. */
  const card = async (html: string) => { busy = true; const r = await h.card(html); busy = false; return r; }, close = '<button class="x" data-v="0" aria-label="Close">×</button>';

  // ---- experience
  let parties = 0; const gain = (n: number) => { w.xp += Math.round(n * (land ? L.expFactor(land) : 1)); const now = L.levelOf(w.xp); parties += Math.max(0, now - w.level); };
  async function party() { if (!parties || busy || gaming) return; parties--; w.level++; const g = L.levelGift(w.level), was = L.rank(w.level - 1), is = L.rank(w.level); h.save.money += g.coins; v.stars += g.stars; h.store(); play.win(); await card(`<div class="card"><p class="medal">${w.level}</p><h2>Level ${w.level}!</h2><p>${was === is ? `You are a great ${is.toLowerCase()}.` : `You are promoted to <b>${is.toLowerCase()}</b>.`}</p><p class="reward">${g.stars} ${STAR} ${$n(g.coins)} ${COIN}</p><button class="go" data-v="1">Thank you</button></div>`); }
  const badge = () => `Lv ${w.level}`, rank = () => `${L.rank(w.level)}. ${L.short(L.xpFor(w.level + 1) - w.xp)} more experience to level ${w.level + 1}.`;

  // ---- games
  async function playGame(k: Endless) { gaming = true; hide(true); const n = w.lv[k] ?? 1, s = await ENDLESS[k].play(n, ++w.n * 7 + n); gaming = false; if (s) { w.lv[k] = n + 1; v.stars += s; gain(12 * s); if (land) land.count.games++; h.store(); } hide(false); return s; }
  const hide = (on: boolean) => { document.body.classList.toggle('story', on); if (land) b.show(!on); else h.home(!on); };
  const coinsFor = (k: Endless, s: number) => Math.round(((50 + 8 * Math.min(40, w.lv[k] ?? 1)) * s * L.scale(land?.i ?? 0)) / 10) * 10;
  /** All games in one place, each with its own endless levels. */
  async function room() {
    for (;;) {
      const r = await card(`<div class="card list"><header><h2>Games</h2>${close}</header><p class="ask">Every win gives stars, money and experience. Most games get harder with each level, and there is always a next level.</p><div class="room"><button data-v="100">${PUZ}<b>Star puzzle</b><span>Level ${v.level}</span></button>${ENDLESS_IDS.map((k, i) => `<button data-v="${i + 1}">${ENDLESS[k].icon}<b>${ENDLESS[k].name}</b><span>Level ${w.lv[k] ?? 1}</span></button>`).join('')}</div></div>`);
      if (!r) return; if (r === 100) { gaming = true; hide(true); const s = await h.puzzle(); gaming = false; if (s) { gain(12 * s); if (land) land.count.games++; } hide(false); continue; }
      await win(ENDLESS_IDS[r - 1]);
    }
  }
  async function win(k: Endless) { const s = await playGame(k); if (!s) return; const c = coinsFor(k, s); h.save.money += c; h.store(); play.coin(); tip(`You won ${s} ${s === 1 ? 'star' : 'stars'} and ${$n(c)}.`); }
  const PUZ = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 6h16v16H6z" fill="#e8413a"/><path d="M26 6h16v16H26z" fill="#1f8fd0"/><path d="M6 26h16v16H6z" fill="#f0a01e"/><path d="M34 25l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd23c" stroke="#c98200"/></svg>';

  // ---- travelling
  function enter(l: L.Land) { h.home(false); if (land && land !== l) land.seen = Date.now(); land = l; w.at = l.i; L.away(l, (Date.now() - l.seen) / 1000); l.seen = Date.now(); view.load(l); view.crowd.big(true); view.crowd.rest(Math.max(0.6, 2 - 0.2 * (l.b.airport ?? 0))); view.crowd.clients(line()); barKey = ''; shown = null; look = 0; skipped.clear(); trouble = mend = 0; b.look(0, innerWidth < innerHeight ? 2 : 6, true); b.show(true); q('.where').textContent = L.title(l.i); const got = Math.floor(l.owed); if (got >= 10) { l.owed = 0; h.save.money += got; tip(`While you were away, ${L.title(l.i)} earned ${$n(got)}.`, 6000); } h.store(); }
  function goHome() { if (land) land.seen = Date.now(); land = null; w.at = -1; b.show(false); h.home(true); h.store(); }
  async function travel(i: number) {
    const l = (w.lands[i] ??= L.makeLand(i)); enter(l); if (w.met.includes(i)) return; w.met.push(i); const c = L.country(i);
    await card(`<div class="card"><div class="postcard">${scenery(c.biome, c.sea)}</div><p class="tag">New country</p><h2>${L.title(i)}</h2><p>${c.fact}</p><p><b>${c.twist}</b></p><button class="go" data-v="1">Start exploring</button></div>`); h.store();
  }
  /** The world map: every country so far, and the next ones. */
  async function world() {
    if (!open()) { tip('The world opens as soon as you can sell oil in your valley.'); h.toast('The world opens as soon as you can sell oil in your valley.'); return; }
    for (;;) {
      const last = top() + (w.lands[top()] && L.finished(w.lands[top()]) ? 1 : 0), now = Date.now(); for (const l of Object.values(w.lands)) if (l !== land) { L.away(l, (now - l.seen) / 1000); l.seen = now; }
      const row = (i: number) => { const c = L.country(i), l = w.lands[i], ok = unlocked(i), here = land?.i === i, part = l ? Math.min(1, l.won / L.FINISH) : 0; return `<article class="land${here ? ' here' : ''}${ok ? '' : ' shut'}"><div class="pic2">${scenery(c.biome, c.sea)}</div><div><b>${L.title(i)}</b><p class="ask">${!ok ? `Finish ${i ? L.title(i - 1) : 'the first oil sale'} first` : l ? (L.finished(l) ? `Complete, ${l.won} contracts` : `${l.won} of ${L.FINISH} contracts`) : `${c.rock}. ${c.twist}`}</p>${l && !L.finished(l) ? `<div class="bar"><i style="width:${part * 100}%"></i></div>` : ''}${l && l.owed >= 10 ? `<button class="go small" data-v="${2000 + i}">Take ${$n(l.owed)}</button>` : ''}</div>${here ? '<span class="tagg">You are here</span>' : ok ? `<button class="go" data-v="${1000 + i}">${l ? 'Visit' : 'Go'}</button>` : `<i class="lockk">${LOCK}</i>`}</article>`; };
      const r = await card(`<div class="card list"><header><h2>World map</h2>${close}</header><article class="land${land ? '' : ' here'}"><div class="pic2">${scenery('home', false)}</div><div><b>Wildcat County</b><p class="ask">Your home valley</p></div>${land ? '<button class="go" data-v="999">Visit</button>' : '<span class="tagg">You are here</span>'}</article>${Array.from({ length: last + 3 }, (_, i) => row(i)).join('')}<p class="ask">After each country comes another one. Finished countries pay you a share, also while you are away.</p></div>`);
      if (r >= 2000) { const l = w.lands[r - 2000]; h.save.money += Math.floor(l.owed); l.owed = 0; play.coin(); h.store(); continue; } if (r === 999) return goHome(); if (r >= 1000) return travel(r - 1000); return;
    }
  }

  // ---- work in a country
  const line = () => L.GOODS_LIST.filter((g) => L.makes(land!, g) || (g === 'oil' && !L.GOODS_LIST.some((x) => L.makes(land!, x)))), name = (g: L.Good) => L.country(land!.i).people[L.GOODS_LIST.indexOf(g)], face = (g: L.Good) => FACE[g][land!.i % 8] ?? WHO[g];
  const pay = (coins: number, stars = 0) => { h.save.money -= coins; v.stars -= stars; }, redraw = () => { view.sync(land!); view.crowd.clients(line()); h.store(); };
  const nicer = (n: number) => (n < 100 ? n.toFixed(1) : L.short(n)), deal = (label: string, ok: boolean, no: string) => `<button class="go" data-v="1" ${ok ? '' : 'disabled'}>${label}</button>${ok ? '' : `<p class="short">You need ${no}.</p>`}`;
  async function explore(k: number) {
    const l = land!, p = l.plots[k], c = L.costs.explore(l), s = await playGame(pick(['seismic', 'rocks', 'logs'] as const)); if (!s) { tip('You can study this place again at any time.'); return; }
    pay(c); const hit = L.explore(l, k, s); gain(20); redraw(); (hit ? play.win : play.lose)();
    await card(hit ? `<div class="card"><div class="bigico">${icon(p.p)}</div><h2>You found ${p.p === 'oil' ? 'oil' : 'gas'}!</h2><p>${p.size > 1.25 ? 'A large field. It will flow very well.' : p.size > 1 ? 'A good field, larger than most.' : 'A small field, but worth drilling.'}</p><button class="go" data-v="1">Great</button></div>` : '<div class="card"><h2>A dry hole</h2><p>There is no useful oil or gas here. This happens to every company. You can give the land back to nature, or try the next place.</p><button class="go" data-v="1">On to the next</button></div>');
  }
  async function drill(k: number) { const l = land!, p = l.plots[k], c = L.costs.drill(l), s = await playGame(pick(['drill', 'mud', 'steer'] as const)); if (!s) { tip('The rig is waiting. Try again at any time.'); return; } pay(c); L.drill(l, k); gain(30); redraw(); play.build(); tip(`The ${p.p} well is producing.`); }
  async function upgrade(k: number) {
    const l = land!, p = l.plots[k], c = L.costs.upgrade(l, p); if ((p.lv + 1) % 5 === 0 && !(await playGame(pick(['sort', 'pack', 'pipes', 'cooling'] as const)))) return false;
    pay(c); p.lv++; gain(8); redraw(); play.build(); if (p.lv === L.AUTO) { L.newOrder(l, p.p); tip(`Automatic! Your ${NAME[p.p][0]} now sells by itself.`, 6000); } return true;
  }
  function openArea() { const l = land!, c = L.costs.area(l); pay(c.coins, c.stars); l.areas++; gain(40); redraw(); play.build(); tip('A new area is open, with four places to explore.'); }
  const does = (id: L.BuildId) => { const n = land!.b[id] ?? 0, d = L.BUILDS[id]; return (id === 'refinery' || id === 'lng') && n === 1 ? `Your ${NAME[id === 'lng' ? 'lng' : 'fuel'][0]} will sell by itself` : d.does; };
  function construct(id: L.BuildId) {
    const l = land!, c = L.costs.build(l, id), text = does(id); pay(c.coins, c.stars); l.b[id] = (l.b[id] ?? 0) + 1; if ((id === 'refinery' || id === 'lng') && l.b[id] === L.AUTO) L.newOrder(l, id === 'lng' ? 'lng' : 'fuel');
    gain(25); b.look(SITE[id][0], SITE[id][1] + 4); view.crowd.rest(Math.max(0.6, 2 - 0.2 * (l.b.airport ?? 0))); redraw(); play.build(); tip(`${L.BUILDS[id].name}: ${text}.`);
  }
  async function plotSheet(k: number) {
    const l = land!, p = l.plots[k], at = plotAt(k); b.look(at.x, at.z + 8);
    if (p.s === 0) { const c = L.costs.explore(l); if (!(await card(`<div class="card"><header class="end">${close}</header><div class="bigico">${LENS}</div><h2>Explore this place</h2><p>Play a study game, then drill a test well. Better studies find more:</p><p class="odds">${[1, 2, 3].map((s) => `<span>${STAR.repeat(s)}<b>${L.chance(s) * 100}%</b></span>`).join('')}</p>${deal(`Explore for ${$n(c)}`, rich(c), lack(c))}</div>`))) return; return explore(k); }
    if (p.s === 1) { const c = L.costs.drill(l); if (!(await card(`<div class="card"><header class="end">${close}</header><div class="bigico">${BIT}</div><h2>Drill the ${p.p} well</h2><p>Win a drilling game and the well starts to produce.</p>${deal(`Drill for ${$n(c)}`, rich(c), lack(c))}</div>`))) return; return drill(k); }
    if (p.s === 3) { const c = L.costs.restore(l); if (!(await card(`<div class="card"><header class="end">${close}</header><h2>Give the land back</h2><p>Close the well safely and ${L.country(l.i).sea ? 'build a reef for fish' : 'plant trees'}. You earn 2 ${STAR}.</p>${deal(`Restore for ${$n(c)}`, rich(c), lack(c))}</div>`))) return; pay(c, -2); p.s = 4; gain(15); redraw(); play.build(); return; }
    if (p.s === 4) { tip('Nature is back here.'); return; } if (p.broken) return repair(k);
    for (;;) { const c = L.costs.upgrade(l, p), next = { ...p, lv: p.lv + 1 }, special = (p.lv + 1) % 5 === 0;
      if (!(await card(`<div class="card"><header class="end">${close}</header><div class="bigico">${icon(p.p)}</div><h2>${p.p === 'oil' ? 'Oil' : 'Gas'} well, level ${p.lv}</h2><p class="odds"><span>Now<b>${nicer(L.flowRate(l, p))}/s</b></span><span>Level ${p.lv + 1}<b>${nicer(L.flowRate(l, next))}/s</b></span></p>${p.lv < L.AUTO ? `<p><b>Level 2 is automatic:</b> the well fills the tanks, and your ${NAME[p.p][0]} sells by itself.</p>` : '<p>Automatic: this well works and sells by itself.</p>'}${special ? '<p>Every fifth level is a large job, with a game to win.</p>' : ''}${deal(`Upgrade for ${$n(c)}`, rich(c), lack(c))}</div>`))) return;
      if (!(await upgrade(k))) return; }
  }
  async function repair(k: number) { const l = land!, p = l.plots[k], s = await playGame(pick(['leaks', 'fill', 'pipes'] as const)); if (!s) { tip('The well stands still until it is repaired.'); return; } p.broken = false; l.count.repairs++; gain(15); h.store(); play.build(); tip('Repaired! The well is producing again.'); }
  async function areaSheet() { const l = land!, c = L.costs.area(l), at = areaAt(l.areas); b.look(at.x, at.z + 8); if (!(await card(`<div class="card"><header class="end">${close}</header><div class="bigico">${LOCK}</div><h2>Open a new area</h2><p>Four more places to look for oil and gas.</p>${deal(`Open for ${c.stars} ${STAR} ${$n(c.coins)}`, rich(c.coins, c.stars), lack(c.coins, c.stars))}</div>`))) return; openArea(); }
  /** One building, after a tap on its place on the map. */
  async function buildSheet(id: L.BuildId) {
    const l = land!, d = L.BUILDS[id], n = l.b[id] ?? 0; b.look(SITE[id][0], SITE[id][1] + 4); if (!L.canBuild(l, id)) { tip(`${d.name}, level ${n}. ${d.does}.`); return; } const c = L.costs.build(l, id);
    if (await card(`<div class="card"><header class="end">${close}</header><div class="bigico">${CRANE}</div><h2>${n ? `${d.name}, level ${n}` : d.name}</h2><p>${does(id)}.</p>${deal(`${n ? 'Upgrade' : 'Build'} for ${c.stars} ${STAR} ${$n(c.coins)}`, rich(c.coins, c.stars), lack(c.coins, c.stars))}</div>`)) construct(id);
  }

  // ---- the game suggests what to do next
  type Hint = Idea | { k: 'travel'; coins: 0; stars: 0 };
  let shown: Hint | null = null, since = 0, look = 0; const skipped = new Map<string, number>(), key = (i: Hint) => (i.k === 'travel' ? 'travel' : keyOf(i));
  const game = () => [...ENDLESS_IDS].sort((x, y) => (w.lv[x] ?? 1) - (w.lv[y] ?? 1))[0];
  /** The present suggestion stays until it is done, unless something more important comes up. */
  function suggest(l: L.Land) {
    const all: Hint[] = ideas(l, h.save.money, v.stars, since > 3); if (L.finished(l) && !w.lands[l.i + 1]) all.unshift({ k: 'travel', coins: 0, stars: 0 }); for (const [k, t] of skipped) if (clock > t) skipped.delete(k);
    let free = all.filter((i) => !skipped.has(key(i))); if (!free.length) { skipped.clear(); free = all; } const top = free[0], same = shown && free.find((i) => key(i) === key(shown!)); shown = same && same.k !== 'game' && !['claim', 'fix', 'travel'].includes(top.k) ? same : top;
  }
  const place = (i: Hint) => (i.k === 'build' ? { x: SITE[i.b][0], z: SITE[i.b][1] } : i.k === 'area' ? areaAt(land!.areas) : 'plot' in i ? plotAt(i.plot) : null);
  const aim = (i: Idea): string => (i.k === 'build' ? L.BUILDS[i.b].name.toLowerCase() : i.k === 'area' ? 'a new area' : i.k === 'upgrade' ? 'a better well' : i.k === 'drill' ? 'drilling' : 'exploring');
  function words(i: Hint): { art: string; title: string; why: string; go: string } {
    const l = land!, price = `${i.stars ? `${i.stars} ${STAR} ` : ''}${i.coins ? $n(i.coins) : ''}`, goal = i.k !== 'travel' && i.contract ? 'This also completes a contract.' : '';
    switch (i.k) {
      case 'travel': return { art: GLOBE, title: `Travel to ${L.title(l.i + 1)}`, why: 'This country is complete. The next one is waiting.', go: 'Travel' };
      case 'claim': { const c = l.open.find((x) => x.n === i.n)!, g = L.prize(l, c); return { art: `<i class="big">${STAR}</i>`, title: `Done: ${L.says(c).replace(/^Build: /, '')}`, why: `Your reward is ${g.stars} ${STAR} and ${$n(g.coins)}.`, go: 'Take' }; }
      case 'fix': return { art: `<i class="red">${WRENCH}</i>`, title: 'Repair the broken well', why: 'It stands still until it is repaired.', go: 'Repair' };
      case 'explore': return { art: LENS, title: 'Look for oil and gas', why: goal && l.open.some((c) => c.k === 'wells') ? 'You need more wells.' : 'Win a study game, then drill a test well.', go: `Explore<br>${price}` };
      case 'drill': return { art: BIT, title: `Drill the ${l.plots[i.plot].p} well`, why: 'Then it starts to produce.', go: `Drill<br>${price}` };
      case 'upgrade': { const p = l.plots[i.plot]; return { art: icon(p.p), title: `Upgrade ${p.p === 'oil' ? 'an oil' : 'a gas'} well to level ${p.lv + 1}`, why: p.lv < L.AUTO ? `Your ${NAME[p.p][0]} will sell by itself.` : goal || 'It will produce 20% more.', go: `Upgrade<br>${price}` }; }
      case 'area': return { art: LOCK, title: 'Open a new area', why: 'Four more places to explore.', go: `Open<br>${price}` };
      case 'build': { const n = l.b[i.b] ?? 0; return { art: CRANE, title: n ? `${L.BUILDS[i.b].name}, level ${n + 1}` : `Build: ${L.BUILDS[i.b].name.toLowerCase()}`, why: `${does(i.b)}.`, go: `${n ? 'Upgrade' : 'Build'}<br>${price}` }; }
      case 'game': { const g = game(); return { art: ENDLESS[g].icon, title: `Play: ${ENDLESS[g].name}, level ${w.lv[g] ?? 1}`, why: i.why === 'contract' ? `Win ${i.missing} more ${i.missing === 1 ? 'game' : 'games'} for your contract.` : i.why === 'fun' || !i.then ? 'Win stars, money and experience.' : i.why === 'stars' ? `You need ${i.missing} more ${i.missing === 1 ? 'star' : 'stars'} for ${aim(i.then)}.` : `Win money for ${aim(i.then)}.`, go: 'Play' }; }
    }
  }
  async function follow() {
    const i = shown, l = land; if (!i || !l || busy || gaming) return; if (i.k === 'claim' && !l.open.some((c) => c.n === i.n)) { shown = null; look = 0; return; } if (!rich(i.coins, i.stars)) { play.no(); return; } const p = place(i); if (p) b.look(p.x, p.z + 8); skipped.clear(); since = i.k === 'game' ? 0 : since + 1; shown = null;
    if (i.k === 'travel') await travel(l.i + 1); else if (i.k === 'claim') await take(l.open.find((c) => c.n === i.n)!); else if (i.k === 'fix') await repair(i.plot); else if (i.k === 'explore') await explore(i.plot); else if (i.k === 'drill') await drill(i.plot); else if (i.k === 'upgrade') await upgrade(i.plot); else if (i.k === 'area') openArea(); else if (i.k === 'build') construct(i.b); else await win(game());
  }
  async function take(c: L.Contract) {
    const l = land!, was = L.finished(l), g = L.claim(l, c); if (!g) return; h.save.money += g.coins; v.stars += g.stars; gain(50); play.coin(); h.store(); tip(`Contract done: ${g.stars} stars and ${$n(g.coins)}.`);
    if (!was && L.finished(l)) { gain(200); play.win(); const r = await card(`<div class="card"><div class="postcard">${scenery(L.country(l.i).biome, L.country(l.i).sea)}</div><p class="tag">Country complete</p><h2>${L.title(l.i)} is thriving</h2><p class="bigstars">${`<span class="on">${STAR}</span>`.repeat(3)}</p><p>It now pays you a share of its profit, also while you are away. A new country is waiting: <b>${L.title(l.i + 1)}</b>.</p><button class="go" data-v="1">Travel to ${L.title(l.i + 1)}</button><button class="go plain" data-v="0">Stay a little longer</button></div>`); if (r) await travel(l.i + 1); }
  }
  /** Hands the goods to the waiting client. Automatic sales do the same, only more quietly. */
  function sale(g: L.Good, from: DOMRect | null, auto = false) {
    if (!view.crowd.serve(g)) return 0; const n = L.sell(land!, g); h.save.money += n; if (g === 'oil') view.truck(); gain(auto ? 2 : 10); if (!auto) { helped |= 2; h.store(); }
    if (from && b.on) b.fly(store(g).getBoundingClientRect(), from, icon(g), auto ? 2 : 5, () => { if (!auto) play.coin(); b.fly(from, q('#l-coins').getBoundingClientRect(), COIN, auto ? 3 : 7, () => { b.bump(q('#l-coins')); if (!auto) play.coin(); }); }); return n;
  }
  /** Where something is on the screen, or null when it cannot be seen. */
  const spot = (x: number, y: number, z: number) => { const p = h.screen(x, y, z); return b.on && p.ok && p.x > 0 && p.y > 50 && p.x < innerWidth && p.y < innerHeight ? new DOMRect(p.x - 17, p.y - 17, 34, 34) : null; };
  /** Upgraded wells and plants bring their goods to the tanks, and their products sell without a tap. */
  function automatic(l: L.Land) {
    const bring = (g: L.Good, id: string, n: number, x: number, z: number) => { if (!n) return; view.empty(id); const r = spot(x, 3, z), s = root.querySelector(`.store[data-p="${g}"]`); if (r && s) b.fly(r, s.getBoundingClientRect(), icon(g), 2, () => b.bump(s)); };
    l.plots.forEach((p, k) => { if (p.s === 2 && p.lv >= L.AUTO && p.ready >= L.pileCap(l, p) * 0.35) { const a = plotAt(k); bring(p.p, `well${k}`, L.collect(l, k), a.x + 2.6, a.z + 3.4); } });
    for (const g of ['fuel', 'lng'] as const) if (L.autoPlant(l, g) && l.plant[g] >= L.plantCap(l, g) * 0.35) { const [x, z] = SITE[g === 'fuel' ? 'refinery' : 'lng']; bring(g, g, L.collectPlant(l, g), x + 1, z + 3.4); }
    for (const g of L.GOODS_LIST) { const o = l.order[g], c = view.crowd.guest(g); if (o && c && L.autoSells(l, g) && l.stock[g] >= o.need) sale(g, spot(c.x, 4, c.z), true); }
  }
  const act: Record<string, (id: string, from: DOMRect) => void> = {
    do(id) { play.tap(); ({ world, games: room, follow, other: () => { if (shown) { skipped.set(key(shown), clock + 90); shown = null; look = 0; } }, show: () => { const p = shown && place(shown); if (p) b.look(p.x, p.z + 8); }, level: () => tip(rank()) } as Record<string, () => unknown>)[id]?.(); },
    site: (id) => void buildSheet(id as L.BuildId),
    well(id, from) { const l = land!, g = l.plots[+id].p, n = L.collect(l, +id); if (!n) { play.no(); tip('Your tanks are full. Sell something, or build more tanks.'); return; } play.pop(2); view.empty(`well${id}`); b.fly(from, store(g).getBoundingClientRect(), icon(g), 5, () => { b.bump(store(g)); play.coin(); }); gain(1); helped |= 1; },
    plant(id, from) { const g = id as 'fuel' | 'lng'; if (!L.collectPlant(land!, g)) { play.no(); tip('Your tanks are full. Sell something, or build more tanks.'); return; } play.pop(2); view.empty(g); b.fly(from, store(g).getBoundingClientRect(), icon(g), 5, () => { b.bump(store(g)); play.coin(); }); gain(1); },
    client(id, from) { const l = land!, g = id as L.Good, o = l.order[g]; if (!o || !L.makes(l, g)) { play.talk(); tip(`${name(g)}: I would like to buy ${NAME[g][0]}. Can you find some?`); return; } if (l.stock[g] < o.need) { play.talk(); tip(`${name(g)}: I need ${L.short(o.need - l.stock[g])} more ${NAME[g][1]} of ${NAME[g][0]}.`); return; }
      const n = sale(g, from); if (n) tip(`${name(g)} paid ${$n(n)}. Thank you!`, 2600); },
    plot: (id) => void plotSheet(+id), up: (id) => void plotSheet(+id), fix: (id) => void repair(+id), area: () => void areaSheet(),
    store(id) { if (id === 'clients') { b.look(0, 14); return; } const l = land!, g = id as L.Good; if (g === 'fuel' || g === 'lng') { const [x, z] = SITE[g === 'fuel' ? 'refinery' : 'lng']; b.look(x, z + 4); return; } const k = l.plots.map((p, i) => ({ p, i })).filter((x) => x.p.s === 2 && x.p.p === g).sort((x, y) => y.p.ready - x.p.ready)[0]; if (k) b.look(plotAt(k.i).x, plotAt(k.i).z + 6); },
  };
  return {
    scene: view.scene, badge, rank, gain, room, world, save: w, act: (k: string, id: string) => act[k]?.(id, root.getBoundingClientRect()),
    get on() { return !!land; }, get busy() { return busy || gaming; }, get playing() { return gaming; }, get view() { return b.view; }, get land() { return land; }, get open() { return open(); }, get at() { return w.at; },
    /** Continue where the player left off. */
    resume() { if (w.at >= 0 && w.lands[w.at]) { enter(w.lands[w.at]); return true; } return false; },
    /** Level-ups are celebrated when nothing else is open. */
    party: () => void party(),
    tick(t: number, dt: number) {
      const l = land; if (!l) return; clock += dt; L.run(l, dt); l.seen = Date.now(); view.tick(t, dt, h.calm, b.at); if ((saveIn -= dt) < 0) { saveIn = 5; h.store(); }
      if ((scan += dt) > 0.4) { scan = 0; automatic(l); }
      if (l.b.crew && l.plots.some((p) => p.broken)) { if ((mend += dt) > 60 / l.b.crew) { mend = 0; l.plots.forEach((p) => { if (p.broken) { p.broken = false; l.count.repairs++; } }); tip('Your field crew has repaired the well.'); } } else mend = 0;
      if (!busy && !gaming && L.wells(l).length > 1 && (trouble += dt) > L.calm(l)) { trouble = 0; if (!l.plots.some((p) => p.broken)) { const ok = l.plots.map((p, k) => ({ p, k })).filter((x) => x.p.s === 2), x = pick(ok); x.p.broken = true; play.no(); tip('A well has broken down! Tap the red wrench to repair it.'); } }
    },
    /** Runs after the camera has moved, so that the bubbles stay in place. */
    draw(dt: number) {
      const l = land; if (!l || !b.on) return; b.begin(dt); if (parties) void party(); if ((look -= dt) <= 0 || (shown?.k === 'claim' && !l.open.some((c) => c.n === (shown as { n: number }).n))) { look = 0.4; suggest(l); } const mark = shown ? key(shown) : ''; const tall = L.country(l.i).sea ? 2.2 : 0, cash = h.save.money;
      for (let k = 0; k < l.areas * L.PER; k++) { const p = l.plots[k], at = plotAt(k);
        if (p.s === 2) { const cap = L.pileCap(l, p); if (p.broken) { b.pin(`fix:${k}`, 'must bad full', WRENCH, 'Repair this well', at.x, 4 + tall, at.z); continue; } if (p.lv < L.AUTO && p.ready >= cap * 0.25) b.pin(`well:${k}`, p.ready >= cap * 0.99 ? 'give full' : 'give', `${icon(p.p)}<b>${L.short(p.ready)}</b>`, `Collect ${L.short(p.ready)} ${NAME[p.p][1]} of ${NAME[p.p][0]}`, at.x + 2.6, 3.4 + tall, at.z + 3.4); if (at.z > b.at.z - 36) b.pin(`up:${k}`, cash >= L.costs.upgrade(l, p) ? 'up can' : 'up', `${UP}<b>${p.lv < L.AUTO ? 'Auto' : p.lv}</b>`, `Well level ${p.lv}, upgrade`, at.x - 4, tall, at.z + 6.4); }
        else if (p.s === 0) b.pin(`plot:${k}`, mark === `explore${k}` ? 'spot here' : 'spot', `${LENS}<b>${$n(L.costs.explore(l))}</b>`, 'Explore this place', at.x, 1.5, at.z); else if (p.s === 1) b.pin(`plot:${k}`, 'must', `${BIT}`, `Drill the ${p.p} well`, at.x, 4.6, at.z); }
      if (l.areas < L.AREAS) { const at = areaAt(l.areas), c = L.costs.area(l); b.pin('area:x', mark === 'area' ? 'spot here' : 'spot', `${LOCK}<b>${c.stars} ${STAR}</b>`, 'Open a new area', at.x, 2, at.z); }
      for (const id of L.BUILD_IDS) { const n = l.b[id] ?? 0, [x, z] = SITE[id]; if (!L.canBuild(l, id) || z > b.at.z + 40) continue; const c = L.costs.build(l, id), ok = rich(c.coins, c.stars), sign = mark === `build${id}` ? ' here' : '', label = `${L.BUILDS[id].name}, ${n ? `level ${n}, upgrade` : 'build'}`;
        if (n) b.pin(`site:${id}`, `up${ok ? ' can' : ''}${sign}`, `${UP}<b>${n}</b>`, label, x - 6, 0.5, z + 5); else b.pin(`site:${id}`, `spot new${sign}`, `${CRANE}<b>${L.BUILDS[id].name}</b>`, label, x, 1, z); }
      for (const g of ['fuel', 'lng'] as const) { const cap = L.plantCap(l, g), [x, z] = SITE[g === 'fuel' ? 'refinery' : 'lng']; if (cap && !L.autoPlant(l, g) && l.plant[g] >= cap * 0.25) b.pin(`plant:${g}`, l.plant[g] >= cap * 0.99 ? 'give full' : 'give', `${icon(g)}<b>${L.short(l.plant[g])}</b>`, `Collect ${NAME[g][0]}`, x + 1, 3.4, z + 3.4); }
      for (const g of line()) { const c = view.crowd.guest(g); if (!c || c.z < b.at.z - 22) continue; const o = L.makes(l, g) ? l.order[g] : undefined, ok = !!o && l.stock[g] >= o.need; b.pin(`client:${g}`, `buy${ok ? ' ok' : ''}${o?.rush ? ' rush' : ''}`, `<i class="face">${portrait(face(g))}</i>${icon(g)}<b>${!o ? 'Wanted' : ok ? $n(L.worth(l, g)) : `${L.short(Math.min(l.stock[g], o.need))}/${L.short(o.need)}`}</b>${o?.rush ? `<u>Double pay ${Math.ceil(o.rush)}s</u>` : o && L.autoSells(l, g) ? '<u class="auto">Automatic</u>' : ''}${o && !ok ? `<em style="--f:${Math.floor((l.stock[g] / o.need) * 20) * 5}%"></em>` : ''}`, `${name(g)} wants ${NAME[g][0]}${ok ? ', ready to sell' : ''}`, c.x, 5.4, c.z); }
      b.end();
      const made = L.GOODS_LIST.filter((g) => L.makes(l, g)), say = shown && words(shown), now = [made.join(), mark, say?.title, say?.why, say?.go].join('|');
      if (now !== barKey) { barKey = now; q('.stores').innerHTML = made.length ? `<button class="store" data-pin="store:clients" aria-label="Go to the clients"><svg viewBox="0 0 48 46" class="prod" aria-hidden="true"><circle cx="17" cy="14" r="8" fill="#7a3f8c"/><path d="M3 41c0-20 28-20 28 0z" fill="#7a3f8c"/><circle cx="34" cy="17" r="7" fill="#e8503a"/><path d="M27 41c0-6-1-11-3-14 10-5 21 0 21 14z" fill="#e8503a"/></svg><b>Clients</b></button>${made.map((g) => `<button class="store" data-p="${g}" data-pin="store:${g}" aria-label="${NAME[g][0]} in the tanks">${icon(g)}<b></b></button>`).join('')}` : '';
        q('.nowbar').innerHTML = say ? `<div class="now idea"><button class="art" data-do="show" aria-label="Show the place">${say.art}</button><div><b>${say.title}</b><p>${say.why}</p></div><button class="go" data-do="follow">${say.go}</button></div><button class="go plain other" data-do="other">Other<br>idea</button>` : ''; if (say) b.bump(q('.idea .art')); }
      b.text([['#l-stars b', L.short(v.stars)], ['#l-coins b', $n(h.save.money)], ['.lv', badge()], ...made.map((g): [string, string] => [`.store[data-p="${g}"] b`, L.short(l.stock[g])])]);
      b.hint(!(helped & 1) && l.count.sales < 3 && l.plots.some((x) => x.s === 2 && x.lv < L.AUTO && x.ready > 9) ? 'Tap the goods at the well to collect them.' : '');
      const at0 = `${L.title(l.i)}${L.finished(l) ? '' : ` ${l.won}/${L.FINISH}`}`; if (q('.where').textContent !== at0) q('.where').textContent = at0;
    },
  };
}
export type Journey = ReturnType<typeof makeJourney>;
