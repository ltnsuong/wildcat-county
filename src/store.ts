/** The App Store and the rewarded films, only in the iPhone app. In the browser there is nothing to buy and no advertisement. The other side is ios/App/App/Game.swift and Ads.swift. */
import { ask, native } from './native';
export interface Pack { id: string; price: string } export interface Paid { tx: string; id: string }
const rows = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []), safe = (s: unknown) => String(s ?? '').replace(/[<>&"]/g, '').slice(0, 24);
export async function packs(ids: string[]): Promise<Pack[]> { if (!native) return []; try { const l = rows((await ask('products', { ids }))?.list); return ids.flatMap((id) => { const p = l.find((q) => q.id === id); return p ? [{ id, price: safe(p.price) }] : []; }); } catch { return []; } }
export async function buy(id: string): Promise<string> { try { return String((await ask('buy', { id }))?.state ?? 'failed'); } catch { return 'failed'; } }
export async function unfinished(): Promise<Paid[]> { if (!native) return []; try { return rows((await ask('unfinished'))?.list).map((t) => ({ tx: safe(t.tx), id: String(t.id) })); } catch { return []; } }
export async function finish(tx: string) { try { await ask('finish', { tx }); } catch { /* reported again next time */ } }
export interface Film { on: boolean; choices: boolean }
export async function filmReady(): Promise<Film> { if (!native) return { on: false, choices: false }; try { const r = await ask('filmReady'); return { on: r?.state === 'ready', choices: r?.choices === true }; } catch { return { on: false, choices: false }; } }
/** The player looks again at the choices about advertising (where the law asks for it). */
export async function choices() { try { await ask('filmChoices'); } catch { /* nothing to show */ } }
/** True when the film was watched to its end. */
export async function watch(muted: boolean): Promise<boolean> { try { return (await ask('film', { muted }))?.state === 'done'; } catch { return false; } }
