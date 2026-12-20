const test=require('node:test');
const assert=require('node:assert/strict');
const {entry,active,pageState,lockData,permissionSet}=require('../functions/policy');
const catalog=require('../functions/permissions.json');
test('Las nuevas acciones y las internas quedan sin asignar',()=>{
 assert.deepEqual(permissionSet({permissions:['administracion','futuro','control','eventos']},{},catalog),['eventos']);
 assert.deepEqual(permissionSet({role:'test',profile:'p'},{roles:[{active:true,id:'test',permissions:['minuta']}],profiles:[{active:true,id:'p',permissions:['eventos']}]},catalog).sort(),['eventos','minuta']);
 assert.deepEqual(permissionSet({permissions:['eventos']},{states:{eventos:'maintenance'}},catalog),[]);
});
test('En Bogotá solo se bloquea desde el inicio y se abre al llegar al final',()=>{
 const s=Date.parse('2026-12-30T00:00:00-05:00'),e=Date.parse('2027-01-01T00:00:00-05:00');
 const lock=lockData({start:s,end:e,reopen:true,auto:true,target:e,counter:true});
 assert(!active(lock,s-1));assert(active(lock,s));assert(active(lock,e-1));assert(!active(lock,e));
 assert(active({...lock,reopen:false},e+1));assert(active({...lock,manual:true},e+1));
 assert(!active(lockData(lock,{manual:true},s+4),s+6));
 assert.throws(()=>lockData({auto:true,start:e,reopen:true,end:s}));
 assert.throws(()=>lockData({counter:true}));
 assert.throws(()=>lockData({zone:'invalida'}));
});
test('Datos de cumpleaños, temporadas e imágenes válidas',()=>{
 assert.equal(entry('birthdays',{name:'Ana',day:'02-29'}).day,'02-29');
 assert.throws(()=>entry('birthdays',{name:'Ana',day:'02-31'}));
 assert.throws(()=>entry('messages',{name:'Aviso',from:'24:60'}));
 assert.throws(()=>entry('seasons',{name:'Mal rango',start:'2028-12-31',end:'2028-12-01'}));
 assert.throws(()=>entry('seasons',{name:'Imagen externa',image:'https://example.org/a.svg'}));
 assert.equal(pageState({legacy:{siteControl:{enabled:{minuta:false}}}},'minuta'),'blocked');
});
