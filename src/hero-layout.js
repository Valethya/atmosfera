import { fittedHeadlineSize, screenContentHeight } from './contact-closing.js';

// Use the loaded glyph metrics rather than guessing a fixed viewport font
// size. Height is a secondary cap on unusually wide, short screens.
export function fitHeroBrand(fontSize, lineWidth, availableWidth, availableHeight, heightPerEm) {
  const widthFit = fittedHeadlineSize(fontSize, lineWidth, availableWidth);
  const heightFit = availableHeight > 0 && heightPerEm > 0
    ? Math.max(32, availableHeight / heightPerEm)
    : widthFit;
  return Math.min(widthFit, heightFit);
}

export function initHeroLayout(doc = document) {
  const section = doc.querySelector('#home');
  const title = section?.querySelector('#hero-title');
  const name = title?.querySelector('.hero-brand-name');
  const bottom = section?.querySelector('.hero-bottom');
  if (!section || !title || !name || !bottom) return;
  const view = doc.defaultView;
  let frame = 0;

  function fit() {
    frame = 0;
    const size = parseFloat(view.getComputedStyle(name).fontSize);
    const width = name.getBoundingClientRect().width;
    const available = title.clientWidth;
    if (!(size > 0 && width > 0 && available > 0)) return;
    const style = view.getComputedStyle(section);
    const availableHeight = screenContentHeight(style, view.innerHeight)
      - bottom.offsetHeight - (parseFloat(style.rowGap) || 0);
    const heightPerEm = title.getBoundingClientRect().height / size;
    const next = fitHeroBrand(size, width, available, availableHeight, heightPerEm);
    if (Number.isFinite(next) && next > 0 && Math.abs(next - size) > .1) {
      title.style.setProperty('--hero-fit', `${next.toFixed(2)}px`);
    }
  }
  function schedule() {
    if (!frame) frame = view.requestAnimationFrame(fit);
  }
  view.addEventListener('resize', schedule, {passive:true});
  view.visualViewport?.addEventListener('resize', schedule, {passive:true});
  if (view.ResizeObserver) {
    const observer = new view.ResizeObserver(schedule);
    observer.observe(bottom);
    observer.observe(title);
  }
  doc.fonts?.ready.then(schedule);
  doc.fonts?.addEventListener?.('loadingdone', schedule);
  schedule();
}
