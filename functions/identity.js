'use strict';
const {check}=require('./policy');
const {randomUUID}=require('node:crypto');
const {webKey}=require('./auth-config.json');
const nameKey=value=>String(value||'').trim().toLowerCase();
function username(value){
 const name=String(value||'').trim();
 check(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{2,39}$/.test(name),'El usuario debe tener entre 3 y 40 letras, números, puntos, guiones o guiones bajos.',400);
 return name;
}
function validateSecret(value){
 check(typeof value==='string'&&value.length>=12&&value.length<=128&&value.trim().length>=12,'La nueva contraseña debe tener entre 12 y 128 caracteres.',400);
}
async function verifyPassword(person,secret){
 const host=process.env.FIREBASE_AUTH_EMULATOR_HOST;
 check(!host||/^127\.0\.0\.1:\d+$/.test(host),'Emulador no válido.',500);
 const base=host?'http://'+host+'/identitytoolkit.googleapis.com':'https://identitytoolkit.googleapis.com';
 const invalid='Usuario o contraseña incorrectos.';
 check(person?.email&&!person.disabled&&typeof secret==='string'&&secret.length>0&&secret.length<1024,invalid,401);
 const response=await fetch(base+'/v1/accounts:signInWithPassword?key='+encodeURIComponent(host?'demo':webKey),{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:person.email,password:secret,returnSecureToken:true}),signal:AbortSignal.timeout(10000)
 });
 const result=await response.json();
 check(response.ok&&result.localId===person.uid&&result.idToken,invalid,401);
}
function identities({db,auth,owner}){
 const names=db.collection('rpt_usernames'),people=db.collection('rpt_users');
 async function resolve(value,secret){
  const id=nameKey(username(value));
  const ref=await names.doc(id).get();
  let uid=ref.data()?.uid;
  if(!uid&&id==='admin'){
   const original=await people.doc(owner).get();
   if(!original.data()?.username)uid=owner;
  }
  const person=uid?await auth.getUser(uid).catch(()=>null):null;
  await verifyPassword(person,secret);
  return person.email;
 }
 async function assign(tx,uid,previous,next){
  const id=nameKey(username(next)),old=nameKey(previous);
  check(id!=='admin'||uid===owner,'Nombre reservado para el propietario.',409);
  const ref=names.doc(id),taken=await tx.get(ref);
  check(!taken.exists||taken.data().uid===uid,'El nombre de usuario ya está asignado.',409);
  if(old&&old!==id)tx.delete(names.doc(old));
  tx.set(ref,{uid});
 }
 async function clearSessions(uid){
  const rows=await db.collection('rpt_sessions').where('uid','==',uid).get();
  await Promise.all(rows.docs.map(x=>x.ref.delete()));
 }
 async function provision(password,now=Date.now()){
  const account=await auth.getUser(owner);
  check(account.email&&!account.disabled&&typeof password==='string'&&password.length>=9,'Propietario o clave temporal no válidos.');
  const doc=people.doc(owner);
  await db.runTransaction(async tx=>{
   const initial=(await tx.get(doc)).data()||{};
   check(!initial.initializedAt&&!initial.username,'Ya se configuró el administrador. Usa Seguridad y credenciales.');
   await assign(tx,owner,'','Admin');
   tx.set(doc,{username:'Admin',initializedAt:now,mustChange:true,after:now},{merge:true});
   tx.set(db.collection('rpt_audit').doc(),{action:'altaAdministrador',uid:owner,at:now,result:'registro inicial'});
   tx.set(db.doc('rpt_signals/live'),{rev:randomUUID(),at:now});
  });
  await auth.updateUser(owner,{password});
  await auth.revokeRefreshTokens(owner);await clearSessions(owner);
 }
 return {resolve,assign,clearSessions,provision,names};
}
module.exports={identities,validateSecret,verifyPassword,username,nameKey};
