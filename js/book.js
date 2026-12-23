// The round book: every round, finished or not, and the numbers worked out from them. Knows nothing about the screen.
// Kept in the browser. As a Claude artifact it is also kept in the player's own private part of the page's database, so it follows them between devices.
{
const KEY = 'islands-rounds', now = () => Date.now();
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const clean = v => JSON.parse(JSON.stringify(v, (k, x) => k === 'plan' ? undefined : x));
const all = read(KEY) || {}, B = G.book = { changed() {} };     // id -> { id, at, open: the whole round | done: 1, ... | gone: 1 }

// ---- The copy in the database ----
let col = null, wait = 0, busy = false; const dirty = new Set();
const flush = async () => {
  clearTimeout(wait); wait = 0; if (!col || busy) return; busy = true;
  try { for (const id of [...dirty]) { dirty.delete(id); try { await col.doc(id).set(clean(all[id])); } catch (e) { dirty.add(id); throw e; } } } catch { if (!wait) wait = setTimeout(flush, 30000); }
  busy = false; if (dirty.size && !wait) wait = setTimeout(flush, 1000);
};
const newer = (a, b) => !b || (a.gone || a.done ? 1 : 0) - (b.gone || b.done ? 1 : 0) > 0 || !(b.gone || b.done) === !(a.gone || a.done) && a.at > b.at;   // an ended round never opens again
const merge = snap => {
  let news = false; const there = {};
  for (const d of snap.docs) { const r = there[d.id] = d.data(); if (r && r.id === d.id && newer(r, all[d.id])) { all[d.id] = clean(r); news = true; } }
  if (!snap.metadata?.fromCache) { for (const id in all) if (newer(all[id], there[id])) dirty.add(id); if (dirty.size && !wait) wait = setTimeout(flush, 500); }
  if (news) { write(KEY, all); B.changed(); }
};
B.connect = async () => { try { const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]), id = db && user && await user.id(); if (!id) return; col = db.collection('data/users/' + id); col.onSnapshot(merge, () => {}); } catch {} };

// ---- Rounds ----
const put = (r, soon) => { all[r.id] = r; write(KEY, all); dirty.add(r.id); if (col) { if (soon) flush(); else wait ||= setTimeout(flush, 5000); } };
B.id = () => now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
B.save = R => { R.id ||= B.id(); if (all[R.id]?.done || !R.players.some(p => p.strokes || p.scores.length)) return; put({ id:R.id, at:now(), open:clean(R) }); };
B.finish = R => { R.id ||= B.id(); put({ id:R.id, at:now(), done:1, course:R.course || 0, tee:R.tee, level:R.level, holes:[...R.holes], players:R.players.map(p => ({ name:p.name, cpu:!!p.cpu, scores:[...p.scores], log:clean(p.log || []) })) }, 1); };
B.remove = id => put({ id, at:now(), gone:1 }, 1);
const list = f => Object.values(all).filter(r => f(r) && !r.gone).sort((a, b) => b.at - a.at);
B.open = () => list(r => r.open?.players); B.done = () => list(r => r.done);
{ const old = read('islands-round'); if (old?.players) { old.id ||= B.id(); all[old.id] ||= { id:old.id, at:now(), open:clean(old) }; write(KEY, all); } write('islands-round', null); }   // from before there was a book

// ---- Numbers ----
// Each hole's log: p strokes from the green, f 1 or 0 for the fairway from the tee (par 4 and 5), g 1 on the green in par less two, x penalties, d length of the drive in metres.
B.tally = (rows, par) => {          // rows: [{ r: round, p: player }]. par(round, i): par of its i-th hole
  const t = { rounds:rows.length, holes:0, over:0, kinds:[0, 0, 0, 0, 0], logged:0, putts:0, fair:0, fairs:0, greens:0, pens:0, drive:0, aces:0, best18:null, best9:null };
  for (const q of rows) {
    let sum = 0, n = 0;
    q.p.scores.forEach((s, i) => { if (s == null) return; const o = s - par(q.r, i), l = q.p.log?.[i]; n++; sum += o; t.kinds[Math.max(0, Math.min(4, o + 2))]++; if (s === 1) t.aces++;
      if (l) { t.logged++; t.putts += l.p; t.greens += l.g || 0; t.pens += l.x || 0; if (l.f != null) { t.fairs++; t.fair += l.f; } t.drive = Math.max(t.drive, l.d || 0); } });
    t.holes += n; t.over += sum; const k = n === 18 ? 'best18' : n === 9 ? 'best9' : ''; if (k && n === q.r.holes.length && (!t[k] || sum < t[k].over)) t[k] = { over:sum, r:q.r };
  }
  return t;
};
}
