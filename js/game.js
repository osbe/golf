// The round itself: whose turn it is, the swing and its timing, the replay, and keys and touches.
{
const tr = G.tr, play = G.play;
const S = G.scene, Go = G.golfer, body = document.body, B = G.book, N = G.net, L = G.league;
const { clamp, lerp, smooth, dist } = G;
const { $, D, LEVELS, V, clubs, course, done, farOf, near, parOf, rel, save, set, store, toPar, toast } = G.words;
const {
  LOW, SN, TALL, aimHud, behind, cam, clubStep, drawBase, drawMap, ease, film, fresh, hud, more, nudge, pct, phone, reach, read, setPeg, setShape,
  shapes, snap, useClub
} = G.view;
const { fieldOut, fieldTick, leaders, live, tourLine } = G.tour;
const { card } = G.cards;

// ---- Turns ----
const scape = () => G.audio.scene({ shore:play.hole.sea != null && play.hole.ponds.some(p => p.sea), wind:Math.hypot(play.wind.x, play.wind.z), mood:S.mood });
const seed = () => play.R.seed + 977 * (play.R.mode === 3 ? Math.floor(play.R.i / 18) : 0);   // each round of a tournament has its own pins and wind
const part = function* (work, a, b) { for (const v of work) yield v && a + (b - a) * v; };      // work reports how far it has come, 0 to 1
const loading = function* (n) { const h = course().make(n, play.R ? seed() : 3, play.R ? play.R.tee : set.tee, true); h.crowd = play.R?.mode === 3 && (!play.R.net || play.R.net.fill) ? Math.min(1, .5 + .5 * play.R.i / Math.max(1, play.R.n - 1)) : 0; yield* part(h.work, 0, .1); h.course = course(); yield* part(S.loading(h, n / 17, set.sky, play.R ? seed() : 3), .1, .9); play.hole = h; scape(); yield* part(drawBase(), .9, 1); play.lastHole = play.R ? -1 : n + 100 * set.course; S.path = []; };
const windFor = (n, sd = seed()) => { const r = G.rng(sd * 13 + n * 7), a = r() * 6.283, v = play.R.level === 2 ? 1 + r() * r() * 9 + r() * 2 : 0; return { x:Math.sin(a) * v, z:Math.cos(a) * v }; };
B.ended = R => N.played('end', R);
const begin = resume => {
  if (!resume && !play.R.i && !play.R.lesson) { play.R.id ||= B.id(); N.played('start', play.R); }
  N.playing(play.R);
  G.menu.halt(); G.menu.unwind(() => G.online.mark0(N.code));
  body.className = 'intro'; play.phase = 'load'; play.P = null; hud0(); const n = play.R.holes[play.R.i], work = play.moving = loading(n); cover(n);
  setTimeout(async () => {
    if (play.moving !== work) return; if (!G.has(play.R.course || 0)) { $('hlP').textContent = tr('Getting the course'); try { await G.need(play.R.course || 0); } catch { if (play.moving === work) { const c = G.COURSES[play.R.course || 0].name; G.menu.menu(); G.online.say(tr`${c} could not be loaded. Check the connection and try again.`); } return; } if (play.moving !== work) return; }
    play.shot = play.reel = null; $('bAgain').hidden = $('bTv').hidden = true;
    for (let r; ;) { const t0 = performance.now(); do { r = work.next(); if (r.value) $('hlRun').style.setProperty('--at', r.value); } while (!r.done && performance.now() - t0 < 10); if (r.done) break; await G.start.rest(); if (play.moving !== work) return; }   // stopped: the player went back to the menu
    play.moving = null; play.wind = windFor(play.hole.n); scape(); if (G.start.pace.hole()) G.start.sharp();
    if (!resume || play.R.fresh) for (const p of play.R.players) Object.assign(p, { ball:{ x:0, z:0 }, strokes:0, holed:!!p.out });
    play.P = play.R.players.find(p => !p.out); play.club = clubs[0]; if (play.R.net) { play.R.net.at = play.R.i; play.R.net.reels = play.R.net.reels.filter(q => q.i >= play.R.i); } if (play.R.mode === 3) fieldOut(); play.dir = G.suggest(play.hole, { x:0, z:0 }).dir; G.crowd.lane(0, 0, play.dir); play.surf = 'tee'; Go.dress(play.P.kit); Go.fresh(play.P.kit); Go.setClub(play.club); Go.place(0, 0, play.dir, play.hole); Go.pose('idle', 0); setPeg(); S.aim.visible = S.pline.visible = false; S.showGrid = false; S.path = []; hud(); drawMap(); play.R.fresh = false; save();
    play.t = 0; play.phase = 'intro'; $('hint').textContent = tr('Press anything to skip'); toast(tr`Hole ${play.hole.n + 1} at ${play.hole.name}` + (play.R.mode === 1 && play.R.i ? `. ${lead(play.R)}` : play.R.mode === 2 && B.skins(play.R).pot > 1 ? tr`. For ${skins(B.skins(play.R).pot)}` : play.R.mode === 3 ? tourLine() : ''), 0, 3000); if (resume) { turn(); goOn(); } film(0); S.render(0, play.wind); uncover();
  }, 60);
};
// What you see while a hole loads: which one it is, and a ball on its way to the flag.
const cover = n => {
  const h = G.COURSES[play.R.course || 0].holes[n], m = farOf(play.R, n); $('hlN').textContent = n + 1; $('hlT').textContent = tr`Loading hole ${n + 1}`; $('hlP').textContent = [tr`Par ${h.par}`, m && D(m), h.idx && tr`index ${h.idx}`].filter(Boolean).join(', ');
  $('hlRun').style.setProperty('--at', 0); $('hole').className = 'on';
};
const uncover = () => { $('hole').className = ''; };
const hud0 = () => { $('hint').textContent = ''; };
const nextUp = left => { const off = left.filter(p => !p.strokes);
  return off.length ? off.sort((a, b) => (a.last ?? 0) - (b.last ?? 0) || a.id - b.id)[0] : left.find(p => tapFor(p)) || left.sort((a, b) => dist(b.ball, play.hole.pin) - dist(a.ball, play.hole.pin))[0]; };
const tapFor = p => !play.R.lesson && p.strokes ? G.tapin(play.hole, p.ball, play.R.level === 0, play.R.level === 0 && !p.cpu) : null;   // whoever has only a tap-in left finishes at once
const tapWord = () => { const s = play.P.strokes + 1, w = [tr('Albatross'), tr('Eagle'), tr('Birdie'), tr('Par'), tr('Bogey'), tr('Double bogey')][s - play.hole.par + 3]; return w ? w.toLowerCase() : tr`${s} strokes`; };
const SKILL = [2.6, 1.8, 1.4];
let mind = null;                    // a computer player's thinking, a few milliseconds per frame
const turn = () => {
  const left = play.R.players.filter(p => !p.holed); if (!left.length) return G.online.endHole();
  play.P = nextUp(left);
  play.surf = play.hole.surf(play.P.ball.x, play.P.ball.z); const s = G.suggest(play.hole, play.P.ball); play.dir = play.dir0 = s.dir; play.club = s.club; play.bend = play.high = 0; more(false); nudge(false); play.phase = 'aim'; play.t = 0; fresh(); play.sw = null; play.acc = 0; play.held = false;
  body.className = play.P.cpu ? 'wait' : ''; Go.dress(play.P.kit); Go.fresh(play.P.kit); S.path = []; S.focus = null; S.ball.visible = true; useClub(play.club.i); S.growTufts(play.P.ball.x, play.P.ball.z, play.dir);
  S.showGrid = !play.P.cpu && (play.surf === 'green' || play.club.touch); $('bGrid').setAttribute('aria-pressed', S.showGrid); mark(0); meterSet(null); behind(); snap(); G.crowd.lane(play.P.ball.x, play.P.ball.z, play.dir, play.club.putter ? 0 : 1); save();
  $('bAgain').hidden = !play.shot || play.P.cpu; $('bTv').hidden = true;
  $('hint').textContent = play.P.cpu ? '' : done(play.P) || play.P.strokes > 1 ? '' : play.club.putter ? '' : (phone.matches ? tr('Hold Swing') : tr('Hold Swing or Space')) + tr(', let go for power') + (play.R.level ? tr(', tap at the yellow line') : '') + (phone.matches ? tr('. Drag to aim') : '');
  if (play.club.chip && !play.P.cpu) $('hint').textContent = tr('Chip: it lands early and rolls the rest');
  if (play.club.splash && !play.P.cpu) $('hint').textContent = tr('Splash: swing big, the sand takes most of it') + (play.R.level ? tr('. Early is heavy and short, late is thin and long') : '');
  if (play.R.players.length > 1) toast(tr`${play.P.name} to play`, 0, 1500);
  play.P.plan = null; mind = play.P.cpu ? G.ponder(play.hole, play.P.ball, play.wind, Math.random, SKILL[play.R.level], G.RIVALS[play.P.rival || 0]) : null;
  if (play.tap = tapFor(play.P)) { mind = null; play.phase = 'tap'; body.className = 'wait'; play.dir = play.tap.dir; Go.look.tap = true; useClub(play.tap.club.i); S.pline.visible = S.showGrid = false; $('hint').textContent = ''; behind(); snap(); toast(play.R.players.length > 1 ? tr`${play.P.name} taps in for ${tapWord()}` : tr`Tapping in for ${tapWord()}`, 0, 2200); }
};
const fans = (kind, v, else_) => { if (!G.crowd.on) { if (else_) G.audio.play('clap', else_); return; } play.shot.fans = [kind, v, play.st.x, play.st.z]; G.crowd.react(kind, v, play.st.x, play.st.z); };   // the gallery at a tournament, or a few hands clapping
const missed = () => { const s = play.shot, d = dist(play.st, play.hole.pin); if (!play.st.putt || s.sigh) return; s.near = Math.min(s.near ?? d, d); if (s.near < (s.from < 5 ? .5 : .25) && d > s.near + .02) sigh(); };   // a putt has just gone close past the hole: they see it then, not when the ball stops
const sigh = () => { if (play.shot.sigh) return; play.shot.sigh = true; fans('oh', !play.st.putt || play.shot.from < 2.5 ? .9 : .6); };   // once for each shot
const teeClap = () => { if (play.phase === 'flight' && play.st.off && play.st.t > .6) { G.crowd.react('clap', play.st.off, play.P.ball.x, play.P.ball.z); play.st.off = 0; } };
const result = () => {
  wrapShot();
  const b = { x:play.st.x, z:play.st.z }, was = play.P.ball, L = (play.P.log ||= [])[play.R.i] ||= { p:0, g:0, x:0 }, drive = !play.P.strokes && play.hole.par > 3; play.P.strokes++; if (play.surf === 'green') L.p++; if (drive) L.f = 0;
  { const s = play.st.mode === 'cup' ? 'green' : play.st.mode === 'water' || play.hole.oob(b.x, b.z) ? null : play.hole.surf(b.x, b.z); if (!s) L.x++; else { if (s === 'green' && play.P.strokes <= play.hole.par - 2) L.g = 1; if (drive) { L.d = +dist(was, b).toFixed(1); if (s === 'fairway' || s === 'green' || s === 'fringe') L.f = 1; } } }
  if (play.st.mode === 'cup') {
    play.P.holed = true; play.P.scores[play.R.i] = play.P.last = play.P.strokes; const n = play.P.strokes - play.hole.par, w = play.P.strokes === 1 ? tr('Hole in one!') : n <= -3 ? tr('Albatross!') : [tr('Eagle!'), tr('Birdie!'), tr('Par'), tr('Bogey'), tr('Double bogey')][n + 2] || tr`${play.P.strokes} strokes`;
    toast(w, n < 0, 3000); { const wow = n < 0 || play.shot.from > 7; if (n <= 0 || wow) fans(wow ? 'cheer' : 'clap', n < -1 || play.P.strokes === 1 ? 1 : wow ? .85 : .6, n < 0 ? 1.4 : n ? 0 : .6); else fans('clap', .3); } play.P.ball = { x:play.hole.pin.x, z:play.hole.pin.z };
  } else if (play.st.mode === 'water') { play.P.strokes++; play.P.ball = G.drop(play.hole, play.st.dry, was); toast(tr('In the water. One stroke penalty'), 1, 2600); }
  else if (play.hole.oob(b.x, b.z)) { play.P.strokes++; play.P.ball = { ...was }; toast(tr('Out of bounds. Play again with a penalty stroke'), 1, 2800); }
  else {
    play.P.ball = b; const s = play.hole.surf(b.x, b.z), d = dist(b, play.hole.pin);
    toast(play.st.putt ? tr`${near(d)} left` : tr`${D(dist(was, b))}, ${tr(G.SURF[s].label).toLowerCase()}. ${near(d)} to the pin`); if (!play.st.putt && s === 'green' && d < 8) fans(d < 1 && !play.shot.sigh ? 'cheer' : 'clap', d < 3 ? .8 : .45, d < 3 ? .7 : 0); else if (play.st.putt && play.shot.from < 5) sigh(); else if (play.st.putt && d < .7) fans('clap', .3);
  }
  if (!play.P.holed && play.P.strokes >= play.hole.par + 7) { play.P.holed = true; play.P.scores[play.R.i] = play.P.last = play.P.strokes; toast(tr`Picked up at ${play.P.strokes}`, 1); }
  if (play.st.mode === 'cup') { const n = play.P.strokes - play.hole.par, far = play.shot.from; if (!play.tap && (!play.st.putt || far > 2.5 || n < 0)) feel('yes', n < -1 || !play.st.putt || far > 12 ? 1 : n < 0 || far > 6 ? .75 : .45); } else if (play.st.mode === 'water' || play.hole.oob(b.x, b.z)) feel('oh', 1); else if (play.st.putt && play.shot.from < 3) feel('oh', .8);
  if (duel()) catchUp();
  if (!play.P.holed && play.R.players.length === 1) { save(); if (play.R.league) G.league.note(play.R, { i:play.R.i, n:play.P.strokes, ball:[play.P.ball.x, play.P.ball.z], air:null }); }
  if (play.R.net) { N.send({ t:'shot', i:play.R.i, d:G.reel.pack(play.shot) || '' }); G.online.tellMe(); }   // the shot first, so that a friend who watches sees it before the score
  if (play.R.lesson) G.teach.judge();
  hudScore(); play.phase = 'rest'; play.t = 0; { const left = play.R.players.filter(p => !p.holed); if (left.length) { const b = nextUp(left).ball; S.scout(b.x, b.z, G.suggest(play.hole, b).dir); } }
};
const duel = () => play.R.mode === 1 || play.R.mode === 2;
const hudScore = () => { leaders(); const [text, good] = standing(play.R, play.P), b = $('pScore'); b.textContent = text; b.className = (good ? 'under' : '') + (duel() || play.R.team ? ' txt' : ''); };
const skins = n => n + (n === 1 ? tr(' skin') : tr(' skins'));
const standing = (r, p) => {         // where a player stands, for the plate: [text, ahead]
  const me = r.players.indexOf(p); if (r.mode === 1) { const u = B.match(r).up * (me ? -1 : 1); return [u ? Math.abs(u) + (u > 0 ? tr(' up') : tr(' dn')) : tr('A/S'), u > 0]; }
  if (r.team) { const u = B.team(r).up; return [u ? Math.abs(u) + (u > 0 ? tr(' up') : tr(' dn')) : tr('A/S'), u > 0]; }
  if (r.mode === 2) { const n = B.skins(r).each[me]; return [skins(n), n > 0]; } const n = r.mode === 3 ? (B.board(r, parOf, live).find(e => e.p === p || p.extra && e.key === 'f' + p.rival) || { over:0 }).over : toPar(p, r); return [rel(n), n < 0];
};
const lead = r => { const m = B.match(r); return m.up ? tr`${r.players[m.up > 0 ? 0 : 1].name} ${Math.abs(m.up)} up` : tr('All square'); };
const won = (r, p) => {              // how a finished match or skins game went for a player
  const me = r.players.indexOf(p); if (r.mode === 2) return skins(B.skins(r).each[me]); const m = B.match(r), u = m.up * (me ? -1 : 1), by = m.left ? tr`${Math.abs(u)} & ${m.left}` : tr`${Math.abs(u)} up`; return u ? (u > 0 ? tr('won|by') + ' ' : tr('lost|by') + ' ') + by : tr('halved');
};
const catchUp = () => {              // match play and skins: whoever can no longer win or halve the hole picks up
  const low = Math.min(...play.R.players.map(p => p.holed ? p.scores[play.R.i] ?? 99 : 99)); for (const p of play.R.players) if (!p.holed && p.strokes >= low) { p.holed = true; p.scores[play.R.i] = null; p.last = low + 1; if (p.log) p.log[play.R.i] = null; if (p === play.P) toast(tr`${p.name} can't catch ${low} and picks up`, 1, 2600); }
};

// ---- Swing ----
const mark = v => { if (play.phase !== 'flight') $('meter').classList.remove('pure', 'early', 'late'); $('meter').classList.toggle('over', (play.phase === 'back' ? v : play.phase === 'down' ? play.sw.power : 0) > 1 && !$('mOver').hidden); $('mMark').style.bottom = pct(v); $('mFill').style.height = Math.max(0, v) / TALL * 100 + '%'; };
const meterSet = v => { $('mSet').hidden = v == null; if (v != null) $('mSet').style.bottom = pct(v); };
const press = () => { if (play.phase === 'replay') return cut();
  G.audio.start();
  if (play.phase === 'intro') { if (play.t > .25) { if (play.R.lesson) G.teach.place(); turn(); } return; }
  if (play.phase === 'aim' && !play.P.cpu) { play.phase = phone.matches ? 'ready' : 'back'; play.t = 0; play.held = true; $('hint').textContent = ''; big(false); shapes(false); more(false); nudge(false); return; }
  if (play.phase === 'back' && !play.P.cpu && !play.tap && !play.held && play.t > .12) return strike0();
  if (play.phase === 'down' && !play.P.cpu && play.sw.err == null && !play.club.putter && play.sw.tap !== false) { play.sw.err = snapErr(); if (play.t >= play.sw.dur) hit(); }
  if (play.phase === 'rest' && play.t > (play.R.lesson ? 1.2 : .4)) next();
};
const READY = .5;
const release = () => { if (play.phase === 'back' && play.held && !play.P.cpu) { if (play.t > .16) strike0(); else play.held = false; } play.held = false; };
const powerAt = q => { const k = q / (play.club.putter || play.club.touch ? 1.5 : 1.25); return k < 1 ? k ** 1.35 : k; };
const strike0 = () => { const p = clamp(powerAt(play.t), .01, 1.1); play.sw = { power:p, ...tempo(p), err:play.P.cpu ? play.P.plan.err : play.club.putter || play.R.level === 0 ? 0 : null }; if (play.R.level === 0 && !play.P.cpu) play.sw.tap = false; meterSet(p); play.phase = 'down'; play.t = 0; };
let grow = 0; const motion = t => ({ t, u:Math.min(1.08, play.sw.power), v:grow, dur:play.sw.dur, rate:play.sw.rate });
const tempo = p => play.club.putter ? { dur:.3 + .25 * p, rate:1, win:1 } : (q => ({ dur:q.dur, rate:q.rate, win:LEVELS[play.R.level][2] * ease() / Math.max(.3, q.rate) }))(G.tempo(play.club.touch ? Math.min(1, p) : p));   // win: seconds from pure to the worst miss
const SEEN = .03;   // a frame is on the screen about this long after it is worked out
const barAt = q => Math.max(-LOW + .02, lerp(play.sw.power, SN, q / play.sw.dur));
const snapErr = () => { // judge the tap against the bar as the player saw it, and leave the bar there
  const q = Math.max(0, play.t + (G.debug.manual ? 0 : Math.min(.05, (performance.now() - clock) / 1000) - SEEN)), e = (q - play.sw.dur) / play.sw.win, hair = Math.max(.018, Math.min(.13 * play.sw.win, .03 * play.sw.dur / (play.sw.power - SN)));   // seconds that still count as pure: at least 18 ms, but never so much that it looks off the line
  const err = G.miss(e, hair / play.sw.win, G.missCost(play.club, play.surf)); mark(play.sw.at = err ? barAt(q) : SN); return err; };
const strikeNoise = (power, err) => {
  const a = G.audio, v = play.club.chip ? .15 + .25 * power : play.club.splash ? .5 + .4 * power : clamp(.35 + power * .7);
  if (play.club.putter) a.play('putt', power); else if (play.surf === 'bunker') { a.play('sand', v); S.burst({ ...play.st, fx:Math.sin(play.dir) * 2, fz:-Math.cos(play.dir) * 2 }, 'sand', play.club.splash ? 1.1 + .7 * power - .5 * Math.max(0, err) : 1.1); } else { a.play(play.club.wood ? 'wood' : play.club.chip ? 'chip' : 'iron', v); if (!play.club.wood && !play.club.chip && play.surf !== 'tee' || play.surf === 'deep') S.burst({ ...play.st, fx:Math.sin(play.dir) * 3 * power, fz:-Math.cos(play.dir) * 3 * power }, 'turf', .8 * power + .2); if (!play.club.wood && !play.club.chip && play.surf !== 'tee') S.divot(play.st, play.dir, power); }
};
const hit = () => {
  thru = Math.max(0, play.t - play.sw.dur);   // a late tap must not start the follow-through again
  const power = play.sw.power, err = play.sw.err ?? 1, sd = play.sw.seed ?? Math.random() * 2 ** 32 >>> 0; die = G.rng(sd); const rnd = play.R.level === 0 && !play.P.cpu ? () => .5 : die;
  if (counts()) { const a = { d:play.dir, c:play.club.i, p:power, e:err, b:play.bend, h:play.high, s:sd, x:play.P.ball.x, z:play.P.ball.z }; store.set(AIR, { id:play.R.id, i:play.R.i, n:play.P.strokes, ...a }); if (!play.P.strokes && !play.P.scores.length) save(true); if (play.R.net) G.online.tellMe(a); if (play.R.league) L.note(play.R, { i:play.R.i, n:play.P.strokes, ball:[play.P.ball.x, play.P.ball.z], air:a }); }
  startShot(); play.st = G.launch({ ...play.P.ball, dir:play.dir, club:play.club, power, err, curve:play.bend, height:play.high, len:play.P.cpu ? G.RIVALS[play.P.rival || 0].len : 1, surf:play.surf, hole:play.hole, rnd }); play.st.y = S.ball.position.y; play.st.chip = play.club.touch; play.st.drive = play.surf === 'tee' && play.hole.par > 3; play.st.plan = reach() * power; play.phase = 'flight'; play.t = play.sw.done ? play.t : 0; play.acc = 0; cam.b0 = cam.p.clone(); cam.l0 = cam.l.clone(); cam.go = 0; S.path = [{ x:play.st.x, y:play.st.y, z:play.st.z, t:0 }]; S.pathT = 0; S.aim.visible = S.pline.visible = false; S.peg.visible = false; S.showGrid = false;
  if (!play.club.putter) feel('swing', Math.abs(err) < .07 ? 0 : err); play.st.off = play.surf === 'tee' && (Math.abs(err) < .1 ? .75 : .35); S.focus = V(play.st.x, play.st.y, play.st.z); strikeNoise(power, err); play.shot.f = [play.st.x, play.st.y, play.st.z]; play.shot.small = !!(play.st.putt || play.st.chip || play.st.plan < 22);
  if (play.R.level && !play.P.cpu && !play.club.putter) {   // the meter shows how the stroke was: a glow when it is pure, or how far off the line, and which way
    $('toast').className = '';
    const m = $('meter'), g = $('mGap').style, at = play.sw.at ?? SN; m.classList.toggle('pure', !err); m.classList.toggle('early', err < 0); m.classList.toggle('late', err > 0);
    g.bottom = pct(Math.min(at, SN)); g.height = Math.abs(at - SN) / TALL * 100 + '%'; m.style.setProperty('--miss', `hsl(${lerp(48, 4, clamp(Math.abs(err) / .4))} 95% 58%)`); if (err && !play.club.splash) $('tS').textContent = err < 0 ? tr('Early') : tr('Late');
  }
  $('hint').textContent = '';
};
// A shot counts from the moment the ball is hit. What decides it is saved then, chance (die) and all, so if the page goes away the same shot goes on.
const AIR = 'golf-air', counts = () => !play.P.cpu && !play.R.lesson && play.R.players.length === 1; let die = Math.random; play.given = null;   // given: a shot the server knew about
const goOn = () => {
  const a = play.given || store.get(AIR); play.given = null; if (!play.P || play.phase !== 'aim' || !counts() || !a || a.id !== play.R.id || a.i !== play.R.i || a.n !== play.P.strokes || !G.CLUBS[a.c]) return;
  play.P.ball = { x:a.x, z:a.z }; play.surf = play.hole.surf(a.x, a.z); play.dir = a.d; play.bend = a.b; play.high = a.h; useClub(a.c); Go.place(a.x, a.z, play.dir, play.hole); setPeg(); S.aim.visible = S.pline.visible = S.showGrid = false; play.sw = { power:a.p, ...tempo(a.p), err:a.e, seed:a.s }; grow = 0; meterSet(a.p); play.phase = 'down'; play.t = 0; toast(tr('Your last shot goes on'), 0, 2000);
};
let thru = 0;
const feel = (kind, amt) => { Go.react(kind, thru, amt); play.shot.look.re.push({ kind, at:play.st.t, amt }); };   // the golfer shows what they think of it, and again in the replay

// ---- Replay ---- shot: the last one, as it was seen. reel: the replay that is running.
play.shot = null; play.reel = null; let take = [], tick0 = 0;
const swingTo = (ph, a) => { if (ph === 'back' && a.t <= tick0) take = []; tick0 = a.t; take.push({ ph, a }); Go.move(ph, a); };
const startShot = () => { play.shot = { x:play.P.ball.x, z:play.P.ball.z, dir:play.dir, club:play.club.i, surf:play.surf, kit:play.P.kit, name:play.P.name, cpu:play.P.cpu, power:play.sw.power, err:play.sw.err ?? 1, from:dist(play.P.ball, play.hole.pin), strokes:play.P.strokes, peg:S.peg.visible ? S.peg.position.clone() : null, move:{ u:Math.min(1.08, play.sw.power), v:grow, dur:play.sw.dur, rate:play.sw.rate }, look:{ ...Go.look, re:[] }, take, ev:[], land:0, n:0 }; };
const wrapShot = () => {             // the ball has stopped: is this one worth seeing again?
  const s = play.shot; s.f.push(play.st.x, play.st.y, play.st.z); s.holed = play.st.mode === 'cup'; G.reel.time(s);
  const near = dist(play.st, play.hole.pin), dry = play.st.mode !== 'water' && !play.hole.oob(play.st.x, play.st.z), n = play.P.strokes + 1 - play.hole.par;
  s.auto = !!set.again && !play.R.lesson && (s.holed ? !play.st.putt || n <= -2 && s.from > 2 || !play.P.cpu && s.from > 7 : !play.P.cpu && dry && !play.st.putt && play.hole.surf(play.st.x, play.st.z) === 'green' && (s.from > 60 ? near < 1.6 : s.from > 25 && near < .6)); $('bTv').hidden = play.P.cpu && !s.holed;
};
const replay = () => { if (!play.shot || !play.shot.end || play.reel || !(play.phase === 'rest' || play.phase === 'aim' && !play.P.cpu)) return; play.shot.auto = false; $('tvT').textContent = tr('Replay'); $('tvS').textContent = tr('Tap or press any key to skip'); $('tvBack').hidden = true; runReel(play.phase === 'aim' ? { dir:play.dir, club:play.club.i, bend:play.bend, high:play.high } : null); };
const runReel = (back, guest) => {
  const s = play.shot, c = G.CLUBS[s.club]; fresh(); big(false); shapes(false); more(false); play.carry = null; $('carry').hidden = true; $('toast').className = '';
  play.reel = { cuts:G.reel.cuts(s, play.hole, S.cam.aspect < 1), k:0, q:0, ev:0, fresh:true, back, guest }; play.reel.q = play.reel.cuts[0].a;
  Go.dress(s.kit); Go.look = s.look; if (guest) Go.look.tap = c.putter && dist(s, play.hole.pin) <= G.TAP; Go.off = null; Go.setClub(c); Go.place(s.x, s.z, s.dir, play.hole); if (back || guest) S.growTufts(s.x, s.z, s.dir); S.aim.visible = S.pline.visible = S.showGrid = false; S.ball.visible = true; S.path = [];
  S.peg.visible = !!s.peg; if (s.peg) S.peg.position.copy(s.peg); $('tvN').textContent = s.name; play.phase = 'replay'; play.t = 0; play.held = false; runReplay(0);
};
const runReplay = dt => {
  const s = play.shot, r = play.reel; let c = r.cuts[r.k]; r.q += dt * G.reel.rate(s, r.q);
  if (r.q >= c.b) { if (!(c = r.cuts[++r.k])) return cut(); r.q = Math.max(r.q, c.a); r.fresh = true; while (r.ev < s.ev.length && s.ev[r.ev].q < r.q - .1) r.ev++; }
  if (r.q < 0) { const T = s.ts + r.q; let i = s.take.findIndex(e => e.T >= T); if (i < 0) i = s.take.length - 1; const b = s.take[i], a = s.take[i - 1], u = a && a.ph === b.ph && b.T > a.T ? clamp((T - a.T) / (b.T - a.T)) : 1, m = { ...b.a }; if (u < 1) for (const n in m) m[n] = lerp(a.a[n], b.a[n], u); Go.move(b.ph, m); S.setBall(...s.f.slice(0, 3)); return; }
  if (!r.hit) { r.hit = true; S.peg.visible = false; const was = [play.club, play.dir, play.surf, play.st]; play.club = G.CLUBS[s.club]; play.dir = s.dir; play.surf = s.surf; play.st = { x:s.f[0], y:s.f[1], z:s.f[2] }; strikeNoise(s.power, s.err); [play.club, play.dir, play.surf, play.st] = was; }
  Go.move('thru', { ...s.move, t:r.q }); const b = G.reel.at(s, r.q); S.setBall(b.x, b.y, b.z); S.focus = c.swing ? V(s.x, s.f[1], s.z) : null;
  const to = Math.min(s.f.length / 3 - 1, Math.floor(r.q * 60)), step = s.small ? 3 : 1; S.path = []; S.pathT = r.q; for (let i = Math.max(0, Math.floor((r.q - S.TRACE) * 60 / step) * step); i <= to; i += step) S.path.push({ x:s.f[i * 3], y:s.f[i * 3 + 1], z:s.f[i * 3 + 2], t:i / 60 }); S.path.push({ ...b, t:Math.min(r.q, s.end) });
  while (r.ev < s.ev.length && s.ev[r.ev].q <= r.q) { const e = s.ev[r.ev++]; noise(e); if (s.fans && (e.type === 'cup' || e.type === 'splash')) G.crowd.react(...s.fans); }
};
const filmReplay = dt => {
  const s = play.shot, r = play.reel, c = r.cuts[r.k], b = S.ball.position; cam.p.set(c.p.x, c.p.y, c.p.z); cam.tl.set(b.x, b.y, b.z);
  if (c.swing) { cam.tl.set(c.look.x, c.look.y, c.look.z); if (r.q > .15) { const w = smooth(.15, .7, r.q); if (s.small) cam.tl.lerp(b, w * (S.cam.aspect < 1 ? .92 : .5)); else cam.tl.add(b.clone().sub(cam.tl).setLength(.35 * w)); } }   // a long shot is followed in the next cut
  if (r.fresh) { cam.l.copy(cam.tl); r.fresh = false; } else cam.l.lerp(cam.tl, 1 - Math.exp(-dt * 9));
};
const cut = () => {                  // over, or skipped: back to where the game was
  const r = play.reel; play.reel = null; S.path = []; S.focus = null; S.peg.visible = false; if (r.guest) { play.phase = 'watch'; return G.online.nextGuest(); } if (!r.back) { play.phase = 'rest'; play.t = 1; return next(); }
  turn(); if (play.P.cpu) return; play.dir = r.back.dir; play.bend = r.back.bend; play.high = r.back.high; useClub(r.back.club); behind(); snap();
};
$('bAgain').onclick = $('bTv').onclick = e => { e.currentTarget.blur(); replay(); };
const next = () => { if (play.phase !== 'rest') return; play.phase = 'go'; if (play.R.lesson) G.teach.next(); else turn(); };
const events = () => { for (const e of play.st.ev.splice(0)) { play.shot.ev.push({ ...e, q:play.st.t }); if (!play.shot.land && (e.type === 'bounce' || e.type === 'splash' || e.type === 'leaves')) play.shot.land = play.st.t;
  if (e.type === 'bounce' && play.st.drive) { play.st.drive = false; play.carry = { x:e.x, y:e.y, z:e.z, t:0 }; $('carryD').textContent = D(Math.hypot(e.x - play.st.x0, e.z - play.st.z0)); }
  noise(e); if (e.type === 'splash') fans('oh', .9); else if (e.type === 'lip') sigh(); } };
const noise = e => { const a = G.audio, s = play.hole.surf(e.x, e.z);
  if (e.type === 'bounce') { if (s === 'bunker') { a.play('sand', .5); S.burst(e, 'sand', .7); } else if (s === 'path') { if (e.v > .4) a.play('knock', clamp(e.v / 12)); } else if (s === 'rough' || s === 'deep' || s === 'woods') { if (e.v > .7) a.play('thud', clamp(e.v / 14)); } else if (e.v > .7) a.play('bounce', clamp(e.v / 18)); }
  else if (e.type === 'splash') { a.play('splash'); S.burst(e, 'water', 1.6); S.ball.visible = false; } else if (e.type === 'leaves') a.play('leaves'); else if (e.type === 'wood') a.play('trunk'); else if (e.type === 'pin') { a.play('pin'); } else if (e.type === 'cup') { a.play('cup'); S.ball.visible = false; } };

const keys = {}; let aimV = 0;
let clock = 0;
const update = dt => {
  G.teach.tick();   play.t += dt; clock = performance.now(); teeClap(); if (play.R?.mode === 3 && play.due.length) fieldTick(dt);
  if (play.phase === 'aim') {
    Go.pose('idle', 0, 0, play.t);
    const k = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    if (k && !play.P.cpu) { aimV = Math.min(1, aimV + dt * 1.3); play.dir += k * dt * (play.club.putter ? .02 + .22 * aimV : .03 + .45 * aimV); aimHud(); } else aimV = 0;
    if (mind && play.t > .4) { const t0 = performance.now(); let r; do r = mind.next(); while (!r.done && performance.now() - t0 < 4); if (r.done) { mind = null; play.club = r.value.club; play.bend = r.value.curve || 0; play.high = r.value.height || 0; useClub(play.club.i); play.P.plan = r.value; } }
    if (play.P.cpu && play.P.plan) { const d = play.P.plan.dir - play.dir; if (Math.abs(d) > .001) { play.dir += clamp(d, -dt * .3, dt * .3); aimHud(); } else if (play.t > 1.8) { play.phase = 'back'; play.t = 0; } }
  } else if (play.phase === 'tap') {   // the golfer does it alone
    Go.pose('idle', 0, 0, play.t); if (play.t > .5) { play.phase = 'back'; play.t = 0; }
  } else if (play.phase === 'ready') {   // on a phone the meter has just grown to full size: a moment to read it before the club moves
    Go.pose('idle', 0, 0, play.t); if (play.t >= READY) { play.phase = 'back'; play.t = 0; }
  } else if (play.phase === 'back') {
    const p = powerAt(play.t), full = 1.1; mark(Math.min(p, full)); grow = play.t <= dt * 1.5 ? 0 : grow + ((p > 1.08 ? 0 : (p - powerAt(Math.max(0, play.t - .01))) / .01) - grow) * Math.min(1, dt * 14); swingTo('back', { t:play.t, u:Math.min(p, 1.08), v:grow });
    const plan = play.tap || play.P.cpu && play.P.plan; if (plan ? p >= plan.power : p >= full) { if (plan) play.t = 0, strikePlan(plan); else strike0(); play.held = false; }
  } else if (play.phase === 'down') {
    const w = play.t / play.sw.dur; mark(play.club.putter ? Math.max(0, lerp(play.sw.power, 0, w)) : play.sw.at ?? barAt(play.t));
    const real = Go.real(play.sw.dur, play.sw.rate), q = clamp((play.t - (play.sw.dur - real)) / real);
    if (w < 1) swingTo('down', motion(play.t)); else { play.sw.done = true; Go.move('thru', motion(play.t - play.sw.dur)); }
    if (!play.sw.wh && q > .5 && !play.club.putter) { play.sw.wh = 1; G.audio.play('whoosh', play.club.chip ? .15 : clamp(play.sw.power + .2)); }
    if (w >= 1 && (play.sw.err != null || play.t > play.sw.dur + Math.min(play.sw.win, .4))) { if (play.sw.err == null) { play.sw.err = Math.max(.35, snapErr()); play.sw.missed = true; } hit(); }
  } else if (play.phase === 'watch') Go.pose('idle', 0, 0, play.t);
  else if (play.phase === 'replay') { runReplay(dt); const t0 = performance.now(); while (S.plant && !S.plant.step() && performance.now() - t0 < 2); }
  else if (play.phase === 'flight' || play.phase === 'rest') {
    thru += dt; Go.move('thru', motion(thru)); body.classList.toggle('struck', play.phase === 'flight' && thru < 1.2 && !play.P.cpu && !!play.R.level && !play.club.putter);   // long enough to see where the snap was
    if (play.phase === 'flight') {
      play.acc += dt * (play.held && play.t > .8 ? 4 : 1); const h = 1 / 240;
      while (play.acc > h && (play.st.mode === 'air' || play.st.mode === 'roll')) { G.step(play.st, h, play.hole, play.wind, die, play.R.level === 0); play.acc -= h; if (++play.shot.n % 4 === 0) { play.shot.f.push(play.st.x, play.st.y, play.st.z); missed(); } if (play.st.t * 240 % (play.st.putt ? 12 : 4) < 1) S.path.push({ x:play.st.x, y:play.st.y, z:play.st.z, t:play.st.t }); } S.pathT = play.st.t;
      S.setBall(play.st.x, play.st.y, play.st.z); $('pinD').textContent = near(Math.hypot(play.st.x - play.hole.pin.x, play.st.z - play.hole.pin.z)); events(); if ((mapN = (mapN + 1) % 6) === 0) drawMap();
      if (play.st.mode !== 'air' && play.st.mode !== 'roll') result();
    } else { S.pathT += dt; const t0 = performance.now(); while (S.plant && !S.plant.step() && performance.now() - t0 < 3); if (play.shot?.auto && play.t > 1.7) replay(); else if (play.t > (play.R.lesson ? 5 : 2.4) || play.t > 1.3 && !play.P.holed && tapFor(play.P)) next(); }
  }
};
let mapN = 0;
const strikePlan = q => { play.sw = { power:q.power, ...tempo(q.power), err:q.err, seed:q.seed }; play.P.plan = null; meterSet(play.sw.power); play.phase = 'down'; };

// ---- Input ----
const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || play.phase === 'menu' || $('card').open;
addEventListener('keydown', e => {
  if (play.phase === 'load') return;
  if (play.own && !typing(e)) { if (e.key === 'Escape') return G.online.leaveWatch(); if (e.target.id === 'tvBack' && ['Enter', ' '].includes(e.key)) return; }
  if (play.phase === 'replay' && !typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey && !['Shift', 'Tab'].includes(e.key)) { e.preventDefault(); if (!e.repeat) cut(); return; }
  if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
  if (k === ' ' || k === 'Enter') { if (k === 'Enter' && e.target.closest?.('button,canvas')) return; e.preventDefault(); if (!e.repeat) { if (play.phase === 'flight') play.held = true; press(); } return; }
  if (k.startsWith('Arrow')) { e.preventDefault(); keys[k] = 1; if (k === 'ArrowUp') clubStep(-1); if (k === 'ArrowDown') clubStep(1); return; }
  if (!e.repeat) ({ g:() => $('bGrid').click(), v:() => big(), c:() => $('bCard').click(), p:replay, m:() => { set.sound = +G.audio.toggle(); toast(set.sound ? tr('Sound on') : tr('Sound off')); G.menu.segs(); }, w:() => setShape(play.bend, play.high + 1), s:() => setShape(play.bend, play.high - 1), a:() => setShape(play.bend - 1, play.high), d:() => setShape(play.bend + 1, play.high), Escape:() => { big(false); shapes(false); } }[k.length === 1 ? k.toLowerCase() : k] || (() => {}))();
});
addEventListener('keyup', e => { keys[e.key] = 0; if (e.key === ' ' || e.key === 'Enter') { if (e.key === ' ' && play.phase !== 'menu' && e.target.tagName === 'BUTTON' && !$('card').open) e.preventDefault(); release(); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; release(); });
$('swing').addEventListener('pointerdown', e => { e.preventDefault(); if (e.button) return; $('swing').setPointerCapture(e.pointerId); if (play.phase === 'flight') play.held = true; press(); });
for (const n of ['pointerup', 'pointercancel']) $('swing').addEventListener(n, release);
$('swing').addEventListener('contextmenu', e => e.preventDefault());
let drag = null; const view = $('view');
view.addEventListener('pointerdown', e => { if (play.phase === 'intro' || play.phase === 'rest' || play.phase === 'replay') return press(); big(false); shapes(false); more(false); if (play.phase === 'flight') play.held = true; drag = { x:e.clientX, y:e.clientY, d:play.dir, moved:false }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true; if (drag && play.phase === 'aim' && !play.P.cpu) { play.dir = drag.d + (drag.x - e.clientX) / innerWidth * -(play.club.putter ? .35 : .9); if (drag.moved) nudge(true); aimHud(); } });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => { if (play.phase === 'flight') play.held = false; drag = null; });
$('bShape').onclick = () => { if (play.phase === 'aim' && !play.P.cpu) { shapes($('shapes').hidden); } };
$('shapes').onclick = e => { const b = e.target.closest('button'); if (b) { setShape(+b.dataset.b, +b.dataset.h); shapes(false); $('bShape').focus({ preventScroll:true }); if (e.detail) $('bShape').blur(); } };
for (const [id, k] of [['aL', 'ArrowLeft'], ['aR', 'ArrowRight']]) { $(id).addEventListener('pointerdown', () => keys[k] = 1); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(n, () => keys[k] = 0); $(id).addEventListener('click', e => { if (!e.detail && play.phase === 'aim' && !play.P.cpu) { play.dir += (k === 'ArrowLeft' ? -1 : 1) * (play.club.putter ? .004 : .01); aimHud(); } }); }
$('cPrev').onclick = () => clubStep(-1); $('cNext').onclick = () => clubStep(1);
const big = v => { if (!play.hole || !play.base) return; const on = $('map').classList.toggle('big', v); if (!on) play.spot = null; drawMap(); };
$('map').addEventListener('click', e => { const c = $('map'); if (!c.classList.contains('big')) return big(true); if (play.phase !== 'aim' || play.P.cpu) return big(false); const r = c.getBoundingClientRect(), k = play.MX.W / r.width, x = play.hole.x0 + ((e.clientX - r.left) * k - play.MX.ox) / play.MX.s, z = play.hole.z0 + ((e.clientY - r.top) * k - play.MX.oz) / play.MX.s; read(x, z); });
$('map').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); big(); } });
$('bGrid').onclick = () => { S.showGrid = !S.showGrid; $('bGrid').setAttribute('aria-pressed', S.showGrid); };
$('bCard').onclick = () => { if (play.R && !$('card').open) card('look'); };
$('bMenu').onclick = () => G.menu.menu();
$('bMap').onclick = () => { more(false); shapes(false); big(); };
$('bMore').onclick = () => more($('bMore').getAttribute('aria-expanded') !== 'true'); $('tools').addEventListener('click', () => more(false));
for (const b of document.querySelectorAll('#hud button')) b.addEventListener('click', e => { if (e.detail) b.blur(); });

G.game = {
  SKILL, begin, big, cover, filmReplay, hud0, hudScore, lead, loading, press, release, runReel, scape, skins, standing, turn, uncover, update, view,
  windFor, won
};
}
