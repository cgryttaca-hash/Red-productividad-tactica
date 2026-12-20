import {esc,call,notice,reauth,leave,media,today} from './cloud.js';
import {current,decorate,matches,clockText} from './scene.js';
import {icon} from './graphics.js';
const $=id=>document.getElementById(id),r=window.RPT;
const entries=[['eventos','Agenda de Eventos','Programación y servicios'],['calendario','Calendario de Eventos','Mes, semana y día'],['minuta','Minuta','Operación por piso'],['agenda_movil','Agenda Móvil','Consulta en el teléfono'],['system','Archivo Maestro','Excel y publicación'],['control','Control M','Contador y bloqueo'],['cumpleanos','Cumpleaños','Calendario del equipo'],['administracion','Super Admin','Gestión y seguridad']];
const targets={system:'administracion.html#system',control:'control.html#bloqueo',administracion:'administracion.html'};
let art='',banners='',menu='';
function paint(){
 const {me,states,visual,birthdays=[]}=r.state,now=r.now(),day=today(now),theme=current(visual,now),next=today(now+86400000);
 const d=new Date(now),opts={timeZone:'America/Bogota'};
 $('day').textContent=d.toLocaleDateString('es-CO',{...opts,weekday:'long',month:'long',day:'numeric'});
 $('time').textContent=d.toLocaleTimeString('es-CO',{...opts,hour:'2-digit',minute:'2-digit'});
 $('person').textContent=me.name;$('person').title=me.name;
 const token=[r.state.rev,theme.theme,theme.id,theme.reduce].join('|');if(art!==token){
  art=token;decorate($('hero'),theme);$('season').textContent=theme.theme==='normal'?'Centro operativo':theme.name;
  $('intro').textContent=theme.message||'Programa tu jornada y consulta los servicios de cada evento.';
 }
 const list=entries.filter(([id])=>id==='control'?states.control==='open':id==='system'?me.root&&r.can('master'):targets[id]?me.root:states[id]==='open');
 if(menu!==JSON.stringify(list)){
  menu=JSON.stringify(list);
  $('modules').innerHTML=list.map(([id,name,desc])=>'<button data-go="'+id+'" class="r-module"><span class="r-symbol">'+icon(id,24)+'</span><span><strong>'+name+'</strong><small>'+(id==='control'&&!me.root?'Mensajes y temporadas':desc)+'</small></span>'+icon('arrow',18)+'</button>').join('')||'<p>No hay accesos asignados. Consulta al administrador.</p>';
 }
 const msgs=(visual?.messages||[]).filter(x=>matches(x,now)).sort((a,b)=>b.priority-a.priority);
 const hour=Number(d.toLocaleString('en-GB',{...opts,hourCycle:'h23',hour:'2-digit'}));
 for(const [key,date] of [['mañana',next],['hoy',day]]){
  if(key==='mañana'&&hour<15)continue;
  const group=birthdays.filter(x=>x.day===date.slice(5)),tomorrow=key==='mañana';
  if(!group.length)continue;
  const names=group.map(x=>x.name).join(', '),plural=group.length>1;
  msgs.unshift({id:'cumple-'+date+key,name:tomorrow?'¡Recuerda!':'Cumpleaños de hoy',message:(tomorrow?'Mañana':'¡Hoy')+' '+(plural?'están':'está')+' de cumpleaños '+names+(tomorrow?'.':'!')+' No olvides desearle'+(plural?'s':'')+' un feliz cumpleaños'+(tomorrow?'.':plural?' y hacerles sentir especiales en su día.':' y hacerle sentir especial en su día.'),design:'gold'});
 }
 const visible=msgs.filter(x=>!localStorage.getItem('rptDismiss:'+me.uid+':'+x.id+':'+(x.yearly?day.slice(0,4):'')));
 const top=visible[0],sig=[r.state.rev,top?.id,theme.reduce].join('|');
 if(sig!==banners){
  banners=sig;$('banners').innerHTML=top?'<aside class="r-banner '+esc(top.design)+'">'+(media(top.image)?'<img alt="" src="'+media(top.image)+'">':'')+'<div><strong>'+esc(top.name)+'</strong> '+esc(top.message)+'<small>'+esc(top.signature)+'</small></div><button aria-label="Cerrar mensaje">×</button></aside>':'';
  if(top){
   const banner=$('banners').firstElementChild;
   if(media(top.background))banner.style.backgroundImage='linear-gradient(90deg,'+(top.design==='night'?'#10283ff7,#10283fd9':'#fffffff7,#ffffffde')+'),url("'+media(top.background)+'")';
   if(top.animation!=='none'&&!theme.reduce)banner.dataset.motion=top.animation||'auto';
   if(top.design==='night'){banner.style.backgroundColor=top.color||'#10283F';banner.style.borderColor=top.accent||'#b99b62'}
  }
  if(top)$('banners').querySelector('button').onclick=()=>{localStorage.setItem('rptDismiss:'+me.uid+':'+top.id+':'+(top.yearly?day.slice(0,4):''),'1');paint()};
 }
 const lock=visual?.lock;$('count').textContent=lock?.counter&&lock.target>now?clockText(lock.target,now).join(' : ')+' · '+(lock.subtitle||'Tiempo restante'):'';
}
$('modules').onclick=e=>{
 const id=e.target.closest('[data-go]')?.dataset.go;if(!id)return;
 if(id==='control'&&!r.state.me.root){location.assign('control.html#messages');return}
 if(targets[id]){if(r.state.me.admin)location.assign(targets[id]);else r.admin(targets[id]);return}
 if(id==='agenda_movil')window.open(id+'.html','_blank','noopener');else location.assign(id+'.html');
};
$('exit').onclick=()=>leave();
$('motion').onclick=()=>{localStorage.rptReduce=localStorage.rptReduce==='1'?'0':'1';$('motion').setAttribute('aria-pressed',localStorage.rptReduce==='1');paint()};
$('passwordChange').onclick=()=>$('security').showModal();
$('securityCancel').onclick=()=>$('security').close();
$('securityForm').onsubmit=async e=>{
 e.preventDefault();const form=e.currentTarget,msg=$('securityMessage');if(form.newpass.value!==form.confirm.value){msg.textContent='Las contraseñas nuevas no coinciden.';return}
 const values=[form.previous.value,form.newpass.value];form.reset();msg.textContent='Validando…';
 try{await reauth(values[0]);await call('changePassword',{password:values[1],current:values[0]});await leave('Contraseña actualizada. Inicia sesión de nuevo en todos tus equipos.',false)}
 catch(e){msg.textContent=e.status?e.message:'No se completó el cambio. Verifica tu contraseña actual.'}
};
paint();setInterval(paint,1000);window.addEventListener('rpt:state',paint);
if(r.state.me.root&&r.can('master')){
 if(localStorage.getItem('excelSync:fileName')&&window.showOpenFilePicker){
  const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.body.append(s)});
  load('assets/vendor/xlsx-0.20.3.min.js').then(()=>load('js/excel-sync.js')).catch(()=>notice('Revisa la conexión del maestro.'));
 }
 if(localStorage.getItem('firebase:lastPublishedAt'))import('./firebase-sync.js').catch(()=>notice('Revisa la publicación de eventos.'));
}