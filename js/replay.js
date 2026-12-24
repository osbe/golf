// Shot replay: what to film. Knows the shot and the ground, not the screen.
// shot: { x, z, dir, small, ts: seconds of swing before impact, end: seconds of ball, land: when it first came down, holed, f: ball positions 60 times a second }
// Time q is 0 at impact: before it the swing, after it the ball.
G.reel = {};
{
const R = G.reel, HZ = R.HZ = 60;
R.at = (s, q) => {                  // where the ball is
  const f = s.f, n = f.length / 3 - 1, k = G.clamp(q * HZ, 0, n), i = Math.min(n, Math.floor(k)), j = Math.min(n, i + 1), a = k - i, m = c => f[i * 3 + c] + (f[j * 3 + c] - f[i * 3 + c]) * a; return { x:m(0), y:m(1), z:m(2) };
};
const floor = (h, x, z) => Math.max(h.hAt(x, z), h.level(x, z));
const clear = (h, a, b) => {        // nothing between the camera and what it films
  const n = Math.max(6, Math.ceil(G.dist(a, b) / 1.2));
  for (let k = 0; k < n; k++) { const u = k / n, x = G.lerp(a.x, b.x, u), y = G.lerp(a.y, b.y, u), z = G.lerp(a.z, b.z, u); if (y < floor(h, x, z) + .04) return false;
    for (const t of h.treesAt(x, z)) { const v = (y - t.y) / t.h; if (v > -.1 && v < 1.05 && Math.hypot(x - t.x, z - t.z) < t.r + .5) return false; } }
  return true;
};
const pick = (h, aim, list) => {    // the first place with a clear view. list: [x, z, height]
  let first; for (const [x, z, up] of list) { const p = { x, y:floor(h, x, z) + up, z }; first ||= p; if (clear(h, p, aim)) return p; } return { ...first, y:first.y + 2.5 };
};
R.cuts = (s, h, tall) => {
  const go = (o, f, r) => [o.x + Math.sin(s.dir) * f + Math.cos(s.dir) * r, o.z - Math.cos(s.dir) * f + Math.sin(s.dir) * r], k = tall ? 1.35 : 1, me = R.at(s, 0), E = R.at(s, s.end), cuts = [], [bx, bz] = go(s, 0, -.6), body = { x:bx, y:h.hAt(s.x, s.z) + 1, z:bz };
  // the swing, from in front of the player
  const side = pick(h, body, [[.7, 4], [-.8, 4], [2.4, 3.2], [-2.6, 3], [3.6, 1.2], [-3.6, .6]].map(([f, r]) => [...go(s, f * k, r * k), 1.3])), one = s.small ? Math.min(s.end * .4, .9) : Math.min(1.4, s.end * .5);   // long enough to see what the player made of it
  cuts.push({ a:-Math.min(s.ts, 1.6), b:one, p:side, look:body, swing:1 });
  let from = one; const arrive = s.small ? one : Math.max(one, s.land - 1.7);
  // away it goes, from behind
  if (arrive - from > .7) { const p = pick(h, { ...me, y:me.y + 1.6 }, [[-6.5, 1.6], [-6.5, -2.4], [-4, 1.4], [-9, 0]].map(([f, r]) => [...go(s, f, r), 2.6])); cuts.push({ a:from, b:Math.min(arrive, from + 2.8), p }); }
  // and down it comes, from beside where it ends up
  const d = s.small ? Math.min(3, 1.6 + G.dist(s, E) * .15) * k : 8.5, up = s.small ? .75 : 1.7, was = R.at(s, Math.max(0, arrive)), a0 = Math.atan2(E.x - was.x, -(E.z - was.z)), low = { ...E, y:floor(h, E.x, E.z) + .25 };
  cuts.push({ a:arrive, b:s.end + 1, p:pick(h, low, [.7, -.7, 1.2, -1.2, .3, 1.8, -1.8, 2.6, -2.6].flatMap(o => [1, .7].map(q => [E.x + Math.sin(a0 + o) * d * q, E.z - Math.cos(a0 + o) * d * q, up]))), last:1 });
  return cuts;
};
// When everything in a shot happens, worked out from the swing and the flight. take: the swing as it was drawn, { ph: back or down, a: { t, ... } }
R.time = s => {
  s.end = (s.f.length / 3 - 1) / HZ; s.land ||= s.end; s.ts = 0; for (let i = 0, was = null; i < s.take.length; i++) { const e = s.take[i]; s.ts += was && was.ph === e.ph ? Math.max(0, e.a.t - was.a.t) : e.a.t; e.T = s.ts; was = e; } return s;
};
// A shot as a short text, to send to friends: numbers only, thousandths, half as many pictures. unpack checks everything, as it comes from someone else's computer.
const EV = ['bounce', 'splash', 'leaves', 'wood', 'pin', 'lip', 'cup'], RE = ['swing', 'yes', 'oh'], LOOK = ['turn', 'arms', 'hips', 'sway', 'wide', 'dip', 'fin', 'arch', 'hold', 'wag', 'pace', 'waits', 'bob', 'let'], K = v => Math.round(v * 1000), SURFS = () => Object.keys(G.SURF), MAX = 14000;
R.pack = s => {
  const back = [], down = [], m = s.move; let T = -1;
  s.take.forEach((e, i) => { const n = s.take[i + 1]; if (e.T - T < .03 && n && n.ph === e.ph) return; T = e.T; if (e.ph === 'back') back.push(K(e.a.t), K(e.a.u), K(e.a.v)); else down.push(K(e.a.t)); });
  for (let k = 2; k < 40; k *= 2) {
    const f = [], n = s.f.length / 3, was = [0, 0, 0]; for (let i = 0; i < n; i = i === n - 1 ? n : Math.min(n - 1, i + k)) for (let c = 0; c < 3; c++) { const v = K(s.f[i * 3 + c]); f.push(v - was[c]); was[c] = v; }   // each place as the way from the one before
    const d = JSON.stringify([[K(s.x), K(s.z), K(s.dir), s.club, SURFS().indexOf(s.surf), K(s.power), K(s.err), +!!s.small, +!!s.holed], ['u', 'v', 'dur', 'rate'].map(q => K(m[q])), s.peg ? [K(s.peg.x), K(s.peg.y), K(s.peg.z)] : [], LOOK.map(q => K(s.look[q])), s.look.re.flatMap(e => [RE.indexOf(e.kind), K(e.at), K(e.amt ?? 1)]), back, down, s.ev.filter(e => EV.includes(e.type)).slice(-60).flatMap(e => [EV.indexOf(e.type), K(e.q), K(e.v || 0), K(e.x), K(e.y), K(e.z)]), k, f]);
    if (d.length <= MAX) return d;
  }
  return null;
};
let guests = 0;
R.unpack = (d, hole) => {           // null if anything is wrong with it. Values that are only too big are brought back to what the game itself can make
  let q; try { q = JSON.parse(d); } catch { return null; } const nums = (a, n, min = 0) => Array.isArray(a) && a.length % n === 0 && a.length >= min * n && a.length <= 9000 && a.every(v => Number.isInteger(v) && Math.abs(v) < 5e6);
  if (!Array.isArray(q) || q.length !== 10 || !nums(q[0], 9, 1) || !nums(q[1], 4, 1) || !nums(q[2], 3) || !nums(q[3], LOOK.length, 1) || !nums(q[4], 3) || !nums(q[5], 3, 1) || !nums(q[6], 1) || !nums(q[7], 6) || !Number.isInteger(q[8]) || q[8] < 1 || q[8] > 32 || !nums(q[9], 3, 2)) return null;
  const [h, mv, peg, look, re, back, down, ev, k, df] = q, U = v => v / 1000, C = (v, a, b) => G.clamp(U(v), a, b), near = (x, y, z) => Math.abs(y) < 500 && (hole ? x > hole.x0 - 300 && x < hole.x0 + hole.w + 300 && z > hole.z0 - 300 && z < hole.z0 + hole.d + 300 : Math.abs(x) < 3000 && Math.abs(z) < 3000), by = (a, n, f) => Array.from({ length:a.length / n }, (_, i) => f(a.slice(i * n, i * n + n))), surf = SURFS()[h[4]]; if (!G.CLUBS[h[3]] || !surf || df.length / 3 * k > 60 * 90) return null;
  const move = { u:C(mv[0], 0, 1.08), v:C(mv[1], -5, 5), dur:C(mv[2], .05, 2), rate:C(mv[3], .1, 4) }, f = [], p = [0, 0, 0];
  by(df, 3, e => { const was = [...p]; for (let c = 0; c < 3; c++) p[c] += U(e[c]); if (!f.length) f.push(...p); else for (let i = 1; i <= k; i++) for (let c = 0; c < 3; c++) f.push(was[c] + (p[c] - was[c]) * i / k); });
  for (let i = 0; i < f.length; i += 3) if (!near(f[i], f[i + 1], f[i + 2])) return null; if (!near(U(h[0]), 0, U(h[1])) || peg.length && !near(...peg.map(U))) return null;
  const s = { x:U(h[0]), z:U(h[1]), dir:U(h[2]), club:h[3], surf, power:C(h[5], 0, 1.1), err:C(h[6], -1, 1), small:!!h[7], holed:!!h[8], move, peg:peg.length ? { x:U(peg[0]), y:U(peg[1]), z:U(peg[2]) } : null, look:{ ...Object.fromEntries(LOOK.map((n, i) => [n, C(look[i], -1, 4)])), id:'g' + ++guests, re:by(re, 3, e => ({ kind:RE[e[0]], at:C(e[1], 0, 90), amt:C(e[2], -1, 1) })).filter(e => e.kind).slice(0, 3) },
    take:[...by(back, 3, e => ({ ph:'back', a:{ t:C(e[0], 0, 20), u:C(e[1], 0, 1.08), v:C(e[2], -5, 5) } })), ...down.map(t => ({ ph:'down', a:{ ...move, t:C(t, 0, 20) } }))], ev:by(ev, 6, e => ({ type:EV[e[0]], q:C(e[1], 0, 90), v:C(e[2], 0, 100), x:U(e[3]), y:U(e[4]), z:U(e[5]) })).filter(e => e.type && near(e.x, e.y, e.z)).slice(0, 60), f };
  s.land = s.ev.find(e => ['bounce', 'splash', 'leaves'].includes(e.type))?.q || 0; return R.time(s);
};
R.rate = (s, q) => !s.small && q > -.12 && q < .05 ? .3 : s.holed && q > s.end - .5 && q < s.end ? .4 : 1;   // slow through the ball, and into the hole
}
