// The computer's players. Everything is measured against Alva, who is 1 in all of it.
// len: ball speed. long, short, putt: how big the mistakes are with full shots, near the green, and on it (less is better).
// care: how much of that they expect when they plan. Below 1 they are too sure of themselves and go for it, above 1 they play safe.
// moves: shapes they like to try, as [curve, height], and fond: how much better a plain shot must look, in strokes, before they drop the idea.
G.RIVALS = [
  { name:'Alva Lind', note:'All-rounder. Good at everything' },
  { name:'Bruno Storm', note:'Very long, very wild', len:1.09, long:1.15, short:.95, putt:.9, care:.7, moves:[[0, 1], [-1, 1]], fond:.06 },
  { name:'Vera Frost', note:'Short and straight, nervous with the putter', len:.92, long:.55, short:1.3, putt:1.7, care:1.3 },
  { name:'Milo Sand', note:'Magic around the green', len:.98, long:1, short:.3, putt:.9 },
  { name:'Iris Holm', note:'Holes the long putts', len:.98, long:1.1, short:1.05, putt:.4 },
  { name:'Otto Vinge', note:'Bends almost every shot, aims at every pin', len:1.02, long:.95, short:.9, putt:1.15, care:.2, moves:[[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]], fond:.15 },
].map((r, i) => ({ i, len:1, long:1, short:1, putt:1, care:1, moves:[], fond:0, ...r }));
