import {getSDK,connect,subscribe,getState} from './maintenance-client.js';
import {controls,months,themes,windows,themeAt,validDate,revision} from './site-control.js';
import {FIREBASE_OWNER_UID} from './firebase-config.js';
import {addSystemLog} from './system-log.js';
import {stateOf,formatBogota} from './maintenance-state.js';

const host=document.getElementById('siteAdmin');
if(host&&window.RPTAdminAccess?.hasAccess())mount();

function mount(){
 const options=Object.entries(themes).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('');
 const selects=months.map((name,i)=>'<label>'+name+'<select id="month'+i+'">'+options+'</select></label>').join('');
 const switches=Object.entries(windows).map(([key,label])=>
    '<label class="site-switch"><span>'+label+'</span><input type="checkbox" role="switch" id="allow-'+key+'"><small></small></label>').join('');
 host.innerHTML=`
  <header><div><span class="site-label">SUPER ADMIN</span><h2>Ventanas y temporadas</h2></div><span id="siteSync" role="status"></span></header>
  <p id="siteHelp">Los cambios se aplican a los dispositivos conectados. Los demás los recibirán al reconectarse.</p>
  <div class="site-account"><span id="siteAccount"></span> <button type="button" id="siteConnect">Conectar Firebase</button></div>
  <form id="siteForm">
   <fieldset id="siteFields" disabled>
    <div class="site-layout">
      <section><h3>Ventanas disponibles</h3><p>Al desactivar una ventana se oculta su acceso y se bloquea su enlace. Si está abierta, se conserva su contenido.</p>
       <div class="site-switches">${switches}</div>
       <p id="siteScheduled"></p>
      </section>
      <section><h3>Apariencia del inicio</h3><p>Los temas solo se aplican al Centro operativo. Las fechas siguen la hora de Colombia.</p>
       <label>Modo<select id="siteMode"><option value="auto">Automático por mes</option><option value="manual">Manual hasta nuevo cambio</option><option value="period">Durante un intervalo de fechas</option></select></label>
       <label id="themeField">Tema<select id="siteTheme">${options}</select></label>
       <div class="site-dates" id="siteDates"><label>Desde<input id="siteStart" type="date"></label><label>Hasta, inclusive<input id="siteEnd" type="date"></label></div>
       <details id="siteCalendar"><summary>Calendario de los 12 meses</summary><div>${selects}</div></details>
       <p id="siteExample"></p>
      </section>
    </div>
   </fieldset>
   <div id="siteSummary" hidden><strong>Confirmar publicación</strong><p></p></div>
   <footer><div><p id="siteFeedback" role="status" aria-live="polite"></p><small id="siteLast"></small></div>
     <div><button type="button" id="siteReset" disabled>Descartar</button><button type="submit" id="sitePublish" disabled>Publicar en todos los dispositivos</button></div>
   </footer>
  </form>`;
 const $=id=>host.querySelector('#'+id);
 let sdk,base=controls(),version='',draft=false,busy=false,reviewing=false,stale=false;
 const canPublish=()=>window.RPTAdminAccess?.hasAccess()&&sdk?.auth.currentUser?.uid===FIREBASE_OWNER_UID;
 function say(message,error=false){$('siteFeedback').textContent=message;$('siteFeedback').classList.toggle('bad',error);}
 function read(){
  return controls({mode:$('siteMode').value,theme:$('siteTheme').value,start:$('siteStart').value,end:$('siteEnd').value,
    calendar:months.map((_,i)=>$('month'+i).value),enabled:Object.fromEntries(Object.keys(windows).map(k=>[k,$('allow-'+k).checked]))});
 }
 function display(){
  const data=read(),period=data.mode==='period';
  $('siteDates').hidden=!period;$('themeField').hidden=data.mode==='auto';$('siteCalendar').hidden=data.mode==='manual';
  $('siteStart').disabled=$('siteEnd').disabled=!period;
  $('siteStart').required=$('siteEnd').required=period;
  for(const k of Object.keys(windows))$('allow-'+k).nextElementSibling.textContent=data.enabled[k]?'Activa':'Bloqueada';
  $('siteExample').textContent='Tema para hoy · '+themes[themeAt(data)]+(period?' · Fuera del intervalo se aplica el calendario mensual.':'');
  $('siteSummary').hidden=!reviewing;
  $('sitePublish').textContent=reviewing?'Confirmar y enviar':'Publicar en todos los dispositivos';
 }
 function fill(){
  const raw=getState().config?.siteControl;
  base=controls(raw);version=revision(raw);stale=false;draft=false;reviewing=false;
  for(const k of Object.keys(windows))$('allow-'+k).checked=base.enabled[k];
  $('siteMode').value=base.mode;$('siteTheme').value=base.theme;$('siteStart').value=base.start;$('siteEnd').value=base.end;
  base.calendar.forEach((v,i)=>$('month'+i).value=v);
  display();window.dispatchEvent(new CustomEvent('rpt:work-saved',{detail:{formId:'siteForm'}}));
 }
 function status(){
  const state=getState(),online=state.confirmed&&navigator.onLine,owner=canPublish();
  $('siteSync').textContent=online?'Conectado a Firebase':'Sin confirmación del servidor';
  $('siteAccount').textContent=owner?'Cuenta propietaria conectada.':'Para publicar, conecta la cuenta propietaria de Firebase.';
  $('siteConnect').hidden=owner&&online;
  $('siteConnect').textContent=owner?'Reintentar conexión':'Conectar Firebase';
  $('siteFields').disabled=busy||!owner||!online;
  $('sitePublish').disabled=busy||!owner||!online||stale||!draft;
  $('siteReset').disabled=busy||(!draft&&!stale);
  const last=state.config?.siteControl?.sentAt;
  $('siteLast').textContent=last?.toDate?'Última publicación · '+formatBogota(last.toDate()):'';
  const blocked=Object.keys(windows).filter(k=>stateOf(state.config?.pages?.[k])==='active').map(k=>windows[k]);
  $('siteScheduled').textContent=blocked.length?'Mantenimiento independiente en curso en '+blocked.join(', ')+'. Finalízalo en Mantenimiento para permitir la entrada.':'';
 }
 function sync(state){
  if(!busy){
   if(!draft)fill();
   else if(revision(state.config?.siteControl)!==version){stale=true;say('Otro equipo publicó cambios. Pulsa Descartar para cargar la última versión antes de editar.',true);}
  }
  status();
 }
 $('siteForm').addEventListener('input',()=>{
  draft=JSON.stringify(read())!==JSON.stringify(base);
  reviewing=false;display();status();if(!stale)say(draft?'Hay cambios sin publicar.':'');
 });
 $('siteReset').addEventListener('click',()=>{fill();status();say('Se restauró la configuración recibida.');});
 $('siteConnect').addEventListener('click',async()=>{
  const panel=document.getElementById('ownerLoginPanel');
  if(!canPublish()&&panel){
   panel.open=true;panel.scrollIntoView({block:'center'});document.getElementById('ownerEmail')?.focus({preventScroll:true});
  }
  try{await initialize();}catch{say('No se pudo conectar con Firebase. Comprueba la conexión.',true);}
 });
 $('siteForm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy||stale||!draft||!canPublish()||!navigator.onLine||!getState().confirmed){status();return;}
  const data=read();
  if(data.mode==='period'&&(!validDate(data.start)||!validDate(data.end)||data.end<data.start)){
   say('Revisa las fechas del intervalo. El final debe coincidir con el inicio o ser posterior.',true);return;
  }
  if(!reviewing){
   const off=Object.keys(windows).filter(k=>!data.enabled[k]).map(k=>windows[k]);
   $('siteSummary').querySelector('p').textContent='Tema para hoy · '+themes[themeAt(data)]+'. '+(off.length?'Quedarán bloqueadas '+off.join(', ')+'.':'Todas las ventanas quedarán habilitadas.')+' Se enviará esta configuración a todos los equipos.';
   reviewing=true;display();say('Revisa los cambios antes de confirmar.');return;
  }
  const id=crypto.randomUUID(),expected=version;
  busy=true;status();say('Publicando en Firebase…');
  try{
   await sdk.fireMod.runTransaction(sdk.db,async tx=>{
    const snap=await tx.get(sdk.ref);
    if(!canPublish())throw Error('owner');
    if(revision(snap.data()?.siteControl)!==expected)throw Error('conflict');
    tx.set(sdk.ref,{siteControl:{...data,revision:id,sentAt:sdk.fireMod.serverTimestamp()}},{mergeFields:['siteControl']});
   });
   base=data;version=id;draft=false;reviewing=false;display();
   window.dispatchEvent(new CustomEvent('rpt:work-saved',{detail:{formId:'siteForm'}}));
   say('Configuración publicada. Los dispositivos conectados la recibirán automáticamente.');
   addSystemLog({source:'Super Admin',level:'success',title:'Ventanas y temporadas publicadas',detail:'Tema del inicio · '+themes[themeAt(data)]});
  }catch(error){
   reviewing=false;display();
   stale=error.message==='conflict'||revision(getState().config?.siteControl)!==version;
   say(stale?'Hay una publicación más reciente. Pulsa Descartar para cargarla.':'No se confirmó la publicación. Verifica la conexión y los permisos de la cuenta propietaria.',true);
  }finally{busy=false;status();}
 });
 let observed=false;
 async function initialize(){
  sdk=await getSDK();
  if(!observed){observed=true;sdk.authMod.onAuthStateChanged(sdk.auth,status);}
  status();await connect();
 }
 subscribe(sync);initialize().catch(status);
 window.addEventListener('online',()=>initialize().catch(status));window.addEventListener('offline',status);
}

