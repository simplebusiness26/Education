// V2 is part of the existing transaction. Only the server sets criteria and progress.
const methods = {
 Mathematics:"Choose a rule, show equivalent steps and check the result",
 English:"Choose a precise textual clue, explain the inference and test another reading",
 Science:"Use an observation, a fair comparison and a reasoned conclusion",
 History:"Identify the source, weigh its context and corroborate a claim",
 Geography:"Use scale or spatial evidence to explain a pattern and its limits"
};
export function planFor(o,now,prior={}){
 const method=methods[o.subject]||"Select relevant evidence and justify a decision";
 return {version:2,id:crypto.randomUUID(),started:now,objective:o.id,
  source:o.sources?.[0]?.id,versionOfSource:o.version,prerequisite:prior.prerequisite,
  criterionEvidence:o.sources?.[0]?.excerpt?.slice(0,460),
  criteria:{concept:"Explain "+o.title.toLowerCase()+" using a relevant example",method,
   transfer:"Apply "+o.title.toLowerCase()+" in a different situation",summary:"Describe why it works or demonstrate it another way"},
  achieved:{},checks:[],strategies:prior.strategies||[],previous:prior.previous||0,kind:prior.kind||"lesson",
  gap:null,failures:0,questions:0,requests:0,minutes:prior.minutes||50};
}
export function nextCriterion(p){
 return ["concept","transfer","method","summary"].find(k=>!p.achieved[k]);
}
export function instruction(p,stage,now){
 const focus=nextCriterion(p);
 return {version:2,focus,goal:p.criteria[focus],criteria:p.criteria,reference:p.criterionEvidence,prerequisite:p.prerequisite,requiredMethod:p.required,alreadyShown:Object.keys(p.achieved),
  gap:p.gap,decision:p.gap?"diagnose only the failed step":p.achieved.concept?"vary the context":p.previous?"retrieve then extend":"model, connect, check",
  priorOutcomes:p.checks.slice(-4).map(({component,correct,method,independent})=>({component,correct,method,independent})),previousAttempts:p.previous,recent:p.strategies.slice(-4),remainingMinutes:Math.max(0,p.minutes-Math.floor((now-p.started)/60000)),
  task:stage==="independent"?
   (focus==="concept"?"Check meaning independently.":"Require independent transfer in a genuinely unfamiliar setting. Ask for working."):
   p.gap?"Isolate only the gap with a diagnostic question. Change representation, context, quantities and method. Keep what was demonstrated.":
   "Greet once. Link to prior knowledge, model why a method works with an example, then invite a guided response. Adapt pace or offer a break."};
}
const tokens=x=>[...new Set((x.toLowerCase().match(/[\p{L}\d]+/gu)||[]).filter(w=>w.length>2&&!/^(the|and|how|which|what|this|that|for|are|from|show|explain|your|would|does)$/.test(w)))];
const quantities=x=>(x.match(/\d+(?:\.\d+)?/g)||[]).sort().join(",");
export function strategyFor(c,context){
 const q=c.question,visual=c.diagram?.panels?.map(x=>x.kind).join("+")||(c.diagram?"illustration":q.activity?"investigation":"text");
 const content=q.prompt||c.text;
 return {item:q.id,task:content.slice(0,160),numbers:quantities(content),visual,method:context.lessonPlan?.goalSupport?.method||context.strategy||"adaptive",
  context:context.presentation?.format,example:c.text.slice(0,160),stage:context.stage,trigger:context.reason};
}
export function novel(p,row,retained){
 const similar=(x,y)=>{
  const a=tokens(x),b=tokens(y);
  return a.length&&b.length&&a.filter(w=>b.includes(w)).length/Math.min(a.length,b.length)>=.8;
 };
 return !p.strategies.some(old=>{
  if(retained)return old.example===row.example;
  if(row.numbers&&old.numbers===row.numbers)return true;
  if(row.numbers&&row.numbers===quantities(old.example))return true;
  if(row.stage==="independent"&&old.stage==="independent"&&row.task.startsWith("Calculate ")&&old.task.startsWith("Calculate ")&&
   row.task.replace(/\d+/g,"#")===old.task.replace(/\d+/g,"#"))return true;
  if(!row.numbers&&similar(row.task,old.task))return true;
  if(row.stage==="independent"&&row.numbers&&old.numbers&&row.task.length>32&&
     similar(row.task.replace(/\d+/g,""),old.task.replace(/\d+/g,""))&&!/^(Solve |Complete )/.test(row.task))return true;
  if(p.gap||p.kind==="restart"&&!p.checks.length){
   if(old.stage==="guided"&&similar(old.example,row.example))return true;
   if(old===p.strategies.at(-1)&&row.visual!=="text"&&row.visual===old.visual)return true;
  }
  return false;
 });
}
export function generatedMath(e){
 const valid=x=>Number.isInteger(x)&&Math.abs(x)<=100;
 if(e.kind==="balance"&&Object.keys(e).sort().join()==="factor,kind,offset,total"&&
  [e.factor,e.offset,e.total].every(valid)&&e.factor>=2&&e.offset!==0&&e.total%e.factor===0){
  const {factor:a,offset:b,total:c}=e;
  return {type:"numeric",prompt:"Solve "+a+"(x "+(b<0?"− ":"+ ")+Math.abs(b)+") = "+c+". Enter x.",answer:c/a-b,balance:[a,b,c]};
 }
 if(e.kind==="scale"&&Object.keys(e).sort().join()==="bottom,factor,kind,top"&&
  [e.top,e.bottom,e.factor].every(valid)&&e.top>0&&e.bottom>e.top&&e.factor>=2&&e.bottom*e.factor<=999){
  const {top:n,bottom:d,factor:k}=e;
  return {type:"numeric",prompt:"Complete "+n+"/"+d+" = ?/"+(d*k)+". Enter the missing numerator.",answer:n*k,scale:[n,d,k]};
 }
 throw Object.assign(Error("INVALID_GENERATED_TURN"),{code:"INVALID_GENERATED_TURN"});
}
const expression=(op,x,y)=>op==="+"?x+y:op==="-"?x-y:op==="*"?x*y:y===0?NaN:x/y;
const equation=(x,op,y)=>String(x)+op+y+"="+expression(op,x,y);
export function working(q,raw,required="any"){
 const work=raw.toLowerCase().replaceAll("−","-").replaceAll("×","*").replaceAll("÷","/").replace(/\s+/g,"");
 if(!work)return "missing";
 // Recognise fully checked proofs only. Unsupported notation goes to a person.
 const alternatives=[];
 if(q.balance){
  const [a,b,c]=q.balance,k=c/a,op=b<0?"+":"-",n=Math.abs(b),signed=b<0?"-":"+";
  alternatives.push(["inverse",equation(c,"/",a)+";"+equation(k,op,n)],
   ["inverse","x"+signed+n+"="+k+";x="+q.answer],
   ["expand",a+"x"+signed+a*n+"="+c+";"+a+"x="+(c-a*b)+";x="+q.answer],
   ["expand",equation(c,op,a*n)+";"+equation(c-a*b,"/",a)]);
 }else if(q.scale){
  const [x,y,k]=q.scale;
  alternatives.push(["scale",equation(y,"*",k)+";"+equation(x,"*",k)],["scale",equation(y*k,"/",y)+";"+equation(x,"*",k)],
   ["ratio",equation(x,"*",y*k)+";"+equation(x*y*k,"/",y)]);
 }else if(q.formula){
  const list=[];
  function walk(v){
   if(typeof v==="number")return v;
   const [op,a,b]=v,x=walk(a),y=walk(b);
   list.push(equation(x,op,y));return expression(op,x,y);
  }
  const tree=JSON.parse(q.formula);walk(tree);
  alternatives.push(["calculate",list.join(";")]);
  const [op,a,b]=tree;
  if(typeof a==="number"&&typeof b==="number"){
   if(["+","*"].includes(op))alternatives.push(["calculate",equation(b,op,a)]);
   alternatives.push(["inverse",equation(q.answer,({"+":"-","-":"+","*":"/","/":"*"})[op],b)]);
  }
 }
 if(alternatives.some(([method,value])=>work===value&&(required==="any"||method===required)))return "valid";
 if(alternatives.some(([,value])=>work===value))return "different";
 // Distinguish a contradicted calculation from unfamiliar valid working.
 for(const step of work.split(";")){
  const m=step.match(/^(-?\d{1,5})([+\-*\/])(-?\d{1,5})=(-?\d{1,8})$/);
  if(m&&expression(m[2],+m[1],+m[3])!==+m[4])return "incorrect";
 }
 return "review";
}
export function noteResult(p,q,{correct,independent,method,at,delayed=false,actor="engine"}){
 const component=nextCriterion(p);
 const row={item:q.id,component,correct,independent,method,at,delayed,actor};
 p.checks=[...p.checks,row].slice(-24);
 const strategy=p.strategies.findLast(x=>x.item===q.id);
 if(strategy)strategy.outcome={correct,method};
 if(!independent){
  p.gap=correct?null:p.gap||component;
  if(!correct)p.failures++;
  return correct?"You used the example successfully. Try a new situation on your own.":"Let’s find the tricky step with a different example.";
 }
 if(method==="valid")p.achieved.method=row;
 if(correct&&component==="concept"&&!["incorrect","different"].includes(method))p.achieved.concept=row;
 if(correct&&component==="transfer"&&method==="valid")p.achieved.transfer=row;
 if(!correct||component!=="concept"&&method!=="valid"||["incorrect","different"].includes(method)){
  p.failures++;
  p.gap=method==="valid"?"final calculation":correct?"method":component;
  if(method==="valid")return q.type==="numeric"?"Your method works. Check the last calculation and the value you entered.":"Your reasoning is useful. Check that the option you chose follows from it.";
  if(method==="incorrect")return actor==="engine"?"One of your calculations doesn’t balance. Check each side before going further.":"Your teacher wants to check the step that connects your evidence to your conclusion.";
  if(method==="different")return "That is another method. Show the method requested for this objective too.";
  return correct?"The result matches. I still need to see how you got there.":"Let’s check which rule fits and why.";
 }
 p.failures=0;p.gap=null;
 return component==="concept"?"You identified the idea. Now apply it in a new situation.":"You showed your method on a new problem. How would you explain it?";
}
export function publicPlan(p){
 return {id:p.id,prerequisite:p.prerequisite,kind:p.kind,criteria:p.criteria,shown:Object.keys(p.achieved),focus:nextCriterion(p),gap:p.gap,
  review:!!p.pending,summary:nextCriterion(p)==="summary",needsHelp:p.failures>=3,previous:p.previous,
  engagement:{questions:p.questions,responses:p.checks.length},feedback:p.feedback};
}
export function queueReview(s,q,e,cmd,now,mark){
 const p=s.proof, summary=nextCriterion(p)==="summary";
 if(!p||p.pending||p.failures>=3||s.stage!=="independent"||s.pendingNext||cmd.questionId!==q.id)throw Error("STALE_PROOF");
 const correct=summary?null:mark(q,cmd.final).correct;
 if(summary&&cmd.final!=="")throw Error("INVALID_SUMMARY");
 const method=summary?"review":working(q,cmd.message,p.required);
 if(method==="review"){
  p.pending={id:crypto.randomUUID(),at:now,kind:summary?"summary":"working",response:cmd.message,
   prompt:summary?p.criteria.summary:q.prompt,criterion:summary?p.criteria.summary:p.criteria.method,
   final:summary?null:cmd.final,correct};
  p.feedback="Your work is saved for teacher review. In this demo the adult can open the teacher portal.";
  return false;
 }
 return method;
}
export function decision(s,e,{id,verdict},actor,now){
 const p=s.proof,r=p?.pending;
 if(!r||r.id!==id||s.stage!=="independent"||!["shown","gap","expression"].includes(verdict))throw Error("INVALID_REVIEW");
 const row={at:now,actor,verdict,item:r.id,component:r.kind};
 p.reviews=[...(p.reviews||[]),row].slice(-16);
 delete p.pending;
 if(verdict==="expression"){
  p.feedback="Try a short example or numbered steps instead. Your earlier evidence is safe.";return;
 }
 if(r.kind==="summary"&&verdict==="shown"&&nextCriterion(p)==="summary"){
  p.achieved.summary=row;s.stage="completed";e.completed++;p.feedback="You explained your thinking and applied it independently. Thank you for showing your steps.";
  e.retention={...e.retention,processReviewedAt:now};
  return;
 }
 if(r.kind==="working"){
  const ok=r.correct;
  p.feedback=noteResult(p,s.generatedQuestion,{correct:ok,independent:true,method:verdict==="shown"?"valid":"incorrect",at:now,actor});
  e.attempts++;e.lastAt=now;
  if(ok){s.correct++;e.correct++;e.independent++}else{s.wrong++;e.wrong++}
  if(!p.gap&&nextCriterion(p)==="summary")return;
 }else{
  p.failures++;p.gap="explain why the rule works";
  p.feedback="Let’s check one part of the explanation. You keep credit for the rest.";
 }
 s.stage="guided";
 if(p.failures<3)s.pendingNext={reason:"diagnostic",correct:false};
}
