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

// Reserve a circular companion with the same height as the text line.
export function fittedHeadlineWithCircle(fontSize, lineWidth, lineHeight, availableWidth, gap = 0) {
  return fittedHeadlineSize(fontSize, lineWidth + lineHeight, Math.max(0, availableWidth - gap));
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

export function screenContentHeight(style, viewportHeight) {
  const px = value => parseFloat(value) || 0;
  // The computed min-height resolves dvh to pixels in supporting browsers.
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
  const composition = section.querySelector('.contact-composition');
  const circleLayout = view.matchMedia('(min-width: 900px) and (min-height: 500px) and (min-aspect-ratio: 4/5)');
  const bottom = section.querySelector('.contact-closing-bottom');
  let fitPending = false;
  function fitHeadline() {
    fitPending = false;
    const available = headline.clientWidth;
    // Reserve the heading's real vertical space after the meta and form CTA.
    const sectionStyle = view.getComputedStyle(section);
    const gap = parseFloat(sectionStyle.rowGap) || 0;
    const compositionGap = parseFloat(view.getComputedStyle(composition).rowGap) || 0;
    const circleGap = circleLayout.matches
      ? parseFloat(view.getComputedStyle(headline.querySelector('.contact-headline-landscape')).columnGap) || 0
      : 0;
    const reserved = meta.offsetHeight + bottom.offsetHeight + gap + compositionGap + 6;
    const height = screenContentHeight(sectionStyle, view.innerHeight) - reserved;
    const widthFits = lines.flatMap(line => {
      const bounds = line.getBoundingClientRect();
      if (!bounds.width) return []; // The alternate orientation is hidden.
      const style = view.getComputedStyle(line);
      const size = parseFloat(style.fontSize);
      const heightPerEm = bounds.height / size || parseFloat(style.lineHeight) / size || .84;
      const withCircle = circleLayout.matches && line.matches('.contact-headline-landscape .contact-headline-line:last-child');
      const next = withCircle
        ? fittedHeadlineWithCircle(size, bounds.width, size * heightPerEm, available, circleGap)
        : fittedHeadlineSize(size, bounds.width, available);
      return [{line, size, next, heightPerEm, withCircle}];
    });
    const fits = fitHeadlineBlockHeight(widthFits, height);
    const companion = fits.find(fit => fit.withCircle);
    if (companion) {
      composition.style.setProperty('--contact-circle', `${(companion.next * companion.heightPerEm).toFixed(2)}px`);
      composition.style.setProperty('--contact-bottom-height', `${bottom.offsetHeight}px`);
    } else {
      composition.style.removeProperty('--contact-circle');
      composition.style.removeProperty('--contact-bottom-height');
    }
    for (const {line, size, next} of fits) {
      if (Number.isFinite(next) && next > 0 && Math.abs(size - next) > .1) {
        line.style.setProperty('--line-fit', `${next.toFixed(2)}px`);
      }
    }
  }
  function scheduleFit() {
    if (!fitPending) { fitPending = true; view.requestAnimationFrame(fitHeadline); }
  }
  view.addEventListener('resize', scheduleFit, {passive:true});
  circleLayout.addEventListener('change', scheduleFit);
  view.visualViewport?.addEventListener('resize', scheduleFit, {passive:true});
  if (view.ResizeObserver) {
    const observer = new view.ResizeObserver(scheduleFit);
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
