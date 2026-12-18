import {topics,graph,periods,practice,prior} from "./continuity.js";
import {memory} from "./learning-memory.js";

// Trusted build input only. Unmapped rows stay visible for teacher review.
export function ingest({version,rows,links,schedule}){
 const check=x=>{if(!x)throw Error("INVALID_CURRICULUM")};
 check(version===1&&Array.isArray(rows)&&rows.length<=512&&Array.isArray(schedule));
 const index=new Map(),slots=new Set(),covered=new Set(),review=[];
 for(const r of rows){
  check(/^[a-z][\w-]{0,70}$/i.test(r.id)&&!index.has(r.id)&&
   [r.subject,r.title,r.fact,r.source,r.licence,r.version].every(x=>typeof x==="string"&&x.trim()&&x.length<=1800));
  index.set(r.id,r);
 }
 for(const p of schedule){
  const t=index.get(p.topicId);
  check(t&&p.id&&!slots.has(p.id)&&p.subject===t.subject&&!!p.human===!!t.human);
  slots.add(p.id);covered.add(t.id);
 }
 for(const [id,[from,reason]] of Object.entries(links)){
  check(index.has(id)&&index.has(from)&&typeof reason==="string"&&reason.trim());
  const seen=new Set();
  for(let k=id;Object.hasOwn(links,k);k=links[k][0]){check(!seen.has(k));seen.add(k)}
 }
 for(const r of rows)if(!covered.has(r.id)&&!r.optional||!r.approved||r.coverage?.includes("pending"))review.push(r.id);
 return {version,review,scheduled:slots.size,objectives:index.size,
  lookup(id){const r=index.get(id);return r?.approved===true&&!r.human&&(covered.has(id)||r.optional)?r:null}};
}
export const syllabus=ingest({version:graph.version,schedule:periods,links:graph.links,
 rows:Object.values(topics).map(t=>({...t,approved:true,optional:Object.hasOwn(practice,t.id),
  licence:"Original illustrative demo content",version:Object.hasOwn(practice,t.id)?"practice-v1":"demo-v3"}))});
const materials=new Map();
export function material(id,schoolId){
 const t=syllabus.lookup(id);if(!t)return null;
 const key=JSON.stringify([schoolId,id,syllabus.version,t.version]);
 if(materials.has(key))return structuredClone(materials.get(key));
 const result={id,schoolId,version:t.version,approved:true,subject:t.subject,title:t.title,complexity:"routine",
  sources:[{id:"lesson-reference",version:t.version,licence:t.licence,excerpt:t.fact,provenance:t.source}],
  fallback:t.fact,questions:[],dialogueOnly:true};
 if(materials.size>=128)materials.delete(materials.keys().next().value);
 materials.set(key,result);
 return structuredClone(result);
}
export function recall(b,t,now){
 const m=memory(b),link=graph.links[t.id],rows=m.attempts.filter(r=>!m.excluded.includes(r.id));
 const related=link&&!m.ignored.includes(link[0])?syllabus.lookup(link[0]):null;
 const ids=[t.id,related?.id,...rows.slice(-8).reverse().map(r=>r.objective)];
 return {interests:m.interests||[],prerequisite:related?{title:related.title,reason:link[1],excerpt:related.fact,source:related.source,licence:related.licence}:null,
  recent:[...new Set(ids.filter(Boolean))].slice(0,5).map(id=>{
   const e=b.core.evidence[id];
   return {objective:topics[id].title,subject:topics[id].subject,status:prior(b,id,now),
    dueAt:e?.retention?.dueAt,misconceptions:e?.misconceptions?.slice(-3),
    outcomes:rows.filter(r=>r.objective===id).slice(-3).map(r=>({correct:r.correct,independent:r.independent,format:r.plan.format}))};
  })};
}
