import {firebase,call,leave,grant,page,esc,notice} from './cloud.js';
import {screen,stopScene} from './scene.js';
const root=document.documentElement,adminPages=['administracion','control','usuarios','configuracion','validacion','laboratorio','asistente','recuperacion','informacion'];
const gate=document.createElement('div');
gate.id='portalGate';gate.setAttribute('role','status');root.append(gate);
let refreshPending=false,state,rows=[],cowork='',workRev='',workTimer,workDirty=false,writing=false,loaded=false,stopped=false,inFlight,serverOffset=0,lastSync=0,authUser,previous,watch,retrySignals=false;
const path=p=>p+'.html',mobile=()=>page==='agenda_movil',isAdmin=()=>!!state?.me.admin,allowed=(p)=>state?.states?.[p]==='open';
const session=()=>state&&{userId:state.me.uid,role:state.me.root?'admin':'consulta',displayName:state.me.name,username:state.me.name,user:{id:state.me.uid,role:state.me.root?'admin':'consulta',displayName:state.me.name}};
window.RPTNavigation={session,mobile,safePage:(s,f='index.html')=>/^[a-z_]+\.html$/.test(s)&&(allowed(s.slice(0,-5))||isAdmin()&&adminPages.includes(s.slice(0,-5)))?s:f,loginURL:()=>loginURL()};
window.RPTAdminAccess={hasAccess:isAdmin,isProtectedRoute:()=>adminPages.includes(page),revoke:()=>{sessionStorage.removeItem('rpt101Grant')}};
const now=()=>Date.now()+serverOffset;
const can=id=>!!(state?.me.root?!state?.disabled?.includes(id):state?.me.permissions?.includes(id));
window.RPT={get state(){return state},get rows(){return rows},replaceRows:items=>{rows=items},get dirty(){return workDirty},get cowork(){return cowork},sync,can,now,call,leave,saveWork,admin:openAdmin};
const loginURL=()=>'login.html?return='+encodeURIComponent(page);
function mask(yes){
 root.toggleAttribute('data-shield',yes);
 document.body.inert=yes;gate.hidden=!yes;
}
function info(title,detail,back=true){
 stopScene();mask(true);gate.innerHTML='<section class="r-box"><img width="52" height="52" alt="" src="assets/agenda-brand/logo-symbol-dark.svg"><h1>'+esc(title)+'</h1><p>'+esc(detail)+'</p><button id="gateRetry">Comprobar acceso</button> '+(back?'<a href="index.html">Inicio</a> ':'')+'<button id="gateExit" class="secondary">Salir</button></section>';
 gate.querySelector('#gateRetry').onclick=()=>sync(true);gate.querySelector('#gateExit').onclick=()=>leave('',false);
}
function status(message){document.querySelectorAll('[data-sync-label]').forEach(el=>el.textContent=message)}
function mapEvent(r){
 return {__EVENT_ID:r.id,FECHA:r.fechaISO,'NOMBRE DE LA EMPRESA':r.empresa,'ESCENARIO ASIGNADO':r.escenario,'HORARIO DEL EVENTO':r.horarioEvento,'CANTIDAD DE PERSONAS':r.cantidadPersonas,'HORARIO AYB':r.horarioAyB,'DESCRIPCION ALIMENTACION':r.descripcionAlimentacion,ACOMODACION:r.acomodacion,'MEDIO DE PAGO':r.medioPago,'MODALIDAD DE SERVICIO':r.modalidadServicio,OBSERVACION:r.observacion,ESTADO:r.estado,'DESARROLLO ACTIVIDAD':r.desarrolloActividad,HOJA_ORIGEN:r.hojaOrigen,__FILA_ORIGEN:r.filaOrigen,'UBICACION DEL SERVICIO':r.ubicacionAlimentacion,'OBSERVACION ALIMENTACION':r.observacionAlimentacion};
}
function markButtons(){
 const load=document.getElementById('btnLoad');if(load)load.hidden=!isAdmin();

 for(const btn of document.querySelectorAll('[data-policy]')){
  btn.toggleAttribute('data-refused',!can(btn.dataset.policy));
 }
 for(const a of document.querySelectorAll('a[href]')){
  const name=a.pathname.split('/').pop().replace('.html','');
  if(state.states?.[name])a.toggleAttribute('data-refused',!allowed(name));
 }
}
function saveWork(items){
 if(!can('minuta.edit'))return;
 cowork=JSON.stringify(items);workDirty=true;clearTimeout(workTimer);workTimer=setTimeout(writeWork,800);
}
async function writeWork(){
 if(writing||!state?.ok||!navigator.onLine||root.hasAttribute('data-shield'))return;
 const value=cowork;writing=true;status('Sincronizando…');
 try{const saved=await call('cowork',{rev:workRev,rows:JSON.parse(value)});workRev=saved.rev;
  workDirty=cowork!==value;if(workDirty)setTimeout(writeWork,500);else{status('Sincronizado');notice('Coworking guardado en Firebase.')}
 }catch(e){notice(e.message);status('Error de sincronización')}
 finally{writing=false}
}
window.addEventListener('beforeunload',e=>{if(workDirty){e.preventDefault();e.returnValue=''}});
async function openAdmin(target='administracion.html',local=false){
 if(!state?.me.root||!!state.locked!==local)return;
 const modal=document.createElement('dialog');modal.className='r-dialog';
 modal.innerHTML='<form><h2>Validar acceso</h2><label>Contraseña de la cuenta propietaria<input type="password" autocomplete="current-password" required></label><p role="status"></p><div class="r-actions"><button type="button">Cancelar</button><button>Ingresar</button></div></form>';
 root.append(modal);modal.querySelector('button').onclick=()=>modal.close();modal.onclose=()=>modal.remove();modal.showModal();
 modal.onsubmit=async e=>{e.preventDefault();const field=modal.querySelector('input');const secret=field.value;field.value='';field.disabled=true;
  try{await grant(secret,local);location.assign(local?'control.html':target)}
  catch{modal.querySelector('p').textContent='No se pudo autorizar el acceso.';field.disabled=false;field.focus()}
 };
}
window.addEventListener('keydown',e=>{
 if(!e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.repeat)return;
 const k=e.key.toLowerCase();
 if(k==='q'&&state?.locked&&state.me.root){e.preventDefault();e.stopImmediatePropagation();if(!document.querySelector('dialog[open]'))openAdmin('',true);return}
 if(root.hasAttribute('data-shield')){e.stopImmediatePropagation();return;}
 if(e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
 if(k==='m'&&state?.me.root){e.preventDefault();openAdmin()}
 if(k==='a'&&page!=='agendas'&&allowed('agendas')&&can('agendas.shortcut')){e.preventDefault();window.open('agendas.html','_blank','noopener')}
 if(k==='p'&&!can(page+'.print'))e.preventDefault();
},true);
document.addEventListener('click',e=>{const btn=e.target.closest?.('[data-refused]');if(btn){e.preventDefault();e.stopImmediatePropagation()}},true);
async function loadScripts(){
 for(const item of document.getElementById('rptScripts')?.content.querySelectorAll('script')||[]){
  if(item.dataset.owner&&!state.me.root)continue;
  const s=document.createElement('script');s.src=item.src;if(item.type)s.type=item.type;
  await new Promise((resolve,reject)=>{s.onload=resolve;s.onerror=()=>reject(Error('No se pudo cargar un componente. Vuelve a abrir el módulo.'));document.body.append(s)});
 }
 window.dispatchEvent(new Event('rpt:authorized'));
 document.dispatchEvent(new Event('rpt:authorized'));
 markButtons();
}
async function apply(next){
 if(stopped)return;
 if(next.resetRequired){mask(true);return leave('Ingresa con la contraseña temporal para cambiarla.',false)}
 lastSync=Date.now();serverOffset=next.now-lastSync;
 const old=state;
 if(old&&page==='administracion'&&old.disabled?.includes('master')!==next.disabled?.includes('master')){location.reload();return}
 if(old&&old.me.uid!==next.me.uid){location.reload();return;}
 state={...state,...next,rows:next.rows||old?.rows,locked:!!next.locked};
 if(next.redirect){mask(true);location.replace(next.redirect);return}
 if(next.locked){
  if(loaded){
   mask(true);
   document.querySelectorAll('dialog[open]').forEach(d=>d.close());
   if(workDirty){try{sessionStorage.setItem('rpt101Pending:'+next.me.uid,JSON.stringify({cowork,workRev}))}catch{}workDirty=false}
   location.replace('index.html');return;
  }
  mask(true);if(previous!==next.rev){screen(gate,next.lock,now);previous=next.rev}
  return;
 }
 if(!next.ok){
  if(adminPages.includes(page)){location.replace('index.html');return}
  info(next.status==='maintenance'?'Mantenimiento programado':'Acceso no disponible',next.status==='maintenance'?'Este módulo está en mantenimiento. Podrás volver a entrar cuando finalice.':'La cuenta o el módulo no tiene acceso en este momento.');return;
 }
 if(old?.locked||old&&!old.ok){location.reload();return}
 if(next.operations)localStorage.setItem('rptOperationsSettingsV1',JSON.stringify(next.operations));
 if(next.rows){
  rows=next.rows.map(mapEvent);
  if(next.me.root&&!next.me.site&&(!next.rows.length&&!next.published||localStorage.getItem('excelSync:fileName')&&Date.parse(localStorage.getItem('eventDataUpdatedAt'))>next.published)){try{const current=JSON.parse(localStorage.getItem('eventData'));if(current?.length)rows=current;}catch{}}
 }
 if(next.cowork&&!workDirty&&(!loaded||workRev!==next.cowork.rev)){
  workRev=next.cowork.rev||'';cowork=next.cowork.json||(next.me.root?localStorage.getItem('minutaCoworkingRows'):null)||'[]';
  const pendingKey='rpt101Pending:'+next.me.uid;
  const saved=sessionStorage.getItem(pendingKey);
  if(!loaded&&saved&&can('minuta.edit')){
   try{
    const draft=JSON.parse(saved);
    if(confirm('Se interrumpió el guardado de Coworking. ¿Recuperar el borrador para revisarlo?')){
     cowork=draft.cowork;workRev=draft.workRev;workDirty=true;
     setTimeout(()=>notice('Borrador restaurado. Revisa el contenido antes de editarlo y guardarlo.'),500);
    }
    sessionStorage.removeItem(pendingKey);
   }catch{}
  }
  if(loaded)window.dispatchEvent(new Event('rpt:cowork'));
 }
 window.__RPT_AUTH_SESSION__=session();
 if(loaded&&(JSON.stringify(old.me)!==JSON.stringify(next.me)||!adminPages.includes(page)&&JSON.stringify(old.disabled)!==JSON.stringify(next.disabled))){location.reload();return;}
 if(!loaded){
  loaded=true;root.classList.remove('auth-pending','maintenance-pending');root.classList.add('auth-ready');
  await loadScripts();window.RPTPageLoad?.ready();
 }else{
  if(next.rows)window.dispatchEvent(new Event('eventDataUpdated'));markButtons();
 }
 if(stopped||!navigator.onLine)return;
 mask(false);status('Sincronizado');
 if(mobile())window.dispatchEvent(new Event('rpt:mobileVerified'));if(!can(page+'.print'))root.classList.add('rpt-no-print');
 if(workDirty&&!writing&&refreshPending){refreshPending=false;writeWork()}
 if(next.visual||next.rows||JSON.stringify(old?.states)!==JSON.stringify(next.states))window.dispatchEvent(new Event('rpt:state'));
}
async function verify(refresh){
 if(!navigator.onLine){info('Sin conexión','Se validará la sesión antes de volver a abrir los datos.',false);return;}
 try{
  if(refresh)status('Sincronizando…');
  const sdk=await firebase(),user=sdk.auth.currentUser;
  if(!user){location.replace(loginURL());return}
  if(!authUser){
   authUser=user.uid;
   sdk.authMod.onAuthStateChanged(sdk.auth,u=>{if(!stopped&&u?.uid!==authUser)location.replace(loginURL())});
  }
  const data=await call('boot',{known:state?.rev||'',mark:state?.mark||'',initialized:loaded,refresh});
  await apply(data);
  if(!watch&&!retrySignals)watch=sdk.fireMod.onSnapshot(sdk.fireMod.doc(sdk.db,'rpt_signals','live'),snapshot=>{
   if(!snapshot.metadata.fromCache&&snapshot.exists()&&snapshot.data().rev!==state?.rev)setTimeout(()=>sync(true),50);
  },error=>{watch=null;if(error.code==='permission-denied'&&!stopped&&navigator.onLine){retrySignals=true;setTimeout(()=>sync(true),150);setTimeout(()=>{retrySignals=false},14000)}});
 }catch(e){
  if(e.status===401||e.status===403){stopped=true;mask(true);await leave(e.status===401?'La sesión ha caducado o la contraseña cambió. Vuelve a ingresar.':e.message,false);return}
  if(state?.locked)return;
  status('Error de sincronización');info('No se pudo validar la sesión',e.message,false);
 }
}
function sync(refresh=false){
 if(stopped)return;
 if(inFlight&&refresh)return inFlight.then(()=>sync(true));
 if(!inFlight)inFlight=verify(refresh).finally(()=>inFlight=null);
 return inFlight;
}
mask(true);gate.innerHTML='<div class="r-loading"><span></span>Validando acceso…</div>';
setTimeout(()=>{if(!state&&!stopped)info('La conexión tarda más de lo esperado','Comprueba la conexión y el servicio de acceso.',false)},20000);
window.addEventListener('storage',event=>{
 if(event.key==='eventData'&&state?.me.root&&event.newValue){
  try{const updated=JSON.parse(event.newValue);if(Array.isArray(updated)){rows=updated;window.dispatchEvent(new Event('eventDataUpdated'))}}catch{}
 }
});
window.addEventListener('offline',()=>{status('Sin conexión');if(!state?.locked)info('Sin conexión','Se comprobarán tu sesión y los permisos al reconectar.',false)});
window.addEventListener('online',()=>{refreshPending=true;sync(true)});
window.addEventListener('pageshow',e=>{if(e.persisted){mask(true);sync(true)}});
window.addEventListener('pagehide',()=>{watch?.();watch=null;mask(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastSync>6500){if(!state?.locked)mask(true);sync()}});
setInterval(()=>{if(!document.hidden)sync()},15000);
setInterval(()=>{const l=state?.locked?state.lock:state?.visual?.lock;if(l&&[l.start,l.end].some(t=>t>now()-1300&&t<=now()))sync(true)},1000);
sync(true);