/** Fields that several players pay for together: what the server sends, checked, and how a field looks. The rules are in supabase/migrations/0002_shared_fields.sql. */
import { call, int, name, type Name } from './neighbours';

const FIELDS = ['Sunrise', 'Moonlight', 'Thunder', 'Coral', 'Juniper', 'Saffron', 'Meadow', 'Lagoon', 'Cinnamon', 'Marigold', 'Pebble', 'Willow', 'Starlight', 'Canyon', 'Maple', 'Breeze', 'Ginger', 'Harvest', 'Feather', 'Cobalt', 'Sparrow', 'Orchard', 'Velvet', 'Ember'];
export const fieldName = (n: number) => `${FIELDS[int(n, 0, 23)]} field`;
/** The whole budget of each size. The same numbers stand in the database. */
export const SIZES = [['Small', 10000], ['Medium', 50000], ['Large', 250000], ['Very large', 1250000], ['Giant', 6000000]] as const;
export const SAY = ['Hello, partners!', 'Let us drill!', 'I pay the next part.', 'Who can help with this step?', 'Good luck with the well!', 'Thank you, partners!', 'Well done, everybody!', 'See you tomorrow.'];
export const MOST_PARTNERS = 5, STAGES = [
  { name: 'Seismic survey', why: 'Sound waves show the shape of the rock. A dome can hold oil.' },
  { name: 'Exploration well', why: 'Only a well can prove that there is oil.' },
  { name: 'Appraisal well', why: 'A second well, further out, shows how large the field is.' },
  { name: 'Production wells', why: 'Several wells bring the oil up faster.' },
  { name: 'Pipeline and plant', why: 'The plant separates oil, gas and water. The pipeline takes the oil away.' },
];
/** The chance of finding oil with the next exploration well. */
export const chance = (dry: number) => Math.min(1, 0.5 + 0.25 * dry);
export interface Partner extends Name { paid: number; say: string; me: boolean; helped: boolean }
export interface Field { code: number; name: number; size: number; stage: number; fund: number; need: number; budget: number; dry: number; rocks: number; whole: number; remaining: number; paid: number; earned: number; partners: Partner[] }
export interface OpenField { code: number; name: number; size: number; stage: number; partners: number }

const BIG = 1e12, obj = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
export function field(raw: unknown): Field | null {
  const r = obj(raw); if (typeof r.code !== 'number') return null; const n = (k: string, hi = BIG) => int(r[k], 0, hi);
  return { code: int(r.code, 100000, 999999), name: n('name', 23), size: int(r.size, 1, 5), stage: n('stage', 6), fund: n('fund'), need: n('need'), budget: n('budget'), dry: n('dry', 99), rocks: typeof r.rocks === 'number' ? r.rocks : 0, whole: n('whole'), remaining: n('remaining'), paid: n('paid'), earned: n('earned'),
    partners: (Array.isArray(r.partners) ? r.partners : []).slice(0, MOST_PARTNERS).map(obj).map((p) => ({ ...name(p), paid: int(p.paid, 0, BIG), say: Number.isInteger(p.say) ? SAY[p.say as number] ?? '' : '', me: p.me === true, helped: p.helped === true })) };
}
/** The part of the income that belongs to a partner. */
export const share = (f: Field, p: Partner) => { const all = f.partners.reduce((a, q) => a + q.paid, 0); return all ? p.paid / all : 0; };
/** Income of the player in the next hour: 1/24 of what is left, at the present rate. */
export const perHour = (f: Field) => { const me = f.partners.find((p) => p.me); return f.stage === 5 && me ? (f.remaining / 24) * share(f, me) : 0; };
/** What the player may pay now: a part of the step and all that is missing, as far as the money goes. */
export function offers(f: Field, money: number): number[] {
  if (f.stage > 4) return []; const left = f.need - f.fund, least = Math.min(left, Math.ceil(f.need / 100)), all = Math.min(left, Math.floor(money)), part = Math.min(all, Math.round(f.need / 4));
  return all < least ? [] : part < all ? [part, all] : [all];
}
/** The largest field that a player with this money can carry a fair part of. */
export const fitting = (money: number) => { let s = 1; SIZES.forEach(([, b], i) => { if (money >= b * 0.2) s = i + 1; }); return s; };

/** What the phone has already taken from and added to the player's money. The server keeps the totals, so a lost answer costs nothing and pays nothing twice. */
export interface Book { code: number; paid: number; got: number; stage: number; dry: number }
export function balance(b: Book | undefined, f: Field): { book: Book; pay: number; get: number } {
  const old = b?.code === f.code ? b : { code: f.code, paid: 0, got: 0, stage: f.stage, dry: f.dry };
  return { book: { code: f.code, paid: Math.max(old.paid, f.paid), got: Math.max(old.got, f.earned), stage: old.stage, dry: old.dry }, pay: Math.max(0, f.paid - old.paid), get: Math.max(0, f.earned - old.got) };
}

// ---- calls
const one = async (fn: string, body: Record<string, unknown>) => field(await call(fn, body));
export const see = (secret: string) => one('see_field', { secret }), create = (secret: string, size: number) => one('new_field', { secret, size }), enter = (secret: string, code: number) => one('join_field', { secret, code }), pay = (secret: string, amount: number) => one('pay_field', { secret, amount }), help = (secret: string) => one('help_field', { secret }), say = (secret: string, n: number) => one('say_field', { secret, say: n }), quit = (secret: string) => call('leave_field', { secret });
export async function open(secret: string): Promise<OpenField[]> { const r = await call('open_fields', { secret }); return (Array.isArray(r) ? r : []).slice(0, 6).map(obj).filter((q) => typeof q.code === 'number').map((q) => ({ code: int(q.code, 100000, 999999), name: int(q.name, 0, 23), size: int(q.size, 1, 5), stage: int(q.stage, 0, 6), partners: int(q.partners, 1, 5) })); }

// ---- picture
/** A cut through the field, as far as the partners know it. Not to scale. */
export function cut(f: Pick<Field, 'stage' | 'dry' | 'remaining' | 'whole'>): string {
  const s = f.stage, known = s > 0, found = s > 1, sized = s > 2, left = s >= 5 && f.whole ? Math.min(1, f.remaining / f.whole) : 1, dome = (y: number, h: number) => `M0 ${y}C70 ${y} 90 ${y - h} 150 ${y - h}S230 ${y} 300 ${y}`;
  const band = (y: number, h: number, c: string) => `<path d="${dome(y, h)}V190H0z" fill="${c}"/>`, rig = (x: number, c = '#46525e') => `<path d="M${x - 7} 46L${x} 18l7 28M${x - 5} 37h10M${x - 3} 28h6" fill="none" stroke="${c}" stroke-width="2.4"/>`, bore = (x: number, y: number, c = '#46525e', d = '') => `<path d="M${x} 46V${y}${d}" fill="none" stroke="${c}" stroke-width="2.6"/>`, tree = (x: number) => `<path d="M${x} 46v-9m-5 3h10M${x - 3} 35h6" stroke="#d23c2e" stroke-width="3" fill="none"/>`;
  let k = `<path d="M0 0h300v46H0z" fill="#cfeaf3"/><circle cx="264" cy="14" r="8" fill="#ffd95e"/><path d="M0 46h300v144H0z" fill="#c9a26f"/>`;
  if (known) k += band(84, 14, '#b98c5a') + band(108, 26, '#8d7a68') + band(130, 36, '#e3c67e') + (found ? `<clipPath id="cap"><path d="${dome(130, 36)}V190H0z"/></clipPath><g clip-path="url(#cap)"><path d="M0 60h300v130H0z" fill="#7db7d6"/><path d="M0 60h300v${64 - (1 - left) * 26}H0z" fill="#2f2a26"/></g>` : '') + band(164, 30, '#94806c');
  else k += `<path d="M0 80h300M0 112h300M0 146h300" stroke="#b18b5b" stroke-width="2" stroke-dasharray="7 9"/><text x="150" y="122" text-anchor="middle" font-size="44" font-weight="800" fill="#7a5a35">?</text>`;
  if (!known) k += `<g fill="#e8413a"><path d="M126 34h34v9h-34z"/><path d="M160 37h12v6h-12z" fill="#5b6b7d"/></g><circle cx="134" cy="44" r="4" fill="#22262c"/><circle cx="164" cy="44" r="4" fill="#22262c"/><path d="M143 52q-14 12 0 24M143 52q14 12 0 24" stroke="#fff" stroke-width="2" fill="none"/>`;
  // Dry wells stand beside the top of the dome, in the water
  for (let i = 0; i < Math.min(2, f.dry); i++) { const x = i ? 262 : 36; k += bore(x, 138, '#fff') + `<path d="M${x - 5} 140l10 10m0-10l-10 10" stroke="#fff" stroke-width="3"/>`; }
  if (s === 1) k += rig(150) + `<text x="150" y="122" text-anchor="middle" font-size="30" font-weight="800" fill="#7a5a35">?</text>`;
  if (found) k += bore(150, 104) + (s < 5 ? '' : tree(150)); if (s === 2) k += rig(190);
  if (sized) k += bore(184, 112); if (s === 3) k += rig(116);
  if (s > 3) k += bore(126, 70, '#46525e', 'L112 112') + bore(168, 70, '#46525e', 'L172 108') + tree(126) + tree(168) + tree(184) + tree(150);
  if (s > 4) k += `<g><path d="M206 28h13v18h-13zM224 28h13v18h-13z" fill="#e9ecef" stroke="#8d9aa6"/><path d="M190 43h110" stroke="#5b6b7d" stroke-width="4"/><path d="M243 24h5v22h-5z" fill="#8d9aa6"/>${s === 5 ? '<path d="M245 24q-6-8 1-14 6 7 0 14z" fill="#ff8a2a"/>' : ''}</g>`;
  return `<svg viewBox="0 0 300 190" role="img" aria-label="A cut through the ground">${k}</svg>`;
}
