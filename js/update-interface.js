const styles = `
#pwaUpdateNotice[hidden], html:has(> #rptUpdateLock) #pwaUpdateNotice {
  display: none !important;
}
body #pwaUpdateNotice {
  position: fixed;
  z-index: 60000;
  inset: auto max(14px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left));
  box-sizing: border-box;
  max-width: 640px;
  margin: 0 auto;
  padding: 15px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
  color: #fff;
  background: #10283f;
  border: 1px solid #577189;
  border-radius: 14px;
  box-shadow: 0 12px 36px #091a2d45;
  text-align: left;
  font: 500 14px/1.45 system-ui, sans-serif;
}
@media screen {
 body:has(.rpt-storage-notice:not([hidden])) #pwaUpdateNotice.compact {bottom:calc(100px + env(safe-area-inset-bottom))}
 html[data-page=control] body #pwaUpdateNotice.compact {bottom:calc(84px + env(safe-area-inset-bottom))}
 @media(max-width:900px){
  html[data-page=agenda_movil] body #pwaUpdateNotice {bottom:calc(78px + env(safe-area-inset-bottom))}
  html[data-page=agenda_movil] body #pwaUpdateNotice #pwaNoticeBody {max-height:min(65dvh,100dvh - 115px)}
  html[data-page=agenda_movil] body:has(.rpt-storage-notice:not([hidden])) #pwaUpdateNotice.compact {bottom:calc(158px + env(safe-area-inset-bottom))}
 }
}
#pwaUpdateNotice [hidden] { display:none!important }
#pwaUpdateNotice #pwaNoticeBody { display:flex; gap:10px; flex-wrap:wrap; max-height:65dvh; overflow:auto; width:100% }
#pwaNoticeBody > div { flex:1 0 100%; min-width:0; overflow-wrap:anywhere; display:grid; gap:4px }
#pwaUpdateNotice #pwaUpdateTitle { color:#f4dbab; font:650 16px/1.3 system-ui,sans-serif }
#pwaUpdateNotice #pwaUpdateCurrent {color:#bdd6e8;font-size:12px;grid-row:1}
#pwaUpdateNotice #pwaUpdateSummary:empty {display:none}
#pwaUpdateNotice #pwaUpdateDescription { color:#dfeaf4; font-size:13px }
body #pwaUpdateNotice[data-priority="security"] {border:2px solid #f4dbab}
body #pwaUpdateNotice.compact {width:fit-content;max-width:calc(100% - 28px);margin-right:0;padding:0}
body #pwaUpdateNotice #pwaReminder {border:none;max-width:100%;color:#f4dbab;white-space:normal}
@media(max-width:385px){ #pwaUpdateNotice #pwaNoticeBody button{flex:1 1 100%} }

#pwaUpdateNotice button {
  box-sizing: border-box;
  min-height: 42px;
  padding: 8px 13px;
  border: 1px solid #c1d0df;
  border-radius: 8px;
  background: transparent;
  color: #fff;
  font: 600 13px/1.3 system-ui, sans-serif;
  cursor: pointer;
}
#pwaUpdateNotice #pwaApplyUpdate { background: #f4dbab; border-color: #f4dbab; color: #10283f; }
#pwaUpdateNotice button:disabled { opacity: .6; cursor: wait; }
#pwaUpdateNotice button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
html > #rptUpdateLock {
  position: fixed;
  z-index: 100000;
  inset: 0;
  box-sizing: border-box;
  padding: max(20px, env(safe-area-inset-top)) max(18px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left));
  overflow: auto;
  display: grid;
  place-items: center;
  background: radial-gradient(ellipse at 80% 5%, #214c6a, #10283f 59%, #0b1e31);
  color: #f7faff;
  color-scheme: dark;
  text-align: center;
  font: 500 15px/1.5 system-ui, sans-serif;
}
#rptUpdateLock .update-lock-card {
  box-sizing: border-box;
  width: min(100%, 410px);
  padding: clamp(23px, 5vw, 38px);
  border: 1px solid #91aac34f;
  border-radius: 20px;
  background: #0f2941;
  box-shadow: 0 18px 46px #07172560;
  overflow-wrap: anywhere;
}
#rptUpdateLock .update-identity { font: 650 10px/1.6 system-ui,sans-serif; text-transform: uppercase; color: #e2c48d; letter-spacing: .16em; margin-top: 14px; }
#rptUpdateLock .update-lock-card h2 { margin: 17px 0 7px; font: 680 clamp(22px, 5vw, 28px)/1.2 system-ui, sans-serif; color: #fff; }
#rptUpdateLock .update-lock-card p { margin: 0; font: 500 14px/1.5 system-ui, sans-serif; color: #d9e6f1; }
#rptUpdateLock .update-spinner {
  display: inline-block;
  box-sizing: border-box;
  width: 52px;
  height: 52px;
  border: 3px solid #60768d;
  border-top-color: #B99B62; border-right-color: #f4d89e;
  border-radius: 50%;
  animation: rpt-update-spin .85s linear infinite;
}
@keyframes rpt-update-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  #rptUpdateLock .update-spinner { animation: none; }
}
@media print {
  body #pwaUpdateNotice, html > #rptUpdateLock { display: none !important; }
}
`;

export function prepareUpdateStyles() {
  if (document.getElementById('rptUpdateStyles')) return;
  const sheet = document.createElement('style');
  sheet.id = 'rptUpdateStyles';
  sheet.textContent = styles;
  document.head.append(sheet);
}

export function createUpdateCover(label) {
  prepareUpdateStyles();
  const cover = document.createElement('div');
  cover.id = 'rptUpdateLock';
  cover.setAttribute('role', 'status');
  cover.innerHTML = `
    <div class="update-lock-card">
      <span class="update-spinner" aria-hidden="true"></span>
      <div class="update-identity">Red de Productividad Táctica</div><h2>Actualizando el sistema</h2>
      <p id="updateLockTask"></p>
      <p>La aplicación se abrirá cuando la versión esté lista.</p>
    </div>`;
  const task = cover.querySelector('#updateLockTask');
  task.textContent = label ? 'Preparando la versión ' + label : 'Preparando la actualización';
  document.documentElement.append(cover);
  return cover;
}
