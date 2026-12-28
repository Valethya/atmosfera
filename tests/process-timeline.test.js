import {test} from 'node:test';
import assert from 'node:assert/strict';
import {timelineKeyIndex, initProcessTimeline} from '../src/process-timeline.js';

test('keyboard navigation follows the horizontal and vertical timelines', () => {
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
  const events = new Map();
  const viewport = {
    matches: false,
    addEventListener(type, fn) { events.set(type, fn); },
    resize(mobile) { this.matches=mobile; events.get('change')?.(); }
  };
  const panels = Array.from({length:6}, (_,i)=>({id:'step-'+i,hidden:false,getBoundingClientRect(){return{bottom:400}}}));
  const copy = {append(panel){panel.parent=this}};
  const buttons = panels.map(panel => ({
    attrs:new Map([['aria-controls',panel.id]]),events:{},
    getAttribute(name){return this.attrs.get(name)},setAttribute(name,value){this.attrs.set(name,value)},
    addEventListener(name,fn){this.events[name]=fn},after(panel){panel.parent=this},
    getBoundingClientRect(){return{top:120}},scrollIntoView(){},focus(){this.focused=true;}
  }));
  const controls={hidden:true,style:{setProperty(name,value){this[name]=value}},querySelectorAll(){return buttons}};
  const root={dataset:{},ownerDocument:{getElementById(id){return panels.find(p=>p.id===id)},querySelector(){return null},defaultView:{innerHeight:800}},contains(){return true},querySelector(sel){return sel==='.step-controls'?controls:copy}};
  return {root,viewport,panels,buttons,controls,copy};
}

test('timeline keeps exactly one open panel and preserves selection across breakpoints', () => {
  const {root,viewport,panels,buttons,controls,copy}=fixture();
  initProcessTimeline(root,viewport);
  assert.equal(controls.hidden,false);
  assert.deepEqual(panels.map(p=>p.hidden),[false,true,true,true,true,true]);
  assert.ok(panels.every(p=>p.parent===copy));
  buttons[3].events.click();
  assert.equal(buttons[3].getAttribute('aria-pressed'),'true');
  assert.equal(buttons[3].getAttribute('aria-expanded'),'true');
  assert.equal(panels[3].hidden,false);
  assert.equal(panels.filter(p=>!p.hidden).length,1);
  viewport.resize(true);
  panels.forEach((panel,i)=>assert.equal(panel.parent,buttons[i]));
  assert.equal(panels[3].hidden,false);
  buttons[3].events.keydown({key:'ArrowDown',preventDefault(){}});
  assert.equal(panels[4].hidden,false);
  assert.equal(buttons[4].focused,true);
  viewport.resize(false);
  assert.ok(panels.every(p=>p.parent===copy));
  assert.equal(panels[4].hidden,false);
  assert.equal(panels.filter(p=>!p.hidden).length,1);
});
