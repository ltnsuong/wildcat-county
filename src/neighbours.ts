/** Towns of other players: how a town is packed for the way, and the calls to the shared database (supabase/migrations). Everything that comes back is untrusted and is checked here. */
import * as N from './nation';

const URL = 'https://eoargqqyfdbngktwmrkd.supabase.co', KEY = 'sb_publishable_HbdMFPxeLnXhebIO3c1zqA_6srvK3xO'; // Meant to be public: it only opens the functions of the migration
/** Pages on claude.ai may not call other servers, so the towns open only on the game's own website. */
export const available = !/claude/.test(globalThis.location?.hostname ?? '');

/** Names are built from these words, so that nobody has to give a real name and nobody can write a rude one. New words only at the end: 24 each. */
const FIRST = ['Golden', 'Silver', 'Copper', 'Amber', 'Emerald', 'Crimson', 'Northern', 'Southern', 'Eastern', 'Western', 'Bright', 'Quiet', 'Brave', 'Lucky', 'Clever', 'Mighty', 'Sunny', 'Stormy', 'Deep', 'Grand', 'Swift', 'Royal', 'Ancient', 'Polar'];
const SECOND = ['Falcon', 'Camel', 'Dolphin', 'Tiger', 'Bear', 'Eagle', 'Turtle', 'Wolf', 'Lynx', 'Whale', 'Panther', 'Heron', 'Fox', 'Bison', 'Otter', 'Crane', 'Derrick', 'Anchor', 'Compass', 'Lantern', 'River', 'Mountain', 'Harbour', 'Comet'];
export interface Name { a: number; b: number; tag?: number }
export const int = (v: unknown, lo: number, hi: number, or = lo) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or);
export const nameOf = (n: Name) => `${FIRST[int(n.a, 0, 23)]} ${SECOND[int(n.b, 0, 23)]}${n.tag ? ` ${int(n.tag, 10, 99)}` : ''}`;
export const newName = (): Name => ({ a: Math.floor(Math.random() * 24), b: Math.floor(Math.random() * 24) });
/** The key stays on the phone. Whoever has it owns the town. */
export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) => v.toString(16).padStart(2, '0')).join('');

// ---- packing. The order of the kinds must not change: new ones go to the end of the lists in nation.ts
const KINDS = Object.keys(N.HOMES) as N.HomeId[];
/** Only a whole number may pick from a list: a word such as `constructor` would reach the list's own functions. */
const at = <V,>(list: V[], i: unknown): V | undefined => (Number.isInteger(i) ? list[i as number] : undefined);
const half = (v: number) => Math.round(v * 2) / 2;
/** Lots: kind, level, block, turn (the airport has no block of its own). Extras: kind, place, turn. Hall, port, felled trees, projects. */
export function pack(n: N.Nation) {
  const hall = N.hallOf(n), port = N.portOf(n);
  return { l: n.lots.map((l) => [KINDS.indexOf(l.b), l.lv, l.at?.i ?? 0, l.at?.j ?? 0, l.turn ?? 0]), e: n.extras.map((e) => [N.EXTRA_IDS.indexOf(e.k), half(e.x), half(e.z), e.turn]), h: [hall.i, hall.j, n.hall?.turn ?? 0], p: [port.i, port.j], g: n.gone ?? [], d: n.done };
}
/** Builds a town only from known kinds on allowed places. Anything odd is left out, never drawn. */
export function unpack(raw: unknown): N.Nation {
  const t = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, rows = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max).filter((r): r is unknown[] => Array.isArray(r)) : []), list = (v: unknown) => (Array.isArray(v) ? v : []);
  const n = N.freshNation(), taken = new Set<string>(), cell = (i: unknown, j: unknown): N.Cell | null => N.ALL.find((c) => c.i === i && c.j === j) ?? null, claim = (c: N.Cell) => { const k = `${c.i},${c.j}`; if (taken.has(k)) return false; taken.add(k); return true; };
  const h = list(t.h), hall = cell(h[0], h[1]); if (hall) n.hall = { ...hall, turn: int(h[2], 0, 3) }; claim(N.hallOf(n));
  const lots = rows(t.l, 130), p = list(t.p), port = [0, 1, 2, 3].every((k) => cell(typeof p[0] === 'number' ? p[0] + k : null, p[1])) ? { i: p[0] as number, j: p[1] as number } : null; if (port) n.port = port;
  if (lots.some((r) => at(KINDS, r[0]) === 'airport')) { const s = N.portOf(n), strip = [0, 1, 2, 3].map((k) => ({ i: s.i + k, j: s.j })); if (strip.every((c) => !taken.has(`${c.i},${c.j}`))) { strip.forEach(claim); const r = lots.find((q) => at(KINDS, q[0]) === 'airport')!; n.lots.push({ b: 'airport', lv: int(r[1], 1, 999), turn: int(r[4], 0, 3) }); } }
  for (const r of lots) { const b = at(KINDS, r[0]), c = cell(r[2], r[3]); if (!b || b === 'airport' || !c || !claim(c)) continue; n.lots.push({ b, lv: int(r[1], 1, 999), at: { ...c }, turn: int(r[4], 0, 3) }); }
  for (const r of rows(t.e, N.MOST)) { const k = at(N.EXTRA_IDS, r[0]); if (!k || typeof r[1] !== 'number' || typeof r[2] !== 'number' || Math.abs(r[1]) > N.EDGE || Math.abs(r[2]) > N.EDGE) continue; n.extras.push({ k, x: r[1], z: r[2], turn: int(r[3], 0, 7) }); }
  n.gone = list(t.g).slice(0, 700).filter((v): v is number => Number.isInteger(v)); n.done = int(t.d, 0, 100000); return n;
}

// ---- calls
export interface Town extends Name { id: string; level: number; done: number; likes: number; liked: boolean; given: boolean }
export async function call(fn: string, body: Record<string, unknown>): Promise<unknown> {
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw Error(((await r.json().catch(() => ({}))) as { message?: string }).message ?? 'no answer');
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
export const name = (r: Record<string, unknown>): Name => ({ a: int(r.a, 0, 23), b: int(r.b, 0, 23), tag: int(r.tag, 10, 99, 10) });
export const join = async (secret: string, n: Name): Promise<Name> => name((await call('join_game', { secret, a: n.a, b: n.b })) as Record<string, unknown>);
export const save = (secret: string, n: N.Nation, level: number) => call('save_town', { secret, town: pack(n), level, done: n.done });
export async function list(secret: string): Promise<Town[]> { const r = await call('list_towns', { secret }); return (Array.isArray(r) ? r : []).slice(0, 12).filter((q) => /^[0-9a-f-]{36}$/.test(String(q?.id))).map((q) => ({ ...name(q), id: q.id as string, level: int(q.level, 1, 9999), done: int(q.done, 0, 100000), likes: int(q.likes, 0, 1e7), liked: q.liked === true, given: q.given === true })); }
export async function see(secret: string, id: string): Promise<N.Nation | null> { const r = (await call('see_town', { secret, town: id })) as { town?: unknown } | null; return r?.town ? unpack(r.town) : null; }
export const like = async (secret: string, id: string) => int(await call('like_town', { secret, town: id }), 0, 1e7);
export const gift = async (secret: string, id: string) => (await call('give_gift', { secret, town: id })) === true;
export async function gifts(secret: string): Promise<{ likes: number; from: Name[] }> { const r = (await call('take_gifts', { secret })) as { likes?: unknown; from?: unknown } | null; return { likes: int(r?.likes, 0, 1e7), from: (Array.isArray(r?.from) ? r.from : []).slice(0, 20).map(name) }; }
export const leave = (secret: string) => call('leave_game', { secret });
