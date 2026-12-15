import test from "node:test";
import {DATA} from "../src/curriculum.js";
import * as ACT from "../src/activities.js";
import * as T from "../src/personalised-tutor.js";
import * as PF from "../src/profiles.js";
async function run(DATA,ACT,T,PF){
 const checks=[];const check=(n,v)=>{if(!v)throw Error("FAIL "+n);checks.push(n)};
 const payload=(id,a)=>({activityId:id+"-activity-v1",...(a.kind==="pizza-sharing"?{route:"cut",cuts:2,count:3}:a.kind==="sequence"?{order:a.expected}:a.kind==="sort"?{placements:Object.fromEntries(a.items.map(i=>[i.id,i.group]))}:{values:a.expected})});
 check("All 56 topics covered",Object.keys(DATA.topics).length===56&&Object.keys(DATA.topics).every(id=>ACT.ACTIVITIES[id]));
 for(const [id,a] of Object.entries(ACT.ACTIVITIES)){
 const spec=ACT.activityFor(id);check(id+" no answer key",!Object.hasOwn(spec,"expected")&&!Object.hasOwn(spec,"explain")&&!spec.items?.some(i=>Object.hasOwn(i,"group")));
 const p=payload(id,a);check(id+" correct interaction",ACT.markActivity(id,p).correct);
 const wrong=JSON.parse(JSON.stringify(p));
 if(a.kind==="pizza-sharing")wrong.count=2;
 else if(a.kind==="sequence")wrong.order.reverse();
 else if(a.kind==="sort"){const k=a.items[0].id;wrong.placements[k]=a.groups.find(g=>g.id!==wrong.placements[k]).id;}
 else{const c=a.controls[0];wrong.values[c.id]=a.expected[c.id]===c.min?c.max:c.min;}
 check(id+" wrong interaction",!ACT.markActivity(id,wrong).correct);
 let rejected=false;try{ACT.markActivity(id,{activityId:p.activityId})}catch{rejected=true}check(id+" invalid rejected",rejected);
 }
 const map=new Map();let seq=0;const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));const store={get:async k=>clone(map.get(k)),put:async(k,v)=>map.set(k,clone(v))};const make=id=>T.createTutor(store,{},"a".repeat(32),id,{clock:()=>Date.parse("2026-12-15T12:00:00Z"),digest:async()=>"b".repeat(64),requestId:()=>"test"+(++seq)});
 let count=0;
 for(const id of Object.keys(PF.PROFILES))for(const day of DATA.timetable)for(const l of day.lessons){
 const t=make(id),s=await t.post("start",{lessonId:l.id,mode:"lesson"});const a=ACT.ACTIVITIES[l.topicId];
 check(id+" "+l.id+" activity available",s.activity?.id===l.topicId+"-activity-v1");
 const p=payload(l.topicId,a);
 if(s.human){const out=await t.post("human-activity",{...p,lessonId:l.id,revision:s.revision});check(id+" "+l.id+" human planning only",out.correct&&out.planningOnly);}
 else{const out=await t.post("activity",{...p,sessionId:s.id,revision:s.revision});check(id+" "+l.id+" guided record",out.activity.state.last.correct&&out.stage==="guided"&&out.attempts===s.attempts&&out.revision>s.revision);}
 count++;
 }
 check("400 scheduled activity launches",count===400);
 const t=make("oliver");let s=await t.post("start",{lessonId:"d1-p1",mode:"lesson"});const before=s.activity.state.attempts;
 s=await t.post("activity",{...payload("mathematics-1",ACT.ACTIVITIES["mathematics-1"]),count:1,sessionId:s.id,revision:s.revision});
 check("Wrong pizza feedback and saved attempt",s.activity.state.attempts===before+1&&!s.activity.state.last.correct);
 check("Practice does not mark academic assessment",s.attempts===0);
 check("Separate pupil records",(await make("amelia").get()).progress.guidedActivities.find(x=>x.lessonId==="d1-p1").attempts===1);
 await t.post("reset",{confirm:"RESET PROFILE"});check("Reset clears only selected activities",(await t.get()).progress.guidedActivities.length===0&&(await make("amelia").get()).progress.guidedActivities.length>0);
 return checks;
}
test('interactive curriculum',async()=>{const checks=await run(DATA,ACT,T,PF);console.log(checks.length+' assertions passed')});
