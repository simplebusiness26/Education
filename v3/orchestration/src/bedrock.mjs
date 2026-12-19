// v3: Claude through Amazon Bedrock (Converse API), the models costed for the pilot.
// Sonnet teaches; Haiku screens and checks. Synthetic pupils only.
// No credentials at import. The API key is a Worker secret, never source, browser or logs.

export const ROLES=Object.freeze({teach:"claude:teach",advanced:"claude:advanced",check:"claude:check",screen:"claude:screen"});

// Defaults follow the pilot costing (docs: Astra Learn costs report). Override with Worker vars.
export const DEFAULTS=Object.freeze({
 region:"eu-west-2",
 teachModel:"eu.anthropic.claude-sonnet-5-5",
 checkModel:"eu.anthropic.claude-haiku-5-5",
 // US dollars per million tokens (input, output). Check Bedrock's own London price before relying on it.
 prices:{"claude:teach":[2,10],"claude:advanced":[2,10],"claude:check":[0.10,0.50],"claude:screen":[0.10,0.50]},
 usdPerGbp:1.29,
 dailyBudgetPence:100,
 hardMaxBudgetPence:2000
});

const failure=(code,extra={})=>Object.assign(Error(code),{code,...extra});
const isRole=m=>Object.values(ROLES).includes(m);
const num=(v,d)=>{const n=Number(v);return Number.isFinite(n)&&n>0?n:d;};

export function bedrockConfig(env={}){
 const budget=Number(env.CLAUDE_DAILY_BUDGET_PENCE??DEFAULTS.dailyBudgetPence);
 const keyOk=typeof env.BEDROCK_API_KEY==="string"&&env.BEDROCK_API_KEY.length>=20;
 const budgetOk=Number.isInteger(budget)&&budget>=1&&budget<=DEFAULTS.hardMaxBudgetPence;
 const region=/^[a-z]{2}-[a-z]+-\d$/.test(env.BEDROCK_REGION||"")?env.BEDROCK_REGION:DEFAULTS.region;
 const model=(v,d)=>typeof v==="string"&&/^[a-z0-9.:\-]{8,120}$/.test(v)?v:d;
 const enabled=env.ENABLE_CLAUDE==="true"&&keyOk&&budgetOk;
 return {enabled,reason:env.ENABLE_CLAUDE!=="true"?"switched-off":!keyOk?"missing-api-key":!budgetOk?"invalid-budget":"ok",
  region,budgetPence:budgetOk?budget:0,
  models:{[ROLES.teach]:model(env.CLAUDE_TEACH_MODEL,DEFAULTS.teachModel),[ROLES.advanced]:model(env.CLAUDE_ADVANCED_MODEL,model(env.CLAUDE_TEACH_MODEL,DEFAULTS.teachModel)),[ROLES.check]:model(env.CLAUDE_CHECK_MODEL,DEFAULTS.checkModel),[ROLES.screen]:model(env.CLAUDE_CHECK_MODEL,DEFAULTS.checkModel)},
  usdPerGbp:num(env.USD_PER_GBP,DEFAULTS.usdPerGbp)};
}

// Pence for one call, using list prices plus 10% for UK processing as in the costing.
export function costPence(role,usage,{prices=DEFAULTS.prices,usdPerGbp=DEFAULTS.usdPerGbp}={}){
 const [pin,pout]=prices[role]||prices[ROLES.teach];
 const input=(usage?.inputTokens||0)+(usage?.cacheReadInputTokens||0)+(usage?.cacheWriteInputTokens||0);
 const usd=(input*pin+(usage?.outputTokens||0)*pout)/1e6;
 return usd/usdPerGbp*100*1.1;
}

// Daily spend ledger in Durable Object storage. Reserves the worst case before a call,
// then settles to the real cost. Spending stops for the day once the cap is reached.
export function createBudget(storage,{limitPence,clock=()=>Date.now(),key="v3-claude-spend"}){
 const limit=()=>typeof limitPence==="function"?limitPence():limitPence;
 const today=()=>new Date(clock()).toISOString().slice(0,10);
 const load=async()=>{const s=await storage.get(key);return s?.day===today()?s:{day:today(),spentPence:0,reservedPence:0,calls:0,inputTokens:0,outputTokens:0};};
 return {
  async status(){const s=await load();const l=limit();return {...s,limitPence:l,remainingPence:Math.max(0,l-s.spentPence-s.reservedPence)};},
  async reserve(pence){const s=await load();if(s.spentPence+s.reservedPence+pence>limit())return false;s.reservedPence+=pence;await storage.put(key,s);return true;},
  async settle(reserved,actual,usage){const s=await load();s.reservedPence=Math.max(0,s.reservedPence-reserved);s.spentPence+=actual;s.calls+=1;s.inputTokens+=usage?.inputTokens||0;s.outputTokens+=usage?.outputTokens||0;await storage.put(key,s);return s;}
 };
}

function toConverse(params){
 const msgs=Array.isArray(params?.messages)?params.messages:[];
 const system=msgs.filter(m=>m.role==="system").map(m=>({text:String(m.content)}));
 const messages=msgs.filter(m=>m.role==="user"||m.role==="assistant").map(m=>({role:m.role,content:[{text:String(m.content)}]}));
 if(!messages.length||messages[0].role!=="user")throw failure("INVALID_MODEL_REQUEST");
 const maxTokens=Math.min(Math.max(Number(params.max_tokens)||512,16),2048);
 return {body:{...(system.length?{system}:{}),messages,inferenceConfig:{maxTokens,temperature:typeof params.temperature==="number"?params.temperature:0.1}},maxTokens};
}

// Returns run(role, params) with the same shape as the Workers AI binding the engine already uses:
// { choices:[{ message:{ content } }] }, so the existing validation and fail-closed gates are unchanged.
export function createBedrockRunner(env,{budget,fetcher=globalThis.fetch,timeoutMs=25000,onUsage}={}){
 const cfg=bedrockConfig(env);
 if(!cfg.enabled)throw failure("LIVE_DISABLED",{reason:cfg.reason});
 if(!budget)throw failure("MISSING_BUDGET");
 return async(role,params)=>{
  if(!isRole(role))throw failure("MODEL_NOT_ADMITTED");
  if(!bedrockConfig(env).enabled)throw failure("LIVE_DISABLED");
  const {body,maxTokens}=toConverse(params);
  const inputEstimate=Math.ceil(JSON.stringify(body).length/3);
  const worst=costPence(role,{inputTokens:inputEstimate,outputTokens:maxTokens},{usdPerGbp:cfg.usdPerGbp});
  if(!await budget.reserve(worst))throw failure("QUOTA_EXHAUSTED");
  const url="https://bedrock-runtime."+cfg.region+".amazonaws.com/model/"+encodeURIComponent(cfg.models[role])+"/converse";
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeoutMs);
  let res,data;
  try{
   res=await fetcher(url,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json",Authorization:"Bearer "+env.BEDROCK_API_KEY},body:JSON.stringify(body),signal:ctl.signal});
   data=await res.json().catch(()=>null);
  }catch(e){await budget.settle(worst,0);throw failure(e?.name==="AbortError"?"PROVIDER_TIMEOUT":"PROVIDER_UNAVAILABLE");}
  finally{clearTimeout(timer);}
  if(!res.ok){await budget.settle(worst,0);throw failure(res.status===429?"PROVIDER_THROTTLED":res.status===403||res.status===401?"PROVIDER_ACCESS_DENIED":"PROVIDER_UNAVAILABLE",{status:res.status});}
  const usage=data?.usage||{};
  const actual=costPence(role,usage,{usdPerGbp:cfg.usdPerGbp});
  await budget.settle(worst,actual,usage);
  if(onUsage)await onUsage({role,model:cfg.models[role],usage,pence:actual});
  const text=(data?.output?.message?.content||[]).map(c=>c?.text).filter(t=>typeof t==="string").join("").trim();
  if(!text)throw failure("EMPTY_MODEL_RESPONSE");
  return {choices:[{message:{content:text}}],usage};
 };
}
