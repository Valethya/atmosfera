const recipient = 'valentinarojas@atmosferastudio.cl';
const result = status => Response.json({ ok: status === 200 }, {
  status, headers: { 'Cache-Control': 'no-store' }
});

async function contact(request, env) {
  if (request.method !== 'POST') return result(405);
  if (request.headers.get('origin') !== new URL(request.url).origin) return result(403);
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return result(415);
  const length = Number(request.headers.get('content-length'));
  if (!length || length > 12288) return result(413);
  const key = request.headers.get('CF-Connecting-IP') || 'local';
  if (!(await env.CONTACT_LIMIT.limit({ key })).success) return result(429);
  const data = await request.json().catch(() => null);
  if (!data || data.website || !['nombre','correo','mensaje'].every(k => typeof data[k] === 'string')) return result(400);
  const [name,email,message] = [data.nombre,data.correo,data.mensaje].map(v => v.trim());
  if (!name || name.length > 90 || /[\r\n]/.test(name) || !message || message.length > 1800 ||
      email.length > 254 || !/^[^@\s<>,;:"]+@[^@\s<>,;:"]+\.[^@\s<>,;:"]+$/.test(email)) return result(400);
  await env.EMAIL.send({
    from: 'web@contacto.atmosferastudio.cl',
    to: recipient,
    replyTo: email,
    subject: 'Nueva consulta desde Atmósfera Studio',
    text: `Nombre: ${name}\nCorreo: ${email}\n\n${message}`
  });
  return result(200);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/contacto') {
      try { return await contact(request, env); }
      catch { return result(502); }
    }
    if (url.pathname === '/agenda' || url.pathname.startsWith('/agenda/')) {
      url.hostname = 'atmosfera-agenda.vercel.app';
      return fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  }
};
