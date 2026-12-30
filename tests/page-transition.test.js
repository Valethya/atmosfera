import {test} from 'node:test';
import assert from 'node:assert/strict';
import {eligibleTransition, transitionRoute, mosaicTiles} from '../src/page-transition.js';

test('only owned, distinct internal pages use the page interference', () => {
  const home = new URL('https://example.test/');
  assert.equal(eligibleTransition(home, new URL('/landing-page/',home)), true);
  assert.equal(eligibleTransition(home, new URL('/proyectos/dam/',home)), true);
  assert.equal(eligibleTransition(home, new URL('/#construir',home)), false);
  assert.equal(eligibleTransition(home, new URL('/agenda',home)), false);
  assert.equal(eligibleTransition(home, new URL('https://damfilms.cl/')), false);
  assert.equal(eligibleTransition(home, new URL('mailto:hola@example.test')), false);
  assert.equal(eligibleTransition(new URL('/landing-page',home), new URL('/#ejemplo-dam',home)), true);
  assert.equal(transitionRoute(new URL('/landing-page/?demo=1#info',home)), '/landing-page?demo=1#info');
});
test('irregular interference blocks exactly tile the viewport', () => {
  const tiles = mosaicTiles();
  assert.equal(tiles.length,20);
  const seen = new Set();
  for (const t of tiles) {
    assert.ok(t.width > 0 && t.height > 0 && t.delay < 181 && t.revealDelay < 171);
    for(let y=t.top;y<t.top+t.height;y++) for(let x=t.left;x<t.left+t.width;x++) {
      const key = y*100+x;
      assert.ok(!seen.has(key));
      assert.ok(x>=0 && x<100 && y>=0 && y<100);
      seen.add(key);
    }
  }
  assert.equal(seen.size,10000);
  assert.ok(new Set(tiles.map(t=>t.width*t.height)).size>10);
});
