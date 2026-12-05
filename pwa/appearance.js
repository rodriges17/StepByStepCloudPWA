// Apply before stylesheet loading to avoid flashing the wrong palette.
(() => {
  const scope = new URL('./', document.currentScript.src).pathname;
  const key = `step-by-step:appearance:${scope}:v1`;
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const standalone = matchMedia('(display-mode: standalone)');

  function syncThemeColor() {
    const light = root.dataset.theme === 'light';
    const playerMode = root.dataset.androidPlayer;
    let color = light ? '#f8f2ea' : '#17121f';
    if (light && playerMode) {
      color = getComputedStyle(root).getPropertyValue('--player-system-bar-bg').trim();
    }
    if (themeColor?.content !== color) themeColor?.setAttribute('content', color);
  }

  function apply(value) {
    const theme = value === 'light' ? 'light' : 'dark';
    root.dataset.theme = theme;
    syncThemeColor();
    return theme;
  }
  let stored; try { stored = localStorage.getItem(key); } catch { /* Keep dark default. */ }
  apply(stored);
  window.stepAppearance = Object.freeze({
    set(value) { const theme = apply(value); try { localStorage.setItem(key, theme); return true; } catch { return false; } },
    get() { return root.dataset.theme; },
    setPlayerMode(mode) {
      if (!standalone.matches || !/Android/i.test(navigator.userAgent) || window.stepNativePlayer) return;
      if (mode) root.dataset.androidPlayer = mode;
      else delete root.dataset.androidPlayer;
      syncThemeColor();
    }
  });
})();
