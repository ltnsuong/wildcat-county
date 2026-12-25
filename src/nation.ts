/** Rules for the player's own country, which grows with the money earned abroad. It has no end. Pure, no drawing. */
export type HomeId = 'homes' | 'shops' | 'school' | 'park' | 'hospital' | 'office' | 'funfair' | 'hotel' | 'stadium' | 'solar' | 'airport';
export interface Lot { b: HomeId; lv: number }
/** `trips`: how many contracts each country had finished when the player last came home. */
export interface Nation { lots: Lot[]; done: number; spent: number; trips: Record<number, number> }
export const freshNation = (): Nation => ({ lots: [], done: 0, spent: 0, trips: {} });

/** `people`: how many live or work there for each level. */
export const HOMES: Record<HomeId, { name: string; why: string; price: number; people: number }> = {
  homes: { name: 'Homes', why: 'New families can move in', price: 1, people: 240 },
  shops: { name: 'Shops', why: 'Food and clothes close to home', price: 0.9, people: 60 },
  school: { name: 'School', why: 'Every child gets a place', price: 1.2, people: 70 },
  park: { name: 'Park', why: 'Trees, water and fresh air', price: 0.7, people: 10 },
  hospital: { name: 'Hospital', why: 'Doctors for the whole district', price: 1.4, people: 90 },
  office: { name: 'Office tower', why: 'New jobs in the city', price: 1.3, people: 160 },
  funfair: { name: 'Amusement park', why: 'Fun for the weekend', price: 1.2, people: 40 },
  hotel: { name: 'Hotel', why: 'Visitors come to see your country', price: 1.3, people: 80 },
  stadium: { name: 'Stadium', why: 'A home for the national team', price: 1.7, people: 60 },
  solar: { name: 'Solar park', why: 'Clean power for the city', price: 1.1, people: 15 },
  airport: { name: 'Airport', why: 'Your country is open to the world', price: 2.5, people: 150 },
};
const FIRST: HomeId[] = ['homes', 'school', 'shops', 'park', 'homes', 'hospital', 'office', 'homes', 'funfair', 'airport', 'hotel', 'stadium', 'solar'];
const LATER: HomeId[] = ['homes', 'office', 'homes', 'school', 'shops', 'homes', 'park', 'office', 'hotel', 'homes', 'hospital', 'shops', 'homes', 'office', 'solar', 'funfair', 'homes', 'stadium'];
const kind = (k: number): HomeId => FIRST[k] ?? LATER[(k - FIRST.length) % LATER.length];

/** The map is a grid of blocks around the ministry. Four blocks are kept free for the airport. */
export const PITCH = { x: 20, z: 19 }, RINGS = 5, AIRPORT = { x: -PITCH.x / 2, z: 2 * PITCH.z };
export const CELLS: { i: number; j: number }[] = [];
for (let r = 1; r <= RINGS; r++) {
  const ring: { i: number; j: number }[] = [];
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !(j === 2 && i >= -2 && i <= 1)) ring.push({ i, j });
  // Round and round, starting in front of the ministry
  ring.sort((a, b) => ((Math.atan2(a.i, a.j) + 6.4) % 6.283) - ((Math.atan2(b.i, b.j) + 6.4) % 6.283));
  CELLS.push(...ring);
}
export const cellAt = (c: { i: number; j: number }) => ({ x: c.i * PITCH.x, z: c.j * PITCH.z });
/** The block of a lot, or null for the airport. */
export function cellOf(n: Nation, k: number) {
  if (n.lots[k]?.b === 'airport') return null;
  let at = 0;
  for (let q = 0; q < k; q++) if (n.lots[q].b !== 'airport') at++;
  return CELLS[at];
}
export const placeOf = (n: Nation, k: number) => { const c = cellOf(n, k); return c ? cellAt(c) : AIRPORT; };
export const hasRoom = (n: Nation) => n.lots.filter((l) => l.b !== 'airport').length < CELLS.length;

/** `lot`: the lot to build on, or the one to make larger. */
export interface Plan { b: HomeId; lot: number; lv: number; coins: number }
const round = (n: number) => { const p = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(10, n))) - 1); return Math.round(n / p) * p; };
export const price = (n: Nation, b: HomeId) => round(1100 * HOMES[b].price * 1.05 ** n.done);
/** What to do next. The first plan is the suggestion, the others are for players who want something else. */
export function plans(n: Nation): Plan[] {
  const build = (b: HomeId): Plan => ({ b, lot: n.lots.length, lv: 1, coins: price(n, b) });
  const grow = (lot: number): Plan => ({ b: n.lots[lot].b, lot, lv: n.lots[lot].lv + 1, coins: price(n, n.lots[lot].b) });
  const small = n.lots.map((_, k) => k).sort((a, b) => n.lots[a].lv - n.lots[b].lv || a - b), ups = small.slice(0, 2).map(grow);
  if (!hasRoom(n)) return small.slice(0, 5).map(grow);
  const k = n.lots.length, main = build(kind(k)), more: Plan[] = [];
  for (let q = k + 1; more.length < 2; q++) { const b = kind(q); if (b !== main.b && b !== 'airport' && !more.some((p) => p.b === b)) more.push(build(b)); }
  // Every third project makes something old larger
  return n.done > 5 && n.done % 3 === 2 ? [ups[0], main, ...more, ...ups.slice(1)] : [main, ...more, ...ups];
}
export function build(n: Nation, p: Plan) {
  if (p.lot < n.lots.length) n.lots[p.lot].lv = p.lv; else n.lots.push({ b: p.b, lv: 1 });
  n.done++; n.spent += p.coins;
}
export const people = (n: Nation) => 180 + n.lots.reduce((a, l) => a + HOMES[l.b].people * l.lv, 0);
/** Cars on the roads: more people, more traffic. */
export const cars = (n: Nation) => Math.min(70, 2 + Math.floor(n.done * 0.9));
/** Every project at home makes clients abroad pay a little more. */
export const bonus = (n: Nation) => 1 + 0.01 * n.done;
const RANK: [number, string][] = [[0, 'Village'], [4, 'Small town'], [10, 'Town'], [20, 'City'], [36, 'Big city'], [60, 'Capital'], [100, 'Metropolis'], [170, 'World city']];
export const rankOf = (n: Nation) => RANK.filter(([at]) => n.done >= at).at(-1)![1];
export const toNext = (n: Nation) => { const r = RANK.find(([at]) => at > n.done); return r ? { name: r[1], left: r[0] - n.done } : null; };
