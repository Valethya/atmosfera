// Maximize the shared navigation scale, limiting each label independently
// by its longest line and preserving at least a 44px touch target.
export function fitMenuSizes({ items, availableHeight, gap, dividerHeights = [], minFont = 24 }) {
  if (!items.length) return [];
  const sizes = cap => items.map(item => Math.min(cap, item.widthLimit));
  const fixedHeight = dividerHeights.reduce((sum, height) => sum + height, 0)
    + gap * (items.length + dividerHeights.length - 1);
  const height = cap => sizes(cap).reduce((sum, size, i) => {
    const item = items[i];
    return sum + Math.max(item.minHeight, size * item.lines * item.lineHeight + item.padding);
  }, fixedHeight);
  const max = Math.max(...items.map(item => item.widthLimit));
  let low = Math.min(minFont, max);
  let high = max;
  // On extremely short screens keep the type readable and allow scrolling.
  if (height(low) > availableHeight) return sizes(low);
  for (let i = 0; i < 24; i++) {
    const mid = (high + low) / 2;
    if (height(mid) <= availableHeight) low = mid;
    else high = mid;
  }
  return sizes(low);
}

export function initMenuTypography(doc = document) {
  const overlay = doc.querySelector('.menu-overlay');
  const nav = overlay?.querySelector('.menu-nav');
  const links = [...(nav?.querySelectorAll('.menu-link') || [])];
  if (!nav || !links.length) return () => {};
  const view = doc.defaultView;
  const compact = view.matchMedia('(max-width: 759px)');
  let frame = 0;
  const px = value => parseFloat(value) || 0;
  function fit() {
    frame = 0;
    const width = nav.clientWidth;
    const overlayStyle = view.getComputedStyle(overlay);
    const availableHeight = overlay.clientHeight - px(overlayStyle.paddingTop) - px(overlayStyle.paddingBottom) - 4;
    if (!width || availableHeight <= 0) return;
    const items = links.map(link => {
      const style = view.getComputedStyle(link);
      const fontSize = px(style.fontSize);
      const lines = compact.matches
        ? [...link.querySelectorAll('.menu-link-line')]
        : [link.querySelector('.menu-link-text')];
      const longest = Math.max(...lines.map(line => line.getBoundingClientRect().width));
      return {
        widthLimit: longest > 0 ? fontSize * width * .985 / longest : fontSize,
        lines: lines.length,
        lineHeight: px(style.lineHeight) / fontSize || .98,
        padding: px(style.paddingTop) + px(style.paddingBottom),
        minHeight: px(style.minHeight),
      };
    });
    const dividerHeights = [...nav.querySelectorAll('.menu-divider')].map(divider => divider.getBoundingClientRect().height);
    const sizes = fitMenuSizes({ items, availableHeight, gap: px(view.getComputedStyle(nav).rowGap), dividerHeights });
    sizes.forEach((size, i) => {
      if (Number.isFinite(size) && size > 0) links[i].style.setProperty('--menu-fit', size.toFixed(2) + 'px');
    });
  }
  const schedule = () => {
    if (!frame) frame = view.requestAnimationFrame(fit);
  };
  view.addEventListener('resize', schedule, { passive: true });
  compact.addEventListener('change', schedule);
  doc.fonts?.ready.then(schedule);
  doc.fonts?.addEventListener?.('loadingdone', schedule);
  schedule();
  return schedule;
}
