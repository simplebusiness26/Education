import { DATA } from "./curriculum.js";
import { fresh, locate, start, snapshot, answer, classify, getHint, allowAI, record } from "./engine.js";

const MODEL = "@cf/openai/gpt-oss-20b";
const headers = {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const json = (data,status=200) => new Response(JSON.stringify(data),{status,headers});
const bad = (message,status=400) => json({error:message},status);
function authorised(request,env) {
  const key=env.DEMO_ACCESS_KEY;
  if(typeof key!=="string" || key.length<16) return false;
  const value=request.headers.get("Authorization")||"";
  const expected="Bearer "+key;
  if(value.length!==expected.length) return false;
  let difference=0;for(let i=0;i<expected.length;i++)difference|=value.charCodeAt(i)^expected.charCodeAt(i);
  return difference===0;
}
function enabled(env){return env.ENABLE_LIVE_AI==="true" && !!env.AI;}
function safeSchedule(){return DATA.timetable;}
function safeCurriculum(){return DATA.annual;}
function cleanProgress(state){
  return {revision:state.revision, skills:state.skills, lessons:Object.values(state.sessions).map(s=>({id:s.id,lessonId:s.lessonId,mode:s.mode,stage:s.stage,attempts:s.attempts,correct:s.correct,wrong:s.wrong,complete:s.complete})),events:state.events.slice(-20),aiToday:state.ai.date===new Date().toISOString().slice(0,10)?state.ai.count:0};
}
async function chooseHint(env,state,topic,session,storage){
  if(!enabled(env)) return {hint:topic.hints[0],source:"authored-content-fallback",reason:"Live inference not enabled"};
  const day=new Date().toISOString().slice(0,10);
  if(!allowAI(state,day,8))return {hint:topic.hints[0],source:"authored-content-fallback",reason:"Demo daily AI request cap reached"};
  await storage.put("state",state);
  let timer;
  try{
    // No raw pupil utterance, name or personal data is sent to the model.
    const prompt=JSON.stringify({subject:topic.subject,objective:topic.title,attempts:session.attempts,incorrect:session.wrong,support:session.support,choices:{A:topic.hints[0],B:topic.hints[1]}});
    const result=await Promise.race([
      env.AI.run(MODEL,{messages:[{role:"system",content:"Select the most appropriate of two authored teaching hints for a Year 7 learner. Return exactly A or B, no other words. Use only the supplied educational evidence."},{role:"user",content:prompt}],max_tokens:512,temperature:0.1,reasoning_effort:"low"}),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("AI timeout")),12000);})
    ]);
    const choice=getHint(result);
    if(!choice) return {hint:topic.hints[0],source:"authored-content-fallback",reason:"Model response failed strict validation"};
    return {hint:topic.hints[choice==="A"?0:1],source:"live-model-selection",model:MODEL,reason:"AI selected from fixed educational hints"};
  }catch{return {hint:topic.hints[0],source:"authored-content-fallback",reason:"Inference unavailable"};}finally{clearTimeout(timer);}
}
export class PupilState {
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.queue=Promise.resolve();}
  fetch(req){
    const next=this.queue.then(()=>this.handle(req));this.queue=next.catch(()=>{});return next;
  }
  async handle(req){
    if(!authorised(req,this.env))return bad("Investor demo access key required",401);
    const url=new URL(req.url),path=url.pathname,method=req.method;
    let state=await this.ctx.storage.get("state")||fresh();
    if(method==="GET"){
      if(path==="/api/progress")return json(cleanProgress(state));
      if(path==="/api/config")return json({mode:"adult investor prototype",profile:"Year 7 demonstration account",liveAIEnabled:enabled(this.env),model:MODEL,dailyAICallLimit:8});
      if(path==="/api/curriculum")return json({annual:safeCurriculum(),timetable:safeSchedule(),source:"https://www.gov.uk/government/publications/national-curriculum-in-england-secondary-curriculum",coverage:"Illustrative annual sequence; first four teaching weeks have authored introductory activities. Not independently teacher-validated."});
      if(path==="/api/session"){const s=state.sessions[url.searchParams.get("id")];return s?json(snapshot(DATA,state,s)):bad("Session not found",404);}
      return bad("Not found",404);
    }
    if(method!=="POST")return bad("Method not allowed",405);
    if(!(req.headers.get("content-type")||"").includes("application/json"))return bad("JSON required",415);
    const raw=await req.text();if(raw.length>4096)return bad("Request too large",413);
    let body;try{body=JSON.parse(raw);}catch{return bad("Invalid JSON");}
    if(!body||typeof body!=="object"||Array.isArray(body))return bad("Invalid request");
    const finish=async(s,extra={})=>{state.revision++;await this.ctx.storage.put("state",state);return json({...snapshot(DATA,state,s),...extra});};
    try{
      if(path==="/api/start"){
        if(typeof body.lessonId!=="string"||!["lesson","revision"].includes(body.mode))return bad("Invalid lesson");
        const r=start(DATA,state,body.lessonId,body.mode);if(r.human)return json(r);
        return finish(r.session);
      }
      if(path==="/api/reset"){
        if(body.confirm!=="RESET DEMO")return bad("Explicit reset confirmation required");
        // Preserve AI daily cap when demo learning record is reset.
        const quota=state.ai;state=fresh();state.ai=quota;await this.ctx.storage.put("state",state);return json({ok:true});
      }
      const s=state.sessions[body.sessionId];
      if(!s)return bad("Open a lesson first",404);
      if(body.revision!==state.revision)return bad("State changed. Reopen the lesson.",409);
      if(path==="/api/answer"){
        if(typeof body.choice!=="string"||!Number.isInteger(body.index))return bad("Invalid answer");
        const result=answer(DATA,state,s.id,body.index,body.choice);
        let ai;
        if(!result.correct){ai=await chooseHint(this.env,state,result.topic,s,this.ctx.storage);s.feedback=ai.hint;s.source=ai.source;}
        return finish(s,{markedCorrect:result.correct,aiStatus:ai?.reason||null,model:ai?.model||null});
      }
      if(path==="/api/help"){
        if(s.complete)return bad("This lesson is finished; open revision.",409);
        if(typeof body.message!=="string"||body.message.length>300)return bad("Use a short demonstration request");
        const topic=DATA.topics[locate(DATA,s.lessonId).topicId],kind=classify(body.message);
        if(kind==="welfare"){s.stage="awaiting-help";s.feedback="Thank you for telling me. Please speak to a trusted adult or responsible school staff member. This prototype has no live safeguarding staff.";s.source="demo-safety-policy";record(state,s.lessonId,"demo-welfare-alert");return finish(s,{demoAlert:true});}
        if(kind==="offtopic"){s.feedback="We are working on "+topic.title+". Return to the current activity.";s.source="classroom-policy";return finish(s);}
        if(kind==="integrity"){s.feedback="Try the question yourself first. I can provide a hint, not complete your assessed work.";s.source="academic-integrity-policy";return finish(s);}
        if(s.stage==="awaiting-help")return bad("Session paused for adult review",409);
        s.support++;s.stage="guided";
        const ai=await chooseHint(this.env,state,topic,s,this.ctx.storage);
        s.feedback=ai.hint;s.source=ai.source;return finish(s,{aiStatus:ai.reason,model:ai.model||null});
      }
      if(path==="/api/human-help"){
        s.stage="awaiting-help";s.feedback="Demo help request recorded. No real teacher is connected.";s.source="demo-human-help";record(state,s.lessonId,"demo-help-request");return finish(s);
      }
      if(path==="/api/resume"){
        if(s.stage!=="awaiting-help"||body.confirm!=="ADULT DEMO RESUME")return bad("Adult demo confirmation required");
        s.stage="guided";s.feedback="Adult demonstration resumed.";s.source="demo-control";return finish(s);
      }
      return bad("Not found",404);
    }catch(e){return bad("Unable to apply this action. Reopen the lesson or check your selection.",409);}
  }
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==="/healthz")return json({status:"ok",prototype:true});
  if(url.pathname.startsWith("/api/")){
    if(!authorised(request,env))return bad("Investor demo access key required",401);
    return env.PUPIL_STATE.get(env.PUPIL_STATE.idFromName("single-investor-demo-v1")).fetch(request);
  }
  return env.ASSETS.fetch(request);
 }
};
