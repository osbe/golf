// node test/tour.js: checks the points and the order of a tour, and that it can be stopped, ended and played again.
const fs = require('fs'), path = require('path'), assert = require('assert'), mem = {};
const localStorage = { getItem:k => mem[k] ?? null, setItem:(k, v) => mem[k] = v, removeItem:k => delete mem[k] };
const B = new Function('localStorage', 'G', 'window', fs.readFileSync(path.join(__dirname, '../js/book.js'), 'utf8') + '\nreturn G.book;')(localStorage, {}, {});
const par = () => 4, list = [4, 8, 6], n = 72;
// scores: strokes over par in all, for the two people and the six computer players
const event = (k, over, o = {}) => { const s = v => Array.from({ length:n }, (_, i) => 4 + (i ? 0 : v)), R = { id:'e' + k, mode:3, course:list[k], tee:1, level:0, n, i:n, holes:Array.from({ length:n }, (_, i) => i % 18), won:[], tour:{ id:'t1', k, list }, players:[0, 1].map(i => ({ id:i, name:'P' + i, scores:s(over[i]), log:[] })), field:over.slice(2).map((v, i) => ({ rival:i, name:'C' + i, scores:s(v) })), ...o };
  const first = B.board(R, par).filter(e => e.pos === 1); R.champ ||= first[0].key; return R; };
const row = (t, k, key) => B.standings(t, k, par).find(e => e.key === key);

assert.equal(B.tour(), null);
B.save({ ...event(0, [0, 1, 2, 3, 4, 5, 6, 7]), i:3, champ:undefined }); let t = B.tour(); assert(t.open && t.k === 0 && !t.over, 'the first one has begun');
B.finish(event(0, [-5, 1, 2, 2, 4, 5, 6, 7])); t = B.tour(); assert(!t.open && t.k === 1, 'on to the second');
assert.deepEqual(B.standings(t, 0, par).map(e => [e.key, e.pos, e.points]), [['p0', 1, 100], ['p1', 2, 70], ['f0', 3, 45], ['f1', 3, 45], ['f2', 5, 32], ['f3', 6, 26], ['f4', 7, 20], ['f5', 8, 15]]);   // 50 and 40 shared
B.finish(event(1, [0, 0, 1, 2, 3, 4, 5, 6], { champ:'p1' })); t = B.tour(); assert.equal(t.k, 2);   // a playoff: the winner takes first place, the other second
assert.deepEqual([row(t, 1, 'p0').points, row(t, 1, 'p1').points], [170, 170]); assert.deepEqual([row(t, 1, 'p0').pos, row(t, 1, 'p1').pos], [1, 2], 'level on points: the lowest total is first'); assert.equal(row(t, 0, 'p1').points, 70, 'the standings as they were after the first');
const stored = JSON.parse(mem['islands-rounds']); assert.deepEqual(stored.e1.tour, { id:'t1', k:1, list });
B.remove('e0'); t = B.tour(); assert.equal(t.k, 2, 'a deleted round is not played again'); assert.equal(row(t, 1, 'p0').points, 70);
B.finish(event(2, [3, 0, 1, 2, 3, 4, 5, 6])); assert.equal(B.tour(), null); assert(B.tours()[0].over, 'over after the last');
const other = event(0, [0, 1, 2, 3, 4, 5, 6, 7], { id:'x0' }); other.tour.id = 't2'; B.finish(other); const next = { ...event(1, [0, 1, 2, 3, 4, 5, 6, 7]), id:'x1', i:3 }; next.tour.id = 't2'; B.save(next);
t = B.tour(); assert.equal(t.id, 't2'); assert.equal(t.open.id, 'x1'); B.endTour(t); assert.equal(B.tour(), null, 'ended'); assert(B.done().some(r => r.id === 'x0'), 'what was finished stays'); assert(!B.open().length); assert(B.tours().find(q => q.id === 't2').ended);
console.log('tour ok');
