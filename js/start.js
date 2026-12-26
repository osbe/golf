// Starts the game and keeps it going: new versions, playing without a connection, and the loop that draws. Loaded last.
{
const tr = G.tr, play = G.play;
const S = G.scene, Go = G.golfer, body = document.body, B = G.book, N = G.net, L = G.league, K = G.link;
const { $, save, set, store } = G.words;
const { cam, film } = G.view;
const { begin, cover, hud0, loading, press, release, turn, update, view } = G.game;
const { invited, link } = G.online;
const { calm, draw, menu, playable } = G.menu;
const { tellClub } = G.stats;

// ---- New versions ---- An open game sees when the server has a newer one, and reloads where it does not disturb: on the first page of the menu, or on the way to the next hole.
const UP = 'golf-update', TRIED = 'golf-tried', tab = { get:k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set:(k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
let newer = 0, looked = 0, touched = 0; play.brought = tab.get(UP); tab.set(UP);   // brought: what the version before left for this one, { id } of a round here or { code, scores, log } of a game online
const findNet = async code => { if (!await N.find()) { if (play.page === 'multi') draw(); return; } looked = performance.now(); if (!came) { came = true; N.came(); } K.sync().finally(() => { L.sync(); tellClub(); }); if (play.phase !== 'menu') return; if (play.page === 'home' || play.page === 'multi') calm(); const c = code || link; if (!play.R && !N.code && !linked) invited(c); linked = true; };   // finds the server, at the start or when the connection is back
let came = false, linked = false;                 // the invitation has been seen to
const ask = async now => { if (document.visibilityState !== 'visible' || performance.now() - looked < (now ? 5e3 : 3e5)) return; looked = performance.now(); if (!N.on && N.off) await findNet(); newer = await N.newer(); if (newer === tab.get(TRIED)) newer = 0; };   // once for each version: if the reload did not bring it, another will not either
const reload = async left => { const v = await N.newer(); if (!v || v === tab.get(TRIED) || !left()) return false; if (!tab.set(TRIED, v)) return false; location.reload(); return true; };   // left: puts down what to go on with, and says if that went well
const resting = () => play.phase === 'menu' && !play.R && !N.code && play.page === 'home' && !document.querySelector('dialog[open]') && document.activeElement?.tagName !== 'INPUT' && performance.now() - touched > 3000;
const onward = async () => {         // to the next hole, by way of the new version if there is one
  if (!newer) return begin(); const r = play.R; newer = 0; body.className = 'intro'; play.phase = 'load'; play.P = null; hud0(); cover(r.holes[r.i]); $('hlP').textContent = tr('Getting the new version');
  const same = () => play.R === r && play.phase === 'load' && !play.moving, left = () => { if (!same()) return false; if (r.net) return N.up && N.code === r.net.code && tab.set(UP, { code:N.code, scores:r.players[0].scores, log:r.players[0].log || [] });
    save(); const o = store.get('islands-rounds')?.[r.id]?.open; return !!o && o.i === r.i && o.players[0].scores.length === r.players[0].scores.length && tab.set(UP, { id:r.id }); };   // only if the round really is on the disk
  if (!await reload(left) && same()) begin();
};
for (const n of ['pointerdown', 'pointermove', 'keydown']) addEventListener(n, () => touched = performance.now(), { passive:true, capture:true });
setInterval(() => { if (play.R && play.phase !== 'menu' && document.visibilityState === 'visible') N.playing(play.R); }, 60000);
document.addEventListener('visibilitychange', () => ask(true)); addEventListener('online', () => { looked = -1e4; ask(true); }); setInterval(() => { ask(N.off && play.phase === 'menu' && play.page === 'multi'); if (newer && resting()) { newer = 0; reload(resting); } }, 2000);

// ---- Without a connection ---- sw.js saves the game on the device once it has started, so that it does not slow the start down
const keepFiles = async () => {
  const w = navigator.serviceWorker; if (!w || !N.v || window.claude || !/^http/.test(location.protocol)) return; const own = () => w.controller?.scriptURL.endsWith('sw.js?v=' + N.v), show = () => $('offline').hidden = !own(); w.addEventListener('controllerchange', show); show();
  try { await w.register('sw.js?v=' + N.v); if (matchMedia('(display-mode:standalone)').matches || navigator.standalone) await navigator.storage?.persist?.(); } catch (e) { console.warn('Not saved for playing without a connection:', e.message); }   // persist: an installed game and its rounds should not be cleared away
};

// ---- Start ----
let last = 0; const pace = G.pace(set.qual), sharp = () => { S.scale = pace.scale; S.quality = pace.quality; S.resize(); };   // how sharp the picture can be here, see pace.js
const covered = () => { const s = $('splash'); return s && !s.classList.contains('gone'); };   // nothing to draw while the splash screen hides it
const loop = now => {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .05);
  if (play.phase === 'load' || G.debug.manual || covered() || play.moving) return; if (play.phase === 'menu') play.t += dt; else update(dt); if (play.phase === 'load' || !play.hole) return; film(dt); S.render(dt, play.wind);
  if (play.phase !== 'intro' && pace.frame(raw)) sharp();
};
const splash = window.splash || { to() {}, done() {}, end() {} };
// Work in short turns, so the splash screen can move in between. A timer would crawl in a tab that is out of sight.
const turns = new MessageChannel(), rest = () => new Promise(f => { turns.port1.onmessage = f; turns.port2.postMessage(0); });
const inTurns = async (work, from, to) => { for (;;) { const t0 = performance.now(); do { const r = work.next(); if (r.done) return splash.to(to); if (r.value) splash.to(from + (to - from) * r.value); } while (performance.now() - t0 < 10); await rest(); } };
const start = async () => {
  try {
    S.quality = set.qual; S.init(view); await rest(); await inTurns(Go.growing(), .25, .32); S.resize(); await G.need(set.course); await inTurns(loading(G.COURSES[set.course].menu), .32, .97);
  } catch (e) { $('menu').inert = false; $('fail').hidden = false; splash.end(); $('fail').textContent = e?.course ? tr('The course could not be loaded. Check the connection and reload.') : tr('This game needs WebGL graphics, which this browser did not provide.'); console.error(e); return; }
  if (!set.sound) G.audio.toggle(); addEventListener('resize', S.resize); menu(); film(0); S.render(0, play.wind); await rest(); splash.done(); $('menu').inert = false; requestAnimationFrame(loop); B.connect(); const b = play.brought, there = b?.id && B.open().find(r => r.id === b.id && playable(r)); if (there) { play.brought = null; splash.end(); play.R = JSON.parse(JSON.stringify(there.open)); begin(); }   // on with the round after an update, from the tee
  keepFiles(); await findNet(b?.code);
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ playing:play.phase !== 'menu' })); const back = d => { if (d?.playing && B.open().some(playable)) { splash.end(); $('resume').click(); } }; hot?.ready ? hot.ready(back) : back(hot?.data);
};
G.debug = { tick:(dt, n = 1) => { while (n--) { update(dt); if (play.phase === 'load') return; film(dt); } S.render(dt, play.wind); }, press, release, get:() => ({ phase:play.phase, P:play.P, R:play.R, st:play.st, club:play.club, dir:play.dir, hole:play.hole, t:play.t, surf:play.surf }), look:(p, l) => { cam.p.set(...p); cam.l.set(...l); }, put:(x, z, n = 1) => { play.P.ball = { x, z }; play.P.strokes = n; turn(); }, draw:() => S.render(0, play.wind) };
if (window.THREE) { splash.to(.25); $('menu').inert = true; setTimeout(start, 30); } else { splash.end(); $('fail').hidden = false; $('fail').textContent = tr('The 3D library could not be loaded. Check the connection and reload.'); }

G.start = { ask, onward, pace, rest, sharp, splash };
}
