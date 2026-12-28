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

test('each headline line independently fits almost the entire width', async () => {
  const {fittedHeadlineSize} = await import('../src/contact-closing.js');
  for (const width of [296, 366, 748, 1384, 2504]) {
    const lines = [2.017, 1.857, 3.845];
    const fitted = lines.map(ratio => fittedHeadlineSize(100, 100 * ratio, width));
    for (let i=0; i<lines.length; i++) {
      assert.ok(Math.abs(fitted[i]*lines[i] - width*.985) < .001);
    }
    assert.ok(fitted[1] > fitted[0] && fitted[0] > fitted[2]);
  }
  assert.equal(fittedHeadlineSize(80, 0, 360), 80);
});
