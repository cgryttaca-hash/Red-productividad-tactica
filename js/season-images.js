import {photo} from './presentation-model.js';
import {META_COLLECTION} from './firebase-config.js';
import {getSDK} from './maintenance-client.js';
const memory=new Map(),inflight=new Map(),allowed=id=>/^[a-f0-9]{64}$/.test(id);
const address=id=>new URL('../__season_media/'+id,import.meta.url).href;
async function cache(){try{return await caches.open('rpt-season-photos-v1')}catch{return null}}
async function digest(value){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function splitImages(value){
 const config=structuredClone(value),writes=new Map();
 for(const s of config.seasons){
  if(!photo(s.image))continue;
  const key=await digest(s.image);
  writes.set(key,s.image);s.imageRef=key;s.image='';
 }
 return {config,writes};
}
export function writeImages(tx,sdk,writes){
 for(const [key,image] of writes)tx.set(sdk.fireMod.doc(sdk.db,META_COLLECTION,'rpt_arte_'+key),{image});
}
async function load(id){
 const bucket=await cache();
 try{const match=await bucket?.match(address(id));if(match){const src=await match.text();if(photo(src)&&await digest(src)===id)return src}}catch{}
 if(!navigator.onLine)return '';
 const sdk=await getSDK(),f=sdk.fireMod;
 const result=await f.getDocFromServer(f.doc(sdk.db,META_COLLECTION,'rpt_arte_'+id));
 const src=photo(result.data()?.image);
 if(!src||await digest(src)!==id)return '';
 if(bucket)try{
  await bucket.put(address(id),new Response(src));
  const files=await bucket.keys();
  for(const file of files.slice(0,-28))await bucket.delete(file);
 }catch{}
 return src;
}
export async function resolveImage(season){
 const src=photo(season?.image),id=season?.imageRef;
 if(src)return src;if(!allowed(id))return '';
 if(memory.has(id))return memory.get(id);
 if(!inflight.has(id))inflight.set(id,load(id).then(s=>{
  if(s)memory.set(id,s);
  if(memory.size>16)memory.delete(memory.keys().next().value);
  return s;
 }).catch(()=>'').finally(()=>inflight.delete(id)));
 return inflight.get(id);
}
export function placeImage(el,s){
 const source=s?.imageRef||s?.image||'';
 if(source&&el.seasonSource===source&&!el.hidden)return;
 el.seasonSource=source;
 const ticket=Symbol();el.seasonTicket=ticket;
 el.hidden=true;el.removeAttribute('src');
 if(!s?.imageRef&&!s?.image)return;
 resolveImage(s).then(src=>{
  if(ticket!==el.seasonTicket||!src)return;
  el.decoding='async';el.src=src;el.hidden=false;
 });
}
