// The course. Each hole is drawn in metres: x is right, y is up the hole from the tee at 0,0.
//   land    chains of [x, y, radius]: the islands. Everything else is sea.
//   fw      chains of [x, y, half width]: fairway.
//   green   [x, y, radius x, radius y, turn, tilt x, tilt y]   tilt is slope, .02 = 2% rising
//   bunkers [x, y, radius]
//   hills   [x, y, radius, height]      rise = height of the green above the usual ground
G.HOLES = [
 { name:'First Light', par:4, trees:1, land:[[[0,-12,30],[0,170,50],[8,365,46]]], fw:[[[0,75,14],[0,200,19],[6,318,14]]],
   green:[10,350,15,12,.3,.006,.018], bunkers:[[-13,337,5],[32,346,5],[24,212,7]] },
 { name:'The Crossing', par:4, trees:.8, land:[[[0,-10,26],[0,30,30]],[[6,150,42],[-8,240,46]],[[-22,342,40]]], fw:[[[4,140,17],[-4,215,20],[-10,262,15]]],
   green:[-22,340,13,14,0,-.012,.016], bunkers:[[-3,334,5],[-40,345,5],[20,225,6]] },
 { name:'Kittiwake', par:3, trees:.5, land:[[[0,-10,24],[0,10,24]],[[4,150,36]]], fw:[],
   green:[4,150,15,11,.2,.01,.02], bunkers:[[-6,135,4.5],[14,134,4],[25,153,5]] },
 { name:'Long Reach', par:5, trees:1.1, land:[[[0,-10,28],[0,160,44],[30,300,46],[20,480,46]]], fw:[[[0,80,15],[2,190,20],[28,310,18],[26,420,16]]],
   green:[16,472,14,13,0,.014,.012], bunkers:[[-20,205,7],[50,300,6],[0,455,5],[36,470,5],[8,350,6]], hills:[[70,240,60,7]] },
 { name:'Elbow', par:4, trees:1.4, land:[[[0,-10,26],[0,190,48],[70,300,44]]], fw:[[[0,80,14],[2,185,19],[20,222,18],[58,280,14]]],
   green:[72,306,13,13,.4,-.016,.008], bunkers:[[28,185,7],[86,288,5],[54,310,5]], hills:[[70,190,45,9]] },
 { name:'Three Stones', par:4, trees:.6, land:[[[0,-10,24],[0,10,24]],[[-20,175,40],[-10,215,38]],[[26,320,38]]], fw:[[[-18,160,17],[-14,195,19],[-6,228,14]]],
   green:[26,322,14,12,-.3,.01,-.012], bunkers:[[10,314,4.5],[42,316,5],[4,190,6]] },
 { name:'Gull Rock', par:3, trees:.3, land:[[[0,-10,24],[0,10,22]],[[-6,176,30]]], fw:[], rise:3,
   green:[-6,176,14,13,0,-.008,.022], bunkers:[[-24,172,4.5],[12,168,4.5]] },
 { name:'Causeway', par:5, trees:.9, land:[[[0,-10,26],[0,60,28],[-20,190,42],[-20,280,38]],[[20,400,38],[30,470,42]]], fw:[[[0,85,13],[-18,190,19],[-20,268,16]],[[16,385,15],[26,425,15]]],
   green:[32,470,13,14,.2,.016,.01], bunkers:[[-40,215,6],[2,215,6],[14,466,5],[48,476,5]] },
 { name:'Lighthouse', par:4, trees:.8, rise:4, land:[[[0,-10,28],[-10,180,46],[0,395,46]]], fw:[[[0,80,14],[-10,200,18],[-2,350,14]]],
   green:[2,384,16,12,0,0,.024], bunkers:[[-16,372,5],[20,371,5],[12,215,7],[-32,190,6]] },
 { name:'Turning Tide', par:4, trees:1, land:[[[0,-10,28],[10,180,48],[-10,340,46]]], fw:[[[2,80,14],[12,190,19],[-4,296,14]]],
   green:[-10,334,14,13,0,.018,.008], bunkers:[[-28,328,5],[8,326,4.5],[36,200,7]], hills:[[-45,180,50,6]] },
 { name:'Sandbar', par:4, trees:.4, land:[[[0,-10,24],[0,20,26]],[[20,130,34],[50,240,42],[40,312,40]]], fw:[[[20,125,14],[46,225,18],[46,275,14]]],
   green:[40,314,13,14,.2,-.012,.014], bunkers:[[24,205,8],[64,250,7],[22,310,6],[58,308,5],[36,292,4.5]] },
 { name:'Needle', par:3, trees:.7, land:[[[0,-10,26],[2,60,26],[4,168,38]]], fw:[[[3,105,8],[4,135,9]]],
   green:[4,164,9,17,0,.012,.012], bunkers:[[-12,156,5],[21,160,5],[20,178,4]] },
 { name:'Open Water', par:5, trees:.7, land:[[[0,-10,24],[0,10,24]],[[30,180,44],[20,290,42]],[[-30,405,40],[-50,478,42]]], fw:[[[26,160,18],[30,210,20],[20,300,16]],[[-28,398,17],[-42,440,14]]],
   green:[-52,482,14,13,.5,.008,.018], bunkers:[[50,215,7],[-34,484,5],[-68,470,5]] },
 { name:'Cypress', par:4, trees:1.8, land:[[[0,-10,30],[-10,170,54],[-70,310,48]]], fw:[[[0,75,13],[-6,180,17],[-26,226,16],[-60,290,12]]],
   green:[-74,320,13,12,0,.014,-.01], bunkers:[[-34,190,6],[-56,324,5],[-88,308,5]], hills:[[-70,180,45,8]] },
 { name:'The Shelf', par:4, trees:.8, rise:5, land:[[[0,-10,28],[0,200,46],[14,410,46]]], fw:[[[0,80,14],[0,215,18],[10,368,14]]],
   green:[14,404,15,13,0,-.006,.026], bunkers:[[-6,392,5],[32,396,5],[-22,225,7]] },
 { name:'Anchor', par:3, trees:.3, land:[[[0,-10,24],[0,8,24]],[[8,130,27]]], fw:[],
   green:[8,130,13,11,-.2,.014,.014], bunkers:[[8,114.5,4],[26,133,4]] },
 { name:'Stepping Stones', par:4, trees:.6, land:[[[0,-10,24],[0,10,24]],[[-14,150,34],[-18,195,36]],[[22,262,30]],[[14,372,40]]], fw:[[[-14,140,15],[-18,200,16]],[[20,252,14],[24,274,13]]],
   green:[14,374,14,13,0,-.014,.012], bunkers:[[-4,366,5],[32,376,5]] },
 { name:'Harbour Home', par:5, trees:1, land:[[[0,-10,30],[0,190,48],[40,330,46]],[[30,470,42]]], fw:[[[0,80,15],[4,200,20],[36,310,18],[38,350,15]]],
   green:[30,472,16,13,0,.01,.018], bunkers:[[24,205,7],[14,310,6],[12,466,5],[49,466,5]] },
];

{
const seg = (px, pz, a, b) => {     // distance to a chain link minus its radius there
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  const t = l ? G.clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / l) : 0;
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t) - (a[2] + (b[2] - a[2]) * t);
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const chains = (cs, x, z, k) => {
  let d = 999;
  for (const c of cs) for (let i = 0; i < Math.max(1, c.length - 1); i++) d = smin(d, seg(x, z, c[i], c[i + 1] || c[i]), k);
  return d;
};

G.SURF = {                          // how each surface plays
  // e: bounce · grab: share of forward speed a hard landing loses · mu: grip on the spin
  // roll: slowing in m/s² · drag: extra slowing per m/s, from long grass · pow/spin/var: effect on the shot hit from it
  tee:     { label:'Tee',         e:.40, grab:.18, mu:.40, roll:1.2, drag:.20, pow:1,   spin:1,   var:.008 },
  fairway: { label:'Fairway',     e:.38, grab:.20, mu:.40, roll:1.3, drag:.25, pow:1,   spin:1,   var:.012 },
  green:   { label:'Green',       e:.33, grab:.32, mu:.42, roll:.55, drag:0,   pow:1,   spin:1,   var:.006 },
  fringe:  { label:'Fringe',      e:.34, grab:.30, mu:.42, roll:.90, drag:.12, pow:1,   spin:1,   var:.012 },
  semi:    { label:'First cut',   e:.30, grab:.34, mu:.32, roll:2.2, drag:.60, pow:.95, spin:.85, var:.025 },
  rough:   { label:'Rough',       e:.24, grab:.46, mu:.18, roll:3.0, drag:1.2, pow:.87, spin:.6,  var:.045 },
  deep:    { label:'Heavy rough', e:.15, grab:.62, mu:.12, roll:5.0, drag:2.4, pow:.72, spin:.45, var:.08 },
  bunker:  { label:'Bunker',      e:.07, grab:.80, mu:.10, roll:8,   drag:3,   pow:.72, spin:.8,  var:.05 },
  shore:   { label:'Shore',       e:.22, grab:.45, mu:.25, roll:3.5, drag:.60, pow:.78, spin:.6,  var:.06 },
  water:   { label:'Water',       e:0,   grab:1,   mu:1,   roll:9,   drag:3,   pow:.5,  spin:.5,  var:.1 },
};

G.Hole = class {
  constructor(n, pinSeed = 1, opt) { this.init(n, opt); this.build(pinSeed); }
  init(n) {
    const s = G.HOLES[n], flip = c => c.map(p => [p[0], -p[1], ...p.slice(2)]);
    this.n = n; this.par = s.par; this.name = s.name; this.spec = s; this.off = n * 53.7 + 11;
    this.land = s.land.map(flip); this.fw = s.fw.map(flip); this.hills = flip(s.hills || []);
    const g = s.green; this.g = { x:g[0], z:-g[1], rx:g[2], rz:g[3], c:Math.cos(g[4]), s:Math.sin(g[4]), tx:g[5], tz:-g[6] };
    const r = G.rng(n * 97 + 5);
    this.bunkers = flip(s.bunkers).map(b => ({ x:b[0], z:b[1], r:b[2], blobs:[0,1,2].map(i => {
      const a = r() * 2 + i * 2.1; return [b[0] + Math.cos(a) * b[2] * .42, b[1] + Math.sin(a) * b[2] * .42, b[2] * (.55 + r() * .12)]; }) }));
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const c of this.land) for (const [x, z, q] of c) { x0 = Math.min(x0, x - q); x1 = Math.max(x1, x + q); z0 = Math.min(z0, z - q); z1 = Math.max(z1, z + q); }
    const m = 26; this.cell = 1.25; this.x0 = x0 - m; this.z0 = z0 - m;
    this.nx = Math.ceil((x1 - x0 + 2 * m) / this.cell) + 1; this.nz = Math.ceil((z1 - z0 + 2 * m) / this.cell) + 1;
    this.w = (this.nx - 1) * this.cell; this.d = (this.nz - 1) * this.cell;
    this.teeH = this.ground(0, 0) + .5;
    this.greenH = this.ground(this.g.x, this.g.z) + .7 + (s.rise || 0);
    this.length = 0;
  }
  build(pinSeed) {                  // heights, slopes, flag and trees
    const n = this.n;
    const H = this.H = new Float32Array(this.nx * this.nz);
    for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k++) H[k] = this.height(this.x0 + i * this.cell, this.z0 + j * this.cell);
    const gx = this.gx = new Float32Array(H.length), gz = this.gz = new Float32Array(H.length), nx = this.nx, c2 = 2 * this.cell;
    for (let j = 1; j < this.nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; gx[k] = (H[k + 1] - H[k - 1]) / c2; gz[k] = (H[k + nx] - H[k - nx]) / c2; }
    // Pin: anywhere a real greenkeeper would cut it, chosen by the round's seed. At least four paces from the edge of the green,
    // five from sand, and level enough all round the hole. Where a green has too little of that, allow more slope first.
    const p = G.rng(pinSeed * 31 + n), g = this.g, R = Math.max(g.rx, g.rz) * 1.25, spots = []; for (let i = 0; i < 9; i++) p();
    for (let x = g.x - R; x < g.x + R; x++) for (let z = g.z - R; z < g.z + R; z++) {
      const e = -this.ownD(x, z); if (e < 2.5) continue; let k = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) k = Math.max(k, Math.hypot(...this.grad(x + a, z + b)));
      spots.push({ x, z, e, k, b:this.bunkerD(x, z) }); }
    let fit; for (const [e, b, k] of [[3.7, 4.6, .028], [3.7, 4.6, .034], [3.7, 4, .042], [3.2, 3.5, .05], [2.5, 2.5, 9]]) { fit = spots.filter(q => q.e >= e && q.b >= b && q.k < k); if (fit.length > 24) break; }
    const best = (fit.length ? fit : spots)[(fit.length || spots.length) * p() | 0];
    this.pin = { x:best.x, z:best.z, y:this.hAt(best.x, best.z) };
    if (!this.length) this.length = this.line().reduce((t, q, i, a) => i ? t + Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) : 0, 0);
    this.plant();
  }
  line() { return [[0, 0], ...this.fw.flat().slice(this.par > 3 ? 1 : 99), [this.pin ? this.pin.x : this.g.x, this.pin ? this.pin.z : this.g.z]]; }
  // Water, trees and bounds, asked for by the physics. A real site answers these differently.
  level() { return 0; }
  over(x, z) { return this.hAt(x, z); }
  fit(x, z) { return this.hAt(x, z) > .9; }
  treesAt() { return this.trees; }
  oob() { return false; }
  out() { return false; }
  ownD(x, z) { return this.greenD(x, z); }
  cuts() { return [[[0, 0], ...this.fw.flat().map(q => [q[0], q[1]]), [this.g.x, this.g.z]]]; }   // lines the mowers follow
  // Signed distances: negative is inside.
  landD(x, z) { return chains(this.land, x, z, 18) + G.noise(x * .05 + this.off, z * .05) * 4 + G.noise(x * .17, z * .17 + this.off) * 1.4; }
  fwD(x, z) { return this.fw.length ? chains(this.fw, x, z, 14) + G.noise(x * .045, z * .045 + this.off) * 2.2 : 99; }
  greenD(x, z) {
    const g = this.g, dx = x - g.x, dz = z - g.z, u = dx * g.c + dz * g.s, v = dz * g.c - dx * g.s, a = Math.atan2(v, u);
    return (Math.hypot(u / g.rx, v / g.rz) / (1 + .07 * Math.sin(2 * a + this.off) + .05 * Math.sin(3 * a + this.off * 2)) - 1) * Math.min(g.rx, g.rz);
  }
  bunkerD(x, z) {
    let d = 99;
    for (const b of this.bunkers) { if (Math.abs(x - b.x) > b.r + 14 || Math.abs(z - b.z) > b.r + 14) continue; let e = 99; for (const q of b.blobs) e = smin(e, Math.hypot(x - q[0], z - q[1]) - q[2], 2.5); d = Math.min(d, e); }
    return d;
  }
  teeD(x, z) { const a = Math.abs(x) - 3.2, b = Math.abs(z) - 5; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - .8; }
  ground(x, z) {                    // land without tee, green or bunkers
    const L = this.landD(x, z);
    let h = L > 0 ? -4 * G.smooth(0, 14, L) - .12 * Math.min(L, 4) : 1.9 * G.smooth(0, -9, L) - .05 * Math.max(L, -6);
    const inl = G.smooth(-4, -24, L);
    if (inl > 0) {
      h += inl * (2.6 * (G.fbm(x * .013 + this.off, z * .013, 3) + .35) + .22 * G.noise(x * .09, z * .09));
      for (const q of this.hills) h += inl * q[3] * G.smooth(q[2], 0, Math.hypot(x - q[0], z - q[1]));
    }
    return h;
  }
  height(x, z) {
    let h = this.ground(x, z); const t = this.teeD(x, z), g = this.greenD(x, z), b = this.bunkerD(x, z);
    if (t < 7) h = G.lerp(h, this.teeH, G.smooth(7, .4, t));
    const reach = 9 + 4 * (this.spec.rise || 0);
    if (g < reach) {
      const q = this.g, dx = x - q.x, dz = z - q.z;
      const top = this.greenH + q.tx * dx + q.tz * dz + .16 * G.noise(x * .1 + this.off, z * .1) + .5 * G.smooth(q.rx * .2, q.rx, dx * q.c + dz * q.s) * (this.n % 3 === 1);
      h = G.lerp(h, top, G.smooth(reach, 1, g));
    }
    if (b < 2.5) h += .22 * G.smooth(2.5, .6, b) - 1.25 * G.smooth(.5, -2.6, b);
    return h;
  }
  hAt(x, z) {                       // exactly the triangle that is drawn
    const u = (x - this.x0) / this.cell, v = (z - this.z0) / this.cell, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= this.nx - 1 || j >= this.nz - 1) return -4;
    const k = j * this.nx + i, H = this.H, a = u - i, b = v - j;
    return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + this.nx] - H[k]) * b
      : H[k + this.nx + 1] + (H[k + this.nx] - H[k + this.nx + 1]) * (1 - a) + (H[k + 1] - H[k + this.nx + 1]) * (1 - b);
  }
  grad(x, z) {
    const u = (x - this.x0) / this.cell, v = (z - this.z0) / this.cell, i = Math.floor(u), j = Math.floor(v);
    if (i < 0 || j < 0 || i >= this.nx - 1 || j >= this.nz - 1) return [0, 0];
    const k = j * this.nx + i, n = this.nx, a = u - i, b = v - j, f = A => (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + n] * (1 - a) + A[k + n + 1] * a) * b;
    return [f(this.gx), f(this.gz)];
  }
  surf(x, z) {
    if (this.hAt(x, z) < 0) return 'water';
    const g = this.greenD(x, z); if (g < 0) return 'green';
    if (this.bunkerD(x, z) < 0) return 'bunker';
    if (g < 2) return 'fringe';
    if (this.teeD(x, z) < 0) return 'tee';
    const f = this.fwD(x, z); if (f < 0) return 'fairway'; if (f < 2.6) return 'semi';
    if (this.hAt(x, z) < .75) return 'shore';
    return f < 13 || g < 12 || (this.par === 3 && f > 50 && g < 22) ? 'rough' : 'deep';
  }
  plant() {                         // trees stand clear of the line of play
    const r = G.rng(this.n * 71 + 3), T = this.trees = [], line = this.line(), want = 130 * this.spec.trees;
    for (let i = 0; i < 6000 && T.length < want; i++) {
      const x = this.x0 + r() * this.w, z = this.z0 + r() * this.d;
      if (this.landD(x, z) > -5 || this.fwD(x, z) < 8 || this.greenD(x, z) < 13 || this.bunkerD(x, z) < 5 || this.teeD(x, z) < 9) continue;
      if (G.noise(x * .035 + this.off, z * .035) < -.15 + r() * .3) continue;
      let ok = z < 4 || Math.abs(x) > 14;               // nothing right behind the tee camera
      for (let k = 1; k < line.length && ok; k++) if (seg(x, z, [...line[k - 1], 13], [...line[k], 13]) < 0) ok = false;
      if (!ok || T.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 20)) continue;
      const pine = G.noise(x * .02, z * .02 + this.off) > -.1;
      const h = pine ? 9 + r() * 8 : 7 + r() * 6;
      T.push({ x, z, y:this.hAt(x, z) - .15, h, pine, turn:r() * 6.28, r:h * (pine ? .24 : .4), tint:r() });
    }
  }
};
}
