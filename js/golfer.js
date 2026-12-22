// The golfer: one smooth body grown from simple shapes, bent by a skeleton,
// and a swing worked out from hips, shoulders, hands and club.
// Local axes: x points from the golfer to the ball, y up, -z to the target.
{
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Y = V(0, 1, 0);
const B = ['pelvis', 'thorax', 'head', 'uaL', 'faL', 'uaR', 'faR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'], id = n => B.indexOf(n);
const basis = (o, y, ref) => {      // a frame at o with its y axis along y
  y = y.clone().normalize(); const z = ref.clone().cross(y).normalize(), x = y.clone().cross(z); return new T.Matrix4().makeBasis(x, y, z).setPosition(o);
};
// ---- Standing pose used to grow the body ----
const J = { hipL:V(0, .93, -.095), kneL:V(.015, .51, -.115), ankL:V(0, .09, -.13), toeL:V(.17, .045, -.14), shL:V(0, 1.41, -.185), elL:V(0, 1.2, -.395), wrL:V(0, 1.01, -.585), hdL:V(0, .95, -.645) };
for (const k of Object.keys(J)) { const p = J[k].clone(); p.z *= -1; J[k.replace(/L$/, 'R')] = p; }
const X = V(1, 0, 0), bones = (j, pel, tho, head) => ({ pelvis:pel, thorax:tho, head,
  uaL:basis(j.shL, j.elL.clone().sub(j.shL), j.poL), faL:basis(j.elL, j.wrL.clone().sub(j.elL), j.poL), uaR:basis(j.shR, j.elR.clone().sub(j.shR), j.poR), faR:basis(j.elR, j.wrR.clone().sub(j.elR), j.poR),
  thL:basis(j.hipL, j.kneL.clone().sub(j.hipL), j.kfL), shL:basis(j.kneL, j.ankL.clone().sub(j.kneL), j.kfL), ftL:basis(j.ankL, j.toeL.clone().sub(j.ankL), Y),
  thR:basis(j.hipR, j.kneR.clone().sub(j.hipR), j.kfR), shR:basis(j.kneR, j.ankR.clone().sub(j.kneR), j.kfR), ftR:basis(j.ankR, j.toeR.clone().sub(j.ankR), Y) });
const bind = bones({ ...J, poL:X.clone().negate(), poR:X.clone().negate(), kfL:X, kfR:X }, new T.Matrix4().setPosition(0, .96, 0), new T.Matrix4().setPosition(0, .98, 0), new T.Matrix4().setPosition(0, 1.5, 0));

const mix3 = (a, b, t) => a.clone().lerp(b, t), P = [];
const cap = (bone, a, b, r0, r1, mat) => P.push({ b:id(bone), a, v:b.clone().sub(a), l:a.distanceToSquared(b), r0, r1, mat });
const ell = (bone, c, r, mat) => P.push({ b:id(bone), c, r, mat });
// materials: 0 skin 1 shirt 2 trousers 3 shoe 4 cap 5 glove 6 belt 7 hair
ell('pelvis', V(-.005, .95, 0), V(.128, .115, .17), 2); ell('pelvis', V(-.045, .92, -.075), V(.1, .1, .09), 2); ell('pelvis', V(-.045, .92, .075), V(.1, .1, .09), 2); ell('pelvis', V(0, 1.035, 0), V(.12, .022, .155), 6);
ell('thorax', V(.005, 1.12, 0), V(.115, .13, .15), 1); ell('thorax', V(0, 1.27, 0), V(.128, .18, .178), 1); cap('thorax', V(-.012, 1.405, -.135), V(-.012, 1.405, .135), .068, .068, 1); cap('thorax', V(0, 1.44, 0), V(.01, 1.485, 0), .07, .062, 1);
cap('head', V(.005, 1.48, 0), V(.02, 1.58, 0), .054, .054, 0); ell('head', V(.02, 1.675, 0), V(.1, .118, .076), 0); ell('head', V(.055, 1.61, 0), V(.055, .05, .05), 0); ell('head', V(.121, 1.655, 0), V(.018, .02, .013), 0);
ell('head', V(-.025, 1.665, 0), V(.085, .085, .08), 7); ell('head', V(.012, 1.725, 0), V(.112, .078, .09), 4); ell('head', V(.015, 1.66, -.078), V(.018, .028, .012), 0); ell('head', V(.015, 1.66, .078), V(.018, .028, .012), 0);
for (const s of ['L', 'R']) {
  const j = k => J[k + s]; cap('ua' + s, j('sh'), mix3(j('sh'), j('el'), .68), .064, .056, 1); cap('ua' + s, mix3(j('sh'), j('el'), .7), j('el'), .045, .04, 0); cap('fa' + s, j('el'), mix3(j('el'), j('wr'), .35), .041, .043, 0); cap('fa' + s, mix3(j('el'), j('wr'), .35), j('wr'), .043, .027, 0);
  ell('fa' + s, mix3(j('wr'), j('hd'), .5), V(.036, .042, .042), s === 'L' ? 5 : 0);
  cap('th' + s, j('hip'), j('kne'), .096, .068, 2); cap('sh' + s, j('kne'), mix3(j('kne'), j('ank'), .45), .067, .064, 2); cap('sh' + s, mix3(j('kne'), j('ank'), .45), mix3(j('kne'), j('ank'), .97), .064, .057, 2);
  cap('ft' + s, V(-.045, .045, j('ank').z), j('toe'), .046, .04, 3);
}
const prim = (p, x, y, z) => {
  if (p.c) { const a = (x - p.c.x) / p.r.x, b = (y - p.c.y) / p.r.y, c = (z - p.c.z) / p.r.z, k = Math.hypot(a, b, c), q = Math.hypot(a / p.r.x, b / p.r.y, c / p.r.z); return q > 0 ? k * (k - 1) / q : -Math.min(p.r.x, p.r.y, p.r.z); }
  const dx = x - p.a.x, dy = y - p.a.y, dz = z - p.a.z, t = G.clamp((dx * p.v.x + dy * p.v.y + dz * p.v.z) / p.l); return Math.hypot(dx - p.v.x * t, dy - p.v.y * t, dz - p.v.z * t) - (p.r0 + (p.r1 - p.r0) * t);
};
const field = (x, y, z) => { let d = 9; for (const p of P) { const e = prim(p, x, y, z), h = Math.max(.022 - Math.abs(d - e), 0) / .022; d = Math.min(d, e) - h * h * .0055; } return d; };

function grow() {                   // surface nets: turn the shape field into a mesh
  const s = .016, o = V(-.2, -.02, -.74), nx = 27, ny = 116, nz = 93, F = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i, I = new Int32Array(F.length).fill(-1);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = field(o.x + i * s, o.y + j * s, o.z + k * s);
  const pos = [], nor = [], idx = [], si = [], sw = [], mat = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, a = 0, b = 0, c = 0, neg = 0; const f = (x, y, z) => F[at(i + x, j + y, k + z)];
    for (let q = 0; q < 8; q++) neg += f(q & 1, q >> 1 & 1, q >> 2) < 0; if (!neg || neg === 8) continue;
    for (let q = 0; q < 8; q++) for (const w of [1, 2, 4]) if (!(q & w)) { const e = q | w, u = f(q & 1, q >> 1 & 1, q >> 2), v = f(e & 1, e >> 1 & 1, e >> 2); if (u < 0 !== v < 0) { const t = u / (u - v); a += (q & 1) + (w === 1 ? t : 0); b += (q >> 1 & 1) + (w === 2 ? t : 0); c += (q >> 2) + (w === 4 ? t : 0); n++; } }
    const x = o.x + (i + a / n) * s, y = o.y + (j + b / n) * s, z = o.z + (k + c / n) * s, e = .004; I[at(i, j, k)] = pos.length / 3; pos.push(x, y, z);
    const g = V(field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)).normalize(); nor.push(g.x, g.y, g.z);
    const w = new Array(B.length).fill(0); const by = new Array(8).fill(9); for (const p of P) { const d = prim(p, x, y, z); by[p.mat] = Math.min(by[p.mat], d); w[p.b] = Math.max(w[p.b], Math.exp(-Math.max(d, -.01) * 42)); }
    const od = by.map((d, i) => [d, i]).sort((p, q) => p[0] - q[0]); mat.push(od[0][1], od[1][1], .5 * G.clamp(1 - (od[1][0] - od[0][0]) / .009)); const top = w.map((v, i) => [v, i]).sort((p, q) => q[0] - p[0]).slice(0, 4), sum = top.reduce((t, v) => t + v[0], 0); for (const [v, i] of top) { si.push(i); sw.push(v / sum); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = F[at(i, j, k)] < 0, face = (a, b, c, d, fl) => idx.push(...(fl ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    if (v !== F[at(i + 1, j, k)] < 0) face(I[at(i, j - 1, k - 1)], I[at(i, j, k - 1)], I[at(i, j, k)], I[at(i, j - 1, k)], v);
    if (v !== F[at(i, j + 1, k)] < 0) face(I[at(i - 1, j, k - 1)], I[at(i - 1, j, k)], I[at(i, j, k)], I[at(i, j, k - 1)], v);
    if (v !== F[at(i, j, k + 1)] < 0) face(I[at(i - 1, j - 1, k)], I[at(i, j - 1, k)], I[at(i, j, k)], I[at(i - 1, j, k)], v);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.userData.mat = mat; return g;
}

const ik = (a, c, l1, l2, pole) => { // elbow or knee between two fixed ends; pulls c in if out of reach
  const d = c.clone().sub(a); let l = d.length(); const max = (l1 + l2) * .998; if (l > max) { d.multiplyScalar(max / l); l = max; c.copy(a).add(d); }
  d.divideScalar(l); const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return a.clone().addScaledVector(d, x).addScaledVector(p, h);
};
const HINGE = .62, LOW = .06, SPINE = .43, FEET = .085;   // share of the lean taken at the hips; lower back; upper back; ankles ahead of the hips
const ease = t => t * t * (3 - 2 * t);
const Go = G.golfer = { g:null, club:null };
Go.init = () => {
  const g = Go.g = new T.Group(), geo = grow(), bs = B.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; return b; }), m = Go.mesh = new T.SkinnedMesh(geo, new T.MeshLambertMaterial({ vertexColors:true }));
  for (const b of bs) g.add(b); g.add(m); m.bind(new T.Skeleton(bs, B.map(n => bind[n].clone().invert())), new T.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; Go.bones = bs;
  const L = c => new T.Color(c).convertSRGBToLinear(); Go.L = L;
  // peak of the cap, a flat curved blade
  const bg = new T.SphereGeometry(1, 20, 10); bg.scale(.088, .011, .08); bg.translate(.118, .212, 0); Go.brim = new T.Mesh(bg, new T.MeshLambertMaterial()); Go.brim.castShadow = true; bs[2].add(Go.brim);
  // clubs
  const steel = new T.MeshPhongMaterial({ color:L('#aeb4ba'), specular:0xffffff, shininess:90 }), dark = new T.MeshPhongMaterial({ color:L('#1b1d22'), specular:0x999999, shininess:70 }), grip = new T.MeshLambertMaterial({ color:L('#1c1c1c') });
  Go.club = new T.Group(); Go.club.matrixAutoUpdate = false; Go.shaft = new T.Mesh(new T.CylinderGeometry(.0045, .0075, 1, 8).translate(0, .5, 0), steel); const gr = new T.Mesh(new T.CylinderGeometry(.011, .014, .28, 10).translate(0, .02, 0), grip);
  const wood = new T.Mesh(new T.SphereGeometry(1, 20, 14).scale(.058, .032, .052).translate(.03, 0, -.045), dark), iron = new T.Mesh(new T.BoxGeometry(.078, .05, .012, 4, 3, 1), steel), pt = new T.Mesh(new T.BoxGeometry(.11, .024, .026), steel);
  iron.geometry.translate(0, 0, -.004); { const p = iron.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < 0) p.setY(i, p.getY(i) * (.55 + .3 * (p.getX(i) + .039) / .039)); iron.geometry.translate(.036, 0, 0); iron.geometry.computeVertexNormals(); }
  pt.geometry.translate(.03, 0, 0); Go.heads = [wood, iron, pt]; Go.fists = [-.015, .058].map((y, i) => { const f = new T.Group(), mt = new T.MeshLambertMaterial(); for (let k = 0; k < 4; k++) f.add(new T.Mesh(new T.SphereGeometry(1, 12, 8).scale(.031 - .001 * k, .0125, .029).translate((i ? -1 : 1) * .004, (k - 1.5) * .0185, .002), mt)); f.position.y = y; f.material = mt; return f; });
  Go.club.add(Go.shaft, gr, ...Go.fists, ...Go.heads); Go.club.traverse(o => o.castShadow = true); g.add(Go.club); G.scene.sc.add(g);
  Go.dress(0);
};
Go.KIT = [['#f2f0ea', '#23324f', '#f2f0ea'], ['#c22f35', '#d9cfb8', '#ffffff'], ['#2467a8', '#e9e6df', '#1b2e4a'], ['#e0b11f', '#3a3d42', '#2b2b2b']]; // shirt, trousers, cap
const SKIN = ['#d9a07c', '#8d5b3f', '#e3b594', '#b47a55'], HAIR = ['#5a3b22', '#1a1412', '#b08a4e', '#2a1c14'];
Go.dress = n => {
  const k = Go.KIT[n % 4], c = [SKIN[n % 4], k[0], k[1], '#f4f4f2', k[2], '#fafafa', '#2b2320', HAIR[n % 4]].map(Go.L), a = Go.mesh.geometry.attributes.color, m = Go.mesh.geometry.userData.mat;
  for (let i = 0; i < m.length / 3; i++) { const o = c[m[i * 3]].clone().lerp(c[m[i * 3 + 1]], m[i * 3 + 2]); a.setXYZ(i, o.r, o.g, o.b); } Go.fists[0].material.color.copy(c[5]); Go.fists[1].material.color.copy(c[0]); a.needsUpdate = true; Go.brim.material.color.copy(c[4]);
};
Go.setClub = c => {
  Go.c = c; Go.len = c.len; Go.heads.forEach((h, i) => { h.visible = i === (c.putter ? 2 : c.wood ? 0 : 1); h.position.y = c.len; h.rotation.set(0, 0, 0); }); Go.shaft.scale.y = c.len;
  // stand so the club head rests behind the ball
  // and the arms hang: hip hinge, knees soft, hands under the shoulders. Longer clubs: taller, wider, ball further forward.
  const k = G.clamp((c.len - .84) / .21), putt = c.putter, at = Go.at = putt ? { tilt:.74, hy:.755, pel:.905, wide:.15, fwd:.03, lean:.02 } : c.chip ? { tilt:.72, hy:.70, pel:.885, wide:.085, fwd:-.035, lean:-.03 } : { tilt:G.lerp(.70, .60, k), hy:G.lerp(.69, .745, k), pel:G.lerp(.89, .9, k), wide:G.lerp(.14, .225, k), fwd:G.lerp(.0, .11, k), lean:G.lerp(.03, .11, k) };
  const hy = at.hy, reach = Math.sqrt(Math.max(.02, c.len * c.len - (hy - .03) ** 2)); Go.tilt0 = at.tilt; Go.hand0 = V(-reach, hy, putt ? -.01 : G.lerp(-.03, .02, k));
  Go.d = reach + LOW * Math.sin(HINGE * at.tilt) + SPINE * Math.sin(at.tilt) + (putt ? .06 : G.lerp(.10, .15, k));   // pelvis to ball
  const lie = Math.atan2(reach, hy); for (const h of Go.heads) h.rotation.z = lie;
};
// place the group: x,z of the ball, height function, heading
Go.place = (x, z, dir, hole) => { Go.g.position.set(x, hole.hAt(x, z), z); Go.g.rotation.y = -dir; const f = (lx, lz) => hole.hAt(x + lx * Math.cos(dir) - lz * Math.sin(dir), z + lx * Math.sin(dir) + lz * Math.cos(dir)) - Go.g.position.y; Go.fy = [-1, 1].map(k => G.clamp(f(FEET - Go.d, Go.at.fwd + k * Go.at.wide), -.36, .36)); };

// phase: 'back' u 0..1 · 'down' w 0..1 from the top reached at u · 'thru' w 0..1 · 'idle'
Go.pose = (phase, u, w = 0, time = 0) => {
  const putt = Go.c.putter, A = Go.at; let q; if (Go.c.chip) u *= .36;   // a chip is hardly more than a long putt
  const K = s => putt ? { hip:0, sh:.3 * s, phi:.5 * s, psi:.62 * s, r:.56, sx:0, heel:0, tilt:Go.tilt0, rise:0, lean:A.lean }
    : { hip:.78 * ease(s), sh:1.62 * G.smooth(0, .95, s), phi:2.3 * s ** 1.05, psi:4.15 * (s * .62 + .38 * s * s) , r:G.lerp(.56, .54, s), sx:.035 * s, heel:0, tilt:Go.tilt0, rise:0, lean:A.lean };
  const hit = putt ? K(0) : { hip:-.62, sh:-.2, phi:-.02, psi:0, r:.57, sx:-.07, heel:.35, tilt:Go.tilt0 + .02, rise:.012, lean:A.lean + .09 };
  const mix = (a, b, f) => { const o = {}; for (const k in a) o[k] = G.lerp(a[k], b[k], f(k)); return o; };
  if (phase === 'idle') { q = K(0); q.psi = putt ? 0 : .05 * Math.max(0, Math.sin(time * 1.7)); q.sh = .012 * Math.sin(time * 1.3); }
  else if (phase === 'back') q = K(u);
  else if (phase === 'down') q = mix(K(u), hit, k => ({ hip:w ** .75, sx:w ** .7, sh:ease(w), phi:w ** 1.5, psi:w ** 2.5, heel:w ** 2 }[k] ?? w));
  else { const a = putt ? 1 : Go.c.chip ? .06 + .4 * u : G.clamp(.2 + .85 * u), f = 1 - (1 - w) ** 2.6; const fin = putt ? { ...K(0), sh:-.26 * u, phi:-.45 * u, psi:-.55 * u } : { hip:-.62 - .95 * a, sh:-.2 - 1.75 * a, phi:-2.35 * a, psi:-4.1 * a, r:G.lerp(.57, .42, a), sx:-.07 - .06 * a, heel:.35 + .65 * a, tilt:G.lerp(Go.tilt0, .06, a), rise:.05 * a, lean:G.lerp(A.lean + .09, -.02, a) }; q = mix(hit, fin, k => k === 'psi' ? 1 - (1 - w) ** 2.2 : k === 'tilt' ? ease(w) : f); }

  const fy = Go.fy || [0, 0], base = Math.min(...fy) * .9, stand = 1 - q.tilt / Go.tilt0, pel = V(-Go.d + .07 * Math.max(0, stand), A.pel + q.rise + base, A.fwd + q.sx), rot = (a, x, y, z) => { // turn about y: + is the backswing
    const c = Math.cos(a), s = Math.sin(a); return [x.clone().multiplyScalar(c).addScaledVector(z, s), y.clone(), z.clone().multiplyScalar(c).addScaledVector(x, -s)]; };
  // The pelvis tips forward with the back, so the bend is at the hips and not in the waist.
  const Zt = V(0, 0, 1), pt = q.tilt * HINGE, pu = V(Math.sin(pt), Math.cos(pt), 0), [hx, , hz] = rot(q.hip, V(Math.cos(pt), -Math.sin(pt), 0), pu, Zt);
  const up = V(Math.sin(q.tilt), Math.cos(q.tilt), q.lean - q.sx * .6).normalize(), fw = V(Math.cos(q.tilt), -Math.sin(q.tilt), 0), side = fw.clone().cross(up).normalize(); fw.copy(up).cross(side).normalize();
  const [tx, , tz] = rot(q.sh, fw, up, side), j = {}, low = pel.clone().addScaledVector(pu, LOW), top = low.clone().addScaledVector(up, SPINE);
  const p0 = Go.tilt0 * HINGE, top0 = V(-Go.d + LOW * Math.sin(p0) + SPINE * Math.sin(Go.tilt0), A.pel + LOW * Math.cos(p0) + SPINE * Math.cos(Go.tilt0), A.fwd + A.lean * SPINE);
  const reachIn = .035 * (1 - G.smooth(.2, 1.4, Math.abs(q.phi)));   // shoulders come forward a little to let the arms hang
  j.shL = top.clone().addScaledVector(tz, -.185 + reachIn * .5).addScaledVector(tx, .015 + reachIn); j.shR = top.clone().addScaledVector(tz, .185 - reachIn * .5).addScaledVector(tx, .015 + reachIn);
  // hands swing on a tilted circle about the chest; the club hinges from them
  const dn = Go.hand0.clone().sub(top0), r0 = dn.length(); dn.normalize(); const Z = V(0, 0, 1), live = phase === 'thru' ? top.clone().lerp(top0, 1 - w * .9) : top0;
  const hand = live.clone().addScaledVector(dn, Math.cos(q.phi) * r0 * q.r / .56).addScaledVector(Z, Math.sin(q.phi) * r0 * q.r / .56);
  if (phase === 'back' || phase === 'down') hand.addScaledVector(V(-1, 0, 0), .16 * G.smooth(.8, 2.3, q.phi)); else if (phase === 'thru') hand.addScaledVector(V(-1, 0, 0), .2 * G.smooth(.6, 2.3, -q.phi));
  const cd = V(-.03, .03, .035).sub(Go.hand0).normalize(), dir = cd.clone().multiplyScalar(Math.cos(q.psi)).addScaledVector(Z, Math.sin(q.psi)).normalize();
  // arms, reaching for the grip: left hand above right
  j.poL = V(-.8, -.6, -.12); j.poR = V(-.8, -.9, .12);
  for (let i = 0; i < 3; i++) { for (const [s, o] of [['shL', .02], ['shR', -.05]]) { const w = hand.clone().addScaledVector(dir, -o), d = w.sub(j[s]), l = d.length(); if (l > .625) hand.addScaledVector(d, -(l - .625) / l); } }
  const arm = (s, off) => { const h = hand.clone().addScaledVector(dir, off), sh = j['sh' + s], v = h.clone().sub(sh).normalize(), wr = h.clone().addScaledVector(v, -.065); j['el' + s] = ik(sh, wr, .297, .27, j['po' + s]); j['wr' + s] = wr; };
  arm('L', -.02); arm('R', .055);
  // legs
  const foot = (s, z, i) => { const L = s === 'L', hl = L ? 0 : q.heel; j['hip' + s] = pel.clone().addScaledVector(hz, L ? -.095 : .095).addScaledVector(pu, -.02);
    const ax = FEET - Go.d; j['ank' + s] = V(ax + hl * .09, .09 + fy[i] + hl * .15, z - hl * .07); j['toe' + s] = V(ax + .165, .042 + fy[i], z + (L ? -.055 : .04) - hl * .09); if (!L) j.toeR.x -= hl * .02;
    const kf = hx.clone().multiplyScalar(.6).add(V(1, 0, L ? .1 : -.12)); j['kf' + s] = kf; j['kne' + s] = ik(j['hip' + s], j['ank' + s], .42, .42, kf); };
  foot('L', A.fwd - A.wide, 0); foot('R', A.fwd + A.wide, 1);
  const headY = mix3(up, Y, phase === 'thru' ? G.lerp(.12, .5, w) : .12).normalize(), neck = top.clone().addScaledVector(up, .07), eye = neck.clone().addScaledVector(up, .18), turn = phase === 'thru' ? G.smooth(.25, .85, w) : 0, see = V(0, 0, 0).lerp(V(0, 1.3, -30), putt ? turn * .1 : turn).sub(eye).normalize();
  see.lerp(fw, .12 * (1 - turn)); const hx2 = see.addScaledVector(headY, -see.dot(headY)).normalize();
  const M = bones(j, new T.Matrix4().makeBasis(hx, pu, hz).setPosition(pel.clone().addScaledVector(pu, .01)), new T.Matrix4().makeBasis(tx, up, tz).setPosition(low), new T.Matrix4().makeBasis(hx2, headY, hx2.clone().cross(headY)).setPosition(neck));
  B.forEach((n, i) => { Go.bones[i].matrix.copy(M[n]); Go.bones[i].matrixWorldNeedsUpdate = true; });
  const cz = cd.clone().multiplyScalar(-Math.sin(q.psi)).addScaledVector(Z, Math.cos(q.psi)), cx = cz.clone().cross(dir).normalize(); Go.club.matrix.makeBasis(cx, dir, cx.clone().cross(dir)).setPosition(hand); Go.club.matrixWorldNeedsUpdate = true;
};
}
