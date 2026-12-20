import {chronological,sourceFoodRows,sourceDate,bogotaDate,uniqueRows} from './mobile-record.js';
import {floorInfo,operationalStatus} from './agenda-operations.js';
import {eventFoodServices,foodFields} from './food-alerts-core.js';
const $=id=>document.getElementById(id);

const state={
  all:[],
  view:'today',
  updatedAt:'',
  cloudHash:'',
  auth:null,
  db:null,
  sdk:null,
  metaUnsubscribe:null,
  fallbackTimer:null,
  lastHash:'',
  initialized:false,
  refreshing:false,
  meta:null,
  selected:null
};

const text=value=>value===undefined||value===null?'':String(value);
const normalize=value=>text(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const esc=value=>text(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]));
const chunkId=index=>`${CHUNK_PREFIX}${String(index).padStart(4,'0')}`;
const FILTER_KEY='rptAgendaFiltersV1';

function freshness(live){
  window.__RPT_AGENDA_FRESHNESS__={live:Boolean(live&&navigator.onLine),checkedAt:Date.now()};
  queueMicrotask(()=>window.dispatchEvent(new Event('rptAgendaFreshness')));
  state._lastRefreshAt=Date.now();
  setConnection(window.__RPT_AGENDA_FRESHNESS__.live?'Sincronización activa':'Última agenda guardada',window.__RPT_AGENDA_FRESHNESS__.live);
  updateHeader();
}
function readFilters(){try{return JSON.parse(localStorage.getItem(FILTER_KEY)||'null')||{};}catch(_){return{};}}
function saveFilters(){
  const value={
    floor:$('mobileFloorFilter')?.value||'',food:$('mobileFoodFilter')?.value||'',
    status:$('mobileStatusFilter')?.value||'',view:state.view
  };
  try{localStorage.setItem(FILTER_KEY,JSON.stringify(value));}catch(_){}
}
function relativeTime(value){
  const date=value?.toDate?value.toDate():new Date(value);
  if(Number.isNaN(date.getTime()))return'Esperando actualización';
  const seconds=Math.max(0,Math.round((Date.now()-date.getTime())/1000));
  if(seconds<45)return'Actualizado hace unos segundos';
  const minutes=Math.floor(seconds/60);if(minutes<60)return`Actualizado hace ${minutes} min`;
  const hours=Math.floor(minutes/60);if(hours<24)return`Actualizado hace ${hours} h`;
  return`Actualizado ${formatDateTime(value)}`;
}


function localDate(iso){
  const match=text(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match?new Date(+match[1],+match[2]-1,+match[3]):new Date(iso);
}
const todayISO=bogotaDate;
function valueFrom(row,keys){
  for(const key of keys){
    if(row?.[key]!==undefined&&row?.[key]!==null)return row[key];
  }
  return'';
}
function eventFromRow(row,index){
  const scenario=text(valueFrom(row,['escenario','ESCENARIO ASIGNADO','ESCENARIO']));
  const floor=floorInfo(scenario).floor,food=eventFoodServices(row);
  return{
    id:text(row.id||row.__EVENT_ID),
    rowIndex:index, filaOrigen:row.filaOrigen??row.__FILA_ORIGEN??'',
    fechaISO:sourceDate(valueFrom(row,['fechaISO','FECHA'])),
    escenario:scenario||'Sin escenario asignado',
    horarioEvento:text(valueFrom(row,['horarioEvento','HORARIO DEL EVENTO','HORARIO'])),
    empresa:text(valueFrom(row,['empresa','NOMBRE DE LA EMPRESA','EMPRESA']))||'Empresa sin registrar',
    cantidadPersonas:valueFrom(row,['cantidadPersonas','CANTIDAD DE PERSONAS','PAX']),
    horarioAyB:food.schedule,foodGroups:foodFields(row),
    descripcionAlimentacion:food.description,
    ubicacionAlimentacion:text(row.ubicacionAlimentacion),
    observacionAlimentacion:text(row.observacionAlimentacion),
    acomodacion:text(valueFrom(row,['acomodacion','ACOMODACION','ACOMODACIÓN'])),
    modalidadServicio:text(valueFrom(row,['modalidadServicio','MODALIDAD DE SERVICIO','MODALIDAD'])),
    medioPago:text(valueFrom(row,['medioPago','MEDIO DE PAGO','PAGO'])),
    observacion:text(valueFrom(row,['observacion','OBSERVACION','OBSERVACIÓN'])),
    estado:text(valueFrom(row,['estado','ESTADO'])),
    desarrolloActividad:text(valueFrom(row,['desarrolloActividad','DESARROLLO ACTIVIDAD'])),
    hojaOrigen:text(valueFrom(row,['hojaOrigen','HOJA_ORIGEN'])),
    piso:floor===3?'Tercer piso':floor===2?'Segundo piso':'Otros escenarios'
  };
}

function formatDate(iso,options){
  const date=localDate(iso);
  return Number.isNaN(date.getTime())?'Fecha sin registrar':date.toLocaleDateString('es-CO',options);
}
function formatDateTime(value){
  const date=value?.toDate?value.toDate():new Date(value);
  return Number.isNaN(date.getTime())?'—':date.toLocaleString('es-CO',{dateStyle:'short',timeStyle:'short'});
}
function serviceValue(value,fallback='Sin registrar'){return text(value).trim()||fallback}
function meaningfulFood(value){
  const source=normalize(value).toUpperCase();
  if(!source)return false;
  return!/^(N\/?A|NA|NO|SIN ALIMENTACION|SIN SERVICIO|NO APLICA|CANCELADO)$/.test(source);
}
function hasFood(event){
  return meaningfulFood(event.horarioAyB)||meaningfulFood(event.descripcionAlimentacion);
}
const foodPairs=sourceFoodRows;
function foodStatusMarkup(event){
  return hasFood(event)
    ?'<span class="food-status is-with"><i></i>Con alimentación</span>'
    :'<span class="food-status is-without"><i></i>Sin alimentación</span>';
}
function foodMarkup(event){
  const pairs=foodPairs(event);
  if(!pairs.length)return'<div class="food-empty-detail">Sin alimentación registrada para este evento.</div>';
  return`<div class="food-combo">${pairs.map(item=>`
    <div class="food-line">
      <b>${esc(item.time)}</b>
      <span>${esc(item.description)}</span>
    </div>`).join('')}</div>`;
}
function setConnection(message,connected=false){
  $('mobileConnectionText').textContent=message;
  $('mobileConnectionDot').classList.toggle('is-connected',connected);
}
function setNotice(message,type=''){
  const notice=$('mobileNotice');
  notice.hidden=!message;
  notice.className=`agenda-notice ${type?`is-${type}`:''}`;
  notice.textContent=message||'';
}
function updateHeader(){
  $('mobileUpdatedAt').textContent=state.updatedAt?`${window.__RPT_AGENDA_FRESHNESS__?.live?'':'Copia guardada · '}${relativeTime(state.updatedAt)}`:'Esperando actualización';
}
function filteredEvents(){
  const query=normalize($('mobileSearch').value).toLowerCase();
  const exactDate=$('mobileDateFilter').value;
  const floor=$('mobileFloorFilter')?.value||'';
  const food=$('mobileFoodFilter')?.value||'';
  const status=$('mobileStatusFilter')?.value||'';
  const today=todayISO();
  return state.all.filter(event=>{
    if(exactDate&&event.fechaISO!==exactDate)return false;
    if(!exactDate&&state.view==='today'&&event.fechaISO!==today)return false;
    if(!exactDate&&state.view==='upcoming'&&event.fechaISO<=today)return false;
    if(query&&!normalize([event.empresa,event.escenario,event.estado,event.acomodacion].join(' ')).toLowerCase().includes(query))return false;
    if(floor&&event.piso!==floor)return false;
    if(food==='with'&&!hasFood(event))return false;
    if(food==='without'&&hasFood(event))return false;
    if(status&&normalize(event.estado).toLowerCase()!==normalize(status).toLowerCase())return false;
    return true;
  });
}
function eventRows(events){
  return`<div class="event-table">
    <div class="event-table-header" aria-hidden="true">
      <span>Empresa</span><span>Salón y piso</span><span>Acomodación</span><span>Personas</span><span>Servicio</span>
    </div>
    ${events.map(event=>`<button class="event-summary-row" type="button" data-id="${esc(event.id)}" data-row="${event.rowIndex}">
      <span class="event-summary-company">
        <strong>${esc(event.empresa)}</strong>
        <small>${esc(event.horarioEvento||'Horario por confirmar')} · <span data-operation-state>${esc(operationalStatus(event))}</span></small>
      </span>
      <span class="event-summary-location">
        <strong>${esc(event.escenario)}</strong>
        <small>${esc(event.piso)}</small>
      </span>
      <span class="event-summary-layout">
        <small>Acomodación</small>
        <strong>${esc(serviceValue(event.acomodacion,'Sin registrar'))}</strong>
      </span>
      <span class="event-summary-pax">
        <strong>${esc(serviceValue(event.cantidadPersonas))}</strong>
        <small>personas</small>
      </span>
      <span class="event-summary-food">${foodStatusMarkup(event)}</span>
    </button>`).join('')}
  </div>`;
}
function render(){
  updateHeader();
  const data=filteredEvents().sort(chronological);
  const agenda=$('mobileAgenda');
  if(!data.length){
    agenda.innerHTML=`<div class="agenda-empty"><strong>${state.all.length?'No hay eventos para los filtros seleccionados.':'Aún no hay información publicada.'}</strong><p>${state.all.length?'Selecciona otra vista, fecha o búsqueda.':'La agenda se actualizará automáticamente cuando el equipo principal publique el Excel.'}</p></div>`;
    return;
  }
  const groups=new Map();
  data.forEach(event=>{
    if(!groups.has(event.fechaISO))groups.set(event.fechaISO,[]);
    groups.get(event.fechaISO).push(event);
  });
  agenda.innerHTML=[...groups.entries()].map(([date,events])=>{
    const currentDate=localDate(date);
    return`<article class="date-group">
      <header class="date-group-header">
        <div>
          <span class="date-block"><strong>${date?String(currentDate.getDate()).padStart(2,'0'):'—'}</strong><span>${date?currentDate.toLocaleDateString('es-CO',{month:'short'}).replace('.',''):''}</span></span>
          <div><h2>${esc(formatDate(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</h2><p>Selecciona una empresa para consultar el detalle completo.</p></div>
        </div>
        <span class="date-group-count">${events.length} ${events.length===1?'evento':'eventos'}</span>
      </header>
      ${eventRows(events)}
    </article>`;
  }).join('');
}
function normalField(label,value,wide=false){
  return`<div class="detail-field ${wide?'is-wide':''}"><small>${esc(label)}</small><strong>${esc(serviceValue(value))}</strong></div>`;
}
function openDetail(event){
  state.selected=event;
  $('mobileDetailTitle').textContent=event.empresa;
  $('mobileDetailSubtitle').textContent=`${formatDate(event.fechaISO,{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · ${event.escenario}`;
  $('mobileDetailBody').innerHTML=`
    ${normalField('Fecha',formatDate(event.fechaISO,{day:'2-digit',month:'2-digit',year:'numeric'}))}
    ${normalField('Escenario asignado',event.escenario)}
    ${normalField('Piso',event.piso)}
    ${normalField('Horario del evento',event.horarioEvento)}
    ${normalField('Cantidad de personas',serviceValue(event.cantidadPersonas))}
    ${normalField('Acomodación del espacio',event.acomodacion)}
    <div class="detail-food-card"><div class="detail-food-heading"><small>Alimentación</small>${foodStatusMarkup(event)}</div>${foodMarkup(event)}</div>
    ${event.ubicacionAlimentacion?normalField('Ubicación de alimentación',event.ubicacionAlimentacion):''}
    ${event.observacionAlimentacion?normalField('Observación de alimentación',event.observacionAlimentacion,true):''}
    ${normalField('Modalidad de servicio',event.modalidadServicio)}
    ${normalField('Medio de pago',event.medioPago)}
    ${normalField('Estado',event.estado)}
    ${normalField('Observación',event.observacion,true)}
    ${normalField('Desarrollo actividad',event.desarrolloActividad,true)}
  `;
  $('mobileDetailModal').classList.add('is-open');
  $('mobileDetailModal').setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
}
function closeDetail(){
  state.selected=null;
  $('mobileDetailModal').classList.remove('is-open');
  $('mobileDetailModal').setAttribute('aria-hidden','true');
  document.body.style.overflow='';
}

async function applyEvents(events,updatedAt,notify=true,cloudHash='',live=true){
  const normalized=uniqueRows(events).map(eventFromRow);
  const nextHash=JSON.stringify(normalized);
  const changed=Boolean(state.lastHash&&nextHash!==state.lastHash);
  state.all=normalized;
  state.lastHash=nextHash;
  state.cloudHash=cloudHash||state.cloudHash;
  state.updatedAt=updatedAt||state.updatedAt;
  freshness(live);
  const renderKey=nextHash;
  window.__RPT_AGENDA_ALERT_EVENTS__=events;
  if(!changed&&state._renderedHash===renderKey){updateHeader();return;}
  state._renderedHash=renderKey;
  setNotice(changed&&notify?'La agenda recibió una actualización automática.':'',changed?'success':'');
  window.__RPT_AGENDA_EVENTS__=state.all;
  window.dispatchEvent(new CustomEvent('rptAgendaDataReady',{detail:{events:state.all,updatedAt:state.updatedAt}}));
  render();
  if(state.selected){const previous=state.selected;
    const matches=state.all.filter(event=>event.id&&event.id===previous.id&&event.hojaOrigen===previous.hojaOrigen&&event.filaOrigen===previous.filaOrigen&&event.empresa===previous.empresa);
    if(matches.length===1)openDetail(matches[0]);else closeDetail();}
}

async function refreshFromCloud(){await window.RPT.sync(true)}
function renderRemote(){
 const data=window.RPT.state;
 applyEvents(data.rows||[],data.published?new Date(data.published).toISOString():'',true,data.mark,true);
}
window.addEventListener('eventDataUpdated',renderRemote);
window.addEventListener('rpt:mobileVerified',()=>freshness(true));
document.querySelectorAll('.agenda-tab').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.agenda-tab').forEach(item=>item.classList.remove('is-active'));
  button.classList.add('is-active');
  state.view=button.dataset.view;
  $('mobileDateFilter').value='';
  saveFilters();
  render();
}));
$('mobileSearch').addEventListener('input',render);
$('mobileDateFilter').addEventListener('change',render);
['mobileFloorFilter','mobileFoodFilter','mobileStatusFilter'].forEach(id=>{
  $(id)?.addEventListener('change',()=>{saveFilters();render();});
});
const largeText=localStorage.getItem('rptAgendaLargeTextV1')==='1';
document.body.classList.toggle('is-large-text',largeText);
$('mobileTextSize').classList.toggle('is-active',largeText);
$('mobileTextSize').addEventListener('click',()=>{
  const active=!document.body.classList.contains('is-large-text');
  document.body.classList.toggle('is-large-text',active);
  $('mobileTextSize').classList.toggle('is-active',active);
  localStorage.setItem('rptAgendaLargeTextV1',active?'1':'0');
});
$('mobileRefresh').addEventListener('click',()=>refreshFromCloud({notify:true,force:true}));
$('mobileAgenda').addEventListener('click',event=>{
  const row=event.target.closest('.event-summary-row');
  if(!row)return;
  const item=state.all[Number(row.dataset.row)];
  if(item)openDetail(item);
});
$('mobileCopyDetail').addEventListener('click',async()=>{
  const event=state.selected;if(!event)return;
  const food=foodPairs(event).map(item=>`${item.time} ${item.description}`.trim()).join('\n')||'Sin alimentación';
  const detail=[
    event.empresa,formatDate(event.fechaISO,{weekday:'long',day:'numeric',month:'long',year:'numeric'}),
    `${event.escenario} · ${event.piso}`,`Horario: ${event.horarioEvento||'Sin registrar'}`,
    `Personas: ${serviceValue(event.cantidadPersonas)}`,`Acomodación: ${serviceValue(event.acomodacion)}`,
    `Alimentación:\n${food}`,`Estado: ${serviceValue(event.estado)}`
  ].join('\n');
  try{await navigator.clipboard.writeText(detail);$('mobileCopyDetail').textContent='Detalle copiado';setTimeout(()=>$('mobileCopyDetail').textContent='Copiar detalle',1400);}
  catch(_){$('mobileCopyDetail').textContent='No fue posible copiar';}
});
$('mobileCloseDetail').addEventListener('click',closeDetail);
$('mobileDetailModal').addEventListener('click',event=>{
  if(event.target.id==='mobileDetailModal')closeDetail();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')closeDetail();
});
window.addEventListener('rptAgendaReminder',event=>{
  const message=event.detail?.message||'';
  if(message)setNotice(message,'success');
});
window.addEventListener('offline',()=>freshness(false));
window.addEventListener('online',()=>refreshFromCloud());
window.addEventListener('focus',()=>{if(Date.now()-(state._lastRefreshAt||0)>60000)refreshFromCloud();},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-(state._lastRefreshAt||0)>60000)refreshFromCloud();});
const savedFilters=readFilters();
if(savedFilters.floor&&$('mobileFloorFilter'))$('mobileFloorFilter').value=savedFilters.floor;
if(savedFilters.food&&$('mobileFoodFilter'))$('mobileFoodFilter').value=savedFilters.food;
if(savedFilters.status&&$('mobileStatusFilter'))$('mobileStatusFilter').value=savedFilters.status;
if(savedFilters.view&&['today','upcoming','all'].includes(savedFilters.view)){
  state.view=savedFilters.view;
  document.querySelectorAll('.agenda-tab').forEach(button=>button.classList.toggle('is-active',button.dataset.view===state.view));
}
setInterval(updateHeader,30000);
updateHeader();
render();
window.RPTPageLoad?.ready();
renderRemote();

const operationClock=setInterval(()=>{if(document.hidden)return;document.querySelectorAll('.event-summary-row[data-id]').forEach(row=>{const event=state.all[Number(row.dataset.row)],label=row.querySelector('[data-operation-state]');if(event&&label)label.textContent=operationalStatus(event);});},30000);window.addEventListener('pagehide',()=>clearInterval(operationClock),{once:true});
