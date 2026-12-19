const baselines=new WeakMap(),pending=new Set(),busy=new Map(),fields=new Map();let locked=false,overlay,unlockTimer,countdownTimer;
const transient=form=>form?.matches('[data-update-transient]');
function fingerprint(form){return JSON.stringify([...form.querySelectorAll('input,textarea,select')].filter(input=>!input.disabled&&!['submit','button','file'].includes(input.type)).map(input=>[input.id,input.type==='checkbox'||input.type==='radio'?input.checked:input.value]));}
function remember(form){if(!form||transient(form))return;baselines.set(form,fingerprint(form));pending.delete(form);}
function initialize(){document.querySelectorAll('form').forEach(remember);document.querySelectorAll('textarea:not([readonly]),#notifyExcel,#notifyMobile,#notifyMaintenance').forEach(field=>{if(!field.closest('form'))fields.set(field,field.type==='checkbox'?field.checked:field.value);});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
document.addEventListener('input',event=>{const form=event.target.closest('form');if(form&&!transient(form)){if(!baselines.has(form))baselines.set(form,'');pending.add(form);}});
document.addEventListener('change',event=>{const form=event.target.closest('form');if(form&&!transient(form))pending.add(form);});
document.addEventListener('reset',event=>setTimeout(()=>remember(event.target),0));
window.addEventListener('rpt:work-saved',event=>{if(event.detail?.formId)remember(document.getElementById(event.detail.formId));for(const id of event.detail?.fields||[]){const field=document.getElementById(id);if(field)fields.set(field,field.type==='checkbox'?field.checked:field.value);}});
function reasons(){
  const result=[];if(window.RPTAgendaDialog?.hasPendingChanges())result.push('Hay cambios de plantilla pendientes de guardar.');for(const form of [...pending]){if(!form.isConnected||fingerprint(form)===baselines.get(form))pending.delete(form);else result.push('Hay un formulario con cambios pendientes. Guarda o descarta sus cambios.');}
  for(const[field,value]of fields)if(field.isConnected&&(field.type==='checkbox'?field.checked:field.value)!==value)result.push('Hay texto o preferencias con cambios pendientes. Guarda o descarta sus cambios.');
  const focused=document.activeElement;if(document.hasFocus()&&focused?.matches('input,textarea,select,[contenteditable="true"]')&&!focused.readOnly)result.push('Termina de editar el campo activo.');
  const tbody=document.getElementById('tbodyCoworking');if(tbody){try{const live=[...tbody.rows].map(row=>[...row.querySelectorAll('td[contenteditable]')].map(cell=>cell.innerText.trim()));const saved=JSON.parse(localStorage.getItem('minutaCoworkingRows')||'null');const significant=live.some(row=>row.slice(1).some(Boolean));if(significant&&JSON.stringify(live)!==JSON.stringify(saved))result.push('Hay cambios de Coworking que aún no están guardados.');}catch(_){result.push('No se pudo comprobar el guardado de Coworking.');}}
  if(busy.size||window.__RPT_FIREBASE_PUBLISHING__||window.__RPT_EXCEL_BUSY__||document.querySelector('[aria-busy="true"],#nativeShare:disabled')||[...document.querySelectorAll('input[type="file"]')].some(input=>input.files?.length))result.push('Hay una lectura, generación o guardado en curso.');
  return[...new Set(result)];
}
function unlock(){clearTimeout(unlockTimer);clearInterval(countdownTimer);if(locked){document.body.inert=false;overlay?.remove();overlay=null;locked=false;}}
// La presentación viaja con el actualizador, incluso en pantallas sin CSS del sitio.
export function prepareUpdateStyles(){
  if(document.getElementById('rptUpdatePresentation'))return;
  const sheet=document.createElement('style');
  sheet.id='rptUpdatePresentation';
  sheet.textContent=`
@media print {#pwaUpdateNotice,#rptUpdateLock{display:none!important}}
@media screen {
  html #pwaUpdateNotice {
    position: fixed;
    inset: auto 14px max(16px, env(safe-area-inset-bottom));
    z-index: 60000;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    box-sizing: border-box;
    max-width: 740px;
    max-height: calc(100dvh - 36px);
    overflow: auto;
    margin: auto;
    padding: 14px 16px;
    color: #fff;
    background: #10283f;
    border: 1px solid #36526c;
    border-radius: 14px;
    box-shadow: 0 8px 32px #10283f33;
    font: 500 14px/1.5 Inter, system-ui, sans-serif;
  }
  #pwaUpdateNotice[hidden], body[inert] #pwaUpdateNotice { display: none !important; }
  #pwaUpdateDescription {
    flex: 1 1 300px;
    min-width: 0;
    overflow-wrap: anywhere;
    border-left: 3px solid #b99b62;
    padding-left: 12px;
  }
  #pwaUpdateNotice button {
    min-height: 40px;
    padding: 9px 14px;
    background: transparent;
    color: white;
    border: 1px solid #8aa1b5;
    border-radius: 9px;
    font: 600 13px/1.35 Inter, system-ui, sans-serif;
  }
  #pwaUpdateNotice #pwaApplyUpdate { background: white; color: #10283f; border-color: white; }
  #pwaUpdateNotice button:hover:not(:disabled) { background: #245c81; color: white; }
  #pwaUpdateNotice #pwaApplyUpdate:hover:not(:disabled) { background: #eaf1f6; }
  #pwaUpdateNotice button:focus-visible { outline: 3px solid #d9b87e; }
  @media (max-width: 620px) {
    html #pwaUpdateNotice { inset-inline: 10px; padding: 14px; gap: 10px; }
    #pwaUpdateDescription { flex-basis: 100%; }
    #pwaUpdateNotice button { flex: 1 1 auto; min-height: 44px; padding-inline: 9px; }
  }
  html #rptUpdateLock {
    position:fixed;inset:0;z-index:2147483646;box-sizing:border-box;
    display:grid;place-items:center;overflow:auto;overscroll-behavior:contain;
    padding:24px 18px;
    background:radial-gradient(ellipse at 50% 39%,#1c4765 0,#102c46 37%,#091d31 82%);
    color:#fff;text-align:center;font:400 15px/1.55 Inter,system-ui,sans-serif;
  }
  html #rptUpdateLock .update-lock-card {
    position:relative;box-sizing:border-box;width:min(100%,500px);padding:0;margin:auto;
    background:none;border:0;box-shadow:none;color:inherit;text-align:center;
  }
  #rptUpdateLock .rpt-orbit {
    position:relative;display:grid;place-items:center;width:126px;height:126px;
    margin:0 auto 32px;border-radius:50%;background:#163954;
    box-shadow:0 0 0 12px #98d8ff09,0 0 0 28px #98d8ff06,0 8px 36px #03162938;
  }
  #rptUpdateLock .rpt-orbit .rpt-mark {width:68px;height:68px;display:block}
  #rptUpdateLock .rpt-orbit .rpt-spin {position:absolute;inset:0;width:100%;height:100%}
  #rptUpdateLock .rpt-kicker {
    color:#f1d19a;font:650 11px/1.5 Inter,system-ui,sans-serif;
    text-transform:uppercase;letter-spacing:.16em;
  }
  html #rptUpdateLock h2 {
    margin:8px auto 10px;color:#fff;font:650 clamp(24px,4.8vw,34px)/1.17 Inter,system-ui,sans-serif;
    letter-spacing:-.04em;text-wrap:balance;
  }
  html #rptUpdateLock p {margin:0;color:#d6e6f1;font:400 15px/1.5 Inter,system-ui,sans-serif;text-wrap:balance}
  html #rptUpdateLock #updateCountdown {
    display:block;color:#ffe3af;margin:20px 0 6px;
    font:600 24px/1.35 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;
  }
  html #rptUpdateLock p:last-child {color:#b7ccdc;font-size:13px}
  @media (prefers-reduced-motion:no-preference) {
    #rptUpdateLock .rpt-orbit .rpt-spin {animation:rpt-progress-spin 1.45s linear infinite}
    @keyframes rpt-progress-spin {to{transform:rotate(360deg)}}
  }
  @media(max-height:450px) {
    html #rptUpdateLock {padding:16px}
    #rptUpdateLock .rpt-orbit {width:72px;height:72px;margin-bottom:15px;box-shadow:none}
    #rptUpdateLock .rpt-orbit .rpt-mark {width:42px;height:42px}
    html #rptUpdateLock h2 {font-size:23px}
    html #rptUpdateLock #updateCountdown {font-size:19px;margin-top:8px}
  }
}`;
  document.head.append(sheet);
}

function lock({until=Date.now()+10000,version=''}={}){
  if(reasons().length)return false;
  if(locked)return true;
  prepareUpdateStyles();
  overlay=document.createElement('div');
  overlay.id='rptUpdateLock';
  overlay.setAttribute('role','status');
  overlay.innerHTML=`<div class="update-lock-card">
    <div class="rpt-orbit" aria-hidden="true">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="96 72 352 352" class="rpt-mark"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M144 352V176Q144 140 180 140H328Q364 140 364 176V211M144 220H286M144 352Q144 382 178 382H222" stroke="#ffffff" stroke-width="24"/><path d="M194 112V165M294 112V165" stroke="#ffffff" stroke-width="24"/><path d="M186 268H222M186 312H206" stroke="#ffffff" stroke-width="20"/><circle cx="320" cy="318" r="82" stroke="#f0cc8b" stroke-width="24"/><path d="M320 274V318L351 337" stroke="#f0cc8b" stroke-width="22"/></g></svg>
      <svg class="rpt-spin" viewBox="0 0 128 128" fill="none" stroke-width="3">
        <circle cx="64" cy="64" r="61" stroke="#42708c"/>
        <circle cx="64" cy="64" r="61" stroke="#f0cc8b" stroke-linecap="round" stroke-dasharray="108 276"/>
        <circle cx="64" cy="64" r="61" stroke="#fff1d2" stroke-linecap="round" stroke-dasharray="9 375" stroke-dashoffset="-120"/>
      </svg>
    </div>
    <span class="rpt-kicker">Red de Productividad Táctica</span>
    <h2>Actualizando el sistema</h2>
    <p id="updateLockTask"></p>
    <strong id="updateCountdown" role="timer" aria-live="off"></strong>
    <p>La aplicación se abrirá automáticamente.</p>
  </div>`;
  overlay.querySelector('#updateLockTask').textContent=version
    ? 'Recursos verificados. Preparando la versión '+version
    : 'Preparando la nueva versión…';
  const countdown=overlay.querySelector('#updateCountdown');
  const tick=()=>{
    const remaining=Math.max(0,Math.ceil((until-Date.now())/1000));
    const label=remaining?'00:'+String(remaining).padStart(2,'0'):'Confirmando…';
    if(countdown.textContent!==label)countdown.textContent=label;
  };
  tick();
  const notice=document.getElementById('pwaUpdateNotice');
  if(notice)notice.hidden=true;
  document.documentElement.append(overlay);
  locked=true;
  document.body.inert=true;
  countdownTimer=setInterval(tick,200);
  unlockTimer=setTimeout(()=>{window.dispatchEvent(new CustomEvent('rpt:update-lock-expired'));unlock();},30000);
  return true;
}

window.RPTUpdateGuard=Object.freeze({reasons,lock,unlock,get locked(){return locked;},setBusy(name,value){window.dispatchEvent(new CustomEvent('rptLoading',{detail:{id:name,text:name==='excel-import'?'Leyendo archivo Excel…':name==='firebase-publish'?'Sincronizando Agenda Móvil…':'Procesando información…',busy:Boolean(value)}}));const count=(busy.get(name)||0)+(value?1:-1);if(count>0)busy.set(name,count);else busy.delete(name);},saved:formId=>remember(document.getElementById(formId))});
export{reasons,lock,unlock};
