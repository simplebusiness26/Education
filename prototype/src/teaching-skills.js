import {SKILLS} from "./teaching-skills.generated.js";
// Trusted demo catalogue and server-selected assignment only; never accept a pupil-supplied file path or policy.
const subjectKey=s=>typeof s==="string"?s.trim().toLowerCase()==="maths"?"mathematics":s.trim().toLowerCase():"";
const needsKey=s=>typeof s==="string"?s.trim().toLowerCase():"";
const teacherFor=(school,subject)=>school==="demo-school"&&["mathematics","science","english","history","geography"].includes(subject)?subject:null;
// Immutable catalogue membership is cached. Published guidance is resolved on
// every request from the current session revision, never from another pupil.
const byScope=new Map();
export function teachingSkills({schoolId,subject,profile,evidence,registry,signals=[]}={}){
 if(schoolId!=="demo-school")return [];
 const sub=subjectKey(subject),need=needsKey(profile?.needs),teacher=teacherFor(schoolId,sub);
 const flags=["confusion","frustration","distraction"].filter(k=>signals.includes(k)||k==="confusion"&&Number.isSafeInteger(evidence?.wrong)&&evidence.wrong>=2);
 const cacheKey=JSON.stringify([sub,need,flags]);
 let cards=byScope.get(cacheKey);
 if(!cards){
  cards=SKILLS.filter(s=>s.scope==="general"||s.scope==="subject"&&s.key===sub||
  s.scope==="school"&&s.key===schoolId||s.scope==="teacher"&&s.key===teacher||s.scope==="department"&&s.key===sub||
  s.scope==="need"&&s.key===need||s.scope==="behaviour"&&flags.includes(s.key));
  if(byScope.size>=128)byScope.delete(byScope.keys().next().value);
  byScope.set(cacheKey,cards);
 }
 return cards.map(({id,path,version,scope,guidance})=>{const published=registry?.cards?.[id]?.published;return {id,path,version:published?.version??version,scope,guidance:published?.guidance??guidance};});
}
