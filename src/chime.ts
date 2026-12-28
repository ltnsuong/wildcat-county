import { buzz, type Buzz } from './native';
/** All sound is made here, there are no audio files. */
let ac: AudioContext | undefined, out: GainNode | undefined; export const sound = { on: true };
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5];
export function wake() { if (!ac) { try { ac = new AudioContext(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); } catch { return; } } if (ac.state !== 'running') void ac.resume(); }
function note(f: number, at = 0, len = 0.25, vol = 0.2, type: OscillatorType = 'triangle', to = f) { if (!ac || !out || !sound.on || document.hidden) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); }
export const play = {
  tap: () => note(520, 0, 0.07, 0.1, 'sine', 700), swap: () => note(320, 0, 0.1, 0.1, 'sine', 480), no: () => note(210, 0, 0.16, 0.12, 'sine', 150),
  pop: (wave: number) => { const k = Math.max(0, Math.min(SCALE.length - 1, 3 + Math.round(wave))); note(SCALE[k], 0, 0.22, 0.2); note(SCALE[k] * 1.5, 0.05, 0.2, 0.1); },
  boom: () => { note(150, 0, 0.35, 0.35, 'sawtooth', 40); note(900, 0, 0.18, 0.08, 'triangle', 200); }, coin: () => { note(988, 0, 0.09, 0.13); note(1319, 0.08, 0.3, 0.13); },
  alarm: () => [0, 1, 2, 3].forEach((i) => note(i % 2 ? 620 : 880, i * 0.22, 0.2, 0.14, 'square')),
  build: () => [0, 2, 4, 5].forEach((k, i) => note(SCALE[k + 2], i * 0.09, 0.35, 0.18)), win: () => [0, 2, 3, 5, 7, 10].forEach((k, i) => note(SCALE[k], i * 0.11, 0.5, 0.2)), lose: () => [4, 2, 0].forEach((k, i) => note(SCALE[k], i * 0.18, 0.4, 0.14)), talk: () => note(400 + Math.random() * 160, 0, 0.06, 0.06, 'sine'),
};
// On the iPhone app the same moments are also felt
for (const [k, kind] of Object.entries({ tap: 'light', pop: 'light', boom: 'heavy', alarm: 'warning', win: 'success', lose: 'warning', build: 'success' } as Record<string, Buzz>)) { const all = play as unknown as Record<string, (...a: unknown[]) => void>, f = all[k]; all[k] = (...a) => { buzz(kind); f(...a); }; }
