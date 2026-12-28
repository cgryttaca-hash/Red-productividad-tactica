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
import {colors,visible,enabled,seasonView,season,specialOn,dateNow,months,addDays,timerOn,photo,themeColor} from './presentation-model.js';
import {card,tick} from './presentation-view.js';
export const storageKey=kind=>'rptSeason106:'+kind+':'+(window.RPTNavigation?.session()?.userId||'');
// Un puntero por navegador permite aplicar el diseño antes del ingreso sin copiar los doce meses.
export const loginLocalKey='rptSeasonLoginApplied';
export function readLoginLocal(version){
 try{
  const key=localStorage.getItem(loginLocalKey);
  if(!key?.startsWith('rptSeason106:applied:'))return null;
  const data=JSON.parse(localStorage.getItem(key));
  if(data?.version!==version||!Array.isArray(data.seasons)||data.seasons.length!==12)return null;
  const {seasons,mode,chosen,animations,seasonArt,animationMode,loginSeason,loginMotion}=data;
  return {seasons,mode,chosen,animations,seasonArt,animationMode,loginSeason,loginMotion};
 }catch{return null}
}
export function readLocal(kind,version){
 try{
  const data=JSON.parse(localStorage.getItem(storageKey(kind)));
  return data&&data.version===version&&Array.isArray(data.seasons)&&data.seasons.length===12?data:null;
 }catch{return null}
}
export function saveLocal(kind,c,version){
 const data={version,seasons:c.seasons,chosen:c.chosen,mode:c.mode,animations:c.animations,animationMode:c.animationMode,seasonArt:c.seasonArt,loginSeason:c.loginSeason!==false,loginMotion:c.loginMotion!==false};
 const key=storageKey(kind);
 localStorage.setItem(key,JSON.stringify(data));
 if(kind==='applied')localStorage.setItem(loginLocalKey,key);
}
export const days=['La programación y los servicios de tu jornada, en un solo lugar.','Nuevos comienzos, nuevos encuentros.','Celebremos los vínculos que nos unen.','Un mes para crecer juntos.','Nuevas ideas para cada encuentro.','Gracias por hacer posible cada jornada.','Tiempo de explorar nuevos horizontes.','Celebremos lo que nos une.','Aires de cambio para tus proyectos.','Cada encuentro fortalece nuestro equipo.','Una temporada llena de magia.','Encendamos las luces de fin de año.','Que cada encuentro encienda la alegría de esta Navidad.'];
const base=['#10283f',...colors];
const tints=['#245c81','#b99b62','#dc8b55','#99ba67','#70b7b3','#dfa35c','#43acaf','#ffca36','#68c7da','#cb9855','#d48347','#c7833b','#64b99c'];
const highlights=['#93692f','#95661f','#a04829','#35724b','#146170','#964b23','#087585','#2259a3','#14798a','#925729','#a74e21','#905825','#206955'];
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
 find('.corp-home-accesses').dataset.count=active.filter(el=>el.closest('.r19-cards')).length;
 const hero=find('.season-head'),tag=find('.season-tag'),sub=find('.season-message');
 show(find('.r19-intro')||find('.corp-home-intro'),intro);show(hero,banners&&!!current);
 show(tag,banners&&!!current);show(sub,!!current&&banners);
 tag.textContent=current?(current.title||current.name):'';
 const lines=current?[current.subtitle].filter(Boolean):[];
 sub.textContent=lines.join(' · ')||(n===12?'Que esta Navidad nos inspire a seguir creciendo juntos.':days[n]);
 if(n===12&&tag.textContent==='Navidad')tag.textContent='Felices fiestas';
 const image=find('.season-upload');customImage(image,seasonal?current:null);
 const scene=find('.season-visual');show(scene,seasonal);
 const key=seasonal?String(n):'';
 if(scene.dataset.month!==key){
  scene.innerHTML=seasonal?(n===12?festiveBranch():landscape(n)):'';scene.dataset.month=key;
  if(n!==12)scene.querySelector('svg')?.setAttribute('preserveAspectRatio','xMidYMid slice');
 }
 const effect=find('.season-atmosphere'),motion=animated?current.effect:'none';
 const soft=current?.intensity==='soft';
 root.dataset.intensity=soft?'soft':'normal';
 const effectKey=[n,motion,mode,soft].join('/');
 if(effect.dataset.effect!==effectKey){
  effect.dataset.effect=effectKey;effect.dataset.motion=motion;
  effect.innerHTML=animated?decoration(n,motion,soft):'';
 }
 const parts=[];
 if(banners&&visible(c,'specials'))for(const item of c.specials)if(specialOn(item,day,true))parts.push(card(item,{art,label:'Fecha especial'}));
 if(timerOn(c.timer,now))parts.push(card(c.timer,{art,time:true}));
 const other=find('#rpBanners');if(parts.length||other.childNodes.length)other.innerHTML=parts.join('');
 tick();
}
// Suscripción común del acceso y las vistas de disponibilidad.
export async function followSeason(host,render){
 const {parseBogota}=await import('./maintenance-state.js');
 const {state,observe,start}=await import('./presentation-store.js');
 let timer;
 const refresh=()=>{
  clearTimeout(timer);
  if(document.hidden)return;
  try{
   const local=readLoginLocal(state.version);
   const day=dateNow();
   render(local?{...state.config,...local}:state.config,day);
   timer=setTimeout(refresh,Math.max(1000,parseBogota(addDays(day,1)+'T00:00')-Date.now()+50));
  }catch{/* Una configuración no disponible conserva el último panel válido. */}
 };
 observe(refresh);
 addEventListener('storage',e=>{
  if(!e.key||e.key===loginLocalKey||e.key.startsWith('rptSeason106:applied:'))refresh();
 });
 document.addEventListener('visibilitychange',()=>{
  host.toggleAttribute('data-paused',document.hidden);refresh();
 });
 addEventListener('pagehide',()=>clearTimeout(timer));
 addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 if(navigator.onLine)void start();
}

// Motivo propio del banner de diciembre. No se carga en las demás temporadas.
function festiveBranch(){
 const pine=['#193d29','#46713b','#2c5734','#859943','#163a29','#99aa58'];
 const sprig=Array.from({length:20},(_,i)=>[-1,1].map(side=>{
  const x=5+i*4.6,len=12+(i*13%11),step=13+(i*7%15);
  return `<path d="M${x} 0q14 ${side*4} ${step} ${side*len}" stroke="${pine[(i*5+side+6)%6]}" stroke-width="1.7"/>`
 }).join('')).join('');
 const branches=[[498,0,171,1.55],[427,8,153,1.65],[388,18,182,1.5],[310,22,158,1.3],[278,16,174,1.4],[469,5,112,1.17],[493,8,74,1.2],[360,8,127,1.2],[413,8,163,1.2],[450,20,136,1.15]];
 return `<svg viewBox="0 0 500 150" preserveAspectRatio="xMaxYMin slice" fill="none" aria-hidden="true">
 <defs>
 <radialGradient id="goldBauble" cx=".27" cy=".26" r=".76"><stop stop-color="#fff9da"/><stop offset=".27" stop-color="#ebc374"/><stop offset=".82" stop-color="#977032"/><stop offset="1" stop-color="#473117"/></radialGradient>
 <radialGradient id="tinyGlow"><stop stop-color="white"/><stop offset=".2" stop-color="#ffde8a"/><stop offset="1" stop-color="#fab124" stop-opacity="0"/></radialGradient>
 <g id="rptPine" stroke-linecap="round"><path d="M0 0H110" stroke="#836033" stroke-width="2"/>${sprig}</g>
 </defs>
 ${branches.map(([x,y,r,s])=>`<use href="#rptPine" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`).join('')}
 <path d="M410 14V72M311 35V93" stroke="#d7ae62" stroke-width="1.6"/>
 <rect x="403" y="62" width="14" height="10" rx="3" fill="#b99751"/><circle cx="410" cy="97" r="29" fill="url(#goldBauble)"/>
 <circle cx="311" cy="104" r="17" fill="url(#goldBauble)"/>
 ${[[449,35],[320,25],[210,51],[268,13],[476,86],[365,57],[169,39]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="11" fill="url(#tinyGlow)"/>`).join('')}
 </svg>`;
}
