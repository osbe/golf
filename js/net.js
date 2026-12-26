// Playing over the internet: finds the server, creates and joins games, and keeps the line open. Knows nothing about the screen.
// Each browser plays its own round and sends how it stands: all of it every time, so a lost message never matters.
{
const KEY = 'golf-net', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
const N = G.net = { on:false, off:false, v:0, code:'', up:false, heard() {}, lost() {}, ended() {} };   // on: there is a server. off: no answer, so there may be one. v: the version this page runs. up: the line is open. heard(message), lost(): the line broke and is being mended, ended(why): it is over
let ws = null, wait = 0, tries = 0;
const post = async (url, o, last) => { let r; const body = JSON.stringify(o); try { r = await fetch(url, { method:'POST', headers:{ 'content-type':'application/json' }, body, keepalive:!!last && body.length < 50000 }); } catch { throw new Error('No answer from the server. Check the connection.'); } const b = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(b.error || 'Something went wrong. Try again.'), { status:r.status }); return b; };
const mine = +(document.querySelector('meta[name=version]')?.content || 0); N.v = mine;
// last: the page is on its way out, so let the browser finish it alone
const keep = b => { const all = read(); all[b.code] = { token:b.token, at:Date.now() }; write(all); return b.code; };
N.post = post;
N.clean = v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '');
N.nice = c => c.slice(0, 4) + '-' + c.slice(4);
N.find = async () => { if (window.claude || !/^http/.test(location.protocol)) return false; try { const r = await fetch('api/hello', { cache:'no-store', signal:AbortSignal.timeout(8000) }); N.off = r.status >= 500; N.on = r.ok && (await r.json()).golf === 1; } catch { N.off = true; } return N.on; };   // a Claude artifact can't reach the server, and a plain web server has none
N.newer = async () => {              // the number of another version on the server, or 0. Also 0 without an answer, as then a reload would end at an error page
  if (!N.on || !mine) return 0; try { const r = await fetch('api/hello', { cache:'no-store', signal:AbortSignal.timeout(3000) }), b = r.ok && await r.json(); return b && b.golf === 1 && Number.isInteger(b.v) && b.v > 0 && b.v !== mine ? b.v : 0; } catch { return 0; }
};
// How many play, see server/visits.js. No name and no score, and nothing at all without a connection
// fresh: the browser itself notes the day it last came, and says only if this is its first visit today, and then if it is also the first this week, this month or ever. So the server can count different players without knowing one from another
const SEEN = 'golf-seen', COUNTED = 'golf-counted', dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone:'Europe/Stockholm', year:'numeric', month:'2-digit', day:'2-digit' }), monday = d => { const t = new Date(d + 'T12:00Z'); t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7); return t.toISOString().slice(0, 10); };
N.fresh = (was, day, played) => ({ week:!was || monday(was) !== monday(day), month:!was || was.slice(0, 7) !== day.slice(0, 7), ever:!was && !played });
const say = async o => {
  if (!N.on) return; let was, day, noted = false;
  try { if (o.t !== 'on') { was = localStorage.getItem(SEEN); if (!/^\d{4}-\d\d-\d\d$/.test(was)) was = null; day = dayFmt.format(new Date()); if (was !== day) { const fresh = N.fresh(was, day, !!localStorage.getItem(COUNTED)); localStorage.setItem(SEEN, day); noted = true; o = { ...o, fresh }; } } } catch { o = { ...o, fresh:{} }; }   // nothing can be noted here: the server sorts out who came today
  try { await post('api/visit', { phone:matchMedia('(pointer:coarse)').matches, ...o }); } catch { try { if (noted) was ? localStorage.setItem(SEEN, was) : localStorage.removeItem(SEEN); } catch {} }   // not heard: say it again next time
};   // whatever goes wrong here, the game goes on
const sort = R => ({ course:R.course || 0, kind:R.net ? 'net' : R.league ? 'month' : R.players.filter(p => !p.cpu && !p.extra).length > 1 ? 'here' : 'solo' });
N.came = () => { let from = ''; try { from = new URL(document.referrer).hostname; } catch {} say({ t:'hi', from:from === location.hostname ? '' : from }); };
N.played = (t, R) => {               // t: 'start' or 'end'. Each round counts once, also after a reload
  if (!N.on || R.lesson || !R.id) return; const id = t + R.id; try { const was = JSON.parse(localStorage.getItem(COUNTED)) || []; if (was.includes(id)) return; localStorage.setItem(COUNTED, JSON.stringify([...was, id].slice(-40))); } catch { return; }
  say({ t, ...sort(R) });
};
N.playing = R => { if (!R.lesson) say({ t:'on', ...sort(R) }); };   // each minute while a round is on the screen
N.create = async (name, cfg) => keep(await post('api/games', { name, cfg }));
N.join = async (code, name) => read()[code] ? code : keep(await post(`api/games/${encodeURIComponent(code)}/join`, { name }));   // already in it: just go back
N.mine = () => Object.entries(read()).sort((a, b) => b[1].at - a[1].at).map(([code, v]) => ({ code, at:v.at }));
N.seats = () => Object.entries(read()).map(([code, v]) => ({ kind:'game', code, token:v.token, at:v.at })); N.seat = q => { const all = read(); if (all[q.code]) return false; all[q.code] = { token:q.token, at:q.at }; write(all); return true; };   // the player's places in games, for their other devices, see link.js
N.turn = (code, token) => { const all = read(); if (!all[code]) return; all[code].token = token; write(all); };   // the same place with a new key
N.forget = code => { const all = read(); delete all[code]; write(all); };
N.send = m => { if (N.up) ws.send(JSON.stringify(m)); return N.up; };
const dial = () => {
  clearTimeout(wait); wait = 0; const me = read()[N.code]; if (!me) return end('gone'); const url = new URL('ws', location.href.split('#')[0]); url.protocol = url.protocol.replace('http', 'ws'); url.search = '';
  const w = ws = new WebSocket(url); w.onopen = () => w === ws && w.send(JSON.stringify({ t:'hi', code:N.code, token:me.token }));
  w.onmessage = e => { if (w !== ws) return; tries = 0; N.up = true; N.heard(JSON.parse(e.data)); };
  w.onclose = e => { if (w !== ws) return; ws = null; const was = N.up; N.up = false; if (e.code === 4004) { N.forget(N.code); return end('gone'); } if (e.code === 4009) return end('elsewhere'); if (e.code === 4010) return end('key'); if (was) N.lost(); wait = setTimeout(dial, Math.min(15000, 500 * 2 ** tries++)); };
};
const end = why => { N.code = ''; N.ended(why); };
N.open = code => { N.close(); N.code = code; tries = 0; dial(); };
N.close = last => { clearTimeout(wait); wait = 0; const w = ws; ws = null; if (w) { if (N.up) w.send(JSON.stringify({ t:last || 'bye' })); else w.close(); } N.up = false; if (last === 'leave') N.forget(N.code); N.code = ''; };
const again = () => { if (N.code && wait && document.visibilityState === 'visible') { tries = 0; dial(); } }; addEventListener('online', again); document.addEventListener('visibilitychange', again);   // a phone that wakes up should not wait for the next try
}
