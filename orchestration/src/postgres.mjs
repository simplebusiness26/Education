// PostgreSQL ports. Inject pg-compatible pools; no connection at import.
// State and budget pools MUST be distinct (separate pool connections) because the
// core reserves resources during a state transaction. Never call via the browser.
const error=code=>Object.assign(Error(code),{code});
const valid=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(v)&&!["__proto__","constructor","prototype"].includes(v);
const copy=v=>JSON.parse(JSON.stringify(v));
const asCount=v=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<0)throw error("BAD_COUNTER");return n;};
async function tx(pool,fn){
 const client=await pool.connect();let started=false,discard=false;
 try{await client.query("BEGIN");started=true;const r=await fn(client);await client.query("COMMIT");started=false;return r;}
 catch(e){if(started)try{await client.query("ROLLBACK");}catch{discard=true;}throw e;}
 finally{client.release(discard);}
}
function parseScope(scope){const parts=typeof scope==="string"?scope.split("/"):[];if(parts.length!==2||!parts.every(valid))throw error("INVALID_SCOPE");return parts;}
export function createPostgresStore(pool,initial){
 if(typeof pool?.connect!=="function"||typeof initial!=="function")throw error("INVALID_STORE");
 return {async transact(scope,fn){
 const [school,pupil]=parseScope(scope);
 return tx(pool,async c=>{
 await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",["astra-state:"+scope]);
 const found=await c.query("SELECT revision,state FROM astra_engine.pupil_state WHERE school_id=$1 AND pupil_id=$2",[school,pupil]);
 const before=found.rows[0],state=before?copy(before.state):initial();
 if(before&&asCount(before.revision)!==state.revision)throw error("STATE_REVISION_MISMATCH");
 const priorRevision=state.revision;
 const result=await fn(state);
 if(!result?.state||!Object.hasOwn(result,"result")||!Number.isSafeInteger(result.state.revision)||result.state.revision<priorRevision)throw error("INVALID_STATE");
 // Extract only structured referral markers; delivery is restricted and separately audited.
 for(const e of result.state.outbox||[]){
 if(!valid(e.id)||e.kind!=="restricted-welfare-referral"||!valid(e.objectiveId)||!Number.isSafeInteger(e.createdAt))throw error("INVALID_REFERRAL");
 await c.query("INSERT INTO astra_engine.restricted_outbox(school_id,pupil_id,event_id,kind,event) VALUES($1,$2,$3,$4,$5::jsonb) ON CONFLICT DO NOTHING",[school,pupil,e.id,e.kind,JSON.stringify({objectiveId:e.objectiveId,createdAt:e.createdAt})]);
 }
 const saved=copy(result.state);saved.outbox=[];
 const encoded=JSON.stringify(saved);if(encoded.length>1_000_000)throw error("STATE_TOO_LARGE");
 await c.query("INSERT INTO astra_engine.pupil_state(school_id,pupil_id,revision,state) VALUES($1,$2,$3,$4::jsonb) ON CONFLICT(school_id,pupil_id) DO UPDATE SET revision=EXCLUDED.revision,state=EXCLUDED.state,updated_at=now()",[school,pupil,saved.revision,encoded]);
 return copy(result.result);
 });
 }};
}
export function createPostgresBudget(pool,{globalDaily,schoolDaily,pupilDaily,reserveForOthers=0,clock=()=>Date.now()}){
 if(typeof pool?.connect!=="function"||![globalDaily,schoolDaily,pupilDaily,reserveForOthers].every(n=>Number.isSafeInteger(n)&&n>=0)||reserveForOthers>globalDaily)throw error("INVALID_BUDGET");
 return {async reserve(r){
 const day=new Date(clock()).toISOString().slice(0,10);
 if(r.day!==day||![r.schoolId,r.pupilId,r.requestId,r.role].every(valid)||!Number.isSafeInteger(r.ordinal)||r.ordinal<0||r.ordinal>100||!Number.isSafeInteger(r.units)||r.units<1||!Number.isSafeInteger(r.limit)||r.limit<1)return {ok:false};
 return tx(pool,async c=>{
 // One daily global lock enforces a shared upper bound across all replicas.
 await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",["astra-budget:"+day]);
 const keys=[["global","all",Math.min(globalDaily-reserveForOthers,r.limit)],["school",r.schoolId,schoolDaily],["pupil",r.schoolId+"/"+r.pupilId,pupilDaily]];
 const dup=await c.query("SELECT 1 FROM astra_engine.reservation WHERE day=$1 AND school_id=$2 AND pupil_id=$3 AND request_id=$4 AND ordinal=$5",[day,r.schoolId,r.pupilId,r.requestId,r.ordinal]);if(dup.rows.length)return {ok:false};
 for(const [scope,key,cap] of keys){
 const q=await c.query("SELECT units FROM astra_engine.budget_counter WHERE day=$1 AND scope=$2 AND scope_id=$3",[day,scope,key]);
 const used=asCount(q.rows[0]?.units??0);if(used+r.units>cap)return {ok:false};
 }
 await c.query("INSERT INTO astra_engine.reservation(day,school_id,pupil_id,request_id,ordinal,role,units) VALUES($1,$2,$3,$4,$5,$6,$7)",[day,r.schoolId,r.pupilId,r.requestId,r.ordinal,r.role,r.units]);
 for(const [scope,key] of keys)await c.query("INSERT INTO astra_engine.budget_counter(day,scope,scope_id,units) VALUES($1,$2,$3,$4) ON CONFLICT(day,scope,scope_id) DO UPDATE SET units=astra_engine.budget_counter.units+EXCLUDED.units",[day,scope,key,r.units]);
 return {ok:true};
 });
 }};
}
export function createPostgresAdmission(pool,{teachingSlots=4,safetySlots=2,id=()=>crypto.randomUUID()}={}){
 if(typeof pool?.connect!=="function"||![teachingSlots,safetySlots].every(n=>Number.isInteger(n)&&n>=1&&n<=1000))throw error("INVALID_ADMISSION");
 return {async run(kind,fn){
 if(!["teaching","safety"].includes(kind)||typeof fn!=="function")throw error("INVALID_JOB");
 const holder=id();if(!valid(holder))throw error("INVALID_HOLDER");
 const limit=kind==="safety"?safetySlots:teachingSlots;
 const slot=await tx(pool,async c=>{
 await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",["astra-admission:"+kind]);
 const q=await c.query("SELECT slot FROM astra_engine.admission WHERE pool=$1",[kind]);
 const used=new Set(q.rows.map(x=>asCount(x.slot)));
 let i=0;while(i<limit&&used.has(i))i++;if(i===limit)throw error("CAPACITY_EXHAUSTED");
 await c.query("INSERT INTO astra_engine.admission(pool,slot,holder) VALUES($1,$2,$3)",[kind,i,holder]);return i;
 });
 try{return await fn();}
 finally{await tx(pool,c=>c.query("DELETE FROM astra_engine.admission WHERE pool=$1 AND slot=$2 AND holder=$3",[kind,slot,holder]));}
 }};
}
// A crashed process leaves its reservation occupied rather than silently allowing
// extra concurrent calls. Operational recovery must establish provider completion
// before an authorised administrator releases a stale slot. This is fail-closed,
// not automatic failover. Never reuse a request for another model call.
