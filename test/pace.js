// node test/pace.js
// Tries js/pace.js on make-believe computers: does the picture stay sharp when it can, and does it come back?
const fs = require('fs'), path = require('path'), G = new Function(['util', 'pace'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + '\nreturn G;')();
let bad = 0; const is = (ok, what) => { console.log(ok ? 'ok ' : 'BAD', what); if (!ok) bad++; };
// cost(p, second): seconds for one picture. noise: how much a second differs from the next. Gives how it stood at the end of each hole of a minute
const play = (cost, noise, seed, holes = 9) => { const p = G.pace(2), r = G.rng(seed), out = []; let at = 0; for (let h = 0; h < holes; h++) { p.hole(); for (let t = 0, k = 1, s = -1; t < 60;) { if (Math.floor(t) !== s) { s = Math.floor(t); k = 1 + (r() * 2 - 1) * noise; } const c = Math.max(.0167, cost(p, at + t) * k); p.frame(c); t += c; } at += 60; out.push({ scale:p.scale, quality:p.quality, cost:cost(p, at) }); } return out; };
const runs = (cost, noise, holes) => Array.from({ length:300 }, (_, i) => play(cost, noise, i + 1, holes)), share = (all, f) => all.filter(f).length / all.length, px = p => p.scale ** 2;

is(share(runs(() => .012, .1), o => o.every(e => e.scale === 1 && e.quality === 2)) === 1, 'a fast computer always gets the full picture');
for (const noise of [.02, .05, .1, .15]) { const s = share(runs(() => .026, noise), o => o.at(-1).scale < .6); is(s < .05, `fewer pixels don't help, speed varies by ${noise * 100}%: ends blurry in ${(s * 100).toFixed(1)}% of runs`); }
{ const all = runs(() => .026, .15, 18).filter(o => o.slice(0, 12).some(e => e.scale < .6)); is(all.length > 5 && share(all, o => o.slice(-6).some(e => e.scale === 1)) > .95, `and when it does, the full picture is back within a few holes (${all.length} such runs)`); }
is(share(runs(p => .004 + .03 * px(p), .05), o => o.at(-1).cost < .0215 || o.at(-2).cost < .0215) > .98, 'a slow graphics card gets fewer pixels, and a game that runs');
is(share(runs(p => .004 + .03 * px(p), .05), o => o.at(-1).scale > .5) === 1, 'but not fewer than it needs');
is(share(runs((p, t) => (.004 + .009 * px(p)) * (t < 90 ? 2.6 : 1), .05), o => o[0].scale < 1 && o.at(-1).scale === 1) > .98, 'something else kept the computer busy for a while: the picture comes back');
is(share(runs(p => Math.ceil((.004 + .021 * px(p)) / .01667) * .01667, 0), o => o[0].scale < 1 && o[0].cost < .0215) === 1, 'a screen that only shows whole steps: several steps down are tried before it gives up');
console.log('bad', bad); process.exit(bad ? 1 : 0);
