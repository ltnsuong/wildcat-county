/** Rules for the player's own country, which grows with the money earned abroad. It has no end. Pure, no drawing. */
export type HomeId = 'homes' | 'shops' | 'school' | 'park' | 'hospital' | 'office' | 'funfair' | 'hotel' | 'stadium' | 'solar' | 'airport';
/** `at`: the block the player chose, `turn`: quarter turns. */
export interface Lot { b: HomeId; lv: number; at?: Cell; turn?: number }
export interface Cell { i: number; j: number }
/** Something small that the player put on the map. */
export interface Extra { k: ExtraId; x: number; z: number; turn: number }
/** `trips`: how many contracts each country had finished when the player last came home. */
export interface Nation { lots: Lot[]; done: number; spent: number; trips: Record<number, number>; extras: Extra[];
  /** Where the ministry stands, and its quarter turns. */
  hall?: Cell & { turn?: number };
  /** The western block of the airport, which is four blocks long. */
  port?: Cell;
  /** Wild trees that the player took away or moved. */
  gone?: number[] }
export const freshNation = (): Nation => ({ lots: [], done: 0, spent: 0, trips: {}, extras: [] });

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

/** The map is a grid of blocks around the ministry. Four blocks are kept free until the airport is built. */
export const PITCH = { x: 20, z: 19 }, RINGS = 5, AIRPORT = { x: -PITCH.x / 2, z: 2 * PITCH.z };
export const CELLS: Cell[] = [];
for (let r = 1; r <= RINGS; r++) {
  const ring: { i: number; j: number }[] = [];
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !(j === 2 && i >= -2 && i <= 1)) ring.push({ i, j });
  // Round and round, starting in front of the ministry
  ring.sort((a, b) => ((Math.atan2(a.i, a.j) + 6.4) % 6.283) - ((Math.atan2(b.i, b.j) + 6.4) % 6.283));
  CELLS.push(...ring);
}
/** Every block of the grid: also those where the ministry and the airport stand at first. */
export const ALL: Cell[] = [...CELLS, { i: 0, j: 0 }, ...[-2, -1, 0, 1].map((i) => ({ i, j: 2 }))];
export const cellAt = (c: { i: number; j: number }) => ({ x: c.i * PITCH.x, z: c.j * PITCH.z });
const same = (a: Cell, b: Cell) => a.i === b.i && a.j === b.j;
export const hallOf = (n: Nation): Cell => n.hall ?? { i: 0, j: 0 }, portOf = (n: Nation): Cell => n.port ?? { i: -2, j: 2 };
export const portAt = (c: Cell) => ({ x: (c.i + 1.5) * PITCH.x, z: c.j * PITCH.z }), portUnder = (x: number, z: number): Cell => ({ i: Math.round(x / PITCH.x - 1.5), j: Math.round(z / PITCH.z) });
const strip = (c: Cell) => [0, 1, 2, 3].map((k) => ({ i: c.i + k, j: c.j })), hasPort = (n: Nation) => n.lots.some((l) => l.b === 'airport');
/** Stands for the ministry where a lot number is expected. */
export const HALL = -2;
const near = (a: Cell, b: Cell) => Math.max(Math.abs(a.i - b.i), Math.abs(a.j - b.j)) === 1;
/** Older saved games have no chosen places: their buildings keep the blocks they had. */
export function settle(n: Nation) { n.extras ??= []; let at = 0; for (const l of n.lots) if (l.b !== 'airport') { l.at ??= CELLS[at]; at++; } return n; }
export const cellOf = (n: Nation, k: number) => n.lots[k]?.at ?? null;
export const placeOf = (n: Nation, k: number) => { const c = cellOf(n, k); return c ? cellAt(c) : portAt(portOf(n)); };
export const cellUnder = (x: number, z: number): Cell => ({ i: Math.round(x / PITCH.x), j: Math.round(z / PITCH.z) });
export const lotOn = (n: Nation, c: Cell) => n.lots.findIndex((l) => l.at && same(l.at, c));
/** Can a building stand on this block? It must be free and touch the town, so that the roads meet. `skip`: the lot that moves. */
export function freeCell(n: Nation, c: Cell, skip = -1): boolean {
  if (!ALL.some((q) => same(q, c)) || lotOn(n, c) >= 0 || strip(portOf(n)).some((q) => same(q, c)) || (skip !== HALL && same(hallOf(n), c)) || n.extras.some((e) => same(cellUnder(e.x, e.z), c))) return false;
  if (skip === HALL && !n.lots.length) return true;
  return (skip !== HALL && near(hallOf(n), c)) || n.lots.some((l, k) => k !== skip && l.at && near(l.at, c)) || (hasPort(n) && strip(portOf(n)).some((q) => near(q, c)));
}
/** Can the airport lie here? It needs four free blocks in a row, beside the town. */
export function freePort(n: Nation, c: Cell): boolean {
  const s = strip(c); return s.every((q) => ALL.some((a) => same(a, q)) && lotOn(n, q) < 0 && !same(hallOf(n), q) && !n.extras.some((e) => same(cellUnder(e.x, e.z), q))) && s.some((q) => near(hallOf(n), q) || n.lots.some((l) => l.at && near(l.at, q)));
}
export const nextPort = (n: Nation) => (freePort(n, portOf(n)) ? portOf(n) : ALL.find((c) => freePort(n, c)) ?? portOf(n));
/** Is there a building, the ministry or the airport on this block? */
export const covered = (n: Nation, c: Cell) => same(hallOf(n), c) || lotOn(n, c) >= 0 || (hasPort(n) && strip(portOf(n)).some((q) => same(q, c)));
/** The block the game suggests. */
export const nextCell = (n: Nation): Cell | undefined => ALL.find((c) => freeCell(n, c));
export const hasRoom = (n: Nation) => !!nextCell(n);

// ---- objects of the player's own choice
export type ExtraId = 'tree' | 'palm' | 'flowers' | 'bench' | 'lamp' | 'flag' | 'car' | 'statue' | 'fountain' | 'pond' | 'playground' | 'turbine' | 'pump' | 'cottage';
/** `r`: how much room it needs, `price`: a share of the price of homes. Small ones also fit beside a building. */
export const EXTRAS: Record<ExtraId, { name: string; r: number; price: number; people?: number }> = {
  tree: { name: 'Tree', r: 0.6, price: 0.03 }, palm: { name: 'Palm', r: 0.6, price: 0.03 }, flowers: { name: 'Flowers', r: 0.7, price: 0.03 }, bench: { name: 'Bench', r: 0.7, price: 0.04 }, lamp: { name: 'Street lamp', r: 0.4, price: 0.05 }, flag: { name: 'Flag', r: 0.4, price: 0.06 },
  car: { name: 'Car', r: 1.7, price: 0.1 }, statue: { name: 'Statue', r: 1.5, price: 0.2 }, fountain: { name: 'Fountain', r: 2.2, price: 0.25 }, pond: { name: 'Pond', r: 3.4, price: 0.2 }, playground: { name: 'Playground', r: 3, price: 0.3, people: 4 }, turbine: { name: 'Wind turbine', r: 1.6, price: 0.45, people: 2 }, pump: { name: 'Old oil pump', r: 2.6, price: 0.4, people: 2 }, cottage: { name: 'Cottage', r: 2.9, price: 0.35, people: 8 },
};
export const EXTRA_IDS = Object.keys(EXTRAS) as ExtraId[], MOST = 300, EDGE = RINGS * PITCH.x + 8;
export const extraPrice = (n: Nation, k: ExtraId) => round(price(n, 'homes') * EXTRAS[k].price);
/** Free ground, clear of roads, buildings and other objects? */
export function fits(n: Nation, k: ExtraId, x: number, z: number, skip = -1): boolean {
  const { r } = EXTRAS[k], c = cellUnder(x, z), dx = Math.abs(x - c.i * PITCH.x), dz = Math.abs(z - c.j * PITCH.z);
  // Roads run between the blocks, also where the town has not grown yet
  if (Math.abs(x) > EDGE || Math.abs(z) > EDGE || dx > 7.9 - r || dz > 7.4 - r) return false;
  if (strip(portOf(n)).some((q) => same(q, c))) return false;
  if ((same(c, hallOf(n)) || lotOn(n, c) >= 0) && (r > 0.7 || (dx < 6.5 && dz < 6))) return false;
  return n.extras.every((e, q) => q === skip || Math.hypot(e.x - x, e.z - z) >= (r + EXTRAS[e.k].r) * 0.9);
}
/** The closest free ground to a tapped point, or null. */
export function closest(n: Nation, k: ExtraId, x: number, z: number, skip = -1): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null, d = 7; const X = Math.round(x * 2) / 2, Z = Math.round(z * 2) / 2;
  for (let a = -6; a <= 6; a += 0.5) for (let b = -6; b <= 6; b += 0.5) { const e = Math.hypot(a, b); if (e < d && fits(n, k, X + a, Z + b, skip)) { d = e; best = { x: X + a, z: Z + b }; } }
  return best;
}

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
export function build(n: Nation, p: Plan, at?: Cell, turn = 0) {
  if (p.lot < n.lots.length) n.lots[p.lot].lv = p.lv; else if (p.b === 'airport') { n.port = { ...(at ?? nextPort(n)) }; n.lots.push({ b: p.b, lv: 1, turn }); } else n.lots.push( { b: p.b, lv: 1, at: { ...(at ?? nextCell(n)!) }, turn });
  n.done++; n.spent += p.coins;
}
export const people = (n: Nation) => 180 + n.lots.reduce((a, l) => a + HOMES[l.b].people * l.lv, 0) + n.extras.reduce((a, e) => a + (EXTRAS[e.k].people ?? 0), 0);
/** Cars on the roads: more people, more traffic. */
export const cars = (n: Nation) => Math.min(70, 2 + Math.floor(n.done * 0.9));
/** Every project at home makes clients abroad pay a little more. */
export const bonus = (n: Nation) => 1 + 0.01 * n.done;
const RANK: [number, string][] = [[0, 'Village'], [4, 'Small town'], [10, 'Town'], [20, 'City'], [36, 'Big city'], [60, 'Capital'], [100, 'Metropolis'], [170, 'World city']];
export const rankOf = (n: Nation) => RANK.filter(([at]) => n.done >= at).at(-1)![1];
export const toNext = (n: Nation) => { const r = RANK.find(([at]) => at > n.done); return r ? { name: r[1], left: r[0] - n.done } : null; };
