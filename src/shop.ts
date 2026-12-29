/** Coins: a second money for looks and for a quicker start. They come with levels, once a day, from a film, or from the App Store. Everything in the game can be reached without them, and nothing is a surprise box. */
import * as A from './account';
import { play } from './chime';
import { levelGift } from './land';
import { SUITS, owned, wear, self } from './me';
import { available } from './neighbours';
import * as Sale from './store';

export interface Wallet { coins: number; own: string[]; day?: string; films?: number; filmDay?: string; twice?: number; bought: string[] }
export const LEVEL = 5, DAILY = 10, FILM = 5, FILMS_A_DAY = 8, TWICE = 30;
/** What a pack in the App Store holds. The price comes from the App Store, never from here. */
export const PACKS: Record<string, number> = { 'wildcat.coins.80': 80, 'wildcat.coins.250': 250, 'wildcat.coins.700': 700 };
/** Game money for coins, measured by the present of the player's level, so that it stays useful. */
const CASH = [{ cost: 10, gifts: 4 }, { cost: 40, gifts: 20 }], SPEED = 20;
const whole = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
/** Reads a saved wallet; anything odd becomes empty. */
export const readWallet = (x: unknown): Wallet => { const w = (x && typeof x === 'object' ? x : {}) as Partial<Wallet>, list = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []); return { coins: whole(w.coins), own: list(w.own).filter((k) => SUITS.some((s) => s.id === k)), day: typeof w.day === 'string' ? w.day : undefined, films: whole(w.films), filmDay: typeof w.filmDay === 'string' ? w.filmDay : undefined, twice: whole(w.twice), bought: list(w.bought) }; };
let mine: Wallet = readWallet(null);
/** Two while double sales run, otherwise one. */
export const factor = (now = Date.now()) => ((mine.twice ?? 0) > now ? 2 : 1);
const has = (w: Wallet, tx: string) => w.bought.some((b) => b.split(':')[0] === tx);
/** A paid transaction counts once, however often the App Store reports it. */
export const credit = (w: Wallet, tx: string, id: string) => { const n = PACKS[id]; if (!n || !tx || has(w, tx)) return 0; w.bought.push(`${tx}:${n}`); w.coins += n; return n; };
/** Another game comes to this device: coins that were paid for here move along. */
export const bring = (to: Wallet, from: Wallet) => { for (const b of from.bought) { const [tx, n] = b.split(':'); if (!has(to, tx) && Object.values(PACKS).includes(+n)) { to.bought.push(b); to.coins += +n; } } return to; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

export const GOLD = '<svg viewBox="0 0 40 40" class="goldcoin" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#c97a08"/><circle cx="20" cy="19" r="16.500" fill="#ffc928"/><circle cx="20" cy="19" r="11.500" fill="none" stroke="#e09a10" stroke-width="2.200"/><path d="M20 11.500l2.300 4.900 5.300.7-3.900 3.700 1 5.300-4.700-2.600-4.700 2.600 1-5.300-3.900-3.700 5.300-.7z" fill="#fff6cf"/></svg>';
interface Host { save: { money: number; self?: { look: object }; shop?: Wallet; account?: A.Account; world?: { level: number } }; store(): void; card(html: string): Promise<number>; busy(): boolean; muted(): boolean; /** Silence while a film runs. */ hush(on: boolean): void; /** Puts another saved game in the place of this one and starts again. */ replace(s: A.Save, a: A.Account): void; toast(t: string): void }
export function makeShop(h: Host) {
  mine = h.save.shop = readWallet(h.save.shop); mine.own.forEach((k) => owned.add(k));
  const x = '<button class="x" data-v="0" aria-label="Close">×</button>', dollars = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`, level = () => h.save.world?.level ?? 1, field = (id: string) => document.querySelector<HTMLInputElement>(`#modal #${id}`)?.value ?? '';
  let packs: Sale.Pack[] = [], film: Sale.Film = { on: false, choices: false }, dirty = 0, stuck = false, open = false;
  const paint = () => { const t = Math.ceil(((mine.twice ?? 0) - Date.now()) / 60000); document.querySelectorAll('.gold').forEach((e) => { const s = `${mine.coins.toLocaleString('en-US')}${t > 0 ? `|×2 ${t} min` : ''}`; if ((e as HTMLElement).dataset.s === s) return; (e as HTMLElement).dataset.s = s; e.querySelector('b')!.textContent = mine.coins.toLocaleString('en-US'); e.querySelector('i')!.textContent = t > 0 ? `×2 ${t} min` : '+'; e.classList.toggle('new', mine.day !== today()); }); };
  const add = (n: number) => { mine.coins += n; h.store(); paint(); }, pay = (n: number) => { if (mine.coins < n) return false; mine.coins -= n; return true; };
  const info = (title: string, text: string, go = 'OK', no = '') => h.card(`<div class="card"><h2>${title}</h2><p>${text}</p><button class="go" data-v="1">${go}</button>${no ? `<button class="go plain" data-v="0">${no}</button>` : ''}</div>`);
  /** Paid for, but not yet handed over: after a crash, or when a parent agreed later. */
  async function collect() { let n = 0; for (const t of await Sale.unfinished()) { n += credit(mine, t.tx, t.id); h.store(); if (has(mine, t.tx)) await Sale.finish(t.tx); } if (n) { paint(); play.coin(); h.toast(`${n} coins arrived. Thank you!`); } return n; }

  async function shop() {
    for (;;) {
      const free = mine.day !== today(), more = Math.max(0, FILMS_A_DAY - (mine.filmDay === today() ? mine.films ?? 0 : 0)), left = Math.ceil(((mine.twice ?? 0) - Date.now()) / 60000), price = (n: number) => `${GOLD}${n}`, item = (v: number, pic: string, t: string, p: string, go: string, off = false) => `<article class="ware"><div class="pic2">${pic}</div><div><b>${t}</b><p class="ask">${p}</p></div><button class="go" data-v="${v}" ${off ? 'disabled' : ''}>${go}</button></article>`;
      const suit = (s: (typeof SUITS)[number]) => `<i class="suit"><b style="background:${s.sleeve}"></b><b style="background:${s.top}"></b><b style="background:${s.sleeve}"></b><em style="background:${s.low}"></em></i>`;
      const r = await h.card(`<div class="card list shop"><header><h2>Shop</h2><span class="have">${price(mine.coins)}</span>${x}</header>
        ${item(1, GOLD, 'Present of the day', `${DAILY} coins, every day`, free ? 'Take' : 'Tomorrow', !free)}${film.on ? item(2, FILMS, 'Watch a short film', `An advertisement for ${FILM} coins, ${more} left today`, 'Watch', !more) : ''}
        <h3>Uniforms</h3>${SUITS.map((s, i) => item(20 + i, suit(s), s.name, owned.has(s.id) ? 'You have it' : 'New look, for good', owned.has(s.id) ? 'Wear' : price(s.price))).join('')}
        <h3>For your company</h3>${item(10, X2, `Double sales, ${TWICE} minutes`, left > 0 ? `Runs for ${left} more min` : 'Clients everywhere pay twice', price(SPEED))}${CASH.map((c, i) => item(11 + i, CASHPIC, dollars(levelGift(level()) * c.gifts), 'Money for wells and buildings', price(c.cost))).join('')}
        ${packs.length ? `<h3>More coins</h3>${packs.map((p, i) => item(40 + i, GOLD, `${PACKS[p.id]} coins`, 'Bought in the App Store', p.price)).join('')}<p class="ask">Real money. Ask your parents first if you are a child.</p>` : ''}
        <p class="ask">You get ${LEVEL} coins with every level. The whole game can be played without buying.</p>${available ? `<button class="go plain" data-v="3">${h.save.account ? `Account: ${h.save.account.name}` : 'Keep my game in an account'}</button>` : ''}${film.choices ? '<button class="go plain" data-v="4">Advertising choices</button>' : ''}</div>`);
      if (!r) return;
      if (r === 1) { if (mine.day !== today()) { mine.day = today(); add(DAILY); play.coin(); } }
      else if (r === 2) { h.hush(true); const wait = document.querySelector<HTMLElement>('#modal')!; wait.innerHTML = '<div class="card"><h2>One moment</h2><p>The film is loading.</p></div>'; wait.hidden = false; const ok = await Sale.watch(h.muted()); wait.hidden = true; h.hush(false); if (ok) { mine.films = (mine.filmDay === today() ? mine.films ?? 0 : 0) + 1; mine.filmDay = today(); add(FILM); play.coin(); } else await info('No coins this time', 'There was no film, or it was closed before its end.'); film = await Sale.filmReady(); }
      else if (r === 3) await account(); else if (r === 4) { await Sale.choices(); film = await Sale.filmReady(); }
      else if (r === 10) { if (await enough(SPEED)) { mine.twice = Math.max(Date.now(), mine.twice ?? 0) + TWICE * 60000; h.store(); paint(); play.build(); } }
      else if (r < 20) { const c = CASH[r - 11]; if (await enough(c.cost)) { h.save.money += levelGift(level()) * c.gifts; h.store(); paint(); play.coin(); } }
      else if (r < 40) { const s = SUITS[r - 20]; if (!owned.has(s.id)) { if (!(await enough(s.price))) continue; mine.own.push(s.id); owned.add(s.id); play.build(); } const { id: _, name: __, price: ___, ...u } = s; wear({ ...self.now, look: { ...self.now.look, ...u } }); h.save.self = self.now; h.store(); paint(); h.toast(`You wear ${s.name} now.`); }
      else { const p = packs[r - 40], got = await Sale.buy(p.id); if (got === 'pending') await info('Waiting', 'The purchase still has to be approved. The coins come by themselves.'); else if (got === 'failed') await info('Not bought', 'The App Store did not finish the purchase. You have not paid.'); else await collect(); }
    }
  }
  /** Asks once before coins are spent. */
  async function enough(n: number) { if (mine.coins < n) { await info('Not enough coins', `You need ${n - mine.coins} more. You get ${DAILY} every day and ${LEVEL} with every level.`); return false; } return !!(await info(`Pay ${n} coins?`, `You have ${mine.coins} coins.`, `Pay ${n} coins`, 'Cancel')) && pay(n); }

  const moved = (s: A.Save): A.Save => ({ ...s, shop: bring(readWallet(s.shop), mine) });
  const form = (title: string, text: string, go: string, other: string, err: string, name: string, fresh: boolean) => h.card(`<form class="card account" onsubmit="return false"><header><h2>${title}</h2>${x}</header><p class="ask">${text}</p><label>User name<input id="ac-name" maxlength="16" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" value="${name}"></label><label>Password<input id="ac-pass" type="password" maxlength="72" autocomplete="${fresh ? 'new' : 'current'}-password"></label>${err ? `<p class="short" role="alert">${err}</p>` : ''}<button type="button" class="go" data-v="1">${go}</button><button type="button" class="go plain" data-v="2">${other}</button></form>`);
  const why = (e: unknown) => (e instanceof A.No ? e.message : e instanceof Error && e.message === 'signed out' ? 'This device was signed out. Please sign in again.' : 'No connection. Please try again later.');
  async function account(): Promise<void> {
    let fresh = true, err = '', name = '';
    while (!h.save.account) {
      const r = await form(fresh ? 'Create an account' : 'Sign in', fresh ? 'It keeps a copy of your game for another phone. Do not use your real name. We never ask for an e-mail address, so nobody can send you a lost password: write it down.' : 'Your saved game comes to this device.', fresh ? 'Create account' : 'Sign in', fresh ? 'I have an account' : 'I am new here', err, name.replace(/[^\w]/g, ''), fresh); if (!r) return;
      name = field('ac-name').trim(); const pass = field('ac-pass'); err = ''; if (r === 2) { fresh = !fresh; continue; }
      try {
        A.check(name, pass);
        if (fresh) { h.save.account = await A.signUp(name, pass, h.save); h.store(); h.toast('Account created. Your game is safe.'); }
        else { const got = await A.signIn(name, pass); if (await info('Load your saved game?', `The game of <b>${got.account.name}</b> takes the place of the game on this device${h.save.world ? `, which is at level ${level()} with ${dollars(h.save.money)}` : ''}.`, 'Load it', 'Cancel')) { h.replace(moved(got.save), got.account); return; } void A.signOut(got.account).catch(() => 0); return; }
      } catch (e) { err = why(e); }
    }
    for (;;) {
      const a = h.save.account!, r = await h.card(`<div class="card sheet"><header><h2>${a.name}</h2>${x}</header><p>${stuck ? 'Another device has saved a different game. Choose which one to keep.' : 'Your game is saved in your account every few minutes.'}</p><button class="go" data-v="${stuck ? 5 : 1}">${stuck ? 'Choose a game' : 'Save now'}</button><button class="go plain" data-v="2">Sign out</button><button class="go plain danger" data-v="3">Delete account</button></div>`);
      if (!r) return;
      try {
        if (r === 1) { await sync(true); if (stuck) continue; await info('Saved', 'You can open this game on another device with your user name and password.'); return; }
        if (r === 5) { await choose(); return; }
        if (r === 2) { if (!stuck) await A.put(a, h.save).catch(() => 0); await A.signOut(a).catch(() => 0); delete h.save.account; stuck = false; h.store(); h.toast('Signed out. The game stays on this device.'); return; }
        if (await h.card(`<form class="card account" onsubmit="return false"><header><h2>Delete account?</h2>${x}</header><p>The account and its copy of the game are deleted from the server at once. The game on this device stays.</p><label>Password<input id="ac-pass" type="password" maxlength="72" autocomplete="current-password"></label><button type="button" class="go danger" data-v="1">Delete for good</button></form>`)) { await A.remove(a, field('ac-pass')); delete h.save.account; stuck = false; h.store(); await info('Deleted', 'Your account is gone from the server.'); return; }
      } catch (e) { if (e instanceof Error && e.message === 'signed out') { delete h.save.account; h.store(); await info('Signed out', why(e)); return; } await info('That did not work', why(e)); }
    }
  }
  /** Sends the game when nothing newer is there. */
  async function sync(loud = false) { const a = h.save.account; if (!a || stuck) return; try { stuck = !(await A.put(a, h.save)); h.store(); } catch (e) { if (loud) throw e; if (e instanceof Error && e.message === 'signed out') { delete h.save.account; h.store(); h.toast('This device was signed out of your account.'); } } }
  async function choose() {
    const a = h.save.account!, got = await A.get(a), there = got.save as { money: number; world?: { level?: unknown } };
    const r = await h.card(`<div class="card sheet"><header><h2>Which game?</h2>${x}</header><p>Your account was used on another device.</p><button class="go" data-v="1">Account: level ${whole(there.world?.level) || 1}, ${dollars(there.money)}</button><button class="go plain" data-v="2">This device: level ${level()}, ${dollars(h.save.money)}</button></div>`);
    if (r === 1) h.replace(moved(got.save), { ...a, version: got.version }); else if (r === 2) { a.version = got.version; stuck = false; h.store(); await sync(); h.toast('The game on this device is kept.'); }
  }
  const once = async (f: () => Promise<void>) => { if (open) return; open = true; try { await f(); } finally { open = false; } };
  const refresh = async () => { [packs, film] = await Promise.all([Sale.packs(Object.keys(PACKS)), Sale.filmReady()]); await collect(); };
  void refresh(); document.addEventListener('visibilitychange', () => { if (document.hidden) void sync(); else void refresh(); });
  document.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest?.('[data-do=shop]')) return; e.stopPropagation(); if (!h.busy()) { play.tap(); void once(shop); } }, true); paint();
  return {
    shop: () => once(shop), account: () => once(account), sync,
    /** Before the game goes on: is there a newer game in the account? A slow connection never holds the player up for long. */
    async check() { const a = h.save.account; if (!a) return; try { const v = await Promise.race([A.version(a), new Promise<number>((r) => { setTimeout(() => r(0), 3000); })]); if (v && v !== a.version) { stuck = true; await choose(); } } catch { /* later */ } },
    level() { add(LEVEL); },
    tick(dt: number) { paint(); if ((dirty += dt) > 180) { dirty = 0; void sync(); } },
  };
}
const FILMS = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="7" width="34" height="26" rx="6" fill="#3b4a56"/><path d="M16 13l12 7-12 7z" fill="#fff"/></svg>', X2 = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#1f8a4c"/><path d="M9 14l8 12M17 14L9 26M21 17q1-4 5-4 5 0 5 4 0 3-10 9h10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>', CASHPIC = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="13" width="36" height="20" rx="3" fill="#2f8f5b"/><rect x="2" y="8" width="36" height="20" rx="3" fill="#58b980"/><circle cx="20" cy="18" r="6" fill="#d9f2e2"/></svg>';
