import {firebase,call,leave,fill} from './cloud.js';
const $=id=>document.getElementById(id),form=$('entry'),message=m=>fill('loginNotice',m);
window.RPTPageLoad?.ready();
message(sessionStorage.rpt101Reason||'');delete sessionStorage.rpt101Reason;
let busy=false;
function changeRequired(){
 $('firstChange').hidden=false;$('standardLogin').hidden=true;
 $('loginHeading').textContent='Elige tu contraseña';
 $('loginIntro').textContent='Cambia la clave temporal para abrir el sistema.';
 $('password').required=false;$('username').required=false;
 $('initialSecret').required=$('newSecret').required=$('confirmSecret').required=true;
 $('initialSecret').focus();message('');
}
async function submit(reset){
 if(busy)return;
 const change=!$('firstChange').hidden;
 const id=$('username').value.trim();
 if(!change&&!$('username').reportValidity())return;
 if(!reset&&!form.reportValidity())return;
 if(reset&&!id.includes('@'))return message('Para recuperar la contraseña, escribe el correo de la cuenta o solicita una clave temporal al administrador.');
 const pw=$('password').value;$('password').value='';$('password').type='password';$('showPass').textContent='Mostrar';
 busy=true;const controls=[...form.querySelectorAll('button')];controls.forEach(el=>el.disabled=true);
 message('Comprobando conexión…');
 let entered=false;
 try{
  if(change){
   if($('newSecret').value!==$('confirmSecret').value)return message('Las contraseñas nuevas no coinciden.');
   const data={current:$('initialSecret').value,password:$('newSecret').value};
   for(const key of ['initialSecret','newSecret','confirmSecret'])$(key).value='';
   const {reauth}=await import('./cloud.js');await reauth(data.current);
   await call('changePassword',data);
   return await leave('Firebase confirmó el cambio. Ingresa con tu nueva contraseña.',false);
  }
  await call(reset?'resetRequested':'loginAttempt',{},true);
  const {authMod,auth}=await firebase();
  if(reset){await authMod.sendPasswordResetEmail(auth,id);message('Si la cuenta existe, recibirás las instrucciones por correo.');return}
  sessionStorage.removeItem('rpt101Grant');
  const email=id.includes('@')?id:(await call('resolveLogin',{username:id,password:pw},true)).email;
  await authMod.signInWithEmailAndPassword(auth,email,pw);entered=true;
  const info=await call('boot');
  if(info.resetRequired)return changeRequired();
  const target=new URLSearchParams(location.search).get('return');
  const allowed=['agenda_movil','eventos','minuta','agendas','calendario','cumpleanos'];
  location.replace(!info.locked&&allowed.includes(target)&&info.states?.[target]==='open'?target+'.html':'index.html');
 }catch(e){
  if(entered){const {auth,authMod}=await firebase();await authMod.signOut(auth).catch(()=>{})}
  if(!entered&&!reset&&!change)call('loginFailed',{},true).catch(()=>{});
  if(e.status===404||(!e.code&&!e.status))message('Servicio de acceso no disponible. Verifica la conexión y que el administrador haya activado rptPortal en Firebase.');
  else if(e.status)message(e.message);
  else message(change?'Revisa la clave temporal. Si ha caducado, inicia sesión otra vez.':'No se pudo validar la cuenta. Revisa el usuario y la contraseña.');
 }finally{busy=false;controls.forEach(el=>el.disabled=false)}
}
form.addEventListener('submit',e=>{e.preventDefault();submit(false)});
$('resetPassword').onclick=()=>submit(true);
$('cancelInitial').onclick=()=>leave('',false);
$('showPass').onclick=()=>{const el=$('password');el.type=el.type==='text'?'password':'text';$('showPass').textContent=el.type==='text'?'Mostrar':'Ocultar'};
