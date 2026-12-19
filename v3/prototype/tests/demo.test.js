import test from "node:test";
import assert from "node:assert/strict";
import {DATA} from "../src/curriculum.js";
import {DemoOrchestration} from "../src/orchestration-adapter.js";
import worker,{PupilState} from "../src/worker.js";

function storage(){const m=new Map();return {get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v))};}
const fixed=()=>Date.parse("2026-12-15T10:00:00Z");
let fixtureSequence=0;
function setup(env={},st=storage()){
 let n=0;const prefix=++fixtureSequence;
 const demo=new DemoOrchestration(st,env,{clock:fixed,digest:async()=> "a".repeat(64),requestId:()=> "fixture-"+prefix+"-"+(++n)});
 return {demo,st};
}
const correct=s=>s.options.find(x=>{const [a,b]=x.split("/").map(Number);return a*2===b;});
const wrong=s=>s.options.find(x=>x!==correct(s));
test("orchestration drives the existing pupil flow",async()=>{
 const {demo,st}=setup();let b=await demo.load(),s=await demo.start(b,"d1-p1","lesson");
 assert.equal(s.orchestrationVersion,"0.2.0");assert.equal(s.subject,"Mathematics");
 s=await demo.action(b,"answer",{sessionId:s.id,revision:s.revision,index:s.index,choice:wrong(s)});
 assert.equal(s.wrong,1);assert.equal((await demo.progress(b)).events[0].outcome,"incorrect");
 const q=s.index;const rev=s.revision;
 assert.equal((await demo.start(b,"d1-p2","lesson")).subject,"English");
 s=await demo.start(b,"d1-p1","lesson");assert.equal(s.index,q);assert.ok(s.revision>rev);
 const restarted=setup({},st).demo;b=await restarted.load();s=await restarted.start(b,"d1-p1","lesson");
 assert.equal(s.index,q);
 for(let i=0;i<2;i++)s=await restarted.action(b,"answer",{sessionId:s.id,revision:s.revision,index:s.index,choice:correct(s)});
 assert.ok(s.complete);assert.equal((await restarted.progress(b)).skills["mathematics-1"].independentChecks,1);
 s=await restarted.start(b,"d1-p1","revision");assert.equal(s.previous.wrong,1);
 s=await restarted.action(b,"help",{sessionId:s.id,revision:s.revision,message:"Can we play Fortnite?"});assert.match(s.feedback,/Return to the current/);
 s=await restarted.action(b,"human-help",{sessionId:s.id,revision:s.revision});assert.equal(s.stage,"paused");
 s=await restarted.action(b,"resume",{sessionId:s.id,revision:s.revision,confirm:"ADULT DEMO RESUME"});assert.equal(s.stage,"guided");
 s=await restarted.action(b,"help",{sessionId:s.id,revision:s.revision,message:"I'm scared to go home"});assert.ok(s.welfarePause);
 assert.ok(!JSON.stringify(await st.get("orch-state-v1")).includes("scared to go home"));
 await assert.rejects(restarted.action(b,"resume",{sessionId:s.id,revision:s.revision,confirm:"ADULT DEMO RESUME"}),{code:"CANNOT_RESUME"});
 await restarted.reset();b=await restarted.load();assert.equal(Object.keys(b.core.evidence).length,0);
});
test("all 100 timetable periods open; no invented independent evidence",async()=>{
 const {demo}=setup(),b=await demo.load();let count=0;
 for(const d of DATA.timetable)for(const l of d.lessons){const s=await demo.start(b,l.id,"lesson");assert.ok(s.human||s.question);count++;}
 assert.equal(count,100);
 const s=await demo.start(b,"d1-p4","lesson");const topic=DATA.topics[DATA.timetable[0].lessons[3].topicId];
 const x=await demo.action(b,"answer",{sessionId:s.id,revision:s.revision,index:s.index,choice:topic.correct});
 assert.equal(x.stage,"paused");assert.ok(x.exhausted);assert.equal(x.complete,false);
});
test("legacy evidence and quota survive migration; live is explicitly gated",async()=>{
 const st=storage();await st.put("state",{skills:{"mathematics-1":{attempts:3,correct:2,wrong:1,independentChecks:1}},ai:{date:"2026-12-15",count:4}});
 const {demo}=setup({ENABLE_LIVE_AI:"true",AI:{run(){throw Error("must not call")}}},st);
 const b=await demo.load();assert.equal(b.core.evidence["mathematics-1"].correct,2);assert.equal(b.core.evidence["mathematics-1"].independent,0);assert.equal((await demo.quota()).used,4);assert.equal(demo.live(),false);
 await demo.reset();assert.equal((await demo.quota()).used,4);
});
test("public Worker routes and cross-origin protection",async()=>{
 const st=storage(),env={},obj=new PupilState({storage:st},env);
 env.PUPIL_STATE={idFromName:n=>n,get:()=>obj};
 const get=async p=>worker.fetch(new Request("https://demo.invalid"+p),env);
 assert.equal((await (await get("/healthz")).json()).orchestrationVersion,"0.2.0");
 assert.equal((await (await get("/api/config")).json()).liveAIEnabled,false);
 assert.equal((await (await get("/api/curriculum")).json()).timetable.length,20);
 const denied=await worker.fetch(new Request("https://demo.invalid/api/reset",{method:"POST",headers:{Origin:"https://other.invalid","Content-Type":"application/json"},body:'{"confirm":"RESET DEMO"}'}),env);
 assert.equal(denied.status,403);
});

test("Future investor access requires no password and retains the spending gate",async()=>{
 const st=storage();let calls=0;
 const env={ENABLE_CLAUDE:"true",BEDROCK_API_KEY:"test-only-bedrock-key-0000",CLAUDE_DAILY_BUDGET_PENCE:"100"};
 const obj=new PupilState({storage:st},env,{fetcher:async()=>{calls++;throw Error("Read-only access must not call AI");}});
 env.PUPIL_STATE={idFromName:n=>n,get:()=>obj};
 const get=(p,headers={})=>worker.fetch(new Request("https://demo.invalid"+p,{headers}),env);
 const scope={"X-Demo-Session":"a".repeat(32),"X-Demo-Profile":"oliver"};
 assert.equal((await (await get("/api/future/status")).json()).enabled,true);
 assert.equal((await get("/api/future/state")).status,403);
 const state=await get("/api/future/state",scope);
 assert.equal(state.status,200);assert.equal((await state.json()).lesson,null);
 assert.equal(calls,0);
 assert.equal((await get("/api/future/state",{...scope,"X-Demo-Profile":"unknown"})).status,403);
 // v3: a budget above the £20 hard ceiling, a zero budget or the switch turned off all disable live teaching.
 env.CLAUDE_DAILY_BUDGET_PENCE="5000";
 assert.equal((await (await get("/api/future/status")).json()).enabled,false);
 assert.equal((await get("/api/future/state",scope)).status,503);
 env.CLAUDE_DAILY_BUDGET_PENCE="0";
 assert.equal((await get("/api/future/state",scope)).status,503);
 env.CLAUDE_DAILY_BUDGET_PENCE="100";env.ENABLE_CLAUDE="false";
 assert.equal((await get("/api/future/state",scope)).status,503);
 assert.equal(calls,0);
 const denied=await worker.fetch(new Request("https://demo.invalid/api/future/start",{method:"POST",headers:{...scope,Origin:"https://other.invalid","Content-Type":"application/json"},body:'{"lessonId":"d1-p1"}'}),env);
 assert.equal(denied.status,403);
});
