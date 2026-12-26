// Ball flight, bounce and roll. SI units throughout.
{
const R = .02135, g = 9.81, K = .5 * 1.225 * Math.PI * R * R / .0459, rpm = Math.PI / 30;
G.BALL_R = R; G.CUP_R = .054;

// name, ball speed m/s, launch angle, backspin rpm, hand-to-head club length m
G.CLUBS = [
  ['Driver', 72, 11.5, 2600, 1.05], ['3 wood', 67, 11, 3500, 1.0], ['5 wood', 64, 11.8, 4100, .98], ['3 iron', 60.5, 11.8, 4500, .95],
  ['4 iron', 58.5, 12.6, 4850, .94], ['5 iron', 56.3, 13.6, 5350, .92], ['6 iron', 54, 15, 6000, .91], ['7 iron', 51.3, 17, 6800, .9],
  ['8 iron', 48.6, 19, 7600, .88], ['9 iron', 45.8, 21.5, 8300, .87], ['Pitching wedge', 42.6, 25, 8900, .86],
  ['Gap wedge', 39.8, 28, 9150, .855], ['Sand wedge', 37, 31, 9400, .85], ['Lob wedge', 32, 37, 9500, .84],
].map(([name, v, a, spin, len], i) => ({ name, v, a:a * Math.PI / 180, spin:spin * rpm, len, i, wood:i < 3, wedge:i > 9 }));
const LAST = G.CLUBS.length - 1;     // the lob wedge, the shortest full swing
// Chips: a low shot with a short, slow swing. It lands early and rolls the rest, so range is the whole way on a flat green.
[['Chip, short', 11], ['Chip', 23], ['Chip, long', 42]].forEach(([name, range]) => G.CLUBS.push({ name, range, chip:true, v:26, a:25 * Math.PI / 180, spin:3400 * rpm, len:.82, i:G.CLUBS.length }));
// Splashes: from sand near the green. A big, slow swing goes in behind the ball and throws it out high and soft on the sand. Range is the whole way.
[['Splash, short', 14], ['Splash', 26], ['Splash, long', 42]].forEach(([name, range]) => G.CLUBS.push({ name, range, splash:true, v:28, a:50 * Math.PI / 180, spin:4200 * rpm, len:.84, i:G.CLUBS.length }));
[['Putter, short', 5], ['Putter', 13], ['Putter, long', 32]].forEach(([name, range]) => G.CLUBS.push({ name, range, putter:true, len:.8, i:G.CLUBS.length }));

const air = (s, dt, wind) => {      // drag and lift from the ball's own spin
  const k = wind ? Math.min(1.15, .55 + Math.max(0, s.y - s.y0) / 45) : 0;
  const ux = s.vx - (wind ? wind.x * k : 0), uz = s.vz - (wind ? wind.z * k : 0), uy = s.vy, u = Math.hypot(ux, uy, uz) || 1e-6;
  const w = Math.hypot(s.wx, s.wy, s.wz) || 1e-6, S = R * w / u;
  const cd = .215 + .24 * Math.min(S, .6), cl = Math.min(.29, .47 * Math.pow(S, .42) - .02 );
  const D = K * cd * u, L = K * Math.max(cl, 0) * u / w;
  s.vx += (-D * ux + L * (s.wy * uz - s.wz * uy)) * dt;
  s.vy += (-D * uy + L * (s.wz * ux - s.wx * uz) - g) * dt;
  s.vz += (-D * uz + L * (s.wx * uy - s.wy * ux)) * dt;
  const f = 1 - dt / 24; s.wx *= f; s.wy *= f; s.wz *= f;
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
};

const shoot = (c, k) => {           // still-air carry on flat ground
  const s = { x:0, y:0, y0:0, z:0, vx:0, vy:c.v * k * Math.sin(c.a), vz:-c.v * k * Math.cos(c.a), wx:c.spin * k, wy:0, wz:0 };
  do air(s, .01); while (s.y > 0 || s.vy > 0);
  return -s.z;
};

const table = (go, full) => {        // so that half power is half the distance
  const tab = [0]; for (let p = 1; p <= 11; p++) { let a = 0, b = 1.2; for (let i = 0; i < 13; i++) { const m = (a + b) / 2; go(m) < full * p / 10 ? a = m : b = m; } tab.push(a); } return tab;
};
const factor = (tab, p) => { const q = G.clamp(p, 0, 1.0999) * 10, i = Math.floor(q); return G.lerp(tab[i], tab[i + 1], q - i); };
for (const c of G.CLUBS) {
  c.touch = !!(c.chip || c.splash); if (c.putter || c.touch) { c.carry = c.range; continue; }
  c.carry = shoot(c, 1); c.tab = table(k => shoot(c, k), c.carry);
}

// Shaped shots. curve: -1 draw (bends left) .. 1 fade (bends right). height: -1 low .. 1 high.
const BEND = .4, LOFT = [.72, 1, 1.24], SPIN = [.8, 1, 1.08], PACE = [.96, 1, .97];
const shaped = (c, curve, height, k, up, spin) => {   // a still-air flight that starts straight: how far it carries and how far round it bends
  const w = spin * k, tilt = curve * BEND, v = c.v * k, s = { x:0, y:0, y0:0, z:0, vx:0, vy:v * Math.sin(up), vz:-v * Math.cos(up), wx:Math.cos(tilt) * w, wy:-Math.sin(tilt) * w, wz:0 };
  do air(s, .01); while (s.y > 0 || s.vy > 0); return { carry:Math.hypot(s.x, s.z), turn:Math.atan2(s.x, -s.z) };
};
G.shape = (c, curve = 0, height = 0) => {             // the same at full power: carry in metres, and the angle it starts off the line
  if (c.putter || c.touch || !curve && !height) return { carry:c.carry, start:0, tab:c.tab }; const m = c.shapes ??= {}, id = curve + ',' + height;
  if (!m[id]) { const go = k => shaped(c, curve, height, k * PACE[height + 1], c.a * LOFT[height + 1], c.spin * SPIN[height + 1]), q = go(1); m[id] = { carry:q.carry, start:-q.turn, tab:table(k => go(k).carry, q.carry) }; }
  return m[id];
};

G.liePower = (club, surf) => {
  let k = G.SURF[surf].pow; if (club.putter) return k;
  if (club.splash) return surf === 'bunker' ? 1 : k * .6;
  if (club.chip) return surf === 'rough' || surf === 'deep' ? k + .05 : k;
  if (surf === 'rough' || surf === 'deep') k -= club.wood ? .14 : club.wedge ? -.05 : 0;
  if (surf === 'bunker') k -= club.wood ? .3 : club.wedge ? -.1 : .05;
  return k;
};
const RUSH = 2, slowing = (S, v) => S.roll + S.drag * v + (v > RUSH && S.rush ? S.rush * (v - RUSH) : 0);
// The speed that rolls a putt d metres on a flat green.
const pace = d => {
  const { roll:r, rush:k } = G.SURF.green, far = v => v < RUSH ? v * v / 2 / r : RUSH * RUSH / 2 / r + (v - RUSH) / k + (RUSH - r / k) / k * Math.log(1 + k * (v - RUSH) / r);
  let a = 0, b = 20; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; far(m) < d ? a = m : b = m; } return (a + b) / 2;
};
// Tempo: a short backswing comes down slowly, a swing past full comes down in a rush.
// The marker falls from the power to the snap line in dur seconds; rate is its speed, 1 at exactly full power.
G.SNAP = -.18;
// How much a mistimed snap costs with this club from this lie. 1 is a middle iron from the fairway.
const TANGLE = { tee:.95, semi:1.06, rough:1.2, deep:1.45, bunker:1.25 };
G.missCost = (club, surf) => (club.touch ? 1 : club.i === 0 ? 1.15 : club.wood ? 1.08 : G.lerp(1.04, .82, G.clamp((club.i - 3) / (LAST - 3)))) * (club.splash ? 1 : TANGLE[surf] || 1);
// A pure strike off short grass puts more spin on the ball than the flight shows: bite is that extra, as a share. Most with the wedges, half of that with the lob wedge, which stops dead anyway, none with the woods, and gone when the snap is a little off.
// SKID: how much of the grip the turf has when such a ball first lands. It hops on, then the spin that is left stops it and pulls it back.
// BACK: extra slowing in m/s² for a ball that rolls back, so that it does not run off every sloping green.
const BITE = .5, SKID = .65, BACK = .5, CLEAN = { fairway:1, tee:1, fringe:1, semi:.4 };
const biteOf = (club, surf, err) => club.touch || club.wood ? 0 : BITE * (CLEAN[surf] || 0) * G.clamp((club.i - 3) / 7) * (club.i === LAST ? .5 : 1) * (1 - G.smooth(0, .12, Math.abs(err)));
// off: how far from the line the tap came, as a share of the time that makes the worst miss. A hair either side is pure, and from there it grows smoothly.
G.miss = (off, hair, cost) => Math.sign(off) * G.clamp(Math.max(0, (Math.abs(off) - hair) / (1.17 - hair)) ** 1.2 * cost);
G.tempo = p => { const dur = .95 - .1 * G.smooth(.7, 1, p) - .3 * G.clamp((p - 1) / .1), v = (p - G.SNAP) / dur; return { dur, v, rate:v / ((1 - G.SNAP) / .85) }; };
// err: -1 early (hook) .. 1 late (slice). dir: heading in radians, 0 is up the hole.
G.launch = ({ x, z, dir, club, power, err = 0, curve = 0, height = 0, len = 1, surf = 'fairway', rnd = () => .5, hole }) => {
  const y = hole.hAt(x, z) + R, lie = G.SURF[surf], wob = () => (rnd() + rnd() + rnd() - 1.5) * 1.3;
  const s = { x, y, z, y0:y, t:0, mode:'air', wx:0, wy:0, wz:0, ev:[], dry:{ x, z }, x0:x, z0:z, putt:!!club.putter };
  if (club.putter) {
    const d = club.range * power * (1 + wob() * .012), v = pace(d), a = dir + err * .02 + wob() * PUTT;
    return Object.assign(s, { mode:'roll', vx:Math.sin(a) * v, vz:-Math.cos(a) * v, vy:0 });
  }
  if (club.touch) curve = height = 0; s.bite = biteOf(club, surf, err);
  const over = club.touch ? 0 : Math.max(0, power - 1); let k = factor(G.shape(club, curve, height).tab, power * G.liePower(club, surf) * (1 + wob() * (lie.var + PURE))) * (club.splash ? 1 : 1 - .04 * err * err), low = 0;
  if (club.splash) { k *= Math.sqrt(err < 0 ? 1 + .6 * err : 1 + .4 * err); low = Math.max(0, err) * .4; err *= .25; }   // too early digs in behind the ball: heavy, short. Too late takes no sand: thin, low and long
  err *= 1 + over * 7;
  k *= PACE[height + 1]; if (!club.touch) k *= len; const v = club.v * k, up = club.a * (club.splash ? 1 - low : surf === 'bunker' ? 1.12 : 1) * LOFT[height + 1], spin = club.spin * SPIN[height + 1] * lie.spin;
  const a = dir + err * .075 + wob() * (lie.var * .5 + PURE) - (curve && shaped(club, curve, height, k, up, spin).turn);   // a draw or a fade starts beside the line and bends back to it
  s.vx = Math.sin(a) * Math.cos(up) * v; s.vz = -Math.cos(a) * Math.cos(up) * v; s.vy = Math.sin(up) * v;
  const w = spin * k, tilt = err * .42 + curve * BEND;   // tilted spin axis bends the flight
  s.wx = Math.cos(a) * Math.cos(tilt) * w; s.wz = Math.sin(a) * Math.cos(tilt) * w; s.wy = -Math.sin(tilt) * w;
  return s;
};

// Nothing is quite even. PURE: how much a perfect strike varies, in length and in line. PUTT: the same for the line of a putt, in radians. KICK: how much the ground leans at random where a ball lands.
// knock: every EACH metres of roll the ball gets a small push to the side and in speed, more when it is slow. With rnd = .5 there is no chance at all, so the caddie's advice and the aim stay clean, and on the Novice level (easy) the ground is even.
const PURE = .008, PUTT = .004, KICK = .03, EACH = .4;
const knock = (s, v, bump, rnd) => { const a = (rnd() + rnd() - 1) * bump * Math.min(2, 1.5 / v), k = 1 + (rnd() - .5) * bump, x = s.vx; s.vx = (x - s.vz * a) * k; s.vz = (s.vz + x * a) * k; };

const say = (s, type, v = 0) => s.ev.push({ type, v, x:s.x, y:s.y, z:s.z });
const bounce = (s, hole, h, rnd) => {   // rnd: none on even ground
  const S = G.SURF[hole.surf(s.x, s.z)]; let [gx, gz] = hole.grad(s.x, s.z); s.y = h + R; if (rnd) { gx += (rnd() + rnd() - 1) * KICK; gz += (rnd() + rnd() - 1) * KICK; }
  let l = Math.hypot(gx, 1, gz), nx = -gx / l, ny = 1 / l, nz = -gz / l;
  // Turf gives: a fast ball digs a mark whose face leans back at it.
  const sp = Math.hypot(s.vx, s.vy, s.vz), hv = Math.hypot(s.vx, s.vz) || 1e-6, lean = Math.min(.3, .27 * sp / 18.6 * Math.atan2(-s.vy, hv) / .77) * .8;
  if (s.vy < 0) { nx -= s.vx / hv * lean; nz -= s.vz / hv * lean; l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; }
  const vn = s.vx * nx + s.vy * ny + s.vz * nz; if (vn >= 0) return;
  const e = S.e * (vn < -20 ? .3 : 1 + .035 * vn);
  // Grass and sand take forward speed as the ball digs in, more the harder it lands. Spin is untouched, so it can then bite.
  const keep = 1 - S.grab * (.45 + .55 * Math.min(1, -vn / 14));
  s.vx = vn * nx + (s.vx - vn * nx) * keep; s.vy = vn * ny + (s.vy - vn * ny) * keep; s.vz = vn * nz + (s.vz - vn * nz) * keep;
  const bite = s.bite; if (bite) { s.bite = 0; s.on = [s.vx / hv, s.vz / hv]; s.wx *= 1 + bite; s.wy *= 1 + bite; s.wz *= 1 + bite; }
  // Slip at the contact point, spin included.
  const tx = s.vx - vn * nx - R * (s.wy * nz - s.wz * ny), ty = s.vy - vn * ny - R * (s.wz * nx - s.wx * nz), tz = s.vz - vn * nz - R * (s.wx * ny - s.wy * nx);
  const slip = Math.hypot(tx, ty, tz) || 1e-6, j = Math.min(2 / 7 * slip, S.mu * (1 + e) * -vn) / slip * (bite ? G.lerp(1, SKID, bite / BITE) : 1);
  s.vx += -(1 + e) * vn * nx - j * tx; s.vy += -(1 + e) * vn * ny - j * ty; s.vz += -(1 + e) * vn * nz - j * tz;
  const q = 5 / (2 * R) * j;        // friction also turns the spin
  s.wx += q * (ny * tz - nz * ty); s.wy += q * (nz * tx - nx * tz); s.wz += q * (nx * ty - ny * tx);
  say(s, 'bounce', -vn);
  const out = s.vx * nx + s.vy * ny + s.vz * nz;
  if (out < .55) {                  // it stays down: the spin that is left turns into roll, or takes speed away
    const f = 2 / 7 * Math.max(0, 1 - 3.5 * j); s.vx -= f * tx; s.vz -= f * tz; s.mode = 'roll'; s.vy = 0; s.back = !!s.on && s.vx * s.on[0] + s.vz * s.on[1] < 0;
  }
};

G.step = (s, dt, hole, wind, rnd, easy) => {
  s.t += dt; const pin = hole.pin, px = s.x, pz = s.z;
  if (s.mode === 'air') {
    air(s, dt, wind);
    const h = hole.hAt(s.x, s.z), lv = hole.level(s.x, s.z);
    if (h > lv + .1) s.dry = { x:s.x, z:s.z };
    if (hole.out(s.x, s.z)) { s.mode = 'rest'; return; }
    if (s.y - R <= Math.max(h, lv)) {
      if (h < lv) { s.y = lv; say(s, 'splash', Math.hypot(s.vx, s.vy, s.vz)); s.mode = 'water'; return; }
      bounce(s, hole, h, easy ? null : rnd);
    }
    if (s.y - pin.y < 2.2 && Math.hypot(s.x - pin.x, s.z - pin.z) < .035 && !s.hitPin) {
      s.hitPin = 1; say(s, 'pin'); s.vx *= -.18; s.vz *= -.18; s.vy *= .4; s.bite = 0; s.wx *= .2; s.wy *= .2; s.wz *= .2;   // the stick takes the spin too
    }
    if (Math.hypot(s.x - pin.x, s.z - pin.z) < G.CUP_R && s.y - pin.y < R * 1.3 && Math.hypot(s.vx, s.vz) < 2.2) { s.mode = 'cup'; say(s, 'cup'); return; }
    for (const t of hole.treesAt(s.x, s.z)) {
      const dx = s.x - t.x, dz = s.z - t.z, q = dx * dx + dz * dz; if (q > t.r * t.r) continue;
      const u = (s.y - t.y) / t.h; if (u < 0 || u > 1) continue;
      if (q < .1 && !(s.trunk > s.t)) { const d = Math.sqrt(q) || 1, vn = (s.vx * dx + s.vz * dz) / d; if (vn < 0) { s.vx -= 1.5 * vn * dx / d; s.vz -= 1.5 * vn * dz / d; s.vx *= .6; s.vz *= .6; s.trunk = s.t + .2; say(s, 'wood'); } }
      const lo = t.pine ? .22 : .3, w = t.pine ? 1.05 - u : Math.sqrt(Math.max(0, 1 - ((u - .65) / .36) ** 2));
      if (u > lo && Math.sqrt(q) < t.r * w && rnd() < Math.hypot(s.vx, s.vy, s.vz) * dt * .2) {
        const f = .3 + rnd() * .4; s.vx = s.vx * f + (rnd() - .5) * 4; s.vz = s.vz * f + (rnd() - .5) * 4; s.vy *= f; s.wx *= .3; s.wy *= .3; s.wz *= .3; say(s, 'leaves');
      }
    }
  } else if (s.mode === 'roll') {
    const [gx, gz] = hole.grad(s.x, s.z), S = G.SURF[hole.surf(s.x, s.z)], v = Math.hypot(s.vx, s.vz), pull = g * 5 / 7 * Math.hypot(gx, gz), slow = s.back ? BACK : 0;
    if (v < .035 && pull <= (S.roll + slow) * 1.05) { s.mode = 'rest'; return; }
    s.vx -= g * 5 / 7 * gx * dt; s.vz -= g * 5 / 7 * gz * dt;
    if (v > 1e-4) { const f = Math.max(0, 1 - (slowing(S, v) + slow) / v * dt); s.vx *= f; s.vz *= f; }
    if (!easy && (s.run = (s.run || 0) + v * dt) > EACH) { s.run = 0; knock(s, v, S.bump, rnd); }
    s.x += s.vx * dt; s.z += s.vz * dt;
    const h = hole.hAt(s.x, s.z), lv = hole.level(s.x, s.z); s.y = h + R;
    if (h > lv + .1) s.dry = { x:s.x, z:s.z };
    if (hole.out(s.x, s.z)) { s.mode = 'rest'; return; }
    if (h < lv - .02) { say(s, 'splash', 2); s.mode = 'water'; return; }
    if (s.t > 90) { s.mode = 'rest'; return; }
    // The cup: how close the path passes and how fast decides drop or lip-out.
    const cup = G.CUP_R * (easy ? 1.45 : 1), dx = s.x - px, dz = s.z - pz, l = Math.hypot(dx, dz);
    if (l > 0 && !s.lip) {
      const t = G.clamp(((pin.x - px) * dx + (pin.z - pz) * dz) / (l * l)), b = Math.hypot(px + dx * t - pin.x, pz + dz * t - pin.z);
      if (b < cup && t < 1) {
        const max = 1.75 * (easy ? 1.25 : 1) * Math.sqrt(1 - (b / cup) ** 2);
        if (v < Math.max(max, .12)) { s.mode = 'cup'; say(s, 'cup'); return; }
        s.lip = 1; say(s, 'lip');
        const side = Math.sign((pin.x - s.x) * s.vz - (pin.z - s.z) * s.vx) || 1, a = -side * (b / cup) * Math.min(1.1, 1.6 / v), c = Math.cos(a), q = Math.sin(a), vx = s.vx;
        s.vx = (vx * c - s.vz * q) * .8; s.vz = (vx * q + s.vz * c) * .8;
      }
    }
  }
};
G.sim = (s, hole, wind, rnd = () => .5, easy, dt = 1 / 120) => { while (s.mode === 'air' || s.mode === 'roll') G.step(s, dt, hole, wind, rnd, easy); return s; };

{ // chips and splashes: find the speeds that finish at each tenth of the range on a flat green
  const flat = { pin:{ x:999, y:0, z:999 }, hAt:() => 0, level:() => -9, grad:() => [0, 0], surf:() => 'green', out:() => false, treesAt:() => [] };
  for (const c of G.CLUBS) if (c.touch) {
    const go = k => { const s = { x:0, y:R, z:0, y0:R, t:0, mode:'air', vx:0, vy:c.v * k * Math.sin(c.a), vz:-c.v * k * Math.cos(c.a), wx:c.spin * k, wy:0, wz:0, ev:[], dry:{} }; G.sim(s, flat); return -s.z; };
    c.tab = [0]; for (let p = 1; p <= 11; p++) { let a = c.tab[p - 1], b = 1; for (let i = 0; i < 11; i++) { const m = (a + b) / 2; go(m) < c.range * p / 10 ? a = m : b = m; } c.tab.push((a + b) / 2); }
  }
}

// ---- Caddie: used for the default aim, the drop after water, and computer players ----
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
G.dist = dist;
G.heading = (a, b) => Math.atan2(b.x - a.x, -(b.z - a.z));
G.pickClub = (d, surf) => {
  if (surf === 'green') return G.CLUBS.find(c => c.putter && c.range >= d * 1.25) || G.CLUBS.at(-1);
  for (let i = LAST; i > 0; i--) { const c = G.CLUBS[i]; if (c.carry * G.liePower(c, surf) >= d * .985 && !(c.wood && surf === 'bunker')) return c; }
  return G.CLUBS[surf === 'tee' ? 0 : surf === 'fairway' || surf === 'semi' ? 1 : surf === 'bunker' ? 10 : 6];
};
// The power that leaves a straight chip nearest the target, slope and long grass included, and how far off it ends.
G.chipPower = (hole, ball, club, dir, surf, to = hole.pin) => {
  const bare = Object.create(hole, { pin:{ value:{ x:1e6, y:0, z:1e6 } } });   // no help from the flagstick
  let best = { p:1, left:1e9 }; const tryIt = p => { const s = G.sim(G.launch({ ...ball, dir, club, power:p, surf, hole }), bare), left = s.mode === 'water' ? 1e8 : dist(s, to); if (left < best.left) best = { p, left }; return left; };
  for (let p = .15; p < 1.04; p += .1) tryIt(p); const m = best.p; for (const q of [-.06, -.04, -.02, .02, .04, .06]) tryIt(m + q);
  const { p, left } = best; return { p, left, risk:Math.max(tryIt(p * .94), tryIt(p * 1.06)) };   // risk: how far off if the power is a little wrong
};
// Close to the green with a smooth way in, chip it. Over sand, water or long grass it takes a wedge.
G.chipClub = (hole, ball, to, surf) => {
  const d = dist(ball, to); if (d > 36 || !['fringe', 'semi', 'fairway', 'rough', 'path'].includes(surf)) return null;
  const c = G.CLUBS.find(c => c.chip && c.range * G.liePower(c, surf) >= d * 1.2); if (!c || hole.surf(to.x, to.z) !== 'green') return null;
  const q = G.chipPower(hole, ball, c, G.heading(ball, to), surf, to); return q.left < 1.5 + d * .1 && q.risk < 2 + d * .15 ? c : null;
};
// From sand close to the green: the shortest splash that gets there with some meter to spare.
G.splashClub = (hole, ball, to, surf) => {
  const d = dist(ball, to), s = hole.surf(to.x, to.z); if (surf !== 'bunker' || d > 37 || (s !== 'green' && s !== 'fringe')) return null;
  for (const c of G.CLUBS) if (c.splash && c.range >= d * 1.12) { const q = G.chipPower(hole, ball, c, G.heading(ball, to), surf, to); if (q.p < .98 && q.left < 1.5 + d * .12) return c; }
  return null;
};
G.suggest = (hole, ball, far1 = 1) => {   // sensible target and club for wherever the ball lies. far1: how far the player hits it, against the usual
  const surf = hole.surf(ball.x, ball.z), D = dist(ball, hole.pin), far = G.pickClub(999, surf), reach = far.carry * far1 * G.liePower(far, surf);
  let to = hole.pin;
  if (D > reach + 4 && surf !== 'green') {
    let best = -1; const L = hole.line();
    for (let k = 1; k < L.length; k++) for (let t = 0; t <= 1; t += .02) {
      const p = { x:G.lerp(L[k - 1][0], L[k][0], t), z:G.lerp(L[k - 1][1], L[k][1], t) }, sf = hole.surf(p.x, p.z), d = dist(ball, p);
      if (d > reach + 5 || d < 30 || (sf !== 'fairway' && sf !== 'green')) continue;
      const gain = D - dist(p, hole.pin); if (gain > best) { best = gain; to = p; }
    }
  }
  return { dir:G.heading(ball, to), club:G.chipClub(hole, ball, to, surf) || G.splashClub(hole, ball, to, surf) || G.pickClub(dist(ball, to) / far1, surf), to };
};
G.drop = (hole, ball, from) => {    // nearest dry spot, no nearer the hole
  const D = dist(ball, hole.pin);
  for (let q = 0; q < 60; q += 1.5) for (let k = 0; k < 24; k++) {
    const a = k * .2618, p = { x:ball.x + Math.cos(a) * q, z:ball.z + Math.sin(a) * q }, s = hole.surf(p.x, p.z), [u, v] = hole.grad(p.x, p.z);
    if (dist(p, hole.pin) >= D - .5 && hole.fit(p.x, p.z) && !['water', 'bunker', 'green'].includes(s) && Math.hypot(u, v) < .3) return p;
  }
  return { x:from.x, z:from.z };
};
const worth = (hole, p, D = dist(p, hole.pin)) => { // rough count of strokes still needed
  const s = hole.surf(p.x, p.z);
  if (s === 'green') return 1 + G.smooth(.4, 11, D) * .95 + D * .012;
  return 2.25 + D / 175 + ({ fairway:0, tee:0, fringe:-.1, semi:.05, rough:.25, deep:.5, woods:.7, path:.1, bunker:.4 }[s] || 0);
};
// A ball this close to the hole, in metres, is tapped in without the player: a stroke that is known to drop, chance (seed) and all. easy: as on the Novice level. sure: no chance in the stroke itself.
G.TAP = .3;
G.tapin = (hole, ball, easy, sure) => {
  const d = dist(ball, hole.pin); if (d > G.TAP || hole.surf(ball.x, ball.z) !== 'green') return null; const club = G.CLUBS.find(c => c.putter), a = G.heading(ball, hole.pin);
  for (const over of [.35, .5, .7, .9, .2, 1.2, 1.6]) for (const i of [0, 1, -1, 2, -2, 3, -3, 5, -5, 7, -7]) { const o = { club, dir:a + i * .04, power:(d + over) / club.range, err:0, seed:7 }, r = G.rng(o.seed); if (G.sim(G.launch({ ...ball, ...o, surf:'green', hole, rnd:sure ? () => .5 : r }), hole, null, r, easy, 1 / 240).mode === 'cup') return o; }
  return null;                      // too steep: the player putts
};
G.think = (...a) => { const g = G.ponder(...a); let r; while (!(r = g.next()).done); return r.value; };
G.ponder = function* (hole, ball, wind, rnd, skill, me = G.RIVALS[0]) {  // a computer player's shot, worked out in small steps so the picture never waits
  const surf = hole.surf(ball.x, ball.z), len = me.len, carry = Math.pow(len, 1.4), sug = G.suggest(hole, ball, carry), D = dist(ball, hole.pin); let best = { v:99 };
  const own = surf === 'green' ? me.putt : sug.club.touch || D < 45 ? me.short : me.long;
  const ideas = [], n = r => (r() + r() + r() - 1.5) * skill * own, wide = surf === 'green' ? .012 : .02;
  const value = (o, r) => { const s = G.sim(G.launch({ ...ball, ...o, len, surf, hole, rnd:r }), hole, wind, r);
    return s.mode === 'cup' ? 0 : s.mode === 'water' ? 1.3 + worth(hole, s.dry) : hole.oob(s.x, s.z) ? 2.2 + worth(hole, ball) : worth(hole, s); };
  const attempt = (club, dir, power, curve = 0, height = 0) => { const o = { club, dir, power, curve, height }, v = value(o, surf === 'green' ? () => .5 : G.rng(7)); ideas.push({ ...o, v }); if (v < best.v) best = ideas.at(-1); };
  if (surf === 'green') {
    const club = sug.club, a0 = G.heading(ball, hole.pin), p0 = (D + .35) / club.range;
    for (const k of [1, .85, 1.15, .7, 1.3, 1.5]) for (let i = -9; i <= 9; i++) yield attempt(club, a0 + i * Math.min(.03, .05 / Math.max(D, .5) + .012), Math.min(1, p0 * k));
  } else for (const di of [0, -1, 1]) {
    if (sug.club.touch && di > 0) continue; const c = sug.club.touch ? di ? G.CLUBS[LAST] : sug.club : G.CLUBS[G.clamp(sug.club.i + di, 0, LAST)]; if (c.wood && surf === 'bunker') continue;
    const need = dist(ball, sug.to) / (c.carry * (c.touch ? 1 : carry) * G.liePower(c, surf));
    for (const a of [-.07, -.035, 0, .035, .07]) for (const k of c.touch ? [1.3, 1.15, 1, .87, .75] : [1, .93, .86, .78]) yield attempt(c, sug.dir + a, G.clamp(need * k, .04, 1));
  }
  if (surf !== 'green' && hole.treesAt(ball.x, ball.z).length && best.v > worth(hole, ball) - .75) {   // no way forward: look all round for a way out of the trees
    for (const i of [3, 6, 9]) for (let a = -8; a <= 8; a++) for (const k of [.22, .4, .65]) yield attempt(G.CLUBS[i], sug.dir + a * .19, k, 0, i === 3 ? -1 : 0);   // the long iron low, under the branches
  }
  if (surf !== 'green' && D > 60 && me.moves.length) for (const o of ideas.sort((a, b) => a.v - b.v).slice(0, 3)) if (!o.club.touch && !o.height) for (const [c, h] of me.moves) {   // the same shot, shaped
    yield attempt(o.club, o.dir, G.clamp(o.power * o.club.carry / G.shape(o.club, c, h).carry, .04, 1), c, h); ideas.at(-1).v -= me.fond; }
  // Off the green, play the best few ideas again with human error and keep the one that holds up.
  if (surf !== 'green') { best = { v:99 }; for (const o of ideas.sort((a, b) => a.v - b.v).slice(0, 6)) { let v = 0; for (let k = 0; k < 6; k++) { yield; const r = G.rng(k * 13 + 3), m = () => n(r) * me.care; v += value({ ...o, dir:o.dir + m() * wide, power:G.clamp(o.power * (1 + m() * .06), .02, 1.05), err:m() * .45 * G.tempo(o.power).rate }, r) / 6; } if (o.curve || o.height && me.moves.length) v -= me.fond; if (v < best.v) best = { ...o, v }; } }
  const power = G.clamp((best.power ?? .8) * (1 + n(rnd) * .06), .02, 1.05);
  return { ...best, club:best.club || sug.club, dir:(best.dir ?? sug.dir) + n(rnd) * wide, power, err:G.clamp(n(rnd) * .45 * G.tempo(power).rate, -1, 1) };
};
}
