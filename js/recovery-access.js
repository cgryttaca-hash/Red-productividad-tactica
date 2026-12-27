// Entrada pública independiente del inicio de sesión y de cualquier API adicional.
const button=document.getElementById('recoverAccess'),status=document.getElementById('status'),progress=document.getElementById('progress'),openSystem=document.getElementById('openSystem');
let running=false,target='',expectedDigest='',expectedResources=0,accepted;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function message(text,error=false){status.textContent=text;status.classList.toggle('error',error);}
async function limited(promise,ms=20000){let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('La comprobación tardó demasiado. Revisa la conexión y vuelve a intentar aquí.')),ms);})]);}finally{clearTimeout(timer);}}
function rpc(worker,type,timeout=3000){return limited(new Promise((resolve,reject)=>{
 if(!worker){reject(Error('Todavía no está preparado el gestor de recuperación.'));return;}
 const channel=new MessageChannel();const timer=setTimeout(()=>{channel.port1.close();reject(Error('El gestor no respondió.'));},timeout);
 channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};
 try{const data={type};
 if(type==='RPT_RELEASE_APPLY')data.confirmed=expectedDigest;
 if(type==='RPT_RELEASE_REPAIR')data.digest=expectedDigest;
 worker.postMessage(data,[channel.port2]);}catch(error){clearTimeout(timer);channel.port1.close();reject(error);}
}),timeout+100);}
function sameWorker(source){try{const url=new URL(source?.scriptURL);return url.origin===location.origin&&url.pathname===new URL('./sw.js',location.href).pathname;}catch(_){return false;}}
navigator.serviceWorker?.addEventListener('message',event=>{
 if(!sameWorker(event.source))return;const value=event.data||{};
 if(value.type==='RPT_RELEASE_PREPARE'){
  const safe=running&&value.kind==='activate'&&value.version===target;
  event.source.postMessage({type:'RPT_RELEASE_VOTE',nonce:value.nonce,safe,protocol:2,reasons:safe?[]:['Esta ventana no ha solicitado la recuperación.']});
  if(safe){accepted={worker:event.source,nonce:value.nonce};message('Recursos verificados. Preparando el cambio seguro de versión…');}
 }
 if(value.type==='RPT_RELEASE_PROGRESS'&&running&&value.version===target&&value.total>0){progress.hidden=false;progress.max=value.total;progress.value=value.done||0;if(['downloading','verifying'].includes(value.phase))message(`Descargando y verificando: ${value.done||0} de ${value.total} recursos.`);}
});
function verified(item){return item?.version===target&&item.digest===expectedDigest&&item.verified===true&&item.assets?.length===expectedResources;}
async function descriptor(){
 const response=await limited(fetch('./release.json?rpt_recovery='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)}));
 if(!response.ok)throw Error('No se pudo leer la publicación. Espera a que termine GitHub Pages y reintenta.');
 const release=await response.json();
 if(!/^\d+\.\d+\.\d+$/.test(release.version)||!Array.isArray(release.assets)||!release.assets.length||!/^[a-f0-9]{64}$/.test(release.digest))throw Error('La publicación está incompleta. Sube el paquete completo y espera a que termine GitHub Pages.');
 const bytes=new TextEncoder().encode(JSON.stringify({version:release.version,assets:release.assets}));
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
 if(digest!==release.digest)throw Error('La información de la versión no superó la comprobación. Se conserva la versión activa.');
 return release;
}
async function recover(){
 if(running)return;running=true;button.disabled=true;accepted=null;const deadline=Date.now()+120000;
 try{
  if(!window.isSecureContext||!('serviceWorker'in navigator))throw Error('Abre esta dirección mediante HTTPS en el navegador donde usas Gestión de Eventos.');
  message('Comprobando la versión publicada…');const release=await descriptor();target=release.version;expectedDigest=release.digest;expectedResources=release.assets.length;
  const script=new URL('./sw.js',location.href);
  script.searchParams.set('__rpt_build',expectedDigest);
  const registration=await limited(navigator.serviceWorker.register(script,{scope:'./',updateViaCache:'none'}));
  let ready=false;
  while(Date.now()<deadline){
   let result;try{result=await rpc(registration.waiting||registration.installing||registration.active,'RPT_RELEASE_STATUS');}catch(_){await sleep(500);continue;}
   if(registration.installing){await sleep(250);continue;}
   if(verified(result.active)&&!registration.waiting){
    const repaired=await rpc(registration.active,'RPT_RELEASE_REPAIR',45000);
    if(!repaired.ok)throw Error('No se pudieron verificar todos los archivos. La versión activa se conserva.');
    ready=true;break;
   }
   if(result.failure?.version===target)throw Error('La versión no superó la verificación: '+(result.failure.resource||'recurso')+'. Se conserva la versión activa.');
   if(registration.waiting&&verified(result.candidate)){
    const applied=await rpc(registration.waiting,'RPT_RELEASE_APPLY',30000);
    if(!applied.ok){const blockers=[...new Set((applied.blockers||[]).map(item=>item.page).filter(Boolean))];throw Error(blockers.length?'Cierra las otras ventanas de Gestión de Eventos ('+blockers.join(', ')+') y pulsa Recuperar acceso otra vez.':applied.message||'No se pudo aplicar la recuperación. Vuelve a intentar.');}
    const confirmUntil=Math.min(deadline,Date.now()+20000);
    while(Date.now()<confirmUntil){try{const active=await rpc(registration.active||navigator.serviceWorker.controller,'RPT_RELEASE_STATUS');if(verified(active.active)){ready=true;break;}}catch(_){}await sleep(250);}break;
   }
   await sleep(500);
  }
  if(!ready)throw Error('No se pudo confirmar la recuperación. Cierra las otras ventanas del sistema y vuelve a intentar; tus datos se conservan.');
  accepted=null;sessionStorage.removeItem('rptNavigationScope');progress.hidden=true;openSystem.hidden=false;message('Versión '+target+' verificada. Abriendo el sistema…');await sleep(500);location.assign('./index.html');
 }catch(error){if(accepted)accepted.worker.postMessage({type:'RPT_RELEASE_VOTE',nonce:accepted.nonce,safe:false,protocol:2,reasons:['La recuperación no pudo confirmarse.']});message(error.message||'No se pudo completar la recuperación. Vuelve a intentar.',true);}
 finally{running=false;accepted=null;button.disabled=false;}
}
button.addEventListener('click',recover);
