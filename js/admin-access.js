(function(){
 const routes=new Set(['administracion.html','usuarios.html','configuracion.html','validacion.html','laboratorio.html','recuperacion.html','asistente.html']);
 const hasAccess=()=>{const session=window.__RPT_AUTH_SESSION__;return Boolean(session&&session.role==='admin'&&session.elevatedUntil>Date.now()&&Date.parse(session.expiresAt)>Date.now());};
 window.RPTAdminAccess=Object.freeze({hasAccess,revoke:()=>{if(window.__RPT_AUTH_SESSION__)window.__RPT_AUTH_SESSION__.elevatedUntil=0;},isProtectedRoute:()=>routes.has(location.pathname.split('/').pop())});
})();
