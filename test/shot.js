// node test/shot.js: hits shots, packs them as they are sent to friends, and checks that they arrive intact and that nonsense is turned away.
const fs = require('fs'), path = require('path'), assert = require('assert');
const G = new Function(['util', 'course', 'rivals', 'physics', 'nicklastorp', 'trummenas', 'carlskrona', 'solvesborg', 'ronneby', 'karlshamngamla', 'karlshamnnya', 'olofstrom', 'more', 'site', 'replay'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n') + '\nreturn G;')();
const look = { turn:1.02, arms:.98, hips:1, sway:1, wide:1, dip:0, fin:.1, arch:0, hold:.2, wag:1, pace:1, waits:1, bob:0, let:0, id:7, re:[{ kind:'swing', at:0, amt:.2 }, { kind:'yes', at:3, amt:1 }] };
let most = 0, off = 0, n = 0, last;
for (const c of [1, 2, 3]) for (const hole of [0, 3, 8]) { const h = G.COURSES[c].make(hole, 5, 1), r = G.rng(c * 100 + hole); let b = { x:0, z:0 };
  for (let k = 0; k < 9; k++) {
    const surf = h.surf(b.x, b.z), p = G.think(h, b, { x:2, z:1 }, r, 1.4, G.RIVALS[k % 6]), st = G.launch({ ...b, ...p, len:1, surf, hole:h, rnd:r }), f = [st.x, st.y, st.z], ev = []; let i = 0;
    while (st.mode === 'air' || st.mode === 'roll') { G.step(st, 1 / 240, h, { x:2, z:1 }, r, false); if (++i % 4 === 0) f.push(st.x, st.y, st.z); for (const e of st.ev.splice(0)) ev.push({ ...e, q:st.t }); } f.push(st.x, st.y, st.z);
    const take = []; for (let t = 1 / 60; t < 1; t += 1 / 60) take.push({ ph:'back', a:{ t, u:t, v:1 } }); for (let t = 0; t < .3; t += 1 / 60) take.push({ ph:'down', a:{ t, u:1, v:.5, dur:.3, rate:1 } });
    const s = G.reel.time({ x:b.x, z:b.z, dir:p.dir, club:p.club.i, surf, power:p.power, err:p.err, small:false, holed:st.mode === 'cup', peg:null, move:{ u:1, v:.5, dur:.3, rate:1 }, look, take, ev, f }), d = G.reel.pack(s), q = G.reel.unpack(d, h); assert(q, 'arrives'); assert(Math.abs(q.power - s.power) < .001 && Math.abs(q.err - s.err) < .001, 'nothing cut from a real shot'); last = d; n++;
    most = Math.max(most, d.length); for (let t = 0; t <= s.end; t += .1) { const A = G.reel.at(s, t), B = G.reel.at(q, t); off = Math.max(off, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z)); }
    assert(Math.abs(q.end - s.end) < .15 && Math.abs(q.ts - s.ts) < .05, 'same time'); assert.equal(q.club, s.club); assert.equal(q.surf, s.surf); assert.equal(q.holed, s.holed); { const A = f.slice(-3), B = q.f.slice(-3); assert(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) < .01, 'ends in the same place'); } assert(G.reel.cuts(q, h, true).length > 1);
    if (st.mode === 'cup') break; b = st.mode === 'water' ? G.drop(h, s.dry || b, b) : h.oob(st.x, st.z) ? b : { x:st.x, z:st.z };
  } }
assert(most <= 14000); assert(off < 1, 'close all the way: ' + off);
const bad = f => { const q = JSON.parse(last); f(q); return JSON.stringify(q); };
for (const d of ['', 'x', 'null', '[]', '{}', bad(q => q[0][3] = 999), bad(q => q[0][4] = -1), bad(q => q[9][1] = 'a'), bad(q => q[9][1] = null), bad(q => q[9] = []), bad(q => q[9].push(1)), bad(q => q[8] = 0), bad(q => q[8] = 1e9), bad(q => q[3] = { length:14 }), bad(q => q[5] = []), bad(q => q[1][0] = 1e300)]) assert.equal(G.reel.unpack(d), null, d.slice(0, 40));
{ const q = G.reel.unpack(bad(q => { q[0][5] = 4e6; q[0][6] = -4e6; q[1] = [4e6, 4e6, 4e6, 4e6]; q[3].fill(4e6); q[4] = Array(30).fill([0, 4e6, 4e6]).flat(); q[7] = [0, 1000, 4e6, 0, 0, 0, 0, 1000, 1000, 4e6, 0, 0]; })); assert.deepEqual([q.power, q.err, q.move, q.look.turn, q.look.re.length, q.look.re[0].amt, q.ev.map(e => e.v)], [1.1, -1, { u:1.08, v:5, dur:2, rate:4 }, 4, 3, 1, [100]]); }
for (const f of [q => q[9][1] = 4e6, q => q[9][3] = -4e6, q => q[0][0] = 4e6, q => q[2] = [0, 0, 4e6]]) assert.equal(G.reel.unpack(bad(f)), null, 'far away');
console.log(`${n} shots, longest ${most} characters, at most ${(off * 100).toFixed(1)} cm off`); console.log('shots ok');
