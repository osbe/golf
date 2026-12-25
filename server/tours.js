// Monthly tours: a group of friends shares a code, and every month they play the same courses with the same pins and wind, each when it suits them.
// Only results come here. A new month begins by itself, the first time someone asks in it. What is here counts: a round can go on, but never be played again.
// group: { code, at, made, cfg:{ level, tee, rounds, list: the courses }, members:[{ id, name, token }], next: id of the next member, months:{ '2026-12':{ ...cfg, seed, res:{ member:{ course's place in the list:[scores] } }, cpu:{ place:[six lists of scores] }, now:{ member:{ place:{ i: the hole, n: strokes so far, ball:[x, z], air: a shot that is on its way, or null } } } } } }
// The strokes on the hole being played are kept too, from the moment the ball is hit. So a round that is deleted in the browser goes on from the same stroke.
// A month that is closed keeps only { n: holes, t: strokes } in place of the scores.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DAY = 24 * 3600e3, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', RIVALS = 6, KEEP = 24, ID = /^T[A-Z0-9]{8}$/;
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, scores = (a, n) => Array.isArray(a) && a.length <= n && a.every(s => isInt(s, 1, 30));
const KEY = /^[\w-]{24}$/, same = (a, b) => typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b.replace(/[^\x20-\x7e]/g, '?')));
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone:'Europe/Stockholm', year:'numeric', month:'2-digit' }), monthOf = t => { const p = Object.fromEntries(fmt.formatToParts(t).map(q => [q.type, q.value])); return p.year + '-' + p.month; };
const before = m => { const [y, k] = m.split('-').map(Number); return k > 1 ? `${y}-${String(k - 1).padStart(2, '0')}` : `${y - 1}-12`; };
const cleanCfg = c => c && isInt(c.level, 0, 2) && isInt(c.tee, 0, 9) && (c.rounds === 1 || c.rounds === 4) && Array.isArray(c.list) && isInt(c.list.length, 1, 20) && c.list.every(i => isInt(i, 0, 99)) && new Set(c.list).size === c.list.length ? { level:c.level, tee:c.tee, rounds:c.rounds, list:[...c.list] } : null;
const isNum = (v, m) => typeof v === 'number' && Math.abs(v) <= m, SHOT = 'dcpebhsxz';   // see hit in js/game.js
const cleanAir = a => { if (!a || typeof a !== 'object') return null; const o = {}; for (const k of SHOT) { if (!isNum(a[k], 2 ** 32)) return null; o[k] = a[k]; } return o; };
const cleanNow = v => v && isInt(v.i, 0, 71) && isInt(v.n, 0, 30) && Array.isArray(v.ball) && v.ball.length === 2 && v.ball.every(q => isNum(q, 5000)) ? { i:v.i, n:v.n, ball:[...v.ball], air:cleanAir(v.air) } : null;
const far = w => w.n * 2 + (w.air ? 1 : 0);
class No extends Error { constructor(status, m) { super(m); this.status = status; } }

module.exports = ({ dir, max, cleanName, club, now = Date.now }) => {
  fs.mkdirSync(dir, { recursive:true }); const all = new Map(), dirty = new Set(), makers = new WeakMap(), file = g => path.join(dir, g.code + '.json');
  for (const f of fs.readdirSync(dir)) if (/^[A-Z0-9]+\.json$/.test(f)) try { const g = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); all.set(g.code, g); } catch (e) { console.error('Skipped', f, e.message); }
  const touch = g => { g.at = now(); dirty.add(g); }, drop = g => { all.delete(g.code); dirty.delete(g); fs.rmSync(file(g), { force:true }); };
  const write = () => { for (const g of dirty) try { fs.writeFileSync(file(g) + '.tmp', JSON.stringify(g)); fs.renameSync(file(g) + '.tmp', file(g)); dirty.delete(g); } catch (e) { console.error('Could not save', e.message); } };
  const sum = r => Array.isArray(r) ? { n:r.length, t:r.reduce((a, s) => a + s, 0) } : r, played = (g, id) => Object.values(g.months).some(m => m.res[id]);
  const roll = g => {                // the month it is now, made if it is new. Closes the old ones
    const id = monthOf(now()); if (g.months[id]) return id; const last = before(id);
    for (const [k, m] of Object.entries(g.months)) if (k < last) { if (!Object.keys(m.res).length) delete g.months[k]; else { for (const r of Object.values(m.res)) for (const c in r) r[c] = sum(r[c]); for (const c in m.cpu) m.cpu[c] = m.cpu[c].map(sum); delete m.now; } }
    for (const k of Object.keys(g.months).sort().slice(0, -KEEP)) delete g.months[k];
    g.months[id] = { ...g.cfg, seed:crypto.randomInt(1, 10000), res:{}, cpu:{} }; touch(g); return id;
  };
  const late = () => Math.max(0, now() - 3 * DAY);   // a round from last month can still come in for three days, from someone without a connection
  const state = (g, me) => {
    const month = roll(g), m = g.months[month], brief = q => ({ level:q.level, tee:q.tee, rounds:q.rounds, list:q.list, res:Object.fromEntries(Object.entries(q.res).map(([id, r]) => [id, Object.fromEntries(Object.entries(r).map(([c, s]) => [c, sum(s)]))])), cpu:Object.fromEntries(Object.entries(q.cpu).map(([c, a]) => [c, a.map(sum)])) });
    return { code:g.code, month, seed:m.seed, you:me.id, members:g.members.map(p => ({ id:p.id, name:p.name })), months:Object.fromEntries(Object.entries(g.months).map(([k, q]) => [k, brief(q)])), mine:m.res[me.id] || {}, now:m.now?.[me.id] || {}, cpu:m.cpu };
  };
  const enter = (g, name) => {
    let n = cleanName(name), k = 2; const base = n; while (g.members.some(p => p.name.toLowerCase() === n.toLowerCase())) n = base.slice(0, 11) + ' ' + k++;
    const p = { id:g.next++, name:n, token:crypto.randomBytes(18).toString('base64url') }; g.members.push(p); touch(g); return { ...state(g, p), token:p.token };
  };
  const result = (g, me, b) => {
    const today = roll(g), m = typeof b.month === 'string' && Object.hasOwn(g.months, b.month) ? g.months[b.month] : null; if (!m || b.month !== today && b.month !== monthOf(late())) throw new No(410, 'That month is over.');
    const n = m.rounds * 18; if (!isInt(b.k, 0, m.list.length - 1) || !scores(b.scores, n) || !b.scores.length && !b.now) throw new No(400, 'Bad request');
    const was = m.res[me.id]?.[b.k] || [], nows = (m.now ||= {})[me.id] ||= {}, w = nows[b.k]; const short = b.scores.length < was.length ? b.scores : was; if (short.some((s, i) => s !== b.scores[i] || s !== was[i])) throw new No(409, 'That round has already been played.');
    if (w && b.scores.length > w.i && b.scores[w.i] < w.n + (w.air ? 1 : 0)) throw new No(409, 'There were more strokes than that.');
    if (b.scores.length > was.length) { (m.res[me.id] ||= {})[b.k] = [...b.scores]; if (w && w.i < b.scores.length) delete nows[b.k]; touch(g); club?.tour(g, me, b.month, b.k); }
    const have = m.res[me.id]?.[b.k] || [], v = cleanNow(b.now); if (v && v.i === have.length && v.i < n && far(v) > (nows[b.k] ? far(nows[b.k]) : 0)) { nows[b.k] = v; touch(g); }
    if (Array.isArray(b.cpu) && b.cpu.length === RIVALS && b.cpu.every(a => scores(a, have.length))) { const c = m.cpu[b.k] ||= Array.from({ length:RIVALS }, () => []); b.cpu.forEach((a, i) => { if (a.length > c[i].length) { c[i].push(...a.slice(c[i].length)); touch(g); } }); }   // whoever works it out first decides, so that everyone sees the same score
    return { brief:true, month:b.month, k:b.k, mine:have, now:nows[b.k] || null };
  };
  // ask: '' to make a group, or [code, what]. guard: the limits of the address it comes from
  const ask = (code, what, b, ip, guard) => {
    if (!code) {
      const cfg = cleanCfg(b?.cfg); if (!cfg) throw new No(400, 'Bad request'); if (guard.make() || [...all.values()].filter(g => makers.get(g) === ip).length >= max.own) throw new No(429, 'Too many new tours right now. Try again later.');
      if (all.size >= max.tours) { const idle = [...all.values()].filter(g => now() - g.at > DAY && g.members.length < 2 && !g.members.some(p => played(g, p.id))).sort((a, c) => a.at - c.at)[0]; if (idle) drop(idle); else throw new No(429, 'Too many tours right now. Try again later.'); }
      let id; do id = 'T' + [...crypto.randomBytes(8)].map(n => LETTERS[n & 31]).join(''); while (all.has(id)); const g = { code:id, at:0, made:now(), cfg, members:[], next:0, months:{} }; all.set(id, g); makers.set(g, ip); return enter(g, b.name);
    }
    if (guard.blocked()) throw new No(429, 'Too many wrong codes. Try again in ten minutes.'); if (guard.busy()) throw new No(429, 'Too many questions. Try again later.');
    const g = ID.test(code) && all.get(code); if (!g) { guard.miss(); throw new No(404, 'There is no tour with that code.'); }
    if (what === 'join') { if (g.members.length >= max.members) throw new No(409, 'That tour is full.'); return enter(g, b?.name); }
    const me = g.members.find(p => same(p.token, b?.token) || what === 'rekey' && same(p.token, b?.next)); if (!me) { guard.miss(); throw new No(403, 'You are not in that tour.'); }
    if (what === 'rekey') { if (!KEY.test(b.next)) throw new No(400, 'Bad request'); if (me.token !== b.next) { me.token = b.next; touch(g); } return { ok:true }; }   // a device was removed: its key must stop working. The same question twice is fine
    if (what === 'leave') { if (!played(g, me.id)) g.members.splice(g.members.indexOf(me), 1); else me.token = crypto.randomBytes(18).toString('base64url'); touch(g); if (!g.members.length) drop(g); return { ok:true }; }   // results stay on the board
    if (what === 'result') { const r = result(g, me, b); if (b.brief) return r; } else if (now() - g.at > DAY) touch(g); return state(g, me);
  };
  const sweep = () => { for (const g of all.values()) if (now() - g.at > (g.members.length < 2 && !g.members.some(p => played(g, p.id)) ? 14 : 100) * DAY) drop(g); };
  return { all, ask, write, sweep, No, same, KEY };
};
module.exports.cleanAir = cleanAir;
