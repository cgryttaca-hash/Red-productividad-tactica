import {ENTERPRISE_CONFIG} from '../enterprise-config.js';
import {FIREBASE_CONFIG,FIREBASE_APP_CHECK_SITE_KEY} from '../firebase-config.js';
const SDK='https://www.gstatic.com/firebasejs/12.16.0',SECRET='rptEnterpriseSessionV6',DEVICE='rptEnterpriseDeviceV6';
let prepared,auth,authMod,app,lastSession;
function invalidate(){lastSession=null;window.__RPT_AUTH_SESSION__=null;sessionStorage.removeItem(SECRET);window.dispatchEvent(new CustomEvent('rptSessionInvalid'));}
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('rpt-enterprise-session-v6'):null;
channel?.addEventListener('message',event=>{if(event.data==='logout'){sessionStorage.removeItem(SECRET);window.__RPT_AUTH_SESSION__=null;if(document.documentElement.dataset.authPage&&document.documentElement.dataset.authPage!=='mobile')location.replace('login.html');}});
export function configured(){return /^https:\/\//.test(ENTERPRISE_CONFIG.apiBaseUrl);}
export async function prepare(){
 if(!configured())throw Error('La versión 6.0 requiere configurar la API de Firebase. Consulta GUIA_INSTALACION_6.0; los datos anteriores se conservan.');
 if(!prepared)prepared=(async()=>{const appMod=await import(`${SDK}/firebase-app.js`);authMod=await import(`${SDK}/firebase-auth.js`);app=appMod.getApps()[0]||appMod.initializeApp(FIREBASE_CONFIG);auth=authMod.getAuth(app);await authMod.setPersistence(auth,authMod.browserLocalPersistence);await auth.authStateReady();if(FIREBASE_APP_CHECK_SITE_KEY)await import('../firebase-app-check.js').then(m=>m.initializeAppCheck());return auth;})().catch(error=>{prepared=null;throw error;});return prepared;
}
export async function request(path,{method='GET',body,anonymous=false}={}){
 await prepare();const headers={'Content-Type':'application/json'};
 if(!anonymous){if(!auth.currentUser){const error=Error('Debes iniciar sesión.');error.status=401;invalidate();throw error;}try{headers.Authorization='Bearer '+await auth.currentUser.getIdToken();}catch(cause){if(['auth/user-token-expired','auth/id-token-expired','auth/user-disabled','auth/invalid-user-token','auth/user-not-found'].includes(cause.code)){const error=Error('Tu sesión ha caducado o fue revocada. Inicia sesión de nuevo.');error.status=401;invalidate();throw error;}throw cause;}const secret=sessionStorage.getItem(SECRET);if(secret)headers['X-RPT-Session']=secret;}
 if(FIREBASE_APP_CHECK_SITE_KEY){const checks=await import(`${SDK}/firebase-app-check.js`);headers['X-Firebase-AppCheck']=(await checks.getToken(checks.getAppCheck(app))).token;}
 const response=await fetch(ENTERPRISE_CONFIG.apiBaseUrl.replace(/\/$/,'')+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(30000)});
 let data;try{data=await response.json();}catch(_){throw Error('La API no devolvió una respuesta válida.');}
 if(!response.ok){const error=Error(data.error||'La operación no se completó.');error.status=response.status;if(response.status===401)invalidate();throw error;}return data;
}
function remember(value){lastSession=value;window.__RPT_AUTH_SESSION__=value;window.dispatchEvent(new CustomEvent('rptAuthStateChanged'));return value;}
export function getSession(){return lastSession&&Date.parse(lastSession.expiresAt)>Date.now()?lastSession:null;}
export function can(grant){return getSession()?.permissions?.includes(grant)===true;}
export async function restoreSession(){
 await prepare();if(!auth.currentUser)return null;
 if(sessionStorage.getItem(SECRET)){try{return remember((await request('/session')).session);}catch(error){if(error.status===401){await authMod.signOut(auth);return null;}throw error;}}
 let device=localStorage.getItem(DEVICE);if(!device){device=crypto.randomUUID();localStorage.setItem(DEVICE,device);}
 const result=await request('/sessions',{method:'POST',body:{deviceId:device,label:navigator.userAgent.slice(0,180)}});sessionStorage.setItem(SECRET,result.secret);return remember(result.session);
}
const errors={'auth/wrong-password':'Usuario o contraseña incorrectos.','auth/user-not-found':'Usuario o contraseña incorrectos.','auth/invalid-credential':'Usuario o contraseña incorrectos.','auth/invalid-login-credentials':'Usuario o contraseña incorrectos.','auth/user-disabled':'La cuenta está suspendida. Consulta al administrador.','auth/too-many-requests':'Demasiados intentos. Espera unos minutos.','auth/network-request-failed':'No se pudo conectar con Firebase.','auth/operation-not-allowed':'El administrador debe habilitar correo y contraseña en Firebase.','auth/invalid-email':'Escribe un correo válido.'};
export async function login(identifier,password){await prepare();let attemptId;try{const resolved=await request('/auth/resolve',{method:'POST',body:{login:identifier},anonymous:true});attemptId=resolved.attemptId;await authMod.signInWithEmailAndPassword(auth,resolved.email,password);return await restoreSession();}catch(error){if(error.code&&attemptId)request('/auth/failure',{method:'POST',body:{attemptId},anonymous:true}).catch(()=>{});if(auth.currentUser&&!lastSession)await authMod.signOut(auth);throw Error(errors[error.code]||error.message);}}
export async function recover(identifier){await prepare();const {email}=await request('/auth/resolve',{method:'POST',body:{login:identifier},anonymous:true});try{await authMod.sendPasswordResetEmail(auth,email);}catch(error){if(!['auth/user-not-found','auth/invalid-email'].includes(error.code))throw Error(errors[error.code]||error.message);}return 'Si la cuenta existe, recibirás un correo para recuperar el acceso.';}
export async function elevate(password){await prepare();if(!auth.currentUser?.email)throw Error('Inicia sesión con tu cuenta administradora.');try{await authMod.reauthenticateWithCredential(auth.currentUser,authMod.EmailAuthProvider.credential(auth.currentUser.email,password));await auth.currentUser.getIdToken(true);return remember((await request('/sessions/elevate',{method:'POST',body:{}})).session);}catch(error){throw Error(errors[error.code]||error.message);}}
export async function logout(){try{if(auth?.currentUser&&sessionStorage.getItem(SECRET))await request('/logout',{method:'POST',body:{}});}catch(error){if(error.status!==401)sessionStorage.setItem('rptLogoutNoticeV6','La sesión se cerró en este navegador. No se pudo confirmar el cierre remoto; si lo necesitas, revoca sus sesiones desde administración cuando recuperes la conexión.');}finally{lastSession=null;window.__RPT_AUTH_SESSION__=null;sessionStorage.removeItem(SECRET);channel?.postMessage('logout');if(auth)await authMod.signOut(auth);}}
export async function validateSession(){return remember((await request('/session')).session);}
window.RPTEnterprise=Object.freeze({can,request,getSession,configured,logout});
