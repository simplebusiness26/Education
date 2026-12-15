// Dependency-free reference implementations for synthetic tests, never a production datastore.
// Replace these with transactional persistent adapters before enabling real pupils or paid inference.
const copy = v => JSON.parse(JSON.stringify(v));
export function createMemoryStore(initial){
 const states=new Map(),locks=new Map();
 return {async transact(scope,fn){
  if(typeof scope!=="string"||!scope.includes("/"))throw Error("INVALID_SCOPE");
  const prior=locks.get(scope)||Promise.resolve();
  const next=prior.catch(()=>{}).then(async()=>{
   const r=await fn(copy(states.has(scope)?states.get(scope):initial()));
   if(!r||!r.state||!Object.hasOwn(r,"result"))throw Error("INVALID_TRANSACTION");
   states.set(scope,copy(r.state));return copy(r.result);
  });
  locks.set(scope,next);
  try{return await next;}finally{if(locks.get(scope)===next)locks.delete(scope);}
 }};
}
export function createReferenceBudget({globalDaily,schoolDaily,pupilDaily,reserveForOthers=0,clock=()=>Date.now()}){
 for(const n of [globalDaily,schoolDaily,pupilDaily,reserveForOthers])if(!Number.isSafeInteger(n)||n<0)throw Error("INVALID_BUDGET");
 if(reserveForOthers>globalDaily)throw Error("INVALID_BUDGET");
 let day="",total=0,schools=new Map(),pupils=new Map(),used=new Set();
 return {async reserve(r){
  const actualDay=new Date(clock()).toISOString().slice(0,10);
  if(r.day!==actualDay||!Number.isSafeInteger(r.units)||r.units<1||!Number.isSafeInteger(r.limit)||r.limit<1||!Number.isSafeInteger(r.ordinal)||r.ordinal<0||![r.schoolId,r.pupilId,r.requestId,r.role].every(x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)))return {ok:false};
  if(day!==actualDay){day=actualDay;total=0;schools=new Map();pupils=new Map();used=new Set();}
  const key=r.schoolId+"/"+r.pupilId,reservation=key+"/"+r.requestId+"/"+r.ordinal;
  if(used.has(reservation))return {ok:false}; // refuse duplicate provider expenditure
  const school=schools.get(r.schoolId)||0,pupil=pupils.get(key)||0;
  const globalCap=Math.min(globalDaily-reserveForOthers,r.limit);
  if(total+r.units>globalCap||school+r.units>schoolDaily||pupil+r.units>pupilDaily)return {ok:false};
  // No await inside critical section; only atomic within this single runtime instance.
  used.add(reservation);total+=r.units;schools.set(r.schoolId,school+r.units);pupils.set(key,pupil+r.units);return {ok:true};
 },snapshot:()=>({day,total,schools:schools.size,pupils:pupils.size})};
}
// Limit in-flight work per deployment process. Production requires distributed admission control.
// Safety has its own reserved slots; lesson work cannot fill them.
export function createAdmission({teachingSlots=4,safetySlots=2}={}){
 if(![teachingSlots,safetySlots].every(n=>Number.isInteger(n)&&n>=1&&n<=1000))throw Error("INVALID_ADMISSION");
 const active={teaching:0,safety:0};
 return {async run(kind,fn){
  if(!Object.hasOwn(active,kind)||typeof fn!=="function")throw Error("INVALID_JOB");
  const limit=kind==="safety"?safetySlots:teachingSlots;
  if(active[kind]>=limit)throw Error("CAPACITY_EXHAUSTED");
  active[kind]++;
  try{return await fn();}finally{active[kind]--;}
 },snapshot:()=>({...active})};
}
