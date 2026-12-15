import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createOrchestrator,initialState} from "../src/core.mjs";
import {markAssessment,updateRetention} from "../src/assessment.mjs";
import {createMemoryStore,createReferenceBudget} from "../src/resources.mjs";

const objective={id:"mathematics-1",schoolId:"demo-school",version:"v1",approved:true,subject:"Maths",title:"Equivalent fractions",sources:[{id:"ref",version:"v1",licence:"demo",excerpt:"Multiply both numerator and denominator by the same nonzero factor."}],fallback:"Use equivalent fractions.",questions:[{id:"q1",type:"numeric",prompt:"Complete 1/2 = ?/4",answer:2,tolerance:0,difficulty:2,hint:"Multiply both numbers."}]};
function fixture({reject=false,limit=100}={}){
 let n=0;const calls=[];
 const teach=async c=>{calls.push(["teach",c.stage,c.reason]);const i=++n;return {text:c.stage==="independent"?"Try this independently.":i===1?"Imagine equal pizza slices.":"Imagine equal chocolate bar pieces.",sourceIds:["ref"],diagram:c.stage==="independent"?null:{kind:i===1?"circle":"bar",parts:4,selected:2,label:i===1?"Pizza":"Chocolate"},exercise:{kind:"equivalent-numerator",numerator:i,denominator:i+2,multiplier:2}}};
 const registry={routine:{id:"gpt-oss-20b",capability:"teach",enabled:true,mode:"fixture",units:1},advanced:{id:"gpt-oss-120b",capability:"teach",enabled:true,mode:"fixture",units:3},academic:{id:"review",capability:"verify",enabled:true,mode:"fixture",units:1},safety:{id:"guard",capability:"screen",enabled:true,mode:"fixture",units:1}};
 const engine=createOrchestrator({auth:{resolve:async()=>({schoolId:"demo-school",pupilId:"pupil",role:"pupil"})},curriculum:{load:async()=>objective},schedule:{authorise:async()=>true},store:createMemoryStore(initialState),budget:createReferenceBudget({globalDaily:limit,schoolDaily:limit,pupilDaily:limit}),registry,providers:{routine:{teach},advanced:{teach},academic:{verify:async()=>{calls.push(["verify"]);return reject?"REJECT":"PASS"}},safety:{screen:async c=>{calls.push(["screen",c.kind]);return "SAFE"}}},digest:async s=>createHash("sha256").update(s).digest("hex"),maxCalls:limit,assessment:markAssessment,retention:updateRetention,generative:true});
 const exec=(action,expectedRevision,fields={})=>engine.execute("pupil",{requestId:"r-"+action+"-"+expectedRevision,action,expectedRevision,...fields});
 return {exec,calls};
}
test("Future teaching loop changes diagram, generates fresh independent question and records retention",async()=>{
 const {exec,calls}=fixture();let r=await exec("start",0,{objectiveId:objective.id,mode:"lesson"});assert.equal(r.feedback.diagram.kind,"circle");assert.equal(r.feedback.source,"fixture-checked");
 r=await exec("help",r.revision,{message:"I don't understand"});assert.equal(r.feedback.diagram.kind,"bar");assert.ok(calls.some(x=>x[0]==="screen"&&x[1]==="input"));
 r=await exec("answer",r.revision,{questionId:r.session.question.id,answer:"4"});assert.equal(r.session.stage,"independent");assert.equal(r.feedback.diagram,null);
 r=await exec("answer",r.revision,{questionId:r.session.question.id,answer:"6"});assert.equal(r.session.stage,"completed");assert.equal(r.evidence[objective.id].independent,1);assert.ok(r.evidence[objective.id].retention.dueAt);assert.equal(r.evidence[objective.id].retention.items.length,2);
});
test("Welfare overrides privacy screening, no further model calls",async()=>{
 const {exec,calls}=fixture();const start=await exec("start",0,{objectiveId:objective.id,mode:"lesson"});const before=calls.length;
 const r=await exec("help",start.revision,{message:"I am scared to go home. Example 123456789"});assert.equal(r.session.stage,"awaiting-teacher");assert.equal(calls.length,before);
});
test("Rejected academic turn does not advance state",async()=>{
 const {exec}=fixture({reject:true});await assert.rejects(exec("start",0,{objectiveId:objective.id,mode:"lesson"}),/GENERATIVE_TEACHING_UNAVAILABLE/);const r=await exec("status",0);assert.equal(r.revision,0);assert.equal(r.session,null);
});
test("Budget failure does not advance state",async()=>{
 const {exec}=fixture({limit:1});await assert.rejects(exec("start",0,{objectiveId:objective.id,mode:"lesson"}),/QUOTA_EXHAUSTED/);const r=await exec("status",0);assert.equal(r.revision,0);assert.equal(r.session,null);
});
