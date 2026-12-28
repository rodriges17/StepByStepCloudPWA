// The first image tap arms a sequence. A button press always seeks immediately.
export function createSeekControls({stage, ready, singleTap, seekBy, onTap}) {
  const interval = 300;
  let series, flashTimer, tapTimer, feedbackTimer, active, visible = false;
  const buttons = [-1, 1].map(side => {
    const button = stage.ownerDocument.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-live', 'polite');
    button.className = 'player-seek-button';
    button.dataset.side = side < 0 ? 'left' : 'right';
    button.setAttribute('aria-label', side < 0 ? 'Im Video 5 Sekunden zurück' : '5 Sekunden vor');
    button.textContent = side < 0 ? '−5 s' : '+5 s';
    button.hidden = true;
    button.addEventListener('click', () => tap(side, true));
    stage.append(button);
    return button;
  });

  function paint(show = visible) {
    visible = show;
    for (const button of buttons) button.hidden = !visible && button !== active;
  }

  function resetFeedback() {
    clearTimeout(feedbackTimer);
    if (!active) return;
    active.textContent = active === buttons[0] ? '−5 s' : '+5 s';
    active.classList.remove('compact');
    clearTimeout(flashTimer);
    active.classList.remove('flashing');
    active = null;
    paint();
  }

  function cancel() {
    clearTimeout(tapTimer);
    series = null;
  }

  function finish() {
    const single = series?.seconds === 0;
    cancel();
    if (single) singleTap();
  }

  function tap(side, direct = false) {
    if (!ready()) return;
    const now = Date.now();
    const button = buttons[side < 0 ? 0 : 1];
    if (series && now - series.last > interval) finish();
    if (series && series.side !== side) cancel();
    if (active && active !== button) resetFeedback();
    const first = !series;
    series ??= {side, seconds:0};
    series.last = now;
    clearTimeout(tapTimer);
    // The exact 300 ms boundary still belongs to this series.
    tapTimer = setTimeout(finish, interval + 1);
    onTap();
    if (first && !direct) return;

    series.seconds += 5;
    seekBy(side * 5);
    active = button;
    button.textContent = (side < 0 ? '−' : '+') + series.seconds + ' s';
    button.classList.toggle('compact', series.seconds >= 100);
    paint();
    clearTimeout(flashTimer);
    button.classList.add('flashing');
    flashTimer = setTimeout(() => button.classList.remove('flashing'), 80);
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(resetFeedback, 700);
  }

  return {tap, paint, cancel, reset() { cancel(); resetFeedback(); }};
}
