import {requireControlAccess} from './admin-records.js';
requireControlAccess();
const search=document.getElementById('adminToolSearch'),status=document.getElementById('adminSearchStatus');
const fold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
import {observe} from './presentation-store.js';
import {formatBogota} from './maintenance-state.js';
const choices=[...document.querySelectorAll('[data-group]')],sections=[...document.querySelectorAll('[data-tool-category]')];
const byId=id=>document.getElementById(id);
let selected=location.hash.slice(1);
if(!choices.some(b=>b.dataset.group===selected))selected='general';
function filter(){
 const term=fold(search.value.trim());let count=0;
 for(const b of choices)b.setAttribute('aria-pressed',String(!term&&b.dataset.group===selected));
 for(const panel of sections){
  let found=0;
  for(const el of panel.querySelectorAll('[data-admin-tool]')){
   el.hidden=!!term&&!fold(el.dataset.search+' '+panel.querySelector('h2').textContent).includes(term);
   if(!el.hidden)found++;
  }
  for(const x of panel.querySelectorAll('.hub-summary,.hub-related'))x.hidden=!!term;
  panel.hidden=term?found===0:panel.id!=='section-'+selected;
  count+=found;
 }
 status.textContent=term?(count?count+' resultados':'No se encontraron herramientas.'):'';
}
for(const b of choices)b.onclick=()=>{
 selected=b.dataset.group;search.value='';filter();
 history.replaceState(null,'','#'+selected);
};
search.addEventListener('input',filter);filter();
const session=window.RPTNavigation.session();
byId('hubName').textContent=session.user.displayName||session.user.username;
byId('hubDevice').textContent='Este navegador · '+session.deviceId.slice(-6);
byId('hubLogin').textContent=formatBogota(session.loginAt);
observe(s=>{byId('hubCloud').textContent=s.online?(s.owner?'Firebase · Propietario':'Firebase · Lectura'):s.error||!navigator.onLine?'Sin conexión':'Conectando…'});
function states(){
 byId('hubEvents').textContent=localStorage.getItem('eventDataUpdatedAt')?formatBogota(localStorage.getItem('eventDataUpdatedAt')):'Sin datos locales';
 const excel=document.querySelector('[data-tool-status="excel"]'),updates=document.querySelector('[data-tool-status="updates"]');
 if(excel){const name=localStorage.getItem('excelSync:fileName');excel.textContent=name?'Archivo registrado: '+name:'Sin archivo vinculado en este navegador';}
 if(updates){const value=window.RPTUpdates?.state,labels={checking:'Comprobando versión',current:'Versión verificada',available:'Actualización preparada',error:'Comprobación pendiente de reintento',completed:'Actualización completada'};updates.textContent=labels[value?.phase]||'Consulta el progreso de la versión';}
}
states();window.addEventListener('rptUpdateState',states);window.addEventListener('rptMasterStatus',states);window.addEventListener('storage',states);
