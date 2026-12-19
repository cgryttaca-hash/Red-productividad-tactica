import {windows,controls} from './site-control.js';
import {connect} from './maintenance-client.js';

const root=document.documentElement;
let closed=null,access=controls(),styles;
function installStyles(){
  if(styles)return;
  styles=document.createElement('style');
  styles.textContent=`
    html [data-rpt-unavailable],html [data-rpt-unavailable][data-home-access]{display:none!important}
    html[data-rpt-closed] {overflow:hidden!important}
    html[data-rpt-closed] body > :not(#rptClosedModule):not(#pwaUpdateNotice){visibility:hidden!important;pointer-events:none!important}
    html[data-rpt-closed] body > :not(#rptClosedModule) *{visibility:hidden!important}
    html[data-rpt-closed] body #rptClosedModule {
      position:fixed;inset:0;margin:auto;box-sizing:border-box;z-index:94000;
      width:min(440px,calc(100% - 32px));padding:clamp(18px,5vw,32px);
      background:#fff;color:#10283f;border:1px solid #d3e1eb;border-radius:18px;
      box-shadow:0 18px 54px #10283f1a;text-align:center;font:15px/1.55 Inter,system-ui,sans-serif;
    }
    #rptClosedModule::backdrop{background:#eef4f9}
    #rptClosedModule h2 {margin:12px 0 6px;color:#10283f;font:650 23px/1.22 Inter,system-ui,sans-serif}
    #rptClosedModule p {margin:0 0 14px;color:#405c72}
    #rptClosedModule button,#rptClosedModule a{display:inline-flex;align-items:center;justify-content:center;min-height:42px;margin:4px;padding:9px 14px;border-radius:9px;cursor:pointer;background:#143552;color:white;font:600 14px/1.4 Inter,system-ui,sans-serif;text-decoration:none}
    #rptClosedModule button {background:#eff5f9;color:#143552;border:1px solid #b6cbdc}
    @media print {html[data-rpt-closed] body * {display:none!important}}
  `;
  document.head.append(styles);
}
function screen(page){
  if(access.enabled[page]!==false){
    if(closed){closed.close();closed.remove();closed=null;delete root.dataset.rptClosed;}
    return;
  }
  if(closed)return;
  installStyles();
  root.dataset.rptClosed=page;
  closed=document.createElement('dialog');
  closed.id='rptClosedModule';
  closed.setAttribute('aria-labelledby','closedModuleTitle');
  closed.innerHTML='<svg width="32" height="32" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="#996d32" stroke-width="1.7"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/></svg><h2 id="closedModuleTitle"></h2><p>Esta ventana está desactivada. Volverá a estar disponible cuando la administración la habilite.</p><button type="button">Comprobar</button><p role="status"></p>';
  closed.querySelector('h2').textContent=windows[page];
  closed.addEventListener('cancel',event=>event.preventDefault());
  closed.querySelector('button').addEventListener('click',async event=>{
    const button=event.currentTarget,msg=closed.querySelector('[role=status]');
    button.disabled=true;msg.textContent='Comprobando disponibilidad…';
    try{await connect();msg.textContent='La ventana sigue desactivada.';}
    catch{msg.textContent='No se pudo confirmar el estado. Se mantiene la última configuración.';}
    finally{button.disabled=false;}
  });
  if(!window.RPTNavigation?.mobile()){
    const link=document.createElement('a');link.href='index.html';link.textContent='Volver al inicio';
    link.addEventListener('click',event=>{
      if(window.RPTUpdateGuard?.reasons().length&&!confirm('Hay trabajo pendiente. Si sales ahora podrías perder los cambios. ¿Volver al inicio?'))event.preventDefault();
    });
    closed.querySelector('button').after(link);
  }
  document.body.append(closed);
  closed.showModal();
}
export function syncAccess(page,raw){
  access=controls(raw);
  for(const [key,on] of Object.entries(access.enabled)){
    const blocked=!on;
    root.classList.toggle('rpt-off-'+key,blocked);
    if(blocked)installStyles();
    for(const link of document.querySelectorAll('a[href]')){
      if(link.origin===location.origin&&link.pathname.split('/').pop()===key+'.html')link.toggleAttribute('data-rpt-unavailable',blocked);
    }
  }
  if(page==='index'){
    const nav=document.querySelector('.corp-home-accesses');
    if(nav){
      const count=nav.querySelectorAll('[data-home-access]:not([data-rpt-unavailable])').length;
      nav.dataset.visible=String(count);
      let msg=document.getElementById('rptNoWindows');
      if(!count&&!msg){
        msg=document.createElement('p');msg.id='rptNoWindows';msg.textContent='Por el momento no hay módulos disponibles.';nav.after(msg);
      }
      if(msg)msg.hidden=count>0;
    }
  }
  screen(page);
}
// Incluye los accesos de teclado cuando la ventana ya estaba abierta.
window.addEventListener('keydown',event=>{
  if(!closed)return;
  if(closed.contains(event.target)&&!event.ctrlKey&&!event.metaKey){event.stopPropagation();return;}
  if(event.key==='Tab'||event.key==='Enter')return;
  event.stopImmediatePropagation();
  if(event.ctrlKey&&['p','q','a'].includes(event.key.toLowerCase()))event.preventDefault();
},true);

