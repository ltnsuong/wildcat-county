import { audio } from './audio';
import * as E from './eng';

/** Full-screen job panels: questions, the logging winch and the well-control choke.
 *  Each resolves with the number of mistakes made. */
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export let panelOpen = false;
function open(title: string, intro: string) {
  const shade = el('div', 'shade'), box = el('section', 'panel'), h = el('h2', '', title), p = el('p', 'intro', intro), body = el('div', 'body');
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title); box.tabIndex = -1;
  box.append(h, p, body); shade.append(box); document.body.append(shade); panelOpen = true; box.focus({ preventScroll: true });
  return { box, body, intro: p, close: () => { shade.remove(); panelOpen = false; } };
}
const button = (label: string, cls = 'btn') => { const b = el('button', cls, label); b.type = 'button'; return b; };
const next = (body: HTMLElement, label: string) => new Promise<void>((done) => { const b = button(label, 'btn main'); b.onclick = () => { audio.tap(); done(); }; body.append(b); b.scrollIntoView({ block: 'nearest' }); });

export interface Option { label: string; ok?: boolean; why: string }
/** Ask until the right answer is found. Wrong answers explain themselves and cost a star. */
export async function ask(title: string, intro: string, options: Option[], picture?: HTMLElement, facts?: [string, string][]): Promise<number> {
  const p = open(title, intro);
  if (facts) { const d = el('dl', 'facts'); for (const [k, v] of facts) { const r = el('div'); r.append(el('dt', '', k), el('dd', '', v)); d.append(r); } p.body.append(d); }
  if (picture) p.body.append(picture);
  const list = el('div', 'options'), note = el('p', 'note'); note.setAttribute('aria-live', 'polite');
  p.body.append(list, note);
  let mistakes = 0;
  await new Promise<void>((done) => options.forEach((o) => {
    const b = button(o.label);
    b.onclick = () => {
      note.textContent = o.why;
      if (o.ok) { audio.good(); b.classList.add('right'); note.className = 'note good'; list.querySelectorAll('button').forEach((x) => (x.disabled = true)); done(); }
      else { audio.bad(); mistakes++; b.disabled = true; b.classList.add('wrong'); note.className = 'note bad'; }
      note.scrollIntoView({ block: 'nearest' });
    };
    list.append(b);
  }));
  await next(p.body, 'Continue');
  p.close();
  return mistakes;
}

/** Put steps in the right order by tapping them. */
export async function order(title: string, intro: string, steps: { label: string; why: string }[], seed: number): Promise<number> {
  const p = open(title, intro), r = E.rng(seed), list = el('div', 'options'), note = el('p', 'note'); note.setAttribute('aria-live', 'polite');
  p.body.append(list, note);
  let at = 0, mistakes = 0;
  const shuffled = steps.map((s, i) => ({ s, i, k: r() })).sort((a, b) => a.k - b.k);
  await new Promise<void>((done) => shuffled.forEach(({ s, i }) => {
    const b = button(s.label);
    b.onclick = () => {
      if (i === at) { at++; audio.tap(); b.disabled = true; b.classList.add('right'); b.textContent = `${at}. ${s.label}`; note.className = 'note good'; note.textContent = s.why; if (at === steps.length) { audio.good(); done(); } }
      else { mistakes++; audio.bad(); note.className = 'note bad'; note.textContent = 'Not yet. Something else must happen first.'; }
    };
    list.append(b);
  }));
  await next(p.body, 'Continue');
  p.close();
  return Math.min(2, mistakes);
}

function canvas(w: number, h: number, label: string) {
  const c = el('canvas', 'plot'); c.width = w * 2; c.height = h * 2; c.style.aspectRatio = `${w}/${h}`; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label);
  const g = c.getContext('2d')!; g.scale(2, 2); g.font = '600 13px "Exo 2 Variable", sans-serif';
  return { c, g };
}
export function cardPicture(fault: E.PumpFault) {
  const { c, g } = canvas(420, 210, 'Pump card: load against position over one stroke');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 420, 210); g.strokeStyle = '#d5dbe1';
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(44 + i * 45, 12); g.lineTo(44 + i * 45, 172); g.stroke(); } for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(44, 12 + i * 40); g.lineTo(404, 12 + i * 40); g.stroke(); }
  g.beginPath(); E.pumpCard(fault).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](54 + x * 340, 172 - y * 160)); g.closePath();
  g.fillStyle = '#ff5a3622'; g.fill(); g.strokeStyle = '#e0401c'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = '#3b4552'; g.fillText('Bottom of stroke', 48, 196); g.textAlign = 'right'; g.fillText('Top of stroke', 402, 196); g.textAlign = 'center'; g.save(); g.translate(24, 92); g.rotate(-Math.PI / 2); g.fillText('Load on the pump', 0, 0); g.restore();
  return c;
}

export function hydratePicture(line: E.GasLine) {
  const { c, g } = canvas(420, 260, 'Pressure and temperature along the gas line, with the hydrate line'), X = (t: number) => 50 + (t / 40) * 355, Y = (p: number) => 218 - (p / 90) * 200;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 420, 260); g.strokeStyle = '#d5dbe1'; g.fillStyle = '#3b4552'; g.textAlign = 'center';
  for (let t = 0; t <= 40; t += 10) { g.beginPath(); g.moveTo(X(t), Y(0)); g.lineTo(X(t), Y(90)); g.stroke(); g.fillText(String(t), X(t), 234); } g.textAlign = 'right'; for (let p = 0; p <= 90; p += 30) { g.beginPath(); g.moveTo(X(0), Y(p)); g.lineTo(X(40), Y(p)); g.stroke(); g.fillText(String(p), 44, Y(p) + 4); }
  g.beginPath(); g.moveTo(X(0), Y(90)); for (let p = 90; p >= 11; p -= 1) g.lineTo(X(Math.max(0, E.hydrateTemp(p))), Y(p)); g.closePath(); g.fillStyle = '#cfe6fb'; g.fill();
  g.beginPath(); for (let p = 90; p >= 11; p -= 1) g[p === 90 ? 'moveTo' : 'lineTo'](X(Math.max(0, E.hydrateTemp(p))), Y(p)); g.strokeStyle = '#1f5fd0'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#1f5fd0'; g.textAlign = 'left'; g.fillText('Hydrate forms', X(0) + 8, Y(82));
  const pts: [number, number, string][] = [[34, line.bar + 6, 'Wellhead'], [line.sea, line.bar, 'Sea floor'], [12, line.bar - 12, 'Tanks end']];
  g.strokeStyle = '#e0401c'; g.lineWidth = 3; g.beginPath(); pts.forEach(([t, p], i) => g[i ? 'lineTo' : 'moveTo'](X(t), Y(p))); g.stroke();
  for (const [t, p, n] of pts) { g.fillStyle = '#e0401c'; g.beginPath(); g.arc(X(t), Y(p), 5, 0, 7); g.fill(); g.fillStyle = '#17202b'; const end = n === 'Tanks end'; g.textAlign = end ? 'left' : 'center'; g.fillText(n, X(t) + (end ? 8 : 0), Y(p) + (end ? 18 : -12)); }
  g.fillStyle = '#3b4552'; g.textAlign = 'center'; g.fillText('Temperature, °C', 228, 253); g.save(); g.translate(13, 118); g.rotate(-Math.PI / 2); g.fillText('Pressure, bar', 0, 0); g.restore();
  return c;
}

const TRACKS = { depth: [0, 46], gr: [46, 156], rt: [156, 278], dn: [278, 420] } as const, LH = 330, TOP = 44;
function drawLog(g: CanvasRenderingContext2D, top: number, samples: E.LogSample[], zones?: E.Zone[], reveal = false, tool?: number) {
  const y = (d: number) => TOP + ((d - top) / E.LOG_LENGTH) * (LH - TOP - 6), W = 420;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, LH);
  if (zones) zones.filter((z) => z.rock !== 'shale').forEach((z) => {
    g.fillStyle = reveal ? { oilSand: '#bfe6c4', waterSand: '#c4def5', tightSand: '#e2dccb', shale: '' }[z.rock] : '#fff1c9';
    g.fillRect(46, y(z.top), W - 46, y(z.base) - y(z.top));
  });
  g.strokeStyle = '#dde2e7'; g.lineWidth = 1;
  for (let d = Math.ceil(top / 10) * 10; d <= top + 100; d += 10) { g.beginPath(); g.moveTo(46, y(d)); g.lineTo(W, y(d)); g.stroke(); g.fillStyle = '#3b4552'; g.textAlign = 'right'; if ((d - top) % 20 === 0) g.fillText(String(d), 42, Math.min(LH - 3, y(d) + 4)); }
  g.strokeStyle = '#6b7683'; for (const x of [46, 156, 278]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, LH); g.stroke(); }
  const head = (x: number, t: string, color: string, row: number) => { g.fillStyle = color; g.textAlign = 'center'; g.fillText(t, x, 14 + row * 17); };
  head(101, 'Gamma ray', '#1b7a3a', 0); head(101, '0 to 150 API', '#1b7a3a', 1); head(217, 'Resistivity', '#b3202c', 0); head(217, '0.2 to 200 ohm m', '#b3202c', 1); head(349, 'Density 1.95–2.95', '#b3202c', 0); head(349, 'Neutron 45 to -15%', '#1f5fd0', 1);
  const curve = (f: (s: E.LogSample) => number, [a, b]: readonly [number, number], color: string, dashed = false) => {
    g.beginPath(); samples.forEach((s, i) => g[i ? 'lineTo' : 'moveTo'](a + 3 + Math.min(1, Math.max(0, f(s))) * (b - a - 6), y(s.depth)));
    g.strokeStyle = color; g.lineWidth = 1.8; g.setLineDash(dashed ? [5, 3] : []); g.stroke(); g.setLineDash([]);
  };
  curve((s) => s.gr / 150, TRACKS.gr, '#1b7a3a'); curve((s) => Math.log10(s.rt / 0.2) / 3, TRACKS.rt, '#b3202c'); curve((s) => s.rhob - 1.95, TRACKS.dn, '#b3202c'); curve((s) => (0.45 - s.nphi) / 0.6, TRACKS.dn, '#1f5fd0', true);
  if (zones) zones.filter((z) => z.rock !== 'shale').forEach((z, i) => { const m = (y(z.top) + y(z.base)) / 2; g.fillStyle = '#17202b'; g.beginPath(); g.arc(60, m, 11, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('ABC'[i], 60, m + 5); });
  if (tool !== undefined) { g.fillStyle = '#ff5a36'; g.beginPath(); g.moveTo(46, y(tool) - 6); g.lineTo(58, y(tool)); g.lineTo(46, y(tool) + 6); g.fill(); }
}
const holdable = (b: HTMLButtonElement, set: (on: boolean) => void) => {
  const off = () => { set(false); b.classList.remove('held'); };
  b.onpointerdown = (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); b.classList.add('held'); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = off;
  b.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }; b.onkeyup = off; b.onblur = off; b.oncontextmenu = (e) => e.preventDefault();
};
const meter = (lo: number, hi: number, a: number, b: number) => {
  const m = el('div', 'meter'), band = el('i', 'band'), pin = el('b'), k = (v: number) => (100 * (Math.min(hi, Math.max(lo, v)) - lo)) / (hi - lo);
  band.style.left = `${k(a)}%`; band.style.width = `${k(b) - k(a)}%`; m.append(band, pin);
  return { m, set: (v: number) => { pin.style.left = `${k(v)}%`; m.classList.toggle('out', v < a || v > b); } };
};
/** Runs a small real-time loop until `tick` returns true. */
const loop = (tick: (dt: number) => boolean) => new Promise<void>((done) => { let last = performance.now(); const f = (now: number) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (tick(dt)) done(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });

export async function logWell(seed: number): Promise<number> {
  const { top, zones } = E.makeZones(seed), rand = E.rng(seed + 9);
  const p = open('Log the well', 'The tool is on bottom. Hold the button to pull it up, and keep the speed in the green band. Too fast and the readings turn to noise.');
  const { c, g } = canvas(420, LH, 'Well log being recorded'), read = el('p', 'read'), gauge = meter(0, 20, 6, 11), pull = button('Hold to pull', 'btn main big');
  p.body.append(c, read, gauge.m, pull);
  let held = false, speed = 0, tool = top + E.LOG_LENGTH, fast = 0;
  const samples: E.LogSample[] = [];
  holdable(pull, (on) => { held = on; });
  await loop((dt) => {
    speed = Math.min(20, Math.max(0, speed + (held ? 7 : -7) * dt));
    // The winch runs 30 times faster than real life.
    const to = Math.max(top, tool - (speed / 60) * dt * 30);
    for (let d = Math.floor(tool * 2) / 2; d > to && d >= top; d -= 0.5) { if (d === samples.at(-1)?.depth) continue; if (speed > 11) fast++; samples.push(E.readLog(zones, d, speed > 11 ? 1 + (speed - 11) * 0.7 : 1, rand)); }
    tool = to; gauge.set(speed); read.textContent = `${speed.toFixed(0)} m/min at ${tool.toFixed(0)} m`; pull.textContent = speed > 11 ? 'Too fast, let go' : 'Hold to pull';
    drawLog(g, top, samples, undefined, false, tool);
    return tool <= top;
  });
  const slip = fast > samples.length * 0.3 ? 1 : 0;
  if (slip) audio.bad(); else audio.good();
  drawLog(g, top, samples, zones); gauge.m.remove(); pull.remove();
  read.textContent = slip ? 'The log is recorded, but noisy. You pulled too fast for long stretches.' : 'A clean log. Three sands are marked A, B and C.';
  await next(p.body, 'Read the log'); p.close();
  const sands = zones.filter((z) => z.rock !== 'shale'), why = {
    oilSand: 'Correct. Clean sand (low gamma ray), high resistivity, and low density with good neutron porosity. That is oil in good rock.',
    waterSand: 'This sand is clean and porous, but its resistivity is very low. The pores hold salt water.',
    tightSand: 'Resistivity is high, but so is density, and the neutron reads very little porosity. The rock is tight, not oil-filled.', shale: '',
  };
  const picture = canvas(420, LH, 'Finished well log with sands A, B and C'); drawLog(picture.g, top, samples, zones);
  const wrong = await ask('Where do we perforate?', 'Choose the sand to shoot holes into.', sands.map((z, i) => ({ label: `Sand ${'ABC'[i]}, ${z.top} to ${z.base} m`, ok: z.rock === 'oilSand', why: why[z.rock] })), picture.c);
  return slip + wrong;
}

export async function chokePanel(seed: number): Promise<number> {
  const w = E.makeTestWell(seed), tried = new Set<number>();
  const p = open('Test the well', 'Flow the well on different chokes and watch the pressure at the bottom. We want the highest rate that keeps the oil above its bubble point, so gas does not come out in the rock.');
  const facts = el('dl', 'facts'); for (const [k, v] of [['Reservoir pressure', `${w.reservoirBar} bar`], ['Bubble point', `${w.bubbleBar} bar`]]) { const r = el('div'); r.append(el('dt', '', k), el('dd', '', v)); facts.append(r); }
  const row = el('div', 'chokes'), table = el('table', 'data'), note = el('p', 'note'), lock = button('Choose this choke', 'btn main'); note.setAttribute('aria-live', 'polite'); lock.disabled = true;
  table.innerHTML = '<thead><tr><th>Choke</th><th>Oil rate</th><th>Bottom-hole pressure</th></tr></thead><tbody></tbody>';
  p.body.append(facts, row, table, note, lock);
  let pick = 0, mistakes = 0;
  E.CHOKES.forEach((k) => {
    const b = button(`${k}/64"`); row.append(b);
    b.onclick = () => {
      audio.tap(); pick = k; lock.disabled = false; row.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      if (!tried.has(k)) { tried.add(k); const t = E.chokeTest(w, k), tr = table.tBodies[0].insertRow(); [`${k}/64"`, `${t.rate.toFixed(0)} m³/day`, `${t.pwf.toFixed(0)} bar`].forEach((s) => (tr.insertCell().textContent = s)); }
    };
  });
  const best = E.bestChoke(w);
  await new Promise<void>((done) => { lock.onclick = () => {
    if (pick === best) { audio.good(); note.className = 'note good'; note.textContent = 'Correct. The highest rate with the bottom of the well still above the bubble point.'; lock.remove(); row.querySelectorAll('button').forEach((x) => (x.disabled = true)); done(); return; }
    mistakes++; audio.bad(); note.className = 'note bad';
    note.textContent = pick > best ? 'Too open. The pressure falls below the bubble point, gas breaks out around the well and blocks the oil.' : 'Safe, but you are leaving oil behind. A larger choke still stays above the bubble point.';
  }; });
  await next(p.body, 'Continue'); p.close();
  return mistakes;
}

export async function killWell(k: E.Kick): Promise<number> {
  const target = E.circulatingPressure(k);
  const p = open('Circulate the kick out', `Hold the drill pipe pressure at ${target} bar while the gas comes up. That is the shut-in drill pipe pressure (${k.sidpp}) plus the slow pump pressure (${k.slowPumpBar}). Closing the choke raises it, opening it lowers it.`);
  const read = el('p', 'read'), gauge = meter(target - 30, target + 30, target - 6, target + 6), row = el('div', 'pair'), openB = button('Hold to open', 'btn big'), closeB = button('Hold to close', 'btn big'), bar = el('div', 'progress'), fill = el('i'), note = el('p', 'note');
  bar.append(fill); row.append(openB, closeB); p.body.append(read, gauge.m, row, bar, note);
  let choke = 0.5, dir = 0, pres = target, t = 0, good = 0, low = 0, high = 0;
  holdable(openB, (on) => { dir = on ? 1 : 0; }); holdable(closeB, (on) => { dir = on ? -1 : 0; });
  await loop((dt) => {
    t += dt; choke = Math.min(1, Math.max(0, choke + dir * 0.3 * dt));
    // Expanding gas pushes the pressure around, and the needle lags behind the choke.
    const drift = 13 * Math.sin(t * 0.55) + 7 * Math.sin(t * 0.23 + 1) - 5.9;
    pres += (target + (0.5 - choke) * 75 + drift - pres) * 1.6 * dt;
    if (Math.abs(pres - target) <= 6) good += dt; else if (pres < target) low += dt; else high += dt;
    gauge.set(pres); fill.style.width = `${Math.min(100, (100 * good) / 16)}%`;
    read.textContent = `Drill pipe pressure ${pres.toFixed(0)} bar, choke ${(choke * 100).toFixed(0)}% open`;
    note.className = 'note' + (Math.abs(pres - target) > 6 ? ' bad' : ''); note.textContent = pres < target - 6 ? 'Too low: more gas is entering the well. Close the choke a little.' : pres > target + 6 ? 'Too high: you could break the rock. Open the choke a little.' : 'Steady. Keep it there.';
    return good >= 16;
  });
  audio.done(); row.remove();
  const mistakes = (low > 6 ? 1 : 0) + (high > 6 ? 1 : 0);
  note.className = `note ${mistakes ? 'bad' : 'good'}`; note.textContent = mistakes ? 'The gas is out, but the pressure was outside the band for too long.' : 'The gas is out and the well stayed in balance the whole way. Now the kill mud can go down.';
  await next(p.body, 'Continue'); p.close();
  return mistakes;
}
