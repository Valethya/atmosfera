import './contacto.css';

const form = document.querySelector('#contacto');
const button = form.querySelector('button');
const status = form.querySelector('[role=status]');
const message = form.elements.mensaje;
message.addEventListener('input', () => message.setCustomValidity(''));

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  if (!message.value.trim()) {
    message.setCustomValidity('Cuéntanos brevemente qué necesitas.');
    message.reportValidity();
    return;
  }
  button.disabled = true;
  status.textContent = 'Enviando…';
  try {
    const response = await fetch('/api/contacto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
      signal: AbortSignal.timeout(15000)
    });
    if (response.status === 429) {
      status.textContent = 'Has enviado varias consultas. Espera un minuto para volver a intentarlo.';
      return;
    }
    if (!response.ok || (await response.json()).ok !== true) throw new Error();
    form.reset();
    status.textContent = 'Consulta enviada. Te responderemos por correo.';
  } catch {
    status.textContent = 'No pudimos confirmar el envío. Conservamos tu texto aquí. Puedes escribirnos directamente al correo de abajo.';
  } finally {
    button.disabled = false;
  }
});
