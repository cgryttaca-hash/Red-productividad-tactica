import {getSession} from './local-auth.js';
export const NO_CHANGE=Symbol('no-change');
export function currentSession(){return getSession()}
export function isAdministrator(){return !!window.RPT.state?.me?.admin}
export function writable(){return !!(window.isSecureContext&&navigator.onLine&&window.RPT.state?.ok)}
export function readStore(){
 const remote=window.RPT.state.notes||{items:{}};
 return {items:{...remote.items}};
}
export async function transact(key,change){
 if(!currentSession()||!writable())throw Error('Conéctate y valida la sesión antes de guardar.');
 const box=readStore(),result=change(box);if(result===NO_CHANGE)return null;
 const identity=result.identity;
 const expected=readStore().items[identity]?.version||'';
 const {item}=await window.RPT.call('note',{identity,expected,item:box.items[identity]});
 window.RPT.state.notes.items[identity]=item;
 window.dispatchEvent(new CustomEvent('rptLocalStoreChanged',{detail:{key}}));
 return {...result,...item};
}
