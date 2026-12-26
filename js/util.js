// Small maths helpers shared by every other file.
const G = {};                       // the game's one global namespace
G.clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
G.lerp = (a, b, t) => a + (b - a) * t;
G.file = f => { const e = document.querySelector(`link[rel=later][href^="js/${f}.js"],script[src^="js/${f}.js"]`); return e?.href || e?.src || `js/${f}.js`; };   // the address of a file that is fetched when it is needed, with its mark
G.smooth = (a, b, v) => { const t = G.clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
G.rng = seed => () => {             // mulberry32: repeatable random numbers
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
{
  const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  G.noise = (x, y) => {             // smooth value noise, -1..1
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
    u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
  };
}
G.fbm = (x, y, o = 3) => { let s = 0, a = .5; for (; o--; a *= .5, x = x * 2 + 17.3, y = y * 2 + 9.1) s += a * G.noise(x, y); return s; };
G.YD = 1.09361;                     // yards per metre
// Long jobs are written as generators that pause often, so they can be spread out while something moves on the screen.
G.finish = work => { let r; do r = work.next(); while (!r.done); return r.value; };
