import {subscribe,connect,refresh,getState} from './maintenance-client.js';
import {PAGE_LABELS,MESSAGES,stateOf,remaining,duration,formatBogota} from './maintenance-state.js';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const resumeKey='rptMaintenanceReturn';
let resume=false;
if(!params.has('page')){
 try{
  const pending=JSON.parse(sessionStorage.getItem(resumeKey));
  if(pending?.until>Date.now()&&Object.hasOwn(PAGE_LABELS,pending.page)){
   params.set('page',pending.page);resume=true;
  }
 }catch{}
}
sessionStorage.removeItem(resumeKey);
const page=Object.hasOwn(PAGE_LABELS,params.get('page')||'')?params.get('page'):'index',returnPage=window.RPTNavigation.safePage(page+'.html'),moduleLabel=PAGE_LABELS[page];
let lastCheck=Date.now(),checking=false,endingChecked=false,previous;
const put=(id,text)=>{const node=$(id);if(node.textContent!==text)node.textContent=text};
async function verify(){
 if(checking)return;
 if(!navigator.onLine){render();return}
 checking=true;lastCheck=Date.now();render();
 try{await refresh()}catch{/* El cliente conserva el último estado y notifica el error. */}
 finally{checking=false;render()}
}
function render(){
 const state=getState(),item=state.config?.pages?.[page],status=stateOf(item);
 const active=status==='active',invalid=status==='invalid',ms=remaining(item);
 const offline=!navigator.onLine,confirmed=state.confirmed&&!state.error&&!offline&&!invalid;
 if(active&&ms!==null)put('maintenanceClock',duration(ms));
 // El reloj cambia cada segundo. El resto, solo con una nueva lectura o transición.
 const key=[status,offline,checking,ms===0].join('/');
 if(previous?.state===state&&previous.key===key)return;
 previous={state,key};
 $('maintenanceCheck').disabled=checking||offline;
 $('maintenanceCheck').setAttribute('aria-busy',String(checking));
 put('maintenanceTitle',active?moduleLabel+' en mantenimiento':moduleLabel);
 put('maintenanceModule',moduleLabel);
 put('maintenanceMessage',active?item?.message||MESSAGES.mejoras:'Estamos verificando el estado de esta sección.');
 put('maintenanceState',offline?'Sin conexión':invalid?'Horario sin confirmar':active?'Mantenimiento activo':confirmed?'Sección disponible':state.error?'Sin confirmar':'Comprobando disponibilidad');
 put('maintenanceEstimate',invalid?'Sin estimación válida':item?.until?formatBogota(item.until)+' · America/Bogota':'Sin hora estimada de finalización');
 $('maintenanceCountdown').hidden=!active||ms===null;
 put('maintenanceCountdownLabel',ms===0?'Estimación cumplida':'Tiempo hasta la finalización estimada');
 put('maintenanceStatus',offline?'Sin conexión. Volveremos a comprobar el servicio al recuperar la red.':
  invalid?'La programación recibida no es válida. Se necesita una nueva confirmación.':
  state.error||(checking?'Comprobando el servicio…':!confirmed?'Pendiente de confirmación con el servidor.':
  active&&ms===0?'La estimación terminó. El mantenimiento sigue activo hasta que se confirme su finalización.':
  active?'El módulo está cerrado temporalmente. Se abrirá al confirmar su disponibilidad.':'El servidor confirma que el módulo está disponible.'));
 put('maintenanceVerifiedAt',state.checkedAt?formatBogota(state.checkedAt)+' · America/Bogota':'Sin lectura confirmada');
 const ready=confirmed&&!active;
 $('returnToModule').hidden=!ready;
 if(ready){$('returnToModule').href=returnPage;location.replace(returnPage);return}
 $('returnToModule').removeAttribute('href');
 if(active&&ms===0&&!endingChecked&&!offline){endingChecked=true;void verify()}
 if(ms!==0)endingChecked=false;
}
subscribe(render);connect().catch(()=>{});
function tick(){if(document.hidden)return;render();if(Date.now()-lastCheck>=30000)verify();}
let ticker=setInterval(tick,1000);
$('maintenanceCheck').addEventListener('click',verify);window.addEventListener('offline',render);window.addEventListener('online',()=>{void connect().catch(()=>{});void verify()});window.addEventListener('focus',verify);window.addEventListener('pagehide',()=>clearInterval(ticker));
window.addEventListener('pageshow',event=>{if(event.persisted){clearInterval(ticker);ticker=setInterval(tick,1000);verify();}});
// Mismo formulario y permisos que Ctrl + M. El atajo no cambia el bloqueo.
async function recoverMaintenance(){
 if(window.RPTNavigation.mobile()){
  window.open('mantenimiento.html?page='+encodeURIComponent(page)+'#validar','_blank','noopener,noreferrer');
  return;
 }
 const session=window.RPTNavigation.session();
 if(!session){
  sessionStorage.setItem(resumeKey,JSON.stringify({page,until:Date.now()+300000}));
  location.assign('login.html?return=mantenimiento.html');
  return;
 }
 if(session.role!=='admin')return;
 const {openAdministrationAccess}=await import('./admin-modal.js');
 openAdministrationAccess('administracion.html#maintenance');
}
window.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.isComposing||!event.ctrlKey||event.shiftKey||event.altKey||event.metaKey||
    !(event.code==='KeyQ'||event.key?.toLowerCase()==='q'))return;
 event.preventDefault();event.stopImmediatePropagation();
 if(!event.repeat)recoverMaintenance();
},true);
if(resume||location.hash==='#validar'){
 history.replaceState(null,'','mantenimiento.html?page='+encodeURIComponent(page));
 recoverMaintenance();
}
