import { describe, expect, it } from 'vitest';
import { packed } from '../src/account';
import { bring, credit, readWallet } from '../src/shop';
describe('coins', () => {
  it('reads odd wallets as empty', () => { expect(readWallet({ coins: 'x', own: ['nothing', 4], bought: null })).toMatchObject({ coins: 0, own: [], bought: [] }); expect(readWallet({ coins: 12.9, own: ['polar'] })).toMatchObject({ coins: 12, own: ['polar'] }); });
  it('counts a payment once', () => { const w = readWallet(null); expect(credit(w, '77', 'wildcat.coins.80')).toBe(80); expect(credit(w, '77', 'wildcat.coins.80')).toBe(0); expect(credit(w, '78', 'other')).toBe(0); expect(w.coins).toBe(80); });
  it('takes paid coins to another game once', () => { const a = readWallet(null), b = readWallet({ coins: 3 }); credit(a, '5', 'wildcat.coins.250'); a.coins = 0; bring(b, a); bring(b, a); expect(b.coins).toBe(253); });
  it('never sends the key of the account', () => { expect(packed({ money: 1, account: { token: 'secret' } })).toEqual({ money: 1 }); });
});
