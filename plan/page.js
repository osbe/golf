// Plan your round: a safe and a bold way to the green on every hole of a course, worked out by the player's twin, see twin.js. It is made at home and kept, so it can be read on the course without a connection.
// The clubs and plans are saved in this browser, and on a server if the device is linked. They lie among the rounds of Film your round, see film/share.js, so that one link is enough for both pages.
{
const T = G.twin, S = G.share, KEY = 'film-rounds', $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), m = v => `${Math.round(v)} m`, read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
G.file = f => document.querySelector(`link[rel=later][href^="../js/${f}.js"]`)?.href || `../js/${f}.js`;   // the courses are fetched when they are needed. As in js/util.js
const FROM = [['N', 'North'], ['NE', 'North-east'], ['E', 'East'], ['SE', 'South-east'], ['S', 'South'], ['SW', 'South-west'], ['W', 'West'], ['NW', 'North-west']], SHORT = { 'Pitching wedge':'PW', 'Gap wedge':'GW', 'Sand wedge':'SW', 'Lob wedge':'LW', Driver:'D', Hybrid:'H' }, small = c => SHORT[c] || c.replace(/ wood$/, 'w').replace(/ iron$/, 'i');
// d: clubs and plans, as twin.js says. n: the hole that is shown, or -1 for all. h: that hole, built as in the game. kind: the way that is drawn on top. stop: ends the sums that are going on
let d = null, course = '', n = -1, h = null, kind = 'safe', stop = null, turn = 0, wait = 0, page = '';
const plan = () => d.plans[course], list = () => G.LIST.find(c => c.name === course).holes, say = (t, bad) => { $('plS').textContent = t; $('plS').className = bad ? 'bad' : ''; };
const D = S.device({ name:G.links.device(), load:() => read(KEY), keep:o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { throw new Error('This browser has no room for it, or does not let the page save'); } }, news:ids => { if (ids.some(id => T.ID.test(id))) came(); told(); links(); } }), told = () => $('saved').textContent = D.on() ? D.note : '', links = G.links(D, { what:'clubs and plans', note:told });
addEventListener('storage', e => { if (e.key === KEY) D.again(); });   // changed in another tab of this browser
if (!D.me.clubs) { D.me.clubs = 1; D.me.since = 0; D.save(); D.sync(); }   // all is fetched once more, as an older page for films may have passed by the clubs
const load = () => d = T.clean(T.whole(Object.fromEntries(Object.entries(D.me.items).filter(([id, q]) => T.ID.test(id) && q.d).map(([id, q]) => [id, q.d])))), save = () => { clearTimeout(wait); try { for (const [id, v] of Object.entries(T.parts(d))) if (JSON.stringify(D.me.items[id]?.d) !== JSON.stringify(v)) D.put(id, v); D.sync(); return true; } catch (e) { say('Not saved: ' + e.message, true); return false; } };
const came = () => { if (stop || !d || $('plClubs').contains(document.activeElement) || found) return; clearTimeout(wait); load(); if (!plan() && n >= 0) n = -1; form(); clubs(); show(); };   // from another device
const turnTo = p => { page = p; for (const [id, t] of [['plan', 'tPlan'], ['bag', 'tBag'], ['link', 'tLink']]) { $(id).hidden = id !== p; $(t).setAttribute('aria-pressed', id === p); } if (p === 'plan') show(); };
$('tPlan').onclick = () => turnTo('plan'); $('tBag').onclick = () => turnTo('bag'); $('tLink').onclick = () => turnTo('link');
const form = () => { const p = plan(), [v, a] = p?.wind || d.wind; $('plCourse').value = course; $('plTee').value = p?.tee || d.tee; $('plWind').value = v; $('plFrom').value = Math.round(a / 45) % 8 * 45; $('plNew').open = !p; };

// ---- The clubs ----
const COLS = [['carry', 'Carry'], ['miss', 'Usual miss'], ['wide', 'Spread, sides'], ['long', 'Spread, length']];
const clubs = () => { $('plClubs').innerHTML = `<table><thead><tr><th>Club</th>${COLS.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${T.CLUBS.map(c => { const b = d.bag.find(b => b.club === c), u = b && T.usual(b); return `<tr><th>${c}</th>${COLS.map(([k, t]) => `<td><input inputmode="text" data-c="${c}" data-k="${k}" value="${b?.[k] ?? ''}" placeholder="${u && u[k] ? Math.round(u[k]) : ''}" aria-label="${c}, ${t.toLowerCase()} in metres"></td>`).join('')}</tr>`; }).join('')}</tbody></table>`; };
$('plClubs').onchange = e => {
  const num = (c, k) => { const t = $('plClubs').querySelector(`[data-c="${c}"][data-k="${k}"]`).value.trim().replace(',', '.').replace('−', '-'); return t === '' ? null : Number(t); }, bag = T.CLUBS.map(c => ({ club:c, ...Object.fromEntries(COLS.map(([k]) => [k, num(c, k)])) })), now = T.clean({ ...d, bag, changed:Date.now() }), { c, k } = e.target.dataset;
  const got = now.bag.find(b => b.club === c), v = num(c, k); e.target.setCustomValidity(v != null && (k === 'carry' ? !got : got && got[k] == null) ? 'Not a distance in metres' : ''); if (!e.target.reportValidity()) return; d = now; for (const i of $('plClubs').querySelectorAll(`[data-c="${c}"]`)) { const u = got && T.usual(got)[i.dataset.k]; i.placeholder = u ? Math.round(u) : ''; } wait = setTimeout(save, 300);
};

// ---- From a file ---- see clubs.js. What was read is shown first, and only used when the player says so
let found = null; const big = v => v == null ? '' : Math.round(v * 10) / 10, seen = (t, bad) => { $('inS').textContent = t; $('inS').className = bad ? 'bad' : ''; }, offer = () => {
  const l = found?.bag($('inUnit').value) || []; $('inNew').hidden = !found; if (!found) return; $('inL').innerHTML = `<table><thead><tr><th>Club</th><th>Shots</th><th>Carry now</th>${COLS.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${l.map(c => `<tr><th>${c.club}</th><td>${c.shots || ''}</td><td>${big(d.bag.find(b => b.club === c.club)?.carry)}</td>${COLS.map(([k]) => `<td>${big(c[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  seen([!found.unit ? 'The file does not say if it is in metres or yards. Check that the carry looks right.' : '', found.few ? 'Empty: too few shots to tell, so the spread of a middling golfer is used.' : '', found.left.length ? `Left out: ${found.left.join(', ')}.` : ''].filter(Boolean).join(' ')); $('inUse').disabled = !l.length;
};
const take = t => { try { found = G.clubs.read(t); $('inUnit').value = found.unit || 'm'; offer(); } catch (e) { found = null; $('inNew').hidden = true; seen(e.message, true); } };
$('inFile').onchange = async e => { const [f] = e.target.files; e.target.value = ''; if (!f) return; if (f.size > 2e7) return seen('That file is too large', true); take(G.clubs.text(new Uint8Array(await f.arrayBuffer()))); }; $('inText').oninput = () => { if ($('inText').value.trim()) take($('inText').value); }; $('inUnit').onchange = offer;
$('inNot').onclick = () => { found = null; $('inText').value = ''; offer(); seen(''); };
$('inUse').onclick = () => { const l = found.bag($('inUnit').value), names = l.map(c => c.club); d = T.clean({ ...d, bag:[...d.bag.filter(c => !names.includes(c.club)), ...l].sort((a, b) => T.CLUBS.indexOf(a.club) - T.CLUBS.indexOf(b.club)), changed:Date.now() }); found = null; $('inText').value = ''; offer(); clubs(); if (save()) seen(`${names.length} club${names.length > 1 ? 's are' : ' is'} saved. Make your plans again to use ${names.length > 1 ? 'them' : 'it'}.`); };
$('outFile').onclick = () => { if (!d.bag.length) return seen('There are no clubs to save yet', true); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([G.clubs.write(d.bag)], { type:'text/csv' })); a.download = 'golf-clubs.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };


// ---- Making it ----
const LEAST = 3; $('plForm').onsubmit = e => {
  e.preventDefault(); if (stop) return; if (d.bag.length < LEAST) { turnTo('bag'); return seen('Write how far you hit your clubs first, at least three of them.', true); }
  const c = $('plCourse').value, tee = $('plTee').value, wind = [+$('plWind').value || 0, +$('plFrom').value], i = G.LIST.findIndex(e => e.name === c) + 1, all = G.LIST[i - 1].holes.map(() => null), t0 = Date.now(); let k = 0; course = c; n = -1; d.tee = tee; d.wind = wind; const was = plan(); d.plans[c] = { at:Date.now(), tee, wind, holes:all };
  const end = () => { stop = null; $('plGo').hidden = false; $('plStop').hidden = $('plRoll').hidden = true; for (const e of $('plForm').querySelectorAll('select,input')) e.disabled = false; $('bag').inert = false; }, back = () => { if (was) d.plans[c] = was; else delete d.plans[c]; end(); show(); };
  const at = k => $('plRoll').style.setProperty('--at', k / all.length), halt = T.ask({ course:i, tee, bag:d.bag, wind }, all.map((_, i) => i).sort((a, b) => G.LIST[i - 1].holes[b].par - G.LIST[i - 1].holes[a].par), (j, hole) => {   // the long holes first, as they take longest
    all[j] = hole; k++; at(k); const left = (Date.now() - t0) / k * (all.length - k) / 1000; say(`${k} of ${all.length} holes are ready${k > 3 && left > 5 ? `, about ${left < 90 ? Math.ceil(left / 10) * 10 + ' seconds' : Math.round(left / 60) + ' minutes'} left` : ''}. Keep this page open.`); if (k === all.length) { d = T.clean(d); end(); $('plNew').open = false; say(''); save(); } show();
  }, e => { back(); say(e.message, true); });
  stop = () => { halt(); back(); say(''); }; $('plGo').hidden = true; $('plStop').hidden = $('plRoll').hidden = false; at(0); scrollTo(0, 0); for (const e of $('plForm').querySelectorAll('select,input')) e.disabled = true; $('bag').inert = true; say('Your twin is playing the course. Keep this page open.'); show();
};
$('plStop').onclick = () => stop?.(); $('plCourse').onchange = () => { const open = $('plNew').open; course = $('plCourse').value; n = -1; h = null; form(); $('plNew').open = open; say(''); show(); };

// ---- Reading it ----
const blows = ([v, a]) => v ? `wind ${v} m/s from the ${FROM[Math.round(a / 45) % 8][1].toLowerCase()}` : 'no wind', level = o => o.rest.filter(e => e.club !== o.ways[0].shots[0].club && e.club !== o.ways[1]?.shots[0].club && e.avg <= o.rest[0].avg + T.LEVEL);
const show = () => {
  const p = plan(), all = n < 0 || !p; $('plan').classList.toggle('all', all); $('plAll').hidden = !all; $('plView').hidden = all; $('plHole').hidden = all; if (!p) { $('plHoles').innerHTML = ''; $('plAll').innerHTML = `<h2>${esc(course)}</h2><p>There is no plan for this course yet. Your twin plays it thousands of times with your clubs, your distances and your misses, and finds a safe and a bold way to the green on each hole.</p>`; return; }
  $('plHoles').innerHTML = `<button type="button" data-i="-1" aria-pressed="${n < 0}">All</button>` + p.holes.map((o, i) => `<button type="button" data-i="${i}" aria-pressed="${i === n}" aria-label="Hole ${i + 1}"${o ? '' : ' disabled'}>${i + 1}<small>${o ? small(o.ways[0].shots[0].club) : '…'}</small></button>`).join('');
  if (!stop && $('plS').className !== 'bad') say(d.changed > p.at ? 'Your clubs have changed since this plan was made. Make it again.' : ''); if (all) table(p); else one(p);
};
const table = p => {
  const l = list(), t = G.TEES.findIndex(e => e[0] === p.tee), ok = p.holes.every(Boolean), way = w => w ? w.shots.map(s => `${small(s.club)} ${Math.round(s.carry)}`).join(', ') : '';
  $('plAll').innerHTML = `<h2>${esc(course)}</h2><p>${G.TEES[t][1]} tee, ${blows(p.wind)}.${ok ? ` Your twin takes ${Math.round(p.holes.reduce((s, o) => s + o.ways[0].avg, 0))} strokes on average, with par ${l.reduce((s, e) => s + e.par, 0)}.` : ''}</p><table><thead><tr><th>Hole</th><th>Par</th><th>Safe way, clubs and metres</th><th>Bold way</th></tr></thead><tbody>${p.holes.map((o, i) => `<tr data-i="${i}"><th>${i + 1}</th><td>${l[i].par}<br><small>${l[i].far[t]} m</small></td><td>${o ? `${way(o.ways[0])}${level(o).length ? `<br><small>Or ${level(o).map(e => small(e.club)).join(', ')} first</small>` : ''}` : '…'}</td><td>${o ? way(o.ways[1]) : ''}</td></tr>`).join('')}</tbody></table>${ok ? '<p><button type="button" id="plPrint">Print it</button></p>' : ''}`;
};
const one = async p => {
  const o = p.holes[n], l = list()[n], t = G.TEES.findIndex(e => e[0] === p.tee); if (!o) { n = -1; return show(); } if (!o.ways.some(w => w.kind === kind)) kind = o.ways[0].kind; $('plT').textContent = `Hole ${n + 1}, par ${l.par}, ${l.far[t]} m`;
  $('plWays').innerHTML = o.ways.map(w => `<button type="button" data-k="${w.kind}" aria-pressed="${w.kind === kind}"><strong><i class="${w.kind}"></i>${w.kind === 'safe' ? 'Safe' : 'Bold'}</strong><ol>${w.shots.map(s => `<li>${s.club}, ${m(s.carry)}${s.lie === 'green' ? ', to the green' : `. Leaves ${m(s.left)} from the ${G.SURF[s.lie].label.toLowerCase()}`}${s.fair ? ` (${s.fair}% ${s.lie === 'green' ? 'on it' : 'on the fairway'})` : ''}${aim(s.club)}</li>`).join('')}</ol><small>${w.avg.toFixed(1)} strokes on average. Par or better ${w.par}%, birdie or better ${w.bird}%, double or worse ${w.dbl}%${w.wet ? `, in the water ${w.wet}%` : ''}${w.ob ? `, out of bounds ${w.ob}%` : ''}.${w.kind === 'bold' ? ' ' + worth(o.ways[0], w) : ''}</small></button>`).join('');
  const q = level(o); $('plLevel').textContent = q.length ? `As good from the tee: ${q.map(e => `${e.club} (${e.avg.toFixed(1)}${e.pen ? `, penalty ${e.pen}%` : ''})`).join(', ')}. Take the one you trust.` : '';
  const my = ++turn, c = G.LIST.findIndex(e => e.name === course) + 1, id = [course, n, p.tee].join(); if (h?.id !== id) { h = null; tell(p); paint(); try { await G.need(c); } catch { return say('The course could not be loaded', true); } await new Promise(f => setTimeout(f, 20)); if (my !== turn) return; h = T.middle(G.COURSES[c].make(n, 3, t)); h.id = id; } tell(p); paint();
};
const tell = p => { const t = blows(p.wind), f = h && T.feel(h, p.wind); $('plBlow').textContent = `${t[0].toUpperCase()}${t.slice(1)}${f ? `: ${f}` : ''}.`; C.setAttribute('aria-label', `Map of the hole with the shots of the plan, ${t}${f ? `, ${f}` : ''}`); };
const worth = (a, b) => b.avg > a.avg + T.LEVEL ? `The risk costs more than it gives, ${(b.avg - a.avg).toFixed(1)} strokes.` : b.bird >= a.bird + 3 ? 'More birdies, for about as many strokes.' : 'About as many strokes as the safe way.';   // is the risk worth it?
const aim = c => { const v = d.bag.find(b => b.club === c)?.miss; return v && Math.abs(v) >= 3 ? `. Aim ${m(Math.abs(v))} to the ${v > 0 ? 'left' : 'right'} of that spot, as you usually miss to the ${v > 0 ? 'right' : 'left'}` : ''; };
$('plHoles').onclick = e => { const b = e.target.closest('button'); if (b) { n = +b.dataset.i; show(); } }; $('plAll').onclick = e => { if (e.target.id === 'plPrint') return print(); const r = e.target.closest('tr[data-i]'); if (r && plan()?.holes[+r.dataset.i]) { n = +r.dataset.i; show(); } }; $('plWays').onclick = e => { const b = e.target.closest('button'); if (b) { kind = b.dataset.k; show(); } };

// The wind in the corner of the map: the arrow points the way it blows over the hole as it is drawn
const breeze = w => {
  const t = w[0] ? `${w[0]} m/s` : 'No wind', b = T.blow(h, w); X.font = "600 19px 'Barlow Condensed',sans-serif"; X.textBaseline = 'middle'; X.textAlign = 'left'; const at = w[0] ? 50 : 12; X.fillStyle = '#0d3a29'; X.fillRect(10, 10, at + X.measureText(t).width + 12, w[0] ? 46 : 32); X.fillStyle = '#fff'; X.fillText(t, 10 + at, w[0] ? 34 : 27); if (!w[0]) return;
  X.save(); X.translate(34, 33); X.rotate(Math.atan2(b.x, -b.z)); X.strokeStyle = X.fillStyle = '#ffd23e'; X.lineWidth = 4; X.lineCap = 'butt'; X.beginPath(); X.moveTo(0, 16); X.lineTo(0, -4); X.stroke(); X.beginPath(); X.moveTo(0, -17); X.lineTo(9, -2); X.lineTo(-9, -2); X.fill(); X.restore();
};
document.fonts?.load("600 17px 'Barlow Condensed'").then(() => paint()).catch(() => {});   // the letters on the map may come after the first drawing

// ---- The map ---- the whole hole, with the shots of both ways. The ovals hold two balls of three
const C = $('plView'), X = C.getContext('2d'), paint = () => {
  const r = devicePixelRatio || 1, w = C.clientWidth, H = C.clientHeight; if (!w) return; C.width = Math.round(w * r); C.height = Math.round(H * r); X.setTransform(r, 0, 0, r, 0, 0); X.fillStyle = '#4c7a3a'; X.fillRect(0, 0, w, H); const o = plan()?.holes[n]; if (!h || !o) return;
  const loc = p => h.loc(...p), l = [...h.line(), ...o.ways.flatMap(w => w.shots.map(s => loc(s.to)))], [x0, x1] = [Math.min(...l.map(p => p[0])) - 40, Math.max(...l.map(p => p[0])) + 40], [z0, z1] = [Math.min(...l.map(p => p[1])) - 30, Math.max(...l.map(p => p[1])) + 20], s = Math.min(w / (x1 - x0), H / (z1 - z0)), at = (x, z) => [(x - (x0 + x1) / 2) * s + w / 2, (z - (z0 + z1) / 2) * s + H / 2]; G.ground(X, h, at, s, w, H); G.flag(X, at(h.pin.x, h.pin.z));
  for (const q of [...o.ways].sort((a, b) => (a.kind === kind) - (b.kind === kind))) {
    const on = q.kind === kind, col = q.kind === 'safe' ? '#ffffff' : '#ffd23e'; X.globalAlpha = on ? 1 : .45; X.beginPath(); X.moveTo(...at(0, 0)); for (const e of q.shots) X.lineTo(...at(...loc(e.to))); X.strokeStyle = col; X.lineWidth = on ? 3 : 2; X.stroke(); q.shots.forEach((e, k) => {
      const [x, y] = e.to, [ux, uy, vx, vy] = e.oval, b = loc(e.to); X.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2, c = Math.cos(t), f = Math.sin(t); X[i ? 'lineTo' : 'moveTo'](...at(...loc([x + ux * c + vx * f, y + uy * c + vy * f]))); } X.fillStyle = col + '55'; X.fill(); X.strokeStyle = col; X.lineWidth = on ? 2.5 : 1.5; X.stroke();
      if (!on) return; const [cx, cy] = at(...b); X.beginPath(); X.arc(cx, cy, 11, 0, 7); X.fillStyle = col; X.fill(); X.strokeStyle = '#14201a'; X.lineWidth = 1.5; X.stroke(); X.fillStyle = '#14201a'; X.font = "600 15px 'Barlow Condensed',sans-serif"; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(k + 1, cx, cy + 1);
      const t = `${small(e.club)} ${m(e.carry)}`; X.font = "600 17px 'Barlow Condensed',sans-serif"; const long = X.measureText(t).width + 14, lx = Math.min(cx + 16, w - long - 4); X.fillStyle = '#0d3a29'; X.fillRect(lx, cy - 13, long, 26); X.fillStyle = '#fff'; X.textAlign = 'left'; X.fillText(t, lx + 7, cy + 1); });
  } X.globalAlpha = 1; { const [x, y] = at(0, 0); X.beginPath(); X.arc(x, y, 6, 0, 7); X.fillStyle = h.teeCol; X.fill(); X.strokeStyle = '#14201a'; X.lineWidth = 1.5; X.stroke(); } breeze(plan().wind);
}; new ResizeObserver(() => { if (!C.hidden) paint(); }).observe(C);

// ---- Start ----
$('plCourse').innerHTML = G.LIST.map(c => `<option>${esc(c.name)}</option>`).join(''); $('plTee').innerHTML = G.TEES.map(t => `<option value="${t[0]}">${t[1]}</option>`).join(''); $('plFrom').innerHTML = FROM.map(([, t], i) => `<option value="${i * 45}">${t}</option>`).join('');
load(); course = Object.keys(d.plans).sort((a, b) => d.plans[b].at - d.plans[a].at)[0] || G.LIST[0].name; form(); clubs(); told(); turnTo(d.bag.length < LEAST ? 'bag' : 'plan');
// Opens without a connection the next time, see film/page/sw.js
{ const v = document.querySelector('meta[name=mark]')?.content; if (v && navigator.serviceWorker) navigator.serviceWorker.register('sw.js?v=' + v).catch(() => {}); navigator.storage?.persist?.().catch(() => {}); }
}
