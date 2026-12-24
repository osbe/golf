// node test/green.js: how balls run on a flat green. Putts go as far as the meter says, and a ball that comes in fast is slowed down.
const fs = require('fs'), path = require('path'), assert = require('assert');
const G = new Function(['util', 'course', 'rivals', 'physics'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + '\nreturn G;')();
const flat = surf => ({ pin:{ x:999, y:0, z:999 }, hAt:() => 0, level:() => -9, grad:() => [0, 0], surf:(x, z) => surf(-z), out:() => false, treesAt:() => [] }), green = flat(() => 'green'), end = (s, h) => -G.sim(s, h, null, () => .5, false, 1 / 240).z, club = n => G.CLUBS.find(c => c.name === n);
const hit = (n, h, power = 1) => G.launch({ x:0, z:0, dir:0, club:club(n), power, surf:'fairway', hole:h });
for (const [n, m] of [['Putter, short', 5], ['Putter', 13], ['Putter, long', 32]]) for (const p of [.2, .5, 1]) { const d = end(hit(n, green, p), green); assert(Math.abs(d - m * p) < .15 + m * p * .015, `${n} at ${p}: ${d.toFixed(2)} m`); }
for (const c of G.CLUBS.filter(c => c.chip)) assert(Math.abs(end(hit(c.name, green, .8), green) - c.range * .8) < c.range * .08, c.name);
const run = (n, short) => { const edge = club(n).carry + short, h = flat(d => d > edge ? 'green' : 'fairway'); return end(hit(n, h), h) - edge; };   // metres onto a green that starts so far beyond where it lands
const wood = run('3 wood', 10), iron = run('5 iron', -10) - 10, wedge = run('Pitching wedge', -10) - 10; assert(wood > 6 && wood < 17, 'a 3 wood running up: ' + wood); assert(iron > 5 && iron < 12, 'a 5 iron landing on it: ' + iron); assert(Math.abs(wedge) < 3, 'a wedge: ' + wedge);
console.log(`3 wood runs ${wood.toFixed(0)} m onto the green, 5 iron ${iron.toFixed(0)} m, wedge ${wedge.toFixed(0)} m. greens ok`);
