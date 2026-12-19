const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const {chromium} = require('playwright');
const {run} = require('../js/assistant-core.js');
const app = express();
const checks = [];
const results = path.join(__dirname, 'artifacts');
fs.mkdirSync(results,{recursive:true});
const base = 'http://127.0.0.1:9545/';
const roots = {main:'../../referencia-main', cinco:'../../referencia-50', nueva:'../dist'};
for (const [name,dir] of Object.entries(roots)) app.use('/'+name, express.static(path.resolve(__dirname,dir)));
const record = (company,room,quantity) => ({
  FECHA:'2026-12-13', 'NOMBRE DE LA EMPRESA':company, 'ESCENARIO ASIGNADO':room,
  'HORARIO DEL EVENTO':'8:00 AM - 3:00 PM', 'CANTIDAD DE PERSONAS':quantity,
  'ACOMODACION':'Auditorio', 'MEDIO DE PAGO':'Transferencia',ESTADO:'Confirmado'
});
const first = record('Empresa Central','Salón 201',10);
const edited = {...first, 'CANTIDAD DE PERSONAS':18, 'MEDIO DE PAGO':'Efectivo',
  'HORARIO AYB':'7:00 AM - ESTACIÓN DE CAFÉ\n9:30 AM - REFRIGERIO AM',
  'DESCRIPCION ALIMENTACION':'ESTACIÓN DE CAFÉ SENCILLA\nPASTEL DE POLLO Y JUGO',
  OBSERVACION:'Usar proyector','OBSERVACIÓN ALIMENTACIÓN':'Sin azúcar','UBICACIÓN ALIMENTACIÓN':'Terraza norte'};
const other = record('Otra Empresa','Tercer piso Salón 307',27);
const removed = record('Retirada','Sala 203',15);
async function importBook(page,rows) {
  return page.evaluate(async data=>{
    const book=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(data),'DICIEMBRE');
    const file=new File([XLSX.write(book,{type:'array',bookType:'xlsx'})],'Maestro.xlsx');
    await ExcelFileSync.importFile(file);
    return JSON.parse(localStorage.getItem('eventData'));
  },rows);
}
async function check(title,fn) {
  await fn();
  checks.push(title);
  console.log('OK',title);
}
(async()=>{
  const server=app.listen(9545,'127.0.0.1');
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const context=await browser.newContext({timezoneId:'America/Bogota',serviceWorkers:'block',viewport:{width:1366,height:820}});
    await context.route('**/*',route=>new URL(route.request().url()).origin===base.slice(0,-1)?route.continue():route.abort());
    for(const name of ['main','cinco']){
      await check('Apertura local, sesión e ingreso a Agenda con '+name,async()=>{
        const p=await context.newPage();
        const root=base+name+'/';
        await p.goto(root+'login.html');
        await p.evaluate(async()=>{
          localStorage.clear();
          const auth=await import('./js/local-auth.js');
          await auth.ensureDefaultAdmin();
          const c=auth.getDefaultCredentials();
          await auth.login(c.username,c.password);
        });
        await p.goto(root+'index.html');
        await p.waitForSelector('body',{state:'visible'});
        assert.ok((await p.locator('body').innerText()).length>30);
        await p.goto(root+'eventos.html');
        await p.waitForSelector('#dataTable');
        await p.evaluate(()=>localStorage.clear());
        await p.close();
      });
    }
    const page=await context.newPage();
    const root=base+'nueva/';
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',msg=>{if(msg.type()==='error' && !msg.text().startsWith('Failed to load resource'))errors.push(msg.text().slice(0,150));});
    const navigate=async name=>{
      await page.goto(root+name+'.html');
      await page.waitForFunction(()=>window.RPTPageLoad?.state.ready);
    };
    const pass=require('node:crypto').randomUUID();
    await check('Alta local y entrada administrativa mediante Ctrl + M',async()=>{
      await page.goto(root+'login.html');
      await page.locator('#username').fill('Admin');
      await page.locator('#password').fill(pass);
      await page.locator('#confirmFirstPassword').fill(pass);
      await page.locator('#loginButton').click();
      await page.waitForURL('**/index.html');
      await page.waitForFunction(()=>window.RPTPageLoad?.state.ready);
      await page.screenshot({path:path.join(results,'inicio-final.png')});
      assert.equal(await page.locator('#openSuperAdmin').count(),0);
      await page.keyboard.press('Control+m');
      await page.locator('#adminAccessPassword').fill(pass);
      await page.locator('#adminAccessSubmit').click();
      await page.waitForURL('**/administracion.html');
      await page.locator('[data-admin-tool][href="#system"]').click();
      await page.waitForFunction(()=>Boolean(window.ExcelFileSync?.importFile&&window.XLSX));
    });
    let data;
    await check('Alta, edición de cantidad y pago, eliminación y segunda alta mediante el mismo XLSX',async()=>{
      const before=await importBook(page,[first,removed]);
      assert.equal(before.length,2);
      assert.equal(before[0]['CANTIDAD DE PERSONAS'],10);
      data=await importBook(page,[edited,other]);
      assert.equal(data.length,2);
      const row=data.find(item=>item['NOMBRE DE LA EMPRESA']==='Empresa Central');
      assert.equal(row['CANTIDAD DE PERSONAS'],18);
      assert.equal(row['MEDIO DE PAGO'],'Efectivo');
      assert.equal(row.OBSERVACION,'Usar proyector');
      assert.equal(row['OBSERVACION ALIMENTACION'],'Sin azúcar');
      assert.equal(row['UBICACION ALIMENTACION'],'Terraza norte');
      assert.ok(data.some(item=>item['NOMBRE DE LA EMPRESA']==='Otra Empresa'));
      assert.ok(data.every(item=>item['NOMBRE DE LA EMPRESA']!=='Retirada'));
    });
    await check('Reimportación idempotente y rechazo de libro vacío sin perder la última programación',async()=>{
      assert.deepEqual(await importBook(page,[edited,other]),data);
      await assert.rejects(importBook(page,[]),/eventos válidos|registros válidos/);
      await navigate('eventos');
      await page.reload();
      await page.waitForFunction(()=>window.RPTPageLoad?.state.ready);
      assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('eventData'))),data);
      await page.locator('[data-filter=Todos]').click();
      assert.equal(await page.locator('#tbody tr').count(),2);
    });
    await check('Búsqueda por empresa y relectura del XLSX filtrado con fecha, cantidades, pago y alimentación',async()=>{
      for(const [category,company] of [['Segundo piso','Empresa Central'],['Tercer piso','Otra Empresa']]){
        await page.locator('[data-filter="'+category+'"]').click();
        assert.equal(await page.locator('#tbody tr').count(),1);
        assert.match(await page.locator('#tbody').innerText(),new RegExp(company,'i'));
      }
      await page.locator('[data-filter=Todos]').click();
      await page.locator('#hideNoFood').setChecked(true,{force:true});
      assert.equal(await page.locator('#tbody tr').count(),1);
      await page.locator('#hideNoFood').setChecked(false,{force:true});
      await page.locator('#toggleFiltersBtn').click();
      await page.locator('#paymentFilter').selectOption({label:'Efectivo'});
      assert.equal(await page.locator('#tbody tr').count(),1);
      await page.locator('#paymentFilter').selectOption('');
      await page.locator('#dateFrom').fill('2026-12-14');
      await page.locator('#dateFrom').dispatchEvent('change');
      assert.equal(await page.locator('#tbody tr').count(),0);
      await page.locator('#dateFrom').fill('');
      await page.locator('#dateFrom').dispatchEvent('change');
      await page.locator('#search').fill('Central');
      assert.equal(await page.locator('#tbody tr').count(),1);
      const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#exportAgendaExcel').click()]);
      const raw=fs.readFileSync(await download.path()).toString('base64');
      const rows=await page.evaluate(bytes=>XLSX.utils.sheet_to_json(XLSX.read(bytes,{type:'base64'}).Sheets.DICIEMBRE),raw);
      assert.equal(rows.length,1);
      for(const [key,value] of Object.entries(edited)){
        const column=key.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
        assert.equal(rows[0][column],value,column);
      }
      assert.ok(!Object.keys(rows[0]).some(name=>name.startsWith('__')||name==='HOJA_ORIGEN'));
      await page.locator('#search').fill('Empresa inexistente');
      assert.ok(await page.locator('#exportAgendaExcel').isDisabled());
    });
    await check('Totales, asistentes, empresas, salones, estado y periodos del motor de consultas',async()=>{
      const counts=run(data,{action:'statistics'}).statistics;
      assert.equal(counts.events,2);
      assert.equal(counts.knownPax,45);
      assert.equal(counts.rooms.length,2);
      assert.equal(counts.companies.length,2);
      assert.equal(counts.states[0].count,2);
      for(const [from,to,expected] of [['2026-12-13','2026-12-13',2],['2026-12-07','2026-12-13',2],['2026-12-01','2026-12-31',2],['2026-12-14','2026-12-20',0]]){
        assert.equal(run(data,{action:'statistics',from,to}).count,expected);
      }
      assert.equal(run(data,{action:'statistics',company:'Central',room:'201'}).count,1);
      const byState=run([edited,{...other,ESTADO:'Pendiente'},{...removed,ESTADO:'Cancelado'}],{action:'statistics'});
      assert.equal(byState.statistics.states.length,3);
      for(const state of ['Confirmado','Pendiente','Cancelado']){
        assert.equal(byState.statistics.states.find(item=>item.label===state).count,1);
      }
    });
    await check('Minuta en ambos pisos, montaje, observaciones, impresión en PDF e imagen para compartir',async()=>{
      await navigate('minuta');
      await page.locator('#minuteDatePicker').fill('2026-12-13');
      await page.locator('#minuteDatePicker').dispatchEvent('change');
      const second=await page.locator('#listaSegundo').innerText();
      for(const term of ['Empresa Central','Proyector','Salón 201','Auditorio','Terraza norte','Sin azúcar','Pastel de pollo','18','Efectivo','9:30']) assert.match(second,new RegExp(term,'i'));
      assert.match(await page.locator('#listaTercero').innerText(),/Otra Empresa/i);
      const view=await page.evaluate(async()=>{
        const snapshot=RPTMinuteExport.snapshot('2026-12-13');
        const {rasterizeMinute}=await import('./js/minuta-raster.js');
        const result=await rasterizeMinute(snapshot);
        return {text:snapshot.node.textContent,events:snapshot.eventCount,images:result.images.length};
      });
      assert.equal(view.events,2);
      assert.ok(view.images>0);
      assert.match(view.text,/Terraza norte/i);
      assert.doesNotMatch(view.text,/Retirada/i);
      await page.evaluate(()=>{window.print=()=>window.printRequested=true;});
      await page.locator('#btnPrint').click();
      assert.equal(await page.evaluate(()=>window.printRequested),true);
      const pdf=await page.pdf({format:'A4',landscape:true,printBackground:true});
      assert.equal(pdf.subarray(0,4).toString(),'%PDF');
      assert.ok(pdf.length>5000);
    });
    await check('Ausencia de excepciones y errores de aplicación en el recorrido de Excel',async()=>assert.deepEqual(errors,[]));
    await check('Consulta estadística en el panel y descarga del informe del periodo por empresa',async()=>{
      await navigate('index');
      await page.keyboard.press('Control+m');
      await page.locator('#adminAccessPassword').fill(pass);
      await page.locator('#adminAccessSubmit').click();
      await page.waitForURL('**/administracion.html');
      await navigate('asistente');
      await page.locator('#assistantAction').selectOption('statistics');
      await page.locator('#assistantFrom').fill('2026-12-13');
      await page.locator('#assistantTo').fill('2026-12-13');
      await page.locator('#assistantCompany').fill('Central');
      await page.locator('#assistantQuery button[type=submit]').click();
      const output=await page.locator('#assistantOutput').inputValue();
      assert.match(output,/Empresa Central/i);
      assert.match(output,/Personas registradas: 18/i);
      assert.doesNotMatch(output,/Otra Empresa/i);
      const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#assistantDownload').click()]);
      assert.equal(fs.readFileSync(await download.path(),'utf8').trim(),output.trim());
      assert.deepEqual(errors,[]);
    });
  }finally{
    fs.writeFileSync(path.join(results,'flujo-excel.json'),JSON.stringify(checks,null,2));
    await browser.close();server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});

