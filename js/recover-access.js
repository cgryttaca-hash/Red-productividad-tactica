const TARGET='6.0.2';
const button=document.getElementById('recoverAccess'),status=document.getElementById('status'),progress=document.getElementById('progress'),openSystem=document.getElementById('openSystem');
let running=false,expectedDigest='',expectedResources=0;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function message(text,error=false){status.textContent=text;status.classList.toggle('error',error);}
function rpc(worker,type,timeout=45000){return new Promise((resolve,reject)=>{if(!worker){reject(Error('Todavía no está preparado el gestor de la recuperación.'));return;}const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('La comprobación tardó demasiado. Conserva esta ventana y vuelve a intentar.'));},timeout);channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};worker.postMessage({type},[channel.port2]);});}
function sameWorker(source){try{const url=new URL(source?.scriptURL);return url.origin===location.origin&&url.pathname===new URL('./sw.js',location.href).pathname;}catch(_){return false;}}
navigator.serviceWorker?.addEventListener('message',event=>{
 if(!sameWorker(event.source))return;const value=event.data||{};
 if(value.type==='RPT_RELEASE_PREPARE'){
  const safe=running&&value.kind==='activate'&&value.version===TARGET;
  event.source.postMessage({type:'RPT_RELEASE_VOTE',nonce:value.nonce,safe,protocol:2,reasons:safe?[]:['Esta ventana no ha solicitado todavía la recuperación.']});
  if(safe)message('Recuperación verificada. Preparando el cambio seguro de versión…');
 }
 if(value.type==='RPT_RELEASE_PROGRESS'&&value.version===TARGET){
  if(value.total>0){progress.hidden=false;progress.max=value.total;progress.value=value.done||0;}
  if(running&&['downloading','verifying'].includes(value.phase))message(`Descargando y verificando: ${value.done||0} de ${value.total} recursos.`);
 }
});
async function confirmActive(registration){
 for(let attempt=0;attempt<80;attempt++){
  const active=registration.active||navigator.serviceWorker.controller;
  if(active){try{const result=await rpc(active,'RPT_RELEASE_STATUS',4000);if(result.active?.version===TARGET&&result.active?.digest===expectedDigest&&result.active.verified===true&&result.active.assets?.length===expectedResources)return true;}catch(_){}}
  await sleep(250);
 }return false;
}
async function recover(){
 if(running)return;running=true;button.disabled=true;status.classList.remove('error');
 try{
  if(!window.isSecureContext||!('serviceWorker'in navigator))throw Error('Abre esta dirección mediante HTTPS en el mismo navegador donde utilizas Gestión de Eventos.');
  message('Comprobando la publicación de recuperación…');
  const response=await fetch('./release.json?rpt_recovery='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw Error('No se pudo leer la publicación. Comprueba la conexión y espera a que termine GitHub Pages.');
  const release=await response.json();
  if(release.version!==TARGET||!Array.isArray(release.assets))throw Error('Aún no se publicó el paquete completo 6.0.2. Sube todos sus archivos y espera a que termine GitHub Pages.');
  expectedDigest=release.digest;expectedResources=release.assets.length;
  const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  await registration.update();
  let ready=false;
  for(let attempt=0;attempt<240;attempt++){
   const worker=registration.waiting||registration.installing||registration.active;
   if(worker){
    try{
     const result=await rpc(worker,'RPT_RELEASE_STATUS',4000);
     if(result.active?.version===TARGET&&result.active.digest===expectedDigest&&result.active.verified===true){ready=true;break;}
     if(registration.waiting&&result.candidate?.version===TARGET&&result.candidate.digest===expectedDigest&&result.candidate.verified===true){
      message('Recursos verificados. Preparando el cambio seguro; espera unos segundos…');
      const applied=await rpc(registration.waiting,'RPT_RELEASE_APPLY');
      if(!applied.ok){
       const blockers=(applied.blockers||[]).map(item=>item.page).filter(Boolean);
       throw Error(blockers.length?'Cierra las otras ventanas de Gestión de Eventos ('+[...new Set(blockers)].join(', ')+') y pulsa Recuperar acceso otra vez.':applied.message||'No se pudo aplicar la recuperación. Conserva los datos y vuelve a intentar.');
      }
      ready=await confirmActive(registration);break;
     }
     if(result.failure?.version===TARGET)throw Object.assign(Error('La recuperación no superó la comprobación de integridad: '+(result.failure.resource||'recurso')+'. Se conserva la versión activa.'),{fatal:true});
    }catch(error){if(error.fatal||!registration.installing&&error.message.startsWith('Cierra las otras ventanas'))throw error;}
   }
   await sleep(500);
  }
  if(!ready)throw Error('La recuperación no pudo confirmarse. Guarda el trabajo, cierra las otras ventanas de este sitio y vuelve a intentar aquí.');
  // Solo se restablece el contexto de navegación; no se tocan datos ni permisos.
  sessionStorage.removeItem('rptNavigationScope');
  progress.hidden=true;openSystem.hidden=false;message('Acceso recuperado. Abriendo el sistema…');
  await sleep(600);location.assign('./index.html');
 }catch(error){message(error.message||'No se pudo completar la recuperación. Conserva tus datos y vuelve a intentar.',true);}
 finally{running=false;button.disabled=false;}
}
button.addEventListener('click',recover);
