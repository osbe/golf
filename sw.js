// Lets the game start without a connection. The browser runs this beside the page and asks it for every file.
// The page registers it as sw.js?v=NN. Each version saves all of its own files, or nothing at all, and then removes the version before, so old and new are never mixed.
const V = new URL(location).searchParams.get('v') || '0', NAME = 'golf-files-' + V, HOME = new URL('./', location).href;
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);   // where the game is written: always ask for the files first, as they change without a new number
const saved = u => caches.match(u, { cacheName:NAME, ignoreVary:true });   // caches.open would make an empty one again after it was removed
const text = async u => { const r = await fetch(u, { cache:'no-cache' }); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };

const fill = async () => {           // the files are the ones that the page and the style sheets name, so there is no list to keep up to date
  const page = await text(HOME), html = await page.clone().text(); if (/<meta name="version" content="(\d+)"/.exec(html)?.[1] !== V) throw new Error('The server has another version');
  const all = new Set(), add = (u, from) => { const x = new URL(u, from); if (x.origin === location.origin && !x.hash) all.add(x.href); }, c = await caches.open(NAME), before = (await caches.keys()).filter(k => k.startsWith('golf-files-') && k !== NAME);
  const take = async u => {          // a file with the same mark is the same file, so it is copied from the version before. Only the rest is fetched
    if (/\?v=/.test(u) && !LOCAL) for (const k of before) { const r = await (await caches.open(k)).match(u, { ignoreVary:true }); if (r) return c.put(u, r); }
    await c.add(u);
  };
  for (const m of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) add(m[1], HOME);
  const css = [...all].filter(u => /\.css\b/.test(u)); await Promise.all(css.map(take)); for (const u of css) for (const m of (await (await saved(u)).text()).matchAll(/url\(([^)#]+)\)/g)) if (!m[1].startsWith('data:')) add(m[1].replace(/["']/g, ''), u);
  await Promise.all([...all].filter(u => !css.includes(u)).map(take));
  if (await (await text(HOME)).text() !== html) throw new Error('The server got another version meanwhile'); await c.put(HOME, page);   // the page last: it is only used once all the rest is there
};
addEventListener('install', e => e.waitUntil(fill().then(() => skipWaiting(), async x => { await caches.delete(NAME); throw x; })));
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('golf-files-') && k !== NAME) await caches.delete(k); await clients.claim(); })()));

// The start page: from the server, so that a new version always gets through. The saved one if there is no good answer, or none in four seconds
const start = async req => {
  const net = fetch(req), slow = new Promise(f => setTimeout(f, 4000)).then(() => saved(HOME)), mine = () => saved(HOME);
  const best = net.then(async r => r.ok || r.type === 'opaqueredirect' ? r : await mine() || r, async x => { const r = await mine(); if (r) return r; throw x; });
  return Promise.race([best, slow.then(r => r || best)]);
};
const file = async req => { if (!LOCAL) return await saved(req) || fetch(req); try { return await fetch(req); } catch (x) { const r = await saved(req); if (r) return r; throw x; } };
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return; const p = u.href.slice(HOME.length).split(/[?#]/)[0];
  if (p.startsWith('api/')) return;   // the multiplayer server is asked directly
  if (e.request.mode === 'navigate') { if (p === '' || p === 'index.html') e.respondWith(start(e.request)); return; }
  e.respondWith(file(e.request));
});
