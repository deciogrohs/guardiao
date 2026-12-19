import { db } from 'hatchable';
export const MAX_BYTES=5*1024*1024, MAX_TEXT=400000, MIN_WORDS=80, K=8;
export function clean(s,n=500){return String(s??'').trim().slice(0,n)}
export function emailOf(s){return clean(s,320).toLowerCase()}
export async function permission(req,res){
 const u=req.user; if(!u||!u.id||!u.email){res.status(401).json({error:'Entre com seu e-mail autorizado.'});return null}
 const {rows}=await db.query('SELECT role FROM guardiao_access WHERE email=$1 AND active=true',[emailOf(u.email)]);
 if(!rows.length){res.status(403).json({error:'Seu acesso está pendente ou foi suspenso. Consulte a coordenação.'});return null}
 return {id:String(u.id),email:emailOf(u.email),role:rows[0].role};
}
export async function audit(who,action,target=''){await db.query('INSERT INTO guardiao_audit(actor_id,action,target) VALUES($1,$2,$3)',[String(who.id||'owner'),action,String(target).slice(0,320)])}
export async function manage(req,res,actor={id:'owner'}){
 if(req.method==='GET'){
  const {rows}=await db.query('SELECT email,role,active,created_at,updated_at FROM guardiao_access ORDER BY active DESC,email');
  return res.json({people:rows});
 }
 const email=emailOf(req.body?.email),role=clean(req.body?.role),active=req.body?.active!==false;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!['orientador','coordenador'].includes(role))return res.status(400).json({error:'Informe um e-mail válido e perfil.'});
 await db.transaction([{sql:'INSERT INTO guardiao_access(email,role,active) VALUES ($1,$2,$3) ON CONFLICT(email) DO UPDATE SET role=EXCLUDED.role,active=EXCLUDED.active,updated_at=now()',params:[email,role,active]},{sql:active?'INSERT INTO invited_users(email) VALUES ($1) ON CONFLICT DO NOTHING':'DELETE FROM invited_users WHERE email=$1',params:[email]},{sql:'INSERT INTO guardiao_audit(actor_id,action,target) VALUES($1,$2,$3)',params:[String(actor.id||'owner'),active?'access_authorized':'access_suspended',email]}]);
 return res.json({ok:true,email,role,active});
}
export function stripRefs(raw){
 const lines=String(raw).replace(/\r\n?/g,'\n').replace(/\u0000/g,'').split('\n');const total=raw.length;
 let offset=0,cut=lines.length;
 for(let i=0;i<lines.length;i++){if(offset>=total*.25&&/^\s*(?:\d+(?:\.\d+)*\.?\s+)?(?:refer[eê]ncias(?:\s+bibliogr[aá]ficas)?|bibliografia|references)\s*[:.]?\s*$/i.test(lines[i])){cut=i;break}offset+=lines[i].length+1}
 return {body:lines.slice(0,cut).join('\n'),refs:cut!==lines.length};
}
function normalize(s){return s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')}
export function prepare(text){
 const matches=Array.from(text.matchAll(/[\p{L}\p{N}]+/gu)), words=matches.map(m=>normalize(m[0])),grams=[];
 for(let i=0;i<=words.length-K;i++)grams.push(words.slice(i,i+K).join(' '));
 return {text,matches,words,grams,set:new Set(grams)};
}
function covers(p,shared){
 let runs=[];for(let i=0;i<p.grams.length;i++)if(shared.has(p.grams[i])){let prev=runs[runs.length-1];if(prev&&i<=prev[1])prev[1]=i+K;else runs.push([i,i+K])}
 const count=runs.reduce((n,r)=>n+r[1]-r[0],0);
 return {runs,count,pct:p.words.length?Math.round(count*10000/p.words.length)/100:0};
}
function excerpt(p,i,len){const start=p.matches[i].index,end=p.matches[i+Math.min(len,70)-1].index+p.matches[i+Math.min(len,70)-1][0].length;return p.text.slice(start,end)+(len>70?' …':'')}
export function compare(a,b,details=false){
 let shared=new Set();const small=a.set.size<b.set.size?a.set:b.set,big=small===a.set?b.set:a.set;
 for(const g of small)if(big.has(g))shared.add(g);
 const x=covers(a,shared),y=covers(b,shared),result={a:x.pct,b:y.pct,matching_words:x.count,evidence:[]};
 if(details&&shared.size){
  const positions=new Map();b.grams.forEach((g,i)=>{if(shared.has(g)&&!positions.has(g))positions.set(g,i)});
  for(const [s,e] of x.runs.sort((r,t)=>(t[1]-t[0])-(r[1]-r[0])).slice(0,12)){
   let j=positions.get(a.grams[s]);if(j===undefined)continue;let len=K;while(s+len<e&&j+len<b.words.length&&a.words[s+len]===b.words[j+len])len++;
   result.evidence.push({words:len,a:excerpt(a,s,len),b:excerpt(b,j,len)});
  }
 }
 return result;
}
export const META="id,title,author,advisor,cohort,status,filename,bytes,word_count,refs_excluded,created_at,last_scan,scanned_count,submitter_email";
export function canRead(row,who){return who.role==='coordenador'||row.submitter_id===who.id}
export async function scanDocument(doc){
 const base=prepare(doc.body);let cursor=0,scanned=0,found=0;
 while(true){
  const {rows}=await db.query('SELECT id,body,sha,word_count FROM guardiao_docs WHERE id>$1 AND id<>$2 ORDER BY id LIMIT 18',[cursor,doc.id]);if(!rows.length)break;
  let stmts=[];
  for(const other of rows){
   cursor=other.id;scanned++;
   let r=compare(base,prepare(other.body));let identical=doc.sha===other.sha;
   if(!r.matching_words&&!identical)continue;
   found++;const ascending=Number(doc.id)<Number(other.id);
   stmts.push({sql:'INSERT INTO guardiao_matches(low_id,high_id,low_score,high_score,matching_words,identical) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(low_id,high_id) DO UPDATE SET low_score=EXCLUDED.low_score,high_score=EXCLUDED.high_score,matching_words=EXCLUDED.matching_words,identical=EXCLUDED.identical,checked_at=now()',params:[ascending?doc.id:other.id,ascending?other.id:doc.id,ascending?r.a:r.b,ascending?r.b:r.a,r.matching_words,identical]});
  }
  if(stmts.length)await db.transaction(stmts);
  if(rows.length<18)break;
 }
 await db.query('UPDATE guardiao_docs SET last_scan=now(),scanned_count=$1 WHERE id=$2',[scanned,doc.id]);
 return {scanned,found};
}

export function docCode(id){return 'TCC-'+String(id).padStart(6,'0')}
export function validId(s){return /^[1-9]\d{0,17}$/.test(String(s))}
export async function granted(who,id){const {rows}=await db.query("SELECT 1 FROM guardiao_review_requests WHERE requester_id=$1 AND foreign_doc_id=$2 AND status='approved' AND expires_at>now() LIMIT 1",[who.id,id]);return rows.length>0}
