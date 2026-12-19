import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';

const fulltext = Array.from({length:12}, (_,i)=>'Texto sintético para análise de coincidências no ambiente de teste '+i).join(' ');
const own={id:'1',title:'Primeiro texto fictício',author:'Autor fictício A',advisor:'Orientador fictício A',submitter_id:'A',body:fulltext,sha:'simulado',word_count:120,refs_excluded:false};
const other={...own,id:'2',title:'Título fictício de acesso restrito',author:'Autor fictício B',advisor:'Orientador fictício B',submitter_id:'B'};
const rows=[own,other];
let actor='A',role='orientador';
const db={
 async query(sql,params){
   if(sql.includes('SELECT role FROM'))return {rows:[{role}]};
   if(sql.includes('SELECT m.id,m.low_id,m.high_id,m.checked_at')){
      assert.match(sql,/a\.submitter_id=\$3 OR b\.submitter_id=\$3/);
      return {rows:actor==='C'?[]:[{id:'9',low_id:'1',high_id:'2',checked_at:'2026-01-01T00:00:00Z'}]};
   }
   if(sql.includes('SELECT id,title,author,advisor,submitter_id,body'))return {rows:rows.filter(r=>params.slice(0,2).includes(r.id)&&(params[2]||params[3]||r.submitter_id===params[4]))};
   if(sql.includes('SELECT 1 FROM guardiao_review_requests')||sql.includes('SELECT id,status,expires_at'))return {rows:[]};
   if(sql.includes('INSERT INTO guardiao_audit'))return {rows:[]};
   if(sql.includes('SELECT object_key,filename,submitter_id'))return {rows:[other]};
   throw Error('Consulta não simulada: '+sql);
 }
};
globalThis.__guardiaoMock={db,storage:{get:async()=>{throw Error('PDF de terceiro não deve ser recuperado')}}};
const dataURL=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const libSrc=await readFile(new URL('../lib/guardiao.js',import.meta.url),'utf8');
const libURL=dataURL(libSrc.replace("import { db } from 'hatchable';","const {db}=globalThis.__guardiaoMock;"));
async function loadRoute(name){
 const src=await readFile(new URL('../api/'+name+'.js',import.meta.url),'utf8');
 return (await import(dataURL(src.replace(/import \{([^}]+)\} from 'hatchable';/,'const {$1}=globalThis.__guardiaoMock;').replaceAll("'lib/guardiao.js'",JSON.stringify(libURL))))).default;
}
const matches=await loadRoute('matches'), original=await loadRoute('original');
const req=(query)=>({user:{id:actor,email:actor+'@example.invalid'},query,method:'GET'});
const response=()=>({statusCode:200,data:null,setHeader(){},status(n){this.statusCode=n;return this},json(v){this.data=v;return this}});
test('par entre orientadores preserva coincidência e pseudonimiza o documento alheio',async()=>{actor='A';role='orientador';const r=response();await matches(req({id:'9'}),r);assert.equal(r.statusCode,200);assert.equal(r.data.pair.a.score,100);assert.equal(r.data.pair.b.score,100);assert.equal(r.data.pair.b.title,'TCC-000002');assert.equal(r.data.pair.b.canDownload,false);assert.ok(r.data.pair.evidence.every(e=>e.b===null));assert.ok(!JSON.stringify(r.data).includes(other.title));});
test('consulta manual direta de PDF alheio não é autorizada',async()=>{actor='A';role='orientador';const r=response();await matches(req({a:'1',b:'2'}),r);assert.equal(r.statusCode,404);});
test('orientador sem vínculo com par recebe 404',async()=>{actor='C';role='orientador';const r=response();await matches(req({id:'9'}),r);assert.equal(r.statusCode,404);});
test('download do PDF de terceiro sem autorização não acessa armazenamento',async()=>{actor='A';role='orientador';const r=response();await original(req({id:'2'}),r);assert.equal(r.statusCode,404);});
test('coordenação vê relatório completo na simulação',async()=>{actor='A';role='coordenador';const r=response();await matches(req({id:'9'}),r);assert.equal(r.statusCode,200);assert.equal(r.data.pair.b.title,other.title);assert.equal(r.data.pair.b.canDownload,true);});
