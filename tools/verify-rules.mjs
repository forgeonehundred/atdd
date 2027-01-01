import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, cpSync, mkdirSync, symlinkSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const require = createRequire(path.join(process.env.ATDD_TOOLS_ROOT || '/Users/alecfokapu/Github/worktrees/pi-atdd/installed', 'package.json'));
let YAML;
try { YAML = require('yaml'); } catch { throw new Error('yaml unavailable: set ATDD_TOOLS_ROOT to a directory containing node_modules/yaml'); }
const read = p => readFileSync(p, 'utf8');
const json = p => JSON.parse(read(p));
const yaml = p => YAML.parse(read(p));
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
const base = '16a72a6708a9bd926ab5da431d758c993ef4a8a0';
const source = [...walk('vendor/atdd-bun/conventions'), ...walk('vendor/atdd-flow/conventions'), ...walk('catalog/pi-atdd/conventions')].filter(p => p.endsWith('.convention.yaml')).map(p => [p, yaml(p)]);
const authored = new Map(source.filter(([p]) => p.startsWith('catalog/')).map(([p, v]) => [v.rule_id, [p, v]]));
const original = new Map(source.map(([p,v]) => [v.rule_id, [p,v]]));
const retired = 'coach.workflow.lifecycle';
const replacementIds = ['coach.collaboration.accountable-delegation','reviewer.inspectability.owner'];
const candidateRepo = process.env.ATDD_TOO6_ROOT || path.join(process.env.HOME,'Github/worktrees/atdd/too-6-retire-flow');
const candidateCommit = 'b78d5b1f2e2f34bd10025ffa3bac5aadbe16be48';
for (const id of replacementIds) { const [profile,area] = id.split('.'); const file=`catalog/pi-atdd/conventions/${profile}/${area}/${id}.convention.yaml`; const value=YAML.parse(execFileSync('git',['-C',candidateRepo,'show',`${candidateCommit}:${file}`],{encoding:'utf8'})); original.set(id,[file,value]); }
const parts = json('conventions/aliases.json').splitPartParents;
const neutrals = walk('conventions-neutral').filter(p => p.endsWith('.json')).map(p => [p, json(p)]);
const skipped = neutrals.filter(([,v]) => parts[v.rule_id] === 'planner.plan.confirm-binds-an-issue').map(([,v]) => v.rule_id);
const neutral = neutrals.filter(([,v]) => !skipped.includes(v.rule_id) && v.rule_id !== retired && !replacementIds.includes(v.rule_id));
const pending = [...authored.keys()].filter(id => id === 'planner.plan.confirm-binds-an-issue' || !neutral.some(([,v]) => v.rule_id === id)).concat(replacementIds).sort();
const ruleFiles = walk('rules').filter(p => p.endsWith('.yaml')).sort();
const records = ruleFiles.map(p => [p,yaml(p)]);
const ids = new Set(records.map(([,v]) => v.rule_id));
assert.equal(ruleFiles.length,407); assert.equal(ids.size,407); assert.equal(skipped.length,2); assert.equal(pending.length,22); assert(!ids.has(retired));
for (const [,v] of neutral) assert(ids.has(v.rule_id),v.rule_id);
for (const id of pending) assert(ids.has(id),id);
assert.equal(neutral.length,385);
const parents = new Set(neutral.map(([,v]) => parts[v.rule_id]).filter(Boolean));
assert.equal(parents.size,14); assert.equal(neutral.filter(([,v]) => parts[v.rule_id]).length,44);
const reachable = new Set([...neutral.map(([,v]) => parts[v.rule_id] || v.rule_id),...pending]);
assert.equal(reachable.size,377); assert.deepEqual([...reachable].sort(),[...original.keys()].filter(id=>id!==retired).sort());
console.log('C1',JSON.stringify({records:ids.size, neutral:neutral.length,parents:parents.size,pending:pending.length,skipped,pendingIds:pending}));
const neutralById = new Map(neutral.map(([,v]) => [v.rule_id,v]));
const count = {both:0,dispositionOnly:0,severityOnly:0,neither:0};
const missingKindStatus = [];
for (const [p,v] of records) {
 const n = neutralById.get(v.rule_id); const s = original.get(parts[v.rule_id] || v.rule_id)?.[1]; assert(s, v.rule_id);
 if (n) { assert.deepEqual(v.core,n.core,p); assert.deepEqual(Object.keys(v).sort(), ['rule_id',...['kind','status'].filter(k=>Object.hasOwn(s,k)),'metadata','core',...(parts[v.rule_id]?['split_of']:[])].sort(),p); for (const k of ['kind','status']) assert.deepEqual(v[k],s[k],`${p}: ${k}`); if (!Object.hasOwn(s,'kind') && !Object.hasOwn(s,'status')) missingKindStatus.push(v.rule_id); }
 else { assert(pending.includes(v.rule_id)); const expected=structuredClone(s); if(expected.metadata) delete expected.metadata.aliases; assert.deepEqual(v,expected,p); }
 assert(!Object.hasOwn(v.metadata||{},'aliases'),`${p}: aliases must be absent`);
 for (const key of ['disposition','severity','introduced_in']) assert.deepEqual(v.metadata?.[key],s.metadata?.[key],`${p}: ${key}`);
 const d=Object.hasOwn(v.metadata||{},'disposition'), sev=Object.hasOwn(v.metadata||{},'severity'); count[d?(sev?'both':'dispositionOnly'):(sev?'severityOnly':'neither')]++;
 assert.deepEqual(YAML.parse(YAML.stringify(v)),v,p);
}
console.log('C2',JSON.stringify({coreEqual:neutral.length,roundTrip:records.length})); console.log('C3',JSON.stringify({...count,missingKindStatus}));
const sources = [yaml('vendor/atdd-bun/relationships.yaml'),yaml('catalog/pi-atdd/relationships.yaml')];
const graph = yaml('relationships.yaml'); const edges = sources.flatMap(g=>g.edges); assert.equal(graph.edges.length,edges.length);
const identity = e => JSON.stringify([e.source_ref,e.target_ref,e.type,e.constraint??'mandatory',e.control??'internal']);
assert.deepEqual(graph.edges.map(identity).sort(), edges.map(identity).sort());
let removed=0;
for(let i=0;i<edges.length;i++){const {origin,...rest}=edges[i]; if(Object.hasOwn(edges[i],'origin'))removed++; assert.deepEqual(graph.edges[i],rest);}
assert(!Object.hasOwn(graph,'graph_id')); assert.deepEqual(new Set(graph.nodes),new Set([...sources.flatMap(g=>g.nodes),...replacementIds]));
const graphOnly=graph.nodes.filter(id=>!ids.has(id)); const rulesOnly=[...ids].filter(id=>!graph.nodes.includes(id));
const sourceIds = new Set(original.keys());
const unresolved = es => es.filter(e=>!sourceIds.has(e.source_ref)||!sourceIds.has(e.target_ref)).map(identity).sort();
const before=unresolved(edges),after=unresolved(graph.edges); assert.deepEqual(before,after);
const splitEdges=edges.filter(e=>parents.has(e.source_ref)||parents.has(e.target_ref)).map(identity);
const selectorHits=walk('selectors').filter(p => [...parents].some(id=>read(p).includes(id)));
console.log('C4',JSON.stringify({edges:edges.length,removedOrigin:removed,removedGraphId:true,unresolvedBefore:before,unresolvedAfter:after,splitEdges,selectorHits,graphOnly,rulesOnly}));
const catalog=json('catalog.json'); assert.match(catalog.sha256,/^[0-9a-f]{64}$/); assert(!('sha256' in catalog.digest));
const hashed=[...ruleFiles,'relationships.yaml']; const hash=createHash('sha256');
for(const p of hashed){const name=Buffer.from(p,'utf8'), data=readFileSync(p), size=Buffer.alloc(8), size2=Buffer.alloc(8); size.writeBigUInt64BE(BigInt(name.length)); size2.writeBigUInt64BE(BigInt(data.length)); hash.update(Buffer.concat([size,name,size2,data]));}
const digest=hash.digest('hex'); assert.equal(digest,catalog.sha256); assert.equal(catalog.rules.count,407);
const treeWalk=d=>readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name)).flatMap(e=>e.isDirectory()?treeWalk(`${d}/${e.name}`):[`${d}/${e.name}`]);
const treeOrder=treeWalk('rules').filter(p=>p.endsWith('.yaml')); const firstDifference=ruleFiles.findIndex((p,i)=>p!==treeOrder[i]); assert.notEqual(firstDifference,-1,'real catalog must exercise flat vs tree order'); console.log('C5',JSON.stringify({digest,files:hashed.length,first:hashed.slice(0,3),last:hashed.slice(-3),flatDiffersFromTree:true,firstDifference:{flat:ruleFiles[firstDifference],tree:treeOrder[firstDifference]}}));
const baseFiles = new Set(execFileSync('git',['ls-tree','-r','--name-only',base],{encoding:'utf8'}).trim().split('\n'));
const names=execFileSync('git',['diff','--name-status',base],{encoding:'utf8'}).trim().split('\n').filter(Boolean).filter(x=>x.split('\t').slice(1).some(p=>baseFiles.has(p))); assert(names.every(x=>x==='M\tpackage.json'),JSON.stringify(names));
const old=JSON.parse(execFileSync('git',['show',`${base}:package.json`],{encoding:'utf8'})), now=json('package.json'); const expected=structuredClone(old); expected.files.push('rules','relationships.yaml','catalog.json'); assert.deepEqual(now,expected);
console.log('C6',JSON.stringify({modifiedExisting:names}));
const forbidden=/atdd-bun|atdd bun|bunValue|operator@desk|coordination desk|atdd-flow/i; const hits=[];
for(const p of [...walk('rules'),'catalog.json','relationships.yaml']) if(forbidden.test(read(p))) hits.push(p);
console.log('C7',JSON.stringify({hits})); assert.deepEqual(hits,[]);
const pack=JSON.parse(execFileSync('npm',['pack','--dry-run','--json'],{encoding:'utf8'}))[0]; const packed=pack.files.map(x=>x.path); assert(packed.includes('catalog.json')&&packed.includes('relationships.yaml')); assert.equal(packed.filter(p=>p.startsWith('rules/')&&p.endsWith('.yaml')).length,407); assert(!packed.some(p=>/\.(py|ts|sh|js|mjs|cjs)$/.test(p))); assert.equal(now.version,'0.1.3');
console.log('C8',JSON.stringify({files:packed.length,rules:407,version:now.version}));
const installed = process.env.ATDD_TOOLS_ROOT || '/Users/alecfokapu/Github/worktrees/pi-atdd/installed';
const overlay=mkdtempSync(path.join(tmpdir(),'too36-pi-'));
try {
 cpSync(path.join(installed,'src'),path.join(overlay,'src'),{recursive:true});
 mkdirSync(path.join(overlay,'node_modules/@forgeonehundred'),{recursive:true});
 symlinkSync(path.join(installed,'node_modules/yaml'),path.join(overlay,'node_modules/yaml'));
 symlinkSync(process.cwd(),path.join(overlay,'node_modules/@forgeonehundred/atdd-conventions'));
 const run=`const m=await import(process.env.PI_OVERLAY+'/src/catalog.ts'); const c=m.loadCatalog(m.bundledSources(),process.cwd()); console.log(JSON.stringify({packageRoot:m.packageRoot,rules:c.rules.size,edges:c.edges.length,unresolved:c.unresolvedEdges.length}));`;
 const result=JSON.parse(execFileSync('bun',['-e',run],{encoding:'utf8',env:{...process.env,PI_OVERLAY:overlay}}));
 assert.equal(realpathSync(result.packageRoot),realpathSync(process.cwd())); assert.equal(result.rules,378); assert.equal(result.unresolved,44);
 console.log('C9',JSON.stringify(result));
} finally { rmSync(overlay,{recursive:true,force:true}); }
const missingSelectors=yaml('selectors/default.yaml').selectors.flatMap(s=>(s.rules||[]).filter(id=>!ids.has(id)).map(id=>({selector:s.id,id,parts:Object.entries(parts).filter(([part,parent])=>parent===id&&ids.has(part)).map(([part])=>part).sort()})));
const unresolvedSelectors=missingSelectors.filter(item=>item.parts.length===0);
console.log('C10',JSON.stringify({missingSelectors,unresolvedSelectors})); assert.deepEqual(unresolvedSelectors,[{selector:'integration-coordinator',id:retired,parts:[]}]);
