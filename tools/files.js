// Hands out the game itself, for the tests and for tools/play.js. In public that is done by GitHub Pages, see tools/pages.js.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const TYPES = { html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8', css:'text/css; charset=utf-8', png:'image/png', woff2:'font/woff2', webmanifest:'application/manifest+json; charset=utf-8' };
// What a browser may do: run and fetch the game's own files, and talk to the servers that the player adds. A script inside the page is known by its hash, so one that somebody has sneaked in does not run
const inside = html => [...html.matchAll(/<script>([^]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
const rules = (html, to) => `default-src 'none'; script-src ${["'self'", ...inside(html)].join(' ')}; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; manifest-src 'self'; connect-src 'self' ${to}; base-uri 'none'; form-action 'none'`;
// origin: the public address, if files may be kept by the browser. The answer is used as page in server/server.js: true if the file was one of these
const files = ({ root = path.join(__dirname, '..'), origin = '' } = {}) => {
  const cache = new Map();
  return (req, res, p) => {
    const name = p === 'plan/' ? 'plan/index.html' : p || 'index.html'; if (!/^((js|css)\/[a-z]+\.(js|css)|icons\/icon-\d+\.png|fonts\/[a-z0-9-]+\.woff2|plan\/(index\.html|[a-z]+\.(js|css)|app\.webmanifest)|film\/(round|share|links|ground)\.js|index\.html|app\.webmanifest|sw\.js)$/.test(name)) return false;
    const f = path.join(root, name); let st; try { st = fs.statSync(f); } catch { return false; }
    let c = cache.get(name); if (c?.at !== st.mtimeMs) { const raw = fs.readFileSync(f), sum = crypto.createHash('sha256').update(raw).digest('hex'); cache.set(name, c = { at:st.mtimeMs, raw, gz:zlib.gzipSync(raw), tag:`"${sum}"`, mark:sum.slice(0, 8), rules:rules(name === 'index.html' ? raw.toString() : '', 'https: wss: http: ws:') }); }
    // kept for ever only if the mark in the address is that of the file: an open page of an older version may ask for one that has changed since
    const h = { 'content-security-policy':c.rules, 'content-type':TYPES[name.split('.').pop()], etag:c.tag, vary:'accept-encoding', 'cache-control':origin && (name.startsWith('fonts/') ? /\?v=\d/.test(req.url) : req.url.endsWith('?v=' + c.mark)) ? 'public, max-age=31536000, immutable' : 'no-cache' };
    if (req.headers['if-none-match'] === c.tag) { res.writeHead(304, h); res.end(); return true; }
    const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || ''), b = gz ? c.gz : c.raw; if (gz) h['content-encoding'] = 'gzip';
    res.writeHead(200, { ...h, 'content-length':b.length }); res.end(req.method === 'HEAD' ? undefined : b); return true;
  };
};
module.exports = { files, rules };
