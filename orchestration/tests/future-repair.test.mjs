import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createOrchestrator,initialState} from "../src/core.mjs";
import {markAssessment,updateRetention} from "../src/assessment.mjs";
import {createMemoryStore,createReferenceBudget} from "../src/resources.mjs";
import {makeModelProvider} from "../src/providers.mjs";
const objective={id:"mathematics-1",schoolId:"school",version:"v1",approved:true,subject:"Maths",title:"Equivalent fractions",sources:[{id:"ref",version:"v1",licence:"demo",excerpt:"Multiply numerator and denominator by the same factor."}],fallback:"Use equivalent fractions.",questions:[{id:"q1",type:"numeric",prompt:"Complete 1/2 = ?/4",answer:2,tolerance:0,difficulty:2,hint:"Multiply both numbers."}]};
function fixture({limit=80,screenFail=null,failNext=false,screenLabel="SAFE",rejectNext=false,rejectFirstHelp=false}={}){
 let n=0,calls=0,broken=failNext;const teaching=[],reviews=[],screens=[];
 const teach=async c=>{teaching.push(c);calls++;const i=++n;if(i>1&&broken)throw Object.assign(Error("timeout"),{code:"PROVIDER_TIMEOUT"});return {text:i===1?"Welcome. Today we'll learn equivalent fractions.":c.stage==="independent"?"Try this independently.":"Imagine equal chocolate bar pieces.",sourceIds:["ref"],diagram:c.stage==="independent"?null:{kind:i===1?"circle":"bar",parts:4,selected:2,label:i===1?"Pizza":"Chocolate"},exercise:{kind:"equivalent-numerator",numerator:i===1?1:2,denominator:i===1?4:5,multiplier:i===1?2:3}}};
 const registry=Object.fromEntries([["routine","teach"],["academic","verify"],["safety","screen"],["intent","screen"]].map(([r,capability])=>[r,{id:r,capability,enabled:true,mode:"fixture",units:1}]));
 const budget=createReferenceBudget({globalDaily:limit,schoolDaily:limit,pupilDaily:limit});
 const engine=createOrchestrator({auth:{resolve:async actor=>({schoolId:"school",pupilId:"pupil",role:actor==="teacher"?"teacher":"pupil"})},curriculum:{load:async()=>objective},schedule:{authorise:async()=>true},store:createMemoryStore(initialState),budget,registry,providers:{routine:{teach},academic:{verify:async c=>{reviews.push(c);calls++;return rejectNext&&n>1||rejectFirstHelp&&n===2?"REJECT":"PASS"}},intent:{screen:async p=>{calls++;if(screenFail)throw Object.assign(Error("screen"),{code:screenFail});assert.equal(p.objective,objective.title);return screenLabel}},safety:{screen:async p=>{screens.push(p.kind);calls++;return "SAFE"}}},digest:async s=>createHash("sha256").update(s).digest("hex"),maxCalls:limit,assessment:markAssessment,retention:updateRetention,generative:true});
 return {exec:(action,expectedRevision,fields={},rid,actor="pupil")=>engine.execute(actor,{requestId:rid||"r-"+action+"-"+expectedRevision,action,expectedRevision,...fields}),calls:()=>calls,teaching,reviews,screens,allow:()=>{broken=false}};
}
const start=f=>f.exec("start",0,{objectiveId:objective.id,mode:"lesson"});
test("context-aware clarification can retain the guided question and reserves checked teaching package",async()=>{
 const f=fixture(),s=await start(f);assert.equal(s.feedback.source,"fixture-checked");assert.equal(s.execution.lastTurn.unitsReserved,3);
 const h=await f.exec("help",s.revision,{message:"Can I use a chocolate bar instead of pizza?",retainQuestion:true});
 assert.equal(h.feedback.diagram.kind,"bar");assert.equal(h.session.question.id,s.session.question.id);assert.equal(h.execution.lastTurn.unitsReserved,5);
});
test("screening failures are service outcomes, not safety refusals",async()=>{
 for(const [error,code] of [["PROVIDER_TIMEOUT","timeout"],["PROVIDER_QUOTA_EXHAUSTED","provider-quota"],["INVALID_SCREEN_RESULT","screen-unavailable"]]){
  const f=fixture({screenFail:error}),s=await start(f),h=await f.exec("help",s.revision,{message:"I don't understand"});
  assert.equal(h.execution.outcome.kind,"service");assert.equal(h.execution.outcome.code,code);assert.equal(h.session.stage,s.session.stage);assert.ok(!h.feedback.text.startsWith("I cannot"));
 }
});
test("budget exhaustion reserves no incomplete teaching package and local welfare still takes priority",async()=>{
 const f=fixture({limit:4}),s=await start(f),before=f.calls();
 const h=await f.exec("help",s.revision,{message:"Can I get a diagram?"});assert.equal(h.execution.outcome.code,"internal-cap");assert.equal(f.calls(),before+1);
 const w=await f.exec("help",h.revision,{message:"I am scared to go home"});assert.equal(w.session.stage,"awaiting-teacher");assert.equal(f.calls(),before+1);
});
test("model-classified welfare remains available with only one unit left",async()=>{
 const f=fixture({limit:4,screenLabel:"WELFARE"}),s=await start(f),before=f.calls();
 const w=await f.exec("help",s.revision,{message:"Something bad happened to me"});assert.equal(w.session.stage,"awaiting-teacher");assert.equal(f.calls(),before+1);
});
test("correct answer is retained if subsequent generation fails, with idempotent continuation",async()=>{
 const f=fixture({failNext:true}),s=await start(f),id=s.session.question.id;
 const a=await f.exec("answer",s.revision,{questionId:id,answer:"2/8"},"one");assert.equal(a.evidence[objective.id].correct,1);assert.equal(a.execution.outcome.answerAccepted,true);assert.equal(a.session.question,null);assert.equal(a.execution.pendingContinuation,true);
 const replay=await f.exec("answer",s.revision,{questionId:id,answer:"2/8"},"one");assert.equal(replay.revision,a.revision);
 const read=await f.exec("status",a.revision);assert.equal(read.execution.pendingContinuation,true);assert.equal(read.evidence[objective.id].attempts,1);
 await assert.rejects(f.exec("answer",a.revision,{questionId:id,answer:"2"},"two"),/CONTINUATION_REQUIRED/);
 f.allow();const resumed=await f.exec("continue",a.revision);assert.equal(resumed.execution.pendingContinuation,false);assert.equal(resumed.session.stage,"independent");assert.equal(resumed.evidence[objective.id].attempts,1);
 const done=await f.exec("answer",resumed.revision,{questionId:resumed.session.question.id,answer:"6"});assert.equal(done.session.stage,"completed");assert.equal(done.evidence[objective.id].independent,1);
});
test("deferred answer is saved without AI; teacher pause and resume preserve the independent stage",async()=>{
 const f=fixture(),s=await start(f),before=f.calls();
 const a=await f.exec("answer",s.revision,{questionId:s.session.question.id,answer:"2",deferContinuation:true});assert.equal(a.execution.outcome.answerAccepted,true);assert.equal(a.execution.pendingContinuation,true);assert.equal(f.calls(),before);
 const paused=await f.exec("pause",a.revision,{},undefined,"teacher");assert.equal(paused.session.stage,"paused");
 const resumed=await f.exec("resume",paused.revision,{},undefined,"teacher");assert.equal(resumed.session.stage,"independent");assert.equal(resumed.execution.pendingContinuation,true);
 const next=await f.exec("continue",resumed.revision);assert.equal(next.execution.pendingContinuation,false);assert.equal(next.evidence[objective.id].attempts,1);
});
test("numerator entry accepts a matching full fraction and rejects wrong denominator without marking",()=>{
 const q={type:"numeric",prompt:"Complete 1/4 = ?/8. Enter the missing numerator.",answer:2,tolerance:0};
 assert.equal(markAssessment(q,"2").correct,true);assert.equal(markAssessment(q,"2/8").correct,true);assert.equal(markAssessment(q,"3/8").correct,false);assert.throws(()=>markAssessment(q,"2/7"),/ANSWER_FORMAT/);assert.equal(markAssessment({type:"numeric",answer:2,tolerance:0},"2/8").correct,false);
});
test("unknown provider screening label is an unavailable screening result",async()=>{
 const p=makeModelProvider(async()=>({response:"unknown"}),"fixture");
 await assert.rejects(p.screen({kind:"input",text:"Hello"}),/INVALID_SCREEN_RESULT/);
});
test("retained-question help regenerates once after an explicit academic rejection and guards only the approved explanation",async()=>{
 const f=fixture({rejectFirstHelp:true}),s=await start(f),q=s.session.question;
 const h=await f.exec("help",s.revision,{message:"Could we use a chocolate bar and a diagram?",retainQuestion:true});
 assert.equal(h.feedback.source,"fixture-checked");
 assert.deepEqual(h.session.question,q);
 assert.equal(f.teaching.length,3);
 assert.equal(f.teaching[1].retainedPrompt,q.prompt);
 assert.equal(f.teaching[2].retryAcademic,true);
 assert.equal(f.teaching[2].retryFormat,undefined);
 assert.deepEqual(f.reviews.slice(1).map(x=>x.candidate.question.id),[q.id,q.id]);
 assert.equal(f.screens.filter(x=>x==="output").length,2); // Opening + one approved explanation.
});
test("two academic rejections preserve the retained question and never release unchecked help",async()=>{
 const f=fixture({rejectNext:true}),s=await start(f),q=s.session.question;
 const h=await f.exec("help",s.revision,{message:"Show a chocolate bar",retainQuestion:true});
 assert.equal(h.execution.outcome.code,"academic-rejected");
 assert.deepEqual(h.session.question,q);
 assert.equal(f.teaching.length,3);
 assert.equal(f.screens.filter(x=>x==="output").length,1); // Checked opening only.
 assert.notEqual(h.feedback.source,"fixture-checked");
});
test("retained fractions prompt uses a different worked example, including on academic retry",async()=>{
 const prompts=[];
 const model=makeModelProvider(async(_key,args)=>{prompts.push(args.messages[0].content);return {response:{text:"Test",sourceIds:["ref"],diagram:null,exercise:{}}};},"fixture");
 const c={generative:true,objectiveId:"mathematics-1",stage:"guided",sources:[{id:"ref"}],presentation:{shape:"bar"},retainQuestion:true,retainedPrompt:"Complete 1/2 = ?/8. Enter the missing numerator."};
 await model.teach(c);
 await model.teach({...c,retryAcademic:true});
 for(const prompt of prompts){
  const d=JSON.parse(prompt.match(/"diagram":(\{[^}]+\})/)[1]);
  assert.equal(d.kind,"bar");
  assert.notEqual(d.selected*2,d.parts);
  assert.match(prompt,/schema-only/);
 }
 assert.notEqual(prompts[0].match(/"diagram":(\{[^}]+\})/)[1],prompts[1].match(/"diagram":(\{[^}]+\})/)[1]);
});
