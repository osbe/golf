// node test/green.js: how balls run on a flat green. Putts go as far as the meter says, and a ball that comes in fast is slowed down.
const fs = require('fs'), path = require('path'), assert = require('assert');
const G = new Function(['util', 'course', 'rivals', 'physics'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + '\nreturn G;')();
const flat = surf => ({ pin:{ x:999, y:0, z:999 }, hAt:() => 0, level:() => -9, grad:() => [0, 0], surf:(x, z) => surf(-z), out:() => false, treesAt:() => [] }), green = flat(() => 'green'), end = (s, h) => -G.sim(s, h, null, () => .5, false, 1 / 240).z, club = n => G.CLUBS.find(c => c.name === n);
const hit = (n, h, power = 1) => G.launch({ x:0, z:0, dir:0, club:club(n), power, surf:'fairway', hole:h });
for (const [n, m] of [['Putter, short', 5], ['Putter', 13], ['Putter, long', 32]]) for (const p of [.2, .5, 1]) { const d = end(hit(n, green, p), green); assert(Math.abs(d - m * p) < .15 + m * p * .015, `${n} at ${p}: ${d.toFixed(2)} m`); }
for (const c of G.CLUBS.filter(c => c.chip)) assert(Math.abs(end(hit(c.name, green, .8), green) - c.range * .8) < c.range * .08, c.name);
const run = (n, short) => { const edge = club(n).carry + short, h = flat(d => d > edge ? 'green' : 'fairway'); return end(hit(n, h), h) - edge; };   // metres onto a green that starts so far beyond where it lands
const wood = run('3 wood', 10), iron = run('5 iron', -10) - 10, wedge = run('Pitching wedge', -10) - 10; assert(wood > 6 && wood < 17, 'a 3 wood running up: ' + wood); assert(iron > 5 && iron < 12, 'a 5 iron landing on it: ' + iron); assert(Math.abs(wedge) < 3, 'a wedge: ' + wedge);
// A pure wedge off the fairway hops on and then spins back. A little off the snap, or out of the rough, it does not. An iron still runs, but less when it is pure
const spun = (n, o = {}, power = 1) => { const s = G.launch({ x:0, z:0, dir:0, club:club(n), power, surf:'fairway', hole:green, ...o }); let land, far = 0; while (s.mode === 'air' || s.mode === 'roll') { G.step(s, 1 / 240, green, null, () => .5); if (s.ev.length) { land ??= -s.z; far = Math.max(far, -s.z); } } return { land, back:far + s.z, end:-s.z - land }; };
for (const n of ['Pitching wedge', 'Gap wedge', 'Sand wedge', 'Lob wedge']) { const p = spun(n), off = spun(n, { err:.2 }); assert(p.back > .8 && p.back < 5, `${n} spins back ${p.back.toFixed(1)} m`); assert(off.back < .7 && off.end > p.end, `${n} off the snap: ${off.back.toFixed(1)} m`); assert(spun(n, { surf:'rough' }).back < .1, n + ' from the rough'); assert(Math.abs(p.land - club(n).carry) < 1, n + ' flies as far as before'); }
{ // the flagstick takes the spin, so the ball does not shoot back from it. On a slope that a putt would roll down, a ball that spins back still comes to rest
  const s = spun('Pitching wedge').land, at = { ...green, pin:{ x:0, y:0, z:-s + .5 } }, b = G.launch({ x:0, z:0, dir:0, club:club('Pitching wedge'), power:1, surf:'fairway', hole:at }); G.sim(b, at, null, () => .5, false, 1 / 240); assert(b.ev.some(e => e.type === 'pin'), 'hits the flagstick'); assert(-b.z > s - 6, 'back from the flagstick: ' + (s + b.z));
  const hill = { ...green, hAt:(x, z) => -z * .1, grad:() => [0, -.1] }, c = G.sim(hit('Sand wedge', hill), hill, null, () => .5, false, 1 / 240); assert(c.t < 40, 'it stops: ' + c.t);
}
{ // tap-ins: always a stroke that drops, also across a slope, and not from further away
  const at = (x, z, slope = 0) => [{ ...green, pin:{ x:0, y:0, z:0 }, hAt:(x, z) => x * slope, grad:() => [slope, 0] }, { x, z }];
  for (const slope of [0, .02, .05]) for (let a = 0; a < 6.3; a += .4) for (const easy of [true, false]) { const [h, b] = at(Math.sin(a) * .29, Math.cos(a) * .29, slope), q = G.tapin(h, b, easy, easy); assert(q, `a tap-in at ${a} on ${slope}`); const r = G.rng(q.seed); assert.equal(G.sim(G.launch({ ...b, ...q, surf:'green', hole:h, rnd:easy ? () => .5 : r }), h, null, r, easy, 1 / 240).mode, 'cup'); }
  assert.equal(G.tapin(...at(0, .32)), null); assert.equal(G.tapin({ ...at(0, 0)[0], surf:() => 'fringe' }, { x:0, z:.2 }), null);
}
const seven = spun('7 iron'); assert(seven.back < .1 && seven.end > 2 && seven.end < spun('7 iron', { err:.2 }).end, 'a 7 iron: ' + seven.end);
{ // nothing is quite even: a perfect stroke is not always the same one, short putts are safe, and Novice has none of it
  for (const [k, q] of Object.entries(G.SURF)) assert(q.bump >= 0, k + ' says how uneven it is');
  const sd = a => { const m = a.reduce((x, y) => x + y) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); }, runs = (n, f) => Array.from({ length:n }, (_, i) => { const r = G.rng(i * 7919 + 1); r(); return f(r); });
  const iron = runs(600, r => G.sim(G.launch({ x:0, z:0, dir:0, club:club('7 iron'), power:1, surf:'fairway', hole:green, rnd:r }), green, null, r)), side = sd(iron.map(s => s.x)), long = sd(iron.map(s => s.z)); assert(side > .8 && side < 2.5 && long > 1 && long < 3, `7 iron ${side} ${long}`);
  const holed = (d, easy) => { const h = { ...green, pin:{ x:0, y:0, z:-d } }, c = G.CLUBS.find(q => q.putter && q.range >= d * 1.25); return runs(600, r => G.sim(G.launch({ x:0, z:0, dir:0, club:c, power:(d + .4) / c.range, surf:'green', hole:h, rnd:easy ? () => .5 : r }), h, null, r, easy, 1 / 240).mode === 'cup').filter(Boolean).length / 600; };
  const near = [1, 2, 3, 5, 8, 12].map(d => holed(d)); assert(near[1] > .99 && near[2] > .95 && near[3] > .7 && near[3] < .95 && near[4] > .45 && near[4] < .75 && near[5] < .6, 'perfect putts holed: ' + near); assert.equal(holed(12, true), 1, 'Novice');
  const still = [1, 2].map(() => G.sim(hit('7 iron', green), green)); assert(still[0].x === 0 && still[0].z === still[1].z, 'the caddie works without chance');
}
console.log(`3 wood runs ${wood.toFixed(0)} m onto the green, 5 iron ${iron.toFixed(0)} m, wedge ${wedge.toFixed(0)} m. A pure sand wedge comes back ${spun('Sand wedge').back.toFixed(1)} m. greens ok`);
