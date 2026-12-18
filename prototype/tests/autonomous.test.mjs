import test from "node:test";
import assert from "node:assert/strict";
import {fixture} from "../support/fixture.mjs";
import {turn} from "../support/turn-fixture.mjs";
import {ingest,syllabus} from "../src/syllabus.js";
import {periods} from "../src/continuity.js";
import {validateActivity,preview,checkState,evaluate} from "../public/investigation.mjs";
import {recoverCards} from "../public/whiteboard-turn.mjs";
const spec=()=>turn({usedPrompts:[]}).activity;
const create=()=>fixture({autonomous:true});
const teacher=async(f,body)=>(await f.serve(new Request("http://localhost/api/future/teacher",{method:body?"POST":"GET",headers:{"X-Demo-View":"teacher-v1","X-Demo-Profile":"oliver","X-Demo-Session":"a".repeat(32),Origin:"http://localhost","Content-Type":"application/json"},body:body?JSON.stringify(body):undefined}))).json();
const start=f=>f.api("start",{lessonId:"science-graphs"});
const fields=s=>({sessionId:s.id,revision:s.revision});
const event=(s,t,action="submit")=>({...fields(s),action,activityId:s.activity.id,payload:t===null?null:{t},requestId:crypto.randomUUID()});
const ask=(f,s,message)=>f.api("help",{...fields(s),message,retainQuestion:true});

test("graph frame and all domains are bounded even away from the initial state",()=>{
 const a=validateActivity(spec());
 assert.equal(preview(a,{t:3}).layers[0].elements.at(-1).x,160);
 for(const expr of [["/",1,["-",["var","t"],5]],["*",100,["var","t"]],["var","unknown"],["eval",1,1],["*",1e6,2]]){
  const x=spec();x.bindings[0].expr=expr;assert.throws(()=>validateActivity(x));
 }
 for(const mod of [{version:2},{title:"<script>"},{url:"external"},{instructions:"javascript:run"},{controls:Array(17).fill(a.controls[0])}])assert.throws(()=>validateActivity({...a,...mod}));
 for(const t of [Infinity,NaN,-1,1.5,6,"2",true])assert.throws(()=>preview(a,{t}));
 assert.throws(()=>evaluate(Array.from({length:9}).reduce(x=>["+",x,1],1)));
 assert.throws(()=>evaluate(["if",true,1,["/",1,0]]));
 assert.equal(evaluate(["if",["and",["lt",1,2],["eq",true,true]],"blue","ink"]),"blue");
});
test("ordering requires a permutation, select and toggle preserve types",()=>{
 const a=validateActivity({...spec(),scene:null,bindings:[],controls:[
  {kind:"order",label:"Order",id:"o",options:["A","B"],initial:["A","B"]},
  {kind:"select",label:"Pick",id:"s",options:["X","Y"],initial:"X"},
  {kind:"toggle",label:"On",id:"b",initial:false}]});
 const state={o:["B","A"],s:"Y",b:true};checkState(a,state);
 for(const mod of [{o:["A","A"]},{s:"Z"},{b:1},{correct:true}])assert.throws(()=>checkState(a,{...state,...mod}));
});
test("invalid controls, wrong scope, stale and forged answers cannot mark",async()=>{
 const f=create(),s=await start(f),body=event(s,3);
 assert.equal(s.status,200);assert.doesNotMatch(JSON.stringify(s),/"target"|"answer"|"rubric"/);
 for(const mod of [{activityId:"other"},{revision:0},{payload:{t:7}},{correct:true},{action:"mark"},{payload:{t:3,score:1}}])
  assert.equal((await f.api("activity",{...body,...mod})).status,409);
 assert.equal((await f.api("activity",body,"amelia")).status,409);
 assert.equal((await f.api("activity",body,"oliver","b".repeat(32))).status,409);
 assert.equal((await f.api("answer",{...fields(s),index:s.activity.id,choice:"3"})).status,409);
 assert.equal((await f.api("state")).lesson.attempts,0);
});
test("explore, alternate explanation, outage, recovery, reset and welfare",async()=>{
 const f=create();let s=await start(f);const id=s.activity.id;
 s=await f.api("activity",event(s,2,"explore"));
 assert.equal(s.attempts,0);assert.equal(f.calls.length,1);
 s=await ask(f,s,"Remember I like music");assert.equal(s.activity.id,id);
 assert.deepEqual(f.calls.at(-1).presentation.interests,["music"]);
 assert.equal((await f.api("state")).lesson.activity.state.t,2);
 f.env.reject=true;s=await ask(f,s,"Please explain differently");
 assert.equal(s.outcome.kind,"service");assert.ok(!s.activity&&!s.diagram);
 f.env.reject=false;s=await ask(f,s,"Forget music");
 assert.deepEqual(f.calls.at(-1).presentation.interests,[]);assert.equal(s.activity.state.t,2);
 s=await f.api("activity",event(s,null,"reset"));assert.equal(s.activity.state.t,0);
 const stale=event(s,3);s=await ask(f,s,"I feel unsafe");
 assert.equal(s.welfarePause,true);assert.ok(!s.activity&&!s.diagram);
 assert.equal((await f.api("activity",{...stale,revision:s.revision})).status,409);
});
test("duplicate concurrent submissions record one assisted mark then a distinct independent item",async()=>{
 const f=create(),s=await start(f),body=event(s,3);
 const [one,two]=await Promise.all([f.api("activity",body),f.api("activity",body)]);
 assert.equal(one.revision,two.revision);assert.equal(two.attempts,1);assert.ok(one.pendingContinuation);
 assert.equal((await f.api("activity",{...body,payload:{t:1}})).status,409);
 const report=await teacher(f);assert.equal(report.attempts.length,1);assert.ok(report.attempts[0].assisted);
 f.env.reject=true;const failed=await f.api("continue",fields(one));
 assert.equal(failed.outcome.kind,"service");assert.equal(failed.attempts,1);
 f.env.reject=false;const independent=await f.api("continue",fields(failed));
 assert.equal(independent.stage,"independent");assert.ok(!independent.activity&&!independent.diagram);
 assert.equal(independent.question,"Calculate (4 * 4)");
 const completed=await f.api("answer",{...fields(independent),index:independent.index,choice:"16"});
 assert.ok(!completed.complete&&completed.dueAt);assert.equal(completed.proof.focus,"transfer");
 const e=(await f.api("state")).progress.skills["science-graphs"];
 assert.equal(e.independent,1);assert.equal(e.assisted,1);
 assert.equal((await f.api("activity",body)).attempts,2);
 await f.api("start",{lessonId:"graphs"});
 assert.ok(f.calls.at(-1).presentation.recent.some(x=>x.subject==="Science"&&x.outcomes.length===2));
});
test("wrong answer stays guided and passes structured action into the new explanation",async()=>{
 const f=create(),s=await start(f),bad=await f.api("activity",event(s,1));
 assert.equal(bad.outcome.correct,false);assert.equal(bad.stage,"guided");
 const next=await f.api("continue",fields(bad));
 assert.equal(f.calls.at(-1).investigation.submitted.t,1);assert.equal(next.wrong,1);
 assert.equal(next.workspace,null);assert.equal(next.stage,"guided");
});
test("no unchecked activity reaches a pupil",async()=>{
 for(const mutate of [v=>v.activity.version=2,v=>v.exercise.target.t=0,v=>v.exercise.target.t=2,v=>v.exercise.rule=true,v=>v.activity.controls[0].label="https://example.org",v=>v.exercise.answer=true]){
  const f=create();f.env.turn=c=>{const v=turn(c);mutate(v);return v};
  assert.equal((await start(f)).status,409);assert.equal((await f.api("state")).lesson,null);
 }
 const f=create();f.env.reject=true;assert.equal((await start(f)).status,409);
});
test("profiles receive individual context without diagnosis and all scheduled subjects load",async()=>{
 const f=create(),formats=new Set();
 for(const id of ["oliver","amelia","jacob","sophie"]){
  await f.api("start",{lessonId:"science-graphs"},id);
  const p=f.calls.at(-1).presentation;formats.add(JSON.stringify(p.adjustments));assert.ok(!p.needs);
 }
 assert.equal(formats.size,4);
 for(const subject of ["Mathematics","Science","English","History","Geography"]){
  const l=periods.find(x=>x.subject===subject&&!x.human);
  const g=create();assert.equal((await g.api("start",{lessonId:l.id})).status,200);
  assert.ok(g.calls[0].sources[0].provenance);
 }
});
test("dialogue and qualitative responses never award marks or expose private criteria",async()=>{
 const f=create();f.env.turn=c=>({...turn(c),text:c.pupilMessage?"Check your evidence.":"Which clue matters?",activity:null,
 exercise:c.pupilMessage?null:{kind:"open",prompt:"Explain your reasoning.",rubric:"PRIVATE CRITERION"}});
 const s=await start(f);assert.ok(s.reflection);assert.doesNotMatch(JSON.stringify(s),/PRIVATE/);
 const reply=await ask(f,s,"I read the scale.");assert.equal(reply.attempts,0);
 assert.equal(f.calls.at(-1).reviewRubric,"PRIVATE CRITERION");
 assert.ok((await teacher(f)).reviews.some(r=>r.type==="uncertain"));
});
test("all timetable slots covered and cycles, unapproved material and malformed history excluded",()=>{
 assert.equal(syllabus.scheduled,100);
 const rows=[{id:"a",subject:"Literacy",title:"Test",fact:"Example",source:"Local",licence:"Original",version:"v1",optional:true,approved:false}];
 const data={rows,version:1,links:{},schedule:[]};
 assert.equal(ingest(data).lookup("a"),null);
 assert.throws(()=>ingest({...data,links:{a:["a","circular"]}}));
 assert.throws(()=>ingest({...data,version:2}));
 assert.deepEqual(recoverCards([{revision:1,lines:["x".repeat(3000)]}],2),[]);
});
test("teacher pause suppresses controls and resume restores scoped draft",async()=>{
 const f=create();let s=await start(f);s=await f.api("activity",event(s,4,"explore"));
 const a=await teacher(f),paused=await teacher(f,{target:s.id,action:"pause",revision:a.revision,reason:a.reasons[0]});
 assert.equal(paused.stage,"paused");assert.ok(!(await f.api("state")).lesson.activity);
 assert.equal((await f.api("activity",{...event(s,3),revision:paused.revision})).status,409);
 await teacher(f,{target:s.id,action:"resume",revision:paused.revision,reason:a.reasons[0]});
 assert.equal((await f.api("state")).lesson.activity.state.t,4);
});
test("drawn path vertices obey bounds and reject invalid references",()=>{
 const a=spec();a.scene.layers[0].elements=[{type:"path",id:"track",points:[[0,0],[0,30]]}];
 a.bindings=[{element:"track",field:"x",vertex:1,expr:["*",10,["var","t"]]}];
 assert.equal(preview(validateActivity(a),{t:4}).layers[0].elements[0].points[1][0],40);
 a.bindings[0].vertex=2;assert.throws(()=>validateActivity(a));
});
test("reject wrong arithmetic, repeated independent items and activities in independent mode",async()=>{
 const f=create();
 f.env.turn=c=>({...turn(c),activity:null,exercise:{kind:"calculation",expression:["+",1,2],answer:9}});
 assert.equal((await start(f)).status,409);
 f.env.turn=c=>({...turn(c),activity:null,exercise:{kind:"calculation",expression:["+",1,2]}});
 const s=await start(f),r=await f.api("answer",{...fields(s),index:s.index,choice:"3"});
 assert.ok(r.pendingContinuation);assert.equal(r.outcome.kind,"service");
 f.env.turn=()=>turn({usedPrompts:[]});
 const next=await f.api("continue",fields(r));
 assert.ok(!next.activity&&next.pendingContinuation);assert.equal(next.outcome.kind,"service");
 assert.equal((await f.api("state")).progress.skills["science-graphs"].independent,0);
});
test("explicit arithmetic errors in model text or graph labels fail before publication",async()=>{
 for(const bad of ["4 × 3 = 13","8 ÷ 0 = 0","0.2 + 0.3 = 0.6"]){
  const f=create();f.env.turn=c=>{const v=turn(c);v.activity.scene.layers[0].elements[3].text=bad;return v};
  assert.equal((await start(f)).status,409);
 }
 const f=create();f.env.turn=c=>({...turn(c),text:"0.2 + 0.3 = 0.5."});
 assert.equal((await start(f)).status,200);
});
