import {requireControlAccess} from './admin-records.js';
requireControlAccess();
const search=document.getElementById('adminToolSearch'),status=document.getElementById('adminSearchStatus');
const fold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
search.addEventListener('input',()=>{const query=fold(search.value);let count=0;for(const card of document.querySelectorAll('[data-admin-tool]')){card.hidden=!fold(card.dataset.search).includes(query);if(!card.hidden)count++;}for(const group of document.querySelectorAll('[data-tool-category]'))group.hidden=![...group.querySelectorAll('[data-admin-tool]')].some(card=>!card.hidden);status.textContent=query?(count?count+' herramientas coinciden.':'No hay herramientas que coincidan.'):' ';});
function states(){
 const excel=document.querySelector('[data-tool-status="excel"]'),updates=document.querySelector('[data-tool-status="updates"]');
 if(excel){const name=localStorage.getItem('excelSync:fileName');excel.textContent=name?'Archivo registrado: '+name:'Sin archivo vinculado en este navegador';}
 if(updates){const value=window.RPTUpdates?.state,labels={checking:'Comprobando versión',current:'Versión verificada',available:'Actualización preparada',error:'Comprobación pendiente de reintento',completed:'Actualización completada'};updates.textContent=labels[value?.phase]||'Consulta el progreso de la versión';}
}
states();window.addEventListener('rptUpdateState',states);window.addEventListener('rptMasterStatus',states);window.addEventListener('storage',states);
