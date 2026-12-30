import { onStableViewportResize, stableViewportSize } from './stable-viewport.js';

export function createContactDraft({nombre, correo, mensaje}) {
  const subject = 'Consulta sobre mi proyecto — Atmósfera';
  const body = `Nombre: ${nombre.trim()}\nCorreo: ${correo.trim()}\n\n${mensaje.trim()}`;
  return `mailto:hola@atmosferastudio.cl?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Fit each line to the actual loaded typeface, preserving glyph proportions.
export function fittedHeadlineSize(fontSize, lineWidth, availableWidth) {
  if (![fontSize, lineWidth, availableWidth].every(n => Number.isFinite(n) && n > 0)) return fontSize;
  return fontSize * availableWidth * .985 / lineWidth;
}

// Width determines the largest possible size of each line. When that
// composition is too tall, scale its lines together while keeping a readable
// minimum. Exceptionally short viewports may scroll instead of clipping.
export function fitHeadlineBlockHeight(fits, availableHeight, minFontSize = 24) {
  if (!fits.length || !Number.isFinite(availableHeight)) return fits;
  const targetHeight = Math.max(0, availableHeight);
  const ratio = fit => Number.isFinite(fit.heightPerEm) && fit.heightPerEm > 0 ? fit.heightPerEm : 1;
  const sizeAt = (fit, scale) => Math.min(fit.next, Math.max(minFontSize, fit.next * scale));
  const heightAt = scale => fits.reduce((sum, fit) => sum + sizeAt(fit, scale) * ratio(fit), 0);
  if (heightAt(1) <= targetHeight) return fits;
  let low = 0, high = 1;
  if (heightAt(0) < targetHeight) {
    for (let i = 0; i < 22; i++) {
      const mid = (low + high) / 2;
      if (heightAt(mid) <= targetHeight) low = mid;
      else high = mid;
    }
  }
  return fits.map(fit => ({...fit, next: sizeAt(fit, low)}));
}

// The headline is centered. Use its widest fitted line as the left edge
// of the supporting copy, including when the viewport height limits its scale.
export function headlineLeftInset(fits, availableWidth) {
  if (!fits.length || !Number.isFinite(availableWidth)) return 0;
  const widest = Math.max(...fits.map(({size, width, next}) => width * next / size));
  return Number.isFinite(widest) ? Math.max(0, (availableWidth - widest) / 2) : 0;
}

export function screenContentHeight(style, viewportHeight) {
  const px = value => parseFloat(value) || 0;
  // The computed min-height resolves svh to pixels in supporting browsers.
  const target = String(style.minHeight).endsWith('px') ? px(style.minHeight) : viewportHeight;
  return Math.max(0, target - px(style.paddingTop) - px(style.paddingBottom));
}

export function initContactClosing(doc = document) {
  const dialog = doc.querySelector('#contacto');
  const section = doc.querySelector('#cierre');
  const start = doc.querySelector('[data-open-contact]');
  if (!section || !dialog || !start) return;
  const form = dialog.querySelector('form');
  const status = form.querySelector('[role=status]');
  if (typeof dialog.showModal === 'function') {
    start.setAttribute('aria-haspopup', 'dialog');
    start.addEventListener('click', event => {
      event.preventDefault();
      dialog.showModal();
    });
    dialog.querySelector('[data-close-contact]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => start.focus({preventScroll:true}));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      if (!values.mensaje.trim()) {
        const field = form.elements.mensaje;
        field.setCustomValidity('Cuéntanos brevemente sobre tu proyecto.');
        field.reportValidity();
        return;
      }
      status.textContent = 'El correo está preparado para que lo revises y lo envíes desde tu aplicación. Tus datos permanecen aquí.';
      doc.defaultView.location.href = createContactDraft(values);
    });
    form.elements.mensaje.addEventListener('input', event => event.target.setCustomValidity(''));
  }
  const view = doc.defaultView;
  const headline = section.querySelector('.contact-headline');
  const lines = [...headline.querySelectorAll('.contact-headline-line')];
  const meta = section.querySelector('.contact-closing-meta');
  const bottom = section.querySelector('.contact-closing-bottom');
  let fitPending = false;
  let measuredMetaHeight = -1, measuredBottomHeight = -1;
  function fitHeadline() {
    fitPending = false;
    const available = headline.clientWidth;
    // Reserve the heading's real vertical space after the meta and form CTA.
    const sectionStyle = view.getComputedStyle(section);
    const gap = parseFloat(sectionStyle.rowGap) || 0;
    measuredMetaHeight = meta.offsetHeight;
    measuredBottomHeight = bottom.offsetHeight;
    const reserved = measuredMetaHeight + measuredBottomHeight + gap * 2 + 6;
    const height = screenContentHeight(sectionStyle, stableViewportSize(doc).height) - reserved;
    const widthFits = lines.flatMap(line => {
      const bounds = line.getBoundingClientRect();
      if (!bounds.width) return []; // The alternate orientation is hidden.
      const style = view.getComputedStyle(line);
      const size = parseFloat(style.fontSize);
      const heightPerEm = bounds.height / size || parseFloat(style.lineHeight) / size || .84;
      return [{line, size, width: bounds.width, next: fittedHeadlineSize(size, bounds.width, available), heightPerEm}];
    });
    const fits = fitHeadlineBlockHeight(widthFits, height);
    section.style.setProperty('--contact-copy-inset', `${headlineLeftInset(fits, available).toFixed(2)}px`);
    for (const {line, size, next} of fits) {
      if (Number.isFinite(next) && next > 0 && Math.abs(size - next) > .1) {
        line.style.setProperty('--line-fit', `${next.toFixed(2)}px`);
      }
    }
  }
  function scheduleFit() {
    if (!fitPending) { fitPending = true; view.requestAnimationFrame(fitHeadline); }
  }
  onStableViewportResize(scheduleFit, doc);
  if (view.ResizeObserver) {
    const observer = new view.ResizeObserver(() => {
      // Width-only changes (including the fitted copy inset) do not affect
      // the vertical height budget. Do not trigger another fit for those.
      if (measuredMetaHeight !== meta.offsetHeight || measuredBottomHeight !== bottom.offsetHeight) scheduleFit();
    });
    observer.observe(meta);
    observer.observe(bottom);
  }
  doc.fonts?.ready.then(scheduleFit);
  doc.fonts?.addEventListener?.('loadingdone', scheduleFit);
  scheduleFit();
  const darkSurfaces = [...doc.querySelectorAll('[data-dark-header]')];
  let pending = false;
  function updateHeader() {
    pending = false;
    const headerHeight = doc.querySelector('.site-header')?.getBoundingClientRect().height || 72;
    const activeSurface = darkSurfaces.find(surface => {
      const bounds = surface.getBoundingClientRect();
      return bounds.top < headerHeight * .5 && bounds.bottom > headerHeight * .5;
    });
    doc.body.classList.toggle('contact-header', Boolean(activeSurface));
    doc.body.classList.toggle('faq-header', activeSurface?.dataset.darkHeader === 'blue');
  }
  function schedule() {
    if (!pending) { pending = true; view.requestAnimationFrame(updateHeader); }
  }
  view.addEventListener('scroll', schedule, {passive:true});
  view.addEventListener('resize', schedule, {passive:true});
  updateHeader();
}
