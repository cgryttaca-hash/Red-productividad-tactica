'use strict';
const {randomUUID}=require('node:crypto');
const pages=['index','eventos','calendario','minuta','agenda_movil','agendas','cumpleanos'];
const themeNames=['normal','enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','halloween','noviembre','navidad','pascua'];
const roleKey=/^[a-zA-Z0-9_-]{1,64}$/;
class Problem extends Error{constructor(status,message){super(message);this.status=status;}}
const check=(test,message='Operación no autorizada.',status=403)=>{if(!test)throw new Problem(status,message)};
const text=(x,n=120)=>String(x??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').trim().slice(0,n);
const key=x=>{check(typeof x==='string'&&roleKey.test(x)&&!['constructor','__proto__','prototype'].includes(x),'Identificador no válido.',400);return x};
const pick=(x,list,fallback)=>list.includes(x)?x:fallback;
const date=x=>{if(!x)return '';check(/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().startsWith(x),'Fecha incorrecta.',400);return x;};
const stamp=x=>{if(!x)return 0;const n=Number(x);check(Number.isSafeInteger(n)&&n>0&&n<8640000000000000,'Fecha no válida.',400);return n;};
const color=(x,fallback)=>/^#[0-9a-fA-F]{6}$/.test(x)?x:fallback;
function image(x){check(!x||typeof x==='string'&&x.length<300000&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(x),'Usa una imagen válida y de menor tamaño.',400);return x||''}
function active(lock={},now=Date.now()){
 return !!(lock.manual||(lock.auto&&lock.start&&now>=lock.start&&(!lock.reopen||now<lock.end)));
}
function lockData(d,previous={},now=Date.now()){
 const data={};
 for(const k of ['title','subtitle','message','secondary','signature','footer'])data[k]=text(d[k],k==='message'?1300:200);
 for(const k of ['manual','auto','reopen','counter','renewal'])data[k]=d[k]===true;
 for(const k of ['start','end','target'])data[k]=stamp(d[k]);
 data.zone=text(d.zone,64)||'America/Bogota';
 try{new Intl.DateTimeFormat('es',{timeZone:data.zone})}catch{throw new Problem(400,'Zona horaria no válida.')}
 check(!data.auto||(data.start&&(!data.reopen||data.end>data.start)),'Revisa la apertura y el cierre.',400);
 check(!data.counter||data.target,'Elige una fecha de destino.',400);
 if(previous.manual&&!data.manual&&data.start<=now)data.auto=false;
 data.image=image(d.image);data.background=image(d.background);data.color=color(d.color,'#10283F');data.accent=color(d.accent,'#F0CD86');
 data.font=pick(d.font,['Inter','Georgia','system-ui'],'Inter');data.animation=pick(d.animation,['lights','fireworks','snow','none'],'lights');
 return {...data,id:randomUUID()};
}
function entry(type,input){
 const d={id:key(input.id||randomUUID()),name:text(input.name,100),active:input.active!==false};
 check(d.name,'Escribe el nombre o título.',400);
 if(type==='birthdays'){d.day=date('2000-'+text(input.day,5)).slice(5);return d;}
 if(type==='sites'){d.match=text(input.match,70).toLowerCase();check(d.match,'Indica el valor de la sede o del escenario.',400);return d;}
 if(type==='roles'||type==='profiles'){
   d.permissions=[...new Set((input.permissions||[]).filter(k=>typeof k==='string'&&k.length<=128))];return d;
 }
 d.start=date(input.start);d.end=date(input.end);
 check(!d.start||!d.end||d.end>=d.start,'El final debe ser posterior al inicio.',400);
 d.from=text(input.from,5);d.to=text(input.to,5);
 for(const v of [d.from,d.to])check(!v||/^([01]\d|2[0-3]):[0-5]\d$/.test(v),'Hora incorrecta.',400);
 d.image=image(input.image);d.background=image(input.background);d.message=text(input.message,750);d.signature=text(input.signature);
 d.color=color(input.color,'#10283F');d.accent=color(input.accent,'#F3CE90');
 d.theme=pick(input.theme,themeNames,'normal');d.animation=pick(input.animation,['none','snow','fireworks','lights','auto'],'auto');
 d.priority=Math.max(0,Math.min(999,Math.trunc(Number(input.priority)||0)));d.yearly=!!input.yearly;
 d.design=pick(input.design,['light','night','gold'],'light');d.draft=!!input.draft;
 return d;
}
function permissionSet(u,cfg,catalog){
 const role=(cfg.roles||[]).find(x=>x.id===u.role&&x.active);
 const profile=(cfg.profiles||[]).find(x=>x.id===u.profile&&x.active);
 const requested=new Set([...(u.permissions||[]),...(role?.permissions||[]),...(profile?.permissions||[])]);
 return catalog.filter(x=>!x.admin&&!u.denied?.includes(x.id)&&requested.has(x.id)&&cfg.states?.[x.id]!=='blocked'&&cfg.states?.[x.id]!=='maintenance').map(x=>x.id);
}
function pageState(cfg,page){
 const state=cfg.states?.[page]||'open';
 if(state!=='open')return state;
 const m=cfg.legacy?.pages?.[page],t=Date.now();
 if(m?.active&&(!m.startsAt||Date.parse(m.startsAt)<=t)&&(m.requiresConfirmation||Date.parse(m.until)>t))return 'maintenance';
 return cfg.legacy?.siteControl?.enabled?.[page]===false?'blocked':'open';
}
module.exports={pages,themeNames,Problem,check,text,key,pick,date,stamp,active,lockData,entry,permissionSet,pageState};
