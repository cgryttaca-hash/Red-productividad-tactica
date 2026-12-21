import {getSDK} from './maintenance-client.js';
import {FIREBASE_OWNER_UID,META_COLLECTION} from './firebase-config.js';

import {initial,validate} from './presentation-model.js';


const key='rptSharedScreenV1',listeners=new Set(),root='rpt_interfaz';
const owner=()=>sdk?.auth.currentUser?.uid===FIREBASE_OWNER_UID;
const page=location.pathname.split('/').pop()||'index.html';
const home=['index.html','calendario.html','control.html'].includes(page)&&!location.pathname.endsWith('/consulta/index.html');
let sdk,unsub=[],stopUser,opening,paused=false,retry,stopPeople=()=>{},peopleWatching=false;
export const state={config:initial(),version:0,online:false,owner:false,people:[],peopleReady:false,peopleVersion:0,error:'',peopleError:'',uid:''};
function normalize(raw){
 const defaults=initial();
 if(!raw||!Array.isArray(raw.seasons)||raw.seasons.length!==12||!Array.isArray(raw.specials))return defaults;
 return {...defaults,...raw,timer:{...defaults.timer,...raw.timer}};
}
function cached(){
 try{const v=JSON.parse(localStorage.getItem(key));if(v){state.config=normalize(v.config);state.version=v.version||0;}}catch{}
}
cached();
function cache(){
 try{const raw=JSON.stringify({config:state.config,version:state.version});if(localStorage.getItem(key)!==raw)localStorage.setItem(key,raw)}
 catch{
  try{localStorage.setItem(key,JSON.stringify({config:state.config,version:state.version},(k,v)=>k==='image'||k==='logo'?'':v));}catch{}
 }
}
function emit(){for(const fn of listeners)try{fn(state)}catch(e){console.error('Configuración compartida',e)}}
export function observe(fn){listeners.add(fn);fn(state);return()=>listeners.delete(fn)}
export function isOwner(){return owner()&&state.online}
export function canWrite(){return isOwner()&&window.RPTAdminAccess?.hasAccess()&&!window.RPTNavigation?.mobile()}
export const docRef=(people=false)=>sdk.fireMod.doc(sdk.db,META_COLLECTION,people?'rpt_cumpleanos':root);
export const server=()=>sdk;
function clearPeople(){
 stopPeople();stopPeople=()=>{};peopleWatching=false;state.people=[];state.peopleReady=false;state.peopleError='';state.peopleVersion=0;
}
function people(){
 if(!home||!window.RPTNavigation?.session()||!state.online||peopleWatching||!state.uid)return;
 peopleWatching=true;
 const uid=state.uid;
 stopPeople=sdk.fireMod.onSnapshot(docRef(true),{includeMetadataChanges:true},snap=>{
  if(state.uid!==uid||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
  const d=snap.data();if(state.peopleReady&&state.peopleVersion===(d?.version||0))return;
  state.people=d?.people||[];state.peopleVersion=d?.version||0;state.peopleReady=true;state.peopleError='';emit();
 },e=>{
  if(state.uid!==uid)return;
  clearPeople();state.peopleError=e.code==='permission-denied'?'Cumpleaños sin permiso de lectura.':'No se pudieron consultar los cumpleaños.';emit();
 });
}
function detach(){
 for(const stop of unsub)stop();unsub=[];clearPeople();state.online=false;
}
function failed(e){
 if(paused)return;
 state.online=false;state.error=e?.code==='permission-denied'?'Firebase rechazó la consulta. Revisa las reglas.':'Sin conexión con Firebase. Se conserva la última configuración recibida.';
 emit();clearTimeout(retry);retry=setTimeout(start,30000);
}
function watch(user){
 detach();state.owner=owner();state.uid=user?.uid||'';emit();
 if(!user||paused){if(!paused)failed();return}
 const f=sdk.fireMod;
 unsub.push(f.onSnapshot(docRef(),{includeMetadataChanges:true},snap=>{
  if(snap.metadata.hasPendingWrites||user.uid!==state.uid)return;
  if(snap.metadata.fromCache){if(!navigator.onLine){state.online=false;emit()}return}
  const d=snap.data(),changed=!state.online||state.version!==(d?.version||0)||state.owner!==owner();
  if(changed){state.config=normalize(d?.config);state.version=d?.version||0;state.online=true;state.error='';state.owner=owner();cache();emit()}
  people();
 },failed));
}
export async function start(){
 if(opening||paused||state.online&&stopUser)return;
 opening=true;clearTimeout(retry);
 try{
  sdk=await getSDK();if(paused)return;
  if(!sdk.auth.currentUser&&navigator.onLine)await sdk.authMod.signInAnonymously(sdk.auth);
  if(paused)return;
  stopUser?.();stopUser=sdk.authMod.onAuthStateChanged(sdk.auth,watch,failed);
 }catch(e){failed(e)}finally{opening=false}
}
export async function controller(create=false){
 const id='rptLocalConsoleV1';
 let number=localStorage.getItem(id);
 if(!number&&create){number=crypto.randomUUID();localStorage.setItem(id,number)}
 if(!number)return '';
 const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(number));
 return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function publish(value,version,privateList=false){
 if(!canWrite()||!navigator.onLine)throw Error('Para publicar, conecta la cuenta propietaria en Archivos y conexiones.');
 const f=sdk.fireMod,ref=docRef(privateList);
 if(!privateList)validate(value);
 const {splitImages,writeImages}=privateList?{}:await import('./season-images.js');
 const {config,writes}=privateList?{writes:new Map()}:await splitImages(value);
 const payload=privateList?{people:value}:{config};
 const content={...payload,version:version+1,updatedAt:f.serverTimestamp()};
 if(new Blob([JSON.stringify(payload)]).size>840000)throw Error('Se alcanzó el tamaño máximo de esta sección. Reduce o retira imágenes.');
 await f.runTransaction(sdk.db,async tx=>{
  const snap=await tx.get(ref);
  if(!canWrite())throw Error('Valida de nuevo el acceso administrativo.');
  if((snap.data()?.version||0)!==version)throw Error('Otra ventana publicó cambios. Recarga la configuración antes de guardar.');
  if(!privateList)writeImages(tx,sdk,writes);
  tx.set(ref,content);
 });
 // La transacción y la escucha ya confirman el cambio cuando coinciden las revisiones.
 if((privateList?state.peopleVersion:state.version)===version+1)return;
 const check=await f.getDocFromServer(ref);
 if(check.data()?.version!==version+1)throw Error('No se pudo confirmar esta revisión. Consulta la última publicación.');
 if((privateList?state.peopleVersion:state.version)>=version+1)return;
 if(privateList){state.people=check.data().people;state.peopleVersion=version+1;state.peopleReady=true;}
 else{state.config=normalize(check.data().config);state.version=version+1;cache()}
 emit();
}
addEventListener('storage',e=>{if(e.key===key&&e.newValue&&!state.online){cached();emit()}});
addEventListener('pagehide',()=>{paused=true;clearTimeout(retry);stopUser?.();detach()});
addEventListener('pageshow',e=>{if(e.persisted){paused=false;start()}});
addEventListener('online',start);
addEventListener('offline',()=>{state.online=false;emit()});
