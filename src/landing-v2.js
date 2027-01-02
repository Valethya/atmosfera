import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/kalnia/standard.css';
import './landing-v2.css';
import './self-hosted-font.css';
import './nav-gradient.css';
import './mobile-hero-tuning.css';
import './content-expansion.js';
import './projects.css';
import './typography.css';
import './typographic-parallax.css';
import './typographic-parallax.js';
import './process-timeline.css';
import './contact-closing.css';
import './section-headlines.css';
import './monochrome-motion.css';
import './monochrome-motion.js';
import './page-transition.css';
import './kinetic-cursor.css';
import { initKineticCursor } from './kinetic-cursor.js';
import { initPageInterference } from './page-transition.js';
import { initMenuTypography } from './menu-typography.js';
import { initSectionHeadlines } from './section-headlines.js';
import { initContactClosing } from './contact-closing.js';
import { initProcessTimeline } from './process-timeline.js';

initPageInterference();
initKineticCursor();
initProcessTimeline(document.querySelector('[data-process-timeline]'));
initContactClosing();
initSectionHeadlines();
const fitMenu = initMenuTypography();

const body = document.body;
const menuToggle = document.querySelector('.menu-toggle');
const menuOverlay = document.querySelector('.menu-overlay');
const menuLinks = document.querySelectorAll('.menu-link');

function setMenu(open) {
  body.classList.toggle('menu-open', open);
  menuToggle?.setAttribute('aria-expanded', String(open));
  menuOverlay?.setAttribute('aria-hidden', String(!open));
  if (open) fitMenu();
}
menuToggle?.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
menuLinks.forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && body.classList.contains('menu-open')) {
    setMenu(false);
    menuToggle?.focus();
  }
});

const reveals = document.querySelectorAll('.reveal, .headline-reveal');
// Headlines remain visible without JavaScript; only the enhanced observer
// marks them as waiting for their first appearance.
for (const element of reveals) {
  if (element.classList.contains('headline-reveal')) element.classList.add('is-waiting');
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  reveals.forEach(element => observer.observe(element));
} else reveals.forEach(element => element.classList.add('is-visible'));

requestAnimationFrame(() => {
  body.classList.add('loaded');
  for (const element of reveals) {
    const rect = element.getBoundingClientRect();
    if (rect.top < innerHeight && rect.bottom > 0) element.classList.add('is-visible');
  }
});
