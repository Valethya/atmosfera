// Cross-document transition, preserving native links, history and modified clicks.
const STORAGE_KEY = 'atmosfera:interference';
const MAX_AGE = 15000;
const internalRoutes = new Set(['/', '/landing-page', '/menu-digital', '/sitio-multipagina', '/proyectos/dam']);
export const normalizedPath = path => path.replace(/\/+$/, '') || '/';
export const transitionRoute = url => normalizedPath(url.pathname) + url.search + url.hash;
export function eligibleTransition(current, next) {
  return ['http:', 'https:'].includes(next.protocol) && current.origin === next.origin &&
    normalizedPath(current.pathname) !== normalizedPath(next.pathname) &&
    internalRoutes.has(normalizedPath(next.pathname));
}

// Each horizontal strip has its own irregular partition. Together the blocks
// cover the entire screen; the same geometry is used on arrival and departure.
const mosaic = [
  [16, [27, 13, 35, 25]],
  [23, [12, 31, 21, 36]],
  [11, [44, 14, 10, 32]],
  [29, [18, 22, 39, 21]],
  [21, [34, 16, 27, 23]],
];
export function mosaicTiles() {
  const tiles = [];
  let top = 0;
  for (const [height, widths] of mosaic) {
    let left = 0;
    for (const width of widths) {
      const i = tiles.length;
      tiles.push({top,left,width,height, delay:(i*73%181), revealDelay:((19-i)*61%171),
        shade:['#111','#181818','#252525','#303030'][i%4], origin:i%2?'right center':'left center'});
      left += width;
    }
    top += height;
  }
  return tiles;
}

export function initPageInterference(doc = document) {
  const view = doc.defaultView;
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  let active = null, busy = false, timer = 0, fallbackTimer = 0;
  const pendingCover = () => doc.documentElement.removeAttribute('data-interference-incoming');
  function clear() {
    view.clearTimeout(timer);
    view.clearTimeout(fallbackTimer);
    active?.remove();
    active = null;
    busy = false;
    pendingCover();
  }
  function setMarker(url) {
    try { view.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({route:transitionRoute(url), at:Date.now()})); }
    catch { /* Navigation still works if storage is disabled. */ }
  }
  function consumeMarker() {
    try {
      const next = JSON.parse(view.sessionStorage.getItem(STORAGE_KEY) || 'null');
      if (!next) return false;
      if (Date.now() - next.at > MAX_AGE) {
        view.sessionStorage.removeItem(STORAGE_KEY);
        return false;
      }
      if (next.route !== transitionRoute(new URL(view.location.href))) return false;
      view.sessionStorage.removeItem(STORAGE_KEY);
      return true;
    } catch { return false; }
  }
  function makeOverlay(phase) {
    active?.remove();
    const overlay = doc.createElement('div');
    overlay.className = 'page-interference';
    overlay.dataset.phase = phase;
    overlay.setAttribute('aria-hidden','true');
    for (const tile of mosaicTiles()) {
      const block = doc.createElement('div');
      block.className = 'page-interference__block';
      Object.assign(block.style, {
        top:tile.top+'%',left:tile.left+'%',
        width:'calc('+tile.width+'% + 1px)',height:'calc('+tile.height+'% + 1px)',
      });
      block.style.setProperty('--delay', tile.delay+'ms');
      block.style.setProperty('--reveal-delay',tile.revealDelay+'ms');
      block.style.setProperty('--shade',tile.shade);
      block.style.setProperty('--origin',tile.origin);
      overlay.append(block);
    }
    doc.body.append(overlay);
    active = overlay;
    return overlay;
  }
  const arriving = consumeMarker();
  if (arriving && !reduced.matches) {
    busy = true;
    const overlay = makeOverlay('reveal');
    // The CSS animation begins fully covered. Removing the head cover here
    // avoids a flash of the destination before the irregular blocks retreat.
    pendingCover();
    timer = view.setTimeout(() => { if (active === overlay) clear(); }, 500);
  } else pendingCover();

  doc.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reduced.matches) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self') || link.relList?.contains('external')) return;
    const next = new URL(link.href,view.location.href);
    const current = new URL(view.location.href);
    if (!eligibleTransition(current,next)) return;
    if (busy) { event.preventDefault(); return; }
    event.preventDefault();
    busy = true;
    makeOverlay('cover');
    timer = view.setTimeout(() => {
      setMarker(next);
      view.location.assign(next.href);
      // Fail open if navigation was prevented or a document is unusually slow.
      fallbackTimer = view.setTimeout(clear, 2500);
    }, 440);
  });
  view.addEventListener('pageshow', event => { if (event.persisted) clear(); });
  reduced.addEventListener('change', () => { if (reduced.matches) clear(); });
}
