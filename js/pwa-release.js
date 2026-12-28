import {readPublishedRelease,compareVersions} from './release-probe.js';
import {isInstalledContext,isAppleMobile} from './pwa-context.js';
import {RELEASE_VERSION,displayRelease,rememberLabel} from './release-info.js';
import {reasons,lock,unlock,allClear,quietReasons} from './update-safety.js';
import {prepareUpdateStyles} from './update-interface.js';
const appRoot=new URL('../',import.meta.url);
if(!window.__RPT_PWA_STARTED__){
  window.__RPT_PWA_STARTED__=true;
  let registration,deferredPrompt,justInstalled=false,checking,notice,switchTarget,nonce,preparingWorker,applying=false,pollTimer,offerTask,publishedRelease,attemptedDigest,lastWake=0;
  const watchedRegistrations=new WeakSet(),watchedWorkers=new WeakSet(),CHECK_INTERVAL=30000;
  const byId=id=>document.getElementById(id),read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback;}catch(_){return fallback;}};
  let preferences=read('rptUpdatePreferencesV1',{automatic:true}),state={phase:'checking',version:RELEASE_VERSION,newVersion:'',checkedAt:read('rptUpdateCheckedV42',null),online:navigator.onLine,last:read('rptLastUpdateV42',null)};
  function update(changes){state={...state,...changes};window.__RPT_UPDATE_STATE__=state;window.dispatchEvent(new CustomEvent('rptUpdateState',{detail:state}));}

  function info(text,error=false){update({message:text,...(error?{phase:'error'}:{})});const node=byId('updateSystemMessage');if(node){node.textContent=text;node.classList.toggle('error',error);}window.dispatchEvent(new CustomEvent('rptUpdateMessage',{detail:{text,error}}));}
  let retryVisible=false,lastError='';
  function retryNotice(message,key){
    if(window.RPTUpdateGuard?.locked||!navigator.onLine||switchTarget)return;
    if(lastError===key)return;
    try{if(sessionStorage.getItem('rptUpdateErrorClosed')===key)return}catch{}
    lastError=key;retryVisible=true;
    showNotice(message,key==='network');
  }
  function clearRetry(){
    if(retryVisible&&notice)notice.hidden=true;
    retryVisible=false;lastError='';
    try{sessionStorage.removeItem('rptUpdateErrorClosed')}catch{}
  }
  function reportFailure(failure){
    if(!failure)return;
    if(window.RPTUpdateGuard?.locked)finishAttempt('La actualización no pudo verificarse. Se conserva la versión activa.',{error:true,revoke:true});
    const causes={HTTP:`el servidor respondió HTTP ${Number(failure.status)||'inválido'}`,REDIRECT:'el servidor redirigió la descarga',HTML_RESPONSE:'el servidor devolvió una página HTML en lugar del archivo',INTEGRITY:'el contenido no coincide con la versión publicada',TIMEOUT:'se agotó el tiempo de descarga',NETWORK:'se interrumpió la conexión',PREPARATION:'no se pudo guardar la versión completa'};
    const resource=typeof failure.resource==='string'&&/^[a-zA-Z0-9_./-]+$/.test(failure.resource)?` Archivo: ${failure.resource}.`:'';
    const stage={download:'descarga',verification:'verificación de integridad',preparation:'preparación'}[failure.stage]||'instalación';
    const message=`Falló la ${stage}.${resource} Causa: ${causes[failure.code]||'no se pudo completar la comprobación'}. Se conserva la versión activa. Puedes reintentar cuando tengas conexión.`;
    update({phase:'error',message,failure,done:0,downloadedVersion:'',pendingVersion:'',until:null,finishedAt:failure.at});
    info(message,true);
    const key=[failure.version,failure.code,failure.resource].join('/');
    if(key!==lastError)console.error('[rpt-update]',failure);
    retryNotice(state.message,key);
  }
  function detailsState(details){if(!details)return;const changed=state.detectedAt!==details.detectedAt,activated=[...(details.history||[])].reverse().find(e=>e.phase==='activated')?.at;update({startedAt:changed?details.detectedAt:state.startedAt||details.detectedAt,finishedAt:details.phase==='activated'?Math.max(activated||0,state.last?.version===details.changes?.toVersion?state.last.finishedAt||0:0)||null:changed?null:state.finishedAt,newVersion:details.changes?.toVersion||state.newVersion,changes:details.changes,detectedAt:details.detectedAt,downloaded:details.downloaded,verified:details.verified,total:details.total,history:details.history||[]});}
  function installationState(){const value={installed:isInstalledContext(),justInstalled,canPrompt:Boolean(deferredPrompt&&!isInstalledContext()&&!isAppleMobile())};const before=JSON.stringify(window.__RPT_PWA_STATE__);window.__RPT_PWA_STATE__=value;document.querySelectorAll('[data-install-app]').forEach(button=>button.hidden=!value.canPrompt);if(before!==JSON.stringify(value))window.dispatchEvent(new CustomEvent('rptPwaStateChanged',{detail:value}));}
  function rpc(worker,type,extra={}){return new Promise((resolve,reject)=>{if(!worker)return reject(new Error('No hay un gestor activo. Abre la aplicación con HTTPS y conexión.'));const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(new Error('No se pudo comprobar esta versión. Guarda tu trabajo, cierra las pestañas del sistema y vuelve a abrirlo.'));},type==='RPT_RELEASE_STATUS'?3500:45000);channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};worker.postMessage({type,...extra},[channel.port2]);});}
  let offer,autoTimer,automaticLock=false;
  const automatic=()=>preferences.automatic!==false;
  function scheduleInstall(delay=1500){
    clearTimeout(autoTimer);
    if(!automatic()||(!offer&&!switchTarget)||!navigator.onLine||document.hidden||reloading)return;
    autoTimer=setTimeout(async()=>{
      if(!automatic()||document.hidden||!navigator.onLine||reloading||window.RPTUpdateGuard?.locked)return;
      if(!offer&&!switchTarget)return;
      if(checking||applying||!await allClear()){scheduleInstall(4000);return}
      try{await applyUpdate(true)}
      finally{
        if(!reloading&&!window.RPTUpdateGuard?.locked)scheduleInstall(15000);
      }
    },delay);
  }
  window.addEventListener('storage',event=>{
    if(event.key!=='rptUpdatePreferencesV1')return;
    preferences=read(event.key,{automatic:true});update({});
    if(offer)announceRelease(offer);else scheduleInstall();
  });
  function remind(later){
    if(offer&&!retryVisible)try{
      if(later)sessionStorage.setItem('rptUpdateDismissed',offer.digest);
      else sessionStorage.removeItem('rptUpdateDismissed');
    }catch{}
    notice.classList.toggle('compact',later);
    byId('pwaReminder').hidden=!later;
    byId('pwaNoticeBody').hidden=later;
  }
  function showNotice(text,compact=false){
    if(window.RPTUpdateGuard?.locked)return;
    if(automatic()&&!retryVisible){
      if(notice)notice.hidden=true;
      if(text)info(text);
      scheduleInstall(12000);return;
    }
    if(automatic()&&retryVisible)compact=true;
    prepareUpdateStyles();
    if(!notice){
      notice=document.createElement('aside');
      notice.id='pwaUpdateNotice';
      notice.setAttribute('aria-label','Actualización del sistema');
      notice.innerHTML='<button type="button" id="pwaReminder" hidden></button>'+
        '<div id="pwaNoticeBody"><div role="status"><strong id="pwaUpdateTitle"></strong>'+
        '<span id="pwaUpdateCurrent"></span><span id="pwaUpdateSummary"></span><span id="pwaUpdateDescription"></span></div>'+
        '<button id="pwaApplyUpdate" type="button">Actualizar ahora</button>'+
        '<button id="pwaLater" type="button">Continuar trabajando</button></div>';
      document.body.append(notice);
      byId('pwaApplyUpdate').onclick=async()=>{
        if(!retryVisible){await applyUpdate();return}
        clearRetry();await checkUpdate(true);
      };
      byId('pwaLater').onclick=()=>{
        if(retryVisible){
          try{sessionStorage.setItem('rptUpdateErrorClosed',lastError)}catch{}
          notice.hidden=true;return;
        }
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
    byId('pwaReminder').textContent=retryVisible?'Revisar actualización':priority+' '+(label||'')+' pendiente';
    byId('pwaUpdateCurrent').textContent='Versión actual · '+displayRelease(RELEASE_VERSION);
    byId('pwaUpdateTitle').textContent=retryVisible?'Actualización pendiente de verificación':label?priority+' '+label+' lista':priority;
    byId('pwaUpdateSummary').textContent=retryVisible?'':offer?.summary||'';
    byId('pwaUpdateDescription').textContent=text;
    byId('pwaApplyUpdate').textContent=retryVisible?'Reintentar':'Actualizar ahora';
    byId('pwaApplyUpdate').hidden=!retryVisible&&!registration?.waiting&&!switchTarget;
    byId('pwaLater').textContent=retryVisible?'Cerrar':offer||switchTarget?'Continuar trabajando':'Cerrar';
    notice.dataset.priority=offer?.critical?'security':'normal';
    notice.hidden=false;
    remind(compact);
  }
  function announceRelease(next){
    if(retryVisible||lastError)clearRetry();
    if(!automatic()&&offer?.digest===next.digest&&notice&&!notice.hidden)return;
    offer=next;
    if(automatic()){
      if(notice)notice.hidden=true;
      info('Descarga verificada. Se aplicará automáticamente cuando todas las ventanas estén libres.');
      scheduleInstall();return;
    }
    let later=false;
    try{later=sessionStorage.getItem('rptUpdateDismissed')===next.digest;}catch{}
    const editing=document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
    showNotice('La descarga está verificada. Al actualizar se abrirán de nuevo las ventanas de esta aplicación.',later||Boolean(editing));
  }
  async function getStatus(){const worker=navigator.serviceWorker?.controller||registration?.active;const state=await rpc(worker,'RPT_RELEASE_STATUS');detailsState(state.details);if(state.failure)reportFailure(state.failure);if(byId('activeRelease'))byId('activeRelease').textContent=displayRelease(state.active?.version)||'Pendiente';if(byId('previousRelease'))byId('previousRelease').textContent=displayRelease(state.previous?.version)||'Aún no disponible';if(byId('restoreSystemVersion'))byId('restoreSystemVersion').disabled=!state.previous;return state;}
  function finishAttempt(message,{error=false,revoke=false}={}){
    if(revoke&&nonce)preparingWorker?.postMessage({type:'RPT_RELEASE_VOTE',nonce,safe:false,protocol:3,reasons:[message]});
    unlock();automaticLock=false;nonce=null;preparingWorker=null;switchTarget=null;sessionStorage.removeItem('rptUpdateOperation');
    update({phase:error?'error':'available',startedAt:null,finishedAt:Date.now(),until:null});
    if(message){info(message,error);if(!automatic())showNotice(message);}
    if(automatic())scheduleInstall(error?30000:12000);
  }
  window.addEventListener('beforeprint',()=>{
    if(nonce)preparingWorker?.postMessage({type:'RPT_RELEASE_VOTE',nonce,safe:false,protocol:3,reasons:['Impresión en curso.']});
  });
  window.addEventListener('rpt:busy-while-preparing',()=>{
    if(nonce)preparingWorker?.postMessage({type:'RPT_RELEASE_VOTE',nonce,safe:false,protocol:4,reasons:['Operación iniciada.']});
  });
  function applyResult(result){
    if(result.ok)return;
    if(result.code==='INCOMPLETE'&&retryVisible)return;
    // Una respuesta a otra solicitud no cancela el bloqueo que ya aceptamos.
    if(nonce&&window.RPTUpdateGuard.locked&&(result.code==='IN_PROGRESS'||result.message==='Otra actualización está en curso.'))return;
    finishAttempt(result.message,{error:result.code==='INCOMPLETE'||result.code==='ACTIVATION_FAILED'});
  }
  async function applyUpdate(unattended=false){if(applying||window.RPTUpdateGuard?.locked)return;applying=true;try{const pending=reasons();if(pending.length){update({phase:'available',until:null});info(pending.join(' '));showNotice(pending.join(' '));return;}const latest=await navigator.serviceWorker.getRegistration(appRoot.href);if(latest)registration=latest;if(unattended&&(!automatic()||document.hidden||!await allClear()))return;
    if(switchTarget&&!registration?.waiting){
    const active=(await rpc(navigator.serviceWorker.controller,'RPT_RELEASE_STATUS')).active;
    if(!active?.verified||active.version!==switchTarget||unattended&&(!automatic()||!await allClear()))return;
    const target=switchTarget;if(lock({version:target})){if(notice)notice.hidden=true;if(!window.RPTUpdateGuard.locked||reasons().length){finishAttempt('La versión está lista. Guarda los cambios y vuelve a intentar.');return;}sessionStorage.setItem('rptExpectedRelease',target);location.reload();}return;}const worker=registration?.waiting;if(!worker){update({phase:'current',until:null});info('No hay una actualización pendiente.');return;}let candidate=(await rpc(worker,'RPT_RELEASE_STATUS')).candidate;
    // Una expulsión del marcador no invalida la versión activa. Revalidar la
    // descarga contra el mismo identificador que se ofreció al usuario.
    if(!candidate?.verified&&offer?.digest&&(!publishedRelease||publishedRelease.digest===offer.digest)){
      const reply=await rpc(worker,'RPT_RELEASE_REPAIR',{digest:offer.digest});
      if(!reply.ok||registration.waiting!==worker){
        if(!retryVisible)retryDownload();
        return;
      }
      candidate=(await rpc(worker,'RPT_RELEASE_STATUS')).candidate;
      if(reasons().length){finishAttempt(reasons().join(' '));return;}
    }
    if(!candidate?.verified){retryDownload();return;}
    if(compareVersions(candidate.version,RELEASE_VERSION)<=0){info('No hay una versión más reciente verificada para aplicar.');return;}
    if(publishedRelease&&(publishedRelease.version!==candidate.version||publishedRelease.digest!==candidate.digest)){info('La descarga no corresponde a la publicación comprobada. Se conserva la versión activa.',true);return;}
    if(!offer||offer.digest!==candidate.digest){applying=false;await offerUpdate();return;}
    if(unattended){
      const latest=await readPublishedRelease(appRoot);
      if(latest.digest!==candidate.digest||latest.version!==candidate.version||!automatic()||document.hidden||
        registration.waiting!==worker||!await allClear()||offer?.digest!==candidate.digest)return;
    }
    const button=byId('pwaApplyUpdate');
    if(button){button.disabled=true;button.textContent='Verificando archivos…'}
    try{applyResult(await rpc(worker,'RPT_RELEASE_APPLY',{confirmed:offer.digest,automatic:unattended===true}));}
    finally{if(button){button.disabled=false;button.textContent=retryVisible?'Reintentar':'Actualizar ahora'}}}catch(error){finishAttempt(error.message,{error:true,revoke:true});}finally{applying=false;}}
  async function rollback(){if(applying||window.RPTUpdateGuard?.locked)return;if(!window.RPTAdminAccess?.hasAccess()){info('Se requiere validación administrativa.',true);return;}if(window.RPTNavigation?.mobile()){info('La recuperación de versiones corresponde al área privada.',true);return;}applying=true;try{const pending=reasons();if(pending.length){info(pending.join(' '),true);return;}applyResult(await rpc(navigator.serviceWorker.controller,'RPT_RELEASE_ROLLBACK'));}catch(error){finishAttempt(error.message,{error:true,revoke:true});}finally{applying=false;}}
  window.addEventListener('rpt:update-lock-expired',()=>finishAttempt('No se pudo confirmar el cambio de versión. La versión guardada sigue disponible. Vuelve a comprobar la actualización.',{error:true,revoke:true}));
  let reloading=false;
  function reloadSafe(){if(!switchTarget||reloading)return;if((automaticLock?quietReasons():reasons()).length){unlock();nonce=null;preparingWorker=null;automaticLock=false;showNotice('La nueva versión está lista. Guarda los cambios antes de recargar.');return;}sessionStorage.setItem('rptExpectedRelease',switchTarget);reloading=true;location.reload();}
  navigator.serviceWorker?.addEventListener('message',event=>{
    const value=event.data||{};
    if(value.type==='RPT_RELEASE_DETECTED'){
      if(retryVisible&&notice&&!notice.hidden)remind(true);
      else if(notice)notice.hidden=true;
      offer=null;
      update({downloadedVersion:'',pendingVersion:''});detailsState(value.details);
    }
    if(value.type==='RPT_RELEASE_FAILURE')reportFailure(value.failure);
    if(value.type==='RPT_RELEASE_PROGRESS'){update({phase:value.phase,done:value.done,total:value.total,downloaded:value.downloaded,verified:value.verified,lastResource:value.resource,newVersion:value.version,history:[...(state.history||[]),{phase:value.phase,at:value.at,downloaded:value.downloaded,verified:value.verified,resource:value.resource}].slice(-80),...(value.phase==='downloading'?{failure:null,message:'',startedAt:value.at,finishedAt:null,until:null}:{})});const task=byId('updateLockTask');if(task&&value.phase==='activating')task.textContent='Activando la versión y actualizando páginas…';}

    if(value.type==='RPT_RELEASE_INSPECT'||value.type==='RPT_RELEASE_RECHECK'){
      const final=value.type==='RPT_RELEASE_RECHECK';
      const ready=final?nonce===value.nonce&&preparingWorker===event.source&&window.RPTUpdateGuard.locked:!nonce&&!window.RPTUpdateGuard?.locked;
      void allClear().then(safe=>event.ports[0]?.postMessage({safe:ready&&safe&&automatic(),protocol:4})).catch(()=>{});
      return;
    }
    if(value.type==='RPT_RELEASE_PREPARE'){const pending=value.automatic?quietReasons():reasons();const safe=(!nonce||nonce===value.nonce)&&pending.length===0&&lock({until:value.until,version:value.version});if(safe){if(notice)notice.hidden=true;nonce=value.nonce;automaticLock=Boolean(value.automatic);preparingWorker=event.source;const startedAt=state.newVersion===value.version&&state.startedAt?state.startedAt:value.startedAt||Date.now();sessionStorage.setItem('rptUpdateOperation',JSON.stringify({startedAt,target:value.version,until:value.until}));update({phase:'preparing',startedAt,finishedAt:null,until:value.until,newVersion:value.version});}event.source?.postMessage({type:'RPT_RELEASE_VOTE',nonce:value.nonce,safe,protocol:4,reasons:pending});}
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
    if(!registration?.waiting||window.RPTUpdateGuard?.locked||applying)return;
    if(offerTask)return offerTask;
    const worker=registration.waiting;
    offerTask=(async()=>{try{const value=await rpc(worker,'RPT_RELEASE_STATUS');
      if(value.hold&&value.hold===value.candidate?.digest&&automatic()){info('Se mantiene la versión restaurada.');return;}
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
      update({phase:'available',newVersion:version,availableVersion:version,downloadedVersion:version,pendingVersion:version,finishedAt:state.downloadedVersion===version?state.finishedAt:Date.now(),failure:null});
      announceRelease({version,digest,...notes});
    }catch(error){info(error.message,true);}})().finally(()=>offerTask=null);return offerTask;
  }
  function retryDownload(){
    if(switchTarget||window.RPTUpdateGuard?.locked)return;
    const message='No se completó la verificación de la descarga. Puedes seguir trabajando. Se volverá a comprobar automáticamente.';
    info(message,true);
    retryNotice(message,'download-'+(publishedRelease?.digest||''));
  }
  function watchWorker(worker){
    if(!worker||watchedWorkers.has(worker))return;watchedWorkers.add(worker);
    const changed=()=>{if(worker.state==='installed')void offerUpdate();
    if(worker.state==='activated'&&retryVisible&&!switchTarget)clearRetry();
    if(worker.state==='redundant'){
      if(state.failure){reportFailure(state.failure);return}
      const target=publishedRelease;
      if(!target||compareVersions(target.version,RELEASE_VERSION)<=0||switchTarget||applying)return;
      getStatus().then(value=>{
        if(target!==publishedRelease||registration?.waiting||registration?.installing||value.failure||value.active?.digest===target.digest)return;
        retryDownload();
      }).catch(()=>{if(target===publishedRelease)retryDownload()});
    }};
    worker.addEventListener('statechange',changed);changed();
  }
  function watchRegistration(value){
    if(!value||value.scope!==appRoot.href)return;registration=value;
    if(!watchedRegistrations.has(value)){watchedRegistrations.add(value);value.addEventListener('updatefound',()=>{
      update({phase:'downloading',done:0,total:null});watchWorker(value.installing);
    });}
    // updatefound puede haber ocurrido antes de resolver register().
    watchWorker(value.installing);if(value.waiting)offerUpdate();
  }
  const workerOptions={scope:appRoot.href,updateViaCache:'none'};
  async function ensureRegistration(){
    let value=await navigator.serviceWorker.getRegistration(appRoot.href);
    // Conserva el mismo ámbito y el gestor de la edición instalada, incluso sin red.
    if(value?.scope!==appRoot.href||!(value.active||value.waiting||value.installing)){
      value=await navigator.serviceWorker.register(new URL('sw.js',appRoot),workerOptions);
    }
    if(!value)throw Error('El navegador no admite la instalación.');
    if(registration!==value){
      watchRegistration(value);
      window.dispatchEvent(new CustomEvent('rptPwaReady',{detail:{registration:value}}));
    }else watchRegistration(value);
    return value;
  }
  async function download(published){
    if(registration.installing)return;
    const worker=registration.waiting;
    if(worker){
      const result=await rpc(worker,'RPT_RELEASE_STATUS');
      if(result.candidate?.digest===published.digest||!result.candidate?.verified){
        if(!result.candidate?.verified||result.failure?.version===published.version){
          const reply=await rpc(worker,'RPT_RELEASE_REPAIR',{digest:published.digest});
          if(!reply.mismatch){if(reply.ok)await offerUpdate();else if(!retryVisible)retryDownload();return}
        }else{await offerUpdate();return}
      }
    }
    // Una URL por publicación impide que un sw.js anterior sea la respuesta a una versión nueva.
    const url=new URL('sw.js',appRoot);
    url.searchParams.set('__rpt_build',published.digest);
    // La fase vuelve a 'checking' al sondear. Conservar el intento anterior
    // permite salir de una respuesta de distribución desactualizada.
    if(registration.active?.scriptURL===url.href||attemptedDigest===published.digest)url.searchParams.set('__rpt_retry',Date.now());
    attemptedDigest=published.digest;
    const value=await navigator.serviceWorker.register(url,workerOptions);
    watchRegistration(value);
    if(!value.waiting&&!value.installing&&value.active?.state==='activated'){
      const status=await getStatus();
      if(status.active?.digest===published.digest)await confirmVersion(status);
      else if(!status.failure)retryDownload();
    }
  }
  function unavailable(){
    const message='No se pudo comprobar la publicación. Puedes seguir trabajando. Se volverá a intentar automáticamente.';
    info(message,true);if(!offer)retryNotice(message,'network');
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
    if(!force&&!wake&&registration?.active?.state==='activated'&&state.phase==='current'&&!registration.waiting&&!registration.installing&&!state.failure){
      try{
        const check=JSON.parse(sessionStorage.getItem('rptSameReleaseCheck'));
        const elapsed=Date.now()-check?.at;
        if(check?.version===RELEASE_VERSION&&elapsed>=0&&elapsed<CHECK_INTERVAL){
          startPolling(CHECK_INTERVAL-elapsed);
          update({checkedAt:check.at,publishedVersion:RELEASE_VERSION});
          return;
        }
      }catch{}
    }
    startPolling();
    checking=(async()=>{
      if(!navigator.serviceWorker||!window.isSecureContext)return;
      try{
        if(!registration||registration.active?.state==='redundant'||!(registration.active||registration.installing||registration.waiting)){
          const ready=await ensureRegistration();
          window.__RPT_PWA_REGISTRATION__=Promise.resolve(ready);
        }
        if(!registration.installing&&!registration.waiting&&(force||state.phase!=='current'))update({phase:'checking',failure:null});
        const published=await readPublishedRelease(appRoot);publishedRelease=published;
        const checkedAt=Date.now();try{localStorage.setItem('rptUpdateCheckedV42',JSON.stringify(checkedAt))}catch{}
        update({checkedAt,publishedVersion:published.version,availableVersion:compareVersions(published.version,RELEASE_VERSION)>0?published.version:''});
        const order=compareVersions(published.version,RELEASE_VERSION);
        if(offer&&offer.digest!==published.digest){
          offer=null;if(notice)notice.hidden=true;
          update({downloadedVersion:'',newVersion:'',pendingVersion:''});
        }
        if(order<=0){
          if(!registration.active&&!navigator.serviceWorker.controller)return;
          let value=await getStatus();
          const active=registration.active;
          // La comprobación manual también revisa los archivos de la edición
          // en uso. El sondeo ordinario solo repara si falta la marca.
          if(order===0&&active?.state==='activated'&&!registration.waiting&&!registration.installing&&
             (!value.active||value.active.digest===published.digest&&(force||value.failure?.version===RELEASE_VERSION))){
            const result=await rpc(active,'RPT_RELEASE_REPAIR',{digest:published.digest});
            if(!result.ok){if(!retryVisible)retryDownload();return}
            value=await getStatus();
          }
          if(!value.failure&&value.active?.verified){
            clearRetry();
            if(state.failure)update({failure:null});
          }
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
        const current=await navigator.serviceWorker.getRegistration(appRoot.href);
        if(current!==registration)window.__RPT_PWA_REGISTRATION__=Promise.resolve(await ensureRegistration());
        if(!applying&&!window.RPTUpdateGuard?.locked)await download(published);
      }catch(_){unavailable()}
    })().finally(()=>checking=null);
    return checking;
  }
  window.__RPT_PWA_REGISTRATION__=(async()=>{
    if(!navigator.serviceWorker||!window.isSecureContext){
      info('La instalación y las actualizaciones requieren HTTPS o localhost.');return null;
    }
    try{
      const value=await ensureRegistration();
      if(value.active)await confirmVersion();
      return value;
    }catch{
      window.dispatchEvent(new CustomEvent('rptPwaError',{detail:{message:'No se pudo preparar la instalación. Comprueba HTTPS y la conexión.'}}));
      unavailable();return null;
    }
  })();
  window.__RPT_PWA_REGISTRATION__.then(value=>{if(value)checkUpdate()});
  window.RPTUpdates=Object.freeze({check:()=>checkUpdate(true),apply:applyUpdate,rollback,status:getStatus,version:RELEASE_VERSION,get state(){return state;},get automatic(){return preferences.automatic!==false;},setAutomatic(value){if(!window.RPTAdminAccess?.hasAccess())throw new Error('Se requiere validación administrativa.');const raw=JSON.stringify({automatic:Boolean(value)});localStorage.setItem('rptUpdatePreferencesV1',raw);if(localStorage.getItem('rptUpdatePreferencesV1')!==raw)throw Error('No se pudo confirmar la preferencia.');preferences=JSON.parse(raw);update({});if(offer)announceRelease(offer);else scheduleInstall();}});
  document.addEventListener('click',async event=>{if(event.target.closest('#checkSystemUpdate'))checkUpdate(true);if(event.target.closest('#restoreSystemVersion'))rollback();const button=event.target.closest('[data-install-app]');if(button&&deferredPrompt&&!isInstalledContext()){const prompt=deferredPrompt;deferredPrompt=null;installationState();try{await prompt.prompt();await prompt.userChoice;}catch(_){}installationState();}});
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredPrompt=event;installationState();});window.addEventListener('appinstalled',()=>{justInstalled=true;deferredPrompt=null;installationState();});
  window.matchMedia('(display-mode: standalone)').addEventListener?.('change',installationState);
  function network(){update({online:navigator.onLine});document.documentElement.classList.toggle('is-offline',!navigator.onLine);window.dispatchEvent(new CustomEvent('rptNetworkChanged',{detail:{online:navigator.onLine}}));}
  function wakeCheck(){
    if(document.hidden||!navigator.onLine||Date.now()-lastWake<500)return;
    if(automatic()&&(offer||switchTarget))scheduleInstall();
    lastWake=Date.now();checkUpdate(false,true);
  }
  window.addEventListener('online',()=>{network();lastWake=0;wakeCheck();});window.addEventListener('offline',network);window.addEventListener('focus',()=>{installationState();wakeCheck();},{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden){installationState();wakeCheck();}});startPolling();window.addEventListener('pagehide',()=>{clearTimeout(pollTimer);clearTimeout(autoTimer);unlock();});window.addEventListener('pageshow',event=>{if(event.persisted){startPolling();navigator.serviceWorker?.getRegistration(appRoot.href).then(value=>{watchRegistration(value);checkUpdate(true);}).catch(()=>checkUpdate(true));}});network();installationState();
}
