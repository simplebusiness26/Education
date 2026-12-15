import test from "node:test";
import * as P from "../src/resources.mjs";
async function testResource(P){
 const checks=[];const check=(name,yes)=>{if(!yes)throw Error("FAIL "+name);checks.push(name)};
 const s=P.createMemoryStore(()=>({count:0}));
 await Promise.all(Array.from({length:20},()=>s.transact("school/pupil",async state=>{const n=state.count;await Promise.resolve();state.count=n+1;return {state,result:state.count};})));
 check("Concurrent writes serialized",await s.transact("school/pupil",async state=>({state,result:state.count}))===20);
 check("Separate tenant state",await s.transact("other/pupil",async state=>({state,result:state.count}))===0);
 try{await s.transact("school/pupil",async state=>{state.count=999;throw Error("abort")});}catch{}
 check("Failed transaction not committed",await s.transact("school/pupil",async state=>({state,result:state.count}))===20);
 let now=Date.parse("2026-12-15T00:00:00Z");
 const b=P.createReferenceBudget({globalDaily:8,schoolDaily:4,pupilDaily:3,reserveForOthers:2,clock:()=>now});
 const req=(requestId,over={})=>({day:new Date(now).toISOString().slice(0,10),schoolId:"a",pupilId:"x",requestId,ordinal:0,role:"routine",units:2,limit:12,...over});
 check("First budget reservation accepted",(await b.reserve(req("r1"))).ok);
 check("Duplicate reservation denied",!(await b.reserve(req("r1"))).ok);
 check("Pupil cap enforced",!(await b.reserve(req("r2"))).ok);
 check("Different pupil has own allowance",(await b.reserve(req("r3",{pupilId:"y"}))).ok);
 check("School cap enforced",!(await b.reserve(req("r4",{pupilId:"z"}))).ok);
 check("Other tenant can reserve",(await b.reserve(req("r5",{schoolId:"b"}))).ok);
 check("Reserved global headroom preserved",!(await b.reserve(req("r6",{schoolId:"c"}))).ok&&b.snapshot().total===6);
 now+=86400000;check("Daily budget resets",(await b.reserve(req("r7"))).ok&&b.snapshot().total===2);
 const a=P.createAdmission({teachingSlots:1,safetySlots:1});let unblock;
 const first=a.run("teaching",()=>new Promise(r=>{unblock=r}));
 let rejected=false;try{await a.run("teaching",async()=>0)}catch(e){rejected=e.message==="CAPACITY_EXHAUSTED"}
 check("Backpressure rejects saturated teaching",rejected);
 check("Safety slot independent",await a.run("safety",async()=>42)===42);
 unblock(1);await first;check("Slot released",a.snapshot().teaching===0);
 return checks;
}
test("resource management regression suite",async()=>{const checks=await testResource(P);console.log(checks.length+" assertions passed");});
