const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{randomUUID}=require('node:crypto');
const dir=path.resolve(__dirname,'../dist'),url='http://127.0.0.1:9597/',checks=[];
const types={'.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.html':'text/html','.htm':'text/html','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.resolve(dir,'.'+new URL(req.url,url).pathname);if(!p.startsWith(dir+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'}).end(fs.readFileSync(p));});
async function check(name,fn){await fn();checks.push(name);console.log('OK',name);}
(async()=>{await new Promise(r=>server.listen(9597,'127.0.0.1',r));const b=await chromium.launch({channel:'chrome'});try{
 const c=await b.newContext(),p=await c.newPage(),secret=randomUUID();p.setDefaultTimeout(9000);
 await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());await p.goto(url+'login.html');
 await check('Aviso informativo accesible, cierre y persistencia entre páginas',async()=>{
  await p.locator('#storageNotice').waitFor();await p.getByRole('button',{name:'Cerrar aviso'}).click();await p.reload();assert.equal(await p.locator('#storageNotice').count(),0);
 });
 await check('Primera cuenta local, confirmación de contraseña y restricción tras configurarla',async()=>{
  await p.locator('#username').fill('Operaciones');await p.locator('#password').fill(secret);await p.locator('#confirmFirstPassword').fill(secret+'x');await p.locator('#loginButton').click();
  await p.getByText('Las contraseñas no coinciden.').waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem('rptAuthUsersV1')),null);
  await p.locator('#confirmFirstPassword').fill(secret);await p.locator('#loginButton').click();await p.waitForURL('**/index.html');
  assert.equal(await p.evaluate(async s=>{const a=await import('./js/local-auth.js');try{await a.configureFirstAdmin('Otro',s);return false;}catch{return JSON.parse(localStorage.getItem('rptAuthUsersV1')).length===1;}},secret),true);
 });
 await check('Depuración limitada a versiones caducadas y vínculos cerrados, con conservación del sitio vecino y del trabajo local',async()=>{
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller&&!!window.RPTUpdates);
  await p.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready,s=await RPTUpdates.status(),scope=reg.scope,prefix=s.active.cache.slice(0,-(s.active.version.length+13));
   const own=prefix+'6.1.0-0123456789ab',cache=await caches.open(own);
   await cache.put(scope+'__rpt_complete__',new Response(JSON.stringify({version:'6.1.0',cache:own,verified:true})));
   await (await caches.open('qa-vecino')).put(scope+'vecino',new Response('vecino'));
   await (await caches.open('rpt-release-meta')).put(scope+'__rpt_client__/qa-cerrada',new Response(own));
   localStorage.setItem('qa:pendiente','sin sincronizar');document.cookie='qaSesion=vigente; SameSite=Strict';
   window.qaOldCache=own;reg.active.postMessage({type:'RPT_RELEASE_CONFIRM',version:s.active.version});
  });
  await p.waitForFunction(async()=>!(await caches.has(window.qaOldCache))&&!(await (await caches.open('rpt-release-meta')).match(location.origin+'/__rpt_client__/qa-cerrada')));
  const good=await p.evaluate(async()=>[await caches.has('qa-vecino'),(await RPTUpdates.status()).active.verified,localStorage.getItem('qa:pendiente'),document.cookie.includes('qaSesion=vigente'),!!window.RPTNavigation.session()]);
  assert.deepEqual(good,[true,true,'sin sincronizar',true,true]);
 });
 await check('Recuperación desde una dirección antigua y reapertura conservando la sesión',async()=>{
  await p.goto(url+'restablecer_6_1_2.htm');await p.waitForURL('**/recuperar_acceso.htm');await p.locator('#recoverAccess').click();await p.waitForURL('**/index.html',{timeout:30000});assert.equal(await p.evaluate(()=>localStorage.getItem('qa:pendiente')),'sin sincronizar');
 });
 await check('Acceso denegado al panel sin validación y configuración de escenarios con persistencia',async()=>{
  await p.goto(url+'configuracion.html');await p.waitForURL('**/index.html');
  await p.evaluate(async pw=>{const a=await import('./js/local-auth.js');if(!await a.verifyAdministratorPassword(pw))throw Error('Validación');},secret);
  await p.goto(url+'configuracion.html');const form=p.locator('#opSettingsForm');await form.waitFor();
  const areas=form.locator('textarea');await areas.first().fill('Sala Uno\nSala Dos');
  const time=form.locator('input[type=time]');await time.first().fill('08:00');await time.last().fill('18:00');
  await form.locator('input[name=weekdays]').first().check();await form.locator('button[type=submit]').click();await p.getByText('Configuración guardada.',{exact:true}).waitFor();
  await p.reload();assert.match(await p.locator('#opSettingsForm textarea').first().inputValue(),/Sala Dos/);
 });
 const fresh=await b.newContext();const f=await fresh.newPage();await f.goto(url+'login.html');await f.locator('#storageNotice').waitFor();await f.locator('#storageNotice').waitFor({state:'detached',timeout:12000});checks.push('Desaparición automática del aviso informativo');
 await fresh.close();await c.close();
 }finally{await b.close();server.close();const out=path.join(__dirname,'artifacts');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'auditoria-final.json'),JSON.stringify(checks,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1;});
