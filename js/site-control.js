import {bogotaInput} from './maintenance-state.js';

export const windows=Object.freeze({
  eventos:'Agenda de Eventos',minuta:'Minuta',agenda_movil:'Agenda Móvil',agendas:'Agendas para copiar'
});
export const themes=Object.freeze({normal:'Institucional',navidad:'Navidad',halloween:'Halloween'});
export const months=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const defaults=months.map((_,i)=>i===9?'halloween':i===11?'navidad':'normal');
const validTheme=(name,fallback='normal')=>Object.hasOwn(themes,name)?name:fallback;
export function validDate(day){
  if(typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day))return false;
  const stamp=Date.parse(day+'T12:00:00Z');
  return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===day;
}
export function controls(raw){
  return {
    enabled:Object.fromEntries(Object.keys(windows).map(key=>[key,raw?.enabled?.[key]!==false])),
    mode:['manual','period'].includes(raw?.mode)?raw.mode:'auto',
    calendar:defaults.map((t,i)=>validTheme(raw?.calendar?.[i],t)),
    theme:validTheme(raw?.theme,'navidad'),
    start:validDate(raw?.start)?raw.start:'',
    end:validDate(raw?.end)?raw.end:''
  };
}
export function themeAt(settings,now=Date.now()){
  const day=bogotaInput(now).slice(0,10);
  if(settings.mode==='manual'||(settings.mode==='period'&&settings.start<=day&&day<=settings.end&&settings.start))return settings.theme;
  return settings.calendar[Number(day.slice(5,7))-1];
}
export function revision(raw){
  return typeof raw?.revision==='string'?raw.revision:'';
}

