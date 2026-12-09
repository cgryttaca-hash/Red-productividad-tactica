import {el,icon,button} from './operations-widgets.js';
const entries=[['Panel de indicadores','indicadores.html','layout-dashboard'],['Calendario general','calendario.html','calendar-days'],['Agenda del día','agenda_dia.html','list-todo'],['Métricas y reportes','metricas.html','chart-no-axes-combined'],['Empresas y clientes','empresas.html','building-2']];
const current=location.pathname.split('/').pop()||'index.html';
if(entries.some(([,href])=>href===current)&&window.RPTAdminAccess?.hasAccess()){
 let host=document.getElementById('rptGlobalNavigation');if(!host){host=el('div');host.id='rptGlobalNavigation';document.body.prepend(host);}host.className='rpt-operations-nav';
 const nav=el('nav');nav.id='opMainNav';nav.setAttribute('aria-label','Módulos del sistema');const toggle=button('Menú de módulos',()=>{const expanded=host.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(expanded));});toggle.className='op-menu-toggle';toggle.setAttribute('aria-controls','opMainNav');toggle.setAttribute('aria-expanded','false');host.append(toggle,nav);
 const back=el('a','Accesos Super Admin');back.href='administracion.html';back.prepend(icon('shield-check'));nav.append(back);for(const[label,href,mark]of entries){const node=el('a',label);node.href=href;node.prepend(icon(mark));if(href===current){node.setAttribute('aria-current','page');node.classList.add('is-current');}nav.append(node);}
}
