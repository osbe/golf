// How sharp the picture can be on this machine. Too slow: draw fewer pixels, then drop the reflections. Knows nothing about the screen: start.js tells it how long each picture took.
// A step down has to pay for itself, twice in a row, as the speed of a computer goes up and down by chance. If three steps don't help, something else sets the pace and the picture goes back to what it was.
// Every new hole is a new chance: what made the game slow may be gone, so it tries one step up.
G.pace = top => {
  const SLOW = .0215, FRAMES = 45, STEPS = 3, GAIN = .9, p = { scale:1, quality:top };   // SLOW: seconds for a picture, a little under 50 a second. GAIN: what is left of the time when a step has helped
  let sum = 0, n = 0, got = [], above = [], trial = null, up = null, rest = false, vain = false, nap = 0, naps = 1, wait = 0, waits = 1, before = 0;   // above: the sharper states we came from. rest: leave it alone for nap holes. vain: the last steps down did not help, so perhaps none of them ever did. wait: holes until the next try upwards. before: how long a picture took in the state we are in
  const now = () => ({ scale:p.scale, quality:p.quality }), clear = () => { sum = n = 0; got = []; }, to = s => { p.scale = s.scale; p.quality = s.quality; clear(); return true; };
  const down = () => { const s = p.scale > .55 ? { scale:p.scale * .82, quality:p.quality } : p.quality > 0 ? { scale:p.scale, quality:p.quality - 1 } : null; if (!s) return false; above.push(now()); return to(s); };
  p.frame = sec => {                 // true: scale or quality has changed
    if (rest || sec > .1) return false; sum += sec; if (++n < FRAMES) return false; got.push(sum / n); sum = n = 0; if (got.length < 2) return false;
    const avg = (got[0] + got[1]) / 2; clear();
    if (up) { const q = up; up = null; if (avg < SLOW || before >= SLOW && avg < before / GAIN) { waits = 1; before = avg; return false; } above = q.above; wait = waits; waits = Math.min(8, waits * 2); return to(q.was); }
    before = avg;
    if (trial) {
      if (avg < trial.avg * GAIN) { if (trial.sure) trial = null; else trial.sure = true; return false; }
      trial.sure = false; if (++trial.n <= STEPS && down()) return true;
      const s = trial.from; above.length = trial.above; trial = null; rest = vain = true; nap = naps; naps = Math.min(8, naps * 2); return to(s);
    }
    if (avg < SLOW) return false; const t = { avg, from:now(), above:above.length, n:1, sure:false }; if (!down()) return false; trial = t; return true;
  };
  p.hole = () => {                   // a new hole begins. true: scale or quality has changed
    clear(); if (trial) { trial = null; return false; } const all = vain && above.length > 0; vain = false; if (rest) { if (--nap > 0 && !all) return false; rest = false; }
    if (wait > 0) { wait--; return false; } if (up || !above.length) return false; up = { was:now(), above }; const i = all ? 0 : above.length - 1, s = above[i]; above = above.slice(0, i); return to(s);
  };
  p.reset = q => { clear(); p.scale = 1; p.quality = q; above = []; trial = up = null; rest = vain = false; nap = wait = before = 0; naps = waits = 1; };   // the player chose another quality
  return p;
};
