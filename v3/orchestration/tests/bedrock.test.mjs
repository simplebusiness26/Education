import test from "node:test";
import assert from "node:assert/strict";
import {bedrockConfig,costPence,createBudget,createBedrockRunner,ROLES} from "../src/bedrock.mjs";

const memory=()=>{const m=new Map();return {get:async k=>structuredClone(m.get(k)),put:async(k,v)=>m.set(k,structuredClone(v))};};
const env={ENABLE_CLAUDE:"true",BEDROCK_API_KEY:"test-only-bedrock-key-0000",CLAUDE_DAILY_BUDGET_PENCE:"100"};
const ok=(usage={inputTokens:7000,outputTokens:450})=>async()=>new Response(JSON.stringify({output:{message:{content:[{text:"PASS"}]}},usage}),{status:200});
const params={messages:[{role:"system",content:"Verify"},{role:"user",content:"{}"}],max_tokens:512};

test("config is off unless switched on with a key and a budget within the £20 ceiling",()=>{
 assert.equal(bedrockConfig({}).reason,"switched-off");
 assert.equal(bedrockConfig({ENABLE_CLAUDE:"true"}).reason,"missing-api-key");
 assert.equal(bedrockConfig({...env,CLAUDE_DAILY_BUDGET_PENCE:"2001"}).reason,"invalid-budget");
 assert.equal(bedrockConfig({...env,CLAUDE_DAILY_BUDGET_PENCE:"1.5"}).reason,"invalid-budget");
 const c=bedrockConfig(env);
 assert.equal(c.enabled,true);assert.equal(c.region,"eu-west-2");
 assert.equal(c.models[ROLES.teach],"eu.anthropic.claude-sonnet-5-5");
 assert.equal(c.models[ROLES.check],"eu.anthropic.claude-haiku-5-5");
 assert.throws(()=>createBedrockRunner({},{budget:{}}),/LIVE_DISABLED/);
});

test("cost per call follows the pilot costing: Sonnet $2/$10, Haiku $0.10/$0.50, £1=$1.29, +10%",()=>{
 // One teaching turn: 7,000 tokens in, 450 out on Sonnet = $0.0185 = 1.577p.
 assert.ok(Math.abs(costPence(ROLES.teach,{inputTokens:7000,outputTokens:450})-1.5775)<0.001);
 assert.ok(costPence(ROLES.check,{inputTokens:7000,outputTokens:450})<0.1);
});

test("the daily cap blocks a call before it is sent, and settles to the real cost",async()=>{
 const storage=memory();let sent=0;
 const budget=createBudget(storage,{limitPence:5});
 const run=createBedrockRunner(env,{budget,fetcher:async(...a)=>{sent++;return ok()(...a);}});
 const r=await run(ROLES.teach,params);
 assert.equal(r.choices[0].message.content,"PASS");
 const s=await budget.status();
 assert.equal(s.calls,1);assert.equal(s.reservedPence,0);assert.ok(s.spentPence>1.5&&s.spentPence<1.6);
 await run(ROLES.teach,params);await run(ROLES.teach,params);
 await assert.rejects(run(ROLES.teach,params),e=>e.code==="QUOTA_EXHAUSTED");
 assert.equal(sent,3);
});

test("a new day starts a fresh ledger",async()=>{
 let now=Date.parse("2027-01-05T10:00:00Z");
 const budget=createBudget(memory(),{limitPence:2,clock:()=>now});
 assert.equal(await budget.reserve(2),true);
 assert.equal(await budget.reserve(1),false);
 now+=24*3600e3;
 assert.equal(await budget.reserve(1),true);
});

test("failed or throttled calls release their reservation and are not charged",async()=>{
 const budget=createBudget(memory(),{limitPence:100});
 for(const [status,code] of [[429,"PROVIDER_THROTTLED"],[403,"PROVIDER_ACCESS_DENIED"],[500,"PROVIDER_UNAVAILABLE"]]){
  const run=createBedrockRunner(env,{budget,fetcher:async()=>new Response("{}",{status})});
  await assert.rejects(run(ROLES.teach,params),e=>e.code===code);
 }
 const down=createBedrockRunner(env,{budget,fetcher:async()=>{throw Error("network");}});
 await assert.rejects(down(ROLES.teach,params),e=>e.code==="PROVIDER_UNAVAILABLE");
 const s=await budget.status();
 assert.equal(s.spentPence,0);assert.equal(s.reservedPence,0);
});

test("only the four Claude roles are admitted, and the switch is rechecked on every call",async()=>{
 const live={...env};
 const run=createBedrockRunner(live,{budget:createBudget(memory(),{limitPence:100}),fetcher:ok()});
 await assert.rejects(run("@cf/openai/gpt-oss-20b",params),e=>e.code==="MODEL_NOT_ADMITTED");
 live.ENABLE_CLAUDE="false";
 await assert.rejects(run(ROLES.check,params),e=>e.code==="LIVE_DISABLED");
});

test("system prompts go in Converse's system field and the key is sent as a bearer token",async()=>{
 let seen;
 const run=createBedrockRunner(env,{budget:createBudget(memory(),{limitPence:100}),fetcher:async(url,init)=>{seen={url,init,body:JSON.parse(init.body)};return ok()();}});
 await run(ROLES.check,params);
 assert.equal(seen.url,"https://bedrock-runtime.eu-west-2.amazonaws.com/model/eu.anthropic.claude-haiku-5-5/converse");
 assert.equal(seen.init.headers.Authorization,"Bearer "+env.BEDROCK_API_KEY);
 assert.deepEqual(seen.body.system,[{text:"Verify"}]);
 assert.deepEqual(seen.body.messages,[{role:"user",content:[{text:"{}"}]}]);
 assert.equal(seen.body.inferenceConfig.maxTokens,512);
});
