import '@fontsource-variable/bricolage-grotesque/standard.css';
import './landing-v2.css';
import './self-hosted-font.css';
import './nav-gradient.css';
import './mobile-hero-tuning.css';
import './refraction-experiment.css';
import './content-expansion.js';
import './projects.css';
import './typography.css';

const body = document.body;
const field = document.querySelector('.color-field');
const menuToggle = document.querySelector('.menu-toggle');
const menuOverlay = document.querySelector('.menu-overlay');
const menuLinks = document.querySelectorAll('.menu-link');
const refractionBridge = document.querySelector('.refraction-bridge');
const opticalWindow = document.querySelector('.optical-window');
const displacementMap = document.querySelector('#optical-displacement-map');
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const layers = Object.fromEntries(
  [...document.querySelectorAll('[data-field-layer]')].map(element => [
    element.dataset.fieldLayer,
    element,
  ]),
);

const opticalLayers = Object.fromEntries(
  [...document.querySelectorAll('[data-optical-layer]')].map(element => [
    element.dataset.opticalLayer,
    element,
  ]),
);

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOutCubic = t => t < 0.5
  ? 4 * t * t * t
  : 1 - Math.pow(-2 * t + 2, 3) / 2;

// The hero defines the shape. All layers travel together, in viewport units.
const mobileShape = {
  halo:   { x: 82, y: 56, sx: 1.05, sy: .92, o: .48 },
  orange: { x: 84, y: 57, sx: .90, sy: .84, o: .84 },
  red:    { x: 87, y: 58, sx: .76, sy: .78, o: .78 },
  blue:   { x: 92, y: 60, sx: .54, sy: .56, o: 1 },
};
const desktopShape = {
  halo:   { x: 73, y: 62, sx: 1.26, sy: 1.12, o: .60 },
  orange: { x: 74, y: 61, sx: 1.10, sy: 1.02, o: .88 },
  red:    { x: 76, y: 61, sx: .92, sy: .94, o: .82 },
  blue:   { x: 78, y: 62, sx: .65, sy: .68, o: 1 },
};

function getFrames(shape) {
  const stops = [
    ['home', shape.red.x, shape.red.y],
    ['construir', 96, 93],
    ['ejemplo-dam', 26, 48],
    ['ejemplo-menu', 74, 52],
    ['ejemplo-inter', 29, 54],
    ['refraccion', 12, 80],
    ['proceso', 8, 86],
    ['principio', 78, 52],
    ['agenda', 33, 45],
    ['proyectos', 25, 56],
    ['preguntas', 72, 50],
    ['cierre', 52, 57],
  ];
  return stops.flatMap(([id, x, y]) => {
    const section = document.getElementById(id);
    if (!section) return [];
    const top = section.getBoundingClientRect().top + window.scrollY;
    return [{ top, x: x - shape.red.x, y: y - shape.red.y }];
  });
}

function getTargetStates() {
  const shape = window.innerWidth < 760 ? mobileShape : desktopShape;
  const frames = getFrames(shape);
  if (!frames.length) return {};

  const scroll = window.scrollY;
  let from = frames[0];
  let to = frames[0];
  let progress = 0;

  if (scroll >= frames[frames.length - 1].top) {
    from = frames[frames.length - 1];
    to = from;
  } else {
    for (let i = 0; i < frames.length - 1; i += 1) {
      if (scroll >= frames[i].top && scroll < frames[i + 1].top) {
        from = frames[i];
        to = frames[i + 1];
        progress = (scroll - from.top) / Math.max(1, to.top - from.top);
        break;
      }
    }
  }

  const t = easeInOutCubic(clamp(progress));
  const dx = lerp(from.x, to.x, t);
  const dy = lerp(from.y, to.y, t);
  return Object.keys(layers).reduce((result, name) => {
    const layer = shape[name];
    result[name] = { ...layer, x: layer.x + dx, y: layer.y + dy };
    return result;
  }, {});
}

const currentStates = {};
let targetStates = {};
let fieldAnimationFrame = 0;

function applyStateToElement(element, state) {
  if (!element || !state) return;

  element.style.transform = [
    `translate3d(calc(${state.x.toFixed(3)}vw - 50%), calc(${state.y.toFixed(3)}vh - 50%), 0)`,
    `scale(${state.sx.toFixed(4)}, ${state.sy.toFixed(4)})`,
  ].join(' ');
  element.style.opacity = state.o.toFixed(3);
}

function applyLayerState(name, state) {
  applyStateToElement(layers[name], state);
  applyStateToElement(opticalLayers[name], state);
}

function cloneState(state) {
  return { ...state };
}

function stateDistance(a, b) {
  return Math.abs(a.x - b.x)
    + Math.abs(a.y - b.y);
}

function animateField() {
  fieldAnimationFrame = 0;
  let unsettled = false;

  Object.keys(layers).forEach(name => {
    const target = targetStates[name];
    if (!target) return;

    if (!currentStates[name]) currentStates[name] = cloneState(target);

    const current = currentStates[name];
    const response = .09;

    if (reducedMotionQuery.matches) {
      Object.assign(current, target);
    } else {
      current.x = lerp(current.x, target.x, response);
      current.y = lerp(current.y, target.y, response);
      current.sx = target.sx;
      current.sy = target.sy;
      current.o = target.o;
    }

    applyLayerState(name, current);

    if (stateDistance(current, target) > .015) unsettled = true;
  });

  if (unsettled && !reducedMotionQuery.matches) {
    fieldAnimationFrame = requestAnimationFrame(animateField);
  }
}

function requestFieldUpdate({ immediate = false } = {}) {
  if (!field) return;
  targetStates = getTargetStates();

  if (immediate || reducedMotionQuery.matches) {
    Object.entries(targetStates).forEach(([name, state]) => {
      currentStates[name] = cloneState(state);
      applyLayerState(name, state);
    });
    return;
  }

  if (!fieldAnimationFrame) {
    fieldAnimationFrame = requestAnimationFrame(animateField);
  }
}

function updateRefraction() {
  if (!refractionBridge || !opticalWindow || !displacementMap) return;

  if (reducedMotionQuery.matches) {
    opticalWindow.style.opacity = '0';
    opticalWindow.style.visibility = 'hidden';
    displacementMap.setAttribute('scale', '0');
    return;
  }

  const rect = refractionBridge.getBoundingClientRect();
  const viewport = window.innerHeight;
  const travel = rect.height + viewport * .92;
  const progress = clamp((viewport * .96 - rect.top) / Math.max(1, travel));
  const peak = Math.sin(progress * Math.PI);
  const shaped = Math.pow(peak, .94);
  const active = shaped > .01;

  const opticalOpacity = active ? Math.min(1, .14 + shaped * .98) : 0;
  const displacementScale = active ? shaped * 82 : 0;

  opticalWindow.style.visibility = active ? 'visible' : 'hidden';
  opticalWindow.style.opacity = opticalOpacity.toFixed(3);
  displacementMap.setAttribute('scale', displacementScale.toFixed(2));
}

function updateScrollEffects({ immediate = false } = {}) {
  requestFieldUpdate({ immediate });
  updateRefraction();
}

function setMenu(open) {
  body.classList.toggle('menu-open', open);
  menuToggle?.setAttribute('aria-expanded', String(open));
  menuOverlay?.setAttribute('aria-hidden', String(!open));
}

menuToggle?.addEventListener('click', () => {
  setMenu(!body.classList.contains('menu-open'));
});

menuLinks.forEach(link => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && body.classList.contains('menu-open')) {
    setMenu(false);
  }
});

const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, {
    threshold: 0.18,
    rootMargin: '0px 0px -8% 0px',
  });

  reveals.forEach(element => revealObserver.observe(element));
} else {
  reveals.forEach(element => element.classList.add('is-visible'));
}

window.addEventListener('scroll', () => updateScrollEffects(), { passive: true });
window.addEventListener('resize', () => updateScrollEffects({ immediate: true }));
window.addEventListener('load', () => updateScrollEffects({ immediate: true }));
reducedMotionQuery.addEventListener?.('change', () => updateScrollEffects({ immediate: true }));

updateScrollEffects({ immediate: true });
requestAnimationFrame(() => {
  body.classList.add('loaded');

  const visibleNow = [...reveals].filter(element => {
    const rect = element.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.86 && rect.bottom > 0;
  });
  visibleNow.forEach(element => element.classList.add('is-visible'));
});
