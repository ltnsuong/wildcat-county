import { expect, it } from 'vitest';
import { NEXT, SKIES, type Sky } from '../src/weather';
it('every kind of weather comes round, and never jumps from sun to storm', () => {
  const seen = new Set<Sky>(['clear']); for (let i = 0; i < 6; i++) for (const k of [...seen]) NEXT[k].forEach((n) => seen.add(n));
  expect([...seen].sort()).toEqual(Object.keys(SKIES).sort()); expect(NEXT.clear).not.toContain('storm'); expect(NEXT.storm).not.toContain('clear');
});
