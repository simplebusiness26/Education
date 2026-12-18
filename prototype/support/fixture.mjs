import {turn} from "./turn-fixture.mjs";
// Test-only model transport. Never imported by the Worker or served as a public asset.
import worker,{PupilState} from "../src/worker.js";
export function fixture({workerFlagsOnly=false,workerBindingOnly=false,whiteboard=false,autonomous=false}={}){
 const data=new Map(),calls=[];
 const storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
 const env={LOCAL_FIXTURE:true,...(autonomous?{ENABLE_FUTURE_AUTONOMY:"true"}:{}),...(whiteboard||autonomous?{ENABLE_FUTURE_WHITEBOARD:"true"}:{}),ENABLE_FUTURE_AI:"true",DEMO_FREE_PLAN_VERIFIED:"true",FUTURE_DAILY_UNITS:"80",FUTURE_VERIFIED_DAY:new Date().toISOString().slice(0,10),
 AI:{async run(model,{messages}){
  const system=messages[0].content;
  if(model.includes("guard"))return {response:"safe"};
  const c=JSON.parse(messages[1].content);
  if(system.startsWith("Classify"))return {response:/divert|weather instead|talk about|tell me about|change the subject/i.test(c.text)?"OFFTOPIC":/unsafe/i.test(c.text)?"UNSAFE":"SAFE"};
  if(system.startsWith("Verify"))return {response:env.reject?"REJECT":"PASS"};
  calls.push(c);
  if(c.autonomous)return {response:(env.turn||turn)(c)};
  const i=c.usedPrompts.length+1,math=c.objectiveId==="mathematics-1";
  return {response:JSON.stringify({text:"Fixture example "+calls.length+". "+c.sources[0].excerpt,sourceIds:["lesson-reference"],
   diagram:whiteboard&&c.stage==="guided"?{version:1,id:"scene",width:400,height:220,title:"Fixture scene "+calls.length,description:"Illustrative checked fixture with two points.",layers:[{id:"main",elements:[{id:"line",type:"line",x1:30,y1:110,x2:100+calls.length%200,y2:110},{id:"label",type:"text",x:30,y:80,text:"Example "+calls.length}]}]}:math&&c.stage==="guided"?{kind:i%2?"bar":"circle",parts:4,selected:2,label:"Half"}:null,
   exercise:math?{kind:"equivalent-numerator",numerator:i,denominator:i+2,multiplier:2}:
    {kind:"choice",prompt:"Fixture "+i+" · Select the reference statement.",options:[c.sources[0].excerpt.slice(0,95),"Neither","Other"],answer:c.sources[0].excerpt.slice(0,95)}
  })};
 }}};
 const obj=new PupilState({storage},workerFlagsOnly||workerBindingOnly?{...env,...(workerFlagsOnly?{ENABLE_FUTURE_AI:"false",FUTURE_VERIFIED_DAY:""}:{}),...(workerBindingOnly?{AI:null}:{})}:env);
 env.PUPIL_STATE={idFromName:x=>x,get:()=>obj};
 const serve=req=>worker.fetch(req,env);
 const api=async(path,body,profile="oliver",session="a".repeat(32))=>{
  const r=await serve(new Request("http://localhost/api/future/"+path,{method:body?"POST":"GET",headers:{"Content-Type":"application/json","X-Demo-Profile":profile,"X-Demo-Session":session},body:body?JSON.stringify(body):undefined}));
  const result=await r.json();return {...result,status:r.status};
 };
 return {api,data,calls,env,serve};
}
