// Linked devices: the round book goes to the server and comes back on the player's other devices. Knows nothing about the screen.
// Every round is sent whole when it has changed, and what is further on wins, by the same rule here, on the server (server/devices.js) and on the other devices. So it does not matter in which order things arrive.
// The places in online games and monthly tours go along too: the key to each, as an item of its own that never changes. The server knows how those games stand, so the key is all another device needs.
// If two devices joined the same game before they were linked, each keeps its own place. When a device is removed, every place gets a new key. A round in a monthly tour therefore says whose it is, and is an ordinary tournament on a device with another place.
{
const KEY = 'golf-link', B = G.book, N = G.net, L = G.league, read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
const K = G.link = { changed() {}, took() {}, prefs:null, note:'', lost:[] };   // took(ids): rounds that came from another device. prefs: { get, put } for the choices that go along. note: what is wrong, if anything. lost: places whose key was changed by someone else
let me = read();                     // { key, v, since, sent:{ id: at }, pre:{ at, json }, you, devices, recover, last: when it last went well }
const keep = () => { try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY); } catch {} };
const V = N.v; if (me && me.v !== V) { me.v = V; me.since = 0; keep(); }   // a new version may know rounds that the one before could not read: look at them all again
K.on = () => !!me; K.info = () => me; K.is = c => /^D[A-Z0-9]{8}$/.test(c); K.nice = c => (c.length === 9 ? [c.slice(0, 1), c.slice(1, 5), c.slice(5)] : c.match(/.{1,4}/g)).join('-');
const NAME = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || /Mac/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(u) ? /Mobile/.test(u) ? 'Android phone' : 'Android tablet' : /CrOS/.test(u) ? 'Chromebook' : /Windows/.test(u) ? 'Windows PC' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux PC' : 'Device'; };

// ---- What goes out and what comes in ----
const MONTHLY = /^mT[A-Z0-9]{8}-/;   // the ids of rounds in monthly tours
const out = r => {
  if (r.open?.net || r.gone && MONTHLY.test(r.id)) return null; const o = r.open || r; if (!o.league) return r; const me = L.you(o.league.code);   // a monthly round that is deleted goes on where it was, so that is not passed on
  if (me == null) { if (r.open) return null; const { league, ...q } = r; return q; } const q = { ...o, league:{ ...o.league, me } }; return r.open ? { ...r, open:q } : q;
};
const settle = r => { const o = r.open || r; if (!o.league) return true; const me = L.you(o.league.code); if (me === o.league.me) { delete o.league.me; return true; } delete o.league; return !!r.done && me == null; };   // false: a round going on in another place, or any from there when this device has a place too, as its own round has the same id
// Places. The id has a bit of the key in it, so that the same place with a new key is another item. sent[id]: 1 it is known to all, 2 it is given up
// me.other: places on other devices, in games where this one has a place of its own. They wait here, and are used if this one gives up its own.
const SEAT = /^seat-/, GONE = 2, seatId = q => `seat-${q.code}-${q.token.slice(0, 8)}`, side = q => q.kind === 'tour' ? L : N, seats = () => new Map([...N.seats(), ...L.seats()].filter(q => typeof q.token === 'string').map(q => [seatId(q), q])), places = () => new Map([...Object.entries(me.other ||= {}), ...seats()]);
const goodSeat = (id, q) => !!q && typeof q.token === 'string' && /^[\w-]{24}$/.test(q.token) && isInt(q.at, 0, 1e14) && (q.kind === 'tour' ? L.is(q.code) && isInt(q.you, 0, 1e6) : q.kind === 'game' && /^[A-Z0-9]{8}$/.test(q.code)) && seatId(q) === id;
const takeSeats = items => {         // what others gave up goes first. A place that came back with a new key stays as it is here, with strokes that are not sent yet
  const news = [], fresh = items.filter(([id, k, q]) => k !== 2 && me.sent[id] !== GONE && goodSeat(id, q)).map(([id, , q]) => [id, { kind:q.kind, code:q.code, token:q.token, at:q.at, you:q.you }]);
  for (const [id, k] of items) if (k === 2) { const q = seats().get(id), next = q && fresh.find(([, f]) => f.code === q.code && (q.kind === 'game' || f.you === q.you)); me.sent[id] = GONE; delete (me.other ||= {})[id]; if (next) side(q).turn(q.code, next[1].token); else if (q) { side(q).forget(q.code); news.push(id); } }
  for (const [id, q] of fresh) { if (!seats().has(id)) (me.other ||= {})[id] = q; me.sent[id] = 1; } return news;
};
const settleIn = () => { const news = []; for (const [id, q] of Object.entries(me.other ||= {})) { if (!seats().has(id)) { if (!side(q).seat(q)) continue; if (!seats().has(id)) continue; news.push(id); } delete me.other[id]; } return news; };   // places nobody has here yet. One that the browser has no room for stays where it is
// A device that is removed knows the keys, so every place gets a new one. me.renew: a device was removed, and everything the server has must be fetched before the keys are changed, as it may know places that this one does not. me.turn: { id: the new key }, kept until the server has it
const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, '-').replace(/\//g, '_');
const turnKeys = async () => { let ok = true; for (const [id, next] of Object.entries(me.turn || {})) { const q = places().get(id), box = me; if (q) try { await N.post(`api/${q.kind}s/${q.code}/rekey`, { token:q.token, next }); if (me !== box) return; if (me.other[id]) { delete me.other[id]; const o = { ...q, token:next }; me.other[seatId(o)] = o; } else side(q).turn(q.code, next); } catch (e) { if (me !== box) return; if (e.status !== 403 && e.status !== 404) { ok = false; continue; } if (e.status === 403) K.lost.push(q); } delete me.turn[id]; keep(); } return ok; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, list = (a, most, f) => Array.isArray(a) && a.length <= most && a.every(f), text = v => typeof v === 'string' && v.length <= 40, word = v => text(v) && /^[\w-]*$/.test(v);
const plain = (v, name) => v == null || typeof v === 'boolean' || (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' ? name ? v.length <= 40 : /^[\w .:+-]{0,60}$/.test(v) : Array.isArray(v) ? v.every(q => plain(q, name)) : Object.entries(v).every(([k, q]) => /^\w{1,20}$/.test(k) && k !== '__proto__' && plain(q, k === 'name' || k === 'po')));
const there = c => isInt(c, 0, 99) && !!G.COURSES[c], score = s => s === null || isInt(s, 1, 99), spot = b => b == null || typeof b.x === 'number' && typeof b.z === 'number';
const sound = r => {                 // is it a round that this version can show and play? It comes from outside, so nothing is taken for granted. It is one kind only, going on, ended or deleted, so that what is looked at here is what is shown
  if (!r || typeof r !== 'object' || !word(r.id) || !isInt(r.at, 0, 1e14) || !plain(r) || !!r.open + !!r.done + !!r.gone !== 1) return false; if (r.gone) return true; const o = r.open || r; if (r.open && (!isInt(o.i, 0, 90) || o.id !== r.id)) return false;
  return there(o.course || 0) && isInt(o.level, 0, 2) && (o.tee == null || isInt(o.tee, 0, G.TEES.length - 1)) && isInt(o.mode || 0, 0, 3) && list(o.holes, 90, h => isInt(h, 0, 17)) && o.holes.length > 0 && (o.won == null || list(o.won, 90, w => isInt(w, -1, 3)))
    && list(o.players, 12, p => p && text(p.name) && isInt(p.id, 0, 99) && list(p.scores, 90, score) && (p.log == null || list(p.log, 90, l => l === null || typeof l === 'object')) && (p.rival == null || isInt(p.rival, 0, G.RIVALS.length - 1)) && spot(p.ball)) && o.players.some(p => !p.extra)
    && (o.mode !== 3 || isInt(o.n, 1, 72) && list(o.field, 12, f => f && text(f.name) && isInt(f.rival, 0, 200) && list(f.scores, 90, score)))
    && (o.tour == null || word(o.tour.id) && list(o.tour.list, 20, there) && isInt(o.tour.k, 0, o.tour.list.length - 1)) && (o.league == null || L.is(o.league.code) && /^\d{4}-\d\d$/.test(o.league.month) && isInt(o.league.k, 0, 99) && isInt(o.league.me, 0, 1e6)) && (o.team == null || o.mode === 3 && isInt(o.team.of, 1, 18) && word(o.team.tour)) && (o.po == null || list(o.po, 40, h => list(h, 12, q => Array.isArray(q) && text(q[0]) && score(q[1]))));
};
const same = () => { if (!K.prefs) return; const json = JSON.stringify(K.prefs.get()); if (json !== me.pre.json) me.pre = { at:Date.now(), json }; };   // the player's choices, as one more item
const waiting = () => {              // what the server has not got
  same(); const a = [], first = [], here = places(); for (const r of B.all()) { if (me.sent[r.id] === r.at || !word(r.id)) continue; const q = out(r); if (!q) continue; const [k, f] = B.rank(r), d = JSON.stringify(q); if (d.length < 40000) a.push({ id:r.id, k, f, at:Math.round(r.at), d }); }
  if (K.prefs && me.sent.prefs !== me.pre.at) a.push({ id:'prefs', k:0, f:0, at:me.pre.at, d:me.pre.json });
  for (const [id, q] of here) if (me.sent[id] == null) first.push({ id, k:0, f:0, at:1, d:JSON.stringify({ id, seat:q }) }); for (const id in me.sent) if (SEAT.test(id) && me.sent[id] === 1 && !here.has(id)) first.push({ id, k:2, f:0, at:GONE, d:'{}' });   // one that is no longer here was left, or is over
  return [...first.sort((a, b) => b.k - a.k), ...a.sort((a, b) => b.at - a.at)];   // places first, as rounds may belong to them. Then the newest
};
const take = items => {
  const rounds = [], some = []; for (const q of items) if (SEAT.test(q.id)) try { some.push([q.id, q.k, JSON.parse(q.d)?.seat]); } catch {}
  const news = [...takeSeats(some), ...settleIn()];   // places first, as rounds may belong to them
  for (const q of items) { let r; try { r = JSON.parse(q.d); } catch { continue; }
    if (q.id === 'prefs') { if (q.at > me.pre.at) { K.prefs?.put(r); me.pre = { at:q.at, json:JSON.stringify(K.prefs?.get()) }; } if (q.at === me.pre.at) me.sent.prefs = q.at; else delete me.sent.prefs; }
    else if (!SEAT.test(q.id) && q.id === r?.id && !(r.gone && MONTHLY.test(r.id)) && sound(r) && settle(r)) rounds.push(r); }
  const took = B.take(rounds); for (const r of rounds) { const mine = B.get(r.id); if (mine.at === r.at) me.sent[r.id] = r.at; else delete me.sent[r.id]; } return [...news, ...took];   // ours is further on: send it again
};

// ---- The server ----
const call = (what, b) => N.post('api/devices' + (what ? '/' + what : ''), b, document.visibilityState === 'hidden'), seen = a => { for (const k of ['you', 'devices', 'recover']) if (k in a) me[k] = a[k]; };
const enter = (a, at) => { me = { key:a.key, v:V, since:0, sent:{}, pre:{ at, json:K.prefs ? JSON.stringify(K.prefs.get()) : '' }, last:0 }; seen(a); K.note = ''; keep(); return K.sync(); };
const forget = () => { me = null; K.note = ''; keep(); K.changed(); };
const mine = async (what, b) => { const key = me.key; try { const a = await call(what, { key, ...b }); if (me?.key === key) { seen(a); keep(); } return a; } catch (e) { if (e.status === 403 && me?.key === key) forget(); throw e; } };
K.begin = async () => { if (!me) await enter(await call('', { name:NAME() }), Date.now()); };
K.use = async code => { if (me) throw new Error('This device is already linked. Unlink it first, and then use the code.'); await enter(await call('use', { code, name:NAME() }), 0); };   // the choices made on the other device count, not the ones here
K.code = () => mine('code'); K.recover = () => mine('recover'); K.remove = async id => { const self = id === me.you, more = me.devices.length > 1; if (self) await K.sync(); await mine('remove', { device:id }); if (!me) return;
  if (self) { if (more) for (const [q, p] of seats()) if (me.sent[q] === 1) side(p).forget(p.code); return forget(); }   // the places stay on the other devices
  me.renew = 1; K.lost = []; keep(); if (busy) await busy; await K.sync(); const now = [...places().values()]; K.lost = K.lost.filter(q => !now.some(p => p.code === q.code && p.you === q.you && p.token !== q.token)); K.changed(); }   // not lost if another device of the player changed it
K.erase = async () => { await mine('delete'); forget(); };
let busy = null, again = false, soon = 0;
const run = async () => {
  const key = me.key, all = new Set(); let was = JSON.stringify([me.devices, K.note]);
  try { await turnKeys(); if (me?.key !== key) return; for (let k = 0; k < 40; k++) {
    const items = []; let n = 0; for (const q of waiting()) { n += q.d.length; if (items.length && (n > 90000 || items.length > 90)) break; items.push(q); }
    const a = await call('sync', { key, since:me.since, items }); if (me?.key !== key) return; if (a.reset) { me.since = 0; me.sent = {}; continue; }
    if (!a.full) for (const q of items) me.sent[q.id] = q.at; for (const id of take(a.items)) all.add(id); me.since = a.rev; me.last = Date.now(); seen(a); K.note = a.full ? 'There is no more room on the server, so new rounds stay on this device.' : ''; keep(); if (!a.more && (a.full || !waiting().length)) { if (!me.renew) break; me.turn = { ...Object.fromEntries([...places().keys()].map(q => [q, newKey()])), ...me.turn }; delete me.renew; keep(); await turnKeys(); if (me?.key !== key) return; }
  } } catch (e) { if (me?.key !== key) return; if (e.status === 403) return forget(); K.note = e.status ? e.message : 'No connection. Your devices are updated when it is back.'; }
  L.fill(); if (all.size) { B.changed(); K.took(all); } if (me && was !== JSON.stringify([me.devices, K.note]) || all.size) K.changed();
};
K.sync = () => { if (!me || !N.on) return Promise.resolve(); if (busy) { again = true; return busy; } clearTimeout(soon); soon = 0; return busy = run().finally(() => { busy = null; if (again) { again = false; K.sync(); } }); };
B.touched = () => { if (me && N.on && !soon) soon = setTimeout(() => { soon = 0; K.sync(); }, 1000); };   // a stroke or a new round: a moment later, so that a few changes go together
document.addEventListener('visibilitychange', () => K.sync()); addEventListener('online', () => setTimeout(K.sync, 1500)); addEventListener('pagehide', () => K.sync());   // when the player leaves for another device, and on coming back
setInterval(() => { if (document.visibilityState === 'visible') K.sync(); }, 20000);
}
