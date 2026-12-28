// Two made-up players on the real server: join, save, see, like, gift, leave. Both are deleted at the end. node tests/live.cjs
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../src/neighbours.ts'), 'utf8'), url = src.match(/https:\/\/[a-z]+\.supabase\.co/)[0], key = src.match(/sb_publishable_\w+/)[0], { execFileSync } = require('child_process');
// curl, because it knows the proxy of the test computer
const raw = (p, body, extra = []) => { const out = execFileSync('curl', ['-sS', '-m', '20', '-w', '\n%{http_code}', '-H', `apikey: ${key}`, '-H', 'Content-Type: application/json', '-H', 'Origin: https://example.org', ...extra, ...(body ? ['-d', JSON.stringify(body)] : []), `${url}/rest/v1/${p}`], { encoding: 'utf8' }), i = out.lastIndexOf('\n'); return { code: +out.slice(i + 1), text: out.slice(0, i) }; };
const call = (fn, body) => { const r = raw(`rpc/${fn}`, body); if (r.code >= 300) throw Error(`${fn}: ${r.code} ${r.text}`); return r.text ? JSON.parse(r.text) : null; }, refused = (fn, body) => { const r = raw(`rpc/${fn}`, body); need(r.code >= 400, `${fn} was not refused`); return JSON.parse(r.text).message; }, need = (ok, t) => { if (!ok) throw Error(t); };
const secret = () => require('crypto').randomBytes(32).toString('hex'), one = secret(), two = secret(), town = { l: [[0, 2, 1, 0, 0]], e: [[0, 4.5, 24, 0]], h: [0, 0, 0], p: [-2, 2], g: [], d: 3 };
let failed = null;
try {
  const a = call('join_game', { secret: one, a: 1, b: 2 }), b = call('join_game', { secret: two, a: 3, b: 4 }); need(a.tag >= 10 && a.tag <= 99, 'tag');
  need(call('save_town', { secret: two, town, level: 4, done: 3 }) === true, 'not saved'); need(call('save_town', { secret: two, town, level: 4, done: 3 }) === false, 'saved twice in 20 seconds');
  need(Array.isArray(call('list_towns', { secret: one })), 'no list'); need(JSON.stringify(call('see_town', { secret: one, town: b.id }).town.l) === JSON.stringify(town.l), 'town changed on the way');
  need(call('like_town', { secret: one, town: b.id }) === 1 && call('like_town', { secret: one, town: b.id }) === 1, 'likes'); need(call('give_gift', { secret: one, town: b.id }) === true && call('give_gift', { secret: one, town: b.id }) === false, 'gifts'); const g = call('take_gifts', { secret: two }); need(g.likes === 1 && g.from.length === 1 && call('take_gifts', { secret: two }).from.length === 0, 'gifts count twice');
  console.log('refused:', refused('save_town', { secret: one, town: { l: '<b>' }, level: 1, done: 1 }), '|', refused('list_towns', { secret: secret() }), '|', refused('me', { secret: one }));
  need(raw('players?select=*').code >= 400, 'the table can be read'); need(raw('players?select=*', null, ['-H', 'Accept-Profile: game']).code >= 400, 'the table can be read through its schema');
} catch (e) { failed = e.message; }
for (const secret of [one, two]) raw('rpc/leave_game', { secret });
console.log(failed ? `FAILED ${failed}` : 'live ok'); process.exitCode = failed ? 1 : 0;
