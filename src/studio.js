const controls = document.querySelector('.step-controls');
const buttons = [...controls.querySelectorAll('button')];
const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));

const copy = document.querySelector('.step-copy');
const mobile = window.matchMedia('(max-width: 800px)');

function positionPanels() {
  panels.forEach((panel, i) => {
    if (mobile.matches) buttons[i].after(panel);
    else copy.append(panel);
  });
}

function selectStep(index, reveal = true) {
  buttons.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(index === i));
    button.setAttribute('aria-expanded', String(index === i));
    panels[i].hidden = index !== i;
  });
  controls.style.setProperty('--step', index);
  if (mobile.matches && reveal) {
    const top = buttons[index].getBoundingClientRect().top;
    const bottom = panels[index].getBoundingClientRect().bottom;
    if (top < 80 || bottom > window.innerHeight - 16) {
      buttons[index].scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }
}

buttons.forEach((button, i) => {
  button.addEventListener('click', () => selectStep(i));
  button.addEventListener('keydown', event => {
    const target = {
      ArrowDown: mobile.matches ? Math.min(i + 1, buttons.length - 1) : undefined,
      ArrowUp: mobile.matches ? Math.max(i - 1, 0) : undefined,
      ArrowRight: Math.min(i + 1, buttons.length - 1),
      ArrowLeft: Math.max(i - 1, 0),
      Home: 0,
      End: buttons.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    selectStep(target);
    buttons[target].focus();
  });
});
mobile.addEventListener('change', positionPanels);
positionPanels();
selectStep(0, false);
controls.hidden = false;

// Animate each item once as it enters view. Content stays visible without JS.
if ('IntersectionObserver' in window) {
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entrance.unobserve(entry.target);
      if (!mobile.matches || entry.boundingClientRect.top < 0) continue;
      entry.target.classList.add('arrive');
      setTimeout(() => entry.target.classList.remove('arrive'), 650);
    }
  });
  document.querySelectorAll('.showcase .sample, .service-copy').forEach(item => entrance.observe(item));
}

// Couple the two halves to the same scroll position in both directions.
const offerHeading = document.getElementById('offer-title');
if (offerHeading) {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  let pending = false;
  function updateArrival() {
    pending = false;
    if (!motion.matches) return;
    const rect = offerHeading.getBoundingClientRect();
    const center = (rect.top + rect.height / 2) / window.innerHeight;
    // Start near the bottom and settle at 65% of viewport height.
    const progress = Math.max(0, Math.min(1, (1.05 - center) / .4));
    const arrival = String(progress * progress * (3 - 2 * progress));
    if (offerHeading.style.getPropertyValue('--arrival') !== arrival) {
      offerHeading.style.setProperty('--arrival', arrival);
    }
  }
  function scheduleArrival() {
    if (pending || !motion.matches) return;
    pending = true;
    requestAnimationFrame(updateArrival);
  }
  window.addEventListener('scroll', scheduleArrival, { passive: true });
  window.addEventListener('resize', scheduleArrival);
  window.addEventListener('pageshow', scheduleArrival);
  motion.addEventListener('change', updateArrival);
  updateArrival();
}
