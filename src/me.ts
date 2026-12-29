/** The player's own character: name and looks. Both stay on this device. */
import type { Look } from './human';
export interface Self { name: string; look: Look }
export interface Uniform { id: string; name: string; top: string; sleeve: string; low: string; bands: boolean }
export const UNIFORMS: Uniform[] = [
  { id: 'orange', name: 'Orange coverall', top: '#ee5f1c', sleeve: '#ee5f1c', low: '#ee5f1c', bands: true }, { id: 'hivis', name: 'Hi-vis and navy', top: '#d9e021', sleeve: '#1d2a4a', low: '#1d2a4a', bands: true },
  { id: 'navy', name: 'Navy coverall', top: '#22365f', sleeve: '#22365f', low: '#22365f', bands: true }, { id: 'red', name: 'Red coverall', top: '#c4261d', sleeve: '#c4261d', low: '#c4261d', bands: true },
  { id: 'green', name: 'Green coverall', top: '#2d7d53', sleeve: '#2d7d53', low: '#2d7d53', bands: true }, { id: 'sand', name: 'Desert sand', top: '#c2a878', sleeve: '#c2a878', low: '#8f7a55', bands: true },
  { id: 'blue', name: 'Office blue', top: '#7ea6cf', sleeve: '#7ea6cf', low: '#3a3f49', bands: false }, { id: 'black', name: 'Black and gold', top: '#23262c', sleeve: '#c9962c', low: '#23262c', bands: true },
];
/** Uniforms from the shop, for coins. */
export const SUITS: (Uniform & { price: number })[] = [
  { id: 'polar', name: 'Polar white', top: '#f2f5f7', sleeve: '#2f8fb8', low: '#dfe6ea', bands: true, price: 40 }, { id: 'violet', name: 'Violet night', top: '#5b3a9c', sleeve: '#3a2468', low: '#251a45', bands: true, price: 40 },
  { id: 'racer', name: 'Racing red', top: '#d11f2a', sleeve: '#f4f4f4', low: '#20232a', bands: false, price: 60 }, { id: 'lagoon', name: 'Lagoon', top: '#12a3a0', sleeve: '#0d6e78', low: '#0d6e78', bands: true, price: 60 },
  { id: 'rose', name: 'Rose dawn', top: '#e36f94', sleeve: '#f2b8c6', low: '#7d3a58', bands: false, price: 80 }, { id: 'golden', name: 'Golden jubilee', top: '#d9a520', sleeve: '#d9a520', low: '#8a6410', bands: true, price: 150 },
];
export const owned = new Set<string>();
export const wardrobe = (): Uniform[] => [...UNIFORMS, ...SUITS.filter((s) => owned.has(s.id)).map(({ price: _, ...u }) => u)];
export const SKINS = ['#f3cba9', '#e0ac82', '#c68a5f', '#a8704a', '#7a4a2e', '#553322'], HAIR = ['#1a1412', '#4a2f1d', '#7a3b1e', '#b98a4a', '#e0c386', '#8d8a86'], HATS = ['#ffffff', '#ffcf33', '#ee5f1c', '#1f7fc4', '#2f9b57', '#c4261d'];
const cleaned = (s: string) => s.replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').slice(0, 14);
export const cleanName = (s: string) => cleaned(s).trim(), typing = cleaned;
const { id: _i, name: _n, ...first } = UNIFORMS[0];
export const fresh = (): Self => ({ name: '', look: { sex: 'man', skin: SKINS[2], hair: HAIR[1], long: false, boots: '#5a3c28', hat: '#ffffff', glasses: false, ...first } });
/** Reads a saved character. Anything that does not fit is replaced by the usual look. */
export function read(x: unknown): Self {
  const f = fresh(), s = x as Partial<Self> | undefined; if (!s || typeof s !== 'object') return f;
  const l = (s.look ?? {}) as unknown as Record<string, unknown>, hex = (v: unknown, d: string) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d), yes = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  return { name: cleanName(String(s.name ?? '')), look: { sex: l.sex === 'woman' ? 'woman' : 'man', skin: hex(l.skin, f.look.skin), hair: hex(l.hair, f.look.hair), long: yes(l.long, false), top: hex(l.top, f.look.top), sleeve: hex(l.sleeve, f.look.sleeve), low: hex(l.low, f.look.low), boots: hex(l.boots, f.look.boots), bands: yes(l.bands, true), hat: l.hat === null ? null : hex(l.hat, '#ffffff'), glasses: yes(l.glasses, false) } };
}
export const self: { now: Self; on: ((l: Look) => void)[] } = { now: fresh(), on: [] };
/** Puts the character on and tells every figure that shows it. */
export const wear = (s: Self) => { self.now = s; for (const f of self.on) f(s.look); };
export const myName = () => self.now.name || 'boss';
