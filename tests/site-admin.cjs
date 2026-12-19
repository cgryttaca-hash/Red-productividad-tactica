const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const express=require('express'),{chromium}=require('playwright');
const {initializeApp,deleteApp}=require('firebase-admin/app'),{getAuth}=require('firebase-admin/auth'),{getFirestore}=require('firebase-admin/firestore');
if(process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9569'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:9580')throw Error('Solo emuladores locales');
const projectId='demo-rpt-control',app=initializeApp({projectId}),auth=getAuth(app),db=getFirestore(app),ref=db.doc('eventos_meta/mantenimiento');
const origin='http://127.0.0.1:9583',web=express(),out=path.join(__dirname,'artifacts'),sdk=process.env.RPT_SDK,dist=path.resolve(__dirname,'../dist');
const email='admin@example.test',password=randomUUID(),owner='demo-rpt-owner',errors=[];
web.use('/sdk',express.static(sdk));
web.get('/js/firebase-config.js',(_,res)=>res.type('text/javascript').send(fs.readFileSync(path.join(dist,'js/firebase-config.js'),'utf8').replace(/FIREBASE_OWNER_UID\s*=\s*"[^"]+"/,'FIREBASE_OWNER_UID = "demo-rpt-owner"')));
web.use(express.static(dist));
async function context(browser){
 const c=await browser.newContext({serviceWorkers:'block',viewport:{width:1366,height:880},timezoneId:'America/Bogota'});
 await c.route('**/*',async route=>{
      const u=new URL(route.request().url());if(u.hostname==='127.0.0.1'||u.hostname==='localhost')return route.continue();
      if(u.hostname==='www.gstatic.com'){
        const file=u.pathname.split('/').pop(),url=JSON.stringify(origin+'/sdk/'+file);
        let body='export * from '+url+';';
        if(file==='firebase-app.js')body+='import {initializeApp as init} from '+url+';export function initializeApp(config,name){return init({...config,projectId:"demo-rpt-control",apiKey:"demo"},name);}';
        if(file==='firebase-auth.js')body+='import {initializeAuth as init,getAuth as get,connectAuthEmulator} from '+url+';const seen=new WeakSet();function local(auth){if(!seen.has(auth)){connectAuthEmulator(auth,"http://127.0.0.1:9569",{disableWarnings:true});seen.add(auth);}return auth;}export function initializeAuth(app,opt){return local(init(app,opt));} export function getAuth(app){return local(get(app));}';
        if(file==='firebase-firestore.js')body+='import {getFirestore as get,connectFirestoreEmulator} from '+url+';const seen=new WeakSet();export function getFirestore(app){const db=get(app);if(!seen.has(db)){connectFirestoreEmulator(db,"127.0.0.1",9580);seen.add(db);}return db;}';
        return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
      }
      return route.abort();
    });

 c.on('page',p=>{p.setDefaultTimeout(20000);p.on('pageerror',err=>errors.push(err.message));});
 return c;
}
async function desktop(browser){
 const ctx=await context(browser),p=await ctx.newPage();await p.goto(origin+'/login.html');
 await p.evaluate(async pw=>{const a=await import('./js/local-auth.js');await a.configureFirstAdmin('Admin',pw);await a.login('Admin',pw);localStorage.setItem('eventData','[]');},password);
 await p.goto(origin+'/index.html');await p.waitForSelector('.corp-home-title');return p;
}
async function publish(p){
 await p.locator('#sitePublish').click();
 await p.locator('#siteSummary:visible').waitFor();
 await p.locator('#sitePublish').click();
 await p.waitForFunction(()=>document.querySelector('#siteFeedback').textContent.includes('publicada'));
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const server=web.listen(9583,'127.0.0.1');const browser=await chromium.launch({channel:'chrome',headless:true});
 let p;
 try{
  await auth.createUser({uid:owner,email,password});await ref.set({pages:{usuarios:{active:false}},marker:'conservar'});
  p=await desktop(browser);await p.keyboard.press('Control+m');
  await p.locator('#adminAccessPassword').fill(password);await p.locator('#adminAccessSubmit').click();await p.waitForURL('**/administracion.html');
  await p.locator('a[href="configuracion.html"][data-admin-tool]').click();await p.waitForSelector('#siteAdmin');
  assert.equal(await p.isDisabled('#sitePublish'),true);
  await p.locator('#siteConnect').click();await p.locator('#ownerEmail').fill(email);await p.locator('#ownerPassword').fill(password);await p.locator('#ownerLoginButton').click();
  await p.waitForSelector('#siteMode:enabled');
  console.log('OK Ctrl + M y validación de la cuenta propietaria local de ensayo');
  const other=await desktop(browser),second=other.context();
  const denied=await other.evaluate(async()=>{const {getSDK}=await import('./js/maintenance-client.js'),s=await getSDK();try{await s.fireMod.setDoc(s.ref,{siteControl:{mode:'manual'}},{merge:true});return false;}catch(err){return err.code==='permission-denied';}});
  assert.ok(denied);
  const open=await second.newPage();await open.goto(origin+'/minuta.html');await open.waitForSelector('body');
  await open.evaluate(()=>{const t=document.createElement('textarea');t.id='pruebaBorrador';t.value='texto pendiente';document.body.append(t);});
  const phone=await (await context(browser)).newPage();await phone.setViewportSize({width:390,height:840});await phone.goto(origin+'/agenda_movil.html');await phone.waitForSelector('.agenda-tabs');
  console.log('OK cliente sin permiso de escritura, Inicio, Minuta y móvil conectados');
  await p.selectOption('#siteMode','manual');await p.selectOption('#siteTheme','halloween');
  for(const id of ['minuta','agenda_movil','agendas'])await p.uncheck('#allow-'+id);
  await p.locator('#siteAdmin').screenshot({path:path.join(out,'panel.png')});
  await publish(p);
  await other.waitForSelector('html.octubre .corp-home-title');
  await other.waitForFunction(()=>document.querySelector('.corp-home-accesses').dataset.visible==='1');
  assert.equal(await other.locator('.corp-home-access:visible').count(),1);
  await open.waitForSelector('#rptClosedModule:visible');await phone.waitForSelector('#rptClosedModule:visible');
  await open.keyboard.press('Escape');assert.ok(await open.isVisible('#rptClosedModule'));
  assert.equal(await open.inputValue('#pruebaBorrador'),'texto pendiente');
  const direct=await second.newPage();
  for(const key of ['agendas','minuta','minuta_compartir']){
   await direct.goto(origin+'/'+key+'.html');await direct.waitForSelector('#rptClosedModule:visible');
  }
  const fresh=await desktop(browser);await fresh.goto(origin+'/minuta.html');await fresh.waitForSelector('#rptClosedModule:visible');
  console.log('OK bloqueo en vivo, enlaces directos y conservación del borrador');
  const stored=(await ref.get()).data();assert.equal(stored.marker,'conservar');assert.equal(stored.pages.usuarios.active,false);
  assert.ok(stored.siteControl.sentAt);assert.equal(stored.siteControl.enabled.minuta,false);
  await p.setViewportSize({width:390,height:880});await p.locator('#siteCalendar').evaluate(d=>d.open=true);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.setViewportSize({width:1366,height:880});await p.uncheck('#allow-eventos');await publish(p);
  await other.waitForSelector('#rptNoWindows:visible');assert.equal(await other.locator('.corp-home-access:visible').count(),0);
  await other.keyboard.press('Control+m');await other.waitForSelector('#adminAccessDialog[open]');await other.locator('#adminAccessClose').click();
  console.log('OK sin ventanas conserva Ctrl + M, campos del documento intactos');
  await phone.reload();await phone.waitForSelector('#rptClosedModule:visible');await phone.context().setOffline(true);
  for(const id of ['eventos','minuta','agenda_movil','agendas'])await p.check('#allow-'+id);
  await p.selectOption('#siteMode','auto');await p.selectOption('#month11','halloween');await publish(p);
  await other.waitForFunction(()=>document.querySelector('.corp-home-accesses').dataset.visible==='3');
  await open.waitForSelector('#rptClosedModule',{state:'detached'});assert.equal(await open.inputValue('#pruebaBorrador'),'texto pendiente');
  await phone.context().setOffline(false);await phone.waitForSelector('#rptClosedModule',{state:'detached'});
  await other.screenshot({path:path.join(out,'octubre.png')});
  console.log('OK reactivación sin recargar y recepción al reconectar');
  await p.selectOption('#siteMode','period');await p.fill('#siteStart','2026-12-21');await p.fill('#siteEnd','2026-12-19');await p.locator('#sitePublish').click();
  assert.match(await p.innerText('#siteFeedback'),/Revisa las fechas/);
  await p.fill('#siteStart','2026-12-19');await p.selectOption('#siteTheme','navidad');await publish(p);
  await other.waitForSelector('html.diciembre');
  await p.selectOption('#siteMode','manual');await ref.update({'siteControl.revision':randomUUID(),'siteControl.theme':'normal','siteControl.mode':'manual'});
  await p.waitForFunction(()=>document.querySelector('#siteFeedback').textContent.includes('Otro equipo'));assert.ok(await p.isDisabled('#sitePublish'));
  await p.locator('#siteReset').click();await other.waitForFunction(()=>!document.documentElement.matches('.diciembre,.octubre'));
  await p.selectOption('#siteMode','auto');await p.selectOption('#month11','navidad');await publish(p);
  await other.waitForSelector('html.diciembre');
  console.log('OK intervalo inclusivo, validación de fechas, tema manual e impedimento de sobrescritura');
  assert.deepEqual(errors,[]);
 }catch(e){
  if(p){console.error(await p.evaluate(()=>[location.pathname,...['siteFeedback','siteAccount','siteSync','ownerLoginMessage'].map(id=>document.getElementById(id)?.textContent)]).catch(()=>[]));await p.screenshot({path:path.join(out,'error-control.png')}).catch(()=>{});}
  throw e;
 }finally{await browser.close();server.close();await deleteApp(app)}
})().catch(e=>{console.error(e);process.exitCode=1;});
