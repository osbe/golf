// The rest of a tournament's field. They play the real holes with the real physics, out of sight.
// The same file runs twice: in the page, and as a worker beside it that does the sums so the picture never waits.
// Without a worker the page does them itself, a few milliseconds at a time.
// The worker can't see the page, so its name carries the addresses of the files it needs, each with its own mark.
if (typeof window === 'undefined') { self.files = JSON.parse(self.name); importScripts(...['util', 'course', 'rivals', 'physics', 'courses', 'site'].map(f => files[f])); }
{
const inWorker = typeof window === 'undefined', url = inWorker ? '' : document.currentScript.src;
let made = '', hole = null;
// job: { id: round, i: place in the round, course, n: hole, seed, tee, wind, skill, rival, luck }
const play = function* (j) {
  const key = [j.course, j.n, j.seed, j.tee].join(); if (key !== made) { hole = G.COURSES[j.course].make(j.n, j.seed, j.tee); made = key; yield; }
  const h = hole, me = G.RIVALS[j.rival], r = G.rng(j.luck); let b = { x:0, z:0 }, k = 0;
  while (k < h.par + 7) {
    const surf = h.surf(b.x, b.z), g = G.ponder(h, b, j.wind, r, j.skill, me); let p; while (!(p = g.next()).done) yield;
    const s = G.sim(G.launch({ ...b, ...p.value, len:me.len, surf, hole:h, rnd:r }), h, j.wind, r); k++;
    if (s.mode === 'cup') return k; if (s.mode === 'water') { k++; b = G.drop(h, s.dry, b); } else if (h.oob(s.x, s.z)) k++; else b = { x:s.x, z:s.z };
    yield;
  }
  return k;
};
if (inWorker) onmessage = e => { const c = G.COURSES[e.data.course]; if (!G.has(e.data.course)) importScripts(files[c.file]); const g = play(e.data); let r; while (!(r = g.next()).done); postMessage({ ...e.data, score:r.value }); };
else {
  let w = null, own = false, cur = null; const jobs = [], F = G.field = { busy:() => false, done() {} };
  const slice = () => { if (!F.busy()) { const t = performance.now(); while ((cur || jobs.length) && performance.now() - t < 5) { cur ||= { j:jobs[0], g:play(jobs[0]) }; const r = cur.g.next(); if (r.done) { const j = cur.j; cur = null; jobs.shift(); F.done({ ...j, score:r.value }); } } } if (jobs.length) setTimeout(slice, 12); else own = false; };
  const alone = () => { if (w) w.terminate(); w = 0; if (jobs.length && !own) { own = true; slice(); } };
  F.alone = alone;                  // the worker does not answer: do it here
  F.ask = j => {
    if (jobs.some(q => q.id === j.id && q.i === j.i && q.rival === j.rival)) return; jobs.push(j);
    if (w === null) try { const of = ['util', 'course', 'rivals', 'physics', 'courses', 'site', ...G.COURSES.map(c => c.file).filter(Boolean)]; w = new Worker(url, { name:JSON.stringify(Object.fromEntries(of.map(f => [f, new URL(G.file(f), location).href]))) }); w.onerror = alone; w.onmessage = e => { const k = jobs.findIndex(q => q.id === e.data.id && q.i === e.data.i && q.rival === e.data.rival); if (k >= 0) jobs.splice(k, 1); F.done(e.data); }; } catch { w = 0; }
    if (w) w.postMessage(j); else alone();
  };
  F.clear = () => { jobs.length = 0; cur = null; if (w) { w.terminate(); w = null; } };
}
}
