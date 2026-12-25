// node test/version.js
// Every file that index.html loads has the same version number, and is there.
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '..', f), s = fs.readFileSync(at('index.html'), 'utf8'), v = /js\/game\.js\?v=(\d+)/.exec(s)[1]; let bad = 0, n = 0;
for (const [, f, q] of s.matchAll(/(?:src|href)="((?:js|css)\/[^"?]+)(?:\?v=(\d+))?"/g)) { n++; if (!fs.existsSync(at(f))) { bad++; console.log('BAD', f, 'is not there'); } if (f !== 'js/three.js' && q !== v) { bad++; console.log('BAD', f, 'has version', q, 'and not', v); } }
if (n < 20) { bad++; console.log('BAD only', n, 'files were found'); }
console.log(n, 'files, version', v); console.log('bad', bad); process.exit(bad ? 1 : 0);
