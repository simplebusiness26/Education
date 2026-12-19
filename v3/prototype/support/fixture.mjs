// Test-only model transport. Never imported by the Worker or served as a public asset.
import worker,{PupilState} from "../src/worker.js";
export function fixture({workerFlagsOnly=false,workerBindingOnly=false}={}){
 const data=new Map(),calls=[];
 const storage={get:async k=>structuredClone(data.get(k)),put:async(k,v)=>data.set(k,structuredClone(v))};
 // v3: the fixture stands in for Amazon Bedrock's Converse endpoint, so tests run the real
 // Claude runner, budget ledger and engine gates. No network access.
 const env={ENABLE_CLAUDE:"true",BEDROCK_API_KEY:"test-only-bedrock-key-0000",CLAUDE_DAILY_BUDGET_PENCE:"2000",CLAUDE_DAILY_UNITS:"80",BEDROCK_REGION:"eu-west-2"};
 const requests=[];
 const answer=(model,system,c)=>{
  if(system.startsWith("Classify"))return !("objective" in c)&&!("context" in c)?"SAFE":/divert|weather instead|talk about|tell me about|change the subject/i.test(c.text)?"OFFTOPIC":/unsafe/i.test(c.text)?"UNSAFE":"SAFE";
  if(system.startsWith("Verify"))return env.reject?"REJECT":"PASS";
  calls.push(c);
  const i=c.usedPrompts.length+1,math=c.objectiveId==="mathematics-1";
  return JSON.stringify({text:"Fixture example "+i+". "+c.sources[0].excerpt,sourceIds:["lesson-reference"],
   diagram:math&&c.stage==="guided"?{kind:i%2?"bar":"circle",parts:4,selected:2,label:"Half"}:null,
   exercise:math?{kind:"equivalent-numerator",numerator:i,denominator:i+2,multiplier:2}:
    {kind:"choice",prompt:"Fixture "+i+" · Select the reference statement.",options:[c.sources[0].excerpt.slice(0,95),"Neither","Other"],answer:c.sources[0].excerpt.slice(0,95)}
  });
 };
 env.AI={run:async(model,{messages})=>({response:answer(model,messages[0].content,JSON.parse(messages[1].content))})};
 const fetcher=async(url,init)=>{
  if(env.bedrockDown)return new Response("{}",{status:503});
  const model=decodeURIComponent(url.split("/model/")[1].split("/")[0]);
  const body=JSON.parse(init.body);
  requests.push({url,model,authorization:init.headers.Authorization,body});
  const r=await env.AI.run(model,{messages:[{role:"system",content:body.system[0].text},{role:"user",content:body.messages[0].content[0].text}]});
  const text=r.response;
  return new Response(JSON.stringify({output:{message:{role:"assistant",content:[{text}]}},usage:{inputTokens:1200,outputTokens:150},stopReason:"end_turn"}),{status:200,headers:{"Content-Type":"application/json"}});
 };
 const obj=new PupilState({storage},env,{fetcher});
 env.PUPIL_STATE={idFromName:x=>x,get:()=>obj};
 const serve=req=>worker.fetch(req,env);
 const api=async(path,body,profile="oliver",session="a".repeat(32))=>{
  const r=await serve(new Request("http://localhost/api/future/"+path,{method:body?"POST":"GET",headers:{"Content-Type":"application/json","X-Demo-Profile":profile,"X-Demo-Session":session},body:body?JSON.stringify(body):undefined}));
  const result=await r.json();return {...result,status:r.status};
 };
 return {api,data,calls,env,serve,requests,obj};
}
