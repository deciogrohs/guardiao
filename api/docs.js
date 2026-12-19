import {db,storage} from 'hatchable';
import {Buffer} from 'node:buffer';
import crypto from 'node:crypto';
import {permission,audit,clean,stripRefs,prepare,scanDocument,META,MAX_BYTES,MAX_TEXT,MIN_WORDS} from 'lib/guardiao.js';
export const access='user';
export const methods=['GET','POST'];
export default async function(req,res){
 res.setHeader('Cache-Control','no-store');const who=await permission(req,res);if(!who)return;
 if(req.method==='GET'){
  const all=who.role==='coordenador';
  const {rows}=await db.query('SELECT '+META.replace(',submitter_email','')+', (submitter_id=$1) AS mine, true AS can_download FROM guardiao_docs WHERE submitter_id=$1 OR $2::boolean ORDER BY id DESC LIMIT 1000',[who.id,all]);
  await audit(who,'acervo_consultado');const total=await db.query('SELECT count(*)::int AS n FROM guardiao_docs');
  return res.json({docs:rows,total:total.rows[0].n});
 }
 if(req.body?.authorized!==true||req.body?.testOnly!==true)return res.status(400).json({error:'Ambiente piloto: confirme que o material é fictício e que leu o aviso de tratamento.'});
 const b=req.body||{},title=clean(b.title),author=clean(b.author),advisor=clean(b.advisor),cohort=clean(b.cohort,100),status=clean(b.status,50),filename=clean(b.filename,180).split(/[\\/]/).pop();
 if(!title||!author||!advisor||!filename||!['Em avaliação','Defendido','Versão final','Arquivo histórico'].includes(status))return res.status(400).json({error:'Preencha título, estudante, orientador e situação.'});
 if(!/\.pdf$/i.test(filename||'')||typeof b.file!=='string'||b.file.length>Math.ceil(MAX_BYTES/3)*4+8||typeof b.text!=='string'||b.text.length>MAX_TEXT)return res.status(400).json({error:'Envie PDF de até 5 MB, com até 400 mil caracteres extraídos.'});
 let bytes;try{bytes=Buffer.from(b.file,'base64')}catch{return res.status(400).json({error:'Arquivo inválido.'})}
 if(!bytes.length||bytes.length>MAX_BYTES||bytes.subarray(0,5).toString()!=='%PDF-')return res.status(400).json({error:'PDF inválido ou superior a 5 MB.'});
 const cleaned=stripRefs(b.text),n=prepare(cleaned.body).words.length;
 if(n<MIN_WORDS)return res.status(422).json({error:'Menos de 80 palavras extraídas. Converta páginas digitalizadas com OCR antes de importar.'});
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 const key='tcc/'+crypto.randomUUID()+'.pdf';await storage.put(key,bytes,'application/pdf');
 let row;
 try{
  const result=await db.query('INSERT INTO guardiao_docs(submitter_id,submitter_email,title,author,advisor,cohort,status,filename,object_key,bytes,sha,body,word_count,refs_excluded,test_confirmed_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,now()) RETURNING id,body,sha',[who.id,who.email,title,author,advisor,cohort,status,filename,key,bytes.length,hash,cleaned.body,n,cleaned.refs]);row=result.rows[0];
 }catch(e){try{await storage.del(key)}catch{}throw e}
 await audit(who,'tcc_registrado',row.id);
 try{const scan=await scanDocument(row);return res.status(201).json({id:row.id,words:n,refs_excluded:cleaned.refs,scan})}
 catch(e){return res.status(201).json({id:row.id,words:n,warning:'PDF registrado. A varredura não terminou; execute Nova varredura no acervo.'})}
}