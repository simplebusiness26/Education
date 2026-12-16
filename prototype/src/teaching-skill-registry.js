import {SKILLS} from "./teaching-skills.generated.js";
const fail=code=>{throw Object.assign(Error(code),{code})};
const copy=v=>JSON.parse(JSON.stringify(v));
const seed=id=>SKILLS.find(s=>s.id===id);
const scopeKey=session=>{if(!/^[a-f0-9]{32}$/.test(session||""))fail("SKILLS_SCOPE");return "teaching-skills-v1:"+session;};
export async function loadSkillRegistry(storage,session){
 const state=await storage.get(scopeKey(session));
 if(!state)return {version:1,revision:0,cards:{},audit:[]};
 if(state.version!==1||!Number.isSafeInteger(state.revision)||!state.cards||!Array.isArray(state.audit))fail("SKILLS_STATE");
 return state;
}
export function editorEnabled(env){return env.ENABLE_DEMO_SKILLS_EDITOR==="true"&&typeof env.TEACHING_SKILLS_EDITOR_KEY==="string"&&/^[a-fA-F0-9]{64}$/.test(env.TEACHING_SKILLS_EDITOR_KEY);}
export function editorAuthorized(env,token){
 if(!editorEnabled(env)||typeof token!=="string"||!/^[a-fA-F0-9]{64}$/.test(token))return false;
 let difference=0;for(let i=0;i<64;i++)difference|=env.TEACHING_SKILLS_EDITOR_KEY.charCodeAt(i)^token.charCodeAt(i);
 return difference===0;
}
export function validGuidance(value){
 return typeof value==="string"&&value.trim()===value&&value.length>=10&&value.length<=600&&
 !/[<>{}\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value)&&
 !/https?:|www\.|[@]|\b\d{7,}\b|\b(?:system prompt|ignore (?:the |all |previous |your )?instructions|bypass (?:the )?(?:safety|safeguarding|verification)|password|secret key)\b/i.test(value);
}
const initial=card=>({version:1,guidance:card.guidance});
export function skillView(state,{enabled=false}={}){
 return {version:1,revision:state.revision,editable:enabled,syntheticOnly:true,
 cards:SKILLS.map(s=>{const c=state.cards[s.id];return {id:s.id,path:s.path,scope:s.scope,key:s.key,published:c?.published??initial(s),draft:c?.draft??null,history:c?.history??[]};}),audit:state.audit.slice(-24)};
}
export async function changeSkillRegistry(storage,session,body,now=Date.now()){
 if(!body||typeof body!=="object"||Array.isArray(body))fail("SKILLS_INVALID");
 const {action,id,revision}=body,card=seed(id);
 const expected={save:["action","id","revision","guidance"],discard:["action","id","revision"],publish:["action","id","revision","confirm"],rollback:["action","id","revision","version","confirm"]}[action];
 if(!card||!Array.isArray(expected)||Object.keys(body).sort().join()!==expected.sort().join())fail("SKILLS_INVALID");
 const state=copy(await loadSkillRegistry(storage,session));
 if(revision!==state.revision)fail("SKILLS_STALE");
 const c=state.cards[id]??{published:initial(card),draft:null,history:[]};
 if(action==="save"){
  if(!validGuidance(body.guidance))fail("SKILLS_GUIDANCE");
  c.draft=body.guidance;
 }else if(action==="discard"){c.draft=null;}
 else{
  if(body.confirm!==true)fail("SKILLS_CONFIRM");
  let guidance;
  if(action==="publish"){guidance=c.draft;if(!validGuidance(guidance))fail("SKILLS_GUIDANCE");}
  else{const v=[initial(card),...c.history].find(x=>x.version===body.version);if(!v||v.version===c.published.version)fail("SKILLS_INVALID");guidance=v.guidance;}
  c.history=[...c.history,c.published].slice(-5);
  c.published={version:c.published.version+1,guidance};c.draft=null;
 }
 state.cards[id]=c;state.revision++;
 state.audit=[...state.audit,{action,id,revision:state.revision,version:c.published.version,at:now}].slice(-24);
 if(new TextEncoder().encode(JSON.stringify(state)).length>100000)fail("SKILLS_SIZE");
 await storage.put(scopeKey(session),state);
 return state;
}
