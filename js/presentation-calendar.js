import {observe,state} from './presentation-store.js';
import {specialOn,escapeHTML as esc,dateNow,dateLabel,addDays,months} from './presentation-model.js';
import {sourceFoodRows} from './agenda-content.js';
import {eventISO,eventWindow} from './agenda-operations.js';
const $=id=>document.getElementById(id);
let focus=dateNow(),mode='month',today=dateNow(),byDay=new Map(),upcoming=[],failed=false;
const label=row=>String(row['NOMBRE DE LA EMPRESA']||row.empresa||'Evento programado');
const time=row=>String(row['HORARIO DEL EVENTO']||row.horarioEvento||'');
const room=row=>String(row['ESCENARIO ASIGNADO']||row.escenario||'');
function read(){
 byDay=new Map();failed=false;
 try{
  const rows=JSON.parse(localStorage.getItem('eventData')||'[]');
  if(!Array.isArray(rows))throw Error();
  for(const row of rows){
   const key=eventISO(row);if(!key)continue;
   if(!byDay.has(key))byDay.set(key,[]);
   byDay.get(key).push(row);
  }
  for(const list of byDay.values())list.sort((a,b)=>eventWindow(a).start-eventWindow(b).start);
 }catch{failed=true}
 upcoming=[];
 for(const d of Array.from(byDay.keys()).filter(d=>d>today).sort()){
  for(const row of byDay.get(d).slice(0,6-upcoming.length))upcoming.push({d,row});
  if(upcoming.length===6)break;
 }
 render();
}
function data(day){
 const events=byDay.get(day)||[];
 const people=state.people.filter(p=>p.date===day.slice(5));
 const notes=state.config.specials.filter(s=>specialOn(s,day));
 return {events,people,notes};
}
function info(day){
 const {events,people,notes}=data(day);
 const out=people.map(p=>`<p class="rp-mark bday">Cumpleaños · ${esc(p.name)}</p>`)
 .concat(notes.map(s=>`<div class="rp-mark date"><strong>${esc(s.title)}</strong><p>${esc(s.subtitle)}</p></div>`));
 for(const event of events){
  const pairs=sourceFoodRows(event);
  const services=pairs.length?`<dt>Horario AyB y alimentación</dt><dd>${pairs.map(item=>`<div class="rp-calendar-food"><b>${esc(item.time)}</b><span>${esc(item.description)}</span></div>`).join('')}</dd>`:'';
  const fields=Object.entries(event).filter(([k,v])=>!k.startsWith('__')&&!(pairs.length&&['HORARIO AYB','DESCRIPCION ALIMENTACION','horarioAyB','descripcionAlimentacion'].includes(k))&&!['HOJA_ORIGEN','foodGroups','NOMBRE DE LA EMPRESA','FECHA','HORARIO DEL EVENTO','ESCENARIO ASIGNADO'].includes(k)&&v!==null&&v!==''&&typeof v!=='object');
  out.push(`<details class="rp-event"><summary><small>${esc(time(event))}</small><strong>${esc(label(event))}</strong><span>${esc(room(event))}</span></summary><dl>${fields.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}${services}</dl></details>`);
 }
 return out.join('')||'<p class="rp-help">'+(failed?'No se pudo leer la programación guardada.':'Sin registros para esta fecha.')+'</p>';
}
function monday(day){return addDays(day,-((new Date(day+'T12:00Z').getUTCDay()+6)%7))}
function move(dir){
 if(mode!=='month')return choose(addDays(focus,dir*(mode==='week'?7:1)));
 const d=new Date(focus.slice(0,7)+'-01T12:00Z');d.setUTCMonth(d.getUTCMonth()+dir);
 const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
 d.setUTCDate(Math.min(last,+focus.slice(-2)));choose(d.toISOString().slice(0,10));
}
function choose(day){if(day&&/^\d{4}-\d{2}-\d{2}$/.test(day)){focus=day;render()}}
// La selección y el resumen leen las mismas fechas y permisos del calendario.
function highlights(first,last){
 const groups=[['Cumpleaños',[]],['Eventos',[]],['Celebraciones',[]]];
 for(let day=first;day<=last;day=addDays(day,1)){
  const {people,events,notes}=data(day);
  const rows=[people.map(p=>p.name),events.map(label),notes.map(n=>n.title)];
  rows.forEach((labels,i)=>{
   if(!labels.length)return;
   const extra=labels.length-1;
   groups[i][1].push(`<button type="button" data-day="${day}"><b>${esc(dateLabel(day,{day:'numeric',month:'short'}))}</b><span>${esc(labels[0])}${extra?' · +'+extra:''}</span></button>`);
  });
 }
 $('highlights').innerHTML='<h2>Fechas destacadas</h2>'+groups.map(([title,list],i)=>{
  const empty=i===0&&state.peopleError?state.peopleError:i===1&&failed?'Programación no disponible.':i===0&&!state.peopleReady?'Sin datos de cumpleaños disponibles.':'Sin registros en este periodo.';
  return `<section><h3>${title}</h3>${list.slice(0,3).join('')||'<small>'+esc(empty)+'</small>'}${list.length>3?'<details><summary>Ver '+(list.length-3)+' fechas más</summary>'+list.slice(3).join('')+'</details>':''}</section>`;
 }).join('');
}
function render(){
 const m=mode==='month',w=mode==='week',from=monday(m?focus.slice(0,7)+'-01':focus);
 $('period').textContent=m?months[+focus.slice(5,7)-1]+' '+focus.slice(0,4):w?dateLabel(from,{month:'short',day:'numeric'})+' – '+dateLabel(addDays(from,6),{day:'numeric',month:'short',year:'numeric'}):dateLabel(focus,{day:'numeric',month:'long',year:'numeric'});
 $('pickDate').value=focus;
 for(const btn of document.querySelectorAll('[data-mode]'))btn.setAttribute('aria-pressed',btn.dataset.mode===mode);
 const g=$('rpGrid');g.className=w?'weekly':m?'monthly':'daily';
 const box=$('rpDetail');box.hidden=mode==='day';
 box.closest('.rp-cal-layout').classList.toggle('is-day',box.hidden);
 const first=m?focus.slice(0,7)+'-01':w?from:focus;
 const end=m?addDays(addDays(first,32).slice(0,7)+'-01',-1):w?addDays(first,6):focus;
 highlights(first,end);
 box.innerHTML=`<span class="rp-overline">DÍA SELECCIONADO</span><h2>${esc(dateLabel(focus,{weekday:'long',day:'numeric',month:'long'}))}</h2>`+(box.hidden?'':info(focus));
 if(m||w){
  const full=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
  const names=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
  let html=m?names.map((n,i)=>'<b><span class="long-name">'+full[i]+'</span><span class="short-name">'+n+'</span></b>').join(''):'';
  const count=m?Math.ceil((1+(Date.parse(end)-Date.parse(from))/86400000)/7)*7:7;
  for(let i=0;i<count;i++){
   const d=addDays(from,i),{events,people,notes}=data(d);
   const badge=(n,cls)=>n?`<i class="${cls}">${n}</i>`:'';
   html+=`<button type="button" data-day="${d}" aria-pressed="${d===focus}" aria-label="${dateLabel(d)}, ${events.length} eventos, ${people.length} cumpleaños, ${notes.length} fechas especiales" class="${m&&d.slice(0,7)!==focus.slice(0,7)?'other':''} ${d===today?'today':''}"><strong>${w?names[i]+' ':''}${+d.slice(8)}</strong><span>${badge(events.length,'ev')+badge(people.length,'bday')+badge(notes.length,'date')}${m&&notes.length===1?'<small class="day-name">'+esc(notes[0].title)+'</small>':''}</span>${w?`<small>${esc(events.map(label).concat(people.map(p=>p.name),notes.map(s=>s.title)).join(' · ')||'Sin registros')}</small>`:''}</button>`;
  }
  g.innerHTML=html;
 }else g.innerHTML=info(focus);
 $('rpComing').innerHTML='<h2>Próximos eventos</h2><div class="rp-upcoming">'+(upcoming.map(({d,row})=>`<button data-day="${d}"><small>${esc(dateLabel(d,{day:'numeric',month:'short'}))} · ${esc(time(row))}</small><strong>${esc(label(row))}</strong><span>${esc(room(row))}</span></button>`).join('')||'<p class="rp-help">Sin eventos posteriores a hoy en la programación.</p>')+'</div>';
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button');if(!target)return;
 if(target.dataset.mode){mode=target.dataset.mode;render()}
 if(target.dataset.day){const upcoming=target.closest('#rpComing,#highlights');choose(target.dataset.day);if(upcoming||matchMedia('(max-width:760px)').matches)$(mode==='day'?'rpGrid':'rpDetail').scrollIntoView({block:'nearest'})}
});
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('today').onclick=()=>choose(dateNow());
$('pickDate').onchange=e=>choose(e.target.value);
addEventListener('eventDataUpdated',read);
addEventListener('storage',e=>{if(e.key==='eventData')read()});
function checkDate(){
 if(document.hidden)return;
 const d=dateNow();
 if(d!==today){if(focus===today)focus=d;today=d;read()}
}
document.addEventListener('visibilitychange',checkDate);
setInterval(checkDate,30000);
read();observe(render);
window.RPTPageLoad?.ready();
