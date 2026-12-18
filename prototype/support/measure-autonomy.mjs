// Run in a fresh process. Synthetic transport provides no estimate of provider cost.
import {accept} from "./quality-fixture.mjs";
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
 const transfer=await call("answer",{...fields(q),index:q.index,choice:"16"});
 assert.equal(transfer.complete,false);
 const summary=await call("proof",{...fields(transfer),index:transfer.index,choice:"20",working:"4*5=20"});
 const review=await call("proof",{...fields(summary),index:summary.proof.item,choice:"",working:"The number of equal intervals times the size of one interval gives the total."});
 assert.ok(review.proof.review);
 assert.equal((await accept(f)).status,200);
 const result=(await call("state")).lesson;
 assert.ok(result.complete);stats.completed++;
}
assert.ok(stats.maxBundleBytes<1000000&&stats.maxReceiptBytes<=64000);
console.log(stats);
