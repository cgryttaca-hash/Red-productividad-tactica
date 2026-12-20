import {call,esc,notice,label,media,uid,firebase} from './cloud.js';
import {themes,decorate,screen,stopScene} from './scene.js';
const $=id=>document.getElementById(id),r=window.RPT;
const groups={bloqueo:'Contador y bloqueo global',states:'Ventanas y funciones',seasons:'Temporadas y ambientación visual',messages:'Mensajes institucionales',birthdays:'Cumpleaños',users:'Usuarios y sesiones',roles:'Roles',profiles:'Perfiles',sites:'Sedes',history:'Publicaciones',audit:'Auditoría'};
const animations={none:'Sin animación',lights:'Destellos',fireworks:'Pirotecnia',snow:'Nieve'};
const monthNames='Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre'.split(' ');
let snapshot,cfg,section,editing,images={},working=false,pendingView=false;
const yearTemplate={renewal:true,auto:false,reopen:true,manual:false,counter:true,zone:'America/Bogota',start:Date.parse('2026-12-30T00:00:00-05:00'),end:Date.parse('2027-01-01T00:00:00-05:00'),target:Date.parse('2027-01-01T00:00:00-05:00'),title:'¡NOS ESTAMOS RENOVANDO PARA RECIBIR EL 2027!',subtitle:'Un nuevo año nos espera',message:'Gracias por el compromiso, la creatividad y el trabajo que compartimos durante este año. Cada encuentro fue posible gracias a ustedes. Estamos renovando nuestra plataforma para recibir el nuevo año y acompañar los proyectos que vienen.',secondary:'Les deseamos felicidad, salud, prosperidad y nuevos logros junto a quienes más quieren.',signature:'Administración · Centro operativo',footer:'Red de Productividad Táctica',animation:'fireworks',color:'#10283F',accent:'#F5D293'};
function zoneText(ms,zone){
 if(!ms)return '';
 const o={year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone};
 return new Intl.DateTimeFormat('sv-SE',o).format(ms).replace(' ','T');
}
function instant(v,zone){
 if(!v)return 0;
 const goal=Date.parse(v+'Z');let n=goal;
 for(let i=0;i<3;i++)n+=goal-Date.parse(zoneText(n,zone)+'Z');
 if(zoneText(n,zone)!==v)throw Error('La hora no existe en la zona elegida.');
 return n;
}
const option=(values,value)=>Object.entries(values).map(([id,label])=>'<option value="'+esc(id)+'" '+(value===id?'selected':'')+'>'+esc(label)+'</option>').join('');
function input(id,label,value='',type='text',opt=''){
 const v=esc(value??'');
 if(type==='check')return '<label class="r-check"><input type="checkbox" name="'+id+'" '+(value?'checked':'')+'>'+label+'</label>';
 const field=type==='area'?'<textarea rows="4" name="'+id+'">'+v+'</textarea>':typeof type==='object'?'<select name="'+id+'">'+option(type,value)+'</select>':'<input type="'+type+'" name="'+id+'" value="'+v+'" '+opt+'>';
 return '<label>'+label+field+'</label>';
}
const button=(name,title,style='secondary')=>'<button type="button" data-act="'+name+'" class="'+style+'">'+title+'</button>';
function files(d){
 images={image:media(d.image),background:media(d.background)};
 return ['image','background'].map(k=>'<label>'+(k==='image'?'Imagen principal':'Fondo')+'<input type="file" accept="image/png,image/jpeg,image/webp" data-file="'+k+'"><img alt="" class="r-thumb" id="thumb-'+k+'" src="'+images[k]+'" '+(!images[k]?'hidden':'')+'>'+button('clear-'+k,'Quitar imagen')+'</label>').join('');
}
async function thumb(file,id){
 if(!file||file.size>15000000)throw Error('Usa una imagen de hasta 15 MB.');
 const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas');
 const scale=Math.min(1,1000/Math.max(bitmap.width,bitmap.height));
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 const img=canvas.toDataURL('image/webp',.76);
 if(img.length>299000)throw Error('Imagen muy grande. Elige una imagen más pequeña.');
 images[id]=img;$('thumb-'+id).src=img;$('thumb-'+id).hidden=false;
}
function permissionForm(data){
 const list=snapshot.catalog.filter(a=>!a.admin&&a.id!=='index');
 return '<details class="r-wide" open><summary>Permisos explícitos</summary><p>Los roles y perfiles suman sus permisos. Un elemento nuevo queda sin asignar.</p><div class="r-perms">'+list.map(c=>input('perm:'+c.id,esc(c.label),data.permissions?.includes(c.id),'check')).join('')+'</div></details>';
}
function editList(data,kind=section){
 return '<div class="r-list">'+data.map((item,i)=>'<article><div><b>'+esc(item.name||item.email)+'</b><small>'+esc(item.email||item.day||item.start||item.match||'')+(item.active===false?' · Inactivo':kind==='users'&&item.role!=='owner'&&!item.approved?' · Falta habilitar':'')+(item.draft?' · Borrador':'')+'</small></div><div class="r-actions">'+(item.role==='owner'&&kind==='users'?'':button('edit:'+i,'Editar'))+(kind==='users'?button('revoke:'+i,'Cerrar sesiones')+button('reset:'+i,'Enviar recuperación'):button('remove:'+i,'Eliminar'))+'</div></article>').join('')+'</div>';
}
function aiTools(){
 return '<details class="r-wide"><summary>Asistencia de IA · Borrador</summary>'+(snapshot.ai?'<p>Revisa el contenido antes de guardarlo. Evita incluir datos personales.</p>'+input('brief','Indicación para el texto, la imagen o la animación','','area')+'<div class="r-actions">'+button('textAI','Proponer texto')+button('imageAI','Proponer imagen')+button('artAI','Sugerir ambientación y animación')+'</div>':'<p>La generación requiere habilitar el proveedor de IA en el servidor. Puedes editar el contenido y subir una imagen manualmente.</p>')+'</details>';
}
function lockForm(d){
 const zone=d.zone||'America/Bogota';
 return '<p class="r-wide">El bloqueo manual tiene prioridad. Para salir solo en este equipo durante el bloqueo, utiliza Ctrl + Q y autentícate. Reabrir cancela ambas modalidades.</p>'+
 '<div class="r-wide r-actions">'+button('template','Plantilla de Año Nuevo')+button('off','Reabrir y cancelar programación')+'</div>'+
 input('manual','Bloquear ahora al publicar',d.manual,'check')+input('auto','Programar bloqueo',d.auto,'check')+
 input('reopen','Reapertura automática del horario',d.reopen,'check')+input('renewal','Modo de renovación',d.renewal,'check')+
 input('zone','Zona horaria',zone)+input('counter','Contador visible',d.counter,'check')+
 ['start','end','target'].map((k,i)=>input(k,['Fecha de bloqueo','Fecha de reapertura','Destino del contador'][i],zoneText(d[k],zone),'datetime-local')).join('')+
 input('animation','Animación',d.animation,animations)+input('font','Tipografía',d.font,{Inter:'Inter',Georgia:'Georgia','system-ui':'Sistema'})+
 input('title','Título',d.title)+input('subtitle','Subtítulo',d.subtitle)+input('message','Mensaje principal',d.message,'area')+
 input('secondary','Mensaje secundario',d.secondary,'area')+input('signature','Firma',d.signature)+input('footer','Pie de página',d.footer)+
 input('color','Fondo',d.color||'#10283F','color')+input('accent','Iluminación',d.accent||'#EFC27B','color')+files(d)+aiTools();
}
function form(d={}){
 editing=d;images={};
 const wrap=(body,tail='',save='Guardar en Firebase')=>'<form id="record" class="r-fields">'+body+'<div class="r-actions r-wide">'+(['bloqueo','seasons','messages'].includes(section)?button('preview','Vista previa'):'')+'<button type="submit">'+save+'</button>'+button('discard','Descartar')+'</div></form>'+tail;
 const pickList=type=>({'':'Sin asignar',...Object.fromEntries((cfg[type]||[]).map(i=>[i.id,i.name]))});
 if(section==='bloqueo'){
  const devices=snapshot.devices.map(x=>'<li>'+esc(snapshot.users.find(u=>u.uid===x.uid)?.name||x.uid)+' · '+esc(x.page)+' · '+esc(label(x.last))+' · '+esc(x.agent)+'</li>').join('');
  return '<div class="r-callout">'+(r.state.me.exception?'Bloqueo activo · Acceso local validado':cfg.lock?.auto&&cfg.lock.start>snapshot.now?'Bloqueo programado':'Plataforma abierta')+' · Equipos con actividad en los últimos 70 segundos</div><details><summary>Sesiones recientes ('+snapshot.devices.length+')</summary><ul>'+devices+'</ul></details>'+wrap(lockForm(d), '','Publicar configuración');
 }
 if(section==='states'){
  const items=snapshot.catalog.filter(c=>!c.admin&&c.id!=='index');
  return wrap(items.map(c=>input(c.id,esc(c.label),cfg.states?.[c.id]||(cfg.legacy?.siteControl?.enabled?.[c.id]===false?'blocked':'open'),{open:'Activo',blocked:'Bloqueado',maintenance:'En mantenimiento'})).join(''),'','Publicar en todos los dispositivos');
 }
 if(section==='audit'){
  return '<div class="r-list">'+snapshot.audit.map(x=>'<article><div><strong>'+esc(x.action)+' · '+esc(x.result)+'</strong><small>'+esc(x.detail)+'</small></div><div>'+esc(snapshot.users.find(u=>u.uid===x.uid)?.email||x.uid)+'<small>'+esc(label(x.at))+'</small></div></article>').join('')+'</div>';
 }
 if(section==='history')return '<div id="published">Consultando publicaciones…</div>';
 let content=input('name',section==='users'?'Nombre de la persona':'Nombre o título',d.name,'text','required maxlength="100"')+input('active',section==='users'?'Habilitar acceso':'Activo',section==='users'?d.active===true&&d.approved===true:d.active!==false,'check');
 if(section==='birthdays')content+=input('day','Día y mes · se ignora el año',d.day?'2000-'+d.day:'','date','required');
 if(section==='sites')content+=input('match','Sede o escenario exacto del Excel',d.match,'text','required');
 if(section==='users'){
  content+=input('email','Correo de Firebase',d.email,'email','required '+(d.email?'readonly':''))+input('role','Rol',d.role,pickList('roles'))+input('profile','Perfil',d.profile,pickList('profiles'))+input('site','Sede · sin asignar permite todas',d.site,pickList('sites'));
 }
 if(['users','roles','profiles'].includes(section))content+=permissionForm(d);
 if(['messages','seasons'].includes(section)){
  content+=input('start','Desde',d.start,'date')+input('end','Hasta, inclusive',d.end,'date')+input('from','Hora de inicio en Bogotá',d.from,'time')+input('to','Hasta las',d.to,'time')+input('yearly','Repetir cada año',d.yearly,'check')+input('priority','Prioridad · prevalece el número mayor',d.priority||1,'number','min="0" max="999"')+
   input('message','Mensaje institucional',d.message,'area')+input('signature','Firma',d.signature)+
   (section==='seasons'?input('theme','Motivo principal',d.theme,themes):input('design','Presentación',d.design,{light:'Clara',night:'Azul noche',gold:'Dorada'}))+
   input('animation','Efecto',d.animation,{auto:'Según la temporada',...animations})+input('color','Color principal',d.color||'#10283f','color')+input('accent','Contraste',d.accent||'#F3CE90','color')+files(d)+input('draft','Guardar como borrador sin publicar',d.draft??true,'check')+aiTools();
 }
 return (section==='seasons'?calendarForm():section==='users'?'<div class="r-actions">'+button('endAll','Cerrar todas las sesiones de la plataforma')+'</div>':'')+wrap(content,editList(section==='users'?snapshot.users:cfg[section]||[]),d.id||d.uid?'Guardar cambios':'Guardar registro');
}
function calendarForm(){
 const a=cfg.options||{},keys=Object.keys(themes);
 return '<form id="monthly" class="r-fields"><h3 class="r-wide">Calendario principal</h3>'+input('enabled','Activar ambientación',a.enabled!==false,'check')+input('reduce','Desactivar movimiento',a.reduce,'check')+input('manual','Sustitución manual',a.manual,{'':'Automático por mes',...themes})+'<details class="r-wide"><summary>Asignar los doce meses</summary><div class="r-fields">'+monthNames.map((m,i)=>input('m'+i,m,a.calendar?.[i]||'',{'':'Automático · '+themes[keys[i+1]],...themes})).join('')+'</div></details><button>Publicar calendario</button></form><h3>Temporada personalizada</h3>';
}
function values(form){
 const data={...images};for(const field of form.elements)if(field.name)data[field.name]=field.type==='checkbox'?field.checked:field.value;
 data.permissions=Object.keys(data).filter(k=>k.startsWith('perm:')&&data[k]).map(k=>k.slice(5));if(editing?.id)data.id=editing.id;
 if(section==='birthdays')data.day=data.day.slice(5);
 if(section==='bloqueo')for(const k of ['start','end','target'])data[k]=instant(data[k],data.zone);
 return data;
}
async function load(){
 snapshot=await call('panel');cfg=snapshot.cfg;section=Object.hasOwn(groups,location.hash.slice(1))?location.hash.slice(1):'bloqueo';
 $('adminTabs').innerHTML=Object.entries(groups).map(([id,title])=>'<a href="#'+id+'" '+(id===section?'aria-current="page"':'')+'>'+title+'</a>').join('');
 $('sectionName').textContent=section==='bloqueo'?'Centro de control – Contador y bloqueo global':groups[section];$('panelContent').innerHTML=form(section==='bloqueo'?cfg.lock||{zone:'America/Bogota'}:{});
 window.dispatchEvent(new CustomEvent('rpt:work-saved',{detail:{formId:'record'}}));
 if(section==='history'){
  const history=await call('history');if($('published'))$('published').innerHTML=history.rows.map(x=>'<article><b>'+esc(x.content.name)+'</b><p>'+esc(x.content.message)+'</p><small>'+esc(label(x.at))+'</small></article>').join('')||'Sin publicaciones guardadas.';
 }
}
async function run(fn){
 if(working){if(fn===load)pendingView=true;return}working=true;$('panelContent').inert=true;
 try{await fn()}catch(e){notice(e.message)}finally{working=false;$('panelContent').inert=false;if(pendingView){pendingView=false;queueMicrotask(()=>run(load))}}
}
async function save(action,d={},warning='¿Confirmas el envío de estos cambios a todos los dispositivos?'){
 if(!confirm(warning))return;
 await call(action,{...d,rev:cfg.rev||''});notice('Firebase confirmó la operación.');await r.sync(true);await load();
}
$('panelContent').onsubmit=e=>{e.preventDefault();const f=e.target;run(async()=>{
 const data=values(f);
 if(f.id==='monthly')return save('options',{data:{...data,calendar:monthNames.map((_,i)=>data['m'+i])}});
 if(section==='users')return save('user',data,data.active?'¿Habilitar esta cuenta con los permisos seleccionados?':'¿Guardar la cuenta sin acceso?');
 if(section==='states')return save('states',{states:data});
 if(section==='bloqueo')return save('lock',{data},data.manual?'El bloqueo se aplicará ahora a todos los dispositivos. Usa Ctrl + Q para volver a administrar. ¿Confirmas?':undefined);
 return save('record',{type:section,data},data.draft?'¿Guardar el borrador privado?':undefined);
})};
$('panelContent').onchange=e=>{const id=e.target.dataset.file;if(id)run(async()=>{await thumb(e.target.files[0],id);e.target.value=''})};
$('panelContent').onclick=e=>{
 const cmd=e.target.closest('[data-act]')?.dataset.act;if(!cmd)return;e.preventDefault();
 const [op,num]=cmd.split(':'),row=(section==='users'?snapshot.users:cfg[section]||[])[num];
 run(async()=>{
  if(op==='endAll'){
   if(!confirm('Se cerrarán todas las sesiones, incluida la tuya. ¿Confirmas el cierre general?'))return;
   await call('endAll',{rev:cfg.rev||''});return r.leave('El administrador cerró las sesiones de la plataforma.',false);
  }
  if(op==='discard')return load();
  if(op==='template'||op==='edit'){
   $('panelContent').innerHTML=form(op==='template'?{...yearTemplate}:row);$('record').scrollIntoView({block:'start'});return;
  }
  if(op==='remove')return save('record',{type:section,data:{id:row.id},remove:true},'¿Eliminar este registro de Firebase?');
  if(op==='off')return save('lock',{off:true},'¿Reabrir la plataforma y cancelar el bloqueo automático anterior?');
  if(op==='revoke')return save('revoke',{uid:row.uid},'¿Cerrar todas las sesiones de esta cuenta?');
  if(op==='reset'){
   if(!confirm('¿Enviar instrucciones de recuperación al correo de esta cuenta?'))return;
   const {authMod,auth}=await firebase();await authMod.sendPasswordResetEmail(auth,row.email);await call('log',{name:'Correo de recuperación solicitado'});notice('Solicitud enviada.');return;
  }
  if(op.startsWith('clear-')){const k=op.slice(6);images[k]='';$('thumb-'+k).hidden=true;return}
  const f=$('record'),d=values(f);
  if(op==='preview'){
   const b=$('previewBody');$('previewDialog').showModal();
   if(section==='bloqueo')screen(b,{...d,reduce:cfg.options?.reduce},r.now);
   else{b.innerHTML='<article class="r-hero"><h1>'+esc(d.name)+'</h1><p>'+esc(d.message)+'</p><small>'+esc(d.signature)+'</small></article>';decorate(b.firstElementChild,{...d,theme:d.theme||'normal'});}
  }
  if(['textAI','imageAI','artAI'].includes(op)){
   if(!confirm('¿Enviar la indicación y el contexto de la versión al proveedor de IA para generar un borrador?'))return;
   const result=await call('ai',{kind:op==='textAI'?'text':'image',prompt:[op==='artAI'?'Sugiere una ambientación y animación usando solamente luces, nieve, pirotecnia o sin movimiento.':op==='textAI'?'Escribe solo el mensaje institucional.':'Diseña una imagen sin texto.',d.name||d.title,d.start,d.end,d.brief].join(' ')});
   if(op==='artAI'){f.elements.brief.value=result.text;notice('Sugerencia lista para revisar y aplicar manualmente.');return}
   if(result.text)f.elements.message.value=result.text;
   if(result.image)await thumb(await (await fetch(result.image)).blob(),'image');
   if(f.elements.draft)f.elements.draft.checked=true;
   notice('Borrador listo para revisar. No se ha publicado.');
  }
 });
};
$('previewClose').onclick=()=>$('previewDialog').close();$('previewDialog').onclose=stopScene;
$('panelRefresh').onclick=()=>run(load);
window.addEventListener('hashchange',()=>run(load));run(load);
