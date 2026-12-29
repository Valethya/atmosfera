import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('major titles and manifesto share the same entrance animation', () => {
  assert.match(html, /class="hero-title-row headline-reveal"/);
  assert.match(html, /id="offer-title" class="section-display-title headline-reveal"/);
  for (const id of ['process-title', 'projects-title', 'faq-title']) {
    assert.match(html, new RegExp('id="' + id + '">\\s*<strong class="headline-reveal section-display-title"'));
  }
  assert.match(html, /class="principle-manifesto headline-reveal"/);
  assert.match(html, /id="closing-title" class="contact-headline headline-reveal"/);
});

test('section labels no longer contain indices, while timeline steps retain them', () => {
  assert.doesNotMatch(html, /<span>0[234]<\/span>|05 \/ CONTACTO/);
  assert.match(html, /<span>CONTACTO<\/span>/);
  for (let index = 1; index <= 6; index++) {
    assert.ok(html.includes('<b>0' + index + '</b>'));
  }
});
