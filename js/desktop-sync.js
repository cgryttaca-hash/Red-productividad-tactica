// Lectura de la publicación que ya usa Agenda Móvil. El Archivo Maestro sigue en el PC de origen.
import {FIREBASE_OWNER_UID,META_COLLECTION} from './firebase-config.js';
import {getSDK} from './maintenance-client.js';

const revisionKey='rptDesktopPublicationV1';
const settingsKey='rptOperationsSettingsV1';
const channels=['documentos','calendario','index','eventos','agendas','minuta','asistente','configuracion','validacion','laboratorio'];
const read=key=>localStorage.getItem(key);
const asJson=(key,fallback)=>{try{return JSON.parse(read(key))??fallback}catch{return fallback}};
const hasExcel=()=>Boolean(read('excelSync:fileName'));
const eligible=()=>Boolean(window.RPTNavigation?.session()&&!window.RPTNavigation.mobile());
const page=document.documentElement.dataset.maintenancePage;
const owner=auth=>auth.currentUser?.uid===FIREBASE_OWNER_UID;
const stamp=m=>m.publishedAt?.toMillis?.()||Date.parse(m.clientPublishedAt)||0;
const token=m=>JSON.stringify([m.dataHash,m.count,m.chunkCount,m.chunkHashes||[],stamp(m)]);
const notify=()=>window.dispatchEvent(new CustomEvent('eventDataUpdated',{detail:{fromFirebase:true}}));
let active=false,unwatch=[],seq=0,timer,attempt=0,lastNotice=0,shown='',userStop;
function warn(error){
 if(Date.now()-lastNotice<60000)return;
 lastNotice=Date.now();
 console.warn('Actualización de escritorio',error.code||error.message);
 import('./system-log.js').then(m=>m.addSystemLog({source:'Firebase',level:'error',title:'Programación pendiente',detail:'Se conservó la última versión completa. Comprueba la conexión y el espacio disponible.'})).catch(()=>{});
}
function desktopRow(e){
 if(!e||typeof e!=='object'||typeof e.id!=='string')throw Error('Registro incompleto');
 const row={__EVENT_ID:e.id,FECHA:e.fechaISO||'',HOJA_ORIGEN:e.hojaOrigen||'',__FILA_ORIGEN:e.filaOrigen||0,
  'NOMBRE DE LA EMPRESA':e.empresa||'','ESCENARIO ASIGNADO':e.escenario||'','HORARIO DEL EVENTO':e.horarioEvento||'',
  'CANTIDAD DE PERSONAS':e.cantidadPersonas??'','HORARIO AYB':e.horarioAyB||'','DESCRIPCION ALIMENTACION':e.descripcionAlimentacion||'',
  'UBICACION ALIMENTACION':e.ubicacionAlimentacion||'','OBSERVACION ALIMENTACION':e.observacionAlimentacion||'',
  ACOMODACION:e.acomodacion||'','MEDIO DE PAGO':e.medioPago||'','MODALIDAD DE SERVICIO':e.modalidadServicio||'',
  OBSERVACION:e.observacion||'',ESTADO:e.estado||'','DESARROLLO ACTIVIDAD':e.desarrolloActividad||''};
 if(Array.isArray(e.foodGroups)&&e.foodGroups.length)row.foodGroups=e.foodGroups;
 return row;
}
async function preservePrevious(raw){
 if(!raw||raw==='[]'||read(revisionKey))return;
 // No reemplazar datos de origen si no es posible guardar una copia previa.
 await new Promise((resolve,reject)=>{
  const req=indexedDB.open('rptDesktopRestoreV1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('before');
  req.onerror=req.onblocked=()=>reject(Error('Copia local pendiente'));
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('before','readwrite'),store=tx.objectStore('before');
   const previous=store.get('eventData');
   previous.onsuccess=()=>{if(!previous.result)store.put({rows:raw,sheets:read('eventDataSheets'),updated:read('eventDataUpdatedAt')},'eventData')};
   tx.oncomplete=()=>{db.close();resolve()};tx.onabort=()=>{db.close();reject(tx.error||Error('Copia local pendiente'))};
  };
 });
}
async function receive(sdk,meta,revision){
 const {auth,db,fireMod:f}=sdk;
 const current=()=>revision===seq&&eligible()&&!hasExcel()&&!owner(auth)&&auth.currentUser;
 if(!current())return;
 const id=token(meta),prev=asJson(revisionKey,{});
 if(prev.at>stamp(meta))return;
 if(prev.id===id&&read('eventData')!==null){if(shown!==id){shown=id;notify()}return}
 const total=meta.chunkCount,count=meta.count;
 if(!Number.isInteger(total)||total<0||total>2500||!Number.isInteger(count)||count<0||
   !meta.dataHash||!stamp(meta)||(!total&&count!==0)||meta.chunkHashes?.length!==total)throw Error('Publicación pendiente');
 const rows=[];
 for(let i=0;i<total;i+=6){
  if(!current())return;
  const group=await Promise.all(Array.from({length:Math.min(total-i,6)},async(_,j)=>{
   const index=i+j,key='agenda_chunk_'+String(index).padStart(4,'0');
   const part=(await f.getDocFromServer(f.doc(db,META_COLLECTION,key))).data();
   if(!part||part.dataHash!==meta.dataHash||part.chunkHash!==meta.chunkHashes[index]||!Array.isArray(part.events))throw Error('Bloque incompleto');
   return part.events.map(desktopRow);
  }));
  for(const part of group)rows.push(...part);
 }
 if(!current())return;
 if(rows.length!==count||new Set(rows.map(e=>e.__EVENT_ID)).size!==rows.length)throw Error('Faltan registros');
 const verify=(await f.getDocFromServer(f.doc(db,META_COLLECTION,'publicacion'))).data();
 if(!verify||token(verify)!==id)throw Error('Publicación en curso');
 const before=read('eventData');
 await preservePrevious(before);
 if(!current()||before!==read('eventData')||asJson(revisionKey,{}).at>stamp(meta))return;
 const value=JSON.stringify(rows);
 const sheets=JSON.stringify([...new Set(rows.map(x=>x.HOJA_ORIGEN).filter(Boolean))]);
 const at=stamp(meta);
 // localStorage reemplaza cada valor de forma atómica. La revisión se marca al final.
 localStorage.setItem('eventData',value);
 localStorage.setItem('eventDataSheets',sheets);
 localStorage.setItem('eventDataUpdatedAt',new Date(at).toISOString());
 localStorage.setItem(revisionKey,JSON.stringify({id,at}));
 shown=id;attempt=0;notify();
}
function refresh(sdk,meta){
 clearTimeout(timer);
 const n=++seq;
 const work=()=>receive(sdk,meta,n);
 const run=navigator.locks?.request?navigator.locks.request('rpt-desktop-publication',work):work();
 run.catch(error=>{
  if(n!==seq||!active)return;
  warn(error);
  if(attempt++<4)timer=setTimeout(()=>refresh(sdk,meta),Math.min(60000,2500*2**attempt));
 });
}
function stop(){
 seq++;clearTimeout(timer);for(const close of unwatch)close();unwatch=[];
}
function watch(sdk,user){
 stop();if(!active||!eligible()||!user||owner(sdk.auth))return;
 const {db,fireMod:f}=sdk;
 const observe=(name,onValue)=>f.onSnapshot(f.doc(db,META_COLLECTION,name),{includeMetadataChanges:true},snap=>{
  if(!active||!eligible()||snap.metadata.hasPendingWrites||snap.metadata.fromCache||!snap.exists()||owner(sdk.auth))return;
  onValue(snap.data());
 },error=>{warn(error);if(active)timer=setTimeout(()=>watch(sdk,sdk.auth.currentUser),60000)});
 if(!hasExcel())unwatch.push(observe('publicacion',meta=>{attempt=0;refresh(sdk,meta)}));
 unwatch.push(observe('rpt_operacion',data=>{
  if(!Array.isArray(data.rooms)||!Array.isArray(data.weekdays)||!Array.isArray(data.combinations))return;
  const raw=JSON.stringify({rooms:data.rooms,open:data.open,close:data.close,weekdays:data.weekdays,combinations:data.combinations});
  if(raw===read(settingsKey))return;
  try{localStorage.setItem(settingsKey,raw);window.dispatchEvent(new CustomEvent('rptOperationsSettingsChanged',{detail:{fromFirebase:true}}))}catch(e){warn(e)}
 }));
}
export async function publishSettings(data){
 if(!navigator.onLine||!eligible()||!window.RPTAdminAccess?.hasAccess())return false;
 const {auth,fireMod:f,db}=await getSDK();
 if(!owner(auth))return false;
 const {rooms,open,close,weekdays,combinations}=data;
 await f.setDoc(f.doc(db,META_COLLECTION,'rpt_operacion'),{rooms,open,close,weekdays,combinations,updated:f.serverTimestamp()});
 return true;
}
export async function startDesktopSync(){
 if(active||!channels.includes(page)||!eligible())return;
 active=true;shown=asJson(revisionKey,{}).id||'';
 try{
  const sdk=await getSDK();
  if(!active)return;
  userStop=sdk.authMod.onAuthStateChanged(sdk.auth,user=>watch(sdk,user));
 }catch(e){active=false;warn(e)}
}
window.addEventListener('storage',event=>{
 if(event.key===revisionKey&&eligible()&&!hasExcel()){
  const newId=asJson(revisionKey,{}).id;
  if(newId&&newId!==shown){shown=newId;notify()}
 }
});
window.addEventListener('pagehide',()=>{active=false;stop();userStop?.()});
window.addEventListener('pageshow',e=>{if(e.persisted)startDesktopSync()});
window.addEventListener('online',async()=>{
 if(!active)return startDesktopSync();
 if(!eligible())return;
 try{
  const sdk=await getSDK();
  if(!active||!eligible())return;
  if(!sdk.auth.currentUser)await sdk.authMod.signInAnonymously(sdk.auth);
  else watch(sdk,sdk.auth.currentUser);
 }catch(e){warn(e)}
});
