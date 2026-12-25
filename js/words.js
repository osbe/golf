// Words, numbers and choices that the rest of the game's pages share: how distances and scores are written, the levels and kinds of game, and what the player has chosen.
// play: everything that changes while the game is on, and that more than one file reads or changes. What only one file uses stays in that file.
{
const tr = G.tr, play = G.play = {};
const B = G.book;

const $ = id => document.getElementById(id); 
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const store = { get:k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set:(k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const LEVELS = [[tr('Novice'), tr('No wind, and every shot flies straight. The blue tick shows the power that reaches the pin.'), 0], [tr('Amateur'), tr('Snap timing matters: early hooks, late slices. Swing into the red for extra length, but it comes down fast. No wind.'), .2], [tr('Professional'), tr('Wind that changes from hole to hole, and a tight snap.'), .135]];
const MODES = [[tr('Strokes'), tr('Fewest strokes over the round wins.')], [tr('Match play'), tr('Two players. Each hole is won, lost or halved, and the most holes wins. It ends when the lead can no longer be caught.')], [tr('Skins'), tr('Two to four players. Win a hole outright to take its skin. A tied hole carries its skin over to the next.')], [tr('Tournament'), tr('One to four people against all six computer players, 18 holes a round. The lowest total wins, and a tie for first goes to a playoff on the 18th.')], [tr('Blekinge Tour'), tr('One to four people against all six computer players on every course in Blekinge, four rounds on each. The most points at the end wins.')]];
const EVENTS = [1, 2, 4], many = (n, w) => `${n} ${tr(n === 1 ? w : w + 's')}`;
const ROUNDS = [[tr('18 holes'), 0, 18], [tr('Front 9'), 0, 9], [tr('Back 9'), 9, 18], [tr('One hole'), 0, 1]];
const TOUR = tr('Blekinge Tour'), COURSES = ['Sölvesborg', 'Olofström', 'Karlshamn, Gamla', 'Karlshamn, Nya', 'Ronneby', 'Carlskrona', 'Nicklastorp', 'Trummenäs'].map(n => G.COURSES.findIndex(c => c.name === n));
const TEAM = tr('Blekinge against Småland'), SIDES = ['Blekinge', 'Småland'], THERE = G.COURSES.findIndex(c => c.name === 'Möre'), MATES = [0, 3], FOES = [1, 4, 5, 2];
const set = Object.assign({ names:[tr('Player 1'), tr('Player 2'), tr('Player 3'), tr('Player 4')], kinds:['human', 'human', 'off', 'off'], solo:0, foes:[0], foeMode:0, last:null, level:0, mode:0, course:1, tee:1, round:0, days:0, one:0, sky:0, units:'m', sound:1, again:1, qual:matchMedia('(pointer:coarse)').matches ? 1 : 2 }, store.get('islands-settings')); set.names = set.names.map(n => n.replace(/^(Player|Spelare) (\d)$/, (_, w, d) => tr('Player ') + d));
if (!G.COURSES[set.course] || G.COURSES[set.course].gone) set.course = 1;
G.need(set.course).catch(() => {});   // start fetching at once. start() waits for it, and says so if it fails
const course = () => G.COURSES[(play.R ? play.R.course : set.course) || 0];
play.R = null; play.hole = null; play.phase = 'menu'; play.P = null; play.st = null; let clubs = G.CLUBS; play.club = undefined; play.dir = 0; play.wind = { x:0, z:0 }; play.surf = 'tee'; play.t = 0; play.sw = null; play.held = false; play.acc = 0; play.base = null; play.lastHole = -1;

// ---- Words and numbers ----
const D = m => set.units === 'yd' ? Math.round(m * G.YD) + tr(' yd') : Math.round(m) + ' m';
const near = m => m > 27 ? D(m) : set.units === 'yd' ? (m * 3.2808 < 10 ? G.num((m * 3.2808).toFixed(1)) : Math.round(m * 3.2808)) + tr(' ft') : G.num(m.toFixed(1)) + ' m';
const rel = n => n ? (n > 0 ? '+' : '−') + Math.abs(n) : tr('E');
const done = p => p.scores.filter(s => s != null).length, parOf = (r, i) => G.COURSES[r.course || 0].holes[r.holes[i]].par;
const farOf = (r, n) => G.COURSES[r.course || 0].holes[n].far?.[r.tee ?? 1] || 0;   // metres from the tee, if the course has them
const toPar = (p, r = play.R) => p.scores.reduce((a, s, i) => s == null ? a : a + s - parOf(r, i), 0);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); 
let toastT; const toast = (m, red, ms = 2300) => { const e = $('toast'); e.textContent = m; e.className = 'on' + (red ? ' red' : ''); clearTimeout(toastT); toastT = setTimeout(() => e.className = '', ms); };
const save = hit => { if (!play.R.lesson) B.save(play.R, hit); }; 

// ---- What has been chosen ---- s: the settings, w: the path
const modeOf = (s, w) => w === 'solo' ? [0, s.foeMode, 3, 4, 5][s.solo] : w === 'here' ? s.mode : 0, kindsOf = (s, w) => w === 'solo' ? ['human', ...(s.solo === 1 ? s.foes.map(f => 'cpu' + f) : [])] : w === 'here' ? s.kinds : ['human'];
const LENGTHS = [...ROUNDS.map(q => q[0]), tr('2 rounds'), tr('4 rounds')], roundOf = (s, w) => w === 'net' || s.round < 4 ? s.round : 0;   // several rounds: online, or in a tournament
const rivalOf = k => /^cpu/.test(k) ? G.RIVALS[+k.slice(3) || 0] : null, days = n => Array.from({ length:18 * n }, (_, i) => i % 18);
const holesOf = (s, w) => { const k = roundOf(s, w), q = ROUNDS[k]; return modeOf(s, w) === 5 ? days(1) : modeOf(s, w) === 4 ? days(4) : modeOf(s, w) === 3 ? days(EVENTS[s.days]) : k > 3 ? days(k === 4 ? 2 : 4) : k === 3 ? [s.one] : Array.from({ length:q[2] - q[1] }, (_, i) => q[1] + i); };
const nameOf = (s, i) => s.names[i].trim() || tr('Player ') + (i + 1);
const whoOf = (s, w) => {
  const m = modeOf(s, w), k = kindsOf(s, w), all = k.map((q, i) => rivalOf(q)?.name || (q === 'human' ? nameOf(s, i) : '')).filter(Boolean), game = m > 3 ? ', ' + (m === 4 ? TOUR : TEAM) : m ? ', ' + MODES[m][0].toLowerCase() : '';
  return w === 'net' ? tr('Online') + (s.fill ? tr(', with computer players') : '') : w === 'here' ? G.online.listed(all) + game : s.solo === 1 ? tr('Against ') + G.online.listed(all.slice(1)) + game : s.solo === 3 ? tr('All eight courses against six computer players, four rounds on each') : s.solo === 4 ? tr`${TEAM}, with ${G.online.listed(MATES.map(i => G.RIVALS[i].name))} on your side` : s.solo ? tr('Tournament against six computer players') : tr('On your own');
};
const fits = (m, k) => { const a = k.filter(q => q !== 'off'), c = a.filter(q => q !== 'human').length; return !m || (m === 1 ? a.length === 2 : m === 2 ? a.length > 1 : !c); };   // match play is for two, skins for two to four, and the computer players are all in a tournament already
const games = (id, k, cur, put) => {  // only the games that fit who is playing. Says so when the one chosen no longer does
  let why = ''; if (!fits(cur, k)) { why = tr`${MODES[cur][0]} doesn't fit these players, so this is ${MODES[0][0].toLowerCase()} now. `; put(cur = 0); G.menu.keep(); }
  const open = MODES.map((_, i) => i).filter(i => fits(i, k)); G.menu.seg(id, open.map(i => MODES[i][0]), open.indexOf(cur), i => put(open[i])); $(id + 'Note').textContent = why + MODES[cur][1];
};

G.words = {
  $, COURSES, D, EVENTS, FOES, LENGTHS, LEVELS, MATES, MODES, SIDES, TEAM, THERE, TOUR, V, clubs, course, days, done, esc, farOf, games, holesOf,
  kindsOf, many, modeOf, nameOf, near, parOf, rel, rivalOf, roundOf, save, set, store, toPar, toast, whoOf
};
}
