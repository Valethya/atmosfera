export function createContactDraft({nombre, correo, mensaje}) {
  const subject = 'Consulta sobre mi proyecto — Atmósfera';
  const body = `Nombre: ${nombre.trim()}\nCorreo: ${correo.trim()}\n\n${mensaje.trim()}`;
  return `mailto:hola@atmosferastudio.cl?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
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
  let pending = false;
  function updateHeader() {
    pending = false;
    const bounds = section.getBoundingClientRect();
    const headerHeight = doc.querySelector('.site-header')?.getBoundingClientRect().height || 72;
    doc.body.classList.toggle('contact-header', bounds.top < headerHeight * .5 && bounds.bottom > headerHeight * .5);
  }
  function schedule() {
    if (!pending) { pending = true; view.requestAnimationFrame(updateHeader); }
  }
  view.addEventListener('scroll', schedule, {passive:true});
  view.addEventListener('resize', schedule, {passive:true});
  updateHeader();
}
