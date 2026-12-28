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

test('three-line headline maximizes its width without overflowing or exceeding the cap', async () => {
  const {fittedHeadlineSize} = await import('../src/contact-closing.js');
  assert.equal(fittedHeadlineSize(80, 320, 360, 288), 88.2);
  assert.equal(fittedHeadlineSize(260, 1200, 1000, 288), 212.33333333333334);
  assert.equal(fittedHeadlineSize(260, 500, 1200, 288), 288);
  assert.equal(fittedHeadlineSize(80, 0, 360, 288), 80);
});
