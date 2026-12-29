import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitHeroBrand} from '../src/hero-layout.js';

test('the wordmark grows to occupy its column on desktop and mobile', () => {
  for (const available of [290, 344, 860, 1500]) {
    const size = fitHeroBrand(100, 410, available, 1000, 1.5);
    assert.ok(Math.abs(size * 4.1 - available * .985) < .001);
  }
});

test('the wordmark is capped in short landscape viewports', () => {
  const size = fitHeroBrand(100, 410, 1600, 270, 1.5);
  assert.equal(size, 180);
  assert.equal(fitHeroBrand(100, 410, 1600, 20, 1.5), 32);
});
