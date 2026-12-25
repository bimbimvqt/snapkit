import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {toast} from '../../legacy/device-controller.js';
import {Select} from '../../shared/controls/Select';
import {Icon} from '../../shared/ui/icons';
import {t,useLanguage} from '../../shared/ui/use-language';
import {focusAction,useFocusExperience} from './focus-store';
import '../../../../../packages/ui/focus/focus.css';
import './focus.css';
import {activeTheme,presetThemes} from '../../../../../packages/domain/personal-themes.js';
import {ThemeLibrary} from '../appearance/ThemeLibrary';
function FocusCountdown({deadline,remaining}:{deadline:number|null;remaining:number}){
 const element=useRef<HTMLDivElement>(null);
 const [,refresh]=useState(0);
 const seconds=deadline===null?remaining:Math.max(0,Math.ceil((deadline-Date.now())/1000));
 useEffect(()=>{
  if(deadline===null||!element.current)return;
  let visible=false;
  let timer:number;
  function tick(){
   window.clearTimeout(timer);
   if(!visible||document.hidden||deadline===null)return;
   refresh(value=>value+1);
   const left=deadline-Date.now();
   if(left>0)timer=window.setTimeout(tick,left%1000||1000);
  }
  // Kit keeps inactive panels mounted to preserve user input.
  const observer=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   tick();
  });
  observer.observe(element.current);
  document.addEventListener('visibilitychange',tick);
  return()=>{observer.disconnect();window.clearTimeout(timer);document.removeEventListener('visibilitychange',tick);};
 },[deadline]);
 return <div ref={element} className="kit-timer" role="timer" aria-label={t('Focus time remaining')}>{Math.floor(seconds/60).toString().padStart(2,'0')}:{(seconds%60).toString().padStart(2,'0')}</div>;
}
export function FocusKit(){
 useLanguage();const {value,ready,error}=useFocusExperience();const theme=activeTheme(value);const [busy,setBusy]=useState(false);
 const {timer}=value;
 async function act(action:Parameters<typeof focusAction>[0]){if(busy||!ready)return;setBusy(true);try{await focusAction(action);}finally{setBusy(false);}}
 return <section className="kit-card kit-focus" aria-busy={!ready||busy}>
  <header><Icon name="focus"/><h2>{t('Focus Kit')}</h2>{window.snapkitDesktop?.miniOpen&&<button className="button" onClick={()=>void window.snapkitDesktop!.miniOpen!().catch(()=>toast('Could not open widget',true))}>{t('Open floating widget')}</button>}</header>
  <p>{t('A little space to focus, in your own style.')}</p>
  <div className="focus-world" data-space={theme.scene} style={{'--scene-color':theme.background} as CSSProperties}>
   <div className="focus-world-content"><span className="focus-eyebrow">{presetThemes.some((preset:{id:string;name:string})=>preset.id===theme.id&&preset.name===theme.name)?t(theme.name):theme.name}</span><h3>{t(timer.deadline?'One thing at a time.':'Make room for yourself.')}</h3><FocusCountdown {...timer}/><span className="focus-world-status">{t(timer.deadline?'Focusing':timer.remaining===0?'Focus complete. Take a break.':'Ready when you are.')}</span></div>
  </div>
  <div className="focus-controls"><label className="kit-field">{t('Session length')}<Select aria-label={t('Session length')} value={String(value.sessionSeconds/60)} disabled={!ready||busy||timer.deadline!==null} onChange={e=>void act({type:'duration',seconds:Number(e.target.value)*60})}>{['5','15','25','45','60'].map(n=><option key={n} value={n}>{t('{0} minutes',[n])}</option>)}</Select></label><div className="kit-actions"><button className="button primary" disabled={!ready||busy||!!error} onClick={()=>void act({type:'toggle'})}><Icon name={timer.deadline?'square':'play'}/>{t(timer.deadline?'Pause focus':'Start focus')}</button><button className="button" disabled={!ready||busy} onClick={()=>void act({type:'reset',seconds:value.sessionSeconds})}>{t('Reset')}</button></div></div>
  {timer.remaining===0&&timer.deadline===null&&<p className="focus-complete" role="status">{t('Focus complete. Take a break.')}</p>}
  {error&&<p role="alert">{t(error)} <button className="text-button" onClick={()=>location.reload()}>{t('Reload')}</button></p>}
  <ThemeLibrary/>
 </section>;
}
