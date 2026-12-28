export function timelineKeyIndex(key, index, count, mobile) {
  const last = count - 1;
  switch (key) {
    case 'ArrowDown': return mobile ? Math.min(index + 1, last) : undefined;
    case 'ArrowUp': return mobile ? Math.max(index - 1, 0) : undefined;
    case 'ArrowRight': return Math.min(index + 1, last);
    case 'ArrowLeft': return Math.max(index - 1, 0);
    case 'Home': return 0;
    case 'End': return last;
    default: return undefined;
  }
}

export function initProcessTimeline(root, viewport = root?.ownerDocument.defaultView?.matchMedia?.('(max-width: 899px)')) {
  if (!root || root.dataset.timelineReady === 'true') return;
  const controls = root.querySelector('.step-controls');
  const copy = root.querySelector('.step-copy');
  if (!controls || !copy) return;
  const doc = root.ownerDocument;
  const buttons = [...controls.querySelectorAll('button[aria-controls]')];
  const panels = buttons.map(button => doc.getElementById(button.getAttribute('aria-controls')));
  if (!buttons.length || panels.some(panel => !panel || !copy.contains(panel))) return;

  function selectStep(index) {
    buttons.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-expanded', String(active));
      // Keep the intrinsic size of every panel in the shared grid, but only
      // allow the manually selected panel to be visible and accessible.
      panels[i].dataset.active = String(active);
      panels[i].setAttribute('aria-hidden', String(!active));
      panels[i].inert = !active;
    });
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => selectStep(index));
    button.addEventListener('keydown', event => {
      const next = timelineKeyIndex(event.key, index, buttons.length, viewport?.matches);
      if (next === undefined) return;
      event.preventDefault();
      selectStep(next);
      buttons[next].focus({preventScroll: true});
    });
  });
  selectStep(0);
  root.dataset.timelineReady = 'true';
  controls.hidden = false;
}
