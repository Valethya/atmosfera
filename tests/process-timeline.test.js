import {test} from 'node:test';
import assert from 'node:assert/strict';
import {timelineKeyIndex, initProcessTimeline} from '../src/process-timeline.js';

test('keyboard navigation follows the timeline', () => {
  assert.equal(timelineKeyIndex('ArrowRight', 0, 6, false), 1);
  assert.equal(timelineKeyIndex('ArrowLeft', 0, 6, false), 0);
  assert.equal(timelineKeyIndex('ArrowDown', 3, 6, true), 4);
  assert.equal(timelineKeyIndex('ArrowUp', 4, 6, true), 3);
  assert.equal(timelineKeyIndex('ArrowDown', 3, 6, false), undefined);
  assert.equal(timelineKeyIndex('Home', 3, 6, false), 0);
  assert.equal(timelineKeyIndex('End', 3, 6, true), 5);
  assert.equal(timelineKeyIndex('ArrowRight', 5, 6, true), 5);
});

function fixture() {
  const viewport = {matches:false};
  const calls = [];
  const copy = {contains(panel){return panels.includes(panel)}};
  const panels = Array.from({length:6}, (_,i)=>({
    id:'step-'+i,dataset:{},inert:false,parent:copy,attrs:new Map(),
    setAttribute(name,value){this.attrs.set(name,value)}
  }));
  const buttons = panels.map(panel => ({
    attrs:new Map([['aria-controls',panel.id]]),events:{},
    getAttribute(name){return this.attrs.get(name)},setAttribute(name,value){this.attrs.set(name,value)},
    addEventListener(name,fn){this.events[name]=fn},
    focus(options){calls.push(['focus',options])}
  }));
  const controls={hidden:true,querySelectorAll(){return buttons}};
  const view = {
    matchMedia(){return viewport},
    addEventListener(name){calls.push(['window-listener',name])},
    scrollTo(){calls.push(['scrollTo'])},
  };
  const root={dataset:{},ownerDocument:{getElementById(id){return panels.find(p=>p.id===id)},defaultView:view},querySelector(sel){return sel==='.step-controls'?controls:copy}};
  return {root,viewport,panels,buttons,controls,copy,calls};
}
function active(panels){return panels.findIndex(p=>p.dataset.active==='true')}

test('manual selection switches the single visible stage without scrolling or moving the panel layout', () => {
  const {root,viewport,panels,buttons,controls,copy,calls}=fixture();
  initProcessTimeline(root,viewport);
  assert.equal(controls.hidden,false);
  assert.equal(active(panels),0);
  assert.deepEqual(panels.map(p=>p.inert),[false,true,true,true,true,true]);
  assert.ok(panels.every(p=>p.parent===copy));
  buttons[3].events.click();
  assert.equal(active(panels),3);
  assert.equal(buttons[3].getAttribute('aria-pressed'),'true');
  assert.equal(buttons[3].getAttribute('aria-expanded'),'true');
  assert.equal(panels[3].attrs.get('aria-hidden'),'false');
  assert.equal(panels[0].attrs.get('aria-hidden'),'true');
  assert.ok(panels.every(p=>p.parent===copy));
  assert.deepEqual(calls,[]);
  viewport.matches=true;
  buttons[3].events.keydown({key:'ArrowDown',preventDefault(){}});
  assert.equal(active(panels),4);
  assert.deepEqual(calls,[['focus',{preventScroll:true}]]);
  assert.ok(panels.every(p=>p.parent===copy));
});

test('selection stays unchanged on initialization repeated or a viewport change', () => {
  const {root,viewport,panels,buttons,calls}=fixture();
  initProcessTimeline(root,viewport);
  buttons[5].events.click();
  viewport.matches=true;
  initProcessTimeline(root,viewport);
  assert.equal(active(panels),5);
  assert.deepEqual(calls,[]);
});
