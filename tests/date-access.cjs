const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const {chromium} = require(process.env.RPT_PLAYWRIGHT || 'playwright');
const current = path.resolve(__dirname, '../dist');
const original = path.resolve(process.env.RPT_BASELINE);
const out = path.join(__dirname, 'artifacts');
const checks = [];
const errors = [];
const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server = http.createServer((req,res) => {
  const names = new URL(req.url, 'http://localhost').pathname.split('/').filter(Boolean);
  const root = names.shift() === 'original' ? original : current;
  const file = path.resolve(root, names.join('/'));
  if(!file.startsWith(root+path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'}).end(fs.readFileSync(file));
});
const dates = ['2026-12-08','09/12/2026','2026-12-10','2026-12-14','2026-12-15','2026-12-10T04:30:00Z',46365,''];
const rows = dates.map((date,i) => ({FECHA:date,'NOMBRE DE LA EMPRESA':'Caso '+i,'ESCENARIO ASIGNADO':'Salón 1','HORARIO DEL EVENTO':'8:00 AM','ESTADO':'Confirmado'}));
const palette = ['rgb(229, 231, 235)','rgb(255, 243, 205)','rgb(219, 234, 254)','rgb(220, 252, 231)'];
const expected = [0,1,2,2,3,1,1];
async function colors(page, table) {
  return page.locator(table+' tbody tr').evaluateAll(nodes => Object.fromEntries(nodes.map(tr => [
    tr.querySelector('.company-cell').textContent.trim(), [...tr.cells].map(cell => getComputedStyle(cell).backgroundColor)
  ])));
}
async function run(browser,zone,version) {
  const ctx = await browser.newContext({timezoneId:zone,serviceWorkers:'block'});
  await ctx.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const p = await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  const home = 'http://127.0.0.1:8789/'+version+'/';
  try {
    await p.clock.install({time:new Date('2026-12-10T04:58:00Z')});
    await p.goto(home+'login.html');
    await p.evaluate(async rows=>{
      const a=await import('./js/local-auth.js');let c;if(a.configureFirstAdmin){c={username:'Admin',password:crypto.randomUUID()};await a.configureFirstAdmin(c.username,c.password);}else{await a.ensureDefaultAdmin();c=a.getDefaultCredentials();}await a.login(c.username,c.password);
      localStorage.setItem('eventData',JSON.stringify(rows));
    },rows);
    await p.goto(home+'eventos.html');
    await p.waitForFunction(()=>window.RPTPageLoad?.state.ready);
    await p.locator('[data-filter=Todos]').click();
    await p.mouse.move(0,0);
    for(const width of version==='original'?[1366]:[1366,820,390]){
      await p.setViewportSize({width,height:768});
      const samples=await colors(p,'#dataTable');
      for(const [i,rank] of expected.entries()) {
        assert.deepEqual([...new Set(samples['Caso '+i])],[palette[rank]],version+' '+zone+' '+width+' Caso '+i);
      }
      checks.push(version+' · '+zone+' · '+width+' px · colores en las once columnas');
    }
    if(version==='original')return;
    const preview=await colors(p,'#previewDataTable');
    assert.deepEqual(preview,await colors(p,'#dataTable'));
    assert.equal(await p.locator('#dataTable tr[data-event-day]').count(),7);
    await p.clock.fastForward(121000);
    const after=await colors(p,'#dataTable');
    for(const [i,rank] of [0,0,1,2,2,0,0].entries())assert.deepEqual([...new Set(after['Caso '+i])],[palette[rank]]);
    assert.equal(await p.evaluate(()=>localStorage.getItem('eventData')),JSON.stringify(rows));
    checks.push(zone+' · cambio de fecha sin recargar, vista previa y datos conservados');
    await p.locator('#btnLoad').click();
    assert.doesNotMatch(await p.locator('body').innerText(),/super\s*admin|ctrl\s*\+\s*m/i);
    await p.goto(home+'administracion.html');await p.waitForURL('**/index.html');
    assert.doesNotMatch(await p.locator('body').innerText(),/ctrl\s*\+\s*m/i);
    assert.equal(await p.locator('[data-home-access]').count(),3);
    assert.equal(await p.locator('a[href*="administracion"]').count(),0);
    checks.push(zone+' · enlace directo sin validar denegado, inicio y avisos sin pistas');
  } finally { await ctx.close(); }
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(8789,'127.0.0.1',r));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    await run(browser,'America/Bogota','original');
    for(const zone of ['America/Bogota','Asia/Tokyo','America/Los_Angeles'])await run(browser,zone,'app');
    assert.deepEqual(errors,[]);console.log(checks.length+' controles de fechas y acceso aprobados');
    fs.writeFileSync(path.join(out,'date-access.json'),JSON.stringify({checks,errors},null,2));
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
