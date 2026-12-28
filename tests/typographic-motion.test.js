import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sectionWordOffset, fittedWordSize } from '../src/typographic-motion.js';

test('long sections keep the word in the visible portion throughout the scroll and reach both edges', () => {
  for (const [h, w, v] of [[6500, 320, 900], [4200, 720, 844], [740, 410, 844], [1400, 290, 900]]) {
    assert.equal(sectionWordOffset(v, h, w, v), 0);
    assert.equal(sectionWordOffset(-h, h, w, v), h-w);
    for (let t=v-1;t>-h;t-=5) {
      const y=sectionWordOffset(t,h,w,v);
      assert.ok(y>=0 && y+w<=h);
      assert.ok(t+y<v && t+y+w>0, `word not visible: top=${t}, section=${h}, word=${w}`);
    }
  }
});
test('static reduced-motion treatment centers word in its section', () => {
  assert.equal(sectionWordOffset(-900, 2200, 400, 800, true),900);
  assert.equal(sectionWordOffset(600, 2200, 400, 800, true),900);
});
test('stacked mobile words span 96% of section width when the height allows', () => {
  // Three horizontal fragments, e.g. COM / PREN / DER.
  const layout={fontSize:120,wordWidth:260,wordHeight:324,sectionWidth:390,sectionHeight:1200,viewportHeight:844,stacked:true};
  const size=fittedWordSize(layout);
  assert.ok(Math.abs(layout.wordWidth*size/layout.fontSize-390*.96)<.01);
  assert.ok(layout.wordHeight*size/layout.fontSize<=844*.91);
});
test('stacked words respect the height of the section on short mobile screens', () => {
  const layout={fontSize:120,wordWidth:240,wordHeight:600,sectionWidth:320,sectionHeight:460,viewportHeight:560,stacked:true};
  const size=fittedWordSize(layout);
  assert.ok(Math.abs(layout.wordHeight*size/layout.fontSize-460)<.01);
  assert.ok(layout.wordWidth*size/layout.fontSize<=320*.96);
});
test('desktop word width adapts to each font with safe height cap', () => {
  const layout={fontSize:100,wordWidth:270,wordHeight:92,sectionWidth:1440,sectionHeight:1000,viewportHeight:900,stacked:false};
  const size=fittedWordSize(layout);
  assert.ok(Math.abs(layout.wordWidth*size/layout.fontSize - 1440*1.04)<.01);
});
