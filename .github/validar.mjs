// Ejecutar desde la raíz con Node 22 o superior. No requiere servicios ni credenciales.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=n=>fs.readFileSync(n,'utf8');
const json=n=>JSON.parse(read(n));
const sha=b=>createHash('sha256').update(b).digest('hex');
function list(dir='.'){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    if(dir==='.'&&e.name==='.git')return [];
    const n=path.posix.join(dir,e.name);
    assert(!e.isSymbolicLink(),'Enlace inesperado en '+n);
    return e.isDirectory()?list(n):[n];
  });
}
const all=list(),files=new Set(all);
const {version,assets,digest}=json('release.json');
assert.match(version,/^\d+\.\d+\.\d+$/);
assert.equal(sha(JSON.stringify({version,assets})),digest,'Descriptor incoherente');
assert(read('sw.js').startsWith('const RELEASE = '+read('release.json')+';\n'),'Service Worker de otra versión');
const manifest=new Set(assets.map(a=>a.path));
assert.equal(manifest.size,assets.length);
for(const a of assets){
  assert(files.has(a.path)&&!a.path.startsWith('.'),'Recurso no publicado '+a.path);
  assert.equal(sha(fs.readFileSync(a.path)),a.sha256,'Integridad de '+a.path);
}
const permitted=new Set([...manifest,'release.json','sw.js','.nojekyll','.gitattributes']);
assert.deepEqual(new Set(all.filter(n=>!n.startsWith('.github/'))),permitted);
let links=0,js=0;
function check(file,ref){
  if(!ref||ref.startsWith('#')||/^(?:node:|https?:|data:|tel:|mailto:|blob:|\/\/)/i.test(ref))return;
  const local=path.posix.normalize(path.posix.join(path.posix.dirname(file),decodeURIComponent(ref.split(/[?#]/)[0])));
  assert(permitted.has(local),'Recurso local ausente en '+file+' → '+local);
  links++;
}
const secrets=[/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,/\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{30,}/,/\bAKIA[A-Z0-9]{16}\b/,/["']type["']\s*:\s*["']service_account["']/,/(?:^|[{,\s.])(?:["']?(?:client_secret|private_key|access_token|refresh_token|password|contraseña)["']?\s*=|(?:["'](?:client_secret|private_key|access_token|refresh_token|password|contraseña)["']|(?:client_secret|private_key|access_token|refresh_token|password|contraseña))\s*:)\s*["'][^"'\n]{8,}["']/i];
for(const file of all){
  assert(!/(?:^|\/)(?:\.env(?:\.|$)|.*\.(?:p12|pfx|pem|key)$|.*service.account.*\.json$)/i.test(file),'Archivo privado '+file);
  if(!/\.(?:html?|m?js|css|json|webmanifest|yml|txt|svg)$/i.test(file))continue;
  const s=read(file);
  assert(!/^[ \t]*(?:<{7,}|>{7,}|\|{7,})(?:[ \t].*)?$/m.test(s),'Conflicto de Git sin resolver en '+file);
  if(/\.html?$/.test(file)){
    assert(!/^[ \t]*={7,}[ \t]*$/m.test(s),'Separador de conflicto en '+file);
    for(const token of [/<html(?:\s|>)/gi,/<head(?:\s|>)/gi,/<body(?:\s|>)/gi]){
      assert.equal(s.match(token)?.length,1,'Documento HTML incompleto o duplicado en '+file);
    }
  }
  for(const pattern of secrets)assert(!pattern.test(s),'Revisar posible secreto en '+file);
  if(/\.m?js$/.test(file)){
    const mod=new vm.SourceTextModule(s,{identifier:file});
    if(file==='sw.js'||file.startsWith('assets/'))new vm.Script(s,{filename:file});
    for(const dep of mod.moduleRequests?.map(r=>r.specifier)??mod.dependencySpecifiers)check(file,dep);
    for(const [,ref] of s.matchAll(/\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/g))check(file,ref);
    js++;
  }
  if(/\.html?$/.test(file)){
    for(const [,ref] of s.matchAll(/<(?:link|script|img|source)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi))check(file,ref);
  }
  if(file.endsWith('.css'))for(const [,ref]of s.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g))check(file,ref);
  if(file.endsWith('.webmanifest')){
    const m=json(file);check(file,m.start_url);
    for(const icon of m.icons)check(file,icon.src);
  }
}
const {SYSTEM_VERSION,RELEASE_DATE,PROTECTED_MODULES}=await import('../js/system-version.js');
const {displayRelease,RELEASE_VERSION}=await import('../js/release-info.js');
const {compareVersions}=await import('../js/release-probe.js');
const [latest,prior]=json('release-history.json').releases;
assert.equal(RELEASE_VERSION,version);assert.equal(latest.version,version);
assert.equal(latest.displayVersion,SYSTEM_VERSION);assert.equal(displayRelease(version),SYSTEM_VERSION);
assert.equal(latest.date,RELEASE_DATE);assert(latest.title&&latest.changes.length);
assert(compareVersions(version,prior.version)>0&&compareVersions(SYSTEM_VERSION,prior.displayVersion)>0);
for(const file of ['administracion.html','index.html','agenda.webmanifest','manifest.webmanifest'])assert(read(file).includes(SYSTEM_VERSION),'Versión visible en '+file);
for(const [file,hash]of Object.entries(PROTECTED_MODULES))assert.equal(sha(fs.readFileSync(file)),hash,file);
assert(read('assets/vendor/xlsx-0.20.3.min.js').includes('0.20.3'));
const sdk=new Set(all.filter(f=>/\.(?:js|html)$/.test(f)).flatMap(f=>Array.from(read(f).matchAll(/www\.gstatic\.com\/firebasejs\/([0-9.]+)\//g),m=>m[1])));
assert.equal(sdk.size,1,'Revisar versiones del SDK');
const {sourceFoodRows,bogotaDate}=await import('../js/mobile-record.js');
const {buildAgenda}=await import('../js/agenda-content.js');
const row={'HORARIO AYB':'7:00 AM Café\n9:30 AM\n12:30 PM\n12:30 PM','DESCRIPCION ALIMENTACION':'Café <sencillo>\n\n18 medallones\n2 pollos'};
const pairs=sourceFoodRows(row);
assert.equal(pairs.length,4);assert.equal(pairs[1].description,'');
assert.equal(pairs[2].time,pairs[3].time);assert.equal(pairs[3].description,'2 pollos');
assert.deepEqual(sourceFoodRows({'HORARIO AYB':'7:00 AM\n9:00 AM','DESCRIPCION ALIMENTACION':'\nFruta'}).map(x=>x.description),['','Fruta']);
const copy=buildAgenda(row,{sourceServices:true});
assert.equal(copy.html.match(/<tr style/g)?.length,4);assert(copy.html.includes('&lt;sencillo&gt;'));
assert(copy.text.includes('12:30 PM\t18 medallones\n12:30 PM\t2 pollos'));
assert.equal(bogotaDate(Date.parse('2027-01-01T04:59:59Z')),'2026-12-31');
assert.equal(bogotaDate(Date.parse('2027-01-01T05:00:00Z')),'2027-01-01');
const model=await import('../js/presentation-model.js');
for(let month=1;month<=12;month++)assert.equal(model.season(model.initial(),'2026-'+String(month).padStart(2,'0')+'-15').month,month);
const seasons=model.initial(),day='2026-12-20';
const {landscape,decoration}=await import('../js/season-art.js');
assert.deepEqual(seasons.seasons.map(x=>x.name),['Nuevos comienzos','Amistad','Renacer','Abril en flor','Gratitud','Mitad de año','Encuentros','Vientos de agosto','Amor y Amistad','Halloween','Luces de noviembre','Navidad']);
for(const item of seasons.seasons){
 const svg=landscape(item.month);
 assert(svg.includes('season-scene')&&!/undefined|NaN|<script|href=/i.test(svg));
 assert.equal(decoration(item.month,'none'),'');
}
const statuses=()=>seasons.seasons.map(s=>model.seasonStatus(seasons,s,day));
assert.equal(statuses().filter(v=>v==='Activa ahora').length,1);
assert.equal(statuses()[11],'Activa ahora');
seasons.mode='scheduled';Object.assign(seasons.seasons[0],{start:'2026-12-25',end:'2027-01-02'});
assert.equal(statuses()[0],'Programada');
seasons.seasons[0].active=false;assert.equal(statuses()[0],'Desactivada');
seasons.mode='manual';seasons.chosen=4;
assert.equal(statuses()[3],'Activa ahora');assert.equal(statuses()[11],'Disponible');
assert.equal(model.seasonView({month:2,name:'Personal',title:'Personal'}).name,'Personal');
assert.equal(model.nextBirthday('02-29','2026-05-12'),'2028-02-29');
assert(!read('index.html').includes('data-rp-card="admin"'));
assert(read('js/update-safety.js').includes('beforeprint')&&read('js/update-safety.js').includes('afterprint'));
assert(read('js/pwa-release.js').includes('confirmed:offer.digest')&&read('js/pwa-release.js').includes('await allClear()'));
const worker=read('sw.js');
assert(worker.includes('RPT_RELEASE_INSPECT')&&worker.includes('RPT_RELEASE_RECHECK')&&worker.includes('await releaseMatches()'));
assert(!worker.includes('await caches.delete(name)'));
const updater=read('js/pwa-release.js');
assert(updater.includes('CHECK_INTERVAL=30000')&&updater.includes('startPolling(CHECK_INTERVAL-elapsed)')&&updater.includes('checkUpdate(false,true);'));
console.log('Verificación correcta',SYSTEM_VERSION,version,assets.length,'recursos,',links,'referencias,',js,'scripts, SDK',[...sdk][0]);
