/** An optional account: a user name and a password. It keeps a copy of the saved game on the server, for another device. */
import { call, int } from './neighbours';
export interface Account { name: string; token: string; version: number }
type Answer = Record<string, unknown>; export type Save = Record<string, unknown>;
const WHY: Record<string, string> = { name: 'Use 3 to 16 letters, numbers or _ for the user name.', pass: 'The password needs at least 8 characters.', taken: 'This user name is taken. Try another one.', wrong: 'The user name or the password is wrong.', wait: 'Too many wrong passwords. Please wait 15 minutes.' };
/** What the player reads when the server says no. */
export class No extends Error {}
const ask = async (fn: string, body: Answer): Promise<Answer> => { const r = ((await call(fn, body)) ?? {}) as Answer; if (r.error === 'newer') return r; if (r.error) throw new No(WHY[String(r.error)] ?? 'That did not work.'); return r; };
/** The copy leaves out what belongs to this device only: the key of the account. */
export const packed = (s: object): Save => { const c = JSON.parse(JSON.stringify(s)) as Save; delete c.account; return c; };
const open = (r: Answer): Account => { if (!/^[0-9a-f]{64}$/.test(String(r.token))) throw Error('odd answer'); return { name: String(r.name).replace(/\W/g, '').slice(0, 16), token: String(r.token), version: int(r.version, 1, 2e9) }; };
const game = (x: unknown): Save => { const s = x as Save; if (!s || typeof s !== 'object' || typeof s.money !== 'number' || !s.vale || typeof s.vale !== 'object') throw Error('odd save'); return s; };
export const check = (name: string, pass: string) => { if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) throw new No(WHY.name); if (pass.length < 8 || new TextEncoder().encode(pass).length > 72) throw new No(WHY.pass); };
export const signUp = async (name: string, pass: string, save: object) => { check(name, pass); return open(await ask('sign_up', { name, pass, save: packed(save) })); };
export const signIn = async (name: string, pass: string) => { const r = await ask('sign_in', { name, pass }); return { account: open(r), save: game(r.save) }; };
/** False when another device has saved since. */
export const put = async (a: Account, save: object) => { const r = await ask('put_save', { token: a.token, save: packed(save), base: a.version }); if (r.error) return false; a.version = int(r.version, 1, 2e9); return true; };
export const version = async (a: Account) => int((await ask('see_save', { token: a.token })).version, 1, 2e9);
export const get = async (a: Account) => { const r = await ask('get_save', { token: a.token }); return { version: int(r.version, 1, 2e9), save: game(r.save) }; };
export const signOut = (a: Account) => call('sign_out', { token: a.token });
export const remove = (a: Account, pass: string) => ask('delete_account', { token: a.token, pass });
