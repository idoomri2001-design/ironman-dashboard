// Emphasis in the text: bold, underline, marker. The text itself stays plain; `marks` beside it says where: [from, to, 'b' | 'u' | 'h'].
// So searching, the Sheet and the widget read clean words, and an old text needs nothing.
const Marks = (() => {
  const KINDS = { b: 'b', u: 'u', h: 'span.hl' };
  function tidy(list, length = Infinity) { // in order, inside the text, and pieces that touch are one
    const out = [];
    for (const k in KINDS) {
      let last = null;
      for (const [a, b] of (list || []).filter(m => m[2] === k).map(([a, b]) => [Math.max(0, a), Math.min(length, b)]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0])) if (last && a <= last[1]) last[1] = Math.max(last[1], b); else out.push(last = [a, b, k]);
    }
    return out.sort((x, y) => x[0] - y[0]);
  }
  // The text changed in one place: what comes after it moves along. Writing inside a mark widens it, writing right after it does not.
  function follow(list, was, now, caret = now.length) {
    if (!list.length || was === now) return list;
    const least = Math.min(was.length, now.length); let end = 0, start = 0;
    while (end < Math.min(least, now.length - caret) && was.at(-1 - end) === now.at(-1 - end)) end++;
    while (start < least - end && was[start] === now[start]) start++;
    if (caret === now.length) while (end < least - start && was.at(-1 - end) === now.at(-1 - end)) end++;
    const to = was.length - end, by = now.length - was.length;
    return tidy(list.map(([a, b, k]) => [a >= to ? a + by : Math.min(a, start), b <= start ? b : b >= to ? b + by : start, k]), now.length);
  }
  const part = (list, from, to) => tidy((list || []).map(([a, b, k]) => [a - from, b - from, k]), to - from);
  const trimmed = (text, list) => { const from = text.length - text.trimStart().length, body = text.trim(); return { text: body, marks: part(list, from, from + body.length) }; };
  function toggle(list, a, b, kind) {
    const same = list.filter(m => m[2] === kind), rest = list.filter(m => m[2] !== kind);
    if (same.some(m => m[0] <= a && m[1] >= b)) return tidy([...rest, ...same.flatMap(([x, y]) => [[x, Math.min(y, a), kind], [Math.max(x, b), y, kind]])]);
    return tidy([...list, [a, b, kind]]);
  }
  // A stretch of text as nodes. `at` is where it begins in the whole text; `finds` are the words that were looked for, in the stretch itself.
  function set(text, list, at = 0, finds = []) {
    const here = (list || []).filter(([a, b]) => b > at && a < at + text.length).map(([a, b, k]) => [Math.max(0, a - at), Math.min(text.length, b - at), KINDS[k]]).filter(m => m[2]).concat(finds.map(([a, b]) => [a, b, 'mark']));
    if (!here.length) return [text];
    const cuts = [...new Set([0, text.length, ...here.flatMap(m => [m[0], m[1]])])].sort((a, b) => a - b);
    return cuts.slice(1).map((to, i) => here.filter(m => m[0] <= cuts[i] && m[1] >= to).reduce((node, m) => el(m[2], {}, node), text.slice(cuts[i], to)));
  }

  /* ---- while writing: a copy of the text behind the field sets its height, and shows the marks ---- */
  function field(area, marks) {
    let list = tidy(marks, area.value.length), was = area.value; const face = el('.face', { 'aria-hidden': 'true' }), box = el('.grow', {}, face, area);
    const draw = () => { face.replaceChildren(...set(area.value, list), '\n'); box.classList.toggle('marked', list.length > 0); };
    const changed = () => { list = follow(list, was, area.value, document.activeElement === area ? area.selectionEnd : undefined); was = area.value; draw(); };
    const told = () => { area.dispatchEvent(new Event('input', { bubbles: true })); place(); };
    area.addEventListener('input', changed); area.fit = changed; area.face = face;
    area.marks = () => list; area.setMarks = l => { list = tidy(l, area.value.length); draw(); };
    const chosen = () => { let a = area.selectionStart, b = area.selectionEnd; const s = area.value; while (a < b && /\s/.test(s[a])) a++; while (b > a && /\s/.test(s[b - 1])) b--; return [a, b]; };
    area.has = k => { const [a, b] = chosen(); return b > a && list.some(m => m[2] === k && m[0] <= a && m[1] >= b); };
    area.mark = k => { const [a, b] = chosen(); if (b > a) { list = toggle(list, a, b, k); draw(); told(); } };
    area.clean = () => { const [a, b] = chosen(); for (const k in KINDS) list = toggle(tidy([...list, [a, b, k]]), a, b, k); draw(); told(); };
    area.list = () => { // each chosen line becomes an item, or stops being one
      const s = area.value, from = s.lastIndexOf('\n', area.selectionStart - 1) + 1; let at = from; const lines = s.slice(from, area.selectionEnd).split('\n').map(l => { const x = [at, l]; at += l.length + 1; return x; }).filter(x => x[1].trim()), off = lines.every(x => /^• /.test(x[1]));
      for (const [i, l] of lines.reverse()) { if (!off && /^• /.test(l)) continue; const before = area.value; area.setRangeText(off ? '' : '• ', i, off ? i + 2 : i, 'preserve'); list = follow(list, before, area.value, off ? i : i + 2); was = area.value; }
      draw(); told();
    };
    area.addEventListener('keydown', e => { const k = { KeyB: 'b', KeyU: 'u', KeyH: 'h' }[e.code]; if (k && (e.metaKey || e.ctrlKey) && !e.altKey && e.shiftKey === (k === 'h')) { e.preventDefault(); area.mark(k); } });
    draw(); return box;
  }

  /* ---- the bar: there only while words are chosen. Above them; on a phone, where the system has a menu of its own there, above the keyboard ---- */
  let bar, area; const phone = matchMedia('(pointer: coarse)');
  const TOOLS = [['b', 'הדגשה', () => area.mark('b')], ['u', 'קו מתחת', () => area.mark('u')], ['h', 'מרקר', () => area.mark('h')], ['list', 'רשימה', () => area.list()], ['clean', 'ניקוי הסימון', () => area.clean()]];
  function make() {
    bar = el('section.format', { 'aria-label': 'סימון המילים שנבחרו', hidden: true, onpointerdown: e => e.preventDefault(), onmousedown: e => e.preventDefault() }, TOOLS.map(([k, label, act]) => button(icon(k === 'h' ? 'marker' : k), () => { act(); area.focus({ preventScroll: true }); }, 'icon', { 'aria-label': label, title: label, 'data-kind': k })));
    document.body.append(bar);
  }
  function spot(offset) { // where a letter stands on the screen, by the copy
    const walk = document.createTreeWalker(area.face, NodeFilter.SHOW_TEXT); let n, left = offset;
    while ((n = walk.nextNode())) { if (left < n.length) { const r = document.createRange(); r.setStart(n, left); r.setEnd(n, left + 1); return r.getBoundingClientRect(); } left -= n.length; }
    return area.getBoundingClientRect();
  }
  function place() {
    const a = document.activeElement, on = a?.mark && a.selectionEnd > a.selectionStart; if (!on) { if (bar) bar.hidden = true; return; }
    area = a; if (!bar) make(); bar.hidden = false;
    for (const b of bar.children) if (b.dataset.kind.length === 1) b.setAttribute('aria-pressed', String(area.has(b.dataset.kind)));
    const v = visualViewport, w = bar.offsetWidth, h = bar.offsetHeight, top = v.offsetTop, low = top + v.height, p = spot(area.selectionStart), q = spot(area.selectionEnd - 1); let x, y;
    if (phone.matches) { x = v.offsetLeft + (v.width - w) / 2; y = low - h - 10; const tabs = $('.cover nav')?.getBoundingClientRect(); if (tabs && tabs.top > innerHeight / 2 && tabs.top < low) y = tabs.top - h - 10; if (q.bottom + 20 > y) y = top + 8 + (parseFloat(getComputedStyle(bar).getPropertyValue('--safe')) || 0); /* never over the chosen words */ }
    else { x = (p.left + p.right + q.left + q.right) / 4 - w / 2; y = p.top - h - 8; if (y < top + 8) y = Math.min(q.bottom + 8, low - h - 8); }
    bar.style.left = `${Math.max(8, Math.min(x, innerWidth - w - 8))}px`; bar.style.top = `${y}px`;
  }
  for (const e of ['selectionchange', 'focusin', 'focusout', 'keyup', 'pointerup']) document.addEventListener(e, () => setTimeout(place));
  addEventListener('scroll', place, { passive: true }); for (const e of ['resize', 'scroll']) visualViewport?.addEventListener(e, place);
  return { tidy, follow, part, trimmed, toggle, set, field };
})();
