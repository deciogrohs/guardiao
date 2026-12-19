import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';

// Teste isolado: substitui somente o SDK de hospedagem por um stub.
// Não acessa o banco ou armazenamento da aplicação.
const original=await readFile(new URL('../lib/guardiao.js',import.meta.url),'utf8');
const code=original.replace("import { db } from 'hatchable';","const db=Object.freeze({});");
assert.notEqual(code,original);
const {prepare,compare,stripRefs,canRead,docCode,validId}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const a='Esta pesquisa fictícia examina atividades de geometria plana e materiais manipuláveis na escola. Os participantes resolvem problemas usando desenhos e discutem as estratégias com seus colegas.';
const b='Uma biblioteca imaginária recebe exemplares sobre astronomia histórica. A coleção descreve estrelas distantes e observações antigas realizadas durante a primavera.';
const c='Em um cenário simulado, uma horta demonstra ciclos naturais e cuidados ambientais. As equipes observam sementes, registram mudanças e propõem formas de irrigação.';
test('texto idêntico produz cobertura de 100% nos dois sentidos',()=>{const r=compare(prepare(a),prepare(a),true);assert.equal(r.a,100);assert.equal(r.b,100);assert.ok(r.evidence.length);});
test('normalização ignora maiúsculas e acentos',()=>{const r=compare(prepare(a),prepare(a.toUpperCase().normalize('NFD').replace(/\p{M}/gu,'')));assert.equal(r.a,100);});
test('textos sintéticos distintos não coincidem em oito palavras',()=>{for(const x of [b,c]){const r=compare(prepare(a),prepare(x));assert.equal(r.a,0);assert.equal(r.b,0);}});
test('alteração de cabeçalho não impede detecção de corpo coincidente',()=>{const r=compare(prepare('Autor fictício A. '+a),prepare('Autoria simulada B. '+a));assert.ok(r.a>70&&r.b>70);});
test('referências bibliográficas são excluídas após parte inicial',()=>{const r=stripRefs(a+'\nReferências\nObra fictícia.');assert.equal(r.refs,true);assert.equal(r.body,a);});
test('orientador não pode ler documento de outro responsável pela regra direta',()=>{const doc={submitter_id:'A'};assert.equal(canRead(doc,{role:'orientador',id:'B'}),false);assert.equal(canRead(doc,{role:'orientador',id:'A'}),true);assert.equal(canRead(doc,{role:'coordenador',id:'C'}),true);});
test('identificação pseudonimizada e validação de id',()=>{assert.equal(docCode('12'),'TCC-000012');assert.equal(validId('12'),true);assert.equal(validId('1 OR 1=1'),false);});
