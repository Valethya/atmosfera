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

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// The progress marker follows the actual scroll, not the selected label.
// Half-steps at each end give the first and last stage reading time.
export function timelinePosition(distance, travel, count) {
  return clamp(distance / Math.max(1, travel) * count - .5, 0, count - 1);
}

export function timelineIndexForScroll(distance, travel, count, previous = -1) {
  const position = timelinePosition(distance, travel, count);
  // A small deadband prevents flutter if a finger stops at a stage boundary.
  if (previous >= 0 && Math.abs(position - previous) < .56) return previous;
  return Math.round(position);
}

export function timelineScrollTarget(index, travel, count) {
  return (index + .5) / count * travel;
}

export function markerPercent(position, count) {
  return (clamp(position, 0, count - 1) + .5) * 100 / count;
}

export function flowPosition(tops, threshold) {
  for (let i = tops.length - 1; i >= 0; i--) {
    if (tops[i] <= threshold) {
      if (i === tops.length - 1) return i;
      return i + clamp((threshold - tops[i]) / Math.max(1, tops[i + 1] - tops[i]), 0, 1);
    }
  }
  return 0;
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
  let manualTarget = null;
  let manualTimeout = 0;
  let lastWidth = 0;
  let lastHeight = 0;
  let configured = false;

  // CSS small-viewport units do not change as mobile browser chrome hides
  // or reveals itself, unlike innerHeight during a touch scroll.
  let heightProbe;
  if (doc.createElement && doc.body) {
    heightProbe = doc.createElement('div');
    heightProbe.setAttribute('aria-hidden', 'true');
    heightProbe.style.cssText = 'position:fixed;inset:0 auto auto 0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    doc.body.append(heightProbe);
  }
  function stableHeight() {
    return heightProbe?.getBoundingClientRect().height || view.innerHeight;
  }
  function setProgress(position) {
    controls.style.setProperty('--step-position', `${markerPercent(position, buttons.length)}%`);
  }
  function setActive(index) {
    selected = index;
    buttons.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-expanded', String(flow || active));
      // In pinned mode, inactive panels stay in the grid's size calculation.
      // Only their visibility changes, so neither the control rail nor the
      // physical scroll track moves as the user passes a stage.
      panels[i].dataset.active = String(active);
      panels[i].setAttribute('aria-hidden', String(!flow && !active));
      panels[i].inert = !flow && !active;
    });
  }
  function stopManual() {
    manualTarget = null;
    if (manualTimeout) view.clearTimeout?.(manualTimeout);
    manualTimeout = 0;
  }
  function flowThreshold() {
    return stickyTop + controls.getBoundingClientRect().height + 20;
  }

  function updateFromScroll() {
    frame = 0;
    if (!wrapper) return;
    let position, next;
    if (flow) {
      position = flowPosition(panels.map(panel => panel.getBoundingClientRect().top), flowThreshold());
      next = Math.min(buttons.length - 1, Math.floor(position + .015));
    } else {
      const distance = stickyTop - wrapper.getBoundingClientRect().top;
      position = timelinePosition(distance, travel, buttons.length);
      next = timelineIndexForScroll(distance, travel, buttons.length, selected);
    }
    setProgress(position);
    if (manualTarget !== null) {
      if (Math.abs(view.scrollY - manualTarget) > 2) return;
      stopManual();
      // The exact manual target is already selected.
      return;
    }
    if (next !== selected) setActive(next);
  }

  function scheduleUpdate() {
    if (!frame) frame = view.requestAnimationFrame(updateFromScroll);
  }
  function interruptManual() {
    if (manualTarget !== null) {
      stopManual();
      scheduleUpdate();
    }
  }

  function selectStep(index) {
    if (!wrapper) {
      setActive(index);
      setProgress(index);
      return;
    }
    stopManual();
    const top = Math.max(0, flow
      ? view.scrollY + panels[index].getBoundingClientRect().top - flowThreshold() + 1
      : view.scrollY + wrapper.getBoundingClientRect().top - stickyTop + timelineScrollTarget(index, travel, buttons.length));
    setActive(index);
    // The destination content changes once; the marker then travels with the
    // native smooth scroll. Wheel/touch interaction always cancels the jump.
    if (!reduced?.matches && Math.abs(view.scrollY - top) > 2) {
      manualTarget = top;
      manualTimeout = view.setTimeout?.(() => { stopManual(); scheduleUpdate(); }, 1300) || 0;
    }
    view.scrollTo({top, behavior: reduced?.matches ? 'instant' : 'smooth'});
    scheduleUpdate();
  }

  function configure(force = false) {
    if (!wrapper) {
      setActive(selected);
      setProgress(selected);
      return;
    }
    const width = view.innerWidth || doc.documentElement?.clientWidth || 0;
    const height = stableHeight();
    // Ignore ordinary height-only changes from an expanding mobile URL bar.
    if (configured && !force && width === lastWidth && Math.abs(height - lastHeight) < 2) return;
    configured = true;
    lastWidth = width;
    lastHeight = height;
    stopManual();
    stickyTop = (doc.querySelector('.site-header')?.getBoundingClientRect().height || 80) + 12;
    wrapper.style.setProperty('--timeline-top', `${stickyTop}px`);
    wrapper.style.removeProperty('--timeline-height');
    // A single measurement of the shared grid captures the tallest content.
    root.dataset.timelineMode = 'measure';
    wrapper.dataset.scrollMode = 'measure';
    const tallest = root.offsetHeight;
    flow = Boolean(reduced?.matches || tallest > height - stickyTop - 20);
    root.dataset.timelineMode = flow ? 'flow' : 'sticky';
    wrapper.dataset.scrollMode = flow ? 'flow' : 'sticky';
    if (!flow) {
      travel = Math.max(1040, Math.round(height * 2.05));
      wrapper.style.setProperty('--timeline-height', `${tallest}px`);
      wrapper.style.setProperty('--timeline-travel', `${travel}px`);
    }
    setActive(selected);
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
  viewport.addEventListener('change', () => configure(true));
  root.dataset.timelineReady = 'true';
  controls.hidden = false;
  configure(true);
  if (wrapper) {
    view.addEventListener('scroll', scheduleUpdate, {passive: true});
    view.addEventListener('wheel', interruptManual, {passive: true});
    view.addEventListener('touchstart', interruptManual, {passive: true});
    view.addEventListener('pointerdown', interruptManual, {passive: true});
    view.addEventListener('scrollend', interruptManual);
    view.addEventListener('keydown', event => {
      if (['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(event.key) && !event.defaultPrevented) interruptManual();
    });
    let resizeFrame = 0;
    view.addEventListener('resize', () => {
      if (resizeFrame) view.cancelAnimationFrame(resizeFrame);
      resizeFrame = view.requestAnimationFrame(() => { resizeFrame = 0; configure(); });
    }, {passive: true});
    reduced?.addEventListener('change', () => configure(true));
    doc.fonts?.ready.then(() => configure(true));
  }
}
