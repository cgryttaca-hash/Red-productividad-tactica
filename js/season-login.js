// Capa exclusivamente visual. El formulario y su arranque pertenecen a login.js.
import {season,seasonView,visible,dateNow,months,addDays} from './presentation-model.js';
import {parseBogota} from './maintenance-state.js';
import {landscape} from './season-art.js';
import {palette,days,loginLocalKey,readLoginLocal} from './season-design.js';

const originals=new WeakMap();
export function paintLogin(shell,c,day=dateNow()){
 const current=seasonView(season(c,day));
 const active=current?.show&&current.month>=1&&current.month<=12&&c.loginSeason!==false&&
  c.seasonArt!==false&&visible(c,'art')&&visible(c,'banners');
 let panel=shell.querySelector('.corp-login-intro');
 if(!active){
  const original=originals.get(shell);
  if(original)panel.replaceWith(original);
  originals.delete(shell);
  for(const key of ['month','loginSeason','motion','intensity'])delete shell.dataset[key];
  for(const key of ['--base','--shine','--tint','--pop'])shell.style.removeProperty(key);
  return;
 }
 const n=current.month;
 const motion=c.animations===false||c.loginMotion===false||current.effect==='none'?'off':c.animationMode==='entry'?'entry':'continuous';
 if(!originals.has(shell)||shell.dataset.month!==String(n)){
  const next=panel.ownerDocument.createElement('aside');
  next.className='corp-login-intro';
  next.innerHTML='<div class="login-identity"><img src="assets/agenda-brand/logo-symbol-dark.svg" alt="" width="34" height="34"><span>Red de Productividad Táctica</span></div>'+
   '<div class="login-greeting"><small></small><h2></h2><p></p></div>'+
   '<div class="login-landscape" aria-hidden="true">'+landscape(n)+'</div>';
  if(!originals.has(shell))originals.set(shell,panel);
  panel.replaceWith(next);panel=next;
 }
 palette(shell,current);
 shell.dataset.loginSeason='on';shell.dataset.motion=motion;
 shell.dataset.intensity=current.intensity==='soft'?'soft':'normal';
 const text=(selector,value)=>{
  const el=panel.querySelector(selector);
  if(el.textContent!==value)el.textContent=value;
 };
 text('small',months[n-1]);
 text('h2',current.name);
 const custom=[current.title!==current.name?current.title:'',current.subtitle].filter(Boolean);
 text('p',custom.join(' · ')||days[n]);
}
async function init(){
 const shell=document.querySelector('.access-shell');
 if(!shell)return;
 const {state,observe,start}=await import('./presentation-store.js');
 let timer;
 const refresh=()=>{
  clearTimeout(timer);
  if(document.hidden)return;
  try{
   const local=readLoginLocal(state.version);
   const day=dateNow();
   paintLogin(shell,local?{...state.config,...local}:state.config,day);
   timer=setTimeout(refresh,Math.max(1000,parseBogota(addDays(day,1)+'T00:00')-Date.now()+50));
  }catch{/* Una configuración no disponible conserva el último panel válido. */}
 };
 observe(refresh);
 addEventListener('storage',e=>{
  if(!e.key||e.key===loginLocalKey||e.key.startsWith('rptSeason106:applied:'))refresh();
 });
 document.addEventListener('visibilitychange',()=>{
  shell.toggleAttribute('data-paused',document.hidden);refresh();
 });
 addEventListener('pagehide',()=>clearTimeout(timer));
 addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 if(navigator.onLine)void start();
}
if(document.documentElement.dataset.page==='login')init().catch(()=>{});

// Copia inerte del mismo diseño, sin scripts, acciones de formulario ni valores de usuario.
export async function previewLogin(c){
 const r=await fetch(new URL('../login.html',import.meta.url));
 if(!r.ok)throw Error('No se pudo cargar el diseño de acceso.');
 const main=new DOMParser().parseFromString(await r.text(),'text/html').querySelector('main.access-shell');
 if(!main)throw Error('No se encontró el panel de acceso.');
 paintLogin(main,c);
 main.inert=true;
 for(const field of main.querySelectorAll('input,button')){
  field.disabled=true;field.removeAttribute('name');field.removeAttribute('value');
  field.setAttribute('autocomplete','off');
 }
 const dialog=document.createElement('dialog');
 dialog.className='full-preview login-preview';dialog.setAttribute('aria-label','Vista previa de inicio de sesión');
 dialog.innerHTML='<div class="preview-top"><strong>Vista previa · Inicio de sesión</strong><button type="button" class="rp-btn">Cerrar vista previa</button></div>';
 const frame=document.createElement('iframe');
 frame.setAttribute('sandbox','allow-same-origin');frame.title='Diseño de inicio de sesión';frame.tabIndex=-1;
 frame.style.cssText='display:block;border:0;width:100%;height:calc(90dvh - 70px)';
 frame.srcdoc='<!doctype html><html lang="es" class="rpt-corporate-611" data-page="login"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="css/login-critical.css"><body>'+main.outerHTML+'</body></html>';
 dialog.append(frame);document.body.append(dialog);
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.onclose=()=>dialog.remove();dialog.showModal();
}
