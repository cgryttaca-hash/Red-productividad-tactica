import {today,esc,page} from './cloud.js';
import {eventISO,compareOperational} from './agenda-operations.js';
const $=id=>document.getElementById(id),r=window.RPT,birth=page==='cumpleanos';
const D=86400000,fmt=d=>new Date(d).toISOString().slice(0,10),local=(time,o={})=>new Date(time).toLocaleDateString('es-CO',{timeZone:'UTC',...o});
let date=Date.parse(today(r.now())),mode='month';
$('pickDate').value=fmt(date);$('room').hidden=birth;
if(r.state.me.root&&birth)$('editBirthday').hidden=false;
$('editBirthday').onclick=()=>r.state.me.admin?location.assign('control.html#birthdays'):r.admin('control.html#birthdays');
function render(){
 const needle=$('query').value.trim().toLocaleLowerCase(),filter=$('room').value;
 const raw=birth?r.state.birthdays||[]:r.rows;
 if(!birth){
  const opts=[...new Set(raw.map(x=>x['ESCENARIO ASIGNADO']).filter(Boolean))].sort();
  $('room').innerHTML='<option value="">Todos los escenarios</option>'+opts.map(s=>'<option>'+esc(s)+'</option>').join('');
  if(opts.includes(filter))$('room').value=filter;
 }
 const rows=raw.filter(x=>(!needle||JSON.stringify(x).toLowerCase().includes(needle))&&(!filter||x['ESCENARIO ASIGNADO']===filter));
 const dt=new Date(date),yr=dt.getUTCFullYear(),mo=dt.getUTCMonth(),base=Date.UTC(yr,mo,1);
 const monday=d=>d-(new Date(d).getUTCDay()+6)%7*D;
 const start=mode==='day'?date:mode==='week'?monday(date):monday(base);
 const count=mode==='day'?1:mode==='week'?7:Math.ceil((Date.UTC(yr,mo+1,1)-start)/D/7)*7;
 const map=new Map();
 for(const item of rows){
  const day=birth?item.day:eventISO(item);if(!day)continue;
  if(!map.has(day))map.set(day,[]);map.get(day).push(item);
 }
 $('period').textContent=mode==='month'?local(base,{month:'long',year:'numeric'}):mode==='week'?local(start)+' — '+local(start+6*D):local(date,{dateStyle:'full'});
 $('grid').className='calendar-grid '+mode;
 let output='';
 for(let i=0;i<count;i++){
  const stamp=start+i*D,iso=fmt(stamp),items=map.get(birth?iso.slice(5):iso)||[];
  if(!birth)items.sort(compareOperational);
  const current=iso===today(r.now());
  output+='<article class="'+(current?'is-today ':'')+(mode==='month'&&new Date(stamp).getUTCMonth()!==mo?'outside':'')+'"><button class="date-button" data-date="'+iso+'">'+local(stamp,{weekday:'short',day:'numeric'})+'</button>';
  for(const x of items.slice(0,mode==='month'?3:items.length)){
   output+=birth?'<p>'+esc(x.name)+'</p>':'<button class="calendar-item" data-row="'+raw.indexOf(x)+'"><strong>'+esc(x['HORARIO DEL EVENTO'])+'</strong>'+esc(x['NOMBRE DE LA EMPRESA'])+'<small>'+esc(x['ESCENARIO ASIGNADO'])+'</small></button>';
  }
  if(mode==='month'&&items.length>3)output+='<button data-date="'+iso+'">Ver '+items.length+'</button>';
  if(mode==='day'&&!items.length)output+='<p>Sin resultados para esta fecha.</p>';
  output+='</article>';
 }
 $('grid').innerHTML=output;$('pickDate').value=fmt(date);$('view').value=mode;
 if(birth){
  const t=Date.parse(today(r.now()));
  const future=rows.map(x=>{let year=new Date(t).getUTCFullYear();let w;do{w=Date.parse(year+++'-'+x.day)}while(w<t||!Number.isFinite(w)||fmt(w).slice(5)!==x.day);return {name:x.name,w}}).sort((a,b)=>a.w-b.w);
  $('upcoming').innerHTML='<h2>Próximos cumpleaños</h2>'+future.map(x=>'<button data-date="'+fmt(x.w)+'">'+esc(x.name)+' · '+local(x.w,{day:'numeric',month:'long'})+'</button>').join('')+(future.length?'':'Sin registros para mostrar.');
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.date){date=Date.parse(b.dataset.date);mode='day';render()}
 if(b.dataset.step){const n=Number(b.dataset.step),d=new Date(date);date=n===0?Date.parse(today(r.now())):mode==='month'?Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1):date+D*n*(mode==='week'?7:1);render()}
 if(b.dataset.row!==undefined){const x=r.rows[Number(b.dataset.row)];$('details').innerHTML=Object.entries(x).filter(([k,v])=>!k.startsWith('__')&&v!==undefined&&v!=='').map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('');$('eventDialog').showModal()}
});
$('view').onchange=e=>{mode=e.target.value;render()};$('room').onchange=render;$('query').oninput=render;$('pickDate').onchange=e=>{if(e.target.value){date=Date.parse(e.target.value);render()}};
window.addEventListener('rpt:state',render);render();