import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createContactDraft} from '../src/contact-closing.js';
test('draft encodes form values and keeps a fixed recipient', () => {
  const result = createContactDraft({nombre:' Valen ',correo:'test@example.com',mensaje:' Hola & gracias. ¿Qué sigue? '});
  const url = new URL(result);
  assert.equal(url.pathname,'hola@atmosferastudio.cl');
  assert.equal(url.searchParams.get('subject'),'Consulta sobre mi proyecto — Atmósfera');
  assert.equal(url.searchParams.get('body'),'Nombre: Valen\nCorreo: test@example.com\n\nHola & gracias. ¿Qué sigue?');
});
