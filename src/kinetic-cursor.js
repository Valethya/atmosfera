// The cursor is an enhancement for mouse input only. The three copies of
// the original hero destello separate into the same 12-point constellation.
const SPARK = 'M0 39C10 39 28 35 31 31C35 27 39 10 39 0C39 10 43 27 47 31C50 35 68 39 78 39C68 39 51 43 47 47C43 51 39 68 39 78C39 68 35 51 31 47C27 43 10 39 0 39Z';
const INTERACTIVE = 'a[href], button, summary, [role="button"], [role="link"], input:is([type="button"],[type="submit"],[type="reset"],[type="checkbox"],[type="radio"]), label[for]';
const NATIVE = 'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable]:not([contenteditable="false"]), video[controls], audio[controls], iframe, dialog, [data-native-cursor], .page-interference';
const DISABLED = ':disabled, [aria-disabled="true"], [inert]';

export function initKineticCursor() {
  const root = document.documentElement;
  const eligible = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
  const cursor = document.createElement('div');
  cursor.className = 'kinetic-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.innerHTML = '<svg viewBox="0 0 78 78" focusable="false" aria-hidden="true"><g>' +
    [-30, 0, 30].map(() => '<path d="' + SPARK + '"/>').join('') + '</g></svg>';
  document.body.append(cursor);
  const rotor = cursor.querySelector('g');
  const sparks = [...cursor.querySelectorAll('path')];

  let point = null, visible = false, active = false;
  let morph = 0, angle = 0, frame = 0, last = 0;
  let needsHitTest = false;

  function hide() {
    visible = false;
    active = false;
    morph = angle = last = 0;
    cursor.removeAttribute('data-visible');
    root.removeAttribute('data-kinetic-cursor');
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function suspend() {
    point = null;
    needsHitTest = false;
    hide();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function render(now) {
    frame = 0;
    if (!eligible.matches || !point || document.hidden) return suspend();
    if (needsHitTest) {
      needsHitTest = false;
      const { x, y } = point;
      const hit = document.elementFromPoint(x, y);
      // Top-layer dialogs and native widgets must retain their own cursor.
      if (!hit || x < 0 || y < 0 || x >= root.clientWidth || y >= root.clientHeight ||
        root.hasAttribute('data-interference-incoming') || document.querySelector('dialog[open]') ||
        hit.closest(NATIVE) || hit.closest(DISABLED)) return hide();
      active = !!hit.closest(INTERACTIVE);
      cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (!visible) {
        visible = true;
        cursor.setAttribute('data-visible', '');
        root.setAttribute('data-kinetic-cursor', '');
      }
    }
    if (!visible) return;

    const dt = last ? Math.min(now - last, 50) : 16.67;
    last = now;
    const target = active ? 1 : 0;
    morph += (target - morph) * (1 - Math.exp(-dt / 44));
    if (Math.abs(target - morph) < .005) morph = target;

    if (active) {
      angle = (angle + dt * .12 * morph) % 360;
    } else {
      // Fourfold symmetry lets the cursor settle upright by the shortest route.
      const rest = Math.round(angle / 90) * 90;
      angle += (rest - angle) * (1 - Math.exp(-dt / 55));
      if (Math.abs(rest - angle) < .3) angle = rest;
    }
    rotor.setAttribute('transform', 'rotate(' + angle + ' 39 39)');
    sparks.forEach((spark, i) => spark.setAttribute('transform',
      'rotate(' + ((i - 1) * 30 * morph) + ' 39 39)'));
    cursor.style.setProperty('--cursor-scale', String(.72 + .28 * morph));

    if (active || morph !== target || angle % 90 !== 0) schedule();
    else last = 0;
  }

  function update(event) {
    if (event.pointerType !== 'mouse' || !eligible.matches) return suspend();
    point = { x: event.clientX, y: event.clientY };
    needsHitTest = true;
    schedule();
  }
  function refresh() {
    if (!point) return;
    needsHitTest = true;
    schedule();
  }

  document.addEventListener('pointermove', update, { passive: true });
  document.addEventListener('pointerover', update, { passive: true });
  document.addEventListener('pointerdown', update, { passive: true });
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) suspend(); });
  document.addEventListener('pointercancel', suspend);
  document.addEventListener('focusin', refresh);
  document.addEventListener('click', refresh);
  window.addEventListener('scroll', refresh, { passive: true, capture: true });
  window.addEventListener('resize', refresh, { passive: true });
  window.addEventListener('blur', suspend);
  window.addEventListener('pagehide', suspend);
  document.addEventListener('visibilitychange', suspend);
  eligible.addEventListener('change', suspend);
}
