// All sounds are made on the spot from noise and tones.
{
let ac, out, noise, amb, sc = { site:false, wind:2, mood:{ t:.4, mist:0, dull:0 } }; const A = G.audio = { on:true };
A.start = () => {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (self.AudioContext || self.webkitAudioContext)(); } catch { return; }
  out = ac.createGain(); out.gain.value = A.on ? .8 : 0; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  amb = {}; for (const [k, type, f, q] of [['sea', 'lowpass', 460, .5], ['wash', 'bandpass', 1500, .4], ['wind', 'bandpass', 330, .6], ['leaf', 'bandpass', 3400, .5], ['bug', 'bandpass', 7200, 9]]) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = .9 + Math.random() * .2; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(0, Math.random()); amb[k] = { g:g.gain, f:b.frequency };
  }
  setInterval(breathe, 250); setTimeout(call, 1500);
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
    const pool = sc.shore && Math.random() < .4 ? ['gull'] : m.t > .8 ? ['thrush', 'thrush', 'tit'] : m.mist > .4 ? ['cuckoo', 'thrush', 'finch', 'tit'] : m.dull ? ['crow', 'tit', 'crow'] : ['finch', 'tit', 'thrush', 'crow', 'cuckoo', 'finch'];
    CALLS[pool[Math.random() * pool.length | 0]](R(.25, 1) ** 1.5);
  }
  setTimeout(call, R(2200, 8000) * (m.dull ? 1.8 : m.mist > .4 ? .7 : 1));
};
A.toggle = () => { A.on = !A.on; if (out) out.gain.value = A.on ? .8 : 0; return A.on; };
const tone = (f, len, v, type = 'sine', at = 0, to = f) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); };
const hiss = (f, q, len, v, at = 0, to = f, type = 'bandpass', rise = .004) => { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len); };
// Many voices on one vowel, each at its own pitch, gliding from up to down times that pitch.
const crowd = (vowel, v, at, len, up, down) => { if (!ac) return; const t = ac.currentTime + at, mix = ac.createGain(); mix.gain.value = (vowel === 'o' ? 1.1 : .75) * v;
  for (const [f, q, g] of vowel === 'a' ? [[760, 5, 1], [1200, 7, .6], [2600, 8, .18]] : [[430, 5, 1], [780, 7, .5], [2400, 9, .06]]) { const b = ac.createBiquadFilter(), k = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.value = g; mix.connect(b).connect(k).connect(out); }
  for (let i = 0; i < 8 + 10 * v; i++) { const o = ac.createOscillator(), g = ac.createGain(), f = i % 3 ? R(105, 175) : R(200, 290), s = t + Math.random() * .22, l = len * R(.7, 1.1); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, s); o.frequency.linearRampToValueAtTime(f * up, s + l * .25); o.frequency.linearRampToValueAtTime(f * down, s + l); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(R(.03, .07), s + .12); g.gain.setTargetAtTime(0, s + l * .5, l * .2); o.connect(g).connect(mix); o.start(s); o.stop(s + l * 1.6); }
  setTimeout(() => mix.disconnect(), (at + len * 2 + .6) * 1000); };
A.play = (n, v = 1) => { if (!ac || !A.on) return; ({
  whoosh:() => hiss(500, 1.2, .32, .22 * v, 0, 1900, 'bandpass', .2),
  wood:() => { tone(1500, .09, .4 * v, 'triangle', 0, 820); hiss(2600, .8, .07, .8 * v); tone(3900, .16, .05 * v); },
  iron:() => { hiss(1900, 1, .055, .9 * v); tone(900, .05, .35 * v, 'triangle', 0, 300); hiss(420, .8, .12, .35 * v, .012); },
  putt:() => { tone(1050, .045, .3 * v + .05, 'triangle', 0, 700); hiss(2200, 2, .02, .2); },
  sand:() => hiss(1200, .5, .3, .6 * v, 0, 500), bounce:() => { tone(120, .09, .3 * v, 'sine', 0, 60); hiss(500, .8, .06, .22 * v); },
  thud:() => { tone(85, .07, .22 * v, 'sine', 0, 50); hiss(1500, .5, .16, .3 * v, 0, 500); }, knock:() => { tone(900, .04, .3 * v, 'triangle', 0, 500); hiss(3000, 1, .03, .3 * v); },
  splash:() => { hiss(900, .5, .8, .7, 0, 350); hiss(2600, .6, .5, .3, .05); }, leaves:() => hiss(3600, .6, .28, .3), trunk:() => { tone(420, .1, .5, 'triangle', 0, 200); hiss(900, 2, .05, .5); }, pin:() => { tone(2100, .35, .2); tone(3170, .25, .1); },
  cup:() => { [0, .07, .12, .155].forEach((t, i) => { tone(620 - i * 40, .07, .4 / (i + 1), 'triangle', t, 420); hiss(1500, 2, .03, .3 / (i + 1), t); }); },
  clap:() => { for (let i = 0; i < 90 * v; i++) hiss(1100 + Math.random() * 1300, 1.2, .035, .05 + Math.random() * .1, .25 + Math.random() ** 1.4 * 2.6); }, claps:() => { const l = 1.2 + 2 * v; for (let i = 0; i < 40 + 190 * v; i++) hiss(900 + Math.random() * 1700, 1.1, .03 + Math.random() * .02, (.055 + Math.random() * .14) * (.5 + v), .12 + Math.random() ** 1.5 * l); hiss(1500, .5, l, .05 * v, .15, 1200, 'bandpass', .3); },
  cheer:() => { A.play('claps', v); crowd('a', v, .12, 1.5 + v, 1.16, .95); hiss(1300, .7, 1.6 + v, .22 * v, .1, 900, 'bandpass', .35); for (let i = 0; i < 4 * v; i++) { const at = .5 + Math.random() * 1.4; tone(R(900, 1300), .22, .025 * v, 'triangle', at, R(1500, 2100)); } },
  oh:() => crowd('o', v, .1, 1.25, 1.06, .74), tick:() => tone(900, .03, .06, 'square'),
}[n] || (() => {}))(); };
}
