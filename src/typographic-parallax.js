import { sectionWordOffset, fittedWordSize } from './typographic-motion.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 759px)');
const words = [...document.querySelectorAll('.type-section')].map(section => ({
  section,
  word: section.querySelector(':scope > .type-backdrop > .type-word'),
})).filter(item => item.word);

let wordFrame = 0;
let fitFrame = 0;

function renderWords() {
  wordFrame = 0;
  const viewport = innerHeight;
  // Batch geometry reads before style writes, even when accordions change height.
  const positions = words.map(({ section, word }) => {
    const rect = section.getBoundingClientRect();
    return [word, sectionWordOffset(rect.top, rect.height, word.offsetHeight, viewport, motion.matches)];
  });
  for (const [word, position] of positions) word.style.setProperty('--word-y', `${position.toFixed(2)}px`);
}

function requestWords() {
  if (!wordFrame) wordFrame = requestAnimationFrame(renderWords);
}

function fitWords() {
  fitFrame = 0;
  const sizes = words.map(({section, word}) => {
    const fontSize = parseFloat(getComputedStyle(word).fontSize);
    return [word, fittedWordSize({
      fontSize,
      wordWidth: word.offsetWidth,
      wordHeight: word.offsetHeight,
      sectionWidth: section.clientWidth,
      sectionHeight: section.clientHeight,
      viewportHeight: innerHeight,
      vertical: mobile.matches,
    })];
  });
  for (const [word, size] of sizes) {
    if (Number.isFinite(size)) word.style.setProperty('--word-fit', `${size.toFixed(2)}px`);
  }
  requestWords();
}
function requestFit() {
  if (!fitFrame) fitFrame = requestAnimationFrame(fitWords);
}

// An optional preview-only selector compares the display typefaces without
// reloading the page or changing the selected scroll position.
const variants = {
  bricolage: {label: 'Bricolage Grotesque', font: '800 32px "Bricolage Grotesque Variable"'},
  oswald: {label: 'Oswald', font: '700 32px "Oswald Preview"'},
  space: {label: 'Space Grotesk', font: '700 32px "Space Grotesk Preview"'},
};
const params = new URLSearchParams(location.search);
function applyTypeface(value, updateUrl = false) {
  const variant = Object.hasOwn(variants, value) ? value : 'bricolage';
  document.documentElement.dataset.typeface = variant;
  if (updateUrl) {
    const url = new URL(location.href);
    url.searchParams.set('tipografia', variant);
    history.replaceState(null, '', url);
  }
  requestFit();
  document.fonts?.load(variants[variant].font, 'CREAR COMPRENDER CONECTAR').then(requestFit).catch(requestFit);
  return variant;
}
const current = applyTypeface(params.get('tipografia'));
if (params.get('comparar') === '1') {
  const control = document.querySelector('.type-preview-control');
  const select = control?.querySelector('select');
  if (control && select) {
    for (const [value, {label}] of Object.entries(variants)) {
      select.add(new Option(label, value));
    }
    select.value = current;
    control.hidden = false;
    control.closest('.site-header')?.classList.add('is-type-preview');
    select.addEventListener('change', () => applyTypeface(select.value, true));
  }
}

addEventListener('scroll', requestWords, {passive:true});
addEventListener('resize', requestFit, {passive:true});
addEventListener('load', requestFit);
mobile.addEventListener('change', requestFit);
motion.addEventListener('change', requestWords);
document.fonts?.ready.then(requestFit);
document.fonts?.addEventListener?.('loadingdone', requestFit);
if ('ResizeObserver' in window) {
  const observer = new ResizeObserver(requestWords);
  words.forEach(({section}) => observer.observe(section));
}
requestFit();

// Reveal each card separately, with the image entering shortly after its card.
const enters = [...document.querySelectorAll('.type-enter')];
if ('IntersectionObserver' in window && !motion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.remove('is-waiting');
      observer.unobserve(entry.target);
    }
  }, {threshold: .08, rootMargin: '0px 0px -4% 0px'});
  for (const element of enters) {
    element.classList.add('is-waiting');
    observer.observe(element);
  }
  motion.addEventListener('change', () => {
    if (motion.matches) {
      observer.disconnect();
      enters.forEach(element => element.classList.remove('is-waiting'));
    }
  });
}

// A single accessible static phrase is retained for assistive technology and
// for reduced motion; the duplicated animated visual track is aria-hidden.
const marquees = [];
for (const ribbon of document.querySelectorAll('[data-type-marquee]')) {
  const original = ribbon.querySelector('.type-marquee-static');
  const toggle = ribbon.querySelector('.type-marquee-toggle');
  const phrases = [...original.querySelectorAll('span')].map(span => span.textContent);
  const viewport = document.createElement('div');
  viewport.className = 'type-marquee-viewport';
  viewport.setAttribute('aria-hidden', 'true');
  const track = document.createElement('div');
  track.className = 'type-marquee-track';
  const repeat = document.createElement('div');
  repeat.className = 'type-marquee-repeat';
  for (let i=0;i<3;i++) for (const phrase of phrases) {
    const span = document.createElement('span');
    span.textContent = phrase;
    repeat.append(span, document.createElement('i'));
  }
  track.append(repeat, repeat.cloneNode(true));
  viewport.append(track);
  ribbon.insertBefore(viewport, toggle);
  const item = {ribbon, track, viewport, original, toggle, visible: true, paused: false};
  marquees.push(item);
  const setPaused = paused => {
    item.paused = paused;
    ribbon.classList.toggle('is-paused', paused || !item.visible);
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? 'Reanudar el movimiento de la franja' : 'Pausar el movimiento de la franja');
  };
  const syncMotion = () => {
    viewport.hidden = motion.matches;
    toggle.hidden = motion.matches;
    original.classList.toggle('type-visually-hidden', !motion.matches);
  };
  toggle.addEventListener('click', () => setPaused(!item.paused));
  motion.addEventListener('change', syncMotion);
  syncMotion();
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const item = marquees.find(item => item.ribbon === entry.target);
      if (!item) continue;
      item.visible = entry.isIntersecting;
      item.ribbon.classList.toggle('is-paused', !item.visible || item.paused);
    }
  });
  marquees.forEach(item => observer.observe(item.ribbon));
}

// Brief, restrained scroll impulse, easing back to the base marquee speed.
let previousY = scrollY, previousTime = performance.now(), speed = 1, targetSpeed = 1, speedFrame = 0;
function changeSpeed() {
  speedFrame = 0;
  speed += (targetSpeed - speed) * .17;
  targetSpeed += (1 - targetSpeed) * .09;
  for (const item of marquees) {
    if (!item.visible || item.paused) continue;
    const animation = item.track.getAnimations?.()[0];
    if (animation) animation.updatePlaybackRate(speed);
  }
  if (Math.abs(speed - 1) + Math.abs(targetSpeed - 1) > .025 && !motion.matches) {
    speedFrame = requestAnimationFrame(changeSpeed);
  } else {
    speed = targetSpeed = 1;
    for (const item of marquees) item.track.getAnimations?.()[0]?.updatePlaybackRate(1);
  }
}
addEventListener('scroll', () => {
  const now = performance.now();
  const velocity = Math.abs(scrollY - previousY) / Math.max(16, now - previousTime);
  previousY = scrollY;
  previousTime = now;
  if (motion.matches) return;
  targetSpeed = 1 + Math.min(.8, velocity * .18);
  if (!speedFrame) speedFrame = requestAnimationFrame(changeSpeed);
}, {passive:true});
