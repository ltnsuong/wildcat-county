// Delta stairs up and down, climbing out of the water, edge cases, and flying with two thumbs.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.addInitScript(() => localStorage.setItem('wildcat-county/save', JSON.stringify({ stars: { pump: 1 }, hour: 10 })));
  await p.goto('file://' + require('path').resolve(__dirname, '../dist/index.html') + '#walk'); await p.waitForTimeout(600); await require('./ready.cjs')(p); await p.waitForTimeout(300);
  console.log(await p.evaluate(() => {
    const g = __game, key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })), out = {};
    const walk = (x, z, max = 40) => { let t = 0, worst = 0, y = g.hero.y; for (; t < max && Math.hypot(x - g.hero.x, z - g.hero.z) > 0.5; t += 1 / 30) { g.look.yaw = Math.atan2(g.hero.x - x, g.hero.z - z); key('KeyW', true); g.sim(1 / 30); worst = Math.max(worst, Math.abs(g.hero.y - y)); y = g.hero.y; } key('KeyW', false); return worst.toFixed(2); };
    Object.assign(g.hero, { x: -588, z: 20, y: 0.3, vy: 0 }); walk(-591.6, 16); out.upStep = walk(-591.6, -2.5); out.top = g.hero.y; walk(-600, -2.5); out.onDeck = [g.hero.x.toFixed(1), g.hero.y]; walk(-591.6, -2.5); out.downStep = walk(-591.6, 16.5); out.bottom = g.hero.y;
    Object.assign(g.hero, { x: -580, z: 18, y: -2.4 }); walk(-588, 18, 10); out.climbedFromWater = g.hero.y > 0;
    Object.assign(g.hero, { x: -593.5, z: 20, y: 11 }); walk(-585, 20, 3); out.railHolds = g.hero.y === 11;
    Object.assign(g.hero, { x: -290, z: 60, y: -2.4 }); walk(-235, 60, 60); out.swamAshore = g.hero.y > -1;
    g.hero.car = g.truck; Object.assign(g.truck, { x: -215, z: -20, h: -Math.PI / 2, v: 0 }); key('KeyW', true); g.sim(12); key('KeyW', false); out.truckStopsAtWater = g.truck.x > -275 && g.truck.x < -230; out.truckX = Math.round(g.truck.x); g.truck.v = 0;
    g.hero.car = g.boat; Object.assign(g.boat, { x: -340, z: 70, h: Math.PI / 2, v: 0 }); key('KeyW', true); g.sim(10); key('KeyW', false); out.boatStopsAtBeach = Math.round(g.boat.x); key('KeyS', true); g.sim(8); key('KeyS', false); out.boatCanBackOff = Math.round(g.boat.x); g.boat.v = 0;
    g.hero.car = g.heli; Object.assign(g.heli, { x: -400, z: -60, y: 12, v: 0, vx: 0, vz: 0 }); key('ShiftLeft', true); g.sim(6); key('ShiftLeft', false); out.heliOverWater = g.heli.y.toFixed(1);
    Object.assign(g.heli, { x: 80, z: -10, y: 0, vx: 0, vz: 0, vy: 0, h: -Math.PI / 2 }); g.sim(1); return JSON.stringify(out);
  }));
  const cdp = await c.newCDPSession(p), t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) }), st = () => p.evaluate(() => [__game.heli.y, __game.heli.v, __game.heli.x].map((v) => +v.toFixed(1)));
  await p.waitForTimeout(600); const g = await p.locator('#gas').boundingBox(), G = [g.x + 30, g.y + 40, 2];
  await t('touchStart', [G]); await p.waitForTimeout(2600); const up = await st(); await t('touchStart', [G, [90, 260, 1]]); await t('touchMove', [G, [90, 205, 1]]); await p.waitForTimeout(1800); const go = await st(); await t('touchEnd', []);
  console.log('climbs', up[0] > 2, 'flies forward', go[1] > 4, JSON.stringify([up, go])); await b.close();
})();
