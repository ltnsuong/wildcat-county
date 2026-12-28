// The first minute of a new player on an iPhone screen: straight into the valley, sound off and on, walking and back. node tests/phone.cjs <folder>
const { chromium, devices } = require('playwright'); const dir = process.argv[2], need = (ok, t) => { if (!ok) throw Error(t); };
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ ...devices['iPhone 14'], defaultBrowserType: undefined, deviceScaleFactor: 1 }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.setDefaultTimeout(8000);
  const seen = (q) => p.evaluate((q) => !!document.querySelector(q)?.getClientRects().length, q), file = 'file://' + require('path').resolve(__dirname, '../dist/index.html');
  await p.goto(file); await p.waitForTimeout(700); await require('./ready.cjs')(p); await p.waitForSelector('#talk .go'); for (let k = 0; k < 8 && !(await seen('#town .idea, #town .now')); k++) { await p.touchscreen.tap(60, 120); await p.waitForTimeout(500); }
  need(await seen('#town .now'), 'a tap anywhere does not go on'); need(!(await seen('#town [data-do=world]')), 'locked button in sight');
  await p.tap('#town .mute'); need(await p.evaluate(() => __game.save.muted), 'not muted'); need(await seen('#town .mute .cross'), 'the icon does not change'); await p.screenshot({ path: `${dir}/phone-muted.png` }); await p.tap('#town .mute'); need(!(await p.evaluate(() => __game.save.muted)), 'still muted');
  await p.tap('#town [data-do=leave]'); await p.waitForTimeout(6500); need((await p.textContent('#toast')).includes('left thumb'), 'controls not explained'); await p.screenshot({ path: `${dir}/phone-walk.png` });
  await p.tap('#valley'); await p.waitForTimeout(600); need(await seen('#town .now'), 'no way back'); await p.reload(); await p.waitForTimeout(700); need((await p.textContent('#play')) === 'Continue', 'no Continue'); await require('./ready.cjs')(p); await p.waitForTimeout(600); need(await seen('#town .now'), 'not back in the valley');
  console.log('phone', errors.length ? errors : 'OK'); await b.close(); if (errors.length) process.exit(1);
})().catch((e) => { console.log('phone FAILED', e.message.slice(0, 200)); process.exit(1); });
