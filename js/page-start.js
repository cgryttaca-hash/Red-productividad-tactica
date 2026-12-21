// El indicador pertenece al documento, fuera del body que ocultan los controles de acceso.
(()=>{
 if(window.RPTPageLoad)return;
 const base=new URL('../',document.currentScript.src);
 const root=document.documentElement;
 const page=root.dataset.page||(location.pathname.includes('/consulta/')?'consulta':location.pathname.split('/').pop().replace('.html','')||'index');
 // Se registra antes del arranque de los módulos, incluso en la aplicación instalada.
 addEventListener('keydown',e=>{
  if(!e.ctrlKey||e.altKey||e.shiftKey||e.metaKey||!(e.code==='KeyQ'||e.key?.toLowerCase()==='q'))return;
  const pause=page==='pausa';
  if(!pause&&!window.RPTPresentation?.paused?.()){
   if(page!=='login')return;
   try{if(!JSON.parse(localStorage.getItem('rptSharedScreenV1'))?.config?.timer?.lock)return}catch{return}
  }
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(pause){
   if(window.RPTPresentation?.requestControl)window.RPTPresentation.requestControl();
   else window.rptControlRequested=true;
   return;
  }
  // Abrir aparte conserva el trabajo de la pantalla actual y separa el contexto móvil.
  window.open(new URL('pausa.html#validar',base).href,'_blank','noopener,noreferrer');
 },true);
 const labels={login:'Preparando el acceso',index:'Preparando el centro operativo',eventos:'Cargando Agenda de Eventos',minuta:'Preparando la Minuta',agenda_movil:'Abriendo Agenda Móvil',administracion:'Abriendo la administración',informacion:'Consultando información',control:'Abriendo las herramientas',calendario:'Preparando el calendario',consulta:'Preparando la consulta',pausa:'Comprobando disponibilidad',minuta_compartir:'Preparando la vista previa',usuarios:'Cargando usuarios',recuperacion:'Comprobando la versión'};
 const explicit=new Set(['login','index','eventos','minuta','agenda_movil','administracion','informacion','control','calendario','consulta']);
 const sheet=document.createElement('style');
 sheet.textContent=`
 html > #rptPagePreloader{box-sizing:border-box;position:fixed;inset:0;z-index:95000;display:grid!important;place-items:center;padding:24px;overflow:auto;background:radial-gradient(ellipse at 50% 39%,#193b57,#10283F 60%);font:500 15px/1.5 system-ui,sans-serif;text-align:center;color:#fff;visibility:visible}
 html > #rptPagePreloader[hidden],#rptPagePreloader [hidden]{display:none!important}
 #rptPagePreloader .gold-stack{width:min(100%,380px);display:grid;justify-items:center;gap:17px}
 #rptPagePreloader .gold-mark{position:relative;display:grid;place-items:center;width:84px;height:84px;margin:0 0 7px}
 #rptPagePreloader .gold-mark::before,#rptPagePreloader .gold-mark::after{content:"";position:absolute;inset:0;border-radius:50%;border:2px solid #b99b623b}
 #rptPagePreloader .gold-mark::after{border-color:#B99B62 #edd39c transparent transparent;animation:rptGoldTurn 1.5s linear infinite}
 #rptPagePreloader .gold-mark svg{width:48px;height:48px}
 #rptPagePreloader .gold-kicker{font:650 10px/1.6 system-ui,sans-serif;letter-spacing:.18em;color:#e2c48d;text-transform:uppercase}
 #rptPagePreloader .gold-title{font:600 clamp(19px,4.6vw,24px)/1.25 system-ui,sans-serif;color:white;letter-spacing:-.02em}
 #rptPagePreloader .gold-track{width:min(76%,192px);height:3px;border-radius:4px;background:#ffffff1c;overflow:hidden}
 #rptPagePreloader .gold-track::before{content:"";display:block;width:44%;height:100%;background:linear-gradient(90deg,#B99B62,#ffe8b7,#B99B62);animation:rptGoldMove 1.5s ease-in-out infinite alternate}
 #rptPagePreloader .gold-help{font:400 15px/1.55 system-ui,sans-serif;color:#f1f6fc;margin:0}
 #rptPagePreloader button,#rptPagePreloader a{font:650 14px/1.45 system-ui,sans-serif;color:#f6dba3;cursor:pointer}
 #rptPagePreloader button{border:0;border-radius:9px;background:#f6dba3;color:#10283F;padding:12px 20px}
 #rptPagePreloader[data-error] .gold-mark::after{animation:none}
 @keyframes rptGoldTurn{to{transform:rotate(360deg)}}@keyframes rptGoldMove{to{transform:translateX(128%)}}
 @media(prefers-reduced-motion:reduce){#rptPagePreloader .gold-track::before,#rptPagePreloader .gold-mark::after{animation:none}}
 @media print{html > #rptPagePreloader{display:none!important}}`;
 document.head.append(sheet);
 const host=document.createElement('div');
 host.id='rptPagePreloader';host.setAttribute('role','status');host.setAttribute('aria-live','polite');
 host.innerHTML=`<div class="gold-stack"><span class="gold-mark" aria-hidden="true"><svg viewBox="96 72 352 352" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="23"><path d="M144 352V176Q144 140 180 140H328Q364 140 364 176V211M144 220H286M144 352Q144 382 178 382H222M194 112V165M294 112V165M186 268H222M186 312H206" stroke="#fff"/><g stroke="#B99B62"><circle cx="320" cy="318" r="82"/><path d="M320 274V318L351 337"/></g></svg></span><div class="gold-kicker">Red de Productividad Táctica</div><strong class="gold-title rpt-loading-text"></strong><span class="gold-track" role="progressbar" aria-label="Cargando"></span><p class="gold-help" hidden></p><button hidden type="button" id="rptPageRetry">Reintentar carga</button><a hidden id="rptPageRecover">Recuperar acceso</a></div>`;
 root.append(host);
 const get=s=>host.querySelector(s),retry=get('button'),recover=get('a'),error=get('p'),title=get('strong'),track=get('.gold-track');
 retry.onclick=()=>location.reload();recover.href=new URL('recuperar_acceso.htm',base);
 const guarded=()=>root.matches('.auth-pending,.maintenance-pending,.rp-wait,.mobile-redirecting');
 const label=labels[page]||'Preparando la página';
 let value={page,text:label,ready:false,error:'',warnings:[]},deadline,parsed=document.readyState!=='loading';
 function paint(){
  const problem=!!value.error;
  const busy=!problem&&(!parsed||!value.ready||guarded());
  host.hidden=!busy&&!problem;
  host.toggleAttribute('data-error',problem);
  const text=problem?'La carga se interrumpió':root.matches('.auth-pending')?'Validando la sesión':value.ready&&guarded()?'Comprobando disponibilidad':value.text;
  if(title.textContent!==text)title.textContent=text;
  track.hidden=problem;error.hidden=retry.hidden=recover.hidden=!problem;
  error.textContent=value.error;
  if(!busy){clearTimeout(deadline);deadline=null}
  else if(!deadline)deadline=setTimeout(()=>window.RPTPageLoad.fail('La carga está tardando demasiado. Puedes reintentar sin borrar los datos guardados.'),20000);
 }
 function set(changes){value={...value,...changes};paint();window.dispatchEvent(new CustomEvent('rptPageLoadChanged',{detail:value}))}
 window.RPTPageLoad=Object.freeze({get state(){return value},begin(text){set({text,ready:false,error:''})},ready(){set({ready:true,error:'',text:label})},fail(text='No se pudo iniciar la página. Puedes reintentar o recuperar el acceso.'){set({ready:false,error:String(text)})}});
 function warning(event){
  const node=event.target,resource=node?.src||node?.href;
  let name='Un proceso secundario no terminó correctamente.';
  if(resource)try{name='No se pudo cargar '+new URL(resource,location.href).pathname.split('/').pop()+'.'}catch{}
  value={...value,warnings:[...value.warnings,name].slice(-5)};
  window.dispatchEvent(new CustomEvent('rptPageResourceWarning',{detail:{message:name}}));
 }
 window.addEventListener('error',warning,true);window.addEventListener('unhandledrejection',warning);
 const guards=new MutationObserver(paint);
 function watch(){guards.observe(root,{attributes:true,attributeFilter:['class']});paint()}
 function loaded(){parsed=true;if(!explicit.has(page))window.RPTPageLoad.ready();else paint()}
 watch();
 if(parsed)loaded();else document.addEventListener('DOMContentLoaded',loaded,{once:true});
 addEventListener('pagehide',()=>{clearTimeout(deadline);deadline=null;guards.disconnect()});
 addEventListener('pageshow',e=>{if(e.persisted)watch()});
})();
