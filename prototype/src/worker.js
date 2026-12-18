import {support,about} from "./evidence.js";
import {loadSkillRegistry,skillView,changeSkillRegistry,editorEnabled,editorAuthorized} from "./teaching-skill-registry.js";
import {ReviewedSession} from "./interventions.js";
import {practice} from "./continuity.js";
import {DATA} from "./curriculum.js";
import {DemoOrchestration,LIMIT} from "./orchestration-adapter.js";
import {VERSION,serviceCode} from "../../orchestration/src/core.mjs";
import {createTutor,publicProfiles} from "./personalised-tutor.js";
import {TUTOR_VERSION,getProfile} from "./profiles.js";
const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const bad=(error,status=400)=>json({error},status);
const futureEnabled=env=>env.ENABLE_FUTURE_AI==="true"&&env.DEMO_FREE_PLAN_VERIFIED==="true"&&env.FUTURE_VERIFIED_DAY===new Date().toISOString().slice(0,10)&&typeof env.AI?.run==="function";
// Only the native intra-Worker RPC path can pass this bounded admission record.
const futureStatus=enabled=>json({enabled,practice:Object.values(practice).map(({id,title,subject})=>({id,title,subject}))});
function routedFutureEnv(grant,env,inference){
 const valid=typeof inference==="function"&&grant&&typeof grant.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(grant.day);
 return {...env,AI:valid?{run:inference}:null,ENABLE_FUTURE_AI:valid?"true":"false",DEMO_FREE_PLAN_VERIFIED:valid?"true":"false",
  FUTURE_VERIFIED_DAY:valid?grant.day:"",ENABLE_FUTURE_ADVANCED_AI:valid&&grant.advanced===true?"true":"false"};
}
const futureQuotaHold="future-workers-ai-exhausted-utc";
function workersAIErrorCode(error){
 const allowed=new Set([3036,3040]);
 const codes=[error?.internalCode,error?.code,error?.cause?.code,...(Array.isArray(error?.errors)?error.errors.slice(0,8).map(x=>x?.code):[])];
 for(const raw of codes)if(allowed.has(Number(raw)))return Number(raw);
 const m=String(error?.message??"").match(/^\s*(?:(?:InferenceUpstreamError|AiError|AIError):\s*)?(3036|3040)(?:\b|$)/i);
 return m?Number(m[1]):null;
}
const quotaError=code=>Object.assign(Error(code),{code});
export class PupilState {
 constructor(ctx,env){this.ctx=ctx;this.env=env;this.queue=Promise.resolve();this.demo=new DemoOrchestration(ctx.storage,env);}
 fetch(req){return this.enqueue(req,null,null);}
 future(req,inference,grant){return this.enqueue(req,inference,grant);}
 enqueue(req,inference,grant){const next=this.queue.then(()=>this.handle(req,inference,grant));this.queue=next.catch(()=>{});return next;}
 async handle(req,inference,grant){
  const u=new URL(req.url),path=u.pathname,method=req.method;
  if(path==="/api/tutor/profiles"&&method==="GET")return json(publicProfiles());
  if(path.startsWith("/api/future/")){
   // Only the exact provider daily-limit error activates the UTC hold.
   // Other 429s can be temporary; reads and deterministic assessment stay available.
   let hold;
   const run=typeof inference==="function"?async(model,args)=>{
    hold??=this.ctx.storage.get(futureQuotaHold);
    if(await hold===grant.day)throw quotaError("PROVIDER_QUOTA_EXHAUSTED");
    try{return await inference(model,args);}catch(error){
     const code=workersAIErrorCode(error);
     if(code===3036){
      hold=Promise.resolve(grant.day);
      await this.ctx.storage.put(futureQuotaHold,grant.day);
      throw quotaError("PROVIDER_QUOTA_EXHAUSTED");
     }
     if(code===3040)throw quotaError("PROVIDER_RATE_LIMIT");
     throw error;
    }
   }:null;
   const futureEnv=routedFutureEnv(grant,this.env,run);
   if(path==="/api/future/support"||path==="/api/future/about"){
    try{
     if(u.search||method!=="POST"||req.headers.get("Origin")!==u.origin||!/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")||""))return bad("Same origin required",403);
     const raw=await req.text();if(raw.length>2048)return bad("Request too large",413);
     const body=JSON.parse(raw),storage=this.ctx.storage,token=req.headers.get("X-Demo-Access");
     let session=req.headers.get("X-Demo-Session"),profile=getProfile(req.headers.get("X-Demo-Profile")),grant;
     if(token){
      if(session||!profile||!/^[-a-f0-9]{36}$/.test(token)||path!=="/api/future/support")return bad("Scope denied",403);
      const digest=await this.demo.digest(token);
      if(body.action==="redeem"){
       const invitation=await storage.get("invitation:"+digest);
       if(!invitation||invitation.expiry<=Date.now()||invitation.pupil!==profile.id||invitation.school!=="demo-school")return bad("Invitation unavailable",403);
       const pupil=await new ReviewedSession(storage,this.env,invitation.session,profile).load();
       if(pupil.support?.grants?.[invitation.role]!==invitation.id)return bad("Invitation withdrawn",403);
       const access=crypto.randomUUID();
       await storage.put("invitation:"+digest,null);
       await storage.put("grant:"+await this.demo.digest(access),{...invitation,expiry:Date.now()+3600000});
       return json({access});
      }
      grant=await storage.get("grant:"+digest);session=grant?.session;
     }
     if(!profile||!/^[a-f0-9]{32}$/.test(session||""))return bad("Scope denied",403);
     const f=new ReviewedSession(storage,this.env,session,profile),b=await f.load();
     if(path.endsWith("/about"))return json(await about(f,b));
     const owner=!token&&req.headers.get("X-Demo-View")==="teacher-v1";
     return json(await support(f,b,body,token?grant:{role:"pupil"},owner));
    }catch{return bad("Access denied or record changed. Refresh the demo.",403)}
   }
   const session=req.headers.get("X-Demo-Session"),profile=getProfile(req.headers.get("X-Demo-Profile"));
   if(!profile||!/^[a-f0-9]{32}$/.test(session||""))return bad("Select a synthetic pupil.",403);
   if(path==="/api/future/teaching-skills"){
    if(u.search||req.headers.get("X-Demo-View")!=="teacher-v1"||req.headers.get("Origin")&&req.headers.get("Origin")!==u.origin)return bad("Scoped demo only",403);
    const enabled=editorEnabled(this.env);
    try{
     if(method==="GET")return json(skillView(await loadSkillRegistry(this.ctx.storage,session),{enabled}));
     if(method!=="POST")return bad("Unknown method",405);
     if(req.headers.get("Origin")!==u.origin||!/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")||"")||!editorAuthorized(this.env,req.headers.get("X-Demo-Skills-Key")))return bad("Demo editor authorisation required",403);
     const raw=await req.text();if(raw.length>2048)return bad("Request too large",413);
     return json(skillView(await changeSkillRegistry(this.ctx.storage,session,JSON.parse(raw)),{enabled}));
    }catch(e){return bad(e.code==="SKILLS_STALE"?"Skill library changed. Refresh before editing.":e.code==="SKILLS_GUIDANCE"?"Enter bounded professional guidance without links, personal information or markup.":"No skill change saved.",409);}
   }
   const future=new ReviewedSession(this.ctx.storage,{...futureEnv,DEMO_TEACHING_TRACE_REQUESTED:req.headers.get("X-Demo-Trace")==="1"},session,profile);
   if(path==="/api/future/teacher"){
    if(u.search||req.headers.get("X-Demo-View")!=="teacher-v1"||req.headers.get("Origin")&&req.headers.get("Origin")!==u.origin)return bad("Scoped demo only",403);
    const b=await future.load();
    if(method==="POST"){
     if(req.headers.get("Origin")!==u.origin||!/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")||""))return bad("Same-origin JSON required",403);
     const raw=await req.text();
     if(raw.length>512)return bad("Invalid control",413);
     try{await future.control(b,JSON.parse(raw))}catch{return bad("No change. Refresh and check the selected action.",409)}
    }else if(method!=="GET")return bad("Unknown method",405);
    return json({...future.report(b),enabled:futureEnabled(futureEnv)});
   }
   if(!futureEnabled(futureEnv))return json({error:"Future teaching is currently unavailable. Classic remains available.",stage:grant?"inference-binding-unavailable":"activation-not-admitted"},503);
   let requested;
   if(!future.live())return bad("Live Future teaching is not enabled.",503);
   try{
    const b=await future.load();
    if(method==="GET"&&path==="/api/future/state")return json({lesson:b.activeKey?await future.view(b,await future.run(b,"status")):null,progress:await future.progress(b)});
    if(method!=="POST"||!(req.headers.get("content-type")||"").includes("application/json"))return bad("JSON required",415);
    const raw=await req.text();if(raw.length>4096)return bad("Request too large",413);
    const body=JSON.parse(raw);if(!body||typeof body!=="object"||Array.isArray(body))return bad("Invalid request");
    if(path==="/api/future/start"){requested=body.lessonId;return json(await future.start(b,requested,"lesson"));}
    if(["/api/future/check-ready","/api/future/proof","/api/future/restart","/api/future/activity","/api/future/workspace","/api/future/answer","/api/future/help","/api/future/human-help","/api/future/resume","/api/future/continue"].includes(path))return json(await future.action(b,path.slice("/api/future/".length),body));
    return bad("Not found",404);
   }catch(e){
    if(e.code==="ANSWER_FORMAT")return json({error:"Enter the missing top number, or the whole fraction with the denominator shown.",outcome:{kind:"local",code:"answer-format",retryable:true}},422);
    if(e.code==="CONTINUATION_REQUIRED"||e.code==="NO_PENDING_CONTINUATION")return json({error:"Reopen your lesson to continue from your saved answer.",outcome:{kind:"local",code:"continuation-required",retryable:true}},409);
    if(e.code==="STALE_REVISION"||e.code==="STALE_QUESTION")return json({error:"Your lesson has changed. Reopen it to see your saved work.",outcome:{kind:"local",code:"revision-conflict",retryable:true}},409);
    if(["QUOTA_EXHAUSTED","PROVIDER_QUOTA_EXHAUSTED","PROVIDER_RATE_LIMIT","PROVIDER_TIMEOUT","TURN_TIMEOUT","OUTPUT_SAFETY_REJECTED","GENERATIVE_TEACHING_UNAVAILABLE","INVALID_SCREEN_RESULT"].includes(e.code)){const code=serviceCode(e);return json({error:code==="internal-cap"||code==="provider-quota"?"Our AI teaching allowance is used up for now. Your work is safe.":"I couldn’t prepare a checked explanation just now. Your work is safe.",outcome:{kind:"service",code,retryable:!["internal-cap","provider-quota"].includes(code)},...(["no-provider","provider-or-format","invalid-lesson-shape","academic-verification","output-safety","provider-timeout","invalid-generated-turn","invalid-generated-exercise","invalid-fraction-exercise","invalid-generated-diagram","missing-diagram","repeated-or-exhausted-exercise","explanation-not-changed","invalid-model-output"].includes(e.rejection)?{stage:e.rejection}: {})},409);}
    await future.failed(e,requested);
    if(e.rejection&&["no-provider","provider-or-format","invalid-lesson-shape","academic-verification","output-safety","provider-timeout","invalid-generated-turn","invalid-generated-exercise","invalid-fraction-exercise","invalid-generated-diagram","missing-diagram","repeated-or-exhausted-exercise","explanation-not-changed"].includes(e.rejection))return json({error:"No verified AI teaching turn available. No lesson progress was changed.",stage:e.rejection},409);
    return bad(e.code==="QUOTA_EXHAUSTED"?"Teaching budget exhausted. Your existing work is safe.":e.code==="GENERATIVE_TEACHING_UNAVAILABLE"?"No verified AI teaching turn available. No lesson progress was changed.":e.code==="WELFARE_REVIEW_REQUIRED"?"Demonstration paused for welfare review. No live staff connected.":e.code==="COMPLETE_CURRENT_LESSON"?"Complete the current lesson before opening another.":"Unable to continue. Reopen the lesson or check your answer.",409);}
  }
  if(path.startsWith("/api/tutor/")){
   try{
    const tutor=createTutor(this.ctx.storage,this.env,req.headers.get("X-Demo-Session"),req.headers.get("X-Demo-Profile"));
    if(method==="GET"&&path==="/api/tutor/state")return json(await tutor.get());
    if(method!=="POST"||!(req.headers.get("content-type")||"").includes("application/json"))return bad("Invalid tutor request",400);
    const raw=await req.text();if(raw.length>4096)return bad("Request too large",413);
    const body=JSON.parse(raw);if(!body||typeof body!=="object"||Array.isArray(body))return bad("Invalid request");
    return json(await tutor.post(path.slice("/api/tutor/".length),body));
   }catch(e){return bad(e.code==="INVALID_PROFILE"?"Select a valid demonstration profile.":e.code==="WELFARE_REVIEW_REQUIRED"?"Welfare demonstration paused; no real staff connected.":e.code==="STALE_REVISION"?"Lesson has changed. Reopen it before continuing.":"Unable to apply this action. Check your answer or reopen the lesson.",e.code==="INVALID_PROFILE"?403:409);}
  }
  if(method==="GET"){
   if(path==="/api/config")return json({mode:"adult investor prototype",profile:"Shared public Year 7 demonstration account",liveAIEnabled:this.demo.live(),advancedAIEnabled:this.demo.live()&&this.env.ENABLE_ADVANCED_AI==="true",model:"GPT-OSS",dailyAICallLimit:LIMIT,orchestrationVersion:VERSION});
   if(path==="/api/curriculum")return json({annual:DATA.annual,timetable:DATA.timetable,source:"https://www.gov.uk/government/publications/national-curriculum-in-england-secondary-curriculum",coverage:"Illustrative annual sequence and introductory activities; independent teacher validation pending."});
   const bundle=await this.demo.load();
   if(path==="/api/progress")return json(await this.demo.progress(bundle));
   if(path==="/api/session"){if(u.searchParams.get("id")!==bundle.activeKey||!bundle.core.active)return bad("Open this lesson from the timetable",404);return json(await this.demo.view(bundle,await this.demo.run(bundle,"status")));}
   return bad("Not found",404);
  }
  if(method!=="POST")return bad("Method not allowed",405);
  if(!(req.headers.get("content-type")||"").includes("application/json"))return bad("JSON required",415);
  const raw=await req.text();if(raw.length>4096)return bad("Request too large",413);
  let body;try{body=JSON.parse(raw);}catch{return bad("Invalid JSON");}
  if(!body||typeof body!=="object"||Array.isArray(body))return bad("Invalid request");
  try{
   if(path==="/api/reset"){if(body.confirm!=="RESET DEMO")return bad("Explicit reset required");return json(await this.demo.reset());}
   const bundle=await this.demo.load();
   if(path==="/api/start")return json(await this.demo.start(bundle,body.lessonId,body.mode));
   if(["/api/answer","/api/help","/api/human-help","/api/resume"].includes(path))return json(await this.demo.action(bundle,path.slice(5),body));
   return bad("Not found",404);
  }catch(e){return bad(e.code==="WELFARE_REVIEW_REQUIRED"?"This demonstration is paused for welfare review. No real school staff are connected. Start a new demonstration using the learning-record reset.":e.code==="CANNOT_RESUME"?"This activity cannot be resumed. Choose another lesson or reset the demonstration.":"Unable to apply this action. Reopen the lesson or check your selection.",409);}
 }
}
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname==="/healthz")return json({status:"ok",prototype:true,publicDemo:true,tutorVersion:TUTOR_VERSION,revision:env.ASTRA_REVISION||"local",orchestrationVersion:VERSION,futureEnabled:futureEnabled(env),liveAIEnabled:env.ENABLE_LIVE_AI==="true"&&env.DEMO_FREE_PLAN_VERIFIED==="true"&&typeof env.AI?.run==="function"});
 if(url.pathname==="/api/future/status"&&request.method==="GET")return futureStatus(futureEnabled(env));
 if(url.pathname.startsWith("/api/")){
  if(request.method==="POST"&&request.headers.get("Origin")&&request.headers.get("Origin")!==url.origin)return bad("Cross-origin write denied",403);
  const target=env.PUPIL_STATE.get(env.PUPIL_STATE.idFromName("public-investor-demo-v2"));
  if(!url.pathname.startsWith("/api/future/"))return target.fetch(request);
  if(["/api/future/support","/api/future/about"].includes(url.pathname))return target.fetch(request);
  if(!getProfile(request.headers.get("X-Demo-Profile"))||!/^[a-f0-9]{32}$/.test(request.headers.get("X-Demo-Session")||""))return bad("Select a synthetic pupil.",403);
  if(url.pathname==="/api/future/teaching-skills")return target.fetch(request);
  if(!futureEnabled(env)){
   if(url.pathname==="/api/future/teacher")return target.fetch(request);
   return json({error:"Future teaching is currently unavailable. Classic remains available.",stage:"ingress-disabled"},503);
  }
  const grant={day:env.FUTURE_VERIFIED_DAY,advanced:env.ENABLE_FUTURE_ADVANCED_AI==="true"};
  const allowed=new Set(["@cf/openai/gpt-oss-20b","@cf/meta/llama-guard-3-8b",...(env.ENABLE_FUTURE_ADVANCED_AI==="true"?["@cf/openai/gpt-oss-120b"]:[])]);
  const inference=async(model,params)=>{
   if(!futureEnabled(env)||!allowed.has(model))throw Error("Inference not admitted");
   return env.AI.run(model,params);
  };
  try{return await target.future(request,inference,grant);}
  catch{return json({error:"Future teaching link unavailable. Classic remains available.",stage:"private-lesson-link"},503);}
 }
 return env.ASSETS.fetch(request);
}};
