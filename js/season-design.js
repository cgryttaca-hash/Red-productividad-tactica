import {landscape,decoration,signs} from './season-art.js';
// Las ilustraciones integradas no necesitan el lector de imágenes de Firebase.
function customImage(el,item){
 const source=item?.imageRef||item?.image||'';
 if(el.seasonSource===source&&source&&!el.hidden)return;
 const ticket=Symbol();el.seasonTicket=ticket;
 el.hidden=true;el.removeAttribute('src');
 if(!source)return;
 import('./season-images.js').then(({placeImage})=>{
  if(el.seasonTicket===ticket)placeImage(el,item);
 }).catch(()=>{}); // Se conserva la escena vectorial sin conexión.
}
import {visible,enabled,seasonView,season,specialOn,dateNow,months,timerOn,photo,themeColor} from './presentation-model.js';
import {card,tick} from './presentation-view.js';
export const storageKey=kind=>'rptSeason106:'+kind+':'+(window.RPTNavigation?.session()?.userId||'');
export function readLocal(kind,version){
 try{
  const data=JSON.parse(localStorage.getItem(storageKey(kind)));
  return data&&data.version===version&&Array.isArray(data.seasons)&&data.seasons.length===12?data:null;
 }catch{return null}
}
export function saveLocal(kind,c,version){
 const data={version,seasons:c.seasons,chosen:c.chosen,mode:c.mode,animations:c.animations,animationMode:c.animationMode,seasonArt:c.seasonArt};
 localStorage.setItem(storageKey(kind),JSON.stringify(data));
}
const days=['La programación y los servicios de tu jornada, en un solo lugar.','Nuevos comienzos, nuevos encuentros.','Celebremos los vínculos que nos unen.','Un mes para crecer juntos.','Nuevas ideas para cada encuentro.','Gracias por hacer posible cada jornada.','Tiempo de explorar nuevos horizontes.','Celebremos lo que nos une.','Aires de cambio para tus proyectos.','Cada encuentro fortalece nuestro equipo.','Una temporada llena de magia.','Encendamos las luces de fin de año.','Que cada encuentro encienda la alegría de esta Navidad.'];
const base=['#102e50','#122a56','#962c51','#185e55','#594271','#74324e','#105966','#26457a','#275465','#823647','#532860','#354563','#0f5144'];
const tints=['#3995bd','#73a4ed','#ff6882','#75c487','#bf8cf3','#ff8c85','#37bdc6','#ffb63a','#87cde7','#f9909c','#ff933b','#efa665','#5bc6a2'];
const highlights=['#ae7620','#b07517','#c72f57','#208253','#7449ad','#c44365','#087e8e','#2259a3','#14798a','#c4455d','#bc561d','#a95823','#bd3738'];
export function palette(el,s){
 const n=s?.month||0;
 const val={'--base':themeColor(s?.color||base[n]),'--shine':themeColor(s?.accent||'#ffda89'),'--tint':tints[n],'--pop':highlights[n]};
 for(const [k,v] of Object.entries(val))el.style.setProperty(k,v);
 el.dataset.month=n;
}
const show=(el,yes)=>el?.toggleAttribute('data-rp-hidden',!yes);
export function paint(root,c,{admin=false,owner=false,day=dateNow(),now=Date.now()}={}){
 const find=k=>root.querySelector(k),s=season(c,day),current=s?.show?seasonView(s):null,n=current?.month||0;
 palette(root,current);
 const art=visible(c,'art'),banners=visible(c,'banners'),intro=visible(c,'intro');
 const seasonal=!!current&&c.seasonArt!==false&&art&&banners;
 const animated=seasonal&&c.animations!==false&&current.effect!=='none';
 const mode=animated?(c.animationMode==='entry'?'entry':'continuous'):'off';
 if(root.dataset.motion!==mode)root.dataset.motion=mode;
 const allowed=t=>t==='owner'?owner&&admin:t==='admin'?admin:true;
 const logo=find('.corp-brand img');show(logo,visible(c,'logo'));
 const url=photo(c.logo)||'assets/agenda-brand/logo-symbol-dark.svg';
 if(logo.getAttribute('src')!==url)logo.src=url;
 show(find('.corp-clock'),visible(c,'clock'));
 const active=[];
 for(const link of root.querySelectorAll('.corp-home-access')){
  const key=link.dataset.rpCard||'link_'+link.getAttribute('href');
  let ok=visible(c,key)&&visible(c,'buttons')&&enabled(c,key);
  if(key==='calendar')ok=ok&&c.calendar&&allowed(c.calendarAudience);
  if(key==='admin')ok=ok&&admin&&visible(c,'tools')&&allowed(c.adminAudience);
  show(link,ok);link.classList.remove('short');
  if(ok)active.push(link);
  for(const node of link.querySelectorAll('.corp-home-icon,.season-stamp'))show(node,node.matches(".season-stamp")?seasonal:art);
  const mark=link.querySelector('.season-stamp');if(mark)mark.textContent=signs[n];
 }
 if(active.length===5)active.slice(3).forEach(el=>el.classList.add('short'));
 find('.corp-home-accesses').dataset.count=active.length;
 const hero=find('.season-head'),tag=find('.season-tag'),sub=find('.season-message');
 show(find('.corp-home-intro'),intro);show(hero,intro||banners&&!!current);
 show(tag,banners&&!!current);show(sub,!!current&&banners);
 tag.textContent=current?months[n-1]+'   /   '+current.name:'';
 const lines=current?[current.title&&current.title!==current.name?current.title:'',current.subtitle].filter(Boolean):[];
 sub.textContent=lines.join(' · ')||days[n];
 const image=find('.season-upload');customImage(image,seasonal?current:null);
 const scene=find('.season-visual');show(scene,seasonal);
 const key=seasonal?String(n):'';
 if(scene.dataset.month!==key){
  scene.innerHTML=seasonal?landscape(n):'';scene.dataset.month=key;
 }
 const effect=find('.season-atmosphere'),motion=animated?current.effect:'none';
 const effectKey=[n,motion,mode].join('/');
 if(effect.dataset.effect!==effectKey){
  effect.dataset.effect=effectKey;effect.dataset.motion=motion;
  effect.innerHTML=animated?decoration(n,motion):'';
 }
 const parts=[];
 if(banners&&visible(c,'specials'))for(const item of c.specials)if(specialOn(item,day,true))parts.push(card(item,{art,label:'Fecha especial'}));
 if(timerOn(c.timer,now))parts.push(card(c.timer,{art,time:true}));
 const other=find('#rpBanners');if(parts.length||other.childNodes.length)other.innerHTML=parts.join('');
 tick();
}
