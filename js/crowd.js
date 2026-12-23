// The gallery at a tournament: people behind ropes by the tee, along the fairway and round the green.
// Each stretch of rope is one draw call, and the graphics card poses everybody, so a few hundred people cost little.
{
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), S = G.scene, C = G.crowd = { on:false, n:0 };
const U = { uTime:S.u.uTime, uSun:S.u.uSun, uDull:S.u.uDull, uSee:{ value:V(0, 0, 0) }, uAct:{ value:V(0, 0, 0) }, uHear:{ value:new T.Vector4(0, 0, 1, 1) }, uLane:{ value:new T.Vector4(0, 0, 0, -1) }, uGive:{ value:0 } };
const L = c => new T.Color(c).convertSRGBToLinear(), group = new T.Group(); let sets = [], mat, shade, rope, posts, spots = [];

// ---- One person, facing +z, 1.75 m tall ----
// aPart: which part moves (0 body, 1 left arm, 2 right arm, 3 head, 4 hat brim) and what it is coloured as (0 shirt, 1 legs, 2 skin, 3 hair or hat, 4 shoes, 5 shins)
const person = fine => {
  const pos = [], part = [], idx = [], N = fine ? 8 : 5, M = fine ? 6 : 4;
  const tube = (rings, n, bone, x0 = 0) => {   // rings: [y, half width, half depth, colour, x, z], closed at both ends
    let last = -1; for (const [y, a, b, c, x = 0, z = 0] of rings) { const at = pos.length / 3; for (let i = 0; i < n; i++) { const t = i / n * 6.2832; pos.push(x0 + x + Math.cos(t) * a, y, z + Math.sin(t) * b); part.push(bone, c); }
      if (last >= 0) for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(last + i, at + i, last + j, last + j, at + i, at + j); } last = at; } };
  for (const s of [-1, 1]) {
    tube(fine ? [[.0, .01, .01, 4, 0, .04], [.01, .052, .135, 4, 0, .045], [.07, .045, .1, 4, 0, .02], [.1, .04, .045, 5], [.48, .058, .062, 5], [.5, .066, .07, 1], [.92, .092, .1, 1]] : [[0, .05, .1, 4, 0, .03], [.09, .045, .05, 5], [.49, .06, .065, 5], [.92, .09, .1, 1]], M, 0, s * .092);
    tube(fine ? [[-.56, .008, .008, 2], [-.52, .03, .036, 2], [-.44, .027, .03, 2], [-.28, .038, .04, 2], [-.24, .046, .048, 0], [-.06, .052, .056, 0], [.05, .03, .035, 0, -s * .035]] : [[-.55, .025, .03, 2], [-.27, .042, .044, 2], [.03, .05, .055, 0]], fine ? 6 : 4, s < 0 ? 1 : 2);
  }
  tube(fine ? [[.86, .12, .09, 1], [.93, .165, .115, 0], [1.08, .152, .108, 0], [1.26, .185, .12, 0], [1.37, .18, .1, 0], [1.44, .085, .07, 0], [1.45, .052, .054, 2], [1.54, .05, .054, 2, 0, .01]] : [[.86, .14, .1, 1], [.94, .16, .11, 0], [1.3, .185, .115, 0], [1.45, .06, .06, 0], [1.52, .05, .05, 2]], N, 0);
  tube(fine ? [[1.5, .02, .025, 2, 0, .035], [1.53, .058, .07, 2, 0, .02], [1.6, .076, .094, 2, 0, .01], [1.665, .08, .1, 2]] : [[1.5, .04, .05, 2, 0, .02], [1.65, .08, .1, 2]], N, 3);
  tube(fine ? [[1.555, .05, .04, 3, 0, -.062], [1.62, .084, .08, 3, 0, -.03], [1.675, .089, .106, 3, 0, -.006], [1.735, .07, .085, 3], [1.765, .012, .015, 3]] : [[1.58, .07, .07, 3, 0, -.04], [1.68, .088, .105, 3], [1.76, .02, .02, 3]], N, 3);
  tube([[1.672, .078, .085, 3, 0, .09], [1.684, .06, .06, 3, 0, .07]], N, 4);
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aPart', new T.Float32BufferAttribute(part, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
// aAt: place and size. aLie: how the ground slopes there, how eager the person is (0..1), and habits (hat, folded arms, shorts as 1, 2, 4)
const GIVE = `
  attribute vec4 aAt,aLie; uniform vec4 uLane; uniform float uGive;
  vec3 stand(){                      // people leave a lane open round the ball and along the shot, and room for the camera
    vec2 p=aAt.xz, d=p-uLane.xy; float along=dot(d,uLane.zw), side=dot(d,vec2(-uLane.w,uLane.z)), w=uGive*(3.2+.07*max(along,0.))*smoothstep(-13.,-8.,along)*smoothstep(60.,44.,along), s=side<0.?-1.:1.;
    if(abs(side)<w*2.) p+=vec2(-uLane.w,uLane.z)*s*(w+abs(side)*.5-abs(side));
    vec2 c=p-cameraPosition.xz; float l=length(c); if(l<5.) p+=c/max(l,.01)*(2.5-l*.5);
    vec2 o=p-aAt.xz; return vec3(p.x,aAt.y+dot(o,aLie.xy),p.y); }`;
const POSE = `
  attribute vec2 aPart; attribute vec3 aShirt,aLegs,aSkin,aHair; uniform float uTime; uniform vec3 uSee,uAct; uniform vec4 uHear; varying vec3 vCol;
  void turn(inout vec2 a,float t){ float c=cos(t),s=sin(t); a=vec2(a.x*c-a.y*s,a.x*s+a.y*c); }
  void pose(inout vec3 p,inout vec3 n,vec3 at){
    float k=aLie.z, has=aLie.w, hat=mod(has,2.), fold=mod(floor(has/2.),2.), shorts=floor(has/4.), id=k*61.7, b=aPart.x, c=aPart.y;
    vCol=c<.5?aShirt:c<1.5?aLegs:c<2.5?aSkin:c<3.5?aHair:c<4.5?mix(vec3(.75),vec3(.05),step(.6,fract(id*3.1))):mix(aLegs,aSkin,shorts);
    vec3 act=smoothstep(k*.62,k*.62+.38,uAct*smoothstep(uHear.z,uHear.z*.45,distance(at.xz,uHear.xy))); float t=uTime, beat=t*(25.+6.*fract(id))+id*9.;
    act.y*=step(.25,fract(id*7.3)); act.x*=1.-act.y; act.z*=step(.45,fract(id*5.7)); act.x*=1.-act.z;
    if(b>.5&&b<2.5){                 // arms: hang or folded, clapping, in the air, or hands on the head
      float s=b<1.5?-1.:1.; vec4 q=mix(vec4(.06+.05*sin(t*.7+id),.22,.07,.0),vec4(.3,1.55,.1,1.02),fold);   // forward, elbow, out, in
      q=mix(q,vec4(.78,1.3,.12,.62+.16*sin(beat)),act.x); q=mix(q,vec4(2.75+.16*sin(t*9.+id),.35+.2*sin(t*9.+id+s),.3,-.1),act.y); q=mix(q,vec4(1.9,2.2,.1,.42),act.z);
      float fore=max(0.,-.28-p.y); if(p.y<-.26){ p.y+=.28; turn(p.yz,-q.y); turn(n.yz,-q.y); p.y-=.28; p.x-=s*q.w*fore; }
      turn(p.yz,-q.x); turn(n.yz,-q.x); turn(p.xy,s*q.z); turn(n.xy,s*q.z); p+=vec3(s*.19,1.36,0.);
    }
    vec3 to=uSee-at; float far=length(to.xz);
    if(b>2.5){ if(b>3.5) p=mix(vec3(0.,1.68,0.),p,hat); p.yz-=vec2(1.5,0.); float up=clamp(atan(to.y-1.6,far),-.25,.75)-.12*act.x; turn(p.yz,up); turn(n.yz,up); p.yz+=vec2(1.5,0.); }
    p.x+=(.012*sin(t*.6+id)+.006*sin(t*1.7+id*2.))*p.y; p.y+=act.y*.11*max(0.,sin(t*8.+id*5.)); p*=aAt.w;
    float yaw=atan(to.x,to.z)+(fract(id*2.3)-.5)*.5; turn(p.zx,yaw); turn(n.zx,yaw); p+=at;
  }`;
const materials = () => {
  mat = new T.MeshLambertMaterial(); mat.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GIVE + POSE).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normal, posed=position; pose(posed,objectNormal,stand());').replace('#include <begin_vertex>', 'vec3 transformed=posed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vCol;'); };
  shade = new T.MeshBasicMaterial({ map:S.soft, color:0, transparent:true, opacity:.34, side:T.DoubleSide, forceSinglePass:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4 }); shade.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GIVE + '\nuniform vec3 uSun; uniform float uDull;').replace('#include <begin_vertex>', `vec3 at=stand(); vec2 away=-normalize(uSun.xz+1e-4); float len=mix(min(1.55*aAt.w*length(uSun.xz)/max(uSun.y,.05),3.6),.15,uDull);
      vec2 o=away*(position.z*(len*.5+.3)+len*.5)+vec2(-away.y,away.x)*position.x*.32; vec3 transformed=vec3(at.x+o.x,at.y+dot(o,aLie.xy)+.035,at.z+o.y);`); };
  const drop = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uLane; uniform float uGive;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 at=transformed.xz;
      #ifdef USE_INSTANCING
        at+=instanceMatrix[3].xz;
      #endif
      at-=uLane.xy; float along=dot(at,uLane.zw), side=abs(dot(at,vec2(-uLane.w,uLane.z))); transformed.y-=.95*uGive*smoothstep(5.,3.4,side)*smoothstep(-13.,-8.,along)*smoothstep(60.,44.,along);`); }; return m; };   // the marshals lower the rope where a shot is to be played
  rope = drop(new T.LineBasicMaterial({ color:L('#e8e2cc') })); posts = drop(new T.MeshLambertMaterial({ color:L('#23402f') }));
};

// ---- Where they stand ----
const plan = (h, r) => {             // stretches of rope: points with the way out from play, and the share of the people there
  const list = [], way = h.line(), len = way.map((p, i) => i ? Math.hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0), all = len.reduce((a, b) => a + b);
  const at = s => { let i = 1; while (i < way.length - 1 && s > len[i]) s -= len[i++]; const f = s / len[i], x = (way[i][0] - way[i - 1][0]) / len[i], z = (way[i][1] - way[i - 1][1]) / len[i]; return [way[i - 1][0] + x * f * len[i], way[i - 1][1] + z * f * len[i], x, z]; };
  { const [, , x, z] = at(1), p = [], put = (a, s, nx, nz) => p.push([x * a - z * s, z * a + x * s, nx, nz]);   // round the tee, open to the front
    for (let a = 34; a > -3; a -= .6) put(a, -8.5 - Math.max(0, a) * .08, z, -x); for (let t = 0; t <= 1; t += .025) { const u = -Math.PI / 2 - t * Math.PI, c = Math.cos(u), s = Math.sin(u); put(-3 + c * 8.5, s * 8.5, x * c - z * s, z * c + x * s); } for (let a = -3; a < 34; a += .6) put(a, 8.5 + Math.max(0, a) * .08, -z, x); list.push({ p, share:.27 }); }
  const walk = (a, b, side, share) => { const p = []; for (let s = a; s < b; s += .6) { const [x, z, dx, dz] = at(s), nx = -dz * side, nz = dx * side; let d = 8; while (d < 45 && (h.fwD(x + nx * d, z + nz * d) < 6.5 || h.greenD(x + nx * d, z + nz * d) < 8)) d += .5; if (d < 45) p.push([x + nx * d, z + nz * d, nx, nz]); } list.push({ p, share }); };
  if (h.par > 3) { const s = r() < .5 ? 1 : -1, a = Math.min(178, all - 130); if (a > 60) { walk(a, a + 62, s, .15); walk(a + 12, a + 48, -s, .08); } if (h.par > 4) walk(all - 135, all - 75, -s, .12); }
  { const [px, pz] = [h.pin.x, h.pin.z], [, , x, z] = at(all - 1), front = Math.atan2(-z, -x), p = [];   // round the green, open to the approach
    for (let t = .85; t < 5.43; t += .02) { const a = front + t, nx = Math.cos(a), nz = Math.sin(a); let d = 6; while (d < 60 && (h.greenD(px + nx * d, pz + nz * d) < 7.5 || h.bunkerD(px + nx * d, pz + nz * d) < 2.5)) d += .4; if (d < 60) p.push([px + nx * d, pz + nz * d, nx, nz]); } list.push({ p, share:.5 }); }
  return list;
};
const SHIRT = ['#e9e7df', '#f3f3f0', '#24395e', '#b23a34', '#3f7f5b', '#d9b54a', '#6fa3cf', '#2b2d33', '#c96f8f', '#8a8f98', '#e08a3c', '#5b4a7a', '#a9c7a0', '#1f6f78'], LEGS = ['#c9b78f', '#2c3442', '#3b3d42', '#e4dfd1', '#54606e', '#7c6a4c', '#26375a', '#8b8f8a'], SKIN = ['#e6b796', '#d9a07c', '#efc6a6', '#b57a55', '#8a5a3c', '#5e3c28'], HAIR = ['#2a1e17', '#5a3d26', '#8a6238', '#c9a468', '#b9b5ad', '#17130f', '#7b3f22'], HAT = ['#f4f2ea', '#1d2b45', '#b5262f', '#2f5e44', '#d8c9a2', '#2a2a2c'];
C.clear = () => { for (const o of [...group.children]) { group.remove(o); if (o.isLineSegments || o.isInstancedMesh) o.geometry.dispose(); } for (const s of sets) for (const g of [s.near, s.far, s.dim]) g.dispose(); sets = []; spots = []; C.on = false; C.n = 0; U.uAct.value.set(0, 0, 0); U.uGive.value = 0; };
C.fill = (h, size) => {              // size: how big a crowd, 0 to 1
  C.clear(); if (!size) return; if (!mat) { materials(); S.sc.add(group); }
  const r = G.rng(h.n * 31 + 7), max = Math.round([110, 240, 380][S.quality] * size), pick = l => L(l[r() * l.length | 0]);
  const dry = (x, z) => { if (h.edge(x, z, 5) || !h.fit(x, z) || h.fwD(x, z) < 3 || h.greenD(x, z) < 5 || h.bunkerD(x, z) < 1 || h.teeD(x, z) < 1.5 || Math.hypot(...h.grad(x, z)) > .4) return false;
    for (const t of h.treesAt(x, z)) if (Math.hypot(t.x - x, t.z - z) < Math.max(.8, t.r * .6)) return false; for (const o of h.houses) if (Math.hypot(o.x - x, o.z - z) < 12) return false; return true; };
  const wire = [], pole = [];
  for (const { p, share } of plan(h, r)) {
    // stations along the rope, evenly spaced whatever the bends
    const line = []; for (const q of p) { const l = line.at(-1), d = l ? Math.hypot(q[0] - l[0], q[1] - l[1]) : 9; if (d < .58) continue; line.push([...q, dry(q[0], q[1]), d < 2.5]); }
    const free = line.map((q, i) => q[4] && (i < 1 || line[i - 1][4]) ), ppl = [], seed = r() * 90;
    line.forEach((q, i) => { if (!q[4]) return; for (let k = 0; k < 4; k++) { const out = .75 + k * .8 + r() * .3, side = (r() - .5) * .4 + (k % 2) * .3, x = q[0] + q[2] * out - q[3] * side, z = q[1] + q[3] * out + q[2] * side; if (dry(x, z)) ppl.push([x, z, r() * (1 + k * .75) - G.noise(i * .16 + seed, 3) * .8]); } });
    ppl.sort((a, b) => a[2] - b[2]); ppl.length = Math.min(ppl.length, Math.round(max * share)); if (ppl.length < 4) continue;
    // the rope: only where somebody stands behind it
    let was = null; line.forEach((q, i) => { const use = free[i] && ppl.some(e => Math.hypot(e[0] - q[0], e[1] - q[1]) < 3.4); if (!use || !q[5]) was = null; if (!use) return; const y = h.hAt(q[0], q[1]); if (was && i - was.i < 6) return; pole.push([q[0], y, q[1]]);
      if (was) for (let k = 0; k < 5; k++) for (const f of [k / 5, (k + 1) / 5]) { const x = G.lerp(was.x, q[0], f), z = G.lerp(was.z, q[1], f); wire.push(x, Math.max(h.hAt(x, z) + .25, G.lerp(was.y, y, f) + .86 - .5 * f * (1 - f)), z); } was = { i, x:q[0], y, z:q[1] }; });
    const n = ppl.length, at = new Float32Array(n * 4), lie = new Float32Array(n * 4), col = [0, 0, 0, 0].map(() => new Float32Array(n * 3)), mid = V(0, 0, 0);
    ppl.forEach(([x, z], i) => { const [a, b] = h.grad(x, z), y = h.hAt(x, z), child = r() < .09, hat = r() < .45, shorts = S.mood && !S.mood.dull && r() < .4; at.set([x, y - .01, z, child ? .62 + r() * .2 : .92 + r() * .13], i * 4); lie.set([a, b, r(), (hat ? 1 : 0) + (r() < .3 ? 2 : 0) + (shorts ? 4 : 0)], i * 4);
      const skin = SKIN[Math.min(SKIN.length - 1, r() ** 1.9 * SKIN.length | 0)]; [pick(SHIRT), pick(LEGS), L(skin), pick(hat ? HAT : HAIR)].forEach((c, k) => c.multiplyScalar([.8, .8, .74, .8][k]).toArray(col[k], i * 3)); mid.x += x / n; mid.y += y / n; mid.z += z / n; spots.push([x, z]); });
    const inst = (g, all) => { g.instanceCount = n; g.setAttribute('aAt', new T.InstancedBufferAttribute(at, 4)); g.setAttribute('aLie', new T.InstancedBufferAttribute(lie, 4)); if (all) ['aShirt', 'aLegs', 'aSkin', 'aHair'].forEach((k, i) => g.setAttribute(k, new T.InstancedBufferAttribute(col[i], 3))); return g; };
    const quad = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); quad.index = pl.index; quad.attributes = { ...pl.attributes };
    const s = { near:inst(person(true), 1), far:inst(person(false), 1), dim:inst(quad), ball:new T.Sphere(mid, 0) }; s.ball.radius = Math.max(...ppl.map(([x, z]) => Math.hypot(x - mid.x, z - mid.z))) + 8;
    s.m = new T.Mesh(s.far, mat); s.d = new T.Mesh(s.dim, shade); s.m.frustumCulled = s.d.frustumCulled = false; group.add(s.m, s.d); sets.push(s);
  }
  if (wire.length) group.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(wire, 3)), rope));
  if (pole.length) { const o = new T.InstancedMesh(new T.CylinderGeometry(.016, .016, .92, 5).translate(0, .46, 0), posts, pole.length), m = new T.Matrix4(); pole.forEach((p, i) => o.setMatrixAt(i, m.makeTranslation(...p))); o.frustumCulled = false; group.add(o); }
  C.n = spots.length; C.on = C.n > 0;
};

// ---- What they do ----
const act = { clap:0, cheer:0, oh:0 }, goal = { clap:0, cheer:0, oh:0 }, fru = new T.Frustum(), m4 = new T.Matrix4(); let first = true;
C.near = (x, z, d = 70) => { let n = 0; for (const p of spots) if (Math.hypot(p[0] - x, p[1] - z) < d) n++; return n; };
C.react = (kind, v, x, z) => {       // 'clap', 'cheer' or 'oh' from those who can see it. Returns how loud it is, 0 to 1
  if (!C.on) return 0; const n = C.near(x, z); if (!n) return 0; U.uHear.value.set(x, z, 110, 1); act.clap = act.cheer = act.oh = 0; goal.clap = kind === 'oh' ? 0 : v; goal.cheer = kind === 'cheer' ? v : 0; goal.oh = kind === 'oh' ? v : 0;
  const loud = Math.min(1, .25 + n / 110) * v; G.audio.play(kind === 'clap' ? 'claps' : kind, loud); return loud; };
const lane = { x:0, z:0, dir:0 };
C.lane = (p, dt) => {                // p: { x, z, dir } of the ball to be played, or null while it is in the air
  if (!C.on) return; const g = U.uGive, far = p && Math.hypot(p.x - lane.x, p.z - lane.z) > 4 || p && Math.cos(p.dir - lane.dir) < .8, want = p && !(far && g.value > .02) ? 1 : 0;
  if (p && g.value <= .02) Object.assign(lane, p); else if (want) { const k = Math.min(1, dt * 4); lane.x += (p.x - lane.x) * k; lane.z += (p.z - lane.z) * k; lane.dir += Math.atan2(Math.sin(p.dir - lane.dir), Math.cos(p.dir - lane.dir)) * k; }
  g.value = G.clamp(g.value + (want ? dt : -dt) * 1.6); U.uLane.value.set(lane.x, lane.z, Math.sin(lane.dir), -Math.cos(lane.dir)); };
C.frame = (dt, cam, ball) => {
  if (!C.on) return; const see = U.uSee.value; if (first || see.distanceTo(ball) > 400) see.copy(ball); first = false; see.lerp(ball, Math.min(1, dt * 5));
  for (const k in act) { if (goal[k] > act[k]) act[k] = Math.min(goal[k], act[k] + dt * 2.6); else { goal[k] = 0; act[k] = Math.max(0, act[k] - dt * (k === 'clap' ? .24 : k === 'cheer' ? .36 : .5)); } } U.uAct.value.set(act.clap, act.cheer, act.oh);
  cam.updateMatrixWorld(); fru.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const s of sets) { const d = cam.position.distanceTo(s.ball.center) - s.ball.radius; s.m.visible = fru.intersectsSphere(s.ball); s.d.visible = s.m.visible && d < 160; s.m.geometry = d < 25 && S.quality ? s.near : s.far; }
};
}
