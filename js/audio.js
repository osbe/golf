// Plays the sounds, each in a few versions. js/clips.js has recordings of strokes, applause and the ball in the cup, js/sound.js makes the rest when the first round begins. The air and the birds are made here, on the spot.
{
let ac, out, noise, amb, sc = { site:false, wind:2, mood:{ t:.4, mist:0, dull:0 } }; const A = G.audio = { on:true };
A.start = () => {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return fetchClips(); }
  try { ac = new (self.AudioContext || self.webkitAudioContext)(); } catch { return; }
  out = ac.createGain(); out.gain.value = A.on ? .8 : 0; const top = ac.createDynamicsCompressor(); top.threshold.value = -10; top.knee.value = 8; top.ratio.value = 6; top.attack.value = .002; top.release.value = .18; out.connect(top).connect(ac.destination);   // so that a stroke and a crowd together do not crackle
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  amb = {}; for (const [k, type, f, q] of [['sea', 'lowpass', 460, .5], ['wash', 'bandpass', 1500, .4], ['wind', 'bandpass', 330, .6], ['leaf', 'bandpass', 3400, .5], ['bug', 'bandpass', 7200, 9]]) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = .9 + Math.random() * .2; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random()); amb[k] = { g:g.gain, f:b.frequency };
  }
  setInterval(breathe, 250); setTimeout(call, 1500); fetchClips(); stock();
};
// The air around the player: surf by the sea, wind that comes in gusts, leaves, crickets in the evening.
A.scene = s => { sc = s; };
const breathe = () => {
  if (document.hidden) return; const t = ac.currentTime, w = Math.min(1, sc.wind / 9), gust = .55 + .45 * Math.sin(t * .55) * Math.sin(t * .23 + 1), swell = Math.max(0, Math.sin(t * .78 + Math.sin(t * .13) * 1.5)), set = (k, v) => amb[k].g.setTargetAtTime(v * 2, t, .35), late = sc.mood.t > .8 && !sc.mood.dull;
  set('sea', sc.shore ? .008 + .012 * swell : 0); set('wash', sc.shore ? .006 * swell ** 3 : 0); set('wind', (.008 + .1 * w) * gust); set('leaf', (.002 + .02 * w) * gust); set('bug', late ? .02 * (Math.sin(t * 2.1) > -.2 ? 1 : .15) : 0);
  amb.wind.f.setTargetAtTime(260 + 260 * gust * (.4 + w), t, .4);
};
// Birds call from somewhere around you: v is how near.
const song = (notes, v, type = 'sine') => { const t = ac.currentTime + .05, p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2500 + 5000 * v; if (p.pan) p.pan.value = Math.random() * 1.6 - .8; l.connect(p).connect(out);
  let end = 0; for (const [at, f, to, len, k = 1] of notes) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(to, t + at + len); g.gain.setValueAtTime(.0001, t + at); g.gain.linearRampToValueAtTime(.1 * v * k, t + at + Math.min(.02, len * .3)); g.gain.setValueAtTime(.1 * v * k, t + at + len * .6); g.gain.exponentialRampToValueAtTime(.0001, t + at + len); o.connect(g).connect(l); o.start(t + at); o.stop(t + at + len + .02); end = Math.max(end, at + len); }
  setTimeout(() => p.disconnect(), end * 1000 + 600); };
const R = (a, b) => a + Math.random() * (b - a), CALLS = {
  gull:v => { const n = R(2, 6) | 0, b = R(900, 1150), l = []; for (let i = 0; i < n; i++) { const at = i * R(.3, .36); l.push([at, b * 1.05, b * 1.35, .07], [at + .07, b * 1.35, b * .85, .2]); } song(l, v * .7, 'triangle'); },
  finch:v => { const b = R(3200, 4300), n = R(6, 11) | 0, l = []; for (let i = 0; i < n; i++) l.push([i * .1 * (1 - i * .03), b * (1 - i * .035), b * (.82 - i * .03), .06]); l.push([n * .085 + .04, b * .8, b * 1.15, .16]); song(l, v * .5); },
  thrush:v => { let at = 0; const l = []; for (let i = R(4, 7) | 0; i--;) { const f = R(1500, 2700), len = R(.09, .26); l.push([at, f, f * R(.8, 1.25), len]); at += len + R(.02, .1); } for (let i = 0; i < 4; i++) l.push([at + i * .05, R(3400, 4600), R(3000, 4800), .04, .4]); song(l, v * .8); },
  tit:v => { const b = R(3600, 4200), l = []; for (let i = R(3, 6) | 0; i--;) l.push([i * .36, b, b, .11], [i * .36 + .16, b * .78, b * .78, .13]); song(l, v * .45); },
  cuckoo:v => { const l = []; for (let i = R(2, 6) | 0; i--;) l.push([i * 1.15, 690, 670, .16], [i * 1.15 + .32, 560, 545, .24]); song(l, v * .5); },
  crow:v => { const l = []; for (let i = R(2, 5) | 0; i--;) l.push([i * .42, 620, 470, .2], [i * .42, 655, 500, .2]); song(l, v * .22, 'sawtooth'); },
};
const call = () => {
  const m = sc.mood; if (A.on && !document.hidden && ac.state === 'running') {
    const pool = sc.shore && Math.random() < .4 ? ['gull'] : m.t > .8 ? ['thrush', 'thrush', 'tit'] : m.t < .08 ? ['cuckoo', 'thrush', 'finch', 'tit'] : m.dull ? ['crow', 'tit', 'crow'] : ['finch', 'tit', 'thrush', 'crow', 'cuckoo', 'finch'];
    CALLS[pool[Math.random() * pool.length | 0]](R(.25, 1) ** 1.5);
  }
  setTimeout(call, R(2200, 8000) * (m.dull ? 1.8 : m.t < .08 ? .7 : 1));
};
A.toggle = () => { A.on = !A.on; if (out) out.gain.value = A.on ? .8 : 0; return A.on; };
const tone = (f, len, v, type = 'sine', at = 0, to = f) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); };
// How many versions of each, so that no two sound the same, and how loud. The people come last, as they take the longest.
const HAVE = { bounce:[4, .32], whoosh:[3, .1], sand:[3, .42], thud:[3, .4], knock:[3, .45], trunk:[3, .6], leaves:[3, .3], pin:[3, .4], splash:[2, .35], oh:[2, .2], cheer:[2, .2] };
const CLIPS = { putt:.22, chip:.74, iron:.34, wood:.68, cup:.42, few:.5, some:.42, many:.45 }, VER = document.currentScript?.src.split('?')[1];   // recordings: how loud
const bank = {}; let last = {};
const add = (n, o) => { const b = ac.createBuffer(o.length, o[0].length, ac.sampleRate); o.forEach((d, c) => b.copyToChannel(d, c)); (bank[n] ||= []).push(b); };
// A recording can begin with a little silence, more in some browsers than in others: skip it, so that a stroke is heard when the club meets the ball
const lead = b => { const d = b.getChannelData(0); let m = 0, i = 0; for (const v of d) m = Math.max(m, Math.abs(v)); while (i < d.length && Math.abs(d[i]) < m * .12) i++; return Math.max(0, i / b.sampleRate - .002); };
let clips = 0;                      // 1 while they load, 2 when they are there
const fetchClips = () => {
  if (clips) return; clips = 1; const e = document.createElement('script'); e.src = 'js/clips.js' + (VER ? '?' + VER : ''); if (A.from) e.src = A.from + 'js/clips.js'; e.dataset.later = 1; e.onerror = () => { clips = 0; e.remove(); };   // tried again at the next start
  e.onload = async () => { for (const n in CLIPS) for (const c of G.clips[n]) { try { const b = await ac.decodeAudioData(Uint8Array.from(atob(c), q => q.charCodeAt(0)).buffer); b.skip = /few|some|many/.test(n) ? 0 : lead(b); (bank[n] ||= []).push(b); } catch {} } G.clips = null; clips = 2; }; document.head.append(e);
};
const stock = async () => {          // in short turns, so that the picture never waits
  for (let k = 0; k < 4; k++) for (const n in HAVE) { if (k >= HAVE[n][0]) continue; const work = G.sound.make(n, ac.sampleRate); for (;;) { const t0 = performance.now(); let r; do r = work.next(); while (!r.done && performance.now() - t0 < 5); if (r.done) { add(n, r.value); break; } await new Promise(f => setTimeout(f, 4)); } await new Promise(f => setTimeout(f, 4)); }
};
const hear = (n, v = 1, bend = .03) => {
  const l = bank[n]; if (!l) return; let i = Math.random() * l.length | 0; if (l.length > 1 && i === last[n]) i = (i + 1) % l.length; last[n] = i;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = l[i]; s.playbackRate.value = R(1 - bend, 1 + bend); g.gain.value = (CLIPS[n] || HAVE[n][1]) * v; s.connect(g).connect(out); s.start(0, l[i].skip || 0);
};
A.ready = () => clips === 2 && Object.keys(CLIPS).every(n => bank[n]?.length) && Object.keys(HAVE).every(n => bank[n]?.length === HAVE[n][0]);   // for tests
// The bigger the crowd and the better the shot, the more people you hear, not only louder ones. v: 0 to 1
const PLAY = {
  cup:v => hear('cup', v, .05),
  putt:v => hear('putt', .3 + .9 * v), clap:v => v > 1.5 ? hear('some', .9) : hear('few', .5 + .4 * v), claps:v => v < .3 ? hear('few', .5 + v) : v < .6 ? hear('some', .35 + v) : hear('many', .3 + .7 * v), cheer:v => { hear('cheer', .25 + .75 * v); hear(v < .45 ? 'some' : 'many', .45 + .55 * v); }, oh:v => hear('oh', .3 + .7 * v), tick:() => tone(900, .03, .06, 'square'),
};
A.play = (n, v = 1) => { if (!ac || !A.on) return; (PLAY[n] || (v => hear(n, v)))(v); };
}
