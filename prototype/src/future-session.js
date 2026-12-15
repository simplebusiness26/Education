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
  this.persist=b=>store.put(stateKey,b);
 }
 context(b,t){
  const m=memory(b);
  return {...preferences(b,t),adjustments:this.profile.adjustments,prior:m.prior,review:m.cue,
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
  if(active.localReply&&!v.pendingContinuation&&v.stage==="guided"){
   v.feedback=active.localReply==="Your turn"?"":active.localReply;v.feedbackSource="local";v.diagram=null;
   v.cue=m.cue;v.outcome={kind:"local",code:"activity"};
  }
  if(v.complete)v.feedback="Lesson complete. You showed "+t.title.toLowerCase()+" independently. "+t.fact;
  return v;
 }
 async start(b,id,mode){
  if(typeof id!=="string"||!this.lesson(id))fail("INVALID_LESSON");
  const l=this.lesson(id),t=topics[l.topicId];
  if(b.activeKey!==id&&!l.human){
   prepare(b,t,this.clock());
   if(b.archived[id])memory(b).task=null;
  }
  const fresh=b.activeKey!==id&&!b.archived[id];
  const v=await super.start(b,id,mode);
  if(!v.human){
   if(fresh&&v.stage==="guided")b.core.active.opening=v.opening=true;
   await this.persist(b);
  }
  return v;
 }
 async local(b){
  b.core.revision++;
  await this.persist(b);
  return this.display(b);
 }
 async action(b,path,body){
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
  if(path==="workspace"){
   a.opening=false;
   exact(body,"sessionId revision action");
   if(!m.task||a.stage!=="guided")fail("INVALID_ACTIVITY");
   const issue=markWorkspace(b,body.action,now);
   a.localReply="Your turn";
   if(issue)this.notify(b,issue,m.task.wrong,m.cue);
   m.redirects=0;
   return this.local(b);
  }
  if(path==="answer"){
   exact(body,"sessionId revision index choice"+(body.deferContinuation===true?" deferContinuation":""));
   a.opening=false;
   if(m.task||body.index!==a.questionId||typeof body.choice!=="string")fail("INVALID_ANSWER");
   const q=a.generatedQuestion,independent=a.stage==="independent",delayed=independent&&prior(b,t.id,now)==="due";
   if(q.interaction){
    const [n,d]=body.choice.split("/");
    if(!/^\d+\/\d+$/.test(body.choice)||Number(d)!==q.interaction.parts||Number(n)>Number(d))fail("INVALID_ANSWER");
   }
   const correct=markAssessment(q,body.choice).correct;
   m.explaining=!correct;m.cue=correct?null:errorCue(q,body.choice);
   await super.action(b,path,body);
   recordAttempt(b,t,{correct,independent,assisted:!independent,difficulty:q.difficulty,delayed,
    source:a.generatedSource,kind:q.type,detail:m.cue},now);
   m.redirects=0;
   if(!correct){
    const n=b.core.active.wrong;
    if(n>=2)this.notify(b,q.type==="choice"?"uncertain":"misconception",n,m.cue);
    m.task={id:t.id,bridge:"",wrong:0,round:n,check:false};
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
    // Local concern wins even if the same message also contains a diversion.
    const concern=/\b(?:unsafe at home|not safe|feel unsafe|someone (?:is hurting|hurt|hit) me|scared to go home|being hurt|abuse|suicid\w*|hurt myself|kill myself)\b/i.test(msg);
    // Normalise only for local classification. No disclosure text goes to inference.
    if(concern)body={...body,message:"being hurt"};
    const r=await super.action(b,path,body);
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
     if(!m.task&&!body.retainQuestion&&/picture|diagram|visual|interactive|confused|understand|chocolate|pizza/i.test(msg))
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
