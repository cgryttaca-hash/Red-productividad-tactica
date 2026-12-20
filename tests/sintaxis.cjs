const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const files=fs.readdirSync(root,{recursive:true}).filter(n=>!/(^|[\\/])(node_modules|dist|artifacts|vendor)([\\/]|$)/.test(n)&&/\.[cm]?js$/.test(n));
for(const n of files){
 const src=fs.readFileSync(path.join(root,n),'utf8');
 if(n.endsWith('.cjs')||n.includes('functions')&&!n.endsWith('.mjs'))new vm.Script(src,{filename:n});
 else new vm.SourceTextModule(src,{identifier:n});
}
const publicDir=path.join(root,'dist');
for(const n of fs.readdirSync(publicDir,{recursive:true})){
 if(!/\.(js|css|html?|json|webmanifest)$/.test(n)||n.includes('vendor'))continue;
 const src=fs.readFileSync(path.join(publicDir,n),'utf8');
 assert(!/whatsapp|wa\.me\/|minuta.share|minuta_compartir/i.test(src),n);
 if(!n.endsWith('console.js')&&!n.endsWith('gate.js'))assert(!/ctrl\s*\+\s*q/i.test(src),n);
}
console.log(files.length,'archivos JS con sintaxis válida. Publicación sin la integración de mensajería anterior.');
