// Los permisos, las referencias a carpetas y el índice permanecen en este perfil.
import {sourceDate} from './mobile-record.js';
import {state,observe} from './presentation-store.js';
import {enabled,timerOn} from './presentation-model.js';
export const months='ENERO FEBRERO MARZO ABRIL MAYO JUNIO JULIO AGOSTO SEPTIEMBRE OCTUBRE NOVIEMBRE DICIEMBRE'.split(' ');
export const defaults=['Confirmación del evento','Cotización','Orden de servicio','Soporte de pago','Factura','Contrato','Autorizaciones','Otros documentos'];
const scope='rptDocumentos-v1:'+new URL('../',import.meta.url).pathname;
const session=()=>window.RPTNavigation?.session();
const uuid=()=>crypto.randomUUID(),now=()=>new Date().toISOString();
function requireThat(ok,message){if(!ok)throw Error(message)}
export function available(){
 const t=state.config.timer;
 return !!(session()&&navigator.onLine&&state.online&&enabled(state.config,'documents')&&!(t.lock&&timerOn(t)));
}
export const writable=()=>available()&&session()?.role==='admin';
export function check(write=false){
 requireThat(available(),'El módulo no está habilitado o falta confirmar la conexión con Firebase.');
 if(write)requireThat(writable(),'Tu cuenta tiene permiso de consulta.');
}
let dbPromise;
function database(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  const r=indexedDB.open(scope,1);
  r.onupgradeneeded=()=>r.result.createObjectStore('local');
  r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result);
 }).catch(e=>{dbPromise=null;throw e});
 return dbPromise;
}
async function index(value){
 check();const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('local',value?'readwrite':'readonly'),s=tx.objectStore('local');
  const req=value?s.put(value,'index'):s.get('index');
  tx.oncomplete=()=>resolve(value||req.result||{root:null,records:[],roots:[],log:[],initialized:false,revision:0});
  tx.onabort=()=>reject(tx.error||Error('No se guardó el registro local.'));
 });
}
let queue=Promise.resolve();
function exclusive(fn){
 if(navigator.locks)return navigator.locks.request(scope,fn);
 // Modo exportación. Sin bloqueo entre pestañas se impide toda escritura en disco.
 const result=queue.then(fn);queue=result.catch(()=>{});return result;
}
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel(scope):null;
const signal=()=>dispatchEvent(new Event('rptDocumentos'));
if(channel)channel.onmessage=signal;
async function save(book){
 check();book.revision++;await index(book);
 channel?.postMessage(book.revision);signal();
}
export async function read(){const b=await index();check();return b}
function log(rec,action){
 rec.log.push({at:now(),user:session()?.user?.username||session()?.userId,action});
}
const trim=v=>String(v??'').trim();
const normalize=v=>trim(v).normalize('NFC').toUpperCase();
const truncate=(s,n)=>Array.from(s).slice(0,n).join('').replace(/[. ]+$/,'');
function sanitize(value,n){
 let s=truncate(normalize(value).replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,'-').replace(/\s+/g,' '),n);
 if(/^(?:CON|AUX|PRN|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(s))s='_'+s;
 return s;
}
function valid(s){
 return typeof s==='string'&&s.length>0&&s.length<=230&&!/[<>:"/\\|?*\u0000-\u001f\u007f]/.test(s)&&!/[. ]$/.test(s)&&!/^(?:CON|AUX|PRN|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(s);
}
export function proposed(e){
 if(!e.date||!e.company)return '';
 const [y,m,d]=e.date.split('-'),month=months[+m-1];
 const co=sanitize(e.company,92),pay=sanitize(e.pay,42);
 if(!co)return '';
 return ['EVENTOS',y,month,[d+' '+month+' '+y,co,pay].filter(Boolean).join(' - ')].join('/');
}
function eventOf(r){
 return {source:trim(r.__EVENT_ID)||[r.HOJA_ORIGEN,r.__FILA_ORIGEN].filter(Boolean).join('|'),
 date:sourceDate(r.FECHA),company:trim(r['NOMBRE DE LA EMPRESA']||r.EMPRESA||r.CLIENTE),pay:trim(r['MEDIO DE PAGO']),
 name:trim(r['NOMBRE DEL EVENTO']||r.EVENTO||r['TIPO DE EVENTO']||r['DESARROLLO ACTIVIDAD']),
 room:trim(r['ESCENARIO ASIGNADO']),time:trim(r['HORARIO DEL EVENTO'])};
}
const signature=e=>JSON.stringify([e.date,e.company,e.pay,e.name,e.room,e.time]);
const sourceSignature=e=>e.source&&JSON.stringify([e.source,signature(e)]);
const grouping=(items,fn)=>{
 const map=new Map();
 for(const item of items){const k=fn(item);if(k){if(!map.has(k))map.set(k,[]);map.get(k).push(item)}}
 return map;
};
// La importación identifica una posición. Primero se resuelven las coincidencias
// de contenido para evitar intercambiar expedientes cuando se reordena la hoja.
function reconcile(book,rows,historical){
 const seen=new Set(),items=rows.map(eventOf).map(e=>({e}));
 const attach=(item,r)=>{item.r=r;seen.add(r)};
 const pass=(key,unique=true,ok=()=>true)=>{
  const candidates=grouping(book.records.filter(r=>!seen.has(r)&&!r.superseded),r=>key(r.event));
  const incoming=grouping(items.filter(x=>!x.r),x=>key(x.e));
  for(const [k,group] of incoming){
   const pool=candidates.get(k)||[];
   if(unique&&(pool.length!==1||group.length!==1))continue;
   group.forEach((item,i)=>{if(pool[i]&&ok(pool[i],item.e))attach(item,pool[i])});
  }
 };
 pass(sourceSignature);
 pass(signature,false);
 // Solo recuperar una equivalencia confirmada si no compite con otra fila.
 const aliases=new Map();
 for(const r of book.records)if(!seen.has(r)&&!r.superseded)for(const k of r.confirmed||[]){
  aliases.set(k,aliases.has(k)?null:r);
 }
 for(const [key,list] of grouping(items.filter(x=>!x.r),x=>sourceSignature(x.e))){
  const r=aliases.get(key);if(list.length===1&&r&&!seen.has(r))attach(list[0],r);
 }
 // Una fila reciclada con el mismo salón y horario no basta para heredar documentos.
 pass(e=>e.source,true,(r,e)=>{
  const same=k=>!!e[k]&&e[k]===r.event[k];
  return (same('date')&&same('company'))||((same('date')||same('company'))&&['room','time','name'].filter(same).length>=2);
 });
 pass(e=>e.date&&e.company&&JSON.stringify([e.date,e.company,e.room,e.time]));
 const unused=book.records.filter(r=>!seen.has(r)&&r.created);
 for(const r of book.records)r.live=false;
 let added=0;
 for(const {e,r} of items){
  if(r){
   if(r.created&&proposed(e)!==proposed(r.event))log(r,'Cambio de datos en Agenda. Se conserva la ubicación.');
   r.event=e;r.live=true;continue;
  }
  const uncertain=unused.some(x=>e.source&&x.event.source===e.source||x.event.company&&x.event.company===e.company&&x.event.date===e.date);
  const rec={id:uuid(),event:e,live:true,created:'',path:'',files:[],needs:[],log:[],review:uncertain};
  book.records.push(rec);
  if(!historical&&!uncertain){prepare(rec);rec.auto=Boolean(book.root);added++}
 }
 return added;
}
function prepare(r){
 if(r.created)return;
 r.created=now();r.review=false;
 r.needs=defaults.map(label=>({id:uuid(),label,state:'Pendiente'}));log(r,'Expediente registrado');
}
export async function permission(root,write=false,request=false){
 if(!root||write&&!navigator.locks)return false;
 try{return (await root[request?'requestPermission':'queryPermission']({mode:write?'readwrite':'read'}))==='granted'}catch{return false}
}
async function folder(root,path,create=false){
 let current=root;
 requireThat(current&&path,'Falta configurar la carpeta.');
 for(const name of path.split('/')){
  check(create);requireThat(valid(name),'Ruta de carpeta inválida.');
  current=await current.getDirectoryHandle(name,{create});
 }
 return current;
}
async function occupied(dir,name){
 try{await dir.getFileHandle(name);return true}catch(e){if(e.name==='TypeMismatchError')return true;if(e.name==='NotFoundError')return false;throw e}
}
async function materialize(book,r){
 check(true);if(r.path)return;
 const target=proposed(r.event);
 requireThat(target,'Falta fecha o empresa válida en la Agenda.');
 requireThat(await permission(book.root,true),'Autoriza la carpeta para crear el expediente.');
 const parts=target.split('/'),base=parts.pop(),parent=await folder(book.root,parts.join('/'),true);
 let name=base;
 for(let i=2;await occupied(parent,name);i++)name=base+' ('+i+')';
 check(true);requireThat(valid(name),'El nombre de carpeta es demasiado largo.');const handle=await parent.getDirectoryHandle(name,{create:true});
 requireThat(await handle.isSameEntry(await parent.getDirectoryHandle(name)),'No se pudo verificar la carpeta.');
 r.auto=false;r.original=target;r.path=parts.join('/')+'/'+name;r.rootId=book.rootId;r.handle=handle;
 log(r,'Carpeta creada y comprobada · '+r.path);
}
export async function directory(book,r){
 check();requireThat(r.path&&book.rootId===r.rootId&&await permission(book.root),'Carpeta de origen sin acceso en este dispositivo.');
 const dir=await folder(book.root,r.path);
 requireThat(await dir.isSameEntry(r.handle),'La carpeta fue sustituida. Revisa la ubicación.');return dir;
}
function note(text){
 if(location.pathname.endsWith('documentos.html')||!available())return;
 const host=document.body;if(!host)return;
 let box=document.getElementById('rptDocNote');
 if(!box){
  box=document.createElement('aside');box.id='rptDocNote';box.setAttribute('role','status');
  Object.assign(box.style,{position:'fixed',bottom:'16px',right:'16px',maxWidth:'min(340px,90vw)',background:'#10283f',color:'white',borderRadius:'12px',padding:'14px',font:'14px/1.5 system-ui',zIndex:500});
  host.append(box);
 }
 box.textContent=text;const close=document.createElement('button');close.textContent='Cerrar';close.style.marginLeft='10px';close.onclick=()=>box.remove();box.append(close);
 clearTimeout(note.timeout);note.timeout=setTimeout(()=>box.remove(),10000);
}
async function synchronize(remote=false){
 if(!available())return;
 await exclusive(async()=>{
  const book=await read(),raw=localStorage.getItem('eventData')||'[]',rows=JSON.parse(raw);
  if(!Array.isArray(rows))return;
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))).join('.');
  let added=0;
  if(book.last!==hash){
   added=reconcile(book,rows,!book.initialized||remote&&!book.hasAgenda);
   book.initialized=true;book.hasAgenda||=rows.length>0;book.last=hash;
   await save(book);
  }else if(!book.records.some(r=>r.live&&r.created&&!r.path&&r.auto))return;
  if(writable()&&await permission(book.root,true)){
   for(const r of book.records.filter(r=>r.live&&r.created&&!r.path&&r.auto)){
    if(!writable())break;
    try{await materialize(book,r)}catch{continue}
    await save(book);
   }
  }
  if(added){
   const pending=book.records.filter(r=>r.live&&r.created&&!r.path).length;
   note(pending?'Gestión Documental · '+pending+' carpetas pendientes. Revisa la ubicación.':'Gestión Documental · Carpetas nuevas verificadas.');
  }
 });
}
let watching=false;
export function watchAgenda(){
 if(watching)return;watching=true;
 let online=false;
 const run=remote=>synchronize(remote).catch(()=>note('No se pudo actualizar el índice documental. La Agenda sigue disponible.'));
 observe(()=>{if(available()){if(!online)run(false);online=true}else{online=false;document.getElementById('rptDocNote')?.remove()}});
 addEventListener('eventDataUpdated',e=>run(!!e.detail?.fromFirebase));
 addEventListener('rptAgendaDocumentos',()=>run(false));
 addEventListener('storage',e=>{if(e.key==='eventData')run(!localStorage.getItem('excelSync:fileName'))});
 addEventListener('pageshow',e=>{if(e.persisted)run(false)});
}
export async function choose(root,version){
 check(true);requireThat(await permission(root,writable()),'No se concedió el permiso solicitado.');
 await exclusive(async()=>{
  const b=await read();requireThat(b.revision===version,'La información cambió. Actualiza la página.');
  check(true);let known;
  for(const old of b.roots)if(await old.root.isSameEntry(root)){known=old;break}
  if(!known){known={id:uuid(),root};b.roots.push(known)}
  b.root=known.root;b.rootId=known.id;log(b,'Ubicación seleccionada · '+root.name);
  await save(b);
 });
}
export async function change(ids,revision,task){
 check(true);return exclusive(async()=>{
  const b=await read();check(true);
  requireThat(revision===b.revision,'Otra ventana cambió los datos. Revisa la última versión.');
  const list=ids.map(id=>b.records.find(x=>x.id===id));
  requireThat(list.every(Boolean),'Expediente desconocido.');
  window.RPTUpdateGuard?.setBusy('documentos',true);
  try{
   for(const r of list){
    check(true);await task(b,r);check(true);await save(b);
   }
  }finally{window.RPTUpdateGuard?.setBusy('documentos',false)}
 });
}
export async function create(b,r){
 prepare(r);
 if(!r.path&&await permission(b.root,true)&&proposed(r.event))await materialize(b,r);
}
export function recoverLink(b,r,id){
 check(true);
 const original=b.records.find(rec=>rec.id===id);
 requireThat(r.live&&!r.created&&original?.created&&!original.live,'El expediente ya está vinculado. Actualiza la página.');
 // Conservar el identificador, la ubicación, los archivos y el registro original.
 original.confirmed=[...new Set([...(original.confirmed||[]),sourceSignature(original.event),sourceSignature(r.event)].filter(Boolean))];
 original.event=r.event;original.live=true;original.review=false;
 r.live=false;r.superseded=true;
 log(original,'Vinculación manual con la Agenda · '+signature(r.event));
}
export function renameRequirement(r,id,label){
 const text=trim(label),item=r.needs.find(n=>n.id===id);
 requireThat(item&&text&&text.length<=90&&!r.needs.some(n=>n.id!==id&&normalize(n.label)===normalize(text)),'Elige un nombre de requisito válido y sin repetir.');
 log(r,'Requisito actualizado · '+item.label+' → '+text);item.label=text;
}
export function requirement(r,label){
 const text=trim(label);
 requireThat(text&&text.length<=90&&!r.needs.some(n=>normalize(n.label)===normalize(text)),'Revisa el nombre. No se permiten requisitos repetidos.');
 r.needs.push({id:uuid(),label:text,state:'Pendiente'});log(r,'Nuevo requisito · '+text);
}
export function status(r,id,value){
 const n=r.needs.find(x=>x.id===id);
 requireThat(n&&['No aplica','Pendiente','Pendiente de revisión','Recibido'].includes(value),'Estado inválido.');
 requireThat(value!=='Recibido'||r.files.some(f=>f.links.includes(id)),'Vincula un documento antes de marcarlo recibido.');
 n.state=value;log(r,n.label+' · '+value);
}
export function summary(r){
 const na=r.needs.filter(n=>n.state==='No aplica').length,received=r.needs.filter(n=>n.state==='Recibido'&&r.files.some(f=>f.links.includes(n.id))).length;
 const total=r.created?r.needs.length:defaults.length,pending=total-na-received;
 return {total,na,received,pending,label:na===total?'No aplica':!pending?'Completo':!r.files.length?'No iniciado':'Incompleto'};
}
const digest=async file=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');
export async function fileAt(b,r,f){
 const dir=await directory(b,r);requireThat(valid(f.name),'Nombre inválido.');
 const file=await (await dir.getFileHandle(f.name)).getFile();
 requireThat(file.size===f.size&&await digest(file)===f.hash,'El archivo cambió fuera de la aplicación.');
 check();return file;
}
export function relate(r,id,links){
 const f=r.files.find(x=>x.id===id);
 requireThat(f&&links.every(k=>r.needs.some(n=>n.id===k)),'Revisa la selección.');
 const previous=f.links;f.links=links;
 for(const n of r.needs){
  if(links.includes(n.id)&&!previous.includes(n.id))n.state='Recibido';
  if(previous.includes(n.id)&&!links.includes(n.id)&&!r.files.some(a=>a.links.includes(n.id))&&n.state==='Recibido')n.state='Pendiente';
 }
 log(r,'Vínculos de '+f.name+' · '+r.needs.filter(n=>links.includes(n.id)).map(n=>n.label).join(', '));
}
export async function attach(b,r,file,links){
 check(true);requireThat(valid(file.name)&&file.size>0,'Elige un archivo no vacío con un nombre válido para Windows.');
 const dir=await directory(b,r);
 requireThat(await permission(b.root,true),'Recupera el permiso de escritura.');
 const ext=file.name.lastIndexOf('.'),stem=ext>0?file.name.slice(0,ext):file.name,suffix=ext>0?file.name.slice(ext):'';
 let name=file.name;
 const exists=async n=>r.files.some(f=>normalize(f.name)===normalize(n))||await occupied(dir,n);
 for(let i=2;await exists(name);i++){
  name=truncate(stem,180)+' ('+i+')'+suffix;
  requireThat(valid(name),'Acorta el nombre del archivo para guardar una copia.');
 }
 if(name!==file.name&&!confirm('Ya existe '+file.name+'. ¿Guardar la copia como '+name+'?'))return;
 const hash=await digest(file);
 check(true);requireThat(valid(name)&&!await occupied(dir,name),'El destino cambió. Vuelve a seleccionar el archivo.');
 const handle=await dir.getFileHandle(name,{create:true});
 const out=await handle.createWritable({mode:'exclusive'});
 try{
  check(true);requireThat((await handle.getFile()).size===0,'El archivo ya tiene contenido. No se escribirá.');
  await out.write(file);check(true);await out.close();
 }catch(e){await out.abort().catch(()=>{});throw e}
 const actual=await handle.getFile();
 requireThat(actual.size===file.size&&hash===await digest(actual),'No se pudo verificar la copia. Revisa la carpeta.');
 const f={id:uuid(),name,size:file.size,modified:actual.lastModified,hash,at:now(),links:[]};
 r.files.push(f);log(r,'Adjunto verificado · '+name);relate(r,f.id,links);
}
