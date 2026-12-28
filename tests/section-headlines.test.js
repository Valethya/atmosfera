import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sectionHeadlineFits, manifestoLineFits, fitManifestoHeight} from '../src/section-headlines.js';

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


test('the feature remains full-width while the supporting text fits the available height', () => {
  const lines = [
    {next: 180, lineHeight: 1.02, feature: false},
    {next: 480, lineHeight: .98, feature: true},
    {next: 120, lineHeight: 1.02, feature: false},
    {next: 95, lineHeight: 1.02, feature: false},
  ];
  const result = fitManifestoHeight(lines, 700);
  assert.equal(result[1].next, 480);
  assert.ok(result[0].next < 180);
  assert.ok(result.reduce((sum, line) => sum + line.next * line.lineHeight, 0) <= 700);
  const short = fitManifestoHeight(lines, 400);
  assert.equal(short[1].next, 480);
  assert.ok(short.filter(line => !line.feature).every(line => line.next === 24));
});
