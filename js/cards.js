// The scorecard: how a score is marked, the sums under it, and the dialog between holes.
{
const tr = G.tr, play = G.play;
const B = G.book;
const { $, D, LEVELS, done, esc, farOf, parOf, rel, set, toPar } = G.words;
const { tourCard } = G.tour;

// ---- Scorecard ----
play.cardMode = undefined;
// How a score is marked, as golfers do on paper: circles under par, squares over. [style, words]
const MARKS = { ace:tr('Hole in one'), alb:tr('Albatross'), eag:tr('Eagle'), bir:tr('Birdie'), bog:tr('Bogey'), dbl:tr('Double or worse') };
const markOf = (s, par) => { const d = s - par; return s === 1 ? 'ace' : d < -2 ? 'alb' : d === -2 ? 'eag' : d === -1 ? 'bir' : d === 1 ? 'bog' : d > 1 ? 'dbl' : ''; };
const sheet = (r, order) => {        // the card as a table, nine holes in each
  const ix = r.holes.map((_, i) => i), parts = ix.length > 9 ? [ix.slice(0, 9), ix.slice(9)] : [ix], seen = new Set();
  const sum = (a, f) => a.reduce((q, i) => q + (f(i) || 0), 0), par = i => parOf(r, i), at = i => G.COURSES[r.course || 0].holes[r.holes[i]], tee = G.TEES[r.tee ?? 1], far = i => Math.round(farOf(r, r.holes[i]) * (set.units === 'yd' ? G.YD : 1));
  const game = r.mode || 0, sk = game === 2 && B.skins(r).each, full = p => !p.scores.some((s, i) => s == null && i < (r.won || []).length), pl = p => r.players.indexOf(p), hw = p => (r.won || []).filter(w => w === pl(p)).length;
  const score = (p, i) => { const s = p.scores[i], k = s == null ? '' : markOf(s, par(i)); if (k) seen.add(k); return `<td class="${game && r.won?.[i] === pl(p) ? 'w' : ''}"${k ? ` aria-label="${s}, ${MARKS[k].toLowerCase()}"` : ''}>${k ? `<i class="m ${k}">${s}</i>` : s ?? (game && i < (r.won || []).length ? '–' : '')}</td>`; };
  const html = parts.map((a, k) => {
    const last = k === parts.length - 1, two = parts.length > 1, ends = f => `<td class="sum${two && last ? ' in' : ''}">${f(a)}</td>${two && last ? `<td class="sum">${f(ix)}</td>` : ''}`, blank = last ? '<td class="sum"></td>' : '';
    const info = (name, cls, f, add = f) => `<tr class="${cls}"><td>${name}</td>${a.map(i => `<td>${f(i)}</td>`).join('')}${ends(q => add ? sum(q, add) : '')}${blank}</tr>`;
    return `<div class="scroll"><table class="holes"><thead><tr><th>${tr`Hole`}</th>${a.map(i => `<th>${r.holes[i] + 1}</th>`).join('')}${two ? last ? `<th class="in">${tr`In`}</th>` : `<th>${tr`Out`}</th>` : ''}${last ? `<th>${tr`Sum`}</th><th>${['+/−', tr('Won'), tr('Skins')][game]}</th>` : ''}</tr></thead><tbody>${a.every(far) ? info(`<span class="tee" style="background:${tee[2]}"></span>${set.units === 'yd' ? tr('Yards') : tr('Metres')}`, 'info', far) : ''}${a.every(i => at(i).idx) ? info(tr('Index'), 'info', i => at(i).idx, null) : ''}${info(tr('Par'), 'par', par)}${order.map(p => `<tr><td>${esc(p.name)}</td>${a.map(i => score(p, i)).join('')}${ends(q => full(p) && sum(q, i => p.scores[i]) || '')}${!last ? '' : game ? `<td class="sum">${game === 1 ? hw(p) : sk[pl(p)]}</td>` : `<td class="sum${toPar(p, r) < 0 ? ' u' : ''}">${done(p) ? rel(toPar(p, r)) : ''}</td>`}</tr>`).join('')}</tbody></table></div>`; }).join('');
  return html + (seen.size ? `<p class="key" aria-hidden="true">${Object.keys(MARKS).filter(k => seen.has(k)).map(k => `<span><i class="m ${k}"></i>${MARKS[k]}</span>`).join('')}</p>` : '');
};
const of = (a, b, w) => tr`${a} of ${b} ${w}`;
const logged = p => (p.log || []).filter((h, i) => h && p.scores[i] != null);   // the holes that are finished: the one being played is not in the numbers yet
const sums = p => { const l = logged(p), f = l.filter(h => h.f != null), n = (k, a = l) => a.reduce((q, h) => q + (h[k] || 0), 0), d = Math.max(0, ...l.map(h => h.d || 0)); return [f.length && of(n('f', f), f.length, tr('fairways')), of(n('g'), l.length, tr('greens in regulation')), n('p') + (n('p') === 1 ? tr(' putt') : tr(' putts')), d && tr('longest drive ') + D(d)].filter(Boolean).join(', '); };
play.best = '';                      // the line under a finished round that beats the ones before it
const bestYet = () => play.R.holes.length < 9 ? '' : play.R.players.filter(p => !p.cpu).map(p => { const was = B.done().flatMap(B.rounds).filter(r => (r.course || 0) === (play.R.course || 0) && r.level === play.R.level && r.holes.length === play.R.holes.length).flatMap(r => r.players.filter(q => !q.cpu && done(q) === r.holes.length && same(q.name, p.name)).map(q => toPar(q, r))); return done(p) === play.R.holes.length && was.length && toPar(p) < Math.min(...was) ? `<p class="best">${tr`${esc(p.name)}: best ${play.R.holes.length} holes here as ${LEVELS[play.R.level][0].toLowerCase()}, ${Math.min(...was) - toPar(p)} better than before`}</p>` : ''; }).join('');
const who = n => n.trim().toLowerCase().replace(/^spelare (?=\d$)/, 'player '), same = (a, b) => who(a) === who(b);   // Player 1 is Spelare 1 in Swedish
const card = mode => {
  play.cardMode = mode; if (play.R.mode === 3) return tourCard(mode);
  const sk = play.R.mode === 2 && B.skins(play.R), rank = p => play.R.mode === 1 ? -B.match(play.R).up * (p === play.R.players[0] ? 1 : -1) : sk ? -sk.each[play.R.players.indexOf(p)] : toPar(p), order = [...play.R.players].sort((a, b) => rank(a) - rank(b)); $('cardB').innerHTML = sheet(play.R, order) + (mode === 'next' ? '' : play.R.players.filter(p => !p.cpu && logged(p).length).map(p => `<p class="sums">${play.R.players.length > 1 ? esc(p.name) + ': ' : ''}${sums(p)}</p>`).join('')) + (mode === 'over' ? play.best : '');
  const w = order[0], tie = order.length > 1 && rank(order[1]) === rank(w), hw = play.R.mode && mode === 'next' ? play.R.won.at(-1) : -1, by = hw < 0 ? null : play.R.players[hw].name;
  const m = play.R.mode === 1 && B.match(play.R), was = sk && hw >= 0 && sk.each[hw] - B.skins({ ...play.R, won:play.R.won.slice(0, -1) }).each[hw];
  $('cardT').textContent = m ? mode === 'over' ? tie ? tr('Match halved') : `${w.name} ${G.game.won(play.R, w).replace('won', 'wins')}` : (mode === 'next' ? (by ? tr`${by} wins the hole. ` : tr('Hole halved. ')) : '') + G.game.lead(play.R) + tr`, ${m.left} to play|left`
    : sk ? mode === 'over' ? (tie ? sk.each[play.R.players.indexOf(w)] ? tr`Tied on ${G.game.skins(-rank(w))}` : tr('Nobody won a skin') : tr`${w.name} wins with ${G.game.skins(-rank(w))}`) + (sk.pot > 1 ? tr`. ${G.game.skins(sk.pot - 1)} left unwon` : '') : mode === 'next' ? by ? tr`${by} takes ${G.game.skins(was)}` : tr`Hole tied. The next is for ${G.game.skins(sk.pot)}` : tr`This hole is for ${G.game.skins(sk.pot)}`
    : mode === 'over' ? order.length === 1 ? tr`Round complete, ${rel(toPar(w)) === 'E' ? tr('level par') : rel(toPar(w))}` : tie ? tr('All square at the top') : tr`${w.name} wins` : mode === 'next' ? tr`After ${play.R.i} ${play.R.i === 1 ? tr('hole') : tr('holes')}` : tr('Scorecard');
  $('cardGo').textContent = mode === 'over' ? tr('Back to the menu') : mode === 'next' ? tr`Play hole ${play.R.holes[play.R.i] + 1}` : tr('Back to the game'); if (!$('card').open) $('card').showModal();
};
$('card').addEventListener('cancel', e => { if (play.R?.net && $('cardGo').disabled) e.preventDefault(); });
$('card').addEventListener('close', () => { if ($('card').open) return; if (play.cardMode === 'next' && play.R?.net && $('cardGo').disabled) return card('next'); if (play.cardMode === 'next') G.start.onward(); else if (play.cardMode === 'over') G.menu.menu(); play.cardMode = null; });
$('cardGo').onclick = () => $('card').close();

G.cards = { MARKS, bestYet, card, logged, markOf, of, same, sheet, sums };
}
