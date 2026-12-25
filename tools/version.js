// node tools/version.js
// Raises the version by one, everywhere in index.html. Run it when a file in js or css has changed, so that no browser mixes old and new files.
const fs = require('fs'), f = require('path').join(__dirname, '../index.html'), s = fs.readFileSync(f, 'utf8'), v = +/js\/game\.js\?v=(\d+)/.exec(s)[1];
fs.writeFileSync(f, s.replaceAll(`?v=${v}"`, `?v=${v + 1}"`)); console.log(`version ${v} is now ${v + 1}`);
