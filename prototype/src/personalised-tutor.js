import {DATA} from "./curriculum.js";
import {locate,classify} from "./engine.js";
import {DemoOrchestration} from "./orchestration-adapter.js";
import {PROFILES,FORMATS,PACES,TUTOR_VERSION,getProfile,validatePreferences,baseline,teachingPlan,preferenceIntent,tutorQuestionIntent,explanation,visualFor} from "./profiles.js";
const error=code=>Object.assign(Error(code),{code});
// Jamie's pizza demonstration, adapted as bounded guided practice, not independent marking.
const pizzaKey="pizza-quarters-v1";
const pizzaState=(b)=>b.activities?.[b.activeKey]?.[pizzaKey]||{attempts:0,correct:0,last:null};
function markPizza(body){
 if(!["picture","cut"].includes(body.route)||!Number.isInteger(body.count)||body.count<0||body.count>4||!Number.isInteger(body.cuts)||body.cuts<0||body.cuts>2||(body.route==="cut"&&body.cuts!==2))throw error("INVALID_ACTIVITY");
 const correct=body.count===3;
 return {correct,route:body.route,count:body.count,cuts:body.cuts,feedback:correct?"Exactly: three of four equal parts is three quarters. Explain why the remaining slice is one quarter. Next, test the same idea using equivalent fractions.":body.count<3?"Your friend has too little. The numerator tells you how many equal slices to share; try again.":"You shared the whole pizza. The denominator is four; how many slices should remain?"};
}
const validSession=s=>typeof s==="string"&&/^[a-f0-9]{32}$/.test(s);
export function publicProfiles(){
 return {version:TUTOR_VERSION,profiles:Object.values(PROFILES),formats:FORMATS,paces:PACES,syntheticOnly:true};
}
export function createTutor(storage,env,session,id,options={}){
 const profile=getProfile(id);
 if(!profile||!validSession(session))throw error("INVALID_PROFILE");
 const stateKey="tutor-v1:"+session+":"+id;
 const demo=new DemoOrchestration(storage,env,{...options,profile,stateKey,pupilId:id+"-"+session});
 const save=async b=>storage.put(stateKey,b);
 const add=(b,key,turn)=>{
  if(!b.threads||!b.threadOrder){b.threads={};b.threadOrder=[];}
  const list=b.threads[key]||[];
  list.push(turn);b.threads[key]=list.slice(-12);
  b.threadOrder=b.threadOrder.filter(k=>k!==key);b.threadOrder.push(key);
  while(b.threadOrder.length>8)delete b.threads[b.threadOrder.shift()];
 };
 const current=async b=>b.activeKey?demo.view(b,await demo.run(b,"status")):null;
 const decorate=(b,s)=>{
  if(!s||s.human)return s;
  const l=locate(DATA,s.lessonId),t=DATA.topics[l.topicId],plan=teachingPlan(profile,b.preferences,t.id,b.core.evidence[t.id]);
  const visible=s.stage==="independent"?[{role:"tutor",text:s.feedback||"Now try this independently.",source:"assessment-policy"}]:(b.threads[b.activeKey]||[]);
  return {...s,profileId:id,preferences:b.preferences,teaching:plan,startingEvidence:baseline(profile,t.id),
   turns:visible.length?visible:[{role:"tutor",text:s.feedback,source:s.feedbackSource}],
   visual:visualFor(t,plan,s.stage),activity:t.id==="mathematics-1"&&s.stage==="guided"?{id:pizzaKey,kind:"pizza-sharing",target:"3/4",state:pizzaState(b)}:null,tutorVersion:TUTOR_VERSION};
 };
 const turn=(b,s,text=s.feedback,source=s.feedbackSource)=>add(b,b.activeKey,{role:"tutor",text,source});
 const check=(b,body)=>{
  if(!body||body.sessionId!==b.activeKey||body.revision!==b.core.revision)throw error("STALE_REVISION");
 };
 async function preferences(b,body){
  const next=validatePreferences(body.preferences);
  if(b.activeKey)check(b,body);
  if(b.core.active?.stage==="awaiting-teacher")throw error("WELFARE_REVIEW_REQUIRED");
  b.preferences=next;
  let s=null;
  if(b.activeKey&&b.core.active?.stage==="guided"){
   s=await demo.action(b,"help",{sessionId:b.activeKey,revision:b.core.revision,message:"Please explain"});
   add(b,b.activeKey,{role:"pupil",text:"Please change my learning preferences."});
   turn(b,s,s.feedback,s.feedbackSource);
  }else{
   b.core.revision++;
   s=await current(b);
  }
  await save(b);return {preferences:next,lesson:decorate(b,s)};
 }
 return {async get(){
  const b=await demo.load();
  return {profile,preferences:b.preferences,lesson:decorate(b,await current(b)),progress:{...await demo.progress(b),guidedActivities:Object.entries(b.activities||{}).map(([lessonId,a])=>({lessonId,activityId:pizzaKey,...a[pizzaKey]}))},liveAIEnabled:demo.live(),tutorVersion:TUTOR_VERSION};
 },async post(action,body){
  const b=await demo.load();
  if(action==="preferences")return preferences(b,body);
  if(action==="reset"){
   if(body.confirm!=="RESET PROFILE")throw error("CONFIRM_RESET");
   return demo.reset();
  }
  if(action==="start"){
   const s=await demo.start(b,body.lessonId,body.mode);
   if(!s.human&&!(b.threads[b.activeKey]||[]).length){
    turn(b,s,s.feedback,s.feedbackSource);await save(b);
   }
   return decorate(b,s);
  }
  check(b,body);
  if(action==="activity"){
   const s=await current(b);
   if(!s||s.stage!=="guided"||locate(DATA,s.lessonId)?.topicId!=="mathematics-1"||body.activityId!==pizzaKey)throw error("ACTIVITY_UNAVAILABLE");
   const result=markPizza(body),old=pizzaState(b);
   b.activities||={};b.activities[b.activeKey]||={};b.activities[b.activeKey][pizzaKey]={attempts:old.attempts+1,correct:old.correct+(result.correct?1:0),last:result};
   b.core.revision++;
   add(b,b.activeKey,{role:"pupil",text:"Shared "+result.count+" of four equal pizza slices."});
   turn(b,s,result.feedback,"authored-explanation");
   await save(b);return decorate(b,await current(b));
  }
  if(action==="message"){
   const message=typeof body.message==="string"?body.message.trim():"";
   if(!message||message.length>300)throw error("INVALID_MESSAGE");
   const s0=await current(b);
   if(!s0||s0.complete||s0.stage==="paused"||s0.stage==="awaiting-help")throw error("LESSON_PAUSED");
   const l=locate(DATA,s0.lessonId),t=DATA.topics[l.topicId];
   const kind=classify(message);
   // Existing welfare and integrity rules take priority. Unrecognised free text
   // is neither stored nor sent to a model; only a bounded, recognised intent.
   if(kind==="help"){
    const pref=preferenceIntent(message,b.preferences);
    if(pref)return (await preferences(b,{...body,preferences:pref})).lesson;
    const intent=tutorQuestionIntent(message,t);
    if(intent){
     const s=await demo.action(b,"help",{...body,message:"Please explain"});
     const plan=teachingPlan(profile,b.preferences,t.id,b.core.evidence[t.id]);
     add(b,b.activeKey,{role:"pupil",text:intent==="explain"?"Please explain this again.":"Can you explain "+intent+"?"});
     // Specific authored explanations avoid forwarding unrestricted text.
     turn(b,s,intent==="explain"?s.feedback:explanation(t,plan,{intent}),intent==="explain"?s.feedbackSource:"authored-explanation");
     await save(b);return decorate(b,s);
    }
   }
   const s=await demo.action(b,"help",{...body,message});
   add(b,b.activeKey,{role:"pupil",text:"Asked the tutor a question."});
   turn(b,s);await save(b);return decorate(b,s);
  }
  if(!["answer","human-help","resume"].includes(action))throw error("NOT_FOUND");
  const s=await demo.action(b,action,body);
  if(action==="answer")add(b,b.activeKey,{role:"pupil",text:"Submitted an answer."});
  turn(b,s);await save(b);return decorate(b,s);
 }};
}
