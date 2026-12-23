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
R.rate = (s, q) => !s.small && q > -.12 && q < .05 ? .3 : s.holed && q > s.end - .5 && q < s.end ? .4 : 1;   // slow through the ball, and into the hole
}
