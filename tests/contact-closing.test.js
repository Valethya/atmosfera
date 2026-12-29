import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createContactDraft, fitHeadlineBlockHeight, screenContentHeight, fittedHeadlineWithCircle} from '../src/contact-closing.js';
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

test('viewport height fits an oversized headline proportionally and preserves its width cap', () => {
  const fits = [500, 560, 280].map(next => ({next, heightPerEm: .84}));
  const result = fitHeadlineBlockHeight(fits, 510);
  const height = result.reduce((sum, fit) => sum + fit.next * fit.heightPerEm, 0);
  assert.ok(height <= 510 && height > 509.99);
  assert.ok(Math.abs(result[0].next / fits[0].next - result[2].next / fits[2].next) < .0001);
  assert.deepEqual(fitHeadlineBlockHeight(fits, 2000), fits);
});

test('manifesto fits six lines to a short viewport while retaining legibility', () => {
  const fits = [110, 75, 98, 85, 120, 100].map((next, i) => ({next, heightPerEm: i === 4 ? 1.04 : .96}));
  const result = fitHeadlineBlockHeight(fits, 380);
  assert.ok(result.reduce((sum, line) => sum + line.next * line.heightPerEm, 0) <= 380);
  assert.ok(result.every((line, i) => line.next <= fits[i].next && line.next >= 24));
  const exceptional = fitHeadlineBlockHeight(fits, 40);
  assert.ok(exceptional.every(line => line.next === 24));
});

test('height budget uses the visible viewport with section padding removed', () => {
  assert.equal(screenContentHeight({minHeight:'720px',paddingTop:'80px',paddingBottom:'28px'}, 740), 612);
  assert.equal(screenContentHeight({minHeight:'100dvh',paddingTop:'80px',paddingBottom:'28px'}, 740), 632);
});

test('the circular CTA and lower headline line fit the same horizontal row', () => {
  for (const width of [900, 1366, 1920]) {
    const font = fittedHeadlineWithCircle(100, 410, 84, width, 24);
    const textWidth = font * 4.10;
    const circle = font * .84;
    assert.ok(Math.abs(textWidth + circle - (width - 24) * .985) < .001);
    assert.ok(textWidth + circle + 24 <= width);
  }
});
