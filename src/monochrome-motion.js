/* A finite intro, with a static fallback and normal anchor navigation.
   No animation loop runs while the page is idle. */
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
    timer = setTimeout(() => finish(), 5750);
  }
  skip.addEventListener('click', () => finish(true));
  // Leaving the first screen early must not replay an intro when scrolling back.
  addEventListener('scroll', () => {
    if (hero.classList.contains('motion-playing') && scrollY > hero.offsetHeight * .4) finish();
  }, {passive:true});
  reduced.addEventListener('change', () => {
    if (reduced.matches) staticMode();
  });
  addEventListener('resize', requestFit, {passive:true});
  document.fonts?.ready.then(requestFit);
  document.fonts?.addEventListener?.('loadingdone', requestFit);
  start();
  requestFit();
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
let scrollFrame = 0;
function renderServices() {
  scrollFrame = 0;
  const h = innerHeight;
  const positions = serviceRows.map((row,i) => {
    const rect = row.getBoundingClientRect();
    const progress = Math.max(-1,Math.min(1,((h * .5) - (rect.top + rect.height * .5)) / Math.max(h * .65,1)));
    const mobile = innerWidth < 760;
    const x = reduced.matches ? 0 : progress * (mobile ? 18 : 72) * (i % 2 ? -1 : 1);
    const y = reduced.matches || row.querySelector('details').open ? 0 : progress * (mobile ? 10 : 30);
    return [row,x,y];
  });
  for (const [row,x,y] of positions) {
    row.style.setProperty('--service-word-x', x.toFixed(2) + 'px');
    row.style.setProperty('--service-image-y', y.toFixed(2) + 'px');
  }
}
function requestServices() { if (!scrollFrame) scrollFrame = requestAnimationFrame(renderServices); }
addEventListener('scroll', requestServices, {passive:true});
addEventListener('resize', requestServices, {passive:true});
reduced.addEventListener('change', requestServices);
serviceRows.forEach(row => row.querySelector('details').addEventListener('toggle', requestServices));
requestServices();
