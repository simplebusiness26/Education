import {createOrchestrator,initialState} from "./core.mjs";
import {markAssessment,updateRetention,planRevision} from "./assessment.mjs";
import {createPostgresStore,createPostgresBudget,createPostgresAdmission} from "./postgres.mjs";
import {createCloudflareProviders} from "./cloudflare.mjs";
// Server-only composition root. Deliberately not exposed through the public investor
// demo until an isolated DB and identity/provider contracts have been tested.
export function createNationalEngine(config){
 const {statePool,resourcePool,auth,curriculum,schedule,digest,audit,binding,policy,limits,clock=()=>Date.now()}=config;
 if(!statePool||!resourcePool||statePool===resourcePool)throw Error("SEPARATE_POOLS_REQUIRED");
 if(policy?.syntheticOnly!==true)throw Error("SYNTHETIC_ONLY_UNTIL_ASSURANCE");
 if(typeof audit!=="function"||typeof digest!=="function"||!limits)throw Error("MISSING_SERVER_POLICY");
 const store=createPostgresStore(statePool,initialState);
 const budget=createPostgresBudget(resourcePool,{...limits,clock});
 const admission=createPostgresAdmission(resourcePool,limits);
 const {registry,providers}=createCloudflareProviders(binding,policy);
 const engine=createOrchestrator({auth,curriculum,schedule,store,budget,admission,registry,providers,clock,digest,audit,maxCalls:limits.globalDaily,allowLive:policy.freePlanVerified===true,assessment:markAssessment,retention:updateRetention});
 return {execute:engine.execute,async revisionPlan(credential,max=5){
 const actor=await auth.resolve(credential);if(!actor||!["pupil","teacher"].includes(actor.role))throw Error("ACCESS_DENIED");
 if(typeof curriculum.listApproved!=="function")throw Error("MISSING_CURRICULUM_PORT");
 return store.transact(actor.schoolId+"/"+actor.pupilId,async state=>{
 const objectives=(await curriculum.listApproved(actor.schoolId)).filter(o=>o.schoolId===actor.schoolId);
 return {state,result:planRevision(objectives,state.evidence,clock(),max)};
 });
 }};
}
