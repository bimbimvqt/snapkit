'use strict';
const fs=require('node:fs');
const path=require('node:path');
async function createFocusStore({app,onChange,setDeadline,powerMonitor}) {
 const {initialFocus,restoreFocus,settleFocus,changeFocus}=await import('../../../../packages/domain/focus-state.js');
 // Keep the legacy filename so existing themes and the countdown survive the garden removal.
 const file=path.join(app.getPath('userData'),'focus-garden.json');
 let state=initialFocus(),loaded=false;
 try{state=restoreFocus(JSON.parse(fs.readFileSync(file,'utf8')));loaded=true;}catch{}
 function commit(next){
  if(next===state)return state;
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600});fs.renameSync(file+'.tmp',file);
  const changed=next.timer.deadline!==state.timer.deadline;state=next;loaded=true;
  if(changed)schedule();
  onChange(state);return state;
 }
 const settle=()=>commit(settleFocus(state));
 let timer;
 function schedule(){
  clearTimeout(timer);
  const {deadline}=state.timer;
  if(deadline!==null)timer=setTimeout(checkExpiry,Math.max(0,deadline-Date.now()));
  setDeadline(deadline,state.sessionSeconds);
 }
 function checkExpiry(){
  if(state.timer.deadline===null)return;
  try{
   if(state.timer.deadline>Date.now())schedule();
   else settle();
  }catch{
   clearTimeout(timer);
   timer=setTimeout(checkExpiry,5000);
  }
 }
 // System sleep may suspend timers while the wall clock keeps advancing.
 settle();
 if(state.timer.deadline!==null)schedule();
 powerMonitor?.on('resume',checkExpiry);
 return {
  state:settle,
  migrate(value){if(!loaded&&value){const restored=restoreFocus({timer:value});commit(settleFocus(restored));}return settle();},
  action(value){return commit(changeFocus(state,value));},
  legacyTimer(value){return commit(settleFocus(restoreFocus({...settle(),timer:value})));},
  dispose(){clearTimeout(timer);powerMonitor?.removeListener('resume',checkExpiry);}
 };
}
module.exports={createFocusStore};
