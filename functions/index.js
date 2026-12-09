'use strict';
const {onRequest}=require('firebase-functions/v2/https');
const {defineString}=require('firebase-functions/params');
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore}=require('firebase-admin/firestore');
const {getAppCheck}=require('firebase-admin/app-check');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {createService,Fault}=require('./core.js');
initializeApp();const db=getFirestore(),adminAuth=getAuth();
const origins=defineString('RPT_ALLOWED_ORIGINS',{description:'Orígenes HTTPS separados por coma. Sin rutas ni comodines.'});
const bootstrap=defineString('RPT_BOOTSTRAP_ADMIN_UID',{description:'UID de la primera cuenta creada en Firebase Authentication.'});
const appCheckRequired=defineString('RPT_REQUIRE_APP_CHECK',{default:'true',description:'Exigir App Check en producción.'});
const store={
 get:async key=>{const doc=await db.doc(key).get();return doc.exists?doc.data():null;},
 set:async(key,value)=>{await db.doc(key).set(value);},
 list:async(collection,limit=1000)=>{const q=collection==='rpt_audit'?db.collection(collection).orderBy('at','desc'):db.collection(collection);return (await q.limit(limit).get()).docs.map(doc=>({id:doc.id,...doc.data()}));},
 atomic:async work=>db.runTransaction(async transaction=>work({get:async key=>{const doc=await transaction.get(db.doc(key));return doc.exists?doc.data():null;},set:(key,value)=>transaction.set(db.doc(key),value),delete:key=>transaction.delete(db.doc(key))}))
};
const auth={verify:token=>adminAuth.verifyIdToken(token,true),getUser:uid=>adminAuth.getUser(uid),createUser:value=>adminAuth.createUser(value),updateUser:(uid,value)=>adminAuth.updateUser(uid,value),deleteUser:uid=>adminAuth.deleteUser(uid),revoke:uid=>adminAuth.revokeRefreshTokens(uid)};
let service,food;
async function projection(rows){
 food||=import(pathToFileURL(path.join(__dirname,'shared/food-alerts-core.mjs')).href);
 const {eventFoodServices,foodFields}=await food;
 return rows.map(row=>{const services=eventFoodServices(row);return {id:row.__EVENT_ID,fechaISO:String(row.FECHA).slice(0,10),escenario:String(row['ESCENARIO ASIGNADO']||''),horarioEvento:String(row['HORARIO DEL EVENTO']||''),empresa:String(row['NOMBRE DE LA EMPRESA']||''),cantidadPersonas:String(row['CANTIDAD DE PERSONAS']||''),horarioAyB:services.schedule,descripcionAlimentacion:services.description,foodGroups:foodFields(row),acomodacion:String(row.ACOMODACION||''),estado:String(row.ESTADO||''),piso:/TERCER|PISO\s*3|\b3\d{2}\b/i.test(String(row['ESCENARIO ASIGNADO']||''))?'Tercer piso':'Segundo piso',observacion:String(row.OBSERVACION_PUBLICA||'')};});
}
exports.enterpriseApi=onRequest({region:'us-central1',timeoutSeconds:120,memory:'512MiB',maxInstances:10},async(req,res)=>{
 res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');res.set('Vary','Origin');
 const allowed=origins.value().split(',').map(s=>s.trim()),origin=req.get('Origin');
 if(origin&&!allowed.includes(origin))return res.status(403).json({error:'Origen no autorizado.'});
 if(origin)res.set('Access-Control-Allow-Origin',origin);
 res.set('Access-Control-Allow-Headers','Authorization,Content-Type,X-RPT-Session,X-Firebase-AppCheck');res.set('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS');
 if(req.method==='OPTIONS')return res.status(204).send('');
 try{
  if(Buffer.byteLength(JSON.stringify(req.body||{}))>8*1024*1024)throw new Fault(413,'La solicitud supera 8 MB.');
  const route=req.path.replace(/\/$/,'')||'/';
  if(route!=='/health'&&appCheckRequired.value()==='true'){
   try{await getAppCheck().verifyToken(req.get('X-Firebase-AppCheck')||'');}catch(_){throw new Fault(403,'No fue posible verificar la aplicación. Revisa App Check.');}
  }
  service||=createService({store,auth,projectPublic:projection,bootstrapUid:bootstrap.value()});
  const result=await service.call({method:req.method,path:route,token:(req.get('Authorization')||'').replace(/^Bearer /,''),secret:req.get('X-RPT-Session')||'',body:req.body||{},ip:req.ip});res.json(result);
 }catch(error){const status=error.status||500;if(status>=500)console.error('enterpriseApi',error);if(service&&[401,403,409].includes(status)){try{let uid='anonymous';try{uid=(await auth.verify((req.get('Authorization')||'').replace(/^Bearer /,''))).uid;}catch(_){}await service.log({uid},'api.rejected','security',{path:req.path,status},'denied');}catch(_){}}res.status(status).json({error:status>=500&&status!==503?'El servidor no pudo completar la operación. Se conserva la última versión.':error.message});}
});
