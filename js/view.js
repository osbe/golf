// What you see during a round apart from the 3D scene: the camera, the map, the panels round the edge, and the choice of shape for a shot.
{
const tr = G.tr, play = G.play;
const S = G.scene, Go = G.golfer, body = document.body;
const { clamp, lerp, smooth, dist } = G;
const { $, D, V, clubs, near, set } = G.words;

// ---- Camera ----
const cam = { p:V(0, 2, 6), l:V(0, 1, -10), tp:V(0, 2, 6), tl:V(0, 1, -10) };
const ahead = (o, f, s = 0) => [o.x + Math.sin(play.dir) * f + Math.cos(play.dir) * s, o.z - Math.cos(play.dir) * f + Math.sin(play.dir) * s];
const behind = () => {
  const b = play.P.ball, h = play.hole.hAt(b.x, b.z), tall = S.cam.aspect < 1, back = (play.club.putter ? 3.9 : 5.1) * (tall ? 1.18 : 1), [x, z] = ahead(b, -back, play.club.putter ? .1 : .15), [u, v] = ahead(b, 14);
  cam.tp.set(x, Math.max(h, play.hole.hAt(x, z)) + (play.club.putter ? 1.45 : 1.72), z); const g = play.club.putter ? play.hole.hAt(...ahead(b, 6)) : h; cam.tl.set(u, h + (tall ? -1.4 : -.35) - (cam.tp.y - h - (play.club.putter ? 1.45 : 1.72)) * 2.2 + clamp((g - h) * 1.5, -1, 1), v);
};
const stayOn = b => {                // turn only as much as it takes to keep the ball in the picture, so the player stays in it too
  const p = cam.p, half = S.cam.fov * Math.PI / 360, ang = v => { const d = Math.hypot(v.x - p.x, v.z - p.z); return [Math.atan2(v.x - p.x, p.z - v.z), Math.atan2(v.y - p.y, d), d]; }, [y0, p0] = ang(cam.l0), [y1, p1, d] = ang(b);
  const off = (Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0))), my = Math.atan(Math.tan(half) * S.cam.aspect) * .6, mp = half * .6, y = y0 + off - clamp(off, -my, my), q = p0 + (p1 - p0) - clamp(p1 - p0, -mp, mp);
  return V(p.x + Math.sin(y) * d, p.y + Math.tan(q) * d, p.z - Math.cos(y) * d);
};
const snap = () => { cam.p.copy(cam.tp); cam.l.copy(cam.tl); };
play.carry = null;                   // where a drive on a par 4 or 5 first came down: its distance stands there for a moment
const film = dt => {
  if (body.dataset.phase !== play.phase) body.dataset.phase = play.phase;   // the style sheet shows what this phase needs
  if (play.phase === 'menu' || play.phase === 'intro') {
    const g = play.hole.pin; if (play.phase === 'menu') { const a = play.t * .025 + 2.3, r = 62; cam.p.set(g.x + Math.sin(a) * r, g.y + 30 + 3 * Math.sin(play.t * .05), g.z + Math.cos(a) * r); cam.l.set(g.x + Math.sin(a + 1.75) * 12, g.y + 2, g.z + Math.cos(a + 1.75) * 12); }
    else { const k = clamp(play.t / 5.2), e = k * k * (3 - 2 * k); behind();
      { const l = play.hole.line(), len = l.map((p, i) => i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), all = len.reduce((x, y) => x + y); let s = clamp(1 - e) * (all - 22), i = 1; while (i < l.length - 1 && s > len[i]) s -= len[i++]; const f = s / len[i]; cam.p.set(lerp(l[i - 1][0], l[i][0], f), 0, lerp(l[i - 1][1], l[i][1], f)); }
      cam.p.y = Math.max(play.hole.level(cam.p.x, cam.p.z), play.hole.hAt(cam.p.x, cam.p.z)) + lerp(8, 1.8, smooth(.6, 1, e)) + Math.sin(e * Math.PI) * 22;
      cam.l.set(g.x, g.y, g.z).lerp(cam.tl, smooth(.5, 1, e)); cam.p.lerp(cam.tp, smooth(.8, 1, k)); if (k >= 1) G.game.turn(); }
  } else if (play.phase === 'watch') snap();
  else if (play.phase === 'replay') { if (play.reel) G.game.filmReplay(dt); }
  else {
    let kp = 5, kl = 6;
    if (play.phase === 'flight' || play.phase === 'rest') {
      const b = V(play.st.x, play.st.y, play.st.z), hv = Math.hypot(play.st.vx, play.st.vz), D0 = Math.hypot(play.st.x - play.st.x0, play.st.z - play.st.z0);
      if (play.st.putt || play.st.chip || play.st.plan < 22) { cam.tl.copy(b).lerp(V(play.hole.pin.x, play.hole.pin.y, play.hole.pin.z), .35); if (D0 > 3) { const k = clamp((D0 - 3) / D0) * .75; cam.tp.set(lerp(cam.b0.x, b.x, k), 0, lerp(cam.b0.z, b.z, k)); cam.tp.y = play.hole.hAt(cam.tp.x, cam.tp.z) + 1.4; } kp = 1.6; kl = 3; }
      else {
        // stay with the player until the ball starts to fall, then go after it
        cam.tl.copy(b); kl = 9; if (cam.go || play.st.t > 1.6 && (play.st.vy < -2 || play.st.t > 3.4 || play.held || play.st.mode !== 'air')) cam.go += dt;
        const w = 1 - smooth(0, .9, cam.go); if (w) cam.tl.lerp(stayOn(b), w);
        if (cam.go) { const dx = play.st.x - play.st.x0, dz = play.st.z - play.st.z0, l = Math.hypot(dx, dz) || 1, low = play.st.vy < 0 ? clamp(1 - (play.st.y - play.hole.hAt(play.st.x, play.st.z)) / 25) : 0, back = lerp(20, 8.5, low);
          cam.tp.set(b.x - dx / l * back - dz / l * back * .28, 0, b.z - dz / l * back + dx / l * back * .28); cam.tp.y = Math.max(Math.max(play.hole.level(cam.tp.x, cam.tp.z), play.hole.hAt(cam.tp.x, cam.tp.z)) + lerp(5, 2.4, low), b.y + lerp(4.5, 1.8, low)); kp = lerp(.4, 3, smooth(0, 1, cam.go)); }
        else cam.tp.copy(cam.p);
      }
      if (play.st.mode === 'water') cam.tp.copy(cam.p);
    }
    else behind();
    cam.p.lerp(cam.tp, 1 - Math.exp(-dt * kp)); cam.l.lerp(cam.tl, 1 - Math.exp(-dt * kl));
    const f = Math.max(play.hole.level(cam.p.x, cam.p.z), play.hole.hAt(cam.p.x, cam.p.z)) + .6; if (cam.p.y < f) cam.p.y = f;
  }
  S.cam.position.copy(cam.p); S.cam.up.set(0, 1, 0); S.cam.lookAt(cam.l);
  if (play.carry) { const e = $('carry'), v = V(play.carry.x, play.carry.y + .5, play.carry.z).project((S.cam.updateMatrixWorld(), S.cam)), a = clamp(play.carry.t / .15) * (1 - smooth(1.2, 2.2, play.carry.t)) * smooth(1, .7, Math.abs(v.x)) * smooth(-.75, -.45, v.y); play.carry.t += dt;
    if (play.carry.t > 2.2 || !['flight', 'rest'].includes(play.phase)) play.carry = null; e.hidden = !play.carry || v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1; e.style.opacity = a; e.style.left = (v.x + 1) * 50 + '%'; e.style.top = (1 - v.y) * 50 + '%'; }
};

// ---- Map ----
const drawBase = function* () {
  const { m, w, d } = S.mask, c = document.createElement('canvas'); c.width = w; c.height = d; const x = c.getContext('2d'), im = x.createImageData(w, d);
  for (let i = 0; i < m.length; i += 4) { if (i / 4 % w === 0) yield i / m.length; const X = play.hole.x0 + (i / 4 % w + .5) / w * play.hole.w, Z = play.hole.z0 + ((i / 4 / w | 0) + .5) / d * play.hole.d, h = play.hole.ditchD(X, Z) < .3 ? -1 : play.hole.over(X, Z), q = v => (v / 255 - .5) * 16; let r = [29, 90, 114];
    if (h < 0) r = h > -1.2 ? [52, 128, 146] : r; else { r = q(m[i + 1]) < 0 ? [150, 205, 104] : q(m[i + 2]) < 0 ? [238, 222, 176] : q(m[i]) < 0 || q(m[i + 3]) < 0 ? [112, 165, 66] : play.hole.pathD(X, Z) < 0 ? [176, 164, 138] : [66, 104, 44]; const k = 1 + play.hole.grad(X, Z)[0] * 1.6; r = r.map(v => v * clamp(k, .7, 1.25)); }
    im.data.set([...r, 255], i); }
  x.putImageData(im, 0, 0); x.fillStyle = '#1f4a24cc'; for (const q of play.hole.trees) { x.beginPath(); x.arc((q.x - play.hole.x0) / play.hole.w * w, (q.z - play.hole.z0) / play.hole.d * d, q.r / .6 * .8, 0, 7); x.fill(); } play.base = c;
};
play.MX = undefined;
const drawMap = () => {
  const c = $('map'), big = c.classList.contains('big'), W = big ? 440 : 220, H = W * 2; if (c.width !== W) { c.width = W; c.height = H; } const x = c.getContext('2d');
  const s = Math.min(W / play.hole.w, H / play.hole.d), ox = (W - play.hole.w * s) / 2, oz = (H - play.hole.d * s) / 2, m = (X, Z) => [ox + (X - play.hole.x0) * s, oz + (Z - play.hole.z0) * s]; play.MX = { s, ox, oz, W };
  x.fillStyle = '#35552a'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(play.base, ox, oz, play.hole.w * s, play.hole.d * s); const u = big ? 2 : 1.6;
  const dot = (X, Z, r, f, q) => { x.beginPath(); x.arc(...m(X, Z), r * u, 0, 7); x.fillStyle = f; x.fill(); if (q) { x.strokeStyle = q; x.lineWidth = u; x.stroke(); } };
  if (play.P && play.phase !== 'intro' && play.phase !== 'menu') {
    if (play.phase === 'aim') { const a = ahead(play.P.ball, Math.min(25, dist(play.P.ball, play.hole.pin))); x.strokeStyle = '#fff'; x.lineWidth = 1.4 * u; x.setLineDash([5 * u, 4 * u]); x.beginPath(); x.moveTo(...m(play.P.ball.x, play.P.ball.z)); x.lineTo(...m(...a)); x.stroke(); x.setLineDash([]); }
    for (const p of [...play.R.players, ...(play.R.field || []).filter(f => f.net && f.ball && f.scores.length === play.R.i)]) if (!p.holed && p !== play.P && p.strokes) dot(p.ball.x, p.ball.z, 2.2, Go.KIT[p.kit][0], '#0008');
    const b = S.ball.position; dot(b.x, b.z, 3, '#fff', '#0009');
    if (play.spot && play.phase === 'aim') { const [X, Y] = m(play.spot.x, play.spot.z); x.strokeStyle = '#ffd23e'; x.lineWidth = 1.2 * u; x.beginPath(); x.arc(X, Y, 4 * u, 0, 7); x.moveTo(X - 7 * u, Y); x.lineTo(X + 7 * u, Y); x.moveTo(X, Y - 7 * u); x.lineTo(X, Y + 7 * u); x.stroke();
      if (big) { x.font = "600 24px 'Barlow Condensed',sans-serif"; const s = play.spot.text, w = x.measureText(s).width + 16, l = clamp(X - w / 2, 4, W - w - 4), t = Y > 60 ? Y - 48 : Y + 20; x.fillStyle = '#0d3a29'; x.fillRect(l, t, w, 30); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(s, l + 8, t + 16); } }
  }
  const [fx, fz] = m(play.hole.pin.x, play.hole.pin.z); x.strokeStyle = '#fff'; x.lineWidth = u; for (const l of play.hole.oobs || []) { x.setLineDash([2 * u, 3 * u]); x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...m(...p))); x.stroke(); x.setLineDash([]); } x.beginPath(); x.moveTo(fx, fz); x.lineTo(fx, fz - 13 * u); x.stroke(); x.fillStyle = '#d3122e'; x.beginPath(); x.moveTo(fx, fz - 13 * u); x.lineTo(fx + 9 * u, fz - 10 * u); x.lineTo(fx, fz - 7 * u); x.fill();
};

// ---- Panels ----
const reach = () => play.club.touch ? Math.min(play.club.range * G.liePower(play.club, play.surf), dist(play.P.ball, play.hole.pin)) : play.club.putter ? Math.min(play.club.range, dist(play.P.ball, play.hole.pin)) : G.shape(play.club, play.bend, play.high).carry * G.liePower(play.club, play.surf) * (play.P.cpu ? Math.pow(G.RIVALS[play.P.rival || 0].len, 1.4) : 1);
const hud = () => {
  $('holeNo').textContent = play.hole.n + 1; $('holeName').textContent = tr`Hole ${play.hole.n + 1}`; $('holeAt').textContent = play.hole.name; $('holeInfo').textContent = tr`Par ${play.hole.par}, ${D(play.hole.length)}`;
  const sp = Math.hypot(play.wind.x, play.wind.z); $('windV').textContent = sp < .3 ? tr('Calm') : set.units === 'yd' ? Math.round(sp * 2.237) + ' mph' : G.num(sp.toFixed(1)) + ' m/s'; $('arrow').style.opacity = sp < .3 ? .25 : 1;
  if (!play.P) return;
  body.toggleAttribute('data-solo', play.R.players.length === 1); body.toggleAttribute('data-tour', play.R.mode === 3); G.tour.leaders(); body.toggleAttribute('data-calm', sp < .3); body.toggleAttribute('data-small', !!(play.club.putter || play.club.touch));
  $('pName').textContent = play.P.rival == null ? play.P.name : play.P.name.replace(/ \D\S*/, ''); G.game.hudScore();
  $('pShot').textContent = tr`Shot ${play.P.strokes + 1}, ${tr(G.SURF[play.surf].label).toLowerCase()}`;
  const d = dist(play.P.ball, play.hole.pin), up = play.hole.pin.y - play.hole.hAt(play.P.ball.x, play.P.ball.z); $('pinD').textContent = near(d); $('pinH').textContent = Math.abs(up) < .05 ? tr('Level|flat') : (set.units === 'yd' ? (play.surf === 'green' ? Math.round(Math.abs(up) * 39.37) + tr(' in|inches') : Math.round(Math.abs(up) * 3.28) + tr(' ft')) : G.num(Math.abs(up).toFixed(Math.abs(up) < 3 ? 2 : 0)) + ' m') + (up > 0 ? tr(' up') : tr(' down'));
  $('clubN').textContent = tr(play.club.name); const small = play.club.putter || play.club.touch, lie = G.liePower(play.club, play.surf), r = small ? play.club.range * (play.club.touch ? lie : 1) : reach(); $('clubD').textContent = small ? near(r) + tr(' at full') + (play.club.touch && lie < .99 ? `, ${Math.round(lie * 100)}%` : '') : D(r) + (lie < .99 ? `, ${Math.round(lie * 100)}%` : tr(' carry'));
  for (let i = 1; i < 5; i++) $('t' + i).textContent = small ? near(r * i / 4) : D(r * i / 4);
  const pin = play.club.touch ? (play.R.level === 0 ? G.chipPower(play.hole, play.P.ball, play.club, G.heading(play.P.ball, play.hole.pin), play.surf).p : 1) : small ? (d + clamp(up * 11, -d * .5, d) + .3) / r : d / r; $('mPin').hidden = !((play.R.level === 0 || play.R.lesson) && pin < 1.08); $('mPin').style.bottom = pct(pin);
  $('mSnap').hidden = $('tS').hidden = !!play.club.putter || play.R.level === 0; $('mSnap').style.bottom = pct(SN); $('mOver').hidden = small || play.R.level === 0;
  $('meter').classList.toggle('sand', !!play.club.splash); $('tH').hidden = $('tT').hidden = !play.club.splash || play.R.level === 0; $('tS').textContent = play.club.splash ? tr('Clean') : tr('Snap');
};
const ease = () => play.club.touch ? 1.6 : 1 - .12 * (Math.abs(play.bend) + Math.abs(play.high));   // chips and splashes forgive more on the snap, shaped shots less
const SN = G.SNAP, LOW = .36, TALL = 1.12 + LOW, pct = v => (v + LOW) / TALL * 100 + '%';   // LOW: room under zero, enough to show a late snap
play.dir0 = 0;                       // where this shot started out facing
const aimHud = () => {
  const from = play.R.level ? play.dir0 : G.heading(play.P.ball, play.hole.pin), off = Math.atan2(Math.sin(play.dir - from), Math.cos(play.dir - from)), a = Math.abs(off * 57.3); $('aimD').textContent = a < .1 ? play.R.level ? tr('Straight') : tr('At pin') : G.num(a.toFixed(1)) + '° ' + (off < 0 ? tr('left|aim') : tr('right|aim'));
  $('arrow').setAttribute('transform', `rotate(${(Math.atan2(play.wind.x, -play.wind.z) - play.dir) * 57.296})`);
  const up = d => { const [x, z] = ahead(play.P.ball, d); return [x, Math.max(play.hole.level(x, z), play.hole.hAt(x, z)) + .03, z]; };
  { const a = up(3.25), b = up(3.55); S.aim.position.set(...up(3.4)); S.aim.rotation.set(Math.atan2(b[1] - a[1], .3), -play.dir, 0, 'YXZ'); }
  const human = !play.P.cpu;
  S.aim.visible = human && !play.club.putter; S.pline.visible = human && !!play.club.putter;
  if (play.club.putter) { const L = Math.min(3, reach()), h0 = play.hole.hAt(play.P.ball.x, play.P.ball.z), h1 = play.hole.hAt(...ahead(play.P.ball, L)); S.pline.position.set(play.P.ball.x, h0 + .012, play.P.ball.z); S.pline.rotation.set(Math.atan2(h1 - h0, L), -play.dir, 0, 'YXZ'); S.pline.scale.set(1, 1, L); }
  Go.place(play.P.ball.x, play.P.ball.z, play.dir + G.shape(play.club, play.bend, play.high).start, play.hole); drawMap();   // stand to where a shaped shot starts
};
const useClub = i => { play.club = clubs[i]; Go.setClub(play.club); setPeg(); hud(); aimHud(); shapeHud(); };

// ---- Shape: draw or fade, low or high ----
play.bend = 0; play.high = 0;             // -1 draw .. 1 fade, -1 low .. 1 high. Straight again for every shot
const shapeName = (b, h) => [[tr('Low'), '', tr('High')][h + 1], [tr('draw'), h ? '' : tr('Straight|shape'), tr('fade')][b + 1]].filter(Boolean).join(' ').replace(/^./, c => c.toUpperCase());
const arc = (b, h) => { const y = 9 - h * 5; return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29Q${16 - b * 13} ${(29 + y) / 2} 16 ${y}"/><path d="M${16 - 4 - b * 2.5} ${y + 5 - b * 2}L16 ${y}L${16 + 4 - b * 2.5} ${y + 5 + b * 2}"/></svg>`; };
const phone = matchMedia('(max-width:820px),(max-height:560px)');   // as in the style sheet: there, tools sit behind a button and the aim arrows come out when you start to aim
const more = on => { $('bMore').setAttribute('aria-expanded', !!on); $('tools').classList.toggle('open', !!on); }, nudge = on => $('aimBox').classList.toggle('open', !!on);
const shapes = on => { $('shapes').hidden = !on; $('bShape').setAttribute('aria-expanded', !!on); };
const shapeHud = () => { const no = !!(play.club.touch || play.club.putter); $('bShape').disabled = no; if (no || play.P.cpu) shapes(false); $('shapeN').textContent = no ? 'None' : shapeName(play.bend, play.high); $('shapeI').innerHTML = arc(no ? 0 : play.bend, no ? 0 : play.high); $('bShape').classList.toggle('on', !no && !!(play.bend || play.high)); for (const b of $('shapes').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.b === play.bend && +b.dataset.h === play.high); };
const setShape = (b, h) => { if (play.phase !== 'aim' || play.P.cpu || play.club.touch || play.club.putter) return; b = clamp(b, -1, 1); h = clamp(h, -1, 1); if (b === play.bend && h === play.high) return; play.bend = b; play.high = h; G.audio.play('tick'); hud(); aimHud(); shapeHud(); };
$('shapes').innerHTML = `<i></i><span>${tr`Draw`}</span><span>${tr`Straight|shape`}</span><span>${tr`Fade`}</span>` + [1, 0, -1].map(h => `<span>${[tr('Low'), tr('Normal'), tr('High')][h + 1]}</span>` + [-1, 0, 1].map(b => `<button data-b="${b}" data-h="${h}" aria-label="${shapeName(b, h)}">${arc(b, h)}</button>`).join('')).join('');
const setPeg = () => { const b = play.P.ball, tee = play.surf === 'tee' && !play.P.strokes, y = play.hole.hAt(b.x, b.z), lift = tee ? (play.club.wood ? .035 : .012) : play.surf === 'deep' ? -.006 : 0; S.peg.visible = tee; S.peg.position.set(b.x, y + lift, b.z); S.setBall(b.x, y + lift + G.BALL_R, b.z); };
const clubStep = d => {               // through the clubs that make sense from here
  if (play.phase !== 'aim' || play.P.cpu) return; const bag = clubs.filter(c => play.surf === 'bunker' ? !c.chip && !c.putter : !c.splash && (play.surf === 'green' || play.surf === 'fringe' || !c.putter && !(c.chip && play.surf === 'tee')));
  useClub(bag[clamp(bag.indexOf(play.club) + d, 0, bag.length - 1)].i); G.audio.play('tick'); };

// ---- Distances on the map: tap the enlarged map to read how far a spot is from the ball ----
play.spot = null;                    // the last reading
const fresh = () => { shapes(false); play.spot = null; S.aim.visible = play.phase === 'aim' && !play.P.cpu && !play.club.putter; if (play.phase === 'aim') { $('hint').textContent = ''; drawMap(); } };
const read = (x, z) => { play.spot = { x, z, text:near(dist(play.P.ball, { x, z })) }; G.audio.play('tick'); drawMap(); };

G.view = {
  LOW, SN, TALL, aimHud, behind, cam, clubStep, drawBase, drawMap, ease, film, fresh, hud, more, nudge, pct, phone, reach, read, setPeg, setShape,
  shapes, snap, useClub
};
}
