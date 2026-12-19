const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require(process.env.RPT_PLAYWRIGHT||'playwright');
const out=path.join(__dirname,'artifacts'),base='http://127.0.0.1:9559/',dist=path.resolve(__dirname,'../dist');
const server=http.createServer((req,res)=>{
 const file=path.resolve(dist,new URL(req.url,base).pathname.slice(1)||'index.html');
 if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png'})[path.extname(file)]||'application/octet-stream'}).end(fs.readFileSync(file));
});
(async()=>{
 fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(9559,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'Asia/Tokyo'}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await p.clock.install({time:new Date('2026-12-19T19:28:00Z')});
 const load=async file=>{await p.goto(base+file);await p.waitForFunction(()=>window.RPTPageLoad?.state.ready);await p.evaluate(()=>document.fonts.ready)};
 const home=()=>p.evaluate(()=>document.documentElement.classList.contains('diciembre'));
 await p.goto(base+'login.html');
 await p.evaluate(async()=>{const a=await import('./js/local-auth.js');const pw=crypto.randomUUID();await a.configureFirstAdmin('Admin',pw);await a.login('Admin',pw);localStorage.eventData='[]';});
 await load('index.html');
 assert.ok(await home());
 for(const width of [1366,820,390,320]){
   await p.setViewportSize({width,height:width>500?820:854});await p.waitForTimeout(250);
   assert.equal(await p.locator('.corp-home-access:visible').count(),3);
   assert.equal(await p.locator('#openSuperAdmin').count(),0);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.corp-home-access')].every(n=>getComputedStyle(n).pointerEvents!=='none')));
   for(const link of await p.locator('.corp-home-access').all())await link.click({trial:true});
   await p.mouse.move(0,0);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(250);
   await p.screenshot({path:path.join(out,'navidad-'+width+'.png'),fullPage:true});
 }
 assert.ok(await p.evaluate(()=>document.getAnimations().filter(a=>a.animationName?.startsWith('nieve-')).length===3));
 console.log('OK nieve y tres accesos pulsables a 1366, 820, 390 y 320 px');
 await p.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await p.evaluate(()=>getComputedStyle(document.body,'::before').animationName),'none');
 await p.emulateMedia({media:'print'});
 assert.ok(await p.evaluate(()=>['::before','::after'].every(part=>[document.body,document.querySelector('.corp-home-intro')].every(el=>getComputedStyle(el,part).backgroundImage==='none'))));
 await p.emulateMedia({media:'screen',reducedMotion:'no-preference'});
 console.log('OK movimiento reducido e impresión sin adornos');
 await p.clock.setSystemTime(new Date('2027-01-01T04:59:30Z'));await p.clock.fastForward(3000);assert.ok(await home());
 await p.clock.fastForward(61000);assert.equal(await home(),false);
 assert.ok(await p.evaluate(()=>!getComputedStyle(document.body,'::before').backgroundImage.includes('copos')));
 console.log('OK fin de diciembre en Bogotá con el navegador en otro huso horario');
 await p.clock.setSystemTime(new Date('2026-12-19T19:30:00Z'));
 for(const file of ['eventos.html','minuta.html','index.html','agenda_movil.html']){
   await load(file);assert.equal(p.url(),base+file);assert.equal(await home(),file==='index.html');
   assert.equal(await p.locator('link[href="css/navidad.css"]').count(),file==='index.html'?1:0);
   await p.waitForFunction(()=>Boolean(window.RPTUpdateGuard),null,{timeout:10000});
   if(file==='index.html')await p.evaluate(()=>document.querySelectorAll('link[rel=stylesheet],style').forEach(n=>n.remove()));
   await p.evaluate(()=>{const n=document.createElement('div');n.id='pwaUpdateNotice';n.textContent='Aviso anterior';document.body.append(n)});
   assert.ok(await p.evaluate(()=>RPTUpdateGuard.lock({version:'1.0'})),file);
   assert.equal(await p.locator('#pwaUpdateNotice').isVisible(),false);
   for(const [width,height] of [[1366,768],[390,820],[640,320]]){
     await p.setViewportSize({width,height});
     const box=await p.locator('#rptUpdateLock').boundingBox();
     assert.deepEqual(box,{x:0,y:0,width,height});
     const card=await p.locator('.update-lock-card').boundingBox();
     assert.ok(card.width<=width&&card.y>=0&&card.y+card.height<=height,JSON.stringify({card,file}));
     assert.equal(await p.locator('.rpt-spin').evaluate(n=>getComputedStyle(n).animationName),'rpt-progress-spin');
     if(file==='index.html')await p.screenshot({path:path.join(out,'carga-'+width+'.png')});
   }
   await p.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await p.locator('.rpt-spin').evaluate(n=>getComputedStyle(n).animationName),'none');
   await p.emulateMedia({reducedMotion:'no-preference'});
   await p.evaluate(()=>RPTUpdateGuard.unlock());
   assert.ok(await p.evaluate(()=>!document.body.inert&&!document.getElementById('rptUpdateLock')));
   console.log('OK pantalla de carga y desbloqueo en',file,file==='index.html'?'sin estilos de la página':'');
 }
 assert.deepEqual(errs,[]);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
