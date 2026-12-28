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

export function timelineIndexForScroll(distance, travel, count) {
  return Math.max(0, Math.min(count - 1, Math.floor(distance / Math.max(1, travel) * count)));
}

export function timelineScrollTarget(index, travel, count) {
  return (index + .5) / count * travel;
}

export function initProcessTimeline(root, viewport = window.matchMedia('(max-width: 899px)')) {
  if (!root || root.dataset.timelineReady === 'true') return;
  const controls = root.querySelector('.step-controls');
  const copy = root.querySelector('.step-copy');
  if (!controls || !copy) return;
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  const wrapper = root.closest?.('[data-process-scroll]');
  const reduced = view.matchMedia?.('(prefers-reduced-motion: reduce)');
  const buttons = [...controls.querySelectorAll('button[aria-controls]')];
  const panels = buttons.map(button => doc.getElementById(button.getAttribute('aria-controls')));
  if (!buttons.length || panels.some(panel => !panel || !root.contains(panel))) return;
  let selected = 0;
  let flow = false;
  let travel = 0;
  let stickyTop = 0;
  let frame = 0;

  function positionPanels(vertical) {
    panels.forEach((panel, i) => {
      if (vertical) buttons[i].after(panel);
      else copy.append(panel);
    });
  }

  function setActive(index) {
    selected = index;
    buttons.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-expanded', String(flow || active));
      panels[i].hidden = !flow && !active;
    });
    controls.style.setProperty('--step-position', `${(index + .5) * 100 / buttons.length}%`);
  }

  function updateFromScroll() {
    frame = 0;
    if (!wrapper) return;
    let next = 0;
    if (flow) {
      const threshold = Math.max(stickyTop + 8, view.innerHeight * .35);
      buttons.forEach((button, i) => {
        if (button.getBoundingClientRect().top <= threshold) next = i;
      });
    } else {
      next = timelineIndexForScroll(stickyTop - wrapper.getBoundingClientRect().top, travel, buttons.length);
    }
    if (next !== selected) setActive(next);
  }

  function scheduleUpdate() {
    if (!frame) frame = view.requestAnimationFrame(updateFromScroll);
  }

  function selectStep(index) {
    setActive(index);
    if (!wrapper) return;
    const top = flow
      ? view.scrollY + buttons[index].getBoundingClientRect().top - Math.max(stickyTop + 8, view.innerHeight * .35) + 1
      : view.scrollY + wrapper.getBoundingClientRect().top - stickyTop + timelineScrollTarget(index, travel, buttons.length);
    // Match scroll and selection immediately; no wheel interception or scroll locking.
    view.scrollTo({top: Math.max(0, top), behavior: 'instant'});
  }

  function configure() {
    flow = false;
    positionPanels(viewport.matches);
    if (!wrapper) { setActive(selected); return; }
    stickyTop = (doc.querySelector('.site-header')?.getBoundingClientRect().height || 80) + 12;
    root.dataset.timelineMode = 'measure';
    wrapper.dataset.scrollMode = 'measure';
    wrapper.style.removeProperty('--timeline-height');
    let tallest = 0;
    const previous = selected;
    panels.forEach((panel, i) => {
      setActive(i);
      tallest = Math.max(tallest, root.offsetHeight);
    });
    flow = reduced?.matches || tallest > view.innerHeight - stickyTop - 20;
    root.dataset.timelineMode = flow ? 'flow' : 'sticky';
    wrapper.dataset.scrollMode = flow ? 'flow' : 'sticky';
    if (flow) positionPanels(true);
    else {
      travel = Math.max(720, Math.round(view.innerHeight * 1.65));
      wrapper.style.setProperty('--timeline-height', `${tallest}px`);
      wrapper.style.setProperty('--timeline-top', `${stickyTop}px`);
      wrapper.style.setProperty('--timeline-travel', `${travel}px`);
    }
    setActive(previous);
    updateFromScroll();
  }

  buttons.forEach((button, i) => {
    button.addEventListener('click', () => selectStep(i));
    button.addEventListener('keydown', event => {
      const next = timelineKeyIndex(event.key, i, buttons.length, viewport.matches || flow);
      if (next === undefined) return;
      event.preventDefault();
      selectStep(next);
      buttons[next].focus({preventScroll: true});
    });
  });
  viewport.addEventListener('change', configure);
  root.dataset.timelineReady = 'true';
  controls.hidden = false;
  configure();
  if (wrapper) {
    view.addEventListener('scroll', scheduleUpdate, {passive: true});
    let resizeFrame = 0;
    view.addEventListener('resize', () => {
      if (resizeFrame) view.cancelAnimationFrame(resizeFrame);
      resizeFrame = view.requestAnimationFrame(() => { resizeFrame = 0; configure(); });
    }, {passive: true});
    reduced?.addEventListener('change', configure);
    doc.fonts?.ready.then(configure);
  }
}
