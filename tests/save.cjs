// Progress must survive reloads. Served over http, like the real page, with nothing else touching the storage.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../dist/index.html')), srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); }).listen(0); const url = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), p = await c.newPage(); let bad = 0;
  await p.goto(url); await p.waitForTimeout(400); await require('./ready.cjs')(p);
  for (let i = 1; i <= 6; i++) {
    await p.evaluate((i) => { const s = __game.save; s.money = i * 1000; s.vale.level = i + 1; s.vale.done = { camp: i % 3 }; s.world.nation.extras = Array.from({ length: i }, (_, k) => ({ k: 'tree', x: 30 + k * 2, z: 57, turn: k })); }, i); // left to the game to store, as when a player closes the page
    if (i % 2) await p.reload(); else { await p.close({ runBeforeUnload: false }).catch(() => 0); const q = await c.newPage(); await q.goto(url); Object.assign(globalThis, { q }); }
    const pg = globalThis.q ?? p; await pg.waitForTimeout(500); const s = await pg.evaluate(() => [__game.save.money, __game.save.vale.level - 1, __game.save.vale.done.camp, __game.save.world.nation.extras.length].join()); const ok = s === [i * 1000, i, i % 3, i].join(); if (!ok) bad++; console.log(i % 2 ? 'reload' : 'close and reopen', ok ? 'kept' : 'LOST ' + s);
    if (globalThis.q) break; await require('./ready.cjs')(pg);
  }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
