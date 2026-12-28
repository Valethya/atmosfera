import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  timelineKeyIndex, initProcessTimeline, timelinePosition, timelineIndexForScroll,
  timelineScrollTarget, markerPercent, flowPosition
} from '../src/process-timeline.js';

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

function fixture({height=800, rootHeight=400, reducedMotion=false} = {}) {
  const mediaEvents = new Map(), events = new Map(), css = new Map();
  const viewport = {
    matches: false,
    addEventListener(type, fn) { mediaEvents.set(type, fn); },
    resize(mobile) { this.matches=mobile; mediaEvents.get('change')?.(); }
  };
  let nextFrame = 0;
  const pending = new Map();
  const view = {
    innerHeight:height, innerWidth:1000, scrollY:0, lastScroll:null,
    matchMedia(){return {matches:reducedMotion,addEventListener(){}}},
    addEventListener(type,fn){events.set(type,fn)},
    requestAnimationFrame(fn){pending.set(++nextFrame,fn);return nextFrame},
    cancelAnimationFrame(id){pending.delete(id)},
    scrollTo(options){this.lastScroll=options; if(options.behavior==='instant') this.scrollY=options.top;},
    setTimeout(){return 1},clearTimeout(){},
    flush(){ const tasks=[...pending.values()]; pending.clear(); tasks.forEach(fn=>fn()); },
    moveTo(y){this.scrollY=y;events.get('scroll')?.();this.flush();},
    dispatch(type,event){events.get(type)?.(event);this.flush();}
  };
  const copy = {};
  const panels = Array.from({length:6}, (_,i)=>({
    id:'step-'+i,dataset:{},inert:false,parent:copy,attrs:new Map(),
    setAttribute(name,value){this.attrs.set(name,value)},
    getBoundingClientRect(){return{top:1150+i*300-view.scrollY}}
  }));
  const buttons = panels.map(panel => ({
    attrs:new Map([['aria-controls',panel.id]]),events:{},
    getAttribute(name){return this.attrs.get(name)},setAttribute(name,value){this.attrs.set(name,value)},
    addEventListener(name,fn){this.events[name]=fn},focus(){this.focused=true;}
  }));
  const controls={hidden:true,style:{setProperty(name,value){css.set(name,value)}},querySelectorAll(){return buttons},getBoundingClientRect(){return {height:60}}};
  const wrapper = {
    dataset:{}, style:{setProperty(k,v){css.set(k,v)},removeProperty(k){css.delete(k)}},
    getBoundingClientRect(){return {top:1000-view.scrollY}}
  };
  const root={dataset:{},ownerDocument:{getElementById(id){return panels.find(p=>p.id===id)},querySelector(){return null},defaultView:view},contains(){return true},querySelector(sel){return sel==='.step-controls'?controls:copy},closest(){return wrapper},offsetHeight:rootHeight};
  return {root,viewport,panels,buttons,controls,copy,view,css,wrapper};
}
function active(panels){return panels.findIndex(p=>p.dataset.active==='true')}

test('selection uses one shared canvas at every breakpoint, without reparenting or hiding layout', () => {
  const {root,viewport,panels,buttons,controls,copy,view}=fixture();
  initProcessTimeline(root,viewport);
  assert.equal(controls.hidden,false);
  assert.equal(active(panels),0);
  assert.deepEqual(panels.map(p=>p.inert),[false,true,true,true,true,true]);
  assert.ok(panels.every(p=>p.parent===copy));
  buttons[3].events.click();
  assert.equal(buttons[3].getAttribute('aria-pressed'),'true');
  assert.equal(buttons[3].getAttribute('aria-expanded'),'true');
  assert.equal(active(panels),3);
  assert.equal(view.lastScroll.behavior,'smooth');
  view.moveTo(view.lastScroll.top);
  viewport.resize(true);
  assert.equal(active(panels),3);
  assert.ok(panels.every(p=>p.parent===copy));
  buttons[3].events.keydown({key:'ArrowDown',preventDefault(){}});
  assert.equal(active(panels),4);
  assert.equal(buttons[4].focused,true);
  view.moveTo(view.lastScroll.top);
  viewport.resize(false);
  assert.equal(active(panels),4);
});

test('marker progresses continuously, and hysteresis prevents flicker near stage boundaries', () => {
  const travel=1200, count=6;
  assert.equal(timelineIndexForScroll(-100, travel, count),0);
  assert.equal(timelineIndexForScroll(200, travel, count),1);
  assert.equal(timelineIndexForScroll(600, travel, count),3);
  assert.equal(timelineIndexForScroll(1400, travel, count),5);
  assert.equal(timelineIndexForScroll(201, travel, count,0),0);
  assert.equal(timelineIndexForScroll(214, travel, count,0),1);
  assert.equal(timelineIndexForScroll(199, travel, count,1),1);
  assert.equal(timelineIndexForScroll(184, travel, count,1),0);
  for(let i=0;i<count;i++) assert.equal(timelineIndexForScroll(timelineScrollTarget(i,travel,count),travel,count),i);
  const p1=markerPercent(timelinePosition(300,travel,count),count);
  const p2=markerPercent(timelinePosition(350,travel,count),count);
  assert.ok(p2>p1 && p2<markerPercent(2,count));
});

test('manual navigation crossfades once and native wheel input can cancel it', () => {
  const {root,panels,buttons,wrapper,view,css}=fixture();
  initProcessTimeline(root,fixture().viewport);
  assert.equal(wrapper.dataset.scrollMode,'sticky');
  const travel=parseFloat(css.get('--timeline-travel'));
  view.moveTo(1000-92+travel*.55);
  assert.equal(active(panels),3);
  buttons[5].events.click();
  assert.equal(active(panels),5);
  const target=view.lastScroll.top;
  const before=parseFloat(css.get('--step-position'));
  view.moveTo(target-100);
  assert.equal(active(panels),5);
  assert.ok(parseFloat(css.get('--step-position'))>=before);
  view.moveTo(target);
  view.moveTo(1000-92+travel*.1);
  assert.equal(active(panels),0);
  buttons[4].events.click();
  view.dispatch('wheel');
  assert.equal(active(panels),0);
});

test('short and reduced-motion screens retain every stage in document flow', () => {
  const {root,viewport,panels,buttons,wrapper,view}=fixture({rootHeight:900,reducedMotion:true});
  initProcessTimeline(root,viewport);
  assert.equal(wrapper.dataset.scrollMode,'flow');
  assert.ok(panels.every(p=>!p.inert && p.attrs.get('aria-hidden')==='false'));
  buttons[4].events.click();
  assert.equal(active(panels),4);
  assert.equal(view.lastScroll.behavior,'instant');
  view.flush();
  assert.equal(active(panels),4);
  assert.equal(flowPosition([100,300,500],200),.5);
  assert.equal(flowPosition([100,300,500],600),2);
});
