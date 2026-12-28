// Runs before anything is drawn: day or night, and the size of the text.
const Look = (() => {
  const root = document.documentElement, dark = matchMedia('(prefers-color-scheme: dark)'), KEY = 'thoughts:look';
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  // An iPhone keeps a text size for the whole system. A site opened from the home screen has to ask for it.
  function system() {
    if (!CSS.supports('font', '-apple-system-body') || !matchMedia('(pointer: coarse)').matches) return 1;
    root.style.font = '-apple-system-body'; const px = parseFloat(getComputedStyle(root).fontSize); root.style.font = '';
    return px > 8 ? Math.min(px / 17, 1.6) : 1;
  }
  function apply() {
    const { theme, size = 1 } = get(), night = theme ? theme === 'night' : dark.matches;
    root.dataset.theme = night ? 'night' : 'day';
    root.style.fontSize = Math.round(100 * system() * size) + '%';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', night ? '#18202b' : '#f7f0e3');
  }
  function set(change) { try { localStorage.setItem(KEY, JSON.stringify({ ...get(), ...change })); } catch {} apply(); }
  dark.addEventListener('change', apply);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) apply(); });
  addEventListener('storage', e => { if (e.key === KEY) apply(); });
  apply();
  return { get, set };
})();
