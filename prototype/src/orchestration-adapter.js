import {DATA} from "./curriculum.js";
import {locate,variant,classify} from "./engine.js";
import {createOrchestrator,initialState,VERSION} from "../../orchestration/src/core.mjs";
import {createCloudflareProviders} from "../../orchestration/src/cloudflare.mjs";
import {markAssessment,updateRetention} from "../../orchestration/src/assessment.mjs";
import {createAdmission} from "../../orchestration/src/resources.mjs";
import {baseline,teachingPlan,explanation,tutorQuestionIntent} from "./profiles.js";

export const LIMIT=12;
const SCHOOL="demo-school",PUPIL="demo-pupil";
const SCOPE=SCHOOL+"/"+PUPIL;
const copy=v=>JSON.parse(JSON.stringify(v));
const own=(x,k)=>Object.hasOwn(x,k);
const keyPattern=/^(?:revision:)?d(?:[1-9]|1[0-9]|20)-p[1-5]$/;
const topicMap=new Map(DATA.timetable.flatMap(d=>d.lessons).map(l=>[l.topicId,l]));
function objective(topicId,personalised=false){
 const l=topicMap.get(topicId),t=DATA.topics[topicId];if(!l||!t||t.human)return null;
 const questions=[],seen=new Set();
 for(let i=0;i<8;i++){
  const q=variant(t,i,l.id);
  if(!q.distinct||new Set(q.options).size!==q.options.length)continue;
  const sig=JSON.stringify([q.question,q.correct,[...q.options].sort()]);
  if(seen.has(sig))continue;seen.add(sig);
  questions.push({id:"q"+i,type:"choice",prompt:q.question,answer:q.correct,options:q.options,difficulty:i%3+1,hint:"Use the lesson method to compare the options.",misconception:"review-objective"});
 }
 if(personalised&&topicId==="mathematics-1"){
  questions.splice(0,questions.length,...[
   {id:"fraction-foundation",difficulty:1,type:"choice",prompt:"Which fraction shows half of a whole?",options:["1/3","1/2","1/4"],answer:"1/2"},
   {id:"fraction-standard",difficulty:2,type:"numeric",prompt:"Complete 2/5 = ?/10. Enter the missing numerator.",answer:4,tolerance:0},
   {id:"fraction-standard-2",difficulty:2,type:"numeric",prompt:"Complete 3/5 = ?/15. Enter the missing numerator.",answer:9,tolerance:0},
   {id:"fraction-challenge",difficulty:3,type:"numeric",prompt:"Complete 5/7 = 25/?. Enter the missing denominator.",answer:35,tolerance:0},
   {id:"fraction-retry",difficulty:1,type:"choice",prompt:"Which fraction is equivalent to 2/3?",options:["4/6","4/5","3/6"],answer:"4/6"},
   {id:"fraction-independent",difficulty:2,type:"numeric",prompt:"Complete 3/4 = ?/20. Enter the missing numerator.",answer:15,tolerance:0},
   {id:"fraction-transfer",difficulty:3,type:"numeric",prompt:"Complete 7/9 = 42/?. Enter the missing denominator.",answer:54,tolerance:0},
   {id:"fraction-retry-2",difficulty:1,type:"choice",prompt:"Which fraction represents the same amount as 1/5?",options:["2/5","2/10","1/10"],answer:"2/10"}
  ].map(q=>({...q,hint:"Apply the same multiplier to both numbers.",misconception:"fraction-equivalence"})));
 }
 if(!questions.length)return null;
 return {id:topicId,schoolId:SCHOOL,version:"demo-v3",approved:true,subject:t.subject,title:t.title,complexity:"routine",sources:[{id:"lesson-reference",version:"demo-v3",licence:"Original illustrative demo content",excerpt:t.fact}],fallback:"Review the explanation and compare each option carefully.",questions};
}
function policy(message){
 const intent=classify(message);if(intent!=="help")return intent;
 if(/^(?:i (?:do not|don't) understand(?: this)?|i need (?:a )?hint|(?:please )?(?:help|explain|give me a hint)(?: please)?)[.!?]?$/i.test(message.trim()))return "safe";
 return "unavailable";
}
function legacyEvidence(s){
 const evidence={};
 for(const [k,e] of Object.entries(s?.skills||{})){
  if(!topicMap.has(k)||!e||!Number.isSafeInteger(e.attempts)||e.attempts<0||!Number.isSafeInteger(e.correct)||!Number.isSafeInteger(e.wrong)||e.correct<0||e.wrong<0||e.correct+e.wrong!==e.attempts)continue;
  evidence[k]={attempts:e.attempts,correct:e.correct,wrong:e.wrong,independent:0,assisted:e.correct,completed:0,lastAt:null,misconceptions:[]};
 }
 return evidence;
}
const err=(code)=>Object.assign(Error(code),{code});
export class DemoOrchestration{
 constructor(storage,env,{clock=()=>Date.now(),digest,requestId,profile=null,stateKey="orch-state-v1",pupilId=PUPIL}={}){
  this.storage=storage;this.env=env;this.clock=clock;this.profile=profile;this.stateKey=stateKey;this.pupilId=pupilId;this.scope=SCHOOL+"/"+pupilId;
  this.requestId=requestId||(()=>crypto.randomUUID());
  this.digest=digest|| (async value=>{
   let key=await storage.get("orch-digest-secret");
   if(!key){key=Array.from(crypto.getRandomValues(new Uint8Array(32)));await storage.put("orch-digest-secret",key);}
   const k=await crypto.subtle.importKey("raw",new Uint8Array(key),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
   return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(value))),b=>b.toString(16).padStart(2,"0")).join("");
  });
 }
 async load(){
  const v=await this.storage.get(this.stateKey);if(v)return v;
  const legacy=this.profile?null:await this.storage.get("state");const core=initialState();core.evidence=legacyEvidence(legacy);
  return {core,activeKey:null,archived:{},events:[],migrated:true,...(this.profile?{preferences:{...this.profile.preferences},threads:{},threadOrder:[]}: {})};
 }
 async quota(){const d=new Date(this.clock()).toISOString().slice(0,10);const q=await this.storage.get("orch-quota-v1");const legacy=await this.storage.get("state");const used=Math.max(q?.day===d?q.used:0,legacy?.ai?.date===d?legacy.ai.count||0:0);return {day:d,used,reservations:q?.day===d?q.reservations||[]:[]};}
 live(){return this.env.ENABLE_LIVE_AI==="true"&&this.env.DEMO_FREE_PLAN_VERIFIED==="true"&&typeof this.env.AI?.run==="function";}
 async run(bundle,action,fields={},role="pupil"){
  const storage=this.storage,live=this.live(),advanced=live&&this.env.ENABLE_ADVANCED_AI==="true";
  const personal=this.profile,preferences=bundle.preferences||personal?.preferences;
  const presentation=(topicId,e)=>teachingPlan(personal,preferences,topicId,e?.source==="synthetic-entry-diagnostic"?undefined:e);
  const support=personal?{initialEvidence:id=>baseline(personal,id),teachingContext:({objective,evidence})=>presentation(objective.id,evidence),guidePlan:(plan,{objective,evidence,stage})=>{if(stage!=="guided")return plan;const p=presentation(objective.id,evidence);const difficulty=p.level==="foundations"?1:p.level==="extension"||p.pace==="challenge"?3:2;return {...plan,difficulty};},authoredFallback:({objective,evidence,reason})=>explanation(DATA.topics[objective.id],presentation(objective.id,evidence),{intro:reason==="lesson-start",incorrect:reason==="incorrect-answer"||reason==="persistent-misconception"})}:{};
  const {registry,providers}=createCloudflareProviders(this.env.AI,{syntheticOnly:true,freePlanVerified:live,capabilities:live?["routine","guard",...(advanced?["advanced"]:[])]:[]});
  const engine=createOrchestrator({auth:{resolve:async token=>token==="demo-pupil"||token==="demo-staff"?{schoolId:SCHOOL,pupilId:this.pupilId,role:token==="demo-staff"?"teacher":"pupil"}:null},curriculum:{load:async(s,id)=>s===SCHOOL?objective(id,!!personal):null},schedule:{authorise:async p=>p.schoolId===SCHOOL&&p.pupilId===this.pupilId&&topicMap.has(p.objectiveId)&&["lesson","revision"].includes(p.mode)},store:{transact:async(scope,fn)=>{if(scope!==this.scope)throw err("ACCESS_DENIED");const x=await fn(copy(bundle.core));bundle.core=x.state;await storage.put(this.stateKey,bundle);return x.result;}},budget:{reserve:async r=>{
   const q=await this.quota(),k=r.requestId+"/"+r.ordinal;
   if(r.day!==q.day||q.used+r.units>LIMIT||q.reservations.includes(k))return {ok:false};
   q.used+=r.units;q.reservations.push(k);await storage.put("orch-quota-v1",q);
   // Preserve cap in older demo if rolled back. Do not modify its learning record.
   const old=await storage.get("state")||{version:1,revision:0,sessions:{},skills:{},events:[],ai:{date:"",count:0}};
   old.ai={date:q.day,count:q.used};await storage.put("state",old);return {ok:true};
  }},registry,providers,clock:this.clock,digest:this.digest,maxCalls:LIMIT,allowLive:live,inputPolicy:policy,...support,assessment:markAssessment,retention:updateRetention,admission:createAdmission({teachingSlots:1,safetySlots:1}),timeoutMs:7000});
  return engine.execute(role==="teacher"?"demo-staff":"demo-pupil",{requestId:this.requestId(),action,expectedRevision:bundle.core.revision,...fields});
 }
 async view(bundle,result){
  const k=bundle.activeKey;if(!k||!result.session)return null;
  const l=locate(DATA,k.replace(/^revision:/,"")),t=DATA.topics[l.topicId],s=result.session;
  const e=result.evidence[t.id];
  return {id:k,lessonId:l.id,mode:s.mode,subject:t.subject,title:t.title,fact:t.fact,sourceUrl:t.source,stage:s.stage==="awaiting-teacher"?"awaiting-help":s.stage,exhausted:s.exhausted===true,welfarePause:s.stage==="awaiting-teacher",index:s.question?.id||null,questionType:s.question?.type||null,question:s.question?.prompt||null,options:s.question?.options||[],attempts:s.correct+s.wrong,correct:s.correct,wrong:s.wrong,feedback:result.feedback.text,feedbackSource:result.feedback.source,aiStatus:result.feedback.reason||null,complete:s.stage==="completed",previous:e?{correct:e.correct,wrong:e.wrong}:null,revision:result.revision,orchestrationVersion:VERSION};
 }
 async start(bundle,id,mode){
  const l=locate(DATA,id);if(!l||!["lesson","revision"].includes(mode))throw err("INVALID_LESSON");
  if(bundle.core.active?.stage==="awaiting-teacher"&&bundle.activeKey!==(mode==="revision"?"revision:":"")+id)throw err("WELFARE_REVIEW_REQUIRED");
  if(l.human)return {human:true,lesson:l,activity:DATA.topics[l.topicId].fact};
  const k=(mode==="revision"?"revision:":"")+id;
  if(bundle.activeKey===k)return this.view(bundle,await this.run(bundle,"status"));
  if(bundle.activeKey&&bundle.core.active){bundle.archived[bundle.activeKey]={active:bundle.core.active,feedback:bundle.core.lastFeedback};}
  bundle.activeKey=k;bundle.core.active=null;bundle.core.lastFeedback=undefined;
  if(own(bundle.archived,k)){const a=bundle.archived[k];bundle.core.active=a.active;bundle.core.lastFeedback=a.feedback;delete bundle.archived[k];bundle.core.revision++;await this.storage.put(this.stateKey,bundle);return this.view(bundle,await this.run(bundle,"status"));}
  const result=await this.run(bundle,"start",{objectiveId:l.topicId,mode});return this.view(bundle,result);
 }
 async action(bundle,path,body){
  if(!keyPattern.test(body.sessionId||"")||body.sessionId!==bundle.activeKey||body.revision!==bundle.core.revision)throw err("STALE_REVISION");
  let result;
  if(path==="answer"){if(typeof body.index!=="string"||typeof body.choice!=="string")throw err("INVALID_ANSWER");const before=bundle.core.active.wrong;result=await this.run(bundle,"answer",{questionId:body.index,answer:body.choice});bundle.events.push({lessonId:bundle.activeKey,outcome:result.session.wrong>before?"incorrect":"correct",at:new Date(this.clock()).toISOString()});}
  else if(path==="help"){if(typeof body.message!=="string"||body.message.length>300)throw err("INVALID_COMMAND");result=await this.run(bundle,"help",{message:body.message});}
  else if(path==="human-help"){if(bundle.core.active?.stage==="awaiting-teacher")throw err("WELFARE_REVIEW_REQUIRED");result=await this.run(bundle,"pause",{},"teacher");}
  else if(path==="resume"){if(body.confirm!=="ADULT DEMO RESUME")throw err("INVALID_COMMAND");result=await this.run(bundle,"resume",{},"teacher");}
  else throw err("NOT_FOUND");
  bundle.events=bundle.events.slice(-100);await this.storage.put(this.stateKey,bundle);
  return this.view(bundle,result);
 }
 async progress(bundle){const skills=Object.fromEntries(Object.entries(bundle.core.evidence).map(([k,e])=>[k,{...e,independentChecks:e.independent}]));const lessons=Object.entries({...bundle.archived,...(bundle.activeKey?{[bundle.activeKey]:{active:bundle.core.active}}:{})}).map(([id,v])=>({id,complete:v.active?.stage==="completed",stage:v.active?.stage}));return {revision:bundle.core.revision,skills,lessons,events:bundle.events.slice(-20),aiToday:(await this.quota()).used,orchestrationVersion:VERSION};}
 async reset(){const previous=await this.load();const core=initialState();core.revision=previous.core.revision+1;await this.storage.put(this.stateKey,{core,activeKey:null,archived:{},events:[],migrated:true,...(this.profile?{preferences:previous.preferences||this.profile.preferences,threads:{},threadOrder:[]}: {})});return {ok:true};}
}
