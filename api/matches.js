import {db} from 'hatchable';
import {permission,canRead,prepare,compare,audit,docCode,validId,granted} from 'lib/guardiao.js';
export const access='user';
export const methods=['GET'];
function item(r,who,score,allow=false){
 const own=canRead(r,who);
 return {id:r.id,title:own?r.title:docCode(r.id),author:own?r.author:'Identidade protegida',advisor:own?r.advisor:'Orientação restrita',words:own?r.word_count:null,refs:own?r.refs_excluded:null,score,canDownload:own||allow,restricted:!own};
}
export default async function(req,res){
 res.setHeader('Cache-Control','no-store');const who=await permission(req,res);if(!who)return;
 const coord=who.role==='coordenador',id=String(req.query?.id||''),a=String(req.query?.a||''),b=String(req.query?.b||'');
 if(id||a||b){
  let pairId=null,checked_at=new Date().toISOString(),ids;
  if(id){
   if(!validId(id))return res.status(400).json({error:'Identificador inválido.'});
   const {rows}=await db.query('SELECT m.id,m.low_id,m.high_id,m.checked_at FROM guardiao_matches m JOIN guardiao_docs a ON a.id=m.low_id JOIN guardiao_docs b ON b.id=m.high_id WHERE m.id=$1 AND ($2::boolean OR a.submitter_id=$3 OR b.submitter_id=$3)',[id,coord,who.id]);
   if(!rows.length)return res.status(404).json({error:'Comparação não localizada.'});
   pairId=rows[0].id;ids=[String(rows[0].low_id),String(rows[0].high_id)];checked_at=rows[0].checked_at;
  }else{
   if(!validId(a)||!validId(b)||a===b)return res.status(400).json({error:'Selecione dois documentos diferentes.'});
   ids=[a,b];
  }
  const {rows}=await db.query('SELECT id,title,author,advisor,submitter_id,body,word_count,refs_excluded,sha FROM guardiao_docs WHERE id IN ($1,$2) AND ($3::boolean OR $4::boolean OR submitter_id=$5)',[...ids,coord,!!pairId,who.id]);
  if(rows.length!==2)return res.status(404).json({error:'Comparação não localizada.'});
  const docA=rows.find(r=>String(r.id)===ids[0]),docB=rows.find(r=>String(r.id)===ids[1]);
  const ownA=canRead(docA,who),ownB=canRead(docB,who);
  if(!ownA&&!ownB||!pairId&&(!ownA||!ownB))return res.status(404).json({error:'Comparação não localizada.'});
  const full=ownA&&ownB,score=compare(prepare(docA.body),prepare(docB.body),true);
  const evidence=full?score.evidence:score.evidence.slice(0,3).map(e=>({words:e.words,a:ownA?e.a.split(/\s+/).slice(0,40).join(' '):null,b:ownB?e.b.split(/\s+/).slice(0,40).join(' '):null}));
  const foreign=ownA?docB:docA,restricted=!full,allow=restricted&&await granted(who,foreign.id);
  let review=null;
  if(restricted&&pairId){const r=await db.query('SELECT id,status,expires_at,(expires_at>now()) AS valid FROM guardiao_review_requests WHERE match_id=$1 AND requester_id=$2',[pairId,who.id]);review=r.rows[0]||null}
  await audit(who,'relatorio_consultado',pairId||ids.join(':'));
  return res.json({pair:{id:pairId,checked_at,identical:docA.sha===docB.sha,a:item(docA,who,score.a,!ownA&&allow),b:item(docB,who,score.b,!ownB&&allow),evidence,restricted,review,canRequest:restricted&&!!pairId&&!allow&&(!review||review.status!=='pending')}});
 }
 const {rows}=await db.query(`SELECT m.id,m.low_id,m.high_id,m.low_score,m.high_score,m.identical,m.checked_at,
 (lower(trim(a.advisor))<>lower(trim(b.advisor))) AS cross,
 CASE WHEN $1::boolean OR a.submitter_id=$2 THEN a.title END AS a_title,
 CASE WHEN $1::boolean OR a.submitter_id=$2 THEN a.author END AS a_author,
 CASE WHEN $1::boolean OR a.submitter_id=$2 THEN a.advisor END AS a_advisor,
 CASE WHEN $1::boolean OR b.submitter_id=$2 THEN b.title END AS b_title,
 CASE WHEN $1::boolean OR b.submitter_id=$2 THEN b.author END AS b_author,
 CASE WHEN $1::boolean OR b.submitter_id=$2 THEN b.advisor END AS b_advisor
 FROM guardiao_matches m JOIN guardiao_docs a ON a.id=m.low_id JOIN guardiao_docs b ON b.id=m.high_id
 WHERE $1::boolean OR a.submitter_id=$2 OR b.submitter_id=$2 ORDER BY m.identical DESC,GREATEST(m.low_score,m.high_score) DESC LIMIT 1000`,[coord,who.id]);
 for(const r of rows){for(const x of ['a','b'])if(r[x+'_title']===null){r[x+'_title']=docCode(x==='a'?r.low_id:r.high_id);r[x+'_author']='Identidade protegida';r[x+'_advisor']='Orientação restrita'}}
 await audit(who,'resultados_consultados');return res.json({matches:rows});
}