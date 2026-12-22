// All sounds are made on the spot from noise and tones.
{
let ac, out, noise; const A = G.audio = { on:true };
A.start = () => {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new (self.AudioContext || self.webkitAudioContext)(); } catch { return; }
  out = ac.createGain(); out.gain.value = A.on ? .8 : 0; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); // sea and breeze
  s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .028; l.frequency.value = .11; lg.gain.value = .014; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(out); s.start(); l.start();
  const bird = () => { if (A.on && !document.hidden) { const b = 2400 + Math.random() * 1800, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) tone(b * (1 + Math.random() * .15), .07, .012, 'sine', i * .13, b * 1.25); } setTimeout(bird, 3500 + Math.random() * 9000); }; bird();
};
A.toggle = () => { A.on = !A.on; if (out) out.gain.value = A.on ? .8 : 0; return A.on; };
const tone = (f, len, v, type = 'sine', at = 0, to = f) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); };
const hiss = (f, q, len, v, at = 0, to = f, type = 'bandpass', rise = .004) => { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len); };
A.play = (n, v = 1) => { if (!ac || !A.on) return; ({
  whoosh:() => hiss(500, 1.2, .32, .22 * v, 0, 1900, 'bandpass', .2),
  wood:() => { tone(1500, .09, .4 * v, 'triangle', 0, 820); hiss(2600, .8, .07, .8 * v); tone(3900, .16, .05 * v); },
  iron:() => { hiss(1900, 1, .055, .9 * v); tone(900, .05, .35 * v, 'triangle', 0, 300); hiss(420, .8, .12, .35 * v, .012); },
  putt:() => { tone(1050, .045, .3 * v + .05, 'triangle', 0, 700); hiss(2200, 2, .02, .2); },
  sand:() => hiss(1200, .5, .3, .6 * v, 0, 500), bounce:() => { tone(120, .09, .3 * v, 'sine', 0, 60); hiss(500, .8, .06, .22 * v); },
  thud:() => { tone(85, .07, .22 * v, 'sine', 0, 50); hiss(1500, .5, .16, .3 * v, 0, 500); }, knock:() => { tone(900, .04, .3 * v, 'triangle', 0, 500); hiss(3000, 1, .03, .3 * v); },
  splash:() => { hiss(900, .5, .8, .7, 0, 350); hiss(2600, .6, .5, .3, .05); }, leaves:() => hiss(3600, .6, .28, .3), trunk:() => { tone(420, .1, .5, 'triangle', 0, 200); hiss(900, 2, .05, .5); }, pin:() => { tone(2100, .35, .2); tone(3170, .25, .1); },
  cup:() => { [0, .07, .12, .155].forEach((t, i) => { tone(620 - i * 40, .07, .4 / (i + 1), 'triangle', t, 420); hiss(1500, 2, .03, .3 / (i + 1), t); }); },
  clap:() => { for (let i = 0; i < 90 * v; i++) hiss(1100 + Math.random() * 1300, 1.2, .035, .05 + Math.random() * .1, .25 + Math.random() ** 1.4 * 2.6); }, tick:() => tone(900, .03, .06, 'square'),
}[n] || (() => {}))(); };
}
