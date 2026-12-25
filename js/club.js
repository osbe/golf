// The clubhouse: numbers from everyone who plays on this server. The server counts the scores (see server/club.js), and here they meet the par of each hole. Knows nothing about the screen.
{
const N = G.net, C = G.club = { data:null, at:0, failed:false, FEW:5 }, KEY = 'golf-club', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };   // FEW: how many times a hole must have been played before its average says anything
C.load = async () => { try { const r = await fetch('api/club', { cache:'no-store', signal:AbortSignal.timeout(8000) }), o = r.ok && await r.json(); if (!Array.isArray(o?.weeks) || !o.courses) throw 0; C.data = o; C.failed = false; } catch { C.failed = true; } C.at = Date.now(); };
C.sums = d => {                      // everything that needs par. kinds: holes in one, eagles or better, birdies, pars, bogeys, and worse
  const kinds = [0, 0, 0, 0, 0, 0], courses = [];
  for (const [i, q] of Object.entries(d.courses)) {
    const c = G.COURSES[i]; if (!c || c.gone) continue; let n = 0, over = 0; const holes = [];
    for (const [h, a] of Object.entries(q.holes)) { const par = c.holes[h]?.par; if (!par) continue; const k = a.slice(1).reduce((x, v) => x + v, 0); if (!k) continue; n += k; over += a[0] - par * k; holes.push({ h:+h, par, n:k, avg:a[0] / k, over:a[0] / k - par }); a.forEach((v, s) => { if (s) kinds[s === 1 ? 0 : s - par < -1 ? 1 : s - par > 1 ? 5 : s - par + 3] += v; }); }
    const sure = holes.filter(h => h.n >= C.FEW).sort((a, b) => b.over - a.over || a.h - b.h), many = sure.length > 5;
    courses.push({ i:+i, n:q.n, avg:n ? over / n * 18 : null, best:q.best && { ...q.best, over:q.best.t - c.holes.reduce((x, h) => x + h.par, 0) }, hard:many ? sure.slice(0, 3) : [], easy:many ? sure.slice(-3).reverse() : [] });
  }
  return { kinds, courses:courses.sort((a, b) => b.n - a.n || a.i - b.i) };
};

// ---- The player's name ---- who: a random number that stands for the player, the same on all linked devices. '' for someone who has not asked to be seen
C.is = v => v === '' || typeof v === 'string' && /^[\w-]{24}$/.test(v);
C.make = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, '-').replace(/\//g, '_');
C.drop = who => { const m = read(); (m.off ||= []).push(who); delete m.told; write(m); };   // the name is taken away on the server too, as soon as there is a connection
let busy = false, last = 0;
C.tell = async (who, name) => {      // the server hears the name, and which places and linked devices are the player's. Only when something is new. true: it went well
  if (!N.on || busy) return false; busy = true;
  try {
    for (const w of [...read().off || []]) { await N.post('api/club/name', { who:w, name:null }); const m = read(); m.off = (m.off || []).filter(v => v !== w); write(m); }
    if (!who) return true; const seats = [...N.seats(), ...G.league.seats()].sort((a, b) => b.at - a.at).slice(0, 60).map(q => ({ code:q.code, token:q.token })), b = { who, name, key:G.link.info()?.key, seats }, told = JSON.stringify([who, name, b.key, seats.map(q => q.token).sort()]);
    if (read().told === told) return true; if (Date.now() - last < 3000) return false; last = Date.now(); await N.post('api/club/name', b); write({ ...read(), told }); return true;
  } catch { return false; } finally { busy = false; }
};
}
