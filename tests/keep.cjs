// Is a saved game still there after a reload on a busy machine? node tests/keep.cjs <http|file> <times> [wipe: the first copy is gone]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const file = path.resolve(__dirname, '../dist/index.html'), html = fs.readFileSync(file), srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); }).listen(0), url = process.argv[2] === 'http' ? `http://127.0.0.1:${srv.address().port}/` : 'file://' + file, N = +process.argv[3] || 8; let ok = 0; const bad = [];
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (let k = 0; k < N; k++) { const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), p = await c.newPage(); await p.goto(url); await p.waitForTimeout(300); await require('./ready.cjs')(p); await p.waitForTimeout(200);
    await p.evaluate((k) => { const g = __game; Object.assign(g.save.vale, { intro: true, level: 5, stars: 0 }); g.save.vale.done.loading = 0; g.save.money = 1000 + k; g.build.trip.gain(1); g.build.open(); }, k); await p.waitForTimeout(1200 + (k % 3) * 700);
    const raw = () => p.evaluate(() => localStorage.getItem('wildcat-county/save')); if (process.argv[4]) { await p.evaluate(() => dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(200); await p.evaluate(() => { Storage.prototype.setItem = () => 0; localStorage.clear(); }); } await p.reload(); const first = !!(await raw()); await p.waitForTimeout(300); await require('./ready.cjs')(p); await p.waitForTimeout(900); if (await p.isVisible('#play')) { await require('./ready.cjs')(p); await p.waitForTimeout(500); }
    const is = await p.evaluate(() => [__game.save.money, __game.save.vale.level].join()); if (is === `${1000 + k},5`) ok++; else bad.push(`${is} there at once: ${first}`); await c.close(); }
  console.log(process.argv[2], `kept ${ok} of ${N}`, bad.join(' | ')); await b.close(); srv.close(); process.exit(ok === N ? 0 : 1);
})();
