// How many come to play, day by day, without saving who they are. The owner sees it on a page of its own, see visits.html.
// A visitor is told from another by a hash of the address and the browser. The hashes are only in memory, their secret is new every day, and neither is ever saved. A browser says itself when it comes for the first time that day (fresh), and only then is it counted. So a restart counts nobody twice.
// visits.json: { '2026-12-26': { v: visitors, p: of them on phones, w, m and n: of them here for the first time that week, that month and ever, as their browsers say, from:{ site: visitors }, start and end:{ course: rounds }, kind:{ way to play: rounds begun }, no: times a limit stopped someone, bad: errors in the server } }
// visits-key.txt: what opens the page. "node server/visits.js" writes the whole link. Remove the file and restart the server for a new one.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const KEEP = 366, SITES = 30, MOST = 50000, QUIET = 150e3, KINDS = ['solo', 'here', 'net', 'month'], isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone:'Europe/Stockholm', year:'numeric', month:'2-digit', day:'2-digit' });
const keyFile = dir => path.join(dir, 'visits-key.txt');

module.exports = ({ dir, now = Date.now }) => {
  const file = path.join(dir, 'visits.json'), days = Object.create(null), up = now(), playing = new Map(), people = new Map(); let dirty = false, saved = 0, on = '', secret, seen;
  try { for (const [d, q] of Object.entries(JSON.parse(fs.readFileSync(file, 'utf8')))) if (/^\d{4}-\d\d-\d\d$/.test(d) && q && typeof q === 'object') days[d] = q; } catch (e) { if (e.code !== 'ENOENT') { console.error('Skipped the visits', e.message); try { fs.copyFileSync(file, file + '.bad'); } catch {} } }
  let key = ''; try { key = fs.readFileSync(keyFile(dir), 'utf8').trim(); } catch {} if (key.length < 24) { key = crypto.randomBytes(24).toString('base64url'); fs.writeFileSync(keyFile(dir), key + '\n', { mode:0o600 }); }
  const today = () => {
    const d = fmt.format(now()); if (d !== on) { on = d; secret = crypto.randomBytes(32); seen = new Set(); playing.clear(); people.clear(); for (const k of Object.keys(days).sort().slice(0, -KEEP)) delete days[k]; }
    dirty = true; return days[d] ||= { v:0, p:0, w:0, m:0, n:0, from:{}, start:{}, end:{}, kind:{}, no:0, bad:0 };
  };
  const add = (o, k) => { o[k] = (o[k] || 0) + 1; };
  const come = (ip, browser, m) => {   // m: what the game says. t: 'hi' when the page opens, or 'start' and 'end' of a round, and 'on' each minute while it is played. False for nonsense
    if (!m || !['hi', 'start', 'end', 'on'].includes(m.t) || m.t !== 'hi' && !isInt(m.course, 0, 99)) return false;
    const q = today(), h = crypto.createHmac('sha256', secret).update(ip + '|' + browser).digest('base64url').slice(0, 16);
    let who = people.get(h); if (!who && people.size < MOST) people.set(h, who = { no:people.size + 1, phone:m.phone === true, start:0, end:0 }); if (who && m.t in who) who[m.t]++;   // today's players, only in memory
    if (m.t === 'on') { if (playing.has(h) || playing.size < MOST) playing.set(h, { at:now(), kind:KINDS.includes(m.kind) ? m.kind : 'solo' }); return true; }   // only in memory
    if (m.fresh && typeof m.fresh === 'object' && !seen.has(h) && seen.size < MOST) { seen.add(h); q.v++; if (m.phone === true) q.p++; for (const [k, f] of [['w', 'week'], ['m', 'month'], ['n', 'ever']]) if (m.fresh[f] === true) q[k] = (q[k] || 0) + 1; const s = typeof m.from === 'string' && /^[a-z0-9-]{1,40}(\.[a-z0-9-]{1,40}){1,4}$/.test(m.from) ? m.from.replace(/^www\./, '') : ''; if (s) add(q.from, s in q.from || Object.keys(q.from).length < SITES ? s : 'others'); }
    if (m.t !== 'hi') { add(q[m.t], m.course); if (m.t === 'start' && KINDS.includes(m.kind)) add(q.kind, m.kind); } return true;
  };
  const active = () => { const o = Object.fromEntries(KINDS.map(k => [k, 0])); for (const [h, p] of playing) if (now() - p.at > QUIET) playing.delete(h); else o[p.kind]++; return o; };   // how many play right now, by kind
  const list = () => { active(); return on === fmt.format(now()) ? [...people].map(([h, p]) => ({ ...p, on:playing.has(h) })).slice(-200) : []; };   // today's players by number, the last 200
  const unique = () => { const d = fmt.format(now()), t = new Date(d + 'T12:00Z'); t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7); const from = t.toISOString().slice(0, 10), all = (k, a) => Object.entries(days).reduce((s, [e, q]) => s + (e >= a && e <= d && q[k] || 0), 0); return { week:all('w', from), month:all('m', d.slice(0, 7)) }; };   // different browsers since Monday, and since the first
  const opens = k => typeof k === 'string' && k.length === key.length && crypto.timingSafeEqual(crypto.createHash('sha256').update(k).digest(), crypto.createHash('sha256').update(key).digest());
  const write = end => { if (!dirty || !end && now() - saved < 60000) return; try { fs.writeFileSync(file + '.tmp', JSON.stringify(days), { mode:0o600 }); fs.renameSync(file + '.tmp', file); dirty = false; saved = now(); } catch (e) { console.error('Could not save', e.message); } };
  return { come, active, unique, opens, write, stopped:() => { today().no++; }, failed:() => { today().bad++; }, look:() => ({ today:fmt.format(now()), up, days, unique:unique(), players:list() }) };
};

if (require.main === module) console.log(`${(process.env.ORIGIN || 'http://localhost:8000').replace(/\/+$/, '')}${(process.env.BASE || '').replace(/\/+$/, '')}/visits#${fs.readFileSync(keyFile(process.env.DATA || path.join(__dirname, 'data')), 'utf8').trim()}`);
