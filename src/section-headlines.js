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

export function initSectionHeadlines(doc = document) {
  const titles = [...doc.querySelectorAll('[data-fit-section-title]')];
  if (!titles.length) return;
  const view = doc.defaultView;
  const compact = view.matchMedia('(max-width: 899px)');
  let frame = 0;
  function fit() {
    frame = 0;
    const small = compact.matches;
    // Batch every width read before updating the typography.
    const fits = titles.flatMap(title => sectionHeadlineFits(title, small, el => view.getComputedStyle(el)));
    for (const {line,size,next} of fits) {
      if (Number.isFinite(next) && next > 0 && Math.abs(size-next) > .1) {
        line.style.setProperty(small ? '--section-line-fit' : '--section-wide-fit', `${next.toFixed(2)}px`);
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
