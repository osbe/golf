// node test/sound.js: makes every sound a few times and checks that it is there, clean, and no longer than it should be.
const fs = require('fs'), path = require('path'), assert = require('assert'), G = new Function('const G = {};' + fs.readFileSync(path.join(__dirname, '../js/sound.js'), 'utf8') + ';return G')();
for (const n of G.sound.names) for (const rate of [44100, 48000]) for (let k = 0; k < 3; k++) { const w = G.sound.make(n, rate); let r; while (!(r = w.next()).done); assert(r.value.length === 1 || r.value.length === 2);
  for (const b of r.value) { let top = 0, e = 0; for (const v of b) { assert(Number.isFinite(v), n); top = Math.max(top, Math.abs(v)); e += v * v; } assert(top <= .901 && top > .2, `${n} ${top}`); assert(Math.sqrt(e / b.length) > .01, n + ' is silent'); assert(Math.abs(b.at(-1)) < .01, n + ' ends with a click'); assert(b.length < 5 * rate, n); } }
console.log(`${G.sound.names.length} sounds ok`);
