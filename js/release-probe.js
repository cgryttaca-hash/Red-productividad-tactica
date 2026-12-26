export function compareVersions(left,right){
 const a=String(left).split('.').map(Number),b=String(right).split('.').map(Number);
 if(a.length!==3||b.length!==3||[...a,...b].some(n=>!Number.isSafeInteger(n)||n<0))throw Error('El número de versión no es válido.');
 for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i]?1:-1;
 return 0;
}
export async function readPublishedRelease(base=document.baseURI){
 const url=new URL('release.json',base);
 // La URL cambia por intervalo para evitar un descriptor atrasado en una caché intermedia.
 url.searchParams.set('__rpt_check',Math.floor(Date.now()/30000));
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetch(url,{cache:'no-store',credentials:'same-origin',signal:controller.signal});
  if(!response.ok||response.redirected||/text\/html/i.test(response.headers.get('Content-Type')||''))throw Error('No se pudo consultar el descriptor publicado.');
  const value=await response.json();
  if(!/^\d+\.\d+\.\d+$/.test(value.version)||!Array.isArray(value.assets)||!value.assets.length||!/^[a-f0-9]{64}$/.test(value.digest))throw Error('La publicación no tiene un descriptor válido.');
  const paths=new Set();
  for(const item of value.assets){
   if(typeof item.path!=='string'||!item.path||item.path.startsWith('/')||item.path.split('/').some(part=>part==='..'||part==='.')||/[?#:\\]/.test(item.path)||paths.has(item.path)||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('La publicación contiene recursos inválidos o repetidos.');
   paths.add(item.path);
  }
  const bytes=new TextEncoder().encode(JSON.stringify({version:value.version,assets:value.assets}));
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
  if(digest!==value.digest)throw Error('La publicación no superó la verificación de su descriptor.');
  return value;
 }finally{clearTimeout(timer);}
}
