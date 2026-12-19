import {db,storage} from 'hatchable';
import {permission,audit,validId,docCode} from 'lib/guardiao.js';
export const access='user';
export const methods=['GET','POST'];
export default async function(req,res){
 res.setHeader('Cache-Control','no-store');
 const who=await permission(req,res);if(!who)return;
 const coord=who.role==='coordenador';
 if(req.method==='GET'){
  if(!coord)return res.status(403).json({error:'Apenas a coordenação pode consultar registros de auditoria.'});
  const {rows:requests}=await db.query('SELECT r.id,r.match_id,r.requester_email,r.foreign_doc_id,r.status,r.created_at,r.decided_at,r.expires_at,(r.expires_at>now()) AS valid,d.title AS target_title FROM guardiao_review_requests r JOIN guardiao_docs d ON d.id=r.foreign_doc_id ORDER BY r.created_at DESC LIMIT 200');
  const {rows:events}=await db.query('SELECT id,actor_id,action,target,created_at FROM guardiao_audit ORDER BY id DESC LIMIT 200');
  await audit(who,'auditoria_consultada');
  return res.json({requests,events});
 }
 const b=req.body||{},id=String(b.id||'');
 if(!validId(id))return res.status(400).json({error:'Identificador inválido.'});
 if(b.action==='request'){
  if(coord)return res.status(400).json({error:'A coordenação já possui acesso institucional.'});
  const {rows}=await db.query('SELECT m.id,CASE WHEN a.submitter_id=$2 THEN b.id ELSE a.id END AS foreign_doc_id FROM guardiao_matches m JOIN guardiao_docs a ON a.id=m.low_id JOIN guardiao_docs b ON b.id=m.high_id WHERE m.id=$1 AND ((a.submitter_id=$2 AND b.submitter_id<>$2) OR (b.submitter_id=$2 AND a.submitter_id<>$2))',[id,who.id]);
  if(!rows.length)return res.status(404).json({error:'Comparação não localizada.'});
  const r=rows[0];
  await db.query("INSERT INTO guardiao_review_requests(match_id,requester_id,requester_email,foreign_doc_id) VALUES($1,$2,$3,$4) ON CONFLICT(match_id,requester_id) DO UPDATE SET status='pending',created_at=now(),decided_at=NULL,expires_at=NULL WHERE guardiao_review_requests.status IN ('denied','revoked') OR (guardiao_review_requests.status='approved' AND guardiao_review_requests.expires_at<=now())",[id,who.id,who.email,r.foreign_doc_id]);
  await audit(who,'acesso_excepcional_solicitado',id);
  return res.json({ok:true});
 }
 if(!coord)return res.status(403).json({error:'Apenas a coordenação pode realizar esta operação.'});
 if(['approved','denied','revoked'].includes(b.action)){
  const {rows}=await db.query("UPDATE guardiao_review_requests SET status=$1,decided_at=now(),expires_at=CASE WHEN $1='approved' THEN now()+interval '24 hours' ELSE NULL END WHERE id=$2 AND (status='pending' OR ($1='revoked' AND status='approved')) RETURNING id",[b.action,id]);
  if(!rows.length)return res.status(404).json({error:'Solicitação não encontrada ou já decidida.'});
  await audit(who,'acesso_excepcional_'+b.action,id);return res.json({ok:true});
 }
 if(b.action==='remove'){
  if(b.confirm!==docCode(id)||b.authorized!==true)return res.status(400).json({error:'Confirme o código e a autorização de descarte.'});
  const {rows}=await db.query('SELECT id,object_key FROM guardiao_docs WHERE id=$1',[id]);if(!rows.length)return res.status(404).json({error:'Documento não localizado.'});
  await audit(who,'descarte_iniciado',id);
  await storage.del(rows[0].object_key);
  await db.transaction([
   {sql:'DELETE FROM guardiao_review_requests WHERE foreign_doc_id=$1 OR match_id IN (SELECT id FROM guardiao_matches WHERE low_id=$1 OR high_id=$1)',params:[id]},
   {sql:'DELETE FROM guardiao_matches WHERE low_id=$1 OR high_id=$1',params:[id]},
   {sql:'DELETE FROM guardiao_docs WHERE id=$1',params:[id]},
   {sql:'INSERT INTO guardiao_audit(actor_id,action,target) VALUES($1,$2,$3)',params:[who.id,'descarte_concluido',id]}
  ]);
  return res.json({ok:true});
 }
 return res.status(400).json({error:'Operação desconhecida.'});
}