// These services use the existing page state and must also start in background tabs.
function startSecondaryServices() {
  for (const module of ['./pwa.js', './loading.js', './corporate-ui.js']) {
    import(module).catch(error => console.error('No se pudo iniciar ' + module, error));
  }
}
if (document.readyState === 'complete') {
  startSecondaryServices();
} else {
  window.addEventListener('DOMContentLoaded', startSecondaryServices, {once: true});
}
