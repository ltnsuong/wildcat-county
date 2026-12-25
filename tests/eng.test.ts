import { describe, expect, it } from 'vitest';
import { cargoKg, makeFlight, hydrateTemp, injectionRate, makeGasLine, makeVoidage, methanolDose, methanolPct, round50, bestChoke, chokeTest, CHOKES, circulatingPressure, killMud, makeKick, makeTestWell, makeZones, payFor, pumpCard, readLog, stars } from '../src/eng';
const seeds = Array.from({ length: 300 }, (_, i) => i + 1);

describe('well control', () => {
  it('kill mud by hand: 1.20 sg, 30 bar, 2500 m gives 1.323, rounded up to 1.33', () => expect(killMud({ tvd: 2500, mudSg: 1.2, sidpp: 30, sicp: 45, slowPumpBar: 40 })).toBeCloseTo(1.33, 9));
  it('kill mud always balances the formation without much excess', () => seeds.forEach((s) => {
    const k = makeKick(s), formation = 0.0981 * k.tvd * k.mudSg + k.sidpp, mud = 0.0981 * k.tvd * killMud(k);
    expect(mud).toBeGreaterThanOrEqual(formation - 1e-6); expect(mud - formation).toBeLessThan(3);
    expect(k.sicp).toBeGreaterThan(k.sidpp); expect(killMud(k, k.sicp)).toBeGreaterThan(killMud(k));
    expect(circulatingPressure(k)).toBe(k.sidpp + k.slowPumpBar);
  }));
});
describe('well test', () => it('has one best choke: the biggest one above the bubble point', () => seeds.forEach((s) => {
  const w = makeTestWell(s), b = bestChoke(w), next = CHOKES[CHOKES.indexOf(b) + 1];
  expect(chokeTest(w, b).pwf).toBeGreaterThan(w.bubbleBar);
  expect(next).toBeDefined(); expect(chokeTest(w, next).pwf).toBeLessThanOrEqual(w.bubbleBar);
  expect(chokeTest(w, b).rate).toBeCloseTo(w.pi * (w.reservoirBar - chokeTest(w, b).pwf));
})));
describe('logs', () => {
  it('hides one oil, one water and one tight sand, in order of depth', () => seeds.forEach((s) => {
    const { top, zones } = makeZones(s);
    expect(zones.map((z) => z.rock).filter((r) => r !== 'shale').sort()).toEqual(['oilSand', 'tightSand', 'waterSand']);
    zones.forEach((z, i) => { expect(z.base).toBeGreaterThan(z.top); if (i) expect(z.top).toBe(zones[i - 1].base); });
    expect(zones[0].top).toBe(top); expect(zones.at(-1)!.base).toBe(top + 100);
  }));
  it('oil sand reads low GR, high resistivity and good porosity', () => {
    const { zones } = makeZones(4), mid = (rock: string) => { const z = zones.find((q) => q.rock === rock)!; return readLog(zones, (z.top + z.base) / 2, 0, () => 0.5); };
    expect(mid('oilSand').rt).toBeGreaterThan(20 * mid('waterSand').rt);
    expect(mid('oilSand').rhob).toBeLessThan(mid('tightSand').rhob - 0.2);
    expect(mid('oilSand').gr).toBeLessThan(60);
  });
});
describe('pump cards', () => {
  const area = (c: [number, number][]) => Math.abs(c.reduce((a, [x, y], i) => { const [u, v] = c[(i + 1) % c.length]; return a + x * v - u * y; }, 0) / 2);
  it('a full pump does the most work, broken rods almost none', () => {
    const f = area(pumpCard('full'));
    expect(area(pumpCard('pound'))).toBeLessThan(f); expect(area(pumpCard('gas'))).toBeLessThan(f); expect(area(pumpCard('parted'))).toBeLessThan(f / 8);
  });
});
it('pay falls with mistakes but never to nothing', () => { expect(stars(0)).toBe(3); expect(stars(9)).toBe(1); expect(payFor(1000, 0)).toBe(1000); expect(payFor(1000, 5)).toBe(600); });
describe('offshore', () => {
  it('injection by hand: 3000 x 1.3 + 1020 = 4920 at reservoir, 4824 at surface', () => expect(injectionRate({ oil: 3000, water: 1000, bo: 1.3, bw: 1.02 })).toBeCloseTo(4823.5, 1));
  it('always needs clearly more water than the surface volumes', () => seeds.forEach((s) => { const v = makeVoidage(s); expect(round50(injectionRate(v)) - round50(v.oil + v.water)).toBeGreaterThanOrEqual(300); }));
  it('hydrate curve is close to chart values for 0.6 gravity gas', () => { expect(Math.abs(hydrateTemp(33) - 10)).toBeLessThan(1); expect(Math.abs(hydrateTemp(62) - 15.6)).toBeLessThan(1); });
  it('cargo by hand: 3500 - 1950 - 180 - 4 x (80 + 30) = 930 kg', () => { expect(cargoKg({ maxKg: 3500, emptyKg: 1950, crewKg: 180, burn: 4, minutes: 40 })).toBe(930); seeds.forEach((s) => expect(cargoKg(makeFlight(s))).toBeGreaterThan(400)); });
  it('methanol by hand: 10 degrees needs 19.8 %', () => expect(methanolPct(10)).toBeCloseTo(19.8, 1));
  it('every line is cold enough to freeze, and the dose stays where Hammerschmidt holds', () => seeds.forEach((s) => { const g = makeGasLine(s); expect(hydrateTemp(g.bar)).toBeGreaterThan(g.sea + 3); expect(methanolDose(g)).toBeLessThanOrEqual(25); expect(methanolDose(g, 0)).toBeLessThan(methanolDose(g) - 2); }));
});
