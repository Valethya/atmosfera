/* A finite intro, with a static fallback and normal anchor navigation.
   No animation loop runs while the page is idle. */
import { onStableViewportResize, stableViewportSize } from './stable-viewport.js';
import { initHeroActionMotion } from './hero-action-motion.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('[data-kinetic-hero]');
if (hero) {
  const stage = hero.querySelector('.kinetic-stage');
  const title = hero.querySelector('.kinetic-wordmark');
  const nav = hero.querySelector('.kinetic-actions');
  const skip = hero.querySelector('.kinetic-skip');
  const links = [...nav.querySelectorAll('a')];
  let timer = 0, fitFrame = 0;

  function fitTitle() {
    fitFrame = 0;
    const fontSize = parseFloat(getComputedStyle(title).fontSize);
    const lineWidth = Math.max(...[...title.children].map(el => el.getBoundingClientRect().width));
    const height = title.getBoundingClientRect().height;
    if (!(fontSize > 0 && lineWidth > 0 && stage.clientWidth > 0)) return;
    const widthFit = fontSize * stage.clientWidth * .985 / lineWidth;
    const heightFit = hero.classList.contains('motion-enhanced') && height > 0
      ? fontSize * stage.clientHeight * .53 / height
      : widthFit;
    const size = Math.min(widthFit, heightFit);
    if (Math.abs(size - fontSize) > .25 && Number.isFinite(size)) title.style.setProperty('--kinetic-fit', size.toFixed(2) + 'px');
  }
  function requestFit() { if (!fitFrame) fitFrame = requestAnimationFrame(fitTitle); }
  function unlock() {
    nav.removeAttribute('inert');
    links.forEach(link => link.removeAttribute('tabindex'));
    skip.hidden = true;
  }
  function finish(focus = false) {
    clearTimeout(timer);
    hero.classList.remove('motion-playing');
    hero.classList.add('motion-complete');
    unlock();
    if (focus) links[0]?.focus({preventScroll:true});
  }
  function staticMode() {
    clearTimeout(timer);
    hero.classList.remove('motion-playing','motion-enhanced','motion-complete');
    unlock();
    requestFit();
  }
  function start() {
    // Deep links and visitors using reduced motion always get immediate access.
    if (reduced.matches || (location.hash && location.hash !== '#home') || scrollY > 10) return staticMode();
    hero.classList.add('motion-enhanced','motion-playing');
    nav.setAttribute('inert','');
    links.forEach(link => link.tabIndex = -1);
    skip.hidden = false;
    requestFit();
    timer = setTimeout(() => finish(), 3500);
  }
  skip.addEventListener('click', () => finish(true));
  // Leaving the first screen early must not replay an intro when scrolling back.
  addEventListener('scroll', () => {
    if (hero.classList.contains('motion-playing') && scrollY > hero.offsetHeight * .4) finish();
  }, {passive:true});
  reduced.addEventListener('change', () => {
    if (reduced.matches) staticMode();
  });
  onStableViewportResize(requestFit);
  document.fonts?.ready.then(requestFit);
  document.fonts?.addEventListener?.('loadingdone', requestFit);
  start();
  initHeroActionMotion(hero);
  requestFit();
}


// Show the constellation only after the visitor has left the hero.
// Use the existing stars in their resting navigation state when returning;
// the first-run animation is deliberately not replayed.
const backTop = document.querySelector('[data-back-top]');
if (hero && backTop) {
  const contactCTA = document.querySelector('.contact-closing-bottom .contact-start');
  let topFrame = 0;
  function fitBackTop() {
    topFrame = 0;
    const show = hero.getBoundingClientRect().bottom <= 0;
    if (backTop.hidden === show) backTop.hidden = !show;
    if (!show || !contactCTA) return;
    // Lift only when the fixed button would overlap the contact CTA. This
    // keeps the principal conversion action unobstructed on compact screens.
    const button = backTop.getBoundingClientRect();
    const cta = contactCTA.getBoundingClientRect();
    const currentLift = parseFloat(backTop.style.getPropertyValue('--back-top-lift')) || 0;
    const baseBottom = button.bottom + currentLift;
    const overlapsX = button.left < cta.right + 8 && button.right > cta.left - 8;
    const overlapsY = baseBottom > cta.top - 8 && baseBottom - button.height < cta.bottom + 8;
    const lift = overlapsX && overlapsY ? Math.max(0,baseBottom - cta.top + 12) : 0;
    backTop.style.setProperty('--back-top-lift',lift.toFixed(1)+'px');
  }
  function requestBackTop() { if (!topFrame) topFrame = requestAnimationFrame(fitBackTop); }
  backTop.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== '#home') history.pushState(null,'','#home');
    if (!hero.hasAttribute('tabindex')) {
      hero.tabIndex = -1;
      hero.addEventListener('blur', () => hero.removeAttribute('tabindex'), {once:true});
    }
    hero.focus({preventScroll:true});
    scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  });
  addEventListener('scroll',requestBackTop,{passive:true});
  addEventListener('resize',requestBackTop,{passive:true});
  addEventListener('pageshow',requestBackTop);
  requestBackTop();
}

// Service titles and their real website captures move on independent planes.
// Native disclosures remain usable with JavaScript disabled.
const serviceRows = [...document.querySelectorAll('[data-kinetic-service]')];
for (const row of serviceRows) {
  const details = row.querySelector('details');
  const summary = row.querySelector('summary');
  const close = row.querySelector('.kinetic-service-close');
  if (close) close.hidden = false;
  close?.addEventListener('click', () => {
    details.open = false;
    summary.focus({preventScroll:true});
  });
  details.addEventListener('keydown', event => {
    if (event.key === 'Escape' && details.open) {
      details.open = false;
      summary.focus({preventScroll:true});
    }
  });
}
// The sequence is controlled by scroll rather than by a timer:
// readable title → image enters from below → title traverses the image plane.
const clamp01 = n => Math.max(0,Math.min(1,n));
const smooth = n => { const x = clamp01(n); return x*x*(3-2*x); };
let scrollFrame = 0, titleFrame = 0;

function fitServiceTitles() {
  titleFrame = 0;
  const mobile = innerWidth < 760;
  const measures = serviceRows.map(row => {
    const title = row.querySelector('.kinetic-service-title');
    const fontSize = parseFloat(getComputedStyle(title).fontSize);
    const textWidth = title.offsetWidth;
    const available = row.clientWidth;
    if (!(fontSize > 0 && textWidth > 0 && available > 0)) return null;
    // Let each title fill the available width without cutting off the first state.
    // The cap protects short titles from becoming disproportionately tall.
    const cap = Math.min(available * (mobile ? .255 : .225), mobile ? 130 : 224);
    return [title, Math.min(cap, fontSize * available * .98 / textWidth)];
  }).filter(Boolean);
  for (const [title,size] of measures) {
    if (Number.isFinite(size)) title.style.setProperty('--service-title-fit',size.toFixed(2)+'px');
  }
  requestServices();
}

function renderServices() {
  scrollFrame = 0;
  const h = stableViewportSize().height;
  const mobile = innerWidth < 760;
  const positions = serviceRows.map((row,i) => {
    const rect = row.getBoundingClientRect();
    const isOpen = row.querySelector('details').open;
    const progress = clamp01((h * .94 - rect.top) / Math.max(h * .94 + rect.height * .65,1));
    const titleReveal = smooth(progress / .075);
    // The title has its own readable beat. Only then does the image arrive.
    const imageReveal = smooth((progress - .22) / .21);
    const traverse = smooth((progress - .31) / .61);
    const direction = i % 2 ? -1 : 1;
    const x = direction * rect.width * (mobile ? .53 : .40) * traverse;
    const y = (1 - imageReveal) * (mobile ? 85 : 136) - traverse * (mobile ? 12 : 28);
    return [row, reduced.matches ? 0 : x,
      reduced.matches || isOpen ? 0 : y,
      reduced.matches || isOpen ? 1 : titleReveal,
      reduced.matches || isOpen ? 1 : imageReveal];
  });
  for (const [row,x,y,titleOpacity,imageOpacity] of positions) {
    row.toggleAttribute('data-service-motion', !reduced.matches);
    row.toggleAttribute('data-service-waiting', !reduced.matches && imageOpacity < .01);
    row.style.setProperty('--service-word-x', x.toFixed(2) + 'px');
    row.style.setProperty('--service-image-y', y.toFixed(2) + 'px');
    row.style.setProperty('--service-word-opacity', titleOpacity.toFixed(3));
    row.style.setProperty('--service-image-opacity', imageOpacity.toFixed(3));
  }
}
function requestServices() { if (!scrollFrame) scrollFrame = requestAnimationFrame(renderServices); }
function requestTitleFit() { if (!titleFrame) titleFrame = requestAnimationFrame(fitServiceTitles); }
addEventListener('scroll', requestServices, {passive:true});
onStableViewportResize(requestTitleFit);
document.fonts?.ready.then(requestTitleFit);
document.fonts?.addEventListener?.('loadingdone', requestTitleFit);
reduced.addEventListener('change', requestServices);
serviceRows.forEach(row => row.querySelector('details').addEventListener('toggle', requestServices));
requestTitleFit();
requestServices();
