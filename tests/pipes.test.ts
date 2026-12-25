import { expect, it } from 'vitest';
import { flow, joined, net, turn } from '../src/pipes';
it('turning four times changes nothing', () => { for (let m = 0; m < 16; m++) expect(turn(turn(m, 3), 1)).toBe(m); });
it('every pipe puzzle starts unsolved and can be solved with the stated turns', () => {
  for (let s = 1; s < 300; s++) { const n = s % 2 ? net(s) : net(s, 4 + (s % 3), 5 + (s % 4), 3); expect(joined(n)).toBe(false); let t = 0; n.want.forEach((m, i) => { if (m) while (n.now[i] !== m) { n.now[i] = turn(n.now[i]); t++; } }); expect(t).toBe(n.least); expect(joined(n)).toBe(true); expect(flow(n).size).toBeGreaterThan(4); }
});
