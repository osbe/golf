// The multiplayer server: hands out the game itself, creates and joins games over HTTP, and keeps a WebSocket open to each player.
// It never works out a shot. Every browser plays its own round and tells the rest how it stands.
// PORT: where to listen. BASE: the path the game lives under, such as /golf. DATA: the folder for saved games.
// ORIGIN: the public address, such as https://example.org. When it is set, plain HTTP is sent on to it and files may be cached.
// METRICS: a second port with numbers for Grafana. Keep it away from the internet: it has no lock.
// PROXY=1: behind a reverse proxy, so take the visitor's address from X-Forwarded-For.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { WebSocketServer } = require('ws'), monthly = require('./tours.js'), linked = require('./devices.js'), clubhouse = require('./club.js'), counter = require('./visits.js');
const HOUR = 3600e3, DAY = 24 * HOUR;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no I, O, 0 or 1. 32 letters, so a random byte picks one evenly
const LIMIT = { players:7, games:300, creates:30, own:20, misses:60, sockets:300, each:60, body:2048, message:16384, rate:20, slow:65536, full:262144, tours:300, members:30, asks:1500, boxes:500, devices:10, box:1e6, space:4e7, share:8e6, sync:300000, syncs:6000, names:300, visits:300, signs:3000 };   // creates an hour and wrong codes in ten minutes, from one address. own and each: games alive and open sockets from one address. rate: messages a second. slow and full: bytes waiting for someone who does not read them, before shots are left out and before the line is cut. box and space: bytes for one player's linked devices, and for all of them. share: the same for those begun from one address. sync: bytes in one message from them
const TYPES = { html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8', css:'text/css; charset=utf-8', png:'image/png', woff2:'font/woff2', webmanifest:'application/manifest+json; charset=utf-8' };

const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, isNum = (v, m) => typeof v === 'number' && Math.abs(v) <= m;
const cleanName = (v, n = 14, none = 'Player') => (typeof v === 'string' ? v : '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, n).trim() || none;
const cleanCode = v => (typeof v === 'string' ? v : '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const cleanConfig = c => {          // what the host chose, or null
  if (!c || !isInt(c.course, 0, 99) || !isInt(c.level, 0, 2) || !isInt(c.tee, 0, 9) || !Array.isArray(c.holes) || !isInt(c.holes.length, 1, 72) || !c.holes.every(h => isInt(h, 0, 17))) return null;
  return { course:c.course, level:c.level, tee:c.tee, holes:[...c.holes], fill:!!c.fill };
};
const cleanLog = l => { if (!l || typeof l !== 'object') return null; const o = {}; for (const k of 'pfgxd') if (isNum(l[k], 1e4)) o[k] = l[k]; return o; };

// The address a limit counts for. A home gets a whole /64 of IPv6 addresses, so those are one
const network = ip => { if (!ip.includes(':')) return ip; const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip); if (v4) return v4[1]; const [a, b] = ip.split('%')[0].toLowerCase().split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : []; return (b === undefined ? l : [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill('0'), ...r]).slice(0, 4).map(h => h.replace(/^0+(?=.)/, '')).join(':'); };

const create = ({ root = path.join(__dirname, '..'), data = path.join(__dirname, 'data'), base = '', origin = '', proxy = false, limit = {}, grace = 20000, now } = {}) => {
  const max = { ...LIMIT, ...limit }, games = new Map(), sockets = new Map(), makers = new WeakMap();   // sockets: player -> the open connection. makers: game -> the address it came from, never saved
  fs.mkdirSync(data, { recursive:true });

  // ---- Saved games ---- one file each
  const file = g => path.join(data, g.code + '.json'), dirty = new Set();
  const write = () => { for (const g of dirty) { try { fs.writeFileSync(file(g) + '.tmp', JSON.stringify(g)); fs.renameSync(file(g) + '.tmp', file(g)); dirty.delete(g); } catch (e) { console.error('Could not save', e.message); } } };
  const touch = g => { g.at = Date.now(); dirty.add(g); };
  const drop = g => { games.delete(g.code); dirty.delete(g); for (const p of g.players) sockets.get(p)?.close(4004, 'gone'); fs.rmSync(file(g), { force:true }); };
  const old = g => Date.now() - g.at > (g.started ? 14 * DAY : DAY);
  for (const f of fs.readdirSync(data)) if (/^[A-Z0-9]+\.json$/.test(f)) try { const g = JSON.parse(fs.readFileSync(path.join(data, f), 'utf8')); for (const p of g.players) p.on = false; games.set(g.code, g); } catch (e) { console.error('Skipped', f, e.message); }

  const club = clubhouse({ file:path.join(data, 'club.json'), now });   // see club.js
  const visits = counter({ dir:data, now });   // see visits.js
  const tours = monthly({ dir:path.join(data, 'tours'), max, cleanName, club, now });   // see tours.js
  const devices = linked({ dir:path.join(data, 'devices'), max, cleanName, club, now });   // see devices.js
  for (const g of games.values()) for (const p of g.players) club.game(g, p); for (const g of tours.all.values()) for (const p of g.members) for (const [m, q] of Object.entries(g.months)) for (const k in q.res[p.id]) club.tour(g, p, m, k); for (const g of devices.all.values()) for (const id in g.items) if (g.items[id].k === 1) club.item(g.id, id, g.items[id]);   // what was finished before the clubhouse was there. Nothing is counted twice
  const idle = () => { let o = null; for (const g of games.values()) if (!g.players.some(p => sockets.has(p) || p.scores.length || p.strokes) && Date.now() - g.at > HOUR / 6 && (!o || g.at < o.at)) o = g; return o; };   // the oldest game nobody has played or is in: the first to go when it gets full

  // ---- Limits ----
  const counts = new Map();
  const count = (kind, ip, span, add = 1) => { const k = kind + ip, now = Date.now(); let c = counts.get(k); if (!c || c.end < now) counts.set(k, c = { n:0, end:now + span }); return c.n += add; };
  const from = req => network(proxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress || '');

  // ---- Telling the players ----
  const tell = (p, m) => { const s = sockets.get(p); if (s?.readyState !== 1) return; if (s.bufferedAmount > max.full) return s.terminate(); if (m.t === 'shot' && s.bufferedAmount > max.slow) return; s.send(JSON.stringify(m)); };
  const seen = p => ({ id:p.id, name:p.name, on:p.on, scores:p.scores, strokes:p.strokes, ball:p.ball });
  const everyone = g => { for (const p of g.players) tell(p, { t:'all', code:g.code, cfg:g.cfg, seed:g.seed, started:g.started, you:p.id, log:p.log, air:p.air || null, cpu:g.cpu, players:g.players.map(seen) }); };
  const others = (g, me, m) => { for (const p of g.players) if (p !== me) tell(p, m); };
  const join = (g, name) => {
    let n = cleanName(name), k = 2; const base = n; while (g.players.some(p => p.name.toLowerCase() === n.toLowerCase())) n = base.slice(0, 12) + ' ' + k++;
    const p = { id:g.players.reduce((a, q) => Math.max(a, q.id + 1), 0), name:n, u:crypto.randomBytes(6).toString('hex'), token:crypto.randomBytes(18).toString('base64url'), on:false, scores:[], log:[], strokes:0, ball:null }; g.players.push(p); touch(g); return p;
  };

  // ---- HTTP ----
  const cache = new Map();
  // What a browser may do with what comes from here: run and fetch the game's own files, and nothing else. A script inside a page is known by its hash, so one that somebody has sneaked in does not run.
  const rules = (hashes = []) => `default-src 'none'; script-src ${["'self'", ...hashes].join(' ')}; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; manifest-src 'self'; connect-src 'self'${origin ? ' ' + origin.replace(/^http/, 'ws') : ''}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;   // the address with ws: older Safari does not count it as 'self'
  const inside = raw => [...raw.toString().matchAll(/<script>([^]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
  const serve = (req, res, name) => {
    const f = path.join(root, name); let st; try { st = fs.statSync(f); } catch { return reply(res, 404, { error:'Not found' }); }
    let c = cache.get(name); if (c?.at !== st.mtimeMs) { const raw = fs.readFileSync(f); cache.set(name, c = { at:st.mtimeMs, raw, gz:zlib.gzipSync(raw), tag:'"' + crypto.createHash('sha1').update(raw).digest('base64url') + '"', mark:crypto.createHash('sha256').update(raw).digest('hex').slice(0, 8), rules:rules(name.endsWith('.html') ? inside(raw) : []) }); }
    res.setHeader('content-security-policy', c.rules);
    // kept for ever only if the mark in the address is that of the file: an open page of an older version may ask for one that has changed since
    const h = { 'content-type':TYPES[name.split('.').pop()], etag:c.tag, vary:'accept-encoding', 'cache-control':origin && (name.startsWith('fonts/') ? /\?v=\d/.test(req.url) : req.url.endsWith('?v=' + c.mark)) ? 'public, max-age=31536000, immutable' : 'no-cache' };
    if (req.headers['if-none-match'] === c.tag) { res.writeHead(304, h); return res.end(); }
    const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || ''), b = gz ? c.gz : c.raw; if (gz) h['content-encoding'] = 'gzip';
    res.writeHead(200, { ...h, 'content-length':b.length }); res.end(req.method === 'HEAD' ? undefined : b);
  };
  let ver = { at:0, v:0 };            // the version index.html asks for, so that open games can see that there is a newer one
  const version = () => { try { const f = path.join(root, 'index.html'), at = fs.statSync(f).mtimeMs; if (at !== ver.at) ver = { at, v:+(/<meta name="version" content="(\d+)"/.exec(fs.readFileSync(f, 'utf8'))?.[1] || 0) }; } catch {} return ver.v; };
  const reply = (res, code, o) => { if (code === 429) visits.stopped(); res.writeHead(code, { 'content-type':'application/json', 'cache-control':'no-store' }); res.end(JSON.stringify(o)); };
  const body = (req, most = max.body) => new Promise((ok, no) => { const s = []; let n = 0; req.on('data', d => { n += d.length; if (n > most) { no(413); req.destroy(); } else s.push(d); }); req.on('end', () => { try { ok(JSON.parse(Buffer.concat(s))); } catch { no(400); } }); req.on('error', () => no(400)); });
  const handle = async (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'same-origin'); res.setHeader('x-frame-options', 'DENY'); res.setHeader('content-security-policy', rules());
    if (origin.startsWith('https:') && req.headers['x-forwarded-proto'] === 'https') res.setHeader('strict-transport-security', 'max-age=2592000');   // always https, for 30 days. It counts for everything on the same host name
    const url = req.url.split('?')[0]; if (url === '/healthz') return reply(res, 200, { ok:true });
    if (origin.startsWith('https:') && req.headers['x-forwarded-proto'] === 'http') { res.writeHead(308, { location:origin + (req.url.startsWith('/') ? req.url : '/') }); return res.end(); }
    if (base && url === base) { res.writeHead(308, { location:base + '/' }); return res.end(); }
    if (!url.startsWith(base + '/')) return reply(res, 404, { error:'Not found' });
    const p = url.slice(base.length + 1), get = req.method === 'GET' || req.method === 'HEAD';
    if (get && (p === '' || p === 'index.html')) return serve(req, res, 'index.html');
    if (get && (/^(js|css)\/[a-z]+\.(js|css)$/.test(p) || /^icons\/icon-\d+\.png$/.test(p) || /^fonts\/[a-z0-9-]+\.woff2$/.test(p) || p === 'app.webmanifest' || p === 'sw.js')) return serve(req, res, p);
    if (get && p === 'visits') return serve(req, res, 'server/visits.html');   // empty without the key
    if (get && p === 'api/hello') return reply(res, 200, { golf:1, v:version() });
    if (get && p === 'api/health') { let h = null; try { h = Math.floor((Date.now() - fs.statSync(path.join(data, '.backup')).mtimeMs) / HOUR); } catch {} return reply(res, 200, { ok:true, backup:h }); }   // how many hours old the latest copy is, for a check from outside. null: none is known
    if (get && p === 'api/club') return reply(res, 200, club.look());
    const m = /^api\/games(?:\/([A-Za-z0-9-]{1,20})\/(join|rekey))?$/.exec(p), u = /^api\/tours(?:\/([A-Za-z0-9-]{1,20})(?:\/(join|result|leave|rekey))?)?$/.exec(p), d = /^api\/devices(?:\/(use|sync|code|recover|remove|delete))?$/.exec(p), c = p === 'api/club/name', v = /^api\/visits?$/.test(p); if (!m && !u && !d && !c && !v) return reply(res, 404, { error:'Not found' });
    if (req.method !== 'POST') return reply(res, 405, { error:'Use POST' });
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) return reply(res, 415, { error:'Send JSON' });   // other sites can't send this without asking first
    let b; try { b = await body(req, d?.[1] === 'sync' ? max.sync : c ? max.message : max.body); } catch (e) { return res.destroyed || reply(res, e, { error:'Bad request' }); }
    const ip = from(req);
    if (p === 'api/visit' && b?.t === 'on' && count('on', ip, HOUR) > max.signs) return reply(res, 200, { ok:true });   // many behind one address: not worth an error
    if (p === 'api/visit') return b?.t !== 'on' && count('visit', ip, HOUR) > max.visits ? reply(res, 429, { error:'Too many questions. Try again later.' }) : visits.come(ip, String(req.headers['user-agent'] || '').slice(0, 300), b) ? reply(res, 200, { ok:true }) : reply(res, 400, { error:'Bad request' });
    if (p === 'api/visits') { if (count('miss', ip, HOUR / 6, 0) >= max.misses) return reply(res, 429, { error:'Too many wrong codes. Try again in ten minutes.' }); if (visits.opens(b?.key)) return reply(res, 200, visits.look()); count('miss', ip, HOUR / 6); return reply(res, 403, { error:'This page needs its whole link.' }); }
    if (c) {                           // a player wants to be seen by name in the clubhouse, or not any more. Only for rounds from places that the player has the key to
      if (count('club', ip, HOUR) > max.names) return reply(res, 429, { error:'Too many questions. Try again later.' }); const seats = Array.isArray(b?.seats) ? b.seats.slice(0, 60) : [], from = []; const box = devices.find(b?.key); if (box) from.push(club.box(box.id));
      for (const q of seats) { if (typeof q?.code !== 'string') continue; const t = tours.all.get(q.code), g = games.get(q.code), k = t?.members.find(p => tours.same(p.token, q.token)), p = g?.players.find(p => tours.same(p.token, q.token)); if (k) from.push(club.member(t, k)); if (p) from.push(club.seat(g, p)); }
      return club.name(b?.who, b?.name === null ? null : cleanName(b?.name), from) ? reply(res, 200, { ok:true }) : reply(res, 400, { error:'Bad request' });
    }
    if (d) try { return reply(res, 200, devices.ask(d[1] || '', b, ip, { make:() => count('box', ip, HOUR) > max.creates, blocked:() => count('miss', ip, HOUR / 6, 0) >= max.misses, miss:() => count('miss', ip, HOUR / 6), busy:() => count('sync', ip, HOUR) > max.syncs })); } catch (e) { if (!(e instanceof devices.No)) throw e; return reply(res, e.status, { error:e.message }); }
    if (u) try { return reply(res, 200, tours.ask(u[1] && cleanCode(u[1]), u[2], b, ip, { make:() => count('make', ip, HOUR) > max.creates, blocked:() => count('miss', ip, HOUR / 6, 0) >= max.misses, miss:() => count('miss', ip, HOUR / 6), busy:() => count('ask', ip, HOUR) > max.asks })); } catch (e) { if (!(e instanceof tours.No)) throw e; return reply(res, e.status, { error:e.message }); }
    if (m[1]) {
      if (count('miss', ip, HOUR / 6, 0) >= max.misses) return reply(res, 429, { error:'Too many wrong codes. Try again in ten minutes.' });
      const g = games.get(cleanCode(m[1])); if (!g) { count('miss', ip, HOUR / 6); return reply(res, 404, { error:'There is no game with that code.' }); }
      if (m[2] === 'rekey') {            // a device was removed: its key to this place must stop working. The same question twice is fine, as the first answer may have been lost
        const q = g.players.find(q => tours.same(q.token, b?.token) || tours.same(q.token, b?.next)); if (!q) { count('miss', ip, HOUR / 6); return reply(res, 403, { error:'You are not in that game.' }); } if (!tours.KEY.test(b.next)) return reply(res, 400, { error:'Bad request' });
        if (q.token !== b.next) { q.token = b.next; touch(g); const w = sockets.get(q); if (w) { w.close(4010, 'new key'); setTimeout(() => w.terminate(), 2000).unref(); } } return reply(res, 200, { ok:true });
      }
      if (g.started) return reply(res, 409, { error:'That game has already started.' }); if (g.players.length >= max.players) return reply(res, 409, { error:'That game is full.' });
      const q = join(g, b?.name); everyone(g); return reply(res, 200, { code:g.code, token:q.token });
    }
    const cfg = cleanConfig(b?.cfg); if (!cfg) return reply(res, 400, { error:'Bad request' });
    if (count('make', ip, HOUR) > max.creates || [...games.values()].filter(g => makers.get(g) === ip).length >= max.own) return reply(res, 429, { error:'Too many new games right now. Try again later.' });
    if (games.size >= max.games) { const o = idle(); if (o) drop(o); }
    if (games.size >= max.games) return reply(res, 429, { error:'Too many new games right now. Try again later.' });
    let code; do code = [...crypto.randomBytes(8)].map(n => LETTERS[n & 31]).join(''); while (games.has(code));
    const g = { code, at:0, cfg, seed:crypto.randomInt(1, 10000), started:false, players:[], cpu:{} }; games.set(code, g); makers.set(g, ip); const q = join(g, b.name); reply(res, 200, { code, token:q.token });
  };
  const server = http.createServer((req, res) => handle(req, res).catch(e => { console.error(e); visits.failed(); if (!res.headersSent) reply(res, 500, { error:'Something went wrong' }); }));
  server.headersTimeout = 10000; server.requestTimeout = 15000;

  // ---- WebSocket ----
  const wss = new WebSocketServer({ noServer:true, maxPayload:max.message });
  const NO = 'HTTP/1.1 403 Forbidden\r\nconnection: close\r\n\r\n', lines = new Map();   // address -> open sockets
  server.on('upgrade', (req, s, head) => {
    s.on('error', () => {}); let host = ''; try { host = new URL(req.headers.origin).host; } catch {}
    if (req.url !== base + '/ws' || !host || host !== (origin ? new URL(origin).host : req.headers.host)) return s.end(NO);
    if (wss.clients.size >= max.sockets || (lines.get(from(req)) || 0) >= max.each) { visits.stopped(); return s.end(NO); }
    wss.handleUpgrade(req, s, head, ws => wss.emit('connection', ws, req));
  });
  const shots = new WeakMap();        // player -> when the last shot came
  const heard = (g, p, m) => {
    const host = (g.players.find(q => q.on) || g.players[0]) === p;
    if (m.t === 'start' && host && !g.started && g.players.length > 1) { g.started = true; g.players.forEach((q, i) => q.id = i); touch(g); everyone(g); }
    else if (m.t === 'leave' && !g.started) { g.players.splice(g.players.indexOf(p), 1); sockets.get(p)?.close(1000); sockets.delete(p); if (g.players.length) { touch(g); everyone(g); } else drop(g); }
    else if (m.t === 'me' && g.started) {
      const n = g.cfg.holes.length; if (!Array.isArray(m.scores) || m.scores.length > n || !m.scores.every(s => isInt(s, 1, 30)) || !isInt(m.strokes, 0, 30)) return;
      if (m.scores.length < p.scores.length || m.scores.length === p.scores.length && m.strokes < p.strokes) return tell(p, { t:'old' });   // an older copy of the round: what is here counts
      const k = p.scores.length, air = monthly.cleanAir(m.air); if (p.scores.some((s, i) => s !== m.scores[i]) || m.scores.length > k && m.scores[k] < p.strokes + (p.air ? 1 : 0)) return tell(p, { t:'old' });   // what is played stands, and a score is never lower than the strokes we know of
      p.air = air || (m.scores.length === k && m.strokes === p.strokes ? p.air : null);   // air: a shot that is on its way, from the moment the ball is hit. Only the player gets it back
      p.scores = m.scores; p.strokes = m.strokes; p.ball = Array.isArray(m.ball) && m.ball.length === 2 && m.ball.every(v => isNum(v, 5000)) ? m.ball : null; p.log = Array.isArray(m.log) ? m.log.slice(0, n).map(cleanLog) : p.log;
      touch(g); club.game(g, p); others(g, p, { t:'p', p:seen(p) });
    } else if (m.t === 'shot' && g.started && isInt(m.i, 0, g.cfg.holes.length - 1) && typeof m.d === 'string' && m.d && m.d.length <= 14000) {   // a finished shot, for friends who watch. Passed on, never saved
      const now = Date.now(); if (now - (shots.get(p) || 0) < 500) return; shots.set(p, now); others(g, p, { t:'shot', id:p.id, i:m.i, d:m.d });
    } else if (m.t === 'cpu' && g.started && g.cfg.fill && isInt(m.i, 0, g.cfg.holes.length - 1) && isInt(m.rival, g.players.length - 1, 5) && isInt(m.score, 1, 30)) {   // whoever works it out first decides, so that everyone sees the same score
      const a = g.cpu[m.rival] ||= []; if (a[m.i] == null) { while (a.length < m.i) a.push(null); a[m.i] = m.score; touch(g); } for (const q of g.players) tell(q, { t:'cpu', i:m.i, rival:m.rival, score:a[m.i] });
    }
  };
  wss.on('connection', (ws, req) => {
    let g = null, p = null, n = 0, since = Date.now(); const ip = from(req), late = setTimeout(() => { count('miss', ip, HOUR / 6); ws.terminate(); }, 5000); lines.set(ip, (lines.get(ip) || 0) + 1); ws.alive = true; ws.on('pong', d => { if (ws.due && d.toString() === ws.due) ws.alive = true; }); ws.on('error', () => {});
    const got = (d, binary) => {
      if (Date.now() - since > 1000) { n = 0; since = Date.now(); } if (binary || ++n > max.rate) return ws.close(4008, 'too much'); let m; try { m = JSON.parse(d); } catch { return ws.close(4001, 'bad message'); } if (!m || typeof m !== 'object') return ws.close(4001, 'bad message');
      if (p) { if (m.t === 'bye') { ws.bye = true; return ws.close(1000); } if (g.players.includes(p) && sockets.get(p) === ws && ws.readyState === 1) heard(g, p, m); return; }
      if (m.t !== 'hi' || count('miss', ip, HOUR / 6, 0) >= max.misses) return ws.close(4001, 'no hello');
      g = games.get(cleanCode(m.code)); p = typeof m.token === 'string' && g?.players.find(q => q.token.length === m.token.length && crypto.timingSafeEqual(Buffer.from(q.token), Buffer.from(m.token.replace(/[^\x20-\x7e]/g, '?')))) || null;
      if (!p) { count('miss', ip, HOUR / 6); return ws.close(4004, 'gone'); }
      clearTimeout(late); const was = sockets.get(p); sockets.set(p, ws); was?.close(4009, 'opened elsewhere'); p.on = true; everyone(g);
    };
    ws.on('message', (d, binary) => { try { got(d, binary); } catch (e) { console.error(e); visits.failed(); ws.terminate(); } });   // one bad message must never take the server down
    ws.on('close', () => { clearTimeout(late); const k = lines.get(ip) - 1; if (k) lines.set(ip, k); else lines.delete(ip); if (!p || sockets.get(p) !== ws) return; sockets.delete(p); setTimeout(() => { if (!sockets.has(p) && p.on) { p.on = false; if (games.get(g.code) === g) everyone(g); } }, ws.bye ? 0 : grace).unref(); });   // a short break is not worth telling the others about
  });

  const timers = [setInterval(() => { write(); tours.write(); devices.write(); club.write(); visits.write(); }, 3000), setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(ws.due = crypto.randomBytes(8).toString('hex')); } }, 25000), setInterval(() => { for (const g of games.values()) if (old(g) && !g.players.some(p => sockets.has(p))) drop(g); for (const [k, c] of counts) if (c.end < Date.now()) counts.delete(k); tours.sweep(); devices.sweep(); }, 60000)];
  // ---- Numbers for Grafana ---- in the text format of Prometheus. Those ending in _total begin again at midnight, which increase() understands
  const metrics = () => {
    const { days, today } = visits.look(), q = days[today] || {}, out = [], sum = o => Object.values(o || {}).reduce((a, v) => a + v, 0);
    const put = (name, type, help, ...rows) => { out.push(`# HELP golf_${name} ${help}`, `# TYPE golf_${name} ${type}`, ...rows.map(([v, l = '']) => `golf_${name}${l} ${v}`)); };
    put('players_online', 'gauge', 'Players connected to an online game, also while they wait', [wss.clients.size]); put('players_online_limit', 'gauge', 'The most that can be connected', [max.sockets]);
    put('playing', 'gauge', 'Players with a round on the screen', ...Object.entries(visits.active()).map(([k, v]) => [v, `{kind="${k}"}`]));
    put('games', 'gauge', 'Online games that are kept', [games.size]); put('tours', 'gauge', 'Monthly tours that are kept', [tours.all.size]); put('linked_players', 'gauge', 'Players with linked devices', [devices.all.size]);
    put('visitors_total', 'counter', 'Visitors', [q.v || 0]); put('new_total', 'counter', 'Visitors who had never been here', [q.n || 0]); { const u = visits.unique(); put('unique_week', 'gauge', 'Different visitors since Monday', [u.week]); put('unique_month', 'gauge', 'Different visitors since the first of the month', [u.month]); } put('rounds_started_total', 'counter', 'Rounds begun', ...['solo', 'here', 'net', 'month'].map(k => [q.kind?.[k] || 0, `{kind="${k}"}`])); put('rounds_finished_total', 'counter', 'Rounds finished', [sum(q.end)]);
    put('stopped_total', 'counter', 'Times a limit stopped someone', [q.no || 0]); put('errors_total', 'counter', 'Errors in the server', [q.bad || 0]); put('memory_bytes', 'gauge', 'Memory the server uses', [process.memoryUsage().rss]);
    return out.join('\n') + '\n';
  };
  const stop = () => new Promise(done => { timers.forEach(clearInterval); write(); tours.write(); devices.write(true); club.write(true); visits.write(true); for (const ws of wss.clients) ws.terminate(); server.close(done); server.closeAllConnections(); });
  return { server, games, tours, devices, club, visits, metrics, stop };
};
module.exports = { create, network };

if (require.main === module) {
  const e = process.env, port = +e.PORT || 8000, s = create({ data:e.DATA || undefined, base:(e.BASE || '').replace(/\/+$/, ''), origin:(e.ORIGIN || '').replace(/\/+$/, ''), proxy:e.PROXY === '1' });
  s.server.listen(port, () => console.log(`Blekinge Golf on http://localhost:${port}${(e.BASE || '').replace(/\/+$/, '')}/`));
  if (+e.METRICS) http.createServer((req, res) => { const ok = req.url === '/metrics'; res.writeHead(ok ? 200 : 404, { 'content-type':'text/plain; version=0.0.4; charset=utf-8' }); res.end(ok ? s.metrics() : ''); }).listen(+e.METRICS);
  for (const n of ['SIGTERM', 'SIGINT']) process.on(n, () => s.stop().then(() => process.exit(0)));
}
