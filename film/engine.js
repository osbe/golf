// The parts of the game that the film shares with it, and that need no browser: the courses, the flight and the roll, with what the film adds. They lie in js, one folder up
const fs = require('fs'), path = require('path'), JS = path.join(__dirname, '../js'), read = f => fs.readFileSync(f, 'utf8');
const G = new Function(['util', 'lang', 'course', 'rivals', 'physics', 'courses', 'site', 'replay'].map(f => read(path.join(JS, f + '.js'))).join('\n') + '\nreturn G;')(); for (const c of G.LIST) new Function('G', read(path.join(JS, c.file + '.js')))(G);
for (const f of ['round', 'shots', 'share', 'twin']) new Function('G', read(path.join(__dirname, f + '.js')))(G); module.exports = G;
