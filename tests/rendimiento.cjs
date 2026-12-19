const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{performance}=require('node:perf_hooks');
const {chromium}=require('playwright'),{randomUUID}=require('node:crypto');
const dir=path.resolve(process.env.RPT_PERF_DIST),out=process.env.RPT_PERF_RESULT,root='http://127.0.0.1:9594/';
const mime={'.js':'text/javascript','.html':'text/html','.htm':'text/html','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=path.resolve(dir,'.'+new URL(req.url,root).pathname);
 if(!p.startsWith(dir+path.sep)||!fs.statSync(p,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();
 res.writeHead(200,{'Cache-Control':'no-store','Content-Type':mime[path.extname(p)]||'application/octet-stream'}).end(fs.readFileSync(p));});
const results={},sample=(key,ms)=>(results[key]??=[]).push(Math.round(ms*10)/10);
(async()=>{await new Promise(r=>server.listen(9594,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome'});try{
 for(let turn=0;turn<5;turn++){
 const c=await browser.newContext({serviceWorkers:'block',viewport:{width:1366,height:768}});
 await c.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
 const p=await c.newPage(),ready=()=>p.waitForFunction(()=>window.RPTPageLoad?.state.ready&&!document.documentElement.classList.contains('auth-pending'),undefined,{polling:16});
 let t=performance.now();await p.goto(root+'login.html');await ready();sample('Ingreso',performance.now()-t);
 const secret=randomUUID();
 const pwd=await p.evaluate(async secret=>{const a=await import('./js/local-auth.js');let creds;if(a.configureFirstAdmin){await a.configureFirstAdmin('Admin',secret);creds={username:'Admin',password:secret};}else{await a.ensureDefaultAdmin();creds=a.getDefaultCredentials();}await a.login(creds.username,creds.password);
 const rows=Array.from({length:120},(_,i)=>({__EVENT_ID:'qa'+i,FECHA:'2026-12-10','NOMBRE DE LA EMPRESA':'Empresa '+i,'ESCENARIO ASIGNADO':'Salón '+i,'HORARIO DEL EVENTO':'09:00 AM','CANTIDAD DE PERSONAS':10,ESTADO:'Confirmado'}));localStorage.setItem('eventData',JSON.stringify(rows));return creds.password;},secret);
 for(const page of ['index','eventos','minuta','administracion','usuarios','configuracion','validacion','laboratorio','asistente','informacion','recuperacion','agendas','agenda_movil']){
   if(['administracion','usuarios','configuracion','validacion','laboratorio','asistente','informacion','recuperacion'].includes(page))await p.evaluate(async pw=>{const a=await import('./js/local-auth.js');if(!await a.verifyAdministratorPassword(pw))throw Error('Acceso QA');},pwd);
   t=performance.now();await p.goto(root+page+'.html');await ready();sample(page,performance.now()-t);
   if(page==='eventos'){
      await p.locator('[data-filter=Todos]').click();await p.locator('#toggleFiltersBtn').click();
      const search=p.locator('#search');t=performance.now();await search.fill('Empresa 119');await p.waitForFunction(()=>document.querySelector('#dataTable')?.innerText.includes('Empresa 119')&&!document.querySelector('#dataTable')?.innerText.includes('Empresa 118'),undefined,{polling:16});sample('Búsqueda (120 eventos)',performance.now()-t);
   }
   if(page==='administracion'){await p.locator('[data-admin-tool][href="#system"]').click();await p.waitForFunction(()=>window.ExcelFileSync&&window.XLSX);
     const elapsed=await p.evaluate(async()=>{const rows=JSON.parse(localStorage.getItem('eventData')),book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(rows),'DICIEMBRE');const file=new File([XLSX.write(book,{type:'array',bookType:'xlsx'})],'QA.xlsx');const t=performance.now();await ExcelFileSync.importFile(file);return performance.now()-t;});sample('Importación y sincronización local XLSX (120 filas)',elapsed);}
 }
 await c.close();
 }
 }finally{await browser.close();server.close();fs.writeFileSync(out,JSON.stringify(results,null,2));}})().catch(e=>{console.error(e);process.exitCode=1;});
