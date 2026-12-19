import {subscribe,connect} from './maintenance-client.js';
import {isBlocked,stateOf} from './maintenance-state.js';
import {syncAccess} from './site-access.js';
const page=document.documentElement.dataset.maintenancePage||'';let current,timer,disposed=false;
const release=()=>document.documentElement.classList.remove('maintenance-pending');
function check(){
 clearTimeout(timer);if(disposed||!page)return;const item=current?.pages?.[page];
 if(isBlocked(item)){const query=new URLSearchParams({page,return:location.pathname.split('/').pop()||'index.html'});location.replace('mantenimiento.html?'+query);return;}
 syncAccess(page,current?.siteControl);
 release();if(stateOf(item)==='scheduled')timer=setTimeout(check,Math.min(2147483647,Math.max(1,Date.parse(item.startsAt)-Date.now())));
}
function start(){
 // Mientras llega la primera lectura, no revelar la ventana por un cambio de foco.
 let waiting=['eventos','minuta','agenda_movil','agendas','index'].includes(page)&&navigator.onLine;
 const onFocus=()=>{if(!waiting)check();};
 const finish=()=>{waiting=false;check();};
 subscribe(state=>{current=state.config;if(current||state.error||!waiting)finish();});
 const visibility=setTimeout(finish,8000);
 connect().catch(finish).finally(()=>clearTimeout(visibility));
 window.addEventListener('online',()=>connect().catch(()=>{}));window.addEventListener('focus',onFocus);document.addEventListener('visibilitychange',()=>{if(!document.hidden)onFocus();});
 window.addEventListener('pagehide',()=>{disposed=true;clearTimeout(timer);clearTimeout(visibility);});
 window.addEventListener('pageshow',event=>{if(event.persisted){disposed=false;check();connect().catch(()=>{});}});
}
if(!page)release();
else if(!document.documentElement.classList.contains('auth-pending'))start();
else {
 const observer=new MutationObserver(()=>{
  if(document.documentElement.classList.contains('auth-pending'))return;
  observer.disconnect();start();
 });
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
}
