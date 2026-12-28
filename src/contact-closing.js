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
  let fitPending = false;
  function fitHeadline() {
    fitPending = false;
    const available = headline.clientWidth;
    // Read all widths before writing new sizes. No height cap and no text scaling.
    const fits = lines.map(line => {
      const size = parseFloat(view.getComputedStyle(line).fontSize);
      const width = line.getBoundingClientRect().width;
      return {line, size, next: fittedHeadlineSize(size, width, available)};
    });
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
