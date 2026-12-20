'use strict';
const {randomUUID,createHash}=require('node:crypto');
const {pages,themeNames,Problem,check,text,key,pick,active,lockData,entry,permissionSet,pageState}=require('./policy');
const {identities,validateSecret,verifyPassword,username,nameKey}=require('./identity');
const catalog=require('./permissions.json');
const sha=x=>createHash('sha256').update(x).digest('hex');
const data=s=>s.exists?s.data():{};
const ORIGIN='https://cgryttaca-hash.github.io';
function handler({db,auth,owner,clock=Date.now,local=false,ai}){
 const system=db.doc('rpt_control/system'),people=db.collection('rpt_users'),sessions=db.collection('rpt_sessions'),audit=db.collection('rpt_audit');
 const ids=identities({db,auth,owner});
 const supported=['roles','profiles','sites','messages','seasons','birthdays'];
 const trace=(uid,action,result,detail='')=>audit.add({uid:uid||'sin identificar',action,result,detail:text(detail,480),at:clock()});
 async function throttle(id,max,ms){
  const slice=Math.floor(clock()/ms),ref=db.doc('rpt_limits/'+sha(id+':'+slice));
  await db.runTransaction(async tx=>{const v=data(await tx.get(ref));check((v.count||0)<max,'Demasiados intentos. Espera un momento.',429);tx.set(ref,{count:(v.count||0)+1,expires:new Date((slice+2)*ms)})});
 }
 async function readEvents(meta,user,cfg){
  const total=Number(meta.chunkCount||0);
  check(Number.isSafeInteger(total)&&total>=0&&total<=2500,'Publicación incompleta.',503);
  let rows=[];
  for(let i=0;i<total;i+=40){
    const docs=await db.getAll(...Array.from({length:Math.min(40,total-i)},(_,j)=>db.doc('eventos_meta/agenda_chunk_'+String(i+j).padStart(4,'0'))));
    for(const doc of docs){const chunk=data(doc);check(Array.isArray(chunk.events)&&(!meta.dataHash||chunk.dataHash===meta.dataHash)&&(!meta.chunkHashes||chunk.chunkHash===meta.chunkHashes[Number(doc.id.slice(-4))]),'Actualización de eventos en curso.',503);rows.push(...chunk.events)}
  }
  if(!total&&meta.count!==0)rows=(await db.collection('eventos_publicos').get()).docs.map(d=>d.data());
  if(total)check(rows.length===meta.count,'La publicación de eventos está incompleta.',503);
  if(user.site){
   const site=cfg.sites?.find(s=>s.id===user.site&&s.active);
   check(site,'Sede deshabilitada.');
   rows=rows.filter(r=>[r.sede,r.escenario].some(x=>text(x).toLowerCase()===site.match));
  }
  return rows;
 }
 return async(req,res)=>{
  res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');
  const origin=req.get('Origin');
  if(origin&&(origin===ORIGIN||origin===process.env.RPT_ORIGIN||local&&/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))){
   res.set('Access-Control-Allow-Origin',origin);res.set('Vary','Origin');
   res.set('Access-Control-Allow-Headers','Content-Type, Authorization, X-RPT-Grant');
   res.set('Access-Control-Allow-Methods','POST, OPTIONS');
  }else if(origin)return res.status(403).json({error:'Origen no autorizado.'});
  if(req.method==='OPTIONS')return res.status(204).end();
  let uid='',action='access',target='';
  try{
   check(req.method==='POST'&&req.is('application/json'),'Formato no admitido.',400);
   const body=req.body||{},now=clock();action=key(body.action);const ip=sha(String(req.ip||'unknown')).slice(0,16);
   if(action==='serviceStatus')return res.json({version:require('./version.json').release.version,auth:'firebase'});
   if(action==='resolveLogin'){
    await throttle(ip+':alias',20,60000);
    await throttle('name:'+nameKey(body.username),12,60000);
    return res.json({email:await ids.resolve(body.username,body.password)});
   }
   if(['loginAttempt','loginFailed','resetRequested'].includes(action)){
    await throttle(ip+':auth',40,60000);
    await trace('origen-'+ip,action,action==='loginFailed'?'denegado':'solicitado');
    return res.json({ok:true});
   }
   const token=(req.get('authorization')||'').match(/^Bearer (.+)$/)?.[1];check(token,'Ingresa de nuevo.',401);
   const claims=await auth.verifyIdToken(token,true).catch(()=>null);
   check(claims&&claims.email&&claims.firebase?.sign_in_provider==='password','La sesión ya no está vigente. Ingresa nuevamente.',401);
   uid=claims.uid;
   const root=Boolean(owner&&owner===uid);
   const [userSnap,cfgSnap,legacySnap]=await db.getAll(people.doc(uid),system,db.doc('eventos_meta/mantenimiento'));
   const user=data(userSnap),cfg=data(cfgSnap),legacy=data(legacySnap);cfg.legacy=legacy;
   const version=cfg.rev||'',stamp=claims.auth_time*1000;
   check(stamp>Math.max(user.after||0,cfg.afterAll||0),'La contraseña o la sesión cambió. Vuelve a ingresar.',401);
   check(root||user.active===true&&user.approved===true,'Tu cuenta debe ser habilitada por el Super Admin.',403);
   if(user.mustChange&&action!=='changePassword'&&action!=='logout'){
    if(action==='boot')return res.json({resetRequired:true});
    throw new Problem(403,'Debes cambiar la contraseña temporal.');
   }
   const granted=permissionSet(user,cfg,catalog);
   const eligible=permissionSet(user,{...cfg,states:{}},catalog);
   const locked=active(cfg.lock,now);
   const device=key(body.device),sid=sha(uid+':'+device),session=sessions.doc(sid);
   const grant=req.get('X-RPT-Grant')||'';
   const live=data(await session.get());
   const admin=!!(root&&grant&&live.grant===sha(grant)&&live.until>now&&live.start===stamp);
   const exception=!!(admin&&locked&&live.lockId===cfg.lock?.id);
   const mustAdmin=()=>check(admin&&(!locked||exception),'Valida el acceso administrativo en este equipo.');
   const allow=page=>check((root||granted.includes(page))&&pageState(cfg,page)==='open','Acceso denegado.');
   const delegate=!root&&!locked&&granted.includes('control')&&pageState(cfg,'control')==='open';
   const publishing=delegate&&action==='record'&&['messages','birthdays','seasons'].includes(body.type);
   const write=async(callback,description='',finish)=>{ 
    if(!publishing)mustAdmin();
    const rev=randomUUID(),auditEntry=audit.doc();
    await db.runTransaction(async tx=>{
      const current=data(await tx.get(system));
      check(stamp>(current.afterAll||0),'La sesión expiró.',401);
      check((current.rev||'')===body.rev,'Otro equipo publicó cambios. Actualiza la vista y vuelve a intentarlo.',409);
      const valid=data(await tx.get(session));
      if(publishing){
       const profile=data(await tx.get(people.doc(uid)));
       check(profile.active&&profile.approved&&!profile.mustChange&&stamp>(profile.after||0)&&permissionSet(profile,current,catalog).includes('control')&&!active(current.lock,clock()));
      }else check(valid.grant===sha(grant)&&valid.until>clock()&&stamp>(data(await tx.get(people.doc(uid))).after||0));
      check(!active(current.lock,clock())||current.lock.id===valid.lockId);
      const patch=await callback(current,tx);
      const next={...current,...patch,rev,at:now};
      check(Buffer.byteLength(JSON.stringify(next))<935000,'Hay demasiadas imágenes en esta configuración. Reduce el tamaño o retira alguna.',413);
      tx.set(system,next);
      tx.set(auditEntry,{uid,action,result:finish?'pendiente de Authentication':'confirmado',detail:text(description,480),at:now,rev});
      tx.set(db.doc('rpt_signals/live'),{rev,at:now});
    });
    if(finish){
     try{await finish();await auditEntry.update({result:'confirmado'})}catch(e){
      await auditEntry.update({result:'requiere revisión en Authentication'});
      throw new Problem(503,'Se guardó la restricción en Firestore. Firebase Authentication no confirmó el cambio. Revisa la cuenta antes de reintentar.');
     }
    }
    return res.json({ok:true,rev});
   };
   if(action==='grant'){
    await throttle(uid+':grant',10,60000);
    check(root&&now-stamp<120000&&now>=stamp-5000,'Autentícate nuevamente para administrar.');
    check(!locked||body.local===true,'Usa el acceso local de renovación.');
    const secret=randomUUID()+randomUUID();
    await session.set({uid,grant:sha(secret),start:stamp,until:now+30*60000,lockId:locked?cfg.lock.id:'',last:now,expires:new Date(now+86400000)},{merge:true});
    await trace(uid,locked?'excepcionLocal':'administracion','confirmado',device.slice(0,8));
    return res.json({grant:secret});
   }
   if(action==='logout'){await session.delete();await trace(uid,action,'confirmado');return res.json({ok:true})}
   if(['changePassword','credentials','revoke'].includes(action)){
    const id=action==='revoke'?key(body.uid):uid;
    if(action!=='changePassword')mustAdmin();
    await throttle(uid+':revoke',10,60000);
    const next=action==='credentials'?username(body.username):null;
    if(action!=='revoke'){
     check((!locked||exception||user.mustChange)&&(action==='credentials'||now-stamp<120000),'Vuelve a validar tu contraseña.',401);
     await verifyPassword(await auth.getUser(uid),body.current);
     if(body.password||!next){
      validateSecret(body.password);check(body.password!==body.current,'Elige una contraseña diferente.',400);
     }
    }else check(id===owner||(await people.doc(id).get()).exists,'Cuenta desconocida.',404);
    // Primero caducar las sesiones y bloquear el acceso durante el cambio.
    const ref=people.doc(id);
    await db.runTransaction(async tx=>{
     const prior=data(await tx.get(ref)),control=data(await tx.get(system));
     check(stamp>(control.afterAll||0)&&stamp>(data(await tx.get(people.doc(uid))).after||0),'Sesión caducada.',401);
     if(next)await ids.assign(tx,id,prior.username,next);
     tx.set(ref,{after:now,...(next?{username:next,initializedAt:prior.initializedAt||now}:{}),...(body.password&&action!=='revoke'?{mustChange:true}:{})},{merge:true});
     tx.set(db.doc('rpt_signals/live'),{rev:randomUUID(),at:now});
    });
    if(action!=='revoke'&&body.password)await auth.updateUser(id,{password:body.password});
    await auth.revokeRefreshTokens(id);
    await ids.clearSessions(id);
    if(action!=='revoke'&&body.password)await ref.set({mustChange:false},{merge:true});
    await trace(uid,action,'confirmado',id);return res.json({ok:true});
   }
   const page=key(body.page||'index');
   const me={uid,name:text(user.name||claims.name||claims.email),root,admin,exception,site:user.site||'',permissions:granted};
   if(action==='boot'){
    if(!live.last||now-live.last>22000||live.start!==stamp||live.page!==page){
     await session.set({uid,last:now,page,agent:text(req.get('user-agent'),160),start:stamp,expires:new Date(now+86400000),...(live.start!==stamp?{grant:'',until:0}:{})},{merge:true});
     if(!live.last||live.start!==stamp)await trace(uid,'login','confirmado',page);
    }
    if(locked&&!exception)return res.json({now,me,locked:true,lock:{...cfg.lock,reduce:!!cfg.options?.reduce},rev:version});
    if(locked&&exception&&!['administracion','control','usuarios','configuracion','recuperacion','informacion','laboratorio','asistente','validacion'].includes(page))
     return res.json({now,me,redirect:'control.html',rev:version});
    const states={};
    for(const k of [...pages,'control'])states[k]=(k==='index'||k==='control')&&root?'open':root||eligible.includes(k)?pageState(cfg,k):'blocked';
    if(!root&&!user.denied?.includes('index')&&user.homeAccess===undefined)states.index=pageState(cfg,'index');
    if(page==='index'&&states.index!=='open'){
     const first=pages.find(x=>states[x]==='open')||(delegate?'control':'');
     if(first)return res.json({now,me,redirect:first+'.html',rev:version});
    }
    if(delegate&&page==='control')me.delegate=true;
    const ok=page==='control'?(delegate||admin):pages.includes(page)?states[page]==='open':admin&&catalog.some(x=>x.admin&&x.id===page);
    const changed=body.known!==version||body.refresh||!body.initialized;
    const payload={now,me,rev:version,states,disabled:Object.keys(cfg.states||{}).filter(x=>cfg.states[x]!=='open'),ok,status:states[page]||'blocked',locked:false};
    if(ok){
      if(changed){
       payload.visual={lock:cfg.lock?.counter?{counter:true,start:cfg.lock.start,end:cfg.lock.end,target:cfg.lock.target,subtitle:cfg.lock.subtitle}:cfg.lock?.auto?{start:cfg.lock.start,end:cfg.lock.end}:null,options:cfg.options||{manual:pick(legacy.siteControl?.theme,themeNames,'')},seasons:(cfg.seasons||[]).filter(x=>x.active&&!x.draft),messages:(cfg.messages||[]).filter(x=>x.active&&!x.draft)};
       if(states.cumpleanos==='open'&&['index','cumpleanos'].includes(page))payload.birthdays=(cfg.birthdays||[]).filter(x=>x.active);
       payload.operations=cfg.operations||null;
      }
      if(['eventos','minuta','agendas','calendario','agenda_movil'].includes(page)){
       const meta=data(await db.doc('eventos_meta/publicacion').get());
       const notesEnabled=['eventos','agendas'].includes(page);
       const notesMark=notesEnabled?data(await db.doc('rpt_notes_meta/live').get()).rev||'':'';
       const mark=notesMark+'|'+String(meta.dataHash||meta.updatedAt?.toMillis?.()||'legacy')+'|'+(user.site||'')+'|'+(cfg.scopeRev||'');
       payload.mark=mark;
       if(body.mark!==mark||body.refresh){
        const rows=await readEvents(meta,user,cfg);
        payload.rows=page==='agenda_movil'?rows.map(r=>Object.fromEntries(Object.entries(r).filter(([k])=>!['medioPago','observacion','desarrolloActividad'].includes(k)))):rows;
        if(notesEnabled){
         payload.notes={items:{}};
         if(notesMark)for(let i=0;i<rows.length;i+=100){
           const refs=rows.slice(i,i+100).filter(x=>x.id).map(x=>db.doc('rpt_notes/'+sha('id:'+x.id)));
           if(refs.length)for(const doc of await db.getAll(...refs))if(doc.exists){
             const {identity,...item}=doc.data();payload.notes.items[identity]=item;
           }
         }
        }
        payload.published=meta.publishedAt?.toMillis?.()||meta.updatedAt?.toMillis?.()||null;
       }
      }
      if(page==='minuta'){
       const c=data(await db.doc('rpt_cowork/'+(user.site||'general')).get());
       payload.cowork=c;
      }
    }
    return res.json(payload);
   }
   check(!locked||exception,'Plataforma en renovación.',423);
   if(action==='note'){
    check(!locked&&['eventos','agendas'].includes(page));allow(page);
    allow('agendas.contacts');
    const identity=text(body.identity,512);
    check(identity.startsWith('id:'),'Publica la fila del Excel antes de guardar la plantilla.',409);
    const meta=data(await db.doc('eventos_meta/publicacion').get());
    const published=(await readEvents(meta,user,cfg)).find(x=>'id:'+x.id===identity);check(published,'El evento cambió. Recarga la programación.',409);
    const ref=db.doc('rpt_notes/'+sha(identity)),noteVersion=randomUUID();
    const source=String(published.observacion||'');
    const draft=body.item;
    check(typeof draft?.text==='string'&&draft.text.length<=12000&&draft.contacts,'Plantilla no válida.',400);
    const contacts={name:text(draft.contacts.name,300),email:text(draft.contacts.email,320),phone:text(draft.contacts.phone,80)};
    const item={text:draft.text,source,contacts,version:noteVersion,updatedAt:new Date(now).toISOString()};
    await db.runTransaction(async tx=>{
      const current=data(await tx.get(ref));
      check((current.version||'')===body.expected,'Otro equipo cambió la plantilla. Recarga antes de guardar.',409);
      const control=data(await tx.get(system));
      check((control.rev||'')===version&&!active(control.lock,clock())&&data(await tx.get(db.doc('eventos_meta/publicacion'))).dataHash===meta.dataHash,'Los permisos o eventos cambiaron. Vuelve a consultar.',409);
      check(stamp>(data(await tx.get(people.doc(uid))).after||0));
      if(item.text!==(current.text??source)){
       mustAdmin();const currentSession=data(await tx.get(session));check(currentSession.grant===sha(grant)&&currentSession.until>clock());
      }
      tx.set(ref,{identity,...item});tx.set(db.doc('rpt_notes_meta/live'),{rev:noteVersion});
      tx.set(audit.doc(),{uid,action,result:'confirmado',at:now,detail:identity});
    });
    return res.json({item});
   }
   if(action==='cowork'){
    check(!locked);allow('minuta');allow('minuta.edit');
    const rows=body.rows;check(Array.isArray(rows)&&rows.every(row=>Array.isArray(row)&&row.length===7&&row.every(v=>typeof v==='string'&&v.length<=10000))&&rows.length<=500&&Buffer.byteLength(JSON.stringify(rows))<550000,'Contenido no válido.',400);
    const ref=db.doc('rpt_cowork/'+(user.site||'general')),rev=randomUUID();
    await db.runTransaction(async tx=>{
     const current=data(await tx.get(ref)),systemNow=data(await tx.get(system)),person=data(await tx.get(people.doc(uid)));
     check(!active(systemNow.lock,clock())&&(systemNow.rev||'')===version&&stamp>(person.after||0));
     check((current.rev||'')===(body.rev||''),'Hay una versión más reciente de Coworking. Conserva tu borrador y vuelve a cargar.',409);
     tx.set(ref,{json:JSON.stringify(rows),rev,at:now});tx.set(audit.doc(),{uid,action,result:'confirmado',at:now});
    });return res.json({rev});
   }
   if(delegate&&action==='panel'){
    const {messages=[],seasons=[],birthdays=[],rev='',options={}}=cfg;
    return res.json({now,cfg:{messages,seasons,birthdays,rev,options},users:[],catalog:[],audit:[],devices:[],ai:false});
   }
   if(!publishing)mustAdmin();
   if(action==='panel'){
    const [members,history,devices]=await Promise.all([people.get(),audit.orderBy('at','desc').limit(150).get(),sessions.where('last','>',now-70000).limit(300).get()]);
    const users=members.docs.map(d=>{
     const {name,username,email,role,permissions,denied,active,approved,site,profile,homeAccess}=d.data();
     return {uid:d.id,name,username,email,role,permissions,denied,active,approved,site,profile,homeAccess};
    }).filter(x=>x.uid!==owner);
    users.unshift({uid:owner,name:'Super Admin',username:user.username||'Admin',email:claims.email,active:true,role:'owner'});
    return res.json({now,cfg,users,catalog,audit:history.docs.map(d=>d.data()),devices:devices.docs.map(d=>{const {uid,last,agent,page}=d.data();return {uid,last,agent,page}}),ai:!!ai});
   }
   await throttle(uid+':admin',80,60000);
   if(action==='endAll'){
    return await write(()=>({afterAll:now}),'Cierre de todas las sesiones de la plataforma');
   }
   if(action==='removeUser'){
    const id=key(body.uid);target=id;
    check(id!==owner,'La cuenta propietaria está protegida.');
    return await write(async(c,tx)=>{
     const ref=people.doc(id),old=await tx.get(ref);
     check(old.exists&&old.data().approved===true,'Cuenta desconocida.',404);
     if(old.data().username)tx.delete(ids.names.doc(nameKey(old.data().username)));
     tx.delete(ref);return {scopeRev:randomUUID()};
    },'Eliminación de cuenta '+id,async()=>{
     await auth.deleteUser(id);await ids.clearSessions(id);
    });
   }
   if(action==='user'){
    check(body.rev===version,'Los permisos cambiaron. Actualiza el panel.',409);
    const email=text(body.email,250).toLowerCase();
    check(!email||/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email),'Correo incorrecto.',400);
    const alias=body.username?username(body.username):'';
    if(body.password)validateSecret(body.password);
    check(alias||email||body.uid,'Indica el usuario.',400);
    let person,created=false;
    if(body.uid){
     target=key(body.uid);check((await people.doc(target).get()).exists,'Cuenta desconocida.',404);
     person=await auth.getUser(target);
    }else if(email){
     try{person=await auth.getUserByEmail(email)}catch(e){if(e.code!=='auth/user-not-found')throw e}
     if(person)check(!body.password,'Esta cuenta ya existe. Habilítala sin clave y luego edítala desde el listado.',409);
    }
    if(!person){
     check(alias&&body.password,'Indica el usuario y la contraseña inicial.',400);
     person=await auth.createUser({email:email||randomUUID()+'@login.rpt.invalid',password:body.password,disabled:true});
     created=true;
    }
    target=person.uid;
    check(person.uid!==owner,'La cuenta propietaria está protegida.');
    const privileges=list=>catalog.filter(x=>!x.admin&&Array.isArray(list)&&list.includes(x.id)).map(x=>x.id);
    const profile={approved:true,email:person.email,name:text(body.name)||alias||email,active:body.active===true,role:body.role?key(body.role):'',profile:body.profile?key(body.profile):'',site:body.site?key(body.site):'',permissions:privileges(body.permissions),denied:privileges(body.denied)};
    if(body.homeAccess!==undefined)profile.homeAccess=true;
    let committed=false;
    try{
     return await write(async(c,tx)=>{
      const ref=people.doc(target),prior=data(await tx.get(ref));
      if(alias){await ids.assign(tx,target,prior.username,alias);profile.username=alias}
      const invalidate=!profile.active||body.password||alias&&alias!==prior.username;
      tx.set(ref,{...profile,...(invalidate?{after:now}:{}),...(body.password?{mustChange:true}:{})},{merge:true});
      return {scopeRev:randomUUID()};
     },[created?'Crear':'Editar',target,profile.active?'activar':'desactivar','permisos y perfil',body.password?'clave temporal':''].join(' '),async()=>{
      committed=true;
      await auth.updateUser(target,{displayName:profile.name,disabled:!profile.active,...(!created&&body.password?{password:body.password}:{})});
      if(!profile.active||body.password){await auth.revokeRefreshTokens(target);await ids.clearSessions(target)}
     });
    }catch(e){
     if(created&&!committed)await auth.deleteUser(target).catch(()=>{});
     throw e;
    }
   }
   if(action==='lock'){
    return await write((c,tx)=>{
     const lock=body.off?{...c.lock,manual:false,auto:false,counter:false,id:randomUUID()}:lockData(body.data,c.lock,now);
     if(exception&&active(lock,now))tx.set(session,{lockId:lock.id},{merge:true});
     if(!body.off)tx.set(db.collection('rpt_history').doc(),{uid,type:'lock',at:now,content:{...lock,name:lock.title||'Contador y bloqueo global'}});
     return {lock};
    },body.off?'Reapertura manual':body.data.manual?'Bloqueo manual':'Programación de bloqueo');
   }
   if(action==='record'){
    const type=pick(body.type,supported,null);check(type);const d=body.remove?{id:key(body.data.id)}:entry(type,body.data);
    if(d.permissions)d.permissions=catalog.filter(x=>!x.admin&&d.permissions.includes(x.id)).map(x=>x.id);
    return await write((c,tx)=>{
      const list=(c[type]||[]).filter(x=>x.id!==d.id);if(!body.remove)list.push(d);
      if(['messages','seasons'].includes(type)&&!d.draft&&!body.remove)tx.set(db.collection('rpt_history').doc(),{uid,type,content:d,at:now});
      return {[type]:list,...(type==='sites'?{scopeRev:randomUUID()}:{})};
    },type+' · '+(body.remove?'eliminado ':'guardado ')+d.id);
   }
   if(action==='states'){
    const allowed=catalog.filter(x=>!x.admin||x.id==='master');
    const states=Object.fromEntries(allowed.map(x=>[x.id,pick(body.states?.[x.id],['blocked','maintenance','open'],'open')]));
    return await write((c,tx)=>{
      const converted={};for(const id of ['eventos','minuta','agendas','agenda_movil'])converted[id]=states[id]!=='blocked';
      tx.set(db.doc('eventos_meta/mantenimiento'),{siteControl:{enabled:converted,revision:randomUUID()}},{merge:true});
      return {states};
    },'Módulos · '+allowed.filter(x=>(cfg.states?.[x.id]||'open')!==states[x.id]).map(x=>x.id+' '+states[x.id]).join(', '));
   }
   if(action==='maintenance'){
    const name=key(body.name),item=body.item;
    check(pages.includes(name)&&name!=='index'&&typeof item?.active==='boolean');
    if(item.active)check(Number.isFinite(Date.parse(item.startsAt))&&(!item.until||Date.parse(item.until)>Date.parse(item.startsAt)),'Horario de mantenimiento incorrecto.',400);
    const value={active:item.active,startsAt:text(item.startsAt,40),until:item.until?text(item.until,40):null,requiresConfirmation:item.requiresConfirmation===true,message:text(item.message,240),template:text(item.template,30),startedAt:text(item.startedAt,40)};
    return await write((c,tx)=>{
     tx.set(db.doc('eventos_meta/mantenimiento'),{pages:{[name]:value},updatedAt:new Date(now),updatedBy:claims.email},{merge:true});
     return {};
    },name+(item.active?' en mantenimiento':' disponible'));
   }
   if(action==='options'){
    const a=body.data;
    const options={enabled:a.enabled===true,reduce:a.reduce===true,manual:pick(a.manual,themeNames,''),calendar:themeNames.slice(1,13).map((k,i)=>pick(a.calendar?.[i],['',...themeNames],''))};
    return await write(()=>({options}),'Temporadas y movimiento');
   }
   if(action==='operations'){
    check(body.data&&typeof body.data==='object'&&Buffer.byteLength(JSON.stringify(body.data))<75000);
    return await write(()=>({operations:body.data}),'Ajustes de operación');
   }
   if(action==='history'){
    const result=await db.collection('rpt_history').orderBy('at','desc').limit(15).get();
    return res.json({rows:result.docs.map(x=>x.data())});
   }
   if(action==='ai'){
    check(ai,'La asistencia requiere configurar el servicio en el servidor.',503);
    await throttle(uid+':ai',8,3600000);
    const result=await ai({prompt:text(body.prompt,850),kind:body.kind==='image'?'image':'text'});
    await trace(uid,'ai','borrador');return res.json(result);
   }
   if(action==='log'){await trace(uid,'operacion','registrada',text(body.name));return res.json({ok:true})}
   throw new Problem(400,'Acción no reconocida.');
  }catch(e){
   const known=e instanceof Problem;
   if(!known)console.error('RPT',action,e.code||e.name);
   if(known&&[401,403,409,423].includes(e.status))await trace(uid,action,'denegado',target).catch(()=>{});
   return res.status(known?e.status:503).json({error:known?e.message:'El servidor no pudo confirmar la operación. Vuelve a intentarlo.'});
  }
 };
}
module.exports={handler};
