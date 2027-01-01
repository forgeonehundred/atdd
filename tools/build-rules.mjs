import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import path from 'node:path';
const require=createRequire(path.join(process.env.ATDD_TOOLS_ROOT || '/Users/alecfokapu/Github/worktrees/pi-atdd/installed','package.json'));
let YAML; try { YAML=require('yaml'); } catch { throw new Error('yaml unavailable: set ATDD_TOOLS_ROOT to a directory containing node_modules/yaml'); }
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(`${d}/${e.name}`):[`${d}/${e.name}`]);
const json=p=>JSON.parse(readFileSync(p,'utf8')); const yaml=p=>YAML.parse(readFileSync(p,'utf8'));
const output=(p,text)=>{mkdirSync(path.dirname(p),{recursive:true});writeFileSync(p,text);};
function dump(v){const doc=new YAML.Document(v); const visit=n=>{if(YAML.isScalar(n)&&typeof n.value==='string'){if(n.value.includes('\n')) n.type=YAML.Scalar.BLOCK_LITERAL;else if(n.value.length>80)n.type=YAML.Scalar.BLOCK_FOLDED;}else if(YAML.isCollection(n)){for(const item of n.items){if(YAML.isPair(item)){visit(item.key);visit(item.value);}else visit(item);}}};visit(doc.contents);return doc.toString({lineWidth:88,indent:2});}
const source=[...walk('vendor/atdd-bun/conventions'),...walk('vendor/atdd-flow/conventions'),...walk('catalog/pi-atdd/conventions')].filter(p=>p.endsWith('.convention.yaml')).map(p=>[p,yaml(p)]);
const byId=new Map(source.map(([p,v])=>[v.rule_id,[p,v]]));
const authored=new Map(source.filter(([p])=>p.startsWith('catalog/')).map(([p,v])=>[v.rule_id,[p,v]]));
const parents=json('conventions/aliases.json').splitPartParents;
const neutral=walk('conventions-neutral').filter(p=>p.endsWith('.json')).map(p=>json(p)).filter(v=>parents[v.rule_id]!=='planner.plan.confirm-binds-an-issue');
const pending=[...authored.keys()].filter(id=>id==='planner.plan.confirm-binds-an-issue'||!neutral.some(v=>v.rule_id===id)).sort();
const emitted=[];
function emit(id,obj){const [profile,area]=id.split('.'); const p=`rules/${profile}/${area}/${id}.yaml`; output(p,dump(obj));emitted.push(p);}
for(const n of neutral){const parent=parents[n.rule_id]; const s=byId.get(parent||n.rule_id)?.[1]; if(!s) throw new Error(`No source for ${n.rule_id}`); const metadata={}; for(const k of ['disposition','severity','introduced_in','aliases']) if(Object.hasOwn(s.metadata||{},k))metadata[k]=s.metadata[k]; const result={rule_id:n.rule_id,kind:s.kind,status:s.status,metadata,core:n.core}; if(parent)result.split_of=parent; emit(n.rule_id,result);}
for(const id of pending)emit(id,authored.get(id)[1]);
if(emitted.length!==408||new Set(emitted).size!==408) throw new Error(`Expected 408 unique rules, found ${emitted.length}`);
output('rules/PENDING-CORE.md','# Rules pending core conversion\n\n'+pending.map(id=>`- ${id}`).join('\n')+'\n');
const graphs=[yaml('vendor/atdd-bun/relationships.yaml'),yaml('catalog/pi-atdd/relationships.yaml')];
const graph={schema_version:graphs[0].schema_version,nodes:[...new Set(graphs.flatMap(g=>g.nodes))],edges:graphs.flatMap(g=>g.edges.map(({origin,...edge})=>edge))}; output('relationships.yaml',dump(graph));
const h=createHash('sha256'); for(const p of [...emitted.sort(),'relationships.yaml']){const name=Buffer.from(p), data=readFileSync(p);const a=Buffer.alloc(8),b=Buffer.alloc(8);a.writeBigUInt64BE(BigInt(name.length));b.writeBigUInt64BE(BigInt(data.length));h.update(a).update(name).update(b).update(data);}
const pointer={schema:'atdd-conventions/catalog/v2',version:json('package.json').version,rules:{dir:'rules',suffix:'.yaml',count:emitted.length},relationships:'relationships.yaml',selectors:'selectors',profiles:'profiles',aliases:'conventions/aliases.json',sha256:h.digest('hex'),digest:{covers:['rules/**/*<suffix>','relationships.yaml'],algorithm:'sha256; files = every rules file ending in the suffix, sorted FLAT by UTF-16 code-unit order (JavaScript default sort, locale independent) of the package-root-relative POSIX path, then relationships.yaml LAST; for each file feed an 8-byte big-endian length of the UTF-8 path, the path, an 8-byte big-endian length of the bytes, the bytes'}};
output('catalog.json',JSON.stringify(pointer,null,2)+'\n'); console.log(`Built ${emitted.length} rules; digest ${pointer.sha256}`);
