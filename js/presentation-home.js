import {state,observe,isOwner} from './presentation-store.js';
import {visible,enabled,season,specialOn,dateNow,addDays,months,timerOn,escapeHTML as esc,photo} from './presentation-model.js';
import {card,tick} from './presentation-view.js';
const $=selector=>document.querySelector(selector),notices=$('#rpNotices'),banner=$('#rpBanners'),logo=$('.corp-brand img'),originalLogo=logo.getAttribute('src');
const admin=()=>window.RPTNavigation?.session()?.role==='admin';
const shown=(el,yes)=>{if(el)el.toggleAttribute('data-rp-hidden',!yes)};
const cards=['events','minutes','mobile','calendar','admin'];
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
function render(force=false){
 const now=Date.now(),c=state.config,day=dateNow(now),time=timerOn(c.timer,now);
 const signature=[day,hour(now)>=14,time,state.version,state.peopleVersion,state.peopleReady,state.owner,state.online,admin()].join(',');
 if(!force&&signature===previous)return;
 previous=signature;
 const allowed=t=>t==='owner'?isOwner()&&admin():t==='admin'?admin():true;
 for(const key of cards){
  const el=$('[data-rp-card="'+key+'"]');
  let show=visible(c,key)&&enabled(c,key)&&visible(c,'buttons');
  if(key==='calendar')show=show&&c.calendar&&allowed(c.calendarAudience);
  if(key==='admin')show=show&&admin()&&visible(c,'tools')&&allowed(c.adminAudience);
  shown(el,show);
 }
 for(const link of document.querySelectorAll('.corp-home-access:not([data-rp-card])')){
  const key='link_'+link.getAttribute('href');shown(link,visible(c,'buttons')&&visible(c,key));
 }
 shown($('.corp-home-intro'),visible(c,'intro'));shown($('.corp-clock'),visible(c,'clock'));
 shown(logo,visible(c,'logo'));logo.src=photo(c.logo)||originalLogo;
 for(const icon of document.querySelectorAll('.corp-home-icon,.corp-home-order,.corp-home-card-bottom img'))shown(icon,visible(c,'art'));
 const parts=[],art=visible(c,'art'),current=season(c,day);
 if(visible(c,'banners')){
  if(current?.show)parts.push(card(current,{art,label:current.name===current.title?months[current.month-1]:current.name}));
  if(visible(c,'specials'))for(const item of c.specials)if(specialOn(item,day,true))parts.push(card(item,{art,label:'Fecha especial'}));
 }
 if(time)parts.push(card(c.timer,{art,time:true}));
 banner.innerHTML=parts.join('');birthdays(c,day,now);tick();
}
$('[data-rp-card="admin"]').addEventListener('click',async e=>{
 e.preventDefault();
 if(!admin()||!enabled(state.config,'admin'))return;
 (await import('./admin-modal.js')).openAdministrationAccess();
});
observe(()=>render(true));
addEventListener('storage',e=>{if(e.key==='rptBdayDismissed')render(true)});
setInterval(()=>{render();tick()},1000);
document.addEventListener('visibilitychange',()=>render(true));
