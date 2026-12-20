'use strict';
const {initializeApp,deleteApp,applicationDefault}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore}=require('firebase-admin/firestore');
const {identities}=require('./identity');
const {owner}=require('./version.json');
const {createInterface}=require('node:readline/promises');
const {Writable}=require('node:stream');
async function initialize(){
 const projectId='red-productividad-tactica';
 if(!process.stdin.isTTY||process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.FIRESTORE_EMULATOR_HOST||process.argv[2]!==projectId)throw Error('Abre una terminal privada e indica el proyecto de destino.');
 const app=initializeApp({projectId,credential:applicationDefault()});
 let mute=false;
 const output=new Writable({write(chunk,encoding,done){if(!mute)process.stdout.write(chunk);done()}});
 const rl=createInterface({input:process.stdin,output,terminal:true,historySize:0});
 try{
  const auth=getAuth(app),db=getFirestore(app),person=await auth.getUser(owner);
  console.log('Destino '+projectId+' · '+person.email);
  const confirm=await rl.question('Se sustituirá la clave de la cuenta propietaria y se cerrarán sus sesiones. Escribe CONFIGURAR para continuar o pulsa Intro para cancelar. ');
  if(confirm!=='CONFIGURAR')return;
  mute=true;process.stdout.write('Clave temporal de un solo uso (mínimo 9 caracteres) ');
  const pass=await rl.question('');process.stdout.write('\nConfirma la clave ');
  const repeat=await rl.question('');process.stdout.write('\n');
  if(!pass||pass!==repeat)throw Error('Las claves no coinciden.');
  await identities({db,auth,owner}).provision(pass);
  console.log('Cuenta Admin configurada. Inicia sesión ahora y elige la clave definitiva.');
 }finally{rl.close();await deleteApp(app)}
}
initialize().catch(e=>{console.error(e.code||e.message);process.exitCode=1});
