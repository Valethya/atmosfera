// Adapted from codex/servicios-y-proceso: a single set of six interactive
// project stages, with the same selected panel on desktop and mobile.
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

export function initProcessTimeline(root, viewport = window.matchMedia('(max-width: 899px)')) {
  if (!root || root.dataset.timelineReady === 'true') return;
  const controls = root.querySelector('.step-controls');
  const copy = root.querySelector('.step-copy');
  if (!controls || !copy) return;
  const buttons = [...controls.querySelectorAll('button[aria-controls]')];
  const panels = buttons.map(button => root.ownerDocument.getElementById(button.getAttribute('aria-controls')));
  if (!buttons.length || panels.some(panel => !panel || !root.contains(panel))) return;
  let selected = 0;

  function positionPanels() {
    panels.forEach((panel, i) => {
      if (viewport.matches) buttons[i].after(panel);
      else copy.append(panel);
    });
  }

  function selectStep(index, reveal = true) {
    selected = index;
    buttons.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-expanded', String(active));
      panels[i].hidden = !active;
    });
    controls.style.setProperty('--step-position', `${(index + .5) * 100 / buttons.length}%`);
    if (viewport.matches && reveal) {
      const top = buttons[index].getBoundingClientRect().top;
      const bottom = panels[index].getBoundingClientRect().bottom;
      const view = root.ownerDocument.defaultView;
      const header = root.ownerDocument.querySelector('.site-header')?.getBoundingClientRect().height || 80;
      if (top < header + 8 || bottom > view.innerHeight - 16) {
        buttons[index].scrollIntoView({block: 'start', behavior: 'instant'});
      }
    }
  }

  buttons.forEach((button, i) => {
    button.addEventListener('click', () => selectStep(i));
    button.addEventListener('keydown', event => {
      const next = timelineKeyIndex(event.key, i, buttons.length, viewport.matches);
      if (next === undefined) return;
      event.preventDefault();
      selectStep(next);
      buttons[next].focus({preventScroll: true});
    });
  });
  viewport.addEventListener('change', () => {
    positionPanels();
    selectStep(selected, false);
  });
  positionPanels();
  selectStep(0, false);
  root.dataset.timelineReady = 'true';
  controls.hidden = false;
}
