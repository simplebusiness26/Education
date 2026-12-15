import test from "node:test";
import assert from "node:assert/strict";
import {PROFILES} from "../src/profiles.js";
import {createTutor,publicProfiles} from "../src/personalised-tutor.js";
import {DATA} from "../src/curriculum.js";
function fixture(){
 const map=new Map();let seq=0;
 const storage={get:async k=>structuredClone(map.get(k)),put:async(k,v)=>map.set(k,structuredClone(v))};
 const make=(id,session="a".repeat(32))=>createTutor(storage,{},session,id,{clock:()=>Date.parse("2026-12-15T12:00:00Z"),digest:async()=>"b".repeat(64),requestId:()=>"test"+(++seq)});
 return {storage,make};
}
const start=t=>t.post("start",{lessonId:"d1-p1",mode:"lesson"});
const body=s=>({sessionId:s.id,revision:s.revision});
test("same objective, distinct starting evidence and teaching",async()=>{
 const {make}=fixture(),lessons=[];
 assert.equal(publicProfiles().profiles.length,4);
 for(const id of Object.keys(PROFILES))lessons.push(await start(make(id)));
 assert.equal(new Set(lessons.map(s=>s.title)).size,1);
 assert.equal(new Set(lessons.map(s=>s.turns[0].text)).size,4);
 assert.equal(lessons[0].teaching.level,"consolidation");
 assert.equal(lessons[1].teaching.level,"extension");
 assert.equal(lessons[2].teaching.level,"foundations");
 assert.equal(lessons[3].preferences.pace,"structured");
 assert.equal(lessons[1].visual.type,"fraction-bars");
 assert.equal(new Set(lessons.map(s=>s.question)).size,3);
 for(const s of lessons)assert.equal(s.turns[0].source,"authored-fallback");
});
test("all pupils can change presentation, ask questions and keep records apart",async()=>{
 const {make}=fixture();
 let s=await start(make("oliver"));
 s=await make("oliver").post("message",{...body(s),message:"I prefer pictures"});
 assert.equal(s.preferences.format,"pictures");assert.equal(s.visual.type,"fraction-bars");
 s=await make("oliver").post("message",{...body(s),message:"What is a denominator?"});
 assert.ok(s.turns.at(-1).text.includes("bottom number"));
 s=await make("oliver").post("answer",{...body(s),index:s.index,choice:"0"});
 assert.equal(s.wrong,1);assert.equal(s.teaching.level,"foundations");
 assert.equal((await make("amelia").get()).lesson,null);
 assert.equal((await make("oliver","b".repeat(32)).get()).lesson,null);
 assert.equal((await make("oliver").get()).preferences.format,"pictures");
 s=await make("oliver").post("message",{...body(s),message:"I prefer being spoken to"});
 assert.equal(s.preferences.format,"spoken");
 for(const id of ["amelia","jacob","sophie"]){const t=make(id),l=await start(t);const p=await t.post("preferences",{...body(l),preferences:{format:"text",pace:"standard"}});assert.equal(p.preferences.format,"text");}
 assert.equal((await make("oliver").get()).preferences.format,"spoken");
});
test("independent assessment, reset isolation and welfare",async()=>{
 const {make,storage}=fixture();
 const t=make("oliver"),other=make("amelia");let s=await start(t);
 await start(other);
 s=await t.post("answer",{...body(s),index:s.index,choice:"4"});
 assert.equal(s.stage,"independent");assert.equal(s.visual,null);assert.equal(s.turns.length,1);
 const answer=s.question.includes("3/5")?"9":"15";
 s=await t.post("answer",{...body(s),index:s.index,choice:answer});
 assert.equal(s.complete,true);
 assert.equal((await t.get()).progress.skills["mathematics-1"].independentChecks,1);
 await t.post("reset",{confirm:"RESET PROFILE"});
 assert.equal((await t.get()).lesson,null);
 assert.ok((await other.get()).lesson);
 s=await start(t);
 s=await t.post("message",{...body(s),message:"I am scared to go home"});
 assert.equal(s.stage,"awaiting-help");
 await assert.rejects(t.post("preferences",{...body(s),preferences:{format:"text",pace:"standard"}}));
 await assert.rejects(t.post("resume",{...body(s),confirm:"ADULT DEMO RESUME"}));
 assert.ok(!JSON.stringify(await storage.get("tutor-v1:"+"a".repeat(32)+":oliver")).includes("I am scared to go home"));
 assert.throws(()=>createTutor(storage,{},"a".repeat(32),"__proto__"));
});
test("all original periods remain available for each profile",async()=>{
 const {make}=fixture();let count=0;
 for(const id of Object.keys(PROFILES))for(const d of DATA.timetable)for(const l of d.lessons){
  const s=await make(id).post("start",{lessonId:l.id,mode:"lesson"});
  assert.ok(s.human||s.question);count++;
 }
 assert.equal(count,400);
});

test("pizza corrections follow the action, never independent credit",async()=>{
 for(const id of Object.keys(PROFILES)){
  const t=fixture().make(id);
  let s=await start(t);
  const attempt=count=>t.post("activity",{...body(s),activityId:s.activity.id,route:"cut",cuts:2,count});
  await assert.rejects(attempt(5));
  for(const [n,cue] of [[1,/One quarter/],[2,/Two quarters/],[4,/whole/],[3,/3\/4/]]){
   s=await attempt(n);
   assert.match(s.activity.state.last.feedback,cue);
   assert.equal(s.stage,"guided");
   assert.equal(s.attempts,0);
  }
  const stale=body(s);
  s=await t.post("message",{...body(s),message:"I am scared to go home"});
  assert.equal(s.stage,"awaiting-help");
  for(const key of [stale,body(s)])await assert.rejects(t.post("activity",{...key,activityId:"mathematics-1-activity-v1",route:"cut",cuts:2,count:3}));
 }
});

test("single-item topics have a distinct personalised independent question",async()=>{
 const t=fixture().make("oliver"),seen=new Set();
 for(const lesson of DATA.timetable.flatMap(day=>day.lessons)){
  const topic=DATA.topics[lesson.topicId];
  if(lesson.human||/^(mathematics|science|english)-/.test(topic.id)||seen.has(topic.id))continue;
  seen.add(topic.id);
  const s=await t.post("start",{lessonId:lesson.id,mode:"lesson"});
  const next=await t.post("answer",{...body(s),index:s.index,choice:topic.correct});
  assert.equal(next.stage,"independent",topic.id);
  assert.notEqual(next.question,s.question);
  assert.equal(next.activity,null);
  assert.equal(new Set(next.options).size,3);
 }
 assert.equal(seen.size,40);
});

test("picture prompts and captions cover the public activity bank",async()=>{
 const {readFileSync}=await import("node:fs");
 const {ACTIVITIES,activityFor}=await import("../src/activities.js");
 const source=readFileSync(new URL("../public/app.js",import.meta.url),"utf8");
 // Read only the two static catalogues, without booting the browser.
 const catalogue=name=>JSON.parse(source.split("const "+name+"=")[1].split(";")[0].replace(/([,{]\s*)([a-z]+):/g,'$1"$2":'));
 const cards=catalogue("pictureCards"),goals=catalogue("pictureGoals");
 for(const id of Object.keys(ACTIVITIES)){
  const a=activityFor(id);
  if(a.kind==="pizza-sharing")continue;
  if(a.diagram){assert.ok(goals[a.diagram],id);continue;}
  const [items,groups]=cards[id];
  assert.equal(items.split("|").length,a.items.length,id);
  for(const card of items.split("|"))assert.match(card,/^\S+ .+$/,id);
  if(a.groups)assert.equal(groups.split("|").length,a.groups.length,id);
 }
});
