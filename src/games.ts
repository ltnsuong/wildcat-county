/** Small games, one for each real job in finding, drilling and processing. Each resolves with 1 to 3 stars, or 0 if the player leaves. */
import { play } from './chime';
import { rng } from './match';
import { dome } from './pictures';
import { flow, joined, net, turn } from './pipes';
import { STAR } from './portrait';
export type GameId = 'landshots' | 'seashots' | 'logs' | 'model' | 'seamodel' | 'casing' | 'deepcasing' | 'pipes' | 'pipeline' | 'subsea' | 'refinery' | 'cooling';
export interface Api { say(t: string, good?: boolean): void; finish(stars: number, text: string): void; over(): boolean }
const $ = (q: string) => document.querySelector<HTMLElement>(q)!;
export const rate = (n: number, a: number, b: number) => (n <= a ? 3 : n <= b ? 2 : 1);
export const hook = (h: object) => { (window as never as { __mini: unknown }).__mini = h; };

export function stage(title: string, text: string, setup: (body: HTMLElement, api: Api) => void): Promise<number> {
  return new Promise((resolve) => {
    const e = $('#game'); let over = false;
    e.innerHTML = `<header><button type="button" class="x" id="g-exit" aria-label="Leave">×</button><h2>${title}</h2></header><p class="how">${text}</p><div class="stage"></div><p class="gnote" role="status"></p>`; e.hidden = false;
    const close = (n: number) => { over = true; window.onpointermove = window.onpointerup = window.onpointercancel = null; e.hidden = true; e.replaceChildren(); hook({}); resolve(n); };
    e.querySelector<HTMLElement>('#g-exit')!.onclick = () => { play.tap(); close(0); };
    setup(e.querySelector<HTMLElement>('.stage')!, {
      say(t, good = true) { const n = e.querySelector('.gnote')!; n.textContent = t; n.classList.toggle('bad', !good); (good ? play.build : play.no)(); }, over: () => over,
      finish(stars, msg) { over = true; play.win(); setTimeout(() => { const v = document.createElement('div'); v.className = 'veil'; v.innerHTML = `<div class="card"><h2>Well done!</h2><p class="bigstars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? 'on' : ''}">${STAR}</span>`).join('')}</p><p>${msg}</p><button type="button" class="go" id="g-ok">Continue</button></div>`; e.append(v); v.querySelector<HTMLElement>('#g-ok')!.onclick = () => { play.tap(); close(stars); }; }, 900); },
    });
  });
}
export const frames = (api: Api, f: (dt: number) => void) => { let last = performance.now(); const run = (n: number) => { if (api.over()) return; f(Math.min(0.05, (n - last) / 1000)); last = n; requestAnimationFrame(run); }; requestAnimationFrame(run); };
export const hold = (b: HTMLElement, set: (on: boolean) => void) => { b.onpointerdown = (e) => { try { b.setPointerCapture(e.pointerId); } catch { /* synthetic */ } b.classList.add('held'); set(true); }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('held'); set(false); }; b.onkeydown = (e) => { if (e.code === 'Space' && !e.repeat) set(true); }; b.onkeyup = (e) => { if (e.code === 'Space') set(false); }; };
const LAYERS = ['#d9b36c', '#8d9b94', '#e8cf94', '#77858a', '#f0c169', '#5f6b75', '#b58d5a', '#4a5560'];
/** Coloured cross section: a dome with a fault on its right side. */
function section(fill: boolean, sea: boolean) {
  const ys = [78, 98, 118, 138, 160, 186, 206, 232], band = (dy: number) => ys.map((y, i) => `<path d="${dome(y + dy, 40 - i)}L320 340L0 340z" fill="${LAYERS[i]}" stroke="#2b3640" stroke-width="1.2"/>`).join('');
  const oil = (dy: number) => (fill ? `<clipPath id="res${dy}"><path d="${dome(160 + dy, 36)}L320 ${186 + dy}${dome(186 + dy, 35).slice(1).split('L').reverse().join('L').replace(/^/, 'L')}z"/></clipPath><g clip-path="url(#res${dy})" class="oilin"><path d="M92 90h170v52H92z" fill="#ff8d6b"/><path d="M92 ${142}h170v22H92z" fill="#3c2a4a"/></g>` : '');
  return `<rect width="320" height="260" fill="${sea ? '#8fd0ea' : '#cfeaf3'}"/>${sea ? '<path d="M0 30h320v60H0z" fill="#2f8fbd"/>' : ''}<clipPath id="lf"><path d="M0 0h232l16 260H0z"/></clipPath><clipPath id="rt"><path d="M232 0h88v260h-72z"/></clipPath><clipPath id="gr"><path d="M0 ${sea ? 90 : 66}h320v200H0z"/></clipPath><g clip-path="url(#gr)"><path d="M0 60h320v200H0z" fill="#a98455"/><g clip-path="url(#lf)">${band(0)}${oil(0)}</g><g clip-path="url(#rt)">${band(20)}</g></g><path d="M0 ${sea ? 90 : 66}h320" stroke="${sea ? '#d9c08a' : '#6da33f'}" stroke-width="4"/><path d="M${sea ? '238 92l10 168' : '236 68l12 192'}" stroke="#c8301f" stroke-width="3"/>`;
}

function shots(sea: boolean) {
  return stage(sea ? 'Marine seismic survey' : 'Seismic survey', sea ? 'The ship tows air guns and cables. Tap Shoot exactly when it passes over a buoy.' : 'The truck drives along the line. Tap Shoot exactly when it is over a flag.', (body, api) => {
    const N = 8, done = new Set<number>(); let x = -20, miss = 0;
    body.innerHTML = `<svg viewBox="0 0 320 260" class="gsvg"><g>${section(false, sea)}</g>${Array.from({ length: N }, (_, i) => `<g class="dark" data-c="${i}"><rect x="${i * 40}" y="${sea ? 92 : 68}" width="40.5" height="200" fill="#1d2b37"/>${Array.from({ length: 26 }, (_, k) => `<path d="M${i * 40 + ((k * 13) % 34)} ${72 + k * 7.4 + (sea ? 14 : 0)}h${5 + (k % 3) * 4}" stroke="#3f5567" stroke-width="2"/>`).join('')}</g><g data-f="${i}"><path d="M${20 + i * 40} ${sea ? 42 : 62}v-17" stroke="#17202b" stroke-width="2"/><circle cx="${20 + i * 40}" cy="${sea ? 24 : 44}" r="5.5" fill="#ff5a36"/></g>`).join('')}<circle class="ring" r="1" fill="none" stroke="#fff"/><g class="ride">${sea ? '<path d="M-17 22h32l-6 11h-22z" fill="#d23c2e"/><path d="M-10 13h12v9h-12z" fill="#fff"/><path d="M-17 29h-60" stroke="#ffd76a" stroke-width="2" stroke-dasharray="5 4"/>' : '<path d="M-14 48h28v9h-28z" fill="#f7c52b"/><path d="M6 41h9v8H6z" fill="#29404e"/><circle cx="-8" cy="59" r="4"/><circle cx="8" cy="59" r="4"/>'}<path d="M0 ${sea ? 34 : 62}v9" stroke="#ff5a36" stroke-width="2.5"/></g></svg><button type="button" class="go wide" id="shoot">Shoot</button>`;
    const ride = body.querySelector<SVGGElement>('.ride')!, ring = body.querySelector<SVGCircleElement>('.ring')!, near = () => { const i = Math.round((x - 20) / 40); return i >= 0 && i < N && !done.has(i) && Math.abs(x - 20 - i * 40) < 9 ? i : -1; }; let wave = 0, wx = 0;
    frames(api, (dt) => { x += dt * 58; if (x > 345) x = -25; ride.setAttribute('transform', `translate(${x})`); if (wave > 0) { wave += dt * 190; ring.setAttribute('cx', String(wx)); ring.setAttribute('cy', sea ? '40' : '66'); ring.setAttribute('r', String(wave)); ring.setAttribute('stroke-opacity', String(Math.max(0, 1 - wave / 200))); if (wave > 200) wave = 0; } });
    body.querySelector<HTMLElement>('#shoot')!.onpointerdown = () => { if (api.over()) return; const i = near(); wave = 1; wx = x; if (i < 0) { miss++; api.say('Not over a new point. That shot is wasted.', false); return; } done.add(i); play.boom(); body.querySelector(`[data-c="${i}"]`)!.classList.add('clear'); body.querySelector(`[data-f="${i}"]`)!.setAttribute('opacity', '.25'); if (done.size === N) api.finish(rate(miss, 1, 4), 'The echoes show the layers. Look at the dome in the middle, and the fault beside it.'); else api.say(N - done.size === 1 ? 'One point to go.' : `${N - done.size} points to go.`); };
    hook({ kind: 'shots', due: () => near() >= 0 });
  });
}

function logs() {
  return stage('Match the logs', 'Four old wells, four gamma ray logs. Drag the logs up or down until the tall marker spike lines up in all wells.', (body, api) => {
    const S = [['Shale', 34, 0.75], ['Sand A', 24, 0.22], ['Shale', 28, 0.7], ['Marker', 9, 1], ['Shale', 22, 0.68], ['Sand B', 36, 0.15], ['Shale', 24, 0.72], ['Sand C', 20, 0.27], ['Shale', 60, 0.76]] as const, B = [1, 0.85, 0.6, 0.35], A = [1, 1.2, 0.8, 1.1], start = [0, 52, -44, 66], X = [6, 86, 166, 246], Wd = 68;
    const thick = (w: number) => S.map((s, i) => s[1] * (i === 5 ? B[w] : i === 1 ? A[w] : 1)), tops = [0, 1, 2, 3].map((w) => { let y = 62; return thick(w).map((t) => { const q = y; y += t; return q; }); }), ref = tops[0][3], goal = tops.map((t) => ref - t[3]), off = goal.map((g, w) => g + start[w]), ok = [true, false, false, false]; let drags = 0;
    const curve = (w: number) => { const r = rng(w + 5); let d = ''; S.forEach((s, i) => { const t = thick(w)[i], n = Math.max(2, Math.round(t / 4)); for (let k = 0; k < n; k++) d += `${d ? 'L' : 'M'}${(X[w] + 6 + (s[2] + (r() - 0.5) * 0.12) * (Wd - 14)).toFixed(1)} ${(tops[w][i] + ((k + 0.5) * t) / n).toFixed(1)}`; }); return d; };
    body.innerHTML = `<svg viewBox="0 0 320 330" class="gsvg logs"><rect width="320" height="330" rx="10" fill="#eef2f0"/><g class="bands"></g>${X.map((x, w) => `<clipPath id="c${w}"><rect x="${x}" y="24" width="${Wd}" height="300"/></clipPath><rect x="${x}" y="24" width="${Wd}" height="300" fill="#fff" fill-opacity=".8" stroke="#7d8b95"/><text x="${x + Wd / 2}" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#17202b">Well ${w + 1}</text><g clip-path="url(#c${w})"><g class="log" data-w="${w}"><path d="${curve(w)}" fill="none" stroke="${w ? '#17685f' : '#17202b'}" stroke-width="2.4"/></g></g><rect class="grab" data-w="${w}" x="${x - 5}" y="0" width="${Wd + 10}" height="330" fill="transparent"/>`).join('')}<path d="M0 ${ref + 4.5}h320" stroke="#ff5a36" stroke-width="1.6" stroke-dasharray="6 5" pointer-events="none"/></svg>`;
    const svg = body.querySelector('svg')!, move = (w: number) => body.querySelector(`.log[data-w="${w}"]`)!.setAttribute('transform', `translate(0 ${off[w]})`); [0, 1, 2, 3].forEach(move); let grab = -1, y0 = 0, o0 = 0;
    svg.onpointerdown = (e) => { const w = +((e.target as Element).getAttribute('data-w') ?? -1); if (w < 1 || ok[w] || api.over()) return; grab = w; y0 = e.clientY; o0 = off[w]; e.preventDefault(); };
    window.onpointermove = (e) => { if (grab < 0) return; off[grab] = Math.max(-110, Math.min(110, o0 + ((e.clientY - y0) * 330) / svg.getBoundingClientRect().height)); move(grab); };
    window.onpointerup = window.onpointercancel = () => {
      if (grab < 0) return; const w = grab; grab = -1; drags++; if (Math.abs(off[w] - goal[w]) > 7) { api.say('Not yet. Look for the thin, tall spike and put it on the dashed line.', false); return; }
      off[w] = goal[w]; ok[w] = true; move(w); if (ok.some((q) => !q)) { api.say(`Well ${w + 1} fits.`); return; }
      const g = body.querySelector('.bands')!; g.innerHTML = S.map((s, i) => { const c = s[0].startsWith('Sand') ? '#f6cf6b' : s[0] === 'Marker' ? '#ff9b7d' : '#aab6b8', t = X.flatMap((x, k) => [`${x} ${tops[k][i] + off[k]}`, `${x + Wd} ${tops[k][i] + off[k]}`]), b = X.flatMap((x, k) => { const y = tops[k][i] + off[k] + thick(k)[i]; return [`${x} ${y}`, `${x + Wd} ${y}`]; }).reverse(); return `<path d="M${[...t, ...b].join('L')}z" fill="${c}"/>${s[0].startsWith('Sand') ? `<text x="80" y="${tops[0][i] + thick(0)[i] / 2 + 4}" text-anchor="middle" font-size="9" font-weight="800" fill="#17202b">${s[0].slice(-1)}</text>` : ''}`; }).join('');
      svg.classList.add('joined'); api.finish(rate(drags, 5, 9), 'The same sands run through all four wells. Sand B is thick in well 1 and gets thinner towards well 4.');
    };
    hook({ kind: 'logs', next: () => { const w = ok.indexOf(false); return w < 0 ? null : { sel: `.grab[data-w="${w}"]`, dy: ((goal[w] - off[w]) * svg.getBoundingClientRect().height) / 330 }; } });
  });
}

function model(sea: boolean) {
  return stage('Build the geological model', 'Put the pieces of the cross section in place. Tap two pieces to swap them.', (body, api) => {
    const C = 4, R = 3, r = rng(sea ? 12 : 4), at = Array.from({ length: C * R }, (_, i) => i); do { for (let i = at.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [at[i], at[j]] = [at[j], at[i]]; } } while (at.some((p, i) => p === i)); let pick = -1, n = 0;
    body.innerHTML = `<svg width="0" height="0" style="position:absolute"><defs><g id="sect">${section(false, sea)}</g></defs></svg><div class="jig"></div>`; const jig = body.querySelector<HTMLElement>('.jig')!;
    const draw = () => { jig.innerHTML = at.map((p, i) => `<button type="button" class="bit${p === i ? ' ok' : ''}${pick === i ? ' sel' : ''}" data-i="${i}" ${p === i ? 'disabled' : ''} aria-label="Piece ${i + 1}"><svg viewBox="${(p % C) * 80} ${40 + Math.floor(p / C) * 70} 80 70" preserveAspectRatio="none"><use href="#sect"/></svg></button>`).join(''); }; draw();
    jig.onclick = (e) => { const b = (e.target as Element).closest<HTMLElement>('.bit'); if (!b || api.over()) return; const i = +b.dataset.i!; if (pick < 0) { pick = i; play.tap(); } else if (pick === i) pick = -1; else { [at[i], at[pick]] = [at[pick], at[i]]; pick = -1; n++; play.swap(); } draw();
      if (at.every((p, k) => p === k)) { jig.classList.add('whole'); jig.innerHTML = `<svg viewBox="0 40 320 210" preserveAspectRatio="none">${section(true, sea)}</svg>`; api.finish(rate(n, 11, 15), 'The model predicts a trap. If it is right, there is gas on top in orange, oil below in dark purple, then water. Only a well can prove it. The fault closes one side.'); } };
    hook({ kind: 'model', next: () => { const i = at.findIndex((p, k) => p !== k); return i < 0 ? null : [i, at.indexOf(i)]; } });
  });
}

function casing(deep: boolean) {
  return stage(deep ? 'Drill the deep well' : 'Drill the well', 'Hold Drill and let go in the green zone. Then choose the casing: big pipes first, smaller ones inside them.', (body, api) => {
    const P = [['30 in', 150, 26, 60], ['20 in', 116, 62, 450], ['13 3/8 in', 84, 120, 1300], ['9 5/8 in', 54, 196, 2400], ['7 in', 30, 268, 3300]] as const, set = deep ? P : P.slice(1), T0 = 40; let k = 0, d = 0, on = false, choose = false, bad = 0; const r = rng(deep ? 3 : 8), tray = set.map((_, i) => i).map((i) => ({ i, q: r() })).sort((a, b) => a.q - b.q).map((x) => x.i), metres = () => { const a = k ? set[k - 1] : null, y0 = a?.[2] ?? 0, m0 = a?.[3] ?? 0; return Math.round((m0 + ((d - y0) / (set[k][2] - y0)) * (set[k][3] - m0)) / 10) * 10; };
    body.innerHTML = `<svg viewBox="0 0 320 330" class="gsvg"><rect width="320" height="${T0}" fill="#cfeaf3"/>${LAYERS.map((c, i) => `<rect y="${T0 + i * 37}" width="320" height="38" fill="${c}"/>`).join('')}<g class="hole"></g><g class="pipes"></g><g class="bit3"><path d="M-3 -400h6v394h-6z" fill="#51596a"/><path d="M-11 -8h22l-5 12H-6z" fill="#17202b"/></g><path d="M130 ${T0}l20-34h20l20 34M140 ${T0 - 16}h40" fill="none" stroke="#d23c2e" stroke-width="4"/><g class="zone"><rect x="4" width="312" height="16" fill="#38c46b" fill-opacity=".45" stroke="#0f7a38"/><text x="10" font-size="12" font-weight="700" fill="#0c3d1e"></text></g></svg><p class="depth"></p><div class="tray"></div><button type="button" class="go wide" id="drill">Drill</button>`;
    const q = (s: string) => body.querySelector<SVGElement>(s)!, bore = (i: number) => set[i][1] + 14, tr = body.querySelector<HTMLElement>('.tray')!, btn = body.querySelector<HTMLButtonElement>('#drill')!;
    const draw = () => {
      q('.hole').innerHTML = set.slice(0, k + 1).map((_, i) => { const a = i ? set[i - 1][2] : 0, b = i < k || choose ? set[i][2] : Math.max(a, d); return `<rect x="${160 - bore(i) / 2}" y="${T0 + a}" width="${bore(i)}" height="${Math.max(0, b - a)}" fill="#3a3128"/>`; }).join('');
      q('.bit3').setAttribute('transform', `translate(160 ${T0 + d})`); q('.zone').setAttribute('transform', `translate(0 ${T0 + set[Math.min(k, set.length - 1)][2] - 8})`); q('.zone text').setAttribute('y', '12.5'); q('.zone text').textContent = 'Stop here'; q('.zone').style.display = choose || k >= set.length ? 'none' : ''; q('.bit3').style.display = choose ? 'none' : '';
      body.querySelector('.depth')!.textContent = `${k < set.length ? metres().toLocaleString('en-US') : set.at(-1)![3].toLocaleString('en-US')} m`; btn.hidden = choose; tr.hidden = !choose;
    };
    const trays = () => { tr.innerHTML = tray.filter((i) => i >= k).map((i) => `<button type="button" class="pipe" data-i="${i}"><i style="width:${set[i][1] / 2.2}px"></i>${set[i][0]}</button>`).join('') + (k ? `<button type="button" class="pipe" data-i="-1"><i style="width:${set[k - 1][1] / 2.2}px"></i>${set[k - 1][0]}</button>` : ''); };
    const release = () => { if (!on) return; on = false; if (d < set[k][2] - 8) return; if (d > set[k][2] + 8) { bad++; api.say('Too deep! Open hole can fall in or leak. Pulling back to the casing point.', false); } else api.say('Good depth. Which casing goes in now?'); d = set[k][2]; choose = true; trays(); draw(); };
    tr.onclick = (e) => { const b = (e.target as Element).closest<HTMLElement>('.pipe'); if (!b || !choose || api.over()) return; const i = +b.dataset.i!; if (i !== k) { bad++; api.say(i < 0 ? 'That does not fit through the pipe we just cemented.' : 'Too small already. No room would be left for the next pipes.', false); return; }
      const [n, w, y] = set[k]; q('.pipes').insertAdjacentHTML('beforeend', `<g class="run"><rect x="${160 - w / 2 - 6}" y="${T0}" width="${w + 12}" height="${y}" fill="#a9a59c"/><rect x="${160 - w / 2}" y="${T0}" width="${w}" height="${y}" fill="#3a3128" stroke="#eef3f6" stroke-width="4"/></g>`); choose = false; k++;
      if (k === set.length) { draw(); btn.hidden = true; api.finish(rate(bad, 0, 2), 'Every casing is cemented. It holds the hole open, keeps fresh water safe and controls the pressure.'); return; } api.say(`${n} casing is in and cemented. Drill on through it.`); draw(); };
    hold(btn, (v) => { if (v) on = !choose && !api.over(); else release(); }); draw(); frames(api, (dt) => { if (!on) return; d += dt * 42; if (d > set[k][2] + 26) release(); else draw(); });
    hook({ kind: 'casing', state: () => (choose ? { pick: k } : { drill: d >= set[k]?.[2] - 6 }) });
  });
}

export function pipes(kind: 'pipes' | 'pipeline' | 'subsea', seed?: number) {
  const [title, a, b, c] = { pipes: ['Connect the separator', 'Wells', 'Oil tanks', 'Gas line'], pipeline: ['Connect the pipeline', 'Gas plant', 'Power station', 'Town'], subsea: ['Connect the subsea pipeline', 'Platform', 'LNG plant', 'Control valve'] }[kind];
  return stage(title, `Tap a pipe to turn it. Lead the flow from ${a.toLowerCase()} to both ends on the right.`, (body, api) => {
    const n = net(seed ?? { pipes: 21, pipeline: 34, subsea: 57 }[kind]), spin = n.now.map(() => 0), start = [...n.now]; let taps = 0;
    body.innerHTML = `<div class="pnet"><b class="in" style="--r:${Math.floor(n.from / 5)}">${a}</b><div class="pgrid">${start.map((m, i) => `<button type="button" class="ptile" data-i="${i}" aria-label="Pipe ${i + 1}"><svg viewBox="0 0 100 100">${[1, 2, 4, 8].map((s) => (m & s ? `<path d="M50 50${{ 1: 'V-2', 2: 'H102', 4: 'V102', 8: 'H-2' }[s]}"/>` : '')).join('')}<circle cx="50" cy="50" r="13"/></svg></button>`).join('')}</div><b class="out top">${b}</b><b class="out low">${c}</b></div>`;
    const draw = () => { const f = flow(n); body.querySelectorAll<HTMLElement>('.ptile').forEach((e, i) => { e.classList.toggle('wet', f.has(i)); (e.firstElementChild as SVGElement).style.transform = `rotate(${spin[i] * 90}deg)`; }); }; draw();
    body.querySelector<HTMLElement>('.pgrid')!.onclick = (e) => { const t = (e.target as Element).closest<HTMLElement>('.ptile'); if (!t || api.over()) return; const i = +t.dataset.i!; n.now[i] = turn(n.now[i]); spin[i]++; taps++; play.tap(); draw(); if (joined(n)) api.finish(rate(taps, n.least + 8, n.least + 24), { pipes: 'Everything flows to the right place, and nothing is left open.', pipeline: 'The gas can travel all the way to the town.', subsea: 'The pipeline lies on the sea bed, from the platform to the shore.' }[kind]); };
    hook({ kind: 'pipes', next: () => n.want.findIndex((m, i) => m && m !== n.now[i]) });
  });
}

function refinery() {
  return stage('Run the refinery', 'Hot crude oil enters at the bottom. Light products rise to the cool top. Tap the tray where each product collects.', (body, api) => {
    const Tr = [['Below 30 °C', 0], ['30 to 150 °C', 1], ['150 to 250 °C', 2], ['250 to 350 °C', 3], ['Above 350 °C', 4]] as const, Q = [['Jet fuel for planes', 200, 2], ['Petrol for cars', 100, 1], ['Bitumen for roads', 500, 4], ['Cooking gas', -20, 0], ['Diesel for trucks', 300, 3], ['Lamp oil', 220, 2], ['Raw material for plastic', 80, 1]] as const; let k = 0, bad = 0;
    body.innerHTML = `<div class="tower">${Tr.map(([t, i]) => `<button type="button" class="ttray" data-i="${i}" style="--k:${i}"><b>${t}</b><span></span></button>`).join('')}</div><div class="drop"></div>`;
    const draw = () => { const [n, t] = Q[k]; body.querySelector('.drop')!.innerHTML = `<b>${n}</b><span>boils at about ${t} °C</span>`; }; draw();
    body.querySelector<HTMLElement>('.tower')!.onclick = (e) => { const b = (e.target as Element).closest<HTMLElement>('.ttray'); if (!b || api.over()) return; const [n, t, i] = Q[k]; if (+b.dataset.i! !== i) { bad++; api.say(+b.dataset.i! < i ? `Too cool up there. At ${t} °C it is already liquid further down.` : 'Too hot there. It is still vapour and keeps rising.', false); return; } b.querySelector('span')!.append(`${b.querySelector('span')!.textContent ? ', ' : ''}${n.split(' for ')[0]}`); k++; if (k === Q.length) { body.querySelector('.drop')!.innerHTML = '<b>All products sorted</b>'; api.finish(rate(bad, 1, 3), 'One barrel of crude oil becomes many products, sorted by the temperature at which they boil.'); } else { api.say(`${n} collected.`); draw(); } };
    hook({ kind: 'refinery', next: () => Q[k]?.[2] });
  });
}

function cooling() {
  return stage('Make LNG', 'Hold Cool to lower the temperature, let go to warm up. Keep the pointer inside the green zone all the way to −162 °C.', (body, api) => {
    let v = 20, goal = 20, on = false, out = 0, still = 0; const pos = (t: number) => ((20 - t) / 200) * 100;
    body.innerHTML = `<p class="chill">20 °C</p><div class="cold"><i class="cband"></i><b></b><span style="left:4%">20 °C</span><span style="left:91%">−162 °C</span></div><p class="phase">Natural gas</p><button type="button" class="go wide" id="cool">Cool</button>`;
    const q = (s: string) => body.querySelector<HTMLElement>(s)!; hold(q('#cool'), (x) => { on = x; });
    frames(api, (dt) => { v = Math.max(-176, Math.min(26, v + (on ? -30 : 13) * dt)); const inside = Math.abs(v - goal) < 14; if (inside) { goal = Math.max(-162, goal - 13 * dt); if (goal === -162) still += dt; } else out += dt; q('.chill').textContent = `${Math.round(v)} °C`.replace('-', '−'); q('.cband').style.left = `${pos(goal) - 7}%`; q('.cold b').style.left = `${pos(v)}%`; q('.cold').classList.toggle('out', !inside); q('.phase').textContent = goal > -100 ? 'Natural gas' : goal > -160 ? 'Very cold gas, drops are forming' : 'Liquid! 600 times smaller'; if (still > 1) api.finish(rate(out, 2, 7), 'At −162 °C gas turns liquid and shrinks about 600 times. Now it fits into a ship.'); });
    hook({ kind: 'cooling', want: () => v > goal });
  });
}
export const GAMES: Record<GameId, () => Promise<number>> = { landshots: () => shots(false), seashots: () => shots(true), logs, model: () => model(false), seamodel: () => model(true), casing: () => casing(false), deepcasing: () => casing(true), pipes: () => pipes('pipes'), pipeline: () => pipes('pipeline'), subsea: () => pipes('subsea'), refinery, cooling };
