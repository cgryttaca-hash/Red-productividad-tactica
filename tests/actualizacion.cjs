const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {randomUUID}=require('node:crypto'),express=require('express'),{chromium}=require('playwright');
const old=path.resolve(process.env.RPT_UPGRADE_BASE||path.join(__dirname,'../../../ventanas-619/app/dist'));
const v101=path.resolve(process.env.RPT_101||path.join(__dirname,'../../../integral-101/app/dist'));
const release=path.resolve(__dirname,'../dist'),host='http://127.0.0.1:9593';
const app=express();let serve=express.static(v101,{cacheControl:false,etag:false,lastModified:false});
app.use('/origen',express.static(old));app.use('/app',(req,res,next)=>serve(req,res,next));
(async()=>{
 const server=app.listen(9593,'127.0.0.1');const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const c=await browser.newContext();const p=await c.newPage();p.setDefaultTimeout(12500);
  await c.route('**/*',r=>new URL(r.request().url()).origin===host?r.continue():r.abort());
  await p.goto(host+'/origen/login.html');
  const pw=randomUUID();
  await p.evaluate(async pw=>{
    const a=await import('./js/local-auth.js');
    await a.configureFirstAdmin('Admin',pw);await a.login('Admin',pw);
    localStorage.setItem('minutaCoworkingRows',JSON.stringify([['','CLIENTE LOCAL','','','','','']]));
  },pw);
  await p.goto(host+'/app/login.html');
  await p.waitForFunction(()=>navigator.serviceWorker.controller&&window.RPTUpdates?.version==='6.1.10');
  const before=await p.evaluate(()=>localStorage.rptAuthUsersV1);
  assert.equal(await p.getAttribute('#username','type'),'email');
  console.log('OK Inicio 1.0.1 instalado con la cuenta 6.1.9 conservada');
  serve=express.static(release,{cacheControl:false,etag:false,lastModified:false});
  await p.evaluate(()=>RPTUpdates.check());
  await p.waitForFunction(()=>window.RPTUpdates?.version==='6.1.12',null,{timeout:60000});
  await p.waitForFunction(()=>document.getElementById('username')?.type==='text');
  assert.equal(await p.inputValue('#username'),'');
  assert.equal(await p.evaluate(()=>localStorage.rptAuthUsersV1),before);
  assert((await p.evaluate(()=>localStorage.minutaCoworkingRows)).includes('CLIENTE LOCAL'));
  console.log('OK PWA 1.0.1 → 1.0.3, datos locales conservados y formulario central');
  await c.setOffline(true);
  await p.fill('#username','Admin');await p.fill('#password',pw);await p.click('#loginButton');
  await p.waitForFunction(()=>document.querySelector('#loginNotice').innerText.includes('Servicio de acceso'));
  assert(!await p.isVisible('#modules'));assert.equal(await p.inputValue('#password'),'');
  console.log('OK Sin servidor no se aceptan credenciales locales ni se conceden permisos');
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
