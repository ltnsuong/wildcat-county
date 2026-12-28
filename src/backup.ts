import { keep, kept } from './native';
/** A second copy of the saved game, in the browser's database. */
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('wildcat-county', 1); r.onupgradeneeded = () => r.result.createObjectStore('save'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let db: Promise<IDBDatabase> | null = null; const base = () => (db ??= open());
export function backup(key: string, text: string) { keep(text); try { base().then((d) => { d.transaction('save', 'readwrite').objectStore('save').put(text, key); }).catch(() => 0); } catch { /* no database here */ } }
/** The copy, or null when there is none or the database does not answer in eight seconds (a slow phone is busy drawing at the start). */
export async function restore(key: string): Promise<string | null> {
  const file = await kept(); if (file) return file;
  try { return await Promise.race([base().then((d) => new Promise<string | null>((ok) => { const r = d.transaction('save').objectStore('save').get(key); r.onsuccess = () => ok(r.result ?? null); r.onerror = () => ok(null); })), new Promise<null>((ok) => { setTimeout(() => ok(null), 8000); })]); } catch { return null; }
}
