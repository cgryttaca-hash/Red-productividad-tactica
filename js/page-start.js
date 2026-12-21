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
 html > #rptPagePreloader{box-sizing:border-box;position:fixed;inset:0;z-index:95000;display:grid!important;place-items:center;padding:22px;overflow:auto;background:#f5f8fb;color:#10283f;font:500 14px/1.45 "Segoe UI",system-ui,sans-serif;visibility:visible}
 html > #rptPagePreloader[hidden],#rptPagePreloader [hidden]{display:none!important}
 #rptPagePreloader .load-content{width:min(100%,324px);display:grid;gap:16px;animation:rptEnter .18s ease-out .16s backwards}
 #rptPagePreloader .load-brand{display:flex;align-items:center;justify-content:center;gap:14px}
 #rptPagePreloader svg{width:49px;height:49px;flex:none}
 #rptPagePreloader .clock-hand{transform-origin:33px 33px;animation:rptHand 2.4s linear infinite}
 #rptPagePreloader .load-brand span{display:block;font:650 10px/1.6 "Segoe UI",system-ui,sans-serif;letter-spacing:.09em;color:#51677a;text-transform:uppercase}
 #rptPagePreloader .rpt-loading-text{display:block;font:600 clamp(16px,3vw,19px)/1.4 "Segoe UI",system-ui,sans-serif;color:#10283f;letter-spacing:-.02em}
 #rptPagePreloader .load-track{background:#dce4eb;height:3px;border-radius:3px;overflow:hidden}
 #rptPagePreloader .load-track::after{content:"";display:block;width:44%;height:100%;border-radius:3px;background:linear-gradient(90deg,#b99b62,#e1bd7f,#b99b62);animation:rptSlide 1.35s ease-in-out infinite}
 #rptPagePreloader .gold-help{font:400 15px/1.5 "Segoe UI",system-ui,sans-serif;text-align:center;color:#364c60;margin:0}
 #rptPagePreloader button,#rptPagePreloader a{font:650 14px/1.45 "Segoe UI",system-ui,sans-serif;color:#153c59;text-align:center;cursor:pointer}
 #rptPagePreloader button{border:0;border-radius:9px;background:#10283f;color:white;padding:12px 20px}
 #rptPagePreloader[data-error] *{animation:none}
 @keyframes rptEnter{from{opacity:0;transform:translateY(3px)}}
 @keyframes rptHand{to{transform:rotate(360deg)}}
 @keyframes rptSlide{from{transform:translateX(-102%)}to{transform:translateX(230%)}}
 @media(prefers-reduced-motion:reduce){#rptPagePreloader *,#rptPagePreloader .load-track::after{animation:none!important}}
 @media print{html > #rptPagePreloader{display:none!important}}`;
 document.head.append(sheet);
 const host=document.createElement('div');
 host.id='rptPagePreloader';host.setAttribute('role','status');host.setAttribute('aria-live','polite');
 host.innerHTML=`<div class="load-content">
  <div class="load-brand">
   <svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6" aria-hidden="true">
    <g stroke="#10283f"><path d="M17 39H8a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4h25a4 4 0 0 1 4 4v6M4 16h33M12 3v8M29 3v8M11 23h3M20 23h1M11 30h3"/></g>
    <g stroke="#b99b62"><circle cx="33" cy="33" r="11"/><path d="M33 33l4 2"/><path class="clock-hand" d="M33 33v-7"/></g>
   </svg>
   <div><span>Red de Productividad Táctica</span><strong class="rpt-loading-text"></strong></div>
  </div>
  <span class="load-track" role="progressbar" aria-label="Cargando"></span>
  <p class="gold-help" hidden></p><button hidden type="button" id="rptPageRetry">Reintentar carga</button><a hidden id="rptPageRecover">Recuperar acceso</a>
 </div>`;
 root.append(host);
 const get=s=>host.querySelector(s),retry=get('button'),recover=get('a'),error=get('p'),title=get('strong'),track=get('.load-track');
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
  if(error.textContent!==value.error)error.textContent=value.error;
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
