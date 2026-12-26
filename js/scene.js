// Everything that is drawn in 3D except the golfer: sky, sea, land, trees, flag, ball.
{
const T = THREE, L = h => new T.Color(h).convertSRGBToLinear(), V = (x, y, z) => new T.Vector3(x, y, z);
const S = G.scene = { quality:2, TRACE:6, u:{} };
const U = S.u = { uTime:{ value:0 }, uSun:{ value:V(0, 1, 0) }, uSunC:{ value:L('#fff') }, uZen:{ value:L('#2f6fb5') }, uHor:{ value:L('#bcd6e6') }, uNoise:{ value:null }, uWind:{ value:new T.Vector2(1, .4) }, uMist:{ value:0 }, uDull:{ value:0 }, uCover:{ value:.3 }, uWarm:{ value:0 } };

// Air: every material shares one haze, with mist that lies in the low ground and glows towards the sun.
// The numbers sit in one array that all materials point to: mist, its floor and depth, sun direction, sun colour, clear sky.
const AIR = S.air = new Float32Array(10);
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vAir;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z; vAir=mvPosition.xyz*mat3(viewMatrix);\n#endif';
T.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor; uniform float fogDensity; uniform float uAir[10]; varying float vFogDepth; varying vec3 vAir;
#endif`;
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
{ float l=length(vAir), a=clamp((cameraPosition.y-uAir[1])/uAir[2],-1.,8.), b=clamp((cameraPosition.y+vAir.y-uAir[1])/uAir[2],-1.,8.), q=b-a;
  float low=abs(q)<.01?exp(-a):(exp(-a)-exp(-b))/q, thick=fogDensity*fogDensity*l*l+uAir[0]*.0075*max(l-14.,0.)*low;
  float s=max(dot(vAir/max(l,.01),vec3(uAir[3],uAir[4],uAir[5])),0.);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+vec3(uAir[6],uAir[7],uAir[8])*.22*pow(s,9.)*uAir[9],1.-exp(-thick)); }
#endif`;
for (const s of Object.values(T.ShaderLib)) if (s.uniforms.fogDensity) s.uniforms.uAir = { value:AIR };

const SKY = `
uniform vec3 uSun,uSunC,uZen,uHor; uniform float uTime,uMist,uDull,uCover,uWarm; uniform sampler2D uNoise; uniform vec2 uWind;
vec3 skyBase(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uHor,uZen,1.-pow(1.-y,2.6+5.*uWarm)); float s=max(dot(d,uSun),0.);
  return c+uSunC*(.22*pow(s,9.)+.35*pow(s,90.)+.3*uWarm*pow(s,3.)*exp(-y*7.))*(1.-uDull); }
vec3 skyFull(vec3 d){ vec3 c=skyBase(d); float s=max(dot(d,uSun),0.);
  if(d.y>.012){ vec2 p=d.xz/(d.y+.09)*.11+uTime*.0011*uWind; 
    float n=texture2D(uNoise,p).r*.55+texture2D(uNoise,p*2.7+.3).g*.28+texture2D(uNoise,p*7.1).b*.17;
    float a=smoothstep(.66-uCover*.5,.86-uCover*.42,n)*smoothstep(.012,.16,d.y);
    float n2=texture2D(uNoise,p+uSun.xz*.02).r*.55+texture2D(uNoise,p*2.7+.3+uSun.xz*.03).g*.28+.085;
    vec3 k=mix(uHor*.72,mix(vec3(1.)*.55+uSunC*.6,uHor*1.12,uDull),clamp(.62+(n-n2)*3.,0.,1.));
    c=mix(c,k+uSunC*pow(s,12.)*.35*(1.-uDull),a*.88); }
  c=mix(c,uHor+uSunC*.22*pow(s,9.)*(1.-uDull),uMist*exp(-max(d.y,0.)*5.));
  return c+uSunC*9.*smoothstep(.99965,.9998,s)*(1.-uDull)*(1.-uMist*.6); }`;
const OUT = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';

function noiseTexture(n = 256) {    // four seamless noises in one texture
  const d = new Uint8Array(n * n * 4), r = G.rng(9);
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(n * n); let amp = 1;
    for (let p = [4, 8, 16, 32][ch]; p <= 128; p *= 2, amp *= .55) {
      const g = Float32Array.from({ length:p * p }, () => r());
      for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) {
        const u = x * p / n, v = y * p / n, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), i1 = (i + 1) % p, j1 = (j + 1) % p;
        f[k] += amp * G.lerp(G.lerp(g[j * p + i], g[j * p + i1], s), G.lerp(g[j1 * p + i], g[j1 * p + i1], s), t);
      }
    }
    let lo = 1e9, hi = -1e9; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let k = 0; k < f.length; k++) d[k * 4 + ch] = 255 * (f[k] - lo) / (hi - lo);
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; /* 16 costs a third more per frame and looks the same */ t.needsUpdate = true;
  return t;
}
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };

S.init = el => {
  const r = S.r = new T.WebGLRenderer({ canvas:el, antialias:true, powerPreference:'high-performance' });
  r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const sc = S.sc = new T.Scene(); sc.fog = new T.FogExp2(0xffffff, .00085);
  S.cam = new T.PerspectiveCamera(46, 1, .15, 7000);
  U.uNoise.value = noiseTexture();
  S.sun = new T.DirectionalLight(0xffffff, 3); S.sun.castShadow = true; S.sun.shadow.mapSize.set(1024, 1024); S.sun.shadow.bias = -.0006; S.sun.shadow.normalBias = .02;
  Object.assign(S.sun.shadow.camera, { left:-5, right:5, top:5, bottom:-5, near:1, far:60 });
  S.probe = new T.LightProbe(); sc.add(S.sun, S.sun.target, S.probe);

  S.sky = new T.Mesh(new T.SphereGeometry(6000, 32, 16), new T.ShaderMaterial({ side:T.BackSide, depthWrite:false, uniforms:U,
    vertexShader:'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 vD;${SKY} void main(){ gl_FragColor=vec4(skyFull(normalize(vD)),1.);${OUT}}` }));
  S.sky.renderOrder = 5;   /* last, so nothing is painted behind trees and land */ S.sky.frustumCulled = false; sc.add(S.sky);
  makeSea(); makeTrees(); makeTufts(); makeProps(); makeBirds();
};

// ---- Sea: mirrored scene + sky + sun glitter + shallows ----
function makeSea() {
  S.rt = new T.WebGLRenderTarget(512, 512, { type:T.HalfFloatType }); S.vcam = new T.PerspectiveCamera(); S.texM = new T.Matrix4();
  const un = S.seaU = { ...U, uRef:{ value:S.rt.texture }, uTexM:{ value:S.texM }, uDepth:{ value:null }, uOrg:{ value:new T.Vector2() }, uSize:{ value:new T.Vector2(1, 1) }, uMirror:{ value:1 }, uPlane:{ value:0 } };
  const m = new T.ShaderMaterial({ uniforms:un, transparent:true,
    vertexShader:'uniform mat4 uTexM; varying vec4 vR; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uTexM*w; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec4 vR; varying vec3 vW; uniform sampler2D uRef,uDepth; uniform vec2 uOrg,uSize; uniform float uMirror,uPlane;${SKY}
    vec2 wv(vec2 p,float s,vec2 v){ float e=.004; vec2 q=p*s+v*uTime; float a=texture2D(uNoise,q).g; return vec2(texture2D(uNoise,q+vec2(e,0)).g-a,texture2D(uNoise,q+vec2(0,e)).g-a); }
    void main(){
      vec3 e=cameraPosition-vW; float dist=length(e); e/=dist;
      vec2 g=wv(vW.xz,.021,uWind*.006)*1.6+wv(vW.xz,.083,uWind.yx*vec2(.013,-.011))*1.5+wv(vW.xz,.31,uWind*.035)*1.1*exp(-dist*.012);
      float calm=.3/(1.+dist*.0035); vec3 n=normalize(vec3(-g.x*2.3*calm,1.,-g.y*2.3*calm));
      vec2 uv=(vW.xz-uOrg)/uSize; float in01=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
      float dep=mix(4.,max(0.,4.-8.*texture2D(uDepth,uv).g),in01);
      float f=.02+.98*pow(1.-max(dot(e,n),0.),5.); f=min(f,.82);
      vec3 rd=reflect(-e,n); rd.y=abs(rd.y)+.01; vec3 ref=skyBase(rd);
      if(uMirror>.5&&abs(vW.y-uPlane)<.02){ vec4 c=vR; c.xy+=n.xz*c.w*.09; ref=mix(ref,texture2DProj(uRef,c).rgb,.92); }
      vec3 deep=vec3(.018,.03,.022), shal=vec3(.06,.07,.035), body=mix(shal,deep,smoothstep(.1,3.2,dep))*(.35+.65*max(uSun.y,0.))*uSunC;
      vec3 c=mix(body,ref,f);
      vec3 hv=normalize(e+uSun); float gl=pow(max(dot(normalize(n+vec3(g.x,0.,g.y)*2.),hv),0.),420.); c+=uSunC*gl*3.;
      float foam=smoothstep(.62,.8,texture2D(uNoise,vW.xz*.14+uTime*.012).b+.22*sin(uTime*.9+dep*9.)*.5)*smoothstep(.5,.05,dep);
      c=mix(uHor,c,exp(-dist*dist*.00000035-dist*.006*uMist));
      gl_FragColor=vec4(c,mix(.3,1.,smoothstep(0.,1.1,dep+foam)));${OUT}}` });
  S.wet = m; S.water = new T.Group(); S.wild = new T.Group(); S.sc.add(S.water, S.wild);
}
const U0 = () => S.seaU.uPlane.value, plane = new T.Plane(), q4 = new T.Vector4(), cl = new T.Vector4(), tmp = V(), look = V();
function mirror() {
  const c = S.cam, v = S.vcam; c.updateMatrixWorld();
  v.position.set(c.position.x, 2 * U0() - c.position.y, c.position.z);
  c.getWorldDirection(look); look.y *= -1; tmp.set(0, 1, 0).applyQuaternion(c.quaternion); tmp.y *= -1; v.up.copy(tmp).negate(); v.lookAt(look.add(v.position));
  v.up.copy(tmp).negate(); v.updateMatrixWorld(); v.projectionMatrix.copy(c.projectionMatrix);
  S.texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  plane.set(tmp.set(0, 1, 0), -U0()).applyMatrix4(v.matrixWorldInverse); cl.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  const p = v.projectionMatrix.elements;
  q4.set((Math.sign(cl.x) + p[8]) / p[0], (Math.sign(cl.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); cl.multiplyScalar(2 / cl.dot(q4));
  p[2] = cl.x; p[6] = cl.y; p[10] = cl.z + 1; p[14] = cl.w;
  const r = S.r, tm = r.toneMapping, sh = r.shadowMap.autoUpdate; r.toneMapping = T.NoToneMapping; r.shadowMap.autoUpdate = false;
  S.water.visible = false; S.tufts.visible = false; S.fx.visible = false;
  r.setRenderTarget(S.rt); r.clear(); r.render(S.sc, v); r.setRenderTarget(null);
  S.water.visible = S.tufts.visible = S.fx.visible = true; r.toneMapping = tm; r.shadowMap.autoUpdate = sh;
}

// ---- Land ----
// shadows of the clouds, drifting with the wind
const CLOUD = `float cloudy(vec2 p){ vec2 q=p*.00125-uWind*uTime*.0016; float n=texture2D(uNoise,q).r*.62+texture2D(uNoise,q*3.1+.4).g*.38; return smoothstep(.62-uCover*.3,.78-uCover*.3,n)*(1.-uDull)*min(1.,uCover*2.5); }`;
function landMaterial() {
  const m = new T.MeshLambertMaterial(), u = S.landU = { ...U, uMask:{ value:null }, uDepth:{ value:null }, uMow:{ value:null }, uOrg:S.seaU.uOrg, uSize:S.seaU.uSize, uCut:{ value:new T.Vector2(1, 0) }, uGrid:{ value:0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D uMask,uDepth,uMow,uNoise; uniform vec2 uOrg,uSize,uCut,uWind; uniform float uGrid,uTime,uDull,uCover; float gRough,gSand;
      ${CLOUD}
      vec3 rgb(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }`)
    .replace('#include <map_fragment>', `
      vec2 uv=(vW.xz-uOrg)/uSize; vec4 d=(texture2D(uMask,uv)-.5)*16.; float dist=length(cameraPosition-vW);
      vec4 a=texture2D(uNoise,vW.xz*.0117),b=clamp((texture2D(uNoise,vW.xz*.093)+texture2D(uNoise,mat2(.8,.6,-.6,.8)*vW.xz*.0571+.37)-1.)*.72+.5,0.,1.),c=texture2D(uNoise,vW.xz*.71+b.xy*.2),e=texture2D(uNoise,vW.xz*1.25);
      float tuft=texture2D(uNoise,mat2(.6,.8,-.8,.6)*vW.xz*.31).a-.5, blade=(e.a-.5)*exp(-dist*.02);   // grass by the tuft, about 10 cm, and by the blade, 2 to 3 cm. Further off they blend into one colour by themselves
      float fine=.5+blade, mid=mix(.5,c.b,exp(-dist*.014));
      float w=clamp(fwidth(d.x),.03,1.5), wob=tuft*.9+blade*.5, leaf=1.+tuft*1.1+blade*1.3;
      vec3 rough=mix(rgb(62.,88.,38.),rgb(96.,108.,52.),a.g*.75+b.r*.35-.1)*(.87+.3*(mid-.5)+.15)*leaf;
      vec3 deepc=mix(rgb(74.,88.,42.),rgb(128.,122.,72.),b.g*.8+a.b*.3-.15)*(.77+.45*(mid-.5)+.225)*(1.+tuft*1.5+blade*1.5);
      vec3 col=mix(rough,deepc,smoothstep(6.6,8.,d.x+(b.b-.5)*3.+tuft*2.4)*smoothstep(6.4,8.,d.y+(b.r-.5)*3.+tuft*2.4));
      float gust=texture2D(uNoise,vW.xz*.013-uWind*uTime*.022).g-.5; col*=1.+gust*.55*min(1.,length(uWind))*exp(-dist*.004);   // wind running through the long grass
      gRough=1.; gSand=0.;
      vec3 semi=mix(rgb(72.,106.,44.),rgb(88.,118.,50.),b.g)*(.9+.2*mid)*(1.+tuft*.6+blade*.8);
      col*=1.-.22*smoothstep(1.1,0.,d.x-2.6)*exp(-dist*.012);   // the longer grass shades its own edge
      float ws=w+.10, k=smoothstep(ws,-ws,d.x-2.6+wob); col=mix(col,semi,k); gRough=mix(gRough,.45,k);
      // mown fairway: light and dark stripes along the hole, where the mower went up and came back
      float mow=(texture2D(uMow,uv).r-.5)*2.+(tuft*.5+blade*.5)*.35, mf=fwidth(mow)*.7+.10, band=mix(.5,smoothstep(-mf,mf,mow),exp(-dist*.0016));
      vec3 cutA=rgb(76.,118.,48.), cutB=rgb(98.,138.,58.), grain=vec3((.95+.1*(mid-.5))*(.93+.14*b.g)*(1.+tuft*.32+blade*.62));
      vec3 fair=mix(cutA,cutB,band*.72+a.r*.28)*grain, plain=mix(cutA,cutB,.36+a.r*.28)*grain;
      k=smoothstep(w,-w,d.x); col=mix(col,fair,k); gRough=mix(gRough,.16,k);
      k=smoothstep(.1,-.1,d.a); col=mix(col,plain,k); gRough=mix(gRough,.16,k);   // tees and fringe: one even cut
      vec2 cut=vec2(dot(vW.xz,uCut),dot(vW.xz,vec2(-uCut.y,uCut.x))), fw=fwidth(cut)*.18+.04;
      k=smoothstep(w,-w,d.y-2.); col=mix(col,plain*.96,k); gRough=mix(gRough,.16,k);
      float gs=mix(.5,smoothstep(-fw.x*2.,fw.x*2.,sin(cut.x*2.2)),exp(-dist*.006));
      vec3 grn=mix(rgb(88.,136.,62.),rgb(102.,150.,70.),gs*.7+a.g*.3)*(.955+.05*mid)*(1.+blade*.3);
      k=smoothstep(w,-w,d.y); col=mix(col,grn,k); gRough=mix(gRough,.03,k);
      float gw=1.-k;
      vec3 sand=mix(rgb(196.,176.,132.),rgb(214.,197.,155.),b.r*.6+fine*.4)*(.95+.08*mid);
      float lip=smoothstep(.55,.1,d.b)*gw; col=mix(col,rgb(70.,84.,36.),lip*.75);
      k=smoothstep(w,-w,d.b-.05)*gw; col=mix(col,sand,k); gRough=mix(gRough,.12,k); gSand=k;
      vec4 q=texture2D(uDepth,uv);
      { float open_=step(2.2,d.x)*step(1.6,d.y)*step(0.,d.b)*step(0.,d.a);
        vec3 lit=mix(rgb(96.,78.,50.),rgb(140.,112.,70.),c.r)*(.7+.5*fine); col=mix(col,lit,smoothstep(.72,.42,q.r)*.75*open_);
        float pd=q.a*8.-3.+(c.g-.5)*.5; col=mix(col,mix(rgb(150.,138.,116.),rgb(182.,170.,146.),c.b)*(.8+.35*fine),smoothstep(.15,-.15,pd)*step(0.,d.y)*step(0.,d.x));
        float dd=q.b*8.-3.; col=mix(col,rgb(66.,72.,38.)*(.7+.5*fine),smoothstep(1.1,.5,dd)); col=mix(col,mix(rgb(38.,48.,44.),rgb(120.,146.,160.)*.5,.4+.3*b.r),smoothstep(.12,-.05,dd));
        float mud=smoothstep(.62,.5,q.g); col=mix(col,rgb(88.,78.,54.)*(.7+.4*fine),mud*.8); }
      col*=mix(mix(vec3(.4,.47,.58),vec3(.78),uDull),vec3(1.),q.r)*mix(vec3(1.),vec3(.5,.57,.68),cloudy(vW.xz));
      if(uGrid>.01&&d.y<1.){ vec2 g=abs(fract(vW.xz)-.5); vec2 gf=fwidth(vW.xz)*.8+.006; float l=max(smoothstep(.5-gf.x,.5,g.x),smoothstep(.5-gf.y,.5,g.y)); col=mix(col,vec3(.9),l*uGrid*.45*exp(-dist*.02)); }
      diffuseColor.rgb=col;`)
    .replace('#include <normal_fragment_maps>', `
      { float amp=exp(-dist*.035); vec2 o=vec2(.012,0.); float n0=texture2D(uNoise,vW.xz*.71).b; vec2 gd=vec2(texture2D(uNoise,vW.xz*.71+o).b-n0,texture2D(uNoise,vW.xz*.71+o.yx).b-n0);
        float f0=e.a; vec2 gf=vec2(texture2D(uNoise,vW.xz*1.25+o).a-f0,texture2D(uNoise,vW.xz*1.25+o.yx).a-f0);
        vec2 rake=vec2(0.,cos(vW.z*42.+b.r*14.))*.14*gSand*exp(-dist*.09);
        vec2 t=(gd*2.2+gf*1.3)*(gRough+gSand*.5)*amp+rake; normal=normalize(normal-(viewMatrix*vec4(t.x,0.,t.y,0.)).xyz); }`);
  };
  return m;
}
// Mowing: stripes keep an even distance to the line of the hole, so they bend with it.
const STRIPE = 5.5, stretch = l => { const q = l.map(p => [p[0], p[1]]), out = (a, b) => { const e = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + (a[0] - b[0]) / e * 60, a[1] + (a[1] - b[1]) / e * 60]; }; q[0] = out(q[0], q[1]); q.push(out(q.at(-1), q.at(-2))); return q; };
const cutD = (cuts, x, z) => { let d = 1e9; for (const l of cuts) for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = G.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); d = Math.min(d, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2); } return Math.sqrt(d); };
// The light of the hole. sky: 0 follows the round from morning to evening, 1 mist, 2 clear, 3 evening, 4 grey.
const tr = G.tr; S.SKIES = [[tr('Auto'), tr('Follows the round: morning sun on the 1st, evening sun on the 18th.')], [tr('Mist'), tr('Early morning, with mist in the low ground.')], [tr('Clear'), tr('Midday sun and a few clouds.')], [tr('Evening'), tr('Low golden sun and long shadows.')], [tr('Grey'), tr('Overcast, with soft light.')]];
// Light from the sky itself, for everything the sun does not reach: blue from above, pale from the horizon, brighter round the sun, and green back up from the grass.
// It is what a photographed sky (HDRI) would give, but worked out from the sky that is drawn, so it follows the hour and the weather.
const DIRS = Array.from({ length:240 }, (_, i) => { const y = 1 - (i + .5) / 120, r = Math.sqrt(1 - y * y), a = i * 2.39996; return V(Math.cos(a) * r, y, Math.sin(a) * r); });
const skyLight = (mix, el, dull, mist) => {
  const zen = U.uZen.value, hor = U.uHor.value, sun = U.uSunC.value, sh = S.probe.sh.coefficients, basis = new Array(9).fill(0), c = new T.Color(), white = mix('#eef3fa', '#f6e6da', '#e4e8ec', '#ecebe6'), cloud = .16 + .3 * U.uCover.value + .3 * dull;
  const lit = L('#5d7436').multiply(c.copy(sun).multiplyScalar(.75 * Math.sin(el) * (1 - .8 * dull)).add(hor)), top = new T.Color(); let sum = 0;
  for (const k of sh) k.set(0, 0, 0);
  for (const d of DIRS) {
    if (d.y > 0) { c.copy(hor).lerp(zen, 1 - (1 - d.y) ** (2.6 + 5 * U.uWarm.value)).lerp(white, cloud); const s = Math.max(0, d.dot(U.uSun.value)); c.r += sun.r * .5 * s ** 6 * (1 - dull); c.g += sun.g * .5 * s ** 6 * (1 - dull); c.b += sun.b * .5 * s ** 6 * (1 - dull); top.r += c.r * d.y; top.g += c.g * d.y; top.b += c.b * d.y; } else c.copy(lit);
    T.SphericalHarmonics3.getBasisAt(d, basis); for (let k = 0; k < 9; k++) { sh[k].x += c.r * basis[k]; sh[k].y += c.g * basis[k]; sh[k].z += c.b * basis[k]; }
  }
  const want = .8 + .55 * dull + .2 * mist + .2 * G.smooth(.5, .2, el), have = (top.r * .21 + top.g * .72 + top.b * .07) / 60; S.probe.intensity = 1; for (const k of sh) k.multiplyScalar(4 * Math.PI / DIRS.length * want / have);
};
const light = (h, t, sky, seed) => {
  const r = G.rng(seed * 31 + 5)(); let el, mist = 0, dull = 0, cover = .2 + r * .5, warm;
  if (sky) t = [0, .02, .42, 1, .5][sky];
  el = G.lerp(.3, .85, Math.sin(Math.min(1, t * 1.02 + .02) * Math.PI)) - (t > .8 ? (t - .8) * .4 : 0);
  if (sky === 1) { mist = 1; el = .3; cover = .1; } else if (sky === 2) cover = .28; else if (sky === 3) { el = .23; cover = .34; mist = .1; } else if (sky === 4) { dull = 1; cover = 1; mist = .16; } else { mist = .14 * G.smooth(.2, 0, t) + .12 * G.smooth(.85, 1, t); if (t < .3) { el += .08 * G.smooth(.3, 0, t); cover = Math.min(cover, .4); } }   // the first holes: low morning sun and a clear sky, with a little mist far away
  warm = G.clamp(1.25 - (el - .2) * 2.4) * (sky ? t < .5 ? .5 : 1 : t < .5 ? .14 : 1) * (1 - dull);
  const az = 1.9 + t * 2.3 - h.north, mix = (a, b, c, m) => L(a).lerp(L(b), warm).lerp(L(c), dull).lerp(L(m), mist * .7);
  S.mood = { t, mist, dull, cover, warm, sky }; U.uMist.value = mist; U.uDull.value = dull; U.uCover.value = cover; U.uWarm.value = t > .5 ? warm : 0;
  U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  U.uSunC.value.copy(mix('#fff3dd', '#ffb56a', '#dfe3e6', '#ffe0b0')); U.uZen.value.copy(mix('#2a6cbd', '#3f74c0', '#8b98a4', '#6f9fd0')); U.uHor.value.copy(mix('#a6cdea', '#f6cfa2', '#b9c2c8', '#e9e4d8'));
  S.sun.color.copy(U.uSunC.value); S.sun.intensity = 2.5 * (1 + 1.1 * G.smooth(.5, .2, el)) * (1 - .82 * dull) * (1 - .25 * mist);   // a low sun still lights the grass
  skyLight(mix, el, dull, mist);
  S.sc.fog.color.copy(U.uHor.value); S.sc.fog.density = .00085 + .0005 * dull + .0004 * mist;
  // mist fills the low ground: its floor is the lowest tenth of the land, or the sea
  const lo = Float32Array.from(h.H).sort()[h.H.length * .1 | 0], u = U.uSun.value, c = U.uSunC.value; AIR.set([mist, lo, 7, u.x, u.y, u.z, c.r, c.g, c.b, 1 - dull]);
};
S.load = (...a) => G.finish(S.loading(...a));
S.loading = function* (hole, t, sky = 0, seed = 3) {             // build the drawn land for one hole; t 0..1 is the time of day
  const sc = S.sc, h = hole; S.hole = h; S.plant = null; for (const o of S.scars) sc.remove(o); S.scars = [];
  light(h, t, sky, seed); yield;
  if (S.land) { sc.remove(S.land); S.land.geometry.dispose(); S.landU.uMask.value.dispose(); S.landU.uDepth.value.dispose(); S.landU.uMow.value.dispose(); }
  const n = h.H.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = new Uint32Array((h.nx - 1) * (h.nz - 1) * 6); let o = 0;
  for (let j = 0, k = 0; j < h.nz; j++) for (let i = 0; i < h.nx; i++, k++) {
    pos.set([h.x0 + i * h.cell, h.H[k], h.z0 + j * h.cell], k * 3); const l = Math.hypot(h.gx[k], 1, h.gz[k]); nor.set([-h.gx[k] / l, 1 / l, -h.gz[k] / l], k * 3);
    if (i < h.nx - 1 && j < h.nz - 1) { idx.set([k, k + h.nx, k + 1, k + 1, k + h.nx, k + h.nx + 1], o); o += 6; }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(new T.BufferAttribute(idx.slice(0, o), 1));
  // Surface map: distances to fairway, green, bunker, tee.
  const w = Math.ceil(h.w / .6), d = Math.ceil(h.d / .6), m = new Uint8Array(w * d * 4), mw = new Uint8Array(w * d * 4).fill(128), cuts = h.cuts().map(stretch), enc = v => G.clamp(v / 16 + .5) * 255;
  for (let j = 0, k = 0; j < d; j++) for (let i = 0; i < w; i++, k += 4) {
    if (!i) yield .15 * j / d; const x = h.x0 + (i + .5) / w * h.w, z = h.z0 + (j + .5) / d * h.d;
    if (h.over(x, z) < -.6) { m[k] = m[k + 1] = m[k + 2] = m[k + 3] = 255; continue; }
    m[k] = enc(h.fwD(x, z)); m[k + 1] = enc(h.greenD(x, z)); m[k + 2] = enc(h.bunkerD(x, z)); m[k + 3] = enc(h.teeD(x, z));
    if (m[k] < 146) mw[k] = 127.5 + 127 * Math.cos(cutD(cuts, x, z) * Math.PI / STRIPE);
  }
  const mask = new T.DataTexture(m, w, d); mask.magFilter = T.LinearFilter; mask.minFilter = T.LinearFilter; mask.needsUpdate = true; S.mask = { m, w, d }; const mow = new T.DataTexture(mw, w, d); mow.magFilter = mow.minFilter = T.LinearFilter; mow.needsUpdate = true;
  // Tree shade, painted once, plus depth for the sea.
  const s2 = 2, cw = Math.ceil(h.w * s2), ch = Math.ceil(h.d * s2), su = U.uSun.value, rr = G.rng(4);
  const c = canvas(cw, ch, () => {}).getContext('2d'); let trees = 0;
    c.fillStyle = '#fff'; c.fillRect(0, 0, cw, ch);
    const busy = h.trees.length > 500; for (const t of h.trees) { if (++trees % 8 === 0) yield .15 + .15 * trees / h.trees.length; for (let i = 0; i < (busy ? (t.play < 45 ? 14 : 6) : t.pine ? 26 : 34); i++) {
      const u = t.pine ? .2 + rr() * .78 : .35 + rr() * .6, q = t.r * (t.pine ? 1.05 - u : 1) * Math.sqrt(rr()) * .9, a = rr() * 6.28, y = u * t.h, k = y / su.y;
      const x = (t.x + Math.cos(a) * q - su.x * k - h.x0) * s2, z = (t.z + Math.sin(a) * q - su.z * k - h.z0) * s2, r = (.5 + rr() * .7) * s2 * t.r * (busy ? .8 : .42);
      const gr = c.createRadialGradient(x, z, 0, x, z, r); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(.6, 'rgba(0,0,0,.24)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, z - r, r * 2, r * 2);
    } }
    for (const t of h.trees) if (t.play < 60) { const x = (t.x - h.x0) * s2, z = (t.z - h.z0) * s2, r = (.7 + t.r * .32) * s2, gr = c.createRadialGradient(x, z, 0, x, z, r); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(x - r, z - r, r * 2, r * 2); }   // little sky reaches the foot of a tree
  yield; const px = c.getImageData(0, 0, cw, ch).data; yield;
  const dp = new Uint8Array(cw * ch * 4);
  for (let j = 0, k = 0; j < ch; j++) for (let i = 0; i < cw; i++, k += 4) { if (!i) yield .3 + .2 * j / ch; dp[k] = px[k]; const X = h.x0 + (i + .5) / s2, Z = h.z0 + (j + .5) / s2; dp[k + 1] = G.clamp((h.over(X, Z) + 4) / 8) * 255; dp[k + 2] = G.clamp((h.ditchD(X, Z) + 3) / 8) * 255; dp[k + 3] = G.clamp((h.pathD(X, Z) + 3) / 8) * 255; }
  const depth = new T.DataTexture(dp, cw, ch); depth.magFilter = depth.minFilter = T.LinearFilter; depth.needsUpdate = true;
  yield; S.landM = S.landM || landMaterial(); S.landU.uMask.value = mask; S.landU.uMow.value = mow; S.landU.uDepth.value = S.seaU.uDepth.value = depth; S.landU.uOrg.value.set(h.x0, h.z0); S.landU.uSize.value.set(h.w, h.d);
  const cut = .5 + h.n * .9; S.landU.uCut.value.set(Math.cos(cut), Math.sin(cut));
  S.land = new T.Mesh(g, S.landM); S.land.receiveShadow = true; sc.add(S.land); S.seaU.uPlane.value = 0; yield; dress(h);
  yield; placeTrees(h); placePin(h); placeBirds(h); G.crowd.fill(h, h.crowd || 0);
  // Get every shader ready now, not at the first shot. One at a time, as each can take a while on some graphics cards.
  const todo = [], seen = new Set(); sc.traverse(o => { if (o.material && !seen.has(o.material)) { seen.add(o.material); todo.push(o); } }); let one; sc.traverse = f => f(one);
  try { let k = 0; for (one of todo) { yield .5 + .5 * k++ / todo.length; S.r.compile(sc, S.cam); } } finally { delete sc.traverse; }
};

// ---- Birds: swallows and a few crows ----
const BIRDS = 22;
function makeBirds() {
  const pos = [], col = [], tri = (c, ...v) => { pos.push(...v); for (let i = 0; i < 3; i++) col.push(...c); }, w = [1, 1, 1], tip = [.25, .25, .27];
  for (const s of [-1, 1]) { // x is across the wings, z is forward
    tri(w, 0, .03, .13, s * .3, .05, .16, 0, .03, -.08); tri(w, s * .3, .05, .16, s * .28, .05, -.03, 0, .03, -.08); tri(tip, s * .3, .05, .16, s * .68, .02, -.04, s * .28, .05, -.03);
    tri(w, 0, .06, .1, s * .055, 0, .05, 0, .02, .3); tri(w, 0, .06, .1, 0, .03, -.3, s * .055, 0, .05); tri([.8, .8, .8], s * .055, 0, .05, 0, -.05, .03, 0, .02, .3); tri([.8, .8, .8], s * .055, 0, .05, 0, .03, -.3, 0, -.05, .03); tri(w, 0, .03, -.2, s * .07, .03, -.36, 0, .03, -.32);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  g.setAttribute('aFlap', S.flap = new T.InstancedBufferAttribute(new Float32Array(BIRDS), 1));
  const m = new T.MeshLambertMaterial({ vertexColors:true, side:T.DoubleSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFlap;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float a=abs(transformed.x); transformed.y+=a*aFlap*(.6+a*.7); transformed.x*=1.-.25*aFlap*aFlap; }'); };
  S.birds = new T.InstancedMesh(g, m, BIRDS); S.birds.frustumCulled = false; S.birds.setColorAt(0, new T.Color(1, 1, 1)); S.sc.add(S.birds);
}
function placeBirds(h) {
  const r = G.rng(h.n * 17 + 3), way = h.way; S.flock = [];
  const n = S.mood.dull ? 9 : S.mood.mist > .6 ? 11 : BIRDS;
  for (let i = 0; i < n; i++) {
    const swallow = i < n * .7, a = way[r() * way.length | 0], g = swallow ? i / 6 | 0 : i, q = G.rng(h.n * 91 + g * 7 + 1);   // swallows hunt in small groups
    const cx = a[0] + (r() - .5) * 120, cz = a[1] + (r() - .5) * 120, b = way[g % way.length];
    S.flock.push(swallow ? { x:b[0] + (q() - .5) * 70, z:b[1] + (q() - .5) * 70, R:14 + r() * 22, y:4 + r() * 9, v:9 + r() * 4, s:.42, f:15, p:r() * 6.28, d:q() < .5 ? -1 : 1, w:1 } : { x:cx, z:cz, R:28 + r() * 50, y:20 + r() * 24, v:7, s:1.25, f:9, p:r() * 6.28, d:r() < .5 ? -1 : 1, w:0 });
    S.birds.setColorAt(i, new T.Color(...(swallow ? [.05, .06, .11] : [.035, .035, .04])));
  }
  for (const b of S.flock) b.g = h.hAt(b.x, b.z);
  S.birds.count = n; S.birds.instanceColor.needsUpdate = true;
}
const bq = new T.Quaternion(), be = new T.Euler(0, 0, 0, 'YXZ'), bs = V(), bp = V();
function flyBirds(t) {
  S.flock.forEach((b, i) => {
    const a = b.p + b.d * t * b.v / b.R, k = b.w ? .45 * Math.sin(a * 2 + b.p) : .15 * Math.sin(a * 3), R = b.R * (1 + k), glide = G.smooth(-.1, .5, Math.sin(t * (b.w ? 1.3 : .5) + b.p * 5));
    const dk = b.w ? .9 * Math.cos(a * 2 + b.p) : .45 * Math.cos(a * 3), dx = b.d * (-Math.sin(a) * (1 + k) + Math.cos(a) * dk), dz = b.d * (Math.cos(a) * (1 + k) + Math.sin(a) * dk);
    bp.set(b.x + Math.cos(a) * R, b.g + b.y + Math.sin(t * (b.w ? .9 : .3) + b.p * 3) * (b.w ? 2.2 : 3), b.z + Math.sin(a) * R);
    be.set(0, Math.atan2(dx, dz), b.d * (b.w ? .55 : .3)); m4.compose(bp, bq.setFromEuler(be), bs.setScalar(b.s)); S.birds.setMatrixAt(i, m4);
    S.flap.array[i] = G.lerp(Math.sin(t * b.f + b.p * 9) * .75, .16, glide);
  }); S.birds.instanceMatrix.needsUpdate = S.flap.needsUpdate = true;
}

// ---- Trees: a trunk and a few hundred leaf cards ----
const flatNormals = f => f.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
function sway(mat, amt) {
  mat.onBeforeCompile = s => {
    for (const k of ['uTime', 'uWind', 'uNoise', 'uDull', 'uCover']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime,uDull,uCover; uniform vec2 uWind; uniform sampler2D uNoise;\n' + CLOUD).replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec3 o=instanceMatrix[3].xyz; float f=sin(uTime*1.7+o.x*.6+o.z*.4+position.y*.8)+.5*sin(uTime*4.1+position.x*3.+o.x); float gust=.45+1.1*smoothstep(-.3,1.,sin(uTime*.55-dot(o.xz,uWind)*.05)+.5*sin(uTime*.23+o.x*.02)); transformed.xz+=uWind*(f*.8+.7)*gust*${amt};
        vColor.rgb*=mix(vec3(1.),vec3(.52,.58,.68),cloudy(o.xz)); }
      #endif`);
    s.fragmentShader = flatNormals(s.fragmentShader);
  };
  return mat;
}
function merge(list) {
  const g = new T.BufferGeometry(), idx = []; let o = 0; const out = { position:[], normal:[], uv:[], color:[] };
  for (const p of list) { for (const k in out) for (const v of p.attributes[k].array) out[k].push(v); for (const i of p.index.array) idx.push(i + o); o += p.attributes.position.count; }
  for (const k in out) g.setAttribute(k, new T.Float32BufferAttribute(out[k], k === 'uv' ? 2 : 3)); g.setIndex(idx); return g;
}
const paint = (g, f) => { const n = g.attributes.position.count, c = []; for (let i = 0; i < n; i++) c.push(...f(i)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
function makeTrees() {
  const leafTex = pine => {
    const r = G.rng(pine ? 2 : 1), t = new T.CanvasTexture(canvas(256, 256, c => {
      for (let i = 0; i < (pine ? 70 : 230); i++) {
        const a = r() * 6.28, q = Math.sqrt(r()) * (pine ? 74 : 104), x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q, l = 26 + r() * 30;
        c.save(); c.translate(x, y); 
        if (pine) { c.lineWidth = 2.6; for (let k = 0; k < 13; k++) { const b = a + (k - 6) * .2 + r() * .1, m = 26 + r() * 22; c.strokeStyle = `hsl(${88 + r() * 26} ${30 + r() * 14}% ${l * .72}%)`; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(b) * m, Math.sin(b) * m); c.stroke(); } }
        else { c.rotate(r() * 6.28); c.fillStyle = `hsl(${74 + r() * 26} ${38 + r() * 18}% ${l * .8}%)`; c.beginPath(); c.ellipse(0, 0, 13 + r() * 7, 6 + r() * 3, 0, 0, 7); c.fill(); }
        c.restore();
      }
    })); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  };
  const up = V(0, 1, 0);
  const build = (pine, seed, lite) => {   // a tree 10 m tall
    const r = G.rng(seed), cards = [], wood = [];
    const limb = (a, b, r0, r1) => {
      const g = new T.CylinderGeometry(r1, r0, a.distanceTo(b), lite ? [7, 5, 3][lite] : 7, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())); const m = a.clone().add(b).multiplyScalar(.5); g.translate(m.x, m.y, m.z);
      const c = L(pine ? '#6e5140' : '#6a5a48'); wood.push(paint(g, () => [c.r, c.g, c.b]));
    };
    const card = (p, size, cen, ao) => {
      const g = new T.PlaneGeometry(size, size); g.rotateX((r() - .5) * 2.4); g.rotateY(r() * 6.28); g.rotateZ((r() - .5) * 1.2); g.translate(p.x, p.y, p.z);
      const P = g.attributes.position, N = g.attributes.normal, v = V();
      for (let i = 0; i < 4; i++) { v.fromBufferAttribute(P, i).sub(cen).normalize(); v.y += .25; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); }
      cards.push(paint(g, () => [ao, ao, ao]));
    };
    if (pine) {
      limb(V(0, 0, 0), V(.1, 9.4, 0), .26, .05);
      const N = lite ? [230, 40, 13][lite] : 230, big = lite ? [1, 1.9, 2.9][lite] : 1; for (let i = 0; i < N; i++) { const u = .16 + .83 * (i / N), tier = .72 + .28 * Math.sin(u * 46), R = (1.06 - u) * 2.75 * tier, a = i * 2.4 + r(), q = R * Math.sqrt(.18 + .82 * r()); card(V(Math.cos(a) * q, u * 10 - q * .3, Math.sin(a) * q), (1.05 + (1 - u) * .9) * big, V(0, u * 10 - 1.2, 0), .36 + .64 * (q / R) * (.75 + .25 * u)); }
    } else {
      limb(V(0, 0, 0), V(.15, 3.6, 0), .34, .24); const lobes = [[0, 7, 0, 2.6]];
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + r() * .7, p = V(Math.cos(a) * 2.2, 5 + r() * 1.9, Math.sin(a) * 2.2); if (lite !== 2) limb(V(.15, 3.3, 0), p, .15, .05); lobes.push([p.x, p.y + .3, p.z, 1.5 + r() * .5]); }
      for (const [x, y, z, R] of lobes) for (let i = 0; i < (lite ? [38, 6, 2][lite] : 38); i++) {
        const v = V(r() - .5, r() - .42, r() - .5).normalize(), q = R * (.6 + .42 * r()); const p = V(x + v.x * q, y + v.y * q * .82, z + v.z * q);
        card(p, (1.25 + r() * .7) * (lite ? [1, 2, 3][lite] : 1), V(x * .5, y * .5 + 2.6, z * .5), G.clamp(.34 + (p.y - 3.6) * .1 + Math.hypot(p.x, p.z) * .07, .3, 1));
      }
    }
    return { leaf:merge(cards), wood:merge(wood) };
  };
  const lm = [0, 1].map(p => sway(new T.MeshLambertMaterial({ map:leafTex(p), alphaTest:.38, side:T.DoubleSide, vertexColors:true }), '.012*position.y')), wm = new T.MeshLambertMaterial({ vertexColors:true });
  S.treeSets = [[0, 11, 0, 900], [0, 12, 0, 900], [1, 13, 0, 900], [1, 14, 0, 900], [0, 15, 1, 4000], [1, 16, 1, 4000], [0, 17, 2, 9000], [1, 18, 2, 9000]].map(([p, s, lod, max]) => { const g = build(p, s, lod), a = new T.InstancedMesh(g.leaf, lm[p], max), b = new T.InstancedMesh(g.wood, wm, max); a.frustumCulled = b.frustumCulled = false; a.count = b.count = 0; a.setColorAt(0, new T.Color(1, 1, 1)); (lod === 2 ? S.wild : S.sc).add(a, b); a.instanceMatrix.usage = b.instanceMatrix.usage = T.DynamicDrawUsage; return { p, a, b, lod, max }; });
}
function placeTrees(h) {
  const m = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color(), all = [...h.trees, ...h.far || []], up = V(0, 1, 0);
  S.wood = { all, m:new Float32Array(all.length * 16), c:new Float32Array(all.length * 3), key:null };
  all.forEach((t, k) => { const f = t.h / 10, e = f * (t.w || 1); m.compose(V(t.x, t.y, t.z), q.setFromAxisAngle(up, t.turn), V(e, f, e)).toArray(S.wood.m, k * 16); c.setHSL(.2 + t.tint * .06, .25, .62 + t.tint * .2).toArray(S.wood.c, k * 3); });
}
// Draw only the trees in front of the camera, with fewer leaves the farther off they are. Redone when the camera has moved a little.
const eye = V(), fwd = V();
function cullTrees() {
  const c = S.cam, W = S.wood, k0 = W.key; eye.copy(c.position); c.getWorldDirection(fwd);
  if (k0 && k0.f === c.fov + c.aspect * 1000 && (k0.x - eye.x) ** 2 + (k0.y - eye.y) ** 2 + (k0.z - eye.z) ** 2 < 16 && k0.d.dot(fwd) > .9976) return;   // 4 m or 4 degrees
  W.key = { x:eye.x, y:eye.y, z:eye.z, d:fwd.clone(), f:c.fov + c.aspect * 1000 };
  const tv = Math.tan(c.fov * Math.PI / 360), l = Math.hypot(fwd.x, fwd.z), low = l - Math.abs(fwd.y) * tv, wide = low > .25 ? Math.tan(Math.min(1.5, Math.atan(tv * c.aspect / low) + .1)) : 1e9, X = fwd.x / (l || 1), Z = fwd.z / (l || 1);
  const near = 80, mid = 190, n = [0, 0, 0, 0, 0, 0, 0, 0];
  W.all.forEach((t, k) => {
    const dx = t.x - eye.x, dz = t.z - eye.z, f = dx * X + dz * Z, s = Math.abs(dx * Z - dz * X), r = t.r + 8; if (wide < 1e8 && (f < -r || s - r > Math.max(f, 0) * wide)) return;
    const d = Math.hypot(dx, dz); let i = d < near ? (t.pine ? 2 : 0) + k % 2 : d < mid ? 4 + +t.pine : 6 + +t.pine; if (n[i] >= S.treeSets[i].max) i = 6 + +t.pine; if (n[i] >= S.treeSets[i].max) return;
    const o = S.treeSets[i], a = o.a.instanceMatrix.array, b = o.b.instanceMatrix.array, e = o.a.instanceColor.array, j = n[i]++; for (let u = 0; u < 16; u++) a[j * 16 + u] = b[j * 16 + u] = W.m[k * 16 + u]; for (let u = 0; u < 3; u++) e[j * 3 + u] = W.c[k * 3 + u];
  });
  S.treeSets.forEach((o, i) => { o.a.count = o.b.count = n[i]; o.a.visible = o.b.visible = n[i] > 0; upload(o.a.instanceMatrix, n[i]); upload(o.b.instanceMatrix, n[i]); upload(o.a.instanceColor, n[i]); });
}

// ---- Grass blades in the rough around the player ----
const tuft = far => {               // far: a few single triangles do the work of seven curved blades
  const pos = [], nor = [], col = [], idx = [], r = G.rng(8);
  for (let b = 0; b < (far ? 4 : 7); b++) {
    const a = r() * 6.28, x = (r() - .5) * .09, z = (r() - .5) * .09, w = far ? .0095 : .0045, lx = Math.cos(a) * (.2 + r() * .35), lz = Math.sin(a) * (.2 + r() * .35), h = .65 + r() * .5, px = -Math.sin(a) * w, pz = Math.cos(a) * w, k = pos.length / 3;
    if (far) { for (const [t, s] of [[0, -1], [0, 1], [1, 0]]) { pos.push(x + lx * t * .5 + px * s, h * t, z + lz * t * .5 + pz * s); nor.push(0, 1, 0); const v = .5 + .62 * t; col.push(v, v, v * .9); } idx.push(k, k + 1, k + 2); continue; }
    [[0, 1], [.5, .8], [1, .1]].forEach(([t, f]) => { for (const s of [-1, 1]) { pos.push(x + lx * t * t * .5 + px * s * f, h * t, z + lz * t * t * .5 + pz * s * f); nor.push(0, 1, 0); const v = .5 + .62 * t; col.push(v, v, v * .9); } });
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4, k + 3, k + 5, k + 4);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
};
function makeTufts() {
  const mat = sway(new T.MeshLambertMaterial({ side:T.DoubleSide, vertexColors:true }), '.03*position.y*position.y'); S.tufts = new T.Group(); S.sc.add(S.tufts);
  S.tuftL = [0, 1].map(far => { const m = new T.InstancedMesh(tuft(far), mat, 15000); m.frustumCulled = false; m.receiveShadow = !far; m.setColorAt(0, new T.Color(1, 1, 1)); m.count = 0; S.tufts.add(m); return m; });
  // Mown grass: small mats of single upright blades, which only lighten or darken the ground already painted behind them. That keeps its stripes, shade and colour, and costs next to nothing.
  const pos = [], tones = [], r = G.rng(12);
  for (let i = 0; i < 130; i++) { const tone = .72 + r() * .6, x = (r() - .5) * MAT * 1.15, z = (r() - .5) * MAT * 1.15, a = r() * 6.28, w = .0028 + r() * .0022, h = .55 + r() * .45, b = r() * 6.28, l = .012 * r(), c = Math.cos(a) * w, s = Math.sin(a) * w; pos.push(x - c, 0, z - s, x + c, 0, z + s, x + Math.cos(b) * l, h, z + Math.sin(b) * l); for (let k = 0; k < 3; k++) tones.push(tone); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aTone', new T.Float32BufferAttribute(tones, 1));
  const mat2 = new T.ShaderMaterial({ side:T.DoubleSide, forceSinglePass:true, transparent:true, depthWrite:false, blending:T.CustomBlending, blendSrc:T.DstColorFactor, blendDst:T.SrcColorFactor, uniforms:{ uTime:U.uTime, uWind:U.uWind },
    vertexShader:`attribute float aTone; varying float vT; uniform float uTime; uniform vec2 uWind;
      void main(){ vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); p.xz+=uWind*(.6+sin(uTime*2.3+p.x*1.3+p.z*.9))*.004*position.y; vT=.5*pow(aTone*mix(.8,1.4,position.y),.4545); gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader:'varying float vT; void main(){ gl_FragColor=vec4(vec3(clamp(vT,.36,.65)),1.); }' }); S.carpet = new T.InstancedMesh(g, mat2, 3000); S.carpet.frustumCulled = false; S.carpet.renderOrder = -1; S.carpet.count = 0; S.tufts.add(S.carpet);
}
const MAT = .25, CUT = { fairway:.017, tee:.014, fringe:.013, green:.006 };
const laySward = (x, z, dir) => {       // from the camera's feet to a little past the ball; the blades shorten with distance so no edge shows
  const h = S.hole, o = S.carpet, R = [0, 8, 10.5][S.quality], r = G.rng(7), m = new T.Matrix4(), q = new T.Quaternion(), turn = new T.Quaternion(), up = V(0, 1, 0), nv = V(), at = V(), sc = V(), sn = Math.sin(dir), cs = Math.cos(dir), cx = x - sn * 4.5, cz = z + cs * 4.5; let n = 0;
  for (let f = 1; f < R; f += MAT) for (let s = -f * .85 - .5; s < f * .85 + .5 && n < 3000; s += MAT) {
    const a = f + (r() - .5) * .08, b = s + (r() - .5) * .08, px = cx + sn * a + cs * b, pz = cz - cs * a + sn * b, t = CUT[h.surf(px, pz)]; if (!t) continue;
    const [gx, gz] = h.grad(px, pz); q.setFromUnitVectors(up, nv.set(-gx, 1, -gz).normalize()).multiply(turn.setFromAxisAngle(up, r() * 6.28));
    m.compose(at.set(px, h.hAt(px, pz) - .001, pz), q, sc.set(1, t * G.smooth(R, R * .55, Math.hypot(a, b)), 1)).toArray(o.instanceMatrix.array, n++ * 16);
  }
  o.count = n; upload(o.instanceMatrix, n);
};
// ---- What a real site adds: ponds, the land beyond, houses, stakes and stones ----
function dress(h) {
  for (const o of [...S.water.children, ...(S.extra ? S.extra.children : [])]) { o.geometry.dispose(); o.parent.remove(o); } if (!S.extra) S.sc.add(S.extra = new T.Group());
  const X = S.extra, lam = (c, o) => new T.MeshLambertMaterial({ color:L(c), ...o }), r = G.rng(h.n + 9), m = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
  for (const p of h.ponds) if (!p.sea) { const g = new T.ShapeGeometry(new T.Shape(p.p.map(([x, z]) => { const d = Math.hypot(x - p.x, z - p.z), k = 1 + 1.2 / d; return new T.Vector2(p.x + (x - p.x) * k, -(p.z + (z - p.z) * k)); }))); g.rotateX(-Math.PI / 2); g.translate(0, p.lv, 0); const w = new T.Mesh(g, S.wet); w.renderOrder = 1; S.water.add(w); }
  if (h.sea != null) { const g = new T.CircleGeometry(1500, 40).rotateX(-Math.PI / 2).translate(h.x0 + h.w / 2, h.sea, h.z0 + h.d / 2); S.water.add(new T.Mesh(g, S.wet)); }   // the real sea, seen from the holes near the shore
  else for (const p of h.ponds) if (p.sea) {   // a river, bank to bank, with its islands left out
    const ring = q => q.map(([x, z]) => new T.Vector2(x, -z)), f = new T.Shape(ring(p.p)); f.holes = p.isles.map(i => new T.Path(ring(i.p))); const w = new T.Mesh(new T.ShapeGeometry(f).rotateX(-Math.PI / 2).translate(0, p.lv, 0), S.wet); w.renderOrder = 1; S.water.add(w); }
  { // coarse land around the drawn hole
    const N = 60, c = 32, cx = h.x0 + h.w / 2, cz = h.z0 + h.d / 2, pos = [], idx = [];
    // It starts where the drawn land ends, with a hole in the middle, and is finer close to it. Dry land stays above the sea, however low it is.
    const lines = (m, a, b) => { const o = []; for (let i = -N / 2; i <= N / 2; i++) { const v = m + i * c; if (v < a - 70 || v > b + 70) o.push(v); } const k = Math.ceil((b - a) / 9), e = (b - a) / k; for (let i = -7; i <= k + 7; i++) o.push(a + i * e); return o.sort((p, q) => p - q); };
    const X0 = h.x0 + 1, X1 = h.x0 + h.w - 2, Z0 = h.z0 + 1, Z1 = h.z0 + h.d - 2, xs = lines(cx, X0, X1), zs = lines(cz, Z0, Z1), n = xs.length, a = xs.indexOf(X0), b = xs.findIndex(x => x > X1 - 1), d = zs.indexOf(Z0), e = zs.findIndex(z => z > Z1 - 1);
    const low = (x, z) => { const y = h.land0(x, z) - .5, w = h.pondAt?.(x, z, 0); return w && (!w[0].sea || h.sea == null) ? Math.min(y, w[0].lv - .6) : h.sea == null ? y : h.shoreAt(x, z) ? Math.min(y, h.sea - .6) : Math.max(y, h.sea + .25); };
    zs.forEach((z, j) => xs.forEach((x, i) => { pos.push(x, i > a && i < b && j > d && j < e ? 0 : low(x, z), z); if (i < n - 1 && j < zs.length - 1 && !(i >= a && i < b && j >= d && j < e)) { const k = j * n + i; idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); } }));
    { const rim = []; for (let i = a; i < b; i++) rim.push(d * n + i); for (let j = d; j < e; j++) rim.push(j * n + b); for (let i = b; i > a; i--) rim.push(e * n + i); for (let j = e; j > d; j--) rim.push(j * n + a);   // the edge hangs down, so that no sky shows between the two
      const o = pos.length / 3; rim.forEach((k, i) => { pos.push(pos[k * 3], pos[k * 3 + 1] - 6, pos[k * 3 + 2]); const q = (i + 1) % rim.length; idx.push(k, rim[q], o + i, o + i, rim[q], o + q, k, o + i, rim[q], o + i, o + q, rim[q]); }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); X.add(new T.Mesh(g, lam('#54652f')));
    const ps = [], id = []; for (let i = 0; i <= 400; i++) { const a = i / 400 * 6.2832, R = 620 + 50 * G.noise(i * .07, 3), x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, y = h.land0(x, z); ps.push(x, y - 12, z, x, y + 15 + 6 * G.noise(i * .9, 1) + 3 * G.noise(i * 2.3, 5), z); if (i < 400) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); w.setIndex(id); X.add(new T.Mesh(w, new T.MeshBasicMaterial({ color:L('#4c6338'), side:T.DoubleSide })));
  }
  const many = (geo, mat, list, shade) => { if (!list.length) return; const o = new T.InstancedMesh(geo, mat, list.length); list.forEach((e, i) => { o.setMatrixAt(i, m.compose(e.p, q.setFromAxisAngle(up, e.t || 0), e.s || V(1, 1, 1))); if (e.c) o.setColorAt(i, e.c); }); o.castShadow = !!shade; o.frustumCulled = false; X.add(o); };
  const along = (p, gap, f) => { let left = gap / 2; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az); while (left < l) { f(ax + (bx - ax) * left / l, az + (bz - az) * left / l); left += gap; } left -= l; } }, stakes = [], stones = [], white = L('#ffffff'), red = L('#d3122e');
  const inn = (x, z) => !h.out(x, z), stake = c => (x, z) => { if (inn(x, z) && h.fwD(x, z) > 1) stakes.push({ p:V(x, h.hAt(x, z), z), c }); };
  for (const l of h.oobs) along(l, 13, stake(white)); for (const d of h.ditch) along(d.p.map(([x, z]) => [x + 1.9, z]), 17, stake(red)); for (const p of h.ponds) if (!p.sea) along(p.p.map(([x, z]) => [p.x + (x - p.x) * 1.06, p.z + (z - p.z) * 1.06]), 17, stake(red));
  many(new T.CylinderGeometry(.03, .03, .8, 7).translate(0, .4, 0), new T.MeshLambertMaterial(), stakes, 1);
  for (const l of h.rocks) along(l.p, .8, (x, z) => { for (let i = 0; i < 2; i++) { const a = x + (r() - .5) * 2.4, b = z + (r() - .5) * 2.4, s = .35 + r() * .75; if (inn(a, b)) stones.push({ p:V(a, h.hAt(a, b) + s * .15, b), s:V(s * 1.2, s * .8, s), t:r() * 6, c:L('#8b8a84').multiplyScalar(.7 + r() * .5) }); } });
  const rock = new T.IcosahedronGeometry(1, 1); { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .22 * G.noise(p.getX(i) * 2.3 + 5, p.getY(i) * 2.3 + p.getZ(i) * 1.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } rock.computeVertexNormals(); }
  many(rock, new T.MeshLambertMaterial({ flatShading:true }), stones, 1);
  // houses: painted boards, white corners, tiled gable roofs
  const body = [], trim = [], roof = [], win = []; const gable = new T.BufferGeometry(); gable.setAttribute('position', new T.Float32BufferAttribute([-.5,0,.5, .5,0,.5, .5,1,0, -.5,0,.5, .5,1,0, -.5,1,0, .5,0,-.5, -.5,0,-.5, -.5,1,0, .5,0,-.5, -.5,1,0, .5,1,0, .5,0,.5, .5,0,-.5, .5,1,0, -.5,0,-.5, -.5,0,.5, -.5,1,0], 3)); gable.computeVertexNormals();
  for (const o of h.houses) { const y = (inn(o.x, o.z) ? h.hAt(o.x, o.z) : h.land0(o.x, o.z)) - .4, H = o.a > 14 ? 4 : 3.1, c = [ '#8c2f22', '#8c2f22', '#e4dcc3', '#c9a24a'][Math.abs(o.x * 3 | 0) % 4], cs = Math.cos(o.t), sn = Math.sin(o.t);
    body.push({ p:V(o.x, y + H / 2, o.z), t:o.t, s:V(o.a, H, o.b), c:L(c) }); roof.push({ p:V(o.x, y + H - .02, o.z), t:o.t, s:V(o.a + .8, o.b * .42, o.b + .9), c:L(o.a > 14 ? '#8a4632' : '#5b5550') });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = a * o.a / 2, v = b * o.b / 2; trim.push({ p:V(o.x + u * cs + v * sn, y + H / 2, o.z - u * sn + v * cs), t:o.t, s:V(.22, H, .22) }); }
    for (const b of [-1, 1]) for (let u = -o.a / 2 + 1.6; u < o.a / 2 - 1; u += 2.6) { const v = b * (o.b / 2 + .01); win.push({ p:V(o.x + u * cs + v * sn, y + 2.1, o.z - u * sn + v * cs), t:o.t, s:V(1, 1.15, .06) }); } }
  const cube = new T.BoxGeometry(1, 1, 1); many(cube, new T.MeshLambertMaterial(), body); many(cube.clone(), lam('#f2efe6'), trim); many(cube.clone(), new T.MeshPhongMaterial({ color:L('#33424c'), specular:0x99aabb, shininess:60 }), win); many(gable, new T.MeshLambertMaterial(), roof);
}
const upload = (a, n) => { a.updateRange.count = Math.max(1, n) * a.itemSize; a.needsUpdate = true; };   // only the part in use
const plantKey = (x, z, dir) => [S.hole.n, S.quality, x, z, dir].join(), beds = [0, 0, 0, 0].map((_, i) => new Float32Array(15000 * (i < 2 ? 16 : 3)));
// Work out where the grass grows, a little per frame while the last ball comes to rest. step() is true when it is done.
S.scout = (x, z, dir) => {
  const h = S.hole, r = G.rng(5), m = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0), at = V(), sc = V(), c = new T.Color(), A = [L('#66802f'), L('#8a9147'), L('#6f8f38')], N = [0, 0], max = [0, 6000, 15000][S.quality]; let n = 0, i = 0;
  return S.plant = { key:plantKey(x, z, dir), N, M:beds.slice(0, 2), C:beds.slice(2), step() {
    for (const end = i + 400; i < end; i++) {
      if (i >= max * 1.6 || n >= max) return true;
      const a = dir + (r() - .5) * 2.4, d = .4 + 30 * Math.pow(r(), .8), px = x - Math.sin(dir) * 4.5 + Math.sin(a) * d, pz = z + Math.cos(dir) * 4.5 - Math.cos(a) * d, s = h.surf(px, pz);
      const t = { semi:.035, rough:.075, deep:.17, woods:.09 }[s]; if (!t) continue; const nb = Math.hypot(px - x, pz - z); if (nb < .12) continue;
      const e = t * (.7 + r() * .6) * (nb < .6 ? .6 : 1), w = s === 'deep' ? 1.5 : 1.15, far = +(d > 9), j = N[far]++;
      m.compose(at.set(px, h.hAt(px, pz) - .008, pz), q.setFromAxisAngle(up, r() * 6.28), sc.set(w, e, w)).toArray(beds[far], j * 16); c.copy(A[0]).lerp(A[s === 'deep' ? 1 : 2], r()).toArray(beds[2 + far], j * 3); n++;
    }
    return false;
  } };
};
S.growTufts = (x, z, dir) => {
  if (S.hole.ponds.length) { const f = [x + Math.sin(dir) * 60, z - Math.cos(dir) * 60]; S.seaU.uPlane.value = S.hole.ponds.reduce((a, b) => { const d = ({ near, ...q }, p = near || q) => Math.hypot(Math.max(p.x0 - f[0], f[0] - p.x1, 0), Math.max(p.z0 - f[1], f[1] - p.z1, 0)); return d(b) < d(a) ? b : a; }).lv; }
  const p = S.plant && S.plant.key === plantKey(x, z, dir) ? S.plant : S.scout(x, z, dir); while (!p.step());
  S.tuftL.forEach((o, i) => { const n = o.count = p.N[i]; o.instanceMatrix.array.set(p.M[i].subarray(0, n * 16)); o.instanceColor.array.set(p.C[i].subarray(0, n * 3)); upload(o.instanceMatrix, n); upload(o.instanceColor, n); });
  laySward(x, z, dir);
};

// ---- Flag, ball, markers, effects ----
function makeProps() {
  const sc = S.sc, std = (c, o) => new T.MeshLambertMaterial({ color:L(c), ...o });
  S.pin = new T.Group(); S.pole = new T.Mesh(new T.CylinderGeometry(.011, .011, 2.25, 8).translate(0, 1.125, 0), std('#f6f3e6')); S.pole.castShadow = true;
  S.flag = new T.Mesh(new T.PlaneGeometry(.55, .36, 10, 4).translate(.275, 0, 0), std('#d3122e', { side:T.DoubleSide })); S.flag.position.y = 2.04; S.flag.castShadow = true;
  const cup = new T.Mesh(new T.CircleGeometry(G.CUP_R, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color:0x0b0d08, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-8 }));
  const rim = new T.Mesh(new T.RingGeometry(G.CUP_R, G.CUP_R * 1.13, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color:0xd8d8cc, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-8 }));
  S.cup = new T.Group(); S.cup.add(cup, rim); S.pin.add(S.pole, S.flag, S.cup); sc.add(S.pin);
  const dim = new T.CanvasTexture(canvas(256, 128, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 128); for (let y = 0; y < 13; y++) for (let x = 0; x < 26; x++) { const X = x * 10 + (y % 2) * 5, Y = y * 10 + 4, g = c.createRadialGradient(X, Y, 0, X, Y, 4.4); g.addColorStop(0, '#a9adb3'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 4.4, 0, 7); c.fill(); } }));
  S.ball = new T.Mesh(new T.SphereGeometry(G.BALL_R, 24, 16), new T.MeshPhongMaterial({ map:dim, shininess:50, specular:0x333333, emissive:0x2a2a2a })); S.ball.castShadow = true; sc.add(S.ball);
  S.soft = new T.CanvasTexture(canvas(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [.35, .8], [.65, .3], [1, 0]].forEach(([a, o]) => g.addColorStop(a, `rgba(0,0,0,${o})`)); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));
  S.blob = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map:S.soft, color:0, transparent:true, opacity:.4, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-6 })); sc.add(S.blob);
  S.peg = new T.Mesh(new T.CylinderGeometry(.006, .003, .05, 8).translate(0, -.025, 0), std('#f1e2c0')); sc.add(S.peg);
  S.marks = [-2.4, 2.4].map(x => { const m = new T.Mesh(new T.SphereGeometry(.075, 16, 12), std('#d3122e')); m.userData.x = x; m.castShadow = true; sc.add(m); return m; });
  S.fx = new T.Group(); sc.add(S.fx);
  // aim: an arrowhead on the grass a few metres ahead, lying along the ground
  const am = (o, extra) => new T.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:o, depthWrite:false, side:T.DoubleSide, fog:false, ...extra });
  S.aim = new T.Mesh(new T.ShapeGeometry(new T.Shape([[0, 1.15], [.24, -.2], [0, .06], [-.24, -.2]].map(q => new T.Vector2(...q)))).rotateX(-Math.PI / 2), am(.95, { depthTest:false }));
  S.fx.add(S.aim);
  S.pline = new T.Mesh(new T.PlaneGeometry(.018, 1).rotateX(-Math.PI / 2).translate(0, 0, -.5), am(.6, { polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-8 })); S.fx.add(S.pline);
  // tracer ribbon. S.path: where the ball was, each point with its time t. S.pathT: the time now. A point is clear for a second and then fades, so the oldest part goes first
  S.trN = 700; const tg = new T.BufferGeometry(), ti = []; tg.setAttribute('position', new T.BufferAttribute(new Float32Array(S.trN * 6), 3)); tg.setAttribute('color', new T.BufferAttribute(new Float32Array(S.trN * 8).fill(1), 4)); for (let i = 0; i < S.trN - 1; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ti);
  S.trail = new T.Mesh(tg, am(.7, { vertexColors:true })); S.trail.frustumCulled = false; S.fx.add(S.trail); S.path = []; S.pathT = 0;
  // slope beads
  S.beads = new T.InstancedMesh(new T.SphereGeometry(.028, 8, 6), new T.MeshBasicMaterial({ transparent:true, opacity:.9 }), 700); S.beads.setColorAt(0, new T.Color(1, 1, 1)); S.beads.count = 0; S.beads.frustumCulled = false; S.fx.add(S.beads); S.beadL = [];
  // spray
  S.scars = []; S.scarM = new T.MeshLambertMaterial({ transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-6, map:new T.CanvasTexture(canvas(96, 48, c => { const r = G.rng(3); for (let i = 0; i < 420; i++) { const a = r() * 6.28, q = Math.sqrt(r()), x = 48 + Math.cos(a) * q * 40, y = 24 + Math.sin(a) * q * 15 * (1 - .3 * (x - 48) / 40); c.fillStyle = `hsla(${28 + r() * 12} ${24 + r() * 12}% ${11 + r() * 13}% / .75)`; c.fillRect(x, y, 2 + r() * 5, 1 + r() * 2); } })) }); S.scarM.map.encoding = T.sRGBEncoding;
  S.pn = 90; const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(S.pn * 3).fill(-99), 3)); pg.setAttribute('color', new T.BufferAttribute(new Float32Array(S.pn * 3).fill(1), 3)); S.spray = new T.Points(pg, new T.PointsMaterial({ size:.06, vertexColors:true, transparent:true, opacity:.9 })); S.spray.frustumCulled = false; S.fx.add(S.spray); S.pv = new Float32Array(S.pn * 3);
}
function placePin(h) {
  const p = h.pin; S.pin.position.set(p.x, p.y, p.z); const [a, b] = h.grad(p.x, p.z); S.cup.quaternion.setFromUnitVectors(V(0, 1, 0), V(-a, 1, -b).normalize()); S.cup.position.y = .004;
  for (const m of S.marks) m.material.color.copy(L(h.teeCol || '#d3122e'));
  for (const m of S.marks) m.position.set(m.userData.x, h.hAt(m.userData.x, -.35) + .06, -.35);
  S.beadL = []; const g = h.g, R = Math.max(g.rx, g.rz) + 1;
  for (let x = -R; x < R; x++) for (let z = -R; z < R; z++) { const u = Math.round(g.x + x), v = Math.round(g.z + z); if (h.greenD(u, v) < -.3 && S.beadL.length < 700) S.beadL.push({ x:u, z:v, t:((u * 7 + v * 13) % 10 + 10) % 10 / 10 }); }
}
S.burst = (p, kind, v = 1) => {
  const a = S.spray.geometry.attributes.position, e = S.spray.geometry.attributes.color, m = S.spray.material, [one, two] = { sand:['#ecd9ac', '#c9b383'], water:['#e8f4fa', '#cfe3ee'], turf:['#64792f', '#4a3521'] }[kind].map(L); m.size = { water:.13, sand:.035, turf:.032 }[kind];
  for (let i = 0; i < S.pn; i++) { const k = Math.random(); e.setXYZ(i, G.lerp(one.r, two.r, k), G.lerp(one.g, two.g, k), G.lerp(one.b, two.b, k)); } e.needsUpdate = true;
  const n = kind === 'turf' ? 45 : S.pn; for (let i = 0; i < S.pn; i++) { a.setXYZ(i, p.x, i < n ? p.y + .02 : -99, p.z); const q = Math.random() * 6.28, r = Math.random() * v; S.pv.set([Math.cos(q) * r * .7 + (p.fx || 0), (1 + Math.random() * 2.2) * v, Math.sin(q) * r * .7 + (p.fz || 0)], i * 3); }
  a.needsUpdate = true; S.sprayOn = 2;
};
// an iron takes a strip of turf just past the ball, and the mark stays for the rest of the hole
S.divot = (p, dir, v) => {
  const h = S.hole, x = p.x + Math.sin(dir) * .1, z = p.z - Math.cos(dir) * .1; if (S.scars.some(o => Math.hypot(o.position.x - x, o.position.z - z) < .03)) return;
  const [a, b] = h.grad(x, z), o = S.scars.length < 24 ? new T.Mesh(S.scarG ||= new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), S.scarM) : S.scars.shift();
  o.position.set(x, h.hAt(x, z) + .006, z); o.scale.set(.1 + .14 * v, 1, .085); o.quaternion.setFromUnitVectors(V(0, 1, 0), V(-a, 1, -b).normalize()).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2 - dir)); o.receiveShadow = true; S.sc.add(o); S.scars.push(o);
};
S.setBall = (x, y, z) => { S.ball.position.set(x, y, z); };

S.resize = () => {
  const el = S.r.domElement, w = el.clientWidth || 1, h = el.clientHeight || 1; S.r.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.5, 2][S.quality]) * (S.scale || 1)); S.r.setSize(w, h, false);
  S.cam.aspect = w / h; S.cam.fov = w / h < 1 ? 58 : 46; S.cam.updateProjectionMatrix(); const k = S.quality > 1 ? .5 : .35; S.rt.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0));
};
const m4 = new T.Matrix4(), col = new T.Color(), lowC = L('#3d8bff'), midC = L('#fff26a'), hiC = L('#ff3b30');
S.render = (dt, wind) => {
  U.uTime.value += dt; const h = S.hole, c = S.cam, t = U.uTime.value; if (!h) return;
  S.sky.position.copy(c.position); S.sky.position.y = 0;
  // ball, flag and pole keep a minimum size on screen so they can be followed
  const b = S.ball.position, d = c.position.distanceTo(b), px = 2 * Math.tan(c.fov * Math.PI / 360) / (S.r.domElement.clientHeight || 600), k = Math.max(1, d * px * 2.1 / G.BALL_R); S.ball.scale.setScalar(k);
  const gy = Math.max(h.level(b.x, b.z), h.hAt(b.x, b.z)); S.blob.visible = S.ball.visible; S.blob.position.set(b.x, gy + .006, b.z); S.blob.scale.setScalar(G.BALL_R * k * (1.9 + (b.y - gy) * .12)); S.blob.material.opacity = .75 / (1 + (b.y - gy) * .12);
  const pd = c.position.distanceTo(S.pin.position), pk = Math.max(1, pd * px * .8 / .011); S.pole.scale.set(pk, 1, pk); const fk = Math.max(1, pd * px * 13 / .55); S.flag.scale.setScalar(Math.min(fk, 4)); S.pole.scale.y = 1 + (Math.min(fk, 4) - 1) * .12; S.flag.position.y = 2.04 * S.pole.scale.y;
  const sp = Math.hypot(wind.x, wind.z), blow = G.clamp(sp / 6, .12, 1); S.flag.rotation.y = Math.atan2(-wind.z, wind.x || 1e-6); const fp = S.flag.geometry.attributes.position;
  for (let i = 0; i < fp.count; i++) { const u = (i % 11) / 10; fp.setZ(i, Math.sin(u * 7 - t * (4 + sp)) * .05 * u * (.5 + blow)); fp.setX(i, u * .55 * (.35 + .65 * blow)); fp.setY(i, (.5 - Math.floor(i / 11) / 4) * .36 - u * u * .3 * (1 - blow)); } fp.needsUpdate = true; S.flag.geometry.computeVertexNormals();
  const f = S.focus || b; S.sun.target.position.copy(f); S.sun.position.copy(f).addScaledVector(U.uSun.value, 30);
  if (wind.x || wind.z) U.uWind.value.set(wind.x / 5, wind.z / 5); else U.uWind.value.set(.3, .2);
  AIR[0] = S.mood.mist; flyBirds(t);
  const { position:tp, color:tc } = S.trail.geometry.attributes, P = S.path; { let k = 0; while (k < P.length && S.pathT - P[k].t > S.TRACE) k++; if (k) P.splice(0, k); } const n = Math.min(P.length, S.trN); S.trail.visible = n > 1;
  if (n > 1) { for (let i = 0; i < n; i++) { const p = P[i], q = P[Math.min(i + 1, n - 1)], o = P[Math.max(i - 1, 0)]; tmp.set(q.x - o.x, q.y - o.y, q.z - o.z); look.set(p.x - c.position.x, p.y - c.position.y, p.z - c.position.z); const l = look.length(); tmp.cross(look).normalize().multiplyScalar(Math.max(.004, l * px * 1.3) * (i / n * .8 + .2)); tp.setXYZ(i * 2, p.x + tmp.x, p.y + tmp.y, p.z + tmp.z); tp.setXYZ(i * 2 + 1, p.x - tmp.x, p.y - tmp.y, p.z - tmp.z); const a = 1 - G.smooth(1, S.TRACE, S.pathT - p.t); tc.setW(i * 2, a); tc.setW(i * 2 + 1, a); } tp.needsUpdate = tc.needsUpdate = true; S.trail.geometry.setDrawRange(0, (n - 1) * 6); }
  S.landU.uGrid.value += ((S.showGrid ? 1 : 0) - S.landU.uGrid.value) * Math.min(1, dt * 5); S.beads.count = 0;
  if (S.showGrid) { let i = 0; for (const q of S.beadL) { const [a, e] = h.grad(q.x, q.z), s = Math.hypot(a, e); q.t = (q.t + dt * Math.min(1.6, s * 22)) % 1; const x = q.x - a / (s || 1) * (q.t - .5), z = q.z - e / (s || 1) * (q.t - .5); m4.makeTranslation(x, h.hAt(x, z) + .02, z); S.beads.setMatrixAt(i, m4); const v = s / .04; S.beads.setColorAt(i++, v < .5 ? col.copy(lowC).lerp(midC, v * 2) : col.copy(midC).lerp(hiC, Math.min(1, v * 2 - 1))); } S.beads.count = i; S.beads.instanceMatrix.needsUpdate = true; if (S.beads.instanceColor) S.beads.instanceColor.needsUpdate = true; }
  if (S.sprayOn > 0) { S.sprayOn -= dt; const a = S.spray.geometry.attributes.position; for (let i = 0; i < S.pn; i++) { S.pv[i * 3 + 1] -= 9.8 * dt; a.setXYZ(i, a.getX(i) + S.pv[i * 3] * dt, a.getY(i) + S.pv[i * 3 + 1] * dt, a.getZ(i) + S.pv[i * 3 + 2] * dt); } a.needsUpdate = true; }
  S.spray.visible = S.sprayOn > 0;
  const mir = S.quality > 0 && h.ponds.length > 0; S.seaU.uMirror.value = mir ? 1 : 0; cullTrees(); G.crowd.frame(dt, c, S.ball.position); if (mir && needMirror()) mirror();
  S.r.render(S.sc, c);
};
// Reflections only when water is in view. While the camera stands still, every third frame is enough.
const fru = new T.Frustum(), box = new T.Box3(), seen = new T.Matrix4(), now = new T.Matrix4(); let skip = 0;
function needMirror() {
  const c = S.cam, h = S.hole; c.updateMatrixWorld(); now.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  fru.setFromProjectionMatrix(now); if (!h.ponds.some(({ near, lv, ...q }) => { const p = { ...(near || q), lv }; box.min.set(p.x0 - 1, p.lv - .2, p.z0 - 1); box.max.set(p.x1 + 1, p.lv + .2, p.z1 + 1); return fru.intersectsBox(box); })) { skip = 0; return false; }
  const still = now.elements.every((v, i) => Math.abs(v - seen.elements[i]) < 2e-3); if (still && skip > 0) { skip--; return false; }
  seen.copy(now); skip = 2; return true;
}
}
