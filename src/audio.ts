import { buzz } from './native';
import { makeMusic, type Mood } from './music';
/** Small synthesised sounds. Browsers only allow audio after the first tap. */
let ctx: AudioContext | null = null, master: GainNode, engine: OscillatorNode, engineGain: GainNode, windGain: GainNode, rainGain: GainNode, tunes: ReturnType<typeof makeMusic>;
// Silent while the game is in the background. A phone call can also stop the sound; the next touch brings it back.
if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => 0); });
addEventListener('pointerdown', () => { if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => 0); }, true); }
export const audio = {
  muted: false,
  start() {
    if (ctx) { void ctx.resume(); return; }
    try {
      ctx = new AudioContext();
      master = ctx.createGain(); master.gain.value = this.muted ? 0 : 0.5; master.connect(ctx.destination);
      const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 420;
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(low).connect(engineGain).connect(master); engine.start();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < d.length; i++) { last = 0.985 * last + 0.015 * (Math.random() * 2 - 1); d[i] = last * 3; }
      const wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true; windGain = ctx.createGain(); windGain.gain.value = 0; wind.connect(windGain).connect(master); wind.start();
      const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const rain = ctx.createBufferSource(), hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400; rain.buffer = nb; rain.loop = true; rainGain = ctx.createGain(); rainGain.gain.value = 0; rain.connect(hp).connect(rainGain).connect(master); rain.start();
      const quiet = ctx.createGain(); quiet.gain.value = 0.8; quiet.connect(master); tunes = makeMusic(ctx, quiet);
    } catch { ctx = null; }
  },
  mute(on: boolean) { this.muted = on; if (ctx) master.gain.setTargetAtTime(on ? 0 : 0.5, ctx.currentTime, 0.05); },
  /** Each place has its own tune. Nothing is prepared while the sound is off. */
  music(mood: Mood, n = 0) { if (ctx && !this.muted) tunes.play(mood, n); }, get tune() { return ctx ? tunes.now : ''; },
  drive(speed: number, on: boolean) {
    if (!ctx) return;
    engine.frequency.setTargetAtTime(42 + (Math.abs(speed) % 9.5) * 5 + Math.abs(speed) * 2, ctx.currentTime, 0.08);
    engineGain.gain.setTargetAtTime(on ? 0.16 : 0, ctx.currentTime, 0.12);
  },
  weather(rain: number, wind: number) { if (!ctx) return; rainGain.gain.setTargetAtTime(rain * 0.13, ctx.currentTime, 0.6); windGain.gain.setTargetAtTime(Math.max(0, wind - 6) * 0.02, ctx.currentTime, 0.6); },
  thunder() {
    if (!ctx) return;
    const len = 2.6, b = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < d.length; i++) { const t = i / ctx.sampleRate; l = 0.97 * l + 0.03 * (Math.random() * 2 - 1); d[i] = l * 5 * Math.exp(-t * 1.5) * (0.6 + 0.4 * Math.sin(t * 17) * Math.sin(t * 5)); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = 0.9; s.connect(g).connect(master); s.start();
  },
  tone(freq: number, len = 0.12, when = 0, type: OscillatorType = 'sine', vol = 0.25) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + when;
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(master); o.start(t); o.stop(t + len);
  },
  tap() { this.tone(620, 0.06); },
  good() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.25, i * 0.09, 'triangle')); },
  bad() { this.tone(170, 0.3, 0, 'square', 0.12); },
  step() { this.tone(95 + Math.random() * 25, 0.05, 0, 'triangle', 0.1); },
  bump() { buzz('heavy'); this.tone(70, 0.2, 0, 'square', 0.22); },
  done() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.5, i * 0.13, 'triangle')); },
  alarm() { this.tone(880, 0.2, 0, 'square', 0.07); this.tone(660, 0.2, 0.25, 'square', 0.07); },
};
