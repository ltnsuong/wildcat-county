import { Board, H, level, PIECES, starsFor, W, type Level, type Piece, type Step } from './match';
import { COIN, PIECE_ART, SHOT_ART, SPECIAL_ART, STAR } from './portrait';
import { play } from './chime';
const $ = <E extends HTMLElement>(q: string) => document.querySelector<E>(q)!;
const svg = (body: string) => `<svg viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
const art = (p: { t: number; s: string }) => svg(p.t < 0 ? SHOT_ART : `<g ${p.s ? 'opacity=".9"' : ''}>${PIECE_ART[p.t]}</g>${SPECIAL_ART[p.s]}`);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
export interface Result { stars: number; coins: number }
export interface Purse { coins(): number; pay(n: number): void; extra: number }
const EXTRA = 200, BLAST = 120;
const TIPS: Record<number, string> = { 1: 'Slide a piece to a neighbour to line up three of the same.', 2: 'Four in a line makes a drill. It clears a whole row or column.', 3: 'Match on top of the rock to break it.', 4: 'Five in a line makes a seismic shot. An L or T shape makes dynamite.' };

/** Shows one level. Resolves with the reward, or null if the player leaves. */
export function openPuzzle(n: number, purse: Purse, calm: boolean, seed = Math.floor(Math.random() * 1e9)): Promise<Result | null> {
  return new Promise((resolve) => {
    const l: Level = level(n), b = new Board(seed, l.rock), left = l.goals.map((g) => g.need), box = $('#board'), els = new Map<number, HTMLElement>(), hasRock = b.rockLeft > 0, speed = calm ? 0.45 : 1;
    let moves = l.moves + purse.extra, busy = false, blast = false, start: { i: number; x: number; y: number } | null = null, picked = -1, over = false, hint = 0, bought = 0;
    $('#puzzle').hidden = false; $('#level-no').textContent = `Level ${n}`; box.replaceChildren(); $('#sheet').hidden = true; $('#blast span').textContent = `$${BLAST}`;
    const cells = Array.from({ length: W * H }, (_, i) => { const c = document.createElement('i'); c.className = 'cell'; c.style.cssText = `--x:${i % W};--y:${Math.floor(i / W)}`; box.append(c); return c; });
    const rock = () => cells.forEach((c, i) => { c.dataset.rock = String(b.rock[i]); });
    const put = (e: HTMLElement, i: number) => { e.style.setProperty('--x', String(i % W)); e.style.setProperty('--y', String(Math.floor(i / W))); };
    const add = (p: Piece, i: number) => { const e = document.createElement('b'); e.className = `piece${p.s ? ' special' : ''}`; e.innerHTML = art(p); put(e, i); box.append(e); els.set(p.id, e); return e; };
    const goals = () => { $('#goals').innerHTML = l.goals.map((g, i) => `<span class="goal${left[i] <= 0 ? ' done' : ''}" aria-label="${PIECES[g.t]}: ${Math.max(0, left[i])} left">${svg(PIECE_ART[g.t])}<b>${left[i] > 0 ? left[i] : '✓'}</b></span>`).join('') + (hasRock ? `<span class="goal${b.rockLeft ? '' : ' done'}" aria-label="Rock: ${b.rockLeft} left"><i class="rockico"></i><b>${b.rockLeft || '✓'}</b></span>` : ''); $('#moves').textContent = String(moves); $('#moves').parentElement!.classList.toggle('low', moves <= 5); };
    const tip = (t: string) => { $('#tip').textContent = t; };
    const nudge = () => { clearTimeout(hint); hint = window.setTimeout(() => { if (busy || over) return; const m = b.moves()[0]; m?.forEach((i) => els.get(b.g[i]!.id)?.classList.add('hint')); }, 6000); };
    const calmDown = () => { clearTimeout(hint); els.forEach((e) => e.classList.remove('hint', 'picked')); picked = -1; };
    b.g.forEach((p, i) => add(p!, i)); rock(); goals(); tip(TIPS[n] ?? ''); nudge();

    async function show(steps: Step[]) {
      for (let w = 0; w < steps.length; w++) {
        const s = steps[w]; if (s.blasts.length) play.boom(); else play.pop(w);
        s.blasts.forEach((x) => { const f = document.createElement('i'); f.className = `fx fx-${x.s}`; put(f, x.i); box.append(f); setTimeout(() => f.remove(), 450); });
        s.removed.forEach((id) => { const e = els.get(id); if (e) { e.classList.add('pop'); els.delete(id); setTimeout(() => e.remove(), 260 * speed); } });
        s.collected.forEach((c, t) => l.goals.forEach((g, i) => { if (g.t === t) left[i] -= c; })); s.rock.forEach((i) => { cells[i].dataset.rock = String(Math.max(0, +cells[i].dataset.rock! - 1)); cells[i].animate?.([{ transform: 'scale(1.12)' }, { transform: 'none' }], 200); });
        goals(); s.after.forEach((p, i) => { if (p && !els.has(p.id)) add(p, i).classList.add('born'); }); await wait(230 * speed);
        for (let x = 0; x < W; x++) { let fresh = 0; for (let y = 0; y < H; y++) if (!els.has(s.fallen[y * W + x]!.id)) fresh++; for (let y = 0; y < H; y++) { const i = y * W + x, p = s.fallen[i]!; if (!els.has(p.id)) add(p, i).style.setProperty('--y', String(y - fresh)); } }
        void box.offsetHeight; s.fallen.forEach((p, i) => put(els.get(p!.id)!, i)); await wait(290 * speed);
      }
      rock();
    }
    async function after() {
      if (left.every((x) => x <= 0) && b.rockLeft === 0) { over = true; const stars = starsFor(moves), coins = 100 + moves * 20; play.win(); tip(''); await wait(350); return sheet(`<h2>Level ${n} done!</h2><p class="bigstars">${[1, 2, 3].map((k) => `<span class="${k <= stars ? 'on' : ''}">${STAR}</span>`).join('')}</p><p class="reward">+${stars} ${STAR}&nbsp;&nbsp;+$${coins} ${COIN}</p><p>${stars < 3 ? 'Finish with more moves left to win up to three stars.' : 'Perfect work!'}</p>`, [['Continue', () => close({ stars, coins })]]); }
      if (moves <= 0) { play.lose(); await wait(250); const can = purse.coins() >= EXTRA && bought < 3; return sheet(`<h2>Out of moves</h2><p>So close! You can keep trying as often as you like.</p>`, [...(can ? [[`5 more moves, $${EXTRA}`, () => { purse.pay(EXTRA); bought++; moves += 5; goals(); $('#sheet').hidden = true; busy = false; money(); nudge(); }] as [string, () => void]] : []), ['Try again', () => { done(); void openPuzzle(n, purse, calm).then(resolve); }], ['Back to the valley', () => close(null)]]); }
      if (!b.moves().length) { tip('No moves left on the board. Mixing!'); b.shuffle(); b.g.forEach((p, i) => put(els.get(p!.id)!, i)); await wait(400); }
      busy = false; nudge();
    }
    async function trySwap(i: number, j: number) {
      if (busy || over || !Board.near(i, j)) return; calmDown(); busy = true; const p = els.get(b.g[i]!.id)!, q = els.get(b.g[j]!.id)!; put(p, j); put(q, i); play.swap(); await wait(170 * speed);
      const s = b.swap(i, j); if (!s) { play.no(); put(p, i); put(q, j); await wait(170 * speed); busy = false; nudge(); return; }
      moves--; goals(); await show(s); await after();
    }
    const money = () => { $('#p-coins').textContent = `$${purse.coins()}`; $<HTMLButtonElement>('#blast').disabled = purse.coins() < BLAST; }; money();
    const cellAt = (e: PointerEvent) => { const r = box.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * W), y = Math.floor(((e.clientY - r.top) / r.height) * H); return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; };
    box.onpointerdown = (e) => {
      const i = cellAt(e); if (i < 0 || busy || over) return; e.preventDefault();
      if (blast) { setBlast(false); purse.pay(BLAST); money(); busy = true; calmDown(); void show(b.blast(i)).then(after); return; }
      if (picked >= 0 && Board.near(picked, i)) { const p = picked; void trySwap(p, i); return; }
      calmDown(); picked = i; els.get(b.g[i]!.id)!.classList.add('picked'); start = { i, x: e.clientX, y: e.clientY }; nudge();
    };
    window.onpointermove = (e) => { if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y, s = box.clientWidth / W; if (Math.max(Math.abs(dx), Math.abs(dy)) < s * 0.42) return; const i = start.i, j = Math.abs(dx) > Math.abs(dy) ? i + Math.sign(dx) : i + Math.sign(dy) * W; start = null; if (j >= 0 && j < W * H) void trySwap(i, j); };
    window.onpointerup = window.onpointercancel = () => { start = null; };
    const setBlast = (v: boolean) => { blast = v; $('#blast').setAttribute('aria-pressed', String(v)); tip(v ? 'Tap where the dynamite should go.' : TIPS[n] ?? ''); };
    $('#blast').onclick = () => { if (!busy && !over) setBlast(!blast); };
    $('#p-exit').onclick = () => { if (busy) return; if (moves === l.moves + purse.extra) return close(null); over = true; sheet('<h2>Leave this level?</h2><p>The moves you made here are lost. Nothing else changes.</p>', [['Keep playing', () => { over = false; $('#sheet').hidden = true; nudge(); }], ['Leave', () => close(null)]]); };
    function sheet(html: string, buttons: [string, () => void][]) { const s = $('#sheet'); s.innerHTML = `<div class="card">${html}<div class="btns"></div></div>`; buttons.forEach(([t, f], i) => { const q = document.createElement('button'); q.className = i ? 'go plain' : 'go'; q.textContent = t; q.onclick = () => { play.tap(); f(); }; s.querySelector('.btns')!.append(q); }); s.hidden = false; s.querySelector('button')!.focus({ preventScroll: true }); }
    function done() { over = true; clearTimeout(hint); window.onpointermove = window.onpointerup = window.onpointercancel = null; box.onpointerdown = null; $('#sheet').hidden = true; }
    function close(r: Result | null) { done(); $('#puzzle').hidden = true; resolve(r); }
    (window as never as { __puzzle: unknown }).__puzzle = { b, l, left, state: () => ({ moves, busy, over }) };
  });
}
