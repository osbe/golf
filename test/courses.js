// node test/courses.js
// js/courses.js says the same as the course files, and the page fetches a course only when it is needed.
const fs = require('fs'), path = require('path'), at = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), { text } = require('../tools/courses.js'), G = require('./parts/game.js')();
let bad = 0; const is = (ok, what) => { console.log(ok ? 'ok ' : 'BAD', what); if (!ok) bad++; };
is(at('js/courses.js') === text(), 'js/courses.js is up to date (if not: node tools/courses.js)');
is(G.COURSES.map(c => c.name).join() === 'Eighteen Islands,Nicklastorp,Trummenäs,Carlskrona,Sölvesborg,Ronneby,Karlshamn, Gamla,Karlshamn, Nya,Olofström,Möre', 'the courses stand in the order that saved rounds count on');
for (const c of G.LIST) { const h = G.COURSES[G.LIST.indexOf(c) + 1].make(0, 1, 1); is(c.holes.length === 18 && h.par === c.holes[0].par && h.length === c.holes[0].far[1] && h.name === c.name, `${c.name}: 18 holes, and the first is as long as the list says`); }
const page = at('index.html'); is(!G.LIST.some(c => page.includes(`src="js/${c.file}.js`)), 'the page does not fetch every course at the start');
console.log('bad', bad); process.exit(bad ? 1 : 0);
