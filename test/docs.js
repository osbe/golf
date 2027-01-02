// node test/docs.js
// Every link and file named in the guides is there, and the guides name every file of the game, the server and the tests.
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '..', f), read = f => fs.readFileSync(at(f), 'utf8'); let bad = 0, n = 0; const no = m => { bad++; console.log('BAD', m); };
const GUIDES = ['AGENTS.md', 'CLAUDE.md', 'README.md', 'tools/README.md', 'film/README.md', 'plan/README.md', ...fs.readdirSync(at('docs')).filter(f => f.endsWith('.md')).map(f => 'docs/' + f)];
const heads = f => new Set([...read(f).replace(/^```[^]*?^```/gm, '').matchAll(/^#+ (.+)$/gm)].map(m => m[1].toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-')));   // as GitHub names them
for (const g of GUIDES) { const s = read(g);
  for (const [, to] of s.matchAll(/\]\(([^)\s]+)\)/g)) { if (/^[a-z]+:/.test(to)) continue; n++; const [f, h] = to.split('#'), p = f ? path.posix.join(path.posix.dirname(g), f) : g; if (!fs.existsSync(at(p))) no(`${g}: ${to} is not there`); else if (h && !heads(p).has(h)) no(`${g}: ${to} has no such heading`); }
  for (const [, f] of s.matchAll(/(?<![\w./-])((?:js|css|server|test|tools|film|plan|docs|helm|fonts|icons|\.github)\/[\w./-]*\w)/g)) { n++; if (!fs.existsSync(at(f))) no(`${g}: ${f} is not there`); }
  for (const [, f] of s.matchAll(/^@(\S+)$/gm)) { n++; if (!fs.existsSync(at(f))) no(`${g}: ${f} is not there`); } }
const named = (guide, dir, kind) => { const s = read(guide); for (const f of fs.readdirSync(at(dir))) if (kind.test(f) && !s.includes(`${dir}/${f}`)) no(`${guide} does not name ${dir}/${f}`); };
named('docs/developing.md', 'js', /\.js$/); for (const d of ['film', 'film/page', 'film/render']) named('film/README.md', d, /\.(js|css|html)$/); named('plan/README.md', 'plan', /\.(js|css|html)$/); named('docs/developing.md', 'server', /\.js$/); named('docs/testing.md', 'test', /\.(js|sh)$/);
{ const s = read('.github/workflows/ci.yml'); for (const f of fs.readdirSync(at('test'))) if (/\.(js|sh)$/.test(f) && !s.includes(f)) no(`ci.yml does not run test/${f}`); }
console.log(n, 'links and files in', GUIDES.length, 'guides'); console.log('bad', bad); process.exit(bad ? 1 : 0);
