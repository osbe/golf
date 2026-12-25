// node test/link.js: linked devices: codes that work once, rounds that go from one device to another, which copy counts, and what must not work. Run "npm install" in server first.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert'), { create } = require('../server/server.js');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'golf-')), read = f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8');
let s, at, t = Date.now(); const up = async (o = {}) => { s = create({ data, now:() => t, ...o }); await new Promise(f => s.server.listen(0, '127.0.0.1', f)); at = `http://127.0.0.1:${s.server.address().port}/`; };
const post = async (p, b) => { const r = await fetch(at + 'api/devices' + p, { method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify(b) }); return { status:r.status, ...await r.json().catch(() => ({})) }; };
// A browser with its own storage, and only the parts of the game that need no screen
const device = (ua, mem = {}, v = 70) => {
  const st = { getItem:k => mem[k] ?? null, setItem:(k, q) => mem[k] = String(q), removeItem:k => delete mem[k] }, doc = { visibilityState:'visible', currentScript:{ src:'net.js?v=' + v }, addEventListener() {} }, prefs = { name:ua };
  const G = new Function('localStorage', 'document', 'navigator', 'location', 'window', 'addEventListener', 'fetch', 'setInterval', 'WebSocket', 'G0', ['book', 'net'].map(read).join('\n').replace(/^/, 'const G = G0;\n') + '\nG.net.on = true;\n' + read('link') + '\nreturn G;')(st, doc, { userAgent:ua }, { protocol:'http:', href:at }, {}, () => {}, (u, o) => fetch(at + u, o), () => {}, null, { COURSES:Array.from({ length:10 }, () => ({})), TEES:[1, 2, 3, 4, 5], RIVALS:[1, 2, 3, 4, 5, 6] });
  G.link.prefs = { get:() => ({ ...prefs }), put:o => Object.assign(prefs, o) }; return { ...G, B:G.book, K:G.link, prefs, mem, took:[] };
};
const round = (id, n, o = {}) => ({ id, course:4, tee:1, level:1, mode:0, holes:Array.from({ length:18 }, (_, i) => i), i:n, players:[{ id:0, name:'Åsa', cpu:false, scores:Array(n).fill(4), log:Array(n).fill({ p:2 }), strokes:0, holed:false, ball:{ x:0, z:0 } }], won:[], seed:5, ...o });
const hit = (r, k) => ({ ...r, players:[{ ...r.players[0], strokes:k }] }), both = async (...d) => { for (const q of [...d, ...d]) await q.K.sync(); };
(async () => {
  await up(); const pc = device('Windows NT'), phone = device('iPhone');
  pc.B.save(round('r1', 3)); pc.B.finish(round('r2', 18)); phone.B.finish(round('r3', 18)); pc.prefs.name = 'Oskar';
  // linking: the code works once, and the rounds of both are put together
  await pc.K.begin(); const c = await pc.K.code(); assert(pc.K.is(c.code)); await phone.K.use(pc.K.nice(c.code).toLowerCase()); await both(pc, phone);
  for (const d of [pc, phone]) { assert.deepEqual(d.B.all().map(r => r.id).sort(), ['r1', 'r2', 'r3']); assert.deepEqual(d.K.info().devices.map(p => p.name), ['Windows PC', 'iPhone']); } assert.equal(phone.prefs.name, 'Oskar', 'the choices come from the first one'); assert.equal(phone.B.open()[0].open.players[0].name, 'Åsa');
  const third = device('Android Mobile'); await assert.rejects(third.K.use(c.code), { status:404 }); await assert.rejects(phone.K.use('DABCDEFGH'), /already linked/);
  // a round goes on where the other one stopped, whichever way
  phone.K.took = ids => phone.took.push(...ids); pc.K.took = ids => pc.took.push(...ids);
  pc.B.save(hit(round('r1', 3), 2)); await both(pc, phone); assert.equal(phone.B.get('r1').open.players[0].strokes, 2); assert.deepEqual(phone.took, ['r1']); phone.B.save(round('r1', 4)); await both(phone, pc); assert.equal(pc.B.get('r1').open.i, 4); assert.deepEqual(pc.took, ['r1']);
  pc.B.save(hit(round('r1', 3), 9)); assert.equal(pc.B.get('r1').open.i, 4, 'an old copy never takes the place of one that has come further');
  // both without a connection: the one that has come furthest counts, also when it was played first
  phone.net.on = pc.net.on = false; phone.B.save(round('r1', 7)); await new Promise(f => setTimeout(f, 5)); pc.B.save(round('r1', 5)); phone.net.on = pc.net.on = true; await both(pc, phone); for (const d of [pc, phone]) assert.equal(d.B.get('r1').open.i, 7);
  // finished beats open, and deleted beats both
  phone.B.finish(round('r1', 18)); await both(phone, pc); assert(pc.B.get('r1').done); assert(!pc.B.open().length); pc.B.remove('r3'); await both(pc, phone); assert(!phone.B.done().some(r => r.id === 'r3')); phone.prefs.name = 'Kim'; await both(phone, pc); assert.equal(pc.prefs.name, 'Kim');
  // a monthly tour: nothing before it is finished, and then as an ordinary tournament. Nothing at all about online games before they are over
  const lg = { mode:3, n:18, champ:'-', field:[{ name:'Alva', rival:0, scores:Array(18).fill(4) }], league:{ code:'TABCDEFGH', month:'2027-01', k:0 } }, id = 'mTABCDEFGH-2027-01-0'; pc.B.save(round(id, 3, lg)); await both(pc, phone); assert(!phone.B.get(id)); pc.B.finish(round(id, 18, lg)); await both(pc, phone); assert(phone.B.get(id).done && !phone.B.get(id).league); assert(pc.B.get(id).league, 'the first one keeps its own'); phone.B.remove(id); await both(phone, pc); assert(pc.B.get(id).done);
  // nothing is sent twice, and it is all there after a restart
  const rev = s.devices.all.values().next().value.rev; await both(pc, phone); assert.equal(s.devices.all.values().next().value.rev, rev); await s.stop(); await up(); pc.B.finish(round('r5', 18)); await both(pc, phone); assert(phone.B.get('r5'));
  const file = fs.readdirSync(data + '/devices').map(f => fs.readFileSync(data + '/devices/' + f, 'utf8')).join(); for (const d of [pc, phone]) assert(!file.includes(d.K.info().key), 'the keys are not in the files');
  // the server has lost something: the devices bring it back
  { const g = s.devices.all.values().next().value; g.rev = 1; for (const k in g.items) delete g.items[k]; await both(pc, phone); assert(g.items.r2 && g.items.r1 && g.items.r5); }
  // what comes in is looked at: rounds that can't be shown, or that carry anything but plain words, are left out
  const key = phone.K.info().key, evil = '<img src=x onerror=1>', send = (o, k = 1) => post('/sync', { key, since:0, items:[{ id:o.id, k, f:0, at:t, d:JSON.stringify({ at:t, ...o }) }] }), whole = (id, o) => ({ ...round(id, 18), done:1, ...o });
  for (const [i, o] of [{ course:77 }, { course:evil }, { holes:[evil] }, { level:7 }, { champ:evil }, { players:[] }, { players:[{ id:0, name:'x', scores:[evil] }] }, { mode:3, n:18 }, { tour:{ id:evil, k:0, list:[1] } }, { mode:3, n:18, field:[], po:[[['a', evil]]] }, { extra:{ '<b>':1 } }].entries()) assert.equal((await send(whole('bad' + i, o))).status, 200);
  await post('/sync', { key, since:0, items:[{ id:'bad99', k:1, f:0, at:t, d:'{not json' }] }); await send(whole('good1', { players:[{ id:0, name:'<b>', scores:Array(18).fill(4), log:[] }] })); await pc.K.sync(); assert.deepEqual(pc.B.all().map(r => r.id).filter(q => /bad|good/.test(q)), ['good1']); assert(pc.K.on());
  for (const b of [{ since:-1, items:[] }, { since:0 }, { since:0, items:[{ id:'__proto__', k:0, f:0, at:1, d:'' }] }, { since:0, items:[{ id:'a', k:3, f:0, at:1, d:'' }] }, { since:0, items:Array(101).fill({ id:'a', k:0, f:0, at:1, d:'' }) }]) assert.equal((await post('/sync', { key, ...b })).status, 400);
  for (const k of ['x', '', null, { length:3 }, undefined]) assert.equal((await post('/sync', { key:k, since:0, items:[] })).status, 403); assert.equal((await fetch(at + 'api/devices/sync')).status, 405); assert.equal((await post('/nothing', {})).status, 404);
  // a code is over after ten minutes, and a new one replaces it. A recovery code lasts until the next
  const c1 = (await pc.K.code()).code, c2 = (await pc.K.code()).code; await assert.rejects(third.K.use(c1)); t += 11 * 60e3; await assert.rejects(third.K.use(c2)); const r1 = (await pc.K.recover()).code, r2 = (await pc.K.recover()).code; assert.equal(r2.length, 16); await assert.rejects(third.K.use(r1)); await third.K.use(r2); assert(third.B.get('r2')); assert.equal(third.K.info().devices.length, 3);
  // removed: that device is out, and keeps what it has. Unlinked and deleted
  await pc.K.remove(third.K.info().you); await third.K.sync(); assert(!third.K.on() && third.B.get('r2')); await phone.K.remove(phone.K.info().you); assert(!phone.K.on()); await pc.K.erase(); assert(!pc.K.on() && !s.devices.all.size && !s.devices.used()); await assert.rejects(phone.K.use(r2)); assert(!fs.readdirSync(data + '/devices').length);
  // limits: room, devices, wrong codes, and boxes that nobody uses
  await s.stop(); await up({ limit:{ box:5000, devices:2, misses:3 } }); await pc.K.begin(); for (let i = 0; i < 12; i++) { pc.B.finish(round('f' + String(i).padStart(2, 0), 18)); await new Promise(f => setTimeout(f, 2)); } await both(pc); const g = s.devices.all.values().next().value; assert(s.devices.used() <= 5000 && g.items.f11 && !g.items.f00, 'the oldest go when it is full'); assert(pc.B.get('f00'), 'but not from the device');
  await phone.K.use((await pc.K.code()).code); await assert.rejects(third.K.use((await pc.K.code()).code), { status:409 }); for (let i = 0; i < 3; i++) await post('/use', { code:'DAAAAAAAA' }); assert.equal((await post('/use', { code:'DAAAAAAAA' })).status, 429);
  t += 300 * 864e5; s.devices.sweep(); assert.equal(s.devices.all.size, 1); t += 66 * 864e5; s.devices.sweep(); assert.equal(s.devices.all.size, 0, 'forgotten after a year'); await s.stop();
  await up({ limit:{ space:2000 } }); const d = device('Mac'); await d.K.begin(); for (let i = 0; i < 6; i++) d.B.finish(round('s' + i, 18)); await d.K.sync(); assert.match(d.K.note, /no more room/); assert(d.B.get('s5')); t += 15 * 864e5; s.devices.sweep(); assert(!s.devices.all.size, 'one device alone: two weeks'); await s.stop();
  // the QR code: the right size, the corners, and nothing for a text that is too long
  const Q = new Function('G', read('qr') + '\nreturn G.qr;')({}); assert.deepEqual([17, 18, 40, 100].map(n => Q('a'.repeat(n)).length), [21, 25, 29, 37]); assert.equal(Q('a'.repeat(107)), null); assert(Q('x')[0].slice(0, 7).every(Boolean));
  fs.rmSync(data, { recursive:true }); console.log('linked devices ok');
})().catch(e => { console.error(e); process.exit(1); });
