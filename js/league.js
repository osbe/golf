// Monthly tours with friends: everyone plays the same courses when it suits them, and only the results are shared. Knows nothing about the screen.
// The server has the last word (see server/tours.js). The latest it said is kept here, so a round can also be played without a connection and sent later.
// A round in a monthly tour is an ordinary tournament in the round book with league: { code, month, k: the course's place in the list }.
{
const KEY = 'golf-tours', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
const B = G.book, L = G.league = { changed() {} }, sum = a => ({ n:a.length, t:a.reduce((x, s) => x + s, 0) });
const edit = (code, f) => { const all = read(); if (all[code]) { f(all[code]); write(all); } }, heard = (code, s) => edit(code, q => q.state = s);
L.is = c => /^T[A-Z0-9]{8}$/.test(c); L.nice = c => `T-${c.slice(1, 5)}-${c.slice(5)}`;
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone:'Europe/Stockholm', year:'numeric', month:'2-digit' });
L.now = () => { const p = Object.fromEntries(fmt.formatToParts(new Date()).map(q => [q.type, q.value])); return p.year + '-' + p.month; };   // the month changes at midnight in Sweden, as on the server
L.month = m => new Date(m + '-15').toLocaleDateString(G.locale, { month:'long' }); L.title = m => G.tr`${L.month(m)} tour`;
L.id = (code, month, k) => `m${code}-${month}-${k}`;

// ---- What this browser has played ----
// Every stroke is noted here as well as in the round book, so that a round deleted there goes on where it was. now: the hole being played, as in server/tours.js
const far = q => q.scores.length * 1000 + (q.now ? q.now.n * 2 + (q.now.air ? 1 : 0) : 0), short = s => s.map(v => Math.min(30, v));
L.note = (r, now) => { const { code, month, k } = r.league; edit(code, q => { q.own ||= {}; for (const id in q.own) if (q.own[id].month < month && q.own[id].at < Date.now() - 6e8) delete q.own[id]; q.own[month + '/' + k] = { month, k, at:Date.now(), scores:r.players[0].scores.slice(0, r.i), cpu:cpus(r, r.i), now }; }); if (G.net.on) L.sync(); };
const cpus = (r, n) => Array.from({ length:G.RIVALS.length }, (_, i) => (r.field.find(f => f.rival === i)?.scores || []).slice(0, n));
const mine = code => { const by = {}; for (const m of [...Object.values(read()[code]?.own || {}).map(m => ({ ...m, code })), ...booked(code)]) { const id = m.month + '/' + m.k; if (!by[id] || far(m) > far(by[id])) by[id] = m; } return Object.values(by); };
const booked = code => [...B.done(), ...B.open()].map(r => ({ r:r.open || r, n:r.open ? r.open.i : r.n })).filter(q => q.r.league?.code === code).map(({ r, n }) => ({ ...r.league, scores:r.players[0].scores.slice(0, n), cpu:cpus(r, n), now:n < r.n && !r.fresh && r.players[0].strokes ? { i:n, n:r.players[0].strokes, ball:[r.players[0].ball.x, r.players[0].ball.z], air:null } : null }));
const known = (s, q) => { const n = s.months[q.month]?.res[s.you]?.[q.k]?.n || 0, now = q.month === s.month && s.now?.[q.k]; return far({ scores:{ length:n }, now:now && now.i === n ? now : null }); }, more = (s, q) => q.month === s.month ? far(q) > known(s, q) : q.scores.length * 1000 > known(s, q);
L.has = code => !!read()[code];
L.find = code => {                   // how the tour stands, with the holes that are not sent yet
  const q = read()[code]; if (!q?.state) return null; const s = q.state;
  for (const m of mine(code)) { const mo = s.months[m.month]; if (!mo || !more(s, m) || q.skip?.[m.month + m.k]) continue; if (m.month === s.month) (s.now ||= {})[m.k] = m.now; if (!m.scores.length || m.scores.length <= (mo.res[s.you]?.[m.k]?.n || 0)) continue; (mo.res[s.you] ||= {})[m.k] = sum(m.scores); if (!mo.cpu[m.k]?.[0]?.n || mo.cpu[m.k][0].n < m.scores.length) mo.cpu[m.k] = m.cpu.map(sum); if (m.month === s.month) { s.mine[m.k] = m.scores; if ((s.cpu[m.k]?.[0]?.length || 0) < m.scores.length) s.cpu[m.k] = m.cpu; } }
  return s;
};
L.all = () => Object.entries(read()).filter(([, q]) => q.state).sort((a, b) => b[1].at - a[1].at).map(([code]) => code);   // the last one opened first

// ---- The server ----
const call = (code, what, b) => G.net.post('api/tours' + (code ? '/' + code : '') + (what ? '/' + what : ''), b), token = code => read()[code]?.token;
const enter = b => { const { token, ...state } = b, all = read(); all[b.code] = { token, at:Date.now(), state }; write(all); return b.code; };
L.create = async (name, cfg) => enter(await call('', '', { name, cfg }));
L.join = async (code, name) => L.has(code) ? code : enter(await call(code, 'join', { name }));
L.you = code => { const q = read()[code]; return q?.state?.you ?? q?.you ?? null; };   // the player's number in the tour
L.seats = () => Object.entries(read()).map(([code, q]) => ({ kind:'tour', code, token:q.token, at:q.at, you:L.you(code) })); L.seat = q => { const all = read(); if (all[q.code]) return false; all[q.code] = { token:q.token, at:q.at, you:q.you }; write(all); return true; };   // places in tours, for the player's other devices, see link.js
L.turn = (code, token) => edit(code, q => { q.token = token; delete q.skip; });   // the same place with a new key. What was turned down with the old one is sent again
L.fill = async () => { let news = false; for (const [code, q] of Object.entries(read())) if (!q.state) try { heard(code, await call(code, '', { token:q.token })); news = true; } catch (e) { if (e.status === 403 || e.status === 404) L.forget(code); else break; } if (news) L.changed(); };   // a place that came from another device: how does the tour stand?
L.forget = code => { const all = read(); delete all[code]; write(all); };
L.leave = async code => { try { await call(code, 'leave', { token:token(code) }); } catch (e) { if (e.status !== 403 && e.status !== 404) throw e; } L.forget(code); };
L.get = async code => { edit(code, q => q.at = Date.now()); await L.sync(); try { heard(code, await call(code, '', { token:token(code) })); } catch (e) { if (e.status === 403 || e.status === 404) L.forget(code); throw e; } };
let busy = null; const waiting = () => Object.entries(read()).flatMap(([code, q]) => q.state ? mine(code).filter(m => more(q.state, m) && !q.skip?.[m.month + m.k]) : []);
L.waiting = () => waiting().length;
L.sync = () => busy ||= (async () => {   // sends what the server has not heard. What it will not take is not sent again
  let news = false, sent = ''; try { for (let m; m = waiting()[0];) try {      // more strokes may come while one is sent
    const id = [m.code, m.month, m.k, far(m)].join(); if (id === sent) break; sent = id; const s = read()[m.code].state, brief = m.scores.length === (s.months[m.month]?.res[s.you]?.[m.k]?.n || 0), a = await call(m.code, 'result', { token:token(m.code), month:m.month, k:m.k, scores:short(m.scores), cpu:m.cpu.map(short), now:m.now, brief });
    if (a.brief) edit(m.code, q => { if (q.state.month !== a.month) return; (q.state.now ||= {})[a.k] = a.now; if (a.mine.length) q.state.mine[a.k] = a.mine; }); else { heard(m.code, a); news = true; }
  } catch (e) { if (![400, 403, 404, 409, 410].includes(e.status)) break; edit(m.code, q => (q.skip ||= {})[m.month + m.k] = 1); news = true; } } finally { if (news) L.changed(); }
})().finally(() => busy = null);

// ---- Who leads ----
const par = (c, n) => { let p = 0; for (let i = 0; i < n; i++) p += G.COURSES[c]?.holes[i % 18].par || 4; return p; };
const rank = (rows, same) => { rows.forEach((e, i) => e.pos = i && same(e, rows[i - 1]) ? rows[i - 1].pos : i + 1); for (const e of rows) e.tie = rows.filter(q => q.pos === e.pos).length > 1; return rows; };
L.course = (s, month, k) => {        // one course. done: those who have finished it, in order. going: those who are on their way
  const m = s.months[month], full = m.rounds * 18, row = (key, name, q, p) => ({ key, name, p, n:q.n, over:q.t - par(m.list[k], q.n) }), all = s.members.filter(p => m.res[p.id]?.[k]).map(p => row('p' + p.id, p.name, m.res[p.id][k], p.id === s.you));
  const done = [...all, ...(m.cpu[k] || []).map((q, i) => row('f' + i, G.RIVALS[i].name, q, false))].filter(e => e.n >= full).sort((a, b) => a.over - b.over || b.p - a.p);
  return { done:rank(done, (a, b) => a.over === b.over), going:all.filter(e => e.n < full) };
};
L.standings = (s, month) => {        // points for each course from everyone who has finished it, so they can still change. Whoever has not played yet is last, without a place
  const m = s.months[month], by = Object.fromEntries([...s.members.map(p => ['p' + p.id, p.name, p.id === s.you]), ...G.RIVALS.map((r, i) => ['f' + i, r.name, false])].map(([key, name, p]) => [key, { key, name, p, points:0, over:0, played:0 }]));
  m.list.forEach((_, k) => { const { done } = L.course(s, month, k); for (const e of done) { const q = by[e.key]; if (!q) continue; q.points += B.share(e.pos, done.filter(d => d.pos === e.pos).length); q.over += e.over; q.played++; } });
  return rank(Object.values(by).sort((a, b) => b.points - a.points || a.over - b.over || b.p - a.p), (a, b) => a.points === b.points && a.over === b.over).filter(e => e.played || e.key[0] === 'p').map(e => ({ ...e, out:!e.played }));
};
addEventListener('online', () => L.sync()); setInterval(() => { if (G.net.on && L.waiting()) L.sync(); }, 60000);
}
