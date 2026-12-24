// node test/sim.js [rounds] [course 1 to 3] [from hole] [to hole] [computer player 0 to 5]
// checks club distances and plays every hole with the computer player
const fs = require('fs'), path = require('path');
const G = new Function(['util', 'course', 'rivals', 'physics', 'nicklastorp', 'trummenas', 'carlskrona', 'solvesborg', 'ronneby', 'karlshamngamla', 'karlshamnnya', 'olofstrom', 'more', 'site'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + '\nreturn G;')();
console.log(G.CLUBS.map(c => c.name + ' ' + Math.round(c.carry * G.YD)).join(' | '));
const ME = G.RIVALS[+process.argv[6] || 0]; let bad = 0; const N = +process.argv[2] || 3, all = [], C = G.COURSES[+process.argv[3] || 1], from = +process.argv[4] || 1, to = +process.argv[5] || 18;
C.holes.forEach((_, n) => {
  if (n + 1 < from || n + 1 > to) return;
  let t0 = Date.now(), h = C.make(n, 1, 1), t1 = Date.now() - t0, rn = G.rng(n + 1), sc = [], putts = 0, log = '', worst = 0;
  for (let q = 0; q < N; q++) {
    const wind = { x:(rn() - .5) * 10, z:(rn() - .5) * 10 }; let b = { x:0, z:0 }, k = 0; h = C.make(n, q + 1, 1); worst = Math.max(worst, h.pin && Math.hypot(...h.grad(h.pin.x, h.pin.z)));
    while (k < 14) {
      const surf = h.surf(b.x, b.z), p = G.think(h, b, wind, rn, 1, ME), s = G.sim(G.launch({ ...b, ...p, len:ME.len, surf, hole:h, rnd:rn }), h, wind, rn);
      k++; putts += surf === 'green'; if (!q) log += surf[0] + Math.round(G.dist(b, h.pin)) + '>'; if (s.mode === 'cup') break;
      if (s.mode === 'water') { k++; if (!q) log += '~'; b = G.drop(h, s.dry, b); } else if (h.oob(s.x, s.z)) { k++; if (!q) log += 'O'; } else b = { x:s.x, z:s.z };
      if (isNaN(b.x)) throw 'NaN';
    }
    sc.push(k);
  }
  if (h.surf(0, 0) !== 'tee') bad++, console.log('tee?', h.surf(0, 0));
  for (const b of h.bunkers) if (![...Array(400)].some((_, i) => h.surf(b.x0 + (b.x1 - b.x0) * (i % 20) / 19, b.z0 + (b.z1 - b.z0) * (i / 20 | 0) / 19) === 'bunker')) bad++, console.log('bunker?', n + 1, b.x, b.z);
  all.push(...sc.map(s => s - h.par));
  console.log(n + 1, 'par', h.par, Math.round(h.length * G.YD) + 'yd', 'trees', h.trees.length, 'pin slope', worst.toFixed(3), 'load', t1 + 'ms', sc.join(','), 'putts', (putts / N).toFixed(1), log);
});
console.log('avg to par /hole', all.reduce((a, b) => a + b) / all.length, 'bad', bad);
