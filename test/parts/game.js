// The parts of the game that need no browser, with every course, for the tests.
const fs = require('fs'), path = require('path'), JS = path.join(__dirname, '../../js/'), read = f => fs.readFileSync(JS + f + '.js', 'utf8');
module.exports = (...more) => { const G = new Function(['util', 'lang', 'course', 'rivals', 'physics', 'courses', 'site', ...more].map(read).join('\n') + '\nreturn G;')(); for (const c of G.LIST) new Function('G', read(c.file))(G); return G; };
