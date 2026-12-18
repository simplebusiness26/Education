import {topics,periods,graph} from "./continuity.js";
import {memory,preferences,recordAttempt} from "./learning-memory.js";
import {teachingSkills} from "./teaching-skills.js";
import {SKILLS} from "./teaching-skills.generated.js";
import {loadSkillRegistry} from "./teaching-skill-registry.js";
import {decision,publicPlan} from "../../orchestration/src/learning-proof.mjs";
import {updateRetention} from "../../orchestration/src/assessment.mjs";
const names={Mathematics:"Morgan",English:"Ellis",Science:"Robin",History:"Harper",Geography:"Rowan"};
const options={
 tone:["warm","formal","concise"],method:["guided discovery","worked examples","compare alternatives","short steps"],
 expectation:["type steps","optional paper then submit steps"],format:["pictures","text","spoken","interactive","worked"],
 goal:["Explain my reasoning","Try new problems independently","Ask when a step is unclear"],
 support:["shorter instructions","read aloud","clear transitions","worked example","labelled diagram","movement break"],
 observation:["helped","still difficult","uncertain"],source:["home","lesson","joint review"],
 agreement:["consistent","accounts differ","unknown"],confidence:["one observation","repeated observations","unknown"]
};
const choices=(key,value)=>{if(!options[key].includes(value))throw Error("INVALID_CHOICE");return value};
const subjects=[...new Set(periods.map(t=>t.subject))];
const base=subject=>({name:names[subject]||subject+" tutor",tone:"warm",method:"worked examples",expectation:"type steps",version:1});
export function teaching(b,t){
 const c=b.support||{},v=c.teachers?.[t.subject]?.at(-1)||base(t.subject);
 return {...v,school:"demo-school",department:t.subject,adjustment:c.adjustments?.findLast(x=>x.subject===t.subject)?.support,
  goal:c.agreed?.goal,requestedFormat:c.preference?.format,...(b.supportStyle?.formal?{tone:"formal"}:{})};
}
export function quality(b,id){
 const link=graph.links[id];
 return {prerequisite:link&&!memory(b).ignored.includes(link[0])?{title:topics[link[0]].title,reason:link[1]}:null,previous:b.historyV2?.filter(r=>r.objective===id).length||0,
  strategies:b.restartSeed||[],kind:b.restartSeed?"restart":b.core.evidence[id]?.completed?"revision":"lesson",
  required:b.support?.requirements?.[id]||"any",minutes:b.support?.period||50};
}
export function keepAttempt(b){
 const a=b.core.active,p=a?.proof;
 if(!a)return;
 const row={lesson:b.activeKey,objective:a.objectiveId,stage:a.stage,id:p?.id||crypto.randomUUID(),at:Date.now(),
  shown:Object.keys(p?.achieved||{}),gap:p?.gap,checks:p?.checks||[],reviews:p?.reviews||[]};
 b.historyV2=[...(b.historyV2||[]).filter(x=>x.id!==row.id),row].slice(-100);
}
export function receipt(b,turn,skills,ms,fixture){
 const a=b.core.active,p=a?.proof;
 if(!p||!turn||turn.revision!==b.core.revision||!turn.calls.length)return;
 const calls=turn.calls.filter(c=>c.dispatched),count=calls.filter(c=>["routine","advanced"].includes(c.role)).length;
 const verified=count>0&&turn.outcome.kind==="live-checked"&&calls.every(c=>c.mode==="live")&&!fixture;
 const strategy=p.strategies.at(-1),t=topics[a.objectiveId],at=Date.now();
 const row={attempt:p.id,revision:turn.revision,objective:t.id,subject:t.subject,at,ms,verified,firstPass:verified&&count===1,
  fixture:!!fixture,requests:calls.length,retries:Math.max(0,count-1),outcome:turn.outcome.code,
  units:calls.reduce((n,x)=>n+x.units,0),generation:count};
 if(verified)Object.assign(row,{skills:skills.map(({id,path,version})=>({id,path,version})),strategy:strategy?.method,
  stage:strategy?.stage,reason:strategy?.trigger,visual:strategy?.visual,format:preferences(b,t).format,help:a.support,adjustment:teaching(b,t).adjustment,
  teacherVersion:teaching(b,t).version});
 b.dispatch=[...(b.dispatch||[]).filter(x=>x.revision!==row.revision&&x.at>at-30*86400000),row].slice(-96);
}
export function evidence(b){
 const m=memory(b),rows=(b.dispatch||[]).filter(x=>x.at>Date.now()-30*86400000);
 const live=rows.filter(x=>x.verified),uses={},strategies={},sessions=new Map();
 for(const r of rows){
  const lesson=sessions.get(r.attempt)||{objective:r.objective,requests:0,verified:0,ms:0,routingUnits:0,fixture:r.fixture};
  lesson.requests+=r.requests;lesson.verified+=Number(r.verified);lesson.ms+=r.ms;lesson.routingUnits+=r.units;
  sessions.set(r.attempt,lesson);
 }
 for(const r of live){
  for(const x of r.skills){const key=x.id+" v"+x.version;uses[key]=(uses[key]||0)+1}
  const key=[r.objective,r.adjustment||r.format,r.visual].join(" · ");
  const cohort=strategies[key]??={supplied:0,independent:0,correct:0};
  cohort.supplied++;
  // Associate new evidence with the latest preceding teaching strategy.
  // An independent prompt with no help is not itself teaching support.
  const next=live.find(x=>x.attempt===r.attempt&&x.objective===r.objective&&x.revision>r.revision&&x.stage==="guided");
  if(r.stage==="independent")continue;
  for(const a of m.attempts.filter(a=>a.proofId===r.attempt&&a.turnRevision>=r.revision&&(!next||a.turnRevision<next.revision)&&a.independent&&!a.assisted&&!m.excluded.includes(a.id))){
   cohort.independent++;if(a.correct&&a.method!=="incorrect"&&a.method!=="gap"&&a.method!=="different")cohort.correct++;
  }
 }
 return {eligible:live.length,uses,strategies,
  confirmed:live.filter(x=>x.application).map(({at,objective,application})=>({at,objective,...application})),
  helpRequests:live.filter(r=>r.reason==="help").length,
  caveat:"Dispatched guidance is not confirmed use. Outcomes are observations in a limited sample. No diagnosis or causal conclusion.",
  metrics:{sessions:[...sessions.values()],generations:rows.filter(r=>r.generation).length,firstPass:live.filter(r=>r.firstPass).length,verified:live.length,
   requests:rows.reduce((n,r)=>n+r.requests,0),retries:rows.reduce((n,r)=>n+r.retries,0),
   receiptBytes:new TextEncoder().encode(JSON.stringify(b.core.receipts)).length,bundleBytes:new TextEncoder().encode(JSON.stringify(b)).length},
  turns:rows};
}
export async function about(f,b){
 const profile=f.profile,registry=await loadSkillRegistry(f.storage,f.skillsScope);
 const relevant=new Map();
 for(const subject of subjects)for(const card of teachingSkills({schoolId:"demo-school",profile,subject,registry}))relevant.set(card.id,card);
 for(const x of SKILLS.filter(x=>x.scope==="behaviour"))relevant.set(x.id,{...x,...registry.cards[x.id]?.published});
 return {name:profile.name,needs:profile.needs,sats:profile.sats,description:profile.description,adjustments:profile.adjustments,
  baseline:Object.entries(profile.skills).map(([skill,items])=>({skill:topics[skill]?.title||skill,correct:items.filter(x=>x.correct).length,count:items.length,at:items[0].date})),
  settings:memory(b).defaults,preference:b.support?.preference,agreed:b.support?.agreed,options,
  published:[...relevant.values()],observed:evidence(b).uses,
  recent:memory(b).attempts.filter(x=>!memory(b).excluded.includes(x.id)).slice(-5).map(x=>({at:x.at,title:topics[x.objective].title,
   mode:x.independent?"Independent":"Supported",result:x.correct?"result correct":"needs another check",method:x.method})),
  reported:b.support?.observations?.filter(o=>b.support.adjustments.some(a=>a.observation===o.id)).slice(-3)};
}
const check=x=>{if(!x)throw Error("NOT_ALLOWED")};
const add=(list,row,n=32)=>[...(list||[]),row].slice(-n);
const school="demo-school";
const actors={teacher:"Alex Reed",carer:"Sam Green",professional:"Jo Lane",lead:"Lee West",deputy:"Ali Marsh",pupil:"Pupil"};
const init=b=>b.support??={teachers:{},adjustments:[],audit:[],observations:[],shared:[],grants:{}};
const record=(c,actor,action,at,target)=>{c.audit=add(c.audit,{at,actor,action,target},100)};
export function routeWelfare(b,at){
 if(b.core.active?.stage!=="awaiting-teacher")return;
 const c=init(b),event=b.core.outbox.at(-1);
 if(!event||c.referral?.id===event.id)return;
 c.referral={id:event.id,at,owner:"lead",state:"awaiting acknowledgement"};
 record(c,"System","simulated lead notification",at,event.id);
}
const summary=(b,professional)=>{
 const report=evidence(b),p=b.core.active?.stage==="awaiting-teacher"?null:b.core.active?.proof;
 const c=init(b);
 return {objective:topics[p?.objective]?.title,shown:Object.keys(p?.achieved||{}),outstanding:p?.gap||publicPlanSafe(p)?.focus||(p?"Delayed retrieval":"Review with teacher"),
  nextStep:p?.gap?"Discuss the specific difficulty with the teacher":p?.pending?"Teacher review pending":p?.criteria[publicPlanSafe(p)?.focus]||"Agree the next review",
  observed:compare(b).slice(-3).map(({support,subject,before,after,reviewAt})=>({support,subject,before,after,reviewAt})),
  confirmed:report.confirmed.slice(-5),helpRequests:report.helpRequests,
  adjustments:c.adjustments.slice(-5).map(({support,subject,at,actor,reviewAt,source,status})=>({support,subject,at,actor,reviewAt,source,status})),
  sample:report.eligible,strategies:report.strategies,caveat:report.caveat,goal:c.agreed,
  ...(professional?{sources:report.turns.filter(x=>x.verified).slice(-12).map(({at,objective,reason,strategy,adjustment,format,visual})=>({at,objective,reason,strategy,adjustment,format,visual})),
   observations:c.observations.slice(-5)}:{})};
};
const publicPlanSafe=p=>p?publicPlan(p):null;
export function compare(b){
 const c=init(b);
 return c.adjustments.map(r=>{
  const rows=memory(b).attempts.filter(x=>topics[x.objective]?.subject===r.subject&&!memory(b).excluded.includes(x.id)&&x.independent&&!x.assisted);
  const count=xs=>({correct:xs.filter(x=>x.correct).length,methodShown:xs.filter(x=>["valid","shown"].includes(x.method)).length,total:xs.length});
  return {...r,before:count(rows.filter(x=>x.at<r.at)),after:count(rows.filter(x=>x.at>=r.at))};
 });
}
function view(f,b,role,at){
 const c=init(b),a=b.core.active,p=a?.proof;
 const common={role,name:f.profile.name,actor:actors[role],revision:c.revision||0,lessonRevision:b.core.revision,options};
 if(["lead","deputy"].includes(role)){
  return {...common,referral:c.referral?.owner===role?c.referral:null,
   history:c.referral?.owner===role?c.audit.filter(x=>x.target===c.referral.id):[]};
 }
 if(role==="pupil")return {...common,preference:c.preference,agreed:c.agreed};
 if(role==="teacher")return {...common,subjects,period:c.period,teachers:Object.fromEntries(subjects.map(s=>[s,c.teachers[s]||[base(s)]])),
  observations:c.observations,preference:c.preference,agreed:c.agreed,adjustments:compare(b),submitted:c.submitted,
  audit:c.audit.filter(x=>(!c.referral||x.target!==c.referral.id)&&!["draft","save"].includes(x.action)),shared:c.shared,
  preview:{carer:summary(b,false),professional:summary(b,true)},report:evidence(b),attempts:b.historyV2,
  active:a?.stage==="awaiting-teacher"?null:{...publicPlanSafe(p),balance:!!a?.generatedQuestion?.balance,required:p?.required,reference:p?.criterionEvidence,objective:topics[a?.objectiveId]?.title,checks:p?.checks,pending:p?.pending,stage:a?.stage}};
 const shared=c.shared.filter(x=>x.audience===role&&!x.withdrawn);
 return {...common,shared,...(role==="carer"?{observations:c.observations}:
  {draft:c.draft,submission:c.submitted,scope:"Educational observations and recommendations only"})};
}
export async function support(f,b,body,credential,owner,at=Date.now()){
 const c=init(b),a=b.core.active,p=a?.proof;
 const role=owner?"teacher":credential?.role;
 check(actors[role]&&Object.hasOwn(actors,role));
 const actor=actors[role],action=body.action;
 if(a?.stage==="awaiting-teacher"&&role==="teacher"&&["review","coach","require"].includes(action))throw Error("RESTRICTED");
 if(!owner&&role!=="pupil")check(credential.session===f.skillsScope&&credential.school===school&&credential.pupil===f.profile.id&&credential.expiry>at&&c.grants[role]===credential.id);
 if(action==="view")return view(f,b,role,at);
 check((c.revision||0)===body.revision);
 let target,extra={};
 if(action==="invite"&&owner){
  check(["professional","carer","lead","deputy"].includes(body.role));
  const id=crypto.randomUUID(),token=crypto.randomUUID(),expires=at+15*60000;
  c.grants[body.role]=id;target=body.role;
  await f.storage.put("invitation:"+await f.digest(token),{school,pupil:f.profile.id,session:f.skillsScope,role:body.role,id,expiry:expires});
  extra={token,expires};
 }else if(action==="revoke"&&owner){
  check(Object.hasOwn(c.grants,body.role));delete c.grants[body.role];target=body.role;
 }else if(role==="pupil"&&action==="preference"){
  c.preference={at,actor,format:choices("format",body.format),goal:choices("goal",body.goal)};
  memory(b).defaults.format=c.preference.format;
  memory(b).temporary={format:c.preference.format,methods:[c.preference.format]};
 }else if(role==="carer"&&action==="observe"){
  c.observations=add(c.observations,{at,actor,support:choices("support",body.support),observation:choices("observation",body.observation),source:"home",id:crypto.randomUUID()});
 }else if(role==="professional"&&action==="draft"){
  const source=c.shared.find(x=>x.id===body.source&&x.audience==="professional"&&!x.withdrawn);
  check(source);
  c.draft={at,actor,source:source.id,sourceDate:source.at,observation:choices("observation",body.observation),agreement:choices("agreement",body.agreement),
   confidence:choices("confidence",body.confidence),recommendation:choices("support",body.support),unknowns:"Long-term effect and other settings are unknown"};
 }else if(role==="professional"&&action==="submit"){
  check(c.draft&&c.shared.some(x=>x.id===c.draft.source&&!x.withdrawn)&&!c.submitted);
  c.submitted={...c.draft,id:crypto.randomUUID(),submitted:at};delete c.draft;
 }else if(owner&&action==="publish"){
  check(subjects.includes(body.subject)&&/^[A-Za-z -]{2,24}$/.test(body.name)&&typeof body.name==="string"&&body.name.trim());
  const list=c.teachers[body.subject]||[base(body.subject)];
  const v={name:body.name,tone:choices("tone",body.tone),method:choices("method",body.method),expectation:choices("expectation",body.expectation)};
  c.teachers[body.subject]=add(list,{...v,actor,at,version:list.at(-1).version+1},8);target=body.subject;
 }else if(owner&&action==="rollback"){
  const list=c.teachers[body.subject];check(Array.isArray(list));
  const v=list.find(x=>x.version===body.version);check(v);
  c.teachers[body.subject]=add(list,{...v,actor,at,version:list.at(-1).version+1},8);target=body.subject;
 }else if(owner&&action==="adjust"){
  check(subjects.includes(body.subject)&&Number.isInteger(body.days)&&body.days>=1&&body.days<=90);
  if(body.source==="home")check(c.observations.length);
  if(c.preference)c.agreed={at,actor,goal:c.preference.goal};
  c.adjustments=add(c.adjustments,{id:crypto.randomUUID(),actor,at,subject:body.subject,source:choices("source",body.source),
   support:choices("support",body.support),status:"approved",observation:body.source==="home"?c.observations.at(-1).id:null,reviewAt:at+86400000*body.days});
 }else if(owner&&action==="share"){
  check(["carer","professional"].includes(body.audience)&&body.confirm===true&&body.lessonRevision===b.core.revision);
  const content=summary(b,body.audience==="professional");
  if(body.contribution){
   check(body.contribution===c.submitted?.id&&body.audience==="carer"&&c.shared.some(x=>x.id===c.submitted.source&&!x.withdrawn));
   content.contribution=c.submitted;delete c.submitted;
  }
  c.shared=add(c.shared,{id:crypto.randomUUID(),actor,at,audience:body.audience,content},16);target=body.audience;
 }else if(owner&&action==="withdraw"){
  const x=c.shared.find(x=>x.id===body.id);check(x&&!x.withdrawn);x.withdrawn=at;target=x.id;
 }else if(owner&&action==="review"){
  check(body.lessonRevision===b.core.revision&&p?.pending);
  const r=p.pending,t=topics[a.objectiveId],e=b.core.evidence[a.objectiveId];
  decision(a,e,body,actor,at);target=r.id;
  if(r.kind==="working"&&body.verdict!=="expression"){
   const valid=r.correct&&body.verdict==="shown";
   e.retention=updateRetention(e.retention,{id:r.id,itemId:r.id,at,correct:valid,independent:true});
   recordAttempt(b,t,{proofId:p.id,turnRevision:b.core.revision,correct:r.correct,independent:true,assisted:false,kind:"reviewed working",method:body.verdict,source:actor},at);
  }
  b.core.lastFeedback={text:p.feedback,source:"deterministic-policy",sourceIds:[]};
 }else if(owner&&action==="coach"){
  check(p?.failures>=3&&a.stage==="guided"&&body.lessonRevision===b.core.revision);
  p.failures=0;a.pendingNext={reason:"teacher-supported",correct:false};
 }else if(owner&&action==="observed-use"){
  const row=b.dispatch?.find(x=>x.verified&&x.revision===body.turn&&x.at>at-30*86400000);
  check(row&&row.skills.some(s=>s.id===body.skill));
  row.application={actor,reviewedAt:at,support:choices("support",body.support),observation:choices("observation",body.observation)};
  row.confirmedSkill=body.skill;target=String(row.revision);
 }else if(owner&&action==="period"){
  check([20,30,40,50,60].includes(body.minutes));c.period=body.minutes;
 }else if(owner&&action==="require"){
  check(a?.generatedQuestion?.balance&&["any","expand","inverse"].includes(body.method)&&!p.pending);
  (c.requirements??={})[a.objectiveId]=p.required=body.method;target=a.objectiveId;
 }else if(["lead","deputy"].includes(role)&&["acknowledge","delivery-failed"].includes(action)){
  const r=c.referral;
  check(r?.owner===role&&r.id===body.id&&r.state==="awaiting acknowledgement");
  if(action==="acknowledge")r.state="acknowledged";
  else if(role==="lead")r.owner="deputy";
  else r.state="failed · immediate manual escalation required";
  target=r.id;
 }else throw Error("DENIED");
 if(!["invite","revoke","draft","submit","observe","withdraw","share"].includes(action))b.core.revision++;
 c.revision=(c.revision||0)+1;
 record(c,actor,action,at,target);
 await f.persist(b);
 return {...view(f,b,role,at),...extra};
}
