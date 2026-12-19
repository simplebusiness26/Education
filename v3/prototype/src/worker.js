import {ReviewedSession} from "./interventions.js";
import {practice} from "./continuity.js";
import {DATA} from "./curriculum.js";
import {DemoOrchestration,LIMIT} from "./orchestration-adapter.js";
import {VERSION} from "../../orchestration/src/core.mjs";
import {createTutor,publicProfiles} from "./personalised-tutor.js";
import {TUTOR_VERSION,getProfile} from "./profiles.js";
import {bedrockConfig,createBedrockRunner,createBudget} from "../../orchestration/src/bedrock.mjs";
export const BUILD="v3-claude";
const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const bad=(error,status=400)=>json({error},status);
// v3: one switch for both modes. Live teaching needs ENABLE_CLAUDE, the BEDROCK_API_KEY secret and a valid daily pence budget.
const futureEnabled=env=>env.CLAUDE_READY==="true"&&typeof env.AI?.run==="function";
const USAGE_LOG="v3-usage-log";
// Builds the Claude runner inside the Durable Object, so every request shares one daily spend ledger.
export function claudeEnv(env,storage,options={}){
 const cfg=bedrockConfig(env);
 const off={...env,AI:null,CLAUDE_READY:"false",CLAUDE_STATUS:cfg.reason};
 if(!cfg.enabled||!storage)return {env:off,budget:null,cfg};
 const budget=createBudget(storage,{limitPence:()=>bedrockConfig(env).budgetPence,clock:options.clock});
 const onUsage=async u=>{const log=(await storage.get(USAGE_LOG))||[];log.push({at:new Date((options.clock||Date.now)()).toISOString(),role:u.role,model:u.model,inputTokens:u.usage.inputTokens||0,outputTokens:u.usage.outputTokens||0,cacheReadTokens:u.usage.cacheReadInputTokens||0,pence:Math.round(u.pence*1000)/1000});await storage.put(USAGE_LOG,log.slice(-500));};
 const run=createBedrockRunner(env,{budget,fetcher:options.fetcher,onUsage});
 const live={...env,AI:{run}};
 Object.defineProperty(live,"CLAUDE_READY",{enumerable:true,get:()=>bedrockConfig(env).enabled?"true":"false"});
 Object.defineProperty(live,"CLAUDE_STATUS",{enumerable:true,get:()=>bedrockConfig(env).reason});
 return {env:live,budget,cfg};
}
// Only the native intra-Worker RPC path can pass this bounded admission record.
const futureStatus=enabled=>json({enabled,practice:Object.values(practice).map(({id,title,subject})=>({id,title,subject}))});
export class PupilState {
 constructor(ctx,env,options={}){this.ctx=ctx;const c=claudeEnv(env,ctx.storage,options);this.env=c.env;this.budget=c.budget;this.cfg=c.cfg;this.queue=Promise.resolve();this.demo=new DemoOrchestration(ctx.storage,this.env);}
 fetch(req){return this.enqueue(req);}
 enqueue(req){const next=this.queue.then(()=>this.handle(req));this.queue=next.catch(()=>{});return next;}
 async usage(){
  const log=(await this.ctx.storage.get(USAGE_LOG))||[];
  return {build:BUILD,claude:this.env.CLAUDE_READY==="true",status:this.env.CLAUDE_STATUS,region:this.cfg.region,models:{teach:this.cfg.models["claude:teach"],check:this.cfg.models["claude:check"]},
   today:this.budget?await this.budget.status():null,recentCalls:log.slice(-50),note:"Synthetic pupils only. Pence are estimates from list prices plus 10%; check the AWS bill."};
 }
 async handle(req){
  const u=new URL(req.url),path=u.pathname,method=req.method;
  if(path==="/api/tutor/profiles"&&method==="GET")return json(publicProfiles());
  if(path.startsWith("/api/future/")){
   const futureEnv=this.env;
   const session=req.headers.get("X-Demo-Session"),profile=getProfile(req.headers.get("X-Demo-Profile"));
   if(!profile||!/^[a-f0-9]{32}$/.test(session||""))return bad("Select a synthetic pupil.",403);
   const future=new ReviewedSession(this.ctx.storage,futureEnv,session,profile);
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
   if(!futureEnabled(futureEnv))return json({error:"Future teaching is currently unavailable. Classic remains available.",stage:"claude-"+(this.env.CLAUDE_STATUS||"off")},503);
   let requested;
   if(!future.live())return bad("Live Future teaching is not enabled.",503);
   try{
    const b=await future.load();
    if(method==="GET"&&path==="/api/future/state")return json({lesson:b.activeKey?await future.view(b,await future.run(b,"status")):null,progress:await future.progress(b)});
    if(method!=="POST"||!(req.headers.get("content-type")||"").includes("application/json"))return bad("JSON required",415);
    const raw=await req.text();if(raw.length>4096)return bad("Request too large",413);
    const body=JSON.parse(raw);if(!body||typeof body!=="object"||Array.isArray(body))return bad("Invalid request");
    if(path==="/api/future/start"){requested=body.lessonId;return json(await future.start(b,requested,"lesson"));}
    if(["/api/future/workspace","/api/future/answer","/api/future/help","/api/future/human-help","/api/future/resume"].includes(path))return json(await future.action(b,path.slice("/api/future/".length),body));
    return bad("Not found",404);
   }catch(e){await future.failed(e,requested);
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
   if(path==="/api/v3/usage")return json(await this.usage());
   if(path==="/api/config")return json({mode:"adult investor prototype",profile:"Shared public Year 7 demonstration account",liveAIEnabled:this.demo.live(),advancedAIEnabled:this.demo.live()&&this.env.ENABLE_ADVANCED_AI==="true",model:this.env.CLAUDE_READY==="true"?"Claude Sonnet 5.5 (teaching) + Claude Haiku 5.5 (checks) via Amazon Bedrock":"Claude not enabled",build:BUILD,dailyAICallLimit:LIMIT,orchestrationVersion:VERSION});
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
 const cfg=bedrockConfig(env);
 if(url.pathname==="/healthz")return json({status:"ok",prototype:true,publicDemo:true,build:BUILD,tutorVersion:TUTOR_VERSION,revision:env.ASTRA_REVISION||"local",orchestrationVersion:VERSION,claude:cfg.enabled,claudeStatus:cfg.reason,region:cfg.region});
 if(url.pathname==="/api/future/status"&&request.method==="GET")return futureStatus(cfg.enabled);
 if(url.pathname.startsWith("/api/")){
  if(request.method==="POST"&&request.headers.get("Origin")&&request.headers.get("Origin")!==url.origin)return bad("Cross-origin write denied",403);
  // Separate Worker and separate state from the classic/future demo (public-investor-demo-v2).
  const target=env.PUPIL_STATE.get(env.PUPIL_STATE.idFromName("public-investor-demo-v3"));
  if(url.pathname.startsWith("/api/future/")&&url.pathname!=="/api/future/teacher"){
   if(!getProfile(request.headers.get("X-Demo-Profile"))||!/^[a-f0-9]{32}$/.test(request.headers.get("X-Demo-Session")||""))return bad("Select a synthetic pupil.",403);
   if(!cfg.enabled)return json({error:"Live teaching is currently unavailable. Classic remains available.",stage:"claude-"+cfg.reason},503);
  }
  return target.fetch(request);
 }
 return env.ASSETS.fetch(request);
}};
