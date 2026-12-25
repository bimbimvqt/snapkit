// Shared timer and personal themes for the main application and Mini.
import {presetThemes,restoreThemes,cleanTheme} from './personal-themes.js';
export const spaces = presetThemes.map(theme=>theme.id);
export const initialFocus = () => ({space:'forest',themes:restoreThemes(),sessionSeconds:1500,timer:{remaining:1500,deadline:null}});
export function restoreFocus(value) {
  const state = initialFocus();
  if (!value || typeof value !== 'object') return state;
  state.themes=restoreThemes(value.themes);
  state.space=state.themes[0].id;
  if (state.themes.some(theme=>theme.id===value.space)) state.space = value.space;
  if ([300,900,1500,2700,3600].includes(value.sessionSeconds)) state.sessionSeconds = value.sessionSeconds;
  const timer = value.timer;
  if (timer && Number.isInteger(timer.remaining) && timer.remaining >= 0 && timer.remaining <= 86400 && (timer.deadline === null || (Number.isFinite(timer.deadline) && timer.deadline > 0 && timer.deadline <= Date.now() + 86400000))) state.timer = {remaining:timer.remaining,deadline:timer.deadline};
  return state;
}
export function settleFocus(state, now = Date.now()) {
  if (state.timer.deadline === null || state.timer.deadline > now) return state;
  return {...state,timer:{remaining:0,deadline:null}};
}
export function changeFocus(previous, action, now = Date.now()) {
  const state = settleFocus(previous, now);
  switch (action?.type) {
    case 'theme:save': {
      const theme=cleanTheme(action.theme),existing=state.themes.some(item=>item.id===theme.id);
      if(!existing&&state.themes.length>=68)throw Error('Theme library is full');
      return {...state,space:theme.id,themes:existing?state.themes.map(item=>item.id===theme.id?theme:item):[...state.themes,theme]};
    }
    case 'theme:delete':
      if(!state.themes.some(item=>item.id===action.value))throw Error('Invalid personal theme');
      if(state.themes.length===1)throw Error('Keep at least one theme');
      return {...state,space:state.space===action.value?state.themes.find(item=>item.id!==action.value).id:state.space,themes:state.themes.filter(item=>item.id!==action.value)};
    case 'space':
      if (!state.themes.some(theme=>theme.id===action.value)) throw Error('Invalid space');
      return {...state,space:action.value};
    case 'duration':
    case 'reset': {
      if (![300,900,1500,2700,3600].includes(action.seconds)) throw Error('Invalid duration');
      if (action.type === 'duration' && state.timer.deadline !== null) throw Error('Pause first');
      return {...state,sessionSeconds:action.seconds,timer:{remaining:action.seconds,deadline:null}};
    }
    case 'toggle': {
      if (state.timer.deadline !== null) return {...state,timer:{remaining:Math.max(0,Math.ceil((state.timer.deadline-now)/1000)),deadline:null}};
      const remaining = state.timer.remaining || state.sessionSeconds || 1500;
      return {...state,timer:{remaining,deadline:now+remaining*1000}};
    }
    default: throw Error('Invalid focus action');
  }
}
