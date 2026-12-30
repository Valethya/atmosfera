import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onStableViewportResize, stableViewportSize} from '../src/stable-viewport.js';

test('toolbar and keyboard resize events never refit the stable layout; actual rotation does', () => {
  const events = {};
  const probe = {style:{}, clientWidth:390, clientHeight:664, setAttribute(){}};
  let observe, appended=0, changes=0;
  const doc = {
    createElement: () => probe,
    body: {append: () => appended++},
    defaultView: {
      innerHeight:664,
      addEventListener: (name,cb) => events[name]=cb,
      ResizeObserver: class {constructor(cb){observe=cb;} observe(target){assert.equal(target,probe);}},
    },
  };
  onStableViewportResize(() => changes++,doc);
  assert.deepEqual(stableViewportSize(doc),{width:390,height:664});
  assert.equal(appended,1);
  doc.defaultView.innerHeight=760; // Safari chrome collapsed
  events.resize();
  doc.defaultView.innerHeight=350; // keyboard
  events.resize();
  observe();
  assert.equal(changes,0);
  probe.clientWidth=664;
  probe.clientHeight=390;
  events.resize();
  observe();
  assert.equal(changes,1);
  assert.deepEqual(stableViewportSize(doc),{width:664,height:390});
});
