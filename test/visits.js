// node test/visits.js: visits are counted once a day, without anything that tells who it was, and only the owner's link shows them. Run "npm install" in server first.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), { execFileSync } = require('child_process'), { create } = require('../server/server.js');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'golf-')); let s, at, t = Date.parse('2026-12-26T12:00Z');
const up = async (o = {}) => { s = create({ data, proxy:true, now:() => t, ...o }); await new Promise(f => s.server.listen(0, '127.0.0.1', f)); at = `http://127.0.0.1:${s.server.address().port}/`; };
const post = async (p, b, ip = '10.1.1.1', ua = 'Chrome') => { const r = await fetch(at + 'api/' + p, { method:'POST', headers:{ 'content-type':'application/json', 'x-forwarded-for':ip, 'user-agent':ua }, body:JSON.stringify(b) }); return { status:r.status, ...await r.json().catch(() => ({})) }; };
(async () => {
  await up(); const key = fs.readFileSync(data + '/visits-key.txt', 'utf8').trim(), look = async () => (await post('visits', { key }, '10.9.9.9')).days; assert(key.length >= 32); assert.equal(fs.statSync(data + '/visits-key.txt').mode & 0o77, 0);
  // once a day for each browser, with where it came from
  await post('visit', { t:'hi', phone:true, from:'www.facebook.com' }); await post('visit', { t:'hi', phone:true, from:'www.facebook.com' }); await post('visit', { t:'hi', from:'' }, '10.1.1.1', 'Firefox'); await post('visit', { t:'hi', from:'<b>x</b>' }, '10.1.1.2');
  await post('visit', { t:'start', course:4, kind:'solo' }); await post('visit', { t:'end', course:4 }); await post('visit', { t:'start', course:4, kind:'evil' }, '10.1.1.3');
  let d = (await look())['2026-12-26']; assert.deepEqual(d, { v:4, p:1, from:{ 'facebook.com':1 }, start:{ 4:2 }, end:{ 4:1 }, kind:{ solo:1 }, no:0, bad:0 });
  for (const b of [null, {}, { t:'x' }, { t:'start' }, { t:'start', course:'__proto__' }, { t:'end', course:100 }]) assert.equal((await post('visit', b)).status, 400); assert.deepEqual((await look())['2026-12-26'], d, 'nonsense changes nothing');
  // a new day, by the clock in Sweden, and a year at most
  t = Date.parse('2026-12-26T23:30Z'); await post('visit', { t:'hi' }); assert.equal((await look())['2026-12-27'].v, 1);
  // nobody else gets in, and guessing is stopped. What limits stop is counted
  for (const k of [undefined, '', 'x', key.slice(1), key.slice(1) + 'x', [key]]) assert.equal((await post('visits', { key:k }, '10.2.2.2')).status, 403); for (let i = 0; i < 60; i++) await post('visits', { key:'x' }, '10.2.2.2'); assert.equal((await post('visits', { key }, '10.2.2.2')).status, 429); assert((await look())['2026-12-27'].no > 0);
  for (let i = 0; i < 301; i++) await post('visit', { t:'hi' }, '10.3.3.3', 'bot' + i); assert.equal((await post('visit', { t:'hi' }, '10.3.3.3')).status, 429, 'one address cannot fill the numbers');
  for (let i = 0; i < 40; i++) await post('visit', { t:'hi', from:`s${i}.example.com` }, '10.4.4.' + i); assert.equal(Object.keys((await look())['2026-12-27'].from).length, 31);
  const page = await fetch(at + 'visits'); assert.equal(page.status, 200); assert(!(await page.text()).includes(key)); assert.equal((await fetch(at + 'data/visits.json')).status, 404); assert.equal((await fetch(at + 'server/visits.html')).status, 404);
  // who plays right now: each once, by the way they play, and gone when they have been quiet for a while. It is never saved
  { const n = k => +new RegExp(`golf_playing\\{kind="${k}"\\} (\\d+)`).exec(s.metrics())[1], before = await look(); for (const [k, ip] of [['solo', '10.5.0.1'], ['solo', '10.5.0.1'], ['net', '10.5.0.2'], ['evil', '10.5.0.3']]) assert.equal((await post('visit', { t:'on', course:4, kind:k }, ip)).status, 200); assert.deepEqual(['solo', 'net', 'month'].map(n), [2, 1, 0]); assert.deepEqual(await look(), before); t += 100e3; await post('visit', { t:'on', course:4, kind:'solo' }, '10.5.0.1'); t += 100e3; assert.deepEqual(['solo', 'net'].map(n), [1, 0]); }
  // the same numbers for Grafana, in a form it can read, and not on the game's own port
  { const m = s.metrics(); assert(m.endsWith('\n')); for (const l of m.trim().split('\n')) assert(/^(# (HELP|TYPE) golf_\w+ .+|golf_\w+(\{kind="\w+"\})? \d+)$/.test(l), l); assert(m.includes(`golf_visitors_total ${(await look())['2026-12-27'].v}\n`)); assert(!m.includes('10.')); assert.equal((await fetch(at + 'metrics')).status, 404); }
  // it is there after a restart, with no address, browser or hash in it, and the link still works
  const was = await look(); await s.stop(); const file = fs.readFileSync(data + '/visits.json', 'utf8'); for (const q of ['10.1.', 'Chrome', 'Firefox', key, 'bot1']) assert(!file.includes(q)); await up(); assert.deepEqual(await look(), was);
  assert.equal(execFileSync(process.execPath, [path.join(__dirname, '../server/visits.js')], { env:{ ...process.env, DATA:data, ORIGIN:'https://example.org', BASE:'/golf' }, encoding:'utf8' }).trim(), 'https://example.org/golf/visits#' + key);
  await s.stop(); fs.writeFileSync(data + '/visits.json', JSON.stringify(Object.fromEntries(Array.from({ length:500 }, (_, i) => [new Date(Date.parse('2025-06-01') + i * 864e5).toISOString().slice(0, 10), { v:1 }])))); await up(); await post('visit', { t:'hi' }); assert(Object.keys(await look()).length <= 367);
  await s.stop(); fs.writeFileSync(data + '/visits.json', '{oops'); await up(); await post('visit', { t:'hi' }); assert.equal(Object.keys(await look()).length, 1); assert(fs.existsSync(data + '/visits.json.bad'));
  await s.stop(); fs.rmSync(data, { recursive:true }); console.log('visits ok');
})().catch(e => { console.error(e); process.exit(1); });
