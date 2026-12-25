import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {initialFocus,restoreFocus,changeFocus,settleFocus} from '../../packages/domain/focus-state.js';
test('pause, theme switching and resume preserve the countdown; expiry settles once',()=>{
 let state=changeFocus(initialFocus(),{type:'toggle'},1000);
 state=changeFocus(state,{type:'toggle'},61000);assert.equal(state.timer.remaining,1440);
 state=changeFocus(state,{type:'space',value:'rain'},100000);
 state=changeFocus(state,{type:'toggle'},200000);assert.equal(settleFocus(state,201000),state);
 state=settleFocus(state,1640000);assert.deepEqual(state.timer,{remaining:0,deadline:null});
 assert.equal(settleFocus(state,99999999),state);assert.equal(state.space,'rain');
});
test('duration and reset validate input and restart the timer',()=>{
 let state=changeFocus(initialFocus(),{type:'toggle'},1000);
 assert.throws(()=>changeFocus(state,{type:'duration',seconds:300},1001));
 state=changeFocus(state,{type:'reset',seconds:300},100000);assert.deepEqual(state.timer,{remaining:300,deadline:null});
 state=changeFocus(state,{type:'toggle'},200000);state=settleFocus(state,500000);assert.equal(state.timer.remaining,0);
 assert.throws(()=>changeFocus(state,{type:'space',value:'invalid'}));
 assert.throws(()=>changeFocus(state,{type:'plant',value:'pine'}));
 assert.deepEqual(restoreFocus({space:'unknown',timer:{remaining:-1,deadline:null}}),initialFocus());
});
test('legacy garden state restores themes and countdown without garden or audio fields',()=>{
 const legacy={...initialFocus(),space:'rain',completed:10,totalSeconds:9000,plant:'pine',sound:true,volume:0.5,timer:{remaining:712,deadline:null}};
 const value=restoreFocus(legacy);assert.equal(value.space,'rain');assert.equal(value.timer.remaining,712);
 for(const key of ['completed','totalSeconds','plant','sound','volume'])assert.equal(key in value,false);
});
test('native theme deletion and timer survive restart, including the legacy data file',async()=>{
 const {createFocusStore}=createRequire(import.meta.url)('../../apps/desktop/src/kit/focus-store.cjs');
 const directory=mkdtempSync(path.join(tmpdir(),'snapkit-focus-')),options={app:{getPath:()=>directory},setDeadline:()=>{},onChange:()=>{}};
 let store;
 try{
  writeFileSync(path.join(directory,'focus-garden.json'),JSON.stringify({...initialFocus(),plant:'pine',completed:5,totalSeconds:7500,timer:{remaining:712,deadline:null}}));
  store=await createFocusStore(options);assert.equal(store.state().timer.remaining,712);
  store.action({type:'theme:save',theme:{id:'custom-00000000-0000-4000-8000-000000000001',name:'Persistent studio',scene:'gradient',accent:'#ff7799',background:'#552233'}});
  store.action({type:'theme:delete',value:'forest'});store.dispose();store=await createFocusStore(options);
  assert.equal(store.state().themes.some(t=>t.id==='forest'),false);assert.equal(store.state().themes.at(-1).name,'Persistent studio');
  assert.equal(store.state().space,'custom-00000000-0000-4000-8000-000000000001');assert.equal(store.state().timer.remaining,712);
  store.legacyTimer({remaining:712,deadline:Date.now()-10});assert.deepEqual(store.state().timer,{remaining:0,deadline:null});
 }finally{store?.dispose();rmSync(directory,{recursive:true,force:true});}
});

test('resume reconciles wall time once and disposal cancels pending expiry',async t=>{
 const {EventEmitter}=await import('node:events');
 const {createFocusStore}=createRequire(import.meta.url)('../../apps/desktop/src/kit/focus-store.cjs');
 t.mock.timers.enable({apis:['Date','setTimeout'],now:10000});
 const directory=mkdtempSync(path.join(tmpdir(),'snapkit-focus-'));
 const powerMonitor=new EventEmitter(),changes=[];
 const store=await createFocusStore({app:{getPath:()=>directory},powerMonitor,setDeadline:()=>{},onChange:s=>changes.push(s.timer)});
 try{
  store.action({type:'toggle'});
  t.mock.timers.setTime(Date.now()+1501000);
  powerMonitor.emit('resume');
  assert.deepEqual(changes.at(-1),{remaining:0,deadline:null});
  t.mock.timers.tick(1501000);
  assert.equal(changes.length,2);
  store.action({type:'toggle'});
  store.dispose();
  assert.equal(powerMonitor.listenerCount('resume'),0);
  t.mock.timers.tick(1501000);
  assert.equal(changes.length,3);
 }finally{store.dispose();rmSync(directory,{recursive:true,force:true});}
});
