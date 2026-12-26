// The round book: every round, finished or not, and the numbers worked out from them. Knows nothing about the screen.
// Kept in the browser. As a Claude artifact it is also kept in the player's own private part of the page's database, so it follows them between devices.
{
const KEY = 'islands-rounds', now = () => Date.now();
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const clean = v => JSON.parse(JSON.stringify(v, (k, x) => k === 'plan' ? undefined : x));
const all = read(KEY) || {}, B = G.book = { changed() {}, touched() {}, ended() {} };     // id -> { id, at, open: the whole round | done: 1, ... | gone: 1 }

// ---- The copy in the database ----
let col = null, wait = 0, busy = false; const dirty = new Set();
const flush = async () => {
  clearTimeout(wait); wait = 0; if (!col || busy) return; busy = true;
  try { for (const id of [...dirty]) { dirty.delete(id); try { await col.doc(id).set(clean(all[id])); } catch (e) { dirty.add(id); throw e; } } } catch { if (!wait) wait = setTimeout(flush, 30000); }
  busy = false; if (dirty.size && !wait) wait = setTimeout(flush, 1000);
};
// Which copy of a round counts when there are two: a deleted one, then a finished one, then the one that has come furthest, and last the latest. An ended round never opens again
const far = o => (o.players || []).reduce((a, p) => a + p.scores.length * 40 + (o.fresh || p.holed ? 0 : p.strokes || 0), 0);
B.rank = r => [r.gone ? 2 : r.done ? 1 : 0, r.open ? far(r.open) : 0, r.at];
const newer = (a, b) => { if (!b) return true; const p = B.rank(a), q = B.rank(b), k = p.findIndex((v, i) => v !== q[i]); return k >= 0 && p[k] > q[k]; };
const merge = snap => {
  let news = false; const there = {};
  for (const d of snap.docs) { const r = there[d.id] = d.data(); if (r && r.id === d.id && newer(r, all[d.id])) { all[d.id] = clean(r); news = true; } }
  if (!snap.metadata?.fromCache) { for (const id in all) if (newer(all[id], there[id])) dirty.add(id); if (dirty.size && !wait) wait = setTimeout(flush, 500); }
  if (news) { write(KEY, all); B.changed(); }
};
B.connect = async () => { try { const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]), id = db && user && await user.id(); if (!id) return; col = db.collection('data/users/' + id); col.onSnapshot(merge, () => {}); } catch {} };

// ---- Rounds ----
const put = (r, soon) => { all[r.id] = r; write(KEY, all); B.touched(); dirty.add(r.id); if (col) { if (soon) flush(); else wait ||= setTimeout(flush, 5000); } };
B.id = () => now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
B.save = (R, hit) => { if (R.net) return; R.id ||= B.id(); const was = all[R.id]; if (was?.done || was?.gone && !R.league || was?.open && far(was.open) > far(R) || !R.players.some(p => p.strokes || p.scores.length) && !hit) return; put({ id:R.id, at:now(), open:clean(R) }); };
B.finish = R => { R.id ||= B.id(); B.ended(R); put({ id:R.id, at:now(), done:1, course:R.course || 0, tee:R.tee, level:R.level, mode:R.mode || 0, won:[...(R.won || [])], holes:R.holes.slice(0, R.n), players:R.players.filter(p => !p.extra).map(p => ({ id:p.id, name:p.name, cpu:!!p.cpu, scores:p.scores.slice(0, R.n), log:clean((p.log || []).slice(0, R.n)) })),
  ...(R.mode === 3 ? { ...(R.tour ? { tour:clean(R.tour) } : {}), ...(R.league ? { league:clean(R.league) } : {}), ...(R.team ? { team:clean(R.team) } : {}), n:R.n, i:R.n, champ:R.champ, po:clean(R.po || []), ...(R.net ? { net:R.net.fill ? 2 : 1 } : {}), field:R.field.map(f => ({ name:f.name, rival:f.rival, ...(f.net ? { net:1 } : {}), ...(f.foe ? { foe:1 } : {}), scores:[...f.scores] })) } : {}) }, 1); };
B.all = () => Object.values(all); B.get = id => all[id];
B.take = list => { const took = list.filter(r => newer(r, all[r.id])); for (const r of took) { all[r.id] = r; dirty.add(r.id); } if (took.length) { write(KEY, all); if (col && !wait) wait = setTimeout(flush, 500); } return took.map(r => r.id); };   // rounds from another device. Gives the ids of those that were news
B.remove = id => put({ id, at:now(), gone:1 }, 1);
const list = f => Object.values(all).filter(r => f(r) && !r.gone).sort((a, b) => b.at - a.at);
B.open = () => list(r => r.open?.players); B.done = () => list(r => r.done);
{ const old = read('islands-round'); if (old?.players) { old.id ||= B.id(); all[old.id] ||= { id:old.id, at:now(), open:clean(old) }; write(KEY, all); } write('islands-round', null); }   // from before there was a book

// ---- Games ---- round.mode: 0 strokes, 1 match play, 2 skins, 3 tournament. round.won: for each hole played, the place in round.players of who won it, or -1.
B.winner = (r, i) => { const s = r.players.map(p => p.scores[i] ?? 99), m = Math.min(...s); return s.filter(v => v === m).length === 1 ? s.indexOf(m) : -1; };
B.match = r => {                    // up: holes the first player leads by
  const won = r.won || [], up = won.reduce((a, w) => a + (w === 0) - (w === 1), 0), left = r.holes.length - won.length; return { up, left, over:!left || Math.abs(up) > left };
};
B.skins = r => { let pot = 1; const each = r.players.map(() => 0); for (const w of r.won || []) if (w < 0) pot++; else { each[w] += pot; pot = 1; } return { each, pot }; };   // pot: what the next hole is worth

// A game over the internet is a tournament where friends (net) are part of the field, with their own pace. It is kept on the server, and here only once it is finished.
// A tournament: n holes, 18 to a round, then any playoff holes. field: the computer's players, who are not in round.players. champ: the winner's key, or - when the win is shared. po: scores of each playoff hole.
B.rounds = r => r.mode !== 3 ? [r] : Array.from({ length:Math.ceil(r.n / 18) }, (_, k) => k * 18).map(a => ({ ...r, mode:0, holes:r.holes.slice(a, Math.min(a + 18, r.n)), players:r.players.filter(p => !p.extra).map(p => ({ ...p, scores:p.scores.slice(a, Math.min(a + 18, r.n)), log:(p.log || []).slice(a, Math.min(a + 18, r.n)) })) }));
B.board = (r, par, live) => {       // everyone in order. live: who in the field has finished the hole being played
  const at = Math.min(r.i, r.n), row = (key, name, s, p, thru) => { let over = 0, today = 0; const day = Math.floor(Math.max(0, at - 1) / 18) * 18; for (let i = 0; i < thru; i++) if (s[i] != null) { over += s[i] - par(r, i); if (i >= day) today += s[i] - par(r, i); } return { key, name, p, over, today, thru, scores:s, tie:false, pos:0, out:!!r.net && r.i >= r.n && thru < r.n }; };   // out: never finished
  const all = [...r.players.filter(p => !p.extra).map(p => row('p' + p.id, p.name, p.scores, p, at + (at < r.n && p.scores[at] != null ? 1 : 0))), ...r.field.map(f => row('f' + f.rival, f.name, f.scores, null, f.net ? f.scores.length : at + (at < r.n && live?.has(f.rival) && f.scores[at] != null ? 1 : 0)))];
  all.sort((a, b) => (b.key === r.champ) - (a.key === r.champ) || a.out - b.out || a.over - b.over || !!b.p - !!a.p || b.thru - a.thru);
  all.forEach((e, k) => { const q = all[k - 1], first = r.champ === all[0].key && k === 1; e.pos = q && !first && q.over === e.over && q.out === e.out ? q.pos : k + 1; }); for (const e of all) e.tie = all.filter(q => q.pos === e.pos).length > 1; return all;
};

// A tour: tournaments in a row, one on each course, with points for each. Every one is an ordinary tournament with tour: { id, k: its place in the tour, list: the courses },
// so a tour is worked out from the rounds and nothing else is saved, except a mark (gone) under its id if the player ends it early.
B.POINTS = [100, 70, 50, 40, 32, 26, 20, 15, 10, 5];
B.share = (pos, n) => Math.round(Array.from({ length:n }, (_, i) => B.POINTS[pos - 1 + i] ?? 1).reduce((a, v) => a + v, 0) / n);   // the points of a place that n share. 1 from the eleventh on
B.tours = () => {                    // newest first. done: the finished ones by place, k: the next to play, open: that one if it has begun, over: all are played, ended: given up
  const by = {}; for (const r of [...B.done(), ...B.open()].sort((a, b) => b.at - a.at)) { const t = (r.open || r).tour; if (!t) continue; const q = by[t.id] ||= { id:t.id, list:t.list, done:[], open:null, ended:!!all[t.id]?.gone }; if (r.open) q.open ||= r; else q.done[t.k] ||= r; }
  return Object.values(by).map(q => { const k = q.done.length; return { ...q, k, open:q.open?.open.tour.k === k ? q.open : null, over:k >= q.list.length }; });
};
B.tour = () => B.tours().find(t => !t.over && !t.ended) || null;   // the one going on
B.endTour = t => { if (t.open) B.remove(t.open.id); B.remove(t.id); };
B.standings = (t, upto, par) => {    // after the tournaments up to and with this one. Tied places share their points. Level on points: the lowest total is first
  const by = {}; for (const r of t.done.slice(0, upto + 1)) if (r) { const b = B.board(r, par); for (const e of b) { const n = b.filter(q => q.pos === e.pos).length, q = by[e.key] ||= { key:e.key, name:e.name, p:!!e.p, points:0, over:0, wins:0 }; q.points += B.share(e.pos, n); q.over += e.over; q.wins += e.pos === 1 ? 1 : 0; } }
  const rows = Object.values(by).sort((a, b) => b.points - a.points || a.over - b.over || b.p - a.p), level = (a, b) => a && b && a.points === b.points && a.over === b.over;
  rows.forEach((e, i) => { e.pos = level(e, rows[i - 1]) ? rows[i - 1].pos : i + 1; e.tie = !!(level(e, rows[i - 1]) || level(e, rows[i + 1])); }); return rows;
};

// The away match: a tournament round with team: { of: its holes, tour: the tour it follows, or '' }. The people and the rest of the field are one side, those marked foe the other.
// On every hole the best score of each side counts. won: for each hole played 0 for the first side, 1 for the other, -1 for a halved one. An ended match has n cut to the holes that were played.
B.team = r => {
  const side = foe => [...foe ? [] : r.players, ...r.field.filter(f => !!f.foe === foe)], best = [false, true].map(f => Array.from({ length:Math.min(r.i, r.n) }, (_, i) => Math.min(...side(f).map(p => p.scores[i] ?? 99))));
  const won = best[0].map((s, i) => s < best[1][i] ? 0 : s > best[1][i] ? 1 : -1), up = won.reduce((a, w) => a + (w === 0) - (w === 1), 0), left = r.team.of - won.length; return { sides:[side(false), side(true)], best, won, up, left, over:!left || Math.abs(up) > left };
};
B.teamOf = t => { const all = [...B.done(), ...B.open()].filter(r => (r.open || r).team?.tour === t.id); return all.find(r => r.done) || all[0] || null; };   // the away match that followed a tour
B.invite = () => { const t = B.tours()[0]; return t?.over && t.done.at(-1) && !B.teamOf(t) ? t : null; };   // a finished tour, the latest, with no away match yet

// ---- Numbers ----
// Each hole's log: p strokes from the green, f 1 or 0 for the fairway from the tee (par 4 and 5), g 1 on the green in par less two, x penalties, d length of the drive in metres.
B.tally = (rows, par) => {          // rows: [{ r: round, p: player }]. par(round, i): par of its i-th hole
  const t = { rounds:rows.length, holes:0, over:0, kinds:[0, 0, 0, 0, 0], logged:0, putts:0, fair:0, fairs:0, greens:0, pens:0, drive:0, aces:0, best18:null, best9:null, match:[0, 0, 0], skins:0, skinRounds:0 };
  for (const q of rows) {
    let sum = 0, n = 0; const me = q.r.players.indexOf(q.p); if (q.r.mode === 1) { const u = B.match(q.r).up * (me ? -1 : 1); t.match[u > 0 ? 0 : u < 0 ? 1 : 2]++; } if (q.r.mode === 2) { t.skinRounds++; t.skins += B.skins(q.r).each[me]; }
    q.p.scores.forEach((s, i) => { if (s == null) return; const o = s - par(q.r, i), l = q.p.log?.[i]; n++; sum += o; t.kinds[Math.max(0, Math.min(4, o + 2))]++; if (s === 1) t.aces++;
      if (l) { t.logged++; t.putts += l.p; t.greens += l.g || 0; t.pens += l.x || 0; if (l.f != null) { t.fairs++; t.fair += l.f; } t.drive = Math.max(t.drive, l.d || 0); } });
    t.holes += n; t.over += sum; const k = n === 18 ? 'best18' : n === 9 ? 'best9' : ''; if (k && n === q.r.holes.length && (!t[k] || sum < t[k].over)) t[k] = { over:sum, r:q.r };
  }
  return t;
};
}
