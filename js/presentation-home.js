import {state,observe,isOwner} from './presentation-store.js';
import {visible,season,dateNow,addDays,timerOn,escapeHTML as esc,photo} from './presentation-model.js';
import {tick} from './presentation-view.js';
import {readLocal,paint,storageKey} from './season-design.js';
const $=selector=>document.querySelector(selector),notices=$('#rpNotices');
const admin=()=>window.RPTNavigation?.session()?.role==='admin';
const hours=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'America/Bogota'});
const hour=now=>Number(hours.format(now));
let previous='';
function birthdays(c,day,now){
 notices.replaceChildren();if(!visible(c,'birthdays')||!state.peopleReady)return;
 const tomorrow=addDays(day,1);
 const receipt='rptBdayDismissed';
 let seen=[];
 try{const record=JSON.parse(localStorage.getItem(receipt));if(record?.day===day)seen=record.ids}catch{}
 for(const p of state.people){
  const today=p.date===day.slice(5);
  if(!today&&(p.date!==tomorrow.slice(5)||hour(now)<14)||seen.includes(p.id))continue;
  const item=document.createElement('article');item.className='rp-birthday';
  item.innerHTML=`${photo(p.image)?`<img alt="" src="${photo(p.image)}">`:`<span aria-hidden="true">${esc(p.name[0].toUpperCase())}</span>`}<div><strong>¡${today?'Hoy':'Mañana'} está de cumpleaños ${esc(p.name)}!</strong><p>${today?'¡Feliz cumpleaños! Que disfrutes de un día muy especial.':'Prepara tu felicitación para mañana.'}</p></div><button aria-label="Cerrar aviso de ${esc(p.name)}" type="button">×</button>`;
  item.querySelector('button').onclick=()=>{seen.push(p.id);item.remove();try{localStorage.setItem(receipt,JSON.stringify({day,ids:seen}))}catch{}};
  notices.append(item);
 }
}
let reminder='',clockTimer,playedHere='';
function forSession(c,day){
 if(c.animationMode!=='entry'||c.animations===false||c.seasonArt===false)return c;
 const item=season(c,day),login=window.RPTNavigation?.session()?.loginAt;
 if(!item?.show||!login||item.effect==='none'||!visible(c,'art')||!visible(c,'banners'))return c;
 const signature=[login,item.month,item.effect].join('/');
 if(playedHere===signature)return c;
 try{
  if(sessionStorage.getItem('rptSeasonEntry')===signature)return {...c,animations:false};
  sessionStorage.setItem('rptSeasonEntry',signature);
 }catch{}
 playedHere=signature;
 return c;
}
function render(force=false){
 const now=Date.now(),day=dateNow(now),shared=state.config;
 const auth=admin();
 const hash=[day,state.online,state.version,auth,isOwner()&&(shared.adminAudience==='owner'||shared.calendarAudience==='owner'),timerOn(shared.timer,now)].join('|');
 if(force||hash!==previous){
  previous=hash;
  const local=auth&&readLocal('applied',state.version);

  const view=local?{...shared,...local}:shared;
  const c={...view,visible:{...view.visible,documents:state.online&&shared.visible.documents!==false},access:{...view.access,documents:shared.access.documents!==false}};
  paint(document.querySelector('.rpt-portal'),forSession(c,day),{admin:auth,owner:isOwner(),day,now});
  $('#seasonLocal').hidden=!local;
 }
 const key=[day,hour(now)>=14,state.peopleReady,state.peopleVersion,visible(shared,'birthdays')].join('|');
 if(key!==reminder){reminder=key;birthdays(shared,day,now)}
 clearTimeout(clockTimer);
 if(!document.hidden)clockTimer=setTimeout(pulse,timerOn(shared.timer,now)?1000:60010-now%60000);
}
function pulse(){if(!document.hidden){tick();render()}}
$('#seasonLocal').onclick=()=>{localStorage.removeItem(storageKey('applied'));render(true)};
function showStatus(){
 const node=$('#homeNetwork'),update=$('#homeUpdate'),phase=window.__RPT_UPDATE_STATE__?.phase;
 const network=!navigator.onLine?'Sin conexión':state.online?'En línea':state.error?'Conexión pendiente':'';
 const text=({available:'Actualización pendiente',detected:'Nueva versión',downloading:'Descargando versión',verifying:'Verificando versión',error:'Revisar actualización'})[phase]||'';
 if(node.textContent!==network)node.textContent=network;
 node.hidden=!network;node.dataset.live=String(navigator.onLine&&state.online);
 if(update.textContent!==text)update.textContent=text;
 update.hidden=!text;
}
observe(()=>{showStatus();render()});
addEventListener('rptUpdateState',showStatus);
addEventListener('offline',showStatus);
addEventListener('online',showStatus);
addEventListener('storage',e=>{
 if(e.key==='rptBdayDismissed'){reminder='';render()}
 if(e.key===storageKey('applied'))render(true);
});
addEventListener('online',()=>render(true));
addEventListener('pageshow',e=>{if(e.persisted)render(true)});
function visibility(){
 document.querySelector('.rpt-portal').toggleAttribute('data-suspended',document.hidden);
 render();
}
document.addEventListener('visibilitychange',visibility);
if(document.hidden)visibility();
window.RPTPageLoad?.ready();
