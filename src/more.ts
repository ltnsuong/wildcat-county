/** Games without a last level. Each takes a level and a seed, and gives 1 to 3 stars, or 0 if the player leaves. */
import { play } from './chime';
import { frames, GAMES, hold, hook, pipes, rate, stage } from './games';
import { rng } from './match';
import * as P from './puzzles';

const LIQ = ['#30343f', '#2f8fe0', '#f0a01e', '#7fd1ae', '#c8513a', '#a57be0', '#f4e06a', '#b9c3cc'], LIQN = ['oil', 'water', 'condensate', 'glycol', 'mud', 'solvent', 'diesel', 'brine'];
function sort(level: number, seed: number) {
  return stage('Sort the liquids', 'Tap a tube, then the tube to pour into. Only the same liquid can go on top. Each tube must end with one liquid.', (body, api) => {
    const first = P.tubes(level, seed), best = P.solve(first)!.length; let t = first, pick = -1, n = 0, undo: P.Tubes[] = [];
    body.innerHTML = '<div class="tubes"></div><div class="tray"><button type="button" class="go plain" id="t-undo">Undo</button><button type="button" class="go plain" id="t-new">Start again</button></div>';
    const box = body.querySelector<HTMLElement>('.tubes')!; box.style.setProperty('--n', String(Math.ceil(t.length / (t.length > 6 ? 2 : 1))));
    const draw = () => { box.innerHTML = t.map((x, i) => `<button type="button" class="tube${i === pick ? ' up' : ''}" data-i="${i}" aria-label="Tube ${i + 1}: ${x.map((c) => LIQN[c]).reverse().join(', ') || 'empty'}">${x.map((c) => `<i style="background:${LIQ[c]}"></i>`).join('')}</button>`).join(''); body.querySelector<HTMLButtonElement>('#t-undo')!.disabled = !undo.length; }; draw();
    box.onclick = (e) => { const b = (e.target as Element).closest<HTMLElement>('.tube'); if (!b || api.over()) return; const i = +b.dataset.i!; if (pick < 0) { if (t[i].length) { pick = i; play.tap(); } } else if (i === pick) pick = -1; else if (P.pourable(t, pick, i)) { undo.push(t); t = P.pour(t, pick, i); pick = -1; n++; play.pop(1); } else { pick = t[i].length ? i : -1; play.swap(); } draw(); if (P.sorted(t)) api.finish(rate(n, best + 3, best + 10), 'Oil, water and other liquids are apart again. In a real separator, gravity does this work.'); };
    body.querySelector<HTMLElement>('#t-undo')!.onclick = () => { if (undo.length && !api.over()) { t = undo.pop()!; pick = -1; play.tap(); draw(); } }; body.querySelector<HTMLElement>('#t-new')!.onclick = () => { if (!api.over()) { t = first; undo = []; pick = -1; play.tap(); draw(); } };
let plan: [number, number][] = [], from: P.Tubes | null = null; hook({ kind: 'tap', next: () => { if (api.over()) return null; if (from !== t && !(plan.length && from && JSON.stringify(P.pour(from, ...plan[0])) === JSON.stringify(t))) plan = P.solve(t) ?? []; else if (from !== t) plan.shift(); from = t; if (!plan.length) return '#t-new'; return `.tube[data-i="${plan[0][pick < 0 ? 0 : 1]}"]`; } });
  });
}

const CARGO = ['#d23c2e', '#1f7fc4', '#f0a01e', '#2f8f6b', '#8a5cf0', '#e0567a', '#17a0a8', '#8d5a4a', '#5b6b7d', '#b0aa2a'];
function pack(level: number, seed: number) {
  return stage('Load the supply ship', 'Drag every container onto the deck. All of them fit, without any gap.', (body, api) => {
    const d = P.deck(level, seed), at: ([number, number] | null)[] = d.pieces.map(() => null), r = rng(seed); let puts = 0, grab = -1, ox = 0, oy = 0;
    // The waiting area is as wide as the deck and a little deeper
    const spots = d.pieces.map((_, i) => i).sort(() => r() - 0.5); body.innerHTML = `<div class="hold" style="--w:${d.w};--h:${d.h}"><div class="deck">${'<i></i>'.repeat(d.w * d.h)}</div><div class="yard"></div></div>`;
    const box = body.querySelector<HTMLElement>('.hold')!, unit = () => box.querySelector('.deck i')!.getBoundingClientRect().width, els = d.pieces.map((p, i) => { const w = Math.max(...p.cells.map((c) => c[0])) + 1, h = Math.max(...p.cells.map((c) => c[1])) + 1, e = document.createElement('div'); e.className = 'cargo'; e.dataset.i = String(i); e.style.cssText = `--pw:${w};--ph:${h}`; e.innerHTML = p.cells.map(([x, y]) => `<i style="left:calc(${x}*var(--u));top:calc(${y}*var(--u));background:${CARGO[i % CARGO.length]}"></i>`).join(''); box.append(e); return { e, w, h }; });
    const place = () => { const u = unit(), deckBox = box.querySelector('.deck i')!.getBoundingClientRect(), base = box.getBoundingClientRect(), yard = box.querySelector('.yard')!.getBoundingClientRect(); box.style.setProperty('--u', `${u}px`);
      // The waiting containers are drawn as large as the yard allows
      const lay = (small: number) => { let x = 4, y = 4, row = 0; const out: [number, number, number][] = []; for (const i of spots) { const { w, h } = els[i]; if (x > 4 && x + w * u * small > yard.width) { x = 4; y += row + 8; row = 0; } out.push([i, x, y]); x += w * u * small + 10; row = Math.max(row, h * u * small); } return { out, h: y + row }; };
      let small = 0.6; while (small > 0.24 && lay(small).h > yard.height - 4) small -= 0.03;
      for (const [i, x, y] of lay(small).out) { if (i === grab) continue; const { e } = els[i], a = at[i]; if (a) { e.style.transform = `translate(${deckBox.x - base.x + a[0] * u}px,${deckBox.y - base.y + a[1] * u}px)`; e.classList.remove('wait'); } else { e.style.transform = `translate(${yard.x - base.x + x}px,${yard.y - base.y + y}px) scale(${small})`; e.classList.add('wait'); } } };
    const taken = (skip: number) => { const s = new Set<string>(); d.pieces.forEach((p, i) => { const a = at[i]; if (a && i !== skip) p.cells.forEach(([x, y]) => s.add(`${x + a[0]},${y + a[1]}`)); }); return s; };
    const show = () => requestAnimationFrame(place); show(); setTimeout(show, 60); const seen = new ResizeObserver(() => (api.over() ? seen.disconnect() : show())); seen.observe(box);
    box.onpointerdown = (e) => { const c = (e.target as Element).closest<HTMLElement>('.cargo'); if (!c || api.over()) return; grab = +c.dataset.i!; const b = c.getBoundingClientRect(), k = b.width / (els[grab].w * unit()); ox = (e.clientX - b.x) / k; oy = (e.clientY - b.y) / k; at[grab] = null; c.classList.add('drag'); c.classList.remove('wait'); move(e); play.tap(); e.preventDefault(); };
    const move = (e: PointerEvent) => { if (grab < 0) return; const b = box.getBoundingClientRect(); els[grab].e.style.transform = `translate(${e.clientX - b.x - ox}px,${e.clientY - b.y - oy}px)`; }; window.onpointermove = move;
    window.onpointerup = window.onpointercancel = (e) => { if (grab < 0) return; const i = grab, u = unit(), k = box.querySelector('.deck i')!.getBoundingClientRect(), x = Math.round((e.clientX - ox - k.x) / u), y = Math.round((e.clientY - oy - k.y) / u), t = taken(i), ok = d.pieces[i].cells.every(([a, b]) => a + x >= 0 && a + x < d.w && b + y >= 0 && b + y < d.h && !t.has(`${a + x},${b + y}`)); els[i].e.classList.remove('drag'); grab = -1; if (ok) { at[i] = [x, y]; puts++; play.pop(1); } else if (y < d.h && y > -2) play.swap(); place(); if (at.every(Boolean)) api.finish(rate(puts, d.pieces.length + 3, d.pieces.length + 12), 'The deck is full and balanced. A supply ship brings pipes, food, water and mud to a platform.'); };
    hook({ kind: 'drag', next: () => { if (api.over()) return null; const wrong = d.pieces.findIndex((p, i) => at[i] && (at[i]![0] !== p.home[0] || at[i]![1] !== p.home[1])), i = wrong >= 0 ? wrong : at.findIndex((a) => !a); if (i < 0) return null; const u = unit(), k = box.querySelector('.deck i')!.getBoundingClientRect(), c = els[i].e.firstElementChild!.getBoundingClientRect(), [a, b] = d.pieces[i].cells[0], [hx, hy] = d.pieces[i].home; return { x: c.x + c.width / 2, y: c.y + c.height / 2, X: k.x + (hx + a + 0.5) * u, Y: k.y + (hy + b + 0.5) * u }; } });
  });
}

function steer(level: number, seed: number) {
  return stage('Steer the well', 'The bit moves forward by itself. Hold Up to climb, let go to sink. Stay inside the golden oil layer.', (body, api) => {
    const r = rng(seed), hard = Math.min(1, level / 25), half = 25 - 11 * hard, len = 1500 + 500 * hard, waves = Array.from({ length: 3 }, (_, i) => ({ a: (30 - i * 9) * (0.6 + 0.6 * hard) * (0.7 + r() * 0.6), k: 0.006 * (i + 1) * (0.8 + r() * 0.5), s: r() * 6 })), mid = (x: number) => 100 + waves.reduce((a, w) => a + w.a * (Math.sin(x * w.k + w.s) - Math.sin(w.s)) * Math.min(1, x / 200), 0);
    let x = 0, y = 100, v = 0, on = false, out = 0; const trail: [number, number][] = [];
    const edge = (o: number) => Array.from({ length: Math.ceil(len / 16) + 24 }, (_, i) => `${(i - 6) * 16} ${(mid(Math.max(0, (i - 6) * 16)) + o).toFixed(1)}`);
    const lane = (a: number, b: number, c: string) => `<path d="M${edge(a).join('L')}L${edge(b).reverse().join('L')}z" fill="${c}"/>`;
    body.innerHTML = `<svg class="gsvg steer" viewBox="0 0 320 200" aria-hidden="true"><rect width="320" height="200" fill="#8d8478"/><g class="roll">${lane(-400, -half - 22, '#77706a')}${lane(-half - 22, -half, '#5f6b75')}${lane(-half, half, '#f0c169')}${lane(half, half + 22, '#6f8fa5')}<path class="hole" fill="none" stroke="#2b2622" stroke-width="7" stroke-linejoin="round"/></g><g class="bit3"><path d="M-9-6h10l9 6-9 6H-9z" fill="#d23c2e" stroke="#fff" stroke-width="1.500"/></g></svg><div class="bar tall"><i></i><span>0%</span></div><button type="button" class="go wide" id="steer">Up</button>`;
    const q = (s: string) => body.querySelector<HTMLElement>(s)!; hold(q('#steer'), (o) => { on = o; });
    frames(api, (dt) => { v += ((on ? -78 : 78) - v) * Math.min(1, dt * 4.5); y = Math.max(8, Math.min(192, y + v * dt)); x += (95 + 45 * hard) * dt; const inside = Math.abs(y - mid(x)) < half; if (!inside) out += dt; if (!trail.length || x - trail.at(-1)![0] > 5) trail.push([x, y]);
      q('.roll').setAttribute('transform', `translate(${100 - x} 0)`); q('.hole').setAttribute('d', `M${[[-200, 100], ...trail.slice(-60), [x, y]].slice(trail.length > 60 ? 1 : 0).map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}`); q('.bit3').setAttribute('transform', `translate(100 ${y.toFixed(1)}) rotate(${(v * 0.35).toFixed(1)})`); q('.steer').classList.toggle('off', !inside);
      const f = Math.min(1, x / len); q('.bar i').style.width = `${f * 100}%`; q('.bar span').textContent = `${Math.round(f * 100)}%`; if (x >= len) api.finish(rate(out, 1.5, 4.5), 'A horizontal well touches much more of a thin layer than a straight one. Engineers steer with sensors behind the bit.'); });
    hook({ kind: 'hold', sel: '#steer', want: () => y + v * 0.16 > mid(x + 16) });
  });
}

function mud(level: number, seed: number) {
  return stage('Mud weight', 'The mud must be heavy enough to hold back the rocks, but not so heavy that it cracks them. Tap Set while the needle is in the green window.', (body, api) => {
    const r = rng(seed), N = 6, hard = Math.min(1, level / 25); let k = 0, bad = 0, a = r() * 6, lo = 0, hi = 0; const wide = () => 0.24 - 0.12 * hard - k * 0.012;
    const next = () => { const c = 0.3 + r() * 0.45; lo = c - wide() / 2; hi = c + wide() / 2; };
    body.innerHTML = `<p class="depth"></p><div class="gauge"><i class="gok"></i><b></b></div><div class="gnames"><span>Too light: the well can flow</span><span>Too heavy: the rock cracks</span></div><button type="button" class="go wide" id="set">Set</button>`; const q = (s: string) => body.querySelector<HTMLElement>(s)!, pos = () => 0.5 + 0.48 * Math.sin(a);
    const draw = () => { q('.depth').textContent = `${(1200 + k * 500).toLocaleString('en-US')} m`; q('.gok').style.left = `${lo * 100}%`; q('.gok').style.width = `${(hi - lo) * 100}%`; }; next(); draw();
    q('#set').onpointerdown = () => { if (api.over()) return; const p = pos(); if (p >= lo && p <= hi) { k++; if (k === N) { api.finish(rate(bad, 1, 3), 'The safe window between flow and cracks gets narrow with depth. That is why casing is needed.'); return; } api.say('Good weight. Drill on.'); next(); draw(); } else { bad++; api.say(p < lo ? 'Too light. Gas is coming in.' : 'Too heavy. The rock cracks and mud is lost.', false); } }; q('#set').onkeydown = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); q('#set').onpointerdown!(new PointerEvent('pointerdown')); } };
    frames(api, (dt) => { a += dt * (1.5 + 1.2 * hard + k * 0.12); q('.gauge b').style.left = `${pos() * 100}%`; }); hook({ kind: 'beat', sel: '#set', due: () => pos() > lo + 0.02 && pos() < hi - 0.02 });
  });
}

/** Ten rocks, drawn as small thin sections. */
const ROCKS: [string, string][] = (() => { const r = rng(5), many = (n: number, f: (x: number, y: number) => string) => Array.from({ length: n }, () => f(r() * 100, r() * 100)).join(''); return [
  ['Sandstone', `<path d="M0 0h100v100H0z" fill="#e2b96c"/>${many(90, (x, y) => `<circle cx="${x | 0}" cy="${y | 0}" r="4" fill="#c99646" stroke="#f3dca4"/>`)}`], ['Shale', `<path d="M0 0h100v100H0z" fill="#59636b"/>${Array.from({ length: 16 }, (_, i) => `<path d="M0 ${i * 6.5}q25 4 50 0t50 0" stroke="${i % 2 ? '#3d464d' : '#7b868e'}" stroke-width="2" fill="none"/>`).join('')}`],
  ['Limestone', `<path d="M0 0h100v100H0z" fill="#dfe0d2"/>${many(12, (x, y) => `<path d="M${x | 0} ${y | 0}q9-12 16 0q-8 9-16 0" fill="none" stroke="#9b9c86" stroke-width="2.500"/>`)}<path d="M0 33h100M0 66h100M30 0v33M70 33v33M40 66v34" stroke="#b9baa5" stroke-width="2"/>`], ['Granite', `<path d="M0 0h100v100H0z" fill="#d9b3a4"/>${many(46, (x, y) => `<path d="M${x | 0} ${y | 0}l9 3-2 8-9-3z" fill="${['#3b3b40', '#f1ece6', '#b5776a'][Math.floor(r() * 3)]}"/>`)}`],
  ['Salt', `<path d="M0 0h100v100H0z" fill="#eef5fa"/>${many(14, (x, y) => `<path d="M${x | 0} ${y | 0}h16v16h-16z" fill="#d3e6f2" stroke="#9dbfd4" stroke-width="2"/>`)}`], ['Coal', `<path d="M0 0h100v100H0z" fill="#1d1e22"/>${many(16, (x, y) => `<path d="M${x | 0} ${y | 0}l20-5-3 8z" fill="#53565f"/>`)}`],
  ['Conglomerate', `<path d="M0 0h100v100H0z" fill="#b08a62"/>${many(17, (x, y) => `<ellipse cx="${x | 0}" cy="${y | 0}" rx="${8 + r() * 8}" ry="${6 + r() * 6}" fill="${['#e9dcc4', '#8a6a4a', '#c6694a', '#7f8a8e'][Math.floor(r() * 4)]}" stroke="#6d5238"/>`)}`], ['Basalt', `<path d="M0 0h100v100H0z" fill="#3a3f45"/><path d="M0 30l20-12 20 12v28L20 70 0 58zM40 30l20-12 20 12v28L60 70 40 58zM20 70l20-12 20 12v30H20zM60 70l20-12 20 12v30H60zM80 30l20-12v40L80 58z" fill="#4c535b" stroke="#23272c" stroke-width="3"/>`],
  ['Chalk', `<path d="M0 0h100v100H0z" fill="#fbfaf3"/>${many(60, (x, y) => `<circle cx="${x | 0}" cy="${y | 0}" r="1.500" fill="#d9d6c4"/>`)}<path d="M0 62q50-10 100 0" stroke="#5b5b58" stroke-width="6" stroke-dasharray="14 9" fill="none"/>`], ['Gneiss', `<path d="M0 0h100v100H0z" fill="#c9c4bd"/>${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${i * 14}q20 16 45 4t55 6" stroke="${i % 2 ? '#4d4a4a' : '#e9a99a'}" stroke-width="6" fill="none"/>`).join('')}`],
]; })();
function rocks(level: number, seed: number) {
  return stage('Know your rocks', 'Turn over two cards. Match each rock with its name.', (body, api) => {
    const r = rng(seed), n = Math.min(10, 4 + Math.floor(level / 2)), mix = <X,>(a: X[]) => a.map((v) => ({ v, k: r() })).sort((x, y) => x.k - y.k).map((x) => x.v), set = mix(ROCKS.map((_, i) => i)).slice(0, n), cards = mix(set.flatMap((i) => [{ i, pic: true }, { i, pic: false }])), up: number[] = [], done = new Set<number>(), known = new Map<string, number>(); let miss = 0, busy = false;
    body.innerHTML = `<div class="cards" style="--c:${n > 8 ? 5 : 4}">${cards.map((c, i) => `<button type="button" class="rock" data-i="${i}" aria-label="Card ${i + 1}"><span>${c.pic ? `<svg viewBox="0 0 100 100">${ROCKS[c.i][1]}</svg>` : `<b>${ROCKS[c.i][0]}</b>`}</span></button>`).join('')}</div>`; const els = [...body.querySelectorAll<HTMLElement>('.rock')];
    body.querySelector<HTMLElement>('.cards')!.onclick = (e) => { const b = (e.target as Element).closest<HTMLElement>('.rock'); if (!b || busy || api.over()) return; const i = +b.dataset.i!; if (done.has(i) || up.includes(i)) return; play.swap(); b.classList.add('open'); const seen = known.has(String(i)); known.set(String(i), cards[i].i); up.push(i); if (up.length < 2) return; const [a, c] = up; up.length = 0;
      if (cards[a].i === cards[c].i) { done.add(a).add(c); els[a].classList.add('ok'); els[c].classList.add('ok'); api.say(`${ROCKS[cards[a].i][0]}. Correct!`); if (done.size === cards.length) api.finish(rate(miss, Math.ceil(n * 0.6), n * 1.5), 'Geologists name a rock by its grains, minerals and layers, often with a hand lens at the well.'); }
      else { if (seen) miss++; miss += 0.5; busy = true; setTimeout(() => { els[a].classList.remove('open'); els[c].classList.remove('open'); busy = false; }, 900); } };
    hook({ kind: 'tap', next: () => { if (busy || api.over()) return null; const free = cards.map((_, i) => i).filter((i) => !done.has(i) && !up.includes(i)); const mate = up.length ? free.find((i) => cards[i].i === cards[up[0]].i) : free[0]; return mate === undefined ? null : `.rock[data-i="${mate}"]`; } });
  });
}

function fill(level: number, seed: number) {
  return stage('Fill the tankers', 'Hold Fill and let go when the level is inside the green band. Do not overfill.', (body, api) => {
    const r = rng(seed), hard = Math.min(1, level / 25), N = 5 + Math.min(3, Math.floor(level / 5)), h = 0.13 - 0.07 * hard, goal = Array.from({ length: N }, () => 0.5 + r() * 0.36), v = Array(N).fill(0); let k = 0, on = false, bad = 0, speed = 0;
    body.innerHTML = `<div class="tankers">${goal.map((g) => `<div class="tanker"><i class="lvl"></i><i class="band" style="bottom:${g * 100}%;height:${h * 100}%"></i></div>`).join('')}</div><button type="button" class="go wide" id="fill">Fill</button>`; const els = [...body.querySelectorAll<HTMLElement>('.tanker')], mark = () => els.forEach((e, i) => { e.classList.toggle('cur', i === k); e.classList.toggle('ok', i < k); }); mark();
    const check = () => { if (k >= N || api.over() || v[k] < goal[k]) return; k++; mark(); if (k === N) api.finish(rate(bad, 0, 2), 'Tanks are never filled to the top. Liquid needs room to expand when it gets warm.'); else api.say('Good. Next one.'); };
    hold(body.querySelector<HTMLElement>('#fill')!, (o) => { on = o; if (!o) { speed = 0; check(); } });
    frames(api, (dt) => { if (!on || k >= N) return; speed = Math.min(0.42 + 0.34 * hard, speed + dt * 0.7); v[k] += speed * dt; if (v[k] > goal[k] + h) { bad++; v[k] = 0; on = false; speed = 0; api.say('Overfilled! The alarm stops the pump. Try this one again.', false); } els[k].querySelector<HTMLElement>('.lvl')!.style.height = `${Math.min(1, v[k]) * 100}%`; });
    hook({ kind: 'hold', sel: '#fill', want: () => k < N && v[k] < goal[k] + h * 0.25 });
  });
}

const DROP = '<svg viewBox="0 0 100 100"><path d="M50 8c22 28 32 42 32 56a32 32 0 0 1-64 0c0-14 10-28 32-56z" fill="#ff5a36"/><path d="M50 40c9 12 14 19 14 26a14 14 0 0 1-28 0c0-7 5-14 14-26z" fill="#ffd76a"/></svg>', WHEEL = '<svg viewBox="0 0 100 100"><path d="M0 38h100v24H0z" fill="#8d9aa6"/><circle cx="50" cy="50" r="27" fill="none" stroke="#d23c2e" stroke-width="10"/><path d="M50 23v54M23 50h54" stroke="#d23c2e" stroke-width="8"/><circle cx="50" cy="50" r="8" fill="#ffd76a"/></svg>';
function leaks(level: number, seed: number) {
  return stage('Close the leaks', 'Tap every leaking valve before the time runs out. Leave the good ones alone.', (body, api) => {
    const r = rng(seed), hard = Math.min(1, level / 25), N = 14 + Math.min(16, level), life = 2.3 - 1.1 * hard, on = new Map<number, number>(); let born = 0, shut = 0, miss = 0, wait = 0.6;
    body.innerHTML = `<div class="valves">${Array.from({ length: 12 }, (_, i) => `<button type="button" class="valve" data-i="${i}" aria-label="Valve ${i + 1}">${WHEEL}<span>${DROP}</span></button>`).join('')}</div><p class="depth"></p>`; const els = [...body.querySelectorAll<HTMLElement>('.valve')], left = () => { body.querySelector('.depth')!.textContent = `${N - shut - miss} to go`; }; left();
    const end = () => { left(); if (shut + miss >= N) api.finish(rate(miss, 1, 5), 'Crews walk along the lines with gas detectors and repair small leaks before they grow.'); };
    body.querySelector<HTMLElement>('.valves')!.onpointerdown = (e) => { const b = (e.target as Element).closest<HTMLElement>('.valve'); if (!b || api.over()) return; const i = +b.dataset.i!; if (on.delete(i)) { b.classList.remove('leak'); shut++; play.pop(shut % 6); end(); } else { play.no(); } };
    frames(api, (dt) => { wait -= dt; if (wait <= 0 && born < N) { const free = els.map((_, i) => i).filter((i) => !on.has(i)); const i = free[Math.floor(r() * free.length)]; on.set(i, life); els[i].classList.add('leak'); born++; wait = 0.85 - 0.45 * hard; } for (const [i, t] of on) { if (t - dt <= 0) { on.delete(i); els[i].classList.remove('leak'); miss++; play.no(); end(); } else on.set(i, t - dt); } });
    hook({ kind: 'press', next: () => { const i = [...on.keys()][0]; return i === undefined ? null : `.valve[data-i="${i}"]`; } });
  });
}

const DRUM = ['', '#e8edf2', '#ffe6a3', '#ffc861', '#ff9d4d', '#ff7043', '#e8413a', '#c2307a', '#8a3fd0', '#4a55e0', '#1f8fd0', '#14a085', '#0c3b46'];
function merge(level: number, seed: number) {
  const goal = P.mergeGoal(level), want = 2 ** goal;
  return stage('Merge the drums', `Swipe to push all drums to one side. Two drums with the same number become one. Make a drum of ${want}.`, (body, api) => {
    const r = rng(seed); let f: P.Field = P.drop(P.drop(Array(16).fill(0), r), r), n = 0, x0 = 0, y0 = 0, down = false, lost = 0;
    body.innerHTML = '<div class="drums"></div><button type="button" class="go plain" id="m-new">Start again</button>'; const box = body.querySelector<HTMLElement>('.drums')!, draw = () => { box.innerHTML = f.map((v) => `<i class="${v ? 'on' : ''}" style="background:${v ? DRUM[v] : ''};color:${v > 4 ? '#fff' : '#17202b'}">${v ? 2 ** v : ''}</i>`).join(''); }; draw();
    const go = (d: P.Dir) => { if (api.over()) return; const o = P.push(f, d); if (!o.moved) return; n++; f = P.drop(o.f, r); if (o.gain) play.pop(Math.min(6, Math.log2(o.gain))); else play.tap(); draw(); if (Math.max(...f) >= goal) { api.finish(rate(lost + (n > want * 0.95 ? 1 : 0), 0, 1), `One full drum of ${want}. Blending small batches into large ones is daily work at a terminal.`); return; } if (!P.DIRS.some((e) => P.push(f, e).moved)) api.say('No more room. Press Start again.', false); };
    box.onpointerdown = (e) => { down = true; x0 = e.clientX; y0 = e.clientY; e.preventDefault(); }; window.onpointerup = window.onpointercancel = (e) => { if (!down) return; down = false; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'); };
    const keys = (e: KeyboardEvent) => { if (!box.isConnected) { removeEventListener('keydown', keys); return; } const d = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as Record<string, P.Dir>)[e.code]; if (d) go(d); }; addEventListener('keydown', keys);
    body.querySelector<HTMLElement>('#m-new')!.onclick = () => { if (api.over()) return; f = P.drop(P.drop(Array(16).fill(0), r), r); n = 0; lost++; play.tap(); draw(); };
    hook({ kind: 'swipe', next: () => (api.over() ? null : P.advise(f)) });
  });
}

function quiz(_level: number, seed: number) {
  return stage('Engineer quiz', 'Five questions about finding and producing oil and gas.', (body, api) => {
    const list = P.quiz(seed); let k = 0, bad = 0, busy = false; body.innerHTML = '<div class="qa"></div>'; const box = body.querySelector<HTMLElement>('.qa')!, draw = () => { const q = list[k]; box.innerHTML = `<p class="depth">${k + 1} of ${list.length}</p><h3>${q.ask}</h3><div class="opts">${q.options.map((o, i) => `<button type="button" class="opt" data-i="${i}">${o}</button>`).join('')}</div>`; }; draw();
    box.onclick = (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('.opt'); if (!b || busy || b.disabled || api.over()) return; if (+b.dataset.i! !== list[k].ok) { bad++; b.disabled = true; api.say('Not quite. Try another one.', false); return; } b.classList.add('right'); api.say('Correct!'); busy = true; setTimeout(() => { busy = false; if (++k === list.length) api.finish(rate(bad, 0, 2), 'You know your trade. New questions come next time.'); else draw(); }, 700); };
    hook({ kind: 'tap', next: () => (busy || api.over() ? null : `.opt[data-i="${list[k].ok}"]`) });
  });
}

export type Endless = 'sort' | 'pack' | 'steer' | 'mud' | 'rocks' | 'fill' | 'leaks' | 'merge' | 'quiz' | 'pipes' | 'seismic' | 'drill' | 'logs' | 'cooling';
const G = (b: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${b}</svg>`;
/** `flat`: always the same difficulty. */
export const ENDLESS: Record<Endless, { name: string; icon: string; flat?: boolean; play(level: number, seed: number): Promise<number> }> = {
  sort: { name: 'Sort liquids', icon: G('<path d="M8 6h12v30a6 6 0 0 1-12 0zM28 6h12v30a6 6 0 0 1-12 0z" fill="#e8f1f5" stroke="#5b6b7d" stroke-width="2"/><path d="M9 24h10v12a5 5 0 0 1-10 0z" fill="#2f8fe0"/><path d="M9 14h10v10H9zM29 26h10v10a5 5 0 0 1-10 0z" fill="#f0a01e"/>'), play: sort },
  pack: { name: 'Load the ship', icon: G('<path d="M4 30h40l-6 12H10z" fill="#18497a"/><path d="M8 20h10v10H8zM18 10h10v20H18z" fill="#d23c2e"/><path d="M28 20h12v10H28z" fill="#f0a01e"/><path d="M8 10h10v10H8z" fill="#2f8f6b"/>'), play: pack },
  steer: { name: 'Steer the well', icon: G('<path d="M0 26q12-14 24-2t24-4v14q-12 14-24 4T0 40z" fill="#f0c169"/><path d="M4 4v12q0 14 16 15h16" fill="none" stroke="#2b2622" stroke-width="5"/><path d="M34 26l10 5-10 6z" fill="#d23c2e"/>'), play: steer },
  mud: { name: 'Mud weight', icon: G('<path d="M6 34a18 18 0 0 1 36 0" fill="none" stroke="#cfd6dc" stroke-width="8"/><path d="M19 17a18 18 0 0 1 12 0" fill="none" stroke="#38c46b" stroke-width="8"/><path d="M24 36l5-19" stroke="#d23c2e" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="36" r="4" fill="#17202b"/>'), play: mud },
  rocks: { name: 'Know your rocks', icon: G('<path d="M6 34l8-20 14-6 14 14-4 18-20 2z" fill="#b08a62"/><path d="M14 14l8 12 6-18M22 26l-4 16M22 26l20-4" stroke="#7a5a38" stroke-width="2" fill="none"/>'), play: rocks },
  fill: { name: 'Fill the tankers', icon: G('<path d="M8 8h32v32H8z" fill="#e8f1f5" stroke="#5b6b7d" stroke-width="3"/><path d="M10 22h28v16H10z" fill="#30343f"/><path d="M8 16h32v6H8z" fill="#38c46b"/>'), play: fill },
  leaks: { name: 'Close the leaks', icon: WHEEL, play: leaks },
  merge: { name: 'Merge drums', icon: G('<rect x="3" y="14" width="20" height="20" rx="4" fill="#ffc861"/><rect x="25" y="14" width="20" height="20" rx="4" fill="#ff7043"/><text x="13" y="29" font-size="13" font-weight="800" text-anchor="middle" fill="#17202b">8</text><text x="35" y="29" font-size="12" font-weight="800" text-anchor="middle" fill="#fff">32</text>'), play: merge },
  quiz: { name: 'Engineer quiz', icon: G('<rect x="5" y="6" width="38" height="28" rx="8" fill="#1f7fc4"/><path d="M14 33v10l11-10z" fill="#1f7fc4"/><path d="M19 16q1-5 6-5t5 5q0 3-5 5v3M25 28v2" stroke="#fff" stroke-width="4" fill="none"/>'), flat: true, play: quiz },
  pipes: { name: 'Connect pipes', icon: G('<path d="M0 14h20a6 6 0 0 1 6 6v28" fill="none" stroke="#8d9aa6" stroke-width="11"/><path d="M0 14h20a6 6 0 0 1 6 6v28" fill="none" stroke="#ffb52e" stroke-width="5"/>'), flat: true, play: (_l, s) => pipes((['pipes', 'pipeline', 'subsea'] as const)[s % 3], s) },
  seismic: { name: 'Seismic survey', icon: G('<path d="M4 18a24 24 0 0 0 40 0M10 18a17 17 0 0 0 28 0M17 18a9 9 0 0 0 14 0" fill="none" stroke="#1f8fd0" stroke-width="3"/><path d="M10 8h22l6 6v4H10z" fill="#f7c52b"/>'), flat: true, play: (_l, s) => GAMES[s % 2 ? 'seashots' : 'landshots']() },
  drill: { name: 'Drill and case', icon: G('<path d="M14 2h20v14H14z" fill="#8d9aa6"/><path d="M18 16h12v14H18z" fill="#5b6b7d"/><path d="M18 30h12l-6 14z" fill="#d23c2e"/>'), flat: true, play: (_l, s) => GAMES[s % 2 ? 'deepcasing' : 'casing']() },
  logs: { name: 'Match the logs', icon: G('<path d="M6 4h14v40H6zM28 4h14v40H28z" fill="#fff" stroke="#5b6b7d" stroke-width="2"/><path d="M13 6l3 6-6 6 9 4-7 6 3 14M35 6l-3 8 5 5-7 5 9 4-4 14" fill="none" stroke="#17685f" stroke-width="2.500"/>'), flat: true, play: () => GAMES.logs() },
  cooling: { name: 'Make LNG', icon: G('<path d="M24 4v40M7 14l34 20M41 14L7 34" stroke="#1f8fd0" stroke-width="5" stroke-linecap="round"/>'), flat: true, play: () => GAMES.cooling() },
};
export const ENDLESS_IDS = Object.keys(ENDLESS) as Endless[];
