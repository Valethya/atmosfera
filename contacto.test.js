import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';

const origin = 'https://www.atmosferastudio.cl';
const valid = { nombre: 'Demo', correo: 'demo@example.com', mensaje: 'Información', website: '' };
const send = async (changes = {}, allowed = true, source = origin) => {
  const body = JSON.stringify({...valid,...changes});
  let mail;
  const response = await worker.fetch(new Request(origin+'/api/contacto', {
    method:'POST', body, headers: {origin:source,'content-type':'application/json','content-length':String(Buffer.byteLength(body))}
  }), {
    CONTACT_LIMIT:{ limit:async()=>({success:allowed}) },
    EMAIL:{send: async data=>{mail=data;}}
  });
  return {status:response.status,mail};
};
test('Destino fijo, respuesta al contacto',async()=>{
  const {status,mail}=await send({to:'other@example.com'});
  assert.equal(status,200);
  assert.equal(mail.to,'valentinarojas@atmosferastudio.cl');
  assert.equal(mail.replyTo,valid.correo);
});
test('Filtra solicitudes inválidas antes de enviar',async()=>{
  for(const args of [[{correo:'bad'}],[{website:'spam'}],[{mensaje:'  '}],[{mensaje:'x'.repeat(1801)}],[{},false],[{},true,'https://example.org']]){
    const result=await send(...args);
    assert.ok(result.status>=400);
    assert.equal(result.mail,undefined);
  }
});
