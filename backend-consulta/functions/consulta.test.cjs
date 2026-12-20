const {before,after,test}=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const projectId='demo-rpt-101';
const host=process.env.FIREBASE_AUTH_EMULATOR_HOST;
if(host!=='127.0.0.1:9569'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:9580')throw Error('Inicia los emuladores locales de prueba.');
const {initializeApp,deleteApp}=require('firebase-admin/app'),{getAuth}=require('firebase-admin/auth'),{getFirestore}=require('firebase-admin/firestore');
const app=initializeApp({projectId}),auth=getAuth(app),db=getFirestore(app);
const {handler}=require('./consulta.js'),serve=handler({auth,db});
const sample={id:'A',empresa:'Primera',fechaISO:'2026-12-10',horarioAyB:'7:00 AM - Café',descripcionAlimentacion:'Café sencillo',interno:'Privado'};
let uid,token,guest;
async function call(view,options={}){
  const query={view,...(options.share?{share:options.share}:{})};
  const res={headers:{},status(n){this.code=n;return this;},set(k,v){this.headers[k]=v;},json(v){this.body=v;}};
  const bearer=options.token===undefined?token:options.token;
  await serve({method:options.method||'GET',query,get:()=>bearer?'Bearer '+bearer:''},res);
  assert.match(res.headers['Cache-Control'],/no-store/);return res;
}
async function identity(anonymous=false){
  const path=anonymous?'signUp':'signInWithPassword';
  const response=await fetch('http://'+host+'/identitytoolkit.googleapis.com/v1/accounts:'+path+'?key=demo',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(anonymous?{returnSecureToken:true}:{email:'consulta@example.test',password:process.env.QA_SECRET,returnSecureToken:true})});
  const result=await response.json();assert.equal(response.status,200);return result.idToken;
}
const profile=fields=>db.doc('rpt_users/'+uid).set({...fields,approved:true});
before(async()=>{
  await db.doc('rpt_control/system').delete();process.env.QA_SECRET=randomUUID();uid=(await auth.createUser({email:'consulta@example.test',password:process.env.QA_SECRET})).uid;
  token=await identity();guest=await identity(true);
  await db.doc('eventos_meta/publicacion').set({dataHash:'qa',count:3,chunkCount:1,chunkHashes:['one']});
  await db.doc('eventos_meta/agenda_chunk_0000').set({dataHash:'qa',chunkHash:'one',events:[sample,sample,{...sample,empresa:'Segunda',estado:'Cancelado'}]});
});
after(async()=>{await db.terminate();await deleteApp(app);});
test('Sin sesión, sesión anónima, token incorrecto y perfil ausente', async()=>{
  assert.equal((await call('eventos',{token:''})).code,401);
  assert.equal((await call('eventos',{token:'inválido'})).code,401);
  assert.equal((await call('eventos',{token:guest})).code,403);
  assert.equal((await call('eventos')).code,403);
});
test('Permisos de consulta, revocación y campos privados',async()=>{
  await profile({active:true,role:'custom',permissions:['eventos','agenda_movil']});
  assert.deepEqual(Object.keys((await call('session')).body.views),['eventos','agenda']);
  assert.equal((await call('minuta')).code,403);
  const response=await call('agenda');assert.equal(response.code,200);
  assert.equal(response.body.rows.length,2);assert.equal(response.body.rows[0].interno,undefined);
  assert.equal((await call('agenda',{share:response.body.rows[0].key})).code,403);
  await profile({active:false,role:'admin'});
  assert.equal((await call('agenda')).code,403);
});
test('Selección compartida desde su propio registro y cambios de origen',async()=>{
  await profile({active:true,role:'operator',permissions:['minuta','minuta.print','agenda_movil','agenda_movil.mobileCopyDetail']});
  const {body}=await call('minuta');assert.equal(body.rows.length,1);
  const {key}=body.rows[0];assert.equal((await call('minuta',{share:key})).body.record.empresa,'Primera');
  assert.equal((await call('agenda',{share:'desconocido'})).code,404);
  for(const method of ['POST','PUT','PATCH','DELETE'])assert.equal((await call('agenda',{method})).code,405);
  await db.doc('eventos_meta/publicacion').update({dataHash:'nueva'});assert.equal((await call('agenda')).code,503);
  await db.doc('eventos_meta/publicacion').set({dataHash:'vacía',count:0,chunkCount:0,chunkHashes:[]});
  assert.deepEqual((await call('agenda')).body.rows,[]);
});
test('La cuenta suspendida en Auth pierde acceso incluso con un token previo',async()=>{
  await auth.updateUser(uid,{disabled:true});assert.equal((await call('session')).code,401);
});
