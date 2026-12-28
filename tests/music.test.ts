import { describe, expect, it } from 'vitest';
import { BARS, compose, lengthOf, render, tuneOf, type Mood } from '../src/music';
const ALL: [Mood, number][] = [...(['valley', 'home', 'field', 'sea', 'game'] as Mood[]).map((m): [Mood, number] => [m, 0]), ...Array.from({ length: 24 }, (_, n): [Mood, number] => ['land', n])];
describe('music', () => {
  it('stays in the key, in reach of a phone speaker and inside the tune', () => {
    for (const [m, n] of ALL) { const t = tuneOf(m, n), l = compose(t); for (const q of l) { if (['kick', 'rim', 'shaker'].includes(q.voice)) continue; expect(t.scale, `${m} ${n} ${q.voice}`).toContain((((q.midi - t.root) % 12) + 12) % 12 === 7 ? 7 : (((q.midi - t.root) % 12) + 12) % 12); expect(q.at).toBeLessThan(lengthOf(t)); if (q.voice === t.lead) { expect(q.midi).toBeGreaterThan(54); expect(q.midi).toBeLessThan(97); } } }
  });
  it('has a melody that comes back and moves in small steps', () => {
    for (const [m, n] of ALL) { const t = tuneOf(m, n), bar = (4 * 60) / t.bpm, lead = compose(t).filter((q) => q.voice === t.lead && q.vol > 0.7), at = (p: number) => lead.filter((q) => q.at >= (p + 1) * bar - 1e-6 && q.at < (p + 3) * bar - 1e-6).map((q) => q.midi).join(); expect(at(8), `${m} ${n}`).toBe(at(24)); const jumps = lead.slice(1).map((q, i) => Math.abs(q.midi - lead[i].midi)); expect(Math.max(...jumps)).toBeLessThanOrEqual(16); expect(jumps.reduce((a, b) => a + b, 0) / jumps.length).toBeLessThan(5); expect(lead.length).toBeGreaterThan(BARS * 2); }
  });
  it('gives neighbouring countries different music', () => { for (let n = 0; n < 23; n++) { const a = tuneOf('land', n), b = tuneOf('land', n + 1); expect(a.root).not.toBe(b.root); expect(a.lead).not.toBe(b.lead); } });
  it('sounds clean: no click where it starts again, never too loud, never silent', async () => {
    for (const [m, n] of ALL.slice(0, 8)) { const s = await render(tuneOf(m, n), async () => {}); let top = 0, sum = 0, step = 0; for (let i = 1; i < s.length; i++) { top = Math.max(top, Math.abs(s[i])); sum += s[i] * s[i]; step = Math.max(step, Math.abs(s[i] - s[i - 1])); } expect(top).toBeLessThan(0.99); expect(Math.sqrt(sum / s.length), `${m} ${n}`).toBeGreaterThan(0.12); expect(Math.abs(s[0] - s[s.length - 1]), `${m} ${n}`).toBeLessThan(0.05); expect(step).toBeLessThan(0.45); for (let i = 0; i + 24000 < s.length; i += 24000) expect(s.subarray(i, i + 24000).some((v) => Math.abs(v) > 0.05)).toBe(true); }
  }, 20000);
});
