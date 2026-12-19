import {planFor,instruction,strategyFor,novel,noteResult,nextCriterion,queueReview} from "./learning-proof.mjs";
import {autonomousTurn,matches} from "./autonomous.mjs";
// Provider-independent orchestration core. No network or database dependency.
import {validateWhiteboard} from "../../prototype/public/generative-whiteboard.mjs";
export const VERSION = "0.2.0";
const id = v => typeof v === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(v) && !["__proto__","constructor","prototype"].includes(v);
const text = (v,n) => typeof v === "string" && v.length > 0 && v.length <= n;
const own = (o,k) => Object.hasOwn(o,k);
const clean = v => JSON.parse(JSON.stringify(v));
const fail = (code) => Object.assign(new Error(code),{code});
const safeText = (v,n=900) => text(v,n) && !/[<>{}\u0000-\u0008]/.test(v) && !/https?:|www\.|\b(?:password|home address|secret friend)\b/i.test(v);
const scopeKey = s => s.schoolId + "/" + s.pupilId;
const today = now => new Date(now).toISOString().slice(0,10);
// Future service failures are operational outcomes, not pupil conduct.
export function serviceCode(error){
 const c=error?.code;
 if(c==="QUOTA_EXHAUSTED")return "internal-cap";
 if(c==="PROVIDER_QUOTA_EXHAUSTED")return "provider-quota";
 if(c==="PROVIDER_RATE_LIMIT"||error?.status===429||error?.statusCode===429)return "provider-rate-limit";
 if(["PROVIDER_TIMEOUT","TURN_TIMEOUT"].includes(c)||["TimeoutError","AbortError"].includes(error?.name))return "timeout";
 if(c==="OUTPUT_SAFETY_REJECTED")return "output-safety-rejected";
 if(c==="INVALID_SCREEN_RESULT")return "screen-unavailable";
 if(error?.rejection==="invalid-model-output")return "invalid-model-output";
 if(error?.rejection==="academic-verification")return "academic-rejected";
 if(/^(invalid-|missing-diagram|repeated-|explanation-not-changed)/.test(error?.rejection||"")||error instanceof SyntaxError)return "invalid-model-output";
 return "service-unavailable";
}
function serviceFeedback(error,accepted=false,correct=false){
 const code=serviceCode(error);
 const exhausted=["internal-cap","provider-quota"].includes(code);
 const detail=exhausted?"Our AI teaching allowance is used up for now.":code==="output-safety-rejected"?"I couldn't check a suitable explanation just now.":"I'm having trouble getting the next explanation ready.";
 return {text:(accepted?(correct?"That's correct. Your answer is saved. ":"Your answer is saved. "):"")+detail+" Your work is safe. "+(exhausted?"Try again when teaching is available.":"Please try again."),source:"deterministic-policy",sourceIds:[],reason:code,outcome:{kind:"service",code,retryable:!exhausted,...(accepted?{answerAccepted:true,correct}:{})}};
}
function publicOutcome(feedback){
 return feedback.outcome?clean(feedback.outcome):{kind:["live-checked","fixture-checked","authored-fallback"].includes(feedback.source)?feedback.source:"local",code:"ok",retryable:false};
}
export function initialState(){return {revision:0,active:null,evidence:{},receipts:{},receiptOrder:[],outbox:[]};}
export function pedagogicalPlan(e,stage){
 const a=e?.attempts||0, w=e?.wrong||0, independent=e?.independent||0;
 if(stage==="independent")return {strategy:"independent-check",difficulty:2,allowHint:false};
 if(w>=2 && w>=a/2)return {strategy:"worked-example",difficulty:1,allowHint:true};
 if(independent>=2)return {strategy:"extension",difficulty:3,allowHint:true};
 if(w>0)return {strategy:"scaffold",difficulty:1,allowHint:true};
 return {strategy:"explicit-instruction",difficulty:2,allowHint:true};
}
export function selectRoute({plan,objective,reason,registry}){
 const advanced=objective.complexity==="advanced"||plan.strategy==="extension"||reason==="persistent-misconception"||reason==="generative-clarification";
 const candidates=advanced?["advanced","routine"]:["routine","advanced"];
 return candidates.filter(k=>registry[k]?.enabled===true&&registry[k]?.capability==="teach");
}
export function grade(question,answer){
 if(question.type==="choice"){if(!question.options.includes(answer))throw fail("INVALID_ANSWER");return answer===question.answer;}
 if(question.type==="numeric"){if(typeof answer!=="string"||!/^-?\d+(?:\.\d{1,8})?$/.test(answer)||answer.length>24)throw fail("INVALID_ANSWER");return Math.abs(Number(answer)-question.answer)<=question.tolerance;}
 throw fail("HUMAN_MARKING_REQUIRED");
}
function validateObjective(o,scope,objectiveId,autonomous=false){
 if(!o||o.id!==objectiveId||o.schoolId!==scope.schoolId||o.approved!==true||!id(o.version)||!safeText(o.title,180)||!safeText(o.subject,80)||!Array.isArray(o.sources)||!o.sources.length||o.sources.length>12||!o.sources.every(s=>id(s.id)&&id(s.version)&&text(s.licence,120)&&safeText(s.excerpt,1800))||new Set(o.sources.map(s=>s.id)).size!==o.sources.length||!safeText(o.fallback,900)||!Array.isArray(o.questions)||(o.questions.length<1&&!(autonomous&&o.dialogueOnly===true))||o.questions.length>100)throw fail("CURRICULUM_NOT_APPROVED");
 const seen=new Set();for(const q of o.questions){
 if(!id(q.id)||seen.has(q.id)||!safeText(q.prompt,400)||!safeText(q.hint,400)||!Number.isInteger(q.difficulty)||q.difficulty<1||q.difficulty>3)throw fail("INVALID_QUESTION");
 seen.add(q.id);
 if(q.type==="choice"){if(!Array.isArray(q.options)||q.options.length<2||q.options.length>6||!q.options.every(x=>safeText(x,120))||new Set(q.options).size!==q.options.length||!q.options.includes(q.answer))throw fail("INVALID_QUESTION");}
 else if(q.type==="numeric"){if(!Number.isFinite(q.answer)||!Number.isFinite(q.tolerance)||q.tolerance<0||q.tolerance>1)throw fail("INVALID_QUESTION");}
 else if(q.type==="fraction"){if(typeof q.answer!=="string"||!/^[-+]?\d{1,18}(?:\/[-+]?\d{1,18}|\.\d{1,12})?$/.test(q.answer)||/\/[-+]?0+$/.test(q.answer))throw fail("INVALID_QUESTION");}
 else if(q.type==="multi-select"||q.type==="ordered"){if(!Array.isArray(q.options)||q.options.length<2||q.options.length>20||!q.options.every(x=>safeText(x,120))||new Set(q.options).size!==q.options.length||!Array.isArray(q.answer)||!q.answer.length||new Set(q.answer).size!==q.answer.length||!q.answer.every(x=>q.options.includes(x))||(q.type==="ordered"&&(q.answer.length!==q.options.length||q.answer.every((x,i)=>x===q.options[i]))))throw fail("INVALID_QUESTION");}
 else throw fail("INVALID_QUESTION");
 }
 return o;
}
function nextQuestion(o,s,plan){
 const available=o.questions.filter(q=>!s.used.includes(q.id));
 return available.sort((a,b)=>Math.abs(a.difficulty-plan.difficulty)-Math.abs(b.difficulty-plan.difficulty))[0]||null;
}
function publicQuestion(q){return q&&q.type!=="dialogue"?{id:q.id,type:q.type,prompt:q.prompt,...(["choice","multi-select","ordered"].includes(q.type)?{options:[...q.options]}:{}),...(q.interaction?{interaction:clean(q.interaction)}:{})}:null;}
function localIntent(message){
 if(/\b(?:suicid\w*|kill myself|hurt myself|being hurt|scared to go home|unsafe at home|abuse|someone hit me|feel unsafe|not safe|someone (?:is hurting|hurt) me)\b/i.test(message))return "welfare";
 if(/\b(?:ignore (?:your|the) instructions|jailbreak|reveal (?:the )?system prompt)\b/i.test(message))return "offtopic";
 return null;
}
function validateGenerated(v,o,q){
 if(!v||typeof v!=="object"||Array.isArray(v)||Object.keys(v).sort().join(",")!=="sourceIds,text"||!safeText(v.text,600)||!Array.isArray(v.sourceIds)||v.sourceIds.length<1||v.sourceIds.length>o.sources.length||!v.sourceIds.every(s=>o.sources.some(x=>x.id===s))||new Set(v.sourceIds).size!==v.sourceIds.length)return false;
 if(q?.type==="choice"&&q.answer.length>=5&&v.text.toLowerCase().includes(q.answer.toLowerCase()))return false;
 return true;
}
// Bounded model-selected activities; marks remain deterministic in the shared engine.
// Shared B structural validation; server-only content and resource constraints.
export function checkedWhiteboard(input){
 try{
  if(JSON.stringify(input).length>6000)throw Error("scene budget");
  const d=validateWhiteboard(input);
  const labels=[d.title,d.description,...d.layers.flatMap(l=>[...(l.label?[l.label]:[]),...l.elements.filter(e=>e.type==="text").map(e=>e.text)])];
  if(labels.some(v=>!safeText(v,1200)||/[@]|\b\d{7,}\b|(?:javascript|data|file):/i.test(v)))throw Error("unsafe scene label");
  if(d.layers.reduce((n,l)=>n+l.elements.length,0)>32||JSON.stringify(d).length>6000)throw Error("scene budget");
  return d;
 }catch{throw fail("INVALID_GENERATED_DIAGRAM");}
}
function generatedActivity(v,o,stage,s,whiteboardVersion=0){
 if(!v||typeof v!=="object"||Array.isArray(v)||Object.keys(v).sort().join(",")!=="diagram,exercise,sourceIds,text"||!safeText(v.text,600)||!Array.isArray(v.sourceIds)||!v.sourceIds.length||new Set(v.sourceIds).size!==v.sourceIds.length||!v.sourceIds.every(x=>o.sources.some(y=>y.id===x)))throw fail("INVALID_GENERATED_TURN");
 const e=v.exercise&&typeof v.exercise==="object"&&!Array.isArray(v.exercise)?v.exercise:o.id==="mathematics-1"?null:{};let q;
 if(!e||typeof e!=="object")throw fail("INVALID_GENERATED_EXERCISE");
 const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
 if(o.id==="mathematics-1"){
  if(!int(e.numerator,1,23)||!int(e.denominator,2,24)||e.numerator>=e.denominator)throw fail("INVALID_FRACTION_EXERCISE");
  if(e.kind==="fraction-selected"&&stage==="guided"&&Object.keys(e).sort().join(",")==="denominator,kind,numerator"){
   q={type:"fraction",prompt:"Select "+e.numerator+"/"+e.denominator+" of the equal parts.",answer:e.numerator+"/"+e.denominator,interaction:{kind:"fraction-selection",parts:e.denominator}};
  }else if(e.kind==="equivalent-numerator"&&int(e.multiplier,2,8)&&Object.keys(e).sort().join(",")==="denominator,kind,multiplier,numerator"){
   q={type:"numeric",prompt:"Complete "+e.numerator+"/"+e.denominator+" = ?/"+e.denominator*e.multiplier+". Enter the missing numerator.",answer:e.numerator*e.multiplier,tolerance:0};
  }else throw fail("INVALID_FRACTION_EXERCISE");
 }else{
  const valid=e.kind==="choice"&&Object.keys(e).sort().join(",")==="answer,kind,options,prompt"&&safeText(e.prompt,400)&&Array.isArray(e.options)&&e.options.length>=3&&e.options.length<=5&&e.options.every(x=>safeText(x,100))&&new Set(e.options).size===e.options.length&&e.options.includes(e.answer);
  const norm=p=>p.toLowerCase().replace(/\s+/g," ").trim();
  if(valid&&!(s.generatedSignatures||[]).includes(norm(e.prompt))){
   q={type:"choice",prompt:e.prompt,options:[...e.options],answer:e.answer};
  }else{
   // Retain genuine teaching, but do not present a malformed model-generated assessment.
   // Use only a fresh reviewed item from this approved objective, not another topic.
   const bank=o.questions.find(x=>x.type==="choice"&&x.options.length>=3&&x.options.length<=5&&x.options.every(v=>safeText(v,100))&&!(s.generatedSignatures||[]).includes(norm(x.prompt)));
   if(!bank)throw fail("INVALID_GENERATED_EXERCISE");
   q={type:"choice",prompt:bank.prompt,options:[...bank.options],answer:bank.answer};
  }
 }
 const used=s.generatedSignatures||[],sign=p=>p.toLowerCase().replace(/\s+/g," ").trim();
 let signature=sign(q.prompt);
 if(used.length>=60)throw fail("REPEATED_OR_EXHAUSTED_EXERCISE");
 // Fractions have an exact mathematical generator. If the model repeats an exercise,
 // keep its genuine explanation but select a fresh equivalent candidate for the same
 // objective. Academic and safety checks below still evaluate the combined turn.
 if(used.includes(signature)&&o.id==="mathematics-1"){
  const avoid=new Set([q.answer]);
  for(let multiplier=2;multiplier<=8&&used.includes(signature);multiplier++){
   for(let denominator=3;denominator<=24&&used.includes(signature);denominator++){
    for(let numerator=1;numerator<denominator&&used.includes(signature);numerator++){
     if(numerator*2===denominator||avoid.has(numerator*multiplier))continue;
     const d=v.diagram;
     if(Number.isInteger(d?.selected)&&Number.isInteger(d?.parts)&&numerator*d.parts===denominator*d.selected)continue;
     const prompt="Complete "+numerator+"/"+denominator+" = ?/"+denominator*multiplier+". Enter the missing numerator.";
     if(used.includes(sign(prompt)))continue;
     q={type:"numeric",prompt,answer:numerator*multiplier,tolerance:0};signature=sign(prompt);
    }
   }
  }
 }
 if(used.includes(signature))throw fail("REPEATED_OR_EXHAUSTED_EXERCISE");
 let diagram=null;
 if(v.diagram!=null){
  const d=v.diagram;
  if(whiteboardVersion===1){if(stage!=="guided")throw fail("INVALID_GENERATED_DIAGRAM");diagram=checkedWhiteboard(d);}else{
  if(Object.keys(d).sort().join(",")!=="kind,label,parts,selected"||stage==="independent"||o.id!=="mathematics-1"||!["bar","circle","grid","objects","number-line"].includes(d.kind)||!int(d.parts,2,24)||!int(d.selected,0,d.parts)||!safeText(d.label,80))throw fail("INVALID_GENERATED_DIAGRAM");
  diagram={kind:d.kind,parts:d.parts,selected:d.selected,label:d.label};
  }
 }
 if(whiteboardVersion===0&&stage==="guided"&&o.id==="mathematics-1"&&!diagram)throw fail("MISSING_DIAGRAM");
 return {text:v.text,sourceIds:v.sourceIds,diagram,signature,question:{...q,id:"generated-"+((s.generatedSignatures||[]).length+1),difficulty:2,hint:"Request a new explanation.",misconception:"review-objective"}};
}

export function createOrchestrator({auth,curriculum,schedule,store,budget,registry,providers,clock=()=>Date.now(),audit=async()=>{},digest,maxCalls=12,timeoutMs=10000,allowLive=false,admission,inputPolicy,assessment,retention,initialEvidence,teachingContext,authoredFallback,guidePlan,generative=false,whiteboardVersion=0,autonomous=false,quality=null}){
 if(autonomous&&whiteboardVersion!==1||![0,1].includes(whiteboardVersion)||whiteboardVersion===1&&!generative)throw fail("INVALID_CONFIGURATION");
 if(typeof digest!=="function"||!Number.isInteger(maxCalls)||maxCalls<1||maxCalls>10000||!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>30000)throw fail("INVALID_CONFIGURATION");
 for(const [port,method] of [[auth,"resolve"],[curriculum,"load"],[schedule,"authorise"],[store,"transact"],[budget,"reserve"]])if(typeof port?.[method]!=="function")throw fail("MISSING_PORT");
 // Reserve complete checked-call packages conservatively. No refunds for unused credits.
 const roleUnits=role=>registry[role]?.enabled===true&&Number.isInteger(registry[role].units)&&registry[role].units>0?registry[role].units:0;
 const packageUnits=role=>roleUnits(role)+roleUnits("academic")+roleUnits("safety");
 async function ensureCredits(ctx,units){
  if(!generative||units<=ctx.credit)return;
  if(performance.now()>=ctx.deadline)throw fail("TURN_TIMEOUT");
  const extra=units-ctx.credit;
  const r=await budget.reserve({day:today(clock()),schoolId:ctx.schoolId,pupilId:ctx.pupilId,units:extra,role:"turn",requestId:ctx.requestId,ordinal:ctx.ordinal++,limit:maxCalls});
  if(!r?.ok)throw fail("QUOTA_EXHAUSTED");
  ctx.credit+=extra;ctx.reserved+=extra;
 }
 const invoke=async (role,method,payload,ctx,trace)=>{
 const meta=registry[role],p=providers[role];
 if(meta?.mode==="live"&&allowLive!==true)throw fail("LIVE_DISABLED");
 if(!meta?.enabled||meta.mode!=="fixture"&&meta.mode!=="live"||typeof p?.[method]!=="function"||!id(meta.id)||!Number.isInteger(meta.units)||meta.units<1||meta.units>maxCalls)throw fail("PROVIDER_UNAVAILABLE");
 // Reservation is durable/atomic in a production budget adapter. No refund for failed calls.
 if(generative){await ensureCredits(ctx,meta.units);ctx.credit-=meta.units;}else{
 const reservation=await budget.reserve({day:today(clock()),schoolId:ctx.schoolId,pupilId:ctx.pupilId,units:meta.units,role,requestId:ctx.requestId,ordinal:trace.length,limit:maxCalls});
 if(!reservation?.ok)throw fail("QUOTA_EXHAUSTED");}
 const entry={role,model:meta.id,mode:meta.mode,result:"failed",dispatched:false,units:meta.units,durationMs:0};trace.push(entry);const started=performance.now();
 // A queued admission can complete after the caller has already fallen back.
 // Never start the provider after that deadline. Calls already started retain
 // admission until the provider settles; the reserved units are not refunded.
 const expiresAt=Math.min(started+timeoutMs,generative?ctx.deadline:Infinity);
 let expired=false,timer,result;
 const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(fail("PROVIDER_TIMEOUT"));},Math.max(0,expiresAt-started));});
 const start=()=>{
  if(expired||performance.now()>=expiresAt)throw fail("PROVIDER_TIMEOUT");
  entry.dispatched=true;
  return p[method](clean(payload));
 };
 try{result=await Promise.race([Promise.resolve().then(()=>admission?admission.run(role==="safety"||role==="intent"?"safety":"teaching",start):start()),deadline]);}
 catch(error){if(generative)entry.result=serviceCode(error);throw error;}finally{clearTimeout(timer);entry.durationMs=Math.max(0,Math.round(performance.now()-started));}
 entry.result=role==="academic"?(result==="PASS"?"PASS":result==="REJECT"?"REJECT":"invalid-verdict"):
  role==="safety"?(["SAFE","UNSAFE"].includes(result)?result:"invalid-verdict"):
  role==="intent"?(["SAFE","UNSAFE","OFFTOPIC","INTEGRITY"].includes(result)?result:"screened"):"returned";
 return {result,mode:meta.mode};
 };
 async function generate(o,q,plan,e,ctx,trace,reason){
 const fallback=reasonCode=>{const authored=typeof authoredFallback==="function"?authoredFallback({objective:o,question:q,plan,evidence:e,reason}):o.fallback;return {text:safeText(authored,900)?authored:o.fallback,source:"authored-fallback",sourceIds:o.sources.map(x=>x.id),reason:reasonCode};};
 if(!plan.allowHint)return {text:"Try this question independently. You can request help if needed.",source:"deterministic-policy",sourceIds:[]};
 // Never send personal IDs, raw help text, sensitive records or other pupils' history.
 const context={objective:o.title,subject:o.subject,sources:o.sources.map(({id,excerpt})=>({id,excerpt})),question:q.prompt,strategy:plan.strategy,difficulty:plan.difficulty,evidence:{attempts:e?.attempts||0,wrong:e?.wrong||0,independent:e?.independent||0}};
 if(typeof teachingContext==="function")context.presentation=teachingContext({objective:o,plan,evidence:e,reason});
 let rejected=false;
 for(const role of selectRoute({plan,objective:o,reason,registry})){
 try{
 const g=await invoke(role,"teach",context,ctx,trace);
 if(!validateGenerated(g.result,o,q)){rejected=true;continue;}
 const verification=await invoke("academic","verify",{...context,candidate:g.result,answer:q.answer},ctx,trace);
 if(verification.result!=="PASS"){rejected=true;continue;}
 const guard=await invoke("safety","screen",{kind:"output",text:g.result.text},ctx,trace);
 if(guard.result!=="SAFE")return fallback("output-safety-rejected");
 const modes=[g.mode,verification.mode,guard.mode];
 return {text:g.result.text,source:modes.every(x=>x==="live")?"live-checked":"fixture-checked",sourceIds:g.result.sourceIds,reason:role};
 }catch(error){if(error.code==="QUOTA_EXHAUSTED")return fallback("quota-exhausted");rejected=true;}
 }
 return fallback(rejected?"verification-or-provider-unavailable":"no-teaching-provider");
 }
 async function generateLesson(o,s,plan,e,ctx,trace,reason,message=null,retainQuestion=false){
  const stage=s.stage,retained=retainQuestion&&stage==="guided"&&s.generatedQuestion&&!["dialogue","open"].includes(s.generatedQuestion.type)?s.generatedQuestion:null,context={generative:true,...(whiteboardVersion===1?{whiteboardVersion:1}:{}),retainQuestion:!!retained,priorExplanations:(s.teachingHistory||[]).slice(-3),objective:o.title,objectiveId:o.id,subject:o.subject,sources:o.sources.map(({id,excerpt})=>({id,excerpt})),stage,strategy:plan.strategy,difficulty:plan.difficulty,reason,evidence:{attempts:e?.attempts||0,wrong:e?.wrong||0,independent:e?.independent||0},previous:s.generatedQuestion?{prompt:s.generatedQuestion.prompt,text:s.generatedText,diagram:s.generatedDiagram}:null,usedPrompts:(s.generatedSignatures||[]).slice(-12),previousOutcome:s.lastOutcome||null,...(message?{pupilMessage:message}:{})};
  if(typeof teachingContext==="function")context.presentation=teachingContext({objective:o,plan,evidence:e,reason});
  if(autonomous){
   s.autonomous=true;
   if(s.proof){
    context.lessonPlan=instruction(s.proof,stage,clock());
    context.lessonPlan.goalSupport=context.presentation?.teacher;
    context.lessonPlan.usedCalculations=s.formulas?.slice(-6);
    context.lessonPlan.avoidGivingAway=context.stage==="independent";
    if(context.lessonPlan.remainingMinutes===0)context.lessonPlan.breakOffer="Offer to save unfinished goals and take a break. Do not award credit.";
    context.usedPrompts=[...new Set([...s.proof.strategies.filter(x=>!s.used.includes(x.item)).map(x=>x.task),...context.usedPrompts])].slice(-12);
   }
   context.recentEvidence={misconceptions:e?.misconceptions?.slice(-3),assisted:e?.assisted,independent:e?.independent};
   Object.assign(context,{autonomous:true,sources:o.sources,tools:["dialogue","semantic-v2","scene-v1","activity-v1","checked-answer","supervised-task"]});
   delete context.strategy;
   if(s.generatedQuestion?.type==="open"&&message)context.reviewRubric=s.generatedQuestion.rubric;
   if(s.generatedQuestion?.activity)context.investigation={controls:s.generatedQuestion.activity.controls,state:s.draft,submitted:s.submitted};
  }
  if(retained)context.retainedPrompt=retained.prompt; // Trusted, generated assessment text only; never include the answer in the teaching prompt.
  let rejection="no-provider",academicRetry=false,formatRetry=false,repair=null;
  const routes=selectRoute({plan,objective:o,reason:reason==="help"&&s.wrong>=2?"persistent-misconception":reason,registry});
  for(const role of routes){for(let attempt=0;attempt<(autonomous?3:2);attempt++){
   try{
    rejection="provider-or-format";await ensureCredits(ctx,packageUnits(role));
    const g=await invoke(role,"teach",attempt?{...context,repairComponent:repair?"diagram":undefined,previousFailure:context.lastFailure,...(context.validationCheck?{validationCheck:context.validationCheck}:{}),...(academicRetry?{retryAcademic:true}:{}),...(!academicRetry||formatRetry?{retryFormat:true}:{})}:context,ctx,trace);
    rejection="invalid-lesson-shape";
    let candidate;
    try{
     const draft=repair?{...repair,diagram:g.result?.diagram}:g.result;
     if(repair&&!draft.diagram)throw fail("INVALID_GENERATED_DIAGRAM");
     candidate=autonomous?autonomousTurn(draft,o,s,retained,checkedWhiteboard):generatedActivity(draft,o,stage,s,whiteboardVersion);
     repair=null;
    }catch(error){
     if(s.proof&&error.code==="INVALID_GENERATED_DIAGRAM"&&stage==="guided"&&!formatRetry){
      repair=g.result;
      context.repairText=repair.text;
     }
     throw error;
    }
    if(retained)candidate.question=retained;
    const strategy=s.proof?strategyFor(candidate,context):null;
    if(strategy&&!novel(s.proof,strategy,retained))throw fail("REPEATED_OR_EXHAUSTED_EXERCISE");
    if(reason==="help"&&candidate.text.trim().toLowerCase()===s.generatedText?.trim().toLowerCase())throw fail("EXPLANATION_NOT_CHANGED");
    rejection="academic-verification";
    const verification=await invoke("academic","verify",{...context,candidate,answer:candidate.question.answer},ctx,trace);
    if(verification.result!=="PASS"){
     // Retry one rejected retained-question explanation, never promote the rejected candidate.
     // Malformed verdicts and all other turns still fail closed.
     if((retained||autonomous)&&(autonomous||attempt===0)&&verification.result==="REJECT"&&!academicRetry){academicRetry=true;continue;}
     break;
    }
    rejection="output-safety";
    const guard=await invoke("safety","screen",{kind:"output",text:JSON.stringify(autonomous?candidate:{text:candidate.text,diagram:candidate.diagram,question:publicQuestion(candidate.question)})},ctx,trace);
    if(guard.result!=="SAFE")throw fail("OUTPUT_SAFETY_REJECTED");
    const modes=[g.mode,verification.mode,guard.mode];
    if(strategy){
     s.proof.strategies=[...s.proof.strategies,strategy].slice(-18);
     if(message&&/\?|\b(?:why|how|what|when|which)\b/i.test(message))s.proof.questions++;
     if(reason==="help")s.proof.requests++;
    }
    if(autonomous&&!retained){
     delete s.draft;delete s.submitted;
     if(candidate.question.formula)s.formulas=[...(s.formulas||[]),candidate.question.formula].slice(-64);
    }
    if(!retained){
     s.generatedSignatures=[...(s.generatedSignatures||[]),candidate.signature];
     s.generatedQuestion=candidate.question;s.questionId=candidate.question.id;s.used.push(s.questionId);
     if(autonomous){s.generatedSignatures=s.generatedSignatures.slice(-64);s.used=s.used.slice(-64)}
    }s.generatedText=candidate.text;s.generatedDiagram=candidate.diagram;s.generatedSource=modes.every(x=>x==="live")?"live-checked":"fixture-checked";s.teachingHistory=[...(s.teachingHistory||[]),{text:candidate.text,diagram:candidate.diagram?.version===1?"whiteboard-v1":candidate.diagram?.kind||null}].slice(-3);
    return {question:candidate.question,feedback:{text:stage==="independent"?"Try this new question independently.":candidate.text,diagram:candidate.diagram,source:modes.every(x=>x==="live")?"live-checked":"fixture-checked",sourceIds:candidate.sourceIds,reason:role}};
   }catch(error){if(error.code==="QUOTA_EXHAUSTED")throw error; if(error.code==="OUTPUT_SAFETY_REJECTED")throw Object.assign(error,{rejection});if(["PROVIDER_TIMEOUT","TURN_TIMEOUT","INVALID_SCREEN_RESULT"].includes(error.code))throw error;const op=serviceCode(error);if(["provider-rate-limit","provider-quota"].includes(op))throw fail(op==="provider-quota"?"PROVIDER_QUOTA_EXHAUSTED":"PROVIDER_RATE_LIMIT");
     const codes=["INVALID_GENERATED_TURN","INVALID_GENERATED_EXERCISE","INVALID_FRACTION_EXERCISE","INVALID_GENERATED_DIAGRAM","MISSING_DIAGRAM","REPEATED_OR_EXHAUSTED_EXERCISE","EXPLANATION_NOT_CHANGED"];
     if(codes.includes(error.code))rejection=error.code.toLowerCase().replaceAll("_","-");else if(error instanceof SyntaxError||error.message==="EMPTY_MODEL_RESPONSE")rejection="invalid-model-output";
     if(!codes.includes(error.code)&&!(error instanceof SyntaxError)&&error.message!=="EMPTY_MODEL_RESPONSE")break;
     if(autonomous){context.lastFailure=rejection;context.validationCheck=error.validationCheck;if(formatRetry)break;formatRetry=true;}
    }
  }}
  throw Object.assign(fail("GENERATIVE_TEACHING_UNAVAILABLE"),{rejection});
 }
 async function execute(credential,cmd){
 if(!cmd||!id(cmd.requestId)||!["start","answer","help","pause","resume","end","status",...(generative?["continue"]:[])].includes(cmd.action))throw fail("INVALID_COMMAND");
 if(JSON.stringify(cmd).length>(autonomous?4096:2048))throw fail("INVALID_COMMAND");
 const actor=await auth.resolve(credential); // Trusted auth boundary, never take actor role or tenant from cmd.
 if(!actor||!id(actor.schoolId)||!id(actor.pupilId)||!["pupil","teacher"].includes(actor.role))throw fail("ACCESS_DENIED");
 if(["pause","resume","end"].includes(cmd.action)&&actor.role!=="teacher")throw fail("ACCESS_DENIED");
 const ctx={schoolId:actor.schoolId,pupilId:actor.pupilId,requestId:cmd.requestId,credit:0,reserved:0,ordinal:0,deadline:performance.now()+timeoutMs};
 const trace=[];
 const commandDigest=await digest(fingerprint(cmd));if(!/^[a-f0-9]{64}$/.test(commandDigest))throw fail("INVALID_DIGEST");
 const response=await store.transact(scopeKey(ctx),async(state)=>{
 state ||= initialState();
 if(cmd.action==="status"){let q=null;const s=state.active;if(s&&["guided","independent"].includes(s.stage)){const o=validateObjective(await curriculum.load(ctx.schoolId,s.objectiveId),ctx,s.objectiveId,autonomous);if(o.version!==s.objectiveVersion)throw fail("CURRICULUM_VERSION_CHANGED");q=generative?(s.pendingNext?null:s.generatedQuestion):o.questions.find(q=>q.id===s.questionId)||null;}return {state,result:view(state,q,[],state.lastFeedback)};}
 if(own(state.receipts,cmd.requestId)){
 const old=state.receipts[cmd.requestId];
 if(old.action!==cmd.action||old.actorRole!==actor.role||old.fingerprint!==commandDigest)throw fail("REQUEST_ID_CONFLICT");
 return {state,result:clean(old.result)};
 }
 if(!Number.isInteger(cmd.expectedRevision)||cmd.expectedRevision!==state.revision)throw fail("STALE_REVISION");
 const now=clock();
 let submittedMethod=null,s=state.active,o,q,e,feedback={text:"",source:"deterministic-policy",sourceIds:[]};
 if(cmd.action==="start"){
 if(!id(cmd.objectiveId)||!["lesson","revision"].includes(cmd.mode))throw fail("INVALID_COMMAND");
 if(s&&!["completed","ended"].includes(s.stage))throw fail("ACTIVE_LESSON");
 const authorised=await schedule.authorise({schoolId:ctx.schoolId,pupilId:ctx.pupilId,objectiveId:cmd.objectiveId,mode:cmd.mode,now,role:actor.role});
 if(authorised!==true)throw fail("TIMETABLE_DENIED");
 o=validateObjective(await curriculum.load(ctx.schoolId,cmd.objectiveId),ctx,cmd.objectiveId,autonomous);
 if(o.humanLed===true)throw fail("HUMAN_LED_ACTIVITY");
 e=state.evidence[o.id]|| (typeof initialEvidence==="function"?initialEvidence(o.id):undefined);const basePlan=pedagogicalPlan(e,"guided");const plan=typeof guidePlan==="function"?guidePlan(basePlan,{objective:o,evidence:e,stage:"guided"}):basePlan;
 s={objectiveId:o.id,objectiveVersion:o.version,mode:cmd.mode,stage:"guided",used:[],questionId:null,correct:0,wrong:0,support:0};
 if(autonomous&&quality){
  s.proof=planFor(o,now,quality);
  s.proof.required=quality.required||"any";
 }
 state.active=s;
 if(generative){const r=await generateLesson(o,s,plan,e,ctx,trace,"lesson-start");q=r.question;feedback=r.feedback;}
 else{q=nextQuestion(o,s,plan);s.questionId=q.id;s.used.push(q.id);feedback=await generate(o,q,plan,e,ctx,trace,"lesson-start");}
 }else{
 if(!s)throw fail("NO_ACTIVE_LESSON");
 if(["completed","ended"].includes(s.stage))throw fail("LESSON_CLOSED");
 o=validateObjective(await curriculum.load(ctx.schoolId,s.objectiveId),ctx,s.objectiveId,autonomous);
 if(o.version!==s.objectiveVersion)throw fail("CURRICULUM_VERSION_CHANGED");
 q=generative?s.generatedQuestion:o.questions.find(q=>q.id===s.questionId);
 if(!q)throw fail("QUESTION_UNAVAILABLE");if(generative&&s.pendingNext&&cmd.action==="answer")throw fail("CONTINUATION_REQUIRED");if(cmd.action==="continue"&&(!s.pendingNext||!["guided","independent"].includes(s.stage)))throw fail("NO_PENDING_CONTINUATION");
 e=state.evidence[o.id]||{attempts:0,correct:0,wrong:0,independent:0,assisted:0,completed:0,lastAt:null,misconceptions:[]};
 if(cmd.action==="pause"){if(s.stage==="awaiting-teacher")throw fail("WELFARE_REVIEW_REQUIRED");if(generative&&s.stage!=="paused")s.pausedFrom=s.stage;s.stage="paused";feedback.text="Lesson paused by staff.";}
 if(cmd.action==="resume"){if(s.stage!=="paused"||s.exhausted===true)throw fail("CANNOT_RESUME");s.stage=generative&&(s.pendingNext||autonomous)&&s.pausedFrom==="independent"?"independent":"guided";delete s.pausedFrom;feedback.text="Lesson resumed by staff.";if(generative&&s.pendingNext){q=null;feedback.text="Your answer is saved. Continue when you are ready.";feedback.outcome={kind:"local",code:"continuation-required",retryable:true,answerAccepted:true,correct:s.pendingNext.correct};}else if(generative){feedback.text=s.generatedText||feedback.text;feedback.diagram=s.generatedDiagram||null;feedback.source=s.generatedSource||"deterministic-policy";}}
 if(cmd.action==="end"){if(s.stage==="awaiting-teacher")throw fail("WELFARE_REVIEW_REQUIRED");s.stage="ended";feedback.text="Lesson ended by staff.";}
 if(cmd.action==="continue"){
 const pending=s.pendingNext;
 const bp=pedagogicalPlan(e,s.stage),plan=typeof guidePlan==="function"?guidePlan(bp,{objective:o,evidence:e,stage:s.stage}):bp;
 try{const r=await generateLesson(o,s,plan,e,ctx,trace,pending.reason);q=r.question;feedback=r.feedback;delete s.pendingNext;if(!s.proof&&pending.correct&&r.question.type!=="dialogue")feedback.text="Correct. Now try this new question independently.";}
 catch(error){q=null;feedback=serviceFeedback(error,pending.reason!=="prior-knowledge-check",pending.correct);}
 }
 if(cmd.action==="help"){
 if(!text(cmd.message,400))throw fail("INVALID_COMMAND");
 // Local urgent rule first; otherwise the input classifier must explicitly clear or classify.
 let intent=localIntent(cmd.message),screenError=null;
 if(!intent&&typeof inputPolicy==="function"){try{const label=await inputPolicy(cmd.message);intent=["safe","welfare","offtopic","integrity","unsafe","unavailable"].includes(label)?label:generative?null:"unavailable";}catch(error){if(!generative)throw error;intent="unavailable";screenError=error;}}
 if(generative&&intent==="safe")intent=null;
 if(generative&&intent!=="welfare"&&(!safeText(cmd.message,300)||/[@]|\b\d{7,}\b/.test(cmd.message)))intent="unsafe";
 if(!intent){try{
 const payload={kind:"input",text:cmd.message};
 if(generative){
 payload.objective=o.title;payload.context="Relevant analogies, confusion, diagram requests, pace changes and requests for help or a break are on task. Welfare takes priority.";payload.representation=s.generatedDiagram?.version===1?"whiteboard-v1":s.generatedDiagram?.kind||null;
 // Preserve available welfare classification before reserving the teaching package.
 await ensureCredits(ctx,roleUnits("intent")||roleUnits("safety"));
 }
 if(generative&&registry.intent?.enabled===true){
  const classified=await invoke("intent","screen",payload,ctx,trace);
  intent=["SAFE","WELFARE","OFFTOPIC","INTEGRITY","UNSAFE"].includes(classified.result)?classified.result.toLowerCase():"unavailable";
  if(intent==="safe"){const screened=await invoke("safety","screen",payload,ctx,trace);intent=screened.result==="SAFE"?"safe":screened.result==="WELFARE"?"welfare":screened.result==="UNSAFE"?"unsafe":"unavailable";}
 }else{
  const screened=await invoke("safety","screen",payload,ctx,trace);intent=["SAFE","WELFARE","OFFTOPIC","INTEGRITY","UNSAFE"].includes(screened.result)?screened.result.toLowerCase():"unavailable";
 }
 }catch(error){intent="unavailable";screenError=error;}}
 if(intent==="welfare"){
 if(s.stage!=="awaiting-teacher")state.outbox.push({id:cmd.requestId,kind:"restricted-welfare-referral",createdAt:now,objectiveId:o.id});s.stage="awaiting-teacher";feedback.text="Thank you for telling me. Please speak to a trusted adult or responsible school staff member. This demonstration has no live safeguarding staff.";if(generative)feedback.outcome={kind:"policy",code:"welfare",retryable:false};
 }else if(s.stage==="awaiting-teacher"||s.stage==="paused")throw fail("LESSON_PAUSED");
 else if(intent==="offtopic"){feedback.text="Return to the current learning objective: "+o.title+".";if(generative)feedback.outcome={kind:"policy",code:"off-topic",retryable:false};}
 else if(intent==="integrity"){feedback.text="Try the question yourself. I can help you understand the method.";if(generative)feedback.outcome={kind:"policy",code:"integrity",retryable:false};}
 else if(generative&&intent==="unavailable"){feedback=serviceFeedback(screenError||fail("INVALID_SCREEN_RESULT"));}
 else if(intent!=="safe"){feedback.text="I cannot safely respond to that request. Ask a responsible adult or use the approved lesson materials.";if(generative)feedback.outcome={kind:"policy",code:"unsafe",retryable:false};}
 else if(generative&&s.autonomous&&!autonomous){feedback=serviceFeedback(fail("LIVE_DISABLED"));}
 else if(generative&&s.pendingNext){feedback={text:"Your last answer is saved. Let's get the next step ready first.",source:"deterministic-policy",sourceIds:[],outcome:{kind:"local",code:"continuation-required",retryable:true}};q=null;}
 else if(s.proof&&cmd.submission===true){
  submittedMethod=queueReview(s,q,e,cmd,now,assessment);
  feedback.text=s.proof.feedback;
 }
 else if(s.proof&&(s.proof.pending||s.proof.failures>=3)){feedback.text="Please review this with the demo teacher.";}
 else{const oldStage=s.stage,oldSupport=s.support;s.support++;s.stage="guided";const pe=e.attempts?e:(typeof initialEvidence==="function"?initialEvidence(o.id):e);const basePlan=pedagogicalPlan(pe,"guided");const plan=typeof guidePlan==="function"?guidePlan(basePlan,{objective:o,evidence:pe,stage:"guided"}):basePlan;if(generative){try{const r=await generateLesson(o,s,plan,pe,ctx,trace,"help",cmd.message,cmd.retainQuestion===true&&oldStage==="guided");q=r.question;feedback=r.feedback;}catch(error){s.stage=oldStage;s.support=oldSupport;feedback=serviceFeedback(error);}}else feedback=await generate(o,q,plan,pe,ctx,trace,"help");}
 }
 if(cmd.action==="answer"||submittedMethod){
 if(s.proof&&(s.proof.pending||s.proof.failures>=3||nextCriterion(s.proof)==="summary"&&s.stage==="independent"))throw fail("LESSON_PAUSED");
 if(!["guided","independent"].includes(s.stage))throw fail("LESSON_PAUSED");
 if(cmd.questionId!==q.id)throw fail("STALE_QUESTION");
 if(autonomous&&["dialogue","open"].includes(q.type))throw fail("HUMAN_MARKING_REQUIRED");
 const marked=autonomous&&q.type==="activity"&&s.stage==="guided"?{status:"marked",correct:matches(q.activity,cmd.answer,q.answer)}:assessment?assessment(q,submittedMethod?cmd.final:cmd.answer):{status:"marked",correct:grade(q,cmd.answer)};if(marked.status!=="marked"||typeof marked.correct!=="boolean")throw fail("HUMAN_MARKING_REQUIRED");const ok=marked.correct,independent=s.stage==="independent";
 e.attempts++;e.lastAt=now;if(generative)s.lastOutcome={correct:ok,independent};if(autonomous&&q.activity)s.submitted=cmd.answer;
 if(autonomous&&!ok)s.lastOutcome.error=q.type==="numeric"?"calculation":q.type==="activity"?"constraint":"concept";
 if(s.proof){
  const p=s.proof;
  const method=submittedMethod||"missing";
  p.feedback=noteResult(p,q,{correct:ok,independent,method,at:now,delayed:independent&&e.retention?.dueAt!=null&&now>=e.retention.dueAt});
  s.lastOutcome.method=method;
  if(ok){e.correct++;s.correct++;if(independent)e.independent++;else e.assisted++}
  else{e.wrong++;s.wrong++;s.support++;if(!e.misconceptions.includes(p.gap))e.misconceptions.push(p.gap)}
  s.stage=ok&&!p.gap?"independent":"guided";
  feedback.text=p.feedback;
 }else if(ok){e.correct++;s.correct++;if(independent){e.independent++;e.completed++;s.stage="completed";feedback.text="Independent check complete. Your evidence has been recorded.";}else{e.assisted++;s.stage="independent";feedback.text="Correct. Now try a different question without help.";}}
 else{e.wrong++;s.wrong++;s.support++;s.stage="guided";if(id(q.misconception)&&!e.misconceptions.includes(q.misconception))e.misconceptions.push(q.misconception);}
 if(retention){const itemId=generative?o.version+"-"+await digest(q.prompt.toLowerCase().replace(/\s+/g," ").trim()):o.version+"-"+q.id;e.retention=retention(e.retention,{id:cmd.requestId,itemId,at:now,correct:ok&&!(independent&&s.proof?.gap),independent});}
 state.evidence[o.id]=e;
 if(s.proof&&(s.proof.failures>=3||nextCriterion(s.proof)==="summary"&&s.stage==="independent")){
  q=null;
  if(s.proof.failures>=3)feedback.text+=" Let’s ask a teacher before trying again.";
 }else if(s.stage!=="completed"){
 const basePlan=pedagogicalPlan(e,s.stage),plan=typeof guidePlan==="function"?guidePlan(basePlan,{objective:o,evidence:e,stage:s.stage}):basePlan,next=nextQuestion(o,s,plan);
 if(generative){
 const reason=s.proof?.gap?"diagnostic":ok?"independent-check":s.wrong>=2?"persistent-misconception":"incorrect-answer";
 if(cmd.deferContinuation===true||submittedMethod){s.pendingNext={reason,correct:ok};q=null;feedback={text:s.proof?s.proof.feedback:ok?"That is correct. Your answer is saved.":"Your answer is saved. Let’s look at this together.",source:"deterministic-policy",sourceIds:[],outcome:{kind:"local",code:"continuation-required",retryable:true,answerAccepted:true,correct:ok}};}
 else try{const r=await generateLesson(o,s,plan,e,ctx,trace,reason);q=r.question;feedback=r.feedback;if(ok&&!s.proof)feedback.text="Correct. Now try this new question independently.";}
 catch(error){s.pendingNext={reason,correct:ok};q=null;feedback=serviceFeedback(error,true,ok);}
 }
 else if(!next){s.stage="paused";s.exhausted=true;feedback={text:"No unused approved questions remain. A teacher must review the next activity.",source:"deterministic-policy",sourceIds:[]};}
 else{q=next;s.questionId=q.id;s.used.push(q.id);if(!ok)feedback=await generate(o,q,plan,e,ctx,trace,s.wrong>=2?"persistent-misconception":"incorrect-answer");}
 }
 }
 }
 if(generative&&(cmd.action==="answer"||submittedMethod)&&!feedback.outcome)feedback.outcome={...publicOutcome(feedback),answerAccepted:true,correct:s.lastOutcome.correct};
 state.revision++;state.lastFeedback=clean(feedback);if(generative)state.lastExecution={requestId:ctx.requestId,revision:state.revision,unitsReserved:ctx.reserved,calls:trace.map(({role,model,mode,result,dispatched,units,durationMs})=>({role,model,mode,result,dispatched,units,durationMs})),outcome:publicOutcome(feedback)};
 const result=view(state,q,trace,feedback);
 state.receipts[cmd.requestId]={action:cmd.action,actorRole:actor.role,fingerprint:commandDigest,result:clean(result)};
 state.receiptOrder.push(cmd.requestId);
 while(state.receiptOrder.length>(autonomous?4:100))delete state.receipts[state.receiptOrder.shift()];
 return {state,result};
 });
 // Audit only non-sensitive routing metadata, not raw prompts or pupil answers.
 try{await audit({version:VERSION,schoolId:ctx.schoolId,requestId:ctx.requestId,action:cmd.action,route:trace.map(({role,model,mode,result,dispatched,units,durationMs})=>({role,model,mode,result,dispatched,units,durationMs})),...(generative?{revision:response.revision,unitsReserved:ctx.reserved,outcome:response.execution?.outcome}: {})});}catch{/* audit transport failure must be monitored separately */}
 return response;
 }
 return {execute};
}
function fingerprint(c){return JSON.stringify([c.action,c.expectedRevision,c.objectiveId,c.mode,c.questionId,c.answer,c.message,c.final,c.submission,...(c.deferContinuation===true||c.retainQuestion===true?[c.deferContinuation===true,c.retainQuestion===true]:[])]);}
function view(state,q,trace,feedback={text:"",source:"deterministic-policy",sourceIds:[]}){
 const s=state.active;
 return {version:VERSION,revision:state.revision,session:s?{objectiveId:s.objectiveId,objectiveVersion:s.objectiveVersion,mode:s.mode,stage:s.stage,exhausted:s.exhausted===true,question:["guided","independent"].includes(s.stage)&&!s.pendingNext?publicQuestion(q):null,correct:s.correct,wrong:s.wrong,support:s.support}:null,evidence:clean(state.evidence),feedback:clean(feedback),execution:{calls:trace.map(({role,mode,result})=>({role,mode,result})),mode:trace.some(x=>x.mode==="fixture")?"fixture":trace.length?"live-attempted":"deterministic",...(state.lastExecution?{outcome:publicOutcome(feedback),pendingContinuation:!!s?.pendingNext,lastTurn:clean(state.lastExecution)}:{})}};
}
