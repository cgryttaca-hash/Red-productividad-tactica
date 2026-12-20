import {firebase} from './cloud.js';
const listeners=new Set();
let value={config:{pages:{}},confirmed:false,error:'',checkedAt:null};
export const getState=()=>value;
export const readCache=()=>value.config;
export function subscribe(cb){listeners.add(cb);cb(value);return()=>listeners.delete(cb)}
export async function getSDK(){const sdk=await firebase();return {...sdk,ref:sdk.fireMod.doc(sdk.db,'eventos_meta','mantenimiento')}}
let watch;
function update(config){value={config,confirmed:true,error:'',checkedAt:new Date().toISOString()};listeners.forEach(cb=>cb(value));return config}
export async function refresh(){
 if(!window.RPT?.state?.me.admin)return value.config;
 const {fireMod,ref}=await getSDK();return update((await fireMod.getDocFromServer(ref)).data()||{pages:{}});
}
export async function connect(){
 if(!window.RPT?.state?.me.admin)return value.config;
 const {fireMod,ref}=await getSDK();
 if(!watch)watch=fireMod.onSnapshot(ref,s=>{if(!s.metadata.fromCache&&!s.metadata.hasPendingWrites)update(s.data()||{pages:{}})},()=>{watch=null;value.confirmed=false;value.error='Sin conexión con Firebase.';listeners.forEach(cb=>cb(value))});
 await refresh();
}
window.addEventListener('pagehide',()=>{watch?.();watch=null});
