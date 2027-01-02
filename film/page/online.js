// The page when it is on GitHub Pages, and not opened by the program: it answers what page.js asks for, as site.js does on the computer. Rounds are saved in this browser, and on a server if there is one, see share.js. It also has the part of the page where devices are linked.
{
const S = G.share, W = G.round, KEY = 'film-rounds', $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
G.file = f => document.querySelector(`link[rel=later][href^="../js/${f}.js"]`)?.href || `../js/${f}.js`;   // the courses are fetched when they are needed, and lie beside this folder. As in js/util.js
const O = G.online = { came() {}, note() {} };   // came(ids): rounds from another device. note(): something about the link has changed
const D = S.device({ name:G.links.device(), load:() => read(KEY), keep:m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { throw new Error('This browser has no room for it, or does not let the page save'); } }, news:ids => { O.came(ids); O.note(); links(); } });
addEventListener('storage', e => { if (e.key === KEY) D.again(); });   // changed in another tab of this browser
const round = id => { const q = D.me.items[id]; return q && q.k !== 2 ? q.d : null; }, look = () => ({ size:'3840x2160', fps:60, fine:2, tracer:'none', ...read('film-look') }), film = (id, o) => { const r = round(id); if (!r) throw new Error('This round is no longer there'); D.put(id, S.clean({ ...r, film:{ ...r.film, ...o } })); soon(); };
let wait = 0; const soon = () => { clearTimeout(wait); wait = setTimeout(() => D.sync(), 1200); };   // a few changes go together
const { mins } = G.links;
const spans = l => { const out = []; for (const n of l) { const e = out.at(-1); if (e && e[1] === n - 1) e[1] = n; else out.push([n, n]); } return out.map(([a, b]) => a === b ? a : `${a} to ${b}`).join(', '); };
// How the film of a round goes, in words
const rough = l => { const nr = S.apart(l.map(({ id, r }) => ({ id, course:r.course, date:r.date, name:r.name }))); return Object.fromEntries(l.map(({ id }, i) => [id, nr[i]])); };   // what tells rounds with the same name apart
const how = (id, r) => {
  const g = D.gen(r), q = D.me.items[id], e = g?.rounds?.[id], f = r.film || {}, away = g && mins(g.at); if (!D.on()) return { text:'Link this device with a server and a generator to get a film. See Devices.' }; if (!g) return { text:'No generator is linked yet. See Devices.' }; if (g.v !== S.V) return { text:g.v > S.V ? 'Load this page again, as the generator is newer.' : 'The generator is too old for this page. Update it.' };
  const off = away ? ` ${g.name || 'The generator'} was last heard from ${away} ago, and goes on when it is running.` : '', off1 = off.trim(), holes = e?.holes?.length ? ` Filmed so far: hole${e.holes.length > 1 ? 's' : ''} ${spans(e.holes)}.` : ''; if (q.sent !== q.at) return { text:'Waits to be sent to the server.' + holes, wait:true };
  if (e?.state === 'filming') return { part:e.part, busy:true, off:off1, early:+/^hole (\d+)$/.exec(e.text)?.[1] || 0, text:(e.text ? `Filming ${e.text}.` : 'Making the whole film.') + holes + off }; if (e?.state === 'waiting') return { busy:true, off:off1, early:+/^hole (\d+)$/.exec(e.text)?.[1] || 0, text:'Waits for its turn.' + holes + off }; if (e?.state === 'failed') return { bad:true, text:`It went wrong: ${e.text}` + holes };
  if (e?.made && !(f.ask > (e.ask || 0))) return { done:true, text:`The film is ready on the computer that made it: ${e.made}` }; return { text:(f.ask ? 'Waits for the generator.' : f.auto ? 'Each hole is filmed soon after it is ready.' : '') + holes + off };
};
O.ask = async (to, b) => {
  if (to === 'list') { const l = D.rounds().sort((a, b) => b.at - a.at), nr = rough(l); return { rounds:l.map(({ id, at, r }) => { const e = D.gen(r)?.rounds?.[id]; return { file:id, at, ...S.about(r), nr:nr[id], said:e?.made ? 'Film ready' : '', last:e?.state }; }) }; }
  if (to === 'open') { const r = round(b.file); return r && structuredClone(r); }
  if (to === 'save') { const id = b.file || S.id(), was = round(id); if (b.file && !was) throw new Error('This round was deleted on another device'); const r = S.clean({ ...b.round, id, film:was?.film || { auto:read('film-auto') ?? 1, ask:0, look:look() } }); if (!r) throw new Error(W.wrong(b.round) || 'It can not be saved'); if (JSON.stringify(r) !== JSON.stringify(was)) { D.put(id, r); soon(); } return { file:id, full:'' }; }
  if (to === 'state') {
    const id = b?.file, r = id && round(id), h = r && how(id, r), g = r ? D.gen(r) : D.gens()[0], all = D.rounds(), nr = rough(all), jobs = all.flatMap(({ id:i, r }) => { const h = how(i, r), g = D.gen(r), e = g?.rounds?.[i]; if (!h.busy) return []; const l = r.film?.look || look(); return [{ id:i, file:i, here:i === id, round:{ course:r.course, date:r.date, name:r.name, nr:nr[i] }, state:h.part == null ? 'waiting' : 'filming', part:h.part || 0, early:h.early || 0, hole:e.hole, left:e.left, first:e.first, off:h.off, filmed:e.holes, text:'', card:g.card, ...l }]; }).sort((a, b) => (b.state === 'filming') - (a.state === 'filming') || (a.first ?? 99) - (b.first ?? 99));
    return { only:null, films:[], times:g?.times || {}, look:look(), asked:[], film:r?.film || null, have:{ filmed:r && g?.rounds?.[id]?.holes || [] }, nr:nr[id] || '', how:h, gens:D.gens(), gen:g?.id, card:g?.card, jobs };
  }
  if (to === 'make') return film(b.file, { ask:Date.now(), look:{ ...look(), ...b.look } }); if (to === 'stop') { film(b.id, S.halt(round(b.id)?.film, b.all === false ? b.early - 1 : null)); return {}; } if (to === 'film') return film(b.file, b.film); if (to === 'delete') { D.put(b.file, null, 2); return soon(); } throw new Error('Not here');
};
O.sent = id => !D.on() ? 'Saved in this browser' : D.me.items[id]?.sent === D.me.items[id]?.at ? 'Saved' : D.note ? `Saved in this browser. ${D.note}` : 'Saved. Sending...'; O.sync = () => D.sync();

const links = G.links(D, { what:'rounds', note:() => O.note(), show:t => $('lCmd').textContent = `node golf-film.mjs link ${D.me.at} ${t}\nnode golf-film.mjs` });
// Opens without a connection the next time, see sw.js. And the browser is asked not to clear the rounds away when it needs room
{ const v = document.querySelector('meta[name=mark]')?.content; if (v && navigator.serviceWorker) navigator.serviceWorker.register('sw.js?v=' + v).catch(() => {}); navigator.storage?.persist?.().catch(() => {}); }
}
