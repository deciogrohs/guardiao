import { permission,manage } from 'lib/guardiao.js';
export const access='user';
export const methods=['GET','POST'];
export default async function(req,res){res.setHeader('Cache-Control','no-store');const who=await permission(req,res);if(!who)return;if(who.role!=='coordenador')return res.status(403).json({error:'Apenas a coordenação.'});return manage(req,res,who)}