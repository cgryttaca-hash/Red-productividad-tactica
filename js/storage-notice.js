const scope=new URL('../',import.meta.url).pathname;
const key='rptStorageNotice1:'+scope;
function hasSeen(){try{return !!(localStorage.getItem(key)||sessionStorage.getItem(key));}catch{return false;}}
function remember(){try{localStorage.setItem(key,'1');}catch{try{sessionStorage.setItem(key,'1');}catch{}}}
function show(){
  if(document.hidden||hasSeen()||document.getElementById('storageNotice'))return;
  document.removeEventListener('visibilitychange',show);
  const notice=document.createElement('aside');
  notice.id='storageNotice';notice.className='rpt-storage-notice';
  notice.setAttribute('aria-label','Almacenamiento de la aplicación');notice.setAttribute('data-html2canvas-ignore','true');
  const message=document.createElement('span');message.setAttribute('role','status');
  message.textContent='Esta página utiliza cookies y tecnologías de almacenamiento para mantener tu sesión, recordar preferencias y garantizar el correcto funcionamiento del sistema.';
  const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='×';dismiss.setAttribute('aria-label','Cerrar aviso');
  notice.append(message,dismiss);document.body.append(notice);remember();
  const timer=setTimeout(()=>notice.remove(),8500);
  dismiss.onclick=()=>{clearTimeout(timer);notice.remove();};
  window.addEventListener('pagehide',()=>{clearTimeout(timer);notice.remove();},{once:true});
}
if(!hasSeen()){if(document.hidden)document.addEventListener('visibilitychange',show);else show();}

