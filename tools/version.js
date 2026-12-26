// node tools/version.js
// Run it when a file in js or css has changed. It raises the version of the game in index.html by one, and gives each file there a mark of what is in it.
// So browsers fetch a file again only when it has changed, and never mix old and new files.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), at = f => path.join(__dirname, '..', f);
const mark = f => crypto.createHash('sha256').update(fs.readFileSync(at(f))).digest('hex').slice(0, 8);   // the same as in server/server.js
module.exports = { at, mark, FILES:/((?:src|href)=")((?:js|css)\/[^"?]+)(?:\?v=([^"]*))?"/g, NUMBER:/(<meta name="version" content=")(\d+)"/ };
if (require.main === module) {
  const { FILES, NUMBER } = module.exports, s = fs.readFileSync(at('index.html'), 'utf8'), v = +NUMBER.exec(s)[2], news = [];
  fs.writeFileSync(at('index.html'), s.replace(NUMBER, `$1${v + 1}"`).replace(FILES, (_, a, f, q) => { const m = mark(f); if (m !== q) news.push(f); return `${a}${f}?v=${m}"`; }));
  console.log(`version ${v} is now ${v + 1}. New: ${news.join(', ') || 'no files'}`);
}
