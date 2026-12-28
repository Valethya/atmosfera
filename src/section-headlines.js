import { fittedHeadlineSize } from './contact-closing.js';

// Fit the visible text to the actual available width. On large layouts all
// words share one line; on compact layouts every intentional line fits.
export function sectionHeadlineFits(title, compact, getStyle) {
  const available = title.clientWidth;
  const targets = compact
    ? [...title.querySelectorAll('.section-title-line')]
    : [title.querySelector('.section-title-lines')].filter(Boolean);
  if (!available || !targets.length) return [];
  return targets.map(line => {
    const size = parseFloat(getStyle(line).fontSize);
    const width = line.getBoundingClientRect().width;
    return {line, size, next: fittedHeadlineSize(size, width, available)};
  });
}

// The manifesto has intentional line breaks at every viewport and shares
// the same width-fitting rule as the large section and contact headings.
export function manifestoLineFits(manifesto, getStyle) {
  const available = manifesto?.clientWidth;
  if (!available) return [];
  return [...manifesto.querySelectorAll('.manifesto-line')].flatMap(line => {
    const width = line.getBoundingClientRect().width;
    if (!width) return []; // Ignore the alternate responsive layout.
    const style = getStyle(line);
    const size = parseFloat(style.fontSize);
    const lineHeight = parseFloat(style.lineHeight) / size || 1.02;
    const feature = line.classList?.contains('manifesto-feature') ?? false;
    return [{line, size, next: fittedHeadlineSize(size, width, available), lineHeight, feature}];
  });
}

// Keep the key word full-width. Only the supporting lines yield to a
// shorter viewport; allow the section to grow rather than clip text.
export function fitManifestoHeight(fits, availableHeight) {
  const feature = fits.find(fit => fit.feature);
  if (!feature || !Number.isFinite(availableHeight)) return fits;
  const base = fits.map(fit => fit.feature ? fit : {
    ...fit, next: Math.min(fit.next, feature.next * .6),
  });
  const scaled = factor => base.map(fit => fit.feature ? fit : {
    ...fit, next: Math.min(fit.next, Math.max(24, fit.next * factor)),
  });
  const height = lines => lines.reduce((sum, fit) => sum + fit.next * fit.lineHeight, 0);
  if (height(base) <= availableHeight) return base;
  if (height(scaled(0)) >= availableHeight) return scaled(0);
  let low = 0, high = 1;
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2;
    if (height(scaled(middle)) <= availableHeight) low = middle;
    else high = middle;
  }
  return scaled(low);
}

export function initSectionHeadlines(doc = document) {
  const titles = [...doc.querySelectorAll('[data-fit-section-title]')];
  const manifesto = doc.querySelector('[data-fit-manifesto]');
  if (!titles.length && !manifesto) return;
  const view = doc.defaultView;
  const compact = view.matchMedia('(max-width: 899px)');
  let frame = 0;
  function fit() {
    frame = 0;
    const small = compact.matches;
    // Batch every width read before updating the typography.
    const fits = titles.flatMap(title => sectionHeadlineFits(title, small, el => view.getComputedStyle(el)));
    const manifestoFits = manifestoLineFits(manifesto, el => view.getComputedStyle(el));
    const section = manifesto?.closest('.principle-transition');
    const sectionStyle = section && view.getComputedStyle(section);
    const availableHeight = sectionStyle
      ? view.innerHeight - parseFloat(sectionStyle.paddingTop) - parseFloat(sectionStyle.paddingBottom) - 10
      : Infinity;
    const balancedManifestoFits = fitManifestoHeight(manifestoFits, availableHeight);
    for (const {line,size,next} of fits) {
      if (Number.isFinite(next) && next > 0 && Math.abs(size-next) > .1) {
        line.style.setProperty(small ? '--section-line-fit' : '--section-wide-fit', `${next.toFixed(2)}px`);
      }
    }
    for (const {line,size,next} of balancedManifestoFits) {
      if (Number.isFinite(next) && next > 0 && Math.abs(size-next) > .1) {
        line.style.setProperty('--manifesto-fit', `${next.toFixed(2)}px`);
      }
    }
  }
  function schedule() {
    if (!frame) frame = view.requestAnimationFrame(fit);
  }
  view.addEventListener('resize', schedule, {passive:true});
  compact.addEventListener('change', schedule);
  doc.fonts?.ready.then(schedule);
  doc.fonts?.addEventListener?.('loadingdone', schedule);
  schedule();
}
