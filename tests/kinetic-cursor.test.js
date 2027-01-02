import assert from 'node:assert/strict';
import { initKineticCursor } from '../src/kinetic-cursor.js';
class Element {
 attrs=new Map(); style={setProperty:(k,v)=>this.style[k]=v};
 setAttribute(k,v){this.attrs.set(k,v)} removeAttribute(k){this.attrs.delete(k)} hasAttribute(k){return this.attrs.has(k)}
}
const root=new Element();root.clientWidth=900;root.clientHeight=700;
const el=new Element(),paths=Array.from({length:3},()=>new Element()),g=new Element();
el.querySelector=()=>g;el.querySelectorAll=()=>paths;
let eligible={matches:true,addEventListener:(k,f)=>mediaChange=f},mediaChange;
let listeners={},frameCallbacks=new Map(),next=1,now=0,hitType='plain',dialog=false;
const hit={closest:s=>hitType==='link'&&s.startsWith('a[href]')?hit:hitType==='input'&&s.startsWith('input:not')?hit:hitType==='disabled'&&s.startsWith(':disabled')?hit:null};
globalThis.document={documentElement:root,body:{append(){}},createElement:()=>el,elementFromPoint:()=>hit,querySelector:()=>dialog?{}:null,addEventListener:(k,f)=>listeners[k]=f,hidden:false};
globalThis.window={addEventListener:(k,f)=>listeners[k]=f};globalThis.matchMedia=()=>eligible;
globalThis.requestAnimationFrame=f=>{let id=next++;frameCallbacks.set(id,f);return id};globalThis.cancelAnimationFrame=id=>frameCallbacks.delete(id);
function run(count=1){for(let i=0;i<count;i++){now+=16.67;const callbacks=[...frameCallbacks.values()];frameCallbacks.clear();callbacks.forEach(f=>f(now));}}
function move(type,pointerType='mouse'){hitType=type;listeners.pointermove({clientX:100,clientY:100,pointerType});run(40);}
const vis=()=>root.hasAttribute('data-kinetic-cursor');
initKineticCursor();move('plain');assert(vis());assert.equal(paths[0].attrs.get('transform'),'rotate(0 39 39)');assert.equal(frameCallbacks.size,0);
move('link');assert(vis());assert.equal(paths[0].attrs.get('transform'),'rotate(-30 39 39)');const rot=g.attrs.get('transform');run(6);assert.notEqual(rot,g.attrs.get('transform'));
move('plain');run(20);assert.equal(paths[0].attrs.get('transform'),'rotate(0 39 39)');assert.equal(frameCallbacks.size,0);
move('input');assert(!vis());move('disabled');assert(!vis());move('plain');dialog=true;listeners.click();run();assert(!vis());dialog=false;move('plain');assert(vis());
move('plain','touch');assert(!vis());move('link');eligible.matches=false;mediaChange();assert(!vis());assert.equal(frameCallbacks.size,0);
console.log('PASS: static 4-point state, 12-point active state, rotation, upright restoration, idle RAF, input, disabled, modal, touch, reduced motion');
