import { onStableViewportResize, stableViewportSize } from './stable-viewport.js';
import { fittedHeadlineSize, fitHeadlineBlockHeight, screenContentHeight } from './contact-closing.js';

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
    const bounds = line.getBoundingClientRect();
    if (!bounds.width) return []; // Ignore the alternate responsive layout.
    const style = getStyle(line);
    const size = parseFloat(style.fontSize);
    const heightPerEm = bounds.height / size || parseFloat(style.lineHeight) / size || 1;
    const cellWidth = line.closest?.('[data-manifesto-cell]')?.clientWidth || available;
    const requestedWidth = Number(line.dataset?.manifestoWidth);
    const widthRatio = requestedWidth > 0 && requestedWidth <= 1 ? requestedWidth : 1;
    return [{line, size, next: fittedHeadlineSize(size, bounds.width, cellWidth * widthRatio), heightPerEm}];
  });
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
    const manifestoWidthFits = manifestoLineFits(manifesto, el => view.getComputedStyle(el));
    const section = manifesto?.closest('.principle-transition');
    const group = manifesto && [...manifesto.querySelectorAll('.manifesto-lines')].find(el => el.getBoundingClientRect().width > 0);
    const manifestoHeight = section && group
      ? screenContentHeight(view.getComputedStyle(section), stableViewportSize(doc).height)
        - (parseFloat(view.getComputedStyle(group).rowGap) || 0) * Math.max(0, manifestoWidthFits.length - 1) - 6
      : Infinity;
    const manifestoFits = fitHeadlineBlockHeight(manifestoWidthFits, manifestoHeight);
    for (const {line,size,next} of fits) {
      if (Number.isFinite(next) && next > 0 && Math.abs(size-next) > .1) {
        line.style.setProperty(small ? '--section-line-fit' : '--section-wide-fit', `${next.toFixed(2)}px`);
      }
    }
    for (const {line,size,next} of manifestoFits) {
      if (Number.isFinite(next) && next > 0 && Math.abs(size-next) > .1) {
        line.style.setProperty('--manifesto-fit', `${next.toFixed(2)}px`);
      }
    }
  }
  function schedule() {
    if (!frame) frame = view.requestAnimationFrame(fit);
  }
  onStableViewportResize(schedule, doc);
  compact.addEventListener('change', schedule);
  doc.fonts?.ready.then(schedule);
  doc.fonts?.addEventListener?.('loadingdone', schedule);
  schedule();
}
