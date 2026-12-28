import * as store from './documentos-store.js';
import {observe,state,start} from './presentation-store.js';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const dialog=$('#detail'),viewer=$('#preview'),filters=$('#filters'),fields=filters.elements;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(id,text,primary=false)=>`<button type="button" id="${id}" class="${primary?'primary':''}">${esc(text)}</button>`;
const local=d=>d?d.split('-').reverse().join('/'):'Sin fecha';
const when=t=>new Date(t).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Bogota'});
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const options=(a,value='')=>a.map(x=>`<option ${x===value?'selected':''} value="${esc(x)}">${esc(x)}</option>`).join('');
const label=s=>`<span class="pill ${({'Completo':'good','Incompleto':'pending','No aplica':'na'})[s]||''}">${s}</span>`;
const errorText=e=>({NotAllowedError:'Se perdió el permiso. Pulsa Recuperar permiso y vuelve a intentarlo.',NotFoundError:'No se localizó el archivo o su carpeta. Revisa la ubicación.',QuotaExceededError:'Falta espacio para el índice local. Conserva la carpeta y revisa el almacenamiento.'})[e.name]||e.message;
let book,visible=[],page=0,loading=0,write=false,busy=false,previewURL='',archiveMode=false;
const supported=typeof window.showDirectoryPicker==='function'&&!!navigator.locks;
const tell=text=>{const n=dialog.open?$('#warning'):$('#notice');n.textContent=text;if(dialog.open&&text)dialog.scrollTop=0};
function action(fn){return async e=>{
 e?.preventDefault();if(busy)return;
 const el=e?.submitter||e?.currentTarget;
 try{busy=true;if(el)el.disabled=true;store.check();tell('');await fn(e)}
 catch(err){if(err.name!=='AbortError')tell(errorText(err))}
 finally{busy=false;if(el)el.disabled=false}
}}
function click(q,fn){const el=$(q);if(el)el.onclick=action(fn)}
function open(title,html){
 $('#heading').textContent=title;$('#warning').textContent='';$('#body').innerHTML=html;
 const keep=dialog.open&&dialog.dataset.record&&dialog.dataset.record===title;dialog.dataset.record=title;if(!dialog.open)dialog.showModal();if(!keep)dialog.scrollTop=0;
}
$('#exit').onclick=()=>dialog.close();$('#preview button').onclick=()=>viewer.close();
viewer.onclose=()=>{if(previewURL)URL.revokeObjectURL(previewURL);previewURL='';$('#preview div:last-child').replaceChildren()};
dialog.onclose=()=>{$('#body').replaceChildren();if(store.available())refresh()};
function blocked(){
 loading++;book=null;visible=[];viewer.close();dialog.close();
 $('#rows').replaceChildren();$('#content').hidden=true;$('#mode').textContent='';
 tell(state.online?'Módulo deshabilitado por la administración.':'Se necesita conexión para confirmar la disponibilidad. Los documentos permanecen en tu carpeta.');
}
async function refresh(){
 if(!store.available()){blocked();return}
 const n=++loading;
 try{
  const b=await store.read(),canWrite=store.writable(),granted=await store.permission(b.root,canWrite);
  if(n!==loading||!store.available())return;
  book=b;write=canWrite;$('#content').hidden=false;
  $('#mode').textContent=write?'Gestión local':'Solo consulta';
  const root=b.root;
  $('#directory').innerHTML=`<div><strong>${root?esc(root.name||'Carpeta de expedientes'):'Carpeta principal de expedientes'}</strong>
   <p>${!supported?'Este navegador no admite la selección directa. Abre un expediente y descarga su estructura en ZIP.':
    !root?(write?'Selecciona dónde guardar los documentos en este equipo. Los eventos anteriores se crean solo al elegirlos.':'Un administrador debe configurar la carpeta en este perfil.'):
    granted?'Acceso confirmado en este equipo. Los archivos permanecen en esta ubicación.':'Permiso pendiente. Puedes recuperar el acceso sin crear otra carpeta.'}</p></div>
    <div class="actions">${root&&!granted?button('restore','Recuperar permiso'):''}${supported&&write?button('choose',root?'Cambiar ubicación':'Seleccionar carpeta'):''}${root&&granted?button('verify','Comprobar acceso'):''}</div>`;
  click('#choose',async()=>{
   if(book.root&&!confirm('La nueva ubicación se usará para expedientes pendientes y nuevos. Los existentes conservarán su ubicación. ¿Continuar?'))return;
   const root=await showDirectoryPicker({id:'rpt-documentos',mode:'readwrite'});
   await store.choose(root,b.revision);await refresh();tell('Ubicación verificada. Usa Crear pendientes para completar los expedientes registrados.');
  });
  click('#restore',async()=>{
   if(!await store.permission(root,write,true))throw Error('Permiso pendiente. Autoriza la carpeta desde el navegador.');
   await refresh();tell('Permiso recuperado.');
  });
  click('#verify',async()=>{await refresh();tell('Se comprobó el permiso de la carpeta principal.')});
  const active=b.records.filter(r=>r.live),list=active.map(store.summary),created=active.filter(r=>r.created);
  $('#metrics').innerHTML=[['Total de eventos',active.length],['Expedientes creados',created.length],['Completos',list.filter(x=>x.label==='Completo').length],['Incompletos',list.filter(x=>x.label==='Incompleto').length],['Documentos pendientes',list.reduce((a,x)=>a+x.pending,0)]].map(([s,v])=>`<div>${s}<b>${v}</b></div>`).join('');
  const inactive=b.records.filter(r=>!r.live&&r.created);
  if(!inactive.length)archiveMode=false;
  const records=archiveMode?inactive:active;
  const pending=active.filter(r=>r.created&&!r.path&&store.proposed(r.event));
  $('#tools').innerHTML=(inactive.length?button('archived',archiveMode?'Volver a vigentes':'Fuera de Agenda ('+inactive.length+')'):'')+
   (write&&!archiveMode?button('historic','Crear históricos'):'')+
   (pending.length&&granted&&write?button('batch','Crear pendientes ('+pending.length+')',true):'')+button('update','Actualizar');
  click('#update',async()=>{await refresh();tell('Índice local actualizado.')});
  click('#archived',()=>{archiveMode=!archiveMode;page=0;return refresh()});
  click('#batch',()=>batch(pending));
  click('#historic',()=>{
   const list=visible.filter(r=>!r.created);
   if(!list.length)throw Error('No hay expedientes históricos por crear con estos filtros.');
   open('Crear expedientes históricos',`<p>Selecciona únicamente los eventos que deseas preparar. Se usarán los filtros actuales.</p><div class="checklist">${list.map(r=>`<label><input type="checkbox" value="${r.id}">${esc([local(r.event.date),r.event.company,r.event.room,r.event.time,r.review?'Revisar vínculo':''].filter(Boolean).join(' · '))}</label>`).join('')}</div>${button('selected','Crear seleccionados',true)}`);
   click('#selected',()=>batch(all('#body input:checked').map(i=>list.find(r=>r.id===i.value))));
  });
  for(const key of ['year','month','company','pay','state']){
   const f=fields.namedItem(key),old=f.value;
   const values=key==='month'?store.months:key==='state'?['No iniciado','Incompleto','Completo','No aplica']:
    [...new Set(records.map(r=>key==='year'?r.event.date.slice(0,4):r.event[key]).filter(Boolean))].sort();
   f.innerHTML='<option value="">Todos</option>'+options(values,old);
  }
  draw();
 }catch(e){if(n===loading)tell(errorText(e))}
}
async function batch(list){
 if(!list.length)throw Error('Selecciona al menos un evento.');
 if(!confirm('¿Preparar '+list.length+' expedientes? Se crearán carpetas solo si hay permiso. No se moverán archivos.'))return;
 await store.change(list.map(r=>r.id),book.revision,store.create);
 dialog.close();await refresh();
 const done=book.records.filter(r=>r.path&&list.some(x=>x.id===r.id)).length;
 tell(done+' carpetas verificadas · '+(list.length-done)+' pendientes de creación.');
}
function draw(){
 if(!book)return;
 const f=Object.fromEntries(new FormData(filters)),q=normalize(f.q.trim());
 visible=book.records.filter(r=>{
  if(archiveMode?r.live||!r.created:!r.live)return false;
  const e=r.event;
  return (!q||normalize([...Object.values(e),local(e.date),r.path].join(' ')).includes(q))&&(!f.date||e.date===f.date)&&(!f.year||e.date.startsWith(f.year))&&(!f.month||store.months[Number(e.date.slice(5,7))-1]===f.month)&&(!f.company||e.company===f.company)&&(!f.pay||e.pay===f.pay)&&(!f.state||store.summary(r).label===f.state);
 }).sort((a,b)=>a.event.date.localeCompare(b.event.date)||a.event.company.localeCompare(b.event.company,'es'));
 const start=page*40;if(start>=visible.length&&page){page=0;return draw()}
 $('#result').textContent=(archiveMode?'Fuera de la Agenda · ':'')+visible.length+(visible.length===1?' evento':' eventos')+' · Los indicadores superiores corresponden a la Agenda completa.';
 const headings=all('th').map(n=>n.textContent);
 $('#rows').innerHTML=visible.slice(start,start+40).map(r=>{
  const e=r.event,s=store.summary(r);
  const path=r.path?esc(r.path.split('/').pop())+(r.original!==store.proposed(e)?'<small>Revisar nombre</small>':''):r.created?'Creación pendiente':r.review?'Revisar coincidencia':'Sin crear';
  return '<tr>'+[local(e.date),'<strong>'+esc(e.company||'—')+'</strong>',esc(e.name||'—')+'<small>'+esc([e.room,e.time].filter(Boolean).join(' · '))+'</small>',esc(e.pay||'—'),path,s.received,s.pending,label(s.label),`<button data-open="${r.id}">Abrir expediente</button>`].map((cell,i)=>`<td data-label="${headings[i]}">${cell}</td>`).join('')+'</tr>';
 }).join('')||'<tr><td colspan="9">'+(book.records.length?'No hay coincidencias.':'Sin eventos. La programación se toma del Archivo Maestro o de la Agenda publicada.')+'</td></tr>';
 all('[data-open]').forEach(el=>el.onclick=action(()=>detail(el.dataset.open)));
 $('#pager').innerHTML=(page?button('prev','Anterior'):'')+(visible.length>start+40?button('next','Siguiente'):'');
 click('#prev',()=>{page--;draw()});click('#next',()=>{page++;draw()});
}
filters.oninput=()=>{page=0;draw()};filters.onreset=()=>queueMicrotask(()=>{page=0;draw()});filters.onsubmit=e=>e.preventDefault();
function download(file,name){
 store.check();const a=document.createElement('a'),url=URL.createObjectURL(file);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function preview(file){
 const ext=file.name.split('.').pop().toLowerCase(),types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf'};
 const target=$('#preview div:last-child');target.replaceChildren();$('#preview strong').textContent=file.name;
 if(['txt','csv'].includes(ext)){
  const pre=document.createElement('pre');pre.textContent=await file.slice(0,500000).text()+(file.size>500000?'\nVista parcial. Descarga el archivo para leerlo completo.':'');target.append(pre);
 }else{
  if(!Object.hasOwn(types,ext))throw Error('Usa Descargar para abrir este formato en su aplicación.');
  previewURL=URL.createObjectURL(file.slice(0,file.size,types[ext]));
  const el=document.createElement(ext==='pdf'?'iframe':'img');el.src=previewURL;el.title=file.name;target.append(el);
 }
 store.check();viewer.showModal();
}
const checks=(r,ids=[])=>`<div class="checklist">${r.needs.map(n=>`<label><input type="checkbox" name="need" value="${n.id}" ${ids.includes(n.id)?'checked':''}>${esc(n.label)}</label>`).join('')}</div>`;
async function exportFolder(r,files,correct=false){
 const path=correct?store.proposed(r.event):r.path||store.proposed(r.event);
 if(!path)throw Error('Se requiere una fecha y empresa válidas.');
 if(!confirm('¿Descargar una copia ZIP en '+path+'? No se modificará la carpeta original.'))return;
 const {archive}=await import('./documentos-zip.js');
 const blob=await archive([{path:path+'/'},...files.map(file=>({path:path+'/'+file.name,file}))]);
 download(blob,'Expediente-'+r.id.slice(0,8)+'.zip');
 tell('Descarga solicitada. El ZIP no cambia la ubicación ni registra archivos físicos.');
}
async function detail(id){
 const b=await store.read(),r=b.records.find(x=>x.id===id);if(!r)throw Error('Actualiza la lista de eventos.');
 const e=r.event,s=store.summary(r),path=store.proposed(e),mismatch=r.path&&path!==r.original;
 let access=false;
 if(r.path)try{await store.directory(b,r);access=true}catch{}
 const previous=b.records.filter(x=>!x.live&&x.created);
 const editable=store.writable(),canAdd=editable&&access&&await store.permission(b.root,true);
 const info=await Promise.all(r.files.map(async f=>{
  if(!access)return 'Sin acceso';
  try{const dir=await store.directory(b,r),file=await (await dir.getFileHandle(f.name)).getFile();
   return file.size===f.size&&file.lastModified===f.modified?'Disponible':'Verificar archivo';
  }catch{return 'No localizado'}
 }));
 store.check();
 open(e.company||'Expediente',`<p>${esc([local(e.date),e.name,e.room,e.time,e.pay].filter(Boolean).join(' · '))}</p>
 <small>Identificador ${r.id}${r.created?' · Registrado el '+when(r.created):' · Sin registrar'}</small>
 <div class="box"><strong>${esc(r.path||path||'Revisa fecha y empresa en la Agenda')}</strong>
 <p>${r.path?(access?'Carpeta accesible en este equipo':'Carpeta registrada sin acceso. Selecciona o autoriza la ubicación original.'):(r.created?'Carpeta pendiente de creación.':'Ubicación propuesta.')}</p>
 ${mismatch?`<p class="alert">La Agenda cambió. Se conserva la carpeta original. Nombre propuesto para una copia en ZIP · ${esc(path)}</p>`:''}
 ${r.review?'<p class="alert">La fila cambió de identidad. Revisa los expedientes fuera de Agenda antes de crear uno nuevo.</p>':''}
 ${editable&&r.live&&!r.created&&previous.length?`<details><summary>Vincular un expediente fuera de Agenda</summary><p>Úsalo solo si confirmaste que se trata del mismo evento. La carpeta y los archivos se conservarán.</p><div class="actions"><select aria-label="Expediente anterior" id="previous"><option value="">Seleccionar expediente…</option>${previous.map(x=>`<option value="${x.id}">${esc([local(x.event.date),x.event.company,x.event.name,x.event.room,x.event.time,x.id.slice(0,8)].filter(Boolean).join(' · '))}</option>`).join('')}</select>${button('relink','Vincular')}</div></details>`:''}
 <div class="actions">${editable&&!r.path?button('prepare',r.created?'Crear carpeta':'Crear expediente',true):''}${button('checkFiles','Actualizar estado')}${access&&r.files.length?button('allFiles','Descargar archivos ZIP'):''}${mismatch&&path&&access?button('correct','Descargar copia corregida'):''}</div>
 </div>
 ${!r.path||!supported?`<details><summary>Descargar estructura ZIP</summary><p>Puedes incluir archivos en la descarga. No se marcan como recibidos ni se modifica el disco de origen.</p><div class="actions"><input id="zipFiles" type="file" multiple>${button('zip','Generar ZIP')}</div></details>`:''}
 <div class="line"><h3>Requisitos documentales</h3>${label(s.label)}</div>
 <p>${s.total} requisitos · ${s.received} recibidos · ${s.pending} pendientes · ${s.na} no aplican</p>
 ${r.created?r.needs.map(n=>`<div class="line"><div>${esc(n.label)}${editable?`<button class="rename" data-rename="${n.id}" aria-label="Renombrar ${esc(n.label)}">Editar</button>`:''}<small> ${esc(r.files.filter(f=>f.links.includes(n.id)).map(f=>f.name).join(', '))}</small></div>${editable?`<select aria-label="${esc(n.label)}" data-status="${n.id}">${options(['Pendiente','Recibido','Pendiente de revisión','No aplica'],n.state)}</select>`:esc(n.state)}</div>`).join(''):store.defaults.map(esc).join(' · ')}
 ${r.created&&editable?'<form id="extra" class="actions"><input required maxlength="90" aria-label="Nuevo requisito" placeholder="Nuevo requisito"><button>Agregar requisito</button></form>':''}
 ${canAdd?`<form id="attach" class="box"><label>Adjuntar documentos<input name="files" type="file" required multiple></label><p>Selecciona los requisitos que cumple cada adjunto. Déjalos en blanco si es un documento adicional.</p>${checks(r)}<button class="primary">Guardar en la carpeta</button></form>`:''}
 <h3>Documentos registrados (${r.files.length})</h3>
 ${r.files.map((f,i)=>`<div class="box"><strong>${esc(f.name)}</strong><p>${f.size.toLocaleString('es-CO')} bytes · ${when(f.at)} · ${info[i]}</p><small>${esc(r.needs.filter(n=>f.links.includes(n.id)).map(n=>n.label).join(', ')||'Documento adicional')}</small>
 <div class="actions">${access&&!['No localizado','Sin acceso'].includes(info[i])?(btnPreview(f,i)+button('d'+i,'Descargar')):''}</div>
 ${editable?`<details><summary>Vincular requisitos</summary><form data-link="${f.id}">${checks(r,f.links)}<button>Actualizar vínculos</button></form></details>`:''}</div>`).join('')}
 <details><summary>Historial del expediente</summary>${r.log.slice().reverse().map(x=>`<p>${when(x.at)} · ${esc(x.user)} · ${esc(x.action)}</p>`).join('')}</details>`);
 const update=async(task,msg='')=>{
  await store.change([id],b.revision,task);await detail(id);if(msg)tell(msg);
 };
 click('#prepare',async()=>{
  if(r.review&&!confirm('La fila puede corresponder a un expediente anterior. ¿Crear uno independiente?'))return;
  if(!r.path&&r.created&&!await store.permission(b.root,true))throw Error('Selecciona la carpeta o recupera el permiso en la pantalla principal.');
  await update(store.create);
 });
 click('#relink',async()=>{
  const old=$('#previous').value;
  if(!old)throw Error('Selecciona un expediente anterior.');
  if(!confirm('¿Confirmas que es el mismo evento? El historial y los archivos quedarán vinculados con esta fila.'))return;
  await store.change([id],b.revision,(data,rec)=>store.recoverLink(data,rec,old));await detail(old);
 });
 all('[data-rename]').forEach(btn=>btn.onclick=action(async()=>{
  const item=r.needs.find(x=>x.id===btn.dataset.rename),text=prompt('Nombre del requisito',item.label);
  if(text!==null&&text!==item.label)await update((_,x)=>store.renameRequirement(x,item.id,text));
 }));click('#checkFiles',()=>detail(id));
 click('#zip',()=>exportFolder(r,[...$('#zipFiles').files]));
 const zipped=async correct=>{
  const files=[];for(const f of r.files)files.push(await store.fileAt(b,r,f));
  await exportFolder(r,files,correct);
 };
 click('#correct',()=>zipped(true));click('#allFiles',()=>zipped(false));
 all('[data-status]').forEach(el=>el.onchange=action(async()=>{
  const prev=r.needs.find(n=>n.id===el.dataset.status).state;
  try{await update((_,rec)=>store.status(rec,el.dataset.status,el.value))}
  catch(e){el.value=prev;throw e}
 }));
 if($('#extra'))$('#extra').onsubmit=action(()=>update((_,x)=>store.requirement(x,$('#extra input').value)));
 if($('#attach'))$('#attach').onsubmit=action(async ev=>{
  const f=ev.target,links=new FormData(f).getAll('need'),files=[...f.elements.namedItem('files').files];
  let rev=b.revision;
  for(const file of files){
   await store.change([id],rev,(data,rec)=>store.attach(data,rec,file,links));rev++;
  }
  await detail(id);
 });
 all('[data-link]').forEach(el=>el.onsubmit=action(()=>update((_,rec)=>store.relate(rec,el.dataset.link,new FormData(el).getAll('need')))));
 r.files.forEach((f,i)=>{
  click('#v'+i,async()=>preview(await store.fileAt(b,r,f)));
  click('#d'+i,async()=>download(await store.fileAt(b,r,f),f.name));
 });
}
function btnPreview(f,i){return /\.(pdf|png|webp|jpg|jpeg|csv|txt)$/i.test(f.name)?button('v'+i,'Ver'):''}
let online=false;
observe(()=>{
 if(!store.available()){online=false;blocked();return}
 if(!online){online=true;tell('');refresh()}
});
addEventListener('rptDocumentos',()=>{if(!dialog.open)refresh()});
addEventListener('focus',()=>{if(!dialog.open&&store.available())refresh()});
addEventListener('pageshow',()=>{if(store.available())refresh()});
addEventListener('pagehide',()=>{online=false;blocked()});
store.watchAgenda();start();window.RPTPageLoad?.ready();
