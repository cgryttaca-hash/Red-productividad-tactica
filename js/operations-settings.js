const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toLocaleLowerCase('es');
const SETTINGS_KEY='rptOperationsSettingsV1';
function timeMinute(text){if(!/^\d{2}:\d{2}$/.test(text||''))return null;const[h,m]=text.split(':').map(Number);return (h<24&&m<60||h===24&&m===0)?h*60+m:null;}
function validateSettings(value){
 const rooms=(value.rooms||[]).map(s=>String(s).trim()).filter(Boolean);if(!rooms.length||rooms.length>100||rooms.some(s=>s.length>160)||new Set(rooms.map(fold)).size!==rooms.length)throw Error('Registra entre 1 y 100 escenarios físicos distintos.');
 const open=timeMinute(value.open),close=timeMinute(value.close);if(open===null||open>=1440||close===null||close<=open)throw Error('Registra una apertura y cierre válidos dentro del mismo día.');
 const weekdays=[...new Set(value.weekdays||[])].sort((a,b)=>a-b);if(!weekdays.length||weekdays.some(n=>!Number.isInteger(n)||n<0||n>6))throw Error('Selecciona los días reales de apertura.');
 const combinations=(value.combinations||[]).map(g=>({name:String(g.name||'').trim(),rooms:(g.rooms||[]).map(s=>String(s).trim())}));
 const names=new Set(rooms.map(fold));for(const group of combinations){if(!group.name||names.has(fold(group.name))||group.rooms.length<2||new Set(group.rooms.map(fold)).size!==group.rooms.length||group.rooms.some(r=>!rooms.some(s=>fold(s)===fold(r))))throw Error('Revisa las combinaciones: usa un nombre distinto y al menos dos salones físicos existentes.');names.add(fold(group.name));}
 return{rooms,open:value.open,close:value.close,weekdays,combinations};
}
import {requireControlAccess} from './admin-records.js';
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined&&text!==null)node.textContent=text;if(cls)node.className=cls;return node;}
const host=document.getElementById('operationsSettings');
if(host&&window.RPTAdminAccess?.hasAccess()){
 requireControlAccess();let original=localStorage.getItem(SETTINGS_KEY),saved;try{saved=original?validateSettings(JSON.parse(original)):null;}catch(_){}
 host.className='op-settings';host.append(el('span','CAPACIDAD Y DISPONIBILIDAD','op-eyebrow'),el('h2','Escenarios y horarios reales'),el('p','La cuenta propietaria comparte los horarios y escenarios con los demás equipos. Las reservas y el Excel se conservan. Las combinaciones permiten detectar cruces entre un salón conjunto y sus espacios físicos.','op-note'));
 const form=el('form');form.id='opSettingsForm';const input=(name,label,type='textarea')=>{const wrap=el('label'),node=el(type==='textarea'?'textarea':'input');node.name=name;node.id='opSetting-'+name;if(type!=='textarea')node.type=type;wrap.append(el('span',label),node);form.append(wrap);return node;};
 const rooms=input('rooms','Escenarios físicos: un nombre exacto del Excel por línea');rooms.required=true;rooms.value=saved?.rooms.join('\n')||'';
 const combinations=input('combinations','Combinaciones opcionales: nombre del escenario conjunto = salón físico 1 ; salón físico 2');combinations.placeholder='Ejemplo de formato: Salón conjunto = Salón A ; Salón B';combinations.value=saved?.combinations.map(g=>g.name+' = '+g.rooms.join(' ; ')).join('\n')||'';
 const open=input('open','Hora real de apertura','time'),close=input('close','Hora real de cierre','time');open.required=close.required=true;open.value=saved?.open||'';close.value=saved?.close||'';
 const allDayWrap=el('label'),allDay=el('input');allDay.type='checkbox';allDay.id='opSetting-allDay';allDay.checked=saved?.close==='24:00'&&saved?.open==='00:00';allDayWrap.append(allDay,el('span','Apertura continua de 24 horas en los días seleccionados'));form.append(allDayWrap);const showHours=()=>{open.disabled=close.disabled=allDay.checked;open.required=close.required=!allDay.checked;};allDay.addEventListener('change',showHours);showHours();
 const weekdays=el('fieldset');weekdays.append(el('legend','Días de apertura'));for(const[value,label]of [[1,'Lunes'],[2,'Martes'],[3,'Miércoles'],[4,'Jueves'],[5,'Viernes'],[6,'Sábado'],[0,'Domingo']]){const wrap=el('label'),check=el('input');check.type='checkbox';check.name='weekdays';check.value=value;check.checked=Boolean(saved?.weekdays.includes(value));wrap.append(check,el('span',label));weekdays.append(wrap);}form.append(weekdays);
 const message=el('p',original&&!saved?'La configuración guardada no es válida. Se conserva hasta que guardes una configuración revisada.':'Registra los salones y su horario de apertura.','op-note');message.setAttribute('role','status');message.id='opSettingsMessage';const save=el('button','Guardar configuración');save.type='submit';form.append(save,message);host.append(form);
 form.addEventListener('submit',async event=>{event.preventDefault();save.disabled=true;form.setAttribute('aria-busy','true');try{
  requireControlAccess();if(!navigator.locks?.request)throw Error('El guardado seguro requiere HTTPS y un navegador con bloqueo de escrituras.');
  const value=validateSettings({rooms:rooms.value.split('\n'),open:allDay.checked?'00:00':open.value,close:allDay.checked?'24:00':close.value,weekdays:[...form.querySelectorAll('[name=weekdays]:checked')].map(n=>Number(n.value)),combinations:combinations.value.split('\n').filter(s=>s.trim()).map(line=>{const parts=line.split('=');if(parts.length!==2)throw Error('Cada combinación debe tener el formato nombre = salón 1 ; salón 2.');return{name:parts[0].trim(),rooms:parts[1].split(';').map(s=>s.trim())};})});
  await navigator.locks.request('rpt-operations-settings',()=>{requireControlAccess();if(localStorage.getItem(SETTINGS_KEY)!==original)throw Error('Otra ventana cambió la configuración. Conserva tu texto y recarga antes de reemplazarla.');const raw=JSON.stringify(value);localStorage.setItem(SETTINGS_KEY,raw);if(localStorage.getItem(SETTINGS_KEY)!==raw)throw Error('No se pudo confirmar el guardado.');original=raw;});
  message.textContent='Configuración guardada en este equipo.';window.dispatchEvent(new CustomEvent('rptOperationsSettingsChanged'));window.dispatchEvent(new CustomEvent('rpt:work-saved',{detail:{formId:form.id}}));
  try{
   const {publishSettings}=await import('./desktop-sync.js');
   const sent=await publishSettings(value);
   message.textContent=sent?'Configuración guardada y publicada.':'Configuración guardada en este equipo. Para compartirla, conecta la cuenta propietaria y vuelve a guardar.';
  }catch{message.textContent='Configuración guardada en este equipo. Firebase no confirmó la publicación. Comprueba la conexión y vuelve a guardar.';}
 }catch(error){message.textContent=error.message;}finally{save.disabled=false;form.removeAttribute('aria-busy');}});
}
