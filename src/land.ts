/** Rules for the countries beyond the first valley: fields, buildings, contracts and levels. Pure, no drawing. All numbers are game values. */
import type { Task } from './duties';
import { rng } from './match';
export type Good = 'oil' | 'gas' | 'fuel' | 'lng';
export const GOODS_LIST: Good[] = ['oil', 'gas', 'fuel', 'lng'];
export type Biome = 'tropic' | 'desert' | 'snow' | 'steppe' | 'jungle';
export interface Country { name: string; biome: Biome; sea: boolean; oil: number; trouble: number; pay: number; rock: string; fact: string; twist: string; people: [string, string, string, string] }
/** What each place is like, in general terms. Fields, volumes and prices are made up. */
export const COUNTRIES: Country[] = [
  { name: 'Vietnam', biome: 'tropic', sea: true, oil: 0.65, trouble: 1, pay: 1, rock: 'Cracked granite', fact: 'Off the south coast, much of the oil was found in cracked granite, below the sandstones that people normally look for.', twist: 'All fields are at sea.', people: ['Mai', 'Duc', 'Lan', 'Phong'] },
  { name: 'Algeria', biome: 'desert', sea: false, oil: 0.4, trouble: 1, pay: 1, rock: 'Old sandstone', fact: 'Large gas fields lie below the Sahara, in very old sandstones sealed by salt.', twist: 'More gas than oil.', people: ['Amina', 'Karim', 'Yasmine', 'Rachid'] },
  { name: 'Norway', biome: 'snow', sea: true, oil: 0.5, trouble: 1.4, pay: 1.15, rock: 'Chalk', fact: 'Some North Sea fields produce from chalk. It is made of the remains of tiny algae.', twist: 'Storms cause more repairs, but clients pay 15% more.', people: ['Ingrid', 'Lars', 'Astrid', 'Erik'] },
  { name: 'Kazakhstan', biome: 'steppe', sea: false, oil: 0.75, trouble: 1.3, pay: 1.1, rock: 'Old reef', fact: 'Near the Caspian Sea, oil sits in ancient reefs under thick salt. It comes with poisonous hydrogen sulphide, which must be removed.', twist: 'A lot of oil, more repairs, clients pay 10% more.', people: ['Aigerim', 'Nurlan', 'Dana', 'Timur'] },
  { name: 'Brazil', biome: 'jungle', sea: true, oil: 0.8, trouble: 1.1, pay: 1.05, rock: 'Limestone under salt', fact: 'Far from the coast, oil lies in limestone below deep water and a very thick layer of salt.', twist: 'Mostly oil, all of it at sea.', people: ['Camila', 'Rafael', 'Beatriz', 'Thiago'] },
  { name: 'Canada', biome: 'snow', sea: false, oil: 0.7, trouble: 0.8, pay: 1, rock: 'Oil sand', fact: 'In oil sands the oil is as thick as cold honey. Steam is pumped down to make it flow.', twist: 'Calm fields with fewer repairs.', people: ['Emily', 'Noah', 'Chloe', 'Liam'] },
  { name: 'United Arab Emirates', biome: 'desert', sea: false, oil: 0.6, trouble: 0.9, pay: 1.1, rock: 'Limestone', fact: 'Huge fields lie in thick limestone. Gas and water are pumped back in to keep up the pressure.', twist: 'Clients pay 10% more.', people: ['Fatima', 'Omar', 'Noura', 'Saeed'] },
  { name: 'Indonesia', biome: 'jungle', sea: false, oil: 0.55, trouble: 1.2, pay: 1.1, rock: 'Shallow sand', fact: 'On Sumatra, steam has been used for many years to bring heavy oil out of shallow sands.', twist: 'Oil and gas in equal parts, with more repairs.', people: ['Dewi', 'Budi', 'Sari', 'Agus'] },
];
export const country = (i: number) => COUNTRIES[i % COUNTRIES.length], roundOf = (i: number) => Math.floor(i / COUNTRIES.length) + 1;
export const title = (i: number) => country(i).name + (roundOf(i) > 1 ? `, licence ${roundOf(i)}` : '');
/** Money grows from country to country, prices and costs alike. */
export const scale = (i: number) => 1.45 ** i;

export type BuildId = 'tanks' | 'homes' | 'crew' | 'refinery' | 'school' | 'hospital' | 'park' | 'lng' | 'hotel' | 'airport' | 'funfair' | 'stadium';
/** `after`: contracts finished before it can be built. */
export const BUILDS: Record<BuildId, { name: string; does: string; cost: number; after: number; max: number }> = {
  tanks: { name: 'Storage tanks', does: 'Room for 50% more in the tanks', cost: 900, after: 0, max: 99 }, homes: { name: 'Homes', does: 'Wells produce 6% more', cost: 1000, after: 1, max: 99 },
  crew: { name: 'Field crew', does: 'Repairs broken wells by itself, and accidents cost 10% less', cost: 2600, after: 2, max: 6 }, refinery: { name: 'Refinery', does: 'Turns spare crude oil into fuel', cost: 3000, after: 3, max: 99 },
  school: { name: 'School', does: 'You gain 10% more experience', cost: 1800, after: 4, max: 99 }, hospital: { name: 'Hospital', does: '15% fewer breakdowns and accidents', cost: 2200, after: 5, max: 6 },
  park: { name: 'Park', does: 'Clients pay 3% more', cost: 1500, after: 5, max: 99 }, lng: { name: 'LNG plant', does: 'Turns spare gas into LNG', cost: 5000, after: 6, max: 99 },
  hotel: { name: 'Hotel', does: 'Clients pay 5% more', cost: 3600, after: 7, max: 99 }, airport: { name: 'Airport', does: 'Clients come back sooner and pay 4% more', cost: 6000, after: 8, max: 99 },
  funfair: { name: 'Amusement park', does: 'Wells produce 5% more', cost: 4500, after: 9, max: 99 }, stadium: { name: 'Stadium', does: 'You gain 15% more experience', cost: 7000, after: 10, max: 99 },
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];

/** s: 0 untouched, 1 found, 2 producing, 3 dry, 4 forest */
export interface Plot { s: 0 | 1 | 2 | 3 | 4; p: 'oil' | 'gas'; size: number; lv: number; ready: number; broken?: boolean }
export type Goal = 'found' | 'wells' | 'level' | 'sales' | 'areas' | 'build' | 'earned' | 'levels' | 'repairs';
export interface Contract { k: Goal; need: number; b?: BuildId; n: number }
export interface Land {
  i: number; plots: Plot[]; areas: number; b: Partial<Record<BuildId, number>>; stock: Record<Good, number>; plant: { fuel: number; lng: number };
  order: Partial<Record<Good, { need: number; rush: number }>>; count: { sales: number; games: number; earned: number; repairs: number }; open: Contract[]; next: number; won: number; seen: number; owed: number;
  /** Jobs that the oilman has finished here, and the one he is working on. */
  jobs?: number; task?: Task | null;
}
export const AREAS = 6, PER = 4, FINISH = 12;
const blank = (): Plot => ({ s: 0, p: 'oil', size: 1, lv: 0, ready: 0 });
/** The first contracts of every country lead through all it has to offer. */
const FIRST: Omit<Contract, 'n'>[] = [{ k: 'found', need: 1 }, { k: 'wells', need: 1 }, { k: 'sales', need: 2 }, { k: 'level', need: 3 }, { k: 'build', b: 'homes', need: 1 }, { k: 'wells', need: 3 }, { k: 'areas', need: 2 }, { k: 'build', b: 'refinery', need: 1 }, { k: 'sales', need: 45 }, { k: 'level', need: 8 }, { k: 'wells', need: 8 }, { k: 'build', b: 'airport', need: 1 }];
export function makeLand(i: number, now = Date.now()): Land {
  const l: Land = { i, plots: Array.from({ length: AREAS * PER }, blank), areas: 1, b: {}, stock: { oil: 0, gas: 0, fuel: 0, lng: 0 }, plant: { fuel: 0, lng: 0 }, order: {}, count: { sales: 0, games: 0, earned: 0, repairs: 0 }, open: [], next: 0, won: 0, seen: now, owed: 0 };
  while (l.open.length < 3) l.open.push(contract(l)); return l;
}
const lv = (l: Land, b: BuildId) => l.b[b] ?? 0;
export const wells = (l: Land) => l.plots.filter((p) => p.s === 2), best = (l: Land) => Math.max(0, ...l.plots.map((p) => p.lv));
const total = (l: Land) => l.plots.reduce((a, p) => a + p.lv, 0);
export function contract(l: Land): Contract {
  const n = l.next++; if (n < FIRST.length) return { ...FIRST[n], n };
  const r = rng(l.i * 131 + n * 17), ks: Goal[] = ['sales', 'levels', 'earned', 'build', 'repairs']; if (l.areas < AREAS) ks.push('areas'); let k = ks[(n + Math.floor(r() * 2)) % ks.length];
  if (l.open.some((o) => o.k === k)) k = ks.find((x) => !l.open.some((o) => o.k === x))!;
  if (k === 'build') { const can = BUILD_IDS.filter((b) => canBuild(l, b)), b = can[Math.floor(r() * can.length)]; return { k, b, need: lv(l, b) + 1, n }; }
  const more = Math.floor((n - 12) / 6); return { k, n, need: { sales: l.count.sales + 25 + more * 3, levels: total(l) + 5, earned: Math.round(l.count.earned + 15000 * scale(l.i) * (1 + more * 0.3)), repairs: l.count.repairs + 2, areas: l.areas + 1 }[k as 'sales'] };
}
export const progress = (l: Land, c: Contract) => Math.min(c.need, { found: l.plots.filter((p) => p.s === 1 || p.s === 2).length, wells: wells(l).length, level: best(l), sales: l.count.sales, areas: l.areas, build: c.b ? lv(l, c.b) : 0, earned: l.count.earned, levels: total(l), repairs: l.count.repairs }[c.k]);
export const says = (c: Contract) => ({ found: 'Find oil or gas', wells: `Have ${c.need} producing ${c.need === 1 ? 'well' : 'wells'}`, level: `Upgrade a well to level ${c.need}`, sales: `Sell to ${c.need} clients`, areas: `Open ${c.need} areas`, build: c.b ? (c.need > 1 ? `${BUILDS[c.b].name} level ${c.need}` : `Build: ${BUILDS[c.b].name}`) : '', earned: 'Earn money here', levels: `Reach ${c.need} well levels in total`, repairs: `Repair ${c.need} breakdowns` })[c.k];
export const prize = (l: Land, c: Contract) => round(1000 * scale(l.i) * (1 + Math.min(20, c.n) * 0.12));
export const finished = (l: Land) => l.won >= FINISH;
/** Swaps a finished contract for a new one. */
export function claim(l: Land, c: Contract) { const at = l.open.indexOf(c); if (at < 0 || progress(l, c) < c.need) return null; const p = prize(l, c); l.won++; l.open.splice(at, 1); l.open.push(contract(l)); return p; }

/** Unlocked, not at its highest level, and with something to work on. */
export const canBuild = (l: Land, b: BuildId) => BUILDS[b].after <= l.won && lv(l, b) < BUILDS[b].max && (b !== 'refinery' || makes(l, 'oil')) && (b !== 'lng' || makes(l, 'gas'));
const round = (n: number) => { const p = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(10, n))) - 1); return Math.round(n / p) * p; };
export const costs = {
  explore: (l: Land) => round(400 * scale(l.i)), drill: (l: Land) => round((1000 + 600 * wells(l).length) * scale(l.i)), upgrade: (l: Land, p: Plot) => round(550 * 1.48 ** (p.lv - 1) * scale(l.i)), restore: (l: Land) => round(200 * scale(l.i)),
  area: (l: Land) => round(5000 * 1.9 ** (l.areas - 1) * scale(l.i)), build: (l: Land, b: BuildId) => round(BUILDS[b].cost * 1.2 * 1.65 ** lv(l, b) * scale(l.i)), repair: (l: Land) => round(150 * scale(l.i)),
};
const PRICE: Record<Good, number> = { oil: 2.2, gas: 2.5, fuel: 5.5, lng: 7 };
/** Set by the player's own country: every project there makes clients pay a little more. */
export const goodName = { bonus: 1 };
export const payFactor = (l: Land) => goodName.bonus * country(l.i).pay * (1 + 0.03 * lv(l, 'park') + 0.05 * lv(l, 'hotel') + 0.04 * lv(l, 'airport'));
export const expFactor = (l: Land) => 1 + 0.1 * lv(l, 'school') + 0.15 * lv(l, 'stadium');
export const flowRate = (l: Land, p: Plot) => (p.s === 2 && !p.broken ? 1.4 * p.size * 1.2 ** (p.lv - 1) * (1 + 0.06 * lv(l, 'homes') + 0.05 * lv(l, 'funfair')) : 0);
export const pileCap = (l: Land, p: Plot) => Math.round(Math.max(20, flowRate(l, { ...p, broken: false }) * 45));
export const store = (l: Land) => Math.round((400 + 120 * wells(l).length) * 1.5 ** lv(l, 'tanks'));
const plantRate = (l: Land, g: 'fuel' | 'lng') => 0.8 * 1.35 ** (lv(l, g === 'fuel' ? 'refinery' : 'lng') - 1) * (lv(l, g === 'fuel' ? 'refinery' : 'lng') ? 1 : 0);
export const plantCap = (l: Land, g: 'fuel' | 'lng') => Math.round(plantRate(l, g) * 50);
export const makes = (l: Land, g: Good) => (g === 'fuel' ? lv(l, 'refinery') > 0 : g === 'lng' ? lv(l, 'lng') > 0 : l.plots.some((p) => p.s === 2 && p.p === g));
export const worth = (l: Land, g: Good) => { const o = l.order[g]; return o ? round(o.need * PRICE[g] * scale(l.i) * payFactor(l) * (o.rush > 0 ? 2 : 1)) : 0; };
export function newOrder(l: Land, g: Good, r = Math.random) {
  const rate = g === 'fuel' || g === 'lng' ? plantRate(l, g) : l.plots.filter((p) => p.p === g).reduce((a, p) => a + flowRate(l, { ...p, broken: false }), 0);
  // Automatic products get smaller orders, more often
  if (l.count.sales < 2) { l.order[g] = { need: 30 + l.count.sales * 10, rush: 0 }; return; } // the first clients want little
  l.order[g] = { need: Math.max(20, Math.min(Math.floor((store(l) * 0.7) / 10) * 10, Math.round((rate * (autoSells(l, g) ? 16 + r() * 14 : 35 + r() * 50)) / 10) * 10)), rush: l.count.sales > 3 && r() < 0.22 ? 100 : 0 };
}
/** From this level on, a well or plant sends its goods to the tanks by itself, and its product sells itself. */
export const AUTO = 2;
export const autoPlant = (l: Land, g: 'fuel' | 'lng') => lv(l, g === 'fuel' ? 'refinery' : 'lng') >= AUTO;
export const autoSells = (l: Land, g: Good) => (g === 'fuel' || g === 'lng' ? autoPlant(l, g) : l.plots.some((p) => p.s === 2 && p.p === g && p.lv >= AUTO));
/** Dollars per second from everything that is automatic. */
export const autoIncome = (l: Land) => (l.plots.reduce((a, p) => a + (p.lv >= AUTO ? flowRate(l, p) * PRICE[p.p] : 0), 0) + (['fuel', 'lng'] as const).reduce((a, g) => a + (autoPlant(l, g) ? plantRate(l, g) * PRICE[g] : 0), 0)) * scale(l.i) * payFactor(l);
/** While the player is away, automatic sales go on for two hours, but at a fifth of the speed. */
export const AWAY = { seconds: 7200, share: 0.2 };
/** Time passes in the fields and plants. */
export function run(l: Land, dt: number) {
  l.plots.forEach((p) => { if (p.s === 2) p.ready = Math.min(Math.max(p.ready, pileCap(l, p)), p.ready + flowRate(l, p) * dt); });
  // A plant takes what no client is waiting for, and always up to 40% of the new oil or gas, so that automatic sales cannot starve it
  for (const [g, from] of [['fuel', 'oil'], ['lng', 'gas']] as const) { const flow = l.plots.reduce((a, p) => a + (p.p === from ? flowRate(l, p) : 0), 0), spare = Math.max(0, l.stock[from] - (l.order[from]?.need ?? 0), Math.min(l.stock[from], flow * 0.4 * dt)), n = Math.max(0, Math.min(plantCap(l, g) - l.plant[g], plantRate(l, g) * dt, spare / 1.3)); l.plant[g] += n; l.stock[from] -= n * 1.3; }
  for (const g of GOODS_LIST) { if (makes(l, g) && !l.order[g]) newOrder(l, g); const o = l.order[g]; if (o?.rush) o.rush = Math.max(0, o.rush - dt); }
}
/** Back after a break of up to eight hours. Automatic sales went on, and a finished country also owes you a share of its profit. */
export function away(l: Land, seconds: number) { const s = Math.min(28800, Math.max(0, seconds)); for (let k = 0; k < 24; k++) run(l, s / 24); const a = autoIncome(l) * AWAY.share; l.owed = Math.max(l.owed, Math.min(royalty(l) * 480 + a * AWAY.seconds, l.owed + (royalty(l) * s) / 60 + a * Math.min(s, AWAY.seconds))); }
/** Dollars per minute. */
export const royalty = (l: Land) => (finished(l) ? 40 * scale(l.i) * (1 + l.won * 0.03) : 0);
export function collect(l: Land, k: number) { const p = l.plots[k], n = Math.floor(Math.min(p.ready, store(l) - l.stock[p.p])); if (n < 1) return 0; p.ready -= n; l.stock[p.p] += n; return n; }
export function collectPlant(l: Land, g: 'fuel' | 'lng') { const n = Math.floor(Math.min(l.plant[g], store(l) - l.stock[g])); if (n < 1) return 0; l.plant[g] -= n; l.stock[g] += n; return n; }
export function sell(l: Land, g: Good) { const o = l.order[g]; if (!o || l.stock[g] < o.need) return 0; const pay = worth(l, g); l.stock[g] -= o.need; l.count.sales++; l.count.earned += pay; delete l.order[g]; newOrder(l, g); return pay; }
/** How often a test well finds something. */
export const CHANCE = 0.7;
/** The answer of an exploration well. The first one always finds something, and so does the third try after two dry ones. */
export function explore(l: Land, k: number) {
  const r = rng(l.i * 97 + k * 31 + 7), a = Math.floor(k / PER) * PER, same = l.plots.slice(a, a + PER), dry = same.filter((p) => p.s > 2).length, p = l.plots[k];
  const first = l.plots.every((q) => q.s === 0), hit = r() < CHANCE || first || dry >= 2; p.size = 0.8 + Math.round(r() * 7) / 10; p.p = r() < country(l.i).oil ? 'oil' : 'gas'; if (!l.plots.some((q) => q.s && q.s < 3 && q.p !== p.p) && l.plots.filter((q) => q.s === 1 || q.s === 2).length > 1) p.p = p.p === 'oil' ? 'gas' : 'oil'; p.s = hit ? 1 : 3; return hit;
}
export const drill = (l: Land, k: number) => { const p = l.plots[k]; p.s = 2; p.lv = 1; p.ready = pileCap(l, p); };
/** Seconds between breakdowns. */
export const calm = (l: Land) => 110 / country(l.i).trouble / 0.85 ** lv(l, 'hospital');

// ------------------------------------------------------------------ the player
/** Experience needed to reach a level. There is no last level. */
export const xpFor = (level: number) => 60 * level * (level - 1);
export const levelOf = (xp: number) => Math.floor((1 + Math.sqrt(1 + xp / 15)) / 2 + 1e-9);
const RANKS = ['Trainee', 'Junior engineer', 'Engineer', 'Senior engineer', 'Team leader', 'Field manager', 'Operations manager', 'Country manager', 'Regional director', 'Vice president', 'President', 'Legend'];
export const rank = (level: number) => RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 4))];
export const levelGift = (level: number) => 400 * level;
/** 1234567 becomes 1.23M. */
export const short = (n: number) => { if (n < 100000) return Math.floor(n).toLocaleString('en-US'); const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'], e = Math.min(u.length - 1, Math.floor(Math.log10(n) / 3)); return `${+(n / 1000 ** e).toPrecision(3)}${u[e]}`; };
/** Two digits are enough for an amount that changes all the time. Rounded up. */
export const about = (n: number) => { const p = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(10, n))) - 1); return Math.ceil(n / p) * p; };
