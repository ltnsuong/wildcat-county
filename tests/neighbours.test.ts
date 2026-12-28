import { describe, expect, it } from 'vitest';
import * as N from '../src/nation';
import * as Nb from '../src/neighbours';

/** A town that was built the way a player builds it. */
function town(steps: number) {
  const n = N.freshNation();
  for (let i = 0; i < steps; i++) N.build(n, N.plans(n)[0]);
  for (const [k, x, z] of [['tree', 4, 63], ['pond', 60, 57], ['cottage', -60, -57]] as const) { const at = N.closest(n, k, x, z); if (at) n.extras.push({ k, ...at, turn: 3 }); }
  n.gone = [3, 8]; return n;
}
const sent = (n: N.Nation) => JSON.parse(JSON.stringify(Nb.pack(n)));
/** The same buildings on the same places, in any order. */
const sorted = (n: N.Nation) => n.lots.map((l) => `${l.b} ${l.lv} ${l.at ? `${l.at.i},${l.at.j}` : 'port'} ${l.turn ?? 0}`).sort();

describe('towns of other players', () => {
  it('arrive as they were sent', () => {
    for (const steps of [0, 1, 9, 12, 40, 160]) {
      const n = town(steps), g = Nb.unpack(sent(n));
      expect(sorted(g)).toEqual(sorted(n)); expect(g.extras).toEqual(n.extras); expect(g.gone).toEqual(n.gone); expect(g.done).toBe(n.done);
      expect(N.people(g)).toBe(N.people(n)); expect(N.hallOf(g)).toMatchObject(N.hallOf(n)); expect(N.portOf(g)).toEqual(N.portOf(n));
    }
  });
  it('fit through the checks of the database, also the largest', () => {
    const n = town(400); n.extras = Array.from({ length: N.MOST }, (_, i) => ({ k: 'playground' as const, x: -100.5 + (i % 9), z: -99.5, turn: 7 })); n.gone = Array.from({ length: 500 }, (_, i) => i);
    // Postgres writes a space after every comma and colon
    const t = JSON.stringify(sent(n)).replace(/([,:])/g, '$1 '); expect(t.length).toBeLessThan(24000); expect(t).toMatch(/^[-0-9a-z{}",:. [\]]*$/);
  });
  it('are never trusted', () => {
    for (const bad of [null, 5, 'x', [], {}, { l: 5, e: 'a', h: null, p: [9, 9], g: {}, d: 'many' }, { l: [null, [99, 1, 1, 1, 0], [0, 1, 50, 50, 0], ['constructor', 1, 1, 0, 0]], e: [[0, 'a', 1, 0], [0, 1e9, 1, 0], [-1, 1, 1, 1]] }]) { const n = Nb.unpack(bad); expect(n.lots).toEqual([]); expect(n.extras).toEqual([]); expect(n.done).toBe(0); }
    const n = Nb.unpack({ l: [[0, 1e12, 1, 0, 99], [1, 2, 1, 0, 0], [2, 1, 0, 0, 0]], d: -4 }); // too high, twice on one block, on the ministry
    expect(n.lots).toEqual([{ b: 'homes', lv: 999, at: { i: 1, j: 0 }, turn: 3 }]);
  });
  it('have names from the word lists only', () => {
    expect(Nb.nameOf({ a: 0, b: 0, tag: 42 })).toBe('Golden Falcon 42'); expect(Nb.nameOf({ a: 99, b: -3, tag: 5000 })).toBe('Polar Falcon 99');
    const all = new Set<string>(); for (let a = 0; a < 24; a++) for (let b = 0; b < 24; b++) all.add(Nb.nameOf({ a, b })); expect(all.size).toBe(576); expect([...all].join()).not.toContain('undefined');
    expect(Nb.newKey()).toMatch(/^[0-9a-f]{64}$/);
  });
});
