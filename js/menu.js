// The menu: a few pages with one question on each, the first page, and the course behind it.
{
const tr = G.tr, play = G.play;
const S = G.scene, Go = G.golfer, body = document.body, B = G.book, N = G.net, L = G.league;
const {
  $, COURSES, EVENTS, LENGTHS, LEVELS, TEAM, THERE, TOUR, days, done, esc, games, holesOf, kindsOf, many, modeOf, nameOf, parOf, rel, rivalOf, roundOf,
  set, store, toPar, whoOf
} = G.words;
const { fresh } = G.view;
const { leaders, monthTable, news, placed, points, teamAt, teeOffTeam, tourTable, tourWon } = G.tour;
const { card } = G.cards;
const { begin, big, loading, scape, standing, uncover } = G.game;
const { cfgNow, describe, enter, listed, mark0, named, say } = G.online;

// ---- Clubhouse ----
const seg = (id, list, cur, f) => { $(id).innerHTML = list.map((n, i) => `<button type="button" id="${id}${i}" aria-pressed="${i === cur}">${n}</button>`).join(''); [...$(id).children].forEach((b, i) => b.onclick = () => { f(i); store.set('islands-settings', set); segs(); $(id + i).focus(); }); };

// The way to the first tee is a few pages, one question on each. path: who plays: solo, here (friends on this device) or net (over the internet).
play.page = 'home'; play.path = 'solo'; let trail = [], way = [], after = null, hist = !window.claude;   // trail: the pages after the first. way: the same, and those that Forward leads to. The browser's own buttons follow them
if (hist) try { history.replaceState(null, ''); } catch { hist = false; }   // a reload starts on the first page
const STEPS = { club:tr('Clubhouse'), devices:tr('Your devices'), away:tr('The away match'), mnew:tr('New monthly tour'), month:'', tour:tr('Blekinge Tour'), solo:tr('Who are you playing?'), foes:tr('Your opponents'), here:tr('Who is playing?'), net:tr('New online game'), course:tr('Pick a course'), round:'', multi:tr('Multiplayer'), join:tr('Join a game'), room:tr('Waiting room'), home:'Blekinge Golf' };
const keep = () => store.set('islands-settings', set);
const push = () => { if (hist) try { history.pushState({ d:trail.length }, ''); } catch { hist = false; } };
const turnTo = p => { trail.push(p); way = [...trail]; push(); show(p); };
const goBack = () => { if (!trail.length) return; if (hist) history.back(); else { trail.pop(); backTo(); } };
const backTo = () => { if (N.code && !play.R?.net) N.close(); show(trail.at(-1) || 'home'); };   // going back from the waiting room keeps your place: go back in from the list
const swap = p => { if (!trail.length) return turnTo(p); way[trail.length - 1] = trail[trail.length - 1] = p; show(p); };
const unwind = f => { const d = trail.length; trail = []; way = []; if (!d || !hist) return f(); after = f; history.go(-d); };   // a round begins and ends on the first page, so that Back never lands in the middle of the menu
addEventListener('popstate', e => { if (after) { const f = after; after = null; return f(); } if (play.phase !== 'menu' || play.R) return; const d = e.state?.d || 0; if (d > way.length) { after = () => {}; return history.go(-d); } trail = way.slice(0, d); if (trail.at(-1) === 'room') way[d - 1] = trail[d - 1] = 'multi'; backTo(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && play.phase === 'menu' && !play.R && !document.querySelector('dialog[open]')) goBack(); });
const show = p => {
  const from = play.page; play.page = p; if (p === 'home' && !N.code && location.hash) mark0(''); openOpt = p === 'round' && !set.last ? 'level' : null; say(''); draw(); $('menu').scrollTop = 0;
  if (from !== p) { $('pageT').focus({ preventScroll:true }); $('setup').classList.remove('in'); void $('setup').offsetWidth; $('setup').classList.add('in'); }
};

// ---- The pages ----
const stepsNow = () => [play.path, ...(play.path === 'solo' && set.solo === 1 && play.page !== 'solo' ? ['foes'] : []), play.page === 'solo' ? 'course' : { 4:'tour', 5:'away' }[modeOf(set, play.path)] || 'course', 'round'], draw = () => {
  for (const e of document.querySelectorAll('[data-page]')) e.hidden = !e.dataset.page.split(' ').includes(play.page);
  $('setup').dataset.at = play.page; const all = stepsNow(), n = all.indexOf(play.page) + 1; $('pageT').textContent = play.page === 'month' ? L.title(L.find(play.monthOn)?.month || L.now()) : play.page === 'round' ? modeOf(set, play.path) === 4 ? TOUR : modeOf(set, play.path) === 5 ? STEPS.away : G.COURSES[set.course].name : STEPS[play.page]; $('back').hidden = play.page === 'home'; $('stepN').textContent = play.page === 'tour' && B.tour() ? '' : n > 1 ? tr`Step ${n} of ${all.length}` : n ? tr('Step 1') : '';
  $('me').hidden = !['solo', 'net', 'join', 'mnew', ...(set.club ? ['club'] : [])].includes(play.page); if (document.activeElement !== $('meN')) $('meN').value = set.names[0];
  if (play.page === 'devices') G.devices.devPage(); if (play.page === 'club') G.stats.clubPage(); $('bClub').hidden = !N.on;
  if (play.page === 'home') { if (play.wish) G.devices.wished(); entry(); }
  if (play.page === 'solo') [...$('soloP').children].forEach((b, i) => b.setAttribute('aria-pressed', set.solo === i));
  if (play.page === 'foes') {
    $('foe').innerHTML = G.RIVALS.map(q => `<button type="button" data-i="${q.i}" aria-pressed="${set.foes.includes(q.i)}"><strong>${q.name}</strong><span>${tr(q.note)}</span></button>`).join(''); games('foeMode', kindsOf(set, 'solo'), set.foeMode, i => set.foeMode = i);
  }
  if (play.page === 'here') games('mode', set.kinds, set.mode, i => set.mode = i);
  if (play.page === 'tour') tourPage(); if (play.page === 'month') monthPage(); if (play.page === 'mnew') { seg('mLevel', LEVELS.map(l => l[0]), set.level, i => set.level = i); $('mLevelN').textContent = LEVELS[set.level][1]; seg('mRounds', [tr('One round'), tr('Four rounds')], +(set.monthly === 4), i => set.monthly = i ? 4 : 1); seg('mTee', G.TEES.map(t => tr(t[1])), set.tee, i => set.tee = i); }
  if (play.page === 'net') seg('netFill', [tr('Only us'), tr('Add computer players')], +!!set.fill, i => set.fill = i);
  if (play.page === 'multi') { $('gNet').hidden = !N.on; $('netOff').hidden = N.on || !N.off; $('monthMine').innerHTML = L.all().length ? `<h3>${tr`Your monthly tours`}</h3><ul>` + L.all().map(c => { const s = L.find(c); return `<li><div><strong>${esc(listed(s.members.slice(0, 3).map(p => p.name)))}${s.members.length > 3 ? tr` and ${s.members.length - 3} more` : ''}</strong><span>${monthLook(s)}</span></div><button type="button" data-code="${c}">${tr`Open`}</button></li>`; }).join('') + '</ul>' : ''; const mine = N.on ? N.mine().slice(0, 5) : []; $('netMine').innerHTML = mine.length ? `<h3>${tr`Your online games`}</h3><ul>` + mine.map(g => `<li><div><strong>${esc(N.nice(g.code))}</strong><span>${G.stats.day(g.at)}</span></div><button type="button" data-code="${esc(g.code)}">${tr`Go back in`}</button></li>`).join('') + '</ul>' : ''; }
  if (play.page === 'course') $('course').innerHTML = G.COURSES.map((c, i) => c.gone ? '' : `${c.name === AWAY[0] ? `<h3>${tr`Neighbours`}</h3>` : ''}<button type="button" data-i="${i}" aria-pressed="${set.course === i}"><strong>${c.name}</strong><span>${tr`Par ${c.holes.reduce((a, h) => a + h.par, 0)}. ${PLACES[c.name] || ''}`}</span></button>`).join('');
  if (play.page === 'round') { $('whoN').textContent = whoOf(set, play.path); listHoles(); opts(); }
  $('goBox').hidden = !['foes', 'here', 'net', 'join', 'mnew', 'tour', 'away', 'round'].includes(play.page); $('start').textContent = play.page === 'tour' && B.tour() ? tourNext(B.tour()) : play.page === 'round' ? play.path === 'net' ? tr('Create the game') : tr('Tee off') : play.page === 'join' ? tr('Join') : play.page === 'mnew' ? tr('Create the tour') : tr('Next');
};
const tourNext = t => tr`${t.open ? tr('Resume') : tr('Tee off')} at ${G.COURSES[t.list[t.k]].name}`;
const tourPage = () => {             // before a tour what it is, and during it how it stands
  const t = B.tour(), old = !t && B.tours().find(q => q.over && q.done.at(-1)), list = t?.list || COURSES, par = c => c.holes.reduce((a, h) => a + h.par, 0);
  $('tourB').innerHTML = (old ? `<h3>${tr`Your last tour`}</h3><p class="note">${esc(tourWon(old))}</p>${teamAt(old)}` : '') + (t ? '' : `<p class="note">${tr`A tournament on every course, four rounds on each, against all six computer players. Each one gives points, from ${B.POINTS[0]} for the winner and down. The most points after the last course wins the tour. That is ${many(list.length * 4, 'round')}, so stop when you like: it waits for you here.`}</p>`) + (t?.k ? `<h3>${tr`After ${t.k} of ${list.length}`}</h3>` + tourTable(t, t.k - 1) : '')
    + `<h3>${tr`Courses`}</h3><ol id="tourL">` + list.map((c, k) => { const r = t?.done[k], now = t && k === t.k, b = r && B.board(r, parOf), mine = r && b.filter(e => e.p); return `<li class="${now ? 'now' : ''}"><strong>${k + 1}. ${G.COURSES[c].name}</strong><span>${r ? tr`${esc(b[0].name)} won${mine[0] === b[0] ? '' : mine.length > 1 ? `, ${esc(mine[0].name)} ${placed(mine[0])}` : tr`, you were ${placed(mine[0])}`}` : now ? t.open ? state(t.open).slice(TOUR.length + 2) : tr('Next') : tr`Par ${par(G.COURSES[c])}`}</span></li>`; }).join('') + '</ol>';
  $('tourEnd').hidden = !t; $('tourEnd').onblur();
};
play.monthOn = '';                   // the code of the monthly tour on the screen
const monthLook = s => { if (s.month !== L.now()) return tr`${L.title(L.now())}: not begun`; const m = s.months[s.month], e = L.standings(s, s.month).find(q => q.p); return tr`${e?.played || 0} of ${m.list.length} played` + (e?.played ? tr`. You are ${placed(e)} with ${points(e.points)}` : ''); };
const monthPage = () => {
  const s = L.find(play.monthOn); if (!s) return; const m = s.months[s.month], now = s.month === L.now(), n = m.rounds * 18, known = m.list.every(c => G.COURSES[c] && !G.COURSES[c].gone), end = new Date(+s.month.slice(0, 4), +s.month.slice(5), 0).getDate();
  $('monthB').innerHTML = `<p class="note">${tr`${LEVELS[m.level][0]}, ${tr(G.TEES[m.tee][1]).toLowerCase()} tees, ${many(m.rounds, 'round')} on each course, in any order. Ends on ${end} ${L.month(s.month)}. Your first try counts, from the moment the ball is hit, so a round can't be played again.`}</p>` + (!known ? `<p class="note">${tr`This tour needs a newer version of the game. Reload the page.`}</p>` : monthTable(s, s.month) + `<h3>${tr`Courses`}</h3>` + (!now ? `<p class="note">${tr`A new month has begun. Connect to get its tour.`}</p>` : '<div id="monthL" class="picks">' + m.list.map((c, k) => {
    const { done, going } = L.course(s, s.month, k), me = done.find(e => e.p), at = s.mine[k]?.length || 0, on = at || s.now?.[k], top = done[0], g = going.find(e => e.p), best = top && !top.p ? tr`${esc(top.name)} leads at ${rel(top.over)}` : '', tag = at >= n ? 'div' : 'button type="button"';
    return `<${tag} data-k="${k}"><strong>${G.COURSES[c].name}</strong><span>${[me ? tr`You are ${placed(me)} of ${done.length} at ${rel(me.over)}` : on ? tr`Go on from hole ${at % 18 + 1}${m.rounds > 1 ? tr` in round ${Math.floor(at / 18) + 1}` : ''}${g ? ', ' + rel(g.over) : ''}` : tr('Not played yet'), best].filter(Boolean).join('. ')}</span></${tag.split(' ')[0]}>`; }).join('') + '</div>'));
  $('monthCode').textContent = L.nice(s.code); $('monthLeave').onblur(); const old = Object.keys(s.months).filter(k => k < s.month && L.standings(s, k)[0]?.played).sort().reverse();
  $('monthOld').innerHTML = old.length ? `<h3>${tr`Earlier months`}</h3><ul>` + old.map(k => { const t = L.standings(s, k), top = t.filter(e => e.pos === 1), e = t.find(q => q.p); return `<li><strong>${L.month(k)} ${k.slice(0, 4)}</strong>: ${tr`${esc(listed(top.map(q => q.name)))} won with ${points(top[0].points)}${e?.played && !top.includes(e) ? tr`, you were ${placed(e)}` : ''}`}</li>`; }).join('') + '</ul>' : '';
};
const openMonth = (code, go = turnTo) => { play.monthOn = code; go('month'); if (N.on) L.get(code).then(() => { if (play.page === 'month' && !play.R) draw(); }, e => { if (play.page !== 'month' || play.R) return; if (!L.has(code)) { swap('multi'); say(tr('That tour is no longer there.')); } else say(e.message + tr(' This is how it stood last time.')); }); };
const playMonth = async (k, from) => {   // on with the round if it has begun, here or on the server, or else a new one. from: the round in the book, when it does not start from the tour's page
  const code = play.monthOn, at = play.page; G.audio.start(); if (N.on) await Promise.race([L.get(code).catch(() => {}), new Promise(f => setTimeout(f, 3000))]); if (play.page !== at || play.R || play.monthOn !== code) return;   // the others may have played it since
  const s = L.find(code); if (from && (!s || s.month !== L.now())) return resume(from); if (!s) return swap('multi'); if (s.month !== L.now()) return draw(); const m = s.months[s.month], holes = days(m.rounds), id = L.id(code, s.month, k), done = s.mine[k] || [], there = B.open().find(r => r.id === id); if (done.length >= holes.length) { if (play.page !== 'month') turnTo('month'); return draw(); }
  const now = s.now?.[k]?.i === done.length ? s.now[k] : null, air = now?.air && { id, i:now.i, n:now.n, ...now.air }, local = there?.open;
  if (local && (local.i > done.length || local.i === done.length && (!now || !local.fresh && local.players[0].strokes >= now.n))) return resume(there, air);
  play.R = { mode:3, won:[], level:m.level, course:m.list[k], tee:m.tee, holes, i:done.length, seed:1 + (s.seed * 31 + k * 1013) % 9999, id, n:holes.length, field:rivals().map(f => ({ ...f, scores:[...(s.cpu[k]?.[f.rival] || [])] })), league:{ code, month:s.month, k }, players:[{ id:0, kit:0, name:s.members.find(p => p.id === s.you)?.name || nameOf(set, 0), cpu:false, scores:[...done], log:done.map(() => null), strokes:now?.n || 0, holed:false, ball:now ? { x:now.ball[0], z:now.ball[1] } : { x:0, z:0 } }] }; play.given = air || null; begin(!!now);
};
const twice = (id, name, f) => { const b = $(id); b.onblur = () => { b.classList.remove('sure'); b.textContent = name; }; b.onclick = () => { if (b.classList.contains('sure')) return f(); b.classList.add('sure'); b.textContent = tr`Really ${name[0].toLowerCase() + name.slice(1)}`; }; };
twice('monthLeave', tr('Leave this tour'), async () => { try { await L.leave(play.monthOn); swap('multi'); } catch (e) { say(e.message); } });
$('monthB').onclick = e => { const b = e.target.closest('button[data-k]'); if (b) playMonth(+b.dataset.k); }; $('monthMine').onclick = e => { const c = e.target.closest('button')?.dataset.code; if (c) openMonth(c); };
$('bMnew').onclick = () => turnTo('mnew'); $('bMonth').onclick = () => openMonth(L.all()[0]);
L.changed = () => { if (play.R?.league && $('card').open && play.cardMode === 'over') { const y = $('card').scrollTop; card('over'); $('card').scrollTop = y; } if (play.phase === 'menu' && !play.R && ['home', 'month', 'multi'].includes(play.page)) calm(); };
const PLACES = { Nicklastorp:tr('Deep woods, and a lake along the 4th'), 'Trummenäs':tr('By the sea east of Karlskrona'), Carlskrona:tr('On the island of Almö, with two holes along the sea'), 'Sölvesborg':tr('Flat, between pines and the sea'), Ronneby:tr('Hills, woods and a pond along the 18th'), 'Karlshamn, Gamla':tr('Old parkland among oaks and pines'), 'Karlshamn, Nya':tr('Open fields, woods and many ponds'), 'Olofström':tr('Open farmland, with a creek and ponds'), 'Möre':tr('In Småland, along a winding river') }, AWAY = ['Möre'];   // AWAY: neighbours outside Blekinge, not in the tours;
let openOpt = null;                 // the round's choices are tiles that show what is chosen. Tap one to change it below, one at a time
const opts = () => {
  const m = modeOf(set, play.path), tour = m > 2, k = roundOf(set, play.path), list = [['level', tr('Level'), LEVELS[set.level][0]], ['round', tr('Length'), tour ? many(EVENTS[set.days], 'round') : k === 3 ? tr('Hole ') + (set.one + 1) : LENGTHS[k]], ['tee', tr('Tees'), tr(G.TEES[set.tee][1])], ['sky', tr('Light'), S.SKIES[set.sky][0]]].filter(q => m < 4 || q[0] !== 'round'); $('p-round').hidden = true;
  $('opts').innerHTML = list.map(([id, a, b]) => `<button type="button" id="o-${id}" aria-expanded="${openOpt === id}" aria-controls="p-${id}"><span>${a}</span><strong>${b}</strong></button>`).join('');
  for (const [id] of list) { $('p-' + id).hidden = openOpt !== id; $('o-' + id).onclick = () => { openOpt = openOpt === id ? null : id; opts(); $('o-' + id).focus(); if (openOpt) $('p-' + openOpt).scrollIntoView({ block:'nearest' }); }; }
  seg('level', LEVELS.map(l => l[0]), set.level, i => set.level = i); $('levelNote').textContent = LEVELS[set.level][1]; seg('tee', G.TEES.map(t => tr(t[1])), set.tee, i => set.tee = i);
  if (tour) seg('round', EVENTS.map(n => many(n, 'round')), set.days, i => set.days = i); else seg('round', play.path === 'net' ? LENGTHS : LENGTHS.slice(0, 4), k, i => set.round = i); $('pick').hidden = tour || k !== 3;
  $('skyNote').textContent = S.SKIES[set.sky][1]; seg('sky', S.SKIES.map(s => s[0]), set.sky, i => { if (set.sky === i) return; set.sky = i; play.lastHole = -1; moveTo(); });
};
const segs = () => {
  if (play.phase === 'menu') draw();
  seg('lang', ['English', 'Svenska'], +(G.lang === 'sv'), i => { const l = i ? 'sv' : 'en'; if (l === G.lang) return; set.lang = l; keep(); location.reload(); });   // the texts are read when the page loads
  seg('units', [tr('Yards'), tr('Metres')], +(set.units === 'm'), i => set.units = i ? 'm' : 'yd'); seg('sound', [tr('Sound off'), tr('Sound on')], set.sound, i => { if (+G.audio.on !== i) G.audio.toggle(); set.sound = i; }); seg('again', [tr('Replays off'), tr('Replay great shots')], set.again, i => set.again = i); seg('qual', [tr('Fast'), tr('Balanced'), tr('Finest')], set.qual, i => { set.qual = i; G.start.pace.reset(i); G.start.sharp(); });
};
const rows = () => {                // friends on this device: two people, and up to two more who can be computer players
  set.kinds[0] = set.kinds[1] = 'human'; if (set.kinds[2] === 'off') set.kinds[3] = 'off';
  $('rows').innerHTML = set.names.map((n, i) => { const c = rivalOf(set.kinds[i]); return `<div class="row${c ? ' cpu' : set.kinds[i] === 'off' ? ' off' : ''}"${i === 3 && set.kinds[2] === 'off' ? ' hidden' : ''}><input id="n${i}" maxlength="14" value="${esc(n)}" aria-label="${tr`Name of player ${i + 1}`}">${i < 2 ? '' : `<select id="k${i}" aria-label="${tr`Player ${i + 1} is`}"><option value="off">${tr`Not playing`}</option><option value="human">${tr`Person`}</option><optgroup label="${tr`Computer`}">${G.RIVALS.map(q => `<option value="cpu${q.i}">${q.name}</option>`).join('')}</optgroup></select><p>${c ? tr(c.note) : ''}</p>`}</div>`; }).join('');
  set.names.forEach((_, i) => { $('n' + i).oninput = e => { set.names[i] = e.target.value; keep(); }; if (i > 1) { $('k' + i).value = set.kinds[i]; $('k' + i).onchange = e => { set.kinds[i] = e.target.value; keep(); rows(); draw(); $('k' + i).focus(); }; } });
};
const listHoles = () => { $('oneHole').innerHTML = G.COURSES[set.course].holes.map((h, i) => `<option value="${i}">${tr`${i + 1}. Par ${h.par}`}</option>`).join(''); $('oneHole').value = set.one; }; $('oneHole').onchange = e => { set.one = +e.target.value; keep(); opts(); };
const start0 = w => { play.path = w; if (w === 'here') rows(); turnTo(w); };

// The course behind the menu. It loads in short turns while the player goes on, and can be stopped halfway.
play.moving = null;
let asked = 0;                      // counts what the scene was last told to do, so that a course that arrives late is not shown
const halt = () => { asked++; uncover(); if (play.moving) { play.moving.return(); play.moving = null; play.lastHole = -1; } };   // return: the scene tidies up after itself
const moveTo = async () => {
  halt(); const n = G.COURSES[set.course].menu; if (play.lastHole === n + 100 * set.course) return; if (!G.has(set.course)) { const mine = asked; try { await G.need(set.course); } catch { return; } if (mine !== asked || play.phase !== 'menu') return; }   // the old view stays until the new one is here, or for good without a connection
  const work = play.moving = loading(n);
  for (;;) { const t0 = performance.now(); do if (work.next().done) { play.moving = null; return; } while (performance.now() - t0 < 8); await G.start.rest(); if (play.moving !== work) return; }
};
$('back').onclick = goBack; $('bSolo').onclick = () => start0('solo'); $('bMulti').onclick = () => N.on || N.off ? turnTo('multi') : start0('here'); $('bHere').onclick = () => start0('here'); $('bNet').onclick = () => start0('net'); $('bJoin').onclick = () => { $('netCode').value = ''; turnTo('join'); };
$('meN').oninput = e => { set.names[0] = e.target.value; keep(); if (play.page === 'club') $('houseWN').textContent = tr`You are ${nameOf(set, 0)} here.`; }; $('meN').onchange = () => { if (play.page === 'club') G.stats.tellNow(); };
$('soloP').onclick = e => { const b = e.target.closest('button'); if (!b) return; set.solo = [...$('soloP').children].indexOf(b); keep(); turnTo(['course', 'foes', 'course', 'tour', 'away'][set.solo]); };
$('foe').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, on = set.foes.includes(i); if (on && set.foes.length === 1) return; set.foes = on ? set.foes.filter(f => f !== i) : [...set.foes, i].slice(-3); keep(); draw(); $('foe').querySelector(`[data-i="${i}"]`).focus(); };   // one to three opponents: a fourth takes the place of the first
$('course').onclick = e => { const b = e.target.closest('button'); if (!b) return; set.course = +b.dataset.i; keep(); moveTo(); turnTo('round'); };
const teeOff = () => {
  G.audio.start(); const mode = modeOf(set, play.path), tour = mode > 2, holes = holesOf(set, play.path); if (mode !== 4) set.last = Object.fromEntries(['names', 'kinds', 'solo', 'foes', 'foeMode', 'mode', 'course', 'level', 'tee', 'round', 'days', 'one', 'sky'].map(k => [k, JSON.parse(JSON.stringify(set[k]))])), set.last.path = play.path; if (mode === 5) set.last.course = THERE; keep(); if (mode === 5) return teeOffTeam([{ id:0, name:nameOf(set, 0) }], set.level, set.tee, '');
  const players = kindsOf(set, play.path).map((k, i) => ({ k, i })).filter(q => q.k !== 'off').map(({ k, i }) => { const c = rivalOf(k); return { id:i, kit:c ? 4 + c.i : i, name:c ? c.name : nameOf(set, i), cpu:!!c, ...(c ? { rival:c.i } : {}), scores:[] }; });
  players.forEach((p, i) => { const n = players.slice(0, i).filter(q => q.cpu && q.rival === p.rival).length; if (p.cpu && n) p.name += ' ' + (n + 1); });
  play.R = { mode:Math.min(mode, 3), won:[], level:set.level, course:mode === 4 ? COURSES[0] : set.course, tee:set.tee, holes, i:0, players, seed:1 + Math.random() * 9999 | 0, ...(tour ? { id:B.id(), n:holes.length, field:rivals() } : {}), ...(mode === 4 ? { tour:{ id:B.id(), k:0, list:COURSES } } : {}) }; begin();
};
const rivals = () => G.RIVALS.map(c => ({ rival:c.i, name:c.name, kit:4 + c.i, scores:[] }));
const teeOffTour = t => {            // the next tournament, with the players, level and tees of the one before
  const l = t.done.at(-1), holes = days(4); G.audio.start(); play.R = { mode:3, won:[], level:l.level, course:t.list[t.k], tee:l.tee, holes, i:0, players:l.players.map(p => ({ id:p.id, kit:p.id, name:p.name, cpu:false, scores:[] })), seed:1 + Math.random() * 9999 | 0, id:B.id(), n:holes.length, field:rivals(), tour:{ id:t.id, k:t.k, list:t.list } }; begin();
};
$('bTour').onclick = () => { play.path = 'solo'; turnTo('tour'); };
$('bAway').onclick = () => { const t = B.invite(), l = t?.done.at(-1); if (l) teeOffTeam(l.players.filter(p => !p.cpu), l.level, l.tee, t.id); };
twice('tourEnd', tr('End this tour'), () => { const t = B.tour(); if (t) B.endTour(t); draw(); $('pageT').focus(); });
$('bLast').onclick = () => { const { path:w, ...l } = JSON.parse(JSON.stringify(set.last)); Object.assign(set, l); play.path = w; teeOff(); };
$('setup').onsubmit = e => {        // the red button, or Enter in a field
  e.preventDefault(); if (play.page === 'club') return; if (play.page === 'devices') return $('devIn').hidden ? 0 : $('devUse').click(); if (play.page === 'round') return play.path === 'net' ? enter(n => N.create(n, cfgNow())) : teeOff();
  if (play.page === 'mnew') return enter(n => L.create(n, { level:set.level, tee:set.tee, rounds:set.monthly === 4 ? 4 : 1, list:COURSES }), true);
  if (play.page === 'join') { const c = N.clean($('netCode').value); return L.is(c) ? enter(n => L.join(c, n), true) : c.length !== 8 ? say(tr('That is not a whole code. It has eight or nine letters and digits.')) : enter(n => N.join(c, n)); }
  if (play.page === 'away') return turnTo('round'); if (play.page === 'tour') { const t = B.tour(); return !t ? turnTo('round') : t.open ? resume(t.open) : teeOffTour(t); }
  if (play.page === 'net' && !named()) return; if (play.page === play.path || play.page === 'foes') turnTo(modeOf(set, play.path) === 4 ? 'tour' : 'course');
};
const playable = r => !G.COURSES[r.open.course || 0].gone, resume = (r, a) => { if (!r || !playable(r)) return; play.given = a || null; G.audio.start(); play.R = JSON.parse(JSON.stringify(r.open)); $('book').close(); begin(true); };
const goOnWith = r => {               // a round in a monthly tour goes by way of the server, which knows of shots hit on another device
  const q = r?.open.league; if (!q || !L.has(q.code) || q.month !== L.now() || !playable(r)) return resume(r); $('book').close(); play.monthOn = q.code; playMonth(q.k, r);
};
$('resume').onclick = () => goOnWith(B.open().find(playable));
const state = r => { const o = r.open, h = o.players.filter(p => !p.cpu), p = h[0] || o.players[0]; if (o.team) return tr`${TEAM}, hole ${o.holes[o.i] + 1}${o.i ? ', ' + standing(o, p)[0].replace('A/S', 'all square').replace('dn', 'down') : ''}`; if (o.mode === 3) { const e = B.board(o, parOf).find(q => q.p === p); return (o.league ? L.title(o.league.month) + ', ' : o.tour ? TOUR + ', ' : '') + (o.n > 18 ? tr`round ${Math.min(o.n / 18, Math.floor(o.i / 18) + 1)}, ` : '') + (o.i >= o.n ? tr('playoff') : tr`hole ${o.holes[o.i] + 1}`) + (o.i ? `, ${placed(e)}, ${e.over ? rel(e.over) : tr('level par')}` : ''); } return tr`hole ${o.holes[Math.min(o.i, o.holes.length - 1)] + 1}${o.mode ? ', ' + standing(o, p)[0].replace('A/S', 'all square').replace('dn', 'down') : done(p) ? ', ' + (toPar(p, o) ? rel(toPar(p, o)) : tr('level par')) : ''}`; };

// ---- The first page ----
// The first page: what to play stands still at the top. Below it are at most three ways to go on, the most useful first, each with a small button of its own, so that a stray press starts nothing.
const ROWS = ['rowN', 'rowR', 'rowT', 'rowA', 'rowM', 'rowL']; let handAt = -1e4, rowsAt = -1e4, calmT = 0; const shownRows = () => ROWS.map(i => $(i).hidden).join();   // handAt: when a finger or the mouse last moved on the menu. rowsAt: when the rows last changed by themselves
const entry = () => {
  const text = (t, n, a, b) => { $(t).textContent = a; $(n).textContent = b; }, r = B.open().find(playable), t = B.tour(), c = L.all()[0], s = c && L.find(c), l = set.last, inv = B.invite(), cap = v => v[0].toUpperCase() + v.slice(1);
  if (r) text('resumeT', 'resumeN', G.COURSES[r.open.course || 0].name, `${cap(state(r))}, ${LEVELS[r.open.level][0].toLowerCase()}`);
  if (t && !t.open) { const e = B.standings(t, t.k - 1, parOf).find(e => e.p); text('tourT', 'tourN', TOUR, tr`Next: ${G.COURSES[t.list[t.k]].name}, ${t.k + 1} of ${t.list.length}` + (e ? tr`. ${e.name} is ${placed(e)} with ${points(e.points)}` : '')); }
  if (inv) text('awayT', 'awayN', tr('Away match at Möre'), tr('Your tour is done, and Småland has challenged Blekinge')); if (s) text('monthT0', 'monthN', L.title(L.now()), monthLook(s));
  if (l) { const name = G.COURSES[l.course]?.name || tr('Another course'); text('lastT', 'lastN', name, `${cap(describe({ ...l, holes:holesOf(l, l.path) }, 1).slice(name.length + 2))}. ${whoOf(l, l.path)}`); }
  const on = [!l && !r && !t && !s && !G.teach.taught(), r, t && !t.open, inv, s, l].map(Boolean); let n = 0; ROWS.forEach((i, k) => $(i).hidden = !on[k] || ++n > 3); $('goOn').hidden = !n; $('goOnT').hidden = on[0];
};
for (const e of ['pointermove', 'pointerdown']) $('menu').addEventListener(e, () => handAt = performance.now(), { passive:true });
const calm = () => {                 // news from the server or another device. The rows don't change while the player is about to press one
  clearTimeout(calmT); if (play.phase !== 'menu' || play.R || document.querySelector('.sure')) return; if (play.page !== 'home') return draw(); if (performance.now() - handAt < 1000) return void (calmT = setTimeout(calm, 300));
  const was = shownRows(); draw(); if (was !== shownRows()) rowsAt = performance.now();
};
$('goOn').addEventListener('click', e => { if (performance.now() - rowsAt < 500) e.stopPropagation(); }, true);   // a row that came up under the finger was not what the player meant
B.changed = () => { if (play.phase === 'menu' && !play.R && ['home', 'tour'].includes(play.page)) calm(); if ($('book').open && !document.querySelector('.sure')) G.stats.book(); };
const menu = () => { if (N.code) N.close(); unwind(() => mark0('')); fresh(); play.carry = null; $('carry').hidden = true; if ($('card').open) { play.cardMode = null; $('card').close(); } play.R = null; play.shot = play.reel = play.own = null; G.field.clear(); play.due = []; news(''); leaders(); moveTo(); play.wind = { x:2.5, z:1 }; scape(); play.P = null; play.phase = 'menu'; play.t = 0; body.className = 'menu'; big(false); S.showGrid = false; S.aim.visible = S.pline.visible = S.peg.visible = false; S.path = []; S.ball.visible = false; S.tufts.count = 0; S.setBall(0, -9, 0); Go.g.position.y = -99; show('home'); segs(); };

G.menu = { calm, draw, entry, goOnWith, halt, keep, menu, openMonth, playable, rivals, seg, segs, state, swap, turnTo, twice, unwind };
}
