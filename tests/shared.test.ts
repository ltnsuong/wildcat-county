import { describe, expect, it } from 'vitest';
import * as F from '../src/shared';

const raw = (o = {}) => ({ code: 123456, name: 2, size: 1, stage: 0, fund: 0, need: 1000, budget: 10000, dry: 0, rocks: null, whole: 0, remaining: 0, paid: 0, earned: 0, partners: [{ a: 1, b: 2, tag: 33, paid: 0, say: null, me: true, helped: false }], ...o });
const f = (o = {}) => F.field(raw(o))!;

describe('shared fields', () => {
  it('check what the server sends', () => {
    for (const bad of [null, 5, 'x', [], {}, { code: '<b>' }]) expect(F.field(bad)).toBeNull();
    const g = f({ name: 99, stage: 50, partners: [...Array(9)].map(() => ({ a: 'x', say: 'constructor', paid: -5, me: 'yes' })), paid: 'much' });
    expect(g.stage).toBe(6); expect(g.partners.length).toBe(5); expect(g.partners[0]).toMatchObject({ say: '', paid: 0, me: false }); expect(g.paid).toBe(0); expect(F.fieldName(g.name)).toBe('Ember field');
  });
  it('move every dollar once, also when answers get lost', () => {
    let money = 5000, book: F.Book | undefined; const take = (g: F.Field) => { const r = F.balance(book, g); book = r.book; money += r.get - r.pay; };
    take(f()); take(f({ paid: 400 })); expect(money).toBe(4600); take(f({ paid: 400 })); expect(money).toBe(4600);
    // The answers to two payments never arrived; the next one brings the total
    take(f({ paid: 1000, earned: 250 })); expect(money).toBe(4250); take(f({ paid: 1000, earned: 240 })); take(f({ paid: 1000, earned: 250 })); expect(money).toBe(4250);
    take(f({ code: 222222, paid: 100 })); expect(money).toBe(4150);
  });
  it('offer payments that the server accepts and the player can afford', () => {
    for (const need of [1000, 2000, 1500, 60000, 2100000]) for (const fund of [0, need * 0.3, need - 3, need - 1]) for (const money of [0, 5, need / 100 - 1, need / 100, need / 4, need * 2]) {
      const o = F.offers(f({ need, fund, stage: 1 }), money), left = need - fund, least = Math.min(left, Math.floor(need / 100));
      for (const c of o) { expect(c).toBeLessThanOrEqual(money); expect(c).toBeLessThanOrEqual(left); expect(c).toBeGreaterThanOrEqual(least); expect(Number.isInteger(c)).toBe(true); } if (money >= left) expect(o.at(-1)).toBe(left); if (money >= Math.ceil(need / 100)) expect(o.length).toBeGreaterThan(0);
    }
    expect(F.offers(f({ stage: 5 }), 9999)).toEqual([]);
  });
  it('share the income by payment', () => {
    const g = f({ stage: 5, remaining: 24000, whole: 24000, partners: [{ paid: 3000, me: true }, { paid: 1000 }, { paid: 0 }] }); expect(g.partners.map((p) => F.share(g, p))).toEqual([0.75, 0.25, 0]); expect(F.perHour(g)).toBe(750); expect(F.share(f(), f().partners[0])).toBe(0);
    expect([0, 1, 2, 5].map(F.chance)).toEqual([0.5, 0.75, 1, 1]); expect([0, 2000, 10000, 1e9].map(F.fitting)).toEqual([1, 1, 2, 5]);
  });
  it('draw every step', () => { for (let stage = 0; stage < 7; stage++) for (const dry of [0, 2]) { const s = F.cut({ stage, dry, whole: 10, remaining: 4 }); expect(s).not.toMatch(/NaN|undefined/); expect(s.match(/<svg/g)!.length).toBe(1); } });
});
