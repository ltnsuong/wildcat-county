/** The iPhone app. In the browser all of this does nothing. The other side is ios/App/App/Game.swift. */
interface Bridge { isNativePlatform?(): boolean; nativePromise?(plugin: string, method: string, data: object): Promise<{ text?: string; list?: unknown; state?: string; choices?: boolean } | undefined> }
const cap = (globalThis as { Capacitor?: Bridge }).Capacitor;
export const native = cap?.isNativePlatform?.() === true && !!cap.nativePromise;
export const ask = (method: string, data: object = {}) => cap!.nativePromise!('Game', method, data);
export type Buzz = 'light' | 'heavy' | 'success' | 'warning';
export const buzz = (kind: Buzz) => { if (native) ask('buzz', { kind }).catch(() => 0); };
/** The saved game as a file of the app. iOS may clear the storage of a web view, but never this file. */
export const keep = (text: string) => { if (native) ask('save', { text }).catch(() => 0); };
export const kept = async (): Promise<string | null> => { try { return native ? (await ask('load'))?.text || null : null; } catch { return null; } };
export const SITE = 'https://ltnsuong.github.io/wildcat-county/';
