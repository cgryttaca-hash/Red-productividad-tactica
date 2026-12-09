import {request,can} from '../core/enterprise-api.js';
let current={revision:0,rows:[]},loading;
function legacyBackup(){if(!localStorage.getItem('rptLegacyDataV5')&&localStorage.getItem('eventData')){localStorage.setItem('rptLegacyDataV5',JSON.stringify({savedAt:new Date().toISOString(),rows:JSON.parse(localStorage.getItem('eventData')),sheets:localStorage.getItem('eventDataSheets'),fileName:localStorage.getItem('excelSync:fileName')}));}}
export function program(){return current;}
function accept(value){const changed=current.revision!==value.revision;current=value;if(value.revision&&changed){legacyBackup();localStorage.setItem('eventData',JSON.stringify(value.rows));localStorage.setItem('eventDataUpdatedAt',value.updatedAt);localStorage.setItem('rptEnterpriseRevisionV6',String(value.revision));window.dispatchEvent(new CustomEvent('eventDataUpdated',{detail:{serverRevision:value.revision}}));}return value;}
export async function loadOfficial(){if(loading)return loading;loading=request('/program').then(accept).finally(()=>loading=null);return loading;}
export async function importOfficial(rows,{fileName='Archivo Maestro',confirm=true}={}){if(!can('program.import'))throw Error('No tienes permiso para importar.');if(!confirm)throw Error('Confirma el reemplazo de la programación.');legacyBackup();return accept(await request('/program/import',{method:'POST',body:{rows,expectedRevision:current.revision,confirm:true,fileName}}));}
export async function editEvent(id,row,remove=false,expectedRevision=current.revision){return accept(await request(id?'/events/'+encodeURIComponent(id):'/events',{method:remove?'DELETE':id?'PATCH':'POST',body:{row,expectedRevision,confirm:remove}}));}
export async function beforeExcelSave(rows,file){
 const normalized=JSON.parse(JSON.stringify(rows)),next=JSON.stringify(normalized);
 if(localStorage.getItem('rptExcelApprovedHashV6')===next&&current.source?.type==='excel')return current;
 if(!window.RPTAdminAccess?.hasAccess())throw Error('Valida Ctrl + M antes de autorizar una nueva versión del Excel. La versión anterior permanece activa.');
 if(!window.confirm(`El Excel propone ${rows.length} eventos. Se creará un respaldo y se reemplazará la programación oficial (versión ${current.revision}). ¿Autorizar?`))throw Error('Importación cancelada. Se conserva la programación anterior.');
 const result=await importOfficial(normalized,{fileName:file.name});localStorage.setItem('rptExcelApprovedHashV6',next);return result;
}
window.RPTProgram=Object.freeze({program,loadOfficial,importOfficial,editEvent,beforeExcelSave});
const timer=setInterval(()=>{if(document.hidden||!window.__RPT_AUTH_SESSION__||window.RPTUpdateGuard?.locked||window.RPTAgendaDialog?.hasPendingChanges?.())return;request('/program/meta').then(meta=>{if(meta.revision!==current.revision)return loadOfficial();}).catch(error=>window.dispatchEvent(new CustomEvent('rptConnectionWarning',{detail:error.message})));},60000);
window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
