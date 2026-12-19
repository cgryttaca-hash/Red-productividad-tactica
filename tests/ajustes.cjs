const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), assert=require('node:assert/strict');
const {chromium}=require(process.env.RPT_PLAYWRIGHT||'playwright');
const out=path.join(__dirname,'artifacts'), base='http://127.0.0.1:9557/';
let served=path.resolve(__dirname,'../dist');
const server=http.createServer((req,res)=>{
 const f=path.resolve(served,new URL(req.url,base).pathname.slice(1)||'index.html');
 if(!f.startsWith(served+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Cache-Control':'no-store','Content-Type':({'.js':'text/javascript','.css':'text/css','.json':'application/json','.html':'text/html','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2'})[path.extname(f)]||'application/octet-stream'}).end(fs.readFileSync(f));
});
const times=['7:00 AM ESTACION DE CAFÉ','10:00 AM REFRIGERIO AM','12:30 AM ALMUERZO CATERING'];
const details=['ESTACION DE CAFÉ SENCILLA','PASTEL DE POLLO Y JUGO','18 MEDALLONES DE RES'];
const event={FECHA:'2026-12-19','NOMBRE DE LA EMPRESA':'Prueba A','ESCENARIO ASIGNADO':'Salón 201','HORARIO DEL EVENTO':'7:00 AM - 4:00 PM','CANTIDAD DE PERSONAS':25,'HORARIO AYB':times.join('\n'),'DESCRIPCION ALIMENTACION':details.join('\n'),ACOMODACION:'Auditorio',ESTADO:'Confirmado'};
const long='2 POLLO CARBONARA ELECCION DEL CHEF CON ENSALADA Y BEBIDA';
const data=[event,{...event,'NOMBRE DE LA EMPRESA':'Prueba B','ESCENARIO ASIGNADO':'Salón 202','HORARIO AYB':'7:00 AM\r\n10:00 AM\r\n12:30 AM','DESCRIPCION ALIMENTACION':long+'_x000D__x000D_FIN'}];
const errs=[];
async function start(browser,sw){
 const ctx=await browser.newContext({viewport:{width:1366,height:820},timezoneId:'America/Bogota',serviceWorkers:sw?'allow':'block'});
 await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto(base+'login.html');
 await p.evaluate(()=>localStorage.setItem('rptUpdatePreferencesV1',JSON.stringify({automatic:false})));
 const password=require('node:crypto').randomUUID();
 await p.locator('#username').fill('Admin');
 for(const id of ['#confirmFirstPassword','#password'])await p.locator(id).fill(password);
 await p.locator('#loginButton').click();await p.waitForURL('**/index.html');await p.waitForFunction(()=>window.RPTPageLoad?.state.ready);
 await p.evaluate(()=>document.fonts.ready);return p;
}
async function inspect(p,sel,w){
 await p.setViewportSize({width:w,height:820});
 await p.waitForTimeout(200);
 const rows=await p.locator(sel+' tbody tr').evaluateAll(list=>list.map(tr=>{
   const items=cl=>[...tr.querySelectorAll(cl+' .multi-line-item')].map(d=>{
    const rect=d.getBoundingClientRect();return [d.textContent.trim(),rect.y,rect.height,parseFloat(getComputedStyle(d).lineHeight),d.scrollWidth-d.clientWidth];
   });
   return {name:tr.querySelector('.company-cell').textContent.trim(),t:items('.horario-ayb'),d:items('.desc-food')};
 }));
 assert.equal(rows.length,2);
 for(const {name,t,d} of rows){
   assert.deepEqual(t.map(x=>x[0]),name==='Prueba A'?times:['7:00 AM','10:00 AM','12:30 AM']);
   assert.deepEqual(d.map(x=>x[0]),name==='Prueba A'?details:[long,'','FIN']);
   t.forEach((a,i)=>{
     const b=d[i], msg=JSON.stringify({w,sel,a,b});
     assert.ok(a[2]>0&&b[2]>0,msg);
     if(w>700)assert.ok(Math.abs(a[1]-b[1])<1,msg);
     else assert.ok(a[1]<b[1]&&(!t[i+1]||b[1]<t[i+1][1]),msg);
     if(w>980)for(const x of [a,b])assert.ok(x[2]<=x[3]+1&&x[4]<=1,msg);
   });
 }
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'ancho '+w);
 console.log('OK',sel,w,'horarios, alimentación, renglones en blanco y texto largo');
}
async function agenda(browser){
 const p=await start(browser,false);
 assert.equal(await p.locator('#openSuperAdmin').count(),0);
 assert.equal(await p.locator('.corp-home-title:visible').count(),3);
 assert.doesNotMatch(await p.locator('body').innerText(),/super\s*admin|ctrl\s*\+\s*m/i);
 await p.screenshot({path:path.join(out,'inicio.png')});
 await p.evaluate(data=>localStorage.setItem('eventData',JSON.stringify(data)),data);
 await p.goto(base+'eventos.html');await p.waitForFunction(()=>window.RPTPageLoad?.state.ready);await p.locator('[data-filter=Todos]').click();
 await p.waitForSelector('#dataTable.corp-responsive-table tbody .horario-ayb');
 await p.mouse.move(0,0);await p.evaluate(()=>document.fonts.ready);
 for(const w of [1366,1024,1440,1920,820,390,320]){
   await inspect(p,'#dataTable',w);
   if(w===1366){
     const t=p.locator('#dataTable tbody tr').filter({hasText:'Prueba A'}),d=t.locator('td.desc-food');
     await d.evaluate(e=>e.scrollIntoView({inline:'center',block:'nearest'}));await p.waitForTimeout(350);
     const a=await p.locator('#dataTable thead th:nth-child(6)').boundingBox(),b=await d.boundingBox();
     assert.ok(a.x>=0&&b.x+b.width<=w);
     await p.screenshot({clip:{x:a.x,y:a.y,width:b.x+b.width-a.x,height:b.y+b.height-a.y},path:path.join(out,'ayb.png')});
   }
   if(w===390||w===820)await p.locator('#dataTable tbody tr').filter({hasText:'Prueba A'}).screenshot({path:path.join(out,'ayb-'+w+'.png')});
 }
 await p.setViewportSize({width:1366,height:820});await p.locator('#btnPreview').click();
 for(const w of [1366,820,390])await inspect(p,'#previewDataTable',w);
 await p.setViewportSize({width:1366,height:820});await p.locator('#closePreview').click();
 await p.emulateMedia({media:'print'});
 await p.evaluate(()=>dispatchEvent(new Event('beforeprint')));
 const grids=await p.locator('#dataTable .meal-print-grid').evaluateAll(grids=>grids.map(g=>[...g.children].map(el=>el.getBoundingClientRect().top)));
 assert.equal(grids.length,2);
 for(const list of grids){assert.equal(list.length,6); for(let i=0;i<6;i+=2)assert.ok(list[i]>0&&Math.abs(list[i]-list[i+1])<1)}
 await p.evaluate(()=>dispatchEvent(new Event('afterprint')));
 const pdf=await p.pdf({path:path.join(out,'ayb.pdf'),format:'Letter',landscape:true,printBackground:true,preferCSSPageSize:true});
 assert.equal(pdf.toString('ascii',0,4),'%PDF');await p.emulateMedia({media:'screen'});
 assert.equal(await p.locator('.meal-print-grid').count(),0);
 await inspect(p,'#dataTable',1366);assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.eventData)),data);
 console.log('OK impresión en parejas, restauración de pantalla y datos originales');await p.context().close();
}
async function updates(browser){
 const p=await start(browser,true);
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&window.RPTUpdates?.state.publishedVersion==='6.1.9');
 served=path.resolve(__dirname,'../../qa-release-next/dist');
 await p.evaluate(()=>RPTUpdates.check());await p.waitForSelector('#pwaApplyUpdate:enabled',{timeout:60000});
 const banner=p.locator('#pwaUpdateNotice');
 assert.match(await banner.innerText(),/1\.0\.1/);
 for(const width of [390,320,1366]){
   await p.setViewportSize({width,height:768});await p.waitForTimeout(150);
   assert.equal(await banner.evaluate(x=>getComputedStyle(x).position),'fixed');
   const b=await banner.boundingBox();assert.ok(b.x>0&&b.x+b.width<width&&b.y>450);
   await banner.screenshot({path:path.join(out,'aviso-'+width+'.png')});
 }
 console.log('OK aviso de actualización en Inicio, descarga validada');
 await p.locator('#pwaApplyUpdate').click();await p.waitForSelector('#rptUpdateLock',{timeout:15000});
 for(const width of [1366,390]){
   await p.setViewportSize({width,height:768});await p.waitForTimeout(75);
   assert.equal(await banner.isVisible(),false);
   const card=p.locator('#rptUpdateLock .update-lock-card'),b=await card.boundingBox();
   assert.ok(Math.abs(b.x+b.width/2-width/2)<2&&Math.abs(b.y+b.height/2-384)<2);
   assert.match(await card.innerText(),/1\.0\.1/);
   await p.screenshot({path:path.join(out,'espera-'+width+'.png')});
 }
 await p.waitForFunction(()=>window.RPTUpdates?.version==='6.1.10'&&window.RPTPageLoad.state.ready,null,{timeout:45000});
 console.log('OK cuenta atrás centrada, aviso anterior oculto, reapertura automática verificada en la simulación');
}
(async()=>{fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(9557,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});
 try{if(!process.env.SIN_AGENDA)await agenda(browser);if(!process.env.SIN_AVISO)await updates(browser);assert.deepEqual(errs,[]);}
 finally{await browser.close();server.close();}
})().catch(e=>{console.error(e,errs);process.exitCode=1;});
