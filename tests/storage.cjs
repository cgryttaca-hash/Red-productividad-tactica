const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const results=[];
async function check(name,work){try{await work();results.push({name,result:'passed'});console.log('OK',name);}catch(error){results.push({name,result:'failed',detail:error.message});process.exitCode=1;console.log('FAIL',name,error.message);}}
(async()=>{
 const email='storage-'+crypto.randomUUID()+'@example.test',password=crypto.randomBytes(24).toString('base64url');
 const created=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})}).then(r=>r.json());assert.ok(created.idToken);
 const base='http://127.0.0.1:9199/v0/b/demo-rpt6.appspot.com/o';
 for(const [label,headers]of [['sin identidad',{}],['con identidad Firebase',{Authorization:'Firebase '+created.idToken}]]){
  await check('Storage deniega lectura '+label,async()=>assert.equal((await fetch(base+'/archivo-privado.txt',{headers})).status,403));
  await check('Storage deniega escritura '+label,async()=>assert.equal((await fetch(base+'?uploadType=media&name=archivo-privado.txt',{method:'POST',headers:{...headers,'Content-Type':'text/plain'},body:'contenido exclusivamente de QA'})).status,403));
 }
 fs.writeFileSync(path.join(__dirname,'artifacts/storage-results.json'),JSON.stringify({results},null,2));
})().catch(error=>{console.error(error.message);process.exitCode=1;});
