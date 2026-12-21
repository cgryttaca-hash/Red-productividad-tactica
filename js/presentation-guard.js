import {observe,state,start,controller,isOwner} from './presentation-store.js';
import {enabled,timerOn,pages,visible} from './presentation-model.js';
import {card,tick} from './presentation-view.js';
const path=location.pathname,base=new URL('../',import.meta.url);
const current=path.includes('/consulta/')?'consulta':(path.split('/').pop()||'index.html').replace(/\.html$/,'');
const nav=window.RPTNavigation,session=()=>nav?.session(),isAdmin=()=>session()?.role==='admin';
const unlockKey='rptOnceOpenV1',lastKey='rptPausedPageV1';
const atPause=current==='pausa';
let exception='',device='',redirecting=false,confirmed=false,lockStamp='',rechecking=false,pendingQ=0;
function getTarget(){
 const target=sessionStorage.getItem(lastKey);
 if(target==='consulta')return 'consulta/index.html';
 if(target==='agenda_movil')return 'agenda_movil.html';
 if(!nav)return 'index.html';
 return nav.safePage((target||'index')+'.html');
}
function go(url){
 if(redirecting)return;
 redirecting=true;
 document.documentElement.classList.add('rp-wait');
 location.replace(new URL(url,base));
}
function release(){document.documentElement.classList.remove('rp-wait')}
function restricted(c,route){
 const key=pages[route];
 if(key&&!enabled(c,key))return true;
 if(key==='calendar'&&(!c.calendar||c.calendarAudience==='admin'&&!isAdmin()||c.calendarAudience==='owner'&&!isOwner()))return true;
 return false;
}
function paintPause(c,global){
 const box=document.getElementById('pauseView');
 if(!box)return;
 const sig=[state.version,global,isAdmin(),state.online,device].join('/');
 if(lockStamp===sig)return;
 lockStamp=sig;
 box.innerHTML=global?card(c.timer,{time:true,art:visible(c,'art')}):'<h1>Acceso no disponible</h1><p>Este módulo está deshabilitado por la administración.</p>';
 const info=document.createElement('p');info.className='rp-pause-note';
 info.textContent=global?'La operación está en pausa. Se reanudará automáticamente al recibir la autorización.':'La pantalla volverá a abrirse cuando se habilite el acceso.';
 if(!state.online)info.textContent+=' Esperando conexión…';
 box.append(info);tick();
}
function check(){
 if(redirecting)return;
 const c=state.config,t=c.timer;
 if(state.online)confirmed=true;
 if(atPause&&document.getElementById('unlockDialog')?.open&&!state.config.timer.lock)document.getElementById('unlockDialog').close();
 const global=t.lock&&timerOn(t);
 const granted=exception&&exception===t.id&&isAdmin()&&state.owner&&device&&t.controller===device;
 if(!global){exception='';sessionStorage.removeItem(unlockKey)}
 if(atPause){
  const target=getTarget().split('.')[0];
  if(global||restricted(c,target)){
   paintPause(c,global);release();
   if(pendingQ>Date.now()&&state.online){pendingQ=0;enterLocal()}
  }else if(confirmed||state.version){go(getTarget())}
  else release();
  return;
 }
 if(global&&!granted){
  if(exception===t.id&&exception&&!confirmed&&isAdmin())return;
  sessionStorage.setItem(lastKey,current);
  go('pausa.html');return;
 }
 const adminPage=window.RPTAdminAccess?.isProtectedRoute();
 if(adminPage&&!enabled(c,'admin')){
  const recovery=current==='control'&&isAdmin()&&device&&device===c.adminController&&isOwner();
  if(!recovery&&!confirmed&&isAdmin())return;
  if(!recovery){go('index.html');return}
 }
 if(restricted(c,current)){
  if(!confirmed&&current==='calendario'&&c.calendarAudience==='owner')return;
  if(current==='agenda_movil'||nav?.mobile()){
   sessionStorage.setItem(lastKey,current);go('pausa.html');
  }else go('index.html');
  return;
 }
 if(confirmed||state.error||!navigator.onLine||current==='index'&&!global&&(enabled(c,'admin')||!isAdmin()||!device||device!==c.adminController))release();
}
async function enterLocal(){
 if(rechecking||!atPause||!isAdmin())return;
 if(!state.online&&navigator.onLine){pendingQ=Date.now()+12000;return}
 if(!isOwner())return;
 const t=state.config.timer;
 if(!t.lock||!timerOn(t)||!device||device!==t.controller)return;
 const dlg=document.getElementById('unlockDialog');
 if(dlg.open)return;
 const field=dlg.querySelector('input'),status=dlg.querySelector('p');
 status.textContent='';field.value='';dlg.showModal();field.focus();
 dlg.onclose=()=>{field.value=''};
 dlg.querySelector('form').onsubmit=async e=>{
  e.preventDefault();if(rechecking)return;
  rechecking=true;
  try{
   const {verifyAdministratorPassword}=await import('./local-auth.js');
   const verified=await verifyAdministratorPassword(field.value);field.value='';
   if(!verified||!isOwner()||!state.config.timer.lock||t.id!==state.config.timer.id||device!==state.config.timer.controller||!timerOn(t)){
    status.textContent='No se pudo validar el acceso.';field.focus();return;
   }
   sessionStorage.setItem(unlockKey,t.id);dlg.close();
   go('control.html#contador');
  }catch{status.textContent='No fue posible validar la cuenta.'}finally{rechecking=false}
 };
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&(e.key.toLowerCase()==='q'||e.code==='KeyQ')&&atPause){
  e.preventDefault();e.stopImmediatePropagation();enterLocal();
 }
},true);
export function adminOpen(){
 const c=state.config;
 return enabled(c,'admin')||Boolean(isOwner()&&device&&c.adminController===device&&isAdmin());
}
window.RPTPresentation={adminOpen,recovery:()=>!enabled(state.config,'admin')&&adminOpen()};
async function init(){
 device=await controller().catch(()=>'');
 const ticket=sessionStorage.getItem(unlockKey);sessionStorage.removeItem(unlockKey);
 if(isAdmin()&&ticket&&performance.getEntriesByType('navigation')[0]?.type==='navigate')exception=ticket;
 // Una excepción solo continúa al seguir un enlace en la misma pestaña.
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(!exception||!a||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.defaultPrevented||a.target&&a.target!=='_self')return;
  const dest=new URL(a.href,location.href);
  if(dest.origin!==location.origin||!dest.pathname.startsWith(base.pathname)||dest.pathname===path||!nav?.pages.includes(dest.pathname.split('/').pop()))return;
  if(!isOwner()||!isAdmin()||state.config.timer.id!==exception||!timerOn(state.config.timer))return;
  sessionStorage.setItem(unlockKey,exception);
  setTimeout(()=>sessionStorage.removeItem(unlockKey),1400);
 });
 observe(check);
 start();
 let timer;
 const plan=()=>{
  clearTimeout(timer);
  const t=state.config.timer;
  if(atPause){tick();timer=setTimeout(()=>{check();plan()},1000);return}
  if(t.mode!=='scheduled'||!t.lock)return;
  const now=Date.now(),next=[t.start,t.end].map(v=>Date.parse(v+'-05:00')).filter(n=>n>now);
  if(next.length)timer=setTimeout(()=>{check();plan()},Math.min(2147483647,Math.min(...next)-now+10));
 };
 observe(plan);
 addEventListener('pageshow',plan);
 window.addEventListener('pageshow',e=>{if(e.persisted){exception='';redirecting=false;check()}});
 window.addEventListener('focus',check);
 document.addEventListener('visibilitychange',check);
 setTimeout(()=>{
  if(!confirmed&&(exception||current==='calendario'&&state.config.calendarAudience==='owner'||window.RPTAdminAccess?.isProtectedRoute()&&!enabled(state.config,'admin'))){
   exception='';confirmed=true;check();
  }
  if(!redirecting)release();
 },2800);
 if(atPause)document.querySelector('#unlockDialog button[type="button"]').onclick=()=>document.getElementById('unlockDialog').close();
}
init().catch(e=>{console.warn('Inicio de la presentación',e.message);release()});
