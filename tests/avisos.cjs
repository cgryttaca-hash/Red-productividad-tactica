const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createFoodCoordinator} = require('../backend-avisos/functions/food-coordinator');
const {createFoodStore,loadPublishedFeed} = require('../backend-avisos/functions/food-store');
const {createHandler} = require('../backend-avisos/functions/push-service');
const core = import('../backend-avisos/functions/food-alerts-core.mjs');
const service = {id:'rpt-revision', empresa:'Organización de prueba',fechaISO:'2026-12-13',escenario:'Sala 2',
  horarioAyB:'7:00 AM - CAFÉ\n9:30 AM - REFRIGERIO',descripcionAlimentacion:'CAFÉ SENCILLO\nPASTEL Y JUGO'};
test('Las reglas del navegador coinciden con las del servidor',()=>{
  assert.deepEqual(fs.readFileSync(path.resolve(__dirname,'../js/food-alerts-core.js')),
    fs.readFileSync(path.resolve(__dirname,'../backend-avisos/functions/food-alerts-core.mjs')));
});
test('Se programan ambos servicios 15 minutos antes en Bogotá, con fecha previa a medianoche',async()=>{
  const {planFoodAlerts,isFoodAlertDue}=await core;
  const {alerts}=planFoodAlerts([service,service]);
  assert.deepEqual(alerts.map(a=>a.alertAt),['06:45','09:15'].map(h=>Date.parse('2026-12-13T'+h+':00-05:00')));
  for(const a of alerts){
    assert.equal(a.foodAt-a.alertAt,900000);
    assert.equal(isFoodAlertDue(a,a.alertAt-1),false);
    assert.equal(isFoodAlertDue(a,a.alertAt),true);
    assert.equal(isFoodAlertDue(a,a.expiresAt+1),false);
  }
  const late=planFoodAlerts([{...service,horarioAyB:'12:05 AM',descripcionAlimentacion:'Café'}]);
  assert.equal(late.alerts[0].alertAt,Date.parse('2026-12-12T23:50:00-05:00'));
});
test('Sin alimentación, sin hora, cancelados e identificadores ambiguos quedan excluidos',async()=>{
  const {planFoodAlerts}=await core;
  for(const diff of [{estado:'Cancelado'},{horarioAyB:''},{horarioAyB:'25:61'},{descripcionAlimentacion:''},{descripcionAlimentacion:'SIN ALIMENTACIÓN'},{descripcionAlimentacion:'No aplica'},{descripcionAlimentacion:'No requiere alimentación'}]){
    assert.equal(planFoodAlerts([{...service,...diff}]).alerts.length,0);
  }
  assert.equal(planFoodAlerts([service,{...service,empresa:'Otra'}]).alerts.length,0);
});
test('Un servicio retirado entre otros válidos no produce alerta',async()=>{
  const {planFoodAlerts}=await core;
  for(const diff of [{descripcionAlimentacion:'SIN ALIMENTACIÓN\nPASTEL Y JUGO'},
      {horarioAyB:'7:00 AM - SIN SERVICIO\n9:30 AM - REFRIGERIO'},
      {foodGroups:[{schedule:'7:00 AM',description:'No aplica'},{schedule:'9:30 AM',description:'PASTEL'}]}]){
    assert.deepEqual(planFoodAlerts([{...service,...diff}]).alerts.map(a=>a.timeLabel),['09:30']);
  }
});
test('El servicio comprueba la suscripción sin avisos técnicos',async()=>{
  const handler=createHandler({store:{get:async()=>({uid:'local',origin:'https://example.test'})},verifyToken:async()=>({uid:'local'}),getConfig:()=>({origins:['https://example.test']})});
  const invoke=async route=>{
    const result={code:200,set(){},status(n){this.code=n;return this;},json(body){this.body=body;}};
    const headers={'Origin':'https://example.test','Authorization':'Bearer test','Content-Type':'application/json'};
    await handler({path:route,method:'POST',get:key=>headers[key],body:{endpoint:'https://fcm.googleapis.com/test'}},result);
    return result;
  };
  assert.equal((await invoke('/test')).code,404);
  assert.deepEqual((await invoke('/status')).body,{registered:true});
});
test('Firestore local, programación, envío único al transporte de prueba y cancelación en la siguiente publicación',async()=>{
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:9580');
  const {initializeApp,deleteApp}=require('firebase-admin/app');
  const {getFirestore,FieldPath}=require('firebase-admin/firestore');
  const app=initializeApp({projectId:'demo-rpt-consulta'},'qa-avisos');
  const db=getFirestore(app);
  const tasks=[],calls=[];
  let time=Date.parse('2026-12-13T06:00:00-05:00');
  async function publish(events,dataHash){
    const batch=db.batch();
    batch.set(db.doc('eventos_meta/publicacion'),{count:events.length,chunkCount:1,dataHash});
    batch.set(db.doc('eventos_meta/agenda_chunk_0000'),{events,dataHash});
    await batch.commit();
  }
  const coordinator=createFoodCoordinator({
    repository:createFoodStore(db,FieldPath),
    queue:{enqueue:async(task,options)=>tasks.push({task,options}),delete:async()=>{}},
    loadFeed:()=>loadPublishedFeed(db),
    subscribers:{async *batches(){yield [{id:'mock',agendaUrl:'https://example.test/agenda_movil.html'}];}},
    sendDevice:async(device,payload)=>{calls.push(payload);return {statusCode:201};},now:()=>time
  });
  try {
    await publish([service,{...service,id:'sin-comida',descripcionAlimentacion:'No aplica'}],'qa-avisos-1');
    await coordinator.reconcile();
    assert.equal(tasks.length,2);
    const send=({task})=>coordinator.dispatch(task.alertId,task.generation);
    assert.equal((await send(tasks[0])).skipped,'not-due');
    time=tasks[0].options.scheduleTime.getTime();
    assert.equal(time,Date.parse('2026-12-13T06:45:00-05:00'));
    await send(tasks[0]);await send(tasks[0]);
    assert.equal(calls.length,1);assert.equal(calls[0].kind,'food');
    await publish([{...service,estado:'Cancelado'}],'qa-avisos-2');
    time=tasks[1].options.scheduleTime.getTime();
    assert.equal((await send(tasks[1])).skipped,'cancelled');
    assert.equal(calls.length,1);
  } finally { await deleteApp(app); }
});
