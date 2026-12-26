// node test/backup.js
// Copies a server's data with server/backup.sh while it runs, unpacks the copy somewhere else and starts a server on it.
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), { create } = require('../server/server.js');
const top = fs.mkdtempSync(path.join(os.tmpdir(), 'golf-backup-')), dir = n => { const d = path.join(top, n); fs.mkdirSync(d, { recursive:true }); return d; }; let bad = 0;
const is = (ok, what) => { console.log(ok ? 'ok ' : 'BAD', what); if (!ok) bad++; };
const copy = (data, to, keep = 30) => spawnSync('sh', [path.join(__dirname, '../server/backup.sh')], { env:{ ...process.env, DATA:data, BACKUP:to, KEEP:keep }, encoding:'utf8' });
(async () => {
  const data = dir('data'), to = dir('copies'), back = dir('back'), s = create({ data }); await new Promise(f => s.server.listen(0, '127.0.0.1', f));
  const post = (u, b) => fetch(`http://127.0.0.1:${s.server.address().port}/api/${u}`, { method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify(b) }).then(r => r.json());
  const game = await post('games', { name:'Kim', cfg:{ course:1, level:1, tee:1, holes:[0, 1, 2] } }), tour = await post('tours', { name:'Kim', cfg:{ level:1, tee:1, rounds:1, list:[1, 2, 3] } }), box = await post('devices', { name:'Phone' });
  await new Promise(f => setTimeout(f, 3500));   // the server saves every third second
  fs.writeFileSync(path.join(data, 'HALF.json.tmp'), '{'); for (let d = 1; d < 10; d++) fs.writeFileSync(path.join(to, `golf-2020-01-0${d}.tar.gz`), ''); fs.writeFileSync(path.join(to, 'something-else.txt'), '');
  let r = copy(data, to, 5); is(r.status === 0, 'a copy is made while the server runs: ' + (r.stdout + r.stderr).trim().replace(top, ''));
  const health = async () => (await (await fetch(`http://127.0.0.1:${s.server.address().port}/api/health`)).json()).backup, stamp = path.join(data, '.backup'); is(await health() === 0, 'the server knows that there is a new copy'); fs.utimesSync(stamp, new Date(), new Date(Date.now() - 31.5 * 36e5)); is(await health() === 31, 'and how old it is');
  is(copy(data, path.join(top, 'gone')).status !== 0 && await health() === 31, 'a copy that fails does not count');
  const all = fs.readdirSync(to), mine = all.filter(f => /^golf-/.test(f)).sort(); is(mine.length === 5 && mine[0] === 'golf-2020-01-06.tar.gz' && all.includes('something-else.txt'), 'the five latest are kept, and other files are left alone');
  is(copy(data, to, 5).status === 0 && fs.readdirSync(to).length === all.length, 'a second time the same day replaces the first');
  is((fs.statSync(path.join(to, mine.at(-1))).mode & 0o77) === 0, 'nobody else can read the copy');
  fs.writeFileSync(path.join(dir('empty'), '.backup'), ''); is(copy(dir('empty'), to, 1).status !== 0 && fs.readdirSync(to).length === all.length, 'an empty folder is an error, and removes nothing');
  await s.stop(); r = spawnSync('tar', ['-xzf', path.join(to, mine.at(-1)), '-C', back]); is(r.status === 0 && !fs.existsSync(path.join(back, 'HALF.json.tmp')) && !fs.existsSync(path.join(back, '.backup')), 'it unpacks, without half written files');
  const n = create({ data:back }); is(n.games.has(game.code) && [...n.tours.all.values()].length === 1 && !!tour.code && n.devices.all.size === 1 && !!n.devices.find(box.key), 'a server on the copy knows the game, the tour and the linked device'); await n.stop();
  fs.rmSync(top, { recursive:true }); console.log('bad', bad); process.exit(bad ? 1 : 0);
})();
