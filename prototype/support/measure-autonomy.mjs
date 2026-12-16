// Run in a fresh process. Synthetic transport provides no estimate of provider cost.
import assert from "node:assert/strict";
import {fixture} from "./fixture.mjs";
import {periods} from "../src/continuity.js";
const f=fixture({autonomous:true});
const stats={completed:0,supervised:0,errors:0,maxBundleBytes:0,maxReceiptBytes:0};
const size=x=>new TextEncoder().encode(JSON.stringify(x)).length;
const fields=s=>({sessionId:s.id,revision:s.revision});
async function call(path,body){
 const r=await f.api(path,body);
 if(r.status!==200)stats.errors++;
 assert.equal(r.status,200,path+" "+r.error);
 const b=[...f.data.values()].find(x=>x?.core);
 if(b){
  stats.maxBundleBytes=Math.max(stats.maxBundleBytes,size(b));
  stats.maxReceiptBytes=Math.max(stats.maxReceiptBytes,size(b.core.receipts));
 }
 return r;
}
for(const l of periods){
 const s=await call("start",{lessonId:l.id});
 if(l.human){assert.ok(s.human);stats.supervised++;continue}
 const r=await call("activity",{...fields(s),activityId:s.activity.id,action:"submit",payload:{t:3},requestId:crypto.randomUUID()});
 const q=await call("continue",fields(r));
 const result=await call("answer",{...fields(q),index:q.index,choice:"16"});
 assert.ok(result.complete);stats.completed++;
}
assert.ok(stats.maxBundleBytes<1000000&&stats.maxReceiptBytes<=64000);
console.log(stats);
