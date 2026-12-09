(function(){
 if(window.RPTPageLoad)return;
 const page=document.documentElement.dataset.page||location.pathname.split('/').pop().replace('.html','')||'index';
 const labels={login:'Validando acceso',index:'Preparando centro operativo',eventos:'Cargando Agenda de Eventos',minuta:'Cargando Minuta',agenda_movil:'Cargando Agenda Móvil',administracion:'Validando acceso administrativo'};
 let value={page,text:labels[page]||'Preparando página',ready:false,error:'',warnings:[]},deadline;
 const guarded=()=>document.documentElement.matches('.auth-pending,.maintenance-pending');
 const notify=()=>{paint();window.dispatchEvent(new CustomEvent('rptPageLoadChanged',{detail:value}));};
 function armDeadline(){clearTimeout(deadline);if(value.ready&&!guarded())return;deadline=setTimeout(()=>{
  if(value.ready&&!guarded())return;
  window.RPTPageLoad.fail('La página no terminó de iniciar. Puedes reintentar o abrir Recuperar acceso; tus datos guardados se conservan.');
 },20000);}
 window.RPTPageLoad=Object.freeze({get state(){return value;},ready(){
  value={...value,ready:true,error:''};notify();armDeadline();
 },fail(text='No fue posible preparar esta página. Puedes reintentar o recuperar el acceso.'){
  clearTimeout(deadline);value={...value,ready:false,error:String(text)};notify();
 }});
 // Un recurso opcional no invalida un controlador que sí terminó de iniciar.
 function warning(event){
  const node=event.target,resource=node?.src||node?.href;
  let name='Un proceso secundario no terminó correctamente.';
  if(resource)try{name='No se pudo cargar '+new URL(resource,location.href).pathname.split('/').pop()+'.';}catch(_){}
  value={...value,warnings:[...value.warnings,name].slice(-5)};
  window.dispatchEvent(new CustomEvent('rptPageResourceWarning',{detail:{message:name}}));
 }
 window.addEventListener('error',warning,true);window.addEventListener('unhandledrejection',warning);
 const explicit=new Set(['login','index','eventos','minuta','agenda_movil','administracion','calendario','agenda_dia','metricas','empresas','indicadores','informacion']);
 function loaded(){if(!explicit.has(page))window.RPTPageLoad.ready();paint();}
 function paint(){
  if(!document.body)return;
  let host=document.getElementById('rptPagePreloader');
  if(!host){host=document.createElement('div');host.id='rptPagePreloader';host.setAttribute('role','status');host.setAttribute('aria-live','polite');document.documentElement.append(host);}
  if(host.dataset.enhanced)return;
  Object.assign(host.style,{position:'fixed',inset:'0',zIndex:'95000',background:'#10283f',color:'#fff',padding:'24px',font:'16px/1.6 Segoe UI,Arial,sans-serif'});
  host.hidden=value.ready&&!value.error&&!guarded();host.style.display=host.hidden?'none':'grid';host.style.placeItems='center';host.replaceChildren();
  const content=document.createElement('div');content.className='rpt-loading-content';
  const label=document.createElement('strong');label.className='rpt-loading-text';label.textContent=value.text;content.append(label);
  if(value.error){
   const error=document.createElement('p');error.className='rpt-loading-error';error.textContent=value.error;
   const button=document.createElement('button');button.id='rptPageRetry';button.type='button';button.textContent='Reintentar carga';button.addEventListener('click',()=>location.reload());
   const link=document.createElement('a');link.id='rptPageRecover';link.href='restablecer_6_1_1.htm';link.textContent='Recuperar acceso';link.style.color='#f2d7a5';
   content.append(error,button,link);
  }
  host.append(content);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loaded,{once:true});else loaded();
 const guards=new MutationObserver(()=>{paint();if(value.ready&&!guarded())clearTimeout(deadline);});guards.observe(document.documentElement,{attributes:true,attributeFilter:['class']});armDeadline();
 window.addEventListener('pagehide',()=>{clearTimeout(deadline);guards.disconnect();});
 window.addEventListener('pageshow',event=>{if(event.persisted){guards.observe(document.documentElement,{attributes:true,attributeFilter:['class']});armDeadline();paint();}});
})();
