import {leave,grant} from './cloud.js';
export const getSession=()=>window.RPTNavigation?.session();
export const isAuthenticated=()=>!!getSession();
export const logout=()=>leave();
export async function verifyAdministratorPassword(password){
 if(!window.RPT?.state?.me.root)return false;
 await grant(password,window.RPT.state.locked);
 return true;
}