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

test('scroll boundaries and manual selections share the same mapping', async () => {
  const {timelineIndexForScroll, timelineScrollTarget} = await import('../src/process-timeline.js');
  const travel = 1200;
  assert.equal(timelineIndexForScroll(-100, travel, 6), 0);
  assert.equal(timelineIndexForScroll(200, travel, 6), 1);
  assert.equal(timelineIndexForScroll(600, travel, 6), 3);
  assert.equal(timelineIndexForScroll(1200, travel, 6), 5);
  assert.equal(timelineIndexForScroll(1400, travel, 6), 5);
  for (let i = 0; i < 6; i++) {
    assert.equal(timelineIndexForScroll(timelineScrollTarget(i, travel, 6), travel, 6), i);
  }
});

test('sticky mode keeps the selected step synchronized with scrolling and clicking', () => {
  const {root,viewport,panels,buttons}=fixture();
  const events = {};
  const css = new Map();
  const wrapper = {
    dataset:{}, style:{setProperty(k,v){css.set(k,v)},removeProperty(k){css.delete(k)}},
    getBoundingClientRect(){return {top:1000-view.scrollY}}
  };
  const view = root.ownerDocument.defaultView;
  Object.assign(view, {
    scrollY:0,
    matchMedia(){return{matches:false,addEventListener(){}}},
    addEventListener(type,fn){events[type]=fn},
    requestAnimationFrame(fn){this.pending=fn;return 1},
    scrollTo({top}){this.scrollY=top;events.scroll?.()}
  });
  root.closest=()=>wrapper;
  root.offsetHeight=400;
  initProcessTimeline(root,viewport);
  assert.equal(wrapper.dataset.scrollMode,'sticky');
  assert.equal(panels[0].hidden,false);
  const travel=parseFloat(css.get('--timeline-travel'));
  view.scrollY=1000-92+travel*.55;
  events.scroll(); view.pending();
  assert.equal(panels[3].hidden,false);
  buttons[5].events.click();
  view.pending();
  assert.equal(panels[5].hidden,false);
  view.scrollY=1000-92+travel*.1;
  events.scroll(); view.pending();
  assert.equal(panels[0].hidden,false);
  // When the pinned layout cannot fit, keep all stages readable in document flow.
  root.offsetHeight=900;
  viewport.resize(true);
  assert.equal(wrapper.dataset.scrollMode,'flow');
  assert.ok(panels.every(p=>!p.hidden));
  panels.forEach((panel,i)=>assert.equal(panel.parent,buttons[i]));
});
