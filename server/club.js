// The clubhouse: numbers from every finished round the server has seen, from linked devices, online games and monthly tours. They stay when the games are deleted.
// Everyone counts, but without a name. A name is only kept for a player who asks for it, together with a random number that the player's devices share, and only its hash is kept here.
// file: { salt: a secret of this server, rounds:[round], who:{ source: hash of a player's number }, names:{ that hash: the name, or null for one that was taken back } }
// round: { id, src, at, c: course, t: tee, l: level, h: its holes, left out for 1 to 18, s: scores, null for a hole that was picked up, x: penalties, n: holes with notes, d: longest drive, me: 1 for the owner of the device, g: rounds that belong together, m: the month of a tour }
// id, src and g are hashes made with the salt. The page shows the ids, and without the salt nobody can try codes until one fits.
// club-off.txt, beside the file: ids of rounds that don't count, one on each line. That is how the owner of the server removes a record.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DAY = 24 * 3600e3, WEEK = 7 * DAY, MONDAY = 4 * DAY, MAX = 10000, SOURCES = 5000, WEEKS = 12, NEWS = 8, START = Date.UTC(2026, 0, 1), WHO = /^[\w-]{24}$/;   // MONDAY: the first one after 1 January 1970
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, sum = a => a.reduce((q, v) => q + v, 0);

module.exports = ({ file, now = Date.now }) => {
  const off = path.join(path.dirname(file), 'club-off.txt'), all = new Map(); let who = Object.create(null), names = Object.create(null), salt = crypto.randomBytes(32).toString('base64url'), dirty = false, saved = 0, made = null;
  const hash = (...a) => crypto.createHmac('sha256', salt).update(a.join('|')).digest('base64url').slice(0, 16);
  try { const f = JSON.parse(fs.readFileSync(file, 'utf8')); if (typeof f.salt !== 'string' || f.salt.length < 40) throw new Error('no salt'); salt = f.salt; for (const r of f.rounds) all.set(r.id, r); Object.assign(who, f.who); Object.assign(names, f.names); } catch (e) { if (e.code !== 'ENOENT') { console.error('Skipped the clubhouse', e.message); try { fs.copyFileSync(file, file + '.bad'); } catch {} } }
  const touch = () => { dirty = true; made = null; };
  const write = end => { if (!dirty || !end && Date.now() - saved < 30000) return; try { fs.writeFileSync(file + '.tmp', JSON.stringify({ salt, rounds:[...all.values()], who, names }), { mode:0o600 }); fs.renameSync(file + '.tmp', file); dirty = false; saved = Date.now(); } catch (e) { console.error('Could not save', e.message); } };

  // ---- Rounds that come in ----
  const add = (key, q) => {           // a finished one, in parts of 18 holes. The same round again changes nothing
    if (!isInt(q.c, 0, 99) || !isInt(q.l, 0, 2) || !Array.isArray(q.holes) || !Array.isArray(q.scores) || !isInt(q.holes.length, 1, 90) || q.scores.length !== q.holes.length || !q.holes.every(h => isInt(h, 0, 17)) || !q.scores.every(s => s === null || isInt(s, 1, 30))) return;
    const at = isInt(q.at, START, now()) ? q.at : now();
    for (let k = 0; k * 18 < q.holes.length; k++) {
      const id = key + '.' + k; if (all.has(id)) continue; const h = q.holes.slice(k * 18, k * 18 + 18), s = q.scores.slice(k * 18, k * 18 + 18), done = s.filter(v => v !== null), log = (Array.isArray(q.log) ? q.log.slice(k * 18, k * 18 + 18) : []).filter(l => l && typeof l === 'object');
      if (!done.length || done.filter(v => v === 1).length > 2 || done.length > 8 && sum(done) / done.length < 2.5) continue;   // nobody plays like that
      const drive = Math.max(0, ...log.map(l => typeof l.d === 'number' && l.d <= 400 ? l.d : 0));
      all.set(id, { id, src:q.src, at, c:q.c, t:isInt(q.t, 0, 9) ? q.t : 1, l:q.l, ...(h.length === 18 && h.every((v, i) => v === i) ? {} : { h }), s, x:sum(log.map(l => isInt(l.x, 0, 20) ? l.x : 0)), n:log.length, ...(drive ? { d:Math.round(drive) } : {}), ...(q.me ? { me:1 } : {}), ...(q.g ? { g:q.g } : {}), ...(q.m ? { m:q.m } : {}) }); touch();
    }
    if (all.size > MAX) {              // full: the oldest from whoever has the most, and a good few at once, as counting them takes time
      const by = {}; for (const r of all.values()) (by[r.src] ||= []).push(r.id); const lists = Object.values(by).map(ids => ({ ids, k:0 })); while (all.size > MAX * .95) { const top = lists.reduce((a, q) => q.ids.length - q.k > a.ids.length - a.k ? q : a); all.delete(top.ids[top.k++]); }
    }
  };
  const game = (g, p) => { if (p.scores.length === g.cfg.holes.length) { const src = seat(g, p); add(src, { src, at:g.at, c:g.cfg.course, t:g.cfg.tee, l:g.cfg.level, holes:g.cfg.holes, scores:p.scores, log:p.log, me:1, g:hash('game', g.code) }); } };
  const seat = (g, p) => hash('game', g.code, p.u ?? p.id), member = (g, p) => hash('tour', g.code, p.id), box = id => hash('box', id);
  const tour = (g, p, month, k) => {  // every 18 holes count when they are done
    const m = g.months[month], s = m?.res[p.id]?.[k]; if (!Array.isArray(s) || s.length < 18) return; const n = s.length - s.length % 18, src = member(g, p); add(hash(src, month, k), { src, at:g.at, c:m.list[k], t:m.tee, l:m.level, holes:Array.from({ length:n }, (_, i) => i % 18), scores:s.slice(0, n), me:1, g:hash('tour', g.code, month, k, p.id), m:month });
  };
  const item = (b, id, q) => {        // a round from linked devices. Online ones and those in monthly tours have been counted already
    const key = hash('box', b, id); if (q.k === 2) { for (let p = 0; p < 12; p++) for (let k = 0; k < 5; k++) if (all.delete(`${key}.${p}.${k}`)) touch(); return; } if (q.k !== 1 || /^mT[A-Z0-9]{8}-/.test(id)) return;
    let r; try { r = JSON.parse(q.d); } catch { return; } if (!r || r.done !== 1 || r.net || r.league || !Array.isArray(r.players) || r.players.length > 12) return;
    for (const p of r.players) if (p && !p.cpu && isInt(p.id, 0, 11)) add(key + '.' + p.id, { src:box(b), at:r.at, c:r.course, t:r.tee, l:r.level, holes:r.holes, scores:p.scores, log:p.log, me:p.id === 0 });   // only the first player is the owner of the device. The others are friends on the same screen
  };
  const forget = b => { const src = box(b); if (who[src]) unname(who[src]); for (const r of all.values()) if (r.src === src) all.delete(r.id); delete who[src]; touch(); };   // everything was deleted from the server, so the name goes too

  // ---- Names ----
  const unname = h => { delete names[h]; names[h] = null; for (const k in who) if (who[k] === h) delete who[k]; const gone = Object.keys(names).filter(k => names[k] === null); for (const k of gone.slice(0, -SOURCES)) delete names[k]; touch(); };   // the newest are last
  const name = (number, n, sources) => {   // sources: what the player has shown a key to. n null: no name any more, and that number is never used again
    if (typeof number !== 'string' || !WHO.test(number)) return false; const h = hash('who', number); if (names[h] === null) return true;
    if (n === null) { if (h in names) unname(h); return true; }
    if (!sources.length && !(h in names)) return true; for (const k of sources) who[k] = h; names[h] = n; touch();
    if (Object.keys(who).length > SOURCES) { const used = new Set([...all.values()].map(r => r.src)); for (const k in who) if (!used.has(k) && !sources.includes(k)) delete who[k]; const kept = new Set(Object.values(who)); for (const k in names) if (names[k] !== null && !kept.has(k)) delete names[k]; }
    return true;
  };

  // ---- What the page shows ----
  const look = () => {
    if (made && now() - made.at < 60000) return made.o; let not = new Set(); try { not = new Set(fs.readFileSync(off, 'utf8').split(/\s+/)); } catch {}
    const list = [...all.values()].filter(r => !not.has(r.id)).sort((a, b) => a.at - b.at), by = r => r.me && names[who[r.src]] || null, week = t => Math.floor((t - MONDAY) / WEEK) * WEEK + MONDAY, last = week(now()), weeks = Array(WEEKS).fill(0), courses = {}, news = new Map();
    const o = { rounds:list.length, holes:0, strokes:0, pens:0, noted:0, week:last, weeks, drive:null, courses, latest:[] };
    for (const r of list) {
      const c = courses[r.c] ||= { n:0, holes:{}, best:null }, w = WEEKS - 1 - (last - week(r.at)) / WEEK, whole = !r.h && !r.s.includes(null), t = sum(r.s); c.n++; if (w >= 0) weeks[w]++; o.pens += r.x; o.noted += r.n; o.strokes += t;
      r.s.forEach((s, i) => { if (s === null) return; o.holes++; const a = c.holes[r.h ? r.h[i] : i] ||= Array(11).fill(0); a[Math.min(s, 10)]++; a[0] += s; });   // a[0]: all strokes. a[1] to a[9]: how many times that score. a[10]: ten or more
      if (whole && (!c.best || t < c.best.t)) c.best = { id:r.id, t, at:r.at, tee:r.t, level:r.l, name:by(r) }; if (r.d && (!o.drive || r.d > o.drive.d)) o.drive = { id:r.id, d:r.d, c:r.c, at:r.at, name:by(r) };
      if (r.g) { const g = news.get(r.g) || { at:0, c:r.c, level:r.l, month:r.m, players:{} }; news.delete(r.g); news.set(r.g, g); g.at = Math.max(g.at, r.at); const p = g.players[r.src] ||= { name:by(r), t:0, h:[] }; p.t += sum(r.s); p.h.push(...(r.h || Array.from({ length:18 }, (_, i) => i))); }
    }
    o.latest = [...news.values()].slice(-NEWS).reverse().map(({ players, ...g }) => ({ ...g, players:Object.values(players).sort((a, b) => b.h.length - a.h.length || a.t - b.t) })); made = { at:now(), o }; return o;
  };
  return { all, add, game, tour, item, forget, name, look, write, seat, member, box };
};
