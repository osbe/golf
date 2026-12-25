// The round: turns, swing timing, cameras, panels, saving.
{
const $ = id => document.getElementById(id), S = G.scene, Go = G.golfer, body = document.body;
const { clamp, lerp, smooth, dist } = G, V = (x, y, z) => new THREE.Vector3(x, y, z);
const store = { get:k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set:(k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const LEVELS = [['Novice', 'No wind, and every shot flies straight. The blue tick shows the power that reaches the pin.', 0], ['Amateur', 'Snap timing matters: early hooks, late slices. Swing into the red for extra length, but it comes down fast. No wind.', .2], ['Professional', 'Wind that changes from hole to hole, and a tight snap.', .135]];
const MODES = [['Strokes', 'Fewest strokes over the round wins.'], ['Match play', 'Two players. Each hole is won, lost or halved, and the most holes wins. It ends when the lead can no longer be caught.'], ['Skins', 'Two to four players. Win a hole outright to take its skin. A tied hole carries its skin over to the next.'], ['Tournament', 'One to four people against all six computer players, 18 holes a round. The lowest total wins, and a tie for first goes to a playoff on the 18th.'], ['Blekinge Tour', 'One to four people against all six computer players on every course in Blekinge, four rounds on each. The most points at the end wins.']];
const EVENTS = [1, 2, 4], many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const ROUNDS = [['18 holes', 0, 18], ['Front 9', 0, 9], ['Back 9', 9, 18], ['One hole', 0, 1]];
const set = Object.assign({ names:['Player 1', 'Player 2', 'Player 3', 'Player 4'], kinds:['human', 'human', 'off', 'off'], solo:0, foes:[0], foeMode:0, last:null, level:0, mode:0, course:1, tee:1, round:0, days:0, one:0, sky:0, units:'m', sound:1, again:1, qual:matchMedia('(pointer:coarse)').matches ? 1 : 2 }, store.get('islands-settings'));
if (!G.COURSES[set.course] || G.COURSES[set.course].gone) set.course = 1;
G.need(set.course).catch(() => {});   // start fetching at once. start() waits for it, and says so if it fails
const course = () => G.COURSES[(R ? R.course : set.course) || 0];
let R = null, hole = null, phase = 'menu', P = null, st = null, clubs = G.CLUBS, club, dir = 0, wind = { x:0, z:0 }, surf = 'tee', t = 0, sw = null, held = false, acc = 0, base = null, lastHole = -1;

// ---- Words and numbers ----
const D = m => set.units === 'yd' ? Math.round(m * G.YD) + ' yd' : Math.round(m) + ' m';
const near = m => m > 27 ? D(m) : set.units === 'yd' ? (m * 3.2808 < 10 ? (m * 3.2808).toFixed(1) : Math.round(m * 3.2808)) + ' ft' : m.toFixed(1) + ' m';
const rel = n => n ? (n > 0 ? '+' : '−') + Math.abs(n) : 'E';
const done = p => p.scores.filter(s => s != null).length, parOf = (r, i) => G.COURSES[r.course || 0].holes[r.holes[i]].par;
const farOf = (r, n) => G.COURSES[r.course || 0].holes[n].far?.[r.tee ?? 1] || 0;   // metres from the tee, if the course has them
const toPar = (p, r = R) => p.scores.reduce((a, s, i) => s == null ? a : a + s - parOf(r, i), 0);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), B = G.book;
let toastT; const toast = (m, red, ms = 2300) => { const e = $('toast'); e.textContent = m; e.className = 'on' + (red ? ' red' : ''); clearTimeout(toastT); toastT = setTimeout(() => e.className = '', ms); };
const save = hit => B.save(R, hit), N = G.net;

// ---- Camera ----
const cam = { p:V(0, 2, 6), l:V(0, 1, -10), tp:V(0, 2, 6), tl:V(0, 1, -10) };
const ahead = (o, f, s = 0) => [o.x + Math.sin(dir) * f + Math.cos(dir) * s, o.z - Math.cos(dir) * f + Math.sin(dir) * s];
const behind = () => {
  const b = P.ball, h = hole.hAt(b.x, b.z), tall = S.cam.aspect < 1, back = (club.putter ? 3.9 : 5.1) * (tall ? 1.18 : 1), [x, z] = ahead(b, -back, club.putter ? .1 : .15), [u, v] = ahead(b, 14);
  cam.tp.set(x, Math.max(h, hole.hAt(x, z)) + (club.putter ? 1.45 : 1.72), z); const g = club.putter ? hole.hAt(...ahead(b, 6)) : h; cam.tl.set(u, h + (tall ? -1.4 : -.35) - (cam.tp.y - h - (club.putter ? 1.45 : 1.72)) * 2.2 + clamp((g - h) * 1.5, -1, 1), v);
};
const stayOn = b => {                // turn only as much as it takes to keep the ball in the picture, so the player stays in it too
  const p = cam.p, half = S.cam.fov * Math.PI / 360, ang = v => { const d = Math.hypot(v.x - p.x, v.z - p.z); return [Math.atan2(v.x - p.x, p.z - v.z), Math.atan2(v.y - p.y, d), d]; }, [y0, p0] = ang(cam.l0), [y1, p1, d] = ang(b);
  const off = (Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0))), my = Math.atan(Math.tan(half) * S.cam.aspect) * .6, mp = half * .6, y = y0 + off - clamp(off, -my, my), q = p0 + (p1 - p0) - clamp(p1 - p0, -mp, mp);
  return V(p.x + Math.sin(y) * d, p.y + Math.tan(q) * d, p.z - Math.cos(y) * d);
};
const snap = () => { cam.p.copy(cam.tp); cam.l.copy(cam.tl); };
let carry = null;                   // where a drive on a par 4 or 5 first came down: its distance stands there for a moment
const film = dt => {
  if (body.dataset.phase !== phase) body.dataset.phase = phase;   // the style sheet shows what this phase needs
  if (phase === 'menu' || phase === 'intro') {
    const g = hole.pin; if (phase === 'menu') { const a = t * .025 + 2.3, r = 62; cam.p.set(g.x + Math.sin(a) * r, g.y + 30 + 3 * Math.sin(t * .05), g.z + Math.cos(a) * r); cam.l.set(g.x + Math.sin(a + 1.75) * 12, g.y + 2, g.z + Math.cos(a + 1.75) * 12); }
    else { const k = clamp(t / 5.2), e = k * k * (3 - 2 * k); behind();
      { const l = hole.line(), len = l.map((p, i) => i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), all = len.reduce((x, y) => x + y); let s = clamp(1 - e) * (all - 22), i = 1; while (i < l.length - 1 && s > len[i]) s -= len[i++]; const f = s / len[i]; cam.p.set(lerp(l[i - 1][0], l[i][0], f), 0, lerp(l[i - 1][1], l[i][1], f)); }
      cam.p.y = Math.max(hole.level(cam.p.x, cam.p.z), hole.hAt(cam.p.x, cam.p.z)) + lerp(8, 1.8, smooth(.6, 1, e)) + Math.sin(e * Math.PI) * 22;
      cam.l.set(g.x, g.y, g.z).lerp(cam.tl, smooth(.5, 1, e)); cam.p.lerp(cam.tp, smooth(.8, 1, k)); if (k >= 1) turn(); }
  } else if (phase === 'watch') snap();
  else if (phase === 'replay') { if (reel) filmReplay(dt); }
  else {
    let kp = 5, kl = 6;
    if (phase === 'flight' || phase === 'rest') {
      const b = V(st.x, st.y, st.z), hv = Math.hypot(st.vx, st.vz), D0 = Math.hypot(st.x - st.x0, st.z - st.z0);
      if (st.putt || st.chip || st.plan < 22) { cam.tl.copy(b).lerp(V(hole.pin.x, hole.pin.y, hole.pin.z), .35); if (D0 > 3) { const k = clamp((D0 - 3) / D0) * .75; cam.tp.set(lerp(cam.b0.x, b.x, k), 0, lerp(cam.b0.z, b.z, k)); cam.tp.y = hole.hAt(cam.tp.x, cam.tp.z) + 1.4; } kp = 1.6; kl = 3; }
      else {
        // stay with the player until the ball starts to fall, then go after it
        cam.tl.copy(b); kl = 9; if (cam.go || st.t > 1.6 && (st.vy < -2 || st.t > 3.4 || held || st.mode !== 'air')) cam.go += dt;
        const w = 1 - smooth(0, .9, cam.go); if (w) cam.tl.lerp(stayOn(b), w);
        if (cam.go) { const dx = st.x - st.x0, dz = st.z - st.z0, l = Math.hypot(dx, dz) || 1, low = st.vy < 0 ? clamp(1 - (st.y - hole.hAt(st.x, st.z)) / 25) : 0, back = lerp(20, 8.5, low);
          cam.tp.set(b.x - dx / l * back - dz / l * back * .28, 0, b.z - dz / l * back + dx / l * back * .28); cam.tp.y = Math.max(Math.max(hole.level(cam.tp.x, cam.tp.z), hole.hAt(cam.tp.x, cam.tp.z)) + lerp(5, 2.4, low), b.y + lerp(4.5, 1.8, low)); kp = lerp(.4, 3, smooth(0, 1, cam.go)); }
        else cam.tp.copy(cam.p);
      }
      if (st.mode === 'water') cam.tp.copy(cam.p);
    }
    else behind();
    cam.p.lerp(cam.tp, 1 - Math.exp(-dt * kp)); cam.l.lerp(cam.tl, 1 - Math.exp(-dt * kl));
    const f = Math.max(hole.level(cam.p.x, cam.p.z), hole.hAt(cam.p.x, cam.p.z)) + .6; if (cam.p.y < f) cam.p.y = f;
  }
  S.cam.position.copy(cam.p); S.cam.up.set(0, 1, 0); S.cam.lookAt(cam.l);
  if (carry) { const e = $('carry'), v = V(carry.x, carry.y + .5, carry.z).project((S.cam.updateMatrixWorld(), S.cam)), a = clamp(carry.t / .15) * (1 - smooth(1.2, 2.2, carry.t)) * smooth(1, .7, Math.abs(v.x)) * smooth(-.75, -.45, v.y); carry.t += dt;
    if (carry.t > 2.2 || !['flight', 'rest'].includes(phase)) carry = null; e.hidden = !carry || v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1; e.style.opacity = a; e.style.left = (v.x + 1) * 50 + '%'; e.style.top = (1 - v.y) * 50 + '%'; }
};

// ---- Map ----
const drawBase = function* () {
  const { m, w, d } = S.mask, c = document.createElement('canvas'); c.width = w; c.height = d; const x = c.getContext('2d'), im = x.createImageData(w, d);
  for (let i = 0; i < m.length; i += 4) { if (i / 4 % w === 0) yield i / m.length; const X = hole.x0 + (i / 4 % w + .5) / w * hole.w, Z = hole.z0 + ((i / 4 / w | 0) + .5) / d * hole.d, h = hole.ditchD(X, Z) < .3 ? -1 : hole.over(X, Z), q = v => (v / 255 - .5) * 16; let r = [29, 90, 114];
    if (h < 0) r = h > -1.2 ? [52, 128, 146] : r; else { r = q(m[i + 1]) < 0 ? [150, 205, 104] : q(m[i + 2]) < 0 ? [238, 222, 176] : q(m[i]) < 0 || q(m[i + 3]) < 0 ? [112, 165, 66] : hole.pathD(X, Z) < 0 ? [176, 164, 138] : [66, 104, 44]; const k = 1 + hole.grad(X, Z)[0] * 1.6; r = r.map(v => v * clamp(k, .7, 1.25)); }
    im.data.set([...r, 255], i); }
  x.putImageData(im, 0, 0); x.fillStyle = '#1f4a24cc'; for (const q of hole.trees) { x.beginPath(); x.arc((q.x - hole.x0) / hole.w * w, (q.z - hole.z0) / hole.d * d, q.r / .6 * .8, 0, 7); x.fill(); } base = c;
};
let MX;
const drawMap = () => {
  const c = $('map'), big = c.classList.contains('big'), W = big ? 440 : 220, H = W * 2; if (c.width !== W) { c.width = W; c.height = H; } const x = c.getContext('2d');
  const s = Math.min(W / hole.w, H / hole.d), ox = (W - hole.w * s) / 2, oz = (H - hole.d * s) / 2, m = (X, Z) => [ox + (X - hole.x0) * s, oz + (Z - hole.z0) * s]; MX = { s, ox, oz, W };
  x.fillStyle = '#35552a'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(base, ox, oz, hole.w * s, hole.d * s); const u = big ? 2 : 1.6;
  const dot = (X, Z, r, f, q) => { x.beginPath(); x.arc(...m(X, Z), r * u, 0, 7); x.fillStyle = f; x.fill(); if (q) { x.strokeStyle = q; x.lineWidth = u; x.stroke(); } };
  if (P && phase !== 'intro' && phase !== 'menu') {
    if (phase === 'aim') { const a = ahead(P.ball, Math.min(25, dist(P.ball, hole.pin))); x.strokeStyle = '#fff'; x.lineWidth = 1.4 * u; x.setLineDash([5 * u, 4 * u]); x.beginPath(); x.moveTo(...m(P.ball.x, P.ball.z)); x.lineTo(...m(...a)); x.stroke(); x.setLineDash([]); }
    for (const p of [...R.players, ...(R.field || []).filter(f => f.net && f.ball && f.scores.length === R.i)]) if (!p.holed && p !== P && p.strokes) dot(p.ball.x, p.ball.z, 2.2, Go.KIT[p.kit][0], '#0008');
    const b = S.ball.position; dot(b.x, b.z, 3, '#fff', '#0009');
    if (spot && phase === 'aim') { const [X, Y] = m(spot.x, spot.z); x.strokeStyle = '#ffd23e'; x.lineWidth = 1.2 * u; x.beginPath(); x.arc(X, Y, 4 * u, 0, 7); x.moveTo(X - 7 * u, Y); x.lineTo(X + 7 * u, Y); x.moveTo(X, Y - 7 * u); x.lineTo(X, Y + 7 * u); x.stroke();
      if (big) { x.font = "600 24px 'Barlow Condensed',sans-serif"; const s = spot.text, w = x.measureText(s).width + 16, l = clamp(X - w / 2, 4, W - w - 4), t = Y > 60 ? Y - 48 : Y + 20; x.fillStyle = '#0d3a29'; x.fillRect(l, t, w, 30); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(s, l + 8, t + 16); } }
  }
  const [fx, fz] = m(hole.pin.x, hole.pin.z); x.strokeStyle = '#fff'; x.lineWidth = u; for (const l of hole.oobs || []) { x.setLineDash([2 * u, 3 * u]); x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...m(...p))); x.stroke(); x.setLineDash([]); } x.beginPath(); x.moveTo(fx, fz); x.lineTo(fx, fz - 13 * u); x.stroke(); x.fillStyle = '#d3122e'; x.beginPath(); x.moveTo(fx, fz - 13 * u); x.lineTo(fx + 9 * u, fz - 10 * u); x.lineTo(fx, fz - 7 * u); x.fill();
};

// ---- Panels ----
const reach = () => club.touch ? Math.min(club.range * G.liePower(club, surf), dist(P.ball, hole.pin)) : club.putter ? Math.min(club.range, dist(P.ball, hole.pin)) : G.shape(club, bend, high).carry * G.liePower(club, surf) * (P.cpu ? Math.pow(G.RIVALS[P.rival || 0].len, 1.4) : 1);
const hud = () => {
  $('holeNo').textContent = hole.n + 1; $('holeName').textContent = hole.name; $('holeInfo').textContent = `Par ${hole.par}, ${D(hole.length)}`;
  const sp = Math.hypot(wind.x, wind.z); $('windV').textContent = sp < .3 ? 'Calm' : set.units === 'yd' ? Math.round(sp * 2.237) + ' mph' : sp.toFixed(1) + ' m/s'; $('arrow').style.opacity = sp < .3 ? .25 : 1;
  if (!P) return;
  body.toggleAttribute('data-solo', R.players.length === 1); body.toggleAttribute('data-tour', R.mode === 3); leaders(); body.toggleAttribute('data-calm', sp < .3); body.toggleAttribute('data-small', !!(club.putter || club.touch));
  $('pName').textContent = P.rival == null ? P.name : P.name.replace(/ \D\S*/, ''); hudScore();
  $('pShot').textContent = `Shot ${P.strokes + 1}, ${G.SURF[surf].label.toLowerCase()}`;
  const d = dist(P.ball, hole.pin), up = hole.pin.y - hole.hAt(P.ball.x, P.ball.z); $('pinD').textContent = near(d); $('pinH').textContent = Math.abs(up) < .05 ? 'Level' : (set.units === 'yd' ? (surf === 'green' ? Math.round(Math.abs(up) * 39.37) + ' in' : Math.round(Math.abs(up) * 3.28) + ' ft') : Math.abs(up).toFixed(Math.abs(up) < 3 ? 2 : 0) + ' m') + (up > 0 ? ' up' : ' down');
  $('clubN').textContent = club.name; const small = club.putter || club.touch, lie = G.liePower(club, surf), r = small ? club.range * (club.touch ? lie : 1) : reach(); $('clubD').textContent = small ? near(r) + ' at full' + (club.touch && lie < .99 ? `, ${Math.round(lie * 100)}%` : '') : D(r) + (lie < .99 ? `, ${Math.round(lie * 100)}%` : ' carry');
  for (let i = 1; i < 5; i++) $('t' + i).textContent = small ? near(r * i / 4) : D(r * i / 4);
  const pin = club.touch ? (R.level === 0 ? G.chipPower(hole, P.ball, club, G.heading(P.ball, hole.pin), surf).p : 1) : small ? (d + clamp(up * 11, -d * .5, d) + .3) / r : d / r; $('mPin').hidden = !(R.level === 0 && pin < 1.08); $('mPin').style.bottom = pct(pin);
  $('mSnap').hidden = $('tS').hidden = !!club.putter || R.level === 0; $('mSnap').style.bottom = pct(SN); $('mOver').hidden = small || R.level === 0;
  $('meter').classList.toggle('sand', !!club.splash); $('tH').hidden = $('tT').hidden = !club.splash || R.level === 0; $('tS').textContent = club.splash ? 'Clean' : 'Snap';
};
const ease = () => club.touch ? 1.6 : 1 - .12 * (Math.abs(bend) + Math.abs(high));   // chips and splashes forgive more on the snap, shaped shots less
const SN = G.SNAP, LOW = .36, TALL = 1.12 + LOW, pct = v => (v + LOW) / TALL * 100 + '%';   // LOW: room under zero, enough to show a late snap
let dir0 = 0;                       // where this shot started out facing
const aimHud = () => {
  const from = R.level ? dir0 : G.heading(P.ball, hole.pin), off = Math.atan2(Math.sin(dir - from), Math.cos(dir - from)), a = Math.abs(off * 57.3); $('aimD').textContent = a < .1 ? R.level ? 'Straight' : 'At pin' : a.toFixed(1) + '° ' + (off < 0 ? 'left' : 'right');
  $('arrow').setAttribute('transform', `rotate(${(Math.atan2(wind.x, -wind.z) - dir) * 57.296})`);
  const up = d => { const [x, z] = ahead(P.ball, d); return [x, Math.max(hole.level(x, z), hole.hAt(x, z)) + .03, z]; };
  { const a = up(3.25), b = up(3.55); S.aim.position.set(...up(3.4)); S.aim.rotation.set(Math.atan2(b[1] - a[1], .3), -dir, 0, 'YXZ'); }
  const human = !P.cpu;
  S.aim.visible = human && !club.putter; S.pline.visible = human && !!club.putter;
  if (club.putter) { const L = Math.min(3, reach()), h0 = hole.hAt(P.ball.x, P.ball.z), h1 = hole.hAt(...ahead(P.ball, L)); S.pline.position.set(P.ball.x, h0 + .012, P.ball.z); S.pline.rotation.set(Math.atan2(h1 - h0, L), -dir, 0, 'YXZ'); S.pline.scale.set(1, 1, L); }
  Go.place(P.ball.x, P.ball.z, dir + G.shape(club, bend, high).start, hole); drawMap();   // stand to where a shaped shot starts
};
const useClub = i => { club = clubs[i]; Go.setClub(club); setPeg(); hud(); aimHud(); shapeHud(); };

// ---- Shape: draw or fade, low or high ----
let bend = 0, high = 0;             // -1 draw .. 1 fade, -1 low .. 1 high. Straight again for every shot
const shapeName = (b, h) => [['Low', '', 'High'][h + 1], ['draw', h ? '' : 'Straight', 'fade'][b + 1]].filter(Boolean).join(' ').replace(/^./, c => c.toUpperCase());
const arc = (b, h) => { const y = 9 - h * 5; return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29Q${16 - b * 13} ${(29 + y) / 2} 16 ${y}"/><path d="M${16 - 4 - b * 2.5} ${y + 5 - b * 2}L16 ${y}L${16 + 4 - b * 2.5} ${y + 5 + b * 2}"/></svg>`; };
const phone = matchMedia('(max-width:820px),(max-height:560px)');   // as in the style sheet: there, tools sit behind a button and the aim arrows come out when you start to aim
const more = on => { $('bMore').setAttribute('aria-expanded', !!on); $('tools').classList.toggle('open', !!on); }, nudge = on => $('aimBox').classList.toggle('open', !!on);
const shapes = on => { $('shapes').hidden = !on; $('bShape').setAttribute('aria-expanded', !!on); };
const shapeHud = () => { const no = !!(club.touch || club.putter); $('bShape').disabled = no; if (no || P.cpu) shapes(false); $('shapeN').textContent = no ? 'None' : shapeName(bend, high); $('shapeI').innerHTML = arc(no ? 0 : bend, no ? 0 : high); $('bShape').classList.toggle('on', !no && !!(bend || high)); for (const b of $('shapes').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.b === bend && +b.dataset.h === high); };
const setShape = (b, h) => { if (phase !== 'aim' || P.cpu || club.touch || club.putter) return; b = clamp(b, -1, 1); h = clamp(h, -1, 1); if (b === bend && h === high) return; bend = b; high = h; G.audio.play('tick'); hud(); aimHud(); shapeHud(); };
$('shapes').innerHTML = '<i></i><span>Draw</span><span>Straight</span><span>Fade</span>' + [1, 0, -1].map(h => `<span>${['Low', 'Normal', 'High'][h + 1]}</span>` + [-1, 0, 1].map(b => `<button data-b="${b}" data-h="${h}" aria-label="${shapeName(b, h)}">${arc(b, h)}</button>`).join('')).join('');
const setPeg = () => { const b = P.ball, tee = surf === 'tee' && !P.strokes, y = hole.hAt(b.x, b.z), lift = tee ? (club.wood ? .035 : .012) : surf === 'deep' ? -.006 : 0; S.peg.visible = tee; S.peg.position.set(b.x, y + lift, b.z); S.setBall(b.x, y + lift + G.BALL_R, b.z); };
const clubStep = d => {               // through the clubs that make sense from here
  if (phase !== 'aim' || P.cpu) return; const bag = clubs.filter(c => surf === 'bunker' ? !c.chip && !c.putter : !c.splash && (surf === 'green' || surf === 'fringe' || !c.putter && !(c.chip && surf === 'tee')));
  useClub(bag[clamp(bag.indexOf(club) + d, 0, bag.length - 1)].i); G.audio.play('tick'); };

// ---- Distances on the map: tap the enlarged map to read how far a spot is from the ball ----
let spot = null;                    // the last reading
const fresh = () => { shapes(false); spot = null; S.aim.visible = phase === 'aim' && !P.cpu && !club.putter; if (phase === 'aim') { $('hint').textContent = ''; drawMap(); } };
const read = (x, z) => { spot = { x, z, text:near(dist(P.ball, { x, z })) }; G.audio.play('tick'); drawMap(); };

// ---- Turns ----
const scape = () => G.audio.scene({ shore:hole.sea != null && hole.ponds.some(p => p.sea), wind:Math.hypot(wind.x, wind.z), mood:S.mood });
const seed = () => R.seed + 977 * (R.mode === 3 ? Math.floor(R.i / 18) : 0);   // each round of a tournament has its own pins and wind
const part = function* (work, a, b) { for (const v of work) yield v && a + (b - a) * v; };      // work reports how far it has come, 0 to 1
const loading = function* (n) { const h = course().make(n, R ? seed() : 3, R ? R.tee : set.tee, true); h.crowd = R?.mode === 3 && (!R.net || R.net.fill) ? Math.min(1, .5 + .5 * R.i / Math.max(1, R.n - 1)) : 0; yield* part(h.work, 0, .1); h.course = course(); yield* part(S.loading(h, n / 17, set.sky, R ? seed() : 3), .1, .9); hole = h; scape(); yield* part(drawBase(), .9, 1); lastHole = R ? -1 : n + 100 * set.course; S.path = []; };
const windFor = (n, sd = seed()) => { const r = G.rng(sd * 13 + n * 7), a = r() * 6.283, v = R.level === 2 ? 1 + r() * r() * 9 + r() * 2 : 0; return { x:Math.sin(a) * v, z:Math.cos(a) * v }; };
const begin = resume => {
  halt(); unwind(() => mark0(N.code));
  body.className = 'intro'; phase = 'load'; P = null; hud0(); const n = R.holes[R.i], work = moving = loading(n); cover(n);
  setTimeout(async () => {
    if (moving !== work) return; if (!G.has(R.course || 0)) { $('hlP').textContent = 'Getting the course'; try { await G.need(R.course || 0); } catch { if (moving === work) { const c = G.COURSES[R.course || 0].name; menu(); say(`${c} could not be loaded. Check the connection and try again.`); } return; } if (moving !== work) return; }
    shot = reel = null; $('bAgain').hidden = $('bTv').hidden = true;
    for (let r; ;) { const t0 = performance.now(); do { r = work.next(); if (r.value) $('hlRun').style.setProperty('--at', r.value); } while (!r.done && performance.now() - t0 < 10); if (r.done) break; await rest(); if (moving !== work) return; }   // stopped: the player went back to the menu
    moving = null; wind = windFor(hole.n); scape(); if (pace.hole()) sharp();
    if (!resume || R.fresh) for (const p of R.players) Object.assign(p, { ball:{ x:0, z:0 }, strokes:0, holed:!!p.out });
    P = R.players.find(p => !p.out); club = clubs[0]; if (R.net) { R.net.at = R.i; R.net.reels = R.net.reels.filter(q => q.i >= R.i); } if (R.mode === 3) fieldOut(); dir = G.suggest(hole, { x:0, z:0 }).dir; G.crowd.lane(0, 0, dir); surf = 'tee'; Go.dress(P.kit); Go.fresh(P.kit); Go.setClub(club); Go.place(0, 0, dir, hole); Go.pose('idle', 0); setPeg(); S.aim.visible = S.pline.visible = false; S.showGrid = false; S.path = []; hud(); drawMap(); R.fresh = false; save();
    t = 0; phase = 'intro'; $('hint').textContent = 'Press anything to skip'; toast(`Hole ${hole.n + 1}, ${hole.name}` + (R.mode === 1 && R.i ? `. ${lead(R)}` : R.mode === 2 && B.skins(R).pot > 1 ? `. For ${skins(B.skins(R).pot)}` : R.mode === 3 ? tourLine() : ''), 0, 3000); if (resume) { turn(); goOn(); } film(0); S.render(0, wind); uncover();
  }, 60);
};
// What you see while a hole loads: which one it is, and a ball on its way to the flag.
const cover = n => {
  const h = G.COURSES[R.course || 0].holes[n], m = farOf(R, n); $('hlN').textContent = n + 1; $('hlT').textContent = `Loading hole ${n + 1}`; $('hlP').textContent = [`Par ${h.par}`, m && D(m), h.idx && `index ${h.idx}`].filter(Boolean).join(', ');
  $('hlRun').style.setProperty('--at', 0); $('hole').className = 'on';
};
const uncover = () => { $('hole').className = ''; };
const hud0 = () => { $('hint').textContent = ''; };
const nextUp = left => { const off = left.filter(p => !p.strokes);
  return off.length ? off.sort((a, b) => (a.last ?? 0) - (b.last ?? 0) || a.id - b.id)[0] : left.sort((a, b) => dist(b.ball, hole.pin) - dist(a.ball, hole.pin))[0]; };
const SKILL = [2.6, 1.8, 1.4];
let mind = null;                    // a computer player's thinking, a few milliseconds per frame
const turn = () => {
  const left = R.players.filter(p => !p.holed); if (!left.length) return endHole();
  P = nextUp(left);
  surf = hole.surf(P.ball.x, P.ball.z); const s = G.suggest(hole, P.ball); dir = dir0 = s.dir; club = s.club; bend = high = 0; more(false); nudge(false); phase = 'aim'; t = 0; fresh(); sw = null; acc = 0; held = false;
  body.className = P.cpu ? 'wait' : ''; Go.dress(P.kit); Go.fresh(P.kit); S.path = []; S.focus = null; S.ball.visible = true; useClub(club.i); S.growTufts(P.ball.x, P.ball.z, dir);
  S.showGrid = !P.cpu && (surf === 'green' || club.touch); $('bGrid').setAttribute('aria-pressed', S.showGrid); mark(0); meterSet(null); behind(); snap(); G.crowd.lane(P.ball.x, P.ball.z, dir, club.putter ? 0 : 1); save();
  $('bAgain').hidden = !shot || P.cpu; $('bTv').hidden = true;
  $('hint').textContent = P.cpu ? '' : done(P) || P.strokes > 1 ? '' : club.putter ? '' : (phone.matches ? 'Hold Swing' : 'Hold Swing or Space') + ', let go for power' + (R.level ? ', tap at the yellow line' : '') + (phone.matches ? '. Drag to aim' : '');
  if (club.chip && !P.cpu) $('hint').textContent = 'Chip: it lands early and rolls the rest';
  if (club.splash && !P.cpu) $('hint').textContent = 'Splash: swing big, the sand takes most of it' + (R.level ? '. Early is heavy and short, late is thin and long' : '');
  if (R.players.length > 1) toast(`${P.name} to play`, 0, 1500);
  P.plan = null; mind = P.cpu ? G.ponder(hole, P.ball, wind, Math.random, SKILL[R.level], G.RIVALS[P.rival || 0]) : null;
};
const fans = (kind, v, else_) => { if (!G.crowd.on) { if (else_) G.audio.play('clap', else_); return; } shot.fans = [kind, v, st.x, st.z]; G.crowd.react(kind, v, st.x, st.z); };   // the gallery at a tournament, or a few hands clapping
const teeClap = () => { if (phase === 'flight' && st.off && st.t > .6) { G.crowd.react('clap', st.off, P.ball.x, P.ball.z); st.off = 0; } };
const result = () => {
  wrapShot();
  const b = { x:st.x, z:st.z }, was = P.ball, L = (P.log ||= [])[R.i] ||= { p:0, g:0, x:0 }, drive = !P.strokes && hole.par > 3; P.strokes++; if (surf === 'green') L.p++; if (drive) L.f = 0;
  { const s = st.mode === 'cup' ? 'green' : st.mode === 'water' || hole.oob(b.x, b.z) ? null : hole.surf(b.x, b.z); if (!s) L.x++; else { if (s === 'green' && P.strokes <= hole.par - 2) L.g = 1; if (drive) { L.d = +dist(was, b).toFixed(1); if (s === 'fairway' || s === 'green' || s === 'fringe') L.f = 1; } } }
  if (st.mode === 'cup') {
    P.holed = true; P.scores[R.i] = P.last = P.strokes; const n = P.strokes - hole.par, w = P.strokes === 1 ? 'Hole in one!' : n <= -3 ? 'Albatross!' : ['Eagle!', 'Birdie!', 'Par', 'Bogey', 'Double bogey'][n + 2] || `${P.strokes} strokes`;
    toast(w, n < 0, 3000); { const wow = n < 0 || shot.from > 7; if (n <= 0 || wow) fans(wow ? 'cheer' : 'clap', n < -1 || P.strokes === 1 ? 1 : wow ? .85 : .6, n < 0 ? 1.4 : n ? 0 : .6); else fans('clap', .3); } P.ball = { x:hole.pin.x, z:hole.pin.z };
  } else if (st.mode === 'water') { P.strokes++; P.ball = G.drop(hole, st.dry, was); toast('In the water. One stroke penalty', 1, 2600); }
  else if (hole.oob(b.x, b.z)) { P.strokes++; P.ball = { ...was }; toast('Out of bounds. Play again with a penalty stroke', 1, 2800); }
  else {
    P.ball = b; const s = hole.surf(b.x, b.z), d = dist(b, hole.pin);
    toast(st.putt ? `${near(d)} left` : `${D(dist(was, b))}, ${G.SURF[s].label.toLowerCase()}. ${near(d)} to the pin`); if (!st.putt && s === 'green' && d < 8) fans(d < 1 ? 'cheer' : 'clap', d < 3 ? .8 : .45, d < 3 ? .7 : 0); else if (st.putt && shot.from < 5) fans('oh', .6 + .3 * (shot.from < 2.5)); else if (st.putt && d < .7) fans('clap', .3);
  }
  if (!P.holed && P.strokes >= hole.par + 7) { P.holed = true; P.scores[R.i] = P.last = P.strokes; toast(`Picked up at ${P.strokes}`, 1); }
  if (st.mode === 'cup') { if (!st.putt || shot.from > 2.5 || P.strokes < hole.par) feel('yes', 1); } else if (st.mode === 'water' || hole.oob(b.x, b.z)) feel('oh', 1); else if (st.putt && shot.from < 3) feel('oh', .8);
  if (duel()) catchUp();
  if (!P.holed && R.players.length === 1) { save(); if (R.league) G.league.note(R, { i:R.i, n:P.strokes, ball:[P.ball.x, P.ball.z], air:null }); }
  if (R.net) { N.send({ t:'shot', i:R.i, d:G.reel.pack(shot) || '' }); tellMe(); }   // the shot first, so that a friend who watches sees it before the score
  hudScore(); phase = 'rest'; t = 0; { const left = R.players.filter(p => !p.holed); if (left.length) { const b = nextUp(left).ball; S.scout(b.x, b.z, G.suggest(hole, b).dir); } }
};
const duel = () => R.mode === 1 || R.mode === 2;
const hudScore = () => { leaders(); const [text, good] = standing(R, P), b = $('pScore'); b.textContent = text; b.className = (good ? 'under' : '') + (duel() || R.team ? ' txt' : ''); };
const skins = n => n + (n === 1 ? ' skin' : ' skins');
const standing = (r, p) => {         // where a player stands, for the plate: [text, ahead]
  const me = r.players.indexOf(p); if (r.mode === 1) { const u = B.match(r).up * (me ? -1 : 1); return [u ? Math.abs(u) + (u > 0 ? ' up' : ' dn') : 'A/S', u > 0]; }
  if (r.team) { const u = B.team(r).up; return [u ? Math.abs(u) + (u > 0 ? ' up' : ' dn') : 'A/S', u > 0]; }
  if (r.mode === 2) { const n = B.skins(r).each[me]; return [skins(n), n > 0]; } const n = r.mode === 3 ? (B.board(r, parOf, live).find(e => e.p === p || p.extra && e.key === 'f' + p.rival) || { over:0 }).over : toPar(p, r); return [rel(n), n < 0];
};
const lead = r => { const m = B.match(r); return m.up ? `${r.players[m.up > 0 ? 0 : 1].name} ${Math.abs(m.up)} up` : 'All square'; };
const won = (r, p) => {              // how a finished match or skins game went for a player
  const me = r.players.indexOf(p); if (r.mode === 2) return skins(B.skins(r).each[me]); const m = B.match(r), u = m.up * (me ? -1 : 1), by = m.left ? `${Math.abs(u)} & ${m.left}` : `${Math.abs(u)} up`; return u ? (u > 0 ? 'won ' : 'lost ') + by : 'halved';
};
const catchUp = () => {              // match play and skins: whoever can no longer win or halve the hole picks up
  const low = Math.min(...R.players.map(p => p.holed ? p.scores[R.i] ?? 99 : 99)); for (const p of R.players) if (!p.holed && p.strokes >= low) { p.holed = true; p.scores[R.i] = null; p.last = low + 1; if (p.log) p.log[R.i] = null; if (p === P) toast(`${p.name} can't catch ${low} and picks up`, 1, 2600); }
};

// ---- Tournament ----
const live = new Set(); let due = [], played = 0, newsT;    // live: who in the field has finished the hole you are on. due: when the others will
const place = e => e.out ? '–' : (e.tie ? 'T' : '') + e.pos, nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'), placed = e => e.tie ? 'tied ' + nth(e.pos) : nth(e.pos);
const extra = () => R.i >= R.n && !R.net && !R.league && !R.team;      // a playoff
const fieldOut = () => {             // send the field out on this hole, and on the next so that nobody has to wait
  live.clear(); played = 0; due = []; news(''); if (extra()) return;
  for (const i of [R.i, R.i + 1]) if (i < R.n) { const sd = R.seed + 977 * Math.floor(i / 18), n = R.holes[i], w = windFor(n, sd); for (const f of R.field) if (!f.net && f.scores[i] == null) G.field.ask({ id:R.id, i, course:R.course || 0, n, seed:sd, tee:R.tee, wind:w, skill:SKILL[R.level], rival:f.rival, luck:R.seed * 131 + i * 17 + f.rival * 7919 }); }
  due = R.field.filter(f => !f.net).map(f => ({ f, at:10 + Math.random() * 55 })).sort((a, b) => a.at - b.at);
};
G.field.done = j => { if (R?.id !== j.id || R.mode !== 3) return; const f = R.field.find(q => q.rival === j.rival); if (!f) return; if (R.net) { const m = { t:'cpu', i:j.i, rival:j.rival, score:j.score }; R.net.sums.push(m); N.send(m); } else f.scores[j.i] ??= j.score; };   // over the internet the server's word counts, so that everyone sees the same scores
G.field.busy = () => ['ready', 'back', 'down', 'flight', 'replay'].includes(phase);
const news = m => { const e = $('news'); clearTimeout(newsT); if (m) { e.textContent = m; newsT = setTimeout(() => e.className = '', 5500); } e.className = m ? 'on' : ''; };
const fieldTick = dt => {            // the others finish the hole one by one while you play it
  played += dt; const q = due[0]; if (!q || played < q.at || G.field.busy() || q.f.scores[R.i] == null) return;
  due.shift(); finished(q.f, R.i, () => live.add(q.f.rival));
};
const finished = (f, i, put) => {    // news from the field. put: what makes the score count
  if (R.team) { put(); const d = f.scores[i] - parOf(R, i), what = f.scores[i] === 1 ? 'has a hole in one on' : d <= -2 ? 'makes eagle on' : d === -1 ? 'birdies' : ''; if (what) news(`${f.name.split(' ')[0]} ${what} the ${nth(R.holes[i] + 1)} for ${SIDES[+!!f.foe]}`); return leaders(); }
  const was = B.board(R, parOf, live).find(e => e.key === 'f' + f.rival); put(); const now = B.board(R, parOf, live).find(e => e.key === was.key), s = f.scores[i], d = s - parOf(R, i), who = f.net ? f.name : f.name.split(' ')[0], on = ` the ${nth(R.holes[i] + 1)}`;
  const lead = now.pos === 1 && was.pos > 1 ? now.tie ? ' and shares the lead' : ' and takes the lead' : `, now ${rel(now.over)}`;
  if (s === 1) news(`${who} has a hole in one on${on}${lead}`); else if (d <= -2) news(`${who} makes eagle on${on}${lead}`); else if (d === -1 && now.pos <= 3) news(`${who} birdies${on}${lead}`); else if (d >= 2 && was.pos <= 3) news(`${who} drops ${d} shots on${on}, now ${rel(now.over)}`); else if (f.net) news(`${who} finishes${on} in ${s}, now ${rel(now.over)}`); leaders();
};
const leaders = () => {              // the small board at the side, and your place on the plate
  const e = $('board'), on = R?.mode === 3; e.hidden = !on; $('pPos').hidden = !on || !P || extra() || !!R.team; if (!on) return;
  if (R.team) { const m = B.team(R), low = q => Math.min(...q.map(p => (R.field.includes(p) ? live.has(p.rival) : p.holed) && R.i < R.n ? p.scores[R.i] ?? 99 : 99)); e.innerHTML = `<strong>${teamLead(m)}</strong>` + m.sides.map((q, k) => `<div class="${k ? '' : 'me'}"><i></i><span>${SIDES[k]}</span><b>${low(q) < 99 ? low(q) : '–'}</b></div>`).join(''); return; }   // the best on this hole so far
  const all = B.board(R, parOf, live), show = all.slice(0, 4), me = all.find(q => q.p && q.p === P) || all.find(q => q.p); if (!show.includes(me)) show[3] = me; $('pPos').textContent = place(me);
  e.innerHTML = extra() ? `<strong>Playoff</strong>${R.players.filter(p => !p.out).map(p => `<div class="${p.cpu ? '' : 'me'}"><i></i><span>${esc(p.name)}</span><b>${p.scores[R.i] ?? ''}</b></div>`).join('')}` : `<strong>${R.n > 18 ? `Round ${Math.floor(R.i / 18) + 1} of ${R.n / 18}` : 'Leaders'}</strong>${show.map(q => `<div class="${q.p ? 'me' : ''}"><i>${place(q)}</i><span>${esc(q.name)}</span><b class="${q.over < 0 ? 'u' : ''}">${rel(q.over)}</b></div>`).join('')}`;
};
const tourLine = () => {
  if (R.team) return '. ' + (R.i ? teamLead(B.team(R)) : TEAM); if (extra()) return '. Playoff'; if (!R.i) return R.league ? '. ' + G.league.title(R.league.month) : R.tour ? `. ${TOUR}, ${R.tour.k + 1}\u00a0of\u00a0${R.tour.list.length}` : ''; const all = B.board(R, parOf), me = all.filter(e => e.p); if (me.length > 1) return `. ${all[0].tie ? 'The lead is shared' : all[0].name + ' leads'} at ${rel(all[0].over)}`;
  const gap = me[0].over - all[0].over; return `. You are ${placed(me[0])}` + (gap ? `, ${gap} behind` : '');
};
const endTour = tries => { if (R.net) return endNet();            // everyone has to be in before the board is right
  if (!extra() && R.field.some(f => f.scores[R.i] == null)) { phase = 'wait'; if (!tries) toast('Waiting for the others to finish', 0, 60000); if (tries === 80) G.field.alone(); const r = R; return setTimeout(() => R === r && phase === 'wait' && endTour((tries || 0) + 1), 150); }
  $('toast').className = ''; phase = 'card'; const po = extra(); let left = null;
  if (R.team) { R.i++; live.clear(); due = []; news(''); const m = B.team(R); hudScore(); if (m.over) { R.n = R.i; R.holes.length = R.n; R.champ = '-'; B.finish(R); if (m.up > 0) { if (G.crowd.on) G.crowd.react('cheer', 1, hole.pin.x, hole.pin.z); else G.audio.play('clap', 1.6); } } else { R.fresh = true; save(); } return card(m.over ? 'over' : 'next'); }
  if (po) { const q = R.players.filter(p => !p.out), low = Math.min(...q.map(p => p.scores[R.i])); (R.po ||= []).push(q.map(p => [p.name, p.scores[R.i]])); for (const p of q) if (p.scores[R.i] > low) p.out = true; left = R.players.filter(p => !p.out); }
  R.i++; live.clear(); due = []; news('');
  if (!po && R.i === R.n) {
    const tied = B.board(R, parOf).filter(e => e.pos === 1); if (tied.length === 1) R.champ = tied[0].key; else if (R.league) R.champ = '-';   // no playoff when everyone plays on their own
    else { for (const p of R.players) p.out = !tied.some(e => e.p === p); for (const e of tied) if (!e.p) { const f = R.field.find(q => 'f' + q.rival === e.key); R.players.push({ id:10 + f.rival, kit:f.kit, name:f.name, cpu:true, rival:f.rival, extra:true, scores:[], log:[] }); } left = R.players.filter(p => !p.out); }
  }
  const key = p => p.extra ? 'f' + p.rival : 'p' + p.id;
  if (left?.length === 1) R.champ = key(left[0]); else if (left && left.every(p => p.cpu)) { R.champ = key(left[Math.random() * left.length | 0]); }   // only computer players left: they settle it among themselves
  else if (left) R.holes.push(17);
  hudScore(); if (R.champ) { best = ''; B.finish(R); if (R.champ[0] === 'p') { if (G.crowd.on) G.crowd.react('cheer', 1, hole.pin.x, hole.pin.z); else G.audio.play('clap', 1.6); } } else { R.fresh = true; save(); } if (R.league) L.note(R, null); card(R.champ ? 'over' : 'next');
};
const table = (r, now) => {          // the leaderboard as a table
  const all = B.board(r, parOf, now), at = Math.min(r.i, r.n), days = Math.floor(at / 18), mid = r.net || at % 18 || all.some(e => e.thru > at), sum = (e, k) => e.scores.slice(k * 18, k * 18 + 18).reduce((a, b) => a + b, 0), many = r.n > 18;
  return `<div class="scroll"><table class="board"><thead><tr><th></th><th>Player</th>${many ? Array.from({ length:days }, (_, k) => `<th>R${k + 1}</th>`).join('') : ''}${mid ? `${many ? '<th>Today</th>' : ''}<th>Thru</th>` : ''}<th>Total</th></tr></thead><tbody>${all.map(e => `<tr class="${e.p ? 'me' : ''}"><td>${at || e.thru ? place(e) : ''}</td><td>${esc(e.name)}</td>${many ? Array.from({ length:days }, (_, k) => `<td>${sum(e, k)}</td>`).join('') : ''}${mid ? `${many ? `<td class="${e.today < 0 && e.thru > days * 18 ? 'u' : ''}">${e.thru > days * 18 ? rel(e.today) : '–'}</td>` : ''}<td>${(r.net ? e.thru : e.thru - days * 18) || '–'}</td>` : ''}<td class="sum${e.over < 0 ? ' u' : ''}">${rel(e.over)}</td></tr>`).join('')}</tbody></table></div>`
    + (r.po || []).map((h, k) => `<p class="sums">Playoff hole ${k + 1}: ${h.map(([n, s]) => `${esc(n)} ${esc(s)}`).join(', ')}</p>`).join('');
};
const champLine = r => { const all = B.board(r, parOf), by = all[1].over - all[0].over; if (r.champ === '-') return `${listed(all.filter(e => e.pos === 1).map(e => e.name))} share the win at ${G.COURSES[r.course].name}`; return `${all[0].name} wins ${r.tour || r.league ? 'at ' + G.COURSES[r.course].name : 'the tournament'}` + (by ? ` by ${by}` : ' in a playoff'); };
// The Blekinge Tour: a tournament on every course, from west to east, with points for each. See B.tours
const TOUR = 'Blekinge Tour', COURSES = ['Sölvesborg', 'Olofström', 'Karlshamn, Gamla', 'Karlshamn, Nya', 'Ronneby', 'Carlskrona', 'Nicklastorp', 'Trummenäs'].map(n => G.COURSES.findIndex(c => c.name === n));
const inTour = r => B.tours().find(t => t.id === r.tour?.id), points = n => many(n, 'point');
const tourTable = (t, k) => pointTable(B.standings(t, k, parOf), 'Won', 'wins'), pointTable = (rows, n, key) => `<div class="scroll"><table class="board"><thead><tr><th></th><th>Player</th><th>${n}</th><th>To par</th><th>Points</th></tr></thead><tbody>${rows.map(e => `<tr class="${e.p ? 'me' : ''}"><td>${place(e)}</td><td>${esc(e.name)}</td><td>${e[key] || '–'}</td><td class="${e.over < 0 ? 'u' : ''}">${e.out ? '–' : rel(e.over)}</td><td class="sum">${e.points}</td></tr>`).join('')}</tbody></table></div>`;
const tourAt = (r, look) => { const t = r.tour && inTour(r), k = r.tour?.k - (look ? 1 : 0); return t && t.done.slice(0, k + 1).some(Boolean) ? `<h3>${TOUR} after ${k + 1} of ${t.list.length}</h3>` + tourTable(t, k) + (k === t.list.length - 1 ? teamAt(t) : '') : ''; };
// The away match: Blekinge against Småland, on the neighbour course. See B.team
const TEAM = 'Blekinge against Småland', SIDES = ['Blekinge', 'Småland'], THERE = G.COURSES.findIndex(c => c.name === 'Möre'), MATES = [0, 3], FOES = [1, 4, 5, 2];
const teamLead = m => m.up ? `${SIDES[+(m.up < 0)]} ${Math.abs(m.up)} up` : 'All square', teamBy = m => m.left ? `${Math.abs(m.up)} & ${m.left}` : `${Math.abs(m.up)} up`;
const teamEnd = m => m.up ? `${SIDES[+(m.up < 0)]} wins ${teamBy(m)}` : 'Match halved';
const teamAt = t => { const r = B.teamOf(t); return r?.done ? `<p class="best">Away match at ${G.COURSES[r.course].name}: ${teamEnd(B.team(r))}</p>` : ''; };
const teamTable = (r, from = 0, to = r.n) => {   // both sides hole by hole, nine to a table. A side's own line has its best score, yellow where it won the hole
  const m = B.team(r), out = [], cell = (s, i) => { const k = s == null ? '' : markOf(s, parOf(r, i)); return k ? `<i class="m ${k}" aria-label="${s}, ${MARKS[k].toLowerCase()}">${s}</i>` : s ?? ''; };
  for (let a = from; a < to; a += 9) { const ix = r.holes.map((_, i) => i).slice(a, Math.min(a + 9, to)); out.push(`<div class="scroll"><table class="holes teams"><thead><tr><th>Hole</th>${ix.map(i => `<th>${r.holes[i] + 1}</th>`).join('')}<th>Won</th></tr></thead><tbody><tr class="par"><td>Par</td>${ix.map(i => `<td>${parOf(r, i)}</td>`).join('')}<td></td></tr>${m.sides.map((q, k) => q.map(p => `<tr><td>${esc(p.name.split(' ')[0])}</td>${ix.map(i => `<td>${i < r.i ? cell(p.scores[i], i) : ''}</td>`).join('')}<td></td></tr>`).join('') + `<tr class="side"><td>${SIDES[k]}</td>${ix.map(i => `<td class="${m.won[i] === k ? 'w' : ''}">${m.best[k][i] ?? ''}</td>`).join('')}<td class="sum">${ix.filter(i => m.won[i] === k).length}</td></tr>`).join('')}</tbody></table></div>`); }
  return out.join('');
};
const teamCard = mode => {
  const m = B.team(R), over = mode === 'over', w = m.won.at(-1), a = R.i > 9 ? 9 : 0;
  $('cardB').innerHTML = (mode === 'next' ? teamTable(R, a, a + 9) : teamTable(R)) + (over ? R.players.filter(p => logged(p).length).map(p => `<p class="sums">${R.players.length > 1 ? esc(p.name) + ': ' : ''}${rel(toPar(p))}, ${sums(p)}</p>`).join('') : '');
  $('cardT').textContent = over ? teamEnd(m) : !R.i ? TEAM : (mode === 'next' ? w < 0 ? 'Hole halved. ' : `${SIDES[w]} wins the hole. ` : '') + `${teamLead(m)}, ${m.left} to play`;
  $('cardGo').textContent = over ? 'Back to the menu' : mode === 'look' ? 'Back to the game' : `Play hole ${R.holes[R.i] + 1}`; $('cardGo').disabled = false; tvGo(mode); if (!$('card').open) $('card').showModal(); $('card').scrollTop = 0;
};
// people: those who play for Blekinge, one to four. Computer players fill up to three on each side
const teeOffTeam = (people, level, tee, tour) => { const holes = days(1), of = n => rivals().find(f => f.rival === n); G.audio.start(); R = { mode:3, won:[], level, course:THERE, tee, holes, i:0, n:18, id:B.id(), seed:1 + Math.random() * 9999 | 0, team:{ of:18, tour }, players:people.map(p => ({ id:p.id, kit:p.id, name:p.name, cpu:false, scores:[] })), field:[...MATES.slice(0, Math.max(0, 3 - people.length)).map(of), ...FOES.slice(0, Math.max(3, people.length)).map(n => ({ ...of(n), foe:true }))] }; begin(); };
// A monthly tour with friends, see league.js
const L = G.league, monthTable = (s, m) => pointTable(L.standings(s, m), 'Played', 'played');
const monthAt = r => { const q = r.league, s = q && L.find(q.code), m = s?.months[q.month]; if (!m) return ''; const { done, going } = L.course(s, q.month, q.k); return `<h3>Everyone at ${G.COURSES[r.course].name}</h3><div class="scroll"><table class="board"><tbody>${done.map(e => `<tr class="${e.p ? 'me' : ''}"><td>${place(e)}</td><td>${esc(e.name)}</td><td class="sum${e.over < 0 ? ' u' : ''}">${rel(e.over)}</td></tr>`).join('')}</tbody></table></div>${going.length ? `<p class="sums">Still playing: ${listed(going.map(e => `${esc(e.name)} (${rel(e.over)} after ${many(e.n, 'hole')})`))}</p>` : ''}<h3>${L.title(q.month)}</h3>` + monthTable(s, q.month) + (L.waiting() ? '<p class="sums">Your result is sent when there is a connection.</p>' : ''); };
const monthLine = r => { const s = L.find(r.league.code), e = s?.months[r.league.month] && L.course(s, r.league.month, r.league.k).done.find(q => q.p); return e ? `You are ${placed(e)} at ${G.COURSES[r.course].name} so far` : champLine(r); };
const tourWon = t => { const all = B.standings(t, t.list.length - 1, parOf), top = all.filter(e => e.pos === 1), by = all[top.length] ? all[0].points - all[top.length].points : 0; return top.length > 1 ? `${listed(top.map(e => e.name))} share the ${TOUR}` : `${top[0].name} wins the ${TOUR} ` + (by ? `by ${points(by)}` : 'on the lowest total'); };
const tourCard = mode => { if (R.team) return teamCard(mode);
  const all = B.board(R, parOf, live), over = mode === 'over', me = all.filter(e => e.p), k = Math.max(0, Math.floor((Math.min(R.i, R.n) - (mode === 'look' ? 0 : 1)) / 18)), po = !over && extra(), whole = B.rounds(R)[Math.min(k, Math.ceil(R.n / 18) - 1)], half = mode === 'next' && R.n > 9 && R.i % 18 ? (R.i % 18 > 9 ? 9 : 0) : -1;
  const cut = a => a.slice(half, half + 9), day = half < 0 ? whole : { ...whole, holes:cut(whole.holes), players:whole.players.map(p => ({ ...p, scores:cut(p.scores), log:cut(p.log) })) };   // between holes the nine you are on is enough
  const last = over && R.tour && R.tour.k === R.tour.list.length - 1 && inTour(R);
  $('cardB').innerHTML = (last ? tourAt(R) + (B.invite()?.id === R.tour.id ? `<p class="best">Småland has invited you to an away match at ${G.COURSES[THERE].name}. You find it on the start page.</p>` : '') + `<h3>${esc(champLine(R))}</h3>` + table(R, live) : over && monthAt(R) || table(R, live) + (mode === 'next' ? '' : tourAt(R, !over))) + `<h3>${(R.n > 18 ? 'Round ' + (Math.min(k, R.n / 18 - 1) + 1) : me.length > 1 ? 'Your cards' : 'Your card') + (half < 0 ? '' : half ? ', back nine' : ', front nine')}</h3>` + sheet(day, day.players) + (mode === 'next' ? '' : day.players.filter(p => p.log.length).map(p => `<p class="sums">${day.players.length > 1 ? esc(p.name) + ': ' : ''}${sums(p)}</p>`).join(''));
  $('cardT').textContent = R.net && mode !== 'look' ? netLine(over) : last ? tourWon(last) : over && R.league ? monthLine(R) : over ? champLine(R) : po ? 'Playoff on the 18th' : !R.i && !me.some(e => e.thru) ? 'Leaderboard' : me.length > 1 ? `${all[0].tie ? 'The lead is shared' : all[0].name + ' leads'} at ${rel(all[0].over)}` : `You are ${placed(me[0])}` + (me[0].over > all[0].over ? `, ${me[0].over - all[0].over} behind` : '');
  $('cardGo').textContent = over ? 'Back to the menu' : mode === 'look' ? 'Back to the game' : po ? 'Play the 18th again' : R.i % 18 ? `Play hole ${R.holes[R.i] + 1}` : `Start round ${R.i / 18 + 1}`; if (mode === 'next') netGo(); else $('cardGo').disabled = false; tvGo(mode); if (!$('card').open) $('card').showModal(); $('card').scrollTop = 0;
};

// ---- Over the internet ---- R.net: { reels: friends' shots, at: the hole that is on the screen, code, fill: computer players take the empty places, sums: what the field here has worked out, since: when the wait at the card began }
const FRIEND = 100, PATIENCE = 45e3;   // friends sit in R.field with rival 100 and up
const LAST = 'golf-last', tellMe = air => {   // also noted here, for strokes played while the line is down. air: a shot that has just been hit, see hit
  const q = R.players[0], m = { scores:q.scores, log:q.log || [], strokes:q.holed ? 0 : q.strokes, ball:q.holed ? null : [+q.ball.x.toFixed(2), +q.ball.z.toFixed(2)], air:air || null }; store.set(LAST, { code:R.net.code, id:q.id, ...m }); return N.send({ t:'me', ...m }); };
const later = (a, b) => a.scores.length - b.scores.length || a.strokes - b.strokes || !!a.air - !!b.air;
const friend = (f, p) => Object.assign(f, { name:p.name, on:p.on, scores:p.scores, strokes:p.strokes, ball:p.ball && { x:p.ball[0], z:p.ball[1] } });
const awaited = () => R.field.filter(f => f.scores[R.i - 1] == null && (!f.net || f.on && (R.i >= R.n || f.scores.length === R.i - 1)));   // who we wait for at the card. Not for those who are away or more than a hole behind
const listed = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a.at(-1) : a[0] || '', waitFor = () => { const w = awaited(), f = w.filter(q => q.net); return listed([...f.map(q => q.name), ...(w.length > f.length ? ['the computer players'] : [])]); };
const endNet = () => { $('toast').className = ''; phase = 'card'; R.i++; live.clear(); due = []; news(''); R.fresh = true; R.net.since = performance.now(); hudScore(); if (R.i >= R.n) B.finish(R); const r = R; setTimeout(() => R === r && redraw(), PATIENCE + 100); setTimeout(() => R === r && awaited().some(f => !f.net) && G.field.alone(), 12000); card(R.i >= R.n ? 'over' : 'next'); };
const netLine = over => { const w = waitFor(), all = B.board(R, parOf), me = all.find(e => e.p), top = all.filter(e => e.pos === 1 && !e.out); if (!over) return `You are ${placed(me)}` + (me.over > all[0].over ? `, ${me.over - all[0].over} behind` : ''); return w ? `You are ${placed(me)}. ${w} still playing` : top.length > 1 ? `${listed(top.map(e => e.name))} share the win` : `${top[0].name} wins` + (all[1] && !all[1].out ? ` by ${all[1].over - top[0].over}` : ''); };
const netGo = () => { const w = R.net ? waitFor() : '', late = w && performance.now() - R.net.since > PATIENCE; $('cardGo').disabled = !!w && !late; if (w) $('cardGo').textContent = late ? `Play on without ${w}` : `Waiting for ${w}`; };
const redraw = () => { if (!R?.net) return; leaders(); if (phase === 'watch') return nextGuest(); if (phase === 'aim' || phase === 'rest') drawMap(); if ($('card').open && cardMode) { const y = $('card').scrollTop; if (cardMode === 'over') B.finish(R); card(cardMode); $('card').scrollTop = y; } };
// Watching friends while you wait at the card: first the shots they have hit on this hole, then the rest as they come.
const unseen = () => R.net.at == null ? [] : R.net.reels.filter(q => q.i === R.net.at && !q.seen), playing = () => awaited().filter(f => f.net);
const tvGo = mode => { const b = $('cardTv'), n = R.net && mode !== 'look' && R.net.at != null ? unseen().length : 0, w = R.net && mode !== 'look' && R.net.at != null ? playing() : []; b.hidden = !n && !w.length; b.textContent = n ? `Watch ${many(n, 'shot')} by ${listed([...new Set(unseen().map(q => R.field.find(f => f.rival === q.rival)?.name).filter(Boolean))])}` : `Watch ${listed(w.map(f => f.name))} play`; };
let own = null, staged = '';        // own: your last shot, put aside while you watch
const watch = () => { if (phase !== 'card' || !R?.net) return; own = { shot, mode:cardMode }; cardMode = null; $('card').close(); staged = ''; phase = 'watch'; t = 0; nextGuest(); };
const leaveWatch = () => { if (!own) return; const { shot:s, mode } = own; own = null; reel = null; shot = s; S.path = []; S.focus = null; S.peg.visible = false; phase = 'card'; if (mode === 'over') B.finish(R); card(mode); };
const nextGuest = () => {
  const q = unseen()[0], f = q && R.field.find(e => e.rival === q.rival); $('tvBack').hidden = false;
  if (q) { q.seen = true; const s = f && G.reel.unpack(q.d, hole); if (!s) return nextGuest(); s.kit = f.kit; s.name = f.name; staged = ''; shot = s; $('tvT').textContent = f.name; $('tvS').textContent = 'Tap to skip'; runReel(null, true); $('tvN').textContent = `${G.CLUBS[s.club].name}, ${near(dist(s, hole.pin))} to the pin`; return; }
  const w = playing(), g = w.find(e => staged.startsWith(e.rival + ':')) || w[0]; if (!g) return leaveWatch();   // everyone is in
  const b = g.ball || { x:0, z:0 }, key = [g.rival + ':', g.strokes, b.x, b.z].join(); if (key === staged) return; staged = key; t = 0;
  const me = P, h = G.suggest(hole, b); dir = h.dir; club = h.club; surf = hole.surf(b.x, b.z); P = { ...me, ball:b, kit:g.kit, strokes:g.strokes }; Go.dress(g.kit); Go.fresh(g.kit); Go.setClub(club); Go.place(b.x, b.z, dir, hole); setPeg(); S.growTufts(b.x, b.z, dir); behind(); snap(); P = me;
  S.ball.visible = true; S.aim.visible = S.pline.visible = S.showGrid = false; S.path = []; $('tvT').textContent = g.name; $('tvN').textContent = `Shot ${g.strokes + 1}, ${near(dist(b, hole.pin))} to the pin`; $('tvS').textContent = 'You see the shot when it is done';
};
$('cardTv').onclick = watch; $('tvBack').onclick = leaveWatch;
const netStart = m => { if (phase === 'load') halt();   // build the round from what the server knows, at the hole where this player is
  const me = m.players.find(p => p.id === m.you), c = m.cfg, name = p => p.name, i = me.scores.length, n = c.holes.length; if (!G.COURSES[c.course] || G.COURSES[c.course].gone || !G.TEES[c.tee]) return quitNet('This game needs a newer version. Reload the page.');
  const field = m.players.filter(p => p !== me).map(p => friend({ rival:FRIEND + p.id, kit:p.id, net:true }, p)); if (c.fill) for (const r of G.RIVALS.slice(field.length)) field.push({ rival:r.i, name:r.name, kit:4 + r.i, scores:m.cpu[r.i] || [] });
  G.field.clear(); reel = own = null; if ($('card').open) { cardMode = null; $('card').close(); }
  R = { net:{ code:m.code, fill:c.fill, sums:[], since:0, reels:[], at:null }, id:'n' + m.code, mode:3, won:[], level:c.level, course:c.course, tee:c.tee, holes:c.holes, n, i, seed:m.seed, field, fresh:!me.strokes, players:[{ id:me.id, kit:me.id, name:name(me), cpu:false, scores:me.scores, log:m.log || [], strokes:me.strokes, holed:false, ball:me.ball ? { x:me.ball[0], z:me.ball[1] } : { x:0, z:0 } }] };
  if (i >= n) { P = null; phase = 'menu'; live.clear(); B.finish(R); card('over'); } else { given = m.air ? { ...m.air, id:R.id, i, n:me.strokes } : null; begin(!!me.strokes || !!m.air); }
};
const endHole = () => { if (R.mode === 3) return endTour(); phase = 'card'; if (R.mode) (R.won ||= [])[R.i] = B.winner(R, R.i); R.i++; const over = R.i >= R.holes.length || R.mode === 1 && B.match(R).over; hudScore(); if (over) { best = bestYet(); B.finish(R); } else { R.fresh = true; save(); } card(over ? 'over' : 'next'); };

// ---- Scorecard ----
let cardMode;
// How a score is marked, as golfers do on paper: circles under par, squares over. [style, words]
const MARKS = { ace:'Hole in one', alb:'Albatross', eag:'Eagle', bir:'Birdie', bog:'Bogey', dbl:'Double or worse' };
const markOf = (s, par) => { const d = s - par; return s === 1 ? 'ace' : d < -2 ? 'alb' : d === -2 ? 'eag' : d === -1 ? 'bir' : d === 1 ? 'bog' : d > 1 ? 'dbl' : ''; };
const sheet = (r, order) => {        // the card as a table, nine holes in each
  const ix = r.holes.map((_, i) => i), parts = ix.length > 9 ? [ix.slice(0, 9), ix.slice(9)] : [ix], seen = new Set();
  const sum = (a, f) => a.reduce((q, i) => q + (f(i) || 0), 0), par = i => parOf(r, i), at = i => G.COURSES[r.course || 0].holes[r.holes[i]], tee = G.TEES[r.tee ?? 1], far = i => Math.round(farOf(r, r.holes[i]) * (set.units === 'yd' ? G.YD : 1));
  const game = r.mode || 0, sk = game === 2 && B.skins(r).each, full = p => !p.scores.some((s, i) => s == null && i < (r.won || []).length), pl = p => r.players.indexOf(p), hw = p => (r.won || []).filter(w => w === pl(p)).length;
  const score = (p, i) => { const s = p.scores[i], k = s == null ? '' : markOf(s, par(i)); if (k) seen.add(k); return `<td class="${game && r.won?.[i] === pl(p) ? 'w' : ''}"${k ? ` aria-label="${s}, ${MARKS[k].toLowerCase()}"` : ''}>${k ? `<i class="m ${k}">${s}</i>` : s ?? (game && i < (r.won || []).length ? '–' : '')}</td>`; };
  const html = parts.map((a, k) => {
    const last = k === parts.length - 1, two = parts.length > 1, ends = f => `<td class="sum${two && last ? ' in' : ''}">${f(a)}</td>${two && last ? `<td class="sum">${f(ix)}</td>` : ''}`, blank = last ? '<td class="sum"></td>' : '';
    const info = (name, cls, f, add = f) => `<tr class="${cls}"><td>${name}</td>${a.map(i => `<td>${f(i)}</td>`).join('')}${ends(q => add ? sum(q, add) : '')}${blank}</tr>`;
    return `<div class="scroll"><table class="holes"><thead><tr><th>Hole</th>${a.map(i => `<th>${r.holes[i] + 1}</th>`).join('')}${two ? last ? '<th class="in">In</th>' : '<th>Out</th>' : ''}${last ? `<th>Sum</th><th>${['+/−', 'Won', 'Skins'][game]}</th>` : ''}</tr></thead><tbody>${a.every(far) ? info(`<span class="tee" style="background:${tee[2]}"></span>${set.units === 'yd' ? 'Yards' : 'Metres'}`, 'info', far) : ''}${a.every(i => at(i).idx) ? info('Index', 'info', i => at(i).idx, null) : ''}${info('Par', 'par', par)}${order.map(p => `<tr><td>${esc(p.name)}</td>${a.map(i => score(p, i)).join('')}${ends(q => full(p) && sum(q, i => p.scores[i]) || '')}${!last ? '' : game ? `<td class="sum">${game === 1 ? hw(p) : sk[pl(p)]}</td>` : `<td class="sum${toPar(p, r) < 0 ? ' u' : ''}">${done(p) ? rel(toPar(p, r)) : ''}</td>`}</tr>`).join('')}</tbody></table></div>`; }).join('');
  return html + (seen.size ? `<p class="key" aria-hidden="true">${Object.keys(MARKS).filter(k => seen.has(k)).map(k => `<span><i class="m ${k}"></i>${MARKS[k]}</span>`).join('')}</p>` : '');
};
const of = (a, b, w) => `${a} of ${b} ${w}`;
const logged = p => (p.log || []).filter((h, i) => h && p.scores[i] != null);   // the holes that are finished: the one being played is not in the numbers yet
const sums = p => { const l = logged(p), f = l.filter(h => h.f != null), n = (k, a = l) => a.reduce((q, h) => q + (h[k] || 0), 0), d = Math.max(0, ...l.map(h => h.d || 0)); return [f.length && of(n('f', f), f.length, 'fairways'), of(n('g'), l.length, 'greens in regulation'), n('p') + (n('p') === 1 ? ' putt' : ' putts'), d && 'longest drive ' + D(d)].filter(Boolean).join(', '); };
let best = '';                      // the line under a finished round that beats the ones before it
const bestYet = () => R.holes.length < 9 ? '' : R.players.filter(p => !p.cpu).map(p => { const was = B.done().flatMap(B.rounds).filter(r => (r.course || 0) === (R.course || 0) && r.level === R.level && r.holes.length === R.holes.length).flatMap(r => r.players.filter(q => !q.cpu && done(q) === r.holes.length && same(q.name, p.name)).map(q => toPar(q, r))); return done(p) === R.holes.length && was.length && toPar(p) < Math.min(...was) ? `<p class="best">${esc(p.name)}: best ${R.holes.length} holes here as ${LEVELS[R.level][0].toLowerCase()}, ${Math.min(...was) - toPar(p)} better than before</p>` : ''; }).join('');
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const card = mode => {
  cardMode = mode; if (R.mode === 3) return tourCard(mode);
  const sk = R.mode === 2 && B.skins(R), rank = p => R.mode === 1 ? -B.match(R).up * (p === R.players[0] ? 1 : -1) : sk ? -sk.each[R.players.indexOf(p)] : toPar(p), order = [...R.players].sort((a, b) => rank(a) - rank(b)); $('cardB').innerHTML = sheet(R, order) + (mode === 'next' ? '' : R.players.filter(p => !p.cpu && logged(p).length).map(p => `<p class="sums">${R.players.length > 1 ? esc(p.name) + ': ' : ''}${sums(p)}</p>`).join('')) + (mode === 'over' ? best : '');
  const w = order[0], tie = order.length > 1 && rank(order[1]) === rank(w), hw = R.mode && mode === 'next' ? R.won.at(-1) : -1, by = hw < 0 ? null : R.players[hw].name;
  const m = R.mode === 1 && B.match(R), was = sk && hw >= 0 && sk.each[hw] - B.skins({ ...R, won:R.won.slice(0, -1) }).each[hw];
  $('cardT').textContent = m ? mode === 'over' ? tie ? 'Match halved' : `${w.name} ${won(R, w).replace('won', 'wins')}` : (mode === 'next' ? (by ? `${by} wins the hole. ` : 'Hole halved. ') : '') + lead(R) + `, ${m.left} to play`
    : sk ? mode === 'over' ? (tie ? sk.each[R.players.indexOf(w)] ? `Tied on ${skins(-rank(w))}` : 'Nobody won a skin' : `${w.name} wins with ${skins(-rank(w))}`) + (sk.pot > 1 ? `. ${skins(sk.pot - 1)} left unwon` : '') : mode === 'next' ? by ? `${by} takes ${skins(was)}` : `Hole tied. The next is for ${skins(sk.pot)}` : `This hole is for ${skins(sk.pot)}`
    : mode === 'over' ? order.length === 1 ? `Round complete, ${rel(toPar(w)) === 'E' ? 'level par' : rel(toPar(w))}` : tie ? 'All square at the top' : `${w.name} wins` : mode === 'next' ? `After ${R.i} ${R.i === 1 ? 'hole' : 'holes'}` : 'Scorecard';
  $('cardGo').textContent = mode === 'over' ? 'Back to the menu' : mode === 'next' ? `Play hole ${R.holes[R.i] + 1}` : 'Back to the game'; if (!$('card').open) $('card').showModal();
};
$('card').addEventListener('cancel', e => { if (R?.net && $('cardGo').disabled) e.preventDefault(); });
$('card').addEventListener('close', () => { if ($('card').open) return; if (cardMode === 'next' && R?.net && $('cardGo').disabled) return card('next'); if (cardMode === 'next') onward(); else if (cardMode === 'over') menu(); cardMode = null; });
$('cardGo').onclick = () => $('card').close();

// ---- Swing ----
const mark = v => { if (phase !== 'flight') $('meter').classList.remove('pure', 'early', 'late'); $('meter').classList.toggle('over', (phase === 'back' ? v : phase === 'down' ? sw.power : 0) > 1 && !$('mOver').hidden); $('mMark').style.bottom = pct(v); $('mFill').style.height = Math.max(0, v) / TALL * 100 + '%'; };
const meterSet = v => { $('mSet').hidden = v == null; if (v != null) $('mSet').style.bottom = pct(v); };
const press = () => { if (phase === 'replay') return cut();
  G.audio.start();
  if (phase === 'intro') { if (t > .25) turn(); return; }
  if (phase === 'aim' && !P.cpu) { phase = phone.matches ? 'ready' : 'back'; t = 0; held = true; $('hint').textContent = ''; big(false); shapes(false); more(false); nudge(false); return; }
  if (phase === 'back' && !P.cpu && !held && t > .12) return strike0();
  if (phase === 'down' && !P.cpu && sw.err == null && !club.putter && sw.tap !== false) { sw.err = snapErr(); if (t >= sw.dur) hit(); }
  if (phase === 'rest' && t > .4) next();
};
const READY = .5;
const release = () => { if (phase === 'back' && held && !P.cpu) { if (t > .16) strike0(); else held = false; } held = false; };
const powerAt = q => { const k = q / (club.putter || club.touch ? 1.5 : 1.25); return k < 1 ? k ** 1.35 : k; };
const strike0 = () => { const p = clamp(powerAt(t), .01, 1.1); sw = { power:p, ...tempo(p), err:P.cpu ? P.plan.err : club.putter || R.level === 0 ? 0 : null }; if (R.level === 0 && !P.cpu) sw.tap = false; meterSet(p); phase = 'down'; t = 0; };
let grow = 0; const motion = t => ({ t, u:Math.min(1.08, sw.power), v:grow, dur:sw.dur, rate:sw.rate });
const tempo = p => club.putter ? { dur:.3 + .25 * p, rate:1, win:1 } : (q => ({ dur:q.dur, rate:q.rate, win:LEVELS[R.level][2] * ease() / Math.max(.3, q.rate) }))(G.tempo(club.touch ? Math.min(1, p) : p));   // win: seconds from pure to the worst miss
const SEEN = .03;   // a frame is on the screen about this long after it is worked out
const barAt = q => Math.max(-LOW + .02, lerp(sw.power, SN, q / sw.dur));
const snapErr = () => { // judge the tap against the bar as the player saw it, and leave the bar there
  const q = Math.max(0, t + (G.debug.manual ? 0 : Math.min(.05, (performance.now() - clock) / 1000) - SEEN)), e = (q - sw.dur) / sw.win, hair = Math.max(.018, Math.min(.13 * sw.win, .03 * sw.dur / (sw.power - SN)));   // seconds that still count as pure: at least 18 ms, but never so much that it looks off the line
  const err = G.miss(e, hair / sw.win, G.missCost(club, surf)); mark(sw.at = err ? barAt(q) : SN); return err; };
const strikeNoise = (power, err) => {
  const a = G.audio, v = club.chip ? .15 + .25 * power : club.splash ? .5 + .4 * power : clamp(.35 + power * .7);
  if (club.putter) a.play('putt', power); else if (surf === 'bunker') { a.play('sand', v); S.burst({ ...st, fx:Math.sin(dir) * 2, fz:-Math.cos(dir) * 2 }, 'sand', club.splash ? 1.1 + .7 * power - .5 * Math.max(0, err) : 1.1); } else { a.play(club.wood ? 'wood' : club.chip ? 'chip' : 'iron', v); if (!club.wood && !club.chip && surf !== 'tee' || surf === 'deep') S.burst({ ...st, fx:Math.sin(dir) * 3 * power, fz:-Math.cos(dir) * 3 * power }, 'turf', .8 * power + .2); if (!club.wood && !club.chip && surf !== 'tee') S.divot(st, dir, power); }
};
const hit = () => {
  thru = Math.max(0, t - sw.dur);   // a late tap must not start the follow-through again
  const power = sw.power, err = sw.err ?? 1, sd = sw.seed ?? Math.random() * 2 ** 32 >>> 0; die = G.rng(sd); const rnd = R.level === 0 && !P.cpu ? () => .5 : die;
  if (counts()) { const a = { d:dir, c:club.i, p:power, e:err, b:bend, h:high, s:sd, x:P.ball.x, z:P.ball.z }; store.set(AIR, { id:R.id, i:R.i, n:P.strokes, ...a }); if (!P.strokes && !P.scores.length) save(true); if (R.net) tellMe(a); if (R.league) L.note(R, { i:R.i, n:P.strokes, ball:[P.ball.x, P.ball.z], air:a }); }
  startShot(); st = G.launch({ ...P.ball, dir, club, power, err, curve:bend, height:high, len:P.cpu ? G.RIVALS[P.rival || 0].len : 1, surf, hole, rnd }); st.y = S.ball.position.y; st.chip = club.touch; st.drive = surf === 'tee' && hole.par > 3; st.plan = reach() * power; phase = 'flight'; t = sw.done ? t : 0; acc = 0; cam.b0 = cam.p.clone(); cam.l0 = cam.l.clone(); cam.go = 0; S.path = [{ x:st.x, y:st.y, z:st.z }]; S.aim.visible = S.pline.visible = false; S.peg.visible = false; S.showGrid = false;
  if (!club.putter) feel('swing', Math.abs(err) < .07 ? 0 : err); st.off = surf === 'tee' && (Math.abs(err) < .1 ? .75 : .35); S.focus = V(st.x, st.y, st.z); strikeNoise(power, err); shot.f = [st.x, st.y, st.z]; shot.small = !!(st.putt || st.chip || st.plan < 22);
  if (R.level && !P.cpu && !club.putter) {   // the meter shows how the stroke was: a glow when it is pure, or how far off the line, and which way
    $('toast').className = '';
    const m = $('meter'), g = $('mGap').style, at = sw.at ?? SN; m.classList.toggle('pure', !err); m.classList.toggle('early', err < 0); m.classList.toggle('late', err > 0);
    g.bottom = pct(Math.min(at, SN)); g.height = Math.abs(at - SN) / TALL * 100 + '%'; m.style.setProperty('--miss', `hsl(${lerp(48, 4, clamp(Math.abs(err) / .4))} 95% 58%)`); if (err && !club.splash) $('tS').textContent = err < 0 ? 'Early' : 'Late';
  }
  $('hint').textContent = '';
};
// A shot counts from the moment the ball is hit. What decides it is saved then, chance (die) and all, so if the page goes away the same shot goes on.
const AIR = 'golf-air', counts = () => !P.cpu && R.players.length === 1; let die = Math.random, given = null;   // given: a shot the server knew about
const goOn = () => {
  const a = given || store.get(AIR); given = null; if (!P || phase !== 'aim' || !counts() || !a || a.id !== R.id || a.i !== R.i || a.n !== P.strokes || !G.CLUBS[a.c]) return;
  P.ball = { x:a.x, z:a.z }; surf = hole.surf(a.x, a.z); dir = a.d; bend = a.b; high = a.h; useClub(a.c); Go.place(a.x, a.z, dir, hole); setPeg(); S.aim.visible = S.pline.visible = S.showGrid = false; sw = { power:a.p, ...tempo(a.p), err:a.e, seed:a.s }; grow = 0; meterSet(a.p); phase = 'down'; t = 0; toast('Your last shot goes on', 0, 2000);
};
let thru = 0;
const feel = (kind, amt) => { Go.react(kind, thru, amt); shot.look.re.push({ kind, at:st.t, amt }); };   // the golfer shows what they think of it, and again in the replay

// ---- Replay ---- shot: the last one, as it was seen. reel: the replay that is running.
let shot = null, reel = null, take = [], tick0 = 0;
const swingTo = (ph, a) => { if (ph === 'back' && a.t <= tick0) take = []; tick0 = a.t; take.push({ ph, a }); Go.move(ph, a); };
const startShot = () => { shot = { x:P.ball.x, z:P.ball.z, dir, club:club.i, surf, kit:P.kit, name:P.name, cpu:P.cpu, power:sw.power, err:sw.err ?? 1, from:dist(P.ball, hole.pin), strokes:P.strokes, peg:S.peg.visible ? S.peg.position.clone() : null, move:{ u:Math.min(1.08, sw.power), v:grow, dur:sw.dur, rate:sw.rate }, look:{ ...Go.look, re:[] }, take, ev:[], land:0, n:0 }; };
const wrapShot = () => {             // the ball has stopped: is this one worth seeing again?
  const s = shot; s.f.push(st.x, st.y, st.z); s.holed = st.mode === 'cup'; G.reel.time(s);
  const near = dist(st, hole.pin), dry = st.mode !== 'water' && !hole.oob(st.x, st.z), n = P.strokes + 1 - hole.par;
  s.auto = !!set.again && (s.holed ? !st.putt || n <= -2 && s.from > 2 || !P.cpu && s.from > 7 : !P.cpu && dry && !st.putt && hole.surf(st.x, st.z) === 'green' && (s.from > 60 ? near < 1.6 : s.from > 25 && near < .6)); $('bTv').hidden = P.cpu && !s.holed;
};
const replay = () => { if (!shot || !shot.end || reel || !(phase === 'rest' || phase === 'aim' && !P.cpu)) return; shot.auto = false; $('tvT').textContent = 'Replay'; $('tvS').textContent = 'Tap or press any key to skip'; $('tvBack').hidden = true; runReel(phase === 'aim' ? { dir, club:club.i, bend, high } : null); };
const runReel = (back, guest) => {
  const s = shot, c = G.CLUBS[s.club]; fresh(); big(false); shapes(false); more(false); carry = null; $('carry').hidden = true; $('toast').className = '';
  reel = { cuts:G.reel.cuts(s, hole, S.cam.aspect < 1), k:0, q:0, ev:0, fresh:true, back, guest }; reel.q = reel.cuts[0].a;
  Go.dress(s.kit); Go.look = s.look; Go.off = null; Go.setClub(c); Go.place(s.x, s.z, s.dir, hole); if (back || guest) S.growTufts(s.x, s.z, s.dir); S.aim.visible = S.pline.visible = S.showGrid = false; S.ball.visible = true; S.path = [];
  S.peg.visible = !!s.peg; if (s.peg) S.peg.position.copy(s.peg); $('tvN').textContent = s.name; phase = 'replay'; t = 0; held = false; runReplay(0);
};
const runReplay = dt => {
  const s = shot, r = reel; let c = r.cuts[r.k]; r.q += dt * G.reel.rate(s, r.q);
  if (r.q >= c.b) { if (!(c = r.cuts[++r.k])) return cut(); r.q = Math.max(r.q, c.a); r.fresh = true; while (r.ev < s.ev.length && s.ev[r.ev].q < r.q - .1) r.ev++; }
  if (r.q < 0) { const T = s.ts + r.q; let i = s.take.findIndex(e => e.T >= T); if (i < 0) i = s.take.length - 1; const b = s.take[i], a = s.take[i - 1], u = a && a.ph === b.ph && b.T > a.T ? clamp((T - a.T) / (b.T - a.T)) : 1, m = { ...b.a }; if (u < 1) for (const n in m) m[n] = lerp(a.a[n], b.a[n], u); Go.move(b.ph, m); S.setBall(...s.f.slice(0, 3)); return; }
  if (!r.hit) { r.hit = true; S.peg.visible = false; const was = [club, dir, surf, st]; club = G.CLUBS[s.club]; dir = s.dir; surf = s.surf; st = { x:s.f[0], y:s.f[1], z:s.f[2] }; strikeNoise(s.power, s.err); [club, dir, surf, st] = was; }
  Go.move('thru', { ...s.move, t:r.q }); const b = G.reel.at(s, r.q); S.setBall(b.x, b.y, b.z); S.focus = c.swing ? V(s.x, s.f[1], s.z) : null;
  const from = Math.max(0, Math.floor(c.a * 60)), to = Math.min(s.f.length / 3 - 1, Math.floor(r.q * 60)), step = Math.max(s.small ? 3 : 1, Math.ceil(to / 680)); S.path = []; for (let i = 0; i <= to; i += step) S.path.push({ x:s.f[i * 3], y:s.f[i * 3 + 1], z:s.f[i * 3 + 2] }); S.path.push(b);
  while (r.ev < s.ev.length && s.ev[r.ev].q <= r.q) { const e = s.ev[r.ev++]; noise(e); if (s.fans && (e.type === 'cup' || e.type === 'splash')) G.crowd.react(...s.fans); }
};
const filmReplay = dt => {
  const s = shot, r = reel, c = r.cuts[r.k], b = S.ball.position; cam.p.set(c.p.x, c.p.y, c.p.z); cam.tl.set(b.x, b.y, b.z);
  if (c.swing) { cam.tl.set(c.look.x, c.look.y, c.look.z); if (r.q > .15) { const w = smooth(.15, .7, r.q); if (s.small) cam.tl.lerp(b, w * (S.cam.aspect < 1 ? .92 : .5)); else cam.tl.add(b.clone().sub(cam.tl).setLength(.35 * w)); } }   // a long shot is followed in the next cut
  if (r.fresh) { cam.l.copy(cam.tl); r.fresh = false; } else cam.l.lerp(cam.tl, 1 - Math.exp(-dt * 9));
};
const cut = () => {                  // over, or skipped: back to where the game was
  const r = reel; reel = null; S.path = []; S.focus = null; S.peg.visible = false; if (r.guest) { phase = 'watch'; return nextGuest(); } if (!r.back) { phase = 'rest'; t = 1; return next(); }
  turn(); if (P.cpu) return; dir = r.back.dir; bend = r.back.bend; high = r.back.high; useClub(r.back.club); behind(); snap();
};
$('bAgain').onclick = $('bTv').onclick = e => { e.currentTarget.blur(); replay(); };
const next = () => { if (phase !== 'rest') return; phase = 'go'; turn(); };
const events = () => { for (const e of st.ev.splice(0)) { shot.ev.push({ ...e, q:st.t }); if (!shot.land && (e.type === 'bounce' || e.type === 'splash' || e.type === 'leaves')) shot.land = st.t;
  if (e.type === 'bounce' && st.drive) { st.drive = false; carry = { x:e.x, y:e.y, z:e.z, t:0 }; $('carryD').textContent = D(Math.hypot(e.x - st.x0, e.z - st.z0)); }
  noise(e); if (e.type === 'splash') fans('oh', .9); } };
const noise = e => { const a = G.audio, s = hole.surf(e.x, e.z);
  if (e.type === 'bounce') { if (s === 'bunker') { a.play('sand', .5); S.burst(e, 'sand', .7); } else if (s === 'path') { if (e.v > .4) a.play('knock', clamp(e.v / 12)); } else if (s === 'rough' || s === 'deep' || s === 'woods') { if (e.v > .7) a.play('thud', clamp(e.v / 14)); } else if (e.v > .7) a.play('bounce', clamp(e.v / 18)); }
  else if (e.type === 'splash') { a.play('splash'); S.burst(e, 'water', 1.6); S.ball.visible = false; } else if (e.type === 'leaves') a.play('leaves'); else if (e.type === 'wood') a.play('trunk'); else if (e.type === 'pin') { a.play('pin'); } else if (e.type === 'cup') { a.play('cup'); S.ball.visible = false; } };

const keys = {}; let aimV = 0;
let clock = 0;
const update = dt => {
  t += dt; clock = performance.now(); teeClap(); if (R?.mode === 3 && due.length) fieldTick(dt);
  if (phase === 'aim') {
    Go.pose('idle', 0, 0, t);
    const k = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    if (k && !P.cpu) { aimV = Math.min(1, aimV + dt * 1.3); dir += k * dt * (club.putter ? .02 + .22 * aimV : .03 + .45 * aimV); aimHud(); } else aimV = 0;
    if (mind && t > .4) { const t0 = performance.now(); let r; do r = mind.next(); while (!r.done && performance.now() - t0 < 4); if (r.done) { mind = null; club = r.value.club; bend = r.value.curve || 0; high = r.value.height || 0; useClub(club.i); P.plan = r.value; } }
    if (P.cpu && P.plan) { const d = P.plan.dir - dir; if (Math.abs(d) > .001) { dir += clamp(d, -dt * .3, dt * .3); aimHud(); } else if (t > 1.8) { phase = 'back'; t = 0; } }
  } else if (phase === 'ready') {   // on a phone the meter has just grown to full size: a moment to read it before the club moves
    Go.pose('idle', 0, 0, t); if (t >= READY) { phase = 'back'; t = 0; }
  } else if (phase === 'back') {
    const p = powerAt(t), full = 1.1; mark(Math.min(p, full)); grow = t <= dt * 1.5 ? 0 : grow + ((p > 1.08 ? 0 : (p - powerAt(Math.max(0, t - .01))) / .01) - grow) * Math.min(1, dt * 14); swingTo('back', { t, u:Math.min(p, 1.08), v:grow });
    if (P.cpu ? p >= P.plan.power : p >= full) { if (P.cpu) t = 0, strikeCPU(); else strike0(); held = false; }
  } else if (phase === 'down') {
    const w = t / sw.dur; mark(club.putter ? Math.max(0, lerp(sw.power, 0, w)) : sw.at ?? barAt(t));
    const real = Go.real(sw.dur, sw.rate), q = clamp((t - (sw.dur - real)) / real);
    if (w < 1) swingTo('down', motion(t)); else { sw.done = true; Go.move('thru', motion(t - sw.dur)); }
    if (!sw.wh && q > .5 && !club.putter) { sw.wh = 1; G.audio.play('whoosh', club.chip ? .15 : clamp(sw.power + .2)); }
    if (w >= 1 && (sw.err != null || t > sw.dur + Math.min(sw.win, .4))) { if (sw.err == null) sw.err = Math.max(.35, snapErr()); hit(); }
  } else if (phase === 'watch') Go.pose('idle', 0, 0, t);
  else if (phase === 'replay') { runReplay(dt); const t0 = performance.now(); while (S.plant && !S.plant.step() && performance.now() - t0 < 2); }
  else if (phase === 'flight' || phase === 'rest') {
    thru += dt; Go.move('thru', motion(thru)); body.classList.toggle('struck', phase === 'flight' && thru < 1.2 && !P.cpu && !!R.level && !club.putter);   // long enough to see where the snap was
    if (phase === 'flight') {
      acc += dt * (held && t > .8 ? 4 : 1); const h = 1 / 240;
      while (acc > h && (st.mode === 'air' || st.mode === 'roll')) { G.step(st, h, hole, wind, die, R.level === 0); acc -= h; if (++shot.n % 4 === 0) shot.f.push(st.x, st.y, st.z); if (st.t * 240 % (st.putt ? 12 : 4) < 1 && S.path.length < 690) S.path.push({ x:st.x, y:st.y, z:st.z }); }
      S.setBall(st.x, st.y, st.z); $('pinD').textContent = near(Math.hypot(st.x - hole.pin.x, st.z - hole.pin.z)); events(); if ((mapN = (mapN + 1) % 6) === 0) drawMap();
      if (st.mode !== 'air' && st.mode !== 'roll') result();
    } else { const t0 = performance.now(); while (S.plant && !S.plant.step() && performance.now() - t0 < 3); if (shot?.auto && t > 1.7) replay(); else if (t > 2.4) next(); }
  }
};
let mapN = 0;
const strikeCPU = () => { sw = { power:P.plan.power, ...tempo(P.plan.power), err:P.plan.err }; P.plan = null; meterSet(sw.power); phase = 'down'; };

// ---- Input ----
const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || phase === 'menu' || $('card').open;
addEventListener('keydown', e => {
  if (phase === 'load') return;
  if (own && !typing(e)) { if (e.key === 'Escape') return leaveWatch(); if (e.target.id === 'tvBack' && ['Enter', ' '].includes(e.key)) return; }
  if (phase === 'replay' && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey && !['Shift', 'Tab'].includes(e.key)) { e.preventDefault(); if (!e.repeat) cut(); return; }
  if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
  if (k === ' ' || k === 'Enter') { if (k === 'Enter' && e.target.closest?.('button,canvas')) return; e.preventDefault(); if (!e.repeat) { if (phase === 'flight') held = true; press(); } return; }
  if (k.startsWith('Arrow')) { e.preventDefault(); keys[k] = 1; if (k === 'ArrowUp') clubStep(-1); if (k === 'ArrowDown') clubStep(1); return; }
  if (!e.repeat) ({ g:() => $('bGrid').click(), v:() => big(), c:() => $('bCard').click(), p:replay, m:() => { set.sound = +G.audio.toggle(); toast(set.sound ? 'Sound on' : 'Sound off'); segs(); }, w:() => setShape(bend, high + 1), s:() => setShape(bend, high - 1), a:() => setShape(bend - 1, high), d:() => setShape(bend + 1, high), Escape:() => { big(false); shapes(false); } }[k.length === 1 ? k.toLowerCase() : k] || (() => {}))();
});
addEventListener('keyup', e => { keys[e.key] = 0; if (e.key === ' ' || e.key === 'Enter') { if (e.key === ' ' && phase !== 'menu' && e.target.tagName === 'BUTTON' && !$('card').open) e.preventDefault(); release(); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; release(); });
$('swing').addEventListener('pointerdown', e => { e.preventDefault(); if (e.button) return; $('swing').setPointerCapture(e.pointerId); if (phase === 'flight') held = true; press(); });
for (const n of ['pointerup', 'pointercancel']) $('swing').addEventListener(n, release);
$('swing').addEventListener('contextmenu', e => e.preventDefault());
let drag = null; const view = $('view');
view.addEventListener('pointerdown', e => { if (phase === 'intro' || phase === 'rest' || phase === 'replay') return press(); big(false); shapes(false); more(false); if (phase === 'flight') held = true; drag = { x:e.clientX, y:e.clientY, d:dir, moved:false }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true; if (drag && phase === 'aim' && !P.cpu) { dir = drag.d + (drag.x - e.clientX) / innerWidth * -(club.putter ? .35 : .9); if (drag.moved) nudge(true); aimHud(); } });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => { if (phase === 'flight') held = false; drag = null; });
$('bShape').onclick = () => { if (phase === 'aim' && !P.cpu) { shapes($('shapes').hidden); } };
$('shapes').onclick = e => { const b = e.target.closest('button'); if (b) { setShape(+b.dataset.b, +b.dataset.h); shapes(false); $('bShape').focus({ preventScroll:true }); if (e.detail) $('bShape').blur(); } };
for (const [id, k] of [['aL', 'ArrowLeft'], ['aR', 'ArrowRight']]) { $(id).addEventListener('pointerdown', () => keys[k] = 1); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(n, () => keys[k] = 0); $(id).addEventListener('click', e => { if (!e.detail && phase === 'aim' && !P.cpu) { dir += (k === 'ArrowLeft' ? -1 : 1) * (club.putter ? .004 : .01); aimHud(); } }); }
$('cPrev').onclick = () => clubStep(-1); $('cNext').onclick = () => clubStep(1);
const big = v => { if (!hole || !base) return; const on = $('map').classList.toggle('big', v); if (!on) spot = null; drawMap(); };
$('map').addEventListener('click', e => { const c = $('map'); if (!c.classList.contains('big')) return big(true); if (phase !== 'aim' || P.cpu) return big(false); const r = c.getBoundingClientRect(), k = MX.W / r.width, x = hole.x0 + ((e.clientX - r.left) * k - MX.ox) / MX.s, z = hole.z0 + ((e.clientY - r.top) * k - MX.oz) / MX.s; read(x, z); });
$('map').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); big(); } });
$('bGrid').onclick = () => { S.showGrid = !S.showGrid; $('bGrid').setAttribute('aria-pressed', S.showGrid); };
$('bCard').onclick = () => { if (R && !$('card').open) card('look'); };
$('bMenu').onclick = () => menu();
$('bMap').onclick = () => { more(false); shapes(false); big(); };
$('bMore').onclick = () => more($('bMore').getAttribute('aria-expanded') !== 'true'); $('tools').addEventListener('click', () => more(false));
for (const b of document.querySelectorAll('#hud button')) b.addEventListener('click', e => { if (e.detail) b.blur(); });

// ---- Clubhouse ----
const seg = (id, list, cur, f) => { $(id).innerHTML = list.map((n, i) => `<button type="button" id="${id}${i}" aria-pressed="${i === cur}">${n}</button>`).join(''); [...$(id).children].forEach((b, i) => b.onclick = () => { f(i); store.set('islands-settings', set); segs(); $(id + i).focus(); }); };

// The way to the first tee is a few pages, one question on each. path: who plays: solo, here (friends on this device) or net (over the internet).
let page = 'home', path = 'solo', trail = [], way = [], after = null, hist = !window.claude;   // trail: the pages after the first. way: the same, and those that Forward leads to. The browser's own buttons follow them
if (hist) try { history.replaceState(null, ''); } catch { hist = false; }   // a reload starts on the first page
const STEPS = { club:'Clubhouse', devices:'Your devices', away:'The away match', mnew:'New monthly tour', month:'', tour:'Blekinge Tour', solo:'Who are you playing?', foes:'Your opponents', here:'Who is playing?', net:'New online game', course:'Pick a course', round:'', multi:'Multiplayer', join:'Join a game', room:'Waiting room', home:'Blekinge Golf' };
const keep = () => store.set('islands-settings', set);
const push = () => { if (hist) try { history.pushState({ d:trail.length }, ''); } catch { hist = false; } };
const turnTo = p => { trail.push(p); way = [...trail]; push(); show(p); };
const goBack = () => { if (!trail.length) return; if (hist) history.back(); else { trail.pop(); backTo(); } };
const backTo = () => { if (N.code && !R?.net) N.close(); show(trail.at(-1) || 'home'); };   // going back from the waiting room keeps your place: go back in from the list
const swap = p => { if (!trail.length) return turnTo(p); way[trail.length - 1] = trail[trail.length - 1] = p; show(p); };
const unwind = f => { const d = trail.length; trail = []; way = []; if (!d || !hist) return f(); after = f; history.go(-d); };   // a round begins and ends on the first page, so that Back never lands in the middle of the menu
addEventListener('popstate', e => { if (after) { const f = after; after = null; return f(); } if (phase !== 'menu' || R) return; const d = e.state?.d || 0; if (d > way.length) { after = () => {}; return history.go(-d); } trail = way.slice(0, d); if (trail.at(-1) === 'room') way[d - 1] = trail[d - 1] = 'multi'; backTo(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && phase === 'menu' && !R && !document.querySelector('dialog[open]')) goBack(); });
const show = p => {
  const from = page; page = p; if (p === 'home' && !N.code && location.hash) mark0(''); openOpt = p === 'round' && !set.last ? 'level' : null; say(''); draw(); $('menu').scrollTop = 0;
  if (from !== p) { $('pageT').focus({ preventScroll:true }); $('setup').classList.remove('in'); void $('setup').offsetWidth; $('setup').classList.add('in'); }
};

// ---- What has been chosen ---- s: the settings, w: the path
const modeOf = (s, w) => w === 'solo' ? [0, s.foeMode, 3, 4, 5][s.solo] : w === 'here' ? s.mode : 0, kindsOf = (s, w) => w === 'solo' ? ['human', ...(s.solo === 1 ? s.foes.map(f => 'cpu' + f) : [])] : w === 'here' ? s.kinds : ['human'];
const LENGTHS = [...ROUNDS.map(q => q[0]), '2 rounds', '4 rounds'], roundOf = (s, w) => w === 'net' || s.round < 4 ? s.round : 0;   // several rounds: online, or in a tournament
const rivalOf = k => /^cpu/.test(k) ? G.RIVALS[+k.slice(3) || 0] : null, days = n => Array.from({ length:18 * n }, (_, i) => i % 18);
const holesOf = (s, w) => { const k = roundOf(s, w), q = ROUNDS[k]; return modeOf(s, w) === 5 ? days(1) : modeOf(s, w) === 4 ? days(4) : modeOf(s, w) === 3 ? days(EVENTS[s.days]) : k > 3 ? days(k === 4 ? 2 : 4) : k === 3 ? [s.one] : Array.from({ length:q[2] - q[1] }, (_, i) => q[1] + i); };
const nameOf = (s, i) => s.names[i].trim() || 'Player ' + (i + 1);
const whoOf = (s, w) => {
  const m = modeOf(s, w), k = kindsOf(s, w), all = k.map((q, i) => rivalOf(q)?.name || (q === 'human' ? nameOf(s, i) : '')).filter(Boolean), game = m > 3 ? ', ' + (m === 4 ? TOUR : TEAM) : m ? ', ' + MODES[m][0].toLowerCase() : '';
  return w === 'net' ? 'Online' + (s.fill ? ', with computer players' : '') : w === 'here' ? listed(all) + game : s.solo === 1 ? 'Against ' + listed(all.slice(1)) + game : s.solo === 3 ? 'All eight courses against six computer players, four rounds on each' : s.solo === 4 ? `${TEAM}, with ${listed(MATES.map(i => G.RIVALS[i].name))} on your side` : s.solo ? 'Tournament against six computer players' : 'On your own';
};
const fits = (m, k) => { const a = k.filter(q => q !== 'off'), c = a.filter(q => q !== 'human').length; return !m || (m === 1 ? a.length === 2 : m === 2 ? a.length > 1 : !c); };   // match play is for two, skins for two to four, and the computer players are all in a tournament already
const games = (id, k, cur, put) => {  // only the games that fit who is playing. Says so when the one chosen no longer does
  let why = ''; if (!fits(cur, k)) { why = `${MODES[cur][0]} doesn't fit these players, so this is ${MODES[0][0].toLowerCase()} now. `; put(cur = 0); keep(); }
  const open = MODES.map((_, i) => i).filter(i => fits(i, k)); seg(id, open.map(i => MODES[i][0]), open.indexOf(cur), i => put(open[i])); $(id + 'Note').textContent = why + MODES[cur][1];
};

// ---- The pages ----
const stepsNow = () => [path, ...(path === 'solo' && set.solo === 1 && page !== 'solo' ? ['foes'] : []), page === 'solo' ? 'course' : { 4:'tour', 5:'away' }[modeOf(set, path)] || 'course', 'round'], draw = () => {
  for (const e of document.querySelectorAll('[data-page]')) e.hidden = !e.dataset.page.split(' ').includes(page);
  $('setup').dataset.at = page; const all = stepsNow(), n = all.indexOf(page) + 1; $('pageT').textContent = page === 'month' ? L.title(L.find(monthOn)?.month || L.now()) : page === 'round' ? modeOf(set, path) === 4 ? TOUR : modeOf(set, path) === 5 ? STEPS.away : G.COURSES[set.course].name : STEPS[page]; $('back').hidden = page === 'home'; $('stepN').textContent = page === 'tour' && B.tour() ? '' : n > 1 ? `Step ${n} of ${all.length}` : n ? 'Step 1' : '';
  $('me').hidden = !['solo', 'net', 'join', 'mnew', ...(set.club ? ['club'] : [])].includes(page); if (document.activeElement !== $('meN')) $('meN').value = set.names[0];
  if (page === 'devices') devPage(); if (page === 'club') clubPage(); $('bClub').hidden = !N.on;
  if (page === 'home') { if (wish) wished(); entry(); }
  if (page === 'solo') [...$('soloP').children].forEach((b, i) => b.setAttribute('aria-pressed', set.solo === i));
  if (page === 'foes') {
    $('foe').innerHTML = G.RIVALS.map(q => `<button type="button" data-i="${q.i}" aria-pressed="${set.foes.includes(q.i)}"><strong>${q.name}</strong><span>${q.note}</span></button>`).join(''); games('foeMode', kindsOf(set, 'solo'), set.foeMode, i => set.foeMode = i);
  }
  if (page === 'here') games('mode', set.kinds, set.mode, i => set.mode = i);
  if (page === 'tour') tourPage(); if (page === 'month') monthPage(); if (page === 'mnew') { seg('mLevel', LEVELS.map(l => l[0]), set.level, i => set.level = i); $('mLevelN').textContent = LEVELS[set.level][1]; seg('mRounds', ['One round', 'Four rounds'], +(set.monthly === 4), i => set.monthly = i ? 4 : 1); seg('mTee', G.TEES.map(t => t[1]), set.tee, i => set.tee = i); }
  if (page === 'net') seg('netFill', ['Only us', 'Add computer players'], +!!set.fill, i => set.fill = i);
  if (page === 'multi') { $('gNet').hidden = !N.on; $('netOff').hidden = N.on || !N.off; $('monthMine').innerHTML = L.all().length ? '<h3>Your monthly tours</h3><ul>' + L.all().map(c => { const s = L.find(c); return `<li><div><strong>${esc(listed(s.members.slice(0, 3).map(p => p.name)))}${s.members.length > 3 ? ` and ${s.members.length - 3} more` : ''}</strong><span>${monthLook(s)}</span></div><button type="button" data-code="${c}">Open</button></li>`; }).join('') + '</ul>' : ''; const mine = N.on ? N.mine().slice(0, 5) : []; $('netMine').innerHTML = mine.length ? '<h3>Your online games</h3><ul>' + mine.map(g => `<li><div><strong>${esc(N.nice(g.code))}</strong><span>${day(g.at)}</span></div><button type="button" data-code="${esc(g.code)}">Go back in</button></li>`).join('') + '</ul>' : ''; }
  if (page === 'course') $('course').innerHTML = G.COURSES.map((c, i) => c.gone ? '' : `${c.name === AWAY[0] ? '<h3>Neighbours</h3>' : ''}<button type="button" data-i="${i}" aria-pressed="${set.course === i}"><strong>${c.name}</strong><span>Par ${c.holes.reduce((a, h) => a + h.par, 0)}. ${PLACES[c.name] || ''}</span></button>`).join('');
  if (page === 'round') { $('whoN').textContent = whoOf(set, path); listHoles(); opts(); }
  $('goBox').hidden = !['foes', 'here', 'net', 'join', 'mnew', 'tour', 'away', 'round'].includes(page); $('start').textContent = page === 'tour' && B.tour() ? tourNext(B.tour()) : page === 'round' ? path === 'net' ? 'Create the game' : 'Tee off' : page === 'join' ? 'Join' : page === 'mnew' ? 'Create the tour' : 'Next';
};
const tourNext = t => `${t.open ? 'Resume' : 'Tee off'} at ${G.COURSES[t.list[t.k]].name}`;
const tourPage = () => {             // before a tour what it is, and during it how it stands
  const t = B.tour(), old = !t && B.tours().find(q => q.over && q.done.at(-1)), list = t?.list || COURSES, par = c => c.holes.reduce((a, h) => a + h.par, 0);
  $('tourB').innerHTML = (old ? `<h3>Your last tour</h3><p class="note">${esc(tourWon(old))}</p>${teamAt(old)}` : '') + (t ? '' : `<p class="note">A tournament on every course, four rounds on each, against all six computer players. Each one gives points, from ${B.POINTS[0]} for the winner and down. The most points after the last course wins the tour. That is ${many(list.length * 4, 'round')}, so stop when you like: it waits for you here.</p>`) + (t?.k ? `<h3>After ${t.k} of ${list.length}</h3>` + tourTable(t, t.k - 1) : '')
    + '<h3>Courses</h3><ol id="tourL">' + list.map((c, k) => { const r = t?.done[k], now = t && k === t.k, b = r && B.board(r, parOf), mine = r && b.filter(e => e.p); return `<li class="${now ? 'now' : ''}"><strong>${k + 1}. ${G.COURSES[c].name}</strong><span>${r ? `${esc(b[0].name)} won${mine[0] === b[0] ? '' : mine.length > 1 ? `, ${esc(mine[0].name)} ${placed(mine[0])}` : `, you were ${placed(mine[0])}`}` : now ? t.open ? state(t.open).slice(TOUR.length + 2) : 'Next' : `Par ${par(G.COURSES[c])}`}</span></li>`; }).join('') + '</ol>';
  $('tourEnd').hidden = !t; $('tourEnd').onblur();
};
let monthOn = '';                   // the code of the monthly tour on the screen
const monthLook = s => { if (s.month !== L.now()) return `${L.title(L.now())}: not begun`; const m = s.months[s.month], e = L.standings(s, s.month).find(q => q.p); return `${e?.played || 0} of ${m.list.length} played` + (e?.played ? `. You are ${placed(e)} with ${points(e.points)}` : ''); };
const monthPage = () => {
  const s = L.find(monthOn); if (!s) return; const m = s.months[s.month], now = s.month === L.now(), n = m.rounds * 18, known = m.list.every(c => G.COURSES[c] && !G.COURSES[c].gone), end = new Date(+s.month.slice(0, 4), +s.month.slice(5), 0).getDate();
  $('monthB').innerHTML = `<p class="note">${LEVELS[m.level][0]}, ${G.TEES[m.tee][1].toLowerCase()} tees, ${many(m.rounds, 'round')} on each course, in any order. Ends on ${end} ${L.month(s.month)}. Your first try counts, from the moment the ball is hit, so a round can't be played again.</p>` + (!known ? '<p class="note">This tour needs a newer version of the game. Reload the page.</p>' : monthTable(s, s.month) + '<h3>Courses</h3>' + (!now ? '<p class="note">A new month has begun. Connect to get its tour.</p>' : '<div id="monthL" class="picks">' + m.list.map((c, k) => {
    const { done, going } = L.course(s, s.month, k), me = done.find(e => e.p), at = s.mine[k]?.length || 0, on = at || s.now?.[k], top = done[0], g = going.find(e => e.p), best = top && !top.p ? `${esc(top.name)} leads at ${rel(top.over)}` : '', tag = at >= n ? 'div' : 'button type="button"';
    return `<${tag} data-k="${k}"><strong>${G.COURSES[c].name}</strong><span>${[me ? `You are ${placed(me)} of ${done.length} at ${rel(me.over)}` : on ? `Go on from hole ${at % 18 + 1}${m.rounds > 1 ? ` in round ${Math.floor(at / 18) + 1}` : ''}${g ? ', ' + rel(g.over) : ''}` : 'Not played yet', best].filter(Boolean).join('. ')}</span></${tag.split(' ')[0]}>`; }).join('') + '</div>'));
  $('monthCode').textContent = L.nice(s.code); $('monthLeave').onblur(); const old = Object.keys(s.months).filter(k => k < s.month && L.standings(s, k)[0]?.played).sort().reverse();
  $('monthOld').innerHTML = old.length ? '<h3>Earlier months</h3><ul>' + old.map(k => { const t = L.standings(s, k), top = t.filter(e => e.pos === 1), e = t.find(q => q.p); return `<li><strong>${L.month(k)} ${k.slice(0, 4)}</strong>: ${esc(listed(top.map(q => q.name)))} won with ${points(top[0].points)}${e?.played && !top.includes(e) ? `, you were ${placed(e)}` : ''}</li>`; }).join('') + '</ul>' : '';
};
const openMonth = (code, go = turnTo) => { monthOn = code; go('month'); if (N.on) L.get(code).then(() => { if (page === 'month' && !R) draw(); }, e => { if (page !== 'month' || R) return; if (!L.has(code)) { swap('multi'); say('That tour is no longer there.'); } else say(e.message + ' This is how it stood last time.'); }); };
const playMonth = async (k, from) => {   // on with the round if it has begun, here or on the server, or else a new one. from: the round in the book, when it does not start from the tour's page
  const code = monthOn, at = page; G.audio.start(); if (N.on) await Promise.race([L.get(code).catch(() => {}), new Promise(f => setTimeout(f, 3000))]); if (page !== at || R || monthOn !== code) return;   // the others may have played it since
  const s = L.find(code); if (from && (!s || s.month !== L.now())) return resume(from); if (!s) return swap('multi'); if (s.month !== L.now()) return draw(); const m = s.months[s.month], holes = days(m.rounds), id = L.id(code, s.month, k), done = s.mine[k] || [], there = B.open().find(r => r.id === id); if (done.length >= holes.length) { if (page !== 'month') turnTo('month'); return draw(); }
  const now = s.now?.[k]?.i === done.length ? s.now[k] : null, air = now?.air && { id, i:now.i, n:now.n, ...now.air }, local = there?.open;
  if (local && (local.i > done.length || local.i === done.length && (!now || !local.fresh && local.players[0].strokes >= now.n))) return resume(there, air);
  R = { mode:3, won:[], level:m.level, course:m.list[k], tee:m.tee, holes, i:done.length, seed:1 + (s.seed * 31 + k * 1013) % 9999, id, n:holes.length, field:rivals().map(f => ({ ...f, scores:[...(s.cpu[k]?.[f.rival] || [])] })), league:{ code, month:s.month, k }, players:[{ id:0, kit:0, name:s.members.find(p => p.id === s.you)?.name || nameOf(set, 0), cpu:false, scores:[...done], log:done.map(() => null), strokes:now?.n || 0, holed:false, ball:now ? { x:now.ball[0], z:now.ball[1] } : { x:0, z:0 } }] }; given = air || null; begin(!!now);
};
const twice = (id, name, f) => { const b = $(id); b.onblur = () => { b.classList.remove('sure'); b.textContent = name; }; b.onclick = () => { if (b.classList.contains('sure')) return f(); b.classList.add('sure'); b.textContent = 'Really ' + name[0].toLowerCase() + name.slice(1); }; };
twice('monthLeave', 'Leave this tour', async () => { try { await L.leave(monthOn); swap('multi'); } catch (e) { say(e.message); } });
$('monthB').onclick = e => { const b = e.target.closest('button[data-k]'); if (b) playMonth(+b.dataset.k); }; $('monthMine').onclick = e => { const c = e.target.closest('button')?.dataset.code; if (c) openMonth(c); };
$('bMnew').onclick = () => turnTo('mnew'); $('bMonth').onclick = () => openMonth(L.all()[0]);
L.changed = () => { if (R?.league && $('card').open && cardMode === 'over') { const y = $('card').scrollTop; card('over'); $('card').scrollTop = y; } if (phase === 'menu' && !R && ['home', 'month', 'multi'].includes(page)) calm(); };
const PLACES = { Nicklastorp:'Deep woods, and a lake along the 4th', 'Trummenäs':'By the sea east of Karlskrona', Carlskrona:'On the island of Almö, with two holes along the sea', 'Sölvesborg':'Flat, between pines and the sea', Ronneby:'Hills, woods and a pond along the 18th', 'Karlshamn, Gamla':'Old parkland among oaks and pines', 'Karlshamn, Nya':'Open fields, woods and many ponds', 'Olofström':'Open farmland, with a creek and ponds', 'Möre':'In Småland, along a winding river' }, AWAY = ['Möre'];   // AWAY: neighbours outside Blekinge, not in the tours;
let openOpt = null;                 // the round's choices are tiles that show what is chosen. Tap one to change it below, one at a time
const opts = () => {
  const m = modeOf(set, path), tour = m > 2, k = roundOf(set, path), list = [['level', 'Level', LEVELS[set.level][0]], ['round', 'Length', tour ? many(EVENTS[set.days], 'round') : k === 3 ? 'Hole ' + (set.one + 1) : LENGTHS[k]], ['tee', 'Tees', G.TEES[set.tee][1]], ['sky', 'Light', S.SKIES[set.sky][0]]].filter(q => m < 4 || q[0] !== 'round'); $('p-round').hidden = true;
  $('opts').innerHTML = list.map(([id, a, b]) => `<button type="button" id="o-${id}" aria-expanded="${openOpt === id}" aria-controls="p-${id}"><span>${a}</span><strong>${b}</strong></button>`).join('');
  for (const [id] of list) { $('p-' + id).hidden = openOpt !== id; $('o-' + id).onclick = () => { openOpt = openOpt === id ? null : id; opts(); $('o-' + id).focus(); if (openOpt) $('p-' + openOpt).scrollIntoView({ block:'nearest' }); }; }
  seg('level', LEVELS.map(l => l[0]), set.level, i => set.level = i); $('levelNote').textContent = LEVELS[set.level][1]; seg('tee', G.TEES.map(t => t[1]), set.tee, i => set.tee = i);
  if (tour) seg('round', EVENTS.map(n => many(n, 'round')), set.days, i => set.days = i); else seg('round', path === 'net' ? LENGTHS : LENGTHS.slice(0, 4), k, i => set.round = i); $('pick').hidden = tour || k !== 3;
  $('skyNote').textContent = S.SKIES[set.sky][1]; seg('sky', S.SKIES.map(s => s[0]), set.sky, i => { if (set.sky === i) return; set.sky = i; lastHole = -1; moveTo(); });
};
const segs = () => {
  if (phase === 'menu') draw();
  seg('units', ['Yards', 'Metres'], +(set.units === 'm'), i => set.units = i ? 'm' : 'yd'); seg('sound', ['Sound off', 'Sound on'], set.sound, i => { if (+G.audio.on !== i) G.audio.toggle(); set.sound = i; }); seg('again', ['Replays off', 'Replay great shots'], set.again, i => set.again = i); seg('qual', ['Fast', 'Balanced', 'Finest'], set.qual, i => { set.qual = i; pace.reset(i); sharp(); });
};
const rows = () => {                // friends on this device: two people, and up to two more who can be computer players
  set.kinds[0] = set.kinds[1] = 'human'; if (set.kinds[2] === 'off') set.kinds[3] = 'off';
  $('rows').innerHTML = set.names.map((n, i) => { const c = rivalOf(set.kinds[i]); return `<div class="row${c ? ' cpu' : set.kinds[i] === 'off' ? ' off' : ''}"${i === 3 && set.kinds[2] === 'off' ? ' hidden' : ''}><input id="n${i}" maxlength="14" value="${esc(n)}" aria-label="Name of player ${i + 1}">${i < 2 ? '' : `<select id="k${i}" aria-label="Player ${i + 1} is"><option value="off">Not playing</option><option value="human">Person</option><optgroup label="Computer">${G.RIVALS.map(q => `<option value="cpu${q.i}">${q.name}</option>`).join('')}</optgroup></select><p>${c ? c.note : ''}</p>`}</div>`; }).join('');
  set.names.forEach((_, i) => { $('n' + i).oninput = e => { set.names[i] = e.target.value; keep(); }; if (i > 1) { $('k' + i).value = set.kinds[i]; $('k' + i).onchange = e => { set.kinds[i] = e.target.value; keep(); rows(); draw(); $('k' + i).focus(); }; } });
};
const listHoles = () => { $('oneHole').innerHTML = G.COURSES[set.course].holes.map((h, i) => `<option value="${i}">${i + 1}. Par ${h.par}</option>`).join(''); $('oneHole').value = set.one; }; $('oneHole').onchange = e => { set.one = +e.target.value; keep(); opts(); };
const start0 = w => { path = w; if (w === 'here') rows(); turnTo(w); };

// The course behind the menu. It loads in short turns while the player goes on, and can be stopped halfway.
let moving = null;
let asked = 0;                      // counts what the scene was last told to do, so that a course that arrives late is not shown
const halt = () => { asked++; uncover(); if (moving) { moving.return(); moving = null; lastHole = -1; } };   // return: the scene tidies up after itself
const moveTo = async () => {
  halt(); const n = G.COURSES[set.course].menu; if (lastHole === n + 100 * set.course) return; if (!G.has(set.course)) { const mine = asked; try { await G.need(set.course); } catch { return; } if (mine !== asked || phase !== 'menu') return; }   // the old view stays until the new one is here, or for good without a connection
  const work = moving = loading(n);
  for (;;) { const t0 = performance.now(); do if (work.next().done) { moving = null; return; } while (performance.now() - t0 < 8); await rest(); if (moving !== work) return; }
};
$('back').onclick = goBack; $('bSolo').onclick = () => start0('solo'); $('bMulti').onclick = () => N.on || N.off ? turnTo('multi') : start0('here'); $('bHere').onclick = () => start0('here'); $('bNet').onclick = () => start0('net'); $('bJoin').onclick = () => { $('netCode').value = ''; turnTo('join'); };
$('meN').oninput = e => { set.names[0] = e.target.value; keep(); if (page === 'club') $('houseWN').textContent = `You are ${nameOf(set, 0)} here.`; }; $('meN').onchange = () => { if (page === 'club') tellNow(); };
$('soloP').onclick = e => { const b = e.target.closest('button'); if (!b) return; set.solo = [...$('soloP').children].indexOf(b); keep(); turnTo(['course', 'foes', 'course', 'tour', 'away'][set.solo]); };
$('foe').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, on = set.foes.includes(i); if (on && set.foes.length === 1) return; set.foes = on ? set.foes.filter(f => f !== i) : [...set.foes, i].slice(-3); keep(); draw(); $('foe').querySelector(`[data-i="${i}"]`).focus(); };   // one to three opponents: a fourth takes the place of the first
$('course').onclick = e => { const b = e.target.closest('button'); if (!b) return; set.course = +b.dataset.i; keep(); moveTo(); turnTo('round'); };
const teeOff = () => {
  G.audio.start(); const mode = modeOf(set, path), tour = mode > 2, holes = holesOf(set, path); if (mode !== 4) set.last = Object.fromEntries(['names', 'kinds', 'solo', 'foes', 'foeMode', 'mode', 'course', 'level', 'tee', 'round', 'days', 'one', 'sky'].map(k => [k, JSON.parse(JSON.stringify(set[k]))])), set.last.path = path; if (mode === 5) set.last.course = THERE; keep(); if (mode === 5) return teeOffTeam([{ id:0, name:nameOf(set, 0) }], set.level, set.tee, '');
  const players = kindsOf(set, path).map((k, i) => ({ k, i })).filter(q => q.k !== 'off').map(({ k, i }) => { const c = rivalOf(k); return { id:i, kit:c ? 4 + c.i : i, name:c ? c.name : nameOf(set, i), cpu:!!c, ...(c ? { rival:c.i } : {}), scores:[] }; });
  players.forEach((p, i) => { const n = players.slice(0, i).filter(q => q.cpu && q.rival === p.rival).length; if (p.cpu && n) p.name += ' ' + (n + 1); });
  R = { mode:Math.min(mode, 3), won:[], level:set.level, course:mode === 4 ? COURSES[0] : set.course, tee:set.tee, holes, i:0, players, seed:1 + Math.random() * 9999 | 0, ...(tour ? { id:B.id(), n:holes.length, field:rivals() } : {}), ...(mode === 4 ? { tour:{ id:B.id(), k:0, list:COURSES } } : {}) }; begin();
};
const rivals = () => G.RIVALS.map(c => ({ rival:c.i, name:c.name, kit:4 + c.i, scores:[] }));
const teeOffTour = t => {            // the next tournament, with the players, level and tees of the one before
  const l = t.done.at(-1), holes = days(4); G.audio.start(); R = { mode:3, won:[], level:l.level, course:t.list[t.k], tee:l.tee, holes, i:0, players:l.players.map(p => ({ id:p.id, kit:p.id, name:p.name, cpu:false, scores:[] })), seed:1 + Math.random() * 9999 | 0, id:B.id(), n:holes.length, field:rivals(), tour:{ id:t.id, k:t.k, list:t.list } }; begin();
};
$('bTour').onclick = () => { path = 'solo'; turnTo('tour'); };
$('bAway').onclick = () => { const t = B.invite(), l = t?.done.at(-1); if (l) teeOffTeam(l.players.filter(p => !p.cpu), l.level, l.tee, t.id); };
twice('tourEnd', 'End this tour', () => { const t = B.tour(); if (t) B.endTour(t); draw(); $('pageT').focus(); });
$('bLast').onclick = () => { const { path:w, ...l } = JSON.parse(JSON.stringify(set.last)); Object.assign(set, l); path = w; teeOff(); };
$('setup').onsubmit = e => {        // the red button, or Enter in a field
  e.preventDefault(); if (page === 'club') return; if (page === 'devices') return $('devIn').hidden ? 0 : $('devUse').click(); if (page === 'round') return path === 'net' ? enter(n => N.create(n, cfgNow())) : teeOff();
  if (page === 'mnew') return enter(n => L.create(n, { level:set.level, tee:set.tee, rounds:set.monthly === 4 ? 4 : 1, list:COURSES }), true);
  if (page === 'join') { const c = N.clean($('netCode').value); return L.is(c) ? enter(n => L.join(c, n), true) : c.length !== 8 ? say('That is not a whole code. It has eight or nine letters and digits.') : enter(n => N.join(c, n)); }
  if (page === 'away') return turnTo('round'); if (page === 'tour') { const t = B.tour(); return !t ? turnTo('round') : t.open ? resume(t.open) : teeOffTour(t); }
  if (page === 'net' && !named()) return; if (page === path || page === 'foes') turnTo(modeOf(set, path) === 4 ? 'tour' : 'course');
};
const playable = r => !G.COURSES[r.open.course || 0].gone, resume = (r, a) => { if (!r || !playable(r)) return; given = a || null; G.audio.start(); R = JSON.parse(JSON.stringify(r.open)); $('book').close(); begin(true); };
const goOnWith = r => {               // a round in a monthly tour goes by way of the server, which knows of shots hit on another device
  const q = r?.open.league; if (!q || !L.has(q.code) || q.month !== L.now() || !playable(r)) return resume(r); $('book').close(); monthOn = q.code; playMonth(q.k, r);
};
$('resume').onclick = () => goOnWith(B.open().find(playable));
const state = r => { const o = r.open, h = o.players.filter(p => !p.cpu), p = h[0] || o.players[0]; if (o.team) return `${TEAM}, hole ${o.holes[o.i] + 1}${o.i ? ', ' + standing(o, p)[0].replace('A/S', 'all square').replace('dn', 'down') : ''}`; if (o.mode === 3) { const e = B.board(o, parOf).find(q => q.p === p); return (o.league ? L.title(o.league.month) + ', ' : o.tour ? TOUR + ', ' : '') + (o.n > 18 ? `round ${Math.min(o.n / 18, Math.floor(o.i / 18) + 1)}, ` : '') + (o.i >= o.n ? 'playoff' : `hole ${o.holes[o.i] + 1}`) + (o.i ? `, ${placed(e)}, ${e.over ? rel(e.over) : 'level par'}` : ''); } return `hole ${o.holes[Math.min(o.i, o.holes.length - 1)] + 1}${o.mode ? ', ' + standing(o, p)[0].replace('A/S', 'all square').replace('dn', 'down') : done(p) ? ', ' + (toPar(p, o) ? rel(toPar(p, o)) : 'level par') : ''}`; };

// ---- Rounds and statistics ----
const day = at => new Date(at).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }), len = r => r.holes.length === 1 ? `Hole ${r.holes[0] + 1}` : r.holes.length === 18 ? '18 holes' : r.holes[0] ? 'Back 9' : 'Front 9';
const pickB = { who:'', course:'', level:'' }; let shown = null;
const book = () => {
  const rounds = B.done(), open = B.open(), names = []; for (const r of rounds) for (const p of r.players) if (!p.cpu && !names.some(n => same(n, p.name))) names.push(p.name);
  if (!names.some(n => same(n, pickB.who))) pickB.who = names.find(n => same(n, set.names[0])) || names[0] || '';
  const opts = (id, list, cur) => { $(id).innerHTML = list.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join(''); $(id).value = cur; };
  opts('bWho', names.map(n => [n, n]), names.find(n => same(n, pickB.who)) || ''); opts('bCourse', [['', 'All courses'], ...G.COURSES.map((c, i) => [i, c.name]).filter(([i]) => !G.COURSES[i].gone || rounds.some(r => (r.course || 0) === i))], pickB.course); opts('bLevel', [['', 'All levels'], ...LEVELS.map((l, i) => [i, l[0]])], pickB.level);
  $('bPick').hidden = !rounds.length;
  const fits = rounds.filter(r => (pickB.course === '' || (r.course || 0) === +pickB.course) && (pickB.level === '' || r.level === +pickB.level)), tours = fits.filter(r => r.mode === 3 && r.net !== 1 && !r.team).map(r => B.board(r, parOf).find(e => e.p && same(e.name, pickB.who))).filter(Boolean), rows = fits.flatMap(B.rounds).flatMap(r => r.players.filter(p => !p.cpu && same(p.name, pickB.who)).map(p => ({ r, p }))), t = B.tally(rows, parOf), away = fits.filter(r => r.team && r.players.some(p => same(p.name, pickB.who))).map(r => B.team(r).up);
  const whole = pickB.course !== '' ? [] : B.tours().filter(t => t.over && t.done.at(-1) && (pickB.level === '' || t.done.at(-1).level === +pickB.level)).map(t => B.standings(t, t.list.length - 1, parOf).find(e => e.p && same(e.name, pickB.who))).filter(Boolean);
  const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '–', one = v => (Math.abs(v) < .05 ? 'E' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1));
  const tile = (v, n, x = '') => `<div><b>${v}</b><span>${n}</span>${x ? `<small>${x}</small>` : ''}</div>`, top = q => q ? rel(q.over) : '–', where = q => q ? `${esc(G.COURSES[q.r.course || 0].name)}, ${LEVELS[q.r.level][0].toLowerCase()}` : '';
  $('bStats').innerHTML = !rounds.length ? '<p>Finish a round and your scores and statistics show up here.</p>' : !t.holes ? '<p>No finished rounds like that yet.</p>' :
    '<div class="tiles">' + tile(t.rounds, t.rounds === 1 ? 'round' : 'rounds', `${t.holes} ${t.holes === 1 ? 'hole' : 'holes'}`) + tile(top(t.best18), 'best 18 holes', where(t.best18)) + tile(top(t.best9), 'best 9 holes', where(t.best9)) + tile(one(t.over / t.holes * 18), 'average', 'to par over 18 holes')
    + tile(pc(t.fair, t.fairs), 'fairways hit', t.fairs ? of(t.fair, t.fairs, '') : '') + tile(pc(t.greens, t.logged), 'greens in regulation', t.logged ? of(t.greens, t.logged, '') : '') + tile(t.logged ? (t.putts / t.logged * 18).toFixed(1) : '–', 'putts', 'over 18 holes') + tile(t.drive ? D(t.drive) : '–', 'longest drive') + (t.match.some(Boolean) ? tile(t.match.join('–'), 'matches', 'won, lost, halved') : '') + (away.length ? tile([away.filter(u => u > 0), away.filter(u => u < 0), away.filter(u => !u)].map(a => a.length).join('–'), 'away matches', 'won, lost, halved') : '') + (t.skinRounds ? tile(t.skins, 'skins won', `in ${t.skinRounds} ${t.skinRounds === 1 ? 'game' : 'games'}`) : '') + (tours.length ? tile(tours.filter(e => e.pos === 1).length, tours.filter(e => e.pos === 1).length === 1 ? 'tournament won' : 'tournaments won', `of ${tours.length}, best ${nth(Math.min(...tours.map(e => e.pos)))}`) : '') + (whole.length ? tile(whole.filter(e => e.pos === 1).length, whole.filter(e => e.pos === 1).length === 1 ? 'tour won' : 'tours won', `of ${whole.length}`) : '') + '</div>'
    + `<table class="kinds"><thead><tr>${['Eagle or better', 'Birdie', 'Par', 'Bogey', 'Double or worse'].map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody><tr>${t.kinds.map((n, i) => `<td class="${i < 2 && n ? 'u' : ''}">${n}</td>`).join('')}</tr></tbody></table>`;
  const row = (r, text, act, what = '') => `<li data-id="${esc(r.id)}"><div><strong>${text}</strong><span>${what}${LEVELS[(r.open || r).level][0]}, ${day(r.at)}</span></div>${act}<button data-do="del">Delete</button></li>`;
  $('bOpen').innerHTML = open.length ? '<h3>Unfinished</h3><ul>' + open.map(r => row(r, `${esc(G.COURSES[r.open.course || 0].name)}, ${state(r)}`, playable(r) ? '<button data-do="go">Resume</button>' : '', playable(r) ? '' : 'Course no longer in the game, ')).join('') + '</ul>' : '';
  $('bDone').innerHTML = fits.length ? '<h3>Finished</h3><ul>' + fits.map(r => { const p = r.players.find(q => !q.cpu && same(q.name, pickB.who)) || r.players[0]; return row(r, `${esc(G.COURSES[r.course || 0].name)}${same(p.name, pickB.who) ? '' : ', ' + esc(p.name)}${r.team ? (m => ', ' + (m.up ? (m.up > 0 ? 'won ' : 'lost ') + teamBy(m) : 'halved'))(B.team(r)) : r.mode === 3 ? ', ' + (e => e.pos === 1 && !e.tie ? 'won' : placed(e))(B.board(r, parOf).find(e => e.p === p)) : r.mode ? ', ' + won(r, p) : ' ' + rel(toPar(p, r))}`, `<button data-do="card" aria-expanded="${shown === r.id}">Card</button>`, (r.net ? 'Online, ' : r.mode ? (r.team ? TEAM : r.league ? L.title(r.league.month) : r.tour ? TOUR : MODES[r.mode][0]) + ', ' : '') + (r.mode === 3 && !(r.n % 18) ? many(r.n / 18, 'round') : r.team ? many(r.n, 'hole') : len(r)) + ', ') + (shown === r.id ? `<li class="sheet"><div>${r.team ? teamTable(r) : r.mode === 3 ? table(r) + tourAt(r) : ''}${(r.team ? [] : B.rounds(r)).map((d, k) => (r.mode === 3 && r.n > 18 ? `<h3>Round ${k + 1}</h3>` : '') + sheet(d, [...d.players].sort((a, b) => toPar(a, d) - toPar(b, d)))).join('')}${r.players.filter(q => !q.cpu && q.log.length).map(q => `<p class="sums">${r.players.length > 1 ? esc(q.name) + ': ' : ''}${sums(q)}</p>`).join('')}</div></li>` : ''); }).join('') + '</ul>' : '';
};
$('bBook').onclick = () => { shown = null; book(); $('book').showModal(); $('book').scrollTop = 0; };
$('bHelp').onclick = () => { $('linkB').hidden = !N.on && !K.on(); $('bLink').textContent = K.on() ? 'Your devices' : 'Link your devices'; $('help').showModal(); $('help').scrollTop = 0; }; $('helpGo').onclick = () => $('help').close();
// Installing: some browsers let the page ask. On an iPhone the player has to do it by hand, and we can only say how.
let offer = null; if (navigator.standalone === false && !window.claude) { $('install').hidden = $('installT').hidden = false; $('bInstall').hidden = true; }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; $('install').hidden = false; }); addEventListener('appinstalled', () => { offer = null; $('install').hidden = true; });
$('bInstall').onclick = async () => { const o = offer; if (!o) return; offer = null; $('install').hidden = true; await o.prompt(); };   // a browser lets us ask once
$('bookGo').onclick = () => $('book').close();
for (const [id, k] of [['bWho', 'who'], ['bCourse', 'course'], ['bLevel', 'level']]) $(id).onchange = e => { pickB[k] = e.target.value; book(); };
$('bookB').onclick = e => { const b = e.target.closest('button'), id = b?.closest('li')?.dataset.id; if (!id) return; const a = b.dataset.do;
  if (a === 'go') goOnWith(B.open().find(r => r.id === id)); else if (a === 'card') { shown = shown === id ? null : id; book(); $('bookB').querySelector(`[data-id="${CSS.escape(id)}"] [data-do=card]`)?.focus(); }
  else if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Really delete'; b.onblur = () => { b.classList.remove('sure'); b.textContent = 'Delete'; }; } else { B.remove(id); book(); entry(); $('bookGo').focus(); } };
// The first page: what to play stands still at the top. Below it are at most three ways to go on, the most useful first, each with a small button of its own, so that a stray press starts nothing.
const ROWS = ['rowR', 'rowT', 'rowA', 'rowM', 'rowL']; let handAt = -1e4, rowsAt = -1e4, calmT = 0; const shownRows = () => ROWS.map(i => $(i).hidden).join();   // handAt: when a finger or the mouse last moved on the menu. rowsAt: when the rows last changed by themselves
const entry = () => {
  const text = (t, n, a, b) => { $(t).textContent = a; $(n).textContent = b; }, r = B.open().find(playable), t = B.tour(), c = L.all()[0], s = c && L.find(c), l = set.last, inv = B.invite(), cap = v => v[0].toUpperCase() + v.slice(1);
  if (r) text('resumeT', 'resumeN', G.COURSES[r.open.course || 0].name, `${cap(state(r))}, ${LEVELS[r.open.level][0].toLowerCase()}`);
  if (t && !t.open) { const e = B.standings(t, t.k - 1, parOf).find(e => e.p); text('tourT', 'tourN', TOUR, `Next: ${G.COURSES[t.list[t.k]].name}, ${t.k + 1} of ${t.list.length}` + (e ? `. ${e.name} is ${placed(e)} with ${points(e.points)}` : '')); }
  if (inv) text('awayT', 'awayN', 'Away match at Möre', 'Your tour is done, and Småland has challenged Blekinge'); if (s) text('monthT0', 'monthN', L.title(L.now()), monthLook(s));
  if (l) { const name = G.COURSES[l.course]?.name || 'Another course'; text('lastT', 'lastN', name, `${cap(describe({ ...l, holes:holesOf(l, l.path) }, 1).slice(name.length + 2))}. ${whoOf(l, l.path)}`); }
  const on = [r, t && !t.open, inv, s, l].map(Boolean); let n = 0; ROWS.forEach((i, k) => $(i).hidden = !on[k] || ++n > 3); $('goOn').hidden = !n;
};
for (const e of ['pointermove', 'pointerdown']) $('menu').addEventListener(e, () => handAt = performance.now(), { passive:true });
const calm = () => {                 // news from the server or another device. The rows don't change while the player is about to press one
  clearTimeout(calmT); if (phase !== 'menu' || R || document.querySelector('.sure')) return; if (page !== 'home') return draw(); if (performance.now() - handAt < 1000) return void (calmT = setTimeout(calm, 300));
  const was = shownRows(); draw(); if (was !== shownRows()) rowsAt = performance.now();
};
$('goOn').addEventListener('click', e => { if (performance.now() - rowsAt < 500) e.stopPropagation(); }, true);   // a row that came up under the finger was not what the player meant
B.changed = () => { if (phase === 'menu' && !R && ['home', 'tour'].includes(page)) calm(); if ($('book').open && !document.querySelector('.sure')) book(); };
const menu = () => { if (N.code) N.close(); unwind(() => mark0('')); fresh(); carry = null; $('carry').hidden = true; if ($('card').open) { cardMode = null; $('card').close(); } R = null; shot = reel = own = null; G.field.clear(); due = []; news(''); leaders(); moveTo(); wind = { x:2.5, z:1 }; scape(); P = null; phase = 'menu'; t = 0; body.className = 'menu'; big(false); S.showGrid = false; S.aim.visible = S.pline.visible = S.peg.visible = false; S.path = []; S.ball.visible = false; S.tufts.count = 0; S.setBall(0, -9, 0); Go.g.position.y = -99; show('home'); segs(); };

// ---- Your devices ---- see link.js
const K = G.link; let devSay = '', devCode = null, devRec = '';   // devCode: the code on the screen, { code, end, n: how many devices there were }
const PICK = { names:a => Array.isArray(a) && a.length === 4 && a.every(n => typeof n === 'string' && n.length <= 14), kinds:a => Array.isArray(a) && a.length === 4 && a.every(k => /^(human|off|cpu[0-5])$/.test(k)), foes:a => Array.isArray(a) && a.length > 0 && a.length < 4 && a.every(i => G.RIVALS[i]), course:c => !!G.COURSES[c] && !G.COURSES[c].gone, ...Object.fromEntries(Object.entries({ solo:4, foeMode:2, level:2, mode:3, tee:G.TEES.length - 1, round:5, days:2, one:17, sky:S.SKIES.length - 1 }).map(([k, m]) => [k, v => Number.isInteger(v) && v >= 0 && v <= m])) };
const picked = (o, sky) => Object.fromEntries(Object.keys(PICK).filter(k => (sky || k !== 'sky') && o?.[k] != null && PICK[k](o[k])).map(k => [k, JSON.parse(JSON.stringify(o[k]))]));
const mix = o => { const l = o?.last, q = picked(l, 1); return { ...picked(o), ...(G.club.is(o?.club) ? { club:o.club } : {}), ...(l && ['solo', 'here', 'net'].includes(l.path) && Object.keys(q).length === Object.keys(PICK).length ? { last:{ ...q, path:l.path } } : {}) }; };   // the choices that follow the player: who, where and how. Not sound, picture, units or light
let wish = null; const wished = () => { Object.assign(set, wish); wish = null; keep(); tellClub(); };   // choices from another device wait until the first page is up
K.prefs = { get:() => mix({ ...set, ...wish }), put:o => { wish = mix(o); if (phase === 'menu' && !R && page === 'home') calm(); } };
let moved = '';                     // the round on the screen has gone on somewhere else
K.took = ids => { if (R && !R.net && ids.has(R.id) && cardMode !== 'over') { moved = R.id; handOver(); } };
const handOver = () => {             // the other device has it now. Here the player goes back to the first page, where Resume takes it back
  if (!moved) return; if (R?.id !== moved) return moved = ''; if (!['intro', 'aim', 'rest', 'card', 'wait'].includes(phase)) return; const r = B.get(moved); moved = ''; menu();
  say(r?.open ? 'This round continues on your other device. Press Resume round to take it back.' : r?.done ? 'This round was finished on your other device.' : 'This round was deleted on your other device.');
};
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 6 ? 'just now' : m < 60 ? m + ' minutes ago' : m < 1440 ? many(Math.round(m / 60), 'hour') + ' ago' : 'on ' + day(t); };
const devPage = () => {
  const on = K.on(), q = K.info(); if (devCode && (!on || devCode.end < Date.now())) devCode = null; if (devCode && q.devices.length > devCode.n) { devSay = `${q.devices.at(-1).name} is linked now.`; devCode = null; }
  $('devN').textContent = devSay || (!N.on ? 'There is no connection to the server right now.' : !on ? 'Link your devices, and your rounds, statistics and tours follow you. Stop after any shot on one, and go on from there on the other. No account is needed: the server keeps a copy for your devices only.' : K.note || (q.devices.length > 1 ? 'Your rounds, statistics and tours are the same on all of these.' : ''));
  $('devShow').hidden = !devCode; if (devCode && $('devC').textContent !== K.nice(devCode.code)) { $('devC').textContent = K.nice(devCode.code); const m = G.qr(location.href.split('#')[0] + '#' + devCode.code); $('devQ').innerHTML = m ? `<svg viewBox="-4 -4 ${m.length + 8} ${m.length + 8}" role="img" aria-label="QR code with the link"><path d="${m.map((r, y) => r.map((v, x) => v ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/></svg>` : ''; }
  $('devNew').hidden = !!devCode || !on && !!$('devI').value; $('devNew').textContent = on ? 'Link another device' : 'Link a device'; $('devNew').disabled = $('devUse').disabled = !N.on; $('devIn').hidden = on || !!devCode; $('devOn').hidden = !on; if (!on) { devRec = ''; return; }
  if (!$('devL').querySelector('.sure')) $('devL').innerHTML = q.devices.map(p => `<li><div><strong>${esc(p.name)}</strong><span>${p.id === q.you ? 'This device' : 'Used ' + ago(p.at)}</span></div><button type="button" data-id="${+p.id}">${p.id === q.you ? 'Unlink' : 'Remove'}</button></li>`).join('');
  $('devR').textContent = devRec ? K.nice(devRec) : ''; $('devRN').textContent = devRec ? 'Write this down and keep it safe. It links a new device at any time, and is only shown now.' : q.recover ? 'You have a recovery code. If you make a new one, the old one stops working.' : 'With a recovery code you can link a new device even if all the others are gone.'; $('devRec').hidden = !!devRec; $('devRB').hidden = q.devices.length < 2 && !q.recover && !devRec; if (!$('devRec').classList.contains('sure')) $('devRec').textContent = q.recover ? 'Make a new recovery code' : 'Get a recovery code'; if (!$('devDel').classList.contains('sure')) $('devDel').onblur();
};
const devDo = async (b, f) => { say(''); b.disabled = true; try { await f(); } catch (e) { say(e.message); } b.disabled = false; if (page === 'devices' && !R) draw(); };
K.changed = () => { if (phase === 'menu' && !R && ['devices', 'multi'].includes(page) && !document.querySelector('.sure')) draw(); };
$('bLink').onclick = () => { $('help').close(); devSay = devRec = ''; turnTo('devices'); };
$('devNew').onclick = () => devDo($('devNew'), async () => { devSay = ''; await K.begin(); const a = await K.code(); devCode = { code:a.code, end:Date.now() + a.mins * 6e4, n:a.devices.length }; });
$('devI').oninput = () => $('devNew').hidden = !!$('devI').value;
$('devUse').onclick = () => devDo($('devUse'), async () => { const c = N.clean($('devI').value); if (!K.is(c) && c.length !== 16) throw new Error('That is not a whole code. It has nine letters and digits, or sixteen for a recovery code.'); await K.use(c); $('devI').value = ''; devSay = 'This device is linked. Your rounds are on the first page and under Statistics.'; });
$('devL').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (!b.classList.contains('sure')) { const was = b.textContent; b.classList.add('sure'); b.textContent = 'Really ' + was.toLowerCase(); b.onblur = () => { b.classList.remove('sure'); b.textContent = was; }; return; } b.classList.remove('sure'); devDo(b, async () => { const self = +b.dataset.id === K.info().you, had = K.info().recover, others = K.info().devices.length > 1; await K.remove(+b.dataset.id); if (!self && set.club) { G.club.drop(set.club); set.club = G.club.make(); keep(); tellClub(); K.sync(); } devSay = self ? 'This device is no longer linked. It keeps the rounds it has.' + (others ? ' Your places in online games and monthly tours stay on the others.' : '') + (had && others ? ' The recovery code has stopped working, so make a new one on another device.' : '') : 'Removed. That device keeps the rounds it has, but gets no new ones, and it can no longer play in your online games and monthly tours.' + (had ? ' The old recovery code has stopped working too, so make a new one.' : '') + (K.lost.length ? ` But someone had already changed the key to your place in ${listed(K.lost.map(q => q.kind === 'tour' ? L.nice(q.code) : N.nice(q.code)))}, so you may have to join again.` : '') + (K.info()?.renew || Object.keys(K.info()?.turn || {}).length ? ' The keys to your places are changed when the connection is back.' : ''); devRec = ''; }); };
$('devRec').onclick = () => devDo($('devRec'), async () => { devSay = ''; devRec = (await K.recover()).code; });
twice('devDel', 'Delete everything from the server', () => { $('devDel').classList.remove('sure'); devDo($('devDel'), async () => { await K.erase(); if (set.club) { G.club.drop(set.club); set.club = ''; keep(); tellClub(); } devSay = 'Deleted from the server, and your devices are no longer linked. Each keeps the rounds it has.'; }); });
setInterval(() => { handOver(); if (devCode && phase === 'menu' && !R && page === 'devices') { K.sync(); draw(); } }, 3000);

// ---- The clubhouse ---- see club.js
const C = G.club, tellClub = () => C.tell(set.club, nameOf(set, 0));
const bars = (v, from) => {          // rounds a week. The number is on the highest one, and on the one that is pointed at or tapped
  const top = Math.max(...v), W = 7 * 864e5, name = i => new Date(from + i * W).toLocaleDateString('en-GB', { day:'numeric', month:'short', timeZone:'UTC' }), hi = v.lastIndexOf(top);
  return `<div id="weeks" role="list" aria-label="Rounds each week">${v.map((n, i) => `<div role="listitem" tabindex="0" class="${i === hi && n ? 'top' : ''}" aria-label="Week from ${name(i)}: ${many(n, 'round')}"><b>${n}</b><i style="height:${n ? Math.max(4, n / top * 64) : 0}px"></i><span>${name(i)}</span></div>`).join('')}</div><p id="weeksX"><span>${name(0)}</span><span>This week</span></p>`;
};
const clubPage = () => {
  const d = C.data, player = n => n ? esc(n) : 'A player', far = v => Math.abs(v) < .05 ? 'E' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1), name = i => G.COURSES[i] ? esc(G.COURSES[i].name) : 'A course';
  $('houseN').textContent = !d ? C.failed ? 'There is no connection to the server right now.' : 'Loading...' : C.failed ? 'There is no connection to the server right now. This is how it stood last time.' : !d.rounds ? 'No finished rounds yet. Online games, monthly tours and rounds from linked devices show up here.' : 'From everyone who plays here: online games, monthly tours, and rounds from linked devices.';
  seg('houseW', ['Hidden', 'Show my name'], +!!set.club, i => { if (!i === !set.club) return; if (i) set.club = C.make(); else { C.drop(set.club); set.club = ''; } keep(); K.sync(); tellNow(); }); $('houseWN').textContent = set.club ? `You are ${nameOf(set, 0)} here. Anyone with the address of the game can see it, with your records and your results in online games and tours.` : 'Your rounds count, but only as "A player".';
  if (!d?.rounds) { $('houseB').innerHTML = ''; return; }
  const { kinds, courses } = C.sums(d), tile = (v, n, x = '') => `<div><b>${v}</b><span>${n}</span>${x ? `<small>${x}</small>` : ''}</div>`, num = v => Number(v).toLocaleString('en-GB'), one = (v, a, b) => v === 1 ? a : b, hole = h => `<li><span>Hole ${h.h + 1}, par ${h.par}</span><b>${far(h.over)}</b></li>`;
  const open = new Set([...document.querySelectorAll('#houseB details[open]')].map(e => e.dataset.i));
  $('houseB').innerHTML = '<div class="tiles">' + tile(num(d.rounds), one(d.rounds, 'round', 'rounds'), `${num(d.holes)} holes`) + tile(num(d.strokes), 'strokes') + tile(num(kinds[0]), one(kinds[0], 'hole in one', 'holes in one')) + tile(num(kinds[1]), one(kinds[1], 'eagle or better', 'eagles or better')) + tile(num(kinds[2]), one(kinds[2], 'birdie', 'birdies')) + tile(num(d.pens), one(d.pens, 'ball lost', 'balls lost'), 'in water or out of bounds') + (d.drive ? `<div class="wide" data-round="${esc(d.drive.id)}"><b>${D(d.drive.d)}</b><span>longest drive</span><small>${player(d.drive.name)}, ${name(d.drive.c)}, ${day(d.drive.at)}</small></div>` : '') + '</div>'
    + '<div class="hWeeks"><h3>Rounds each week</h3>' + bars(d.weeks, d.week - (d.weeks.length - 1) * 7 * 864e5) + '</div>'
    + '<div class="hCourses"><h3>Courses</h3><div id="houseC">' + courses.map(c => `<details data-i="${c.i}"${open.has(String(c.i)) ? ' open' : ''}><summary><strong>${name(c.i)}</strong>${c.best ? `<b>Record ${rel(c.best.over)}</b>` : ''}<span>${many(c.n, 'round')}${c.avg == null ? '' : `, average ${far(c.avg)} over 18 holes`}</span></summary>${c.best ? `<p data-round="${esc(c.best.id)}">Record: ${c.best.t} strokes by ${c.best.name ? esc(c.best.name) : 'a player'}. ${LEVELS[c.best.level]?.[0] || ''}, ${(G.TEES[c.best.tee]?.[1] || '').toLowerCase()} tees, ${day(c.best.at)}</p>` : '<p>No record yet. It takes a whole round of 18 holes.</p>'}${c.hard.length ? `<div class="hHoles"><div><h4>Hardest holes, average to par</h4><ul>${c.hard.map(hole).join('')}</ul></div><div><h4>Easiest holes</h4><ul>${c.easy.map(hole).join('')}</ul></div></div>` : `<p>The hardest and easiest holes show up when they have been played ${C.FEW} times.</p>`}</details>`).join('') + '</div></div>'
    + (d.latest.length ? '<div class="hNews"><h3>Latest results</h3><ul id="houseL">' + d.latest.filter(g => G.COURSES[g.c]).map(g => `<li><strong>${name(g.c)}</strong><span>${g.month ? L.title(g.month) : 'Online game'}, ${day(g.at)}</span>${g.players.map(p => `<div><span>${player(p.name)}</span><b>${rel(p.t - p.h.reduce((a, h) => a + (G.COURSES[g.c].holes[h]?.par || 0), 0))}</b></div>`).join('')}</li>`).join('') + '</ul></div>' : '');
};
const loadClub = () => C.load().then(() => { if (phase === 'menu' && !R && page === 'club') draw(); });
const tellNow = () => tellClub().then(ok => { loadClub(); if (!ok) setTimeout(() => tellClub().then(loadClub), 3500); });   // changed twice in a moment: the second one waits a little
$('bClub').onclick = () => { turnTo('club'); tellClub().finally(loadClub); };

// ---- Multiplayer: new game, join, and the waiting room ----
const mark0 = code => history.replaceState(history.state, '', location.pathname + location.search + (code ? '#' + code : ''));   // the code in the address: a reload comes back to the game
const say = m => { $('netE').textContent = m || ''; $('netE').hidden = !m; };
const cfgNow = () => ({ course:set.course, level:set.level, tee:set.tee, holes:holesOf(set, 'net'), fill:!!set.fill });
const describe = (c, short) => `${G.COURSES[c.course]?.name || 'Another course'}, ${c.holes.length === 1 ? 'hole ' + (c.holes[0] + 1) : c.holes.length > 18 ? many(c.holes.length / 18, 'round') : c.holes.length === 18 ? '18 holes' : c.holes[0] ? 'back 9' : 'front 9'}, ${LEVELS[c.level][0].toLowerCase()}` + (short ? '' : `, ${(G.TEES[c.tee]?.[1] || '').toLowerCase()} tees`);
const room = m => {
  const host = (m.players.find(p => p.on) || m.players[0]).id === m.you; if (page !== 'room') { path = 'net'; turnTo('room'); } mark0(m.code); say(''); $('roomCode').textContent = N.nice(m.code); $('roomWhat').textContent = describe(m.cfg) + (m.cfg.fill ? '. Computer players take the empty places.' : '.');
  $('roomWho').innerHTML = m.players.map(p => `<li class="${p.on ? '' : 'off'}">${esc(p.name)}${p.id === m.you ? ' (you)' : ''}${p.on ? '' : ', away'}</li>`).join(''); $('roomGo').hidden = !host; $('roomGo').disabled = m.players.length < 2; $('roomGo').textContent = m.players.length < 2 ? 'Waiting for someone to join' : 'Start for all ' + m.players.length; $('roomWait').hidden = host;
};
const quitNet = why => { N.close(); if (R?.net) menu(); else mark0(''); if (page === 'room') swap('multi'); else if (page === 'home') turnTo('multi'); say(why); };
const named = () => { const n = set.names[0].trim(); if (!n) { say('Write your name first.'); $('meN').focus(); } return n; };
const enter = async (get, month) => { const n = named(); if (!n) return; say(''); G.audio.start(); $('start').disabled = true; try { const c = await get(n); if (month) { mark0(''); openMonth(c, swap); } else N.open(c); } catch (e) { say(e.message); } $('start').disabled = false; };
let off = false;                    // the line is down, and the player knows
N.heard = m => {
  if (off) { off = false; toast('Connected again'); ask(true); }   // the server restarts when there is a new version
  if (m.t === 'all' && !m.started) return room(m);
  if (m.t === 'all') { const me = m.players.find(p => p.id === m.you), b = brought; brought = null; if (!R && b?.code === m.code && b.scores.length > me.scores.length) { Object.assign(me, { scores:b.scores, strokes:0, ball:null }); m.log = b.log; m.air = null; netStart(m); return tellMe(); }
    if (!R) { const l = store.get(LAST); if (l?.code === m.code && l.id === me.id && later(l, { ...me, air:m.air }) > 0) { Object.assign(me, { scores:l.scores, strokes:l.strokes, ball:l.ball }); m.log = l.log; m.air = l.air; netStart(m); return void tellMe(l.air); } }   // strokes the server has not heard of   // the server had not heard the last score before the update
    const mine = R?.net?.code === m.code && R.players[0], at = mine && (mine.holed ? 0 : mine.strokes); if (!mine || me.scores.length > mine.scores.length || me.scores.length === mine.scores.length && me.strokes > at) return netStart(m);
    for (const p of m.players) { const f = R.field.find(q => q.rival === FRIEND + p.id); if (f) friend(f, p); } for (const f of R.field) if (!f.net) (m.cpu[f.rival] || []).forEach((s, i) => { if (s != null) f.scores[i] = s; });
    if (mine.scores.length > me.scores.length || at > me.strokes) tellMe(); for (const q of R.net.sums) if (m.cpu[q.rival]?.[q.i] == null) N.send(q); redraw(); }
  if (!R?.net) return;
  if (m.t === 'p') { const f = R.field.find(q => q.rival === FRIEND + m.p.id); if (!f) return; const k = f.scores.length; if (m.p.scores.length > k) finished(f, m.p.scores.length - 1, () => friend(f, m.p)); else friend(f, m.p); redraw(); }
  if (m.t === 'shot' && typeof m.d === 'string' && R.net.reels.length < 200) { R.net.reels.push({ rival:FRIEND + m.id, i:m.i, d:m.d }); redraw(); }
  if (m.t === 'cpu') { const f = R.field.find(q => q.rival === m.rival); if (f) f.scores[m.i] = m.score; if (phase === 'card' || phase === 'watch') redraw(); }
};
N.lost = () => { if (off) return; off = true; if (R?.net) toast('Connection lost. You can keep playing', 1, 4000); else say('Connection lost. Trying again.'); };
N.ended = why => { off = false; K.sync(); quitNet(why === 'key' ? 'One of the linked devices was removed. Go back in from the list.' : why === 'gone' ? 'That game is no longer there.' : 'The game was opened in another window or on another device.'); };
$('netMine').onclick = e => { const c = e.target.closest('button')?.dataset.code; if (c) { G.audio.start(); N.open(c); } }; $('roomGo').onclick = () => { G.audio.start(); N.send({ t:'start' }); }; $('roomLeave').onclick = () => { N.close('leave'); mark0(''); swap('multi'); };
const share = async (b, code) => { const url = location.href.split('#')[0] + '#' + code; try { if (navigator.share && phone.matches) await navigator.share({ title:'Blekinge Golf', url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy link', 1500); } } catch (e) { if (e.name !== 'AbortError') prompt('Copy this link', url); } }; $('roomCopy').onclick = () => share($('roomCopy'), N.code); $('monthCopy').onclick = () => share($('monthCopy'), monthOn);
const link = N.clean(location.hash.slice(1));   // an invitation in the address, or a reload in the middle of a game
const invited = c => { if (K.is(c)) { splash.end(); mark0(''); if (!K.on()) { $('devI').value = K.nice(c); devSay = 'Link this device to the one that showed you the code? Your rounds on both are put together, and nothing is lost.'; } else devSay = 'This device is already linked.'; if (page !== 'devices') turnTo('devices'); else draw(); return; } if (L.is(c)) { splash.end(); if (L.has(c)) return openMonth(c); $('netCode').value = L.nice(c); if (page !== 'join') turnTo('join'); return; } if (c.length !== 8 || c === N.code) return; splash.end(); if (N.mine().some(g => g.code === c)) N.open(c); else { $('netCode').value = N.nice(c); if (page !== 'join') turnTo('join'); } };
addEventListener('hashchange', e => { if (N.on && phase === 'menu' && !R) invited(N.clean(new URL(e.newURL).hash.slice(1))); });   // from the event: the first page has already cleared the address

// ---- New versions ---- An open game sees when the server has a newer one, and reloads where it does not disturb: on the first page of the menu, or on the way to the next hole.
const UP = 'golf-update', TRIED = 'golf-tried', tab = { get:k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set:(k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
let newer = 0, looked = 0, touched = 0, brought = tab.get(UP); tab.set(UP);   // brought: what the version before left for this one, { id } of a round here or { code, scores, log } of a game online
const findNet = async code => { if (!await N.find()) { if (page === 'multi') draw(); return; } looked = performance.now(); K.sync().finally(() => { L.sync(); tellClub(); }); if (phase !== 'menu') return; if (page === 'home' || page === 'multi') calm(); const c = code || link; if (!R && !N.code && !linked) invited(c); linked = true; };   // finds the server, at the start or when the connection is back
let linked = false;                 // the invitation has been seen to
const ask = async now => { if (document.visibilityState !== 'visible' || performance.now() - looked < (now ? 5e3 : 3e5)) return; looked = performance.now(); if (!N.on && N.off) await findNet(); newer = await N.newer(); if (newer === tab.get(TRIED)) newer = 0; };   // once for each version: if the reload did not bring it, another will not either
const reload = async left => { const v = await N.newer(); if (!v || v === tab.get(TRIED) || !left()) return false; if (!tab.set(TRIED, v)) return false; location.reload(); return true; };   // left: puts down what to go on with, and says if that went well
const resting = () => phase === 'menu' && !R && !N.code && page === 'home' && !document.querySelector('dialog[open]') && document.activeElement?.tagName !== 'INPUT' && performance.now() - touched > 3000;
const onward = async () => {         // to the next hole, by way of the new version if there is one
  if (!newer) return begin(); const r = R; newer = 0; body.className = 'intro'; phase = 'load'; P = null; hud0(); cover(r.holes[r.i]); $('hlP').textContent = 'Getting the new version';
  const same = () => R === r && phase === 'load' && !moving, left = () => { if (!same()) return false; if (r.net) return N.up && N.code === r.net.code && tab.set(UP, { code:N.code, scores:r.players[0].scores, log:r.players[0].log || [] });
    save(); const o = store.get('islands-rounds')?.[r.id]?.open; return !!o && o.i === r.i && o.players[0].scores.length === r.players[0].scores.length && tab.set(UP, { id:r.id }); };   // only if the round really is on the disk
  if (!await reload(left) && same()) begin();
};
for (const n of ['pointerdown', 'pointermove', 'keydown']) addEventListener(n, () => touched = performance.now(), { passive:true, capture:true });
document.addEventListener('visibilitychange', () => ask(true)); addEventListener('online', () => { looked = -1e4; ask(true); }); setInterval(() => { ask(N.off && phase === 'menu' && page === 'multi'); if (newer && resting()) { newer = 0; reload(resting); } }, 2000);

// ---- Without a connection ---- sw.js saves the game on the device once it has started, so that it does not slow the start down
const keepFiles = async () => {
  const w = navigator.serviceWorker; if (!w || !N.v || window.claude || !/^http/.test(location.protocol)) return; const own = () => w.controller?.scriptURL.endsWith('sw.js?v=' + N.v), show = () => $('offline').hidden = !own(); w.addEventListener('controllerchange', show); show();
  try { await w.register('sw.js?v=' + N.v); if (matchMedia('(display-mode:standalone)').matches || navigator.standalone) await navigator.storage?.persist?.(); } catch (e) { console.warn('Not saved for playing without a connection:', e.message); }   // persist: an installed game and its rounds should not be cleared away
};

// ---- Start ----
let last = 0; const pace = G.pace(set.qual), sharp = () => { S.scale = pace.scale; S.quality = pace.quality; S.resize(); };   // how sharp the picture can be here, see pace.js
const covered = () => { const s = $('splash'); return s && !s.classList.contains('gone'); };   // nothing to draw while the splash screen hides it
const loop = now => {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .05);
  if (phase === 'load' || G.debug.manual || covered() || moving) return; if (phase === 'menu') t += dt; else update(dt); if (phase === 'load' || !hole) return; film(dt); S.render(dt, wind);
  if (phase !== 'intro' && pace.frame(raw)) sharp();
};
const splash = window.splash || { to() {}, done() {}, end() {} };
// Work in short turns, so the splash screen can move in between. A timer would crawl in a tab that is out of sight.
const turns = new MessageChannel(), rest = () => new Promise(f => { turns.port1.onmessage = f; turns.port2.postMessage(0); });
const inTurns = async (work, from, to) => { for (;;) { const t0 = performance.now(); do { const r = work.next(); if (r.done) return splash.to(to); if (r.value) splash.to(from + (to - from) * r.value); } while (performance.now() - t0 < 10); await rest(); } };
const start = async () => {
  try {
    S.quality = set.qual; S.init(view); await rest(); await inTurns(Go.growing(), .25, .32); S.resize(); await G.need(set.course); await inTurns(loading(G.COURSES[set.course].menu), .32, .97);
  } catch (e) { $('menu').inert = false; $('fail').hidden = false; splash.end(); $('fail').textContent = e?.course ? 'The course could not be loaded. Check the connection and reload.' : 'This game needs WebGL graphics, which this browser did not provide.'; console.error(e); return; }
  if (!set.sound) G.audio.toggle(); addEventListener('resize', S.resize); menu(); film(0); S.render(0, wind); await rest(); splash.done(); $('menu').inert = false; requestAnimationFrame(loop); B.connect(); const b = brought, there = b?.id && B.open().find(r => r.id === b.id && playable(r)); if (there) { brought = null; splash.end(); R = JSON.parse(JSON.stringify(there.open)); begin(); }   // on with the round after an update, from the tee
  keepFiles(); await findNet(b?.code);
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ playing:phase !== 'menu' })); const back = d => { if (d?.playing && B.open().some(playable)) { splash.end(); $('resume').click(); } }; hot?.ready ? hot.ready(back) : back(hot?.data);
};
G.debug = { tick:(dt, n = 1) => { while (n--) { update(dt); if (phase === 'load') return; film(dt); } S.render(dt, wind); }, press, release, get:() => ({ phase, P, R, st, club, dir, hole, t, surf }), look:(p, l) => { cam.p.set(...p); cam.l.set(...l); }, put:(x, z) => { P.ball = { x, z }; P.strokes = 1; turn(); }, draw:() => S.render(0, wind) };
if (window.THREE) { splash.to(.25); $('menu').inert = true; setTimeout(start, 30); } else { splash.end(); $('fail').hidden = false; $('fail').textContent = 'The 3D library could not be loaded. Check the connection and reload.'; }
}
