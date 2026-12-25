// Games over the internet as the player sees them: the waiting room, friends' shots and scores. The line to the server is in net.js.
{
const tr = G.tr, play = G.play;
const S = G.scene, Go = G.golfer, B = G.book, N = G.net, L = G.league, K = G.link;
const { dist } = G;
const { $, LEVELS, esc, holesOf, many, near, parOf, save, set, store, toast } = G.words;
const { behind, drawMap, phone, setPeg, snap } = G.view;
const { endTour, finished, leaders, live, news, placed } = G.tour;
const { bestYet, card } = G.cards;
const { begin, hudScore, runReel } = G.game;

// ---- Over the internet ---- R.net: { reels: friends' shots, at: the hole that is on the screen, code, fill: computer players take the empty places, sums: what the field here has worked out, since: when the wait at the card began }
const FRIEND = 100, PATIENCE = 45e3;   // friends sit in R.field with rival 100 and up
const LAST = 'golf-last', tellMe = air => {   // also noted here, for strokes played while the line is down. air: a shot that has just been hit, see hit
  const q = play.R.players[0], m = { scores:q.scores, log:q.log || [], strokes:q.holed ? 0 : q.strokes, ball:q.holed ? null : [+q.ball.x.toFixed(2), +q.ball.z.toFixed(2)], air:air || null }; store.set(LAST, { code:play.R.net.code, id:q.id, ...m }); return N.send({ t:'me', ...m }); };
const later = (a, b) => a.scores.length - b.scores.length || a.strokes - b.strokes || !!a.air - !!b.air;
const friend = (f, p) => Object.assign(f, { name:p.name, on:p.on, scores:p.scores, strokes:p.strokes, ball:p.ball && { x:p.ball[0], z:p.ball[1] } });
const awaited = () => play.R.field.filter(f => f.scores[play.R.i - 1] == null && (!f.net || f.on && (play.R.i >= play.R.n || f.scores.length === play.R.i - 1)));   // who we wait for at the card. Not for those who are away or more than a hole behind
const listed = a => a.length > 1 ? a.slice(0, -1).join(', ') + tr(' and ') + a.at(-1) : a[0] || '', waitFor = () => { const w = awaited(), f = w.filter(q => q.net); return listed([...f.map(q => q.name), ...(w.length > f.length ? [tr('the computer players')] : [])]); };
const endNet = () => { $('toast').className = ''; play.phase = 'card'; play.R.i++; live.clear(); play.due = []; news(''); play.R.fresh = true; play.R.net.since = performance.now(); hudScore(); if (play.R.i >= play.R.n) B.finish(play.R); const r = play.R; setTimeout(() => play.R === r && redraw(), PATIENCE + 100); setTimeout(() => play.R === r && awaited().some(f => !f.net) && G.field.alone(), 12000); card(play.R.i >= play.R.n ? 'over' : 'next'); };
const netLine = over => { const w = waitFor(), all = B.board(play.R, parOf), me = all.find(e => e.p), top = all.filter(e => e.pos === 1 && !e.out); if (!over) return tr`You are ${placed(me)}` + (me.over > all[0].over ? tr`, ${me.over - all[0].over} behind` : ''); return w ? tr`You are ${placed(me)}. ${w} still playing` : top.length > 1 ? tr`${listed(top.map(e => e.name))} share the win` : tr`${top[0].name} wins` + (all[1] && !all[1].out ? tr` by ${all[1].over - top[0].over}|strokes` : ''); };
const netGo = () => { const w = play.R.net ? waitFor() : '', late = w && performance.now() - play.R.net.since > PATIENCE; $('cardGo').disabled = !!w && !late; if (w) $('cardGo').textContent = late ? tr`Play on without ${w}` : tr`Waiting for ${w}`; };
const redraw = () => { if (!play.R?.net) return; leaders(); if (play.phase === 'watch') return nextGuest(); if (play.phase === 'aim' || play.phase === 'rest') drawMap(); if ($('card').open && play.cardMode) { const y = $('card').scrollTop; if (play.cardMode === 'over') B.finish(play.R); card(play.cardMode); $('card').scrollTop = y; } };
// Watching friends while you wait at the card: first the shots they have hit on this hole, then the rest as they come.
const unseen = () => play.R.net.at == null ? [] : play.R.net.reels.filter(q => q.i === play.R.net.at && !q.seen), playing = () => awaited().filter(f => f.net);
const tvGo = mode => { const b = $('cardTv'), n = play.R.net && mode !== 'look' && play.R.net.at != null ? unseen().length : 0, w = play.R.net && mode !== 'look' && play.R.net.at != null ? playing() : []; b.hidden = !n && !w.length; b.textContent = n ? tr`Watch ${many(n, 'shot')} by ${listed([...new Set(unseen().map(q => play.R.field.find(f => f.rival === q.rival)?.name).filter(Boolean))])}` : tr`Watch ${listed(w.map(f => f.name))} play`; };
play.own = null; let staged = '';        // own: your last shot, put aside while you watch
const watch = () => { if (play.phase !== 'card' || !play.R?.net) return; play.own = { shot:play.shot, mode:play.cardMode }; play.cardMode = null; $('card').close(); staged = ''; play.phase = 'watch'; play.t = 0; nextGuest(); };
const leaveWatch = () => { if (!play.own) return; const { shot:s, mode } = play.own; play.own = null; play.reel = null; play.shot = s; S.path = []; S.focus = null; S.peg.visible = false; play.phase = 'card'; if (mode === 'over') B.finish(play.R); card(mode); };
const nextGuest = () => {
  const q = unseen()[0], f = q && play.R.field.find(e => e.rival === q.rival); $('tvBack').hidden = false;
  if (q) { q.seen = true; const s = f && G.reel.unpack(q.d, play.hole); if (!s) return nextGuest(); s.kit = f.kit; s.name = f.name; staged = ''; play.shot = s; $('tvT').textContent = f.name; $('tvS').textContent = tr('Tap to skip'); runReel(null, true); $('tvN').textContent = tr`${tr(G.CLUBS[s.club].name)}, ${near(dist(s, play.hole.pin))} to the pin`; return; }
  const w = playing(), g = w.find(e => staged.startsWith(e.rival + ':')) || w[0]; if (!g) return leaveWatch();   // everyone is in
  const b = g.ball || { x:0, z:0 }, key = [g.rival + ':', g.strokes, b.x, b.z].join(); if (key === staged) return; staged = key; play.t = 0;
  const me = play.P, h = G.suggest(play.hole, b); play.dir = h.dir; play.club = h.club; play.surf = play.hole.surf(b.x, b.z); play.P = { ...me, ball:b, kit:g.kit, strokes:g.strokes }; Go.dress(g.kit); Go.fresh(g.kit); Go.setClub(play.club); Go.place(b.x, b.z, play.dir, play.hole); setPeg(); S.growTufts(b.x, b.z, play.dir); behind(); snap(); play.P = me;
  S.ball.visible = true; S.aim.visible = S.pline.visible = S.showGrid = false; S.path = []; $('tvT').textContent = g.name; $('tvN').textContent = tr`Shot ${g.strokes + 1}, ${near(dist(b, play.hole.pin))} to the pin`; $('tvS').textContent = tr('You see the shot when it is done');
};
$('cardTv').onclick = watch; $('tvBack').onclick = leaveWatch;
const netStart = m => { if (play.phase === 'load') G.menu.halt();   // build the round from what the server knows, at the hole where this player is
  const me = m.players.find(p => p.id === m.you), c = m.cfg, name = p => p.name, i = me.scores.length, n = c.holes.length; if (!G.COURSES[c.course] || G.COURSES[c.course].gone || !G.TEES[c.tee]) return quitNet(tr('This game needs a newer version. Reload the page.'));
  const field = m.players.filter(p => p !== me).map(p => friend({ rival:FRIEND + p.id, kit:p.id, net:true }, p)); if (c.fill) for (const r of G.RIVALS.slice(field.length)) field.push({ rival:r.i, name:r.name, kit:4 + r.i, scores:m.cpu[r.i] || [] });
  G.field.clear(); play.reel = play.own = null; if ($('card').open) { play.cardMode = null; $('card').close(); }
  play.R = { net:{ code:m.code, fill:c.fill, sums:[], since:0, reels:[], at:null }, id:'n' + m.code, mode:3, won:[], level:c.level, course:c.course, tee:c.tee, holes:c.holes, n, i, seed:m.seed, field, fresh:!me.strokes, players:[{ id:me.id, kit:me.id, name:name(me), cpu:false, scores:me.scores, log:m.log || [], strokes:me.strokes, holed:false, ball:me.ball ? { x:me.ball[0], z:me.ball[1] } : { x:0, z:0 } }] };
  if (i >= n) { play.P = null; play.phase = 'menu'; live.clear(); B.finish(play.R); card('over'); } else { play.given = m.air ? { ...m.air, id:play.R.id, i, n:me.strokes } : null; begin(!!me.strokes || !!m.air); }
};
const endHole = () => { if (play.R.mode === 3) return endTour(); play.phase = 'card'; if (play.R.mode) (play.R.won ||= [])[play.R.i] = B.winner(play.R, play.R.i); play.R.i++; const over = play.R.i >= play.R.holes.length || play.R.mode === 1 && B.match(play.R).over; hudScore(); if (over) { play.best = bestYet(); B.finish(play.R); } else { play.R.fresh = true; save(); } card(over ? 'over' : 'next'); };

// ---- Multiplayer: new game, join, and the waiting room ----
const mark0 = code => history.replaceState(history.state, '', location.pathname + location.search + (code ? '#' + code : ''));   // the code in the address: a reload comes back to the game
const say = m => { $('netE').textContent = G.trAny(m) || ''; $('netE').hidden = !m; };
const cfgNow = () => ({ course:set.course, level:set.level, tee:set.tee, holes:holesOf(set, 'net'), fill:!!set.fill });
const describe = (c, short) => `${G.COURSES[c.course]?.name || tr('Another course')}, ${c.holes.length === 1 ? tr('hole ') + (c.holes[0] + 1) : c.holes.length > 18 ? many(c.holes.length / 18, 'round') : c.holes.length === 18 ? tr('18 holes') : c.holes[0] ? tr('back 9') : tr('front 9')}, ${LEVELS[c.level][0].toLowerCase()}` + (short ? '' : tr`, ${tr(G.TEES[c.tee]?.[1] || '').toLowerCase()} tees`);
const room = m => {
  const host = (m.players.find(p => p.on) || m.players[0]).id === m.you; if (play.page !== 'room') { play.path = 'net'; G.menu.turnTo('room'); } mark0(m.code); say(''); $('roomCode').textContent = N.nice(m.code); $('roomWhat').textContent = describe(m.cfg) + (m.cfg.fill ? tr('. Computer players take the empty places.') : '.');
  $('roomWho').innerHTML = m.players.map(p => `<li class="${p.on ? '' : 'off'}">${esc(p.name)}${p.id === m.you ? tr(' (you)') : ''}${p.on ? '' : tr(', away')}</li>`).join(''); $('roomGo').hidden = !host; $('roomGo').disabled = m.players.length < 2; $('roomGo').textContent = m.players.length < 2 ? tr('Waiting for someone to join') : tr`Start for all ${m.players.length}`; $('roomWait').hidden = host;
};
const quitNet = why => { N.close(); if (play.R?.net) G.menu.menu(); else mark0(''); if (play.page === 'room') G.menu.swap('multi'); else if (play.page === 'home') G.menu.turnTo('multi'); say(why); };
const named = () => { const n = set.names[0].trim(); if (!n) { say(tr('Write your name first.')); $('meN').focus(); } return n; };
const enter = async (get, month) => { const n = named(); if (!n) return; say(''); G.audio.start(); $('start').disabled = true; try { const c = await get(n); if (month) { mark0(''); G.menu.openMonth(c, G.menu.swap); } else N.open(c); } catch (e) { say(e.message); } $('start').disabled = false; };
let off = false;                    // the line is down, and the player knows
N.heard = m => {
  if (off) { off = false; toast(tr('Connected again')); G.start.ask(true); }   // the server restarts when there is a new version
  if (m.t === 'all' && !m.started) return room(m);
  if (m.t === 'all') { const me = m.players.find(p => p.id === m.you), b = play.brought; play.brought = null; if (!play.R && b?.code === m.code && b.scores.length > me.scores.length) { Object.assign(me, { scores:b.scores, strokes:0, ball:null }); m.log = b.log; m.air = null; netStart(m); return tellMe(); }
    if (!play.R) { const l = store.get(LAST); if (l?.code === m.code && l.id === me.id && later(l, { ...me, air:m.air }) > 0) { Object.assign(me, { scores:l.scores, strokes:l.strokes, ball:l.ball }); m.log = l.log; m.air = l.air; netStart(m); return void tellMe(l.air); } }   // strokes the server has not heard of   // the server had not heard the last score before the update
    const mine = play.R?.net?.code === m.code && play.R.players[0], at = mine && (mine.holed ? 0 : mine.strokes); if (!mine || me.scores.length > mine.scores.length || me.scores.length === mine.scores.length && me.strokes > at) return netStart(m);
    for (const p of m.players) { const f = play.R.field.find(q => q.rival === FRIEND + p.id); if (f) friend(f, p); } for (const f of play.R.field) if (!f.net) (m.cpu[f.rival] || []).forEach((s, i) => { if (s != null) f.scores[i] = s; });
    if (mine.scores.length > me.scores.length || at > me.strokes) tellMe(); for (const q of play.R.net.sums) if (m.cpu[q.rival]?.[q.i] == null) N.send(q); redraw(); }
  if (!play.R?.net) return;
  if (m.t === 'p') { const f = play.R.field.find(q => q.rival === FRIEND + m.p.id); if (!f) return; const k = f.scores.length; if (m.p.scores.length > k) finished(f, m.p.scores.length - 1, () => friend(f, m.p)); else friend(f, m.p); redraw(); }
  if (m.t === 'shot' && typeof m.d === 'string' && play.R.net.reels.length < 200) { play.R.net.reels.push({ rival:FRIEND + m.id, i:m.i, d:m.d }); redraw(); }
  if (m.t === 'cpu') { const f = play.R.field.find(q => q.rival === m.rival); if (f) f.scores[m.i] = m.score; if (play.phase === 'card' || play.phase === 'watch') redraw(); }
};
N.lost = () => { if (off) return; off = true; if (play.R?.net) toast(tr('Connection lost. You can keep playing'), 1, 4000); else say(tr('Connection lost. Trying again.')); };
N.ended = why => { off = false; K.sync(); quitNet(why === 'key' ? tr('One of the linked devices was removed. Go back in from the list.') : why === 'gone' ? tr('That game is no longer there.') : tr('The game was opened in another window or on another device.')); };
$('netMine').onclick = e => { const c = e.target.closest('button')?.dataset.code; if (c) { G.audio.start(); N.open(c); } }; $('roomGo').onclick = () => { G.audio.start(); N.send({ t:'start' }); }; $('roomLeave').onclick = () => { N.close('leave'); mark0(''); G.menu.swap('multi'); };
const share = async (b, code) => { const url = location.href.split('#')[0] + '#' + code; try { if (navigator.share && phone.matches) await navigator.share({ title:'Blekinge Golf', url }); else { await navigator.clipboard.writeText(url); b.textContent = tr('Copied'); setTimeout(() => b.textContent = tr('Copy link'), 1500); } } catch (e) { if (e.name !== 'AbortError') prompt(tr('Copy this link'), url); } }; $('roomCopy').onclick = () => share($('roomCopy'), N.code); $('monthCopy').onclick = () => share($('monthCopy'), play.monthOn);
const link = N.clean(location.hash.slice(1));   // an invitation in the address, or a reload in the middle of a game
const invited = c => { if (K.is(c)) { G.start.splash.end(); mark0(''); if (!K.on()) { $('devI').value = K.nice(c); play.devSay = tr('Link this device to the one that showed you the code? Your rounds on both are put together, and nothing is lost.'); } else play.devSay = tr('This device is already linked.'); if (play.page !== 'devices') G.menu.turnTo('devices'); else G.menu.draw(); return; } if (L.is(c)) { G.start.splash.end(); if (L.has(c)) return G.menu.openMonth(c); $('netCode').value = L.nice(c); if (play.page !== 'join') G.menu.turnTo('join'); return; } if (c.length !== 8 || c === N.code) return; G.start.splash.end(); if (N.mine().some(g => g.code === c)) N.open(c); else { $('netCode').value = N.nice(c); if (play.page !== 'join') G.menu.turnTo('join'); } };
addEventListener('hashchange', e => { if (N.on && play.phase === 'menu' && !play.R) invited(N.clean(new URL(e.newURL).hash.slice(1))); });   // from the event: the first page has already cleared the address

G.online = { cfgNow, describe, endHole, endNet, enter, invited, leaveWatch, link, listed, mark0, named, netGo, netLine, nextGuest, say, tellMe, tvGo };
}
