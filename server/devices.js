// Linked devices: a player's rounds, statistics and tours follow them from one device to another. No accounts: a device gets its own long random key,
// and passes the box on to another with a short code that works once, for ten minutes. Only a hash of each key is kept, so the files alone open nothing.
// box: { id, at, made, rev, kept: it has had two devices, recover: hash of that code or null, devices:[{ id, name, hash, at }], next: id of the next device, items:{ id:{ k, f, at, rev, by, d } } }
// An item is one round, as text that only the devices read. k: 0 going on, 1 ended, 2 deleted. f: how far it has come. rev: when it came here, so that a device only gets what is new to it. by: the device it came from.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const MIN = 60e3, DAY = 24 * 3600e3, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', SHORT = /^D[A-Z0-9]{8}$/, LONG = /^[A-Z0-9]{16}$/;
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, hash = s => crypto.createHash('sha256').update(s).digest('base64url'), letters = n => [...crypto.randomBytes(n)].map(b => LETTERS[b & 31]).join('');
const ahead = (a, b) => !b || (a.k - b.k || a.f - b.f || a.at - b.at) > 0;   // what is further on wins, and the later one of two that are level. The same order as in js/book.js
const good = q => q && typeof q === 'object' && typeof q.id === 'string' && /^[\w-]{1,40}$/.test(q.id) && q.id !== '__proto__' && isInt(q.k, 0, 2) && isInt(q.f, 0, 1e9) && isInt(q.at, 0, 1e14) && typeof q.d === 'string' && q.d.length <= 40000;
const cost = (id, q) => id.length + Buffer.byteLength(q.d) + 100;
class No extends Error { constructor(status, m) { super(m); this.status = status; } }

module.exports = ({ dir, max, cleanName, club, now = Date.now }) => {
  fs.mkdirSync(dir, { recursive:true }); const all = new Map(), keys = new Map(), codes = new Map(), dirty = new Set(), sizes = new Map(), saved = new WeakMap(), makers = new WeakMap(); let total = 0;   // keys: hash -> [box, device], or [box] for a recovery code. makers: box -> the address it came from, never saved. codes: short code -> { box, end }
  const file = g => path.join(dir, g.id + '.json'), size = (g, add) => { sizes.set(g, (sizes.get(g) || 0) + add); total += add; };
  const open = g => { all.set(g.id, g); for (const p of g.devices) keys.set(p.hash, [g, p]); if (g.recover) keys.set(g.recover, [g]); };
  for (const f of fs.readdirSync(dir)) if (/^[\w-]+\.json$/.test(f)) try { const g = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); g.items = Object.assign(Object.create(null), g.items); open(g); for (const id in g.items) size(g, cost(id, g.items[id])); } catch (e) { console.error('Skipped', f, e.message); }
  const from = g => { const ip = makers.get(g); return ip ? [...all.values()].filter(q => makers.get(q) === ip) : [g]; }, stop = g => { for (const [c, q] of codes) if (q.box === g) codes.delete(c); };
  const touch = g => { g.at = now(); dirty.add(g); };
  const drop = g => { all.delete(g.id); dirty.delete(g); total -= sizes.get(g) || 0; sizes.delete(g); for (const p of g.devices) keys.delete(p.hash); if (g.recover) keys.delete(g.recover); stop(g); fs.rmSync(file(g), { force:true }); };
  const idle = not => { let o = null; for (const g of all.values()) if (g !== not && !g.kept && !g.recover && now() - g.at > (Object.keys(g.items).length ? 7 : 1) * DAY && (!o || g.at < o.at)) o = g; if (o) drop(o); return !!o; };   // when it gets full: the oldest unused link makes room, if it never got a second device or a recovery code. The one device it had still has all its rounds
  const write = end => { for (const g of dirty) { if (!end && Date.now() - (saved.get(g) || 0) < 10000) continue; try { fs.writeFileSync(file(g) + '.tmp', JSON.stringify(g), { mode:0o600 }); fs.renameSync(file(g) + '.tmp', file(g)); dirty.delete(g); saved.set(g, Date.now()); } catch (e) { console.error('Could not save', e.message); } } };   // a box is written whole, so not at every stroke
  const enter = (g, name) => {
    if (g.devices.length >= max.devices) throw new No(409, `There can be ${max.devices} devices at most. Remove one first.`); const key = crypto.randomBytes(24).toString('base64url'); let n = cleanName(name, 20, 'Device'), k = 2; const base = n; while (g.devices.some(p => p.name === n)) n = base + ' ' + k++;
    const p = { id:g.next++, name:n, hash:hash(key), at:now() }; g.devices.push(p); keys.set(p.hash, [g, p]); if (g.devices.length > 1) g.kept = true; touch(g); return { key, ...view(g, p) };
  };
  const view = (g, me) => ({ you:me.id, recover:!!g.recover, devices:g.devices.map(p => ({ id:p.id, name:p.name, at:p.at })) });
  const put = (g, me, q) => {        // false: there is no room
    const was = g.items[q.id]; if (!ahead(q, was)) return true; const add = cost(q.id, q) - (was ? cost(q.id, was) : 0); if (add > 0) { if (from(g).reduce((a, q) => a + (sizes.get(q) || 0), 0) + add > max.share) return false; while (total + add > max.space) if (!idle(g)) return false; }
    if (add > 0 && (sizes.get(g) || 0) + add > max.box) {   // full: the oldest ended rounds go, and one that is older still is not taken. The devices keep theirs
      const old = Object.keys(g.items).filter(id => id !== q.id && g.items[id].k === 1 && (q.k !== 1 || g.items[id].at < q.at)).sort((a, b) => g.items[a].at - g.items[b].at); let over = sizes.get(g) + add - max.box; const go = []; for (const id of old) { if (over <= 0) break; go.push(id); over -= cost(id, g.items[id]); }
      if (over > 0) return q.k === 1; for (const id of go) { size(g, -cost(id, g.items[id])); delete g.items[id]; } touch(g);
    }
    g.items[q.id] = { k:q.k, f:q.f, at:q.at, rev:++g.rev, by:me.id, d:q.d }; size(g, add); touch(g); if (q.k) club?.item(g.id, q.id, q); return true;
  };
  const sync = (g, me, b) => {
    const since = b.since, list = b.items; if (!isInt(since, 0, 1e12) || !Array.isArray(list) || list.length > 100 || !list.every(good)) throw new No(400, 'Bad request');
    if (since > g.rev) return { reset:true };   // the server has lost something: send it all again
    let full = false; const sent = new Set(); for (const q of list) if (put(g, me, q)) sent.add(q.id); else full = true;
    const news = Object.entries(g.items).filter(([id, q]) => q.rev > since && (q.by !== me.id || !since) || sent.has(id) && q.by !== me.id).sort((a, c) => a[1].rev - c[1].rev), items = []; let n = 0, rev = g.rev, more = false;
    for (const [id, q] of news) { if (items.length && n + q.d.length > 200000) { rev = Math.max(since, items.at(-1).rev); more = true; break; } n += q.d.length; items.push({ id, k:q.k, f:q.f, at:q.at, rev:q.rev, d:q.d }); }
    return { rev, more, full, items, ...view(g, me) };
  };
  // what: '' to begin, 'use' a code, or something for a device that is in. guard: the limits of the address it comes from
  const ask = (what, b, ip, guard) => {
    if (guard.busy()) throw new No(429, 'Too many questions. Try again later.');
    if (!what) { if (guard.make() || [...all.values()].filter(g => makers.get(g) === ip).length >= max.own || all.size >= max.boxes && !idle()) throw new No(429, 'Too many new links right now. Try again later.'); const g = { id:crypto.randomBytes(12).toString('hex'), at:0, made:now(), rev:0, kept:false, recover:null, devices:[], next:0, items:Object.create(null) }; all.set(g.id, g); sizes.set(g, 0); makers.set(g, ip); return enter(g, b?.name); }
    if (guard.blocked()) throw new No(429, 'Too many wrong codes. Try again in ten minutes.');
    if (what === 'use') {
      const c = (typeof b?.code === 'string' ? b.code : '').toUpperCase().replace(/[^A-Z0-9]/g, ''), q = SHORT.test(c) && codes.get(c), old = LONG.test(c) && keys.get(hash(c)), g = q && q.end > now() ? q.box : old && old.length === 1 ? old[0] : null;
      if (!g) { guard.miss(); throw new No(404, 'That code does not work. A code can be used once, within ten minutes.'); } const r = enter(g, b.name); if (q) codes.delete(c); return r;
    }
    const [g, me] = typeof b?.key === 'string' && b.key.length < 100 && keys.get(hash(b.key)) || []; if (!me) { guard.miss(); throw new No(403, 'This device is no longer linked.'); }
    if (now() - me.at > 5 * MIN) { me.at = now(); touch(g); }
    if (what === 'sync') return sync(g, me, b);
    if (what === 'code') { stop(g); let c; do c = 'D' + letters(8); while (codes.has(c)); codes.set(c, { box:g, end:now() + 10 * MIN }); return { code:c, mins:10, ...view(g, me) }; }
    if (what === 'recover') { const c = letters(16); if (g.recover) keys.delete(g.recover); g.recover = hash(c); keys.set(g.recover, [g]); touch(g); return { code:c, ...view(g, me) }; }   // the one before stops working
    if (what === 'remove') { const p = g.devices.find(p => p.id === b.device); if (!p) throw new No(404, 'That device is already gone.'); g.devices.splice(g.devices.indexOf(p), 1); keys.delete(p.hash); stop(g); if (g.recover && g.devices.length) { keys.delete(g.recover); g.recover = null; } touch(g); if (!g.devices.length && !g.recover) drop(g); return p === me ? { ok:true } : view(g, me); }   // a device that is gone may know the codes, so they go with it. Only the last one leaves the recovery code behind
    drop(g); club?.forget(g.id); return { ok:true };     // delete: everything, for all the devices
  };
  const sweep = () => { for (const [c, q] of codes) if (q.end < now()) codes.delete(c); for (const g of all.values()) if (now() - g.at > (g.kept ? 365 : 14) * DAY) drop(g); };
  const find = key => typeof key === 'string' && key.length < 100 && keys.get(hash(key))?.[1] ? keys.get(hash(key))[0] : null;   // the box of a device
  return { all, find, ask, write, sweep, No, used:() => total };
};
