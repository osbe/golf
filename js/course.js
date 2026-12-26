// What every hole shares: how each surface plays, the grid of heights, and where the flag goes. js/site.js shapes the holes.
G.SURF = {                          // how each surface plays
  // e: bounce · grab: share of forward speed a hard landing loses · mu: grip on the spin
  // roll: slowing in m/s² · drag: extra slowing per m/s, from long grass · rush: the same, but only for the speed above 2 m/s, a brisk putt: a ball that comes running in skips and digs · pow/spin/var: effect on the shot hit from it · bump: how uneven it is to roll on, see knock in physics.js
  tee:     { label:'Tee',         e:.40, grab:.18, mu:.40, roll:1.2, drag:.20, pow:1,   spin:1,   var:.008, bump:.012 },
  fairway: { label:'Fairway',     e:.38, grab:.20, mu:.40, roll:1.3, drag:.25, pow:1,   spin:1,   var:.012, bump:.02 },
  green:   { label:'Green',       e:.33, grab:.32, mu:.42, roll:.55, drag:0,   pow:1,   spin:1,   var:.006, bump:.012, rush:.4 },
  fringe:  { label:'Fringe',      e:.34, grab:.30, mu:.42, roll:.90, drag:.12, pow:1,   spin:1,   var:.012, bump:.012 },
  semi:    { label:'First cut',   e:.30, grab:.34, mu:.32, roll:2.2, drag:.60, pow:.95, spin:.85, var:.025, bump:.03 },
  rough:   { label:'Rough',       e:.24, grab:.46, mu:.18, roll:3.0, drag:1.2, pow:.87, spin:.6,  var:.045, bump:.05 },
  deep:    { label:'Heavy rough', e:.15, grab:.62, mu:.12, roll:5.0, drag:2.4, pow:.72, spin:.45, var:.08, bump:.06 },
  bunker:  { label:'Bunker',      e:.07, grab:.80, mu:.10, roll:8,   drag:3,   pow:.72, spin:.8,  var:.05, bump:.03 },
  water:   { label:'Water',       e:0,   grab:1,   mu:1,   roll:9,   drag:3,   pow:.5,  spin:.5,  var:.1, bump:0 },
};

G.Hole = class {
  constructor(n, pinSeed = 1, opt) { this.init(n, opt); const work = this.build(pinSeed); if (opt?.wait) this.work = work; else G.finish(work); }
  * build(pinSeed) {                // heights, slopes, flag and trees
    const n = this.n;
    const H = this.H = new Float32Array(this.nx * this.nz);
    for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k++) { if (!i) yield j / this.nz; H[k] = this.height(this.x0 + i * this.cell, this.z0 + j * this.cell); }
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
    yield; this.pin = { x:best.x, z:best.z, y:this.hAt(best.x, best.z) };
    this.plant();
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
};
