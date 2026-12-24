// Makes the sounds, as plain numbers, so that it also runs without a browser. js/audio.js plays them.
// G.sound.make(name, rate) works in small steps and returns [left, right], or [middle] for sounds that come from one place.
G.sound = {};
{
const TAU = 6.28318530718, rnd = (a, b) => a + Math.random() * (b - a), near = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let sr = 44100;
const blank = (len, n = 1) => Array.from({ length:n }, () => new Float32Array(Math.ceil(len * sr)));
// A filter that can move while it works. Returns [low, band] for each sample.
const filter = (f, q) => { let a = 0, b = 0, g, k = 1 / q, d; const F = { band:0, low:0, set:(f, q2) => { g = Math.tan(Math.PI * clamp(f, 20, sr * .45) / sr); if (q2) k = 1 / q2; d = 1 / (1 + g * (g + k)); }, run:x => { const v = d * (a + g * (x - b)), l = b + g * v; a = 2 * v - a; b = 2 * l - b; F.band = v * k; F.low = l; return F; } }; F.set(f); return F; };
// Something hard that is struck: it rings at its own pitches. modes: [pitch, seconds to fade, strength]
const ring = (b, at, modes, amp = 1, soft = .0004) => { for (const [f, len, k] of modes) { const s = Math.floor(at * sr), n = Math.min(b.length - s, Math.ceil(len * 7 * sr)), w = TAU * f / sr, ph = rnd(0, .6); for (let i = 0; i < n; i++) { const t = i / sr; b[s + i] += amp * k * Math.sin(w * i + ph) * Math.exp(-t / len) * (1 - Math.exp(-t / soft)); } } };
// Air, grass, sand, water: noise in a band from f to to. up: seconds to its loudest, len: seconds to fade
const air = (b, at, { f, to = f, q = .7, up = .001, len, amp = 1, low, grain = 0 }) => { const s = Math.floor(at * sr), n = Math.min(b.length - s, Math.ceil((up + len * 6) * sr)), F = filter(f, q); let g = 1; for (let i = 0; i < n; i++) { const t = i / sr; if (i % 32 === 0) { F.set(f * (to / f) ** clamp(t / (up + len * 2), 0, 1)); if (grain) g += (Math.random() < grain ? rnd(.6, 2.2) : .15) * .5 - g * .5; } F.run(Math.random() * 2 - 1); b[s + i] += amp * g * (low ? F.low : F.band) * (t < up ? (t / up) ** 2 : Math.exp((up - t) / len)); } };
// A dull blow: the pitch falls as it dies
const thump = (b, at, f, to, len, amp) => { const s = Math.floor(at * sr), n = Math.min(b.length - s, Math.ceil(len * 6 * sr)); let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += TAU * (to + (f - to) * Math.exp(-t / len * 2)) / sr; b[s + i] += amp * Math.sin(p) * Math.exp(-t / len) * (1 - Math.exp(-t / .0012)); } };
const level = (o, peak = .9) => { let m = 1e-9; for (const b of o) for (let i = 0; i < b.length; i++) m = Math.max(m, Math.abs(b[i])); for (const b of o) { for (let i = 0; i < b.length; i++) b[i] *= peak / m; const n = Math.min(b.length, .02 * sr | 0); for (let i = 0; i < n; i++) b[b.length - 1 - i] *= i / n; } return o; };

// ---- People ----
const put = (o, g, s, amp, pan) => { const l = amp * Math.cos((pan + 1) * .7854), r = amp * Math.sin((pan + 1) * .7854), [L, Q] = o, n = Math.min(g.length, L.length - s); for (let i = 0; i < n; i++) { L[s + i] += g[i] * l; Q[s + i] += g[i] * r; } };
// One clap. hollow: 0 for flat fingers, 1 for cupped hands. The palms meet twice within a few thousandths of a second. Far away the high tones are gone.
const clap = (hollow, far) => {
  const b = new Float32Array(.07 * sr | 0), a = filter(1500 - 850 * hollow, 1.7 + hollow), c = filter(2900 - 1000 * hollow, 1.1), two = rnd(.0008, .0035), dull = Math.exp(-TAU * (9000 / far ** .7) / sr); let y = 0;
  for (let i = 0; i < b.length; i++) { const t = i / sr, u = t - two, e = Math.exp(-t / .0016) * .7 + (u > 0 ? Math.exp(-u / .0034) + .14 * Math.exp(-u / .013) : 0), x = (Math.random() * 2 - 1) * e; y = (a.run(x).band * (.9 + hollow) + c.run(x).band * (1.1 - .6 * hollow)) * (1 - dull) + y * dull; b[i] = y; }
  return b;
};
// People who clap, each with their own hands, pace and place. They start when they have understood, and tire one by one.
const applause = function* (o, n, len, at = 0) {
  for (let p = 0; p < n; p++) {
    const far = p < 3 ? rnd(1.4, 2.4) : 2 + 6 * Math.sqrt(Math.random()), h = clamp(.45 + .5 * near(), 0, 1), own = Array.from({ length:3 }, () => clap(clamp(h + rnd(-.12, .12), 0, 1), far)), pan = rnd(-.85, .85), stop = len * (1 - .55 * Math.random() ** 1.6), amp = rnd(.7, 1.2) / far; let beat = 1 / rnd(3.1, 5.2), t = at + .04 + Math.abs(near()) * (n < 9 ? .55 : .4), first = 0;
    while (t < at + stop && t < o[0].length / sr - .08) { const w = (t - at) / stop, k = Math.min(1, .55 + .2 * first++) * (1 - .65 * w ** 4) * rnd(.75, 1.15); put(o, own[Math.random() * 3 | 0], t * sr | 0, amp * k, pan); t += beat * (1 + .06 * near()) * (1 + .45 * w ** 5); }
    if (p % 4 === 3) yield;
  }
};
// A voice: puffs of air from the throat, shaped by a mouth that moves. pitch and mouth: [part of the way, value] and [part of the way, [four pitches where the mouth rings]]
const along = (l, u) => { let i = 1; while (i < l.length - 1 && u > l[i][0]) i++; const [a, x] = l[i - 1], [b, y] = l[i], k = clamp((u - a) / (b - a), 0, 1), s = k * k * (3 - 2 * k); return Array.isArray(x) ? x.map((v, j) => v + (y[j] - v) * s) : x + (y - x) * s; };
const voice = (len, pitch, mouth, { size = 1, breath = .1, rough = .012, far = 3 } = {}) => {
  const b = new Float32Array(len * sr | 0), G4 = [1, .62, .34, .16], F = [90, 110, 170, 260].map(() => filter(500, 5)), vib = rnd(4.6, 6.2), dull = Math.exp(-TAU * (8000 / far ** .6) / sr); let p = Math.random(), was = 0, y = 0, wob = 0, f0 = 200;
  for (let i = 0; i < b.length; i++) {
    const t = i / sr, u = t / len;
    if (i % 32 === 0) { wob = wob * .93 + near() * rough; f0 = along(pitch, u) * (1 + wob + .012 * Math.sin(TAU * vib * t) * clamp(t * 3 - .5, 0, 1)); const m = along(mouth, u); F.forEach((q, j) => q.set(m[j] * size, m[j] * size / (70 + 55 * j + f0 * .12))); }
    p += f0 / sr; if (p >= 1) p -= 1; const open = p < .42 ? .5 - .5 * Math.cos(Math.PI * p / .42) : p < .58 ? Math.cos(Math.PI / 2 * (p - .42) / .16) : 0, x = (open - was) * sr / f0 * .02 + (Math.random() * 2 - 1) * breath * (.25 + open); was = open;
    let v = 0; for (let j = 0; j < 4; j++) v += G4[j] * F[j].run(x).band; y = v * (1 - dull) + y * dull; b[i] = y * Math.min(1, t / .07) * Math.min(1, (1 - u) / .3) ** 1.3;
  }
  let e = 0; for (let i = 0; i < b.length; i++) e += b[i] * b[i]; e = .12 / Math.sqrt(e / b.length + 1e-12); for (let i = 0; i < b.length; i++) b[i] *= e; return b;
};
const AH = [800, 1250, 2700, 3700], EH = [560, 1850, 2600, 3600], EE = [330, 2200, 2950, 3700], OO = [360, 820, 2350, 3400], OH = [520, 900, 2500, 3500], AW = [640, 1000, 2550, 3500];
const SHOUT = {
  woo:f => [rnd(.7, 1.3), [[0, f * .8], [.3, f * 1.45], [.7, f * 1.35], [1, f * .9]], [[0, OO], [1, OO.map((v, i) => i < 2 ? v * 1.15 : v)]], { breath:.06 }],
  yeah:f => [rnd(.5, .95), [[0, f * 1.05], [.25, f * 1.3], [1, f * .8]], [[0, EE], [.2, EH], [.65, AH], [1, AH]], { breath:.12, rough:.022 }],
  ah:f => [rnd(.9, 1.7), [[0, f * .9], [.25, f * 1.2], [1, f * .85]], [[0, AW], [.3, AH], [1, AW]], { breath:.16, rough:.02 }],
  ohh:f => [rnd(.75, 1.35), [[0, f * .98], [.18, f * 1.1], [1, f * .68]], [[0, AW], [.35, OH], [1, OO]], { breath:.12 }],
};
const shouts = function* (o, n, kinds, spread, at, amp, high) { for (let i = 0; i < n; i++) { const man = Math.random() < .6, f = (man ? rnd(135, 200) : rnd(235, 330)) * high, [len, pitch, mouth, c] = SHOUT[kinds[Math.random() * kinds.length | 0]](f), far = rnd(2, 6); put(o, voice(len, pitch, mouth, { ...c, far, size:man ? rnd(.94, 1.04) : rnd(1.1, 1.2) }), (at + Math.abs(near()) * spread) * sr | 0, amp * 3 / far * rnd(.6, 1.1), rnd(-.8, .8)); yield; } };
const whistle = (o, at, amp) => { const len = rnd(.45, .7), f = rnd(1900, 2400), b = new Float32Array(len * sr | 0), pitch = Math.random() < .5 ? [[0, f * .8], [.25, f * 1.35], [.55, f], [1, f * 1.45]] : [[0, f], [.35, f * 1.3], [1, f * .85]], F = filter(f, 9); let p = 0, q = f; for (let i = 0; i < b.length; i++) { const u = i / b.length; if (i % 32 === 0) { q = along(pitch, u); F.set(q); } p += TAU * q / sr; b[i] = (.35 * Math.sin(p) + .5 * F.run(Math.random() * 2 - 1).band) * Math.min(1, u * 14) * Math.min(1, (1 - u) * 6); } put(o, b, at * sr | 0, amp, rnd(-.7, .7)); };
// The open air: a few faint echoes from trees and people, a little later and duller on the other side
const outside = (o, wet) => { const d = [.019, .029, .043, .061, .083], src = o.map(b => b.slice()); for (let c = 0; c < 2; c++) { let y = 0; const x = src[1 - c], z = src[c], b = o[c], D = d.map((t, k) => Math.round((t + c * .0037 * (k + 1)) * sr)); for (let i = 0; i < b.length; i++) { let v = 0; for (let k = 0; k < 5; k++) { const j = i - D[k]; if (j >= 0) v += (k % 2 ? x[j] : z[j]) * (1 - k * .15); } y += (v - y) * .22; b[i] += y * wet; } } return o; };
// Evens out a crowd, so that the nearest pair of hands does not decide how loud all the others are
const press = o => { let e = 0, n = 0; for (const b of o) for (let i = 0; i < b.length; i++) if (b[i] > .002 || b[i] < -.002) { e += b[i] * b[i]; n++; } const k = .3 / Math.sqrt(e / (n || 1)); for (const b of o) for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * k); return o; };
const people = function* (len, n, work) { const o = blank(len + .4, 2); if (n) yield* applause(o, n, len); if (work) yield* work(o); return press(outside(o, .3)); };

// ---- The sounds ----
const LIST = {
  few:() => people(2.4, 5), some:() => people(3.2, 28), many:() => people(4.2, 130),
  cheer:() => people(4, 110, function* (o) { yield* shouts(o, 15, ['woo', 'yeah', 'ah', 'ah'], .4, .1, .42, 1.55); yield* shouts(o, 4, ['woo', 'yeah'], 1.3, .7, .3, 1.6); if (Math.random() < .7) whistle(o, rnd(.5, 1.3), .13); if (Math.random() < .4) whistle(o, rnd(1.2, 2.2), .09); }),
  hurrah:() => people(2.8, 26, function* (o) { yield* shouts(o, 6, ['woo', 'yeah', 'ah'], .4, .1, .4, 1.5); }),
  oh:() => people(1.9, 0, function* (o) { yield* shouts(o, 18, ['ohh', 'ohh', 'ohh', 'ah'], .22, .06, .5, 1.05); }),
  *wood() { const [b] = blank(.55), k = rnd(.98, 1.02); air(b, 0, { f:3800, q:.6, len:.0022, amp:1.1 }); ring(b, 0, [[1240 * k, .012, .5], [2480 * k, .03, .42], [3370 * k, .05, .34], [4480 * k, .042, .22], [5900 * k, .026, .13], [7600 * k, .016, .08]]); thump(b, 0, 260, 120, .016, .75); air(b, .012, { f:1400, to:500, q:.5, up:.01, len:.035, amp:.1 }); return [b]; },
  *iron() { const [b] = blank(.45), k = rnd(.97, 1.03); air(b, 0, { f:3000, q:.7, len:.0018, amp:1.1 }); ring(b, 0, [[980 * k, .007, .5], [2150 * k, .011, .5], [3650 * k, .014, .3], [5200 * k, .01, .15]]); thump(b, .002, 190, 75, .022, .8); air(b, .005, { f:900, to:350, q:.5, up:.004, len:.022, amp:.5, low:1 }); air(b, .02, { f:3200, to:1800, q:.5, up:.015, len:.045, amp:.16, grain:.35 }); return [b]; },
  *chip() { const [b] = blank(.3), k = rnd(.97, 1.03); air(b, 0, { f:2600, q:.8, len:.0014, amp:.8 }); ring(b, 0, [[1150 * k, .007, .5], [2500 * k, .009, .35], [4100 * k, .008, .15]]); thump(b, .001, 170, 90, .012, .35); air(b, .004, { f:3000, to:1700, q:.5, up:.01, len:.035, amp:.16, grain:.35 }); return [b]; },
  *putt() { const [b] = blank(.16), k = rnd(.98, 1.02); air(b, 0, { f:2300, q:.9, len:.0009, amp:.5 }); ring(b, 0, [[620 * k, .008, .45], [1480 * k, .0095, .6], [2900 * k, .006, .22]], 1, .0007); thump(b, 0, 210, 150, .009, .3); return [b]; },
  *sand() { const [b] = blank(.8); thump(b, 0, 130, 55, .035, .6); air(b, 0, { f:900, to:380, q:.5, up:.006, len:.05, amp:.9, low:1 }); air(b, .01, { f:4200, to:2300, q:.5, up:.03, len:.11, amp:.55, grain:.5 }); for (let i = 0; i < 40; i++) air(b, .09 + Math.random() ** 1.5 * .45, { f:rnd(2500, 6500), q:2, len:.002, amp:rnd(.03, .14) }); return [b]; },
  *bounce() { const [b] = blank(.25), k = rnd(.92, 1.08); thump(b, 0, 165 * k, 62 * k, .024, 1); air(b, 0, { f:700, to:260, q:.5, up:.0015, len:.012, amp:.7, low:1 }); air(b, .003, { f:2600, q:.5, up:.004, len:.018, amp:.12, grain:.5 }); return [b]; },
  *thud() { const [b] = blank(.4); thump(b, 0, 120, 48, .022, .7); air(b, 0, { f:500, to:220, q:.5, up:.002, len:.018, amp:.6, low:1 }); air(b, .002, { f:3400, to:1900, q:.5, up:.012, len:.05, amp:.5, grain:.35 }); return [b]; },
  *knock() { const [b] = blank(.12), k = rnd(.95, 1.05); air(b, 0, { f:3300, q:.8, len:.001, amp:.8 }); ring(b, 0, [[1750 * k, .006, .7], [3300 * k, .005, .4], [640 * k, .008, .35]]); return [b]; },
  *trunk() { const [b] = blank(.4), k = rnd(.9, 1.1); air(b, 0, { f:1800, q:.6, len:.002, amp:.8 }); ring(b, 0, [[285 * k, .032, .8], [610 * k, .022, .7], [1090 * k, .013, .45], [1720 * k, .008, .25]]); thump(b, 0, 150, 80, .02, .4); air(b, .06, { f:4000, q:.5, up:.05, len:.05, amp:.05, grain:.3 }); return [b]; },
  *leaves() { const [b] = blank(.75); for (let i = 0; i < 26; i++) { const t = Math.random() ** 1.3 * .5; air(b, t, { f:rnd(2600, 6800), q:rnd(.8, 2), up:rnd(.001, .006), len:rnd(.003, .016), amp:rnd(.2, .8) * (1 - t) }); } ring(b, .03, [[720, .008, .3], [1350, .006, .2]]); return [b]; },
  *pin() { const [b] = blank(.7), k = rnd(.97, 1.03), m = [[930 * k, .05, .5], [2140 * k, .07, .5], [3890 * k, .05, .3], [6050 * k, .03, .14]]; air(b, 0, { f:3000, q:.7, len:.0012, amp:.7 }); ring(b, 0, m); let t = 0, a = .22; for (let i = 0; i < 5; i++) { t += rnd(.035, .06); ring(b, t, m.slice(0, 3), a *= .62); } return [b]; },
  // into the cup: the rim, the bottom, then a few quick rattles as it settles
  *cup() { const [b] = blank(.8), k = rnd(.95, 1.05), hit = (t, a) => { const q = k * rnd(.97, 1.03); air(b, t, { f:1900, q:.9, len:.0012, amp:.5 * a }); ring(b, t, [[415 * q, .028, .75], [890 * q, .02, .6], [1540 * q, .012, .32], [2450 * q, .007, .15]], a); }; hit(0, .45); let t = .085, gap = .092, a = 1; for (let i = 0; i < 6; i++) { hit(t, a); t += gap; gap *= rnd(.62, .74); a *= rnd(.5, .64); } return [b]; },
  // into the water: the slap, the hole that closes with a deep gulp, bubbles, and drops that fall back
  *splash() { const [b] = blank(1.7); air(b, 0, { f:1700, to:700, q:.4, up:.003, len:.05, amp:.9 }); thump(b, .01, 150, 70, .05, .5); air(b, .03, { f:3300, to:1500, q:.4, up:.05, len:.16, amp:.42 });
    const drop = (t, f, len, a) => { const s = t * sr | 0, n = Math.min(b.length - s, len * 6 * sr | 0); let p = 0; for (let i = 0; i < n; i++) { const u = i / sr; p += TAU * f * (1 + .9 * u / (len * 3)) / sr; b[s + i] += a * Math.sin(p) * Math.exp(-u / len) * Math.min(1, u / .002); } };
    drop(.09, rnd(230, 290), .05, .75); drop(.17, rnd(380, 460), .03, .3); for (let i = 0; i < 26; i++) { const t = .16 + Math.random() ** 1.5 * 1; drop(t, rnd(700, 2600), rnd(.005, .016), rnd(.03, .16) * (1.2 - t)); if (i % 2) air(b, t, { f:rnd(2500, 5000), q:1, len:rnd(.004, .012), amp:rnd(.03, .1) }); } return [b]; },
  *whoosh() { const [b] = blank(.6), F = filter(400, 1.3), F2 = filter(900, 1); for (let i = 0; i < b.length; i++) { const t = i / sr, e = Math.exp(-(((t - .26) / (t < .26 ? .085 : .05)) ** 2)); if (i % 32 === 0) { F.set(260 + 1150 * e); F2.set(700 + 2600 * e); } const x = Math.random() * 2 - 1; b[i] = (F.run(x).band + .35 * F2.run(x).band * e) * e; } return [b]; },
};
G.sound.names = Object.keys(LIST);
G.sound.make = function* (name, rate) { sr = rate; const o = yield* LIST[name](); return level(o); };
}
