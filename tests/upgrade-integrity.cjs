const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.RPT_PLAYWRIGHT||'playwright');
const from=process.env.RPT_UPGRADE_FROM||'6.1.8';
const base=path.resolve(process.env.RPT_UPGRADE_BASE||path.join(__dirname,from==='6.1.8'?'../../v618':'../../v617')),target=path.resolve(__dirname,'../dist'),checks=[];
const types={'.js':'text/javascript','.css':'text/css','.htm':'text/html','.html':'text/html','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png'};
let root=base,incomplete=false;
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),name=url.pathname.slice(1)||'index.html',file=path.resolve(root,name);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return res.writeHead(404).end();
  res.writeHead(200,{'Cache-Control':'no-store','Content-Type':types[path.extname(file)]||'application/octet-stream'});
  if(incomplete&&name==='css/site-admin.css'&&url.searchParams.has('__rpt_release'))return res.end('// archivo incompleto');
  res.end(fs.readFileSync(file));
});
async function check(name,test){await test();checks.push({name,result:'passed'});console.log('OK',name);}
(async()=>{
 await new Promise(r=>server.listen(8793,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const ctx=await browser.newContext(),p=await ctx.newPage();
  await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await p.goto('http://127.0.0.1:8793/login.html');
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.evaluate(async()=>{const a=await import('./js/local-auth.js');const pw=crypto.randomUUID();await a.configureFirstAdmin('Admin',pw);await a.login('Admin',pw);localStorage.setItem('eventData','[]');});
  await p.goto('http://127.0.0.1:8793/index.html');await p.waitForFunction(()=>window.RPTPageLoad?.state.ready&&!!window.RPTUpdates);
  await check('Una descarga incompleta conserva activa la instalación anterior',async()=>{
    root=target;incomplete=true;await p.evaluate(()=>window.RPTUpdates.check());
    await p.waitForFunction(()=>window.RPTUpdates?.state.failure?.code==='INTEGRITY',null,{timeout:45000});
    const s=await p.evaluate(()=>RPTUpdates.status());assert.equal(s.active.version,from);assert.equal(s.failure.resource,'css/site-admin.css');
  });
  await check('Reintentar tras una publicación completa instala 6.1.9 y conserva los datos locales',async()=>{
    incomplete=false;await p.evaluate(()=>window.RPTUpdates.check());
    await p.waitForFunction(()=>window.RPTUpdates?.version==='6.1.9'&&window.RPTPageLoad?.state.ready,null,{timeout:70000});
    const result=await p.evaluate(async()=>({s:await RPTUpdates.status(),rows:localStorage.getItem('eventData')}));
    assert.equal(result.rows,'[]');assert.equal(result.s.active.version,'6.1.9');assert.ok(result.s.active.verified);assert.equal(result.s.previous.version,from);assert.ok(result.s.details.reused>0);
  });
  await ctx.close();
 }finally{await browser.close();server.close();fs.writeFileSync(path.join(__dirname,'artifacts','upgrade-integrity-'+from+'.json'),JSON.stringify({checks},null,2));}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
