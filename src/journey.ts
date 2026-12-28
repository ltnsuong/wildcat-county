/** The endless part: player level, the world map, the games room, and every country after the first valley. */
import type { Trip } from './film';
import { areaAt, makeAbroad, plotAt, roadTime, SITE, stopAt } from './abroad';
import { makeBoard, type Screen } from './board';
import { play } from './chime';
import type { Who } from './content';
import { ideas, keyOf, type Idea } from './advice';
import { HOUSE, makeHomeland } from './homeland';
import * as N from './nation';
import { placeOf } from './places';
import { myName } from './me';
import * as L from './land';
import { bank, prize, type Endless } from './levels';
import * as A from './accidents';
import * as D from './duties';
import * as Nb from './neighbours';
import { makePartners, RIG, type Net } from './partners';
import { ENDLESS, ENDLESS_IDS } from './more';
import { COIN, portrait, STAR } from './portrait';
import { ARROW, GLOBE, icon, MINI, side } from './town';

export interface JourneySave { xp: number; level: number; at: number; lands: Record<number, L.Land>; lv: Partial<Record<Endless, number>>; n: number; met: number[]; nation?: N.Nation; last?: number;
  /** Only for players who let others see their town: the key, and the name of the company. */
  net?: Net }
export interface JourneyHost {
  save: { money: number; vale: { level: number; done: Record<string, number> }; stars: Record<string, number>; world?: JourneySave }; store(): void; calm: boolean; screen: Screen; toast(t: string): void;
  /** Shows a card and gives back the number of the button. */
  card(html: string): Promise<number>; home(on: boolean): void; puzzle(): Promise<number>; leave(): void;
  /** Shows the flight to another place; the place itself is already there. `cut`: only a wipe of clouds. */
  fly(trip: Trip): void; arrived(): Promise<void>; cut(): void;
}
const WHO: Record<L.Good, Who> = { oil: 'marta', gas: 'anton', fuel: 'linh', lng: 'kaito' }, NAME: Record<L.Good, [string, string]> = { oil: ['crude oil', 'barrels'], gas: ['gas', 'thousand m³'], fuel: ['fuel', 'barrels'], lng: ['LNG', 'tonnes'] };
const FACE: Record<L.Good, Who[]> = { oil: ['linh', 'rosa', 'marta', 'linh', 'rosa', 'marta', 'priya', 'priya'], gas: ['anton', 'omar', 'anton', 'anton', 'omar', 'anton', 'omar', 'omar'], fuel: ['priya', 'priya', 'marta', 'linh', 'marta', 'rosa', 'rosa', 'linh'], lng: ['kaito', 'kaito', 'kaito', 'kaito', 'kaito', 'kaito', 'kaito', 'kaito'] };
const LENS = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="20" cy="20" r="13" fill="#d9f0f8" stroke="#46525e" stroke-width="5"/><path d="M30 30l13 13" stroke="#8a5a34" stroke-width="7" stroke-linecap="round"/></svg>', BIT = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M20 3h8v20h-8z" fill="#8d9aa6"/><path d="M12 22h24l-12 22z" fill="#d23c2e"/><path d="M15 28l16-4M19 36l10-4" stroke="#fff" stroke-width="3"/></svg>', LOCK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 22v-7a10 10 0 0 1 20 0v7" fill="none" stroke="#46525e" stroke-width="5"/><rect x="9" y="21" width="30" height="22" rx="5" fill="#f0a01e"/></svg>', WRENCH = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M40 12a11 11 0 0 1-15 13L12 40a5 5 0 0 1-6-6l15-13A11 11 0 0 1 34 6l-7 7 1 6 6 1z" fill="#fff"/></svg>', UP = ARROW, CRANE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 44V8h28v5H17v31z" fill="#f0a01e"/><path d="M34 13v10" stroke="#46525e" stroke-width="3"/><path d="M26 23h16v11H26z" fill="#1f7fc4"/><path d="M5 40h38v5H5z" fill="#46525e"/></svg>';
/** A small landscape for the world map. */
const scenery = (n: number) => { const p = placeOf(n), home = n < 0, sea = !home && L.country(n).sea, sky = home ? '#cfeaf3' : p.sky, hill = home ? '#d58a55' : p.hill, land = home ? '#86c25a' : p.ground[0]; return `<svg viewBox="0 0 120 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h120v76H0z" fill="${sky}"/><circle cx="76" cy="14" r="7" fill="#ffe27a"/><path d="M0 52q22-20 44-5 20-16 44-3 16-9 32 0v32H0z" fill="${hill}"/>${home ? '' : p.picture}<path d="M0 58q50-10 120 0v18H0z" fill="${sea ? p.water : land}"/>${sea ? '<path d="M46 64l3-14h22l3 14" fill="none" stroke="#d23c2e" stroke-width="3"/><path d="M43 46h34v5H43z" fill="#46525e"/><path d="M56 46l4-15 4 15z" fill="none" stroke="#fff" stroke-width="2.500"/>' : '<path d="M50 68l7-16 7 16" fill="none" stroke="#46525e" stroke-width="3"/><path d="M42 56l30-9v7l5 2v-12l-4-3-31 10z" fill="#d23c2e"/>'}</svg>`; };
const BOX = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 17l19-9 19 9v20l-19 8-19-8z" fill="#c98f4e"/><path d="M5 17l19 8 19-8-19-9z" fill="#e9b878"/><path d="M24 25v20" stroke="#8a5a34" stroke-width="3"/></svg>', HAND = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 5h22v16H13z" fill="#e9b878"/><path d="M22 5h4v16h-4z" fill="#8a5a34"/><path d="M4 28h9l12 3c5 1 4 6 0 6h-7 9l12-7c5-2 7 3 3 6L28 45H13l-9-3z" fill="#f3cba9" stroke="#8a5a34" stroke-width="2"/></svg>', HELMET = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 30a16 16 0 0 1 32 0z" fill="#ffcf33"/><path d="M20 13h8v17h-8z" fill="#f0a01e"/><rect x="3" y="29" width="42" height="7" rx="3.500" fill="#f0a01e"/></svg>';
const STEP: Record<D.Kind, string> = { take: BOX, look: LENS, give: HAND, work: `<i class="red">${WRENCH}</i>` };
const TOWNS = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 22h12v21H4z" fill="#1f7fc4"/><path d="M18 9h13v34H18z" fill="#f0a01e"/><path d="M33 18h11v25H33z" fill="#2f8f6b"/><path d="M7 26h2v3H7zM11 26h2v3h-2zM7 33h2v3H7zM11 33h2v3h-2zM21 14h2v3h-2zM26 14h2v3h-2zM21 21h2v3h-2zM26 21h2v3h-2zM21 28h2v3h-2zM26 28h2v3h-2zM36 23h2v3h-2zM40 23h2v3h-2zM36 31h2v3h-2zM40 31h2v3h-2z" fill="#fff"/></svg>';
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], $n = (n: number) => `$${L.short(n)}`;

export function makeJourney(h: JourneyHost) {
  const v = h.save.vale, first = !h.save.world, w: JourneySave = (h.save.world ??= { xp: 0, level: 1, at: -1, lands: {}, lv: {}, n: 0, met: [] });
  if (first) { w.xp = 45 * Object.keys(v.done).length + 25 * (v.level - 1) + 60 * Object.keys(h.save.stars).length; w.level = L.levelOf(w.xp); }
  const root = document.querySelector<HTMLElement>('#land')!, view = makeAbroad(); const nation = N.settle((w.nation ??= N.freshNation())); L.goodName.bonus = N.bonus(nation); let mend = 0, scan = 0, land: L.Land | null = null, busy = false, gaming = false, trouble = 0, helped = 0, barKey = '', saveIn = 5, clock = 0;
  root.innerHTML = `<div class="pins"></div><header><button class="walk lv" data-do="level"></button><span class="chip" id="l-coins">${COIN}<b></b></span><b class="where"></b></header>${side([['world', GLOBE, 'World'], ['home', HOUSE, 'Home']])}<p class="b-tip" role="status"></p><footer><div class="stores"></div>${MINI}<div class="nowbar"></div></footer>`;
  const b = makeBoard(root, { screen: h.screen, calm: h.calm, origin: { x: 0, z: 0 }, dist: () => (innerWidth < innerHeight ? 60 : 50), clamp(g) { g.x = Math.min(52, Math.max(-52, g.x)); g.z = Math.min(56, Math.max(-46, g.z)); }, click: (k, id, from) => { if (!busy) act[k]?.(id, from); },
    ground(x, y) { if (busy || !land) return; const l = land, far = (p: { x: number; z: number }) => { const s = h.screen(p.x, 1.5, p.z); return s.ok ? Math.hypot(s.x - x, s.y - y) : 999; }, all: [number, () => void][] = [[far(view.man.at), () => act.job('', new DOMRect())], ...l.plots.slice(0, l.areas * L.PER).map((_, k): [number, () => void] => [far(plotAt(k)), () => void plotSheet(k)])]; for (const id of Object.keys(l.b) as L.BuildId[]) all.push([far({ x: SITE[id][0], z: SITE[id][1] }), () => void buildSheet(id)]); const top = all.sort((p, q) => p[0] - q[0])[0]; if (top && top[0] < 46) top[1](); } });
  const { q, tip } = b, store = (g: L.Good) => q(`.store[data-p="${g}"]`), open = () => 'loading' in v.done, unlocked = (i: number) => open() && (i === 0 || (!!w.lands[i - 1] && L.finished(w.lands[i - 1]))), rich = (c: number) => h.save.money >= c, top = () => Math.max(0, ...Object.keys(w.lands).map(Number));
  /** Only one card at a time; the world behind it keeps running. */
  const card = async (html: string) => { busy = true; await h.arrived(); const r = await h.card(html); busy = false; return r; }, close = '<button class="x" data-v="0" aria-label="Close">×</button>';

  // ---- experience
  let parties = 0; const gain = (n: number) => { w.xp += Math.round(n * (land ? L.expFactor(land) : 1)); const now = L.levelOf(w.xp); parties += Math.max(0, now - w.level); };
  async function party() { if (!parties || busy || gaming) return; parties--; w.level++; const g = L.levelGift(w.level), was = L.rank(w.level - 1), is = L.rank(w.level); h.save.money += g; h.store(); play.win(); await card(`<div class="card"><p class="medal">${w.level}</p><h2>Level ${w.level}!</h2><p>${was === is ? `You are a great ${is.toLowerCase()}.` : `You are promoted to <b>${is.toLowerCase()}</b>.`}</p><p class="reward">${$n(g)} ${COIN}</p><button class="go" data-v="1">Thank you</button></div>`); }
  const badge = () => `Lv ${w.level}`, rank = () => `${L.rank(w.level)}. ${L.short(L.xpFor(w.level + 1) - w.xp)} more experience to level ${w.level + 1}.`;

  // ---- games
  let played: Endless | '' = ''; async function playGame(k: Endless) { played = k; rate0(); gaming = true; hide(true); const n = w.lv[k] ?? 1, s = await ENDLESS[k].play(n, ++w.n * 7 + n); gaming = false; if (s) { w.lv[k] = n + 1; gain(12 * s); if (land) land.count.games++; h.store(); } hide(false); return s; }
  const hide = (on: boolean) => { document.body.classList.toggle('story', on); if (nat.on) nat.hide(on); else if (land) b.show(!on); else h.home(!on); };
  /** Prizes follow the prices of the country; at home, those of the last country. */
  const rate0 = () => { bank.scale = L.scale(land?.i ?? (nat.on ? w.last ?? 0 : 0)); }, most = (k: Endless) => { rate0(); return prize(k, w.lv[k] ?? 1); };
  /** All games in one place, each with its own endless levels. */
  async function room() {
    if (busy || gaming) return;
    for (;;) {
      const next = game();
      const r = await card(`<div class="card list"><header><h2>Games</h2>${close}</header><p class="ask">You never have to play. Each game has its own prize. With each level it gets harder and pays more.</p><button class="go quick" data-v="90">Play now: ${ENDLESS[next].name}, ${$n(most(next))}</button><div class="room"><button data-v="100">${PUZ}<b>Star puzzle</b><span>Level ${v.level}</span></button>${ENDLESS_IDS.map((k, i) => `<button data-v="${i + 1}">${ENDLESS[k].icon}<b>${ENDLESS[k].name}</b><span>Level ${w.lv[k] ?? 1}, ${$n(most(k))}</span></button>`).join('')}</div></div>`);
      if (!r) return; if (r === 100) { gaming = true; hide(true); const s = await h.puzzle(); gaming = false; if (s) { gain(12 * s); if (land) land.count.games++; } hide(false); continue; }
      await win(r === 90 ? next : ENDLESS_IDS[r - 1]);
    }
  }
  async function win(k: Endless) { const n = w.lv[k] ?? 1, s = await playGame(k); if (!s) return; const c = prize(k, n, s); h.save.money += c; h.store(); play.coin(); say2(`You won ${$n(c)}.`); }
  const say2 = (t: string) => { if (nat.on) nat.tip(t); else tip(t); };
  /** The least played games come first, in a mixed order, so that the same one never comes twice in a row. */
  const game = () => { const low = Math.min(...ENDLESS_IDS.map((k) => w.lv[k] ?? 1)), all = ENDLESS_IDS.filter((k) => k !== played), l = all.filter((k) => (w.lv[k] ?? 1) <= low + 1), from = l.length ? l : all; return from[(w.n * 5 + low) % from.length]; };
  /** One game for its own prize. True when that is enough for what the player wants. */
  async function earn(missing: number) { const want = h.save.money + missing, k = game(), n = w.lv[k] ?? 1, s = await playGame(k); if (!s) { say2('No problem. The money also comes in by itself if you wait.'); return false; } const c = prize(k, n, s), left = want - h.save.money - c; h.save.money += c; h.store(); play.coin(); if (left > 0) say2(`You won ${$n(c)}. ${$n(L.about(left))} to go.`); return left <= 0; }
  const PUZ = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 6h16v16H6z" fill="#e8413a"/><path d="M26 6h16v16H26z" fill="#1f8fd0"/><path d="M6 26h16v16H6z" fill="#f0a01e"/><path d="M34 25l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd23c" stroke="#c98200"/></svg>';

  // ---- travelling
  const flight = (title: string, line: string, sky: string, ground: string, evening = false, sec = 3) => h.fly({ title, line, sky, land: ground, evening, sec });
  function enter(l: L.Land, fly = true) { if (fly && land !== l) { const p = placeOf(l.i), sea = L.country(l.i).sea; flight(L.title(l.i), w.met.includes(l.i) ? 'Welcome back to' : 'Next stop', p.sky, sea ? p.water : p.ground[0], false, w.met.includes(l.i) ? 2.4 : 3.8); } nat.show(false); h.home(false); w.last = l.i; if (land && land !== l) land.seen = Date.now(); land = l; w.at = l.i; L.away(l, (Date.now() - l.seen) / 1000); l.seen = Date.now(); view.load(l); view.crowd.big(true); view.crowd.rest(Math.max(0.6, 2 - 0.2 * (l.b.airport ?? 0))); view.crowd.clients(line()); barKey = ''; shown = null; look = 0; there = false; restJob = clock + 12; skipped.clear(); trouble = mend = 0; b.look(0, innerWidth < innerHeight ? 2 : 6, true); b.show(true); l.open = l.open.map((c) => ((c.k as string) === 'games' ? L.contract(l) : c)); q('.where').textContent = L.title(l.i); const got = Math.floor(l.owed); if (got >= 10) { l.owed = 0; h.save.money += got; tip(`While you were away, ${L.title(l.i)} earned ${$n(got)}.`, 6000); } h.store(); }
  function goHome() { if (land || nat.on) flight('Wildcat valley', 'Welcome back to', '#cfeaf3', '#86c25a', false, 2.4); if (land) land.seen = Date.now(); land = null; w.at = -1; nat.show(false); b.show(false); h.home(true); h.store(); }
  /** The player's own country. The money earned abroad is spent there. */
  function goNation(fly = true) {
    if (!open()) { const t = 'Your own country opens as soon as you can sell oil in your valley.'; tip(t); h.toast(t); return; }
    if (fly && !nat.on) flight('Your own country', 'Flying home', '#ffd2a8', '#86c25a', true, 2.6);
    if (land) land.seen = Date.now(); land = null; w.at = -2; shownTown = null; nat.look(null); b.show(false); h.home(false); for (const l of Object.values(w.lands)) nation.trips[l.i] = l.won; nat.show(true); if (nation.done && h.save.money >= 10) nat.tip(`You brought ${$n(h.save.money)} home. Let us build!`, 4500); h.store();
  }
  // ---- towns of other players
  let sent = '', netIn = 5, giftAt = 0, around: Nb.Town[] = [], here = -1; const mark = () => JSON.stringify(Nb.pack(nation)), worth = (n: number) => L.about(N.price(nation, 'homes') * 0.2) * n;
  const offline = (e: unknown) => { if (e instanceof Error && e.message === 'unknown player' && w.net) { delete w.net; sent = ''; h.store(); return card('<div class="card"><h2>Please join again</h2><p>Your company is not on the server any more. Your own game is safe. Join again with a new name.</p><button class="go" data-v="1">Go on</button></div>'); } return card(`<div class="card"><h2>No connection</h2><p>${e instanceof Error && e.message === 'busy' ? 'Many new players are joining right now. Please try again later.' : 'The other players cannot be reached at the moment. Your own game goes on as always.'}</p><button class="go" data-v="1">Go on</button></div>`); };
  /** Something that needs the connection. Nothing else can be tapped meanwhile. */
  async function ask<R>(f: () => Promise<R>): Promise<R | null> { busy = true; try { return await f(); } catch (e) { busy = false; await offline(e); return null; } finally { busy = false; } }
  /** Sends the own town when it has changed. Without a connection it tries again later. */
  async function share() { const m = mark(); if (!w.net || m === sent) return; if ((await Nb.save(w.net.key, nation, w.level)) !== false) sent = m; }
  /** Gifts and likes since the last visit. */
  async function mail() {
    if (!w.net) return 0; const r = await Nb.gifts(w.net.key), n = r.from.length; giftAt = Date.now(); if (n) { const c = worth(n); h.save.money += c; h.store(); play.coin(); say2(n === 1 ? `${Nb.nameOf(r.from[0])} sent you a gift: ${$n(c)}.` : `${n} players sent you gifts: ${$n(c)}.`); } return r.likes;
  }
  /** Joining is the player's choice. The name is made of words from a list. */
  async function signUp() {
    let name = Nb.newName();
    for (;;) {
      const r = await card(`<div class="card joinup"><header class="end">${close}</header><div class="bigico">${TOWNS}</div><h2>Play with others</h2><p>Your company will be called</p><p class="reward">${Nb.nameOf(name)}</p><button class="go plain" data-v="2">Another name</button><p class="ask">Other players will see this name, your town, your level and what you pay for a shared field. They never see your real name, and there is no chat. You can stop at any time.</p><button class="go" data-v="1">Join with this name</button></div>`);
      if (!r) return false; if (r === 2) { name = Nb.newName(); continue; }
      const key = Nb.newKey(), got = await ask(() => Nb.join(key, name)); if (!got) return false; w.net = { ...got, key }; sent = ''; h.store(); return true;
    }
  }
  const partners = makePartners({ net: () => w.net, signUp, money: () => h.save.money, add(n) { h.save.money = Math.max(0, h.save.money + n); }, store: () => h.store(), tip: say2, gain, card, ask, earn, prize: () => $n(most(game())), close });
  let fieldIn = 8; /** Income of the shared field, and an invitation from a friend. */
  function shared(dt: number) { if (!Nb.available || busy || gaming || nat.holding || (fieldIn -= dt) > 0) return; fieldIn = 60; if (partners.invite) void partners.open(); else if (w.net?.book) void partners.sync().catch(() => 0); }
  async function neighbours() {
    if (!nat.on || busy) return; if (!w.net && !(await signUp())) return; const net = w.net!; let likes = 0;
    say2('Looking for towns…');
    for (;;) {
      const got = await ask(async () => { await share(); likes = await mail(); return Nb.list(net.key); }); if (!got) return; around = got;
      const r = await card(`<div class="card list"><header><h2>Towns</h2>${close}</header><p class="ask">You are <b>${Nb.nameOf(net)}</b>. Your town has ${likes} ${likes === 1 ? 'like' : 'likes'}.</p>${around.map((t, i) => `<article class="land"><div class="pic2 own">${TOWNS}</div><div><b>${Nb.nameOf(t)}</b><p class="ask">${N.rankOf({ done: t.done } as N.Nation)}, level ${t.level}, ${t.likes} ${t.likes === 1 ? 'like' : 'likes'}</p></div><button class="go" data-v="${10 + i}">Visit</button></article>`).join('') || '<p>There are no other towns yet. You are one of the first! Others will find yours as soon as they join.</p>'}${around.length > 11 ? '<button class="go plain" data-v="2">Show other towns</button>' : ''}<button class="go plain" data-v="3">Stop sharing my town</button></div>`);
      if (r === 2) continue; if (r === 3) { await stopSharing(); return; } if (r >= 10) await go(r - 10); return;
    }
  }
  async function stopSharing() {
    if ((await card(`<div class="card"><h2>Stop sharing?</h2><p>Your town, your likes, your company name and your part of a shared field are deleted for other players. Your own game stays as it is.</p><button class="go" data-v="1">Stop sharing</button><button class="go plain" data-v="0">Keep sharing</button></div>`)) !== 1) return;
    if ((await ask(async () => { await Nb.leave(w.net!.key); return true; })) !== true) return; delete w.net; sent = ''; h.store(); say2('Other players cannot see your town any more.');
  }
  const guest = () => { const t = around[here]; return t && shownTown ? { nation: shownTown, name: Nb.nameOf(t), level: t.level, likes: t.likes, liked: t.liked, given: t.given } : null; }; let shownTown: N.Nation | null = null;
  async function go(i: number) { const t = around[i], got = await ask(() => Nb.see(w.net!.key, t.id)); if (!got) return; h.cut(); here = i; shownTown = got; nat.look(guest()); }
  async function visit(what: 'like' | 'gift' | 'next' | 'back') {
    const t = around[here]; if (busy) return; if (what === 'back' || !t || !w.net) { shownTown = null; nat.look(null); return; } if (what === 'next') { await go((here + 1) % around.length); return; }
    if (what === 'like') { const n = await ask(() => Nb.like(w.net!.key, t.id)); if (n === null) return; t.likes = n; t.liked = true; play.pop(2); }
    else { const ok = await ask(() => Nb.gift(w.net!.key, t.id)); if (ok === null) return; t.given = true; if (ok) { play.coin(); gain(10); } nat.tip(ok ? `${Nb.nameOf(t)} will find your gift at the next visit.` : 'You have sent all your gifts for today. Come back tomorrow!'); }
    if (nat.on && shownTown) nat.look(guest());
  }
  async function travel(i: number) {
    const l = (w.lands[i] ??= L.makeLand(i)); enter(l); if (w.met.includes(i)) return; w.met.push(i); const c = L.country(i);
    await card(`<div class="card"><div class="postcard">${scenery(i)}</div><p class="tag">New country</p><h2>${L.title(i)}</h2><p>${c.fact}</p><p><b>${c.twist}</b></p><button class="go" data-v="1">Start exploring</button></div>`); h.store();
  }
  /** The world map: every country so far, and the next ones. */
  async function world() {
    if (!open()) { tip('The world opens as soon as you can sell oil in your valley.'); h.toast('The world opens as soon as you can sell oil in your valley.'); return; }
    for (;;) {
      const last = top() + (w.lands[top()] && L.finished(w.lands[top()]) ? 1 : 0), now = Date.now(); for (const l of Object.values(w.lands)) if (l !== land) { L.away(l, (now - l.seen) / 1000); l.seen = now; }
      const row = (i: number) => { const c = L.country(i), l = w.lands[i], ok = unlocked(i), here = land?.i === i, part = l ? Math.min(1, l.won / L.FINISH) : 0; return `<article class="land${here ? ' here' : ''}${ok ? '' : ' shut'}"><div class="pic2">${scenery(i)}</div><div><b>${L.title(i)}</b><p class="ask">${!ok ? `Finish ${i ? L.title(i - 1) : 'the first oil sale'} first` : l ? (L.finished(l) ? `Complete, ${l.won} contracts` : `${l.won} of ${L.FINISH} contracts`) : `${c.rock}. ${c.twist}`}</p>${l && !L.finished(l) ? `<div class="bar"><i style="width:${part * 100}%"></i></div>` : ''}${l && l.owed >= 10 ? `<button class="go small" data-v="${2000 + i}">Collect ${$n(l.owed)}</button>` : ''}</div>${here ? '<span class="tagg">You are here</span>' : ok ? `<button class="go" data-v="${1000 + i}">${l ? 'Visit' : 'Go'}</button>` : `<i class="lockk">${LOCK}</i>`}</article>`; };
      const athome = nat.on && !shownTown, r = await card(`<div class="card list"><header><h2>World map</h2>${close}</header><article class="land${athome ? ' here' : ''}"><div class="pic2 own">${HOUSE}</div><div><b>Your own country</b><p class="ask">${N.rankOf(nation)}, ${N.people(nation).toLocaleString('en-US')} people</p></div>${athome ? '<span class="tagg">You are here</span>' : '<button class="go" data-v="997">Fly home</button>'}</article><article class="land${land || nat.on ? '' : ' here'}"><div class="pic2">${scenery(-1)}</div><div><b>Wildcat valley</b><p class="ask">Your first oil field</p></div>${land || nat.on ? '<button class="go" data-v="999">Visit</button>' : '<span class="tagg">You are here</span>'}</article>${Nb.available ? `<article class="land"><div class="pic2 own">${TOWNS}</div><div><b>Towns of other players</b><p class="ask">Look around, like them and send gifts</p></div><button class="go" data-v="996">Visit</button></article><article class="land"><div class="pic2 own">${RIG}</div><div><b>Shared field</b><p class="ask">${partners.line()}</p></div><button class="go" data-v="995">Open</button></article>` : ''}${Array.from({ length: last + 3 }, (_, i) => row(i)).join('')}<p class="ask">After each country comes another one. Finished countries pay you a share, also while you are away.</p><button class="go plain" data-v="998">All mini-games</button></div>`);
      if (r >= 2000) { const l = w.lands[r - 2000]; h.save.money += Math.floor(l.owed); l.owed = 0; play.coin(); h.store(); continue; } if (r === 999) return goHome(); if (r === 997) return goNation(); if (r === 995) return partners.open(); if (r === 996) { goNation(); return neighbours(); } if (r === 998) return room(); if (r >= 1000) return travel(r - 1000); return;
    }
  }

  // ---- work in a country
  const line = () => L.GOODS_LIST.filter((g) => L.makes(land!, g) || (g === 'oil' && !L.GOODS_LIST.some((x) => L.makes(land!, x)))), name = (g: L.Good) => L.country(land!.i).people[L.GOODS_LIST.indexOf(g)], face = (g: L.Good) => FACE[g][land!.i % 8] ?? WHO[g];
  /** Shows a card with a price. When the money is short, the player can win some in a game. */
  const buy = async (html: string, c: number) => { const r = await card(html); return r === 1 || (r === 2 && (await earn(c - h.save.money))); };
  const pay = (coins: number) => { h.save.money = Math.max(0, h.save.money - coins); }, redraw = () => { view.sync(land!); view.crowd.clients(line()); h.store(); };
  const nicer = (n: number) => (n < 100 ? n.toFixed(1) : L.short(n)), deal = (label: string, c: number) => (rich(c) ? `<button class="go" data-v="1">${label}</button>` : `<p class="short">You need ${$n(L.about(c - h.save.money))} more.</p><button class="go" data-v="2">Play and win ${$n(most(game()))}</button>`);
  // ---- accidents
  let before = '', chance = 1; const sleep = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });
  /** Something goes wrong. The money runs out until the player decides; a wrong decision also breaks the well. */
  async function accident(l: L.Land, k: number, at: A.Accident['at'], id = '') {
    const p = l.plots[k], all = A.possible(l, p, at), a = all.find((x) => x.id === id) ?? pick(all.filter((x) => x.id !== before)), most = A.worst(l, h.save.money), here = land === l, made = p.s === 2; before = a.id; busy = true;
    if (made) p.broken = true; h.store(); play.alarm(); if (here) { const w = plotAt(k); b.look(w.x, w.z + 8); if (a.fire) view.fire(k); tip('Accident!'); await sleep(h.calm ? 60 : 1500); }
    let gone = 0; /* The clock stands still while the player is in another app */ const sec = () => gone, ways = a.ways.map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5), clock = setInterval(() => { if (document.hidden) return; gone += 0.2; const e = document.querySelector('#loss'); if (e) e.textContent = $n(A.lost(most, sec(), true)); }, 200);
    const r = await card(`<div class="card alarm"><p class="tag">${here ? 'Accident' : `A call from ${L.title(l.i)}`}</p><h2>${a.title}</h2><p>${a.text}</p><p class="loss">Lost so far <b id="loss">${$n(A.lost(most, 0, true))}</b></p><p class="ask">Decide quickly. What do you do?</p><div class="ways">${ways.map((q) => `<button class="way" data-v="${q.i + 1}">${q.t}</button>`).join('')}</div></div>`); clearInterval(clock);
    const right = r === 1, c = A.lost(most, sec(), right); pay(c); view.fire(-1); if (made) p.broken = !right; if (right) gain(25); if (here) redraw(); h.store(); (right ? play.build : play.lose)();
    await card(`<div class="card"><p class="tag">${right ? 'Under control' : 'It got worse'}</p><h2>${right ? 'Good decision' : 'That was wrong'}</h2><p class="loss">You lost <b>${$n(c)}</b></p>${right ? '' : `<p><b>Better:</b> ${a.ways[0].toLowerCase().replace(/^./, (x) => x.toUpperCase())}.</p>`}<p>${a.why}</p><p class="ask">Nobody was hurt.${!right && made ? ' The well stands still until it is repaired.' : ''}</p><button class="go" data-v="1">Go on</button></div>`); return right;
  }
  function crew(l: L.Land, dt: number) { if (!busy && l.b.crew && l.plots.some((p) => p.broken)) { if ((mend += dt) > 60 / l.b.crew) { mend = 0; l.plots.forEach((p) => { if (p.broken) { p.broken = false; l.count.repairs++; } }); if (l === land) tip('Your field crew has repaired the well.'); } } else mend = 0; }
  /** Trouble at a producing well: mostly a breakdown, sometimes an accident. */
  function mishap(l: L.Land) {
    const ok = l.plots.map((_, k) => k).filter((k) => l.plots[k].s === 2); if (ok.length < 2 || l.plots.some((p) => p.broken)) return; const k = pick(ok);
    if (Math.random() < A.SHARE * chance) { void accident(l, k, 'field'); return; } if (l !== land) return; l.plots[k].broken = true; play.no(); tip('A well has broken down! Tap the red wrench to repair it.');
  }
  // ---- jobs for the oilman
  let there = false, restJob = 12; const asker = (n: number) => L.GOODS_LIST[n % 4], spotOf = (l: L.Land, j: D.Task) => { const p = D.stopsOf(l, j.n)[j.step][0]; return stopAt(p, j.plots[p === 'well2' ? 1 : 0]); };
  const placeName = (l: L.Land, p: D.Place) => ({ office: 'field office', market: 'market', village: 'village', tanks: 'tanks', well: L.country(l.i).sea ? 'platform' : 'well', well2: L.country(l.i).sea ? 'next platform' : 'next well', far: L.country(l.i).sea ? 'beach' : 'end of the road' })[p];
  async function jobCard() {
    const l = land!; if (!D.canWork(l)) { tip('The oilman gets his first job as soon as a well is producing.'); return; } const n = l.jobs ?? 0, d = D.dutyOf(l, n), g = asker(n), stops = D.stopsOf(l, n), next = D.begin(l, n); next.left = D.timeFor(l, n, roadTime(l, next, view.man.at));
    const r = await card(`<div class="card"><header class="end">${close}</header><p class="tag">Job ${n + 1} in ${L.title(l.i)}</p><h2>${d.title}</h2><div class="wish"><i class="face">${portrait(face(g))}</i><p><b>${name(g)}:</b> ${d.hi}</p></div><p class="ask">${stops.length} stops and one question. Be back within ${next.left} seconds for a bonus.</p><p class="reward">${$n(D.payFor(l, n))} ${COIN}</p><button class="go" data-v="1">Take the job</button></div>`);
    if (!r || land !== l) return; l.task = next; there = false; h.store(); drive();
  }
  /** Sends the oilman to his next stop. */
  function drive() { const l = land!, j = l.task; if (!j || there) return; view.man.go(spotOf(l, j), () => { there = true; }); }
  /** One tap on the job: go there, or do a piece of the work. */
  function job() { const l = land!, j = l.task; if (!j) { void jobCard(); return; } if (!there) { drive(); return; } if (view.man.moving) return; const [, kind] = D.stopsOf(l, j.n)[j.step]; if (kind !== 'work') return; j.hits++; view.man.hit(); play.pop(1); if (j.hits >= D.tapsFor(j.n, kind)) void ready(); }
  async function ready() {
    const l = land!, j = l.task!, d = D.dutyOf(l, j.n), stops = D.stopsOf(l, j.n), kind = stops[j.step][1]; there = false; j.hits = 0; view.man.carry(kind === 'take'); play.build();
    if (j.step === 1) {
      const ways = d.ways.map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5), r = await card(`<div class="card"><p class="tag">${d.title}</p><h2>${d.ask}</h2><div class="ways">${ways.map((q) => `<button class="way" data-v="${q.i + 1}">${q.t}</button>`).join('')}</div></div>`); j.ok = r === 1; (j.ok ? play.win : play.lose)();
      await card(`<div class="card"><p class="tag">${j.ok ? 'Right' : 'Not quite'}</p><h2>${d.ways[0]}</h2><p>${d.why}</p>${j.ok ? '' : '<p class="ask">This job pays half now. Finish it anyway.</p>'}<button class="go" data-v="1">Go on</button></div>`); if (l.task !== j) return;
    }
    if (++j.step < stops.length) { h.store(); if (land === l) drive(); return; }
    const fast = j.left > 0, c = D.payFor(l, j.n, j.ok, fast), more = D.payFor(l, j.n + 1); l.task = null; l.jobs = j.n + 1; restJob = clock + 45; h.save.money += c; gain(j.ok ? 40 : 20); h.store(); play.coin(); view.man.carry(false); shown = null; look = 0;
    await card(`<div class="card"><div class="bigico">${HELMET}</div><p class="tag">Job done</p><h2>${d.title}</h2><p>${j.ok ? 'Right answer' : 'Wrong answer: half the pay'}. ${fast ? 'Back in time: 50% bonus.' : 'Too late for the bonus.'}</p><p class="reward">${$n(c)} ${COIN}</p><p class="ask">The next job pays ${$n(more)}.</p><button class="go" data-v="1">Good</button></div>`);
  }
  async function explore(k: number) {
    const l = land!, p = l.plots[k], c = L.costs.explore(l);
    pay(c); if (Math.random() < A.risk(l, 'explore') * chance) await accident(l, k, 'drill'); const hit = L.explore(l, k); gain(20); redraw(); (hit ? play.win : play.lose)();
    await card(hit ? `<div class="card"><div class="bigico">${icon(p.p)}</div><h2>You found ${p.p === 'oil' ? 'oil' : 'gas'}!</h2><p>${p.size > 1.25 ? 'A large field. It will flow very well.' : p.size > 1 ? 'A good field, larger than most.' : 'A small field, but worth drilling.'}</p><button class="go" data-v="1">Great</button></div>` : '<div class="card"><h2>A dry hole</h2><p>There is no useful oil or gas here. This happens to every company. You can give the land back to nature, or try the next place.</p><button class="go" data-v="1">On to the next</button></div>');
  }
  async function drill(k: number) { const l = land!, p = l.plots[k], c = L.costs.drill(l), bad = Math.random() < A.risk(l, 'drill') * chance; pay(c); L.drill(l, k); gain(30); redraw(); play.build(); if (bad && !(await accident(l, k, 'drill'))) return; tip(`The ${p.p} well is producing.`); }
  function upgrade(k: number) {
    const l = land!, p = l.plots[k], c = L.costs.upgrade(l, p);
    pay(c); p.lv++; gain(8); redraw(); play.build(); if (p.lv === L.AUTO) { L.newOrder(l, p.p); tip(`Automatic! Your ${NAME[p.p][0]} now sells by itself.`, 6000); }
  }
  function openArea() { const l = land!, c = L.costs.area(l); pay(c); l.areas++; gain(40); redraw(); play.build(); tip('A new area is open, with four places to explore.'); }
  const does = (id: L.BuildId) => { const n = land!.b[id] ?? 0, d = L.BUILDS[id]; return (id === 'refinery' || id === 'lng') && n === 1 ? `Your ${NAME[id === 'lng' ? 'lng' : 'fuel'][0]} will sell by itself` : d.does; };
  function construct(id: L.BuildId) {
    const l = land!, c = L.costs.build(l, id), text = does(id); pay(c); l.b[id] = (l.b[id] ?? 0) + 1; if ((id === 'refinery' || id === 'lng') && l.b[id] === L.AUTO) L.newOrder(l, id === 'lng' ? 'lng' : 'fuel');
    gain(25); b.look(SITE[id][0], SITE[id][1] + 4); view.crowd.rest(Math.max(0.6, 2 - 0.2 * (l.b.airport ?? 0))); redraw(); play.build(); tip(`${L.BUILDS[id].name}: ${text}.`);
  }
  async function plotSheet(k: number) {
    const l = land!, p = l.plots[k], at = plotAt(k); b.look(at.x, at.z + 8);
    if (p.s === 0) { const c = L.costs.explore(l); if (await buy(`<div class="card"><header class="end">${close}</header><div class="bigico">${LENS}</div><h2>Explore this place</h2><p>Shoot seismic and drill a test well. About ${L.CHANCE * 10} of 10 test wells find oil or gas.</p>${deal(`Explore for ${$n(c)}`, c)}</div>`, c)) await explore(k); return; }
    if (p.s === 1) { const c = L.costs.drill(l); if (await buy(`<div class="card"><header class="end">${close}</header><div class="bigico">${BIT}</div><h2>Drill the ${p.p} well</h2><p>Then it starts to produce.</p>${deal(`Drill for ${$n(c)}`, c)}</div>`, c)) await drill(k); return; }
    if (p.s === 3) { const c = L.costs.restore(l); if (!(await buy(`<div class="card"><header class="end">${close}</header><h2>Give the land back</h2><p>Close the well safely and ${L.country(l.i).sea ? 'build a reef for fish' : 'plant trees'}. Your company gains experience.</p>${deal(`Restore for ${$n(c)}`, c)}</div>`, c))) return; pay(c); p.s = 4; gain(60); redraw(); play.build(); return; }
    if (p.s === 4) { tip('Nature is back here.'); return; } if (p.broken) return repair(k);
    for (;;) { const c = L.costs.upgrade(l, p), next = { ...p, lv: p.lv + 1 };
      if (!(await buy(`<div class="card"><header class="end">${close}</header><div class="bigico">${icon(p.p)}</div><h2>${p.p === 'oil' ? 'Oil' : 'Gas'} well, level ${p.lv}</h2><p class="odds"><span>Now<b>${nicer(L.flowRate(l, p))}/s</b></span><span>Level ${p.lv + 1}<b>${nicer(L.flowRate(l, next))}/s</b></span></p>${p.lv < L.AUTO ? `<p><b>Level 2 is automatic:</b> the well fills the tanks, and your ${NAME[p.p][0]} sells by itself.</p>` : '<p>Automatic: this well works and sells by itself.</p>'}${deal(`Upgrade for ${$n(c)}`, c)}</div>`, c))) return;
      upgrade(k); }
  }
  /** Breakdowns cost a little money. The field crew repairs them for nothing. */
  async function repair(k: number) { const l = land!, p = l.plots[k], c = L.costs.repair(l); if (!p.broken || (!rich(c) && !(await earn(c - h.save.money)))) return; pay(c); p.broken = false; l.count.repairs++; gain(15); redraw(); play.build(); tip(`Repaired for ${$n(c)}. The well is producing again.`); }
  async function areaSheet() { const l = land!, c = L.costs.area(l), at = areaAt(l.areas); b.look(at.x, at.z + 8); if (!(await buy(`<div class="card"><header class="end">${close}</header><div class="bigico">${LOCK}</div><h2>Open a new area</h2><p>Four more places to look for oil and gas.</p>${deal(`Open for ${$n(c)}`, c)}</div>`, c))) return; openArea(); }
  /** One building, after a tap on its place on the map. */
  async function buildSheet(id: L.BuildId) {
    const l = land!, d = L.BUILDS[id], n = l.b[id] ?? 0; b.look(SITE[id][0], SITE[id][1] + 4); if (!L.canBuild(l, id)) { tip(`${d.name}, level ${n}. ${d.does}.`); return; } const c = L.costs.build(l, id);
    if (await buy(`<div class="card"><header class="end">${close}</header><div class="bigico">${CRANE}</div><h2>${n ? `${d.name}, level ${n}` : d.name}</h2><p>${does(id)}.</p>${deal(`${n ? 'Upgrade' : 'Build'} for ${$n(c)}`, c)}</div>`, c)) construct(id);
  }

  // ---- the game suggests what to do next
  type Hint = Idea | { k: 'travel' | 'home' | 'duty'; coins: 0 };
  let shown: Hint | null = null, look = 0; const skipped = new Map<string, number>(), key = (i: Hint) => (i.k === 'travel' || i.k === 'home' || i.k === 'duty' ? i.k : keyOf(i as Idea));
  /** After three contracts abroad it is time to take the money home. */
  const homesick = (l: L.Land) => l.won - (nation.trips[l.i] ?? 0) >= 3 && h.save.money >= 1.5 * N.plans(nation)[0].coins;
  /** The present suggestion stays until it is done, unless something more important comes up. */
  function suggest(l: L.Land) {
    const all: Hint[] = ideas(l, h.save.money), at = all.findIndex((i) => i.k !== 'claim'); if (L.finished(l) && !w.lands[l.i + 1]) all.splice(Math.max(0, at), 0, { k: 'travel', coins: 0 }); if (homesick(l)) all.splice(Math.max(0, at), 0, { k: 'home', coins: 0 }); for (const [k, t] of skipped) if (clock > t) skipped.delete(k);
    // A job comes before a game when the money is short, and otherwise after the best two ideas
    if (D.canWork(l) && clock > restJob) { const g = all.findIndex((i) => i.k === 'game'), from = all.findIndex((i) => i.k !== 'claim' && i.k !== 'fix'); all.splice(from < 0 ? all.length : Math.min(g < 0 ? 99 : g, from + 2), 0, { k: 'duty', coins: 0 }); }
    /* Skipped by the title the player saw: two wells to drill are the same idea */ let free = all.filter((i) => !skipped.has(words(i).title)); if (!free.length) { const last = [...skipped.keys()].at(-1); skipped.clear(); free = all.filter((i) => words(i).title !== last); if (!free.length) free = all; } const top = free[0], same = shown && free.find((i) => key(i) === key(shown!)); shown = same && same.k !== 'game' && same.k !== 'duty' && !['claim', 'fix', 'travel', 'home'].includes(top.k) ? same : top;
  }
  const place = (i: Hint): { x: number; z: number } | null => (i.k === 'game' ? place(i.then) : i.k === 'build' ? { x: SITE[i.b][0], z: SITE[i.b][1] } : i.k === 'area' ? areaAt(land!.areas) : 'plot' in i ? plotAt(i.plot) : null);
  function words(i: Hint): { art: string; title: string; why: string; go: string } {
    const l = land!, price = $n(i.coins), goal = 'contract' in i && i.contract ? 'This also completes a contract.' : '';
    switch (i.k) {
      case 'home': { const p = N.plans(nation)[0]; return { art: HOUSE, title: 'Take the money home', why: `Your country needs ${p.b === 'homes' ? 'homes' : `${/^[AO]/.test(N.HOMES[p.b].name) ? 'an' : 'a'} ${N.HOMES[p.b].name.toLowerCase()}`}: ${$n(p.coins)}.`.replace(/ a shops/, ' shops'), go: 'Fly<br>home' }; }
      case 'travel': return { art: GLOBE, title: `Travel to ${L.title(l.i + 1)}`, why: 'This country is complete. The next one is waiting.', go: 'Travel' };
      case 'duty': { const n = l.jobs ?? 0; return { art: HELMET, title: `Job: ${D.dutyOf(l, n).title}`, why: `${name(asker(n))} needs you, ${myName()}.`, go: `Job<br>${$n(D.payFor(l, n))}` }; }
      case 'claim': { const c = l.open.find((x) => x.n === i.n)!, g = L.prize(l, c); return { art: `<i class="big">${STAR}</i>`, title: `Done: ${L.says(c).replace(/^Build: /, '')}`, why: `Your reward is ${$n(g)}.`, go: 'Take' }; }
      case 'fix': return { art: `<i class="red">${WRENCH}</i>`, title: 'Repair the broken well', why: 'It stands still until it is repaired.', go: `Repair<br>${price}` };
      case 'explore': return { art: LENS, title: 'Look for oil and gas', why: goal && l.open.some((c) => c.k === 'wells') ? 'You need more wells.' : 'Shoot seismic and drill a test well.', go: `Explore<br>${price}` };
      case 'drill': return { art: BIT, title: `Drill the ${l.plots[i.plot].p} well`, why: 'Then it starts to produce.', go: `Drill<br>${price}` };
      case 'upgrade': { const p = l.plots[i.plot]; return { art: icon(p.p), title: `Upgrade ${p.p === 'oil' ? 'an oil' : 'a gas'} well to level ${p.lv + 1}`, why: p.lv < L.AUTO ? `Your ${NAME[p.p][0]} will sell by itself.` : goal || 'It will produce 20% more.', go: `Upgrade<br>${price}` }; }
      case 'area': return { art: LOCK, title: 'Open a new area', why: 'Four more places to explore.', go: `Open<br>${price}` };
      case 'build': { const n = l.b[i.b] ?? 0; return { art: CRANE, title: n ? `${L.BUILDS[i.b].name}, level ${n + 1}` : `Build: ${L.BUILDS[i.b].name.toLowerCase()}`, why: `${does(i.b)}.`, go: `${n ? 'Upgrade' : 'Build'}<br>${price}` }; }
      case 'game': { const t = words(i.then); return { art: ENDLESS[game()].icon, title: t.title, why: `You need ${$n(L.about(i.missing))} more. A game pays ${$n(most(game()))}.`, go: `Play<br>${$n(most(game()))}` }; }
    }
  }
  async function follow() {
    const i = shown, l = land; if (!i || !l || busy || gaming) return; if (!rich(i.coins)) { play.no(); return; } const p = place(i); if (p) b.look(p.x, p.z + 8); skipped.clear(); shown = null; look = 0;
    if (i.k === 'duty') await jobCard(); else if (i.k === 'travel') await travel(l.i + 1); else if (i.k === 'home') goNation(); else await perform(i as Idea);
  }
  async function perform(i: Idea): Promise<void> {
    const l = land!; if (i.k === 'claim') { const c = l.open.find((x) => x.n === i.n); if (c) await take(c); } else if ('plot' in i) await { fix: repair, explore, drill, upgrade }[i.k](i.plot); else if (i.k === 'area') openArea(); else if (i.k === 'build') construct(i.b); else if (i.k === 'game' && (await earn(i.missing))) await perform(i.then);
  }
  async function take(c: L.Contract) {
    const l = land!, was = L.finished(l), g = L.claim(l, c); if (!g) return; h.save.money += g; gain(50); play.coin(); h.store(); tip(`Contract done. You earned ${$n(g)}.`);
    if (!was && L.finished(l)) { gain(200); play.win(); const r = await card(`<div class="card"><div class="postcard">${scenery(l.i)}</div><p class="tag">Country complete</p><h2>${L.title(l.i)} is thriving</h2><p class="bigstars">${`<span class="on">${STAR}</span>`.repeat(3)}</p><p>It now pays you a share of its profit, also while you are away. Take the money home and build your own country, or go on to <b>${L.title(l.i + 1)}</b>.</p><button class="go" data-v="2">Take the money home</button><button class="go plain" data-v="1">Travel to ${L.title(l.i + 1)}</button></div>`); if (r === 2) goNation(); else if (r) await travel(l.i + 1); }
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
    job: () => { play.tap(); job(); },
    do(id) { play.tap(); ({ world, games: room, home: () => goNation(), follow, job, stop: () => { land!.task = null; there = false; restJob = clock + 45; view.man.carry(false); h.store(); tip('The job can wait. It waits for you.'); }, other: () => { if (shown) { const t = words(shown).title; skipped.delete(t); skipped.set(t, clock + 90); shown = null; look = 0; } }, show: () => { if (land!.task) { const p = spotOf(land!, land!.task); b.look(p.x, p.z + 6); return; } const p = shown && place(shown); if (p) b.look(p.x, p.z + 8); }, level: () => tip(rank()) } as Record<string, () => unknown>)[id]?.(); },
    site: (id) => void buildSheet(id as L.BuildId),
    well(id, from) { const l = land!, g = l.plots[+id].p, n = L.collect(l, +id); if (!n) { play.no(); tip('Your tanks are full. Sell something, or build more tanks.'); return; } play.pop(2); view.empty(`well${id}`); b.fly(from, store(g).getBoundingClientRect(), icon(g), 5, () => { b.bump(store(g)); play.coin(); }); gain(1); helped |= 1; },
    plant(id, from) { const g = id as 'fuel' | 'lng'; if (!L.collectPlant(land!, g)) { play.no(); tip('Your tanks are full. Sell something, or build more tanks.'); return; } play.pop(2); view.empty(g); b.fly(from, store(g).getBoundingClientRect(), icon(g), 5, () => { b.bump(store(g)); play.coin(); }); gain(1); },
    client(id, from) { const l = land!, g = id as L.Good, o = l.order[g]; if (!o || !L.makes(l, g)) { play.talk(); tip(`${name(g)}: I would like to buy ${NAME[g][0]}. Can you find some?`); return; } if (l.stock[g] < o.need) { play.talk(); tip(`${name(g)}: I need ${L.short(o.need - l.stock[g])} more ${NAME[g][1]} of ${NAME[g][0]}.`); return; }
      const n = sale(g, from); if (n) tip(`${name(g)} paid ${$n(n)}. Thank you!`, 2600); },
    plot: (id) => void plotSheet(+id), up: (id) => void plotSheet(+id), fix: (id) => void repair(+id), area: () => void areaSheet(),
    store(id) { if (id === 'clients') { b.look(0, 14); return; } const l = land!, g = id as L.Good; if (g === 'fuel' || g === 'lng') { const [x, z] = SITE[g === 'fuel' ? 'refinery' : 'lng']; b.look(x, z + 4); return; } const k = l.plots.map((p, i) => ({ p, i })).filter((x) => x.p.s === 2 && x.p.p === g).sort((x, y) => y.p.ready - x.p.ready)[0]; if (k) b.look(plotAt(k.i).x, plotAt(k.i).z + 6); },
  };
  /** The country that sends money while the player is at home. */
  const source = () => w.lands[w.last ?? 0] as L.Land | undefined, rate = (l: L.Land) => L.autoIncome(l) / 2 + L.royalty(l) / 60; let part = 0;
  const nat = makeHomeland({ nation, money: () => h.save.money, pay, store() { L.goodName.bonus = N.bonus(nation); h.store(); }, gain, screen: h.screen, calm: h.calm, badge, rank, world: () => void world(), games: () => void room(), earn, prize: () => $n(most(game())), card, income: () => { const l = source(); return l && rate(l) > 0 ? { name: L.title(l.i), perMinute: L.about(rate(l) * 60) } : null; }, abroad: () => { const l = source(); if (l && !(L.finished(l) && !w.lands[l.i + 1])) enter(l); else void travel(l ? l.i + 1 : 0); }, busy: () => busy || gaming, neighbours: Nb.available ? () => void neighbours() : null, field: () => void partners.open(), visit: (what) => void visit(what) });
  return {
    get scene() { return nat.on ? nat.scene : view.scene; }, badge, rank, gain, room, world, save: w, act: (k: string, id: string) => act[k]?.(id, root.getBoundingClientRect()),
    get on() { return !!land || nat.on; }, get busy() { return busy || gaming; }, get playing() { return gaming; }, get view() { return nat.on ? nat.view : b.view; }, earn, prize: () => $n(most(game())), goNation, /** For tests: how often things go wrong, and one accident at once. */ set chance(n: number) { chance = n; }, accident: (id = '') => { const l = land ?? source()!, a = A.ACCIDENTS.find((x) => x.id === id)!; return accident(l, l.plots.findIndex((p) => p.s === 2 && (!a.gas || p.p === 'gas')), a.at, id); }, get nation() { return nation; }, get land() { return land; }, get open() { return open(); }, get at() { return w.at; },
    /** Continue where the player left off. */
    resume() { if (w.at === -2 && open()) { goNation(false); return true; } if (w.at >= 0 && w.lands[w.at]) { enter(w.lands[w.at], false); return true; } return false; },
    /** Level-ups are celebrated when nothing else is open. */
    party: () => void party(),
    tick(t: number, dt: number) {
      shared(dt);
      if (nat.on) { nat.tick(t, dt); if (w.net && Nb.available && !busy && !gaming && !nat.holding && (netIn -= dt) < 0) { netIn = 30; void share().catch(() => 0); if (Date.now() - giftAt > 600000) { giftAt = Date.now(); void mail().catch(() => 0); } } const l = source(); if (l) { crew(l, dt); /* Trouble abroad reaches the player at home by phone, less often */ if (!busy && !gaming && !nat.holding && (trouble += dt) > L.calm(l)) { trouble = 0; mishap(l); } l.seen = Date.now(); if ((part += rate(l) * dt) >= 1) { h.save.money += Math.floor(part); part %= 1; } } if ((saveIn -= dt) < 0) { saveIn = 5; h.store(); } return; }
      const l = land; if (!l) return; clock += dt; L.run(l, dt); l.seen = Date.now(); view.tick(t, dt, h.calm, b.at); if ((saveIn -= dt) < 0) { saveIn = 5; h.store(); }
      if ((scan += dt) > 0.4) { scan = 0; automatic(l); }
      crew(l, dt);
      const j = l.task; if (j && !busy && !gaming) { j.left = Math.max(0, j.left - dt); if (view.man.moving) b.look(view.man.at.x, view.man.at.z + 5); else if (there && D.stopsOf(l, j.n)[j.step][1] !== 'work') void ready(); }
      if (!busy && !gaming && !j && L.wells(l).length > 1 && (trouble += dt) > L.calm(l)) { trouble = 0; mishap(l); }
    },
    /** Runs after the camera has moved, so that the bubbles stay in place. */
    draw(dt: number) {
      if (nat.on) { nat.draw(dt); if (parties) void party(); return; }
      const l = land; if (!l || !b.on) return; b.begin(dt); if (parties) void party(); if ((look -= dt) <= 0 || (shown?.k === 'claim' && !l.open.some((c) => c.n === (shown as { n: number }).n))) { look = 0.4; suggest(l); } const mark = shown ? key(shown) : ''; const tall = L.country(l.i).sea ? 2.2 : 0, cash = h.save.money;
      // Only a few arrows at a time: what is not automatic yet, the suggestion, and the cheapest three. A tap on any well or building opens it as well
      const few = [...l.plots.flatMap((p, k) => (p.s === 2 && !p.broken ? [{ id: `upgrade${k}`, c: L.costs.upgrade(l, p) }] : [])), ...L.BUILD_IDS.filter((id) => l.b[id] && L.canBuild(l, id)).map((id) => ({ id: `build${id}`, c: L.costs.build(l, id) }))].filter((x) => x.c <= cash).sort((x, y) => x.c - y.c).slice(0, 3).map((x) => x.id);
      for (let k = 0; k < l.areas * L.PER; k++) { const p = l.plots[k], at = plotAt(k);
        if (p.s === 2) { const cap = L.pileCap(l, p); if (p.broken) { b.pin(`fix:${k}`, 'must bad full', WRENCH, 'Repair this well', at.x, 4 + tall, at.z); continue; } if (p.lv < L.AUTO && p.ready >= cap * 0.25) b.pin(`well:${k}`, p.ready >= cap * 0.99 ? 'give full' : 'give', `${icon(p.p)}<b>${L.short(p.ready)}</b>`, `Collect ${L.short(p.ready)} ${NAME[p.p][1]} of ${NAME[p.p][0]}`, at.x + 2.6, 3.4 + tall, at.z + 3.4); if (at.z > b.at.z - 36 && (p.lv < L.AUTO || mark === `upgrade${k}` || few.includes(`upgrade${k}`))) b.pin(`up:${k}`, cash >= L.costs.upgrade(l, p) ? 'up can' : 'up', `${UP}<b>${p.lv < L.AUTO ? 'Auto' : p.lv}</b>`, `Well level ${p.lv}, upgrade`, at.x - 4, tall, at.z + 6.4); }
        else if (p.s === 0) b.pin(`plot:${k}`, mark === `explore${k}` ? 'spot here' : 'spot', `${LENS}<b>${$n(L.costs.explore(l))}</b>`, 'Explore this place', at.x, 1.5, at.z); else if (p.s === 1) b.pin(`plot:${k}`, 'must', `${BIT}`, `Drill the ${p.p} well`, at.x, 4.6, at.z); }
      if (l.areas < L.AREAS) { const at = areaAt(l.areas), c = L.costs.area(l); b.pin('area:x', mark === 'area' ? 'spot here' : 'spot', `${LOCK}<b>${$n(c)}</b>`, 'Open a new area', at.x, 2, at.z); }
      for (const id of L.BUILD_IDS) { const n = l.b[id] ?? 0, [x, z] = SITE[id]; if (!L.canBuild(l, id) || z > b.at.z + 40) continue; const c = L.costs.build(l, id), ok = rich(c), sign = mark === `build${id}` ? ' here' : '', label = `${L.BUILDS[id].name}, ${n ? `level ${n}, upgrade` : 'build'}`;
        if (n) { if (sign || few.includes(`build${id}`)) b.pin(`site:${id}`, `up${ok ? ' can' : ''}${sign}`, `${UP}<b>${n}</b>`, label, x - 6, 0.5, z + 5); } else b.pin(`site:${id}`, `spot new${sign}`, `${CRANE}<b>${L.BUILDS[id].name}</b>`, label, x, 1, z); }
      for (const g of ['fuel', 'lng'] as const) { const cap = L.plantCap(l, g), [x, z] = SITE[g === 'fuel' ? 'refinery' : 'lng']; if (cap && !L.autoPlant(l, g) && l.plant[g] >= cap * 0.25) b.pin(`plant:${g}`, l.plant[g] >= cap * 0.99 ? 'give full' : 'give', `${icon(g)}<b>${L.short(l.plant[g])}</b>`, `Collect ${NAME[g][0]}`, x + 1, 3.4, z + 3.4); }
      for (const g of line()) { const c = view.crowd.guest(g); if (!c || c.z < b.at.z - 22) continue; const o = L.makes(l, g) ? l.order[g] : undefined, ok = !!o && l.stock[g] >= o.need; if (o && !o.rush && L.autoSells(l, g)) { b.pin(`client:${g}`, 'buy small', `${icon(g)}<em style="--f:${Math.min(20, Math.floor((l.stock[g] / o.need) * 20)) * 5}%"></em>`, `${name(g)} buys ${NAME[g][0]} automatically`, c.x, 5.4, c.z); continue; } b.pin(`client:${g}`, `buy${ok ? ' ok' : ''}${o?.rush ? ' rush' : ''}`, `<i class="face">${portrait(face(g))}</i>${icon(g)}<b>${!o ? 'Wanted' : ok ? $n(L.worth(l, g)) : `${L.short(Math.min(l.stock[g], o.need))}/${L.short(o.need)}`}</b>${o?.rush ? `<u>Double pay ${Math.ceil(o.rush)}s</u>` : o && L.autoSells(l, g) ? '<u class="auto">Automatic</u>' : ''}${o && !ok ? `<em style="--f:${Math.floor((l.stock[g] / o.need) * 20) * 5}%"></em>` : ''}`, `${name(g)} wants ${NAME[g][0]}${ok ? ', ready to sell' : ''}`, c.x, 5.4, c.z); }
      const j = l.task, m = view.man.head, stop = j ? D.stopsOf(l, j.n)[j.step] : null, left = j && there && stop![1] === 'work' ? D.tapsFor(j.n, 'work') - j.hits : 0;
      if (j) { const p = spotOf(l, j); if (!view.man.moving && !there) b.pin('job:go', 'must here', STEP[stop![1]], stop![2], p.x, 3, p.z); else if (left) b.pin('job:do', 'must here', `${WRENCH}<b>${left}</b>`, `${stop![2]}, ${left} more taps`, m.x, m.y, m.z); } else if (D.canWork(l) && clock > restJob) b.pin('job:new', 'spot new', `${HELMET}<b>Job</b>`, 'A job for you', m.x, m.y, m.z);
      b.end();
      const made = L.GOODS_LIST.filter((g) => L.makes(l, g)), say = j ? { art: STEP[stop![1]], title: stop![2], why: `Stop ${j.step + 1} of ${D.stopsOf(l, j.n).length}, ${placeName(l, stop![0])}. <b class="left"></b>`, go: view.man.moving ? 'On the<br>way' : left ? 'Work' : 'Go' } : shown && words(shown), now = [made.join(), mark, say?.title, say?.why, say?.go].join('|');
      if (now !== barKey) { barKey = now; q('.stores').innerHTML = made.length ? `<button class="store" data-pin="store:clients" aria-label="Go to the clients"><svg viewBox="0 0 48 46" class="prod" aria-hidden="true"><circle cx="17" cy="14" r="8" fill="#7a3f8c"/><path d="M3 41c0-20 28-20 28 0z" fill="#7a3f8c"/><circle cx="34" cy="17" r="7" fill="#e8503a"/><path d="M27 41c0-6-1-11-3-14 10-5 21 0 21 14z" fill="#e8503a"/></svg><b>Clients</b></button>${made.map((g) => `<button class="store" data-p="${g}" data-pin="store:${g}" aria-label="${NAME[g][0]} in the tanks">${icon(g)}<b></b></button>`).join('')}` : '';
        q('.nowbar').innerHTML = say ? `<div class="now idea"><button class="art" data-do="show" aria-label="Show the place">${say.art}</button><div><b>${say.title}</b><p>${say.why}</p></div><button class="go" data-do="${j ? 'job' : 'follow'}">${say.go}</button></div><button class="go plain other" data-do="${j ? 'stop' : 'other'}">${j ? 'Stop<br>job' : 'Other<br>idea'}</button>` : ''; if (say) b.bump(q('.idea .art')); }
      b.text([['.mini i', `Win ${$n(most(game()))}`], ['#l-coins b', $n(b.roll(h.save.money, dt))], ['.lv', badge()], ['.idea .left', j ? (j.left > 0 ? `Bonus: ${Math.ceil(j.left)}s` : 'No bonus') : ''], ...made.map((g): [string, string] => [`.store[data-p="${g}"] b`, L.short(l.stock[g])])]);
      b.hint(!(helped & 1) && l.count.sales < 3 && l.plots.some((x) => x.s === 2 && x.lv < L.AUTO && x.ready > 9) ? 'Tap the goods at the well to collect them.' : '');
      const at0 = `${L.title(l.i)}${L.finished(l) ? '' : ` ${l.won}/${L.FINISH}`}`; if (q('.where').textContent !== at0) q('.where').textContent = at0;
    },
  };
}
export type Journey = ReturnType<typeof makeJourney>;
