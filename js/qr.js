// A QR code of a short text, for the link to another device. G.qr(text): rows of true (dark) and false, or null if it is longer than 106 bytes.
// Bytes only, error correction L, versions 1 to 5: those have all their data in one block.
{
const SIZES = [[19, 7], [34, 10], [55, 15], [80, 20], [108, 26]];   // bytes of data and of error correction in each version
const EXP = [1], LOG = []; for (let i = 0; i < 255; i++) { LOG[EXP[i]] = i; const v = EXP[i] * 2; EXP.push(v > 255 ? v ^ 285 : v); }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
const check = (data, n) => { let g = [1]; for (let i = 0; i < n; i++) g = [...g, 0].map((v, k) => v ^ mul(g[k - 1] || 0, EXP[i])); const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; g.forEach((v, k) => r[i + k] ^= mul(v, f)); } return r.slice(data.length); };
const MASK = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];
const cost = m => {                  // long runs and solid squares are hard to read
  let p = 0; const n = m.length, dark = m.flat().filter(Boolean).length; for (const at of [(i, j) => m[i][j], (i, j) => m[j][i]]) for (let i = 0; i < n; i++) { let run = 1; for (let j = 1; j <= n; j++) if (j < n && at(i, j) === at(i, j - 1)) run++; else { if (run > 4) p += run - 2; run = 1; } for (let j = 0; j + 7 <= n; j++) if ([1, 0, 1, 1, 1, 0, 1].every((v, k) => at(i, j + k) === !!v)) p += 20; }
  for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) if (m[i][j] === m[i - 1][j] && m[i][j] === m[i][j - 1] && m[i][j] === m[i - 1][j - 1]) p += 3; return p + Math.floor(Math.abs(dark / n / n - .5) * 20) * 10;
};
G.qr = text => {
  const bytes = [...new TextEncoder().encode(text)], v = SIZES.findIndex(s => bytes.length + 2 <= s[0]); if (v < 0) return null; const [room, extra] = SIZES[v], n = 21 + 4 * v;
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map(b => b.toString(2).padStart(8, '0')).join('') + '0000'; const data = bits.match(/.{8}/g).map(b => parseInt(b, 2)); for (let k = 0; data.length < room; k++) data.push(k % 2 ? 17 : 236);
  bits = [...data, ...check(data, extra)].map(b => b.toString(2).padStart(8, '0')).join('');
  const m = Array.from({ length:n }, () => Array(n).fill(null)), box = (r, c, s, f) => { for (let i = -s; i <= s; i++) for (let j = -s; j <= s; j++) if (m[r + i]?.[c + j] !== undefined) m[r + i][c + j] = f(Math.max(Math.abs(i), Math.abs(j))); };
  for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) box(r, c, 4, d => d !== 2 && d !== 4); if (v) box(n - 7, n - 7, 2, d => d !== 1); for (let i = 8; i < n - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
  const spots = [[], []]; for (let i = 0; i < 15; i++) { spots[0].push(i < 6 ? [i, 8] : i < 8 ? [i + 1, 8] : i === 8 ? [8, 7] : [8, 14 - i]); spots[1].push(i < 8 ? [8, n - 1 - i] : [n - 15 + i, 8]); } for (const [r, c] of spots.flat()) m[r][c] = false; m[n - 8][8] = true;
  const free = []; for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let k = 0; k < n; k++) for (const q of [c, c - 1]) { const r = up ? n - 1 - k : k; if (m[r][q] === null) free.push([r, q]); } }
  const all = MASK.map((f, k) => { const o = m.map(r => [...r]); free.forEach(([r, c], i) => o[r][c] = (bits[i] === '1') !== (f(r, c) === 0)); let e = (8 | k) << 10; for (let i = 14; i > 9; i--) if (e >> i & 1) e ^= 0x537 << i - 10; const form = ((8 | k) << 10 | e) ^ 0x5412; for (const s of spots) s.forEach(([r, c], i) => o[r][c] = !!(form >> i & 1)); return o; });
  return all.reduce((a, b) => cost(b) < cost(a) ? b : a);
};
}
