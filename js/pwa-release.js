import {readPublishedRelease,compareVersions} from './release-probe.js';
import {isInstalledContext,isAppleMobile} from './pwa-context.js';
import {RELEASE_VERSION,displayRelease,rememberLabel} from './release-info.js';
import {reasons,lock,unlock} from './update-safety.js';
import {prepareUpdateStyles} from './update-interface.js';
const appRoot=new URL('../',import.meta.url);
if(!window.__RPT_PWA_STARTED__){
  window.__RPT_PWA_STARTED__=true;
  let registration,deferredPrompt,justInstalled=false,checking,notice,switchTarget,nonce,preparingWorker,applying=false,pollTimer,offerTask,publishedRelease,lastWake=0;
  const watchedRegistrations=new WeakSet(),watchedWorkers=new WeakSet(),CHECK_INTERVAL=30000;
  const byId=id=>document.getElementById(id),read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback;}catch(_){return fallback;}};
  let preferences=read('rptUpdatePreferencesV1',{automatic:true}),state={phase:'checking',version:RELEASE_VERSION,newVersion:'',checkedAt:read('rptUpdateCheckedV42',null),online:navigator.onLine,last:read('rptLastUpdateV42',null)};
  function update(changes){state={...state,...changes};window.__RPT_UPDATE_STATE__=state;window.dispatchEvent(new CustomEvent('rptUpdateState',{detail:state}));}

  function info(text,error=false){update({message:text,...(error?{phase:'error'}:{})});const node=byId('updateSystemMessage');if(node){node.textContent=text;node.classList.toggle('error',error);}window.dispatchEvent(new CustomEvent('rptUpdateMessage',{detail:{text,error}}));}
  function reportFailure(failure){
    if(!failure)return;if(window.RPTUpdateGuard?.locked)finishAttempt('La actualización no pudo verificarse. Se conserva la versión activa.',{error:true,revoke:true});update({phase:'error',failure,done:0,until:null,finishedAt:failure.at});
    const causes={HTTP:`el servidor respondió HTTP ${Number(failure.status)||'inválido'}`,REDIRECT:'el servidor redirigió la descarga',HTML_RESPONSE:'el servidor devolvió una página HTML en lugar del archivo',INTEGRITY:'el contenido no coincide con la versión publicada',TIMEOUT:'se agotó el tiempo de descarga',NETWORK:'se interrumpió la conexión',PREPARATION:'no se pudo guardar la versión completa'};
    const resource=typeof failure.resource==='string'&&/^[a-zA-Z0-9_./-]+$/.test(failure.resource)?` Archivo: ${failure.resource}.`:'';
    const stage={download:'descarga',verification:'verificación de integridad',preparation:'preparación'}[failure.stage]||'instalación';
    info(`Falló la ${stage}.${resource} Causa: ${causes[failure.code]||'no se pudo completar la comprobación'}. Se conserva la versión activa. Usa Comprobar actualización para reintentar.`,true);
    console.error('[rpt-update]',failure);
  }
  function detailsState(details){if(!details)return;const changed=state.detectedAt!==details.detectedAt,activated=[...(details.history||[])].reverse().find(e=>e.phase==='activated')?.at;update({startedAt:changed?details.detectedAt:state.startedAt||details.detectedAt,finishedAt:details.phase==='activated'?Math.max(activated||0,state.last?.version===details.changes?.toVersion?state.last.finishedAt||0:0)||null:changed?null:state.finishedAt,newVersion:details.changes?.toVersion||state.newVersion,changes:details.changes,detectedAt:details.detectedAt,downloaded:details.downloaded,verified:details.verified,total:details.total,history:details.history||[]});}
  function installationState(){const value={installed:isInstalledContext(),justInstalled,canPrompt:Boolean(deferredPrompt&&!isInstalledContext()&&!isAppleMobile())};const before=JSON.stringify(window.__RPT_PWA_STATE__);window.__RPT_PWA_STATE__=value;document.querySelectorAll('[data-install-app]').forEach(button=>button.hidden=!value.canPrompt);if(before!==JSON.stringify(value))window.dispatchEvent(new CustomEvent('rptPwaStateChanged',{detail:value}));}
  function rpc(worker,type,extra={}){return new Promise((resolve,reject)=>{if(!worker)return reject(new Error('No hay un gestor activo. Abre la aplicación con HTTPS y conexión.'));const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(new Error('No se pudo comprobar esta versión. Guarda tu trabajo, cierra las pestañas del sistema y vuelve a abrirlo.'));},type==='RPT_RELEASE_STATUS'?3500:45000);channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};worker.postMessage({type,...extra},[channel.port2]);});}
  let offer;
  function remind(later){
    if(offer)try{
      if(later)sessionStorage.setItem('rptUpdateDismissed',offer.digest);
      else sessionStorage.removeItem('rptUpdateDismissed');
    }catch{}
    notice.classList.toggle('compact',later);
    byId('pwaReminder').hidden=!later;
    byId('pwaNoticeBody').hidden=later;
  }
  function showNotice(text,compact=false){
    if(window.RPTUpdateGuard?.locked)return;
    prepareUpdateStyles();
    if(!notice){
      notice=document.createElement('aside');
      notice.id='pwaUpdateNotice';
      notice.setAttribute('aria-label','Actualización del sistema');
      notice.innerHTML='<button type="button" id="pwaReminder" hidden></button>'+
        '<div id="pwaNoticeBody"><div role="status"><strong id="pwaUpdateTitle"></strong>'+
        '<span id="pwaUpdateSummary"></span><span id="pwaUpdateDescription"></span></div>'+
        '<button id="pwaApplyUpdate" type="button">Aplicar actualización</button>'+
        '<button id="pwaLater" type="button">Más tarde</button></div>';
      document.body.append(notice);
      byId('pwaApplyUpdate').addEventListener('click',applyUpdate);
      byId('pwaLater').onclick=()=>{
        if(!offer&&!switchTarget){notice.hidden=true;return;}
        remind(true);
        byId('pwaReminder').focus({preventScroll:true});
      };
      byId('pwaReminder').onclick=()=>{
        remind(false);
        byId('pwaLater').focus({preventScroll:true});
      };
    }
    const label=displayRelease(offer?.version||switchTarget);
    const priority=offer?.critical?'Actualización de seguridad':'Actualización';
    byId('pwaReminder').textContent=priority+' '+(label||'')+' pendiente';
    byId('pwaUpdateTitle').textContent=label?priority+' '+label+' lista':priority;
    byId('pwaUpdateSummary').textContent=offer?.summary||'';
    byId('pwaUpdateDescription').textContent=text;
    byId('pwaApplyUpdate').hidden=!registration?.waiting&&!switchTarget;
    byId('pwaLater').textContent=offer||switchTarget?'Más tarde':'Cerrar';
    notice.dataset.priority=offer?.critical?'security':'normal';
    notice.hidden=false;
    remind(compact);
  }
  function announceRelease(next){
    if(offer?.digest===next.digest&&notice&&!notice.hidden)return;
    offer=next;
    let later=false;
    try{later=sessionStorage.getItem('rptUpdateDismissed')===next.digest;}catch{}
    const editing=document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
    showNotice('Puedes seguir trabajando. Al aplicar se recargarán las ventanas de esta aplicación.',later||Boolean(editing));
  }
  async function getStatus(){const worker=navigator.serviceWorker?.controller||registration?.active;const state=await rpc(worker,'RPT_RELEASE_STATUS');detailsState(state.details);if(state.failure)reportFailure(state.failure);if(byId('activeRelease'))byId('activeRelease').textContent=displayRelease(state.active?.version)||'Pendiente';if(byId('previousRelease'))byId('previousRelease').textContent=displayRelease(state.previous?.version)||'Aún no disponible';if(byId('restoreSystemVersion'))byId('restoreSystemVersion').disabled=!state.previous;return state;}
  function finishAttempt(message,{error=false,revoke=false}={}){
    if(revoke&&nonce)preparingWorker?.postMessage({type:'RPT_RELEASE_VOTE',nonce,safe:false,protocol:3,reasons:[message]});
    unlock();nonce=null;preparingWorker=null;switchTarget=null;sessionStorage.removeItem('rptUpdateOperation');
    update({phase:error?'error':'available',startedAt:null,finishedAt:Date.now(),until:null});
    if(message){info(message,error);showNotice(message);}
  }
  window.addEventListener('beforeprint',()=>{
    if(nonce)preparingWorker?.postMessage({type:'RPT_RELEASE_VOTE',nonce,safe:false,protocol:3,reasons:['Impresión en curso.']});
  });
  function applyResult(result){
    if(result.ok)return;
    // Una respuesta a otra solicitud no cancela el bloqueo que ya aceptamos.
    if(nonce&&window.RPTUpdateGuard.locked&&(result.code==='IN_PROGRESS'||result.message==='Otra actualización está en curso.'))return;
    finishAttempt(result.message,{error:result.code==='INCOMPLETE'||result.code==='ACTIVATION_FAILED'});
  }
  async function applyUpdate(){if(applying||window.RPTUpdateGuard?.locked)return;applying=true;try{const pending=reasons();if(pending.length){update({phase:'available',until:null});info(pending.join(' '));showNotice(pending.join(' '));return;}const latest=await navigator.serviceWorker.getRegistration(appRoot.href);if(latest)registration=latest;if(switchTarget&&!registration?.waiting){const target=switchTarget;if(lock({version:target})){if(notice)notice.hidden=true;if(!window.RPTUpdateGuard.locked||reasons().length){finishAttempt('La versión está lista. Guarda los cambios y vuelve a intentar.');return;}sessionStorage.setItem('rptExpectedRelease',target);location.reload();}return;}const worker=registration?.waiting;if(!worker){update({phase:'current',until:null});info('No hay una actualización pendiente.');return;}const candidate=(await rpc(worker,'RPT_RELEASE_STATUS')).candidate;
    if(!candidate?.verified||compareVersions(candidate.version,RELEASE_VERSION)<=0){info('No hay una versión más reciente verificada para aplicar.');return;}
    if(publishedRelease&&(publishedRelease.version!==candidate.version||publishedRelease.digest!==candidate.digest)){info('La descarga no corresponde a la publicación comprobada. Se conserva la versión activa.',true);return;}
    if(!offer||offer.digest!==candidate.digest){await offerUpdate();return;}
    applyResult(await rpc(worker,'RPT_RELEASE_APPLY',{confirmed:offer.digest}));}catch(error){finishAttempt(error.message,{error:true,revoke:true});}finally{applying=false;}}
  async function rollback(){if(applying||window.RPTUpdateGuard?.locked)return;if(!window.RPTAdminAccess?.hasAccess()){info('Se requiere validación administrativa.',true);return;}if(window.RPTNavigation?.mobile()){info('La recuperación de versiones corresponde al área privada.',true);return;}applying=true;try{const pending=reasons();if(pending.length){info(pending.join(' '),true);return;}applyResult(await rpc(navigator.serviceWorker.controller,'RPT_RELEASE_ROLLBACK'));}catch(error){finishAttempt(error.message,{error:true,revoke:true});}finally{applying=false;}}
  window.addEventListener('rpt:update-lock-expired',()=>finishAttempt('No se pudo confirmar el cambio de versión. La versión guardada sigue disponible. Vuelve a comprobar la actualización.',{error:true,revoke:true}));
  let reloading=false;
  function reloadSafe(){if(!switchTarget||reloading)return;if(reasons().length){unlock();showNotice('La nueva versión está lista. Guarda los cambios antes de recargar.');return;}sessionStorage.setItem('rptExpectedRelease',switchTarget);reloading=true;location.reload();}
  navigator.serviceWorker?.addEventListener('message',event=>{
    const value=event.data||{};
    if(value.type==='RPT_RELEASE_DETECTED'){
      if(notice)notice.hidden=true;offer=null;
      update({downloadedVersion:''});detailsState(value.details);
    }
    if(value.type==='RPT_RELEASE_FAILURE')reportFailure(value.failure);
    if(value.type==='RPT_RELEASE_PROGRESS'){update({phase:value.phase,done:value.done,total:value.total,downloaded:value.downloaded,verified:value.verified,lastResource:value.resource,newVersion:value.version,history:[...(state.history||[]),{phase:value.phase,at:value.at,downloaded:value.downloaded,verified:value.verified,resource:value.resource}].slice(-80),...(value.phase==='downloading'?{failure:null,message:'',startedAt:value.at,finishedAt:null,until:null}:{})});const task=byId('updateLockTask');if(task&&value.phase==='activating')task.textContent='Activando la versión y actualizando páginas…';}

    if(value.type==='RPT_RELEASE_PREPARE'){const pending=reasons();const safe=(!nonce||nonce===value.nonce)&&pending.length===0&&lock({until:value.until,version:value.version});if(safe){if(notice)notice.hidden=true;nonce=value.nonce;preparingWorker=event.source;const startedAt=state.newVersion===value.version&&state.startedAt?state.startedAt:value.startedAt||Date.now();sessionStorage.setItem('rptUpdateOperation',JSON.stringify({startedAt,target:value.version,until:value.until}));update({phase:'preparing',startedAt,finishedAt:null,until:value.until,newVersion:value.version});}event.source?.postMessage({type:'RPT_RELEASE_VOTE',nonce:value.nonce,safe,protocol:3,reasons:pending});}
    if(value.type==='RPT_RELEASE_CANCEL'&&(!nonce||nonce===value.nonce)){
      const wasLocked=Boolean(nonce);finishAttempt(applying?value.message:'');
      if(wasLocked&&!applying&&offer)announceRelease(offer);
    }
    if(value.type==='RPT_RELEASE_SWITCH'&&nonce===value.nonce){switchTarget=value.version;update({phase:'activating'});if(value.kind!=='rollback'&&event.source===navigator.serviceWorker.controller)reloadSafe();}
    if(value.type==='RPT_RELEASE_ACTIVATED'&&switchTarget&&window.RPTUpdateGuard.locked)reloadSafe();
    if(value.type==='RPT_RELEASE_RELOAD'&&nonce===value.nonce)reloadSafe();
  });
  navigator.serviceWorker?.addEventListener('controllerchange',()=>{if(switchTarget)reloadSafe();else confirmVersion();});
  async function confirmVersion(known){try{const state=known||await getStatus();if(state.active?.verified&&state.active.version===RELEASE_VERSION){navigator.serviceWorker.controller?.postMessage({type:'RPT_RELEASE_CONFIRM',version:RELEASE_VERSION});const expected=sessionStorage.getItem('rptExpectedRelease');sessionStorage.removeItem('rptExpectedRelease');let operation;try{operation=JSON.parse(sessionStorage.getItem('rptUpdateOperation'));}catch(_){}if(operation&&operation.target===RELEASE_VERSION){const last={...operation,finishedAt:Date.now(),durationMs:Date.now()-operation.startedAt,version:RELEASE_VERSION};localStorage.setItem('rptLastUpdateV42',JSON.stringify(last));sessionStorage.removeItem('rptUpdateOperation');update({phase:'completed',last,startedAt:last.startedAt,finishedAt:last.finishedAt,until:null});}else if(!registration?.waiting&&!registration?.installing&&!state.failure)update({phase:'current'});if(!state.failure)info(`Versión ${displayRelease(RELEASE_VERSION)} activa. Recursos verificados.${expected&&expected!==RELEASE_VERSION?' Se conservó la versión estable.':''}`);window.dispatchEvent(new CustomEvent('rptReleaseConfirmed',{detail:{version:RELEASE_VERSION}}));}else if(state.active?.version&&state.active.version!==RELEASE_VERSION){switchTarget=state.active.version;showNotice('Hay una versión completa disponible. Guarda el trabajo y aplica la actualización.');}}catch(error){info(error.message);}}
  async function labelFromCandidate(candidate){
    if(!candidate.cache)return;
    const resource=candidate.assets?.find(asset=>asset.path==='release-history.json');
    if(!resource)return;
    try{
      const response=await caches.match(new URL(resource.path,appRoot).href,{cacheName:candidate.cache});
      if(!response)return;
      const bytes=await response.arrayBuffer();
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
      if(hash!==resource.sha256)return;
      const entry=JSON.parse(new TextDecoder().decode(bytes)).releases?.[0];
      if(entry?.version===candidate.version&&/^\d+\.\d+(?:\.\d+)?$/.test(entry.displayVersion)){
        rememberLabel(entry.version,entry.displayVersion);
        const summary=typeof entry.title==='string'?entry.title.slice(0,180):'';
        return {summary,critical:entry.security==='critical'};
      }
    }catch{/* El identificador interno se conserva para el actualizador. */}
  }
  async function offerUpdate(){
    if(!registration?.waiting||window.RPTUpdateGuard?.locked)return;
    if(offerTask)return offerTask;
    const worker=registration.waiting;
    offerTask=(async()=>{try{const value=await rpc(worker,'RPT_RELEASE_STATUS');
      if(registration?.waiting!==worker||!value.candidate?.verified||applying&&offer?.digest===value.candidate.digest)return;
      if(compareVersions(value.candidate.version,RELEASE_VERSION)<=0)return;
      if(publishedRelease&&(publishedRelease.version!==value.candidate.version||publishedRelease.digest!==value.candidate.digest)){
        if(compareVersions(value.candidate.version,publishedRelease.version)>0){if(!checking)void checkUpdate(true);return;}
        if(notice)notice.hidden=true;
        info('La publicación cambió durante la descarga. Se conserva la versión activa; vuelve a comprobar.',true);return;}
      const notes=await labelFromCandidate(value.candidate);
      if(registration?.waiting!==worker)return;
      detailsState(value.details);
      const {version,digest}=value.candidate;
      update({phase:'available',newVersion:version,downloadedVersion:version,finishedAt:Date.now(),failure:null});
      announceRelease({version,digest,...notes});
    }catch(error){info(error.message,true);}})().finally(()=>offerTask=null);return offerTask;
  }
  function watchWorker(worker){
    if(!worker||watchedWorkers.has(worker))return;watchedWorkers.add(worker);
    const changed=()=>{if(worker.state==='installed')offerUpdate();if(worker.state==='redundant'){
      if(state.failure)reportFailure(state.failure);else getStatus().then(value=>{if(value.failure)reportFailure(value.failure);else if(!registration?.active)info('No se pudo instalar la actualización. Comprueba la conexión.',true);}).catch(()=>info('No se pudo instalar la actualización. Se conserva la versión activa. Reintenta la comprobación.',true));
    }};
    worker.addEventListener('statechange',changed);changed();
  }
  function watchRegistration(value){
    if(!value)return;registration=value;
    if(!watchedRegistrations.has(value)){watchedRegistrations.add(value);value.addEventListener('updatefound',()=>{
      update({phase:'downloading',done:0,total:null});watchWorker(value.installing);
    });}
    // updatefound puede haber ocurrido antes de resolver register().
    watchWorker(value.installing);if(value.waiting)offerUpdate();
  }
  function startPolling(delay=CHECK_INTERVAL){
    clearTimeout(pollTimer);
    pollTimer=setTimeout(()=>{
      if(document.hidden||!navigator.onLine||checking||applying||window.RPTUpdateGuard?.locked){startPolling();return;}
      // En cada vencimiento visible se revalida la publicación. El tiempo de
      // respuesta anterior no debe convertir dos consultas de 30 s en una de 60.
      checkUpdate(false,true);
    },delay);
  }
  async function checkUpdate(force=false,wake=false){
    if(checking)return checking;
    if(applying||window.RPTUpdateGuard?.locked)return;
    if(!force&&(document.hidden||!navigator.onLine))return;
    // Reutiliza únicamente una comprobación correcta de esta misma versión y pestaña.
    // Comprobar manualmente, una descarga pendiente o un fallo siempre consultan la red.
    if(!force&&!wake&&registration&&!registration.waiting&&!registration.installing&&!state.failure){
      try{
        const check=JSON.parse(sessionStorage.getItem('rptSameReleaseCheck'));
        const elapsed=Date.now()-check?.at;
        if(check?.version===RELEASE_VERSION&&elapsed>=0&&elapsed<CHECK_INTERVAL){
          startPolling(CHECK_INTERVAL-elapsed);
          if(state.phase==='checking')update({phase:'current',checkedAt:check.at,publishedVersion:RELEASE_VERSION});
          return;
        }
      }catch{}
    }
    startPolling();
    checking=(async()=>{
      if(!registration)await window.__RPT_PWA_REGISTRATION__;
      if(!registration)return;
      try{
        if(!registration.installing&&!registration.waiting&&(force||state.phase!=='current'))update({phase:'checking',failure:null});
        const published=await readPublishedRelease(appRoot);publishedRelease=published;
        const checkedAt=Date.now();localStorage.setItem('rptUpdateCheckedV42',JSON.stringify(checkedAt));
        update({checkedAt,publishedVersion:published.version});
        const order=compareVersions(published.version,RELEASE_VERSION);
        if(offer&&offer.digest!==published.digest){
          offer=null;if(notice)notice.hidden=true;
          update({downloadedVersion:'',newVersion:''});
        }
        if(order<=0){
          const value=await getStatus();
          if(order===0&&value.active?.version===RELEASE_VERSION&&value.active.digest!==published.digest){info('Los archivos publicados cambiaron sin cambiar el número de versión. Se conserva la versión activa; publica una versión nueva completa.',true);return;}
          if(!registration.installing)await confirmVersion(value);
          if(order===0&&value.active?.verified&&value.active.digest===published.digest)try{
            sessionStorage.setItem('rptSameReleaseCheck',JSON.stringify({at:checkedAt,version:RELEASE_VERSION}));
          }catch{}
          return;
        }
        update({newVersion:published.version,failure:null});
        // El aviso se ofrece cuando la descarga ya está verificada.
        if(!force&&preferences.automatic===false&&!registration.waiting&&!registration.installing){
          update({phase:'detected'});info('Nueva versión disponible. Usa Comprobar actualización para descargarla.');return;
        }
        if(!registration.installing){
          const waiting=registration.waiting;
          const candidate=waiting?(await rpc(waiting,'RPT_RELEASE_STATUS')).candidate:null;
          if(candidate?.digest===published.digest){await offerUpdate();return;}
          await registration.update();
        }
        watchRegistration(registration);
      }catch(_){info('No se pudo comprobar la versión publicada. La versión guardada sigue disponible.',true);}
    })().finally(()=>checking=null);
    return checking;
  }
  window.__RPT_PWA_REGISTRATION__=(async()=>{if(!('serviceWorker'in navigator)||!window.isSecureContext){info('La instalación y las actualizaciones requieren HTTPS o localhost.');return null;}try{registration=await navigator.serviceWorker.register(new URL('sw.js',appRoot),{scope:appRoot.href,updateViaCache:'none'});watchRegistration(registration);window.dispatchEvent(new CustomEvent('rptPwaReady',{detail:{registration}}));await confirmVersion();return registration;}catch(error){registration=await navigator.serviceWorker.getRegistration(appRoot.href).catch(()=>null);if(registration?.active){watchRegistration(registration);await confirmVersion();info(navigator.onLine?'Se conserva la versión verificada. Reintenta la comprobación.':'Sin conexión. La versión guardada sigue disponible.');return registration;}window.dispatchEvent(new CustomEvent('rptPwaError',{detail:{message:'No se pudo preparar la instalación. Comprueba HTTPS y la conexión.'}}));info('No se pudo preparar la instalación. La consulta del sistema sigue disponible.',true);return null;}})();
  window.__RPT_PWA_REGISTRATION__.then(()=>checkUpdate());
  window.RPTUpdates=Object.freeze({check:()=>checkUpdate(true),apply:applyUpdate,rollback,status:getStatus,version:RELEASE_VERSION,get state(){return state;},get automatic(){return preferences.automatic!==false;},setAutomatic(value){if(!window.RPTAdminAccess?.hasAccess())throw new Error('Se requiere validación administrativa.');const raw=JSON.stringify({automatic:Boolean(value)});localStorage.setItem('rptUpdatePreferencesV1',raw);if(localStorage.getItem('rptUpdatePreferencesV1')!==raw)throw Error('No se pudo confirmar la preferencia.');preferences=JSON.parse(raw);update({});}});
  document.addEventListener('click',async event=>{if(event.target.closest('#checkSystemUpdate'))checkUpdate(true);if(event.target.closest('#restoreSystemVersion'))rollback();const button=event.target.closest('[data-install-app]');if(button&&deferredPrompt&&!isInstalledContext()){const prompt=deferredPrompt;deferredPrompt=null;installationState();try{await prompt.prompt();await prompt.userChoice;}catch(_){}installationState();}});
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredPrompt=event;installationState();});window.addEventListener('appinstalled',()=>{justInstalled=true;deferredPrompt=null;installationState();});
  window.matchMedia('(display-mode: standalone)').addEventListener?.('change',installationState);
  function network(){update({online:navigator.onLine});document.documentElement.classList.toggle('is-offline',!navigator.onLine);window.dispatchEvent(new CustomEvent('rptNetworkChanged',{detail:{online:navigator.onLine}}));}
  function wakeCheck(){
    if(document.hidden||!navigator.onLine||Date.now()-lastWake<500)return;
    lastWake=Date.now();checkUpdate(false,true);
  }
  window.addEventListener('online',()=>{network();lastWake=0;wakeCheck();});window.addEventListener('offline',network);window.addEventListener('focus',()=>{installationState();wakeCheck();},{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden){installationState();wakeCheck();}});startPolling();window.addEventListener('pagehide',()=>{clearTimeout(pollTimer);unlock();});window.addEventListener('pageshow',event=>{if(event.persisted){startPolling();navigator.serviceWorker?.getRegistration(appRoot.href).then(value=>{watchRegistration(value);checkUpdate(true);}).catch(()=>checkUpdate(true));}});network();installationState();
}
