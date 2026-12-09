'use strict';
const {createHash,randomBytes,randomUUID,timingSafeEqual}=require('node:crypto');
const canonical=value=>value===null||typeof value!=='object'?JSON.stringify(value):Array.isArray(value)?'['+value.map(canonical).join(',')+']':'{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+canonical(value[key])).join(',')+'}';
const sha=value=>createHash('sha256').update(typeof value==='string'?value:canonical(value)).digest('hex');
class Fault extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new Fault(status,message);};
const ROLES=Object.freeze({
 superadmin:['events.read','events.create','events.edit','events.delete','events.export','minuta.read','minuta.export','assistant.read','program.import','users.admin','devices.admin','system.admin','audit.read','backups.admin','updates.admin'],
 admin:['events.read','events.create','events.edit','events.delete','events.export','minuta.read','minuta.export','assistant.read','program.import','devices.admin','system.admin','audit.read','backups.admin','updates.admin'],
 operator:['events.read','events.create','events.edit','events.export','minuta.read','minuta.export','assistant.read'],
 viewer:['events.read','minuta.read','assistant.read']
});
const ALL=new Set(ROLES.superadmin), nowISO=ms=>new Date(ms).toISOString();
const clean=value=>JSON.parse(JSON.stringify(value));
function permissions(profile){return [...new Set([...(ROLES[profile.role]||[]),...(profile.permissions||[])])];}
function demand(actor,grant,elevated=false){if(!actor||!actor.profile.active)fail(401,'Acceso suspendido.');if(!permissions(actor.profile).includes(grant))fail(403,'Tu cuenta no tiene permiso para esta acción.');if(elevated&&actor.session.elevatedUntil<=actor.now)fail(403,'Valida de nuevo la contraseña mediante Ctrl + M.');}
function validProfile(input){
 if(!Object.hasOwn(ROLES,input.role))fail(400,'Rol no válido.');
 const extra=input.permissions||[];if(!Array.isArray(extra)||extra.length>ALL.size||extra.some(p=>!ALL.has(p)))fail(400,'Permiso no válido.');
 if(input.active!==undefined&&typeof input.active!=='boolean')fail(400,'Estado de cuenta no válido.');
 return {username:String(input.username||'').trim().toLowerCase(),displayName:String(input.displayName||'').trim().slice(0,120),role:input.role,permissions:extra,active:input.active!==false};
}
function validateRows(input){
 if(!Array.isArray(input)||!input.length||input.length>5000)fail(400,'Importa entre 1 y 5000 eventos por versión.');
 const ids=new Set(),fingerprints=new Set();
 return input.map((source,index)=>{
  if(!source||Array.isArray(source)||typeof source!=='object'||Object.keys(source).length>100)fail(400,`Fila ${index+1}: estructura no válida.`);
  const row={};for(const [key,value] of Object.entries(source)){
   if(['__proto__','prototype','constructor'].includes(key)||key.length>150||!['string','number','boolean'].includes(typeof value)&&value!==null)fail(400,`Fila ${index+1}: campo no válido.`);
   if(typeof value==='string'&&value.length>16000||typeof value==='number'&&!Number.isFinite(value))fail(400,`Fila ${index+1}: valor demasiado extenso o no válido.`);row[key]=value;
  }
  const rawDate=String(row.FECHA||''),date=rawDate.slice(0,10),epoch=Date.parse(date+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(rawDate)||!Number.isFinite(Date.parse(rawDate))||!Number.isFinite(epoch)||new Date(epoch).toISOString().slice(0,10)!==date)fail(400,`Fila ${index+1}: fecha no válida.`);
  for(const key of ['ESCENARIO ASIGNADO','NOMBRE DE LA EMPRESA','HORARIO DEL EVENTO'])if(!String(row[key]||'').trim())fail(400,`Fila ${index+1}: falta ${key}.`);
  if(row['CANTIDAD DE PERSONAS']!==undefined&&row['CANTIDAD DE PERSONAS']!==''&&(!Number.isFinite(Number(row['CANTIDAD DE PERSONAS']))||Number(row['CANTIDAD DE PERSONAS'])<0))fail(400,`Fila ${index+1}: asistentes no válidos.`);
  const identity=String(row.__EVENT_ID||sha([row.HOJA_ORIGEN||'',row.__FILA_ORIGEN||index,date,row['ESCENARIO ASIGNADO'],row['NOMBRE DE LA EMPRESA']]).slice(0,32));
  if(!/^[a-zA-Z0-9_.:-]{1,180}$/.test(identity)||ids.has(identity))fail(409,`Fila ${index+1}: identificador repetido o no válido.`);ids.add(identity);
  const fingerprint=sha(Object.keys(row).filter(k=>!k.startsWith('__')&&k!=='HOJA_ORIGEN').sort().map(k=>[k,row[k]]));
  if(fingerprints.has(fingerprint))fail(409,`Fila ${index+1}: evento duplicado. Revisa el Excel antes de reemplazar la versión.`);fingerprints.add(fingerprint);
  row.__EVENT_ID=identity;return row;
 });
}
function pack(rows,max=400000){const chunks=[];let current=[],size=2;for(const row of rows){const length=Buffer.byteLength(JSON.stringify(row))+1;if(length>max)fail(400,'Un evento supera el tamaño permitido.');if(size+length>max){chunks.push(current);current=[];size=2;}current.push(row);size+=length;}if(current.length)chunks.push(current);return chunks;}
function createService({store,auth,projectPublic,bootstrapUid='',clock=Date.now}){
 const audit=(actor,action,module,detail={},result='ok')=>({id:randomUUID(),actor:actor?.uid||'anonymous',action,module,at:nowISO(clock()),result,detail:clean(detail)});
 const log=async(...args)=>{const item=audit(...args);await store.set('rpt_audit/'+item.id,item);};
 async function profileOf(uid){
  let profile=await store.get('rpt_users/'+uid);
  if(!profile&&uid===bootstrapUid){await store.atomic(async tx=>{const existing=await tx.get('rpt_users/'+uid),roles=await tx.get('rpt_system/roles');if(!existing){const account=await auth.getUser(uid);tx.set('rpt_users/'+uid,{uid,username:account.email.toLowerCase(),displayName:account.displayName||'Super Administrador',email:account.email,role:'superadmin',permissions:[],active:true,createdAt:nowISO(clock())});tx.set('rpt_system/roles',{superadmins:(roles?.superadmins||0)+1});}});profile=await store.get('rpt_users/'+uid);}
  if(!profile?.active)fail(403,'La cuenta debe estar habilitada en el servidor. Solicita acceso al administrador.');return profile;
 }
 async function tokenActor(token){if(!token)fail(401,'Debes iniciar sesión.');let decoded;try{decoded=await auth.verify(token);}catch(_){fail(401,'La sesión de Firebase no es válida o fue revocada.');}const profile=await profileOf(decoded.uid);return {uid:decoded.uid,profile,decoded,now:clock()};}
 async function actorOf(token,secret){const actor=await tokenActor(token);if(!secret)fail(401,'La sesión no está registrada.');const session=await store.get('rpt_sessions/'+sha(secret));const device=session&&await store.get('rpt_devices/'+sha(actor.uid+'|'+session.deviceId));if(!session||session.uid!==actor.uid||session.revoked||session.expiresAt<=clock()||device?.revoked)fail(401,'La sesión ha caducado o fue revocada.');return {...actor,session};}
 const view=actor=>({userId:actor.uid,id:actor.uid,username:actor.profile.username,displayName:actor.profile.displayName,email:actor.profile.email,serverRole:actor.profile.role,role:['admin','superadmin'].includes(actor.profile.role)?'admin':'viewer',permissions:permissions(actor.profile),deviceId:actor.session.deviceId,expiresAt:nowISO(actor.session.expiresAt),elevatedUntil:actor.session.elevatedUntil||0,loginAt:actor.session.createdAt,user:{...actor.profile,role:['admin','superadmin'].includes(actor.profile.role)?'admin':'viewer'}});
 async function readProgram(){const meta=await store.get('rpt_system/program');if(!meta)return{revision:0,rows:[],updatedAt:null,source:null};const chunks=await Promise.all(meta.chunks.map((_,i)=>store.get(`rpt_versions/${meta.versionId}/chunks/${i}`)));if(chunks.some((c,i)=>!c||sha(c.rows)!==meta.chunks[i]))fail(503,'La versión no superó la verificación. Se conserva el historial.');const rows=chunks.flatMap(c=>c.rows);if(sha(rows)!==meta.hash)fail(503,'La integridad de la programación no es válida.');return {...meta,rows};}
 async function commitProgram(actor,input,expected,source,action){
  if(!Array.isArray(input)||!Number.isSafeInteger(expected)||expected<0)fail(400,'Datos o revisión no válidos.');
  const rows=input.length?validateRows(input):[];const old=await readProgram();if(old.revision!==expected)fail(409,'Otra sesión modificó la programación. Actualiza y revisa los cambios antes de guardar.');
  if(sha(rows)===old.hash)return {...old,unchanged:true};
  const versionId=randomUUID(),chunks=pack(rows),publicRows=await projectPublic(rows),pub=pack(publicRows),dataHash=sha(publicRows),stamp=nowISO(clock());
  for(let i=0;i<chunks.length;i++)await store.set(`rpt_versions/${versionId}/chunks/${i}`,{rows:chunks[i]});
  const manifest={versionId,revision:old.revision+1,hash:sha(rows),chunks:chunks.map(sha),count:rows.length,updatedAt:stamp,actor:actor.uid,source};
  const record=audit(actor,action,'events',{revision:manifest.revision,count:rows.length,source});
  // Pointer, public feed, backup of the previous version and audit commit atomically.
  await store.atomic(async tx=>{
   const current=await tx.get('rpt_system/program'),publicMeta=await tx.get('eventos_meta/publicacion');
   if((current?.revision||0)!==expected)fail(409,'Conflicto de versión. La información anterior permanece activa.');
   if(current)tx.set('rpt_backups/'+randomUUID(),{...current,createdAt:stamp,responsible:actor.uid,reason:'before-'+action});
   tx.set('rpt_versions/'+versionId,manifest);tx.set('rpt_system/program',manifest);tx.set('rpt_audit/'+record.id,record);
   for(let i=0;i<pub.length;i++)tx.set('eventos_meta/agenda_chunk_'+String(i).padStart(4,'0'),{events:pub[i],dataHash,chunkHash:sha(pub[i])});
   for(let i=pub.length;i<(publicMeta?.chunkCount||0);i++)tx.delete('eventos_meta/agenda_chunk_'+String(i).padStart(4,'0'));
   tx.set('eventos_meta/publicacion',{schemaVersion:6,revision:manifest.revision,dataHash,count:publicRows.length,chunkCount:pub.length,chunkHashes:pub.map(sha),clientPublishedAt:stamp,publishedAt:stamp,fileName:'Programación oficial'});
  });return {...manifest,rows};
 }
 async function call({method='GET',path,token='',secret='',body={},ip='unknown'}){
  if(path==='/health')return {version:'6.0.0',status:'available',hashAlgorithm:'sha256-canonical-v1'};
  if(path==='/auth/resolve'&&method==='POST'){
   const login=String(body.login||'').trim().toLowerCase();if(!login||login.length>254)fail(400,'Escribe tu usuario o correo.');
   const key='rpt_attempts/'+sha(ip+'|'+login),networkKey='rpt_attempts/'+sha(ip);const ms=clock();
   await store.atomic(async tx=>{const attempt=await tx.get(key),network=await tx.get(networkKey);const next=(!attempt||attempt.until<ms)?{count:0,until:ms+900000}:attempt;const net=(!network||network.until<ms)?{count:0,until:ms+900000}:network;if(next.count>=8||net.count>=40)fail(429,'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.');tx.set(key,{...next,count:next.count+1});tx.set(networkKey,{...net,count:net.count+1});});
   await log(null,'login.attempt','security',{identifierHash:sha(login),ipHash:sha(ip)});
   const attemptId=randomUUID();await store.set('rpt_login_attempts/'+attemptId,{id:attemptId,expires:clock()+300000,ipHash:sha(ip),used:false});
   const alias=login.includes('@')?null:await store.get('rpt_aliases/'+sha(login));return {email:login.includes('@')?login:alias?.email||'cuenta-no-disponible@invalid.example',attemptId};
  }
  if(path==='/auth/failure'&&method==='POST'){const id=String(body.attemptId||'');if(!/^[a-f0-9-]{36}$/.test(id))fail(400,'Intento no válido.');await store.atomic(async tx=>{const key='rpt_login_attempts/'+id,attempt=await tx.get(key);if(!attempt||attempt.used||attempt.expires<clock()||attempt.ipHash!==sha(ip))fail(400,'Intento no válido.');tx.set(key,{...attempt,used:true});const entry=audit(null,'login.failure','security',{attemptId:id},'denied');tx.set('rpt_audit/'+entry.id,entry);});return {ok:true};}
  if(path==='/sessions'&&method==='POST'){
   const actor=await tokenActor(token),deviceId=String(body.deviceId||'');if(!/^[a-zA-Z0-9-]{16,100}$/.test(deviceId))fail(400,'Identificador de dispositivo no válido.');
   if(clock()/1000-actor.decoded.auth_time>8*3600)fail(401,'La sesión ha vencido. Inicia sesión de nuevo.');
   const deviceKey='rpt_devices/'+sha(actor.uid+'|'+deviceId),device=await store.get(deviceKey);if(device?.revoked)fail(403,'Este dispositivo fue revocado. Solicita su rehabilitación al administrador.');
   if(secret){try{return {session:view(await actorOf(token,secret)),secret};}catch(_){}}
   const value=randomBytes(32).toString('base64url'),session={id:sha(value),uid:actor.uid,deviceId,createdAt:nowISO(clock()),expiresAt:clock()+8*3600000,elevatedUntil:0,revoked:false};
   await store.set('rpt_sessions/'+session.id,session);await store.set(deviceKey,{id:deviceKey.split('/')[1],uid:actor.uid,deviceId,label:String(body.label||'Navegador').slice(0,180),revoked:false,lastAccess:nowISO(clock())});await log(actor,'login.success','security',{sessionId:session.id});return {session:view({...actor,session}),secret:value};
  }
  const actor=await actorOf(token,secret);
  const settings=await store.get('rpt_system/settings');if(settings?.maintenance&&!['admin','superadmin'].includes(actor.profile.role)&&path!=='/logout')fail(503,settings.notice||'Operación privada en mantenimiento.');
  if(path==='/session')return {session:view(actor)};
  if(path==='/logout'&&method==='POST'){await store.set('rpt_sessions/'+actor.session.id,{...actor.session,revoked:true});await log(actor,'logout','security');return {ok:true};}
  if(path==='/sessions/elevate'&&method==='POST'){demand(actor,'system.admin');if(clock()/1000-actor.decoded.auth_time>120)fail(403,'Confirma tu contraseña de nuevo.');const session={...actor.session,elevatedUntil:clock()+15*60000};await store.set('rpt_sessions/'+session.id,session);await log(actor,'admin.elevate','security');return {session:view({...actor,session})};}
  if(path==='/program'&&method==='GET'){demand(actor,'events.read');return await readProgram();}
  if(path==='/program/meta'&&method==='GET'){demand(actor,'events.read');return await store.get('rpt_system/program')||{revision:0};}
  if(path==='/program/export'&&method==='GET'){demand(actor,'events.export');await log(actor,'export','events');return await readProgram();}
  if(path==='/minuta/export'&&method==='GET'){demand(actor,'minuta.export');const current=await readProgram();if(!current.revision)fail(409,'Importa o migra primero la programación oficial.');await log(actor,'export','minuta',{revision:current.revision});return {revision:current.revision,hash:current.hash};}
  if(path==='/program/import'&&method==='POST'){demand(actor,'program.import',true);if(body.confirm!==true)fail(400,'Confirma la importación y el reemplazo de la versión.');validateRows(body.rows);return await commitProgram(actor,body.rows,body.expectedRevision,{type:'excel',name:String(body.fileName||'Archivo Maestro').slice(0,200)},'import');}
  if(path==='/events'&&method==='POST'){demand(actor,'events.create');const old=await readProgram();const row={...body.row,__EVENT_ID:randomUUID()};return await commitProgram(actor,[...old.rows,row],body.expectedRevision,{type:'operation',name:'Alta de evento'},'create');}
  if(path.startsWith('/events/')&&['PATCH','DELETE'].includes(method)){
   const id=decodeURIComponent(path.slice(8));demand(actor,method==='DELETE'?'events.delete':'events.edit');const old=await readProgram();const index=old.rows.findIndex(row=>row.__EVENT_ID===id);if(index<0)fail(404,'El evento ya no está disponible.');if(method==='DELETE'&&body.confirm!==true)fail(400,'Confirma la eliminación.');const rows=clean(old.rows);if(method==='DELETE')rows.splice(index,1);else rows[index]={...rows[index],...body.row,__EVENT_ID:id};return await commitProgram(actor,rows,body.expectedRevision,{type:'operation',name:method==='DELETE'?'Eliminar evento':'Editar evento'},method==='DELETE'?'delete':'edit');
  }
  if(path==='/dashboard'){demand(actor,'system.admin',true);const [profiles,sessions,program,logs]=await Promise.all([store.list('rpt_users'),store.list('rpt_sessions'),store.get('rpt_system/program'),store.list('rpt_audit',100)]);return {users:profiles.length,activeUsers:profiles.filter(p=>p.active).length,activeSessions:sessions.filter(s=>!s.revoked&&s.expiresAt>clock()).length,program:program||null,firebase:'connected',version:'6.0.0',modules:['Agenda de Eventos','Minuta','Agenda Móvil','Asistente'],recentErrors:logs.filter(l=>l.result!=='ok').slice(0,10)};}
  if(path==='/audit'){demand(actor,'audit.read',true);return {entries:await store.list('rpt_audit',200)};}
  if(path==='/users'&&method==='GET'){demand(actor,'users.admin',true);return {users:await store.list('rpt_users'),roles:ROLES};}
  if(path==='/users'&&method==='POST'){
   demand(actor,'users.admin',true);const profile=validProfile(body);if(!/^[a-z0-9._@-]{3,100}$/.test(profile.username)||!/^\S+@\S+\.\S+$/.test(String(body.email||'')))fail(400,'Usuario o correo no válido.');if(profile.role==='superadmin'&&actor.profile.role!=='superadmin')fail(403,'Solo un Super Administrador puede asignar ese rol.');
   const aliasKey='rpt_aliases/'+sha(profile.username);if(await store.get(aliasKey))fail(409,'Ese usuario ya existe.');const account=await auth.createUser({email:body.email,displayName:profile.displayName,disabled:!profile.active});
   try{await store.atomic(async tx=>{const alias=await tx.get(aliasKey),roles=await tx.get('rpt_system/roles');if(alias)fail(409,'El usuario ya existe.');tx.set('rpt_users/'+account.uid,{...profile,uid:account.uid,email:account.email,createdAt:nowISO(clock())});tx.set(aliasKey,{uid:account.uid,email:account.email});if(profile.role==='superadmin')tx.set('rpt_system/roles',{superadmins:(roles?.superadmins||0)+1});});}catch(error){await auth.deleteUser(account.uid);throw error;}
   await log(actor,'user.create','users',{uid:account.uid,role:profile.role});return {uid:account.uid};
  }
  if(/^\/users\/[^/]+$/.test(path)&&method==='PATCH'){
   demand(actor,'users.admin',true);const uid=path.split('/')[2],key='rpt_users/'+uid;const existing=await store.get(key);if(!existing)fail(404,'La cuenta no existe.');const next=validProfile({...existing,...body});if(body.username&&body.username!==existing.username)fail(400,'El identificador de usuario se conserva; puedes editar nombre, rol y permisos.');
   if((existing.role==='superadmin'||next.role==='superadmin')&&actor.profile.role!=='superadmin')fail(403,'No puedes modificar una cuenta de Super Administrador.');if(uid===actor.uid&&(!next.active||next.role!=='superadmin'))fail(400,'No puedes suspender ni reducir tus propios permisos de Super Administrador.');
   await store.atomic(async tx=>{const current=await tx.get(key),roles=await tx.get('rpt_system/roles');const delta=Number(next.active&&next.role==='superadmin')-Number(current.active&&current.role==='superadmin');if((roles?.superadmins||0)+delta<1)fail(409,'Debe permanecer al menos un Super Administrador activo.');tx.set(key,{...current,...next,updatedAt:nowISO(clock())});tx.set('rpt_system/roles',{superadmins:(roles?.superadmins||0)+delta});});
   await auth.updateUser(uid,{displayName:next.displayName,disabled:!next.active});await auth.revoke(uid);await log(actor,'user.update','users',{uid,role:next.role,active:next.active});return {ok:true};
  }
  if(/^\/users\/[^/]+\/revoke$/.test(path)&&method==='POST'){demand(actor,'users.admin',true);const uid=path.split('/')[2];await auth.revoke(uid);const sessions=await store.list('rpt_sessions');for(const session of sessions.filter(s=>s.uid===uid))await store.set('rpt_sessions/'+session.id,{...session,revoked:true});await log(actor,'sessions.revoke','security',{uid});return {ok:true};}
  if(path==='/devices'&&method==='GET'){demand(actor,'devices.admin',true);return {devices:await store.list('rpt_devices'),sessions:await store.list('rpt_sessions')};}
  if(/^\/devices\/[a-f0-9]+$/.test(path)&&method==='PATCH'){demand(actor,'devices.admin',true);const key='rpt_devices/'+path.split('/')[2],device=await store.get(key);if(!device)fail(404,'Dispositivo no encontrado.');const revoked=body.revoked!==false;await store.set(key,{...device,revoked});if(revoked){for(const session of (await store.list('rpt_sessions')).filter(s=>s.uid===device.uid&&s.deviceId===device.deviceId))await store.set('rpt_sessions/'+session.id,{...session,revoked:true});}await log(actor,'device.update','security',{id:device.id,revoked});return {ok:true};}
  if(path==='/settings'&&method==='GET'){demand(actor,'system.admin',true);return await store.get('rpt_system/settings')||{organization:'Red Productividad Táctica',maintenance:false,notice:'',timeZone:'America/Bogota'};}
  if(path==='/settings'&&method==='PATCH'){demand(actor,'system.admin',true);const value={organization:String(body.organization||'').slice(0,120),maintenance:body.maintenance===true,notice:String(body.notice||'').slice(0,500),timeZone:'America/Bogota',updatedAt:nowISO(clock()),actor:actor.uid};await store.set('rpt_system/settings',value);await log(actor,'settings.update','system',{maintenance:value.maintenance});return value;}
  if(path==='/backups'&&method==='GET'){demand(actor,'backups.admin',true);return {backups:await store.list('rpt_backups',100)};}
  if(path==='/backups'&&method==='POST'){demand(actor,'backups.admin',true);const current=await readProgram();if(!current.revision)fail(400,'No hay programación oficial que respaldar.');const {rows,...manifest}=current;const id=randomUUID(),record={id,...manifest,createdAt:nowISO(clock()),responsible:actor.uid,reason:'manual'};await store.set('rpt_backups/'+id,record);await log(actor,'backup.create','backups',{id,revision:manifest.revision});return record;}
  if(/^\/backups\/[^/]+\/(verify|restore)$/.test(path)&&method==='POST'){
   demand(actor,'backups.admin',true);const [, ,id,action]=path.split('/'),record=await store.get('rpt_backups/'+id);if(!record)fail(404,'Respaldo no encontrado.');const chunks=await Promise.all(record.chunks.map((_,i)=>store.get(`rpt_versions/${record.versionId}/chunks/${i}`)));if(chunks.some((c,i)=>!c||sha(c.rows)!==record.chunks[i]))fail(409,'El respaldo no superó la verificación de integridad.');const rows=chunks.flatMap(c=>c.rows);if(sha(rows)!==record.hash)fail(409,'El respaldo está incompleto.');await log(actor,'backup.'+action,'backups',{id});if(action==='verify')return {valid:true,rows:rows.length,hash:record.hash};if(body.confirm!==true)fail(400,'Confirma la restauración.');return await commitProgram(actor,rows,body.expectedRevision,{type:'restore',name:id},'restore');
  }
  if(path==='/client-errors'&&method==='POST'){await log(actor,'client.error','system',{message:String(body.message||'').slice(0,500),page:String(body.page||'').slice(0,100)},'error');return {ok:true};}
  fail(404,'Operación no disponible.');
 }
 return {call,readProgram,actorOf,log};
}
module.exports={createService,Fault,sha,ROLES,permissions,validateRows,pack};
