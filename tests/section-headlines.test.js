import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sectionHeadlineFits, manifestoLineFits} from '../src/section-headlines.js';

function setup(width) {
  const make = (ratio, size) => ({size,ratio,getBoundingClientRect(){return{width:this.size*this.ratio}}});
  const lines=[make(5.5,50),make(3.65,80)];
  const merged=make(9.35,80);
  const title={clientWidth:width,querySelectorAll(){return lines},querySelector(){return merged}};
  return {title,lines,merged,getStyle:line=>({fontSize:String(line.size)})};
}
test('each intentional mobile line consumes 98.5 percent of the content width independently', () => {
  for(const width of [296,344,650,792]) {
    const {title,lines,getStyle}=setup(width);
    const results=sectionHeadlineFits(title,true,getStyle);
    assert.equal(results.length,2);
    assert.notEqual(results[0].next,results[1].next);
    for(let i=0;i<lines.length;i++) assert.ok(Math.abs(results[i].next*lines[i].ratio-width*.985)<.001);
  }
});
test('wide headings fit all words together and respond to the actual container', () => {
  const {title,merged,getStyle}=setup(1160);
  const result=sectionHeadlineFits(title,false,getStyle);
  assert.equal(result.length,1);
  assert.ok(Math.abs(result[0].next*merged.ratio-1160*.985)<.001);
  title.clientWidth=820;
  const smaller=sectionHeadlineFits(title,false,getStyle);
  assert.ok(Math.abs(smaller[0].next*merged.ratio-820*.985)<.001);
  title.clientWidth=0;
  assert.deepEqual(sectionHeadlineFits(title,false,getStyle),[]);
});

test('manifesto fills the available width line by line in either responsive layout', () => {
  for (const width of [296, 366, 740, 1388]) {
    const {title,lines,getStyle}=setup(width);
    const hidden={size:20, getBoundingClientRect:()=>({width:0})};
    title.querySelectorAll=()=>[...lines,hidden];
    const fits=manifestoLineFits(title,getStyle);
    assert.equal(fits.length,2);
    for (const {line,next} of fits) assert.ok(Math.abs(next*line.ratio - width*.985)<.001);
  }
});


test('short and long manifesto lines always keep their own full-width fit, including after resize', () => {
  const make = (ratio, size) => ({
    ratio, size, getBoundingClientRect() { return {width: this.ratio * this.size}; }
  });
  const lines = [make(4.1, 100), make(2.5, 160), make(8.5, 45), make(3.2, 130), make(5, 80), make(9, 43)];
  const manifesto = {clientWidth: 366, querySelectorAll: () => lines};
  const style = line => ({fontSize: String(line.size)});
  for (const width of [366, 960, 296, 1388]) {
    manifesto.clientWidth = width;
    for (const {line, next} of manifestoLineFits(manifesto, style)) {
      assert.ok(Math.abs(next * line.ratio - width * .985) < .001);
      line.size = next;
    }
  }
});


test('manifesto can balance a smaller closing line while keeping its accent full-width', () => {
  const {title,lines,getStyle}=setup(366);
  lines[1].dataset={manifestoWidth:'0.7'};
  const fits=manifestoLineFits(title,getStyle);
  assert.ok(Math.abs(fits[0].next*lines[0].ratio - title.clientWidth*.985)<.001);
  assert.ok(Math.abs(fits[1].next*lines[1].ratio - title.clientWidth*.985*.7)<.001);
  lines[1].dataset.manifestoWidth='1.5';
  assert.ok(Math.abs(manifestoLineFits(title,getStyle)[1].next*lines[1].ratio - title.clientWidth*.985)<.001);
});


test('poster typography fits its own grid area, leaving room for the colored sparks', () => {
  const {title,lines,getStyle}=setup(366);
  const cells=[{clientWidth:238},{clientWidth:366}];
  lines.forEach((line,i) => line.closest=()=>cells[i]);
  for (const widths of [[238,366],[500,1100],[197,296]]) {
    cells.forEach((cell,i) => cell.clientWidth=widths[i]);
    const fits=manifestoLineFits(title,getStyle);
    for (let i=0;i<fits.length;i++) {
      assert.ok(Math.abs(fits[i].next*lines[i].ratio - widths[i]*.985)<.001);
    }
  }
});
