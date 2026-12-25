// The page for linked devices. What goes between them is in link.js.
{
const tr = G.tr, play = G.play;
const S = G.scene, B = G.book, N = G.net, L = G.league, K = G.link;
const { $, esc, many, set } = G.words;
const { listed, say } = G.online;
const { calm, draw, keep, menu, turnTo, twice } = G.menu;
const { day, tellClub } = G.stats;

// ---- Your devices ---- see link.js
 play.devSay = ''; let devCode = null, devRec = '';   // devCode: the code on the screen, { code, end, n: how many devices there were }
const PICK = { names:a => Array.isArray(a) && a.length === 4 && a.every(n => typeof n === 'string' && n.length <= 14), kinds:a => Array.isArray(a) && a.length === 4 && a.every(k => /^(human|off|cpu[0-5])$/.test(k)), foes:a => Array.isArray(a) && a.length > 0 && a.length < 4 && a.every(i => G.RIVALS[i]), course:c => !!G.COURSES[c] && !G.COURSES[c].gone, ...Object.fromEntries(Object.entries({ solo:4, foeMode:2, level:2, mode:3, tee:G.TEES.length - 1, round:5, days:2, one:17, sky:S.SKIES.length - 1 }).map(([k, m]) => [k, v => Number.isInteger(v) && v >= 0 && v <= m])) };
const picked = (o, sky) => Object.fromEntries(Object.keys(PICK).filter(k => (sky || k !== 'sky') && o?.[k] != null && PICK[k](o[k])).map(k => [k, JSON.parse(JSON.stringify(o[k]))]));
const mix = o => { const l = o?.last, q = picked(l, 1); return { ...picked(o), ...(G.club.is(o?.club) ? { club:o.club } : {}), ...(l && ['solo', 'here', 'net'].includes(l.path) && Object.keys(q).length === Object.keys(PICK).length ? { last:{ ...q, path:l.path } } : {}) }; };   // the choices that follow the player: who, where and how. Not sound, picture, units or light
play.wish = null; const wished = () => { Object.assign(set, play.wish); play.wish = null; keep(); tellClub(); };   // choices from another device wait until the first page is up
K.prefs = { get:() => mix({ ...set, ...play.wish }), put:o => { play.wish = mix(o); if (play.phase === 'menu' && !play.R && play.page === 'home') calm(); } };
let moved = '';                     // the round on the screen has gone on somewhere else
K.took = ids => { if (play.R && !play.R.net && ids.has(play.R.id) && play.cardMode !== 'over') { moved = play.R.id; handOver(); } };
const handOver = () => {             // the other device has it now. Here the player goes back to the first page, where Resume takes it back
  if (!moved) return; if (play.R?.id !== moved) return moved = ''; if (!['intro', 'aim', 'rest', 'card', 'wait'].includes(play.phase)) return; const r = B.get(moved); moved = ''; menu();
  say(r?.open ? tr('This round continues on your other device. Press Resume round to take it back.') : r?.done ? tr('This round was finished on your other device.') : tr('This round was deleted on your other device.'));
};
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 6 ? tr('just now') : m < 60 ? m + tr(' minutes ago') : m < 1440 ? many(Math.round(m / 60), 'hour') + tr(' ago') : tr`on ${day(t)}`; };
const devPage = () => {
  const on = K.on(), q = K.info(); if (devCode && (!on || devCode.end < Date.now())) devCode = null; if (devCode && q.devices.length > devCode.n) { play.devSay = tr`${G.trAny(q.devices.at(-1).name)} is linked now.`; devCode = null; }
  $('devN').textContent = play.devSay || (!N.on ? tr('There is no connection to the server right now.') : !on ? tr('Link your devices, and your rounds, statistics and tours follow you. Stop after any shot on one, and go on from there on the other. No account is needed: the server keeps a copy for your devices only.') : G.trAny(K.note) || (q.devices.length > 1 ? tr('Your rounds, statistics and tours are the same on all of these.') : ''));
  $('devShow').hidden = !devCode; if (devCode && $('devC').textContent !== K.nice(devCode.code)) { $('devC').textContent = K.nice(devCode.code); const m = G.qr(location.href.split('#')[0] + '#' + devCode.code); $('devQ').innerHTML = m ? `<svg viewBox="-4 -4 ${m.length + 8} ${m.length + 8}" role="img" aria-label="${tr`QR code with the link`}"><path d="${m.map((r, y) => r.map((v, x) => v ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/></svg>` : ''; }
  $('devNew').hidden = !!devCode || !on && !!$('devI').value; $('devNew').textContent = on ? tr('Link another device') : tr('Link a device'); $('devNew').disabled = $('devUse').disabled = !N.on; $('devIn').hidden = on || !!devCode; $('devOn').hidden = !on; if (!on) { devRec = ''; return; }
  if (!$('devL').querySelector('.sure')) $('devL').innerHTML = q.devices.map(p => `<li><div><strong>${esc(G.trAny(p.name))}</strong><span>${p.id === q.you ? tr('This device') : tr`Used ${ago(p.at)}`}</span></div><button type="button" data-id="${+p.id}">${p.id === q.you ? tr('Unlink') : tr('Remove')}</button></li>`).join('');
  $('devR').textContent = devRec ? K.nice(devRec) : ''; $('devRN').textContent = devRec ? tr('Write this down and keep it safe. It links a new device at any time, and is only shown now.') : q.recover ? tr('You have a recovery code. If you make a new one, the old one stops working.') : tr('With a recovery code you can link a new device even if all the others are gone.'); $('devRec').hidden = !!devRec; $('devRB').hidden = q.devices.length < 2 && !q.recover && !devRec; if (!$('devRec').classList.contains('sure')) $('devRec').textContent = q.recover ? tr('Make a new recovery code') : tr('Get a recovery code'); if (!$('devDel').classList.contains('sure')) $('devDel').onblur();
};
const devDo = async (b, f) => { say(''); b.disabled = true; try { await f(); } catch (e) { say(e.message); } b.disabled = false; if (play.page === 'devices' && !play.R) draw(); };
K.changed = () => { if (play.phase === 'menu' && !play.R && ['devices', 'multi'].includes(play.page) && !document.querySelector('.sure')) draw(); };
$('bLink').onclick = () => { $('help').close(); play.devSay = devRec = ''; turnTo('devices'); };
$('devNew').onclick = () => devDo($('devNew'), async () => { play.devSay = ''; await K.begin(); const a = await K.code(); devCode = { code:a.code, end:Date.now() + a.mins * 6e4, n:a.devices.length }; });
$('devI').oninput = () => $('devNew').hidden = !!$('devI').value;
$('devUse').onclick = () => devDo($('devUse'), async () => { const c = N.clean($('devI').value); if (!K.is(c) && c.length !== 16) throw new Error(tr('That is not a whole code. It has nine letters and digits, or sixteen for a recovery code.')); await K.use(c); $('devI').value = ''; play.devSay = tr('This device is linked. Your rounds are on the first page and under Statistics.'); });
$('devL').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (!b.classList.contains('sure')) { const was = b.textContent; b.classList.add('sure'); b.textContent = tr`Really ${was.toLowerCase()}`; b.onblur = () => { b.classList.remove('sure'); b.textContent = was; }; return; } b.classList.remove('sure'); devDo(b, async () => { const self = +b.dataset.id === K.info().you, had = K.info().recover, others = K.info().devices.length > 1; await K.remove(+b.dataset.id); if (!self && set.club) { G.club.drop(set.club); set.club = G.club.make(); keep(); tellClub(); K.sync(); } play.devSay = self ? tr('This device is no longer linked. It keeps the rounds it has.') + (others ? tr(' Your places in online games and monthly tours stay on the others.') : '') + (had && others ? tr(' The recovery code has stopped working, so make a new one on another device.') : '') : tr('Removed. That device keeps the rounds it has, but gets no new ones, and it can no longer play in your online games and monthly tours.') + (had ? tr(' The old recovery code has stopped working too, so make a new one.') : '') + (K.lost.length ? tr` But someone had already changed the key to your place in ${listed(K.lost.map(q => q.kind === 'tour' ? L.nice(q.code) : N.nice(q.code)))}, so you may have to join again.` : '') + (K.info()?.renew || Object.keys(K.info()?.turn || {}).length ? tr(' The keys to your places are changed when the connection is back.') : ''); devRec = ''; }); };
$('devRec').onclick = () => devDo($('devRec'), async () => { play.devSay = ''; devRec = (await K.recover()).code; });
twice('devDel', tr('Delete everything from the server'), () => { $('devDel').classList.remove('sure'); devDo($('devDel'), async () => { await K.erase(); if (set.club) { G.club.drop(set.club); set.club = ''; keep(); tellClub(); } play.devSay = tr('Deleted from the server, and your devices are no longer linked. Each keeps the rounds it has.'); }); });
setInterval(() => { handOver(); if (devCode && play.phase === 'menu' && !play.R && play.page === 'devices') { K.sync(); draw(); } }, 3000);

G.devices = { devPage, wished };
}
