'use strict';
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore}=require('firebase-admin/firestore');
const {onRequest}=require('firebase-functions/v2/https');
const {handler}=require('./api');
const {check}=require('./policy');
const build=require('./version.json');
const app=initializeApp(), owner=build.owner;
async function generate({prompt,kind}){
 const image=kind==='image',key=process.env.RPT_AI_KEY;
 const description='Crea un borrador institucional en español de Colombia para Red de Productividad Táctica. Azul noche, azul y dorado. Evita datos personales. '+JSON.stringify(build.release)+'. '+prompt;
 const options=image?{model:process.env.RPT_IMAGE_MODEL||'gpt-image-1',prompt:description,size:'1024x1024',n:1}:{model:process.env.RPT_TEXT_MODEL||'gpt-4.1-mini',input:description,max_output_tokens:650,store:false};
 const response=await fetch('https://api.openai.com/v1/'+(image?'images/generations':'responses'),{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(options),signal:AbortSignal.timeout(100000)});
 check(response.ok,'El proveedor no confirmó la generación. Comprueba la cuota y el modelo.',502);
 const value=await response.json();
 const result=image?value.data?.[0]?.b64_json:value.output?.flatMap(i=>i.content||[]).filter(c=>c.type==='output_text').map(c=>c.text).join('\n');
 check(result,'El proveedor no devolvió un borrador.',502);
 return image?{image:'data:image/png;base64,'+result}:{text:result};
}
let api;
exports.rptPortal=onRequest({region:'us-central1',timeoutSeconds:120,memory:'512MiB',maxInstances:10,secrets:process.env.RPT_ENABLE_AI==='true'?['RPT_AI_KEY']:[]},(req,res)=>{
 api??=handler({db:getFirestore(app),auth:getAuth(app),owner,ai:process.env.RPT_AI_KEY?generate:null});
 return api(req,res);
});
