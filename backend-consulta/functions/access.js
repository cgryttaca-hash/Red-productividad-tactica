'use strict';
const {permissionSet,active,pageState}=require('./policy');
const catalog=require('./permissions.json');
const owner=require('./version.json').owner;
async function access(db,claims,reader=db,deviceTime){
 const now=Date.now(),uid=claims.uid;
 if(!uid||(!deviceTime&&claims.firebase?.sign_in_provider!=='password'))return null;
 const [account,control,old]=await reader.getAll(db.doc('rpt_users/'+uid),db.doc('rpt_control/system'),db.doc('eventos_meta/mantenimiento'));
 const user=account.data()||{},cfg=control.data()||{};
 cfg.legacy=old.data()||{};
 const root=uid===owner;
 if(user.mustChange||!root&&(!user.active||user.approved!==true)||active(cfg.lock,now)||(deviceTime||claims.auth_time*1000)<=Math.max(user.after||0,cfg.afterAll||0))return null;
 const rights=permissionSet(user,cfg,catalog);
 const can=k=>(root||rights.includes(k))&&pageState(cfg,k)==='open';
 const site=user.site?cfg.sites?.find(s=>s.id===user.site&&s.active):null;
 if(user.site&&!site)return null;
 const matches=row=>!site||[row?.escenario,row?.sede].some(x=>String(x||'').trim().toLowerCase()===site.match);
 return {can,matches};
}
module.exports={access};
