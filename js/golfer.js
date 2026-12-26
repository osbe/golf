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

const mix3 = (a, b, t) => a.clone().lerp(b, t); let P = [];
// Shapes: capsules and ellipsoids. flat cuts a capsule square at its far end (a hem); swell is a muscle a quarter of the way along; clip is a half-space x, y, z, w kept where the dot product is below w.
const cap = (bone, a, b, r0, r1, o) => P.push({ b:id(bone), a, v:b.clone().sub(a), l:a.distanceToSquared(b), r0, r1, ...o });
const ell = (bone, c, r, o) => P.push({ b:id(bone), c, r, ...o });
const parts = {}, part = (name, s, soft, make) => { P = []; make(); parts[name] = { P, s, soft }; };
part('body', .0115, .02, () => {
  ell('pelvis', V(-.005, .95, 0), V(.13, .115, .172)); for (const z of [-.075, .075]) ell('pelvis', V(-.034, .925, z), V(.094, .1, .086)); cap('pelvis', V(0, 1.0, -.06), V(0, 1.0, .06), .104, .104); ell('pelvis', V(0, 1.035, 0), V(.128, .03, .162));
  cap('thorax', V(.002, 1.09, -.056), V(.002, 1.09, .056), .1, .1); ell('thorax', V(0, 1.17, 0), V(.113, .13, .156)); ell('thorax', V(-.004, 1.29, 0), V(.118, .16, .174)); for (const z of [-.07, .07]) { ell('thorax', V(.044, 1.325, z), V(.074, .075, .084)); ell('thorax', V(-.05, 1.33, z), V(.07, .1, .082)); }
  cap('thorax', V(-.012, 1.405, -.135), V(-.012, 1.405, .135), .068, .068); cap('thorax', V(-.004, 1.43, 0), V(0, 1.462, 0), .078, .064);
  for (const s of ['L', 'R']) {
    const j = k => J[k + s], ua = t => mix3(j('sh'), j('el'), t), fa = t => mix3(j('el'), j('wr'), t);
    cap('ua' + s, j('sh'), ua(.74), .061, .061, { flat:1 }); cap('ua' + s, ua(.4), j('el'), .045, .038); cap('fa' + s, j('el'), fa(1), .036, .0242, { swell:.0085 });
    cap('th' + s, j('hip'), j('kne'), .097, .068); const kn = t => mix3(j('kne'), j('ank'), t); cap('sh' + s, j('kne'), kn(.94), .067, .066, { flat:1 });
    const z = j('ank').z, tz = j('toe').z, sh = { shoe:1, clip:[0, -1, 0, -.004] }; cap('ft' + s, V(-.05, .046, z), V(.06, .042, mix3(j('ank'), j('toe'), .4).z), .042, .046, sh); cap('ft' + s, V(.06, .04, mix3(j('ank'), j('toe'), .4).z), V(.172, .031, tz), .046, .036, sh); cap('ft' + s, V(-.03, .085, z), V(.07, .06, z), .036, .032, sh);
  }
});
part('head', .0062, .014, () => {
  cap('thorax', V(-.012, 1.4, 0), V(-.004, 1.45, 0), .055, .055); cap('head', V(-.002, 1.47, 0), V(.014, 1.585, 0), .054, .055);
  ell('head', V(.018, 1.675, 0), V(.1, .118, .077)); ell('head', V(.048, 1.612, 0), V(.06, .052, .056)); ell('head', V(.094, 1.577, 0), V(.022, .017, .024)); cap('head', V(.114, 1.68, 0), V(.132, 1.646, 0), .008, .0125); ell('head', V(.119, 1.642, 0), V(.014, .009, .018));
  ell('head', V(.1, 1.694, 0), V(.02, .012, .05)); for (const k of [-1, 1]) { ell('head', V(.078, 1.638, k * .034), V(.03, .026, .023)); ell('head', V(-.002, 1.652, k * .08), V(.02, .031, .0105)); ell('head', V(.094, 1.67, k * .031), V(.015, .011, .015)); }
  ell('head', V(.106, 1.609, 0), V(.013, .0085, .023)); ell('head', V(-.026, 1.66, 0), V(.089, .088, .083));
  ell('head', V(.01, 1.708, 0), V(.115, .098, .093), { clip:[.06, -1, 0, -1.699], cap:1 }); ell('head', V(.008, 1.805, 0), V(.011, .006, .011), { cap:1 });
});
// A hand closed round the grip, in the club's own axes: y down the shaft, x on top, z towards the target. The right one, its back away from the target; the left is its mirror image.
// The palm lies along the shaft with the heel on top, the fingers slant round under it and the thumb runs down it. WR is where the forearm joins.
const WR = V(.035, -.064, -.015), HL = -.012, HR = .048;     // HL, HR: how far down the grip each hand sits, so close that the right one covers the left thumb
part('hand', .0034, .0075, () => {
  const kn = [[.0165, .037], [.0125, .0175], [.004, -.0015], [-.006, -.0195]], len = [1, 1.05, 1, .86], sl = [.003, .0005, -.0015, -.003];
  kn.forEach(([x, y], k) => { const q = len[k], K = V(x, y, -.0285 + .0015 * Math.abs(k - 1.4)), a = [K, V(-.0265 * q, y + sl[k], -.0165), V(-.0275 * q, y + sl[k] * 1.7, .0085), V(-.0125, y + sl[k] * 2, .0215)], e = [.0112, .0104, .0096, .0086];
    cap('head', V(WR.x - .004 - .0055 * k, WR.y + .012 + .002 * k, WR.z - .003), K, .0155, .0118); for (let i = 0; i < 3; i++) cap('head', a[i], a[i + 1], e[i] * (k === 3 ? .88 : 1), e[i + 1] * (k === 3 ? .88 : 1)); });
  cap('head', WR, V(.026, -.034, -.018), .0228, .021);
  cap('head', V(.031, -.04, -.012), V(.0275, -.002, -.011), .0165, .0145); cap('head', V(.0275, -.002, -.011), V(.0245, .028, -.001), .0135, .0108); cap('head', V(.0245, .028, -.001), V(.0215, .051, .0055), .0106, .0085);
});
// A closed fist, the right one. From the wrist y runs out over the knuckles, z is the palm's side and x the thumb's.
part('punch', .0034, .006, () => {
  for (let k = 0; k < 4; k++) { const x = .0265 - .0178 * k, e = [.0106, .011, .0106, .0094][k], h = [.082, .085, .081, .074][k]; cap('head', V(x * .55, .008, -.002), V(x, h - .008, -.007), .0165, .0125); cap('head', V(x, h, -.006), V(x, h - .001, .026), e * 1.08, e); cap('head', V(x, h - .001, .026), V(x, h - .032, .034), e, e * .95); cap('head', V(x, h - .032, .034), V(x, h - .036, .014), e * .95, e * .9); }
  cap('head', V(0, -.006, 0), V(0, .02, 0), .0235, .024); ell('head', V(0, .044, .006), V(.034, .03, .018));
  cap('head', V(.022, .018, .008), V(.036, .044, .022), .0145, .0122); cap('head', V(.036, .044, .022), V(.0235, .06, .044), .0118, .0106); cap('head', V(.0235, .06, .044), V(.001, .062, .0485), .0104, .0092);
});
part('tail', .007, .014, () => { const a = [[-.105, 1.695], [-.145, 1.69], [-.165, 1.64], [-.16, 1.575], [-.145, 1.525]], r = [.014, .026, .031, .024, .007]; for (let i = 0; i < 4; i++) cap('head', V(...a[i], 0), V(...a[i + 1], 0), r[i], r[i + 1]); });

const prim = (p, x, y, z) => {
  let d; if (p.c) { const a = (x - p.c.x) / p.r.x, b = (y - p.c.y) / p.r.y, c = (z - p.c.z) / p.r.z, k = Math.hypot(a, b, c), q = Math.hypot(a / p.r.x, b / p.r.y, c / p.r.z); d = q > 0 ? k * (k - 1) / q : -Math.min(p.r.x, p.r.y, p.r.z); }
  else { const dx = x - p.a.x, dy = y - p.a.y, dz = z - p.a.z, u = (dx * p.v.x + dy * p.v.y + dz * p.v.z) / p.l, t = G.clamp(u); d = Math.hypot(dx - p.v.x * t, dy - p.v.y * t, dz - p.v.z * t) - (p.r0 + (p.r1 - p.r0) * t + (p.swell ? p.swell * Math.exp(-(((t - .24) / .24) ** 2)) : 0)); if (p.flat) { const e = (u - 1) * Math.sqrt(p.l), h = Math.max(.014 - Math.abs(d - e), 0) / .014; d = Math.max(d, e) + h * h * .0035; } }
  if (p.clip) d = Math.max(d, x * p.clip[0] + y * p.clip[1] + z * p.clip[2] - p.clip[3]); return d;
};

function* grow({ P, s, soft }) {     // surface nets: turn the shape field into a mesh
  const field = (x, y, z, Q = P) => { let d = 9; for (const p of Q) { const e = prim(p, x, y, z), h = Math.max(soft - Math.abs(d - e), 0) / soft; d = Math.min(d, e) - h * h * soft * .25; } return d; };
  const lo = V(9, 9, 9), hi = V(-9, -9, -9); for (const p of P) { const pts = p.c ? [p.c.clone().add(p.r), p.c.clone().sub(p.r)] : [p.a, p.a.clone().add(p.v)].flatMap(q => [q.clone().addScalar(Math.max(p.r0, p.r1)), q.clone().subScalar(Math.max(p.r0, p.r1))]); for (const q of pts) { lo.min(q); hi.max(q); } }
  const o = lo.subScalar(s * 2.5), [nx, ny, nz] = hi.sub(o).toArray().map(v => Math.ceil(v / s) + 3), F = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => (k * ny + j) * nx + i, I = new Int32Array(F.length).fill(-1), N = 5, near = new Map(), bk = (i, j, k) => ((k / N | 0) * 512 + (j / N | 0)) * 512 + (i / N | 0);
  // Look at blocks first and fill in only those the surface can pass through, with only the shapes close by.
  for (let k = 0; k < nz; k += N) for (let j = 0; j < ny; j += N) for (let i = 0; i < nx; i += N) {
    if (!i) yield; const c = (N - 1) / 2, x = o.x + (i + c) * s, y = o.y + (j + c) * s, z = o.z + (k + c) * s, ds = P.map(p => prim(p, x, y, z)), d = Math.min(...ds), far = Math.abs(d) > s * N * 1.7, Q = far ? null : P.filter((_, i) => ds[i] < .1 + s * N); if (Q) near.set(bk(i, j, k), Q);
    for (let r = k; r < Math.min(nz, k + N); r++) for (let q = j; q < Math.min(ny, j + N); q++) for (let p = i; p < Math.min(nx, i + N); p++) F[at(p, q, r)] = far ? d : field(o.x + p * s, o.y + q * s, o.z + r * s, Q);
  }
  const pos = [], nor = [], idx = [], si = [], sw = [], ao = [], edge = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (!i) yield; let n = 0, a = 0, b = 0, c = 0, neg = 0; const q0 = at(i, j, k), f = q => F[q0 + (q & 1) + (q >> 1 & 1) * nx + (q >> 2) * nx * ny];
    for (let q = 0; q < 8; q++) neg += f(q) < 0; if (!neg || neg === 8) continue;
    for (let q = 0; q < 8; q++) for (const w of [1, 2, 4]) if (!(q & w)) { const u = f(q), v = f(q | w); if (u < 0 !== v < 0) { const t = u / (u - v); a += (q & 1) + (w === 1 ? t : 0); b += (q >> 1 & 1) + (w === 2 ? t : 0); c += (q >> 2) + (w === 4 ? t : 0); n++; } }
    const x = o.x + (i + a / n) * s, y = o.y + (j + b / n) * s, z = o.z + (k + c / n) * s, e = s * .3, Q = near.get(bk(i, j, k)) || P; I[q0] = pos.length / 3; pos.push(x, y, z);
    const g = V(field(x + e, y, z, Q) - field(x - e, y, z, Q), field(x, y + e, z, Q) - field(x, y - e, z, Q), field(x, y, z + e, Q) - field(x, y, z - e, Q)).normalize(); nor.push(g.x, g.y, g.z);
    // how open the spot is: folds and joins get less light from the sky
    let open = 0; for (const h of [.012, .03, .065]) open += G.clamp(field(x + g.x * h, y + g.y * h, z + g.z * h, Q) / h) / 3; ao.push(.35 + .65 * open);
    const w = new Array(B.length).fill(0); let shoe = 9, rest = 9; for (const p of Q) { const d = prim(p, x, y, z); if (p.shoe || p.cap) shoe = Math.min(shoe, d); else rest = Math.min(rest, d); w[p.b] = Math.max(w[p.b], Math.exp(-Math.max(d, -.01) * 42)); }
    edge.push(G.clamp(rest - shoe, -.05, .05)); const top = w.map((v, i) => [v, i]).sort((p, q) => q[0] - p[0]).slice(0, 4), sum = top.reduce((t, v) => t + v[0], 0); for (const [v, i] of top) { si.push(i); sw.push(v / sum); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = F[at(i, j, k)] < 0, face = (a, b, c, d, fl) => idx.push(...(fl ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    if (v !== F[at(i + 1, j, k)] < 0) face(I[at(i, j - 1, k - 1)], I[at(i, j, k - 1)], I[at(i, j, k)], I[at(i, j - 1, k)], v);
    if (v !== F[at(i, j + 1, k)] < 0) face(I[at(i - 1, j, k - 1)], I[at(i - 1, j, k)], I[at(i, j, k)], I[at(i, j, k - 1)], v);
    if (v !== F[at(i, j, k + 1)] < 0) face(I[at(i - 1, j - 1, k)], I[at(i, j - 1, k)], I[at(i, j, k)], I[at(i - 1, j, k)], v);
  }
  return { pos, nor, idx, si, sw, ao, edge };
}
// The shirt collar: a band that stands round the neck, folds over and ends in two points.
function collar() {
  const n = 44, prof = [[.0555, -.012], [.0575, .03], [.0605, .037], [.0655, .034], [.073, .016], [.0815, -.004], [.079, -.008], [.068, .004]], m = prof.length, pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, a = u * (Math.PI - .13), pt = G.smooth(.8, 1, Math.abs(u)), front = Math.cos(a) * -1;   // a is 0 at the nape
    prof.forEach(([r, y], k) => { const fall = k > 3 && k < 7 ? pt * (k === 4 ? .1 : .3) : 0, R = r + fall * .012; pos.push(-Math.cos(a) * R * 1.02 - .003 + .012 * front * (k < 4 ? .3 : 1), 1.468 + y - .024 * front - fall * .085, Math.sin(a) * R * 1.03); }); }
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = a + m, d = b + m; idx.push(a, b, c, b, d, c); }
  for (const e of [0, n * m]) for (let k = 1; k < m - 1; k++) e ? idx.push(e, e + k, e + k + 1) : idx.push(0, k + 1, k);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = pos.length / 3, th = id('thorax');
  return { pos, nor:[...g.attributes.normal.array], idx, si:Array.from({ length:N * 4 }, (_, i) => i % 4 ? 0 : th), sw:Array.from({ length:N * 4 }, (_, i) => i % 4 ? 0 : 1), ao:Array.from({ length:N }, (_, i) => [.45, .7, 1, 1, 1, .95, .6, .5][i % m]), edge:new Array(N).fill(0) };
}
const geom = list => {              // join parts; aPart tells the paint shader which one it is on
  const q = { position:[], normal:[], skinIndex:[], skinWeight:[], aInfo:[] }, idx = []; let n = 0; const add = (to, from) => { for (let i = 0; i < from.length; i++) to.push(from[i]); };
  list.forEach((m, k) => { add(q.position, m.pos); add(q.normal, m.nor); add(q.skinIndex, m.si); add(q.skinWeight, m.sw); for (let i = 0; i < m.ao.length; i++) q.aInfo.push(k, m.ao[i], m.edge[i]); for (const i of m.idx) idx.push(i + n); n += m.ao.length; });
  const g = new T.BufferGeometry(); for (const [k, v] of Object.entries(q)) g.setAttribute(k, k === 'skinIndex' ? new T.Uint16BufferAttribute(v, 4) : new T.Float32BufferAttribute(v, k === 'skinWeight' ? 4 : 3)); g.setIndex(idx); return g;
};
// Clothes, face and stitching are painted by position on the unbent body, so every edge stays sharp however near the camera is.
const PAINT = `
  uniform vec3 uC[10]; uniform float uPat,uTw; varying vec3 vRest, vInfo; float gH, gSk;
  float ed(float x){ return clamp(x/max(fwidth(x),1e-5)+.5,0.,1.); }
  float ln(float x,float w){ float f=max(fwidth(x),1e-5); return clamp((w-abs(x))/f+.5,0.,1.)*min(1.,2.*w/f); }
  float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  vec3 paint(vec3 p){
    float az=abs(p.z), L=step(p.z,0.); vec3 c=uC[0]; gH=0.; gSk=0.;
    if(vInfo.x<.5){
      float s=((az-.185)-(p.y-1.41))*.7071, arm=step(.225,az)*step(.88,p.y), trunk=(1.-arm)*step(az,.183);
      vec3 shirt=uC[1];
      if(uPat>.5&&uPat<1.5) shirt=mix(shirt,uC[8],trunk*(ed(.021-abs(p.y-1.285))+ed(.004-abs(p.y-1.32))));
      if(uPat>1.5&&uPat<2.5) shirt=mix(shirt,uC[8],mix(ed(.0035-abs(mod(p.y,.036)-.018)),ed(.0035-abs(mod(s,.036)-.018)),arm)*.8);
      if(uPat>2.5) shirt=mix(shirt,uC[8],ed(p.y-1.385+.25*max(0.,.1-az))*(1.-arm)+arm*ed(.045-s));
      float cl=n3(p*vec3(13.,7.,13.)+3.)*.013+n3(vec3(p.x*24.,(p.y+az*.9)*20.,p.z*24.))*.006*smoothstep(1.36,1.12,p.y);
      cl+=.009*smoothstep(1.17,1.07,p.y)*n3(vec3(p.x*26.,p.y*7.,p.z*26.)); cl+=smoothstep(.16,.25,az)*smoothstep(1.16,1.26,p.y+az*.2)*.0085*n3(vec3(s*32.,p.x*14.,(az+p.y)*14.));
      cl+=trunk*min(abs(uTw),1.3)*.0085*n3(vec3(p.x*7.,(p.y+uTw*.55*p.z*clamp(p.x*14.,-1.,1.))*36.,p.z*5.))*smoothstep(1.42,1.3,p.y);
      float seam=arm*ln(s-.186,.0012)+(1.-arm)*step(0.,p.x)*step(1.29,p.y)*(ln(az-.0155,.001)+ln(p.y-1.297,.001)*step(az,.0155));
      shirt*=(1.-.3*min(seam,1.))*mix(.8,1.06,smoothstep(.004,.02,cl)); if(p.x>0.) for(int i=0;i<3;i++){ float r=length(vec2(p.z,p.y-1.315-.042*float(i))); shirt=mix(shirt,vec3(.75),ed(.0052-r)); shirt*=1.-.5*ln(r-.0055,.0007); }
      // trousers
      vec3 tr=uC[2]; float kn=exp(-pow((p.y-.5)/.07,2.)), hem=smoothstep(.26,.08,p.y), hip=exp(-pow((p.y-.86)/.07,2.));
      float tl=n3(p*vec3(12.,5.,12.))*.011+(kn*(.4+.6*smoothstep(.05,-.05,p.x))+hem*1.1)*.009*n3(vec3(p.x*12.,p.y*42.+p.x*14.,p.z*12.))+hip*.006*n3(vec3(p.x*9.,(p.y-az*.8)*38.,p.z*7.));
      float cz=az-mix(.13,.1,smoothstep(.1,.9,p.y)); tl+=.0035*exp(-abs(cz)*90.)*smoothstep(.02,.05,p.x)*smoothstep(.95,.8,p.y);
      float pk=step(.01,p.x)*ln((az-.1)*.86+(p.y-1.0)*.5,.0014)*step(.89,p.y)+step(p.x,-.02)*ln(p.y-.972,.0014)*step(.04,az)*step(az,.118)+ln(p.x+.005,.0009)*step(.14,az)*step(p.y,1.)*step(.6,p.y)*.35+ln(p.z,.0012)*step(.84,p.y)+ln(p.y-.086,.0009)*.5;
      tr*=(1.-.35*min(pk,1.))*mix(.8,1.08,smoothstep(.002,.013,tl));
      // belt
      vec3 be=uC[6]*(1.-.35*ln(abs(p.y-1.0385)-.014,.001)); float bk=step(0.,p.x)*ed(.021-max(az,abs(p.y-1.0385)*1.1)), in2=ed(.0145-max(az,abs(p.y-1.0385)*1.25)); be=mix(be,vec3(.62,.6,.55),bk*(1.-in2)); 
      float lp=ed(.006-abs(az-.095)); be=mix(be,uC[2]*.85,lp*(1.-bk));
      c=mix(be,shirt,ed(p.y-1.0575)); c=mix(tr,c,ed(p.y-1.0195)); gH=p.y>1.0575?cl:p.y<1.0195?tl:.004;
      if(arm>.5){ float k=ed(s-.2205); c=mix(shirt,uC[0],k); gH=mix(cl,0.,k); gSk=k*(1.-L*ed(s-.538)); if(p.z<0.){ float g=ed(s-.538); c=mix(c,uC[5]*(1.-.4*ln(s-.5405,.0008)),g); } }
      // shoes
      if(p.y<.14&&arm<.5){ float k=ed(vInfo.z); vec3 sh=uC[3]; float so=ed(.021-p.y+.01*smoothstep(.02,.12,p.x)); float tx=p.x-.03; sh=mix(sh,uC[8],ed(.026-abs(p.x-.012-(p.y-.05)*.6))*ed(p.y-.03)*.9); sh*=1.-.4*ln(p.x-.118+pow(p.y,1.)*.4,.0012)*step(.02,p.y);
        float zc=az-mix(.13,.137,.5); sh=mix(sh,vec3(.8),step(.055,p.y)*ed(.018-abs(zc))*ed(.0042-abs(mod(p.x,.017)-.0085))*step(.045,p.x)*step(p.x,.108)); sh*=1.-.45*ln(p.y-.022-.01*smoothstep(.02,.12,p.x),.0013); sh=mix(sh,uC[9],so); c=mix(c,sh,k); gH=mix(gH,0.,k); }
    } else if(vInfo.x<1.5){          // head
      vec3 sk=uC[0]; sk=mix(sk,sk*vec3(1.04,.84,.78),.55*exp(-pow(length(vec2(az-.04,p.y-1.636))/.02,2.))*step(.05,p.x)+.5*smoothstep(.125,.142,p.x)+.45*smoothstep(.08,.09,az));
      if(p.x>.06){ vec2 e=vec2(az-.0315,p.y-1.669); float w=ed(1.-length(e/vec2(.0125,.0047-.0007*sign(e.y)))); vec3 ey=mix(vec3(.62,.6,.58),vec3(.13,.075,.04),ed(.0053-length(e-vec2(-.0005,.0006)))); ey=mix(ey,vec3(.01),ed(.0024-length(e-vec2(-.0005,.0006)))); sk=mix(sk,ey,w); sk*=1.-.65*ln(length(e/vec2(.0125,.0045))-1.02,.09)*step(0.,e.y);
        float by=p.y-1.6865-.004*sin(clamp((az-.014)/.034,0.,1.)*3.); sk=mix(sk,uC[7]*.8,.85*ed(.0032-abs(by))*ed(.0165-abs(az-.0315)));
        float my=p.y-1.6095+.12*az*az*30.*.1; sk=mix(sk,sk*vec3(.82,.55,.52),.75*ed(1.-length(vec2(az/.0225,(p.y-1.6095)/.0068)))); sk*=1.-.55*ln(p.y-1.6097-1.6*az*az,.0009)*step(az,.024); }
      float hl=mix(.02,.02-(1.648-p.y)*1.35,step(p.y,1.648)), ear=ed(1.-length((p.xy-vec2(-.002,1.652))/vec2(.0215,.0325)))*step(.079,az), hr=ed(hl-p.x)*ed(p.y-1.592)*(1.-ear); sk*=1.-.3*ear*exp(-pow(length((p.xy-vec2(.003,1.65))/vec2(.008,.013)),2.));
      vec3 ha=uC[7]*(.72+.55*n3(vec3(p.x*40.,p.y*22.,p.z*170.))); c=mix(sk,ha,hr); gSk=1.-hr; gH=hr*.0016*n3(vec3(p.x*60.,p.y*30.,p.z*190.));
      float k=ed(vInfo.z); vec3 cp=uC[4]; float a=atan(p.z,p.x-.008); float r=length(vec2(p.x-.008,p.z)); cp*=1.-.28*ln((mod(a+.5236,1.0472)-.5236)*r,.0011)*step(.012,r); cp*=1.-.22*ln(p.y-1.711-.06*p.x,.0009); cp=mix(cp,uC[8],ed(.0165-length(vec2(p.z,(p.y-1.748)*.9)))*step(.05,p.x)); c=mix(c,cp,k); gSk*=1.-k; gH=mix(gH,0.,k);
    } else c=mix(uC[8],uC[8]*.72,ln(p.y-1.3,.0001));
    return c*mix(1.,vInfo.y,.75);
  }`;
const dressed = m => { m.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, Go.paint); sh.vertexShader = 'attribute vec3 aInfo; varying vec3 vRest, vInfo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest = position; vInfo = aInfo;');
  sh.fragmentShader = PAINT + '\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = paint(vRest);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, normal), r2 = cross(normal, a); float d = dot(a, r1); vec3 gr = sign(d) * (dFdx(gH) * r1 + dFdy(gH) * r2); normal = normalize(max(abs(d), 1e-12) * normal - clamp(gr, -abs(d), abs(d))); }')
    .replace('#include <output_fragment>', `{ float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.), lit = reflectedLight.directDiffuse.g / max(diffuseColor.g, .02);
      outgoingLight += reflectedLight.indirectDiffuse * rim * .7;                                           // sky caught in the nap of the cloth and along the skin
      outgoingLight += gSk * diffuseColor.rgb * vec3(.2, .045, .02) * exp(-pow((lit - .12) / .16, 2.)); }     // blood under the skin shows where light turns to shade
      #include <output_fragment>`);
}; return m; };

const ik = (a, c, l1, l2, pole) => { // elbow or knee between two fixed ends; pulls c in if out of reach
  const d = c.clone().sub(a); let l = d.length(); const max = (l1 + l2) * .998; if (l > max) { d.multiplyScalar(max / l); l = max; c.copy(a).add(d); }
  d.divideScalar(l); const x = (l1 * l1 - l2 * l2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return a.clone().addScaledVector(d, x).addScaledVector(p, h);
};
const HINGE = .62, LOW = .06, SPINE = .43, FEET = .085;   // share of the lean taken at the hips; lower back; upper back; ankles ahead of the hips
const Go = G.golfer = { g:null, club:null };
Go.init = () => G.finish(Go.growing());
Go.growing = function* () {
  Go.paint = { uC:{ value:Array.from({ length:10 }, () => new T.Color()) }, uPat:{ value:0 }, uTw:{ value:0 } };
  const g = Go.g = new T.Group(), geo = geom([yield* grow(parts.body), yield* grow(parts.head), collar()]), bs = B.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; return b; }), m = Go.mesh = new T.SkinnedMesh(geo, dressed(new T.MeshLambertMaterial()));
  for (const b of bs) g.add(b); g.add(m); m.bind(new T.Skeleton(bs, B.map(n => bind[n].clone().invert())), new T.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; Go.bones = bs;
  const L = c => new T.Color(c).convertSRGBToLinear(); Go.L = L;
  // peak of the cap, a flat curved blade
  const bg = new T.SphereGeometry(1, 28, 12), bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i); bp.setXYZ(i, .088 * x + .112, .0065 * bp.getY(i) + .204 - 3.2 * (z * .083) ** 2 - .012 * Math.max(0, x), z * .083); } bg.computeVertexNormals();
  Go.brim = new T.Mesh(bg, new T.MeshLambertMaterial()); Go.brim.castShadow = true; bs[2].add(Go.brim);
  const solid = q => { const h = new T.BufferGeometry(); h.setAttribute('position', new T.Float32BufferAttribute(q.pos, 3)); h.setAttribute('normal', new T.Float32BufferAttribute(q.nor, 3)); h.setAttribute('color', new T.Float32BufferAttribute(q.ao.flatMap(a => [a, a, a]), 3)); h.setIndex(q.idx); return h; };
  Go.tail = new T.Mesh(solid(yield* grow(parts.tail)).translate(0, -1.5, 0), new T.MeshLambertMaterial({ vertexColors:true })); Go.tail.castShadow = true; bs[2].add(Go.tail);
  // clubs
  const steel = new T.MeshPhongMaterial({ color:L('#aeb4ba'), specular:0xffffff, shininess:90 }), dark = new T.MeshPhongMaterial({ color:L('#1b1d22'), specular:0x999999, shininess:70 }), grip = new T.MeshLambertMaterial({ color:L('#1c1c1c') });
  Go.club = new T.Group(); Go.club.matrixAutoUpdate = false; Go.shaft = new T.Mesh(new T.CylinderGeometry(.0045, .0075, 1, 8).translate(0, .5, 0), steel); const gr = new T.Mesh(new T.CylinderGeometry(.0098, .0132, .27, 14).translate(0, .065, 0), grip);
  const wood = new T.Mesh(new T.SphereGeometry(1, 20, 14).scale(.058, .032, .052).translate(.03, 0, -.045), dark), iron = new T.Mesh(new T.BoxGeometry(.078, .05, .012, 4, 3, 1), steel), pt = new T.Mesh(new T.BoxGeometry(.11, .024, .026), steel);
  iron.geometry.translate(0, 0, -.004); { const p = iron.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < 0) p.setY(i, p.getY(i) * (.55 + .3 * (p.getX(i) + .039) / .039)); iron.geometry.translate(.036, 0, 0); iron.geometry.computeVertexNormals(); }
  pt.geometry.translate(.03, 0, 0); Go.heads = [wood, iron, pt]; const fist = yield* grow(parts.hand), mirror = { ...fist, pos:fist.pos.map((v, i) => i % 3 === 2 ? -v : v), nor:fist.nor.map((v, i) => i % 3 === 2 ? -v : v), idx:fist.idx.map((_, i, a) => a[i - i % 3 + [0, 2, 1][i % 3]]) };
  Go.fists = [mirror, fist].map((f, i) => { const h = new T.Mesh(solid(f), new T.MeshLambertMaterial({ vertexColors:true })); h.position.y = [HL, HR][i]; return h; });
  Go.punch = new T.Mesh(solid(yield* grow(parts.punch)), Go.fists[1].material); Go.punch.matrixAutoUpdate = false; Go.punch.visible = false; Go.punch.castShadow = true; g.add(Go.punch);
  Go.club.add(Go.shaft, gr, ...Go.fists, ...Go.heads); Go.club.traverse(o => o.castShadow = true); g.add(Go.club); G.scene.sc.add(g);
  Go.dress(0);
};
Go.KIT = [['#e3e1da', '#2a3a5a', '#e3e1da', '#23406e', 1], ['#c22f35', '#d9cfb8', '#ffffff', '#f3ece0', 0], ['#2467a8', '#e9e6df', '#1b2e4a', '#e8f0f6', 2], ['#e0b11f', '#3a3d42', '#2b2b2b', '#2f3237', 3],
  ['#7fb7a4', '#e9e6df', '#ffffff', '#2f5d50', 1], ['#1d1f24', '#c8501e', '#1d1f24', '#f07b2e', 0], ['#dfe9f2', '#8fa3b8', '#dfe9f2', '#5b7c9c', 2], ['#c9a25e', '#5a4632', '#8a6b3f', '#6b4f2c', 3], ['#6b4a8c', '#e6e0ee', '#6b4a8c', '#d9c9ec', 1], ['#e85a8a', '#26365c', '#f4d35e', '#26365c', 2]]; // shirt, trousers, cap, trim, pattern
// the first four are the players' own, the rest belong to the computer's players
const SKIN = ['#d9a07c', '#8d5b3f', '#e3b594', '#b47a55', '#dca98a', '#c98f6b', '#efcdb4', '#9a6748', '#70452f', '#e0ab88'], HAIR = ['#5a3b22', '#1a1412', '#b08a4e', '#2a1c14', '#a5522a', '#2b1b12', '#e6d6ae', '#1a1412', '#120d0b', '#c06a2c'];
Go.dress = n => {
  n %= Go.KIT.length; const k = Go.KIT[n], c = [SKIN[n], k[0], k[1], '#dddcd8', k[2], '#e6e4de', '#33241b', HAIR[n], k[3], '#c9c6be'].map(Go.L); c.forEach((v, i) => Go.paint.uC.value[i].copy(v)); Go.paint.uPat.value = k[4];
  Go.fists[0].material.color.copy(c[5]); Go.fists[1].material.color.copy(c[0]); Go.brim.material.color.copy(c[4]); Go.tail.material.color.copy(c[7]); Go.tail.visible = [2, 4, 6, 8].includes(n);
};
// How each of them plays. turn, arms: how far the body and the arms go. hips, sway: how much the lower body moves. wide: stance. dip: how low they sit.
// fin: how high the finish is. arch: how far they lean back in it. hold: seconds they stay there. wag, pace, waits: size, speed and length of the waggle. bob: restless knees. let: how easily a hand comes off the club.
const STYLE = [{}, { turn:.95, arms:.93, fin:-.12, wag:.7, pace:1.3 }, { turn:1.04, arms:1.03, hips:1.1, fin:.12, arch:.04, wag:1.2, pace:.8, hold:.4 }, { wide:.92, hips:.9, wag:.5, waits:.7, arch:-.02 },
  { hold:.5 }, { turn:1.07, arms:1.05, hips:1.2, sway:1.5, wide:1.16, dip:.012, fin:.16, arch:.1, wag:1.7, pace:1.45, bob:1, let:1 }, { turn:.88, arms:.85, hips:.8, sway:.5, wide:.9, fin:-.2, hold:1, wag:.35, pace:.7, waits:1.5 },
  { hips:1.1, wide:1.04, dip:.02, wag:1.1, pace:.75, waits:1.4, fin:.05, let:.5 }, { turn:.97, arms:.97, wide:.94, dip:-.012, wag:.25, waits:.5, hold:.7 }, { turn:1.05, arms:1.03, hips:1.3, sway:1.3, fin:.2, arch:.13, wag:1.5, pace:1.1, waits:1.6, bob:.6, hold:.6, let:.8 }];
let nth = 0;
Go.look = null;                       // tap: a tap-in, made in passing: the weight on the front foot, and only the toe of the other one down
Go.fresh = n => {                   // before every shot: the player's own style, and a little that is never the same twice
  const z = a => (Math.random() + Math.random() - 1) * a, o = { turn:1, arms:1, hips:1, sway:1, wide:1, dip:0, fin:0, arch:0, hold:0, wag:1, pace:1, waits:1, bob:0, let:0, ...STYLE[n % STYLE.length], id:++nth, re:[] };
  o.turn *= 1 + z(.035); o.arms *= 1 + z(.035); o.hips *= 1 + z(.08); o.wag *= 1 + z(.4); o.pace *= 1 + z(.2); o.waits *= 1 + z(.4); o.fin += z(.1); o.arch += z(.03); o.hold += z(.3); Go.look = o; Go.off = null;
};
// What they think of it. kind: 'swing' with how far off it was, 'yes' or 'oh' when the ball has stopped. at: seconds after impact.
Go.react = (kind, at, amt = 1) => { Go.look.re = Go.look.re.filter(e => e.kind !== kind); Go.look.re.push({ kind, at, amt }); };
Go.setClub = c => {
  if (!Go.look) Go.fresh(0);
  Go.c = c; Go.len = c.len; Go.heads.forEach((h, i) => { h.visible = i === (c.putter ? 2 : c.wood ? 0 : 1); h.position.y = c.len; h.rotation.set(0, 0, 0); }); Go.shaft.scale.y = c.len;
  // stand so the club head rests behind the ball
  // and the arms hang: hip hinge, knees soft, hands under the shoulders. Longer clubs: taller, wider, ball further forward.
  const k = G.clamp((c.len - .84) / .21), putt = c.putter, tap = Go.look.tap, at = Go.at = tap ? { tilt:.62, hy:.775, pel:.925, wide:.1, fwd:.02, lean:.02 } : putt ? { tilt:.74, hy:.755, pel:.905, wide:.15, fwd:.03, lean:.02 } : c.splash ? { tilt:.72, hy:.685, pel:.87, wide:.19, fwd:.045, lean:.03 } : c.chip ? { tilt:.72, hy:.70, pel:.885, wide:.085, fwd:-.035, lean:-.03 } : { tilt:G.lerp(.70, .60, k), hy:G.lerp(.69, .745, k), pel:G.lerp(.89, .9, k), wide:G.lerp(.14, .225, k), fwd:G.lerp(.0, .11, k), lean:G.lerp(.03, .11, k) };
  at.wide *= Go.look.wide; at.pel -= Go.look.dip;
  const hy = at.hy, reach = Math.sqrt(Math.max(.02, c.len * c.len - (hy - .03) ** 2)); Go.tilt0 = at.tilt; Go.hand0 = V(-reach, hy, putt ? -.01 : G.lerp(-.03, .02, k));
  Go.k = putt ? 0 : k; Go.arm0 = 0;
  Go.d = reach + LOW * Math.sin(HINGE * at.tilt) + SPINE * Math.sin(at.tilt) + (putt ? .06 : G.lerp(.10, .15, k));   // pelvis to ball
  { const p = at.tilt * HINGE; Go.arm0 = Math.hypot(-Go.d + LOW * Math.sin(p) + SPINE * Math.sin(at.tilt) + reach, at.pel + LOW * Math.cos(p) + SPINE * Math.cos(at.tilt) - hy); }
  const lie = Math.atan2(reach, hy); for (const h of Go.heads) h.rotation.z = lie;
};
// place the group: x,z of the ball, height function, heading
Go.place = (x, z, dir, hole) => { Go.g.position.set(x, hole.hAt(x, z), z); Go.g.rotation.y = -dir; const f = (lx, lz) => hole.hAt(x + lx * Math.cos(dir) - lz * Math.sin(dir), z + lx * Math.sin(dir) + lz * Math.cos(dir)) - Go.g.position.y; Go.fy = [-1, 1].map(k => G.clamp(f(FEET - Go.d, Go.at.fwd + k * Go.at.wide), -.36, .36)); Go.soles ||= [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .27).rotateX(-Math.PI / 2), G.scene.blob.material.clone()); m.material.opacity = .5; Go.g.add(m); return m; }); Go.soles.forEach((m, i) => { m.scale.setScalar(1); m.material.opacity = .5; m.position.set(FEET - Go.d + .05, Go.fy[i] + .012, Go.at.fwd + (i ? 1 : -1) * Go.at.wide); }); };   // soft shade where the shoes meet the grass

// ---- The swing ----
// A smooth curve through keys that never overshoots them.
const curve = (X, Y, x) => {
  const n = X.length - 1; if (x <= X[0]) return Y[0]; if (x >= X[n]) return Y[n]; let i = 0; while (x > X[i + 1]) i++;
  const h = k => X[k + 1] - X[k], d = k => (Y[k + 1] - Y[k]) / h(k), m = k => { if (!k || k === n) return 0; const a = d(k - 1), b = d(k); if (a * b <= 0) return 0; const p = 2 * h(k) + h(k - 1), q = h(k) + 2 * h(k - 1); return (p + q) / (p / a + q / b); };
  const l = h(i), t = (x - X[i]) / l, u = 1 - t; return Y[i] * (1 + 2 * t) * u * u + m(i) * l * t * u * u + Y[i + 1] * t * t * (3 - 2 * t) - m(i + 1) * l * t * t * u;
};
// hip, sh: turn of hips and shoulders, + away from the target. phi: arms round the chest. psi: club shaft, so psi - phi is the wrist hinge.
// sx: hips away from the target. rise: knees. heel: right heel off the ground. lean: spine away from the target. ext: how straight the long arm is.
// rol: forearms and club turned about the shaft, - opens the face going back, + closes it after the ball. Without it the wrists would have to bend sideways.
const BS = [-.15, 0, .15, .35, .62, .85, 1, 1.12], BACK = { hip:[0, 0, .03, .17, .47, .69, .77, .8], sh:[-.1, 0, .29, .74, 1.24, 1.52, 1.62, 1.68], phi:[-.3, 0, .34, .82, 1.46, 2.02, 2.32, 2.45], psi:[-.12, 0, .4, 1.36, 2.86, 3.78, 4.2, 4.42], sx:[0, 0, .012, .026, .03, .02, .012, .012], rise:[0, 0, 0, -.004, -.008, -.006, -.004, -.004], ext:[0, 0, .15, .7, 1, 1, 1, 1], rol:[0, 0, -.25, -.75, -1.42, -1.7, -1.8, -1.85] };
// Time runs in downswings: -1 the arms start down, 0 impact. Hips go first, then chest, arms and club.
const DOWN = {                      // share of the top position left at each key
  hip:[[-1.75, 1], [-1.2, .93], [-.75, .79], [-.5, .44], [-.3, .16]], sh:[[-1.4, 1], [-1, .955], [-.65, .79], [-.4, .47], [-.2, .15]], phi:[[-1.15, 1], [-.85, .95], [-.58, .765], [-.34, .47], [-.15, .2]], psi:[[-1.05, 1], [-.8, .985], [-.55, .87], [-.33, .645], [-.15, .35], [-.06, .145]],
  sx:[[-1.9, 1], [-1.1, .75], [-.5, .3]], rise:[[-1.7, 1], [-.55, 1], [-.2, .6]], heel:[[-.75, 1], [-.35, .75]], lean:[[-1.2, 1], [-.5, .6]], tilt:[[-1, 1]], r:[[-1, 1]], ext:[[-.42, 1]], rol:[[-1.05, 1], [-.55, .98], [-.33, .86], [-.19, .64], [-.08, .3]] };
const THRU = {                      // full finish, as share of the way from impact
  hip:[[.25, .3], [.6, .62], [1.2, .9], [2.3, 1]], sh:[[.15, .1], [.4, .34], [.9, .75], [1.6, .96], [2.4, 1]], phi:[[.13, .14], [.35, .4], [.7, .72], [1.25, .94], [2.3, 1]], psi:[[.05, .12], [.13, .28], [.28, .47], [.55, .68], [1, .87], [1.6, .97], [2.4, 1]],
  sx:[[.5, .45], [1.3, .9], [2.2, 1]], rise:[[.4, .45], [1.6, 1]], heel:[[.35, .45], [.9, .85], [1.6, 1]], lean:[[.35, .05], [1, .6], [2, 1]], tilt:[[.4, .12], [1, .6], [2, 1]], r:[[.5, .05], [1.1, .7], [2, 1]], rol:[[.05, .2], [.16, .6], [.32, .85], [.7, 1]] };
const top = s => { const o = { r:.56, heel:0, tilt:Go.tilt0, lean:Go.at.lean }; for (const k in BACK) o[k] = curve(BS, BACK[k], s); o.psi += .22 * Go.k * s * s * s; o.lean += .03 * G.smooth(0, 1, s); { const l = Go.look; o.sh *= l.turn; o.hip *= l.hips; o.phi *= l.arms; o.psi *= l.arms; o.sx *= l.sway; } if (Go.c.chip) { o.psi = o.phi * 1.22; o.ext *= .15; } return o; };
const roll = s => ({ hip:0, sh:.3 * s, phi:.5 * s, psi:.62 * s, r:.56, sx:0, heel:0, tilt:Go.tilt0, rise:0, lean:Go.at.lean, ext:0, rol:0 });   // the putting stroke: shoulders only
// How long the club takes from the top to the ball. Before that the hips are already on their way.
Go.real = (dur, rate) => Go.c.putter ? dur : Math.min(.36, .31 / Math.sqrt(rate), dur * .55);
const LAG = .1;                     // the body follows the meter a little late, so letting go never stops it dead
const to = (q, w, aim) => { for (const n in aim) q[n] = G.lerp(q[n] || 0, aim[n], w); };
// Joy, by seconds after the ball has dropped: a short double pump, an uppercut that stays up, and a fist held high. f, u, o: the fist ahead of, above and out from the shoulder. sh: turn of the shoulders. dip: knees. bend: back.
const YES_T = [0, .3, .48, .6, .95, 1.1, 1.26, 1.4, 1.95, 2.6], YES = [
  { f:[.2, .06, .3, .31, .29, .12, .3, .31, .28, .08], u:[-.4, -.36, .02, .07, .03, -.2, .05, .08, .02, -.5], o:[-.05, .12, -.02, -.05, -.03, .06, -.03, -.05, -.02, .13], sh:[0, .4, -.32, -.38, -.32, .08, -.34, -.38, -.28, 0], dip:[0, -.06, -.03, -.015, -.02, -.055, -.025, -.015, -.01, 0], bend:[0, .22, .1, .04, .06, .18, .07, .04, .02, 0] },
  { f:[.2, 0, .32, .27, .25, .24, .24, .25, .25, .08], u:[-.4, -.42, .12, .33, .3, .27, .3, .3, .26, -.5], o:[-.05, .16, .05, .07, .06, .06, .06, .06, .06, .13], sh:[0, .55, -.3, -.42, -.38, -.34, -.36, -.36, -.3, 0], dip:[0, -.1, -.02, .015, .01, 0, .005, .005, 0, 0], bend:[0, .32, .06, -.04, -.03, -.01, -.02, -.02, 0, 0] },
  { f:[.2, .02, .26, .13, .13, .17, .13, .13, .13, .08], u:[-.4, -.42, .25, .53, .52, .4, .53, .52, .5, -.5], o:[-.05, .16, .04, .08, .08, .09, .08, .08, .08, .13], sh:[0, .5, -.25, -.3, -.28, -.2, -.28, -.28, -.25, 0], dip:[0, -.11, -.01, .02, .015, -.015, .02, .015, .01, 0], bend:[0, .34, 0, -.13, -.12, -.06, -.13, -.12, -.1, 0] }];
const reacts = (q, o, sec) => {
  const c = Go.c, L = Go.look; for (const { kind, at, amt } of L.re) {
    const s = sec - at, S = (a, b) => G.smooth(a, b, s); if (s <= 0) continue;
    if (kind === 'swing' && !c.putter && !c.chip) {
      // off balance, then leaning the way they want the ball to go. A slice leaves them on the back foot, a hook throws them forward.
      const e = G.clamp((Math.abs(amt) - .2) / .6), sl = amt > 0, a = e * S(.1, .7) * (1 - .8 * S(1.7, 2.6)), b = e * S(.55, 1.15) * (1 - S(1.9, 2.8)); if (!e) continue;
      q.sx += (sl ? .1 : -.03) * a; q.heel *= 1 - (sl ? .55 : 0) * a; q.lean += (sl ? .2 : -.1) * a; q.hip += (sl ? .35 : -.25) * a; q.sh += (sl ? .3 : -.2) * a; q.tilt += (sl ? -.17 : .2) * b; q.rise -= .025 * a;
      if (e + .5 * L.let > .55) { q.let = Math.max(q.let || 0, S(.3, .85)); to(q, S(.6, 1.5), { phi:-.62, psi:-1.05, r:.52 }); }   // one hand off, the club swings down
      q.nod = e * S(1.9, 2.5);
    } else if (kind === 'yes') {     // knees bend and the right fist goes back, then up it comes with the shoulder behind it. The bigger the moment, the higher
      const Y = YES[amt > .9 ? 2 : amt > .6 ? 1 : 0], v = n => curve(YES_T, Y[n], s), w = S(0, .3), done = 1 - S(1.9, 2.4);
      q.let = Math.max(q.let || 0, S(0, .22)); q.fist = [v('f'), v('u'), v('o')]; to(q, w, { tilt:.1, phi:-.42, psi:-.3, sx:-.02, lean:.02 }); q.tilt += v('bend') * w; q.sh += v('sh'); q.hip += .4 * v('sh'); q.rise += .02 * w + v('dip'); o.free = Math.max(o.free, w); o.turn = Math.max(o.turn, w * (.35 + .45 * done));
    } else if (kind === 'oh') {      // shoulders drop, the head goes down and shakes
      const w = S(.05, .8); if (c.putter) { to(q, w, { tilt:.2, phi:-.05, psi:-.08 }); o.free = Math.max(o.free, w); q.let = Math.max(q.let || 0, S(.25, .9)); }
      q.rise -= .02 * w; q.nod = Math.max(q.nod || 0, w * amt); q.shake = .16 * Math.sin(s * 6.5) * S(.7, 1) * (1 - S(1.9, 2.3));
    }
  }
};
// phase 'back': t since the start. 'down': t since letting go, dur until impact. 'thru': t since impact. u: power, v: how fast it was growing.
Go.move = (phase, { t, u, v = 0, dur = .85, rate = 1 }) => {
  const c = Go.c, A = Go.at, k = c.chip ? .36 : 1; let q;
  if (c.putter) {
    const go = u * Math.PI / 2 / dur, F = .75 * u + .05, w = F * Math.PI / 2 / go;
    q = roll(phase === 'back' ? u - v * LAG * (1 - Math.exp(-t / LAG)) : phase === 'down' ? u * Math.cos(Math.PI / 2 * t / dur) - v * LAG * Math.exp(-t / LAG) * (1 - t / dur) : -F * (t < w ? Math.sin(go * t / F) : 1 - .35 * G.smooth(w + .5, w + 1.5, t))); const o = { turn:phase === 'thru' ? .1 * G.smooth(.5, 1.3, t) + .5 * G.smooth(1.2, 2.4, t) : 0, free:0 }; if (phase === 'thru') { if (Go.look.tap) { const w = G.smooth(.45, 1.3, t); to(q, w, { tilt:.12, phi:-.2, psi:-.3, lean:.02 }); o.free = w; q.step = G.smooth(.05, 1.1, t); } reacts(q, o, t); } return shape(q, o.turn, o.free);
  }
  if (phase === 'back') { q = top(k * Math.max(-.02, u - v * LAG)); const w = Go.off ? 1 - G.smooth(0, .3, t) : 0; if (w) for (const n of ['psi', 'phi', 'sx', 'sh', 'hip', 'rise']) q[n] += Go.off[n] * w; return shape(q, w * (Go.off?.turn || 0), 0); }
  const real = Go.real(dur, rate), sec = phase === 'down' ? t - dur : t, x = sec / real, T = top(k * u), a = c.chip ? .07 + .25 * u : G.clamp(.22 + .85 * u), iron = 1 - Go.k;
  const phi = c.chip ? -.13 : -.05 - .09 * iron, hz = Go.hand0.z - Math.sin(-phi) * Go.arm0;   // hands ahead of the ball at impact, more with short clubs
  const hit = { hip:-.2 - .5 * a, sh:-.08 - .24 * a, phi, psi:Math.asin(G.clamp((.028 - hz) / c.len, -.5, .5)) - Math.asin((.035 - Go.hand0.z) / c.len), r:.565, sx:-.03 - .05 * a, heel:.05 + .27 * a, tilt:Go.tilt0 + .015, rise:.012 * a, lean:A.lean + .03 + .08 * a, ext:0, rol:0 };
  const L = Go.look, key = c.i + '/' + u.toFixed(3) + '/' + L.id; if (Go.met !== key) { Go.met = key; Go.fix = 0; for (let i = 0; i < 3; i++) { shape({ ...hit, psi:hit.psi + Go.fix }, 0, 0); Go.fix -= (Go.club.matrix.elements[14] + Go.club.matrix.elements[6] * c.len - (c.wood ? .026 : .012)) / c.len; } }   // make the club meet the ball exactly
  hit.psi += Go.fix; const low = { ...T, rise:-.05 * a * (1 - .4 * iron) }, end = { hip:-1.6, sh:-2.05, phi:-2.42 - .5 * L.fin, psi:c.chip ? -2.5 : -4.35 - .7 * L.fin, r:.42, sx:-.86 * A.wide - .01, heel:1, tilt:.06 - (c.chip ? 0 : L.arch), rise:.05, lean:-.03, ext:0, rol:2.2 * Math.min(1.2, 1 / a) };
  q = {}; const late = phase === 'down' ? top(k * (u - v * LAG * Math.exp(-t / LAG))) : null;
  for (const n in hit) {
    if (n === 'ext') { q.ext = x < 0 ? curve([-.5, -.12], [T.ext, 0], x) : curve([0, .22, .5, 1.1], [0, 1, 1, 0], x) * (c.chip ? .3 : 1); continue; }
    const X = [], Y = [], S = n === 'rise' ? [[-1.9, T.rise], [-.6, low.rise], [-.25, low.rise * .55]] : DOWN[n].map(([p, f]) => [p, G.lerp(hit[n], T[n], f)]);
    for (const [p, y] of S) X.push(p), Y.push(y); X.push(0); Y.push(hit[n]); for (const [p, f] of THRU[n]) X.push(p), Y.push(G.lerp(hit[n], end[n], f * a)); q[n] = curve(X, Y, x);
    if (late) q[n] += (late[n] - T[n]) * (1 - G.smooth(-1.3, -.5, x));
  }
  const good = L.re.some(e => e.kind === 'swing' && !e.amt), wait = Math.max(0, L.hold) + (good ? .9 : 0), rec = u > .7 && !c.chip ? G.smooth(1.35 + wait, 2.3 + wait, sec) : 0; q.phi = G.lerp(q.phi, -1.25, rec); q.psi = G.lerp(q.psi, -2.55, rec); q.r = G.lerp(q.r, .5, rec); q.sh += .35 * rec;   // hold the finish, then let the club come down in front
  const o = { turn:G.smooth(.32, 1.15, x) * (c.chip ? .75 : 1), free:G.smooth(.3, 1.6, x) }; if (sec > 0) reacts(q, o, sec); shape(q, o.turn, o.free);
};
Go.pose = (phase, u, w = 0, time = 0) => {   // standing over the ball: a waggle, a shift of weight, now and then a look at the target
  const L = Go.look, putt = Go.c.putter, q = putt ? roll(0) : top(0), beat = time % 9, end = .9 + 1.9 * L.waits, wag = L.wag * G.smooth(.5, .9, beat) * (1 - G.smooth(end, end + .5, beat)), glance = G.smooth(5.2, 6, beat) * (1 - G.smooth(7.2, 8, beat)), z = (beat - .5) * 4.6 * L.pace;
  if (!putt) { const s = Math.sin(z); q.psi = .13 * wag * (.5 - .5 * Math.cos(z)); q.phi = .025 * wag * s * s; q.hip = .035 * L.bob * wag * s; }
  q.sx = .007 * Math.sin(time * 1.1) + .012 * L.bob * wag * Math.sin(z * .5); q.sh = .012 * Math.sin(time * 1.3); q.rise = -.002 + .002 * Math.sin(time * 2) - .012 * L.bob * wag * (.5 - .5 * Math.cos(z)); Go.off = { ...q, turn:glance * .8 }; shape(q, glance * .8, 0);
};
const M0 = new T.Matrix4(), W0 = V(), frame = (a, b) => { const y = a.clone().normalize(), z = b.clone().addScaledVector(y, -b.dot(y)).normalize(); return new T.Matrix4().makeBasis(y.clone().cross(z), y, z); };
const letGo = (q, j, back, tx, up, tz) => {   // the right hand leaves the club: q.let 0 to 1. It hangs by the side, or is a fist where q.fist says: ahead of the shoulder, above it and out from it
  const w = G.smooth(0, 1, q.let), f = Go.fists[1], t = j.shR.clone(), p = q.fist; if (p) t.addScaledVector(tx, p[0]).addScaledVector(up, p[1]).addScaledVector(tz, p[2]); else t.addScaledVector(Y, -.5).addScaledVector(tx, .08).addScaledVector(tz, .13);
  const wr = j.wrR.clone().lerp(t, w).addScaledVector(tx, .1 * Math.sin(w * Math.PI)); j.elR = ik(j.shR, wr, .297, .27, j.poR.clone().lerp(V(-.5, -1, .5), w)); j.wrR = wr;
  const arm = wr.clone().sub(j.elR), closed = !!p && w > .4; f.visible = !closed; Go.punch.visible = closed;
  if (closed) { const y = arm.normalize(), z = tz.clone().multiplyScalar(-.75).addScaledVector(tx, -.6).addScaledVector(up, -.3); z.addScaledVector(y, -z.dot(y)).normalize(); Go.punch.matrix.makeBasis(y.clone().cross(z), y, z).setPosition(wr); Go.punch.matrixWorldNeedsUpdate = true; return; }
  const R = frame(arm, tz.clone().negate()).multiply(frame(WR.clone().negate(), V(0, 0, 1)).invert()), qw = new T.Quaternion().setFromRotationMatrix(back.clone().multiply(R));
  f.quaternion.slerp(qw, w); f.position.copy(wr).applyMatrix4(back).sub(W0.copy(WR).applyQuaternion(f.quaternion));
};
const shape = (q, turn, free) => {  // bend the figure into a pose. turn: head towards the target. free: hands swing with the chest instead of round the ball
  const A = Go.at; if (Go.look.tap) { const w = 1 - (q.step || 0); q.sx -= .035 * w; q.hip -= .2 * w; }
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
  const dn = Go.hand0.clone().sub(top0), r0 = dn.length(); dn.normalize(); const Z = V(0, 0, 1), live = top0.clone().lerp(top, free * .9);
  const hand = live.clone().addScaledVector(dn, Math.cos(q.phi) * r0 * q.r / .56).addScaledVector(Z, Math.sin(q.phi) * r0 * q.r / .56);
  hand.addScaledVector(V(-1, 0, 0), q.phi > 0 ? .16 * G.smooth(.8, 2.3, q.phi) : .2 * G.smooth(.6, 2.3, -q.phi));
  if (q.ext > 0) {                 // reach out until the longer arm is straight: the left going back, the right just after the ball
    let m = 9; const out = hand.clone().sub(live).normalize(); for (const k of [j.shL, j.shR]) { const d = hand.clone().sub(k), b = d.dot(out), f = b * b - d.lengthSq() + .617 * .617; m = Math.min(m, f > 0 ? -b + Math.sqrt(f) : 0); } hand.addScaledVector(out, q.ext * G.clamp(m, 0, .16)); }
  const cd = V(-.03, .03, .035).sub(Go.hand0).normalize(), dir = cd.clone().multiplyScalar(Math.cos(q.psi)).addScaledVector(Z, Math.sin(q.psi)).normalize();
  // arms, reaching for the grip: left hand above right
  j.poL = V(-.8, -.6, -.12); j.poR = V(-.8, -.9, .12);
  const cz = cd.clone().multiplyScalar(-Math.sin(q.psi)).addScaledVector(Z, Math.cos(q.psi)), n0 = cz.clone().cross(dir).normalize(), cx = n0.clone().multiplyScalar(Math.cos(q.rol)).addScaledVector(n0.clone().cross(dir), Math.sin(q.rol)), bk = cx.clone().cross(dir);
  // the wrist sits at the heel of the hand, on the thumb side and towards its back, and gives a little to the pull of the arm
  const wrist = (s, off) => { const h = hand.clone().addScaledVector(dir, off), v = h.clone().sub(j['sh' + s]).normalize(), z = s === 'L' ? -WR.z : WR.z, l = WR.length(); w = cx.clone().multiplyScalar(WR.x / l).addScaledVector(dir, WR.y / l).addScaledVector(bk, z / l); v.negate(); return h.addScaledVector(w.lerp(v, .16 + .2 * G.smooth(.8, -.1, w.dot(v))).normalize(), l); };
  for (let i = 0; i < 3; i++) for (const [s, o] of [['L', HL], ['R', HR]]) { const d = wrist(s, o).sub(j['sh' + s]), l = d.length(); if (l > .565 && !(s === 'R' && q.let > .2)) hand.addScaledVector(d, -(l - .565) / l); }
  const arm = (s, off) => { const wr = wrist(s, off); j['el' + s] = ik(j['sh' + s], wr, .297, .27, j['po' + s]); j['wr' + s] = wr; };
  arm('L', HL); arm('R', HR);
  // the hands turn a little in the grip to follow the forearms
  M0.makeBasis(cx, dir, bk).setPosition(hand); const back = M0.clone().invert(); Go.fists.forEach((f, i) => { const w = V(WR.x, WR.y, i ? WR.z : -WR.z); f.position.set(0, [HL, HR][i], 0); f.quaternion.setFromUnitVectors(w.normalize(), j[i ? 'wrR' : 'wrL'].clone().applyMatrix4(back).sub(f.position).normalize()); });
  Go.fists[1].visible = true; Go.punch.visible = false; if (q.let > 0) letGo(q, j, back, tx, up, tz);
  // legs
  const foot = (s, z, i, back = 0, lift = 0) => { const L = s === 'L', hl = L ? 0 : q.heel; j['hip' + s] = pel.clone().addScaledVector(hz, L ? -.095 : .095).addScaledVector(pu, -.02);
    const ax = FEET - Go.d - back; j['ank' + s] = V(ax + hl * .09, .09 + lift + fy[i] + hl * .15, z - hl * .07); j['toe' + s] = V(ax + .165, .042 + lift + fy[i], z + (L ? -.055 : .04) - hl * .09); if (!L) j.toeR.x -= hl * .02;
    const kf = hx.clone().multiplyScalar(.6).add(V(1, 0, L ? .1 : -.12)); j['kf' + s] = kf; j['kne' + s] = ik(j['hip' + s], j['ank' + s], .42, .42, kf); };
  if (Go.look.tap) {                // on the way past: the back foot trails, leaves the ground as the ball is hit, and comes up beside the other one
    const s = q.step || 0, lift = .09 * Math.sin(Math.PI * s), z = A.fwd + G.lerp(.42, .13, s), back = G.lerp(.2, 0, s); q.heel = .8 * (1 - G.smooth(.55, 1, s)); foot('L', A.fwd - .06, 0); foot('R', z, 1, back, lift - .018 * q.heel);
    if (Go.soles) { const [l, r] = Go.soles, up = q.heel; l.position.z = A.fwd - .06; r.position.set(FEET - Go.d - back + .05 + .1 * up, r.position.y, z - .05 * up); r.scale.setScalar(1 - .5 * up); r.material.opacity = .5 * (1 - lift / .1); }
  } else { foot('L', A.fwd - A.wide, 0); foot('R', A.fwd + A.wide, 1); }
  const headY = mix3(up, Y, G.lerp(.12, .5, free)).normalize(), neck = top.clone().addScaledVector(up, .07), eye = neck.clone().addScaledVector(up, .18), see = V(0, 0, 0).lerp(V(0, 1.3, -30), turn).sub(eye).normalize();
  see.lerp(fw, .12 * (1 - turn)); if (q.nod) see.lerp(V(.42, -.85, -.32), q.nod * .85).normalize(); if (q.shake) see.applyAxisAngle(up, q.shake); const hx2 = see.addScaledVector(headY, -see.dot(headY)).normalize();
  Go.paint.uTw.value = G.clamp(q.sh - q.hip, -1.3, 1.3);
  const M = bones(j, new T.Matrix4().makeBasis(hx, pu, hz).setPosition(pel.clone().addScaledVector(pu, .01)), new T.Matrix4().makeBasis(tx, up, tz).setPosition(low), new T.Matrix4().makeBasis(hx2, headY, hx2.clone().cross(headY)).setPosition(neck));
  B.forEach((n, i) => { Go.bones[i].matrix.copy(M[n]); Go.bones[i].matrixWorldNeedsUpdate = true; });
  Go.club.matrix.makeBasis(cx, dir, bk).setPosition(hand); Go.club.matrixWorldNeedsUpdate = true;
};
}
