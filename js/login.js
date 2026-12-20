import {firebase,call,leave,fill} from './cloud.js';
const $=id=>document.getElementById(id),form=$('entry'),message=m=>fill('loginNotice',m);
window.RPTPageLoad?.ready();
message(sessionStorage.rpt101Reason||'');delete sessionStorage.rpt101Reason;
async function submit(reset){
 const email=$('username').value.trim();
 if(!$('username').reportValidity())return;
 if(!reset&&!form.reportValidity())return;
 const controls=[...form.querySelectorAll('button')];controls.forEach(el=>el.disabled=true);message('Comprobando conexión…');
 let entered=false;
 try{
  await call(reset?'resetRequested':'loginAttempt',{},true);
  const {authMod,auth}=await firebase();
  if(reset){await authMod.sendPasswordResetEmail(auth,email);message('Si la cuenta existe, recibirás las instrucciones por correo.');return;}
  sessionStorage.removeItem('rpt101Grant');const pw=$('password').value;$('password').value='';
  await authMod.signInWithEmailAndPassword(auth,email,pw);entered=true;
  const info=await call('boot');
  const target=new URLSearchParams(location.search).get('return');
  const allowed=['agenda_movil','eventos','minuta','agendas','calendario','cumpleanos'];
  location.replace(!info.locked&&allowed.includes(target)&&info.states?.[target]==='open'?target+'.html':'index.html');
 }catch(e){
  if(entered){const {auth,authMod}=await firebase();await authMod.signOut(auth).catch(()=>{})}
  if(!entered&&!reset)call('loginFailed',{},true).catch(()=>{});
  message(e.status||!e.code&&!e.message.includes('Firebase')?e.message:reset?'No fue posible solicitar el correo. Comprueba la conexión.':'No se pudo validar el ingreso. Revisa tu correo y contraseña.');
 }finally{controls.forEach(el=>el.disabled=false)}
}
form.addEventListener('submit',e=>{e.preventDefault();submit(false)});
$('resetPassword').onclick=()=>submit(true);
$('showPass').onclick=()=>{const el=$('password');el.type=el.type==='text'?'password':'text';$('showPass').textContent=el.type==='text'?'Mostrar':'Ocultar'};
