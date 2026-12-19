import test from "node:test";
import assert from "node:assert/strict";
import {fixture} from "../support/fixture.mjs";
import {periods,prior} from "../src/continuity.js";
import {ACTIVITIES} from "../src/activities.js";
const action=(v,x)=>({sessionId:v.id,revision:v.revision,...x});
const work=(v,x)=>action(v,{action:{activityId:v.workspace.id,...x}});
const answer=(v,choice)=>action(v,{index:v.index,choice});
test("four profiles, actual Worker with transport fixture, draft gate and independent completion",async()=>{
 const {api,calls}=fixture();
 for(const p of ["oliver","amelia","jacob","sophie"]){
  const send=(path,b)=>api(path,b,p);
  let v=await send("start",{lessonId:"d1-p1"});
  assert.equal(v.workspace.kind,"pizza-sharing");
  assert.equal((await send("answer",action(v,{index:"generated-1",choice:"2"}))).status,409);
  assert.equal((await send("workspace",work(v,{count:3,html:"x"}))).status,409);
  const stale=work(v,{count:2});
  v=await send("workspace",stale);assert.match(v.cue,/Two quarters/);
  assert.equal((await send("workspace",stale)).status,409);
  v=await send("workspace",work(v,{count:3}));
  assert.equal(v.workspace.check,true);
  v=await send("workspace",work(v,{value:"6"}));
  v=await send("answer",answer(v,"2"));assert.equal(v.stage,"independent");
  v=await send("answer",answer(v,"4"));assert.equal(v.complete,true);
  const r=await send("state");
  assert.equal(r.progress.skills["mathematics-1"].independent,1);
  assert.equal(r.lesson.complete,true);
 }
 assert.deepEqual(calls.filter(x=>x.reason==="lesson-start").map(x=>x.presentation.format),["text","pictures","interactive","worked"]);
 assert.equal((await api("state",null,"oliver","b".repeat(32))).lesson,null);
});
test("changes precede generation and survive reload; rejected and unsafe requests roll back",async()=>{
 const {api,calls,env}=fixture();
 let v=await api("start",{lessonId:"d1-p1"});
 v=await api("help",action(v,{message:"Remember pictures and shorter steps for maths"}));
 assert.equal(calls.at(-1).presentation.pace,"short");
 assert.equal((await api("state")).lesson.plan.format,"pictures");
 env.reject=true;
 assert.equal((await api("help",action(v,{message:"Always use audio"}))).status,409);
 assert.equal((await api("state")).lesson.plan.format,"pictures");
 env.reject=false;
 v=(await api("state")).lesson;
 v=await api("help",action(v,{message:"unsafe always use text"}));
 assert.equal(v.plan.format,"pictures");
 v=await api("help",action(v,{message:"I am scared to go home. Remember text"}));
 assert.equal(v.welfarePause,true);
 assert.equal((await api("workspace",action(v,{action:{}}))).status,409);
});
test("authored activities validate across every non-supervised objective",async()=>{
 for(const [id,a] of Object.entries(ACTIVITIES)){
  const l=periods.find(x=>x.topicId===id);
  if(l.human)continue;
  const {api}=fixture();
  const v=await api("start",{lessonId:l.id});
  assert.equal(v.workspace?.kind,a.kind,id);
  const fields=a.kind==="pizza-sharing"?{count:3}:a.kind==="sequence"?{order:a.expected}:a.kind==="simulation"?{values:a.expected}:{placements:Object.fromEntries(a.items.map(i=>[i.id,i.group]))};
  const n=await api("workspace",work(v,fields));
  assert.ok(n.question,id);
 }
});
test("fraction mistake, supported recovery, linked practice and no invented evidence",async()=>{
 const {api}=fixture();
 let v=await api("start",{lessonId:"d1-p1"});
 v=await api("workspace",work(v,{count:3}));
 v=await api("answer",answer(v,"1"));assert.match(v.cue,/numerator stayed/);
 v=await api("workspace",work(v,{count:3}));
 v=await api("answer",answer(v,"4"));
 v=await api("answer",answer(v,"6"));assert.equal(v.complete,true);
 v=await api("start",{lessonId:"percentages"});
 assert.equal(v.prior.link.status,"recorded");
 assert.equal(v.workspace.topic,"percentages");
 const other=await api("start",{lessonId:"science-graphs"},"amelia");
 assert.equal(other.prior.link.status,"no evidence");
});
test("repeated difficulty triggers a checked bridge on the following lesson",async()=>{
 for(const [id,next] of [["mathematics-1","percentages"],["graphs","science-graphs"],["mathematics-2",periods.find(x=>x.topicId==="mathematics-3").id],["history-2",periods.find(x=>x.topicId==="history-4").id]]){
  const {api,data}=fixture();
  const l=periods.find(x=>x.topicId===id)?.id||id;
  let v=await api("start",{lessonId:l});
  const wrong=id==="graphs"?{value:"0"}:id==="history-2"?{order:v.workspace.items.map(i=>i.id)}:id==="mathematics-2"?{values:{position:0}}:{count:1};
  for(let i=0;i<2;i++)v=await api("workspace",work(v,wrong));
  const right=id==="graphs"?{value:"10"}:id==="history-2"?{order:ACTIVITIES[id].expected}:id==="mathematics-2"?{values:{position:3}}:{count:3};
  v=await api("workspace",work(v,right));
  const check=id==="graphs"?"12":id==="history-2"?"1241":id==="mathematics-2"?"-3":"6";
  v=await api("workspace",work(v,{value:check}));
  v=await api("answer",answer(v,v.options[0]||"2"));
  v=await api("answer",answer(v,v.options[0]||"4"));
  assert.equal(v.complete,true);
  const key=[...data.keys()].find(k=>k.startsWith("future-v1"));
  // Advance the synthetic clock for due retrieval by moving the previous due timestamp.
  data.get(key).learning.spacing[id].dueAt=Date.now()-1;
  v=await api("start",{lessonId:next});
  assert.equal(v.workspace.topic,id);
  assert.equal(v.workspace.check,true);
  v=await api("workspace",work(v,{value:"0"}));
  assert.equal(v.workspace.check,false);
  v=await api("workspace",work(v,id==="graphs"?{value:"12"}:right));
  v=await api("workspace",work(v,{value:id==="graphs"?"14":id==="history-2"?"1244":id==="mathematics-2"?"-6":"12"}));
  assert.notEqual(v.workspace.topic,id);
  assert.equal(v.lessonId,next);
 }
});
test("all 100 Future timetable launches use checked teaching or stay supervised",async()=>{
 assert.equal(periods.length,100);
 for(const {id,human} of periods){
  const {api,calls}=fixture();
  const v=await api("start",{lessonId:id});
  assert.equal(v.status,200,id);
  if(human){assert.equal(v.human,true);assert.equal(calls.length,0)}
  else assert.ok(v.workspace,id);
 }
});
test("subject preferences survive actual lesson transitions and apply before generation",async()=>{
 const {api,calls}=fixture();
 let v=await api("start",{lessonId:"d1-p1"});
 v=await api("help",action(v,{message:"Always use pictures in maths"}));
 v=await api("workspace",work(v,{count:3}));
 v=await api("answer",answer(v,"4"));
 v=await api("answer",answer(v,"6"));
 v=await api("start",{lessonId:"d1-p4"});
 assert.equal(v.plan.format,"text");
 v=await api("help",action(v,{message:"Remember short steps for history"}));
 v=await api("help",action(v,{message:"I prefer pictures in history"}));
 assert.equal(v.plan.pace,"short");assert.equal(v.plan.format,"pictures");
 const a=ACTIVITIES["history-1"];
 v=await api("workspace",work(v,{placements:Object.fromEntries(a.items.map(i=>[i.id,i.group]))}));
 v=await api("answer",answer(v,v.options[0]));
 v=await api("answer",answer(v,v.options[0]));
 assert.equal(v.complete,true);
 v=await api("start",{lessonId:periods.find(x=>x.topicId==="mathematics-2").id});
 assert.equal(calls.at(-1).presentation.format,"pictures");
 assert.equal(calls.at(-1).presentation.pace,"standard");
 assert.equal((await api("state")).lesson.plan.format,"pictures");
});

test("GPT-OSS uses ordinary messages and accepts only a candidate for existing validation",async()=>{
 const {makeModelProvider}=await import("../../orchestration/src/providers.mjs");
 const candidate={text:"A half is two of four equal parts",sourceIds:["lesson-reference"],diagram:null,exercise:{}};
 const p=makeModelProvider(async(model,input)=>{assert.equal(input.response_format,undefined);return {response:candidate};},"@cf/openai/gpt-oss-20b");
 assert.deepEqual(await p.teach({generative:true}),candidate);
 const provider=makeModelProvider(async()=>({choices:[{message:{content:"` ` `json\n".replaceAll(" ","")+JSON.stringify(candidate)+"\n` ` `".replaceAll(" ","")}}]}),"@cf/openai/gpt-oss-20b");
 assert.deepEqual(await provider.teach({generative:true}),candidate);
 const {api,env}=fixture();env.reject=true;
 const denied=await api("start",{lessonId:"d1-p1"});
 assert.equal(denied.status,409);assert.equal(denied.stage,"academic-verification");
 assert.equal((await api("state")).lesson,null);
});

test("v3: turning ENABLE_CLAUDE off stops live teaching at once, with no further Bedrock call",async()=>{
 const {api,env,calls,requests}=fixture();
 assert.equal((await api("status")).enabled,true);
 assert.equal((await api("start",{lessonId:"d1-p1"})).feedbackSource,"live-checked");
 assert.equal(calls.length,1);
 const before=requests.length;
 env.ENABLE_CLAUDE="false";
 const x=await api("start",{lessonId:"d1-p1"},"oliver","c".repeat(32));
 assert.equal(x.status,503);assert.equal(x.stage,"claude-switched-off");
 assert.equal(calls.length,1);assert.equal(requests.length,before);
});

test("v3: requests go to Bedrock London with the secret as a bearer token; Sonnet teaches, Haiku checks",async()=>{
 const {api,requests}=fixture();
 const v=await api("start",{lessonId:"d1-p1"});
 assert.equal(v.status,200);assert.equal(v.feedbackSource,"live-checked");
 assert.ok(requests.length>=3);
 for(const r of requests){
  assert.match(r.url,/^https:\/\/bedrock-runtime\.eu-west-2\.amazonaws\.com\/model\/[^/]+\/converse$/);
  assert.equal(r.authorization,"Bearer test-only-bedrock-key-0000");
 }
 const teach=requests.filter(r=>r.body.system[0].text.startsWith("You are a professional AI tutor"));
 const checks=requests.filter(r=>!r.body.system[0].text.startsWith("You are a professional AI tutor"));
 assert.ok(teach.length>=1&&checks.length>=2);
 assert.ok(teach.every(r=>r.model==="eu.anthropic.claude-sonnet-5-5"));
 assert.ok(checks.every(r=>r.model==="eu.anthropic.claude-haiku-5-5"));
});

test("v3: without the API key live teaching stays off and nothing is sent",async()=>{
 const {api,env,requests}=fixture();
 env.BEDROCK_API_KEY="";
 const v=await api("start",{lessonId:"d1-p1"});
 assert.equal(v.status,503);assert.equal(v.stage,"claude-missing-api-key");assert.equal(requests.length,0);
});

test("one invalid hosted candidate gets one bounded retry with schema-specific instruction",async()=>{
 const {api,env,calls}=fixture();
 const run=env.AI.run;
 let attempts=0;
 env.AI.run=async(model,options)=>{
  if(options.messages[0].content.startsWith("You are a professional AI tutor")){
   attempts++;
   if(attempts===1)return {response:JSON.stringify({text:"A fraction compares part and whole."})};
   assert.match(options.messages[0].content,/A prior attempt failed/);
  }
  return run(model,options);
 };
 const v=await api("start",{lessonId:"d1-p1"});
 assert.equal(v.status,200);assert.equal(v.feedbackSource,"live-checked");
 assert.equal(attempts,2);assert.equal(calls.length,1);
});

test("live adapter proposes a fresh fractions task instead of copying a previous example",async()=>{
 const {makeModelProvider}=await import("../../orchestration/src/providers.mjs");
 let prompt;
 const p=makeModelProvider(async(_,options)=>{prompt=options.messages[0].content;return {response:"{}"};},"@cf/openai/gpt-oss-20b");
 await p.teach({generative:true,objectiveId:"mathematics-1",stage:"guided",sources:[{id:"lesson-reference"}],
  previous:{diagram:{kind:"bar"}},usedPrompts:["complete 1/3 = ?/6. enter the missing numerator."]});
 assert.match(prompt,/"kind":"circle"/);
 assert.match(prompt,/"kind":"equivalent-numerator","numerator":1,"denominator":4,"multiplier":2/);
 assert.match(prompt,/use the exact exercise integers/);
});

test("a repeated model fraction becomes a fresh independently checked exercise",async()=>{
 const {api,env,calls}=fixture();
 const original=env.AI.run;
 let lastCandidate=null,reviews=0;
 env.AI.run=async(model,options)=>{
  const system=options.messages[0].content;
  if(system.startsWith("Verify"))reviews++;
  const result=await original(model,options);
  if(!system.startsWith("You are a professional AI tutor"))return result;
  const current=JSON.parse(result.response);
  if(lastCandidate)current.exercise=lastCandidate;
  lastCandidate=current.exercise;
  return {response:JSON.stringify(current)};
 };
 let v=await api("start",{lessonId:"d1-p1"});
 v=await api("help",action(v,{message:"Remember pictures for maths"}));
 assert.equal(v.status,200);
 assert.equal(v.feedbackSource,"live-checked");
 assert.equal(reviews,2);
 v=await api("workspace",work(v,{count:3}));
 assert.match(v.question,/Complete 2\/3 = \?\/6/);
 assert.equal(calls.length,2);
});

test("unscoped Future reads are denied even with Future turned off",async()=>{
 const {serve,env}=fixture();env.ENABLE_CLAUDE="false";
 assert.equal((await serve(new Request("http://localhost/api/future/state"))).status,403);
 assert.equal((await apiDisabled()).status,503);
 async function apiDisabled(){return serve(new Request("http://localhost/api/future/state",{headers:{"X-Demo-Profile":"oliver","X-Demo-Session":"a".repeat(32)}}));}
});

test("malformed model choice is replaced only by a reviewed same-objective item and is still checked",async()=>{
 const {api,env}=fixture();
 const run=env.AI.run;
 let reviewed=false;
 env.AI.run=async(model,options)=>{
  const system=options.messages[0].content;
  if(system.startsWith("Verify")){
   const c=JSON.parse(options.messages[1].content);
   if(c.objectiveId==="percentages"&&c.candidate.question.prompt==="What percentage is one half?")reviewed=true;
  }
  const result=await run(model,options);
  if(system.startsWith("You are a professional AI tutor")){
   const c=JSON.parse(options.messages[1].content);
   if(c.objectiveId==="percentages"){
    const candidate=JSON.parse(result.response);candidate.exercise={kind:"numeric",correct:50};return {response:JSON.stringify(candidate)};
   }
  }
  return result;
 };
 const v=await api("start",{lessonId:"percentages"});
 assert.equal(v.status,200);assert.equal(v.feedbackSource,"live-checked");
 assert.equal(v.workspace.topic,"percentages");assert.equal(reviewed,true);
});

test("v3: when the daily pence budget cannot cover a call, nothing is sent and progress is unchanged",async()=>{
 const {api,env,requests,serve}=fixture();
 env.CLAUDE_DAILY_BUDGET_PENCE="1";
 const v=await api("start",{lessonId:"d1-p1"});
 assert.equal(v.status,409);assert.match(v.error,/Teaching budget exhausted/);
 assert.equal(requests.length,0);
 assert.equal((await api("state")).lesson,null);
 const u=await (await serve(new Request("http://localhost/api/v3/usage"))).json();
 assert.equal(u.today.spentPence,0);assert.equal(u.today.limitPence,1);
});

test("v3: the usage report records tokens and pence per call, never lesson text",async()=>{
 const {api,serve}=fixture();
 await api("start",{lessonId:"d1-p1"});
 const u=await (await serve(new Request("http://localhost/api/v3/usage"))).json();
 assert.equal(u.build,"v3-claude");assert.equal(u.claude,true);
 assert.ok(u.today.calls>=3&&u.today.spentPence>0);
 for(const c of u.recentCalls)assert.deepEqual(Object.keys(c).sort(),["at","cacheReadTokens","inputTokens","model","outputTokens","pence","role"]);
});
