/** Petroleum engineering behind the jobs. Pure functions, no 3D or UI code.
 *  Units: metres, bar, mud weight in sg, rates in m3/day. All field data is invented. */

export function rng(seed: number) {
  let a = Math.imul(seed ^ 0x9e3779b9, 2654435761);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hydrostatic gradient of a 1.0 sg fluid, bar per metre. */
export const BAR_PER_M = 0.0981;

// ---------------------------------------------------------------- well control
export interface Kick { tvd: number; mudSg: number; sidpp: number; sicp: number; slowPumpBar: number }
export function makeKick(seed: number): Kick {
  const r = rng(seed);
  const sidpp = 20 + Math.round(r() * 20);
  return { tvd: 2200 + Math.round(r() * 12) * 50, mudSg: 1.15 + Math.round(r() * 10) / 100, sidpp, sicp: sidpp + 10 + Math.round(r() * 12), slowPumpBar: 35 + Math.round(r() * 10) };
}
/** Mud weight that just balances the formation, rounded up to 0.01 sg. */
export const killMud = (k: Kick, shutIn = k.sidpp) => Math.ceil((k.mudSg + shutIn / (BAR_PER_M * k.tvd)) * 100 - 1e-6) / 100;
/** Drill pipe pressure to hold while circulating the kick out (driller's method, first circulation). */
export const circulatingPressure = (k: Kick) => k.sidpp + k.slowPumpBar;

// ---------------------------------------------------------------- well test
export interface TestWell { reservoirBar: number; bubbleBar: number; pi: number }
export const CHOKES = [16, 24, 32, 40, 48] as const; // 64ths of an inch
export function makeTestWell(seed: number): TestWell {
  const r = rng(seed);
  const reservoirBar = 220 + Math.round(r() * 8) * 5;
  return { reservoirBar, bubbleBar: reservoirBar - 40 - Math.round(r() * 5) * 5, pi: 1.6 + Math.round(r() * 8) / 10 };
}
/** Stable flow on a choke. Above the bubble point the inflow is a straight line: q = J (pr - pwf).
 *  The drawdowns are chosen for the game, not worked out from tubing and choke equations. */
export function chokeTest(w: TestWell, choke: number) {
  const drawdown = 0.032 * choke ** 2; // bar
  return { pwf: w.reservoirBar - drawdown, rate: w.pi * drawdown };
}
/** Largest choke that keeps the bottom of the well above the bubble point. */
export const bestChoke = (w: TestWell) => [...CHOKES].filter((c) => chokeTest(w, c).pwf > w.bubbleBar).pop()!;

// ---------------------------------------------------------------- pump cards
export type PumpFault = 'full' | 'pound' | 'gas' | 'parted';
export const PUMP_FAULTS: PumpFault[] = ['full', 'pound', 'gas', 'parted'];
/** Downhole pump card as [position 0..1, load 0..1], clockwise from the bottom of the stroke. */
export function pumpCard(fault: PumpFault): [number, number][] {
  const top = 0.82, low = 0.2;
  const up: [number, number][] = [[0, low], [0.06, top], [1, top]];
  switch (fault) {
    case 'full': return [...up, [0.94, low], [0, low]];
    // The travelling valve stays shut until the plunger hits fluid, then the load drops at once.
    case 'pound': return [...up, [0.62, top - 0.03], [0.56, low], [0, low]];
    // Gas is squeezed first, so the load comes off along a smooth curve.
    case 'gas': return [...up, ...Array.from({ length: 12 }, (_, i): [number, number] => { const s = (i + 1) / 12; return [1 - 0.62 * s, low + (top - low) * (1 - s) ** 2.1]; }), [0, low]];
    // Broken rods carry no fluid load: a thin, flat card near zero.
    case 'parted': return [[0, 0.1], [0.04, 0.15], [1, 0.15], [0.96, 0.1], [0, 0.1]];
  }
}

// ---------------------------------------------------------------- logging
export type Rock = 'shale' | 'oilSand' | 'waterSand' | 'tightSand';
export interface Zone { top: number; base: number; rock: Rock }
export interface LogSample { depth: number; gr: number; rt: number; rhob: number; nphi: number }
const ROCK: Record<Rock, Omit<LogSample, 'depth'>> = {
  shale: { gr: 115, rt: 3, rhob: 2.48, nphi: 0.32 },
  oilSand: { gr: 34, rt: 45, rhob: 2.24, nphi: 0.2 },
  waterSand: { gr: 36, rt: 0.9, rhob: 2.27, nphi: 0.21 },
  tightSand: { gr: 40, rt: 60, rhob: 2.56, nphi: 0.05 },
};
export const LOG_LENGTH = 100;
/** A 100 m interval: three sands in shale, one of each kind, in random order. */
export function makeZones(seed: number): { top: number; zones: Zone[] } {
  const r = rng(seed), top = 1900 + Math.round(r() * 16) * 25;
  const sands: Rock[] = ['oilSand', 'waterSand', 'tightSand'];
  for (let i = 2; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sands[i], sands[j]] = [sands[j], sands[i]]; }
  const zones: Zone[] = [];
  let d = top;
  sands.forEach((rock, i) => {
    const start = top + 10 + i * 30 + Math.round(r() * 6), thick = 10 + Math.round(r() * 7);
    zones.push({ top: d, base: start, rock: 'shale' }, { top: start, base: start + thick, rock });
    d = start + thick;
  });
  zones.push({ top: d, base: top + LOG_LENGTH, rock: 'shale' });
  return { top, zones };
}
/** Tool readings at a depth. The tool sees about a metre of rock, so boundaries are smooth.
 *  `noise` is 1 for a good pass and grows if the tool is pulled too fast. */
export function readLog(zones: Zone[], depth: number, noise: number, rand: () => number): LogSample {
  const out = { gr: 0, rt: 0, rhob: 0, nphi: 0 };
  let weight = 0;
  for (let o = -1; o <= 1; o += 0.5) {
    const z = zones.find((q) => depth + o >= q.top && depth + o < q.base) ?? zones[0], w = 1.5 - Math.abs(o), k = ROCK[z.rock];
    out.gr += w * k.gr; out.rt += w * Math.log10(k.rt); out.rhob += w * k.rhob; out.nphi += w * k.nphi; weight += w;
  }
  const n = () => (rand() - 0.5) * 2 * noise;
  return { depth, gr: Math.max(5, out.gr / weight + 7 * n()), rt: 10 ** (out.rt / weight + 0.06 * n()), rhob: out.rhob / weight + 0.02 * n(), nphi: out.nphi / weight + 0.012 * n() };
}

// ---------------------------------------------------------------- water injection
export interface Voidage { oil: number; water: number; bo: number; bw: number }
export function makeVoidage(seed: number): Voidage {
  const r = rng(seed);
  return { oil: 2000 + Math.round(r() * 20) * 100, water: 500 + Math.round(r() * 20) * 100, bo: 1.22 + Math.round(r() * 20) / 100, bw: 1.02 };
}
/** Water to inject each day so that it fills the space left by the produced oil and water.
 *  Holds above the bubble point, where no free gas is produced. */
export const injectionRate = (v: Voidage) => (v.oil * v.bo + v.water * v.bw) / v.bw;
export const round50 = (q: number) => Math.round(q / 50) * 50;

// ---------------------------------------------------------------- hydrates
/** Temperature below which gas and water freeze into hydrate. Rough fit for a 0.6 gravity gas, 15 to 140 bar. */
export const hydrateTemp = (bar: number) => 8.66 * Math.log(bar) - 20.1;
/** Methanol needed in the water phase, weight %, to lower the hydrate temperature by dT (Hammerschmidt, degrees C). */
export const methanolPct = (dT: number) => (100 * 32.04 * dT) / (1297 + 32.04 * dT);
export interface GasLine { bar: number; sea: number }
export const HYDRATE_MARGIN = 3;
export function makeGasLine(seed: number): GasLine { const r = rng(seed); return { bar: 42 + Math.round(r() * 9) * 2, sea: 5 + Math.round(r() * 6) / 2 }; }
export const methanolDose = (g: GasLine, margin = HYDRATE_MARGIN) => Math.ceil(methanolPct(hydrateTemp(g.bar) - g.sea + margin));

// ---------------------------------------------------------------- helicopter load
export interface Flight { maxKg: number; emptyKg: number; crewKg: number; burn: number; minutes: number }
export const RESERVE_MIN = 30;
export function makeFlight(seed: number): Flight { const r = rng(seed); return { maxKg: 3400 + Math.round(r() * 6) * 50, emptyKg: 1950, crewKg: 170 + Math.round(r() * 4) * 10, burn: 4, minutes: 30 + Math.round(r() * 6) * 5 }; }
export const fuelKg = (f: Flight, reserve = RESERVE_MIN) => f.burn * (2 * f.minutes + reserve);
/** Cargo that fits once there is fuel to get there, back, and 30 minutes to spare. */
export const cargoKg = (f: Flight, reserve = RESERVE_MIN) => f.maxKg - f.emptyKg - f.crewKg - fuelKg(f, reserve);

// ---------------------------------------------------------------- score
/** Three stars for clean work, one star at worst. */
export const stars = (mistakes: number) => Math.max(1, 3 - mistakes);
export const payFor = (base: number, mistakes: number) => Math.round((base * (0.4 + 0.2 * stars(mistakes))) / 50) * 50;
