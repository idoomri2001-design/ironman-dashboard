// Moving between the pages, and starting up.
const lost = () => [el('h1', {}, 'הדף הזה לא כאן'), el('p.lead', {}, el('a', { href: '#/' }, 'חזרה ליומן'))];
const PAGES = { '': () => dayPage(), day: dayPage, month: monthPage, week: weekPage, anchor: anchorPage, own, books: shelf, book: bookPage, quotes, favorites, search, idea: ideaPage, t: thoughtPage, settings, guide };
const where = () => { const [, page = '', id] = location.hash.split('/'); try { return [page, id && decodeURIComponent(id)]; } catch { return [page]; } };
function tabOf(page, id) {
  if (['', 'day', 'month', 'week', 'anchor'].includes(page)) return '#/'; if (page === 'book') return '#/books';
  if (page !== 't') return '#/' + page;
  const t = Store.thought(id); return !t || isAnchor(t) ? '' : Store.book(t.book) ? '#/books' : placePage(t.book);
}

let shown = '', stale = false;
function render() {
  flush(); flush = () => {}; stale = false; shown = today();
  // Whoever stands on a button or in a field stays there after the page is drawn again.
  const at = document.activeElement, keep = at?.dataset?.keep, caret = keep && at.selectionStart != null ? [at.selectionStart, at.selectionEnd] : null;
  const [page, id] = where(), nodes = Object.hasOwn(PAGES, page) ? PAGES[page](id) : lost();
  $('#main').replaceChildren(...[nodes].flat(9).filter(Boolean)); showStatus(); carry();
  document.body.classList.toggle('inner', !!$('#main > .back')); document.body.dataset.page = page || 'home';
  const h = $('#main h1'); h?.setAttribute('tabindex', '-1'); document.title = page && h ? `${h.textContent} · מחשבות לעצמי` : 'מחשבות לעצמי';
  const tab = tabOf(page, id); document.querySelectorAll('.cover nav a, .extra a').forEach(a => a.getAttribute('href') === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (keep) { const e = $(`[data-keep="${CSS.escape(keep)}"]`); e?.focus({ preventScroll: true }); if (caret) e?.setSelectionRange?.(...caret); }
}
function carry() { Remind.note(); // on a wide screen the sentence is on the cover, beside every page
  const a = anchor(), c = $('#carry'); c.hidden = !a; c.replaceChildren(...(a ? [el('span', tongue(a.text), firstWords(a.text, 170)), el('small', {}, together(a))] : []));
}

// Each step remembers where it was scrolled to, so that going back returns to the same line.
history.scrollRestoration = 'manual';
let here = history.state?.n || 0; const spots = (() => { try { return JSON.parse(sessionStorage.getItem('thoughts:spots')) || {}; } catch { return {}; } })();
if (history.state?.n == null) history.replaceState({ n: 0 }, '');
const mark = () => { spots[here] = scrollY; try { sessionStorage.setItem('thoughts:spots', JSON.stringify(spots)); } catch {} };
addEventListener('hashchange', () => {
  mark(); const n = history.state?.n, fresh = n == null; if (fresh) history.replaceState({ n: ++here }, ''); else here = n;
  editing = choosing = renaming = adding = false; document.activeElement?.blur?.(); render(); turn(); scrollTo(0, fresh ? 0 : spots[here] || 0); arrive();
});
const arrive = () => (where()[0] === 'search' && !touch.matches ? $('.field') : $('#main h1'))?.focus({ preventScroll: true }); // a screen reader is told of the new page; at a computer, search is ready for typing
const go = h => { if (location.hash === h || (h === '#/' && !location.hash)) { render(); scrollTo(0, 0); } else location.hash = h; };
const leave = h => { history.replaceState({ n: here }, '', h); editing = choosing = false; render(); scrollTo(0, 0); arrive(); }; // the page left behind is gone
const back = href => el('a.back', { href, onclick: e => { if (here > 0) { e.preventDefault(); history.back(); } } }, icon('back'), 'חזרה');
function turn() { const m = $('#main'); m.classList.remove('turn'); void m.offsetWidth; m.classList.add('turn'); }
$('.skip').addEventListener('click', e => { e.preventDefault(); ($('#main h1') || $('#main')).focus(); });

// News from another device never pulls the page from under someone who is writing.
const FIELD = /^(TEXTAREA|INPUT|SELECT)$/, touch = matchMedia('(pointer: coarse)'); let typed = 0;
function busy() {
  if (editing || choosing || renaming || adding || $('dialog') || $('details.more[open]')) return true;
  const a = document.activeElement; return FIELD.test(a?.tagName) && (touch.matches || a.dataset.keep !== 'sheet' || Date.now() - typed < 12000);
}
const settle = () => { if (busy()) return; if (stale) { const y = scrollY; render(); scrollTo(0, y); } if (newer) renew(); };
addEventListener('input', () => { typed = Date.now(); }, true);
addEventListener('pointerdown', e => document.querySelectorAll('details.more[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
Store.onChange(why => { showStatus(); if (why === 'remote') { stale = true; settle(); } });
setInterval(() => { if (document.hidden) return; if (stale || newer) settle(); if (shown !== today() && !busy()) newDay(); }, 5000);
document.addEventListener('touchstart', () => {}, { passive: true }); // without this an iPhone does not show that something was touched
// While writing on the phone, the tabs step aside.
const writes = e => e.target.matches?.('textarea, input:not([type=radio], [type=checkbox], [type=file])'); let resting;
addEventListener('focusin', e => { if (writes(e)) { clearTimeout(resting); document.body.classList.add('typing'); } });
addEventListener('focusout', () => { resting = setTimeout(() => { document.body.classList.remove('typing'); settle(); }, 200); });
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); go('#/search'); arrive(); } });

// Leaving keeps the last words. Coming back on another day opens a new page.
addEventListener('pagehide', () => { flush(); mark(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { flush(); mark(); if (newer && !editing) renew(); return; }
  if (shown !== today()) newDay();
  look();
});
function newDay() { met = null; answered = ''; document.activeElement?.blur?.(); render(); if (where()[0] === '') { scrollTo(0, 0); gate(); } }

// The site opens from what is kept on the device. A newer version is fetched behind the page, and takes its place when nobody is in the middle of a sentence.
const version = $('meta[name=version]').content; let newer = false, looked = 0, look = () => {};
function renew() { newer = false; flush(); mark(); location.reload(); }
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', async () => { const kept = (await caches.keys()).map(k => +k.replace('thoughts-v', '') || 0); if (had && Math.max(...kept) > version) { newer = true; settle(); } });
  navigator.serviceWorker.register('sw.js').then(r => { look = () => { if (Date.now() - looked > 10 * 6e4) { looked = Date.now(); r?.update().catch(() => {}); } }; look(); }).catch(() => {});
}

render(); scrollTo(0, spots[here] || 0); gate(); Store.sync();
Store.rescue().then(n => { if (n) toast('המחברת שוחזרה מהעותק היומי שבמכשיר'); });
if (!touch.matches && where()[0] === '' && !$('dialog')) { const t = $('.sheet textarea'); t?.focus({ preventScroll: true }); t?.setSelectionRange(t.value.length, t.value.length); } // at a computer: open, and write
navigator.storage?.persist?.(); Remind.check();
