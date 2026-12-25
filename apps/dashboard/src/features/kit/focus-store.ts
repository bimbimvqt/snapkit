import {useSyncExternalStore} from 'react';
import {initialFocus,restoreFocus,settleFocus,changeFocus} from '../../../../../packages/domain/focus-state.js';
import type {FocusAction,FocusExperience} from '../updates/model';
// Keep the legacy storage key to retain the user's themes and countdown.
const key='snapkit-focus-garden-v1',timerKey='snapkit-focus-v1';
const desktop=window.snapkitDesktop,native=!!desktop?.focusExperience;
const listeners=new Set<()=>void>();
function read(key:string){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
let state:FocusExperience=restoreFocus(read(key)||{...initialFocus(),timer:read(timerKey)||initialFocus().timer});
let ready=!native,error='';
const emit=()=>{state={...state};listeners.forEach(fn=>fn());};
function persist(value:FocusExperience){localStorage.setItem(key,JSON.stringify(value));localStorage.setItem(timerKey,JSON.stringify(value.timer));}
let expiry:number|undefined;
function scheduleExpiry(){
 window.clearTimeout(expiry);
 const deadline=state.timer.deadline;
 if(deadline!==null)expiry=window.setTimeout(checkExpiry,Math.max(0,deadline-Date.now()));
}
function checkExpiry(){
 if(state.timer.deadline===null)return;
 // Another tab may have paused or restarted before its storage event arrived.
 const saved=read(key);
 if(saved&&saved.timer?.deadline!==state.timer.deadline){accept(saved);return;}
 const next=settleFocus(saved?restoreFocus(saved):state);
 if(next.timer.deadline!==null){scheduleExpiry();return;}
 try{persist(next);accept(next);}
 catch{accept(next);error='Could not save your focus settings on this computer.';emit();}
}
function accept(value:FocusExperience,announce=true){
 const next=restoreFocus(value),completed=announce&&state.timer.deadline!==null&&next.timer.deadline===null&&next.timer.remaining===0;
 state=next;error='';if(!native)scheduleExpiry();emit();
 if(completed)document.dispatchEvent(new CustomEvent('snapkit:toast',{detail:{message:window.SnapkitI18n.t('You completed {0} minutes of focus. Time for a break.',[state.sessionSeconds/60])}}));
}
if(native){
 desktop?.onFocusExperience?.(accept);
 void desktop!.focusExperience!(state.timer).then(value=>{ready=true;accept(value,false);}).catch(()=>{error='Could not load Focus Kit. Reload Snapkit to retry.';ready=true;emit();});
}else{
 desktop?.onMiniFocus?.(timer=>{const next={...state,timer};try{persist(next);accept(next);}catch{error='Could not save your focus settings on this computer.';emit();}});
 window.addEventListener('storage',event=>{if(event.key===key)accept(read(key));});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkExpiry();});
 window.addEventListener('pageshow',checkExpiry);
 scheduleExpiry();
}
export async function focusAction(action:FocusAction){
 try{
  if(native){accept(await desktop!.focusAction!(action));return true;}
  const next=changeFocus(state,action);persist(next);const timerChanged=next.timer!==state.timer;accept(next);
  if(timerChanged){void desktop?.miniFocus?.(next.timer).catch(()=>{});void desktop?.kitFocus?.(next.timer.deadline).catch(()=>{});}
  return true;
 }catch{error='Could not save your focus settings on this computer.';emit();return false;}
}
export function useFocusExperience(){
 const value=useSyncExternalStore(callback=>{listeners.add(callback);return()=>{listeners.delete(callback);};},()=>state);
 return {value,ready,error};
}

export const getFocusExperience=()=>state;
export const subscribeFocusExperience=(callback:()=>void)=>{listeners.add(callback);return()=>{listeners.delete(callback);};};
