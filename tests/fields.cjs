// Two players share a field, in two browsers, with the real rules in a local database. Nothing leaves this computer.
// First fill an empty local Postgres 16+ with supabase/migrations (see tests/fields.sql); then: PGHOST=.. PGPORT=.. PGUSER=.. PGDATABASE=.. node tests/fields.cjs <folder> [land]
const { chromium } = require('playwright'), { execFileSync } = require('child_process'); const [dir, land] = process.argv.slice(2);
const sql = (q, vars = {}) => execFileSync('psql', ['-qAtX', '-v', 'ON_ERROR_STOP=1', ...Object.entries(vars).flatMap(([k, v]) => ['-v', `${k}=${v}`])], { input: q, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errors = [], need = (ok, t) => { if (!ok) throw Error(t); }, players = []; let n = 0, online = true, lose = false;
  const shot = (p, k) => p.screenshot({ path: `${dir}/fields${land ? 'L' : ''}-${String(n++).padStart(2, '0')}-${k}.png` }), wait = (p, ms) => p.waitForTimeout(ms), money = (p) => p.evaluate(() => __game.save.money), text = (p) => p.textContent('#modal .card'), inside = async (p, k) => { const out = await p.evaluate(() => [...document.querySelectorAll('#modal .card, #modal .card *, #nation .side button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1) && !e.closest('svg'); }).map((e) => e.className + ' ' + e.textContent.slice(0, 30))); await shot(p, k); need(!out.length, `${k}: outside the screen: ${out}`);
    const over = await p.evaluate(() => { const l = [...document.querySelectorAll('#modal .card h2, #modal .card h3, #modal .card p, #modal .card li > *:not(i), #modal .card .go, #modal .card svg')].map((e) => ({ t: e.textContent.slice(0, 20), r: e.getBoundingClientRect(), e })); for (const a of l) for (const b of l) if (a !== b && !a.e.contains(b.e) && !b.e.contains(a.e) && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 3) return `${a.t} / ${b.t}`; }); need(!over, `${k}: one on another: ${over}`); };
  async function player(cash, hash = '') {
    const c = await b.newContext({ viewport: land ? { width: 740, height: 360 } : { width: 390, height: 780 }, hasTouch: true, isMobile: true }), p = await c.newPage(); players.push(p); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errors.push(e.message));
    await p.route('https://*.supabase.co/**', async (r) => {
      const q = r.request(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers }); if (!online) return r.abort();
      const fn = q.url().split('/').pop().replace(/\W/g, ''), a = q.postDataJSON(), vars = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : v]));
      try { const out = sql(`set role anon; select public.${fn}(${Object.keys(vars).map((k) => `${k} => :'${k}'`).join(', ')});`, vars); if (lose) { lose = false; return r.abort(); } const plain = { t: 'true', f: 'false', '': 'null' }[out] ?? out; return r.fulfill({ status: 200, headers, contentType: 'application/json', body: plain }); }
      catch (e) { return r.fulfill({ status: 400, headers, contentType: 'application/json', body: JSON.stringify({ message: /ERROR: +(.*)/.exec(String(e.stderr))?.[1] ?? 'broken' }) }); }
    });
    await p.addInitScript((money) => { if (localStorage.getItem('wildcat-county/save')) return; const done = {}; 'camp licence hiregeo geology seismic logs model hiredrill pad explore test appraise wells hireops separator inject tanks loading'.split(' ').forEach((k) => (done[k] = 0)); localStorage.setItem('wildcat-county/save', JSON.stringify({ money, stars: {}, runs: {}, hour: 9, sky: 'clear', muted: true, vale: { stars: 9, level: 5, done, stock: { oil: 50 }, order: {}, seen: Date.now(), intro: true } })); }, cash);
    await p.goto('file://' + require('path').resolve(__dirname, '../dist/index.html') + hash); await wait(p, 700); await p.tap('#play'); await wait(p, 500); await p.tap('#town [data-do=home]'); await wait(p, 900); return p;
  }
  const tap = async (p, v) => { await p.tap(`#modal [data-v="${v}"]`); await wait(p, 350); }, news = async (p, k) => { for (let i = 0; i < 4 && !(await p.isVisible('#modal .venture')) && (await p.isVisible('#modal .card')); i++) { if (k && !i) await shot(p, k); await p.tap('#modal .go'); await wait(p, 300); } };
  const payAll = async (p, k) => { await p.locator('#modal .what .pays .go').last().tap(); await wait(p, 400); await news(p, k); };
  try {
    // The first player starts a field
    const one = await player(40000); await p_open(one); await tap(one, 1); await one.waitForSelector('#modal .venture'); await inside(one, 'find'); need(/Start a new field/.test(await text(one)), 'no start'); await tap(one, 2); await inside(one, 'new');
    const code = await one.evaluate(() => __game.save.world.net.book.code); const start = await money(one); await tap(one, 10); need((await money(one)) === start - 1250, `a quarter of the step was not paid: ${start} ${await money(one)}`);
    // The second player is invited by a link: the card opens by itself
    const two = await player(30000, `#field=${code}`); await two.waitForSelector('#modal .joinup', { timeout: 15000 }); await tap(two, 1); await two.waitForSelector('#modal .venture .what'); await inside(two, 'invited'); need(/Partners, 2 of 5/.test(await text(two)) && !(await two.evaluate(() => location.hash)), 'not joined by the link');
    // The answer to a payment gets lost: the money is taken once
    const before = await money(two); lose = true; await payAll(two); await news(two); await wait(two, 300); if (!(await two.isVisible('#modal .venture'))) await p_open(two); await news(two, 'dome'); need((await money(two)) === before - 3750, `lost answer: ${before} ${await money(two)}`);
    await tap(two, 2); await inside(two, 'say'); await tap(two, 3); need(/I pay the next part/.test(await text(two)), 'not said');
    // They drill until they find oil, and see dry wells
    sql("update game.fields set dry = 0"); let wells = 0; while (+sql(`select stage from game.fields where code = ${code}`) === 1 && wells++ < 4) await payAll(two, `well${wells}`); await inside(two, 'found');
    await p_close(one); await p_open(one); await news(one, 'news'); need(/Appraisal/.test(await text(one)) && /I pay the next part/.test(await text(one)), 'the first player sees old news'); await payAll(one, 'size'); await payAll(one, 'wells'); await payAll(one, 'first-oil'); await inside(one, 'producing'); need(/produces oil/.test(await text(one)), 'no production: ' + (await text(one)).slice(0, 200));
    await tap(one, 3); need(await one.isDisabled('#modal [data-v="3"]'), 'wells twice a day');
    // A day later the income is there, by share
    sql(`update game.fields set counted = counted - interval '1 day' where code = ${code}`); await p_close(one); const m1 = await money(one); await p_open(one); await wait(one, 300); await inside(one, 'day'); const m2 = await money(two); await p_close(two); await p_open(two); await wait(two, 300); const g1 = (await money(one)) - m1, g2 = (await money(two)) - m2, [p1, p2, e1, e2] = sql(`select string_agg(paid::text, ',' order by joined) || ',' || string_agg(floor(earned)::text, ',' order by joined) from game.members where field = (select id from game.fields where code = ${code})`).split(',').map(Number);
    if (await two.isVisible('#modal .card h2')) await news(two); need(g1 > 0 && Math.abs(g1 - e1) <= e1 * 0.02 + 50 && Math.abs(g1 / g2 - p1 / p2) < 0.05, `income ${g1} ${g2}, paid ${p1} ${p2}, earned ${e1} ${e2}`); console.log(`paid ${p1} and ${p2}, after a day earned ${e1} and ${e2}`);
    // Without a connection there is a message, and the game goes on
    online = false; await tap(two, 3); need(/No connection/.test(await text(two)), 'no message'); online = true; while (await two.isVisible('#modal .card') && !(await two.isVisible('#modal .venture'))) { await two.tap('#modal .go'); await wait(two, 400); } if (!(await two.isVisible('#modal .venture'))) await p_open(two);
    // The field runs empty, the player leaves it and finds the list again
    sql(`update game.fields set counted = counted - interval '20 days' where code = ${code}`); await p_close(two); await p_open(two); await news(two, 'empty'); await tap(two, 5); await two.waitForSelector('#fieldcode'); need(!(await two.evaluate(() => __game.save.world.net.book)), 'the old field is still there');
    await two.fill('#fieldcode', '12'); await tap(two, 10); need(/six digits/.test(await text(two)), 'short number accepted'); await two.tap('#modal .go'); await wait(two, 400); await two.fill('#fieldcode', String(code)); await tap(two, 10); await wait(two, 300); need(/already produces/.test(await text(two)), 'no reason given: ' + (await text(two)).slice(0, 100)); await two.tap('#modal .go'); await wait(two, 400);
    // The world map knows the field; leaving the game deletes everything
    await p_close(one); await one.tap('#nation [data-do=world]'); await wait(one, 300); need(/Shared field/.test(await text(one)), 'not on the world map'); await inside(one, 'map');
    need(!errors.length, errors.join(' | ')); console.log('fields ok', land ?? '');
  } catch (e) { for (const p of players) await shot(p, 'failed'); console.log('FAILED', e.message.slice(0, 600), errors.join(' | ')); process.exitCode = 1; }
  for (const p of players) { const key = await p.evaluate(() => __game.save.world.net?.key).catch(() => ''); if (key) sql("select public.leave_game(:'k')", { k: key }); }
  await b.close();
})();
async function p_open(p) { await p.tap('#nation [data-do=field]'); await p.waitForSelector('#modal .card'); await p.waitForTimeout(300); }
async function p_close(p) { for (let i = 0; i < 5 && (await p.isVisible('#modal .card')); i++) { await p.tap((await p.isVisible('#modal .x')) ? '#modal .x' : '#modal .go'); await p.waitForTimeout(300); } }
