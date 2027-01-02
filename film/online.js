// Fetches rounds from a server, and films them while they are still being played: each hole when it is ready, and then the whole film. It only calls out, so nobody has to reach this computer. Runs in the generator, see share.js for what is sent.
// A round that comes is saved among the others with its id in it, so it can be seen and changed on the page here too. A change made here is sent back.
const fs = require('fs'), path = require('path'), G = require('./engine.js'), S = G.share, W = G.round, { read, store, twin, putTwin } = require('./rounds.js'), { USUAL, CALL } = require('./options.js'), { read:read0, write } = require('./queue.js');
const FILE = '.online', PACE = 10000, STILL = 45000, LAST = 120000, TRIES = 2;   // STILL: a hole is filmed when nobody has changed it for so long, as the last ball may be moved a little. LAST: the same for the film, if nobody asks for it
const device = (dir, name) => { const f = path.join(dir, FILE), was = read0(f)?.key; return S.device({ name, load:() => read0(f), keep:m => { const q = read0(f); if (name || q?.key === was) write(f, m, 0o600); } }); };   // name: for the command that links. Otherwise it must not write over a link that was made meanwhile

// What is to be done for one round. still: { hole: since when it has been the same }. Answers with the holes that can be filmed ahead, and if the whole film can be made
// Holes are filmed ahead in order from the first one that was played, as each shows the score so far. now, still and x are given, so that the test can go through a whole round in no time
const next = (r, x, still, now) => {
  const f = r.film || {}, on = r.holes.map((q, i) => ({ q, i })).filter(e => e.q.score), ok = on.length && on.every(e => W.done(e.q)), calm = ms => on.every(e => now - (still[e.i]?.at ?? now) >= ms); if (f.ask && on.some(e => W.done(e.q)) && x.ask !== f.ask) return { film:true, ahead:[] };
  if (!f.auto || x.ask != null) return { film:false, ahead:[] }; if (ok && on.length === r.holes.length && calm(LAST)) return { film:true, ahead:[] }; const ahead = []; for (const [k, e] of on.entries()) { if (k && on[k - 1].i !== e.i - 1 || !W.done(e.q) || now - (still[e.i]?.at ?? now) < STILL) break; if (!f.skip?.includes(e.i)) ahead.push(e.i); } return { film:false, ahead };
};

const online = (dir, q, { plan = require('./generator.js').plan, have = require('./generator.js').have, code = require('./generator.js').code, now = Date.now, pace = PACE } = {}) => {
  const still = {}, tried = {}, told = { json:'', at:0 }, wrote = {}; let said = '', going = true;
  const files = () => { const m = {}; let l = []; try { l = fs.readdirSync(dir).filter(f => f.endsWith('.json')); } catch {} for (const f of l) try { const r = read(path.join(dir, f)), at = fs.statSync(path.join(dir, f)).mtimeMs; if (S.ROUND.test(r?.id) && !(m[r.id]?.at > at)) m[r.id] = { f, r, at }; } catch {} return m; };   // the rounds here that are shared
  const opts = r => { const { file, make, out, rounds, films, ...u } = USUAL, { size, fps, fine, tracer } = r.film.look; return { ...u, size, fps, fine, tracer }; }, stop = l => { for (const j of l) if (!q.over(j)) q.stop(j.id); };
  const step = async () => {
    const D = device(dir); if (!D.on()) return false; const there = files(), json = r => JSON.stringify(S.clean(r));
    // what was changed on the page here. x.json: the round as it was written here, or fetched
    for (const [id, e] of Object.entries(there)) { const m = D.me.items[id]; if (m && m.k !== 2 && m.x?.json && json(e.r) !== m.x.json && json(e.r) !== json(m.d)) { D.put(id, S.clean(e.r)); D.me.items[id].x.json = json(e.r); } }
    clubs(D, true); tell(D, there); await D.sync(); if (D.note !== said) { said = D.note; console.log(said ? `The server with your rounds: ${said}` : 'The server with your rounds answers again'); } if (!D.on()) return false;
    for (const { id, r } of D.rounds()) { const m = D.me.items[id], x = m.x ||= {}, e = there[id], t = json(r), had = x.json; if (had === t) continue; x.json = t; if (had && !e) continue;   // the file was taken away here, so it is not put back
      const file = e?.f && path.join(dir, e.f), f = store(dir, e?.f, r, !!file && q.list().some(j => j.file === file && !q.over(j))); if (!e) console.log(`A new round: ${f}`); there[id] = { f, r, at:now() }; }
    clubs(D); films(D, there); D.save(); if (tell(D, there)) await D.sync(); return true;
  };
  // The player's clubs and plans, part by part. out: what was changed here, before the server is asked. Otherwise what came from there. x.json: the part as it was the last time they were the same. Without it the newest one counts
  const clubs = (D, out) => {
    const T = G.twin, here = twin(dir), mine = here ? T.parts(here) : {}, all = { ...mine }; let news = false; for (const id of new Set([...Object.keys(mine), ...Object.keys(D.me.items).filter(id => T.ID.test(id) && D.me.items[id].d)])) {
      const m = D.me.items[id], a = JSON.stringify(mine[id]), b = JSON.stringify(m?.d); if (a === b) { m.x = { json:a }; continue; } const ours = a && (!b || (m.x ? a !== m.x.json : T.time(mine[id]) > T.time(m.d)));
      if (out && ours) { D.put(id, mine[id]); D.me.items[id].x = { json:a }; } else if (!out && !ours) { all[id] = m.d; m.x = { json:b }; news = true; } } if (news) putTwin(dir, T.whole(all));
  };
  const films = (D, there) => {
    let mark = ''; for (const { id, r } of D.rounds()) {
      const e = there[id], x = D.me.items[id].x; if (!e || !x) continue; const file = path.join(dir, e.f), mine = q.list().filter(j => j.opts.online === id), active = mine.filter(j => !q.over(j)); if (D.gen(r) && D.gen(r).id !== D.me.you || !r.film || !r.film.auto && !r.film.ask) { stop(active); continue; }
      const s = still[id] ||= {}; r.holes.forEach((h, i) => { const t = JSON.stringify(h); if (s[i]?.t !== t) s[i] = { t, at:now() }; }); const { film, ahead } = next(r, x, s, now()), o = { ...opts(r), online:id, file };
      if (!film && !ahead.length && !active.length) continue; mark ||= code(); const all = plan(o, r, mark).holes, part = i => plan({ ...o, early:i }, r, mark).holes[0]?.part;
      for (const j of active) if (j.opts.early != null && (r.film.skip?.includes(j.opts.early) || j.opts.part !== part(j.opts.early))) stop([j]);   // the hole was changed or stopped while it was filmed or waited
      const { file:_, ...p } = o; if (film) { stop(active.filter(j => j.opts.early == null)); x.ask = r.film.ask || 0; x.job = q.add(file, p); continue; }
      for (const i of ahead) { const f = part(i); if (fs.existsSync(f) || active.some(j => j.opts.part === f)) continue; if ((tried[f] = (tried[f] || 0) + 1) <= TRIES) q.add(file, { ...p, early:i, part:f }); break; }   // one at a time, so that a change of another hole does not have to wait. One that goes wrong is tried again, and then left for the film
    }
  };
  // How it goes, for the pages. Not too often, as the server saves it
  const tell = (D, there) => {
    let mark = ''; const rounds = {}, l = q.list(), row = l.filter(j => !q.over(j)); for (const { id, r } of D.rounds()) {
      const e = there[id], x = D.me.items[id].x; if (!e || !r.film || D.gen(r) && D.gen(r).id !== D.me.you) continue; const j = l.find(j => j.id === x?.job), a = l.find(j => j.opts.online === id && !q.over(j)), b = a || j, old = D.me.items['gen-' + D.me.you]?.d?.rounds?.[id]; let holes = old?.holes || [];
      if (r.film.auto || r.film.ask) { const k = JSON.stringify([r.holes, r.film, l.filter(j => j.opts.online === id).map(j => [j.id, j.state])]); if (wrote[id]?.k !== k) { mark ||= code(); const o = { ...opts(r), file:path.join(dir, e.f) }; try { wrote[id] = { k, holes:have(o, r, mark).filmed }; } catch { wrote[id] = { k, holes }; } } holes = wrote[id].holes; }
      rounds[id] = { state:b ? b.state : old?.made && x.ask != null ? 'done' : 'ready', part:b?.part ? Math.round(b.part * 100) / 100 : 0, text:b?.state === 'failed' ? String(b.text).split('\n')[0].slice(0, 200) : a?.opts.early != null ? `hole ${a.opts.early + 1}` : '', holes, ...(a ? { first:row.indexOf(a), hole:a.opts.early != null ? a.opts.early + 1 : a.state === 'filming' && a.hole || undefined, left:a.state === 'filming' && a.left != null ? Math.ceil(a.left / 30) * 30 : undefined } : {}), ...(j?.state === 'done' && j.made ? { made:path.basename(j.made), ask:x.ask } : old?.made ? { made:old.made, ask:old.ask } : {}) }; if (b?.card) rounds.card = b.card;
    }
    const { card:c, ...rest } = rounds, was = D.me.items['gen-' + D.me.you]?.d, d = { v:S.V, card:c || was?.card || null, times:read0(path.join(dir, '.times')) || {}, rounds:rest }, t = JSON.stringify(d), rough = JSON.stringify(Object.values(rest).map(e => [e.state, e.text, e.holes, e.made, e.hole, e.first])); if (was && (t === JSON.stringify(was) || rough === told.json && now() - told.at < 30000)) return false; told.json = rough; told.at = now(); D.put('gen-' + D.me.you, d); return true;
  };
  const loop = async () => { while (going) { let on = false; try { on = await step(); } catch (e) { if (e.message !== said) console.error('The rounds on the server: ' + (said = e.message)); } await new Promise(ok => setTimeout(ok, on ? pace : 3000)); } }; if (pace) loop(); return { step, stop:() => going = false };
};

// node film/film.js link <server> <code>: links this computer, with a code that the page shows. And unlink
const link = async (dir, at, code, name) => { const to = S.tidy(at || ''); if (!to || !code) throw new Error(`Write it like this: ${CALL} link https://golf.example.org DABC-DEFG-H, with the code that the page shows`); let pass = process.env.PASSWORD || ''; const D = device(dir, name || 'Generator');
  for (;;) try { await D.use(to, pass, code); break; } catch (e) { if (e.status !== 401 || !process.stdin.isTTY) throw e; const rl = require('readline').createInterface({ input:process.stdin, output:process.stdout }); pass = await new Promise(ok => rl.question(pass ? 'Wrong password. Try again: ' : 'The password of the server: ', ok)); rl.close(); }
  const n = D.rounds().length; return `Linked with ${to}. ${n === 1 ? '1 round is' : `${n} rounds are`} there.`; };
const unlink = async dir => { const D = device(dir, 'Generator'); if (!D.on()) return 'It was not linked'; try { await D.remove(D.me.you); } catch (e) { if (e.status !== 403) throw e; D.forget(); } return 'It is no longer linked. The rounds and films here are kept'; };
module.exports = { online, next, link, unlink, FILE };
