// The flight between countries, the wipes and the finished picture, at full quality on a slow computer. node tests/film.cjs <folder> [land]
const { chromium } = require('playwright'); const [dir, land] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: land ? { width: 740, height: 360 } : { width: 390, height: 780 }, hasTouch: true, isMobile: true }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (/GL|shader|THREE/i.test(m.text()) && !/ReadPixels/.test(m.text()) && m.type() !== 'log') errors.push(m.text().slice(0, 300)); }); p.setDefaultTimeout(60000);
  let n = 0; const shot = (k) => p.screenshot({ path: `${dir}/film${land ? 'L' : ''}-${String(n++).padStart(2, '0')}-${k}.png` }), need = (ok, t) => { if (!ok) throw Error(t); }, J = (f, x) => p.evaluate(f, x);
  // The game sees at most 33 ms per picture, and can be stopped after a number of pictures
  await p.addInitScript(() => { const raf = requestAnimationFrame.bind(window); let real = 0, t = 0; window.__left = Infinity; const go = (f) => raf((now) => { if (window.__left <= 0) return go(f); if (now !== real) { t += 33; real = now; window.__left--; } f(t); }); window.requestAnimationFrame = go;
    const done = {}; 'camp licence hiregeo geology seismic logs model hiredrill pad explore test appraise wells hireops separator inject tanks loading'.split(' ').forEach((k) => (done[k] = 0)); if (!localStorage.getItem('wildcat-county/save')) localStorage.setItem('wildcat-county/save', JSON.stringify({ money: 900000, muted: true, vale: { stars: 0, level: 9, done, stock: {}, order: {}, seen: Date.now(), intro: true } })); });
  const run = async (k) => { await J((k) => { window.__left = k; }, k); await p.waitForFunction(() => window.__left <= 0, null, { polling: 100 }); }, free = () => J(() => { window.__left = Infinity; });
  try {
    await p.goto('file://' + require('path').resolve(__dirname, '../dist/index.html')); await p.waitForTimeout(500); need((await J(() => __game.stage.level)) === 2, 'the full picture is not used'); await run(8); await shot('title'); await free(); await require('./ready.cjs')(p); await run(70); await shot('valley');
    const go = async (f, name, marks) => { await J(f); for (const [k, m] of marks) { await run(k); await shot(`${name}-${m}`); } };
    await go(() => { void __game.build.trip.world(); setTimeout(() => document.querySelector('#modal [data-v="1000"]').click(), 0); }, 'out', [[6, 'clouds'], [30, 'flight'], [45, 'flight2'], [45, 'arrive'], [60, 'there']]); need(!(await J(() => __game.film.on)), 'the flight does not end'); await free();
    await p.tap('#modal .go'); await run(50); await shot('country'); await go(() => __game.build.trip.goNation(), 'home', [[45, 'flight'], [90, 'there']]); await free();
    // A tap ends the flight at once
    await J(() => { void __game.build.trip.world(); setTimeout(() => document.querySelector('#modal [data-v="999"]').click(), 0); }); await p.waitForTimeout(300); need(await J(() => __game.film.on), 'no flight back'); await p.tap('#film'); await p.waitForFunction(() => !__game.film.on, null, { polling: 100 }); await run(60); await shot('back'); await free(); await p.tap('#town [data-do=leave]'); await run(8); await shot('wipe'); await run(50); await shot('foot');
    // Simple drawing still works after the slow-down
    await J(() => { while (__game.stage.lower()); }); await run(10); await shot('simple'); need(!errors.length, errors.join(' | ')); console.log('film ok', land ?? '');
  } catch (e) { await shot('failed').catch(() => 0); console.log('FAILED', e.message.slice(0, 400), errors.join(' | ')); process.exitCode = 1; }
  await b.close();
})();
