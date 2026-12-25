// Linked devices: the round book goes to the server and comes back on the player's other devices. Knows nothing about the screen.
// Every round is sent whole when it has changed, and what is further on wins, by the same rule here, on the server (server/devices.js) and on the other devices. So it does not matter in which order things arrive.
// Rounds in a monthly tour that are not finished stay here, as the place in the tour belongs to this browser. Finished ones go along as ordinary tournaments.
{
const KEY = 'golf-link', B = G.book, N = G.net, read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const K = G.link = { changed() {}, took() {}, prefs:null, note:'' };   // took(ids): rounds that came from another device. prefs: { get, put } for the choices that go along. note: what is wrong, if anything
let me = read();                     // { key, v, since, sent:{ id: at }, pre:{ at, json }, you, devices, recover, last: when it last went well }
const keep = () => { try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY); } catch {} };
const V = N.v; if (me && me.v !== V) { me.v = V; me.since = 0; keep(); }   // a new version may know rounds that the one before could not read: look at them all again
K.on = () => !!me; K.info = () => me; K.is = c => /^D[A-Z0-9]{8}$/.test(c); K.nice = c => (c.length === 9 ? [c.slice(0, 1), c.slice(1, 5), c.slice(5)] : c.match(/.{1,4}/g)).join('-');
const NAME = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || /Mac/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(u) ? /Mobile/.test(u) ? 'Android phone' : 'Android tablet' : /CrOS/.test(u) ? 'Chromebook' : /Windows/.test(u) ? 'Windows PC' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux PC' : 'Device'; };

// ---- What goes out and what comes in ----
const MONTHLY = /^mT[A-Z0-9]{8}-/;   // the ids of rounds in monthly tours
const out = r => { if (MONTHLY.test(r.id)) { if (!r.done) return null; const { league, ...q } = r; return q; } return r.open?.league || r.open?.net ? null : r; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, list = (a, most, f) => Array.isArray(a) && a.length <= most && a.every(f), text = v => typeof v === 'string' && v.length <= 40, word = v => text(v) && /^[\w-]*$/.test(v);
const plain = (v, name) => v == null || typeof v === 'boolean' || (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' ? name ? v.length <= 40 : /^[\w .:+-]{0,60}$/.test(v) : Array.isArray(v) ? v.every(q => plain(q, name)) : Object.entries(v).every(([k, q]) => /^\w{1,20}$/.test(k) && k !== '__proto__' && plain(q, k === 'name' || k === 'po')));
const there = c => isInt(c, 0, 99) && !!G.COURSES[c], score = s => s === null || isInt(s, 1, 99), spot = b => b == null || typeof b.x === 'number' && typeof b.z === 'number';
const sound = r => {                 // is it a round that this version can show and play? It comes from outside, so nothing is taken for granted. It is one kind only, going on, ended or deleted, so that what is looked at here is what is shown
  if (!r || typeof r !== 'object' || !word(r.id) || !isInt(r.at, 0, 1e14) || !plain(r) || !!r.open + !!r.done + !!r.gone !== 1) return false; if (r.gone) return true; const o = r.open || r; if (r.open && (!isInt(o.i, 0, 90) || o.id !== r.id)) return false;
  return there(o.course || 0) && isInt(o.level, 0, 2) && (o.tee == null || isInt(o.tee, 0, G.TEES.length - 1)) && isInt(o.mode || 0, 0, 3) && list(o.holes, 90, h => isInt(h, 0, 17)) && o.holes.length > 0 && (o.won == null || list(o.won, 90, w => isInt(w, -1, 3)))
    && list(o.players, 12, p => p && text(p.name) && isInt(p.id, 0, 99) && list(p.scores, 90, score) && (p.log == null || list(p.log, 90, l => l === null || typeof l === 'object')) && (p.rival == null || isInt(p.rival, 0, G.RIVALS.length - 1)) && spot(p.ball)) && o.players.some(p => !p.extra)
    && (o.mode !== 3 || isInt(o.n, 1, 72) && list(o.field, 12, f => f && text(f.name) && isInt(f.rival, 0, 200) && list(f.scores, 90, score)))
    && (o.tour == null || word(o.tour.id) && list(o.tour.list, 20, there) && isInt(o.tour.k, 0, o.tour.list.length - 1)) && (o.team == null || o.mode === 3 && isInt(o.team.of, 1, 18) && word(o.team.tour)) && (o.po == null || list(o.po, 40, h => list(h, 12, q => Array.isArray(q) && text(q[0]) && score(q[1]))));
};
const same = () => { if (!K.prefs) return; const json = JSON.stringify(K.prefs.get()); if (json !== me.pre.json) me.pre = { at:Date.now(), json }; };   // the player's choices, as one more item
const waiting = () => {              // what the server has not got
  same(); const a = []; for (const r of B.all()) { if (me.sent[r.id] === r.at || !word(r.id)) continue; const q = out(r); if (!q) continue; const [k, f] = B.rank(r), d = JSON.stringify(q); if (d.length < 40000) a.push({ id:r.id, k, f, at:Math.round(r.at), d }); }
  if (K.prefs && me.sent.prefs !== me.pre.at) a.push({ id:'prefs', k:0, f:0, at:me.pre.at, d:me.pre.json }); return a.sort((a, b) => b.at - a.at);   // the newest first
};
const take = items => {
  const rounds = []; for (const q of items) { let r; try { r = JSON.parse(q.d); } catch { continue; }
    if (q.id === 'prefs') { if (q.at > me.pre.at) { K.prefs?.put(r); me.pre = { at:q.at, json:JSON.stringify(K.prefs?.get()) }; } if (q.at === me.pre.at) me.sent.prefs = q.at; else delete me.sent.prefs; }
    else if (q.id === r?.id && !(r.gone && MONTHLY.test(r.id)) && sound(r)) rounds.push(r); }
  const took = B.take(rounds); for (const r of rounds) { const mine = B.get(r.id); if (mine.at === r.at) me.sent[r.id] = r.at; else delete me.sent[r.id]; } return took;   // ours is further on: send it again
};

// ---- The server ----
const call = (what, b) => N.post('api/devices' + (what ? '/' + what : ''), b, document.visibilityState === 'hidden'), seen = a => { for (const k of ['you', 'devices', 'recover']) if (k in a) me[k] = a[k]; };
const enter = (a, at) => { me = { key:a.key, v:V, since:0, sent:{}, pre:{ at, json:K.prefs ? JSON.stringify(K.prefs.get()) : '' }, last:0 }; seen(a); K.note = ''; keep(); return K.sync(); };
const forget = () => { me = null; K.note = ''; keep(); K.changed(); };
const mine = async (what, b) => { const key = me.key; try { const a = await call(what, { key, ...b }); if (me?.key === key) { seen(a); keep(); } return a; } catch (e) { if (e.status === 403 && me?.key === key) forget(); throw e; } };
K.begin = async () => { if (!me) await enter(await call('', { name:NAME() }), Date.now()); };
K.use = async code => { if (me) throw new Error('This device is already linked. Unlink it first, and then use the code.'); await enter(await call('use', { code, name:NAME() }), 0); };   // the choices made on the other device count, not the ones here
K.code = () => mine('code'); K.recover = () => mine('recover'); K.remove = async id => { const self = id === me.you; await mine('remove', { device:id }); if (self) forget(); else K.changed(); }; K.erase = async () => { await mine('delete'); forget(); };
let busy = null, again = false, soon = 0;
const run = async () => {
  const key = me.key, all = new Set(); let was = JSON.stringify([me.devices, K.note]);
  try { for (let k = 0; k < 40; k++) {
    const items = []; let n = 0; for (const q of waiting()) { n += q.d.length; if (items.length && (n > 90000 || items.length > 90)) break; items.push(q); }
    const a = await call('sync', { key, since:me.since, items }); if (me?.key !== key) return; if (a.reset) { me.since = 0; me.sent = {}; continue; }
    if (!a.full) for (const q of items) me.sent[q.id] = q.at; for (const id of take(a.items)) all.add(id); me.since = a.rev; me.last = Date.now(); seen(a); K.note = a.full ? 'There is no more room on the server, so new rounds stay on this device.' : ''; keep(); if (!a.more && (a.full || !waiting().length)) break;
  } } catch (e) { if (me?.key !== key) return; if (e.status === 403) return forget(); K.note = e.status ? e.message : 'No connection. Your devices are updated when it is back.'; }
  if (all.size) { B.changed(); K.took(all); } if (me && was !== JSON.stringify([me.devices, K.note]) || all.size) K.changed();
};
K.sync = () => { if (!me || !N.on) return Promise.resolve(); if (busy) { again = true; return busy; } clearTimeout(soon); soon = 0; return busy = run().finally(() => { busy = null; if (again) { again = false; K.sync(); } }); };
B.touched = () => { if (me && N.on && !soon) soon = setTimeout(() => { soon = 0; K.sync(); }, 1000); };   // a stroke or a new round: a moment later, so that a few changes go together
document.addEventListener('visibilitychange', () => K.sync()); addEventListener('online', () => setTimeout(K.sync, 1500)); addEventListener('pagehide', () => K.sync());   // when the player leaves for another device, and on coming back
setInterval(() => { if (document.visibilityState === 'visible') K.sync(); }, 20000);
}
