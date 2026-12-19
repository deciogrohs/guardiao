import { permission } from 'lib/guardiao.js';
export const access='user';
export const methods=['GET'];
export default async function(req,res){res.setHeader('Cache-Control','no-store');const who=await permission(req,res);if(who)res.json({person:who})}