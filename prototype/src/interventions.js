import {syllabus} from "./syllabus.js";
import {topics,prior,graph,retentionFor} from "./continuity.js";
import {memory,preferences,recommendation} from "./learning-memory.js";
import {FutureSession,exact} from "./future-session.js";

const types={
 misconception:["priority","Repeated difficulty after support","Changed demonstration and requested another attempt","Inspect the step and assign targeted practice"],
 prerequisite:["priority","Prior skill blocking the next activity","Refresher and a different representation","Review the prerequisite link"],
 focus:["routine","Repeated redirection","Redirected to the current objective","Check the context and ask what would help"],
 help:["priority","Pupil asked for a person","Paused the demonstration","Speak with the pupil"],
 uncertain:["routine","Response needs human review","No automatic interpretation","Check evidence and context"],
 service:["priority","Teaching service interrupted","Teaching interrupted. Check saved evidence","Verify availability before retrying"]
};
const reasons=["Checked the work","Different support needed","Context was relevant","Incorrect link","Incorrect evidence","Discussed the method","Retry later"];
const requireValid=x=>{if(!x)throw Error("Invalid demo control")};
const open=r=>["open","acknowledged"].includes(r.status);
export class ReviewedSession extends FutureSession{
 notify(b,type,count=1,detail=null,lesson=b.activeKey){
  const m=memory(b),at=this.clock();
  const objective=type==="prerequisite"||type==="misconception"&&m.task?m.task.id:this.lesson(lesson)?.topicId;
  const existing=m.reviews.find(x=>x.type===type&&x.lesson===lesson&&x.objective===objective);
  if(existing&&open(existing)){
   existing.count=Math.max(count,existing.count+1);existing.updated=at;
   if(detail)existing.detail=detail;
   return;
  }
  if(existing&&at-existing.updated<60000)return;
  const [severity,reason,tried,next]=types[type];
  if(m.reviews.length>=48){
   const closed=m.reviews.findLastIndex(x=>!open(x));
   if(closed<0)return;
   m.reviews.splice(closed,1);
  }
  m.reviews.unshift({id:crypto.randomUUID(),type,lesson,objective,at,updated:at,count,detail,severity,reason,tried,next,status:"open",history:[],source:type==="service"?"service":"demo event"});
 }
 async failed(error,lesson){
  if(!["HUMAN_MARKING_REQUIRED","GENERATIVE_TEACHING_UNAVAILABLE","QUOTA_EXHAUSTED","OUTPUT_SAFETY_REJECTED","PROVIDER_TIMEOUT"].includes(error.code))return;
  const b=await this.load();
  if(b.core.active?.stage==="awaiting-teacher")return;
  this.notify(b,error.code==="HUMAN_MARKING_REQUIRED"?"uncertain":"service",1,null,lesson||b.activeKey);
  await this.persist(b);
 }
 report(b){
  const m=memory(b),a=b.core.active,t=topics[a?.objectiveId],now=this.clock();
  const ids=new Set([...Object.keys(b.core.evidence),...m.attempts.map(x=>x.objective),...m.assignments,...(t?[t.id]:[])]);
  const objectives=[...ids].map(id=>{
   const e=b.core.evidence[id],ret=retentionFor(b,id);
   return {id,title:topics[id].title,subject:topics[id].subject,independent:e?.independent||0,assisted:e?.assisted||0,
    status:prior(b,id,now),due:ret?.dueAt,assigned:m.assignments.includes(id),ignored:m.ignored.includes(id),
    suggestion:recommendation(b,topics[id])};
  });
  return {version:1,...(this.autonomyEnabled?{coverage:{version:1,scheduled:syllabus.scheduled,objectives:syllabus.objectives,review:syllabus.review}}:{}),name:this.profile.name,id:this.profile.id,revision:b.core.revision,lesson:b.activeKey,
   subject:t?.subject,title:t?.title,stage:a?.stage==="awaiting-teacher"?"paused":a?.stage,
   completed:[...Object.values(b.archived).map(x=>x.active),a].filter(x=>x?.stage==="completed").length,
   adjustments:this.profile.adjustments,plan:t?preferences(b,t):m.defaults,objectives,
   attempts:m.attempts.map(x=>({...x,disputed:m.excluded.includes(x.id)})),reviews:m.reviews,history:m.history,
   links:graph.links,missing:m.prior?.missing||[],reasons,source:"Synthetic Future session · no staff connected"};
 }
 async control(b,body){
  exact(body,"action target revision reason");
  const {action,target,revision,reason}=body,m=memory(b),a=b.core.active;
  requireValid(revision===b.core.revision&&typeof target==="string"&&target.length<80&&reasons.includes(reason));
  const row=m.reviews.find(x=>x.id===target);
  const entry={at:this.clock(),action,target,reason,actor:"demo teacher"};
  if(["acknowledge","resolve","dismiss","note"].includes(action)){
   requireValid(row&&open(row));
   if(action==="acknowledge")requireValid(row.status==="open");
   if(action!=="note")row.status=({acknowledge:"acknowledged",resolve:"resolved",dismiss:"dismissed"})[action];
   row.updated=entry.at;row.history=[...row.history,entry].slice(-20);
   if(action==="dismiss"&&row.type==="focus")m.redirects=0;
  }else if(action==="dispute"||action==="restore"){
   requireValid(m.attempts.some(x=>x.id===target));
   m.excluded=m.excluded.filter(id=>id!==target);
   if(action==="dispute")m.excluded.push(target);
   m.excluded=m.excluded.slice(-100);
  }else if(["assign","ignore-link","restore-link"].includes(action)){
   requireValid(this.report(b).objectives.some(x=>x.id===target));
   if(action==="assign"){
    requireValid(!m.assignments.includes(target));
    m.assignments.push(target);
    if(a?.stage==="guided"&&!m.task)m.task={id:target,round:0,wrong:0,check:false,bridge:"Teacher-assigned practice."};
   }else{
    requireValid(Object.values(graph.links).some(([id])=>id===target));
    m.ignored=m.ignored.filter(id=>id!==target);
    if(action==="ignore-link")m.ignored.push(target);
   }
  }else{
   requireValid(a&&target===b.activeKey&&["pause","resume","review"].includes(action));
   if(action==="review"){requireValid(a.stage!=="awaiting-teacher");this.notify(b,"uncertain");}
   else{
    requireValid(action==="pause"?["guided","independent"].includes(a.stage):a.stage==="paused");
    await this.run(b,action,{},"teacher");
    m.teacherPause=action==="pause";
   }
  }
  m.history=[...m.history,entry].slice(-100);
  b.core.revision++;await this.persist(b);
 }
}
