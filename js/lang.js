// The game in Swedish. English stands in the code and in index.html, and is the key to the Swedish in sv.js.
// tr`You are ${place}` or tr('Next'): the text in the player's language. What is missing in sv.js shows in English, and test/swedish.js finds it.
// tr('Level|flat'): what comes after the line is never shown. It tells two meanings of the same word apart.
{
const saved = () => { try { return JSON.parse(localStorage.getItem('islands-settings'))?.lang; } catch {} };
const DICT = { sv:G.SV, ja:G.JA }, nav = typeof navigator === 'undefined' ? '' : navigator.language || '';   // ja: the Japanese in ja.js, keyed the same way as sv.js
G.lang = typeof document === 'undefined' ? 'en' : saved() || (/^sv\b/.test(nav) ? 'sv' : /^ja\b/.test(nav) ? 'ja' : 'en'); G.locale = { sv:'sv-SE', ja:'ja-JP' }[G.lang] || 'en-GB';
const SV = DICT[G.lang] || null, fill = (s, v) => { let i = 0; return s.replace(/\{\}/g, () => v[i++]); }, missing = G.missing = new Set();
const find = k => {                  // as it is, without the comma or space before it, or with a number in it left open
  if (k in SV) return SV[k]; const [, a, b, c] = /^([\s.,]*)([^]*?)(\s*)$/.exec(k); if (b in SV) return a + SV[b] + c;
  const n = /\d+/.exec(b), q = n && b.replace(n[0], '{}'); if (n && q in SV) return a + SV[q].replace('{}', n[0]) + c;
};
const tr = G.tr = (s, ...v) => { const k = Array.isArray(s) ? s.join('{}') : String(s), t = SV && find(k); if (SV && t == null && /[a-z]{2}/i.test(k)) missing.add(k); return fill(t ?? k.replace(/\|.*$/, ''), v); };
G.trAny = s => SV && s ? find(String(s)) ?? s : s;   // for a text that may be in Swedish already
G.num = s => G.lang === 'sv' ? String(s).replace('.', ',') : s;   // 4.5 is 4,5 in Swedish
if (SV) {                            // the page itself
  document.documentElement.lang = G.lang; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, n => /^(SCRIPT|STYLE)$/.test(n.parentNode.tagName) ? 2 : 1);
  for (let n; n = w.nextNode();) { const t = n.data.trim().replace(/\s+/g, ' '); if (/[a-z]{2}/i.test(t)) n.data = n.data.replace(/\S[^]*\S/, () => find(t) ?? t); }
  for (const a of ['aria-label', 'placeholder']) for (const e of document.querySelectorAll(`[${a}]`)) e.setAttribute(a, G.trAny(e.getAttribute(a)));
}
}
