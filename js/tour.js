// Tournaments: the field and its news, the leaderboard, the playoff, the Blekinge Tour, the away match and monthly tours.
{
const tr = G.tr, play = G.play;
const B = G.book, N = G.net, L = G.league;
const { $, FOES, MATES, SIDES, TEAM, THERE, TOUR, days, esc, many, parOf, rel, save, toPar, toast } = G.words;

// ---- Tournament ----
const live = new Set(); play.due = []; let played = 0, newsT;    // live: who in the field has finished the hole you are on. due: when the others will
const place = e => e.out ? '–' : (e.tie ? 'T' : '') + e.pos, nth = n => G.lang === 'ja' ? String(n) : n + (G.lang === 'sv' ? n % 10 && n % 10 < 3 && (n % 100 < 11 || n % 100 > 12) ? ':a' : ':e' : ['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'), spot = n => G.lang === 'ja' ? n + '位' : G.lang === 'sv' && ['', 'etta', 'tvåa', 'trea', 'fyra', 'femma', 'sexa', 'sjua', 'åtta', 'nia', 'tia'][n] || nth(n), placed = e => G.lang === 'ja' ? (e.tie ? '同' : '') + spot(e.pos) : e.tie ? tr`tied ${spot(e.pos)}` : spot(e.pos);
const extra = () => play.R.i >= play.R.n && !play.R.net && !play.R.league && !play.R.team;      // a playoff
const fieldOut = () => {             // send the field out on this hole, and on the next so that nobody has to wait
  live.clear(); played = 0; play.due = []; news(''); if (extra()) return;
  for (const i of [play.R.i, play.R.i + 1]) if (i < play.R.n) { const sd = play.R.seed + 977 * Math.floor(i / 18), n = play.R.holes[i], w = G.game.windFor(n, sd); for (const f of play.R.field) if (!f.net && f.scores[i] == null) G.field.ask({ id:play.R.id, i, course:play.R.course || 0, n, seed:sd, tee:play.R.tee, wind:w, skill:G.game.SKILL[play.R.level], rival:f.rival, luck:play.R.seed * 131 + i * 17 + f.rival * 7919 }); }
  play.due = play.R.net || play.R.league ? [] : play.R.field.filter(f => !f.net).map(f => ({ f, at:10 + Math.random() * 55 })).sort((a, b) => a.at - b.at);   // against friends nobody hears how others do on a hole before it is finished
};
G.field.done = j => { if (play.R?.id !== j.id || play.R.mode !== 3) return; const f = play.R.field.find(q => q.rival === j.rival); if (!f) return; if (play.R.net) { const m = { t:'cpu', i:j.i, rival:j.rival, score:j.score }; play.R.net.sums.push(m); G.online.sendSums(); } else f.scores[j.i] ??= j.score; };   // over the internet the server's word counts, so that everyone sees the same scores
G.field.busy = () => ['ready', 'back', 'down', 'flight', 'replay'].includes(play.phase);
const news = m => { const e = $('news'); clearTimeout(newsT); if (m) { e.textContent = m; newsT = setTimeout(() => e.className = '', 5500); } e.className = m ? 'on' : ''; };
const fieldTick = dt => {            // the others finish the hole one by one while you play it
  played += dt; const q = play.due[0]; if (!q || played < q.at || G.field.busy() || q.f.scores[play.R.i] == null) return;
  play.due.shift(); finished(q.f, play.R.i, () => live.add(q.f.rival));
};
const finished = (f, i, put) => {    // news from the field. put: what makes the score count
  if (play.R.team) { put(); const d = f.scores[i] - parOf(play.R, i), what = f.scores[i] === 1 ? tr('has a hole in one on') : d <= -2 ? tr('makes eagle on') : d === -1 ? tr('birdies|verb') : ''; if (what) news(tr`${f.name.split(' ')[0]} ${what} the ${nth(play.R.holes[i] + 1)} for ${SIDES[+!!f.foe]}`); return leaders(); }
  const was = B.board(play.R, parOf, live).find(e => e.key === 'f' + f.rival); put(); const now = B.board(play.R, parOf, live).find(e => e.key === was.key), s = f.scores[i], d = s - parOf(play.R, i), who = f.net ? f.name : f.name.split(' ')[0], on = tr` the ${nth(play.R.holes[i] + 1)}`;
  const lead = now.pos === 1 && was.pos > 1 ? now.tie ? tr(' and shares the lead') : tr(' and takes the lead') : tr`, now ${rel(now.over)}`;
  if (s === 1) news(tr`${who} has a hole in one on${on}${lead}`); else if (d <= -2) news(tr`${who} makes eagle on${on}${lead}`); else if (d === -1 && now.pos <= 3) news(tr`${who} birdies${on}${lead}`); else if (d >= 2 && was.pos <= 3) news(tr`${who} drops ${d} shots on${on}, now ${rel(now.over)}`); else if (f.net) news(tr`${who} finishes${on} in ${s}, now ${rel(now.over)}`); leaders();
};
const leaders = () => {              // the small board at the side, and your place on the plate
  const e = $('board'), on = play.R?.mode === 3; e.hidden = !on; $('pPos').hidden = !on || !play.P || extra() || !!play.R.team; if (!on) return;
  if (play.R.team) { const m = B.team(play.R), low = q => Math.min(...q.map(p => (play.R.field.includes(p) ? live.has(p.rival) : p.holed) && play.R.i < play.R.n ? p.scores[play.R.i] ?? 99 : 99)); e.innerHTML = `<strong>${teamLead(m)}</strong>` + m.sides.map((q, k) => `<div class="${k ? '' : 'me'}"><i></i><span>${SIDES[k]}</span><b>${low(q) < 99 ? low(q) : '–'}</b></div>`).join(''); return; }   // the best on this hole so far
  const all = B.board(play.R, parOf, live), show = all.slice(0, 4), me = all.find(q => q.p && q.p === play.P) || all.find(q => q.p); if (!show.includes(me)) show[3] = me; $('pPos').textContent = place(me);
  e.innerHTML = extra() ? `<strong>${tr`Playoff`}</strong>${play.R.players.filter(p => !p.out).map(p => `<div class="${p.cpu ? '' : 'me'}"><i></i><span>${esc(p.name)}</span><b>${p.scores[play.R.i] ?? ''}</b></div>`).join('')}` : `<strong>${play.R.n > 18 ? tr`Round ${Math.floor(play.R.i / 18) + 1} of ${play.R.n / 18}` : tr('Leaders')}</strong>${show.map(q => `<div class="${q.p ? 'me' : ''}"><i>${place(q)}</i><span>${esc(q.name)}</span><b class="${q.over < 0 ? 'u' : ''}">${rel(q.over)}</b></div>`).join('')}`;
};
const tourLine = () => {
  if (play.R.team) return '. ' + (play.R.i ? teamLead(B.team(play.R)) : TEAM); if (extra()) return tr('. Playoff'); if (!play.R.i) return play.R.league ? '. ' + G.league.title(play.R.league.month) : play.R.tour ? tr`. ${TOUR}, ${play.R.tour.k + 1}\u00a0of\u00a0${play.R.tour.list.length}` : ''; const all = B.board(play.R, parOf), me = all.filter(e => e.p); if (me.length > 1) return tr`. ${all[0].tie ? tr('The lead is shared') : all[0].name + tr(' leads')} at ${rel(all[0].over)}`;
  const gap = me[0].over - all[0].over; return tr`. You are ${placed(me[0])}` + (gap ? tr`, ${gap} behind` : '');
};
const endTour = tries => { if (play.R.net) return G.online.endNet();            // the scores of the others on this hole come from the server
  if (!extra() && play.R.field.some(f => f.scores[play.R.i] == null)) { play.phase = 'wait'; if (!tries) toast(tr('Waiting for the others to finish'), 0, 60000); if (tries === 80) G.field.alone(); const r = play.R; return setTimeout(() => play.R === r && play.phase === 'wait' && endTour((tries || 0) + 1), 150); }
  $('toast').className = ''; play.phase = 'card'; const po = extra(); let left = null;
  if (play.R.team) { play.R.i++; live.clear(); play.due = []; news(''); const m = B.team(play.R); G.game.hudScore(); if (m.over) { play.R.n = play.R.i; play.R.holes.length = play.R.n; play.R.champ = '-'; B.finish(play.R); if (m.up > 0) { if (G.crowd.on) G.crowd.react('cheer', 1, play.hole.pin.x, play.hole.pin.z); else G.audio.play('clap', 1.6); } } else { play.R.fresh = true; save(); } return G.cards.card(m.over ? 'over' : 'next'); }
  if (po) { const q = play.R.players.filter(p => !p.out), low = Math.min(...q.map(p => p.scores[play.R.i])); (play.R.po ||= []).push(q.map(p => [p.name, p.scores[play.R.i]])); for (const p of q) if (p.scores[play.R.i] > low) p.out = true; left = play.R.players.filter(p => !p.out); }
  play.R.i++; live.clear(); play.due = []; news('');
  if (!po && play.R.i === play.R.n) {
    const tied = B.board(play.R, parOf).filter(e => e.pos === 1); if (tied.length === 1) play.R.champ = tied[0].key; else if (play.R.league) play.R.champ = '-';   // no playoff when everyone plays on their own
    else { for (const p of play.R.players) p.out = !tied.some(e => e.p === p); for (const e of tied) if (!e.p) { const f = play.R.field.find(q => 'f' + q.rival === e.key); play.R.players.push({ id:10 + f.rival, kit:f.kit, name:f.name, cpu:true, rival:f.rival, extra:true, scores:[], log:[] }); } left = play.R.players.filter(p => !p.out); }
  }
  const key = p => p.extra ? 'f' + p.rival : 'p' + p.id;
  if (left?.length === 1) play.R.champ = key(left[0]); else if (left && left.every(p => p.cpu)) { play.R.champ = key(left[Math.random() * left.length | 0]); }   // only computer players left: they settle it among themselves
  else if (left) play.R.holes.push(17);
  G.game.hudScore(); if (play.R.champ) { play.best = ''; B.finish(play.R); if (play.R.champ[0] === 'p') { if (G.crowd.on) G.crowd.react('cheer', 1, play.hole.pin.x, play.hole.pin.z); else G.audio.play('clap', 1.6); } } else { play.R.fresh = true; save(); } if (play.R.league) L.note(play.R, null); G.cards.card(play.R.champ ? 'over' : 'next');
};
const table = (r, now) => {          // the leaderboard as a table
  const all = B.board(r, parOf, now), at = Math.min(r.i, r.n), days = Math.floor(at / 18), mid = r.net || at % 18 || all.some(e => e.thru > at), sum = (e, k) => e.scores.slice(k * 18, k * 18 + 18).reduce((a, b) => a + b, 0), many = r.n > 18;
  return `<div class="scroll"><table class="board"><thead><tr><th></th><th>${tr`Player`}</th>${many ? Array.from({ length:days }, (_, k) => `<th>R${k + 1}</th>`).join('') : ''}${mid ? `${many ? `<th>${tr`Today`}</th>` : ''}<th>${tr`Thru`}</th>` : ''}<th>${tr`Total`}</th></tr></thead><tbody>${all.map(e => `<tr class="${e.p ? 'me' : ''}"><td>${at || e.thru ? place(e) : ''}</td><td>${esc(e.name)}</td>${many ? Array.from({ length:days }, (_, k) => `<td>${sum(e, k)}</td>`).join('') : ''}${mid ? `${many ? `<td class="${e.today < 0 && e.thru > days * 18 ? 'u' : ''}">${e.thru > days * 18 ? rel(e.today) : '–'}</td>` : ''}<td>${(r.net ? e.thru : e.thru - days * 18) || '–'}</td>` : ''}<td class="sum${e.over < 0 ? ' u' : ''}">${rel(e.over)}</td></tr>`).join('')}</tbody></table></div>`
    + (r.po || []).map((h, k) => `<p class="sums">${tr`Playoff hole ${k + 1}: ${h.map(([n, s]) => `${esc(n)} ${esc(s)}`).join(', ')}`}</p>`).join('');
};
const champLine = r => { const all = B.board(r, parOf), by = all[1].over - all[0].over; if (r.champ === '-') return tr`${G.online.listed(all.filter(e => e.pos === 1).map(e => e.name))} share the win at ${G.COURSES[r.course].name}`; return tr`${all[0].name} wins ${r.tour || r.league ? tr`at ${G.COURSES[r.course].name}` : tr('the tournament')}` + (by ? tr` by ${by}|strokes` : tr(' in a playoff')); };
// The Blekinge Tour: a tournament on every course, from west to east, with points for each. See B.tours
const inTour = r => B.tours().find(t => t.id === r.tour?.id), points = n => many(n, 'point');
const tourTable = (t, k) => pointTable(B.standings(t, k, parOf), tr('Won'), 'wins'), pointTable = (rows, n, key) => `<div class="scroll"><table class="board"><thead><tr><th></th><th>${tr`Player`}</th><th>${n}</th><th>${tr`To par`}</th><th>${tr`Points`}</th></tr></thead><tbody>${rows.map(e => `<tr class="${e.p ? 'me' : ''}"><td>${place(e)}</td><td>${esc(e.name)}</td><td>${e[key] || '–'}</td><td class="${e.over < 0 ? 'u' : ''}">${e.out ? '–' : rel(e.over)}</td><td class="sum">${e.points}</td></tr>`).join('')}</tbody></table></div>`;
const tourAt = (r, look) => { const t = r.tour && inTour(r), k = r.tour?.k - (look ? 1 : 0); return t && t.done.slice(0, k + 1).some(Boolean) ? `<h3>${tr`${TOUR} after ${k + 1} of ${t.list.length}`}</h3>` + tourTable(t, k) + (k === t.list.length - 1 ? teamAt(t) : '') : ''; };
// The away match: Blekinge against Småland, on the neighbour course. See B.team
const teamLead = m => m.up ? tr`${SIDES[+(m.up < 0)]} ${Math.abs(m.up)} up` : tr('All square'), teamBy = m => m.left ? tr`${Math.abs(m.up)} & ${m.left}` : tr`${Math.abs(m.up)} up`;
const teamEnd = m => m.up ? tr`${SIDES[+(m.up < 0)]} wins ${teamBy(m)}|match` : tr('Match halved');
const teamAt = t => { const r = B.teamOf(t); return r?.done ? `<p class="best">${tr`Away match at ${G.COURSES[r.course].name}: ${teamEnd(B.team(r))}`}</p>` : ''; };
const teamTable = (r, from = 0, to = r.n) => {   // both sides hole by hole, nine to a table. A side's own line has its best score, yellow where it won the hole
  const m = B.team(r), out = [], cell = (s, i) => { const k = s == null ? '' : G.cards.markOf(s, parOf(r, i)); return k ? `<i class="m ${k}" aria-label="${s}, ${G.cards.MARKS[k].toLowerCase()}">${s}</i>` : s ?? ''; };
  for (let a = from; a < to; a += 9) { const ix = r.holes.map((_, i) => i).slice(a, Math.min(a + 9, to)); out.push(`<div class="scroll"><table class="holes teams"><thead><tr><th>${tr`Hole`}</th>${ix.map(i => `<th>${r.holes[i] + 1}</th>`).join('')}<th>${tr`Won`}</th></tr></thead><tbody><tr class="par"><td>${tr`Par`}</td>${ix.map(i => `<td>${parOf(r, i)}</td>`).join('')}<td></td></tr>${m.sides.map((q, k) => q.map(p => `<tr><td>${esc(p.name.split(' ')[0])}</td>${ix.map(i => `<td>${i < r.i ? cell(p.scores[i], i) : ''}</td>`).join('')}<td></td></tr>`).join('') + `<tr class="side"><td>${SIDES[k]}</td>${ix.map(i => `<td class="${m.won[i] === k ? 'w' : ''}">${m.best[k][i] ?? ''}</td>`).join('')}<td class="sum">${ix.filter(i => m.won[i] === k).length}</td></tr>`).join('')}</tbody></table></div>`); }
  return out.join('');
};
const teamCard = mode => {
  const m = B.team(play.R), over = mode === 'over', w = m.won.at(-1), a = play.R.i > 9 ? 9 : 0;
  $('cardB').innerHTML = (mode === 'next' ? teamTable(play.R, a, a + 9) : teamTable(play.R)) + (over ? play.R.players.filter(p => G.cards.logged(p).length).map(p => `<p class="sums">${play.R.players.length > 1 ? esc(p.name) + ': ' : ''}${rel(toPar(p))}, ${G.cards.sums(p)}</p>`).join('') : '');
  $('cardT').textContent = over ? teamEnd(m) : !play.R.i ? TEAM : (mode === 'next' ? w < 0 ? tr('Hole halved. ') : tr`${SIDES[w]} wins the hole. ` : '') + tr`${teamLead(m)}, ${m.left} to play`;
  $('cardGo').textContent = over ? tr('Back to the menu') : mode === 'look' ? tr('Back to the game') : tr`Play hole ${play.R.holes[play.R.i] + 1}`; $('cardGo').disabled = false; G.online.tvGo(mode); if (!$('card').open) $('card').showModal(); $('card').scrollTop = 0;
};
// people: those who play for Blekinge, one to four. Computer players fill up to three on each side
const teeOffTeam = (people, level, tee, tour) => { const holes = days(1), of = n => G.menu.rivals().find(f => f.rival === n); G.audio.start(); play.R = { mode:3, won:[], level, course:THERE, tee, holes, i:0, n:18, id:B.id(), seed:1 + Math.random() * 9999 | 0, team:{ of:18, tour }, players:people.map(p => ({ id:p.id, kit:p.id, name:p.name, cpu:false, scores:[] })), field:[...MATES.slice(0, Math.max(0, 3 - people.length)).map(of), ...FOES.slice(0, Math.max(3, people.length)).map(n => ({ ...of(n), foe:true }))] }; G.game.begin(); };
// A monthly tour with friends, see league.js
const monthTable = (s, m) => pointTable(L.standings(s, m), tr('Played'), 'played');
const monthAt = r => { const q = r.league, s = q && L.find(q.code), m = s?.months[q.month]; if (!m) return ''; const { done, going } = L.course(s, q.month, q.k); return `<h3>${tr`Everyone at ${G.COURSES[r.course].name}`}</h3><div class="scroll"><table class="board"><tbody>${done.map(e => `<tr class="${e.p ? 'me' : ''}"><td>${place(e)}</td><td>${esc(e.name)}</td><td class="sum${e.over < 0 ? ' u' : ''}">${rel(e.over)}</td></tr>`).join('')}</tbody></table></div>${going.length ? `<p class="sums">${tr`Still playing: ${G.online.listed(going.map(e => tr`${esc(e.name)} (${rel(e.over)} after ${many(e.n, 'hole')})`))}`}</p>` : ''}<h3>${L.title(q.month)}</h3>` + monthTable(s, q.month) + (L.waiting() ? `<p class="sums">${tr`Your result is sent when there is a connection.`}</p>` : ''); };
const monthLine = r => { const s = L.find(r.league.code), e = s?.months[r.league.month] && L.course(s, r.league.month, r.league.k).done.find(q => q.p); return e ? tr`You are ${placed(e)} at ${G.COURSES[r.course].name} so far` : champLine(r); };
const tourWon = t => { const all = B.standings(t, t.list.length - 1, parOf), top = all.filter(e => e.pos === 1), by = all[top.length] ? all[0].points - all[top.length].points : 0; return top.length > 1 ? tr`${G.online.listed(top.map(e => e.name))} share the ${TOUR}` : tr`${top[0].name} wins the ${TOUR} ` + (by ? tr`by ${points(by)}` : tr('on the lowest total')); };
const tourCard = mode => { if (play.R.team) return teamCard(mode);
  const all = B.board(play.R, parOf, live), over = mode === 'over', me = all.filter(e => e.p), k = Math.max(0, Math.floor((Math.min(play.R.i, play.R.n) - (mode === 'look' ? 0 : 1)) / 18)), po = !over && extra(), whole = B.rounds(play.R)[Math.min(k, Math.ceil(play.R.n / 18) - 1)], half = mode === 'next' && play.R.n > 9 && play.R.i % 18 ? (play.R.i % 18 > 9 ? 9 : 0) : -1;
  const cut = a => a.slice(half, half + 9), day = half < 0 ? whole : { ...whole, holes:cut(whole.holes), players:whole.players.map(p => ({ ...p, scores:cut(p.scores), log:cut(p.log) })) };   // between holes the nine you are on is enough
  const last = over && play.R.tour && play.R.tour.k === play.R.tour.list.length - 1 && inTour(play.R);
  $('cardB').innerHTML = (last ? tourAt(play.R) + (B.invite()?.id === play.R.tour.id ? `<p class="best">${tr`Småland has invited you to an away match at ${G.COURSES[THERE].name}. You find it on the start page.`}</p>` : '') + `<h3>${esc(champLine(play.R))}</h3>` + table(play.R, live) : over && monthAt(play.R) || table(play.R, live) + (play.R.net ? G.online.netMore(mode) : '') + (mode === 'next' ? '' : tourAt(play.R, !over))) + `<h3>${(play.R.n > 18 ? tr('Round ') + (Math.min(k, play.R.n / 18 - 1) + 1) : me.length > 1 ? tr('Your cards') : tr('Your card')) + (half < 0 ? '' : half ? tr(', back nine') : tr(', front nine'))}</h3>` + G.cards.sheet(day, day.players) + (mode === 'next' ? '' : day.players.filter(p => p.log.length).map(p => `<p class="sums">${day.players.length > 1 ? esc(p.name) + ': ' : ''}${G.cards.sums(p)}</p>`).join(''));
  $('cardT').textContent = play.R.net && mode !== 'look' ? G.online.netLine(over) : last ? tourWon(last) : over && play.R.league ? monthLine(play.R) : over ? champLine(play.R) : po ? tr('Playoff on the 18th') : !play.R.i && !me.some(e => e.thru) ? tr('Leaderboard') : me.length > 1 ? tr`${all[0].tie ? tr('The lead is shared') : all[0].name + tr(' leads')} at ${rel(all[0].over)}` : tr`You are ${placed(me[0])}` + (me[0].over > all[0].over ? tr`, ${me[0].over - all[0].over} behind` : '');
  $('cardGo').textContent = over ? tr('Back to the menu') : mode === 'look' ? tr('Back to the game') : po ? tr('Play the 18th again') : play.R.i % 18 ? tr`Play hole ${play.R.holes[play.R.i] + 1}` : tr`Start round ${play.R.i / 18 + 1}`; G.online.tvGo(mode); if (!$('card').open) $('card').showModal(); $('card').scrollTop = 0;
};

G.tour = {
  endTour, fieldOut, fieldTick, finished, leaders, live, monthTable, news, nth, placed, points, table, teamAt, teamBy, teamTable, teeOffTeam, tourAt,
  tourCard, tourLine, tourTable, tourWon
};
}
