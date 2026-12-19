'use strict';
const {createHash} = require('node:crypto');

const views = new Map([['eventos','events'], ['agenda','events'], ['minuta','minuta']]);
const fields = ['fechaISO','empresa','escenario','horarioEvento','acomodacion','cantidadPersonas',
  'modalidadServicio','medioPago','horarioAyB','descripcionAlimentacion'];
const detail = ['estado','observacion','desarrolloActividad','ubicacionAlimentacion','observacionAlimentacion'];
function fault(status) { return Object.assign(new Error('Consulta no disponible'), {status}); }
function grants(profile) {
  if (profile?.active !== true) throw fault(403);
  const permissions = new Set(Array.isArray(profile.permissions) ? profile.permissions : []);
  if (['superadmin','admin','operator','viewer'].includes(profile.role)) {
    permissions.add('events.read');
    permissions.add('minuta.read');
    if (profile.role !== 'viewer') {
      permissions.add('events.export');
      permissions.add('minuta.export');
    }
  }
  return Object.fromEntries([...views].filter(([,p]) => permissions.has(p+'.read'))
    .map(([view,p]) => [view, {share:permissions.has(p+'.export')}]));
}
function project(rows, view) {
  const seen = new Set();
  const projected = [];
  for (const row of rows) {
    if (view === 'minuta' && /CANCEL/i.test(Object.values(row).join(' '))) continue;
    const key = createHash('sha256').update(JSON.stringify([row.id,row.hojaOrigen,row.filaOrigen,
      ...fields.map(k=>row[k]),...detail.map(k=>row[k]),row.foodGroups])).digest('hex');
    if (seen.has(key)) continue;
    seen.add(key);
    const result = {key};
    for (const name of (view === 'minuta' ? fields : fields.concat(detail))) {
      if (typeof row[name] === 'string' || typeof row[name] === 'number') result[name]=row[name];
    }
    if (Array.isArray(row.foodGroups)) result.foodGroups=row.foodGroups
      .filter(g=>typeof g?.schedule==='string' && typeof g.description==='string')
      .map(({schedule,description})=>({schedule,description}));
    projected.push(result);
  }
  return projected;
}
async function published(db, tx) {
  const meta = (await tx.get(db.doc('eventos_meta/publicacion'))).data();
  if (!meta || (meta.chunkCount===undefined && meta.schemaVersion!==6)) {
    const snapshot=await tx.get(db.collection('eventos_publicos'));
    return snapshot.docs.map(doc=>({...doc.data(),id:doc.id}));
  }
  if (!Number.isSafeInteger(meta.count) || meta.count<0 || !Number.isSafeInteger(meta.chunkCount) ||
    meta.chunkCount<0 || meta.chunkCount>meta.count || (meta.chunkHashes!==undefined && (!Array.isArray(meta.chunkHashes) || meta.chunkHashes.length!==meta.chunkCount))) throw fault(503);
  const refs=Array.from({length:meta.chunkCount},(_,i)=>db.doc('eventos_meta/agenda_chunk_'+String(i).padStart(4,'0')));
  const blocks=refs.length ? await tx.getAll(...refs) : [];
  const rows=blocks.flatMap((doc,i)=>{
    const block=doc.data();
    if (!Array.isArray(block?.events) || block.dataHash!==meta.dataHash || (meta.chunkHashes && block.chunkHash!==meta.chunkHashes[i])) throw fault(503);
    return block.events;
  });
  if (rows.length!==meta.count) throw fault(503);
  return rows;
}
function handler({auth,db}) {
  return async (req,res)=>{
    res.set('Cache-Control','private, no-store, max-age=0');
    try {
      if (req.method!=='GET') throw fault(405);
      const token=/^Bearer ([^\s]+)$/.exec(req.get('Authorization')||'');
      if (!token) throw fault(401);
      let user;
      try {user=await auth.verifyIdToken(token[1],true);} catch {throw fault(401);}
      if (!user.uid || !user.firebase?.sign_in_provider || user.firebase.sign_in_provider==='anonymous') throw fault(403);
      const view=req.query.view||'session';
      if (view!=='session'&&!views.has(view)) throw fault(400);
      const result=await db.runTransaction(async tx=>{
        const allowed=grants((await tx.get(db.doc('rpt_users/'+user.uid))).data());
        if (!Object.keys(allowed).length) throw fault(403);
        if (view==='session') return {views:allowed};
        if (!allowed[view]) throw fault(403);
        if (req.query.share && !allowed[view].share) throw fault(403);
        const rows=project(await published(db,tx),view);
        if (req.query.share) {
          const record=rows.find(r=>r.key===req.query.share);
          if(!record) throw fault(404);
          return {record};
        }
        return {rows,share:allowed[view].share};
      },{readOnly:true});
      res.status(200).json(result);
    } catch (error) {
      const status=[400,401,403,404,405,503].includes(error.status)?error.status:503;
      res.status(status).json({error:status===403?'Acceso no autorizado':status===401?'Inicia sesión':'Consulta no disponible'});
    }
  };
}
module.exports={handler};
