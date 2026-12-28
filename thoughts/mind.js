// Finds which thoughts are close to each other, and which book a loose leaf may belong to.
// Everything runs on the device: no text is sent anywhere to be analysed.
const Mind = (() => {
  const FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
  const STOP = new Set(('אני אתה את הוא היא אנחנו הם הן זה זאת זו אלה אלו של על אל עם בלי כי אם או גם רק לא כן יש אין היה היתה הייתה היו יהיה תהיה להיות ' +
    'מה מי איך למה מתי איפה איזה כמה כל כמו אבל אז עוד כבר מאוד יותר פחות לי לך לו לה לנו להם אותי אותו אותה אותם שלי שלו שלה שלך שלנו שלהם ממני ממנו אחרי לפני בין תוך ' +
    'עד מן כאשר כש אולי פשוט באמת משהו מישהו דבר דברים אפשר צריך רוצה יכול כדי הזה הזאת האם אחד אחת שני תמיד בעצם כאן שם היום עכשיו').split(' ').map(fold));
  function fold(s) { return s.toLowerCase().normalize('NFC').replace(/[\u0591-\u05C7]/g, '').replace(/[ךםןףץ]/g, c => FINAL[c]); }

  // A light Hebrew stemmer: takes off the attached letters (ו, ה, ב...) and the common endings.
  function stem(w) {
    for (let i = 0; i < 2 && w.length > 3 && /^[והבלמשכ]/.test(w); i++) w = w.slice(1);
    if (w.length > 4) w = w.replace(/(ימ|ות|יי|יו|ית)$/, '');
    if (w.length > 3) w = w.replace(/[היתו]$/, '');
    return w;
  }
  function words(s) {
    return fold(s.replace(/https?:\/\/\S+/g, ' ')).split(/[^\p{L}\p{N}]+/u)
      .filter(w => w.length > 1 && !STOP.has(w)).map(stem).filter(w => w.length > 1);
  }
  const bag = s => { const m = new Map(); for (const w of words(s)) m.set(w, (m.get(w) || 0) + 1); return m; };
  const textOf = t => `${t.text} ${t.urlTitle || ''}`;

  function weigher(bags) {
    const df = new Map();
    for (const b of bags) for (const w of b.keys()) df.set(w, (df.get(w) || 0) + 1);
    return w => Math.log(1 + (bags.length + 1) / ((df.get(w) || 0) + 1));
  }
  function cosine(a, b, idf) {
    let dot = 0, na = 0, nb = 0, shared = 0;
    const v = (n, w) => (1 + Math.log(n)) * idf(w);
    for (const [w, n] of a) { const x = v(n, w); na += x * x; if (b.has(w)) { dot += x * v(b.get(w), w); shared++; } }
    for (const [w, n] of b) nb += v(n, w) ** 2;
    return { score: dot ? dot / Math.sqrt(na * nb) : 0, shared };
  }

  function echoes(t, all, max = 3) {
    const others = all.filter(o => o.id !== t.id), bags = others.map(o => bag(textOf(o))), me = bag(textOf(t)), idf = weigher([me, ...bags]);
    return others.map((o, i) => ({ o, ...cosine(me, bags[i], idf) }))
      .filter(x => x.score > .09 && (x.shared > 1 || x.score > .2)).sort((a, b) => b.score - a.score).slice(0, max).map(x => x.o);
  }

  // A book is known by its question, its starting words, and what was already put in it. So it learns with use.
  function suggest(t, books, all) {
    const me = new Set(words(textOf(t))); if (!me.size) return null;
    const scored = books.map(b => {
      const core = new Set(words(`${b.question} ${b.words || ''}`)), inside = all.filter(o => o.book === b.id && o.id !== t.id).map(o => new Set(words(textOf(o))));
      let s = 0;
      for (const w of me) { if (core.has(w)) s += 2; const n = inside.filter(x => x.has(w)).length; if (n) s += 1 + n / inside.length; }
      return { b, s };
    }).sort((x, y) => y.s - x.s);
    return scored[0] && scored[0].s >= 2 && scored[0].s > (scored[1]?.s || 0) ? scored[0].b : null;
  }
  return { fold, echoes, suggest };
})();
