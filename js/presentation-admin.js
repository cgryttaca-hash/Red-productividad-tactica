import {requireControlAccess} from './admin-records.js';
import {state,observe,canWrite,controller,publish} from './presentation-store.js';
import {seasonView,season} from './presentation-model.js';
import {actions,grid,fullPreview,observeTiles,refreshTiles,homeTemplate} from './season-editor.js';
import {storageKey,readLocal,saveLocal} from './season-design.js';
import {placeImage} from './season-images.js';
import {validate,months,styles,controls,visible,enabled,escapeHTML as esc,photo,nextBirthday,dateNow,dateLabel} from './presentation-model.js';
import {card,tick} from './presentation-view.js';
requireControlAccess();
const $=id=>document.getElementById(id);
const extraControls={};
const tools={comandos:'Comandos de teclado',temporadas:'Temporadas',fechas:'Fechas especiales',personas:'Cumpleaños',calendario:'Calendario',contador:'Contador y bloqueo global',pantalla:'Control de pantalla principal',botones:'Control global de ventanas',admin:'Acceso Super Admin'};
const families={comandos:'inicio',temporadas:'personalizacion',fechas:'personalizacion',personas:'calendario',calendario:'calendario',contador:'especiales',pantalla:'inicio',botones:'inicio',admin:'inicio'};
const groups=[
 ['Ventanas',['botones','pantalla']],
 ['Comandos',['comandos']],
 ['Temporadas',['temporadas','fechas','personas','contador']],
 ['Configuración',['calendario','admin']]
];
const modes={off:'Desactivado',manual:'Manual',scheduled:'Programado'};
const audience={all:'Todos los usuarios con sesión',admin:'Cuentas administradoras',owner:'Administrador con Firebase propietario'};
const day=dateNow(),month=+day.slice(5,7);
let imageRef='',sampleFrame=0;
let section='',selected=month,record='',version=-1,draft,people,form,dirty=false,saving=false,busy=false,img='',ready=false;
const pick=()=>Object.hasOwn(tools,location.hash.slice(1))?location.hash.slice(1):'botones';
const input=(n,label,value='',type='text',attr='')=>`<label>${label}<input name="${n}" type="${type}" value="${esc(value)}" ${attr} ${type==='text'?'maxlength="160"':''}></label>`;
const select=(n,label,options,value)=>`<label>${label}<select name="${n}">${Object.entries(options).map(([k,v])=>`<option value="${esc(k)}" ${String(k)===String(value)?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
const check=(n,label,on)=>`<label class="rp-switch"><input name="${n}" type="checkbox" ${on?'checked':''}><span>${label}</span></label>`;
const group=(title,content,hint='')=>`<fieldset class="rp-panel"><legend>${title}</legend>${hint?`<p class="rp-help">${hint}</p>`:''}<div class="rp-fields">${content}</div></fieldset>`;
const button=(id,text)=>`<button type="button" class="rp-btn" id="${id}">${text}</button>`;
const val=n=>form.elements.namedItem(n)?.value.trim()||'';
const on=n=>!!form.elements.namedItem(n)?.checked;
const image=(label,src='')=>{
 img=photo(src);
 return `<div class="rp-media"><label>${label}<input name="image" type="file" accept="image/jpeg,image/png,image/webp"></label><img id="rpThumb" alt="Imagen seleccionada" ${img?'src="'+img+'"':'hidden'}>${button('rpRemove','Quitar imagen')}</div>`;
};
const art=v=>input('color','Fondo',v.color||'#164b62','color')+input('accent','Detalles',v.accent||'#ffe4ad','color')+select('effect','Animación',styles,v.effect||'none')+image('Imagen o banner',v.image);
const range=(v,type='date')=>input('start','Inicio',v.start,type)+input('end','Fin',v.end,type);
const nameList=()=>Object.fromEntries(draft.seasons.map(s=>[s.month,months[s.month-1]+' · '+seasonView(s).name]));
function message(text='',bad=false){$('rpStatus').textContent=text;$('rpStatus').classList.toggle('rp-fail',bad)}
function announce(text,bad=false){message(text,bad);$('rpFeedback').scrollIntoView({block:'nearest'})}
function reload(){
 draft=structuredClone(state.config);
 if(section==='temporadas'){
  const copy=readLocal('draft',state.version);
  if(copy){draft.seasons=copy.seasons;draft.mode=copy.mode;draft.chosen=copy.chosen;
   for(const key of ['seasonArt','animations','animationMode','loginSeason','loginMotion'])if(key in copy)draft[key]=copy[key];
   message('Borrador de este navegador. Aún no se ha publicado.')}
  if(draft.mode==='manual')selected=draft.chosen;
 }
 people=structuredClone(state.people);
 version=section==='personas'?state.peopleVersion:state.version;
 dirty=false;ready=state.peopleReady;$('rpReload').hidden=true;
 draw();
}
function verifyLeave(){return !dirty||confirm('¿Descartar los cambios sin publicar?')}
function navigate(){
 if((saving||busy||!verifyLeave())&&section){history.replaceState(null,'','#'+section);return}
 section=pick();record='';message();reload();
}
function list(items,birthday){
 const sorted=birthday?items.slice().sort((a,b)=>nextBirthday(a.date).localeCompare(nextBirthday(b.date))):items.slice().sort((a,b)=>a.start.localeCompare(b.start));
 return `<section class="rp-panel"><div class="rp-actions"><h2>${birthday?'Próximos cumpleaños':'Celebraciones'}</h2>${button('rpNew',birthday?'Agregar persona':'Nueva fecha')}</div><div class="rp-list">${sorted.map(v=>`<div class="rp-row">${photo(v.image)?`<img alt="" src="${photo(v.image)}">`:''}<div><strong>${esc(v.name||v.title)}</strong><small>${birthday?dateLabel(nextBirthday(v.date),{day:'numeric',month:'long',year:'numeric'}):esc(v.start+' – '+v.end+' · '+(v.show?modes[v.mode]:'Oculta'))}</small></div><button type="button" data-edit="${esc(v.id)}" class="rp-btn">Editar</button><button type="button" data-delete="${esc(v.id)}" class="rp-btn danger">Eliminar</button></div>`).join('')||'<p class="rp-help">Todavía no hay registros.</p>'}</div></section>`;
}
function panel(){
 const c=draft;
 if(section==='temporadas'){
  const v=seasonView(c.seasons[selected-1]);imageRef=v.imageRef||'';
  return group('Configuración de la temporada',select('mode','Modo',{auto:'Automático por mes',manual:'Manual',scheduled:'Programado por fechas',off:'Desactivado'},c.mode)+select('chosen','Temporada para modo manual',nameList(),c.chosen)+
   check('seasonArt','Mostrar elementos de temporada',c.seasonArt!==false)+check('animations','Activar animaciones',c.animations!==false)+
   select('animationMode','Duración del movimiento',{entry:'Solo al ingresar',continuous:'Mientras esté en Inicio'},c.animationMode),'Con las animaciones desactivadas, la ilustración queda fija. Activa un mes para probarlo. Los demás equipos solo cambiarán al publicar.')+
  group('Inicio de sesión',check('loginSeason','Login dinámico',c.loginSeason!==false)+check('loginMotion','Animar el Login',c.loginMotion!==false)+
   button('previewLogin','Vista previa del Login')+button('resetLogin','Restaurar diseño original'),
   'El acceso usa el mes, los colores y el mensaje de la temporada elegida para Inicio. El mensaje se verá antes de ingresar. Las animaciones requieren que el movimiento general esté activo.')+
  '<div class="season-picker"><h2>Los doce meses</h2>'+button('autoSeason','Volver a temporada automática')+'</div>'+grid()+'<div id="monthEditor">'+
  group('Editar temporada',select('month','Mes a editar',nameList(),selected)+input('name','Nombre',v.name,'text','required')+input('title','Mensaje principal',v.title)+input('subtitle','Mensaje secundario',v.subtitle)+range(v)+check('active','Habilitar temporada',v.active)+check('show','Mostrar en Inicio',v.show)+select('intensity','Intensidad del movimiento',{normal:'Normal',soft:'Suave'},v.intensity||'normal')+art(v),'Las fechas incluyen ambos días. Fuera del rango programado se usa el mes actual.')+'<div id="rpPreview"></div></div>';
 }
 if(section==='fechas'){
  const v=c.specials.find(x=>x.id===record)||{start:day,end:day,mode:'scheduled',show:true};
  return group(record?'Editar celebración':'Nueva celebración',input('title','Título',v.title,'text','required')+input('subtitle','Mensaje',v.subtitle)+range(v)+select('mode','Activación',modes,v.mode)+check('show','Mostrar la celebración',v.show)+art(v),'La activación manual aparece en Inicio de inmediato. El calendario usa las fechas indicadas.')+'<div id="rpPreview"></div>';
 }
 if(section==='personas'){
  const v=people.find(x=>x.id===record)||{};
  const opts=Object.fromEntries(months.map((m,i)=>[i+1,m]));
  return group(record?'Editar persona':'Agregar persona',input('name','Nombre',v.name,'text','required')+select('bMonth','Mes',opts,v.date?+v.date.slice(0,2):month)+input('day','Día',v.date?+v.date.slice(-2):'','number','min="1" max="31" required')+image('Foto opcional',v.image),'El nombre, día, mes y foto tendrán el mismo acceso de lectura que la Agenda. Usa datos autorizados. Los avisos aparecen desde las 2 p. m. del día anterior y durante el cumpleaños, en hora de Colombia.');
 }
 if(section==='calendario')return group('Consulta de la programación',check('calendar','Calendario activo',c.calendar)+check('visible','Botón visible',visible(c,'calendar'))+check('enabled','Permitir acceso al calendario',enabled(c,'calendar'))+select('audience','Quién puede consultar',audience,c.calendarAudience),'La vista consulta los mismos eventos que la Agenda y se actualiza al cambiar la programación.');
 if(section==='contador'){
  const t=c.timer;
  return group('Año Nuevo · Hora de Colombia',select('mode','Activación del contador',modes,t.mode)+select('layout','Presentación',{wide:'Horizontal',center:'Centrada'},t.layout)+range(t,'datetime-local')+input('message','Mensaje',t.message,'text','required')+check('lock','Bloquear todos los equipos durante la cuenta',t.lock)+art(t),'En modo manual permanece activo hasta desactivarlo. El modo programado termina a la hora elegida. El bloqueo impide usar la aplicación. Solo el equipo que lo publica puede volver al panel con Ctrl + Q y su contraseña.')+'<div id="rpPreview"></div>';
 }
 if(section==='admin')return group('Administración protegida',check('enabled','Habilitar el acceso administrativo',enabled(c,'admin')),'Acceso oculto mediante Ctrl + M. Siempre se solicita la contraseña. Si bloqueas el panel, podrás rehabilitarlo desde este navegador propietario con Ctrl + M y tu clave.');
 if(section==='comandos'){
  const entries=[
   ['Ctrl + M','Validar Super Admin','Escritorio, fuera de campos de edición. Requiere la contraseña y el rol de administrador.','#admin','Administrar acceso'],
   ['Ctrl + A','Agendas para copiar','Abre otra ventana si Agendas para copiar está habilitada. Conserva la selección en campos de texto.','','','shortcutCopy'],
   ['Ctrl + Q','Compartir Minuta','Disponible en Minuta, fuera de campos editables. Requiere acceso a Minuta. La recuperación durante una pausa sigue disponible.','','','shortcutShare'],
   ['Ctrl + Q','Recuperar durante una pausa','En pausa o mantenimiento mantiene la validación protegida del equipo de origen.','#contador','Ver contador'],
   ['Esc','Cerrar vista','Cierra la vista de detalle o la ventana activa.','',''],
   ['Enter / Espacio','Abrir una fila','Consulta el evento seleccionado en Agendas.','',''],
   ['Flechas · Inicio · Fin','Navegar por pestañas','Se utiliza en las herramientas del centro técnico.','','']
  ];
  return '<p>Los comandos conservan sus teclas y los permisos de cada pantalla.</p><div class="command-list">'+entries.map(([key,name,scope,target,action,flag])=>`<article><kbd>${key}</kbd><div><strong>${name}</strong><p>${scope}</p></div>${flag?check('e_'+flag,'Habilitado',enabled(c,flag)):target?`<a href="${target}">${action}</a>`:''}</article>`).join('')+'</div>';
 }
 const home=section==='pantalla';
 const keys=home?['intro','tools','buttons','logo','banners','art','specials','birthdays','clock']:['events','minutes','mobile','copies','calendar','documents','master',...Object.keys(extraControls)];
 const rows=keys.map(k=>{
  const isDoc=k==='documents';
  const show=isDoc?c.visible.documents===true:visible(c,k);
  if(home)return `<div class="rp-row"><strong>${esc(controls[k])}</strong>${check('v_'+k,'Visible',show)}</div>`;
  return `<div class="access-row" data-resource="${esc(k)}"><strong>${esc(controls[k]||extraControls[k])}</strong>
    ${check('v_'+k,'Mostrar '+controls[k],show)}
    ${!extraControls[k]?check('e_'+k,'Habilitar '+controls[k],enabled(c,k)):'<span>—</span>'}
    <output></output></div>`;
 }).join('');
 const bulk='<div class="rp-actions">'+button('rpShow','Mostrar todos')+button('rpHide','Ocultar todos')+'</div>';
 if(home)return `<section class="rp-panel">${bulk}<div class="rp-list">${rows}</div>${image('Logotipo alternativo',c.logo)}</section>`;
 const active=season(c),name=active?.show?seasonView(active).name:'Sin temporada';
 return `<p class="control-intro">Se aplica a los dispositivos conectados al publicar. Cada usuario mantiene sus permisos.</p>
 <div class="window-grid"><div><div class="access-table"><div class="access-row access-head"><span>Ventana</span><span>Visible</span><span>Habilitada</span><span>Estado</span></div>${rows}</div>${bulk}
 <p class="rp-help">Ocultar retira los enlaces. Deshabilitar impide también la apertura directa. Agendas para copiar aparece en Herramientas. El Archivo Maestro solo se muestra dentro de la administración. Su bloqueo mantiene la lectura automática y la conexión de Firebase.</p></div>
 <aside class="season-meta"><h3>Temporada activa</h3><strong id="effectiveSeason">${esc(name)}</strong>
  ${select('quickMode','Modo',{auto:'Automático por mes',manual:'Manual',scheduled:'Por fechas',off:'Desactivado'},c.mode)}
  <div id="quickChoice">${select('quickMonth','Temporada',nameList(),c.chosen)}</div>
  <a href="#temporadas">Editar temporadas →</a>
 ${visible(c,'master')&&enabled(c,'master')?'<hr><h3>Archivo Maestro</h3><p>Acceso protegido en Archivos y conexiones.</p><a href="administracion.html#system">Abrir conexión →</a>':''}</aside></div>`;
}
function flags(){
 const mode=val('quickMode');
 $('quickChoice').hidden=mode!=='manual';
 const active=season({...draft,mode,chosen:+val('quickMonth')});
 $('effectiveSeason').textContent=active?.show?seasonView(active).name:'Sin temporada';
 for(const row of form.querySelectorAll('[data-resource]')){
  const k=row.dataset.resource,output=row.querySelector('output');
  const blocked=form.elements.namedItem('e_'+k)?.checked===false||k==='calendar'&&!draft.calendar;
  const hidden=!on('v_'+k)||k!=='master'&&!visible(draft,'buttons');
  output.dataset.status=blocked?'blocked':hidden?'hidden':'active';
  output.textContent=blocked?'Bloqueada':hidden?'Oculta':'Activa';
 }
}
function preview(){
 const container=$('rpPreview');if(!container)return;
 if(section==='temporadas'){
  cancelAnimationFrame(sampleFrame);
  sampleFrame=requestAnimationFrame(()=>{
   if(section!=='temporadas')return;
   const data=build();refreshTiles(data,selected,state.config,readLocal('applied',state.version));
   container.replaceChildren();
  });
  return;
 }
 const timed=section==='contador';
 container.innerHTML=card({title:val('message')||val('title')||val('name'),subtitle:val('subtitle'),image:img,color:val('color'),accent:val('accent'),effect:val('effect'),layout:val('layout')},{label:'Vista previa',time:timed});tick();
}
function disable(){
 const readOnly=!canWrite()||saving||busy||section==='personas'&&!state.peopleReady;
 for(const el of $('rpEditor').querySelectorAll('input,select,button'))el.disabled=readOnly;
 $('rpNetwork').dataset.live=String(state.online&&state.owner&&navigator.onLine);
 $('rpNetwork').textContent=!navigator.onLine?'Sin conexión':state.error||(!state.online?'Conectando con Firebase…':!state.owner?'Solo lectura · Conecta la cuenta propietaria en Archivos y conexiones.':section==='personas'&&!state.peopleReady?state.peopleError||'Consultando cumpleaños…':'Firebase conectado · Cuenta propietaria');
}
function draw(){
 const restricted=!enabled(state.config,'admin');
 if(restricted&&section!=='admin'){section='admin';history.replaceState(null,'','#admin')}
 $('rpBack').href=restricted?'index.html':'administracion.html#'+families[section];
 $('rpBack').textContent=restricted?'← Inicio':'← Super Admin';
 $('rpTitle').textContent=tools[section];
 $('returnHub').href=$('rpBack').href;
 const activeGroup=groups.find(([,sections])=>sections.includes(section));
 const link=(target,text,active)=>`<a href="#${target}" ${active?'aria-current="page"':''}>${text}</a>`;
 $('groupNav').hidden=restricted;
 $('groupNav').innerHTML=restricted?'':groups.map(g=>link(g[1][0],g[0],g===activeGroup)).join('');
 $('rpTools').innerHTML=restricted?'':activeGroup[1].map(k=>link(k,tools[k],k===section)).join('');
 document.body.dataset.controlView=section;
 const extra=section==='personas'?list(people,true):section==='fechas'?list(draft.specials,false):'';
 $('rpTools').hidden=$('rpTools').children.length<=1;
 $('rpEditor').innerHTML=`<form id="rpAdminForm">${panel()}${section==="temporadas"?actions:`<div class="rp-actions rp-save"><button class="rp-btn" id="discardForm" type="button">Cancelar</button><button type="submit" class="rp-btn primary">Publicar cambios</button>${record?button('rpCancel','Cancelar edición'):''}</div>`}</form>${extra}`;
 form=$('rpAdminForm');form.oninput=e=>{if(e.target.name!=='month'){dirty=true;preview()}};
 if(section==='botones'){flags();form.addEventListener('change',flags)}
 form.onsubmit=e=>{e.preventDefault();save()};
 const bind=(id,fn)=>{if($(id))$(id).onclick=fn};
 bind('discardForm',()=>{if(verifyLeave()){record='';message();reload()}});
 bind('rpRemove',()=>{img='';imageRef='';$('rpThumb').seasonTicket=null;form.elements.image.value='';$('rpThumb').hidden=true;dirty=true;preview()});
 if(form.elements.namedItem('image'))form.elements.namedItem('image').onchange=loadImage;
 if(section==='temporadas'){
  if(imageRef&&!img)placeImage($('rpThumb'),{imageRef});
  bind('previewLogin',async()=>{
   try{
    requireControlAccess();
    const data=build();validate(data);
    const {previewLogin}=await import('./season-login.js');
    await previewLogin(data);
   }catch(e){announce(e.message,true)}
  });
  bind('resetLogin',()=>{
   form.elements.loginSeason.checked=false;dirty=true;
   form.elements.loginSeason.dispatchEvent(new Event('input',{bubbles:true}));
   announce('Diseño original seleccionado. Puedes revisar el Login, aplicarlo aquí o publicarlo para todos.');
  });
  observeTiles();refreshTiles(draft,selected,state.config,readLocal('applied',state.version));
  const switchMonth=(n,activate=false)=>{
   const next=build();
   const item=next.seasons[n-1];
   if(activate){next.mode='manual';next.chosen=n;item.active=true;item.show=true;dirty=true}
   selected=n;draft=next;draw();
   if(activate)announce(months[n-1]+' en modo manual. Revisa la vista previa y publica para compartir.');
   else $('monthEditor').scrollIntoView({block:'start'});
  };
  form.elements.month.onchange=e=>switchMonth(+e.target.value);
  form.elements.chosen.onchange=e=>switchMonth(+e.target.value,true);
  for(const b of form.querySelectorAll('[data-edit-month]'))b.onclick=()=>switchMonth(+b.dataset.editMonth);
  for(const b of form.querySelectorAll('[data-activate]'))b.onclick=()=>switchMonth(+b.dataset.activate,true);
  bind('autoSeason',()=>{draft=build();draft.mode='auto';selected=Number(dateNow().slice(5,7));dirty=true;draw();announce('Modo automático seleccionado. Pulsa Publicar para todos para confirmarlo.')});
  const stage=async action=>{
   try{
    requireControlAccess();
    const data=build();validate(data);
    if(action==='preview'){await fullPreview(data);return}
    if(!canWrite())throw Error('Conecta la cuenta propietaria.');
    saveLocal('draft',data,version);draft=data;dirty=false;
    if(action==='apply'){saveLocal('applied',data,version);preview()}
    window.dispatchEvent(new CustomEvent('rpt:work-saved',{detail:{formId:form.id}}));
    announce(action==='apply'?'Inicio actualizado solo para tu cuenta en este navegador.':'Borrador guardado en este navegador. La publicación continúa sin cambios.');
   }catch(e){announce(e.name==='QuotaExceededError'?'No hay espacio local para el borrador. Reduce las imágenes.':e.message,true)}
  };
  bind('draftSeason',()=>stage('draft'));bind('applySeason',()=>stage('apply'));bind('previewSeason',()=>stage('preview'));
 }
 for(const [id,value] of [['rpShow',true],['rpHide',false]])bind(id,()=>{
  for(const el of form.querySelectorAll('[name^="v_"]'))el.checked=value;
  if(section==='botones')flags();
  dirty=true;
 });
 for(const id of ['rpCancel','rpNew'])bind(id,()=>{if(verifyLeave()){record='';reload();form.elements[1]?.focus();form.scrollIntoView({block:'start'})}});
 for(const el of document.querySelectorAll('[data-edit]'))el.onclick=()=>{if(verifyLeave()){record=el.dataset.edit;reload();form.scrollIntoView({block:'start'})}};
 for(const el of document.querySelectorAll('[data-delete]'))el.onclick=()=>{if(verifyLeave()&&confirm('¿Eliminar este registro en todos los equipos?'))save(el.dataset.delete)};
 preview();disable();
}
async function loadImage(e){
 const file=e.target.files?.[0];if(!file)return;
 busy=true;disable();
 try{
  if(file.size>10000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Elige una imagen JPG, WebP o PNG de hasta 10 MB.');
  const source=await createImageBitmap(file);
  const max=section==='personas'?220:section==='pantalla'?160:1150;
  const ratio=Math.min(1,max/Math.max(source.width,source.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(source.width*ratio));canvas.height=Math.max(1,Math.round(source.height*ratio));
  canvas.getContext('2d').drawImage(source,0,0,canvas.width,canvas.height);source.close();
  const encoded=canvas.toDataURL('image/webp',.77);
  if(!photo(encoded)||encoded.length>220000)throw Error('La imagen es muy grande. Usa una versión más pequeña.');
  imageRef='';$('rpThumb').seasonTicket=null;img=encoded;$('rpThumb').src=img;$('rpThumb').hidden=false;dirty=true;preview();message();
 }catch(err){announce(err.message,true)}finally{busy=false;disable()}
}
function build(){
 const c=structuredClone(draft);
 const media={image:img,effect:val('effect'),color:val('color'),accent:val('accent')};
 const period={start:val('start'),end:val('end')};
 if(section==='temporadas'){
  c.mode=val('mode');c.chosen=+val('chosen');c.seasonArt=on('seasonArt');c.animations=on('animations');c.animationMode=val('animationMode');
  c.loginSeason=on('loginSeason');c.loginMotion=on('loginMotion');
  const original=c.seasons[selected-1],shown=seasonView(original);
  const unchanged=val('name')===shown.name&&val('title')===shown.title;
  if(media.color===shown.color)media.color=original.color;
  if(val('intensity')==='soft')media.intensity='soft';
  c.seasons[selected-1]={imageRef,month:selected,name:unchanged?original.name:val('name'),title:unchanged?original.title:val('title'),subtitle:val('subtitle'),active:on('active'),show:on('show'),...media,...period};
 }else if(section==='fechas'||section==='personas'){
  const b=section==='personas',items=b?structuredClone(people):c.specials;
  const id=record||crypto.randomUUID();
  const date=val('bMonth').padStart(2,'0')+'-'+val('day').padStart(2,'0');
  if(b&&(!nextBirthday(date)||!val('name')))throw Error('Escribe un nombre y un día válido para el mes.');
  const item=b?{name:val('name'),id,date,image:img}:{title:val('title'),subtitle:val('subtitle'),mode:val('mode'),show:on('show'),id,...media,...period};
  if(record)items[items.findIndex(v=>v.id===record)]=item;else items.push(item);
  if(b)return items;
 }else if(section==='calendario'||section==='admin'){
  const k=section==='calendario'?'calendar':'admin';
  c.access[k]=on('enabled');
  if(k==='calendar'){c.visible[k]=on('visible');c.calendarAudience=val('audience');c.calendar=on('calendar');}
 }else if(section==='contador'){
  c.timer={...media,...period,mode:val('mode'),message:val('message'),layout:val('layout'),lock:on('lock')&&val('mode')!=='off',id:crypto.randomUUID(),controller:''};
 }else{
  if(section==='pantalla')c.logo=img;
  if(section==='botones'){
   c.mode=val('quickMode');
   if(c.mode==='manual')c.chosen=+val('quickMonth');
  }
  for(const k of Object.keys({...controls,...extraControls})){
   if(form.elements.namedItem('v_'+k))c.visible[k]=on('v_'+k);
   if(form.elements.namedItem('e_'+k))c.access[k]=on('e_'+k);
  }
 }
 return c;
}
async function save(remove){
 if(saving||busy||!canWrite())return;
 const b=section==='personas';
 try{
  requireControlAccess();
  const data=remove?(b?people.filter(v=>v.id!==remove):{...draft,specials:draft.specials.filter(v=>v.id!==remove)}):build();
  if(section==='botones'&&data.mode==='manual'&&(draft.mode!==data.mode||draft.chosen!==data.chosen)&&!season(data)?.show)throw Error('La temporada seleccionada está oculta o desactivada. Revísala en Temporadas.');
  if(section==='botones'&&enabled(data,'documents')!==enabled(state.config,'documents')&&!confirm((enabled(data,'documents')?'Habilitar':'Ocultar y bloquear')+' Gestión Documental de Eventos en todos los equipos conectados. Los expedientes se conservarán. ¿Continuar?'))return;
  if(section==='contador'&&data.timer.lock){
   if(!confirm('Se bloqueará la aplicación en todos los equipos durante la activación. Guarda el trabajo. Podrás volver aquí con Ctrl + Q en este navegador. ¿Continuar?'))return;
   data.timer.controller=await controller(true);
  }
  if(section==='admin'&&!enabled(data,'admin')){
   if(data.timer.lock)throw Error('Desactiva el bloqueo global antes de restringir el panel.');
   if(!confirm('El panel quedará bloqueado. Usa Ctrl + M en este navegador con la cuenta propietaria para recuperarlo. ¿Continuar?'))return;
   data.adminController=await controller(true);
  }
  saving=true;disable();message('Publicando en Firebase…');window.RPTUpdateGuard?.setBusy('rp-admin-save',true);
  await publish(data,version,b);
  if(section==='contador'){
   try{
    const {addSystemLog}=await import('./system-log.js');
    addSystemLog({source:'Contador',level:'success',title:data.timer.lock?'Configuración de bloqueo publicada':'Configuración publicada sin bloqueo general'});
   }catch{}
  }
  if(section==='temporadas'){localStorage.removeItem(storageKey('draft'));localStorage.removeItem(storageKey('applied'))}
  record='';dirty=false;reload();announce('Publicación confirmada por Firebase.');
  window.dispatchEvent(new CustomEvent('rpt:work-saved',{detail:{formId:form.id}}));
 }catch(err){
  announce(err.code==='permission-denied'?'Firebase rechazó el cambio. Comprueba la cuenta propietaria.':err.message,true);
  $('rpReload').hidden=false;
 }finally{saving=false;disable();window.RPTUpdateGuard?.setBusy('rp-admin-save',false)}
}
$('rpReload').onclick=()=>{if(verifyLeave()){record='';reload();message()}};
addEventListener('storage',e=>{if(section==='temporadas'&&e.key===storageKey('applied'))preview()});
let statusDay=dateNow();
function refreshStatus(){
 const today=dateNow();
 if(section==='temporadas'&&!document.hidden&&today!==statusDay){statusDay=today;preview()}
}
document.addEventListener('visibilitychange',refreshStatus);
setInterval(refreshStatus,60000);
document.addEventListener('click',e=>{
 const link=e.target.closest('.season-meta a[href^="administracion"]');
 if(link&&(saving||busy||!verifyLeave()))e.preventDefault();
});
for(const link of [$('returnHub'),$('rpBack')])link.addEventListener('click',e=>{if(saving||busy||!verifyLeave())e.preventDefault()});
navigate();addEventListener('hashchange',navigate);
// Reconoce nuevas tarjetas de Inicio sin cambiar el editor.
homeTemplate().then(doc=>{
 for(const a of doc.querySelectorAll('.corp-home-access[href]:not([data-rp-card])')){
  const href=a.getAttribute('href');
  if(/^[a-zA-Z0-9._-]+\.html$/.test(href))extraControls['link_'+href]=a.querySelector('.corp-home-title')?.textContent||href;
 }
 if(section==='botones'&&!dirty&&!saving&&Object.keys(extraControls).length)draw();
}).catch(()=>{});
observe(()=>{
 const b=section==='personas';
 if(!saving&&(version!==(b?state.peopleVersion:state.version)||b&&ready!==state.peopleReady)){
  if(dirty||busy){message('Hay otra publicación. Revisa los datos antes de guardar.',true);$('rpReload').hidden=false;if(section==='temporadas')preview()}
  else reload();
 }
 disable();
});
setInterval(()=>{if(section==='contador'&&!document.hidden)tick()},1000);
window.RPTPageLoad?.ready();
