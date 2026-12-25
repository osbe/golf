// Holes cut from one real, surveyed site (the course files, such as nicklastorp.js).
// Each hole turns the site so that play starts up the screen: x right, -z ahead of the tee.
{
const { clamp, lerp, smooth, noise } = G, i16 = s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
G.TEES = [['white', 'White', '#f4f4ee'], ['yellow', 'Yellow', '#f0c419'], ['blue', 'Blue', '#2b62c9'], ['red', 'Red', '#d3122e'], ['orange', 'Orange', '#ee7a1b']];
// Unpacked the first time a course is played: ground heights in cm, trees as x, y, height.
const open = D => { if (D.trees_) return; D.dm = i16(D.ground.dm); const t = new Uint16Array(i16(D.trees).buffer), [a, b] = D.from || [-800, -700]; D.trees_ = []; for (let i = 0; i < t.length; i += 3) D.trees_.push([t[i] / 10 + a, t[i + 1] / 10 + b, t[i + 2] / 100]); };
const bs = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
const elev = (D, x, y) => {            // smooth surface through the elevation grid
  const g = D.ground, ground = D.dm, u = clamp((x - g.x) / g.step, 0, g.nx - 1.001), v = clamp((g.y - y) / g.step, 0, g.ny - 1.001), i = u | 0, j = v | 0, a = bs(u - i), b = bs(v - j); let s = 0;
  for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) s += a[p] * b[q] * ground[clamp(j + q - 1, 0, g.ny - 1) * g.nx + clamp(i + p - 1, 0, g.nx - 1)];
  return s / 100;
};
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? clamp(((x - ax) * dx + (z - az) * dz) / l) : 0; return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const segQ = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? clamp(((x - ax) * dx + (z - az) * dz) / l) : 0, u = x - ax - dx * t, v = z - az - dz * t; return u * u + v * v; };   // squared, as these run millions of times for each hole: the root is taken once, at the end
const box = p => { const b = { p, x0:1e9, x1:-1e9, z0:1e9, z1:-1e9 }; for (const [x, z] of p) { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); } b.x = (b.x0 + b.x1) / 2; b.z = (b.z0 + b.z1) / 2; return b; };
const inside = (b, x, z, m) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m;
// Cut a shape to a box, so that a long shore costs no more than the part this hole can see.
const clipTo = (p, R, m) => { for (const [k, s, v] of [[0, 1, R.x0 - m], [0, -1, -R.x1 - m], [1, 1, R.z0 - m], [1, -1, -R.z1 - m]]) p = p.flatMap((b, i) => { const a = p.at(i - 1), u = a[k] * s - v, w = b[k] * s - v, o = []; if (u >= 0 !== w >= 0) { const t = u / (u - w); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } if (w >= 0) o.push(b); return o; }); return p; };
const waterD = (p, x, z) => { let d = polyD(p, x, z); if (p.isles) for (const i of p.isles) if (inside(i, x, z, 12)) d = Math.max(d, -polyD(i, x, z)); return d; };
const polyD = (b, x, z) => {        // signed distance to a closed shape, negative inside
  let d = 1e18, c = false; const p = b.p;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], e = p[j], ax = a[0], az = a[1], bx = e[0], bz = e[1], q = segQ(x, z, ax, az, bx, bz); if (q < d) d = q; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; }
  d = Math.sqrt(d); return c ? -d : d;
};
const nearest = (list, x, z, m = 14) => { let d = 99; for (const b of list) if (inside(b, x, z, m)) d = Math.min(d, polyD(b, x, z)); return d; };
const lineD = (list, x, z, m = 5) => { let d = 99; for (const b of list) if (inside(b, x, z, m)) { let q = 1e18; const p = b.p; for (let i = 1; i < p.length; i++) { const a = p[i - 1], e = p[i], k = segQ(x, z, a[0], a[1], e[0], e[1]); if (k < q) q = k; } d = Math.min(d, Math.sqrt(q) - (b.w || 0)); } return d; };
const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };

G.SURF.path = { label:'Path', e:.58, grab:.08, mu:.35, roll:.95, drag:.04, pow:.95, spin:.9, var:.03 };
G.SURF.woods = { label:'Woods', e:.20, grab:.50, mu:.18, roll:3.8, drag:1.3, pow:.76, spin:.5, var:.07 };

G.SiteHole = class extends G.Hole {
  init(n, opt = {}) {
    const D = this.D = opt.site; open(D); const h = D.holes[n], key = G.TEES[opt.tee ?? 1][0], tee = h.tees[key]; this.n = n; this.par = h.par; this.name = opt.name; this.index = h.idx; this.off = n * 5 + 3; this.teeCol = G.TEES[opt.tee ?? 1][2];
    const pair = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; }, mid = pair(D.green[h.green]).reduce((a, p, _, l) => [a[0] + p[0] / l.length, a[1] + p[1] / l.length], [0, 0]);
    const far = p => Math.hypot(p[0] - mid[0], p[1] - mid[1]), via = h.via.filter(p => far(p) < far(tee) - 40), a = via[0] || mid, turn = this.north = Math.atan2(a[0] - tee[0], a[1] - tee[1]), c = Math.cos(turn), s = Math.sin(turn);
    const loc = this.loc = (x, y) => [(x - tee[0]) * c - (y - tee[1]) * s, -((x - tee[0]) * s + (y - tee[1]) * c)]; this.world = (x, z) => [tee[0] + x * c - z * s, tee[1] - x * s - z * c];
    const to = f => box(pair(f).map(p => loc(...p)));
    this.base = elev(D, tee[0], tee[1]); this.sea = D.sea ? -this.base : null; this.way = [[0, 0], ...via.map(p => loc(...p)), loc(...mid)]; this.length = tee[2];
    const B = box(this.way), M = 85; this.cell = 1.25; this.x0 = B.x0 - M; this.z0 = B.z0 - 80; this.nx = Math.ceil((B.x1 - B.x0 + 2 * M) / this.cell) + 1; this.nz = Math.ceil((B.z1 - B.z0 + 130) / this.cell) + 1; this.w = (this.nx - 1) * this.cell; this.d = (this.nz - 1) * this.cell;
    const R = { x0:this.x0 - 15, x1:this.x0 + this.w + 15, z0:this.z0 - 15, z1:this.z0 + this.d + 15 }, here = b => b.x1 > R.x0 && b.x0 < R.x1 && b.z1 > R.z0 && b.z0 < R.z1, all = k => D[k].map(to).filter(here);
    this.main = to(D.green[h.green]); this.greens = all('green'); this.fair = all('fairway'); this.tees = all('tee'); this.bunkers = all('bunker'); this.ponds = all('pond'); this.ditch = all('ditch'); this.rocks = all('rock'); this.paths = all('path'); for (const p of this.paths) p.w = 1.1;
    this.oobs = h.oob.map(l => l.map(p => loc(...p))); this.houses = D.house.map(q => { const [x, z] = loc(q[0], q[1]); return { x, z, a:q[2], b:q[3], t:q[4] + turn }; }).filter(q => Math.hypot(q.x - B.x, q.z - B.z) < 600);
    for (const p of this.ponds) p.lv = Math.min(...p.p.filter((_, i) => i % 3 === 0).map(q => this.land0(q[0], q[1]))) - .3;
    for (const s of D.shore || []) { const f = s.map(f => pair(f).map(p => loc(...p))), near = clipTo(f[0], R, 40); if (near.length < 3) continue; const [o, ...isles] = f.map(p => clipTo(p, R, 400)); this.ponds.push({ ...box(o), near:box(near), isles:isles.filter(i => i.length > 2).map(box), sea:true, lv:this.sea ?? D.river - this.base }); }   // far out too, for the wildest slice
    for (const b of this.greens) { const e = 9, gx = (this.land0(b.x + e, b.z) - this.land0(b.x - e, b.z)) / 2 / e, gz = (this.land0(b.x, b.z + e) - this.land0(b.x, b.z - e)) / 2 / e, l = Math.hypot(gx, gz) || 1, k = clamp(l * .5, .011, .028) / l; b.tx = gx * k; b.tz = gz * k; b.h = this.land0(b.x, b.z) + .1; b.out = clamp(4 + l * 300, 9, 34); }   // on a hillside: eased out further
    const m = this.greens.reduce((a, b) => Math.hypot(b.x - this.main.x, b.z - this.main.z) < Math.hypot(a.x - this.main.x, a.z - this.main.z) ? b : a); this.g = { x:m.x, z:m.z, rx:(m.x1 - m.x0) / 2, rz:(m.z1 - m.z0) / 2, c:1, s:0, tx:m.tx, tz:m.tz };
    this.teeH = Math.max(this.land0(0, 0) + .3, this.sea == null ? -1e9 : this.sea + .7);   // a tee by the shore stands clear of the water
    // Trees: those in the drawn area can be hit; the rest are scenery.
    this.trees = []; this.far = []; this.cells = new Map(); this.seen = new Map(); this.wet = new Map();
    D.trees_.forEach(([X, Y, H], i) => {
      const [x, z] = loc(X, Y), dx = Math.max(R.x0 + 15 - x, x - R.x1 + 15, 0), dz = Math.max(R.z0 + 15 - z, z - R.z1 + 15, 0), out = Math.hypot(dx, dz); if (out > 240) return;
      if (Math.hypot(x, z) < 7 || (z > 0 && z < 11 && Math.abs(x) < 4.5) || (z < 0 && z > -70 && segD(x, z, ...this.way[0], ...this.way[1]) < 4.5)) return;
      const pine = noise(X * .021 + 7, Y * .021) + ((i * 7919) % 100) / 160 > .62, t = { x, z, h:H, pine, r:pine ? H * .19 : Math.min(H * .29, 5), w:pine ? .82 : Math.min(.74, 13 / H), turn:i * 2.4 % 6.28, tint:(i * 37 % 100) / 100 };
      if (out > 0) { if (out < 90 || i % 2) this.far.push(t); return; }
      t.play = this.way.reduce((d, q, k) => k ? Math.min(d, segD(x, z, ...this.way[k - 1], ...q)) : d, 1e9); this.trees.push(t);
      for (let a = Math.floor((x - t.r) / 10); a <= Math.floor((x + t.r) / 10); a++) for (let b = Math.floor((z - t.r) / 10); b <= Math.floor((z + t.r) / 10); b++) { const k = a * 4096 + b; this.cells.has(k) ? this.cells.get(k).push(t) : this.cells.set(k, [t]); }
    });
  }
  plant() { for (const t of this.trees) t.y = this.hAt(t.x, t.z) - .15; for (const t of this.far) t.y = this.land0(t.x, t.z) - .4; }
  treesAt(x, z) { return this.cells.get(Math.floor(x / 10) * 4096 + Math.floor(z / 10)) || []; }
  shoreAt(x, z) {                   // is this the sea? For the land far away, so it is asked in the site's own metres
    const D = this.D, g = D.ground, p = this.world(x, z), X = clamp(p[0], g.x + 1, g.x + (g.nx - 1) * g.step - 1), Y = clamp(p[1], g.y - (g.ny - 1) * g.step + 1, g.y - 1); if (!D.shore) return elev(D, X, Y) < 0; let c = false;
    for (const s of D.shore) { let q = false; for (const f of s) for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if (f[i + 1] > Y !== f[j + 1] > Y && X < (f[j] - f[i]) * (Y - f[i + 1]) / (f[j + 1] - f[i + 1]) + f[i]) q = !q; c ||= q; } return c;
  }
  land0(x, z) { return elev(this.D, ...this.world(x, z)) - this.base; }
  line() { const w = this.way.slice(0, -1); return [...w, this.pin ? [this.pin.x, this.pin.z] : this.way.at(-1)]; }
  cuts() { const D = this.D, mid = f => { let x = 0, y = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; y += f[i + 1]; } return [x * 2 / f.length, y * 2 / f.length]; };
    return D.holes.map((h, i) => i === this.n ? this.way : [h.tees.yellow, ...h.via, mid(D.green[h.green])].map(p => this.loc(p[0], p[1]))); }
  fwD(x, z) { return nearest(this.fair, x, z, 18); }
  greenD(x, z) { return nearest(this.greens, x, z, 12); }
  ownD(x, z) { return polyD(this.main, x, z); }
  bunkerD(x, z) { return nearest(this.bunkers, x, z, 6); }
  teeD(x, z) { return Math.min(nearest(this.tees, x, z, 9), Math.max(Math.abs(x) - 3, Math.abs(z) - 3)); }
  ditchD(x, z) { return lineD(this.ditch, x, z) - .55; }
  pathD(x, z) { return lineD(this.paths, x, z, 9); }
  pondAt(x, z, m) { for (const p of this.ponds) if (inside(p, x, z, m)) { const d = waterD(p, x, z); if (d < m) return [p, d]; } }
  level(x, z) { const k = Math.floor(x) * 4096 + Math.floor(z); let w = this.wet.get(k); if (w === undefined) { const a = Math.floor(x) + .5, b = Math.floor(z) + .5; this.wet.set(k, w = !!this.pondAt(a, b, 1.5) || this.ditchD(a, b) < 1); } if (!w) return -1e9;
    const p = this.pondAt(x, z, .4); if (p) return p[0].lv; return this.ditchD(x, z) < 0 ? this.hAt(x, z) + .1 : -1e9; }
  over(x, z) { const p = this.pondAt(x, z, 5); return p ? this.hAt(x, z) - p[0].lv : 4; }
  height(x, z) {
    let h = this.land0(x, z) + .07 * noise(x * .11 + this.off, z * .11) + .1 * noise(x * .04, z * .04 + this.off);
    const t = nearest(this.tees, x, z, 6), g = this.greenD(x, z), b = this.bunkerD(x, z), o = Math.hypot(x, z), dd = lineD(this.ditch, x, z);
    if (t < 4) h += .3 * smooth(4, .3, t);
    if (o < 9) h = lerp(h, this.teeH, smooth(9, 3.6, o));
    for (const q of this.greens) if (inside(q, x, z, q.out)) { const d = polyD(q, x, z); if (d < q.out) h = lerp(h, q.h + q.tx * (x - q.x) + q.tz * (z - q.z) + .1 * noise(x * .12 + this.off, z * .12), smooth(q.out, .8, d)); }
    if (b < 2.5) h += .16 * smooth(2.5, .6, b) - 1 * smooth(.4, -2.1, b);
    if (dd < 3) h -= .75 * smooth(2.9, .4, dd);
    const p = this.pondAt(x, z, 10); if (p) { const [q, d] = p; h = d > 0 ? lerp(h, q.lv + .4 * smooth(0, 1.6, d), smooth(10, 1, d)) : q.lv - 1.9 * smooth(0, -5, d); if (d > 0 && this.sea != null) h = Math.max(h, this.sea + .3 * smooth(0, 1.6, d)); }
    else if (this.sea != null) h = Math.max(h, this.sea + .3);
    return h;
  }
  hAt(x, z) { return this.edge(x, z, 0) && this.atSea(x, z) ? (this.sea ?? this.D.river - this.base) - 1.9 : super.hAt(clamp(x, this.x0 + .1, this.x0 + this.w - 2), clamp(z, this.z0 + .1, this.z0 + this.d - 2)); }
  edge(x, z, m) { return x < this.x0 + m || z < this.z0 + m || x > this.x0 + this.w - 1 - m || z > this.z0 + this.d - 1 - m; }
  atSea(x, z) { const p = this.ponds.length && this.pondAt(x, z, 0); return !!p && !!p[0].sea; }
  out(x, z) { return this.edge(x, z, 3) && !this.atSea(x, z); }   // a ball over the sea flies on until it lands
  oob(x, z) {                       // beyond the white stakes, seen from the nearest point on the line of play
    if (this.out(x, z)) return true; let q, b = 1e9;
    for (let k = 1; k < this.way.length; k++) { const [ax, az] = this.way[k - 1], [bx, bz] = this.way[k], t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)), p = [lerp(ax, bx, t), lerp(az, bz, t)], d = Math.hypot(x - p[0], z - p[1]); if (d < b) { b = d; q = p; } }
    return this.oobs.some(l => l.some((p, i) => i && cross([x, z], q, l[i - 1], p)));
  }
  fit(x, z) { return this.level(x, z) < -1e8 && !this.pondAt(x, z, 1.5) && this.ditchD(x, z) > 1.2 && !this.oob(x, z); }
  surf(x, z) {                      // looked up in quarter-metre squares, since every simulated roll asks again and again
    const k = Math.floor(x * 4) * 16384 + Math.floor(z * 4); let v = this.seen.get(k); if (!v) this.seen.set(k, v = this.surfAt((Math.floor(x * 4) + .5) / 4, (Math.floor(z * 4) + .5) / 4)); return v;
  }
  surfAt(x, z) {
    if (this.level(x, z) > this.hAt(x, z)) return 'water';
    const g = this.greenD(x, z); if (g < 0) return 'green'; if (this.bunkerD(x, z) < 0) return 'bunker'; if (g < 1.6) return 'fringe'; if (this.teeD(x, z) < 0) return 'tee';
    const f = this.fwD(x, z); if (f < 0) return 'fairway'; if (f < 2.2) return 'semi'; if (this.pathD(x, z) < 0) return 'path';
    let k = 0; for (const t of this.treesAt(x, z)) if (Math.hypot(t.x - x, t.z - z) < 7) k++;
    return k > 2 ? 'woods' : f < 16 || g < 14 || this.teeD(x, z) < 9 ? 'rough' : 'deep';
  }
};
G.COURSES = [
  // Saved rounds know their course by its place in this list, so a course that is taken out leaves its name and pars here.
  { name:'Eighteen Islands', gone:true, holes:[4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5].map(par => ({ par })) },
  ...G.LIST.map(c => ({ ...c, make:(n, s, tee, wait) => new G.SiteHole(n, s, { tee, site:G[c.site], name:c.name, wait }) })),
];
// A course is fetched when it is needed: to be played, or to stand behind the menu. Afterwards sw.js saves them all.
G.has = i => !G.COURSES[i].file || !!G[G.COURSES[i].site];
const VER = typeof document === 'undefined' ? '' : (document.currentScript?.src.split('?')[1] || '');
const get = c => new Promise((ok, no) => { const e = document.createElement('script'); e.dataset.later = 1; e.src = `js/${c.file}.js` + (VER && '?' + VER); e.onload = () => { e.remove(); G[c.site] ? ok() : no(); }; e.onerror = () => { e.remove(); no(); }; document.head.append(e); });
G.need = i => {                      // twice, as a phone can lose its connection for a moment
  const c = G.COURSES[i]; if (G.has(i)) return Promise.resolve();
  return c.coming ||= get(c).catch(() => new Promise(f => setTimeout(f, 1500)).then(() => get(c))).catch(() => { throw Object.assign(new Error('The course could not be loaded'), { course:i }); }).finally(() => { c.coming = null; });
};
}
