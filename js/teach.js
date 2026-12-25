// Three short lessons for someone new: a full swing, a chip and a putt. Each is played on a real hole and waits until the player has done it.
// play.R.lesson, { k: which lesson, tries, ok }, makes a round a lesson. Nothing of it is saved, and it has no score.
{
const tr = G.tr, play = G.play;
const S = G.scene, { dist } = G;
const { $, near, set, store } = G.words;
const { phone } = G.view;
const { begin, turn } = G.game;
const { menu } = G.menu;

const DONE = 'golf-taught', AT = { course:3, hole:0 };
// where the ball lies: the first place on the hole that suits the lesson, going out from the flag
const around = (h, from, to, fits) => { for (let d = from; d <= to; d += .5) for (let a = 0; a < 6.28; a += .2) { const b = { x:h.pin.x + Math.sin(a) * d, z:h.pin.z + Math.cos(a) * d }; if (fits(b, h.surf(b.x, b.z))) return b; } return { x:0, z:0 }; };
const hold = () => phone.matches ? tr('Hold the Swing button') : tr('Hold Space or the Swing button'), tap = () => phone.matches ? tr('Tap Swing') : tr('Press again');
const left = () => dist(play.st, play.hole.pin), short = () => dist(play.st, play.shot) < dist(play.shot, play.hole.pin);
const timing = () => play.sw.missed ? tr`You also need a second press: ${phone.matches ? tr('tap Swing') : tr('press again')} as the bar comes down to the yellow line.` : '';
const LESSONS = [
  { name:tr('The swing'), strokes:0, ball:() => ({ x:0, z:0 }), aim:() => tr`${hold()}. The bar fills. Let go at the blue mark.`, down:() => tr`${tap()} at the yellow line!`,
    judge:() => timing() || (play.sw.power < .6 ? tr('That was a small swing. Hold a little longer, until the bar reaches the blue mark.') : ''),
    well:() => !play.sw.err ? tr('Right on the line. That is as straight as it gets.') : tr`Well done. You were a little ${play.sw.err < 0 ? tr('early, which bends the ball left') : tr('late, which bends the ball right')}.` },
  { name:tr('The chip'), strokes:1, ball:h => around(h, 12, 40, (b, s) => ['fairway', 'semi', 'fringe'].includes(s) && G.suggest(h, b).club.chip), aim:() => tr('Near the green you chip: the ball lands early and rolls the rest. The swing is the same. Let go at the blue mark.'), down:() => tr`${tap()} at the yellow line!`,
    judge:() => play.st.mode === 'cup' || play.hole.surf(play.st.x, play.st.z) === 'green' ? '' : timing() || (short() ? tr('A little short. Let go at the blue mark, not before it.') : tr('Too far. Let go at the blue mark, not after it.')),
    well:() => play.st.mode === 'cup' ? tr('In the hole! It does not get better than that.') : tr`On the green, ${near(left())} from the hole.` },
  { name:tr('The putt'), strokes:2, ball:h => around(h, 4, 9, (b, s) => s === 'green'), aim:() => tr`On the green you only choose how hard to hit. Let go at the blue mark. There is no second press.`, down:() => '',
    judge:() => play.st.mode === 'cup' || left() < 1.2 ? '' : short() ? tr('Too soft. Hold until the blue mark.') : tr('Too hard. Let go at the blue mark.'),
    well:() => play.st.mode === 'cup' ? tr('In the hole!') : tr`Close, only ${near(left())} left. That one will drop next time.` },
];
const now = () => LESSONS[play.R.lesson.k];
let shown = '';
const show = (title, text) => { if (shown === title + text) return; shown = title + text; $('teachT').textContent = title; $('teachS').textContent = text; $('teach').hidden = !text; };
const title = () => tr`${play.R.lesson.k + 1} of ${LESSONS.length}. ${now().name}`;

const T = G.teach = { on:() => !!play.R?.lesson, taught:() => !!store.get(DONE) };
T.start = () => {
  G.audio.start(); shown = ''; $('teachGo').hidden = true;
  play.R = { mode:0, won:[], level:1, course:AT.course, tee:3, holes:[AT.hole], i:0, seed:7, players:[{ id:0, kit:0, name:set.names[0], cpu:false, scores:[] }], lesson:{ k:0, tries:0, ok:null } }; begin();
};
// Before every stroke: the ball goes back to where the lesson starts.
T.place = () => { const p = play.R.players[0], l = play.R.lesson; l.ok = null; p.holed = false; p.strokes = now().strokes; p.ball = now().ball(play.hole); };
T.judge = () => {                    // after the stroke. The third try is always good enough
  const l = play.R.lesson, why = now().judge(); l.ok = !why || ++l.tries > 2; l.text = !why ? now().well() : l.ok ? tr('This takes some practice, and you know how it works now. Let\'s go on.') : why + tr(' Try again.');
};
T.next = () => {
  const l = play.R.lesson; if (l.ok) { l.tries = 0; if (++l.k === LESSONS.length) { store.set(DONE, 1); l.k--; l.end = true; document.body.dataset.lesson = 'end'; play.phase = 'taught'; show(tr('That is all you need'), tr('Now play a hole or a whole round. On the Novice level there is no second press.')); $('teachGo').hidden = false; $('teachGo').focus(); return; } }
  T.place(); turn(); T.tick();
};
T.tick = () => {
  if (T.on() !== ('lesson' in document.body.dataset)) document.body.toggleAttribute('data-lesson', T.on()); if (!T.on()) return show('', ''); const l = play.R.lesson, p = play.phase; if (l.end) return;
  show(title(), p === 'aim' ? now().aim() : p === 'back' || p === 'ready' ? tr('Let go at the blue mark!') : p === 'down' ? now().down() : p === 'rest' ? l.text : '');
};
$('teachGo').onclick = () => { $('teachGo').hidden = true; menu(); };
$('bTeach').onclick = $('bTeach2').onclick = () => { if ($('help').open) $('help').close(); T.start(); };
}
