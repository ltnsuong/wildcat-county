// The real website with the real server: two made-up players meet, then both are deleted. node tests/site.cjs <folder>
const { chromium } = require('playwright'); const [dir] = process.argv.slice(2), SITE = 'https://ltnsuong.github.io/wildcat-county/', proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
(async () => {
  const b = await chromium.launch({ proxy, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [], need = (ok, t) => { if (!ok) throw Error(t); }, players = [];
  async function player(money) {
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }), p = await c.newPage(); players.push(p); p.setDefaultTimeout(15000); p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript((money) => { if (localStorage.getItem('wildcat-county/save')) return; const done = {}; 'camp licence hiregeo geology seismic logs model hiredrill pad explore test appraise wells hireops separator inject tanks loading'.split(' ').forEach((k) => (done[k] = 0)); localStorage.setItem('wildcat-county/save', JSON.stringify({ money, stars: {}, runs: {}, hour: 9, sky: 'clear', muted: true, vale: { stars: 9, level: 5, done, stock: { oil: 50 }, order: {}, seen: Date.now(), intro: true } })); }, money);
    const r = await p.goto(SITE); need(r.status() === 200, 'site: ' + r.status()); await p.waitForTimeout(800); await require('./ready.cjs')(p); await p.waitForTimeout(500); await p.tap('#town [data-do=home]'); await p.waitForTimeout(900);
    await p.tap('#nation .idea .go'); await p.waitForTimeout(500); await p.tap('#nation [data-do=put]'); await p.waitForTimeout(900);
    await p.tap('#nation [data-do=towns]'); await p.waitForSelector('#modal .joinup'); await p.tap('#modal [data-v="1"]'); await p.waitForSelector('#modal .list'); p.company = await p.textContent('#modal .list .ask b'); return p;
  }
  const shut = async (p) => { await p.tap('#modal .x'); await p.waitForTimeout(300); };
  try {
    const one = await player(4000), two = await player(6000); console.log('players:', one.company, '|', two.company);
    const card = two.locator('#modal .land', { hasText: one.company }); need(await card.count(), 'the second player does not see the first'); await two.screenshot({ path: `${dir}/site-list.png` }); await card.locator('.go').tap(); await two.waitForSelector('#nation.guest .hand'); await two.waitForTimeout(900);
    await two.tap('#nation [data-do=like]'); await two.waitForFunction(() => /1 like/.test(document.querySelector('#nation .now').textContent)); await two.tap('#nation [data-do=gift]'); await two.waitForFunction(() => /Gift sent/.test(document.querySelector('#nation .now').textContent)); await two.screenshot({ path: `${dir}/site-visit.png` });
    const money = await one.evaluate(() => __game.save.money); await shut(one); await one.tap('#nation [data-do=towns]'); await one.waitForSelector('#modal .list'); need(/has 1 like/.test(await one.textContent('#modal .list')), 'the like has not arrived'); need((await one.evaluate(() => __game.save.money)) > money, 'the gift has not arrived'); // The first player starts a shared field and pays; the second joins by its number and finishes the step
    await shut(one); await one.tap('#nation [data-do=field]'); await one.waitForSelector('#fieldcode'); await one.tap('#modal [data-v="1"]'); await one.waitForSelector('#modal .venture.own'); await one.tap('#modal [data-v="10"]'); await one.waitForFunction(() => /250 of/.test(document.querySelector('#modal .what')?.textContent ?? '')); const code = await one.evaluate(() => __game.save.world.net.book.code);
    await two.tap('#nation [data-do=back]'); await two.waitForTimeout(700); await two.tap('#nation [data-do=field]'); await two.waitForSelector('#fieldcode'); await two.fill('#fieldcode', String(code)); await two.tap('#modal [data-v="10"]'); await two.waitForSelector('#modal .venture.own'); await two.screenshot({ path: `${dir}/site-field.png` }); await two.locator('#modal .what .pays .go').last().tap(); await two.waitForSelector('#modal .newsy'); await two.screenshot({ path: `${dir}/site-dome.png` });
    need(!errors.length, errors.join(' | ')); console.log('site ok');
  } catch (e) { console.log('FAILED', e.message.slice(0, 500), errors.join(' | ')); process.exitCode = 1; for (const [i, p] of players.entries()) await p.screenshot({ path: `${dir}/site-failed${i}.png` }).catch(() => 0); }
  // Nobody stays behind on the server
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/neighbours.ts'), 'utf8'), url = src.match(/https:\/\/[a-z]+\.supabase\.co/)[0], key = src.match(/sb_publishable_\w+/)[0];
  for (const p of players) console.log('left:', await p.evaluate(async ([url, key]) => { const net = __game.save.world?.net; if (!net) return 'never joined'; return (await fetch(`${url}/rest/v1/rpc/leave_game`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: net.key }) })).status; }, [url, key]).catch((e) => e.message));
  await b.close();
})();
