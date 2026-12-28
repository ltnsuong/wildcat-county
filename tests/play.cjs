// Plays one job in the built game with real key presses and taps.
// Usage: node tests/play.cjs <job index 0-10> <screenshot folder> [portrait]
const { chromium } = require('playwright');
const [, , J, out, portrait] = process.argv, job = +J, ids = ['pump', 'log', 'leak', 'test', 'kick', 'fill', 'ice', 'rescue', 'fly', 'storm', 'fire'];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: portrait ? { width: 390, height: 760 } : { width: 740, height: 360 }, hasTouch: true, isMobile: true });
  const p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  await p.addInitScript((s) => { if (!localStorage.getItem('wildcat-county/save')) localStorage.setItem('wildcat-county/save', JSON.stringify(s)); }, { stars: Object.fromEntries(ids.slice(0, job).map((k) => [k, 2])), hour: 8 + (job % 5) * 2.4, sky: process.env.SKY || 'auto' });
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/index.html') + '#walk'); await p.waitForTimeout(800);
  let n = 0; const shot = () => p.screenshot({ path: `${out}/p${job}${portrait ? 'v' : ''}-${n++}.png` });
  await require('./ready.cjs')(p); await p.waitForTimeout(300);
  if (job) { await p.tap('#jobs'); await p.waitForTimeout(200); await shot(); await p.locator('.job', { hasText: ['The lazy pump', 'Eyes in the hole', 'Smell of gas', 'Just enough', 'Kick!', 'Fill the space', 'Ice in the pipe', 'Man overboard', 'Special delivery', 'Last boat out', 'Lightning strike'][job] }).tap(); }
  await p.waitForTimeout(500); await shot();
  // Steering bot: presses the same keys a player would.
  await p.evaluate(() => {
    const g = window.__game, key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
    const turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    window.bot = {
      drive(pts) { const v = g.hero.car; let t = 0; for (const [x, z] of pts) { g.path = (g.path ?? '') + ` ${Math.round(t)}s:${Math.round(v.x)},${Math.round(v.z)}`; const lastPt = pts.at(-1)[0] === x && pts.at(-1)[1] === z; for (; t < 240; t += 1 / 30) {
        const d = Math.hypot(x - v.x, z - v.z); if (d < (lastPt ? 6 : 9)) break;
        const e = turnTo(Math.atan2(x - v.x, z - v.z) - v.h), want = Math.min(24, Math.max(5, d * 0.45)) * (Math.abs(e) > 0.5 ? 0.35 : 1);
        key('KeyA', e > 0.06); key('KeyD', e < -0.06); key('KeyW', v.v < want); key('KeyS', v.v > want + 2); g.sim(1 / 30); } }
        for (const k of ['KeyA', 'KeyD', 'KeyW']) key(k, false); while (Math.abs(v.v) > 0.6 && t < 250) { key('KeyS', v.v > 0); g.sim(1 / 30); t += 1 / 30; } key('KeyS', false); return Math.round(t); },
      walk(x, z, near = 1.2) { let t = 0; for (; t < 200 && Math.hypot(x - g.hero.x, z - g.hero.z) > near; t += 1 / 30) { g.look.yaw = Math.atan2(g.hero.x - x, g.hero.z - z); key('KeyW', true); g.sim(1 / 30); } key('KeyW', false); g.sim(0.3); return Math.round(t); },
      // Climb, fly level towards the target, then come down on it.
      fly(x, z, y) { const v = g.heli; let t = 0; const step = () => { g.sim(1 / 30); t += 1 / 30; }; const off = () => ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'ShiftLeft'].forEach((k) => key(k, false));
        while (v.y < y + 14 && t < 60) { key('Space', true); step(); } off();
        for (; t < 150;) { const d = Math.hypot(x - v.x, z - v.z), e = turnTo(Math.atan2(x - v.x, z - v.z) - v.h); if (d < 3.5 && Math.abs(v.v) < 1.5) break; const want = Math.abs(e) > 0.4 && d > 4 ? 0 : Math.min(46, d * 0.4); key('KeyA', e > 0.08 && d > 2); key('KeyD', e < -0.08 && d > 2); key('KeyW', v.v < want - 1); key('KeyS', v.v > want + 1); step(); } off();
        for (let k = 0, last = 1e9; t < 190 && k < 10; ) { key('ShiftLeft', v.vy > -4); k = Math.abs(v.y - last) < 1e-4 ? k + 1 : 0; last = v.y; step(); } off(); return Math.round(t) + 's at height ' + v.y.toFixed(1); },
    };
  });
  const log = [], say = (k, v) => log.push(`${k} ${v}`), info = () => p.evaluate(() => __game.info());
  const drive = async (pts) => { const t = await p.evaluate((q) => bot.drive(q), pts); say('drive', t + 's' + (t > 120 ? await p.evaluate(() => __game.path) : '')); await p.waitForTimeout(400); await shot(); };
  const walk = async (x, z, r) => { say('walk', (await p.evaluate(([x, z, r]) => bot.walk(x, z, r), [x, z, r])) + 's'); await near(); await p.waitForTimeout(400); };
  const near = async () => say('at', await p.evaluate(() => [__game.hero.x, __game.hero.y, __game.hero.z].map((v) => v.toFixed(1)).join())); const getIn = async (which) => { const v = await p.evaluate((w) => ({ x: __game[w].x, z: __game[w].z }), which); await walk(v.x, v.z + 1, 3); await p.waitForTimeout(200); await p.tap('#ride', { force: true }); await p.waitForTimeout(300); };
  const act = async () => { await p.waitForSelector('#act:visible', { timeout: 8000 }); await shot(); await p.locator('#act').dispatchEvent('click'); await p.waitForTimeout(400); };
  // Try answers top to bottom until the right one is found.
  const answer = async () => { await shot(); for (let i = 0; i < 40; i++) { const go = p.locator('.body .btn.main'); if (await go.count()) break; const all = p.locator('.options .btn:not(:disabled)'), k = i % (await all.count()); await all.nth(k).tap(); } await shot(); await p.locator('.body .btn.main').tap(); await p.waitForTimeout(250); };
  const hold = (sel, on) => p.locator(sel).dispatchEvent(on ? 'pointerdown' : 'pointerup', { pointerId: 1, isPrimary: true });
  try {
    if (job === 0) {
      await getIn('truck'); await drive([[0, -2], [0, 20], [-176, 20], [-180, 96], [-140, 100]]);
      await p.tap('#ride', { force: true }); await walk(-142.2, 87); await act(); await answer(); await act(); await answer();
    } else if (job === 1) {
      await getIn('logger'); await drive([[6, -2], [0, 18], [30, 20], [196, 20], [200, 60], [200, 184], [160, 190], [122, 186], [120, 160]]);
      await p.tap('#ride', { force: true }); await walk(120, 148.6); await act();
      await p.evaluate(() => { const f = () => { const b = document.querySelector('.panel .big'); if (!b) return; const v = parseFloat(document.querySelector('.read').textContent); const go = v < 9; if (go !== window.h) { window.h = go; b.setPointerCapture = () => {}; b.dispatchEvent(new PointerEvent(go ? 'pointerdown' : 'pointerup', { pointerId: 1 })); } requestAnimationFrame(f); }; f(); });
      await p.waitForTimeout(6000); await shot(); await p.waitForSelector('.body .btn.main:not(.big)', { timeout: 60000 }); await shot(); await p.tap('.body .btn.main'); await p.waitForTimeout(300); await answer();
    } else if (job === 2) {
      await getIn('truck'); await drive([[0, -2], [0, 20], [-176, 20], [-180, 96], [-140, 100]]); await p.tap('#ride', { force: true }); await walk(-126, 82); await shot();
      const { seed } = (await info()).job; const leak = await p.evaluate(() => __game.info().job.step.at); say('leak', JSON.stringify(leak) + seed);
      await walk(-124, leak.z + 20); await shot(); await walk(-125.5, leak.z); await act(); await answer(); await walk(-126.4, 82); await act(); await walk(-126.4, -161); await act();
    } else if (job === 3 || job === 10) {
      await getIn('truck'); await drive([[0, -2], [0, -60], [0, -200], [-30, -210], [-58, -206], [-62, -166]]); await p.tap('#ride', { force: true }); await walk(-57, -160); await walk(-57, -166.5); await act();
      if (job === 10) { await answer(); await answer(); await walk(-57, -163); await walk(-85, -170); await shot(); await act(); } else {
      for (let i = 0; i < 5; i++) { await p.locator('.chokes .btn').nth(i).tap(); await p.locator('.body > .btn.main').tap(); await p.waitForTimeout(80); if ((await p.locator('.note.good').count())) break; } await shot(); await p.locator('.body > .btn.main').tap(); }
    } else if (job === 5 || job === 8) { // by helicopter
      await p.evaluate(() => { __game.hero.x = 70; __game.hero.z = -4; }); await walk(76.5, -5.5, 1);
      if (job === 8) { await act(); await answer(); }
      await getIn('heli'); say('fly', await p.evaluate(() => bot.fly(-620, 1, 21))); await p.waitForTimeout(500);
      if (job === 8) await act(); else { await p.tap('#ride', { force: true }); await p.waitForTimeout(300); await walk(-614.4, 4.6, 0.8); await shot(); await p.locator('#act').dispatchEvent('click'); await p.waitForTimeout(400); say('height', await p.evaluate(() => __game.hero.y)); await walk(-612.3, 2, 1); await act(); await answer(); await answer(); }
    } else if (job === 6 || job === 7 || job === 9) { // by boat
      await p.evaluate(() => { __game.hero.x = -232; __game.hero.z = 20; }); await walk(-262, 20.5); await walk(-306.5, 20.5, 1); await p.waitForTimeout(300); await p.tap('#ride', { force: true }); await p.waitForTimeout(300); await shot();
      if (job === 6) { const e = await p.evaluate(() => __game.info().job.steps?.[1] ?? __game.info().job.step); say('to', e.text); await drive([[-314, -12], [-440, -60], [-470, -190], [-482, -233]]); await p.tap('#ride', { force: true }); await p.waitForTimeout(300);
        const y0 = await p.evaluate(() => __game.hero.y); await walk(-489.6, -243.5, 0.5); await walk(-489.6, -256.5, 0.5); say('climbed', y0.toFixed(1) + ' to ' + (await p.evaluate(() => __game.hero.y.toFixed(1)))); await shot(); await walk(-496.5, -256.2, 0.7); await walk(-497.5, -246, 0.7); await act(); await answer(); await answer(); await answer(); }
      else if (job === 9) { await drive([[-318, 0], [-350, 18], [-450, 20], [-545, 30], [-582, 16]]); await p.tap('#ride', { force: true }); await p.waitForTimeout(300); await walk(-591.6, 16.5, 0.5); await walk(-591.6, -2.5, 0.5); await shot(); await walk(-600, -2.5); await walk(-611, 2, 1); await act(); await answer(); await answer();
        await walk(-600, -2.5); await walk(-591.6, -2.5, 0.5); await walk(-591.6, 16.5, 0.5); await walk(-588.5, 17, 0.6); await p.waitForTimeout(300); await p.tap('#ride', { force: true }); await p.waitForTimeout(300); await drive([[-560, 26], [-450, 20], [-350, 20], [-319, 20]]); }
      else { const q = (await info()).job.step.at; await drive([[-318, 0], [-350, 20], [q.x, q.z]]); await act(); await answer(); await drive([[-560, 60], [-584, 14]]); }
    } else {
      await getIn('truck'); await drive([[0, -2], [0, 18], [30, 20], [192, 20], [200, -10], [200, -92], [178, -102]]); await p.tap('#ride', { force: true }); await walk(171, -107); await walk(166.7, -108.6); await act();
      await answer(); await answer(); await shot();
      const target = await p.evaluate(() => +document.querySelector('.intro').textContent.match(/at (\d+) bar/)[1]);
      await p.evaluate((t) => { const [o, c] = document.querySelectorAll('.pair .btn'); for (const b of [o, c]) b.setPointerCapture = () => {}; let was = 0; const f = () => { if (!document.contains(o)) return; const v = parseFloat(document.querySelector('.read').textContent.slice(20)), d = v > t + 2 ? 1 : v < t - 2 ? -1 : 0; if (d !== was) { const ev = (b, k) => b.dispatchEvent(new PointerEvent(k, { pointerId: 1 })); ev(o, 'pointerup'); ev(c, 'pointerup'); if (d) ev(d > 0 ? o : c, 'pointerdown'); was = d; } requestAnimationFrame(f); }; f(); }, target);
      await p.waitForSelector('.body .btn.main', { timeout: 70000 }); await shot(); await p.tap('.body .btn.main');
    }
    await p.waitForSelector('#win:not([hidden])', { timeout: 6000 }); await p.waitForTimeout(200); await shot(); say('WON', (await p.textContent('#win-pay')));
    await p.tap('#win-ok'); await p.waitForTimeout(300); if (job === 0) await shot();
    const s = await p.evaluate(() => JSON.parse(localStorage.getItem('wildcat-county/save'))); say('saved', JSON.stringify(s.stars) + s.money);
  } catch (e) { log.push('FAILED ' + e.message.split('\n')[0] + JSON.stringify(await info())); await shot(); }
  console.log(ids[job], log.join(' | '), '| overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), '| errors', errors.length, errors[0] ?? '');
  await b.close();
})();
