import {FIREBASE_CONFIG} from '../js/firebase-config.js';
import {sourceFoodRows,chronological,bogotaDate} from '../js/mobile-record.js';

const el=id=>document.getElementById(id);
const sdk='https://www.gstatic.com/firebasejs/12.16.0/';
const endpoint='https://us-central1-'+FIREBASE_CONFIG.projectId+'.cloudfunctions.net/consultaMovil';
const titles={eventos:'Agenda de Eventos',agenda:'Agenda Móvil',minuta:'Minuta'};
const labels={fechaISO:'Fecha',horarioEvento:'Horario',escenario:'Salón',cantidadPersonas:'Asistentes',acomodacion:'Montaje',
  modalidadServicio:'Modalidad',medioPago:'Medio de pago',ubicacionAlimentacion:'Ubicación de alimentación',
  observacionAlimentacion:'Observación de alimentación',observacion:'Observaciones',desarrolloActividad:'Actividad',estado:'Estado'};
let auth,api,views={},rows=[],active='',share=false,generation=0,selection=0;
function status(message){el('status').textContent=message;}
function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;return b;}
function closeDetail(){selection++;el('detail').close();el('fields').replaceChildren();el('title').textContent='';el('shareOptions').replaceChildren();}
function clear(){generation++;closeDetail();rows=[];share=false;el('records').replaceChildren();el('views').replaceChildren();el('workspace').hidden=true;}
function errorMessage(error){
  if(error.status===403)return 'Tu cuenta no tiene permiso para esta consulta.';
  if(error.status===401)return 'Vuelve a iniciar sesión.';
  if(error.code?.startsWith('auth/')&&!['auth/network-request-failed','auth/too-many-requests'].includes(error.code))return 'Comprueba el correo y la contraseña.';
  return 'No se pudo consultar el servicio. Comprueba la conexión y reintenta.';
}
async function request(view,key){
  const user=auth?.currentUser;
  if(!user)throw Object.assign(new Error(),{status:401});
  const url=new URL(endpoint);url.searchParams.set('view',view);if(key)url.searchParams.set('share',key);
  const response=await fetch(url,{headers:{Authorization:'Bearer '+await user.getIdToken()},cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Object.assign(new Error(),{status:response.status});
  return response.json();
}
function fields(row){
  const values=Object.entries(labels).filter(([key])=>row[key]!==undefined&&row[key]!=='').map(([key,label])=>[label,String(row[key])]);
  const pairs=sourceFoodRows(row);
  values.push(['Alimentación',pairs.map(p=>[p.time,p.description].filter(Boolean).join(' · ')).join('\n')||'Sin registrar']);
  return values;
}
async function prepareShare(row){
  const current=selection;
  try{
    const {record}=await request(active,row.key);
    if(current!==selection)return;
    const text=[record.empresa||'Empresa sin registrar',...fields(record).map(([label,v])=>label+' · '+v)].join('\n');
    const actions=el('shareOptions');actions.replaceChildren();
    const send=async native=>{try{if(native)await navigator.share({text});else await navigator.clipboard.writeText(text);closeDetail();}catch(error){if(error.name!=='AbortError')status('El dispositivo no pudo compartir la información.');}};
    if(navigator.share)actions.append(button('Compartir en el teléfono',()=>send(true)));
    if(navigator.clipboard)actions.append(button('Copiar información',()=>send(false)));
    if(!actions.childElementCount)actions.textContent='Este navegador no ofrece opciones para compartir.';
  }catch(error){if(current===selection){clear();status(errorMessage(error));el('retry').hidden=false;}}
}
function detail(row){
  closeDetail();el('title').textContent=row.empresa||'Empresa sin registrar';
  for(const [label,value] of fields(row)){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;el('fields').append(dt,dd);}
  if(share)el('shareOptions').append(button('Preparar para compartir',()=>prepareShare(row)));
  el('detail').showModal();
}
function render(){
  const host=el('records');host.replaceChildren();
  const fold=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  for(const row of rows.filter(r=>(!el('date').value||el('date').value===r.fechaISO)&&fold([r.empresa,r.escenario].join(' ')).includes(fold(el('search').value)))){
    const b=button(row.empresa||'Empresa sin registrar',()=>detail(row)),meta=document.createElement('small');
    meta.textContent=[row.fechaISO,row.horarioEvento,row.escenario].filter(Boolean).join(' · ');b.append(meta);host.append(b);
  }
  if(!host.childElementCount)host.textContent='No hay registros para esta consulta.';
}
async function load(view=active){
  clear();const ticket=generation;el('retry').hidden=true;
  if(!auth?.currentUser){el('login').hidden=false;el('exit').hidden=true;status('');return;}
  el('login').hidden=true;el('exit').hidden=false;status('Consultando permisos…');
  try{
    const session=await request('session');if(ticket!==generation)return;
    views=session.views;const next=Object.hasOwn(views,view)?view:Object.keys(views)[0];
    const result=await request(next);if(ticket!==generation)return;
    if(next!==active){el('date').value=next==='minuta'?bogotaDate(Date.now()+86400000):'';el('search').value='';}
    active=next;share=result.share;rows=result.rows.sort(chronological);
    for(const name of Object.keys(views)){const b=button(titles[name],()=>load(name));b.setAttribute('aria-pressed',String(name===active));el('views').append(b);}
    el('heading').textContent=titles[active];el('scopeNote').hidden=active!=='minuta';
    el('workspace').hidden=false;status('');render();
  }catch(error){if(ticket===generation){status(errorMessage(error));el('retry').hidden=false;}}
}
async function start(){
  try{
    const [app,mod]=await Promise.all([import(sdk+'firebase-app.js'),import(sdk+'firebase-auth.js')]);
    api=mod;auth=api.initializeAuth(app.initializeApp(FIREBASE_CONFIG,'consulta-privada'),{persistence:api.inMemoryPersistence});
    api.onAuthStateChanged(auth,()=>load());
  }catch{status('No se pudo preparar el inicio de sesión.');el('retry').hidden=false;}
}
el('login').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;status('Validando acceso…');try{await api.signInWithEmailAndPassword(auth,el('email').value.trim(),el('password').value);}catch(error){status(errorMessage(error));}finally{el('password').value='';b.disabled=false;}};
el('exit').onclick=async()=>{clear();await api.signOut(auth);};
el('retry').onclick=()=>auth?load():location.reload();
el('search').oninput=render;el('date').onchange=render;el('close').onclick=closeDetail;
el('detail').oncancel=e=>{e.preventDefault();closeDetail();};
window.addEventListener('offline',()=>{clear();status('Conéctate para consultar.');});
window.addEventListener('online',()=>load());window.addEventListener('pagehide',clear);
window.addEventListener('pageshow',e=>{if(e.persisted)load();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();else if(auth)load();});
start();

setInterval(async()=>{
 if(document.hidden||!auth?.currentUser||!navigator.onLine)return;
 const ticket=generation;
 try{
  const state=await request('session');
  if(ticket!==generation)return;
  if(!state.views[active]||JSON.stringify(views)!==JSON.stringify(state.views)||el('workspace').hidden)await load();
 }catch(error){if(ticket===generation){clear();status(errorMessage(error));el('retry').hidden=false;}}
},15000);
