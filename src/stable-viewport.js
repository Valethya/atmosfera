// Browser toolbars and the on-screen keyboard must not resize the page's
// editorial composition. Measure the small layout viewport, not visualViewport.
const viewports = new WeakMap();

function viewportState(doc) {
  if (viewports.has(doc)) return viewports.get(doc);
  const view = doc.defaultView;
  const probe = doc.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100vh;height:100svh;visibility:hidden;pointer-events:none;contain:strict;z-index:-1';
  doc.body.append(probe);
  const measure = () => ({width: probe.clientWidth, height: probe.clientHeight});
  const state = {size: measure(), listeners: new Set()};
  function update() {
    const next = measure();
    if (next.width === state.size.width && next.height === state.size.height) return;
    state.size = next;
    for (const listener of state.listeners) listener();
  }
  view.addEventListener('resize', update, {passive:true});
  if (view.ResizeObserver) new view.ResizeObserver(update).observe(probe);
  viewports.set(doc, state);
  return state;
}

export function stableViewportSize(doc = document) {
  return viewportState(doc).size;
}

export function onStableViewportResize(callback, doc = document) {
  viewportState(doc).listeners.add(callback);
}
