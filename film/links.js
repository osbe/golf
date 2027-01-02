// The part of a page where devices are linked with a server, and that keeps them in step, see share.js. Film your round has it, and the plan in plan/index.html, and a browser that is linked in one of them is linked in both.
{
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, S = G.share;
const mins = at => { const m = Math.round((Date.now() - at) / 60000); return m < 8 ? '' : m < 90 ? `${m} minutes` : m < 2880 ? `${Math.round(m / 60)} hours` : `${Math.round(m / 1440)} days`; };   // '' if it was heard from just now. The server only notes it every five minutes
// D: the device. what: the word for what is saved. note(): something about the link has changed. show(code): there is a code for one more device. Answers with what draws the list again
G.links = (D, { what, note = () => {}, show = () => {} }) => {
const say = (t, bad) => { $('lS').textContent = t; $('lS').className = bad ? 'bad' : ''; }, doing = f => async e => { e?.preventDefault?.(); say('One moment...'); for (const b of $('link').querySelectorAll('button')) b.disabled = true; try { say(await f() || ''); } catch (x) { say(x.message, true); } for (const b of $('link').querySelectorAll('button')) b.disabled = false; links(); note(); };
const server = () => { const at = S.tidy($('lAt').value); if (!at) throw new Error('Write the address of the server. It begins with https'); return [at, $('lPass').value]; };
const known = (read('golf-servers')?.list || []).filter(q => typeof q?.at === 'string' && S.tidy(q.at)); if (known.length) { const fill = () => { const o = known.find(o => S.tidy(o.at) === S.tidy($('lAt').value)); if (o) { $('lPass').value = o.key || ''; own = true; } else if (own) { $('lPass').value = ''; own = false; } }; let own = false; $('lAt').value = known[0].at; fill(); $('lKnown').innerHTML = known.map(q => `<option value="${esc(q.at)}">${esc(q.name || '')}</option>`).join(''); $('lAt').oninput = fill; $('lPass').oninput = () => own = false; }   // the servers that the game knows in this browser. own: the password came from there, so it must not go to any other server
const links = () => {
  const on = D.on(), gens = D.gens(); $('lNew').hidden = on; $('lOn').hidden = !on; if (!on) return; $('lWhere').textContent = `Your ${what} are saved on ${D.me.at.replace(/^https?:\/\//, '')}.${D.note ? ' ' + D.note + '.' : ''}`;
  $('lList').innerHTML = (D.me.devices || []).map(d => `<li><span>${esc(d.name)}${d.id === D.me.you ? ', this one' : ''}<small>${gens.some(g => g.id === d.id) ? 'Makes films. ' : ''}${mins(d.at) ? `Last heard from ${mins(d.at)} ago` : 'Heard from just now'}</small></span><button type="button" data-id="${d.id}">${d.id === D.me.you ? 'Unlink' : 'Remove'}</button></li>`).join('');
};
$('lBegin').onclick = doing(async () => { await D.begin(...server()); return D.note; }); $('lUse').onsubmit = doing(async () => { await D.use(...server(), $('lCode').value); $('lCode').value = ''; return D.note; });
$('lShow').onclick = doing(async () => { const c = await D.code(), t = c.replace(/^(.)(.{4})(.*)$/, '$1-$2-$3'); $('lNow').hidden = false; $('lIs').textContent = t; show(t); });
$('lList').onclick = e => { const b = e.target.closest('button'), id = +b?.dataset.id; if (b && confirm(id === D.me.you ? `Unlink this device? The ${what} stay in this browser.` : 'Remove this device?')) doing(() => D.remove(id))(); };
links(); setInterval(() => { if (document.visibilityState === 'visible') D.sync(); }, 15000); document.addEventListener('visibilitychange', () => D.sync()); addEventListener('online', () => D.sync()); D.sync();
return links;
};
G.links.mins = mins; G.links.device = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || /Mac/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows PC' : /Mac/.test(u) ? 'Mac' : 'Computer'; };
}
