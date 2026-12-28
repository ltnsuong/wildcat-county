/** The music. Every tune is written here as notes and played by small synthesised instruments, so there are no files and no rights of others. */
export type Voice = 'marimba' | 'pluck' | 'flute' | 'bell' | 'bass' | 'pad' | 'kick' | 'shaker' | 'rim';
export interface Note { at: number; len: number; midi: number; vol: number; voice: Voice }
interface Tune { root: number; scale: readonly number[]; bpm: number; chords: readonly number[][]; lead: Voice; soft: Voice; beat: number; seed: number }
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10];
/** One chord a bar, as steps of the scale: first for the verse, then for the middle part. */
const WAYS: readonly number[][][] = [[[0, 4, 5, 3, 0, 4, 3, 0], [3, 4, 0, 5, 3, 4, 4, 0]], [[0, 3, 0, 4, 0, 3, 4, 0], [5, 3, 0, 4, 5, 3, 4, 0]], [[0, 5, 3, 4, 0, 5, 3, 0], [3, 0, 3, 4, 3, 0, 4, 0]]];
const DARK: readonly number[][][] = [[[0, 5, 2, 6, 0, 5, 6, 0], [3, 0, 5, 6, 3, 0, 6, 0]], [[0, 3, 0, 6, 0, 3, 6, 0], [5, 6, 0, 0, 5, 6, 6, 0]]];
const LEADS: Voice[] = ['marimba', 'flute', 'pluck', 'bell'];
export type Mood = 'valley' | 'home' | 'field' | 'sea' | 'game' | 'land';
export function tuneOf(mood: Mood, n = 0): Tune {
  if (mood === 'valley') return { root: 60, scale: MAJOR, bpm: 96, chords: WAYS[0], lead: 'marimba', soft: 'pluck', beat: 1, seed: 11 };
  if (mood === 'home') return { root: 65, scale: MAJOR, bpm: 88, chords: WAYS[2], lead: 'flute', soft: 'marimba', beat: 0.7, seed: 23 };
  if (mood === 'field') return { root: 57, scale: DORIAN, bpm: 104, chords: DARK[1], lead: 'pluck', soft: 'marimba', beat: 1.2, seed: 37 };
  if (mood === 'sea') return { root: 62, scale: MAJOR, bpm: 80, chords: WAYS[1], lead: 'bell', soft: 'pluck', beat: 0.4, seed: 41 };
  if (mood === 'game') return { root: 67, scale: MAJOR, bpm: 116, chords: WAYS[1], lead: 'pluck', soft: 'marimba', beat: 1, seed: 53 };
  const dark = n % 3 === 2; // every country has its own key, speed, chords and instrument
  return { root: 57 + ((n * 5) % 12), scale: dark ? (n % 2 ? MINOR : DORIAN) : MAJOR, bpm: 86 + ((n * 7) % 5) * 6, chords: dark ? DARK[n % 2] : WAYS[(n + 1) % 3], lead: LEADS[(n + 1) % 4], soft: n % 2 ? 'marimba' : 'pluck', beat: 0.8 + (n % 3) * 0.2, seed: 101 + n * 17 };
}
export const BARS = 32;
export const lengthOf = (t: Tune) => (BARS * 4 * 60) / t.bpm;
/** Verse, verse, middle, verse. The verse keeps its melody, so that the ear knows it again. */
export function compose(t: Tune): Note[] {
  let s = t.seed; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out: Note[] = [], beat = 60 / t.bpm, L = t.scale.length;
  const midi = (step: number) => t.root + 12 * Math.floor(step / L) + t.scale[((step % L) + L) % L], add = (at: number, len: number, m: number, vol: number, voice: Voice) => out.push({ at: at * beat, len: len * beat, midi: m, vol, voice });
  // Two short phrases for the verse and two for the middle: [beat, length, step up or down from the chord]
  const phrase = () => { const forms = [[0, 1, 1.5, 2, 3], [0, 0.5, 1, 2, 3, 3.5], [0, 1.5, 2, 3], [0, 0.5, 1.5, 2.5, 3]], f = forms[Math.floor(rnd() * forms.length)]; let k = Math.floor(rnd() * 3) * 2; return f.map((at, i) => { if (i) k = Math.max(-1, Math.min(8, k + [-2, -1, 1, 2, 1, -1][Math.floor(rnd() * 6)])); return { at, len: (f[i + 1] ?? 4) - at, k }; }); };
  const verse = [phrase(), phrase()], middle = [phrase(), phrase()];
  let last = t.scale.length; // the melody moves in small steps from here
  for (let bar = 0; bar < BARS; bar++) {
    const part = Math.floor(bar / 8), k = bar % 8, mid = part === 2, c = t.chords[mid ? 1 : 0][k], b = bar * 4, tones = [c, c + 2, c + 4], near = (want: number, only: number[]) => { let best = want, d = 99; for (let o = -7; o <= 14; o += 7) for (const q of only) if (Math.abs(q + o - want) < d) { d = Math.abs(q + o - want); best = q + o; } return best; };
    for (const q of tones) add(b, 3.9, midi(near(1 + q, [q])), 0.5, 'pad');
    let low = midi(c) - 24; while (low < 38) low += 12; while (low > 50) low -= 12; add(b, 1.4, low, 1, 'bass'); add(b + 2, 1, low + (k % 2 ? 0 : midi(c + 4) - midi(c)), 0.75, 'bass'); if (k % 4 === 3) add(b + 3.5, 0.4, low, 0.6, 'bass');
    [0, 1, 2, 1, 2, 1, 0, 1].forEach((q, i) => { if (i % 2 || (bar + i) % 4 !== 2) add(b + i / 2 + (i % 2 ? 0.04 : 0), 0.5, midi(near(4, [tones[q]]) + (i === 4 ? 7 : 0)), i % 2 ? 0.4 : 0.55, t.soft); });
    if (part || k >= 4) for (let i = 0; i < 4; i++) { if (i % 2 === 0) add(b + i, 0.2, 36, t.beat, 'kick'); else add(b + i, 0.1, 80, t.beat * 0.6, 'rim'); add(b + i + 0.54, 0.1, 90, t.beat * (i % 2 ? 0.8 : 0.5), 'shaker'); }
    // The melody rests in the last bar of the first verse line, and ends on the key note
    if (k === 7) { add(b, 2.5, midi(near(last, [0])), 0.95, t.lead); continue; } if (k === 3 && part !== 3) { add(b, 1.5, midi(near(last, tones)), 0.85, t.lead); continue; }
    for (const q of (mid ? middle : verse)[k % 2]) { const strong = q.at === 0 || q.at === 2, want = Math.round((last + L + q.k) / 2) + (mid ? 1 : 0), step = strong ? near(want, tones) : want === last ? want + 1 : want; last = Math.max(3, Math.min(14, step)); add(b + q.at, q.len * 0.92, midi(last), strong ? 1 : 0.78, t.lead); }
  }
  return out;
}
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
export const RATE = 24000;
/** The sound of each instrument: [times the pitch, loudness, seconds until it has faded] for each overtone, and how fast it starts. */
const SOUND: Record<'marimba' | 'pluck' | 'bell' | 'flute' | 'pad' | 'bass', { parts: [number, number, number][]; rise: number; hold: boolean; echo: boolean }> = {
  marimba: { parts: [[1, 0.2, 0.55], [4, 0.05, 0.09]], rise: 0.004, hold: false, echo: true }, pluck: { parts: [[1, 0.13, 0.6], [2, 0.045, 0.24], [3, 0.016, 0.3], [5, 0.005, 0.14]], rise: 0.004, hold: false, echo: true },
  bell: { parts: [[1, 0.15, 1.5], [2.76, 0.025, 0.5]], rise: 0.005, hold: false, echo: true }, flute: { parts: [[1, 0.15, 0.16], [2, 0.02, 0.14], [3, 0.006, 0.1]], rise: 0.06, hold: true, echo: true },
  pad: { parts: [[0.997, 0.042, 0.35], [1.003, 0.042, 0.35], [3, 0.004, 0.3]], rise: 0.35, hold: true, echo: true }, bass: { parts: [[1, 0.2, 0.3], [2, 0.075, 0.25], [3, 0.03, 0.18]], rise: 0.012, hold: true, echo: false },
};
/** Works out the sound of a whole tune, a little at a time, so that the game does not stop. What rings on after the end is laid over the beginning. */
export async function render(t: Tune, rest: () => Promise<void> = () => new Promise((ok) => setTimeout(ok, 0))): Promise<Float32Array<ArrayBuffer>> {
  const n = Math.round(lengthOf(t) * RATE), dry = new Float32Array(n), out = new Float32Array(n), clock = () => performance.now(); let since = clock(), r = 7;
  for (const { at, len, midi, vol, voice } of compose(t)) {
    if (clock() - since > 5) { await rest(); since = clock(); }
    const from = Math.round(at * RATE);
    if (voice === 'kick') { let ph = 0; for (let i = 0; i < 4800; i++) { const s = i / RATE; ph += (2 * Math.PI * (48 + 72 * Math.exp(-s * 28))) / RATE; out[(from + i) % n] += Math.sin(ph) * vol * 0.24 * Math.exp(-s * 22) * Math.min(1, i / 60); } continue; }
    if (voice === 'shaker' || voice === 'rim') { const rim = voice === 'rim'; let was = 0; for (let i = 0; i < 1700; i++) { r = (r * 16807) % 2147483647; const w = r / 1073741823 - 1, s = i / RATE; out[(from + i) % n] += (rim ? Math.sin(s * 11900) * 0.075 * Math.exp(-s * 75) + w * 0.02 * Math.exp(-s * 90) : (w - was) * 0.03 * Math.exp(-s * 70)) * vol; was = w; } continue; }
    const v = SOUND[voice], f = hz(midi), to = v.echo ? dry : out, rise = Math.max(1, Math.round(v.rise * RATE)), hold = v.hold ? Math.max(rise, Math.round(len * RATE)) : rise;
    for (const [times, loud, fade] of v.parts) {
      const w = (2 * Math.PI * f * times) / RATE; if (w > 2.8) continue; const turn = 2 * Math.cos(w), fall = Math.exp(-6.2 / (fade * RATE)), end = hold + Math.round(fade * 1.1 * RATE); let a = Math.sin(-w), b = 0, e = 0; const up = (loud * vol) / rise;
      for (let i = 0, k = from % n; i < end; i++) { if (i < rise) e += up; else if (i >= hold) e *= fall; to[k] += b * e; const c = turn * b - a; a = b; b = c; if (++k === n) k = 0; }
    }
  }
  // The echo. Going round twice also gives the beginning the echo of the end
  const d = Math.round((60 / t.bpm) * 0.75 * RATE), wet = new Float32Array(n);
  for (let round = 0; round < 2; round++) { await rest(); for (let i = 0; i < n; i++) { const k = i < d ? i - d + n : i - d; wet[i] = dry[k] + wet[k] * 0.28; } }
  let sum = 0; for (let i = 0; i < n; i++) { out[i] += dry[i] + wet[i] * 0.2; sum += out[i] * out[i]; } await rest();
  const gain = 0.15 / Math.sqrt(sum / n || 1); for (let i = 0; i < n; i++) { const x = out[i] * gain; out[i] = Math.abs(x) < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((Math.abs(x) - 0.7) / 0.28)); } // loud moments are rounded off, never cut
  return out;
}
const kept = new Map<string, AudioBuffer>(), pause = () => new Promise<void>((ok) => { setTimeout(ok, 0); });
/** The recording of a tune. The last three stay in memory. Stops early when nobody wants it any more. */
async function get(key: string, wanted: () => boolean): Promise<AudioBuffer | null> {
  const old = kept.get(key); if (old) return old; const [mood, n] = key.split(':'), t = tuneOf(mood as Mood, +n);
  try { const s = await render(t, async () => { await pause(); if (!wanted()) throw 0; }), b = new AudioBuffer({ length: s.length, numberOfChannels: 1, sampleRate: RATE }); b.copyToChannel(s, 0); if (kept.size > 2) kept.delete(kept.keys().next().value!); kept.set(key, b); return b; } catch { return null; }
}
/** While the title is on the screen, the first tune gets ready. */
let ready: { key: string; job: Promise<AudioBuffer | null> } | null = null;
export function prepare(mood: Mood, n = 0) { const key = `${mood}:${n}`; ready = { key, job: get(key, () => true) }; }
/** Plays one tune at a time and fades from one place to the next. */
export function makeMusic(ctx: AudioContext, to: AudioNode) {
  let want = '', now = '', busy = false, live: { s: AudioBufferSourceNode; g: GainNode } | null = null;
  async function change() {
    if (busy) return; busy = true;
    while (want !== now) {
      const key = want, b = ready?.key === key ? await ready.job : await get(key, () => want === key); if (key !== want) continue; if (!b) { now = key; break; }
      const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(); if (live) { live.g.gain.setTargetAtTime(0, t, 0.4); live.s.stop(t + 2.5); }
      s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, t + 0.2, 0.5); s.connect(g).connect(to); s.start(t + 0.2); live = { s, g }; now = key;
    }
    busy = false;
  }
  return { play(mood: Mood, n = 0) { const k = `${mood}:${n}`; if (k === want) return; want = k; void change(); }, get now() { return live ? now : ''; } };
}
