import { expect, it } from 'vitest';
import { PRODUCTS, TASKS } from '../src/content';
it('every step is complete and every decision has one right answer', () => {
  expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length); expect(TASKS.length).toBe(37);
  for (const t of TASKS) { expect(t.lesson.length).toBeGreaterThan(20); expect(t.before.length && t.after.length).toBeTruthy(); if (t.quiz) { expect(t.quiz.options.filter((o) => o.ok)).toHaveLength(1); expect(t.quiz.options.every((o) => o.why)).toBe(true); } if (t.styles) expect(t.styles).toHaveLength(3); }
  expect(TASKS.map((t) => t.chapter)).toEqual([...TASKS.map((t) => t.chapter)].sort());
});
it('oil is sold before gas, and little money is needed before the first sale', () => {
  const at = (id: string) => TASKS.findIndex((t) => t.id === id); expect(at(PRODUCTS.oil.from)).toBeLessThan(at(PRODUCTS.gas.from)); expect(TASKS.slice(0, at('loading')).reduce((s, t) => s + (t.coins ?? 0) + 120 * t.stars, 0)).toBeLessThan(4000); // what the bank lends
  for (const p of Object.values(PRODUCTS)) expect(p.store).toBeGreaterThan(p.max);
});
