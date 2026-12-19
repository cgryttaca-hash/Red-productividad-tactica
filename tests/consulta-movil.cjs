const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{randomUUID}=require('node:crypto');
const express=require('express'),{chromium,devices}=require('playwright');
const {initializeApp,deleteApp}=require('firebase-admin/app'),{getAuth}=require('firebase-admin/auth'),{getFirestore}=require('firebase-admin/firestore');
const {handler}=require('../backend-consulta/functions/consulta.js');
if(process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9569'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:9580')throw Error('Usa los emuladores de prueba.');
const projectId='demo-rpt-consulta',sdk=process.env.RPT_SDK,app=initializeApp({projectId}),auth=getAuth(app),db=getFirestore(app);
const origin='http://127.0.0.1:9583',web=express(),results=[];
web.use((req,res,next)=>{res.set('Access-Control-Allow-Origin','*');res.set('Access-Control-Allow-Headers','Authorization, Content-Type');if(req.method==='OPTIONS')return res.sendStatus(204);next();});
web.all('/consultaMovil',handler({auth,db}));web.use('/sdk',express.static(sdk));web.use(express.static(process.env.RPT_TEST_DIST||path.resolve(__dirname,'../dist')));
const timings={lectura:[],sincronizacion:[]};
const qaPassword=randomUUID(),email='telefono@example.test';
const foodGroups=[{schedule:'7:00 AM - ESTACIÓN DE CAFÉ\n9:30 AM - REFRIGERIO AM\n12:30 AM - ALMUERZO\n12:30 AM - ALMUERZO',
description:'ESTACIÓN DE CAFÉ SENCILLA\nPASTEL DE POLLO Y JUGO\n18 MEDALLONES DE RES\n2 POLLO CARBONARA'}];
const first={id:'duplicado',empresa:'Empresa Aurora',fechaISO:'2026-12-10',horarioEvento:'07:00 AM',escenario:'Tercer piso 307',foodGroups,filaOrigen:2,estado:'Confirmado',observacionAlimentacion:'Entrada norte'};
const second={id:'duplicado',empresa:'Empresa Río',fechaISO:'2026-12-10',horarioEvento:'09:00 AM',escenario:'Segundo piso',foodGroups:[],filaOrigen:3,estado:'Confirmado'};
let n=0;
async function publish(rows){
  const hash='publicación-'+(++n),batch=db.batch();
  batch.set(db.doc('eventos_meta/publicacion'),{count:rows.length,dataHash:hash,chunkCount:rows.length?1:0,chunkHashes:rows.length?[hash]:[],clientPublishedAt:new Date().toISOString()});
  if(rows.length)batch.set(db.doc('eventos_meta/agenda_chunk_0000'),{dataHash:hash,chunkHash:hash,events:rows});await batch.commit();
}
const check=async(name,fn)=>{await fn();results.push(name);console.log('OK',name);};
(async()=>{
  const server=await new Promise(resolve=>{const s=web.listen(9583,'127.0.0.1',()=>resolve(s));});
  let browser;
  try{
    const user=await auth.createUser({email,password:qaPassword}),profile=db.doc('rpt_users/'+user.uid);
    await profile.set({role:'operator',active:true});await publish([second,first,first]);
    const c=await chromium.launchPersistentContext('',{channel:'chrome',...devices['Pixel 7'],timezoneId:'Asia/Tokyo'});
    browser=c;
    const errors=[];c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    await c.addInitScript(()=>{Object.defineProperty(navigator,'share',{value:async({text})=>{window.qaShared=text;},configurable:true});});
    await c.route('**/*',async route=>{
      const u=new URL(route.request().url());if(u.hostname==='127.0.0.1'||u.hostname==='localhost')return route.continue();
      if(u.hostname.endsWith('cloudfunctions.net') && u.pathname==='/consultaMovil'){
        const t=performance.now();const response=await route.fetch({url:origin+'/consultaMovil'+u.search});if(u.searchParams.get('view')!=='session'&&response.status()===200)timings.lectura.push(performance.now()-t);return route.fulfill({response});
      }
      if(u.hostname==='www.gstatic.com'){
        const file=u.pathname.split('/').pop(),url=JSON.stringify(origin+'/sdk/'+file);
        let body='export * from '+url+';';
        if(file==='firebase-app.js')body+='import {initializeApp as init} from '+url+';export function initializeApp(config,name){return init({...config,projectId:"demo-rpt-consulta",apiKey:"demo"},name);}';
        if(file==='firebase-auth.js')body+='import {initializeAuth as init,getAuth as get,connectAuthEmulator} from '+url+';const seen=new WeakSet();function local(auth){if(!seen.has(auth)){connectAuthEmulator(auth,"http://127.0.0.1:9569",{disableWarnings:true});seen.add(auth);}return auth;}export function initializeAuth(app,opt){return local(init(app,opt));} export function getAuth(app){return local(get(app));}';
        if(file==='firebase-firestore.js')body+='import {getFirestore as get,connectFirestoreEmulator} from '+url+';const seen=new WeakSet();export function getFirestore(app){const db=get(app);if(!seen.has(db)){connectFirestoreEmulator(db,"127.0.0.1",9580);seen.add(db);}return db;}';
        return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
      }
      return route.abort();
    });
    const page=await c.newPage();page.setDefaultTimeout(14000);
    await page.goto(origin+'/consulta/index.html');
    await check('Ingreso obligatorio y manifiesto instalable con icono, alcance y trabajador activo',async()=>{
      await page.locator('#email').waitFor();assert.equal(await page.locator('#records button').count(),0);
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:45000}).catch(async error=>{console.error('Instalación',await page.evaluate(()=>window.RPTUpdates?.state?.message));throw error;});
      const cdp=await c.newCDPSession(page),manifest=await cdp.send('Page.getAppManifest');
      assert.deepEqual(manifest.errors,[]);const m=JSON.parse(manifest.data);assert.equal(m.start_url,'./index.html');assert.equal(m.scope,'./');assert.equal(m.display,'standalone');
      const install=await cdp.send('Page.getInstallabilityErrors');assert.deepEqual(install.installabilityErrors,[]);
    });
    await check('Inicio de sesión real en emulador, búsqueda, consulta de Minuta y aviso de Coworking',async()=>{
      await page.locator('#email').fill(email);await page.locator('#password').fill(qaPassword);await page.locator('#login button').click();
      await page.waitForSelector('#records button');assert.equal(await page.locator('#records button').count(),2);
      await page.locator('#search').fill('rio');assert.equal(await page.locator('#records button').count(),1);
      await page.getByRole('button',{name:'Minuta',exact:true}).click();await page.locator('#scopeNote').waitFor();assert.match(await page.locator('#scopeNote').innerText(),/Coworking/);
      await page.locator('#date').fill('2026-12-10');await page.locator('#records button').first().click();
      assert.match(await page.locator('#fields').innerText(),/18 MEDALLONES/);
    });
    await check('Compartir el registro seleccionado y denegar exportación al retirar el permiso',async()=>{
      await page.getByText('Preparar para compartir').click();await page.getByText('Compartir en el teléfono').click();
      const text=await page.evaluate(()=>window.qaShared);assert.match(text,/Empresa Aurora/);assert.doesNotMatch(text,/Empresa Río/);
      await page.locator('#records button').first().click();await profile.set({role:'viewer',active:true});
      await page.getByText('Preparar para compartir').click();await page.locator('#retry').waitFor();assert.equal(await page.locator('#records button').count(),0);
      await page.locator('#retry').click();await page.locator('#records button').first().click();assert.equal(await page.locator('#shareOptions button').count(),0);await page.locator('#close').click();
      for(const width of [320,390,820,1366]){await page.setViewportSize({width,height:780});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}
      await page.locator('#exit').click();await page.locator('#email').waitFor();assert.equal(await page.locator('#records button').count(),0);
    });
    const mobile=await c.newPage();await mobile.goto(origin+'/agenda_movil.html');await mobile.locator('[data-view=all]').click();
    await check('Agenda Móvil en directo, orden por hora, identificadores repetidos y alimentación por línea',async()=>{
      await mobile.waitForFunction(()=>document.querySelectorAll('.event-summary-row').length===2);
      const rows=mobile.locator('.event-summary-row');assert.match(await rows.first().innerText(),/Aurora/);
      await rows.nth(1).click();assert.equal(await mobile.locator('#mobileDetailTitle').innerText(),'Empresa Río');assert.equal(await mobile.locator('.food-line').count(),0);await mobile.locator('#mobileCloseDetail').click();
      await rows.first().click();const food=await mobile.locator('.food-line').allTextContents();assert.equal(food.length,4);assert.match(food[1],/9:30 AM.*REFRIGERIO AM\s+PASTEL DE POLLO/s);assert.match(food[3],/2 POLLO/);
      assert.match(await mobile.locator('#mobileDetailBody').innerText(),/Entrada norte/);
      for(let i=0;i<5;i++){const value='Puerta sur '+i,t=performance.now();await publish([second,{...first,observacionAlimentacion:value}]);await mobile.getByText(value,{exact:true}).waitFor();timings.sincronizacion.push(performance.now()-t);}
      await publish([]);await mobile.waitForFunction(()=>document.querySelectorAll('.event-summary-row').length===0&&!document.querySelector('#mobileDetailModal.is-open'));
    });
    if(process.env.RPT_DEVICE_CHECK){
      await check('Solicitud al navegador de un aviso de alimentación, vigencia y deduplicación',async()=>{
        await c.grantPermissions(['notifications'],{origin});
        const sw=c.serviceWorkers().find(w=>w.url()===origin+'/sw.js');
        if(!sw)throw Error('No se encontró el trabajador bajo prueba.');
        await sw.evaluate(()=>{self.qaNotices=[];const original=ServiceWorkerRegistration.prototype.showNotification;ServiceWorkerRegistration.prototype.showNotification=async function(title,options){
          self.qaNotices.push(options.tag);try{return await original.call(this,title,options);}catch(e){self.qaNoticePlatformError=e.name;throw e;}
        };});
        const result=await mobile.evaluate(async()=>{
          const reg=await navigator.serviceWorker.ready,now=Date.now(),payload={kind:'food',alertId:'food_auditoria',alertAt:now-1000,expiresAt:now-1000+45000,foodAt:now-1000+900000,title:'Prueba de alimentación',body:'Aviso de la prueba local'};
          const send=()=>reg.active.postMessage({type:'SHOW_NOTIFICATION',payload});
          send();for(let i=0;i<80&&!(await reg.getNotifications()).length;i++)await new Promise(r=>setTimeout(r,100));
          reg.active.postMessage({type:'SHOW_NOTIFICATION',payload:{...payload,kind:'technical',alertId:'food_tecnico'}});
          reg.active.postMessage({type:'SHOW_NOTIFICATION',payload:{...payload,foodAt:now+1000,alertId:'food_anticipacion_invalida'}});
          send();await new Promise(r=>setTimeout(r,250));const shown=await reg.getNotifications();for(const n of shown)n.close();
          reg.active.postMessage({type:'SHOW_NOTIFICATION',payload:{...payload,alertId:'food_vencido',alertAt:now-100000,expiresAt:now-55000,foodAt:now+800000}});
          await new Promise(r=>setTimeout(r,250));return [shown.length,(await reg.getNotifications()).length];
        });const observed=await sw.evaluate(()=>({calls:self.qaNotices,error:self.qaNoticePlatformError||null}));
        assert.deepEqual(observed.calls,['food_auditoria']);assert.equal(result[1],0);
        fs.writeFileSync(path.join(__dirname,'artifacts','notification-platform.json'),JSON.stringify({observed,listed:result[0]},null,2));
      });
      await check('Instalar la PWA en Chrome y abrir la aplicación instalada',async()=>{
        const cdp=await c.newCDPSession(page),manifestId=origin+'/consulta/index.html';
        const identity=await cdp.send('Page.getAppId');assert.equal(identity.appId,manifestId);await cdp.send('PWA.install',{manifestId,installUrlOrBundleUrl:manifestId});
        try{
          await cdp.send('PWA.changeAppUserSettings',{manifestId,displayMode:'standalone'});const initial=await cdp.send('Target.getTargetInfo');
          const launched=await cdp.send('PWA.launch',{manifestId});
          assert.ok(launched.targetId);
          const appWindow=await cdp.send('Browser.getWindowForTarget',{targetId:launched.targetId});
          assert.notEqual(launched.targetId,initial.targetInfo.targetId);
          let info;
          for(let i=0;i<80;i++){info=(await cdp.send('Target.getTargetInfo',{targetId:launched.targetId})).targetInfo;
            if(info.url===manifestId&&info.title.includes('Consulta'))break;await new Promise(r=>setTimeout(r,100));}
          assert.equal(info.url,manifestId);assert.match(info.title,/Consulta/);
          fs.writeFileSync(path.join(__dirname,'artifacts','pwa-instalada.json'),JSON.stringify({manifestId,lanzamientoDesdeAplicacion:true,titulo:info.title},null,2));
        }finally{await cdp.send('PWA.uninstall',{manifestId});}
      });
    }
    if(process.env.RPT_DEVICE_CHECK==='1'){
      await check('Instalación y apertura independiente de Agenda Móvil',async()=>{
        const agenda=await c.newPage();
        const manifestId=origin+'/agenda_movil.html';
        await agenda.goto(manifestId);
        await agenda.waitForSelector('.agenda-tabs');
        const cdp=await c.newCDPSession(agenda);
        assert.equal((await cdp.send('Page.getAppId')).appId,manifestId);
        await cdp.send('PWA.install',{manifestId,installUrlOrBundleUrl:manifestId});
        try{
          await cdp.send('PWA.changeAppUserSettings',{manifestId,displayMode:'standalone'});
          const {targetId}=await cdp.send('PWA.launch',{manifestId});
          assert.ok(targetId);
          const opened=await c.waitForEvent('page',{timeout:2000}).catch(()=>null);
          const info=(await cdp.send('Target.getTargetInfo',{targetId})).targetInfo;
          assert.equal(info.url,manifestId);
          if(opened)await opened.waitForSelector('.agenda-tabs');
        }finally{await cdp.send('PWA.uninstall',{manifestId});}
      });
    }
    assert.deepEqual(errors,[]);await c.close();
  }finally{await browser?.close();server.close();await db.terminate();await deleteApp(app);
    const dir=path.join(__dirname,'artifacts');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(process.env.RPT_TIME_FILE||path.join(dir,'latencia-firebase.json'),JSON.stringify(timings,null,2));fs.writeFileSync(process.env.RPT_CASE_FILE||path.join(dir,'consulta-movil.json'),JSON.stringify(results,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1;});
