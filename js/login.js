import {configureFirstAdmin,needsFirstAdmin,getSession,login} from './local-auth.js';
const byId=id=>document.getElementById(id),navigation=window.RPTNavigation;
const destination=()=>navigation.safePage(new URLSearchParams(location.search).get('return'));
function message(text){byId('loginMessage').hidden=!text;byId('loginMessage').textContent=text;}
byId('loginContext').textContent=navigation.mobile()?'Acceso a Agenda Móvil':'Acceso al sistema';
byId('togglePassword').addEventListener('click',()=>{const field=byId('password'),visible=field.type==='password';field.type=visible?'text':'password';byId('togglePassword').textContent=visible?'Ocultar':'Mostrar';byId('togglePassword').setAttribute('aria-pressed',String(visible));byId('togglePassword').setAttribute('aria-label',visible?'Ocultar contraseña':'Mostrar contraseña');});
let first=false;
function showMode(){
  first=needsFirstAdmin();
  byId('setupConfirm').hidden=!first;
  byId('confirmFirstPassword').required=first;
  byId('password').autocomplete=first?'new-password':'current-password';
  byId('password').minLength=first?8:0;
  document.querySelector('.access-card h1').textContent=first?'Configurar este equipo':'Iniciar sesión';
  byId('loginContext').textContent=first?'Elige el usuario y la contraseña de la primera cuenta local.':'Acceso al sistema';
  byId('loginButton').textContent=first?'Crear cuenta e ingresar':'Ingresar al sistema';
}
window.addEventListener('storage',event=>{if(event.key==='rptAuthUsersV1')showMode();});
byId('loginForm').addEventListener('submit',async event=>{event.preventDefault();const button=byId('loginButton');if(button.disabled)return;button.disabled=true;byId('loginForm').setAttribute('aria-busy','true');button.textContent='Verificando…';message('');window.RPTPageLoad?.begin(first?'Configurando este equipo':'Validando tu acceso');try{if(first){
 if(byId('password').value!==byId('confirmFirstPassword').value)throw Error('Las contraseñas no coinciden.');
 await configureFirstAdmin(byId('username').value,byId('password').value);
 byId('confirmFirstPassword').value='';showMode();
 }await login(byId('username').value,byId('password').value);window.dispatchEvent(new CustomEvent('rpt:work-saved',{detail:{formId:'loginForm'}}));window.RPTPageLoad?.begin('Abriendo tu espacio');location.replace(destination());}catch(error){window.RPTPageLoad?.ready();message(error.message||'No fue posible iniciar sesión.');}finally{button.disabled=false;button.textContent=first?'Crear cuenta e ingresar':'Ingresar al sistema';byId('loginForm').removeAttribute('aria-busy');}});
async function initialize(){try{showMode();const revoked=localStorage.getItem('rptRevokedMessageV1');if(revoked){message(revoked);localStorage.removeItem('rptRevokedMessageV1');}if(getSession()){window.RPTPageLoad?.begin('Restaurando tu sesión');location.replace(destination());return;}byId('username').focus();}catch(error){message(error.message||'No fue posible preparar el acceso.');}window.RPTPageLoad?.ready();}
initialize();
