// Exact, bounded deterministic assessment and spaced-retrieval policy.
// No arbitrary expression evaluation, model-generated marks, or official grade claims.
const err=code=>Object.assign(Error(code),{code});
const str=(v,n)=>typeof v==="string"&&v.length>0&&v.length<=n;
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){[a,b]=[b,a%b];}return a;}
export function rational(s){
 if(!str(s,64))throw err("INVALID_ANSWER");
 s=s.trim().replace(/−/g,"-");
 if(!/^[+-]?\d{1,18}(?:\/[+-]?\d{1,18}|\.\d{1,12})?$/.test(s))throw err("INVALID_ANSWER");
 let n,d;
 if(s.includes("/")){[n,d]=s.split("/").map(BigInt);}
 else if(s.includes(".")){const [whole,frac]=s.split(".");d=10n**BigInt(frac.length);n=BigInt(whole)*d+(whole.startsWith("-")?-1n:1n)*BigInt(frac);}
 else{n=BigInt(s);d=1n;}
 if(d===0n)throw err("INVALID_ANSWER");
 if(d<0n){n=-n;d=-d;}const g=gcd(n,d);return [n/g,d/g];
}
export function markAssessment(question,answer){
 if(!question||typeof question!=="object")throw err("INVALID_QUESTION");
 switch(question.type){
 case "choice":
  if(!Array.isArray(question.options)||!question.options.includes(question.answer)||!question.options.includes(answer))throw err("INVALID_ANSWER");
  return {status:"marked",correct:answer===question.answer,method:"choice"};
 case "numeric":{
  // Only this exact generated numerator question permits a full fraction response.
  const missing=typeof question.prompt==="string"&&question.prompt.match(/^Complete (\d{1,3})\/(\d{1,3}) = \?\/(\d{1,3})\. Enter the missing numerator\.$/);
  let format;
  if(missing&&typeof answer==="string"&&answer.includes("/")){
   const fraction=answer.trim().match(/^(\d{1,4})\s*\/\s*(\d{1,4})$/);
   if(!fraction||Number(fraction[2])!==Number(missing[3]))throw err("ANSWER_FORMAT");
   answer=fraction[1];format="equivalent-fraction";
  }
  const [n,d]=rational(answer),[a,b]=rational(String(question.answer));
  const [t,u]=rational(String(question.tolerance??0));if(t<0n||t>u)throw err("INVALID_QUESTION");
  const delta=n*b-a*d,abs=delta<0n?-delta:delta;
  return {status:"marked",correct:abs*u<=t*d*b,method:"exact-numeric",...(format?{format}:{})};
 }
 case "fraction":{
  const [n,d]=rational(answer),[a,b]=rational(question.answer);
  return {status:"marked",correct:n===a&&d===b,method:"rational-equivalence"};
 }
 case "multi-select":{
  if(!Array.isArray(question.options)||!Array.isArray(question.answer)||!question.answer.length||new Set(question.answer).size!==question.answer.length||!question.answer.every(a=>question.options.includes(a))||!Array.isArray(answer)||answer.length>question.options.length||new Set(answer).size!==answer.length||!answer.every(a=>question.options.includes(a)))throw err("INVALID_ANSWER");
  return {status:"marked",correct:answer.length===question.answer.length&&answer.every(a=>question.answer.includes(a)),method:"set-equality"};
 }
 case "ordered":{
  if(!Array.isArray(question.answer)||question.answer.length<2||question.answer.length>20||new Set(question.answer).size!==question.answer.length||!Array.isArray(answer)||answer.length!==question.answer.length||new Set(answer).size!==answer.length||!answer.every(a=>question.answer.includes(a)))throw err("INVALID_ANSWER");
  return {status:"marked",correct:answer.every((v,i)=>v===question.answer[i]),method:"sequence"};
 }
 case "rubric":
  if(!str(answer,2000)||!Array.isArray(question.criteria)||!question.criteria.length||question.criteria.length>20||!question.criteria.every(c=>str(c.id,80)&&str(c.description,400)&&Number.isSafeInteger(c.max)&&c.max>=1&&c.max<=20)||new Set(question.criteria.map(c=>c.id)).size!==question.criteria.length)throw err("INVALID_ANSWER");
  // Never retain raw free text in the general evidence record. Secure review service owns submission.
  return {status:"human-review",correct:null,method:"rubric",criteria:question.criteria.map(({id,description,max})=>({id,description,max}))};
 default:throw err("INVALID_QUESTION");
 }
}
const DAY=86400000, INTERVALS=[1,3,7,14,30];
export function updateRetention(previous,event){
 const p=previous||{version:1,independent:0,assisted:0,incorrect:0,streak:0,dueAt:null,spacingDueAt:null,lastAt:null,items:[],lastEventId:null};
 if(!event||!str(event.id,80)||!str(event.itemId,161)||!Number.isSafeInteger(event.at)||event.at<0||typeof event.correct!=="boolean"||typeof event.independent!=="boolean")throw err("INVALID_EVIDENCE");
 if(p.lastAt!==null&&event.at<p.lastAt)throw err("OUT_OF_ORDER_EVIDENCE");
 // Full durable idempotency belongs to the command/receipt store; bounded item history is not that store.
 if(p.lastEventId===event.id)return p;
 const next=JSON.parse(JSON.stringify(p));next.lastAt=event.at;next.lastEventId=event.id;
 if(!Object.hasOwn(next,"spacingDueAt"))next.spacingDueAt=next.streak>0?next.dueAt:null;
 const old=next.items.find(x=>x.id===event.itemId);
 if(!event.correct){next.incorrect++;next.streak=0;next.spacingDueAt=null;next.dueAt=event.at+DAY;}
 else if(!event.independent){next.assisted++;next.dueAt=Math.min(next.dueAt??Infinity,event.at+DAY);}
 else if(!old||event.at-old.at>=DAY){
  next.independent++;
  // Distinct items can add independent evidence in one session. Only an
  // initial success or a retrieval at/after its due date advances spacing.
  if(next.spacingDueAt===null||event.at>=next.spacingDueAt){
   next.streak=Math.min(INTERVALS.length,next.streak+1);
   next.spacingDueAt=event.at+INTERVALS[next.streak-1]*DAY;
   next.dueAt=next.spacingDueAt;
  }
 }else{next.assisted++;next.dueAt=Math.min(next.dueAt??Infinity,event.at+DAY);}
 next.items=[...next.items.filter(x=>x.id!==event.itemId),{id:event.itemId,at:event.at}].slice(-100);
 return next;
}
export function planRevision(objectives,evidence,now,max=5){
 if(!Array.isArray(objectives)||!Number.isSafeInteger(now)||!Number.isInteger(max)||max<1||max>50)throw err("INVALID_REVISION_PLAN");
 const available=new Set(objectives.map(o=>o.id));
 return objectives.filter(o=>o.approved===true&&o.humanLed!==true&&str(o.id,80)&&Array.isArray(o.prerequisites)&&o.prerequisites.every(x=>available.has(x)&&(evidence[x]?.retention?.independent||0)>=1))
 .map(o=>({objectiveId:o.id,dueAt:evidence[o.id]?.retention?.dueAt??now,reason:evidence[o.id]?.retention?.dueAt==null?"initial-check":"spaced-retrieval"}))
 .filter(o=>o.dueAt<=now).sort((a,b)=>a.dueAt-b.dueAt||a.objectiveId.localeCompare(b.objectiveId)).slice(0,max);
}
