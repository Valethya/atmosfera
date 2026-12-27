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

// Prepare offscreen headings before their first visible frame, including anchor jumps.
const chapters = [...document.querySelectorAll('.studio .chapter')].map(heading => ({
  heading,
  lettering: heading.querySelector('strong'),
}));

function syncChapters() {
  const positions = chapters.map(({ lettering }) => lettering.getBoundingClientRect());
  chapters.forEach(({ heading }, index) => {
    const { top, bottom } = positions[index];
    if (top >= window.innerHeight) {
      heading.classList.remove('enter-chapter');
      heading.classList.add('waiting-chapter');
    } else if (bottom <= 0) {
      heading.classList.remove('waiting-chapter', 'enter-chapter');
    } else {
      heading.classList.replace('waiting-chapter', 'enter-chapter');
    }
  });
}

syncChapters();
window.addEventListener('scroll', syncChapters, { passive: true });
window.addEventListener('resize', syncChapters);
window.addEventListener('pageshow', syncChapters);
