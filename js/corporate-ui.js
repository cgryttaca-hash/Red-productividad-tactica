// Adaptación de presentación: conserva las filas, controles, valores y manejadores originales.
const html=document.documentElement,page=html.dataset.page;
const labels={search:'Buscar empresa o salón',dateFrom:'Fecha inicial',dateTo:'Fecha final',ownNewPassword:'Nueva contraseña',issueSearch:'Buscar incidencia'};
for(const[id,label]of Object.entries(labels)){const node=document.getElementById(id);if(node&&!node.labels?.length&&!node.hasAttribute('aria-label'))node.setAttribute('aria-label',label);}
const icons={logoutButton:'log-out',btnInicio:'arrow-left',btnBack:'arrow-left',backToAdminDirectory:'arrow-left',btnLoad:'folder-open',btnPrint:'printer',btnPreview:'eye',resetBtn:'refresh-cw',toggleFiltersBtn:'search',btnNextEvents:'calendar-days',btnPrevDate:'chevron-left',btnNextDate:'chevron-right',addCoworkRow:'plus',closeNextEventsModal:'x',mobileRefresh:'refresh-cw',mobileCopyDetail:'copy',mobileCloseDetail:'x',agendaEnablePush:'bell',agendaDisablePush:'bell',agendaCheckPush:'refresh-cw',checkSystemUpdate:'refresh-cw',restoreSystemVersion:'archive',refreshValidation:'refresh-cw',exportValidation:'download',refreshInformation:'refresh-cw',closeShare:'x',nativeShare:'arrow-up-right',copyShareText:'copy',loginButton:'lock-keyhole',adminAccessSubmit:'shield-check',adminAccessClose:'x'};
const declared=new Set(Object.keys(icons));
function clean(value){return value.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/^[\s←↻↗→‹›×✓✔✕✖+]+/,'').trim();}
function control(node){
 if(node.closest('.corp-home-access,.event-summary-row,.op-calendar-event,.op-kpi'))return;
 const id=node.id,action=node.dataset.action;let mark=icons[id]||(action==='delete'?'trash-2':action==='password'?'lock-keyhole':node.classList.contains('row-delete')?'trash-2':null);
 if(!mark){if(node.type==='submit')mark='check-check';else if(node.matches('[data-install-app]'))mark='download';}
 if(mark){node.classList.add('corp-control');node.style.setProperty('--corp-control-icon',`url("${new URL('assets/operations/'+mark+'.svg',document.baseURI).href}")`);for(const child of [...node.childNodes])if(child.nodeType===Node.TEXT_NODE){const value=clean(child.nodeValue);if(value!==child.nodeValue.trim())child.nodeValue=value;}
  if(!node.textContent.trim()&&!node.hasAttribute('aria-label'))node.setAttribute('aria-label',node.title||'Cerrar');
  node.querySelectorAll(':scope>svg').forEach(svg=>svg.setAttribute('data-corp-replaced-icon',''));
 }
}
function tables(){
 for(const table of document.querySelectorAll('table')){
  if(table.closest('.agenda-preview-document,#previewContent,.print-preview'))continue;
  const headers=[...table.querySelectorAll('thead tr:first-child th')];if(!headers.length)continue;
  table.classList.add('corp-responsive-table');if(table.id==='dataTable')for(const tr of table.querySelectorAll('tbody tr')){const color=tr.style.backgroundColor;tr.dataset.corpDateState=color==='rgb(255, 243, 205)'?'today':color==='rgb(219, 234, 254)'?'near':color==='rgb(220, 252, 231)'?'future':'past';}headers.forEach(th=>{if(!th.hasAttribute('scope'))th.scope='col';});
  for(const tr of table.querySelectorAll('tbody tr'))for(const[cell,index]of [...tr.cells].map((cell,index)=>[cell,index])){if(cell.colSpan>1)continue;const label=(headers[index]?.textContent||'').trim();if(cell.dataset.corpLabel!==label)cell.dataset.corpLabel=label;}
 }
}
let queued=false;
function refresh(){queued=false;document.querySelectorAll('button').forEach(control);tables();}
function schedule(){if(!queued){queued=true;requestAnimationFrame(refresh);}}
refresh();
const observer=new MutationObserver(records=>{if(records.some(record=>record.type==='childList'))schedule();});observer.observe(document.body,{childList:true,subtree:true});
window.addEventListener('pagehide',()=>observer.disconnect());window.addEventListener('pageshow',event=>{if(event.persisted){observer.observe(document.body,{childList:true,subtree:true});schedule();}});
if(page==='asistente')import('./assistant-config.js').then(({ASSISTANT_CONFIG})=>{if(!ASSISTANT_CONFIG.enabled||!ASSISTANT_CONFIG.apiBaseUrl){const field=document.getElementById('assistantQuestion');const optional=field?.closest('article');if(optional)optional.hidden=true;}});
