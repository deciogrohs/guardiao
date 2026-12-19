import {db} from 'hatchable';
import {permission,scanDocument,canRead,audit,validId} from 'lib/guardiao.js';
export const access='user';
export const methods=['POST'];
export default async function(req,res){res.setHeader('Cache-Control','no-store');const who=await permission(req,res);if(!who)return;let id=String(req.body?.id||'');if(!validId(id))return res.status(400).json({error:'Identificador inválido.'});const {rows}=await db.query('SELECT id,body,sha,submitter_id FROM guardiao_docs WHERE id=$1',[id]);if(!rows.length||!canRead(rows[0],who))return res.status(404).json({error:'Documento não encontrado.'});await audit(who,'varredura_solicitada',id);const scan=await scanDocument(rows[0]);return res.json({scan})}