const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto');
const express=require('express'),{chromium}=require('playwright');
const {initializeApp,deleteApp}=require('firebase-admin/app'),{getAuth}=require('firebase-admin/auth'),{getFirestore}=require('firebase-admin/firestore');
if(process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9569'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:9580')throw Error('Solo emuladores locales');
const projectId='demo-rpt-101',app=initializeApp({projectId}),auth=getAuth(app),db=getFirestore(app),ref=db.doc('eventos_meta/mantenimiento');
const origin='http://127.0.0.1:9583',web=express(),out=path.join(__dirname,'artifacts'),sdk=process.env.RPT_SDK,dist=path.resolve(__dirname,'../dist');
const email='admin@example.test',password=randomUUID(),owner='demo-rpt-owner',errors=[];
web.use('/sdk',express.static(sdk));
web.get('/js/firebase-config.js',(_,res)=>res.type('text/javascript').send(fs.readFileSync(path.join(dist,'js/firebase-config.js'),'utf8').replace(/FIREBASE_OWNER_UID\s*=\s*"[^"]+"/,'FIREBASE_OWNER_UID = "demo-rpt-owner"')));
let offset=0;
web.use(express.json({limit:'2mb'}));
web.post('/rptPortal',require('../functions/api.js').handler({auth,db,owner,local:true,clock:()=>Date.now()+offset}));
web.get('/js/cloud.js',(_,res)=>res.type('text/javascript').send(fs.readFileSync(path.join(dist,'js/cloud.js'),'utf8').replace(/const endpoint=.*?;/,"const endpoint='/rptPortal';")));
web.get(/^\/[a-z0-9_]+\.html$/, (req,res)=>res.type('text/html').send(fs.readFileSync(path.join(dist,path.basename(req.path)),'utf8').replace("connect-src 'self'","connect-src 'self' http://127.0.0.1:9569 http://127.0.0.1:9580")));
web.use(express.static(dist));
async function context(browser){
 const c=await browser.newContext({serviceWorkers:'block',viewport:{width:1366,height:880},timezoneId:'America/Bogota'});
 await c.route('**/*',async route=>{
      const u=new URL(route.request().url());if(u.hostname==='127.0.0.1'||u.hostname==='localhost')return route.continue();
      if(u.hostname==='www.gstatic.com'){
        const file=u.pathname.split('/').pop(),url=JSON.stringify(origin+'/sdk/'+file);
        let body='export * from '+url+';';
        if(file==='firebase-app.js')body+='import {initializeApp as init} from '+url+';export function initializeApp(config,name){return init({...config,projectId:"demo-rpt-101",apiKey:"demo"},name);}';
        if(file==='firebase-auth.js')body+='import {initializeAuth as init,getAuth as get,connectAuthEmulator} from '+url+';const seen=new WeakSet();function local(auth){if(!seen.has(auth)){connectAuthEmulator(auth,"http://127.0.0.1:9569",{disableWarnings:true});seen.add(auth);}return auth;}export function initializeAuth(app,opt){return local(init(app,opt));} export function getAuth(app){return local(get(app));}';
        if(file==='firebase-firestore.js')body+='import {getFirestore as get,connectFirestoreEmulator} from '+url+';const seen=new WeakSet();export function getFirestore(app){const db=get(app);if(!seen.has(db)){connectFirestoreEmulator(db,"127.0.0.1",9580);seen.add(db);}return db;}';
        return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body});
      }
      return route.abort();
    });

 c.on('page',p=>{p.setDefaultTimeout(20000);p.on('pageerror',err=>errors.push(err.message));});
 return c;
}
const user='operacion@example.test',pw=randomUUID(),visitor='sinperfil@example.test',screens=[];
const shot=async(p,n)=>p.screenshot({path:path.join(out,n+'.png'),fullPage:true});
const log=step=>console.log('OK',step);
const open=async(p,view)=>{await p.goto(origin+'/'+view+'.html');await p.waitForFunction(()=>window.RPT?.state?.ok&&!document.documentElement.hasAttribute('data-shield'));};
const api=(p,action,body={})=>p.evaluate(async({action,body})=>{try{return await window.RPT.call(action,body)}catch(e){return {status:e.status,error:e.message}}},{action,body});
async function login(browser,id,secret,wait=true){
 const ctx=await context(browser),p=await ctx.newPage();screens.push(p);p.setDefaultTimeout(9000);
 p.on('dialog',d=>d.accept());p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))console.log('console',m.text().slice(0,180))});
 p.on('pageerror',e=>console.log('pageerror',e.stack.slice(0,420)));
 await p.goto(origin+'/login.html');if(id===email)await shot(p,'ingreso');
 await p.fill('#username',id);await p.fill('#password',secret);await p.click('#loginButton');
 if(wait)await p.waitForSelector('#modules button');return p;
}
async function enter(p,key){
 await p.keyboard.press('Control+'+key);await p.fill('dialog[open] input[type=password]',password);await p.press('dialog[open] input[type=password]','Enter');
}
async function run(browser,other){
 await auth.createUser({uid:owner,email,password});
 const {uid}=await auth.createUser({email:user,password:pw});await auth.createUser({email:visitor,password:pw});
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'}).format(Date.now());
 const row={id:'demo-event',fechaISO:day,empresa:'Empresa Andina',horarioEvento:'07:00 AM - 04:00 PM',escenario:'SEGUNDO PISO SALON 1',cantidadPersonas:55,horarioAyB:'7:00 AM ESTACION DE CAFÉ\n12:30 PM ALMUERZO CATERING',descripcionAlimentacion:'CAFÉ SENCILLO\nPOLLO Y JUGO',hojaOrigen:'SEGUNDO PISO',estado:'CONFIRMADO'};
 await db.doc('eventos_meta/agenda_chunk_0000').set({events:[row],dataHash:'uno'});
 await db.doc('eventos_meta/publicacion').set({dataHash:'uno',chunkCount:1,count:1});
 const old=await auth.getUserByEmail(visitor);
 await db.doc('rpt_users/'+old.uid).set({active:true,role:'admin',permissions:['eventos']});
 const denied=await login(browser,visitor,pw,false);await denied.waitForFunction(()=>document.querySelector('#loginNotice').innerText.includes('habilitada'));await denied.close();log('cuenta antigua sin aprobación denegada');
 const p=await login(browser,email,password);
 assert.equal(await p.locator('#modules button').count(),8);assert.equal(await p.locator('#modules .r-symbol svg').count(),8);
 await p.waitForFunction(()=>Array.from(document.images).every(img=>!img.src||img.naturalWidth>0));await shot(p,'inicio');log('inicio del propietario');
 assert.equal((await api(p,'panel')).status,403);
 await enter(p,'m');await p.waitForURL('**/administracion.html');await p.waitForFunction(()=>window.RPT?.state?.me?.admin);
 await p.goto(origin+'/administracion.html#system');await p.waitForSelector('#technicalWorkspace');await p.waitForFunction(()=>typeof window.XLSX==='object');log('Archivo Maestro y biblioteca Excel');
 await open(p,'configuracion');await p.waitForSelector('#maintenanceForm');
 await open(p,'administracion');log('configuración y directorio técnico');
 await open(p,'control');await p.waitForSelector('#adminTabs a');await shot(p,'control');log('Ctrl M y control');
 await p.click('[data-act=template]');assert.equal(await p.inputValue('[name=start]'),'2026-12-30T00:00');assert.equal(await p.inputValue('[name=end]'),'2027-01-01T00:00');assert(!(await p.isChecked('[name=auto]')));
 await p.click('[data-act=preview]');await p.waitForSelector('#previewDialog .r-timer');await p.waitForTimeout(1000);await p.screenshot({path:path.join(out,'anual.png')});await p.click('#previewClose');
 const months=await p.evaluate(async()=>{
   const {current,decorate}=await import('./js/scene.js');
   const host=document.createElement('div');
   const months=Array.from({length:12},(_,i)=>{const t=current({},Date.UTC(2026,i,16));decorate(host,t);return [t.theme,host.querySelectorAll('svg').length]});
   return [months,current({},Date.UTC(2026,3,5,12)).theme,current({options:{manual:'halloween'}},Date.UTC(2026,11,5)).theme,current({options:{enabled:false}}).theme];
 });
 assert.equal(new Set(months[0].map(x=>x[0])).size,12);assert(months[0].every(x=>x[1]));assert.deepEqual(months.slice(1),['pascua','halloween','normal']);
 log('doce meses, Pascua, manual, sin temporada y plantilla anual sin publicar');
 for(const area of ['roles','profiles','sites','birthdays','messages','seasons','users','states','history','audit','bloqueo']){
  await p.click('#adminTabs [href="#'+area+'"]');await p.waitForSelector('#adminTabs [href="#'+area+'"][aria-current]');
  if(area==='birthdays'){
   await p.fill('#record [name=name]','Equipo de prueba');await p.fill('#record [name=day]','2000-02-29');await p.click('#record button[type=submit]');await p.getByText('Equipo de prueba').waitFor();await p.click('[data-act="remove:0"]');await p.getByText('Equipo de prueba').waitFor({state:'hidden'});
  }
 }
 log('once apartados y alta y eliminación de cumpleaños en interfaz');
 const write=async(action,body)=>{const {cfg}=await api(p,'panel');assert(cfg,action);const v=await api(p,action,{...body,rev:cfg.rev||''});assert(v.rev,JSON.stringify(v));return v.rev};
 const permissions=require('../functions/permissions.json').filter(x=>!x.admin&&x.id!=='control').map(x=>x.id);
 await write('record',{type:'roles',data:{name:'Operación',id:'operacion',permissions}});
 await write('user',{email:user,role:'operacion',active:true,name:'Centro de Eventos'});
 const q=await login(other,user,pw);
 assert.equal((await api(q,'endAll')).status,403);

 assert.equal(await q.locator('#modules button').count(),5);
 await q.keyboard.press('Control+m');assert.equal(await q.locator('dialog[open]').count(),0);
 for(const a of ['grant','user','lock','panel','record','states','ai'])assert.equal((await api(q,a)).status,403,a);
 await q.goto(origin+'/control.html');await q.waitForSelector('#modules button');
 assert(await q.evaluate(async()=>{const {fireMod,db}=await (await import('./js/cloud.js')).firebase();try{await fireMod.getDoc(fireMod.doc(db,'rpt_control','system'));return false}catch(e){return e.code==='permission-denied'}}));
 log('alta, rol, atajos, enlace directo, API y reglas');
 const record=(type,data)=>write('record',{type,data});
 await record('birthdays',{day:day.slice(5),name:'María García',id:'persona'});
 await record('messages',{name:'Mensaje de prueba',message:'Comunicado interno',active:true,signature:'Operaciones',draft:true,id:'mensaje'});
 await q.evaluate(()=>RPT.sync(true));assert(!(await q.locator('body').innerText()).includes('Comunicado interno'));
 await record('messages',{name:'Mensaje de prueba',message:'Comunicado interno',active:true,signature:'Operaciones',id:'mensaje'});
 await q.getByText(/Cumpleaños de hoy/).first().waitFor();await q.click('#banners button');await q.getByText('Comunicado interno').first().waitFor();log('borrador y publicación sincronizada');
 await q.setViewportSize({width:390,height:844});await shot(q,'movil');
 await open(q,'cumpleanos');await q.getByText(/María García/).first().waitFor();log('cumpleaños');
 await q.setViewportSize({width:1280,height:820});await open(q,'calendario');await q.getByText(/Empresa Andina/i).first().waitFor();await shot(q,'calendario');
 for(const mode of ['day','week','month']){await q.selectOption('#view',mode);await q.getByText(/Empresa Andina/i).first().waitFor()}
 log('calendario mes semana día');
 for(const view of ['eventos','minuta','agenda_movil','agendas']){
  await open(q,view);if(view==='minuta')await q.click('#btnPrevDate');await q.waitForTimeout(600);await shot(q,view);
  console.log(view, (await q.locator('body').innerText()).replace(/\s+/g,' ').slice(0,310));
  assert.equal(await q.evaluate(()=>RPT.rows.length),1);assert.match(await q.locator('body').innerText(),/Empresa Andina/i,view)
 }
 await open(q,'index');await write('options',{data:{enabled:true,manual:'halloween',reduce:true}});
 await q.waitForFunction(()=>document.querySelector('#hero')?.dataset.art==='halloween');assert(await q.locator('#hero').evaluate(el=>el.classList.contains('still')));
 await write('options',{data:{enabled:true}});await q.waitForFunction(()=>!document.querySelector('#hero')?.classList.contains('still'));
 await q.setViewportSize({width:768,height:1024});await shot(q,'tableta');assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await q.setViewportSize({width:360,height:780});assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await q.setViewportSize({width:1280,height:820});
 await open(q,'minuta');
 const cowork=[['01/01/2027','Operaciones','09:00','10:00','101','5','Pago']];
 const first=await api(q,'cowork',{rows:cowork,rev:''});assert(first.rev,JSON.stringify(first));assert.equal((await api(q,'cowork',{rows:cowork,rev:''})).status,409);
 await q.evaluate(()=>RPT.sync(true));await q.getByText('Operaciones',{exact:true}).first().waitFor();log('Coworking sincronizado y conflicto rechazado');
 await open(q,'agendas');
 const note={identity:'id:demo-event',expected:'',item:{text:'',contacts:{name:'Andrea',email:'equipo@example.test',phone:''}}};
 const result=await api(q,'note',note);assert(result.item?.version,JSON.stringify(result));assert.equal((await api(q,'note',note)).status,409);
 await q.evaluate(()=>RPT.sync(true));assert.equal(await q.evaluate(()=>RPT.state.notes.items['id:demo-event'].contacts.name),'Andrea');
 assert.equal((await api(q,'note',{...note,expected:result.item.version,item:{...note.item,text:'privado'}})).status,403);
 log('plantillas sincronizadas, permisos y versiones');
 await open(q,'index');await q.context().setOffline(true);await q.locator('#portalGate ').getByText('Sin conexión').waitFor();await q.context().setOffline(false);await q.waitForSelector('#modules button');log('reconexión normal');
 await write('maintenance',{name:'agendas',item:{active:true,startsAt:new Date(Date.now()-1000).toISOString(),requiresConfirmation:true}});
 await q.waitForFunction(()=>RPT.state?.states.agendas==='maintenance');
 await write('maintenance',{name:'agendas',item:{active:false}});await q.waitForFunction(()=>RPT.state?.states.agendas==='open');
 await record('sites',{id:'otralocalidad',name:'Otro escenario',match:'SALA 302'});
 await write('user',{email:user,role:'operacion',site:'otralocalidad',active:true,name:'Centro de Eventos'});
 await open(q,'eventos');assert.equal(await q.evaluate(()=>RPT.rows.length),0);
 await write('user',{email:user,role:'operacion',active:true,name:'Centro de Eventos'});
 await open(q,'index');log('mantenimiento y restricción por sede');
 await write('states',{states:{'minuta.edit':'blocked'}});await open(q,'minuta');assert(!await q.locator('#addCoworkRow').isVisible());assert.equal((await api(q,'cowork',{rows:[]})).status,403);log('botón restringido y escritura denegada');
 await write('states',{states:{eventos:'maintenance',minuta:'blocked'}});await q.goto(origin+'/minuta.html');await q.waitForSelector('#gateRetry');assert.equal((await api(q,'cowork',{rows:[]})).status,403);
 await q.goto(origin+'/eventos.html');await q.getByText('Mantenimiento programado').waitFor();await write('states',{states:{}});await open(q,'index');log('estados, rutas y restauración');
 const pic=await p.evaluate(()=>document.createElement('canvas').toDataURL());
 const lock={title:'Renovación anual',message:'Gracias por acompañarnos',animation:'fireworks',manual:true,renewal:true,counter:true,target:Date.now()+120000,image:pic};
 await write('lock',{data:lock});await Promise.all([p,q].map(x=>x.waitForSelector('.r-timer')));
 const count=await q.locator('.r-timer').innerText();await q.waitForTimeout(1200);assert.notEqual(count,await q.locator('.r-timer').innerText());await shot(q,'renovacion');
 for(const tab of [p,q])assert.equal(await tab.locator('.r-custom').getAttribute('src'),pic);
 await q.reload();await q.waitForSelector('.r-timer');await q.keyboard.press('Control+q');assert.equal(await q.locator('dialog[open]').count(),0);
 await q.context().setOffline(true);await q.context().setOffline(false);await q.evaluate(()=>RPT.sync(true));await q.waitForSelector('.r-timer');log('bloqueo global, imagen, reloj, recarga y reconexión');
 await enter(p,'q');await p.waitForSelector('#adminTabs a');assert((await api(p,'boot')).me.exception);assert((await api(q,'boot')).locked);
 await write('lock',{data:{...lock,title:'Renovación actualizada',target:Date.now()+3600000}});await q.getByText('Renovación actualizada').waitFor();assert((await api(p,'boot')).me.exception);
 log('edición de fecha y mensaje durante bloqueo sin perder acceso local');
 await write('lock',{off:true});await q.waitForSelector('#modules button');log('excepción local Ctrl Q y apertura manual');
 const now=Date.now();await write('lock',{data:{...lock,manual:false,auto:true,start:now+60000,reopen:true,end:now+120000,target:now+120000}});
 offset=70000;await q.evaluate(()=>RPT.sync(true));await q.waitForSelector('.r-timer');offset=121000;await q.evaluate(()=>RPT.sync(true));await q.waitForSelector('#modules button');offset=0;
 log('inicio y fin automáticos con reloj de prueba');
 const q2=await login(browser,user,pw);const fresh=randomUUID();await q.evaluate(async pw=>{await (await import('./js/cloud.js')).reauth(pw)},pw);
 assert((await api(q,'changePassword',{password:fresh,current:pw})).ok);await Promise.all([q,q2].map(x=>x.evaluate(()=>{RPT.sync(true)})));for(const x of [q,q2])await x.waitForSelector('#username');
 log('cambio de contraseña invalida dos sesiones');
 await p.goto(origin+'/administracion.html#system');await p.waitForFunction(()=>!!window.ExcelFileSync&&!!window.FirebaseEventPublisher);
 const excel=await p.evaluate(async({day,row})=>{
   const book=XLSX.utils.book_new(),head=['FECHA','NOMBRE DE LA EMPRESA','HORARIO DEL EVENTO','ESCENARIO ASIGNADO','HORARIO AYB','DESCRIPCION ALIMENTACION','CANTIDAD DE PERSONAS'];
   XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([head,[day,'Encuentro Azul',row.horarioEvento,row.escenario,row.horarioAyB,row.descripcionAlimentacion,55]]),'DICIEMBRE');
   const binary=XLSX.write(book,{type:'array',bookType:'xlsx'});
   await ExcelFileSync.importFile(new File([binary],'Prueba.xlsx'));
   return JSON.parse(localStorage.eventData).length;
 },{day,row});
 assert.equal(excel,1);
 await p.waitForTimeout(1700);await p.evaluate(()=>window.FirebaseEventPublisher.publish());
 const resultExcel=(await db.doc('eventos_meta/agenda_chunk_0000').get()).data().events[0];assert.equal(resultExcel.empresa,'Encuentro Azul');assert.equal(resultExcel.horarioAyB,row.horarioAyB);assert.equal(resultExcel.descripcionAlimentacion,row.descripcionAlimentacion);
 const operated=await login(other,user,fresh);
 await open(operated,'calendario');await operated.getByText(/Encuentro Azul/i).first().waitFor();log('Excel XLSX → Firestore → calendario de otro navegador con dos líneas de comida');
 const throttled=await p.context().newCDPSession(p);await throttled.send('Emulation.setCPUThrottlingRate',{rate:4});
 const t=Date.now();await open(p,'index');await p.waitForSelector('#modules button');console.log('OK CPU reducida 4x, acceso en ms',Date.now()-t);
 await throttled.send('Emulation.setCPUThrottlingRate',{rate:1});
 await p.evaluate(()=>{RPT.leave()});await p.waitForSelector('#username');assert.deepEqual(errors,[]);log('cierre y cero excepciones JS');
 const boss=await login(browser,email,password);await enter(boss,'m');await boss.waitForURL('**/administracion.html');await boss.waitForFunction(()=>window.RPT?.state?.me?.admin);
 const global=await api(boss,'endAll',{rev:(await api(boss,'panel')).cfg.rev});assert(global.ok);
 for(const tab of [boss,operated])await tab.waitForSelector('#username',{timeout:19500});
 log('cierre global del portal para administrador y operador');
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});const server=web.listen(9583,'127.0.0.1');const browser=await chromium.launch({channel:'chrome',headless:true});
 const other=await chromium.launch({channel:'msedge',headless:true});console.log('Chrome',browser.version(),'Edge',other.version());try{if(process.env.RPT_CENTRAL_ONLY==='1')await require('./central.cjs')({browser,other,auth,db,email,owner,api,login,open,log,shot,errors,origin});else await run(browser,other)}catch(e){console.error(e);process.exitCode=1;for(const [i,p]of screens.entries())if(!p.isClosed()) {console.log(i,p.url(),(await p.locator('html').innerText({timeout:1500}).catch(()=>'' )).slice(-240));await shot(p,'fallo'+i).catch(()=>{})}}
 finally{await other.close();await browser.close();server.close();await deleteApp(app)}
})().catch(e=>{console.error(e);process.exitCode=1});
