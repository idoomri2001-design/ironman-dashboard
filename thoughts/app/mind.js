// Finds what is close to what. Everything runs on the device: no text is sent anywhere to be analysed.
const Mind = (() => {
  const FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  // One letter at a time, so that a place in the folded text is known in the original too.
  const foldChar = c => { const l = c.toLowerCase().normalize('NFC'); return /[\u0591-\u05C7\u200e\u200f]/.test(l) ? '' : FINAL[l] || l; };
  const fold = s => Array.from(s, foldChar).join('');
  const STOP = new Set(('אני אתה את הוא היא אנחנו הם הן זה זאת זו אלה אלו של על אל עם בלי כי אם או גם רק לא כן יש אין היה היתה הייתה היו יהיה תהיה להיות ' +
    'מה מי איך למה מתי איפה איזה כמה כל כמו אבל אז עוד כבר מאוד יותר פחות לי לך לו לה לנו להם אותי אותו אותה אותם שלי שלו שלה שלך שלנו שלהם ממני ממנו אחרי לפני בין תוך ' +
    'עד מן כאשר כש אולי פשוט באמת משהו מישהו דבר דברים אפשר צריך רוצה יכול כדי הזה הזאת האם אחד אחת שני תמיד בעצם כאן שם היום עכשיו').split(' ').map(fold));

  /* ---- words ---- */
  // A light Hebrew stemmer: takes off the attached letters (ו, ה, ב...) and the common endings.
  function stem(w) {
    for (let i = 0; i < 2 && w.length > 3 && /^[והבלמשכ]/.test(w); i++) w = w.slice(1);
    if (w.length > 4) w = w.replace(/(ימ|ות|יי|יו|ית)$/, '');
    if (w.length > 3) w = w.replace(/[היתו]$/, '');
    return w;
  }
  const tokens = s => [...s.matchAll(/[\p{L}\p{N}]+/gu)];
  const bags = new Map();
  function bag(text) {
    let b = bags.get(text); if (b) return b;
    b = { words: new Map(), ideas: new Set(ideas(text)) };
    for (const [w] of tokens(fold(text.replace(/https?:\/\/\S+/g, ' ')))) if (w.length > 1 && !STOP.has(w)) { const s = stem(w); if (s.length > 1) b.words.set(s, (b.words.get(s) || 0) + 1); }
    if (bags.size > 5000) bags.clear(); bags.set(text, b); return b;
  }
  const textOf = t => `${t.text} ${t.urlTitle || ''} ${t.by || ''}`;

  /* ---- ideas ---- */
  const exact = new Map(), whole = new Map(), begins = new Map(), never = new Map(), phrases = [];
  const add = (m, k, name) => m.set(k, [...(m.get(k) || []), name]);
  for (const [name, list] of Object.entries(CONCEPTS)) for (const raw of list.split(', ')) {
    const w = fold(raw);
    if (w[0] === '!') add(never, w.slice(1), name); else if (w[0] === '=') add(whole, w.slice(1), name); else if (/[^\p{L}*]/u.test(w)) phrases.push([w, name]); else if (w.endsWith('*')) add(begins, w.slice(0, -1), name); else add(exact, w, name);
  }
  function ideasOfWord(w) {
    const out = new Set(whole.get(w) || []);
    for (let i = 0; i < 4 && w.length - i > 1; i++) { // as it is, then without the attached letters
      const c = w.slice(i); if (i && c.length < 3) break;
      for (const n of exact.get(c) || []) out.add(n);
      for (let l = 3; l <= c.length; l++) for (const n of begins.get(c.slice(0, l)) || []) out.add(n);
      if (!/[והבלמשכ]/.test(w[i])) break;
    }
    for (const n of never.get(w) || []) out.delete(n);
    return out;
  }
  const edge = (s, i) => i < 0 || i >= s.length || !/[\p{L}\p{N}]/u.test(s[i]);
  function phrasesIn(s, name) {
    const out = [];
    for (const [p, n] of phrases) if (!name || n === name) for (let i = s.indexOf(p); i > -1; i = s.indexOf(p, i + 1)) if (edge(s, i + p.length) && (edge(s, i - 1) || /[והבלמשכ]/.test(s[i - 1]) && edge(s, i - 2))) out.push([i, i + p.length, n]);
    return out;
  }
  // The ideas a text speaks of, in the order it comes to them.
  function ideas(text) {
    const s = fold(text), at = new Map(), put = (n, i) => { if (!at.has(n) || at.get(n) > i) at.set(n, i); };
    for (const m of tokens(s)) for (const n of ideasOfWord(m[0])) put(n, m.index);
    for (const [i, , n] of phrasesIn(s)) put(n, i);
    return [...at].sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  const about = t => [...new Set([...(t.idea ? [t.idea] : []), ...bag(textOf(t)).ideas])];

  /* ---- where in the text ---- */
  function places(text, find) { // [from, to] in the original text, for what `find` marks in the folded one
    const map = []; let s = ''; let i = 0;
    for (const c of text) { const f = foldChar(c); for (const x of f) { map.push(i); s += x; } i += c.length; }
    return find(s).map(([a, b]) => [map[a], b < map.length ? map[b] : text.length]).sort((a, b) => a[0] - b[0]);
  }
  const whereWords = parts => text => places(text, s => parts.flatMap(p => { const out = []; for (let i = s.indexOf(p); i > -1; i = s.indexOf(p, i + p.length)) out.push([i, i + p.length]); return out; }));
  const whereIdea = name => text => places(text, s => [...tokens(s).filter(m => ideasOfWord(m[0]).has(name)).map(m => [m.index, m.index + m[0].length]), ...phrasesIn(s, name)]);

  /* ---- closeness ---- */
  const COMMON = new Set(['עבודה', 'משפחה', 'כסף', 'חברות', 'זמן', 'חיים', 'דרך', 'מנוחה']); // said of everything, so they weigh less
  const df = (all, pick) => { const m = new Map(); for (const b of all) for (const w of pick(b)) m.set(w, (m.get(w) || 0) + 1); return w => Math.log(1 + (all.length + 1) / ((m.get(w) || 0) + 1)); };
  function closeness(me, others) {
    const all = [me, ...others], word = df(all, b => b.words.keys()), rare = df(all, b => b.ideas), idea = n => rare(n) * (COMMON.has(n) ? .5 : 1), v = (n, w) => (1 + Math.log(n)) * word(w);
    const size = b => { let n = 0; for (const [w, c] of b.words) n += v(c, w) ** 2; return Math.sqrt(n) || 1; }, weigh = s => { let n = 0; for (const i of s) n += idea(i) ** 2; return Math.sqrt(n) || 1; };
    const mine = size(me), mineIdeas = weigh(me.ideas);
    return others.map(b => {
      let dot = 0, shared = 0, both = 0, common = 0;
      for (const [w, n] of me.words) if (b.words.has(w)) { dot += v(n, w) * v(b.words.get(w), w); shared++; }
      for (const i of me.ideas) if (b.ideas.has(i)) { both += idea(i) ** 2; common++; }
      return { score: dot / (mine * size(b)) + .55 * both / (mineIdeas * weigh(b.ideas)), shared, common };
    });
  }
  function echoes(t, all, max = 3, least = .16) {
    const others = all.filter(o => o.id !== t.id), near = closeness(bag(textOf(t)), others.map(o => bag(textOf(o))));
    return others.map((o, i) => ({ o, ...near[i] })).filter(x => x.score > least && (x.common > 0 || x.shared > 1)).sort((a, b) => b.score - a.score).slice(0, max).map(x => x.o);
  }

  return { fold, stem, ideas, about, echoes, whereWords, whereIdea, tokens };
})();
