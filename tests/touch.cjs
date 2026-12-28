// Two-thumb test with real touch events: stick on the left, gas button or look drag on the right.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true }), p = await c.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/index.html') + '#walk'); await p.waitForTimeout(500); await require('./ready.cjs')(p); await p.waitForTimeout(400);
  const cdp = await c.newCDPSession(p), t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const st = () => p.evaluate(() => { const g = __game; return { x: +g.hero.x.toFixed(1), z: +g.hero.z.toFixed(1), yaw: +g.look.yaw.toFixed(2), v: +g.truck.v.toFixed(1), h: +g.truck.h.toFixed(2), stride: +g.hero.stride.toFixed(2) }; });
  const a = await st();
  await t('touchStart', [[90, 260, 1]]); await t('touchMove', [[90, 205, 1]]); await t('touchStart', [[90, 205, 1], [560, 200, 2]]); await t('touchMove', [[90, 205, 1], [610, 200, 2]]); await p.waitForTimeout(1500);
  const w = await st(); await t('touchEnd', []); await p.waitForTimeout(700); const s = await st();
  console.log('walks', a.z - w.z > 1 || Math.abs(a.x - w.x) > 1, '| look turns', a.yaw !== w.yaw, '| stops on release', s.stride < 0.2);
  await p.evaluate(() => { const g = __game; g.hero.x = g.truck.x; g.hero.z = g.truck.z + 3; }); await p.waitForTimeout(300); await p.tap('#ride', { force: true }); await p.waitForTimeout(300);
  const g = await p.locator('#gas').boundingBox(), G = [g.x + 30, g.y + 40, 2], d = await st();
  await t('touchStart', [G]); await t('touchStart', [G, [90, 260, 1]]); await t('touchMove', [G, [40, 260, 1]]); await p.waitForTimeout(1800);
  const e = await st(); await t('touchEnd', []); await p.waitForTimeout(200);
  console.log('drives', e.v > 2, '| steers left', e.h > d.h, JSON.stringify([d, e])); await b.close();
})();
