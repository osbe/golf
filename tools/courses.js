// node tools/courses.js
// Writes js/courses.js: what the menus and the scorecard need to know about every course, read from the course files. Run it when a course is new or has changed.
const fs = require('fs'), path = require('path'), JS = path.join(__dirname, '../js/'), TEES = ['white', 'yellow', 'blue', 'red', 'orange'];
// Saved rounds know their course by its place in this list, so a new one goes last. [name, file, name of its data, the hole behind the menu]
const ALL = [['Nicklastorp', 'nicklastorp', 'NICK', 3], ['Trummenäs', 'trummenas', 'TRUMMENAS', 5], ['Carlskrona', 'carlskrona', 'CARLSKRONA', 14], ['Sölvesborg', 'solvesborg', 'SOLVESBORG', 17], ['Ronneby', 'ronneby', 'RONNEBY', 17], ['Karlshamn, Gamla', 'karlshamngamla', 'KARLSHAMN_GAMLA', 15], ['Karlshamn, Nya', 'karlshamnnya', 'KARLSHAMN_NYA', 5], ['Olofström', 'olofstrom', 'OLOFSTROM', 15], ['Möre', 'more', 'MORE', 17]];
const text = () => `// Every course in short: built by tools/courses.js, do not edit by hand. The course files themselves are fetched when they are needed, see G.need in js/site.js.
// holes: par, index and the length in metres from the ${TEES.join(', ')} tee.
G.LIST = [
${ALL.map(([name, file, site, menu]) => { const D = new Function('G', fs.readFileSync(JS + file + '.js', 'utf8') + `\nreturn G.${site};`)({}); return `  ${JSON.stringify({ name, file, site, menu }).slice(0, -1)},"holes":[\n${D.holes.map(h => '    ' + JSON.stringify({ par:h.par, idx:h.idx, far:TEES.map(t => h.tees?.[t]?.[2] || 0) })).join(',\n')}]}`; }).join(',\n')}
];
`;
module.exports = { text, ALL };
if (require.main === module) { fs.writeFileSync(JS + 'courses.js', text()); console.log('js/courses.js,', ALL.length, 'courses'); }
