import {bogotaInput,parseBogota} from './maintenance-state.js';
export const months='Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre'.split(' ');
export const styles={none:'Sin efecto',snow:'Copos de nieve',stars:'Destellos',leaves:'Hojas',confetti:'Confeti'};
export const controls={intro:'Centro Operativo',events:'Agenda de Eventos',minutes:'Minuta',mobile:'Agenda Móvil',calendar:'Calendario',documents:'Gestión Documental de Eventos',copies:'Agendas para copiar',master:'Archivo Maestro',shortcutCopy:'Ctrl + A',shortcutShare:'Ctrl + Q',admin:'Super Admin',tools:'Accesos administrativos',buttons:'Botones principales',logo:'Logotipo',banners:'Banners',art:'Elementos visuales',specials:'Fechas especiales',birthdays:'Avisos de cumpleaños',clock:'Reloj'};
export const modules=['events','minutes','mobile','calendar','documents','copies','master','admin'];
export const pages={agendas:'copies',documentos:'documents',eventos:'events',minuta:'minutes',minuta_compartir:'minutes',agenda_movil:'mobile',calendario:'calendar'};
export const dateNow=(now=Date.now())=>bogotaInput(now).slice(0,10);
export const addDays=(day,n)=>new Date(Date.parse(day+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
export const dateLabel=(day,options={day:'numeric',month:'long'})=>new Date(day+'T12:00:00Z').toLocaleDateString('es-CO',{...options,timeZone:'UTC'});
export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const photo=value=>/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(value)?value:'';
export const themeColor=value=>/^#[0-9a-f]{6}$/i.test(value)?value:'#153c59';
const previousNames=['Año Nuevo','Amor y Amistad','Renacer','Lluvias de abril','Gratitud','Luces de junio','Vacaciones','Vientos de agosto','Flores de septiembre','Halloween','Hojas de noviembre','Navidad'];
const names=['Nuevos comienzos','Amistad','Renacer','Abril en flor','Gratitud','Mitad de año','Encuentros','Vientos de agosto','Amor y Amistad','Halloween','Luces de noviembre','Navidad'];
const legacyColors=['#122a56','#962c51','#185e55','#594271','#74324e','#105966','#26457a','#275465','#823647','#532860','#354563','#0f5144'];
export const colors=['#10283f','#71382f','#255442','#275364','#784425','#0a4955','#245c81','#155977','#124650','#322954','#624132','#123f40'];
// Solo se adaptan los valores de fábrica para mostrarlos. Se respeta la personalización.
export function seasonView(s){
 if(!s)return s;
 const i=s.month-1,view={...s};
 if(s.name===previousNames[i]&&s.title===s.name)view.title=view.name=names[i];
 if(s.color===legacyColors[i])view.color=colors[i];
 return view;
}
export function seasonStatus(c,s,day=dateNow(),current=season(c,day)){
 if(!s.active||!s.show||c.mode==='off')return 'Desactivada';
 if(current?.month===s.month)return 'Activa ahora';
 if(c.mode==='scheduled'&&s.start&&s.start<=s.end&&s.end>=day)return 'Programada';
 return 'Disponible';
}
export function initial(){
 return {seasons:names.map((name,i)=>({month:i+1,name,title:name,subtitle:'',color:colors[i],accent:'#ffe1a3',effect:i===11?'snow':i===9?'leaves':'stars',active:true,show:true,image:'',start:'',end:''})),
 mode:'auto',chosen:12,seasonArt:true,animations:true,animationMode:'continuous',specials:[],visible:{},access:{},calendar:true,calendarAudience:'all',adminAudience:'admin',logo:'',
 timer:{mode:'off',start:'',end:'',message:'Un nuevo año se acerca',effect:'stars',color:'#102e46',accent:'#ffe2a4',layout:'wide',image:'',lock:false,controller:'',id:''}};
}
// En perfiles anteriores la copia se abría con Ctrl + A, sin enlace de inicio.
export const visible=(config,key)=>key==='copies'?config.visible[key]===true:config.visible[key]!==false;
export const enabled=(config,key)=>config.access[key]!==false&&(key!=='documents'||config.access.documents===true||config.visible.documents===true);
export function season(config,day=dateNow()){
 const all=config.seasons.filter(v=>v.active);
 const current=all.find(v=>v.month===Number(day.slice(5,7)));
 if(config.mode==='off')return;
 if(config.mode==='manual')return all.find(v=>v.month===config.chosen);
 if(config.mode==='scheduled'){
  const scheduled=all.filter(v=>v.start&&v.end&&v.start<=day&&v.end>=day).sort((a,b)=>b.start.localeCompare(a.start)||a.month-b.month);
  if(scheduled.length)return scheduled[0];
 }
 return current;
}
export const specialOn=(item,day,home=false)=>item.show&&item.mode!=='off'&&((home&&item.mode==='manual')||item.start<=day&&day<=item.end);
export const nextBirthday=(date,day=dateNow())=>{
 for(let y=Number(day.slice(0,4));y<=Number(day.slice(0,4))+8;y++){
  const d=y+'-'+date;
  if(d>=day&&Number.isFinite(Date.parse(d))&&addDays(d,0)===d)return d;
 }
 return '';
};
export function timerOn(t,now=Date.now()){
 if(t.mode==='off')return false;
 if(t.mode==='manual')return true;
 return t.mode==='scheduled'&&parseBogota(t.start)<=now&&now<parseBogota(t.end);
}
export function counter(now=Date.now()){
 const year=Number(dateNow(now).slice(0,4))+1;
 const n=Math.max(0,Math.ceil((parseBogota(year+'-01-01T00:00')-now)/1000));
 return {year,values:[Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60]};
}
export function validate(c){
 if(c.seasons.length!==12||new Set(c.seasons.map(s=>s.month)).size!==12)throw Error('Debe haber una temporada por mes.');
 for(const s of c.seasons){
  if(!s.name.trim())throw Error('Escribe el nombre de la temporada.');
  if((s.start||s.end)&&(!s.start||!s.end||s.end<s.start))throw Error('Completa el rango de fechas en '+s.name+'.');
 }
 if(c.mode==='scheduled'&&!c.seasons.some(s=>s.active&&s.start&&s.end))throw Error('Programa al menos una temporada activa con ambas fechas.');
 if(c.mode==='manual'&&!c.seasons.some(s=>s.active&&s.month===c.chosen))throw Error('Activa primero la temporada seleccionada.');
 for(const s of c.specials)if(!s.title.trim()||!s.start||!s.end||s.end<s.start)throw Error('Completa el título y las dos fechas en orden.');
 const t=c.timer;
 if(t.mode==='scheduled'&&!(parseBogota(t.start)<parseBogota(t.end)))throw Error('El final debe ser posterior al inicio, en hora de Colombia.');
 if(t.mode==='off'&&t.lock)throw Error('Activa o programa el contador antes de bloquear.');
}
