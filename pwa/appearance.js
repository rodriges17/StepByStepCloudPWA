// Apply before stylesheet loading to avoid flashing the wrong palette.
(() => {
  const scope = new URL('./', document.currentScript.src).pathname;
  const key = `step-by-step:appearance:${scope}:v1`;
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const standalone = matchMedia('(display-mode: standalone)');
  const installedAndroid = () => standalone.matches && /Android/i.test(navigator.userAgent) && !window.stepNativePlayer;
  let player;

  function opaqueColor(element, fallback) {
    if (!element) return fallback;
    const rgb = getComputedStyle(element).backgroundColor.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    return rgb ? '#' + rgb.slice(1).map(channel => Number(channel).toString(16).padStart(2, '0')).join('') : fallback;
  }

  function syncThemeColor() {
    const light = root.dataset.theme === 'light';
    let color = light ? '#f8f2ea' : '#17121f';
    if (light && installedAndroid()) {
      const active = player && !player.hidden;
      let top, bottom;
      if (active) {
        const immersive = player.classList.contains('is-immersive');
        const fullscreen = immersive || player.classList.contains('inline-fullscreen') || document.fullscreenElement === player;
        const menuVisible = !immersive || player.classList.contains('controls-visible');
        top = bottom = fullscreen && !menuVisible ? '#000000' : '#271e19';
      } else {
        const dialogs = [...document.querySelectorAll('dialog.screen-dialog[open]')];
        const screen = dialogs.at(-1);
        const background = opaqueColor(screen, '#f8f2ea');
        top = opaqueColor(screen ? screen.querySelector('.heading, .screen-header') : document.querySelector('.overview > .heading'), screen ? background : '#f1e7dd');
        bottom = opaqueColor(screen ? (screen.querySelector('.bottom-nav') ?? screen.querySelector('.save-footer')) : document.querySelector('body > .bottom-nav'), background);
      }
      // Chromium exposes one theme-color; request the status colour and paint
      // the two viewport safe areas separately where the browser exposes them.
      color = top;
      root.dataset.androidBars = '';
      root.style.setProperty('--android-status-bar-bg', top);
      root.style.setProperty('--android-navigation-bar-bg', bottom);
    } else {
      delete root.dataset.androidBars;
      root.style.removeProperty('--android-status-bar-bg');
      root.style.removeProperty('--android-navigation-bar-bg');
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
      if (!installedAndroid()) return;
      if (mode) root.dataset.androidPlayer = mode;
      else delete root.dataset.androidPlayer;
      syncThemeColor();
    }
  });
  document.addEventListener('DOMContentLoaded', () => {
    player = document.getElementById('playerScreen');
    const observer = new MutationObserver(syncThemeColor);
    if (player) observer.observe(player, {attributes: true, attributeFilter: ['hidden', 'class']});
    for (const dialog of document.querySelectorAll('dialog.screen-dialog')) {
      observer.observe(dialog, {attributes: true, attributeFilter: ['open', 'hidden', 'class']});
    }
    document.addEventListener('fullscreenchange', syncThemeColor);
    standalone.addEventListener?.('change', syncThemeColor);
    syncThemeColor();
  }, {once: true});
})();
