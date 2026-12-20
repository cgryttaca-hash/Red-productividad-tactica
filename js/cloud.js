import {FIREBASE_CONFIG} from './firebase-config.js';
const CDN='https://www.gstatic.com/firebasejs/12.16.0';
let sdk;
export const uid=()=>crypto.randomUUID();
const device=sessionStorage.rpt101Device||(sessionStorage.rpt101Device=uid());
export const page=(location.pathname.split('/').pop()||'index.html').split('.')[0];
export async function firebase(){
 if(!sdk)sdk=Promise.all(['app','auth','firestore'].map(key=>import(CDN+'/firebase-'+key+'.js'))).then(async([appMod,authMod,fireMod])=>{
  const app=appMod.getApps()[0]||appMod.initializeApp(FIREBASE_CONFIG),auth=authMod.getAuth(app),db=fireMod.getFirestore(app);
  await auth.authStateReady();return {app,appMod,auth,authMod,db,fireMod};
 }).catch(e=>{sdk=null;throw e});
 return sdk;
}
const endpoint='https://us-central1-'+FIREBASE_CONFIG.projectId+'.cloudfunctions.net/rptPortal';
export async function call(action,body={},anonymous=false){
 const headers={'Content-Type':'application/json'};
 if(!anonymous){
  const {auth}=await firebase();const user=auth.currentUser;
  if(!user)throw Object.assign(Error('Inicia sesión de nuevo.'),{status:401});
  try{headers.Authorization='Bearer '+await user.getIdToken()}catch(e){
   if(['auth/user-disabled','auth/user-token-expired','auth/invalid-user-token','auth/user-not-found'].includes(e.code))throw Object.assign(Error('Se cerró la sesión.'),{status:401});
   throw e;
  }
  if(sessionStorage.rpt101Grant)headers['X-RPT-Grant']=sessionStorage.rpt101Grant;
 }
 const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({...body,page,device,action}),cache:'no-store',signal:AbortSignal.timeout(action==='ai'?110000:18000)}).catch(()=>{throw Error('No se pudo confirmar la conexión con el servidor.')});
 const result=await response.json().catch(()=>({error:'El servidor no respondió correctamente.'}));
 if(!response.ok||result.error)throw Object.assign(Error(result.error||'No se confirmó la operación.'),{status:response.status});
 return result;
}
export async function reauth(password){
 const {auth,authMod}=await firebase(),u=auth.currentUser;
 if(!u)throw Error('Sesión no válida');
 await authMod.reauthenticateWithCredential(u,authMod.EmailAuthProvider.credential(u.email,password));await u.getIdToken(true);
}
export async function grant(password,local=false){
 await reauth(password);
 sessionStorage.rpt101Grant=(await call('grant',{local})).grant;
}
export async function leave(reason='',remote=true){
 sessionStorage.removeItem('rpt101Grant');
 if(remote)await call('logout').catch(()=>{});
 try{const {auth,authMod}=await firebase();await authMod.signOut(auth)}catch{}
 sessionStorage.rpt101Reason=reason;location.replace('login.html');
}
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const label=d=>d?new Date(d).toLocaleString('es-CO',{timeZone:'America/Bogota',dateStyle:'medium',timeStyle:'short'}):'Sin fecha';
export function today(now=Date.now()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)}
export function media(url){return /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=+$/.test(url)||/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+$/.test(url)?url:''}
export const fill=(target,message)=>{const el=document.getElementById(target);if(el)el.textContent=message};
export const notice=message=>{let el=document.getElementById('portalToast');if(!el){el=document.createElement('p');el.id='portalToast';el.setAttribute('role','status');document.body.append(el)}el.textContent=message;el.hidden=false;clearTimeout(el.timer);el.timer=setTimeout(()=>el.hidden=true,7000)};
