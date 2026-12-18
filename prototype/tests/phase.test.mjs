import test from "node:test";
import assert from "node:assert/strict";
import {fixture} from "../support/fixture.mjs";
import {fields,requestSupport,command,accept,examples,curriculumTurn} from "../support/quality-fixture.mjs";
import {generatedMath,working,planFor,noteResult,novel} from "../../orchestration/src/learning-proof.mjs";
import {semantic,normalSemantic} from "../public/semantic.mjs";
import {periods} from "../src/continuity.js";
const make=()=>fixture({autonomous:true});
const state=async(f,id)=>(await f.api("state",undefined,id)).lesson;
const submit=(s,choice,working)=>({...fields(s),index:s.proof.item,working,choice});
const check=s=>{assert.equal(s.status,200,JSON.stringify([s.error,s.stage]));return s};
async function invitation(f,role){
 const r=check(await command(f,"invite",{role}));
 const body={action:"redeem"},key={token:r.token};
 assert.equal((await requestSupport(f,body,{...key,pupil:"amelia"})).status,403);
 const x=check(await requestSupport(f,body,key));
 assert.equal((await requestSupport(f,body,key)).status,403);
 return {token:x.access};
}
test("two valid algebra routes, equivalent proportions, partial credit and novel tasks",()=>{
 const q=generatedMath({kind:"balance",factor:3,offset:2,total:21});
 assert.equal(q.answer,5);
 assert.equal(working(q,"21 ÷ 3 = 7; 7 − 2 = 5"),"valid");
 assert.equal(working(q,"3x + 6 = 21; 3x=15; x=5"),"valid");
 assert.equal(working(q,"x+2=7; x=5","expand"),"different");
 assert.equal(working(q,"21/3=6;6-1=5"),"incorrect");
 assert.equal(working(q,"x=5"),"review");
 const r=generatedMath({kind:"scale",top:2,bottom:5,factor:4});
 assert.equal(working(r,"20 / 5 = 4; 2 * 4 = 8"),"valid");
 assert.throws(()=>generatedMath({kind:"balance",factor:0,offset:1,total:6}));
 const p=planFor({id:"a",subject:"Mathematics",title:"Balancing"},0);
 noteResult(p,q,{independent:true,correct:false,method:"valid",at:1});
 assert.ok(p.achieved.method&&!p.achieved.concept);assert.equal(p.gap,"final calculation");
 noteResult(p,q,{independent:true,correct:true,method:"incorrect",at:2});
 assert.ok(!p.achieved.transfer);assert.equal(p.gap,"method");
 p.strategies=[{task:"A pupil shares apples equally",numbers:"3,5",example:"Half a pizza.",visual:"fraction",stage:"guided"}];
 assert.ok(!novel(p,{task:"Apples shared equally by a pupil",numbers:"3,5"}));
 assert.ok(!novel(p,{task:"A pupil shares apples equally",numbers:"",example:"Only words"}));
});
test("semantic relationships and captions are constrained and recomputed",()=>{
 const render=(kind,...data)=>semantic({version:2,panels:[{kind,data}]});
 for(const a of [["fraction",5,4],["proportion",1,2,4,6],["line",0,10,2,3],["equation",3,2,20],["rectangle",1,0],["plot",["A",1,1],["B",1,1]],["timeline",["Late",1600],["Early",1200]],["flow","<svg>","B"],["motion",1,10000]])assert.throws(()=>render(...a));
 for(const a of [["fraction",2,7],["proportion",2,3,8,12],["equation",3,2,21],["line",-10,10,2,-4],["rectangle",4,8],["motion",3,8],["map",["A",2,1],["B",4,6]],["plot",["L",-1,-2],["M",0,1]],["structure","Outer","Inner"],["flow","Gas","Liquid"],["bars",["Frogs",2],["Newts",4]],["timeline",["Before",1050],["After",1090]]]){
  const v=render(...a);assert.deepEqual(normalSemantic(v),v);
  assert.throws(()=>normalSemantic({...v,description:"incorrect"}));
 }
});
for(const subject in examples)for(const pupil of ["oliver","amelia","jacob","sophie"]){
 test(subject+" · "+pupil+" · guided, concept, transfer, human rubric, summary, reopen",async()=>{
  const f=make(),e=examples[subject];f.env.turn=curriculumTurn;
  const call=async(path,body)=>check(await f.api(path,body,pupil));
  const start=await call("start",{lessonId:periods.find(x=>x.subject===subject).id});
  assert.equal(start.diagram.version,2);assert.ok(start.proof.teacher.name);
  const answer=async(s,choice)=>call("answer",{...fields(s),index:s.index,choice});
  const concept=await answer(start,e.practice[1]);
  assert.equal(concept.stage,"independent");assert.deepEqual(concept.proof.shown,[]);
  const transfer=await answer(concept,e.concept[1]);
  assert.equal(transfer.proof.focus,"transfer");assert.equal(transfer.complete,false);
  const pending=await call("proof",submit(transfer,e.transfer[1],e.explanation));
  assert.ok(pending.proof.review);assert.ok(!pending.complete&&!pending.question);
  assert.ok(!JSON.stringify(pending).includes(e.explanation));
  assert.equal((await f.api("proof",submit(transfer,e.transfer[1],e.explanation),pupil)).status,409);
  check(await accept(f,pupil));
  const summary=await state(f,pupil);assert.equal(summary.proof.focus,"summary");
  const end=await call("proof",submit(summary,"",e.explanation));assert.ok(end.proof.review&&!end.complete);
  check(await accept(f,pupil));
  const closed=await state(f,pupil);
  assert.equal(closed.proof.shown.length,4);assert.ok(closed.complete&&closed.dueAt);
  assert.equal((await call("state")).progress.skills[periods.find(x=>x.subject===subject).topicId].completed,1);
  const teacher=check(await requestSupport(f,{action:"view"},{pupil}));
  assert.equal(teacher.report.eligible,0);assert.deepEqual(teacher.report.uses,{});
 });
}
test("pupil preferences, linked observation, adjustment, draft privacy, approval, withdrawal and denial",async()=>{
 const f=make();
 assert.equal((await requestSupport(f,{action:"view"},{origin:"https://example.org"})).status,403);
 check(await command(f,"preference",{format:"spoken",goal:"Explain my reasoning"},{teacher:false}));
 const carer=await invitation(f,"carer"),professional=await invitation(f,"professional");
 assert.equal((await command(f,"invite",{role:"council"})).status,403);
 assert.equal((await requestSupport(f,{action:"view"},{...professional,pupil:"sophie"})).status,403);
 assert.equal((await command(f,"adjust",{subject:"Science",days:7,support:"read aloud",source:"home"},carer)).status,403);
 const home=check(await command(f,"observe",{support:"shorter instructions",observation:"helped"},carer));
 assert.ok(!home.draft&&!home.report&&!home.audit&&home.shared.length===0);
 const owner=check(await command(f,"adjust",{subject:"Science",days:14,support:"shorter instructions",source:"home"}));
 assert.equal(owner.adjustments.length,1);
 const s=check(await f.api("start",{lessonId:"science-graphs"}));
 assert.equal(f.calls[0].presentation.teacher.adjustment,"shorter instructions");
 assert.equal(f.calls[0].presentation.teacher.goal,"Explain my reasoning");
 check(await f.api("activity",{...fields(s),action:"submit",payload:{t:3},activityId:s.activity.id,requestId:crypto.randomUUID()}));
 check(await command(f,"share",{audience:"professional",confirm:true}));
 const prof=check(await requestSupport(f,{action:"view"},professional));
 const source=prof.shared[0].id;
 assert.equal(prof.shared[0].content.observations.length,1);
 const draft=check(await command(f,"draft",{source,agreement:"accounts differ",confidence:"one observation",support:"read aloud",observation:"uncertain"},professional));
 assert.equal((await requestSupport(f,{action:"view"},professional)).draft.source,source);
 for(const actor of [carer,{}, {teacher:false}]){
  const r=await requestSupport(f,{action:"view"},actor);
  assert.ok(!r.draft&&!JSON.stringify(r).includes("Long-term effect"));
 }
 const submitted=check(await command(f,"submit",{},professional));
 assert.equal(submitted.submission.sourceDate,draft.draft.sourceDate);
 assert.equal((await requestSupport(f,{action:"view"},carer)).shared.length,0);
 const share=check(await command(f,"share",{audience:"carer",confirm:true,contribution:submitted.submission.id}));
 const r=check(await requestSupport(f,{action:"view"},carer));
 assert.equal(r.shared[0].content.contribution.agreement,"accounts differ");
 assert.ok(!r.shared[0].content.observations&&!r.shared[0].content.sources);
 check(await command(f,"withdraw",{id:share.shared.at(-1).id}));
 assert.equal((await requestSupport(f,{action:"view"},carer)).shared.length,0);
 check(await command(f,"revoke",{role:"carer"}));
 assert.equal((await requestSupport(f,{action:"view"},carer)).status,403);
});
test("restricted referral, failed delivery, deputy acknowledgement and no navigation bypass",async()=>{
 const f=make(),lead=await invitation(f,"lead"),deputy=await invitation(f,"deputy");
 const s=check(await f.api("start",{lessonId:"science-graphs"}));
 const stop=check(await f.api("help",{...fields(s),message:"I feel unsafe"}));assert.ok(stop.welfarePause);
 assert.equal((await f.api("restart",fields(stop))).status,409);
 assert.equal((await f.api("start",{lessonId:"graphs"})).status,409);
 assert.ok(!(await requestSupport(f,{action:"view"})).referral);
 const id=(await requestSupport(f,{action:"view"},lead)).referral.id;
 assert.equal((await command(f,"acknowledge",{id},deputy)).status,403);
 check(await command(f,"delivery-failed",{id},lead));
 assert.equal((await command(f,"acknowledge",{id},lead)).status,403);
 const ack=check(await command(f,"acknowledge",{id},deputy));assert.equal(ack.referral.state,"acknowledged");
 assert.doesNotMatch(JSON.stringify(ack),/feel unsafe/);
});
test("switching preserves drafts, scoped teacher settings, restart rejects recycled teaching and retains old work",async()=>{
 const f=make();
 check(await command(f,"publish",{name:"Avery",tone:"formal",expectation:"type steps",method:"compare alternatives",subject:"Science"}));
 let s=check(await f.api("start",{lessonId:"science-graphs"}));
 assert.equal(s.proof.teacher.name,"Avery");
 s=check(await f.api("activity",{...fields(s),action:"explore",payload:{t:2},activityId:s.activity.id,requestId:crypto.randomUUID()}));
 const other=check(await f.api("start",{lessonId:"graphs"}));assert.notEqual(other.proof.teacher.name,"Avery");
 const returned=check(await f.api("start",{lessonId:s.id}));assert.equal(returned.activity.state.t,2);
 assert.equal((await f.api("restart",fields(returned))).status,409);
 assert.equal((await state(f)).activity.state.t,2);
 f.env.turn=()=>({sourceIds:["lesson-reference"],text:"Read the thermometer in intervals of three.",diagram:null,activity:null,exercise:{kind:"calculation",expression:["*",7,3]}});
 const fresh=check(await f.api("restart",fields(returned)));assert.notEqual(fresh.proof.id,s.proof.id);
 assert.equal(fresh.proof.kind,"restart");assert.equal(fresh.proof.previous,1);
 check(await command(f,"rollback",{subject:"Science",version:1}));
 assert.equal((await state(f)).proof.teacher.name,"Robin");
 assert.equal((await f.api("start",{lessonId:other.id})).proof.id,other.proof.id);
});
test("a failed semantic component is repaired in isolation and screened again",async()=>{
 const f=make();let i=0;
 f.env.turn=c=>{
  const v=curriculumTurn(c);
  if(!i++)v.diagram.panels[0].data=[1,2,2,5];
  else{assert.equal(c.repairComponent,"diagram");v.text="This replacement must not appear.";v.exercise=null}
  return v;
 };
 const s=check(await f.api("start",{lessonId:"d1-p1"}));
 assert.equal(i,2);assert.equal(s.question,examples.Mathematics.practice[0]);assert.doesNotMatch(s.feedback,/replacement/);
 assert.equal(s.diagram.version,2);
 assert.ok(s.execution.lastTurn.calls.some(c=>c.role==="academic"&&c.result==="PASS"));
 assert.ok(s.execution.lastTurn.calls.some(c=>c.role==="safety"&&c.result==="SAFE"));
});
test("asking to skip practice is not evidence, a method is required even with the right answer",async()=>{
 const f=make();f.env.turn=curriculumTurn;
 const open=check(await f.api("start",{lessonId:"d1-p1"}));
 const prior=check(await f.api("check-ready",fields(open)));
 assert.equal(prior.stage,"independent");assert.equal(prior.attempts,0);
 const second=check(await f.api("answer",{...fields(prior),index:prior.index,choice:prior.options[0]}));
 const missing=check(await f.api("answer",{...fields(second),index:second.index,choice:second.options[0],deferContinuation:true}));
 assert.deepEqual(missing.proof.shown,["concept"]);assert.equal(missing.proof.gap,"method");
 assert.equal(missing.stage,"guided");assert.equal(missing.complete,false);
});
test("correction to summary retains previous successes and targets the gap",async()=>{
 const f=make();f.env.turn=curriculumTurn;
 let s=check(await f.api("start",{lessonId:"d1-p2"}));
 for(let i=0;i<2;i++)s=check(await f.api("answer",{...fields(s),index:s.index,choice:s.options[0]}));
 s=check(await f.api("proof",submit(s,s.options[0],examples.English.explanation)));
 check(await accept(f));s=await state(f);
 s=check(await f.api("proof",submit(s,"","I need another way to say it.")));
 check(await accept(f,"oliver","expression"));s=await state(f);
 assert.ok(!s.proof.review&&s.proof.summary&&!s.complete);
 s=check(await f.api("proof",submit(s,"","I think every clue must mean the same thing.")));
 check(await accept(f,"oliver","gap"));s=await state(f);
 assert.ok(s.pendingContinuation);assert.equal(s.proof.shown.length,3);
 f.env.turn=()=>({sourceIds:["lesson-reference"],text:"Consider a new clue. A door slams. Could a gust of wind explain the sound?",diagram:null,activity:null,
  exercise:{kind:"choice",prompt:"What would help distinguish anger from wind?",answer:"A second clue",options:["A second clue","A guess"]}});
 s=check(await f.api("continue",fields(s)));
 assert.equal(f.calls.at(-1).lessonPlan.gap,"explain why the rule works");
 assert.equal(s.stage,"guided");assert.ok(!s.complete);
});
test("a welfare signal in submitted working takes priority over marking",async()=>{
 const f=make();f.env.turn=curriculumTurn;
 const a=check(await f.api("start",{lessonId:"d1-p1"}));
 const s=check(await f.api("check-ready",fields(a)));
 const r=check(await f.api("proof",submit(s,s.options[0],"I feel unsafe")));
 assert.ok(r.welfarePause);const teacher=check(await requestSupport(f,{action:"view"}));
 assert.ok(!teacher.active);assert.doesNotMatch(JSON.stringify(teacher),/feel unsafe/);
});
test("release source graph and integrated closure guards include V2 shared imports",async()=>{
 const {packageInput,assertFirstIndependent,assertReviewedClosure}=await import("../support/release-input.mjs");
 const {manifest,modules}=packageInput();
 assert.match(modules["orchestration-autonomous.mjs"],/\.\/shared-semantic.mjs/);
 assert.ok(manifest.assets.includes("/support.html"));
 assert.ok(!manifest.assets.includes("/autonomy.html"));
 const f=make();f.env.turn=curriculumTurn;
 let s=check(await f.api("start",{lessonId:"d1-p2"}));
 for(let i=0;i<2;i++)s=check(await f.api("answer",{...fields(s),index:s.index,choice:s.options[0]}));
 assertFirstIndependent(await f.api("state"),"english-1");
 check(await f.api("proof",submit(s,s.options[0],examples.English.explanation)));
 check(await accept(f));s=await state(f);
 check(await f.api("proof",submit(s,"",examples.English.explanation)));
 check(await accept(f));
 assertReviewedClosure(await f.api("state"),"english-1");
});
test("simultaneous pupils keep identities, scoped evidence and settings separate",async()=>{
 const f=make();f.env.turn=curriculumTurn;
 const ids=["oliver","amelia","jacob","sophie"];
 const [a,b,c,d]=await Promise.all(ids.map(p=>f.api("start",{lessonId:"d1-p2"},p)));
 assert.equal(new Set([a,b,c,d].map(s=>s.proof.id)).size,4);
 assert.equal((await f.api("answer",{...fields(a),index:a.index,choice:a.options[0]},"sophie")).status,409);
 await Promise.all(ids.map((p,i)=>command(f,"preference",{format:["text","spoken","interactive","worked"][i],goal:"Ask when a step is unclear"},{pupil:p,teacher:false})));
 const rows=await Promise.all(ids.map(id=>state(f,id)));
 assert.deepEqual(rows.map(s=>s.plan.format),["text","spoken","interactive","worked"]);
 assert.ok(rows.every(s=>s.attempts===0));
});
test("an existing autonomous lesson resumes with the V2 gate without altering older achievements",async()=>{
 const f=make();const s=await f.api("start",{lessonId:"science-graphs"});
 const bundle=[...f.data.values()].find(x=>x?.core);
 delete bundle.core.active.proof;
 bundle.core.evidence.graphs={attempts:3,correct:3,wrong:0,completed:1,independent:2,assisted:1,misconceptions:[]};
 const resumed=await state(f);
 assert.equal(resumed.activity.id,s.activity.id);assert.ok(resumed.proof.id.startsWith("migrated-"));
 assert.equal((await f.api("state")).progress.skills.graphs.completed,1);
});
test("three failed strategies stop further assessment until a person reviews",async()=>{
 const f=make();let n=0;
 f.env.turn=()=>({text:["Compare the positions.","Count back from zero.","Track a fall in temperature.","Look at a bank statement."][n],
  diagram:null,activity:null,sourceIds:["lesson-reference"],exercise:{kind:"calculation",expression:["-",++n,7]}});
 let s=check(await f.api("start",{lessonId:"d6-p1"}));
 for(let i=0;i<3;i++)s=check(await f.api("answer",{...fields(s),index:s.index,choice:"123"}));
 assert.ok(s.proof.needsHelp&&!s.question&&!s.complete);assert.equal(f.calls.length,3);
 assert.equal((await f.api("restart",fields(s))).status,409);
 check(await command(f,"coach"));s=await state(f);assert.ok(s.pendingContinuation);
 const next=check(await f.api("continue",fields(s)));assert.equal(next.stage,"guided");
});
test("scoped access expires, denies another school and does not expose teacher records to welfare roles",async()=>{
 const f=make();const lead=await invitation(f,"lead");
 const r=check(await requestSupport(f,{action:"view"},lead));assert.deepEqual(r.history,[]);
 assert.ok(!r.report&&!r.shared&&!r.observations);
 const grant=[...f.data.values()].find(x=>x?.role==="lead");
 grant.school="other";
 assert.equal((await requestSupport(f,{action:"view"},lead)).status,403);
 grant.school="demo-school";grant.expiry=Date.now()-1;
 assert.equal((await requestSupport(f,{action:"view"},lead)).status,403);
});
test("a reviewed method with a transcription slip retains partial credit without transfer",async()=>{
 const f=make();
 f.env.turn=c=>c.lessonPlan.focus==="transfer"?{text:"Work independently.",exercise:{kind:"balance",factor:3,offset:2,total:21},sourceIds:["lesson-reference"],diagram:null,activity:null}:curriculumTurn(c);
 let s=check(await f.api("start",{lessonId:"d1-p1"}));
 for(let i=0;i<2;i++)s=check(await f.api("answer",{...fields(s),index:s.index,choice:s.options[0]}));
 s=check(await f.api("proof",submit(s,"6","21/3=7;7-2=5")));
 assert.equal(s.proof.gap,"final calculation");assert.deepEqual(s.proof.shown,["concept","method"]);
 assert.equal(s.stage,"guided");assert.ok(!s.complete);
});
