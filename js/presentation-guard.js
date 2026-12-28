import {observe,state,start,controller,isOwner,server} from './presentation-store.js';
import {enabled,timerOn,pages,visible} from './presentation-model.js';
import {card,tick} from './presentation-view.js';
const path=location.pathname,base=new URL('../',import.meta.url);
const current=path.includes('/consulta/')?'consulta':(path.split('/').pop()||'index.html').replace(/\.html$/,'');
const nav=window.RPTNavigation,session=()=>nav?.session(),isAdmin=()=>session()?.role==='admin';
const unlockKey='rptOnceOpenV1',lastKey='rptPausedPageV1';
const atPause=current==='pausa';
let exception='',device='',redirecting=false,confirmed=false,lockStamp='',rechecking=false,pendingQ=0;
// Reutilizar la revisión recién recibida al pasar de una pantalla operativa a otra.
// No sustituye la sesión ni la escucha en vivo. Las recargas y la pausa conservan su validación.
const transitKey='rptScreenTransitionV1',mobileKey='rptMobileTransitionV1';
const operational=['index','eventos','minuta','calendario'];
function recentTransition(){
 try{
  const phone=current==='agenda_movil';
  const fromHome=phone&&!!document.referrer&&new URL(document.referrer).href.split(/[?#]/)[0]===new URL('index.html',base).href;
  const raw=fromHome?localStorage.getItem(mobileKey):sessionStorage.getItem(transitKey);
  if(fromHome)localStorage.removeItem(mobileKey);
  sessionStorage.removeItem(transitKey);
  if(!raw||!navigator.onLine||performance.getEntriesByType('navigation')[0]?.type!=='navigate')return false;
  const note=JSON.parse(raw),age=Date.now()-note.at;
  if(age<0||age>5000||note.version!==state.version||!state.version||activeLock())return false;
  if(phone)return fromHome&&note.mobile===true;
  const active=session();
  return Boolean(operational.includes(current)&&!nav?.mobile()&&active&&
    note.login===active.loginAt&&note.uid===active.userId&&
    (current!=='calendario'||state.config.calendarAudience==='all'));
 }catch{return false}
}
function activeLock(){const t=state.config.timer;return t.lock&&timerOn(t)}
const inTransit=recentTransition();
function noteTransition(mobile=false){
 try{
  const active=session();
  sessionStorage.removeItem(transitKey);
  if(!active||!operational.includes(current)||!state.online||!navigator.onLine||state.error||
     !state.version||activeLock()||exception||redirecting||nav?.mobile())return;
  const note={at:Date.now(),version:state.version};
  if(mobile&&current==='index')localStorage.setItem(mobileKey,JSON.stringify({...note,mobile:true}));
  else sessionStorage.setItem(transitKey,JSON.stringify({...note,login:active.loginAt,uid:active.userId}));
 }catch{}
}
observe(()=>{if(state.online)noteTransition()});
addEventListener('click',e=>{
 const link=e.target.closest?.('a[href],#btnInicio,#btnBack');
 if(link)noteTransition(link.getAttribute('href')==='agenda_movil.html');
},true);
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
 if(route==='minuta_compartir'&&!enabled(c,'shortcutShare'))return true;
 if(key==='calendar'&&(!c.calendar||c.calendarAudience==='admin'&&!isAdmin()||c.calendarAudience==='owner'&&!isOwner()))return true;
 return false;
}
// Solo las acciones operativas. La validación administrativa, la recuperación
// en pausa y los atajos de edición conservan sus manejadores originales.
window.addEventListener('keydown',e=>{
 if(!e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.isComposing||e.defaultPrevented||atPause||current==='mantenimiento'||activeLock())return;
 const key=e.key?.toLowerCase(),c=state.config;
 if(key!=='a'&&key!=='q'||!session()||nav?.mobile())return;
 if(e.composedPath().some(el=>el instanceof Element&&(el.matches('input,textarea,select,[role="textbox"],[role="combobox"]')||el.isContentEditable)))return;
 const blockCopy=key==='a'&&current!=='agendas'&&(!enabled(c,'copies')||!enabled(c,'shortcutCopy'));
 const blockShare=key==='q'&&current==='minuta'&&(!enabled(c,'minutes')||!enabled(c,'shortcutShare'));
 if(blockCopy||blockShare){e.preventDefault();e.stopImmediatePropagation()}
},true);
function updateCopyLinks(c){
 if(current!=='agendas')return;
 for(const link of document.querySelectorAll('.tool-nav a[href]')){
  const target=link.getAttribute('href').replace(/\.html$/,'');
  const key=pages[target];
  if(key){
   const hide=!visible(c,'buttons')||!visible(c,key)||restricted(c,target);
   link.hidden=hide;
   if(hide)link.style.setProperty('display','none','important');
   else link.style.removeProperty('display');
  }
 }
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
   if(pendingQ>Date.now()&&state.online){pendingQ=0;requestControl(true)}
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
 if(current==='documentos'&&!state.online){release();return}
 if(restricted(c,current)){
  if(!confirmed&&current==='calendario'&&c.calendarAudience==='owner')return;
  if(current==='agenda_movil'||nav?.mobile()){
   sessionStorage.setItem(lastKey,current);go('pausa.html');
  }else go('index.html');
  return;
 }
 updateCopyLinks(c);
 if(confirmed||state.error||!navigator.onLine||inTransit&&!global&&!exception||current==='index'&&!global&&(enabled(c,'admin')||!isAdmin()||!device||device!==c.adminController))release();
}
const resumeLogin='rptResumeAfterLogin';
const activePause=()=>state.config.timer.lock&&timerOn(state.config.timer);
const mayRequest=()=>atPause&&!nav?.mobile()&&activePause()&&device&&device===state.config.timer.controller;
let waitTimer;
function explain(text,link=false){
 const help=document.getElementById('pauseHelp');
 if(!help)return;
 help.replaceChildren();help.hidden=!text;
 if(!text)return;
 help.textContent=text;
 if(link){
  const a=document.createElement('a');
  a.href=new URL('pausa.html#validar',base);a.target='_blank';a.rel='noopener';
  a.textContent='Abrir validación en el navegador';help.append(a);
 }
}
function requestControl(auto=false){
 if(!atPause||rechecking||redirecting)return;
 if(nav?.mobile()){
  explain('Continúa en la pestaña de escritorio de este mismo perfil.',true);
  if(!auto)window.open(new URL('pausa.html#validar',base).href,'_blank','noopener,noreferrer');
  return;
 }
 if(!state.online){
  pendingQ=Date.now()+16000;
  explain(navigator.onLine?'Confirmando la pausa con Firebase…':'Sin conexión. Conecta el equipo a internet y vuelve a pulsar Ctrl + Q.');
  clearTimeout(waitTimer);
  waitTimer=setTimeout(()=>{
   if(!pendingQ)return;
   pendingQ=0;explain('No se pudo confirmar la conexión. Vuelve a pulsar Ctrl + Q cuando tengas internet.');
  },16000);
  if(navigator.onLine)start();
  return;
 }
 clearTimeout(waitTimer);pendingQ=0;
 if(!activePause()){explain('No hay una pausa global activa.');return}
 if(!mayRequest()){
  explain('Este perfil no activó la pausa. Abre el navegador y el perfil del equipo que la activó. No borres los datos guardados.');
  return;
 }
 if(!session()){
  sessionStorage.setItem(resumeLogin,JSON.stringify({id:state.config.timer.id,until:Date.now()+300000}));
  go('login.html?return=pausa.html');return;
 }
 if(!isAdmin()){
  explain('Tu sesión no tiene permisos para cambiar la pausa. Usa la cuenta administradora del equipo de origen.');
  return;
 }
 enterLocal();
}
function enterLocal(){
 const t=state.config.timer,dlg=document.getElementById('unlockDialog');
 if(dlg.open||!isAdmin()||!mayRequest()||!state.online)return;
 const form=dlg.querySelector('form'),field=dlg.querySelector('input'),status=dlg.querySelector('p');
 const ownerFields=dlg.querySelector('fieldset'),[email,secret]=ownerFields.querySelectorAll('input');
 const button=form.querySelector('[type=submit]');
 explain('');form.reset();status.textContent='';
 ownerFields.hidden=ownerFields.disabled=isOwner();
 dlg.showModal();field.focus();
 const eligible=()=>dlg.open&&mayRequest()&&isAdmin()&&state.config.timer.id===t.id;
 dlg.onclose=()=>form.reset();
 form.onsubmit=async e=>{
  e.preventDefault();if(rechecking)return;
  if(!eligible()||!state.online||!navigator.onLine){
   status.textContent='No se puede confirmar la pausa. Cierra esta ventana y vuelve a intentarlo con conexión.';return;
  }
  rechecking=true;button.disabled=true;status.textContent='Validando acceso…';
  try{
   if(!isOwner()){
    if(ownerFields.disabled){
     ownerFields.hidden=ownerFields.disabled=false;status.textContent='Vuelve a conectar la cuenta propietaria.';return;
    }
    const sdk=server(),{authMod,auth}=sdk;
    const {FIREBASE_OWNER_UID}=await import('./firebase-config.js');
    if(!eligible())return;
    const result=await authMod.signInWithEmailAndPassword(auth,email.value.trim(),secret.value);
    secret.value='';
    if(result.user.uid!==FIREBASE_OWNER_UID){
     await authMod.signOut(auth);start();
     status.textContent='Se requiere la cuenta propietaria de Firebase.';return;
    }
    for(let i=0;i<120&&eligible()&&!isOwner();i++)await new Promise(done=>setTimeout(done,100));
   }
   if(!eligible()||!isOwner()){status.textContent='Firebase no confirmó la cuenta propietaria. Intenta de nuevo.';return}
   const {verifyAdministratorPassword}=await import('./local-auth.js');
   const verified=await verifyAdministratorPassword(field.value);
   if(!verified||!eligible()||!isOwner()||!navigator.onLine||!window.RPTAdminAccess?.hasAccess()){
    window.RPTAdminAccess?.revoke();
    status.textContent='No se pudo validar el acceso.';field.focus();return;
   }
   try{
    const {addSystemLog}=await import('./system-log.js');
    if(!eligible()||!isOwner()||!window.RPTAdminAccess?.hasAccess())return;
    addSystemLog({source:'Recuperación',level:'success',title:'Validación administrativa de la pausa confirmada'});
   }catch{}
   if(!eligible()||!isOwner()||!window.RPTAdminAccess?.hasAccess())return;
   sessionStorage.setItem(unlockKey,t.id);dlg.close();
   go('control.html#contador');
  }catch{
   window.RPTAdminAccess?.revoke();
   status.textContent=ownerFields.disabled?'No fue posible validar la cuenta.':'Comprueba la cuenta propietaria de Firebase y la conexión.';
  }finally{
   field.value='';secret.value='';rechecking=false;button.disabled=false;
  }
 };
}
export function adminOpen(){
 const c=state.config;
 return enabled(c,'admin')||Boolean(isOwner()&&device&&c.adminController===device&&isAdmin());
}
window.RPTPresentation={adminOpen,paused:activePause,requestControl,recovery:()=>!enabled(state.config,'admin')&&adminOpen()};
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
 },exception&&current==='control'?16000:2800);
 if(atPause){
  document.querySelector('#unlockDialog button[type="button"]').onclick=()=>document.getElementById('unlockDialog').close();
  let afterLogin;
  try{afterLogin=JSON.parse(sessionStorage.getItem(resumeLogin))}catch{}
  sessionStorage.removeItem(resumeLogin);
  const fromLink=location.hash==='#validar';
  if(fromLink)history.replaceState(null,'',location.pathname+location.search);
  if(window.rptControlRequested||fromLink||afterLogin?.until>Date.now()&&afterLogin.id===state.config.timer.id)requestControl(true);
 }
}
if(['index','eventos','minuta','administracion','configuracion','calendario','agendas','documentos'].includes(current)&&session()){
 import('./documentos-store.js').then(m=>m.watchAgenda()).catch(()=>{});
}
init().catch(e=>{console.warn('Inicio de la presentación',e.message);release()});
