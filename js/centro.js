import {observe,state,isOwner} from './presentation-store.js';
import {visible,enabled,photo} from './presentation-model.js';
const $=id=>document.getElementById(id);
const current=document.body.dataset.centro;
const routes=[
 ['events','eventos','Agenda de Eventos'],['minutes','minuta','Minuta'],['mobile','agenda_movil','Agenda Móvil'],
 ['copies','agendas','Agendas para copiar'],['calendar','calendario','Calendario'],['documents','documentos','Gestión Documental']
];
const profile=document.querySelector('.r19-profile'),tools=document.querySelector('.r19-tools');
const flyouts=[profile,tools];
for(const node of flyouts)node.addEventListener('toggle',()=>{if(node.open)for(const other of flyouts)if(node!==other)other.open=false});
document.addEventListener('click',e=>{for(const node of flyouts)if(!node.contains(e.target))node.open=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape')for(const node of flyouts)if(node.open){node.open=false;node.querySelector('summary').focus()}});
function render(){
 const c=state.config,user=window.RPTNavigation.session(),admin=user?.role==='admin';
 const live=state.online&&navigator.onLine;
 const status=document.querySelector('.r19-online');
 status.textContent=!navigator.onLine?'Sin conexión':live?'En línea':state.error?'Conexión pendiente':'Conectando…';
 status.dataset.live=String(live);
 $('profileLabel').textContent=user?.user?.displayName||user?.user?.username||'';
 $('profileType').textContent=admin?'Administrador':'Usuario';
 const brand=document.querySelector('.r19-brand img');
 brand.hidden=!visible(c,'logo');
 const logo=photo(c.logo)||'assets/agenda-brand/logo-symbol-dark.svg';
 if(brand.getAttribute('src')!==logo)brand.src=logo;
 document.querySelector('.corp-clock').hidden=!visible(c,'clock');
 const fragment=document.createDocumentFragment();
 const stamp=document.querySelector('.r19-profile time')||document.createElement('time');
 function profileStatus(){
  stamp.textContent=status.textContent+' · '+new Date().toLocaleString('es-CO',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit',timeZone:'America/Bogota'});
 }
 profile.ontoggle=()=>{if(profile.open)profileStatus()};
 profileStatus();$('profileType').after(stamp);
 for(const [key,page,title] of routes){
  if(!user||!visible(c,'buttons')||!visible(c,key)||!enabled(c,key))continue;
  if(key==='calendar'&&(!c.calendar||c.calendarAudience==='admin'&&!admin||c.calendarAudience==='owner'&&!(admin&&isOwner())))continue;
  if(key==='documents'&&(!live||c.visible.documents!==true))continue;
  const a=document.createElement('a');a.href=page+'.html';a.textContent=title;
  if(key===current)a.setAttribute('aria-current','page');
  if(key==='mobile'||key==='copies'){a.target='_blank';a.rel='noopener'}
  fragment.append(a);
 }
 tools.hidden=!fragment.childElementCount;
 $('r19-links').replaceChildren(fragment);
}
observe(render);
if(current!=='home'){
 const formatter=new Intl.DateTimeFormat('es-CO',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Bogota'});
 const hour=new Intl.DateTimeFormat('es-CO',{hour:'2-digit',minute:'2-digit',timeZone:'America/Bogota'});
 const paint=()=>{if(!document.hidden){$('todayLabel').textContent=formatter.format(Date.now());$('reloj').textContent=hour.format(Date.now())}};
 paint();setInterval(paint,30000);document.addEventListener('visibilitychange',paint);
 $('logoutButton').addEventListener('click',async()=>{const {logout}=await import('./local-auth.js');logout();location.replace('login.html')});
}
