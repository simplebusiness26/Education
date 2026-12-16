import {DATA} from "./curriculum.js";
import {memory,recordAttempt,preferences} from "./learning-memory.js";
import {activityFor,markActivity} from "./activities.js";
import {markAssessment,updateRetention} from "../../orchestration/src/assessment.mjs";

// Optional adult demo practice. Never inserted into the school timetable.
const extra=[
 ["percentages","Mathematics","Percentages","Percent means per hundred. Scale both terms of a fraction equally to make the denominator 100.","What percentage is one half?","50%","2%","20%"],
 ["graphs","Mathematics","Reading graphs","Read the axis label and multiply intervals from zero by the value of one interval.","Three intervals of two from zero represent which value?","6","3","5"],
 ["science-graphs","Science","Reading results","A results graph has labelled axes with units. Count equal intervals from zero and multiply by the scale to read a measured value.","Four intervals of 2 °C above zero give what temperature?","8 °C","4 °C","6 °C"]
];
export const practice=Object.fromEntries(extra.map(([id,subject,title,fact,question,correct,...distractors])=>[id,{id,subject,title,fact,question,correct,distractors,topicId:id,source:"Astra demo v1"}]));
export const topics={...DATA.topics,...practice};
export const periods=DATA.timetable.flatMap(d=>d.lessons);
export const graph={version:1,links:{
 percentages:["mathematics-1","Equal fractions let us rewrite an amount out of 100."],
 "mathematics-3":["mathematics-2","Moving left on a number line helps when subtracting on both sides."],
 "history-4":["history-2","A cause must come before its consequence. Order alone cannot prove cause."],
 "science-graphs":["graphs","Now read the same scale with a scientific unit."]
}};
const checks={
 "mathematics-1":i=>["Complete 2/5 = ?/"+(5*(i+2)),2*(i+2)],
 "mathematics-2":i=>["Start at −"+(i+5)+". Move 3 right. Where are you?",-2-i],
 "history-2":i=>["Which comes first, "+(1350+i)+" or "+(1240+i)+"?",1240+i],
 graphs:i=>["A graph starts at zero. Each interval is 2. Read interval "+(i+3)+".",2*(i+3)],
 percentages:i=>["How many percent is "+(i+1)+"/10?",10*(i+1)],
 "science-graphs":i=>["Each interval is 3 °C. How many degrees at "+(i+2)+" intervals above zero?",3*(i+2)]
};
export function retentionFor(b,id){
 const extra=memory(b).spacing?.[id],core=b.core.evidence[id]?.retention;
 return extra&&(!core||extra.lastAt>=core.lastAt||extra.dueAt<core.dueAt)?extra:core;
}
export function prior(b,id,now){
 const m=memory(b),e=b.core.evidence[id],rows=m.attempts.filter(x=>x.objective===id&&!m.excluded.includes(x.id));
 const last=rows.at(-1),ret=retentionFor(b,id);
 if(!last&&m.attempts.some(x=>x.objective===id&&m.excluded.includes(x.id)))return "under review";

 if(last&&!last.correct)return "difficulty";
 if(rows.filter(x=>!x.correct).length>=2&&rows.filter(x=>x.correct&&x.independent).length<2)return "needs verification";
 if(!last&&e?.wrong&&!e.independent)return "difficulty";
 if(!last&&!e?.attempts)return "no evidence";
 if(ret?.dueAt!=null&&ret.dueAt<=now)return "due";
 if(last&&!last.independent&&rows.some(x=>!x.correct)&&!rows.some(x=>x.correct&&x.independent&&x.at>=rows.filter(r=>!r.correct).at(-1).at))return "needs verification";
 return "recorded";
}
export function prepare(b,t,now){
 const m=memory(b),link=graph.links[t.id],before=periods.findIndex(x=>x.id===b.activeKey);
 m.temporary={};m.pending=null;m.redirects=0;m.cue=null;m.explaining=false;
 m.prior={objective:prior(b,t.id,now),missing:periods.slice(0,Math.max(0,before)).filter(l=>l.subject===t.subject&&!l.human&&!b.archived[l.id]).map(l=>l.id)};
 const assigned=m.assignments[0];
 let id=assigned||t.id,bridge="";
 if(link&&!m.ignored.includes(link[0])){
  m.prior.link={id:link[0],status:prior(b,link[0],now)};
  if(!assigned&&["difficulty","needs verification","due"].includes(m.prior.link.status)){
   id=link[0];bridge=link[1];
  }
 }
 if(assigned&&assigned!==t.id)bridge="That was assigned practice. Now back to "+t.title+".";
 const due=prior(b,id,now)==="due";
 m.task={id,bridge,check:due&&!!checks[id],round:due?2:0,wrong:0};
}
export function activity(b){
 const a=memory(b).task;if(!a)return null;
 const t=topics[a.id];
 const spec=a.check||!activityFor(t.id)?{kind:"recall",id:t.id+"-recall-"+a.round,prompt:checks[t.id](a.round)[0]}:activityFor(t.id);
 const plan=preferences(b,t);
 const examples={
  "mathematics-1":"Two quarters make half. Each part is the same size.",
  "history-2":"Start at the earliest year. Move it left, then compare the next pair.",
  "science-1":"Focus on a label. The highlighted part shows where it sits in an animal cell.",
  "science-2":"Compare the gaps between neighbours. Close particles can still slide past each other.",
  "science-3":"Watch the arrows. Equal opposite forces cancel, leaving only the difference.",
  "geography-1":"Watch the marker. Every centimetre adds two kilometres."
 };
 const example=examples[t.id]||spec.hint||t.fact;
 const caption=a.check?"Try without a hint.":a.wrong%2||plan.format==="worked"||plan.scaffold==="steps"?example:t.fact;
 if(spec.kind==="pizza-sharing")spec.hint="The bottom number counts all the equal parts. The top number counts the parts you share.";
 return {...spec,topic:t.id,source:t.source,caption,check:a.check,alternate:a.wrong%2===1};
}
export function markWorkspace(b,body,now){
 const m=memory(b),a=m.task,s=activity(b),t=topics[a.id];
 m.explaining=false;
 const key={"pizza-sharing":"count",sort:"placements",sequence:"order",simulation:"values",recall:"value"}[s.kind];
 if(!body||typeof body!=="object"||Array.isArray(body)||Array.isArray(body[key])&&key!=="order"||body.activityId!==s.id||Object.keys(body).sort().join()!==["activityId",key].sort().join())throw Error("INVALID_ACTIVITY");
 let result;
 if(s.kind==="recall"){
  const [,answer]=checks[a.id](a.round);
  const {correct}=markAssessment({type:"numeric",answer},body.value);
  result={correct,feedback:correct?"That checks out.":({
   "mathematics-1":"Find the denominator multiplier first. Use it for both numbers.",
   "history-2":"Compare the first digits that differ. The smaller year came earlier.",
   "mathematics-2":"Moving right increases the number, even below zero.",
   "percentages":"Each tenth is ten hundredths."
  })[t.id]||"Check the scale and try a different example."};
 }else result=markActivity(a.id,{...body,route:"picture",cuts:0});
 const independent=a.check,correct=result.correct;
 const delayed=independent&&prior(b,a.id,now)==="due";
 recordAttempt(b,t,{independent,assisted:!independent,correct,delayed,difficulty:independent?2:1,source:"authored",kind:s.kind,detail:result.feedback},now);
 if(independent){
  m.spacing??={};
  m.spacing[a.id]=updateRetention(retentionFor(b,a.id),{at:now,correct,independent,id:crypto.randomUUID(),itemId:s.prompt});
 }
 m.cue=result.feedback;
 if(!correct){
  a.wrong++;a.check=false;
  if(s.kind==="recall")a.round++;
  if(s.kind==="pizza-sharing"){
   m.cue=[
    "Each piece is one quarter. Tap the pieces you want to share.",
    "You picked one quarter. How many quarters do you want to share?",
    "Two quarters make half. How many more quarters do you need?",
    "",
    "You shared the whole thing. How many quarters should you keep?"
   ][body.count];
  }else if(a.wrong%2===0&&!m.cue.includes(t.fact))m.cue+=" "+t.fact;
  return a.wrong>=2?(a.bridge?"prerequisite":"misconception"):null;
 }
 if(!independent&&checks[a.id]&&(a.bridge||m.assignments.includes(a.id)||a.wrong)){
  a.check=true;a.round++;return null;
 }
 m.assignments=m.assignments.filter(x=>x!==a.id);
 m.cue+=" "+a.bridge;
 const current=b.core.active.objectiveId;
 m.task=a.id===current?null:{id:current,bridge:"",check:false,round:0,wrong:0};
 return null;
}
export function errorCue(q,answer){
 const match=q.prompt.match(/^Complete (\d+)\/(\d+) = \?\/(\d+)/);
 if(match){
  const [,n,d,total]=match.map(Number);
  if(+answer===n)return "The numerator stayed the same. Split every selected piece as well as every other piece.";
  if(+answer===n+total-d)return "You added the same amount to both numbers. Equal fractions use the same multiplier.";
  return "Find the factor from "+d+" to "+total+". Apply that factor to the top number too.";
 }
 if(q.interaction)return "You selected "+answer+". Compare the number selected with the top number.";
 return "That choice doesn’t fit the evidence. Compare it with this example.";
}
