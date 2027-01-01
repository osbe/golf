// node test/japanese.js
// Every text in the game has its Japanese, with as many places for names and numbers, and ja.js holds nothing that is no longer used.
const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), G = require('./parts/game.js')('rivals'), SV = new Function('const G = {};\n' + read('js/ja.js') + '\nreturn G.JA;')();
const used = new Set(); let bad = 0, n = 0; const wrong = (...a) => { bad++; console.log('BAD', ...a); };
const find = k => { const [, , b] = /^([\s.,]*)([^]*?)(\s*)$/.exec(k), d = /\d+/.exec(b); return [k, b, d && b.replace(d[0], '{}')].find(q => q && q in SV); };   // as in lang.js
const need = (k, from) => { if (!/[a-z]{2}/i.test(k)) return; n++; const q = find(k); if (!q) return wrong(from, JSON.stringify(k), 'has no Japanese'); used.add(q); };

// The texts in the code: tr('...'), tr`...${...}...` with other texts inside, and many(n, 'word')
const un = s => new Function('return `' + s.replace(/\$\{/g, '\\${') + '`')();
const code = (s, i, end, from) => {  // reads code from i up to an unmatched }, or to the end of the file, and tells where it stopped
  for (let deep = 0; i < s.length; i++) { const c = s[i], two = s.slice(i, i + 2);
    if (two === '//') { i = s.indexOf('\n', i); if (i < 0) return s.length; }
    else if (c === "'" || c === '"') { let j = i + 1; while (s[j] !== c) j += s[j] === '\\' ? 2 : 1; const t = un(s.slice(i + 1, j)); if (/\btr\($/.test(s.slice(i - 4, i))) need(t, from); if (/\bmany\([^']*, $/.test(s.slice(Math.max(0, i - 60), i))) { need(t, from); need(t + 's', from); } i = j; }
    else if (c === '`') i = text(s, i, /\btr$/.test(s.slice(Math.max(0, i - 3), i)), from);
    else if (c === '/' && /[(,=:[!&|?{};>]\s*$/.test(s.slice(Math.max(0, i - 3), i))) { let j = i + 1, set = false; while (set || s[j] !== '/') { if (s[j] === '\\') j++; else if (s[j] === '[') set = true; else if (s[j] === ']') set = false; j++; } i = j; }
    else if (c === '{') deep++; else if (c === '}' && !deep--) return i; }
  if (end) throw new Error(from + ': a text without an end'); return i;
};
const text = (s, i, ours, from) => { let k = ''; for (i++; s[i] !== '`'; i++) { if (s[i] === '\\') { k += s.slice(i, i + 2); i++; } else if (s.startsWith('${', i)) { i = code(s, i + 2, true, from); k += '{}'; } else k += s[i]; } if (ours) need(un(k), from); return i; };
for (const f of fs.readdirSync(path.join(__dirname, '../js')).filter(f => f.endsWith('.js') && !['three.js', 'sv.js', 'ja.js', 'lang.js', 'courses.js'].includes(f))) code(read('js/' + f), 0, false, 'js/' + f);
const inCode = n;

// The page itself, but for names
const NAMES = ['Blekinge Golf', 'ABCD-EFGH', 'D-ABCD-EFGH', ...G.RIVALS.map(r => r.name)], html = read('index.html'), page = html.replace(/<(script|style|title)\b[^]*?<\/\1>|<!--[^]*?-->/g, ''), plain = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&nbsp;/g, '\u00a0').replace(/\s+/g, ' ').trim();
for (const m of [...page.matchAll(/>([^<]+)</g), ...page.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)]) if (!NAMES.includes(plain(m[1]))) need(plain(m[1]), 'index.html');
for (const m of html.matchAll(/(?:\btr\(|textContent = )'([^']+)'/g)) need(m[1], 'index.html');

// Names and notes that stand in lists, and what the server or the line to it answers
for (const c of G.CLUBS) need(c.name, 'a club'); for (const k in G.SURF) need(G.SURF[k].label, 'the ground'); for (const t of G.TEES) need(t[1], 'a tee'); for (const r of G.RIVALS) need(r.note, 'a rival');
for (const w of ['round', 'rounds', 'birdie', 'birdies']) need(w, 'js/stats.js'); for (const w of ['A/S', 'E', '{} & {}']) used.add(w);
for (const f of ['js/net.js', 'js/link.js', 'server/server.js', 'server/devices.js', 'server/tours.js', 'server/club.js', 'server/friends.js', 'server/archive.js']) if (fs.existsSync(path.join(__dirname, '..', f))) { for (const m of read(f).matchAll(/\bNo\(\d+, `([^`]+)`/g)) need(m[1].replace(/\$\{[^}]*\}/g, '{}'), f); for (const m of read(f).matchAll(/(?:Error\(|\bNo\(\d+, |error:|\bnote = |\|\| |[?:] )'([A-Z][^']* [^']*|Android [a-z]+|Device)'/g)) need(m[1], f); }

for (const k in SV) { const c = s => (s.match(/\{\}/g) || []).length; if (c(k) !== c(SV[k])) wrong(JSON.stringify(k), 'has other places than', JSON.stringify(SV[k])); if (!used.has(k)) wrong(JSON.stringify(k), 'in ja.js is not used'); }
if (inCode < 300) wrong('only', inCode, 'texts were found in the code');
console.log(n, 'texts,', Object.keys(SV).length, 'in Japanese'); console.log('bad', bad); process.exit(bad ? 1 : 0);
