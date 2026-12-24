// node test/net.js: starts the multiplayer server on a free port and plays a short game against it. Run "npm install" in server first.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), WebSocket = require('../server/node_modules/ws'), { create } = require('../server/server.js');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'golf-')), cfg = { course:1, level:0, tee:1, holes:[0, 1], fill:true }, sleep = ms => new Promise(f => setTimeout(f, ms));
let s, at;
const up = async (o = {}) => { s = create({ data, base:'/golf', grace:50, ...o }); await new Promise(f => s.server.listen(0, '127.0.0.1', f)); at = `http://127.0.0.1:${s.server.address().port}`; };
const post = async (p, b, h = { 'content-type':'application/json' }) => { const r = await fetch(at + '/golf/api/games' + p, { method:'POST', headers:h, body:typeof b === 'string' ? b : JSON.stringify(b) }); return { status:r.status, ...await r.json().catch(() => ({})) }; };
const line = async (code, token, origin = at) => { const w = new WebSocket(at.replace('http', 'ws') + '/golf/ws', { origin }), got = []; w.on('message', d => got.push(JSON.parse(d))); w.on('close', c => w.code = c); w.on('error', () => w.bad = true); await new Promise(f => { w.on('open', f); w.on('error', f); }); if (!w.bad) { w.say = m => w.send(JSON.stringify(m)); w.say({ t:'hi', code, token }); await sleep(60); } w.got = got; w.last = t => got.filter(m => m.t === t).at(-1); return w; };
(async () => {
  await up();
  // the game itself, and nothing else from the disk
  for (const [p, n] of [['/golf/', 200], ['/golf/js/game.js?v=1', 200], ['/golf/css/style.css', 200], ['/golf/server/server.js', 404], ['/golf/js/../server/server.js', 404], ['/golf/js/%2e%2e/README.md', 404], ['/golf/.git/config', 404], ['/', 404], ['/healthz', 200]]) assert.equal((await fetch(at + p)).status, n, p);
  assert.deepEqual(await (await fetch(at + '/golf/api/hello')).json(), { golf:1, v:+/game\.js\?v=(\d+)/.exec(fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'))[1] });
  // creating and joining
  assert.equal((await post('', { name:'A', cfg:{ ...cfg, holes:[99] } })).status, 400); assert.equal((await post('', '{"name":')).status, 400); assert.equal((await post('', { name:'A', cfg }, { 'content-type':'text/plain' })).status, 415);
  const a = await post('', { name:' Anna\u202e<b>\n ', cfg }); assert.match(a.code, /^[A-HJ-NP-Z2-9]{8}$/); assert.equal((await post('/NOTAGAME/join', { name:'x' })).status, 404);
  const b = await post(`/${a.code.toLowerCase()}/join`, { name:'anna<b>' }), c = await post(`/${a.code}/join`, { name:'Cilla' }), wa = await line(a.code, a.token), wb = await line(a.code, b.token); let wc = await line(a.code, c.token);
  assert.deepEqual(wa.last('all').players.map(p => p.name), ['Anna<b>', 'anna<b> 2', 'Cilla']); assert(!JSON.stringify(wa.got).includes(b.token));
  assert((await line(a.code, a.token, 'https://evil.example')).bad); assert.equal((await line(a.code, 'x'.repeat(24))).code, 4004);
  // messages made to break it
  for (const code of [{ toString:null, valueOf:null }, null, 7, [[]]]) { assert.equal((await line(code, a.token)).code, 4004); } assert.equal((await line(a.code, { length:24 })).code, 4004); wb.say({ t:{ toString:null } }); wb.say({ t:'me', scores:{ length:1 } }); await sleep(30); assert.equal((await fetch(at + '/healthz')).status, 200);
  { const z = await post('', { name:'Z', cfg }), wz = await line(z.code, z.token); wz.say({ t:'start' }); await sleep(40); assert.equal(wz.last('all').started, false); wz.say({ t:'leave' }); await sleep(40); assert(!s.games.has(z.code)); }
  // the one who leaves the waiting room makes room, and only the host starts
  wb.say({ t:'leave' }); await sleep(50); wc.say({ t:'start' }); await sleep(50); assert.equal(wa.last('all').started, false); wa.say({ t:'start' }); await sleep(50); assert.deepEqual(wc.last('all').players.map(p => p.id), [0, 1]); assert.equal(wc.last('all').started, true); assert.equal(wa.last('all').seed, wc.last('all').seed); assert.equal((await post(`/${a.code}/join`, { name:'D' })).status, 409);
  // scores, and what must not count
  wa.say({ t:'me', scores:[4], log:[{ p:2, g:1, x:0, evil:'<b>' }], strokes:1, ball:[3, 4] }); await sleep(50); assert.deepEqual(wc.last('p').p, { id:0, name:'Anna<b>', on:true, scores:[4], strokes:1, ball:[3, 4] });
  wa.say({ t:'me', scores:[], log:[], strokes:2, ball:null }); wa.say({ t:'me', scores:[4, 'x'], strokes:0 }); wa.say({ t:'me', scores:[4, 4, 4], strokes:0 }); await sleep(50); assert.deepEqual(s.games.get(a.code).players[0].scores, [4]);
  wa.say({ t:'cpu', i:1, rival:3, score:5 }); wc.say({ t:'cpu', i:1, rival:3, score:9 }); wa.say({ t:'cpu', i:0, rival:0, score:5 }); await sleep(50); assert.deepEqual(wc.last('cpu'), { t:'cpu', i:1, rival:3, score:5 }); assert.deepEqual(s.games.get(a.code).cpu, { 3:[null, 5] });
  // shots are passed on to the others, but not saved, too long or too fast
  { const n = wa.got.length; wa.say({ t:'shot', i:0, d:'[1]' }); wa.say({ t:'shot', i:0, d:'[2]' }); wc.say({ t:'shot', i:9, d:'[3]' }); wc.say({ t:'shot', i:0, d:'x'.repeat(14001) }); wc.say({ t:'shot', i:0, d:{ a:1 } }); await sleep(60); assert.deepEqual(wc.got.filter(m => m.t === 'shot'), [{ t:'shot', id:0, i:0, d:'[1]' }]); assert.equal(wa.got.length, n); assert(!JSON.stringify(s.games.get(a.code)).includes('[1]')); }
  // someone who does not read gets no more shots, and then loses the line. The limits are set below zero, so that everyone counts as slow
  for (const limit of [{ slow:-1 }, { full:-1 }]) { const was = at, old = s; await up({ data:fs.mkdtempSync(path.join(os.tmpdir(), 'golf-')), limit }); const x = await post('', { name:'X', cfg }), y = await post(`/${x.code}/join`, { name:'Y' });
    const wx = await line(x.code, x.token), wy = await line(x.code, y.token); await sleep(60); if (limit.full) assert.equal(wx.code, 1006); else { wx.say({ t:'start' }); await sleep(40); wx.say({ t:'shot', i:0, d:'[1]' }); wx.say({ t:'me', scores:[], log:[], strokes:1, ball:[3, 4] }); await sleep(60); assert(wy.last('p')); assert(!wy.last('shot')); } await s.stop(); s = old; at = was; }
  // away, a restart of the server, and back again
  wc.close(); await sleep(150); assert.equal(wa.last('all').players[1].on, false); await s.stop(); await up(); wc = await line(a.code, a.token); { const m = wc.last('all'); assert.deepEqual([m.you, m.started, m.players[0].scores, m.log, m.cpu], [0, true, [4], [{ p:2, g:1, x:0 }], { 3:[null, 5] }]); }
  const twin = await line(a.code, a.token); assert.equal(wc.code, 4009); for (let i = 0; i < 40; i++) twin.say({ t:'x' }); await sleep(80); assert.equal(twin.code, 4008); const big = await line(a.code, a.token); big.send('x'.repeat(20000)); await sleep(80); assert.equal(big.code, 1009);
  // limits and HTTPS
  await s.stop(); await up({ limit:{ creates:2, misses:3 }, origin:'https://golf.example' }); const codes = []; for (let i = 0; i < 3; i++) codes.push((await post('', { name:'A', cfg })).status); assert.deepEqual(codes, [200, 200, 429]); for (let i = 0; i < 3; i++) await post('/NOTAGAME/join', {}); assert.equal((await post('/NOTAGAME/join', {})).status, 429);
  { const r = await fetch(at + '/golf/', { headers:{ 'x-forwarded-proto':'http' }, redirect:'manual' }); assert.equal(r.status, 308); assert.equal(r.headers.get('location'), 'https://golf.example/golf/'); }
  await s.stop(); for (const f of fs.readdirSync(data)) fs.rmSync(path.join(data, f)); await up({ limit:{ own:2, each:2 } }); { const m = []; for (let i = 0; i < 3; i++) m.push(await post('', { name:'A', cfg })); assert.deepEqual(m.map(q => q.status), [200, 200, 429]); const w = []; for (let i = 0; i < 2; i++) w.push(await line(m[i].code, m[i].token)); assert((await line(m[0].code, m[0].token)).bad); w[0].close(); await sleep(60); assert(!(await line(m[0].code, m[0].token)).bad); }
  await s.stop(); await up({ limit:{ games:2 } }); assert.equal((await post('', { name:'A', cfg })).status, 429); { const o = [...s.games.values()][0]; o.at -= 3600e3; assert.equal((await post('', { name:'A', cfg })).status, 200); assert(!s.games.has(o.code)); assert.equal(s.games.size, 2); }
  await s.stop(); fs.rmSync(data, { recursive:true }); console.log('multiplayer server ok');
})().catch(e => { console.error(e); process.exit(1); });
