import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('content titles and manifesto retain their entrance animation; the kinetic hero is independent', () => {
  assert.match(html, /data-kinetic-hero/);
  assert.match(html, /id="hero-title" class="kinetic-wordmark"/);
  assert.equal((html.match(/class="kinetic-action"/g) || []).length, 3);
  assert.match(html, /id="offer-title" class="section-display-title headline-reveal"/);
  for (const id of ['process-title', 'projects-title', 'faq-title']) {
    assert.match(html, new RegExp('id="' + id + '">\\s*<strong class="headline-reveal section-display-title"'));
  }
  assert.match(html, /class="principle-manifesto headline-reveal headline-reveal-alternate"/);
  assert.match(html, /id="closing-title" class="contact-headline headline-reveal headline-reveal-alternate"/);
});

test('section labels no longer contain indices, while timeline steps retain them', () => {
  assert.doesNotMatch(html, /<span>0[234]<\/span>|05 \/ CONTACTO/);
  assert.match(html, /<span>CONTACTO<\/span>/);
  for (let index = 1; index <= 6; index++) {
    assert.ok(html.includes('<b>0' + index + '</b>'));
  }
});

test('only the contact and manifesto alternate horizontal entrances for each line', () => {
  const css = readFileSync(new URL('../src/section-headlines.css', import.meta.url), 'utf8');
  assert.equal((html.match(/headline-reveal-alternate/g) || []).length, 2);
  assert.match(css, /:is\(\.contact-headline-line, \.manifesto-line\):nth-child\(even\)\s*\{\s*--headline-enter-x: 5vw/);
  assert.match(css, /translateX\(var\(--headline-enter-x, -5vw\)\)/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)/);
});
