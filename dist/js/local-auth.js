// Adaptador de compatibilidad: la autorización se valida en el servidor.
import {prepare,getSession,login,logout,elevate,request,recover} from './core/enterprise-api.js';
export {getSession,login,logout};
export const ensureDefaultAdmin=prepare;
export const isAuthenticated=()=>Boolean(getSession());
export const verifyAdministratorPassword=async password=>{await elevate(password);return true;};
export const listUsers=async()=>((await request('/users')).users).map(user=>({...user,id:user.uid}));
export const createUser=value=>request('/users',{method:'POST',body:value});
export const updateUser=(id,value)=>request('/users/'+encodeURIComponent(id),{method:'PATCH',body:value});
export const changePassword=async id=>{const user=(await listUsers()).find(item=>item.id===id);if(!user)throw Error('Cuenta no encontrada.');return recover(user.email);};
export const deleteUser=id=>updateUser(id,{active:false});
export const getDefaultCredentials=()=>null;
export const resetDefaultAdmin=async()=>{throw Error('Recupera el acceso desde Firebase Authentication. No existe contraseña predeterminada.');};
