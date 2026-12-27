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

// Observe the lettering itself, not the generous space around the chapter.
if ('IntersectionObserver' in window &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (const heading of document.querySelectorAll('.studio .chapter')) {
    let ready = true;
    const lettering = heading.querySelector('strong');
    // A jump to the top can skip the observer’s entire visible range.
    window.addEventListener('scroll', () => {
      if (!ready && lettering.getBoundingClientRect().top >= window.innerHeight) {
        ready = true;
        heading.classList.remove('enter-chapter');
      }
    }, { passive: true });
    const chapterEntrance = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          // Rearm only once the lettering is entirely below the viewport.
          ready = entry.boundingClientRect.top >= (entry.rootBounds?.bottom ?? window.innerHeight);
          heading.classList.remove('enter-chapter');
        } else if (ready) {
          heading.classList.add('enter-chapter');
          ready = false;
        }
      }
    });
    chapterEntrance.observe(lettering);
  }
}
