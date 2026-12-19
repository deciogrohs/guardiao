import { manage } from 'lib/guardiao.js';
export const access='admin';
export const methods=['GET','POST'];
export default async function(req,res){res.setHeader('Cache-Control','no-store');return manage(req,res)}