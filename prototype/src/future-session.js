import {publicPlan,planFor} from "../../orchestration/src/learning-proof.mjs";
import {teaching,keepAttempt,routeWelfare,quality} from "./evidence.js";
import {periods} from "./continuity.js";
import {initial,preview,validateActivity} from "../public/investigation.mjs";
import {recall} from "./syllabus.js";
import {DemoOrchestration} from "./orchestration-adapter.js";
import {memory,preferences,change,recordAttempt,recommendation} from "./learning-memory.js";
import {topics,prior,prepare,activity,markWorkspace,errorCue} from "./continuity.js";
import {markAssessment} from "../../orchestration/src/assessment.mjs";
const fail=code=>{throw Object.assign(Error(code),{code})};
const checked=r=>["live-checked","fixture-checked"].includes(r.feedbackSource);
export function exact(o,fields){
 if(!o||Object.keys(o).sort().join()!==fields.split(" ").sort().join())fail("INVALID_COMMAND");
}
// Stage the pupil bundle until screening and all feature checks succeed.
// Quota reservations and key material always go straight to the original store.
export class FutureSession extends DemoOrchestration{
 constructor(store,env,session,profile){
  const stateKey="future-v1:"+session+":"+profile.id;
  super({get:k=>store.get(k),put:(k,v)=>k===stateKey?Promise.resolve():store.put(k,v)},env,
   {profile,stateKey,pupilId:"future-"+profile.id+"-"+session,generative:true});
  this.skillsScope=session;
  this.teachingTraceEnabled=env.ENABLE_DEMO_TEACHING_TRACE==="true"&&env.DEMO_TEACHING_TRACE_REQUESTED===true;
  this.autonomyEnabled=env.ENABLE_FUTURE_AUTONOMY==="true"&&env.ENABLE_FUTURE_WHITEBOARD==="true";
  this.persist=b=>{
   if(b.core.active?.autonomous){
    // Core receipts duplicate cumulative evidence. The public activity ledger
    // has its own fingerprints and always recovers from the current revision.
    const core=b.core,bytes=()=>new TextEncoder().encode(JSON.stringify(core.receipts)).length;
    while(core.receiptOrder.length&&bytes()>64000)delete core.receipts[core.receiptOrder.shift()];
   }
   routeWelfare(b,this.clock());
   if(b.core.active?.stage!=="awaiting-teacher"&&b.core.active?.proof?.failures>=3)this.notify(b,"uncertain",3,"A teacher needs to check the outstanding step.");
   return store.put(stateKey,b);
  };

 }
 async load(){
  const b=await super.load();
  // In-progress autonomous V1 attempts get a conservative gate without resetting old achievements.
  for(const a of [b.core.active,...Object.values(b.archived).map(x=>x.active)]){
   if(a?.autonomous&&!a.proof&&["guided","independent","paused"].includes(a.stage)){
    const t=topics[a.objectiveId];
    a.proof=planFor({...t,sources:[{id:"lesson-reference",excerpt:t.fact}],version:a.objectiveVersion},this.clock(),quality(b,t.id));
    a.proof.id="migrated-"+a.questionId;
    a.proof.required="any";
   }
  }
  return b;
 }
 context(b,t){
  const m=memory(b);
  return {teacher:teaching(b,t),...(this.autonomyEnabled?recall(b,t,this.clock()):{}),...preferences(b,t),adjustments:this.profile.adjustments,prior:m.prior,review:m.cue,
   nextStep:m.task?.id,observations:recommendation(b,t)};
 }
 notify(){}
 async display(b){
  return this.view(b,await this.run(b,"status"));
 }
 async view(b,result){
  const v=await super.view(b,result);
  if(!v||v.welfarePause||v.stage==="paused")return v?{...v,teacherPause:!!memory(b).teacherPause}:v;
  const t=topics[result.session.objectiveId],m=memory(b),task=v.stage==="guided"?activity(b):null;
  const plan=preferences(b,topics[m.task?.id]||t);
  Object.assign(v,{plan,settings:{general:m.defaults,subject:m.subjects[t.subject],topic:m.topics[t.id]},cue:m.cue,
   explaining:m.explaining&&m.task?.id===t.id,suggestion:recommendation(b,t),workspace:task,prior:m.prior,source:b.core.active.generatedSource,
   dueAt:b.core.evidence[t.id]?.retention?.dueAt});
  const active=b.core.active;
  v.opening=active.opening===true;
  v.outcome=v.execution?.outcome;
  v.pendingContinuation=!!active.pendingNext;
  v.visualRevision=active.visualRevision||0;
  if(v.pendingContinuation||v.outcome?.kind==="service"||v.outcome?.kind==="policy")v.cue=null;
  if(v.pendingContinuation)v.workspace=null;
  if(task||v.pendingContinuation)Object.assign(v,{question:null,index:null,options:[],interaction:null});
  if(v.pendingContinuation||v.stage==="independent"||task?.check||!checked(v))v.diagram=null;
  if(active.localReply!==undefined&&!v.pendingContinuation&&v.stage==="guided"){
   v.feedback=active.localReply;v.feedbackSource="local";v.diagram=null;
   v.cue=m.cue;v.outcome={kind:"local",code:"activity"};
  }
  if(active.autonomous){
   if(!this.autonomyEnabled&&!v.complete){
    return {id:v.id,lessonId:v.lessonId,title:v.title,subject:v.subject,revision:v.revision,stage:"paused",teacherPause:true,feedback:"This lesson is saved. Interactive teaching is currently unavailable.",feedbackSource:"local"};
   }
   const q=active.generatedQuestion;
   v.autonomous=true;
   v.settings.interests=m.interests?.length?{format:m.interests.join(", ")}:null;
   if(q?.activity){
    Object.assign(v,{question:null,index:null,options:[],interaction:null});
    if(this.autonomyEnabled&&active.stage==="guided"&&!task&&!v.pendingContinuation&&checked(v)&&v.outcome?.kind===v.feedbackSource){
     v.activity={id:q.id,spec:q.activity,state:active.draft||initial(q.activity),savedRevision:active.savedRevision||0};
    }
   }
   if(v.questionType==="open"&&v.question){v.reflection=v.question;v.question=null;v.index=null}
  }
  if(active.proof){
   const p=active.proof;
   v.proof={...publicPlan(p),canCheck:v.stage==="guided"&&!v.pendingContinuation&&!p.pending&&!p.failures&&!m.task&&!p.gap,item:active.questionId,required:p.required,teacher:teaching(b,t)};
   if(v.proof.review||v.proof.needsHelp||v.proof.summary&&v.stage==="independent"){
    Object.assign(v,{index:null,question:null,options:[],workspace:null,activity:null,diagram:null,reflection:null});
   }
   if(v.complete){
    const i=periods.findIndex(x=>x.id===v.lessonId),next=i<0?null:periods.slice(i+1).find(x=>b.archived[x.id]?.active.stage!=="completed");
    v.feedback=p.feedback+" "+t.fact+(next?" Next on your timetable · "+next.subject+" — "+next.title+".":"");
   }
  }else if(v.complete)v.feedback="Lesson complete. You showed "+t.title.toLowerCase()+" independently. "+t.fact;
  return v;
 }
 async start(b,id,mode){
  if(typeof id!=="string"||!this.lesson(id))fail("INVALID_LESSON");
  const l=this.lesson(id),t=topics[l.topicId];
  if(b.activeKey!==id&&!l.human){
   const m=memory(b);
   if(b.core.active?.proof)b.core.active.savedLearning={task:m.task,temporary:m.temporary,prior:m.prior,cue:m.cue,explaining:m.explaining,pending:m.pending};
   prepare(b,t,this.clock());
   if(this.autonomyEnabled&&!memory(b).assignments.length)memory(b).task=null;
   if(b.archived[id]){
    m.task=null;
    if(b.archived[id].active.savedLearning)Object.assign(m,b.archived[id].active.savedLearning);
   }
  }
  const fresh=b.activeKey!==id&&!b.archived[id];
  const v=await super.start(b,id,mode);
  if(!v.human){
   delete b.restartSeed;
   if(fresh&&b.core.active.proof&&v.stage==="guided"&&!v.activity&&v.question)b.core.active.opening=v.opening=true;
   if(fresh&&!b.core.active.autonomous&&v.stage==="guided")b.core.active.opening=v.opening=true;
   await this.persist(b);
  }
  return v;
 }
 async restart(b,body){
  exact(body,"sessionId revision");
  const a=b.core.active;
  if(!a?.autonomous||!this.autonomyEnabled||body.sessionId!==b.activeKey||body.revision!==b.core.revision||
   !["guided","independent","completed"].includes(a.stage)||a.proof?.pending||memory(b).teacherPause||a.proof?.failures>=3)fail("LESSON_PAUSED");
  keepAttempt(b);
  b.restartSeed=a.proof?.strategies?.slice(-8)||[];
  b.core.active=null;b.activeKey=null;
  return this.start(b,body.sessionId,"lesson");
 }
 async local(b){
  b.core.revision++;
  await this.persist(b);
  return this.display(b);
 }
 async investigation(b,body){
  exact(body,"sessionId revision activityId action payload requestId");
  const {requestId,action,activityId,payload,revision}=body;
  if(!this.autonomyEnabled||typeof requestId!=="string"||!/^[a-zA-Z0-9_-]{12,72}$/.test(requestId)||
   !["reset","explore","submit"].includes(action))fail("INVALID_COMMAND");
  const digest=await this.digest(JSON.stringify(body));
  const receipts=b.activityReceipts||[],old=receipts.find(x=>x.requestId===requestId);
  if(old){
   if(old.digest!==digest)fail("STALE_REVISION");
   return this.display(b);
  }
  const a=b.core.active,q=a?.generatedQuestion,m=memory(b),t=topics[a?.objectiveId];
  if(!a?.autonomous||body.sessionId!==b.activeKey||revision!==b.core.revision||
   !q?.activity||q.id!==activityId||a.questionId!==q.id||a.stage!=="guided"||
   m.task||m.teacherPause||a.pendingNext||!["live-checked","fixture-checked"].includes(b.core.lastFeedback?.source))fail("STALE_REVISION");
  const spec=validateActivity(q.activity);
  if(action==="reset"&&payload!==null)fail("INVALID_COMMAND");
  const state=action==="reset"?initial(spec):payload;
  preview(spec,state);
  b.activityReceipts=[...receipts,{requestId,digest}].slice(-32);
  a.draft=state;a.savedRevision=revision+1;
  if(action!=="submit"){
   m.cue=action==="reset"?"Back to the starting point.":"Exploration saved. Nothing marked.";
   return this.local(b);
  }
  const source=a.generatedSource;
  const result=await this.run(b,"answer",{questionId:q.id,answer:state,deferContinuation:true});
  const correct=result.execution.outcome.correct;
  recordAttempt(b,t,{proofId:a.proof?.id,turnRevision:revision,correct,independent:false,assisted:true,difficulty:q.difficulty,delayed:false,source,kind:"activity"},this.clock());
  m.cue=null;
  if(!correct&&b.core.active.wrong>=2)this.notify(b,"misconception",b.core.active.wrong);
  await this.persist(b);
  return this.display(b);
 }
 async action(b,path,body){
  if(path==="restart")return this.restart(b,body);
  if(path==="activity")return this.investigation(b,body);
  if(b.core.active?.autonomous&&!this.autonomyEnabled&&!["help","human-help"].includes(path))fail("LESSON_PAUSED");
  if(!b.core.active||body.sessionId!==b.activeKey||body.revision!==b.core.revision)fail("STALE_REVISION");
  const m=memory(b),a=b.core.active,t=topics[a.objectiveId],now=this.clock(),prev=structuredClone(m);
  if(a.stage==="awaiting-teacher")fail("WELFARE_REVIEW_REQUIRED");
  if(a.stage==="completed"||a.stage==="paused"&&path!=="resume"&&path!=="help")fail("LESSON_PAUSED");
  if(path==="help"&&body.message==="I’m ready"&&a.opening&&a.stage==="guided"){
   exact(body,"sessionId revision message");
   a.opening=false;a.localReply="Thanks. Let’s build on what you know.";m.cue=null;
   return this.local(b);
  }
  delete a.localReply;
  if(a.pendingNext&&["answer","workspace"].includes(path))fail("CONTINUATION_REQUIRED");
  if(path==="check-ready"){
   exact(body,"sessionId revision");
   if(!a.proof||a.stage!=="guided"||a.pendingNext||a.proof.pending||a.proof.failures||m.task||a.proof.gap||m.teacherPause)fail("INVALID_COMMAND");
   a.opening=false;a.stage="independent";a.pendingNext={reason:"prior-knowledge-check",correct:false};
   // No click-based evidence. The same independent gate still applies.
   await this.run(b,"continue");
   await this.persist(b);
   return this.display(b);
  }
  if(path==="workspace"){
   a.opening=false;
   exact(body,"sessionId revision action");
   if(!m.task||a.stage!=="guided")fail("INVALID_ACTIVITY");
   const issue=markWorkspace(b,body.action,now);
   if(a.autonomous&&!m.assignments.length)m.task=null;
   if(!a.autonomous||m.task)a.localReply="";
   else if(b.core.lastFeedback.source==="deterministic-policy")m.cue="Ask the tutor to continue.";
   if(issue)this.notify(b,issue,m.task.wrong,m.cue);
   m.redirects=0;
   return this.local(b);
  }
  if(path==="proof"){
   exact(body,"sessionId revision index choice working");
   if(!a.proof||a.stage!=="independent"||a.pendingNext||typeof body.choice!=="string"||body.choice.length>350||
     typeof body.working!=="string"||!body.working.trim()||body.working.length>300||body.index!==a.questionId)fail("INVALID_ANSWER");
   const result=await this.run(b,"help",{submission:true,message:body.working,questionId:body.index,final:body.choice});
   const p=b.core.active.proof;
   if(p.pending&&b.core.active.stage!=="awaiting-teacher")this.notify(b,"uncertain",1,"Check submitted working or summary against the objective.");
   if(result.execution.outcome.answerAccepted)recordAttempt(b,t,{proofId:p.id,turnRevision:body.revision,correct:result.execution.outcome.correct,
    method:p.checks.at(-1)?.method,independent:true,assisted:false,kind:"working",source:a.generatedSource,delayed:p.checks.at(-1)?.delayed},now);
  }else if(path==="answer"){
   exact(body,"sessionId revision index choice"+(body.deferContinuation===true?" deferContinuation":""));
   a.opening=false;
   if(["activity","open","dialogue"].includes(a.generatedQuestion?.type)||m.task||body.index!==a.questionId||typeof body.choice!=="string")fail("INVALID_ANSWER");
   const q=a.generatedQuestion,independent=a.stage==="independent",delayed=independent&&prior(b,t.id,now)==="due";
   if(q.interaction){
    const [n,d]=body.choice.split("/");
    if(!/^\d+\/\d+$/.test(body.choice)||Number(d)!==q.interaction.parts||Number(n)>Number(d))fail("INVALID_ANSWER");
   }
   const correct=markAssessment(q,body.choice).correct;
   m.explaining=!correct;m.cue=correct?null:a.autonomous?"Let’s check the reasoning together.":errorCue(q,body.choice);
   await super.action(b,path,body);
   recordAttempt(b,t,{proofId:a.proof?.id,turnRevision:body.revision,correct,independent,assisted:!independent,difficulty:q.difficulty,delayed,
    source:a.generatedSource,kind:q.type,detail:m.cue},now);
   m.redirects=0;
   if(!correct){
    const n=b.core.active.wrong;
    if(n>=2)this.notify(b,q.type==="choice"?"uncertain":"misconception",n,m.cue);
    if(!a.autonomous)m.task={id:t.id,bridge:"",wrong:0,round:n,check:false};
   }
  }else if(path==="help"){
   exact(body,"sessionId revision message"+(body.retainQuestion===true?" retainQuestion":""));
   const msg=body.message;
   if(typeof msg!=="string"||!msg.trim()||msg.length>300)fail("INVALID_COMMAND");
   if(a.stage!=="paused"&&/^(?:please )?(?:(?:i need |take |can i (?:have|take) )?(?:a )?break|pause|(?:can i |could i |i want to )?(?:speak to|talk to|ask|see|i need) (?:a |my |the )?(?:teacher|human|adult)|human help)(?: please)?[.!?]?$/i.test(msg.trim())){
    if(/teacher|human|adult/i.test(msg))this.notify(b,"help");
    await super.action(b,"human-help",body);
   }else{
    const note=change(b,t,msg,this.profile);
    if(/\b(more formal|formal tone)\b/i.test(msg))(b.supportStyle??={}).formal=true;
    // Local concern wins even if the same message also contains a diversion.
    const concern=/\b(?:unsafe at home|not safe|feel unsafe|someone (?:is hurting|hurt|hit) me|scared to go home|being hurt|abuse|suicid\w*|hurt myself|kill myself)\b/i.test(msg);
    // Normalise only for local classification. No disclosure text goes to inference.
    if(concern)body={...body,message:"being hurt"};
    if(a.autonomous&&a.stage==="guided"){
     const replace=/^(?:please )?(?:switch to|start|give me|try|show me) (?:a |an )?(?:new |different )?(?:interactive activity|investigation|simulation|exercise|question)[.!?]?$/i.test(msg.trim());
     if(replace)body={...body,retainQuestion:false};
     else if(a.generatedQuestion?.activity)body={...body,retainQuestion:true};
    }
    const r=await super.action(b,path,body);
    if(a.autonomous&&a.generatedQuestion?.type==="open"&&checked(r))this.notify(b,"uncertain",1,"Review against the lesson sources. No mark awarded.");
    if(!checked(r)){
     b.learning=prev;
     prev.cue=null;
     if(r.execution?.outcome?.code==="off-topic"){
      const threshold=Number(this.env.FUTURE_REDIRECT_LIMIT);
      if(++prev.redirects>=(Number.isInteger(threshold)&&threshold>=2&&threshold<=8?threshold:3))
       this.notify(b,"focus",prev.redirects);
      }else if(r.execution?.outcome?.kind==="service")this.notify(b,"service");
    }else{
     b.core.active.opening=false;
     if(note&&/pizza|chocolate|number line|circle|bar|reset/i.test(msg))b.core.active.visualRevision=b.core.revision;
     m.explaining=true;m.cue=note;m.redirects=0;
     if(m.task?.check){m.task.check=false;m.task.round++}
     if(!a.autonomous&&!m.task&&!body.retainQuestion&&/picture|diagram|visual|interactive|confused|understand|chocolate|pizza/i.test(msg))
      m.task={id:t.id,bridge:"",wrong:0,round:0,check:false};
    }
   }
  }else{
   exact(body,path==="resume"?"sessionId revision confirm":"sessionId revision");
   if(path==="human-help")this.notify(b,"help");
   if(path==="resume"&&m.teacherPause)fail("LESSON_PAUSED");
   await super.action(b,path,body);
  }
  if(path!=="help"&&b.core.lastFeedback?.outcome?.kind==="service")this.notify(b,"service");
  await this.persist(b);
  return this.display(b);
 }
}
