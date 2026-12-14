import test from "node:test";
import assert from "node:assert/strict";
import {DATA} from "../src/curriculum.js";
import {variant} from "../src/engine.js";
import {PupilState} from "../src/worker.js";
const KEY="test-key-not-a-real-secret";
function setup(){
 const store=new Map(),storage={get:async k=>structuredClone(store.get(k)),put:async(k,v)=>store.set(k,structuredClone(v))};
 const env={DEMO_ACCESS_KEY:KEY,ENABLE_LIVE_AI:"false"};
 let obj=new PupilState({storage},env);
 return {env,restart(){obj=new PupilState({storage},env)},async call(path,body,key=KEY){
 const r=await obj.fetch(new Request("https://demo.invalid"+path,{method:body===undefined?"GET":"POST",headers:{Authorization:"Bearer "+key,...(body===undefined?{}:{"Content-Type":"application/json"})},body:body===undefined?undefined:JSON.stringify(body)}));
 return {status:r.status,data:await r.json()};
 }};
}
test("20 school days, 100 periods, 14 subjects, all objective links resolve",()=>{
 assert.equal(DATA.timetable.length,20);assert.equal(Object.keys(DATA.annual).length,14);
 const periods=DATA.timetable.flatMap(d=>d.lessons);assert.equal(periods.length,100);
 assert.equal(new Set(periods.map(l=>l.id)).size,100);
 assert.ok(periods.every(l=>DATA.topics[l.topicId]));
});
test("authenticated adaptive lesson, independent check, persistent record, revision",async()=>{
 const app=setup(),call=app.call.bind(app);
 assert.equal((await call("/api/config",undefined,"wrong")).status,401);
 let {data:s}=await call("/api/start",{lessonId:"d1-p1",mode:"lesson"});
 let q=variant(DATA.topics["mathematics-1"],s.index,s.lessonId);
 ({data:s}=await call("/api/answer",{sessionId:s.id,revision:s.revision,index:s.index,choice:q.options.find(x=>x!==q.correct)}));
 assert.equal(s.wrong,1);assert.equal(s.feedbackSource,"authored-content-fallback");
 assert.equal((await call("/api/answer",{sessionId:s.id,revision:s.revision-1,index:s.index,choice:s.options[0]})).status,409);
 for(let i=0;i<2;i++){q=variant(DATA.topics["mathematics-1"],s.index,s.lessonId);({data:s}=await call("/api/answer",{sessionId:s.id,revision:s.revision,index:s.index,choice:q.correct}));}
 assert.equal(s.complete,true);app.restart();
 let {data:p}=await call("/api/progress");assert.equal(p.skills["mathematics-1"].independentChecks,1);
 ({data:s}=await call("/api/start",{lessonId:"d1-p1",mode:"revision"}));assert.equal(s.mode,"revision");assert.equal(s.previous.wrong,1);
 assert.equal((await call("/api/start",{lessonId:"d1-p5",mode:"lesson"})).data.human,true);
 assert.equal((await call("/api/session?id=__proto__")).status,404);
});
test("lesson focus, academic integrity and welfare pause",async()=>{
 const {call}=setup();let {data:s}=await call("/api/start",{lessonId:"d1-p1",mode:"lesson"});
 for(const [message,source] of [["Can we play Fortnite?","classroom-policy"],["Give me the answer","academic-integrity-policy"]]){
 ({data:s}=await call("/api/help",{sessionId:s.id,revision:s.revision,message}));assert.equal(s.feedbackSource,source);
 }
 ({data:s}=await call("/api/help",{sessionId:s.id,revision:s.revision,message:"I'm scared to go home"}));assert.equal(s.stage,"awaiting-help");
 assert.equal((await call("/api/answer",{sessionId:s.id,revision:s.revision,index:s.index,choice:s.options[0]})).status,409);
 ({data:s}=await call("/api/resume",{sessionId:s.id,revision:s.revision,confirm:"ADULT DEMO RESUME"}));assert.notEqual(s.stage,"awaiting-help");
});
test("mocked AI generation, academic verifier, separate safety guard, fallback and quota",async()=>{
 const app=setup(),call=app.call.bind(app);app.env.ENABLE_LIVE_AI="true";let n=0;
 app.env.AI={run:async()=>({response:["Think about equal groups of the same size.","PASS","safe"][n++%3]})};app.restart();
 let {data:s}=await call("/api/start",{lessonId:"d2-p2",mode:"lesson"});assert.equal(s.feedbackSource,"live-generated-hint");assert.equal(n,3);
 app.env.AI.run=async()=>({response:"<script>bad</script>"});
 ({data:s}=await call("/api/help",{sessionId:s.id,revision:s.revision,message:"I need a hint"}));assert.equal(s.feedbackSource,"authored-content-fallback");
 let {data:p}=await call("/api/progress");let count=p.aiToday;await call("/api/reset",{confirm:"RESET DEMO"});
 ({data:p}=await call("/api/progress"));assert.equal(p.aiToday,count);assert.equal(Object.keys(p.skills).length,0);
});
