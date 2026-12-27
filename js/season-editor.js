import {paint,palette} from './season-design.js';
import {landscape} from './season-art.js';
import {placeImage} from './season-images.js';
import {season,seasonView,seasonStatus,months,dateNow,escapeHTML as esc} from './presentation-model.js';

export const actions=`<div class="rp-actions season-actions">
 <button type="button" id="draftSeason" class="rp-btn">Guardar cambios</button>
 <button type="button" id="previewSeason" class="rp-btn">Vista previa</button>
 <button type="button" id="applySeason" class="rp-btn">Aplicar en este equipo</button>
 <button type="submit" class="rp-btn primary">Publicar para todos</button></div>`;
export function grid(){
 return '<p class="season-summary" id="seasonSummary" aria-live="polite"></p><div id="monthGrid" aria-label="Temporadas mensuales">'+months.map((month,i)=>`
 <article class="month-tile" data-tile="${i+1}"><div class="month-image"><img hidden alt="Imagen asignada" loading="lazy" decoding="async"></div>
 <div class="month-copy"><span class="month-edit-label">En edición</span><div><b>${month}</b><small></small></div><strong></strong><footer>
 <button type="button" data-edit-month="${i+1}">Editar</button>
 <button type="button" data-activate="${i+1}">Activar</button></footer></div></article>`).join('')+'</div>';
}
let observer;
export function refreshTiles(c,selected,published,local){
 const effective=local?{...published,...local}:published;
 const day=dateNow(),current=season(effective,day),candidate=season(c,day);
 const label=s=>s?.show?months[s.month-1]+' · '+seasonView(s).name:'Sin temporada';
 const summary=document.getElementById('seasonSummary');
 const message=[local?'Este equipo · '+label(current):'', 'Compartida · '+label(season(published,day)),
  c.mode==='manual'?'Elegida · '+months[c.chosen-1]:'', 'Vista previa · '+label(candidate)].filter(Boolean).join('   /   ');
 if(summary.textContent!==message)summary.textContent=message;
 for(const el of document.querySelectorAll('[data-tile]')){
  const n=+el.dataset.tile,s=c.seasons[n-1];
  const status=seasonStatus(effective,effective.seasons[n-1],day,current);
  el.toggleAttribute('data-chosen',c.mode==='manual'&&c.chosen===n);
  el.toggleAttribute('data-preview',candidate?.show&&candidate.month===n);
  palette(el,seasonView(s));el.classList.toggle('editing',n===selected);
  el.classList.toggle('current',status==='Activa ahora');
  el.dataset.status=status;
  el.querySelector('strong').textContent=seasonView(s).name;
  el.querySelector('small').textContent=status;
  const img=el.querySelector('img');
  if(!img.entry||img.entry.imageRef!==s.imageRef||img.entry.image!==s.image){
   img.entry=s;
   if(img.loaded)placeImage(img,s);
  }
 }
}
export function observeTiles(){
 observer?.disconnect();
 const loadTiles=entries=>{for(const {target,isIntersecting} of entries){
  if(!isIntersecting)continue;
  const img=target.querySelector('img');
  if(!img.loaded)img.insertAdjacentHTML('beforebegin',landscape(+target.dataset.tile));
  img.loaded=true;placeImage(img,img.entry);
  observer?.unobserve(target);
 }};
 const tiles=[...document.querySelectorAll('[data-tile]')];
 if(!window.IntersectionObserver)return loadTiles(tiles.map(target=>({target,isIntersecting:true})));
 observer=new IntersectionObserver(loadTiles);
 for(const el of tiles)observer.observe(el);
}
let template;
export function homeTemplate(){
 return template||(template=fetch('index.html').then(r=>{if(!r.ok)throw Error('No se pudo abrir Inicio.');return r.text()})
 .then(text=>new DOMParser().parseFromString(text,'text/html').querySelector('.rpt-portal')).catch(e=>{template=null;throw e}));
}
export async function fullPreview(c){
 const tpl=await homeTemplate();
 if(!tpl)throw Error('No se pudo preparar la vista previa de Inicio.');
 const dlg=document.createElement('dialog');dlg.className='full-preview';dlg.setAttribute('aria-label','Vista previa de la pantalla principal');
 const item=season(c),v=item?.show?seasonView(item):null;
 dlg.innerHTML=`<div class="preview-top"><strong>Vista previa · ${esc(v?.name||'Corporativa')}</strong><button type="button" class="rp-btn">Cerrar vista previa</button></div>`;
 const scene=tpl.cloneNode(true);scene.inert=true;
 scene.querySelector('#todayLabel').textContent=new Date().toLocaleDateString('es-CO',{weekday:'short',day:'numeric',month:'short',timeZone:'America/Bogota'});
 scene.querySelector('#reloj').textContent=new Date().toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit',timeZone:'America/Bogota'});
 dlg.append(scene);document.body.append(dlg);
 paint(scene,c,{admin:true,owner:true});
 dlg.querySelector('button').onclick=()=>dlg.close();
 dlg.onclose=()=>dlg.remove();dlg.showModal();
}
