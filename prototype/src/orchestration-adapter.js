import {quality,receipt,keepAttempt} from "./evidence.js";
import {loadSkillRegistry} from "./teaching-skill-registry.js";
import {teachingSkills} from "./teaching-skills.js";
import {material} from "./syllabus.js";
import {practice,topics} from "./continuity.js";
import {DATA} from "./curriculum.js";
import {locate,variant,classify} from "./engine.js";
import {createOrchestrator,initialState,VERSION} from "../../orchestration/src/core.mjs";
import {createCloudflareProviders} from "../../orchestration/src/cloudflare.mjs";
import {markAssessment,updateRetention} from "../../orchestration/src/assessment.mjs";
import {createAdmission} from "../../orchestration/src/resources.mjs";
import {baseline,teachingPlan,explanation,tutorQuestionIntent,preferenceIntent} from "./profiles.js";

export const LIMIT=12;
const SCHOOL="demo-school",PUPIL="demo-pupil";
const SCOPE=SCHOOL+"/"+PUPIL;
const copy=v=>JSON.parse(JSON.stringify(v));
const own=(x,k)=>Object.hasOwn(x,k);
const keyPattern=/^(?:revision:)?d(?:[1-9]|1[0-9]|20)-p[1-5]$/;
const topicMap=new Map(DATA.timetable.flatMap(d=>d.lessons).map(l=>[l.topicId,l]));
function objective(topicId,personalised=false,future=false){
 if(future&&own(practice,topicId)){
  const t=practice[topicId];
  return {id:t.id,schoolId:SCHOOL,version:"practice-v1",approved:true,subject:t.subject,title:t.title,complexity:"routine",
   sources:[{id:"lesson-reference",version:"practice-v1",licence:"Original illustrative demo content",excerpt:t.fact}],
   fallback:t.fact,questions:[{id:"example",type:"choice",prompt:t.question,answer:t.correct,options:[t.correct,...t.distractors],difficulty:2,hint:t.fact}]};
 }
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
 if(personalised && questions.length===1){
  const [prompt,answer,...options]=transferItems[topicId.slice(0,-2)][t.week-1];
  options.splice(t.week%3,0,answer);
  questions.push({...questions[0],id:"transfer",prompt,answer,options});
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
 constructor(storage,env,{clock=()=>Date.now(),digest,requestId,profile=null,stateKey="orch-state-v1",pupilId=PUPIL,generative=false}={}){
  this.generative=generative;this.storage=storage;this.env=env;this.clock=clock;this.profile=profile;this.stateKey=stateKey;this.pupilId=pupilId;this.scope=SCHOOL+"/"+pupilId;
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
 live(){return (this.generative?this.env.ENABLE_FUTURE_AI==="true"&&this.env.FUTURE_VERIFIED_DAY===new Date(this.clock()).toISOString().slice(0,10):this.env.ENABLE_LIVE_AI==="true")&&this.env.DEMO_FREE_PLAN_VERIFIED==="true"&&typeof this.env.AI?.run==="function";}
 async run(bundle,action,fields={},role="pupil"){
  // Classic keeps its existing limit; Future leaves daily admission to Workers AI.
  const limit=LIMIT;
  const storage=this.storage,live=this.live(),advanced=live&&(this.generative?this.env.ENABLE_FUTURE_ADVANCED_AI==="true":this.env.ENABLE_ADVANCED_AI==="true");
  const autonomous=this.autonomyEnabled&&(action==="start"||bundle.core.active?.autonomous===true);
  const personal=this.profile,preferences=bundle.preferences||personal?.preferences;
  const skillRegistry=autonomous&&this.skillsScope&&this.env.ENABLE_DEMO_SKILLS_EDITOR==="true"?await loadSkillRegistry(storage,this.skillsScope):undefined;
  const sentSkills=[],started=performance.now();
  const signals=[];
  if(action==="help"&&!fields.submission){
   if(/confused|don.t understand|do not understand|not sure/i.test(fields.message))signals.push("confusion");
   if(/frustrated|frustrating|fed up/i.test(fields.message))signals.push("frustration");
   if(bundle.learning?.redirects>=2)signals.push("distraction");
  }
  const presentation=(topicId,e)=>({...teachingPlan(personal,preferences,topicId,e?.source==="synthetic-entry-diagnostic"?undefined:e),...(this.generative?this.context?.(bundle,topics[topicId]):{})});
  const support=personal?{initialEvidence:id=>baseline(personal,id),teachingContext:({objective,evidence})=>({...presentation(objective.id,evidence),...(autonomous?{teachingGuidance:{policy:"Use approved guidance as flexible pedagogical suggestions. Individual accommodations, curriculum, safety and evidence rules take precedence. Never impersonate a teacher or claim to inspect unseen work.",skills:teachingSkills({schoolId:SCHOOL,subject:objective.subject,profile:personal,evidence,signals,registry:skillRegistry})}}:{})}),guidePlan:(plan,{objective,evidence,stage})=>{if(stage!=="guided")return plan;const p=presentation(objective.id,evidence);const difficulty=p.level==="foundations"?1:p.level==="extension"||p.pace==="challenge"?3:2;return {...plan,difficulty};},authoredFallback:({objective,evidence,reason})=>explanation(DATA.topics[objective.id],presentation(objective.id,evidence),{intro:reason==="lesson-start",incorrect:reason==="incorrect-answer"||reason==="persistent-misconception"})}:{};
  const onTeachDispatch=this.teachingTraceEnabled||autonomous?skills=>{
   if(!Array.isArray(skills))return;
   for(const s of skills.slice(0,12)){
    if(typeof s.path==="string"&&/^[a-z/-]+\.md$/.test(s.path)&&Number.isSafeInteger(s.version)&&s.version>0&&!sentSkills.some(x=>x.path===s.path&&x.version===s.version))sentSkills.push({path:s.path,version:s.version,...(s.id?{id:s.id}:{})});
   }
  }:undefined;
  const {registry,providers}=createCloudflareProviders(this.env.AI,{syntheticOnly:true,freePlanVerified:live,generative:this.generative,capabilities:live?["routine","guard",...(advanced?["advanced"]:[])]:[],onTeachDispatch});
  if(this.generative&&providers.intent){
   const screen=providers.intent.screen;
   providers.intent.screen=p=>screen({...p,objective:topics[bundle.core.active?.objectiveId]?.title,
    context:"Relevant analogies including games, learning adjustments, questions and rest requests are on task. Welfare takes priority."});
  }
  const engine=createOrchestrator({auth:{resolve:async token=>token==="demo-pupil"||token==="demo-staff"?{schoolId:SCHOOL,pupilId:this.pupilId,role:token==="demo-staff"?"teacher":"pupil"}:null},curriculum:{load:async(s,id)=>s===SCHOOL?autonomous?material(id,SCHOOL):objective(id,!!personal,this.generative):null},schedule:{authorise:async p=>p.schoolId===SCHOOL&&p.pupilId===this.pupilId&&(topicMap.has(p.objectiveId)||this.generative&&own(practice,p.objectiveId))&&["lesson","revision"].includes(p.mode)},store:{transact:async(scope,fn)=>{if(scope!==this.scope)throw err("ACCESS_DENIED");const x=await fn(copy(bundle.core));bundle.core=x.state;await storage.put(this.stateKey,bundle);return x.result;}},budget:{reserve:async r=>{
   if(this.generative)return {ok:true}; // Per-turn validation and timing remain in the engine.
   const q=await this.quota(),k=r.requestId+"/"+r.ordinal;
   if(r.day!==q.day||q.used+r.units>limit||q.reservations.includes(k))return {ok:false};
   q.used+=r.units;q.reservations.push(k);await storage.put("orch-quota-v1",q);
   // Preserve cap in older demo if rolled back. Do not modify its learning record.
   const old=await storage.get("state")||{version:1,revision:0,sessions:{},skills:{},events:[],ai:{date:"",count:0}};
   old.ai={date:q.day,count:q.used};await storage.put("state",old);return {ok:true};
  }},registry,providers,clock:this.clock,digest:this.digest,maxCalls:limit,allowLive:live,generative:this.generative,autonomous,whiteboardVersion:this.generative&&this.env.ENABLE_FUTURE_WHITEBOARD==="true"?1:0,inputPolicy:this.generative?message=>{const intent=classify(message);return intent==="welfare"||intent==="integrity"?intent:null;}:policy,...support,quality:autonomous?quality(bundle,fields.objectiveId||bundle.core.active?.objectiveId):null,assessment:markAssessment,retention:updateRetention,admission:createAdmission({teachingSlots:1,safetySlots:1}),timeoutMs:this.generative?25000:7000});
  const result=await engine.execute(role==="teacher"?"demo-staff":"demo-pupil",{requestId:this.requestId(),action,expectedRevision:bundle.core.revision,...fields});
  if(autonomous&&action!=="status")receipt(bundle,result.execution?.lastTurn,sentSkills,Math.round(performance.now()-started),this.env.LOCAL_FIXTURE===true);
  if(this.teachingTraceEnabled&&action!=="status"){
   const turn=result.execution?.lastTurn;
   this.teachingTrace=turn?.revision===result.revision?{revision:result.revision,skills:sentSkills.map(({path,version})=>({path,version})),calls:turn.calls.filter(c=>c.dispatched===true).map(({role,model,mode,result,durationMs})=>({role,model,mode,result,durationMs})),outcome:turn.outcome?.kind||"local"}:null;
  }
  return result;
 }
 async view(bundle,result){
  const k=bundle.activeKey;if(!k||!result.session)return null;
  const l=this.lesson(k.replace(/^revision:/,"")),t=topics[l.topicId],s=result.session;
  const e=result.evidence[t.id];
  return {id:k,lessonId:l.id,mode:s.mode,subject:t.subject,title:t.title,fact:t.fact,sourceUrl:t.source,stage:s.stage==="awaiting-teacher"?"awaiting-help":s.stage,exhausted:s.exhausted===true,welfarePause:s.stage==="awaiting-teacher",index:s.question?.id||null,questionType:s.question?.type||null,question:s.question?.prompt||null,options:s.question?.options||[],attempts:s.correct+s.wrong,correct:s.correct,wrong:s.wrong,feedback:result.feedback.text,feedbackSource:result.feedback.source,...(this.generative?{diagram:result.feedback.diagram||null,interaction:s.question?.interaction||null,execution:result.execution,...(this.teachingTraceEnabled&&this.teachingTrace?.revision===result.revision&&s.stage!=="awaiting-teacher"?{teachingTrace:this.teachingTrace}:{})}:{}),aiStatus:result.feedback.reason||null,complete:s.stage==="completed",previous:e?{correct:e.correct,wrong:e.wrong}:null,revision:result.revision,orchestrationVersion:VERSION};
 }
 lesson(id){return this.generative&&own(practice,id)?practice[id]:locate(DATA,id);}
 async start(bundle,id,mode){
  const l=this.lesson(id);if(!l||!["lesson","revision"].includes(mode))throw err("INVALID_LESSON");
  if(bundle.core.active?.stage==="awaiting-teacher"&&bundle.activeKey!==(mode==="revision"?"revision:":"")+id)throw err("WELFARE_REVIEW_REQUIRED");
  const k=(mode==="revision"?"revision:":"")+id;
  if(this.generative&&bundle.activeKey&&bundle.activeKey!==k&&bundle.core.active&&bundle.core.active.stage!=="completed"&&(!this.autonomyEnabled||bundle.learning?.teacherPause))throw err("COMPLETE_CURRENT_LESSON");
  if(l.human)return {human:true,lesson:l,activity:DATA.topics[l.topicId].fact};
  if(bundle.activeKey===k)return this.view(bundle,await this.run(bundle,"status"));
  if(bundle.core.active?.autonomous&&bundle.core.active.stage==="completed"){
   keepAttempt(bundle);
   const {stage,objectiveId,objectiveVersion,mode,correct,wrong,support,proof}=bundle.core.active;
   bundle.core.active={autonomous:true,stage,objectiveId,objectiveVersion,mode,correct,wrong,support,...(proof?{proof:{...proof,checks:[],strategies:[],reviews:[]}}:{}),used:[]};
   bundle.core.lastFeedback={source:"deterministic-policy",text:"Completed",sourceIds:[]};
  }
  if(bundle.activeKey&&bundle.core.active){bundle.archived[bundle.activeKey]={active:bundle.core.active,feedback:bundle.core.lastFeedback};}
  bundle.activeKey=k;bundle.core.active=null;bundle.core.lastFeedback=undefined;
  if(own(bundle.archived,k)){const a=bundle.archived[k];bundle.core.active=a.active;bundle.core.lastFeedback=a.feedback;delete bundle.archived[k];bundle.core.revision++;await this.storage.put(this.stateKey,bundle);return this.view(bundle,await this.run(bundle,"status"));}
  const result=await this.run(bundle,"start",{objectiveId:l.topicId,mode});return this.view(bundle,result);
 }
 async action(bundle,path,body){
  if(!(keyPattern.test(body.sessionId||"")||this.generative&&own(practice,body.sessionId))||body.sessionId!==bundle.activeKey||body.revision!==bundle.core.revision)throw err("STALE_REVISION");
  let result;
  if(path==="answer"){if(typeof body.index!=="string"||typeof body.choice!=="string")throw err("INVALID_ANSWER");const before=bundle.core.active.wrong;result=await this.run(bundle,"answer",{questionId:body.index,answer:body.choice,...(this.generative&&body.deferContinuation===true?{deferContinuation:true}:{})});bundle.events.push({lessonId:bundle.activeKey,outcome:result.session.wrong>before?"incorrect":"correct",at:new Date(this.clock()).toISOString()});}
  else if(path==="help"){if(typeof body.message!=="string"||body.message.length>300)throw err("INVALID_COMMAND");
   const next=this.generative&&!this.context&&bundle.preferences?preferenceIntent(body.message,bundle.preferences):null;
   const previous=bundle.preferences;if(next)bundle.preferences=next;
   result=await this.run(bundle,"help",{message:body.message,...(this.generative&&body.retainQuestion===true?{retainQuestion:true}:{})});
   if(next&&result.feedback.source!=="live-checked"){bundle.preferences=previous;await this.storage.put(this.stateKey,bundle);}
  }
  else if(path==="continue"&&this.generative){result=await this.run(bundle,"continue");}
  else if(path==="human-help"){if(bundle.core.active?.stage==="awaiting-teacher")throw err("WELFARE_REVIEW_REQUIRED");result=await this.run(bundle,"pause",{},"teacher");}
  else if(path==="resume"){if(body.confirm!=="ADULT DEMO RESUME")throw err("INVALID_COMMAND");result=await this.run(bundle,"resume",{},"teacher");}
  else throw err("NOT_FOUND");
  bundle.events=bundle.events.slice(-100);await this.storage.put(this.stateKey,bundle);
  return this.view(bundle,result);
 }
 async progress(bundle){const skills=Object.fromEntries(Object.entries(bundle.core.evidence).map(([k,e])=>[k,{...e,independentChecks:e.independent}]));const lessons=Object.entries({...bundle.archived,...(bundle.activeKey?{[bundle.activeKey]:{active:bundle.core.active}}:{})}).map(([id,v])=>({id,complete:v.active?.stage==="completed",stage:v.active?.stage}));return {revision:bundle.core.revision,skills,lessons,events:bundle.events.slice(-20),...(this.generative?{}:{aiToday:(await this.quota()).used}),orchestrationVersion:VERSION};}
 async reset(){const previous=await this.load();const core=initialState();core.revision=previous.core.revision+1;await this.storage.put(this.stateKey,{core,activeKey:null,archived:{},events:[],migrated:true,...(this.profile?{preferences:previous.preferences||this.profile.preferences,threads:{},threadOrder:[]}: {})});return {ok:true};}
}

// One extra transfer item for personalised topics with only one legacy item.
// Keep the legacy item first at equal difficulty. Answer keys stay server-side.
const transferItems={
 history:[
 ["Which account is contemporary with a battle in 1066?","A witness’s diary from 1066","A modern novel","A film made in 2020"],
 ["Which date falls between 1066 and 1215?","1150","1055","1300"],
 ["Why could a king reward a knight with farmland?","Its harvest could support the knight","It abolished taxes everywhere","It stopped all wars"],
 ["A flood destroyed a bridge. Which is an effect of the flood?","Travellers needed a detour","Heavy rain fell beforehand","The river was already high"]
 ],
 geography:[
 ["On a map 1 cm represents 5 km. What does 3 cm represent?","15 km","8 km","5 km"],
 ["Which record helps describe climate best?","Thirty years of monthly temperatures","One windy morning","Tomorrow’s forecast"],
 ["A river slows and drops sand. What happened?","Deposition","Evaporation","Erosion"],
 ["Which settlement advantage was built by people?","Railway access","A sheltered valley","Flat ground"]
 ],
 computing:[
 ["Which instruction is most precise?","Move forward three squares","Go a little way","Move somewhere nice"],
 ["Points start at 9. Subtract 4 then double. What is stored?","10","1","14"],
 ["If temperature is above 20, show SUN, otherwise CLOUD. What appears at 20?","CLOUD","SUN","Both"],
 ["Which is a valid binary number?","1011","1020","3210"]
 ],
 french:[
 ["How would you greet a teacher in the morning?","Bonjour","Merci","Au revoir"],
 ["How many pencils are trois crayons?","3","2","4"],
 ["What does Je m’appelle Léa tell you?","Her name","Her age","Her address"],
 ["Which means I like music?","J’aime la musique","Je déteste la musique","Je joue au tennis"]
 ],
 "art-and-design":[
 ["What would you draw to show the outline of a leaf?","A line around its edge","The shadow beneath it","Only the veins"],
 ["How could you make a lighter tint of blue paint?","Mix in white","Mix in black","Use a wider brush"],
 ["Which pair is conventionally warm?","Orange and red","Blue and green","Blue and violet"],
 ["How could you change the composition of a portrait?","Place the face off-centre","Wash the brush","Sharpen a pencil"]
 ],
 "design-and-technology":[
 ["Which belongs in a brief for a school bag?","Who uses it and what it must carry","Only the date","The finished product’s test results"],
 ["Which result supports choosing a fabric for a rain cover?","No water passed through","It absorbed water quickly","It was brightly coloured"],
 ["Why try a card model before making a wooden box?","To check fit cheaply","To guarantee durability","To avoid all testing"],
 ["Which evaluates a shelf against a 5 kg requirement?","It bent at 4 kg so needs reinforcement","It looks nice","I built it yesterday"]
 ],
 music:[
 ["What do you tap steadily under a changing rhythm?","Pulse","Pitch","Volume"],
 ["Which tempo has the shortest gap between beats?","120 BPM","90 BPM","60 BPM"],
 ["A choir gradually gets louder. What changes?","Dynamics","Tempo","Key"],
 ["Which example has a single melodic line?","Everyone sings the same tune in unison","Two different tunes together","A tune with chords"]
 ],
 citizenship:[
 ["Which rule comes from public law?","A road speed limit","A club dress code","A class seating plan"],
 ["How can pupils choose representatives democratically?","Hold a fair election","Choose the tallest pupil","Let one candidate decide"],
 ["How can a chair protect freedom of expression?","Give different views time to be heard","Silence disagreement","Only invite friends"],
 ["What is a useful first step to improve a local park?","Ask users what needs improving","Ignore residents","Blame visitors"]
 ],
 "religious-education":[
 ["How could you learn about someone’s festival respectfully?","Ask what it means to them","Assume everyone celebrates alike","Mock unfamiliar customs"],
 ["What might explain two readings of a story?","Different experiences and traditions","Only the page number","The book’s weight"],
 ["Which gives an ethical reason for sharing?","It gives everyone a fair chance","I said so","It is Tuesday"],
 ["Two families in one faith celebrate differently. What follows?","Practices can vary within a faith","One family must be wrong","Everyone celebrates identically"]
 ],
 pshe:[
 ["A classmate has a different idea. What could you say?","Can you explain your thinking?","Nobody cares","Stop talking"],
 ["A friend asks you to post a group photo. What comes first?","Check everyone pictured agrees","Post it publicly","Tag everyone immediately"],
 ["A worry continues after asking for help. What could you do?","Tell another trusted adult","Keep it secret","Post private details online"],
 ["Which plan allows time to recharge?","Study with breaks and regular sleep","Skip sleep to revise","Work without stopping"]
 ]
};
