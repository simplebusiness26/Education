import test from "node:test";
import * as A from "../src/assessment.mjs";
import * as M from "../src/cloudflare.mjs";
import * as DB from "../src/postgres.mjs";
async function verify(A,M,DB){
 const checks=[];const check=(n,v)=>{if(!v)throw Error("FAIL "+n+"; passed "+checks.length);checks.push(n)};
 async function reject(n,fn,code){try{await fn();throw Error("unexpected success")}catch(e){check(n,e.code===code||e.message===code)}}
 check("Equivalent fractions exactly marked",A.markAssessment({type:"fraction",answer:"1/2"},"4/8").correct);
 check("Negative fractional equivalence",A.markAssessment({type:"fraction",answer:"-1/2"},"1/-2").correct);
 check("Negative decimal zero sign",A.markAssessment({type:"fraction",answer:"-1/2"},"-0.5").correct);
 check("Wrong fraction rejected",!A.markAssessment({type:"fraction",answer:"1/2"},"3/8").correct);
 await reject("Zero denominator rejected",()=>A.rational("1/0"),"INVALID_ANSWER");
 await reject("Expression injection rejected",()=>A.rational("2+2"),"INVALID_ANSWER");
 check("Exact numeric tolerance",A.markAssessment({type:"numeric",answer:0.3,tolerance:0.01},"0.31").correct);
 check("Outside tolerance rejected",!A.markAssessment({type:"numeric",answer:0.3,tolerance:0.01},"0.3101").correct);
 check("Multi-select order independent",A.markAssessment({type:"multi-select",options:["a","b","c"],answer:["a","c"]},["c","a"]).correct);
 await reject("Duplicate selection invalid",()=>A.markAssessment({type:"multi-select",options:["a","b"],answer:["a"]},["a","a"]),"INVALID_ANSWER");
 check("Ordered response checked",A.markAssessment({type:"ordered",answer:["a","b"]},["a","b"]).correct&&!A.markAssessment({type:"ordered",answer:["a","b"]},["b","a"]).correct);
 check("Rubric goes to human review",A.markAssessment({type:"rubric",criteria:[{id:"c",description:"Evidence",max:3}]},"An answer").status==="human-review");
 let p=A.updateRetention(null,{id:"e1",itemId:"q1",at:1000,correct:true,independent:false});
 check("Assisted work is not independent mastery",p.independent===0&&p.assisted===1);
 p=A.updateRetention(p,{id:"e2",itemId:"q2",at:2000,correct:true,independent:true});
 check("Independent evidence schedules revision",p.independent===1&&p.dueAt===2000+86400000);
 p=A.updateRetention(p,{id:"e3",itemId:"q2",at:3000,correct:true,independent:true});
 check("Immediate repeat not new independent retention",p.independent===1);
 p=A.updateRetention(p,{id:"e4",itemId:"q3",at:4000,correct:false,independent:true});
 check("Wrong answer shortens retrieval interval",p.streak===0&&p.dueAt===4000+86400000);
 check("Prerequisite filter and revision due order",A.planRevision([{id:"a",approved:true,prerequisites:[]},{id:"b",approved:true,prerequisites:["a"]},{id:"c",approved:true,prerequisites:["missing"]}],{a:{retention:p}},5000).map(x=>x.objectiveId).join(",")==="b");
 const calls=[];const ai={run:async(model,opts)=>{calls.push({model,opts});if(model===M.MODELS.whisper)return {text:"One half"};if(model===M.MODELS.vision)return {response:"One half is written."};if(model===M.MODELS.speech){let i=0;return {getReader:()=>({read:async()=>i++?{done:true}:{done:false,value:new Uint8Array([73,68,51])},cancel:async()=>{},releaseLock(){}})};}if(model===M.MODELS.guard)return {response:"safe"};return {response:'{"text":"Use equal groups.","sourceIds":["s1"]}'};}};
 let cf=M.createCloudflareProviders(ai,{syntheticOnly:true,freePlanVerified:false,capabilities:["routine","advanced","guard"]});
 check("Paid-risk activation denied",!cf.registry.routine.enabled&&!cf.registry.advanced.enabled);
 await reject("Disabled provider cannot call network",()=>cf.providers.routine.teach({}),"LIVE_DISABLED");
 check("No calls before authorised free gate",calls.length===0);
 cf=M.createCloudflareProviders(ai,{syntheticOnly:true,freePlanVerified:true,capabilities:["routine","advanced","guard"]});
 await cf.providers.routine.teach({});await cf.providers.advanced.teach({});
 check("Real API model IDs selected, low reasoning",calls[0].model===M.MODELS.routine&&calls[1].model===M.MODELS.advanced&&calls[1].opts.reasoning_effort==="low");
 check("Separate guard response normalised",await cf.providers.safety.screen({kind:"output",text:"Use equal groups."})==="SAFE");
 const wav=new Uint8Array(20);wav.set([82,73,70,70],0);wav.set([87,65,86,69],8);
 const png=new Uint8Array(20);png.set([137,80,78,71,13,10,26,10]);
 const grant={allowed:true,syntheticOnly:true,schoolId:"school",pupilId:"pupil"};
 const policy={syntheticOnly:true,freePlanVerified:true,visionLicenceAccepted:true,capabilities:["whisper","vision","speech"]};
 const ports={binding:ai,policy,authorise:async()=>grant,fixtures:async(g,id)=>id==="wav"?{id,synthetic:true,mime:"audio/wav",bytes:wav}:{id,synthetic:true,mime:"image/png",bytes:png},approvedResponse:async(g,id)=>({id,schoolId:g.schoolId,pupilId:g.pupilId,approved:true,text:"Use equal groups."}),reserve:async()=>({ok:true}),scan:async bytes=>({ok:true,bytes}),screen:async()=>"SAFE",base64:()=>"fixture-base64"};
 let media=M.createMediaService(ports);
 check("Whisper response requires learner confirmation",(await media("test",{kind:"speech-in",fixtureId:"wav",requestId:"r1"})).requiresConfirmation);
 check("Vision response requires confirmation",(await media("test",{kind:"image-in",fixtureId:"png",requestId:"r2"})).requiresConfirmation);
 check("TTS uses server-approved response, not supplied text",(await media("test",{kind:"speech-out",responseId:"s1",requestId:"r3",text:"unapproved"})).bytes.length===3&&calls.at(-1).opts.text==="Use equal groups.");
 await reject("Vision licence not silently accepted",()=>M.createMediaService({...ports,policy:{...policy,visionLicenceAccepted:false}})("test",{kind:"image-in",fixtureId:"png",requestId:"r4"}),"VISION_LICENCE_REQUIRED");
 await reject("Media denied without scanner",()=>M.createMediaService({...ports,scan:async()=>({ok:false})})("test",{kind:"speech-in",fixtureId:"wav",requestId:"r5"}),"MEDIA_SCAN_FAILED");
 await reject("Media quota checked before model call",()=>M.createMediaService({...ports,reserve:async()=>({ok:false})})("test",{kind:"speech-in",fixtureId:"wav",requestId:"r6"}),"MEDIA_QUOTA_EXHAUSTED");
 await reject("Unapproved response cannot be spoken",()=>M.createMediaService({...ports,approvedResponse:async()=>null})("test",{kind:"speech-out",responseId:"s",requestId:"r7"}),"UNAPPROVED_RESPONSE");
 await reject("Unsafe transcript withheld",()=>M.createMediaService({...ports,screen:async()=>"UNSAFE"})("test",{kind:"speech-in",fixtureId:"wav",requestId:"r8"}),"MEDIA_SAFETY_DENIED");
 // Query-contract fixtures, not a PostgreSQL server. Check scoped parameters, rollback,
 // and reservation/admission behavior with deterministic database responses.
 function fakePool(respond){
 const log=[];const pool={connect:async()=>({query:async(sql,args=[])=>{log.push({sql,args});return {rows:await respond(sql,args)||[]}},release:()=>log.push({sql:"release"})})};return {pool,log};
 }
 let db=fakePool(()=>[]);const store=DB.createPostgresStore(db.pool,()=>({revision:0,outbox:[]}));
 check("State port returns transactional result",await store.transact("school/pupil",async state=>({state:{...state,revision:1},result:"ok"}))==="ok");
 check("Persistent writes explicitly scoped",db.log.some(x=>x.sql.includes("INSERT INTO astra_engine.pupil_state")&&x.args[0]==="school"&&x.args[1]==="pupil"));
 await reject("Invalid scope refused",()=>store.transact("school/../pupil",()=>{}),"INVALID_SCOPE");
 await reject("State exception triggers rollback",()=>store.transact("school/pupil",async()=>{throw Error("test-abort")}),"test-abort");
 check("Rollback recorded",db.log.some(x=>x.sql==="ROLLBACK"));
 db=fakePool(sql=>sql.includes("SELECT units")?[{units:"4"}]:[]);
 let b=DB.createPostgresBudget(db.pool,{globalDaily:5,schoolDaily:5,pupilDaily:5,clock:()=>Date.parse("2026-12-15T10:00:00Z")});
 const req={day:"2026-12-15",schoolId:"school",pupilId:"pupil",requestId:"r",ordinal:0,role:"routine",units:2,limit:5};
 check("Budget cap denied without insert",!(await b.reserve(req)).ok&&!db.log.some(x=>x.sql.includes("INSERT INTO")));
 db=fakePool(()=>[]);b=DB.createPostgresBudget(db.pool,{globalDaily:5,schoolDaily:5,pupilDaily:5,clock:()=>Date.parse("2026-12-15T10:00:00Z")});
 check("Reservation and all three counters updated",(await b.reserve(req)).ok&&db.log.filter(x=>x.sql.includes("INSERT INTO astra_engine.budget_counter")).length===3);
 db=fakePool(sql=>sql.includes("SELECT slot")?[{slot:0}]:[]);
 const ad=DB.createPostgresAdmission(db.pool,{teachingSlots:1,safetySlots:1,id:()=>"holder"});
 await reject("Distributed teaching slot saturation denies work",()=>ad.run("teaching",async()=>true),"CAPACITY_EXHAUSTED");
 db=fakePool(()=>[]);const ad2=DB.createPostgresAdmission(db.pool,{id:()=>"holder"});
 check("Admission releases owned slot after call",await ad2.run("safety",async()=>42)===42&&db.log.some(x=>x.sql.startsWith("DELETE")&&x.args[0]==="safety"&&x.args[2]==="holder"));
 return checks;
}
test("national engine extensions",async()=>{const checks=await verify(A,M,DB);console.log(checks.length+" assertions passed");});
