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

import {ACTIVITIES} from "../src/activities.js";
const chatStart=(t,lessonId="d1-p1",mode="lesson")=>t.post("start",{lessonId,mode,flowVersion:1});
const chat=(t,s,message="I understand")=>t.post("message",{...body(s),message});
const goal=(t,s,choice)=>t.post("goal",{...body(s),index:s.index,choice});
const answer=(t,s,choice)=>t.post("answer",{...body(s),index:s.index,choice});
function practise(t,s,count=3){
 const id=s.flow.topic,a=ACTIVITIES[id];
 const input=a.kind==="pizza-sharing"?{route:"picture",cuts:0,count}:a.kind==="sort"?
  {placements:Object.fromEntries(a.items.map(x=>[x.id,x.group]))}:a.kind==="sequence"?{order:a.expected}:{values:a.expected};
 return t.post("activity",{...body(s),activityId:s.activity.id,...input});
}
test("conversation gates, draft-compatible help, stale turns, recovery and progress",async()=>{
 const {make}=fixture(),t=make("oliver");
 let s=await chatStart(t);
 assert.equal(s.flow.phase,"intro");assert.equal(s.question,null);
 await assert.rejects(answer(t,s,"4"));
 s=await chat(t,s,"I don’t understand");
 assert.equal(s.flow.diagram,true);
 s=await chat(t,s);assert.equal(s.flow.phase,"practice");
 s=await chat(t,s,"I don't understand that exercise");
 assert.equal(s.flow.phase,"practice");assert.match(s.turns.at(-1).text,/Tap/);
 s=await chat(t,s,"Show me a diagram");
 s=await chat(t,s,"shorter steps");
 assert.equal(s.preferences.format,"pictures");assert.equal(s.preferences.pace,"short");
 const stale=s;
 s=await practise(t,s,2);assert.match(s.turns.at(-1).text,/two quarters/);
 await assert.rejects(practise(t,stale));
 s=await practise(t,s);assert.equal(s.flow.phase,"reflect");
 s=await chat(t,s);assert.equal(s.flow.phase,"check");
 assert.equal(s.activity,null);assert.equal(s.visual,null);assert.equal(s.flow.example,null);
 await assert.rejects(goal(t,s,"made up"));await assert.rejects(answer(t,s,"4"));
 const first=s.index;
 s=await chat(t,s,"why");
 assert.equal(s.flow.phase,"practice");assert.equal(s.flow.passed,0);
 s=await chat(t,await practise(t,s));assert.notEqual(first,s.index);
 s=await goal(t,s,"1/6");assert.equal(s.flow.passed,1);
 const returned=(await make("oliver").get()).lesson;
 assert.equal(returned.flow.goal,1);
 assert.equal((await make("sophie").get()).lesson,null);
 assert.equal((await make("oliver","c".repeat(32)).get()).lesson,null);
 s=await chat(t,returned);s=await goal(t,s,"2");assert.equal(s.flow.phase,"pair");
 s=await goal(t,s,"4");s=await chat(t,s);s=await goal(t,s,"5/10");
 assert.equal(s.flow.goal,2);
 s=await chat(t,s);s=await answer(t,s,"4");
 assert.equal(s.flow.phase,"independent");assert.equal(s.flow.passed,2);
 const previous=s.index;
 s=await chat(t,s,"help");assert.equal(s.flow.phase,"apply");
 const keys={"fraction-standard-2":"9","fraction-independent":"15","fraction-foundation":"1/2","fraction-retry":"4/6","fraction-challenge":"35","fraction-transfer":"54"};
 s=await answer(t,s,keys[s.index]);assert.equal(s.flow.phase,"independent");assert.notEqual(s.index,previous);
 s=await answer(t,s,keys[s.index]);assert.equal(s.flow.phase,"complete");assert.equal(s.flow.passed,3);
 assert.equal((await t.get()).progress.goals[0].passed,3);
 const revision=await chatStart(t,"d1-p1","revision");
 assert.equal(revision.flow.passed,0);
 assert.equal((await chatStart(t)).flow.passed,3);
});
test("conversation exhaustion, break and welfare block unsupported advancement",async()=>{
 const t=fixture().make("jacob");
 let s=await chat(t,await chatStart(t));
 s=await chat(t,s,"take a break");assert.equal(s.stage,"paused");
 s=await t.post("resume",{...body(s),confirm:"ADULT DEMO RESUME"});
 for(const wrong of ["5/2","6/1"]){
  s=await chat(t,await practise(t,s));s=await goal(t,s,wrong);
 }
 assert.equal(s.flow.phase,"review");assert.equal(s.complete,false);
 await assert.rejects(answer(t,s,"4"));
 s=await chat(t,s,"I understand but I am scared to go home");
 assert.equal(s.stage,"awaiting-help");assert.equal(s.activity,null);
 await assert.rejects(chatStart(t,"d1-p2"));
 await assert.rejects(chat(t,s));
});
test("conversation covers all periods, all activity types and supervised PE",async()=>{
 const t=fixture().make("amelia");let count=0;
 for(const l of DATA.timetable.flatMap(day=>day.lessons)){
  let s=await chatStart(t,l.id);count++;
  if(l.human){assert.ok(s.human);assert.equal(s.flow,undefined);continue;}
  assert.equal(s.flow.phase,"intro");s=await chat(t,s);
  assert.equal(s.flow.phase,"practice");s=await practise(t,s);
  assert.equal(s.flow.phase,"reflect");s=await chat(t,s);
  assert.equal(s.flow.phase,"check");assert.equal(s.options.length,3);
  assert.equal(s.flow.passed,0);assert.equal(s.correct,0);
 }
 assert.equal(count,100);
});
test("an existing answered lesson retains its engine item and its saved evidence",async()=>{
 const t=fixture().make("oliver");
 let s=await start(t);s=await answer(t,s,"4");
 const upgraded=await chatStart(t);
 assert.equal(upgraded.index,s.index);assert.equal(upgraded.stage,"independent");
 assert.equal(upgraded.flow.legacy,true);assert.equal(upgraded.attempts,1);
});
test("revision completes separately and a failed check gets a new item",async()=>{
 const {make}=fixture(),t=make("oliver");
 const lesson=await chatStart(t,"d1-p3");
 let s=await chatStart(t,"d1-p3","revision");
 const practice=async s=>chat(t,await practise(t,s));
 s=await practice(await chat(t,s));
 const old=s.index;
 s=await goal(t,s,"Nucleus");
 assert.equal(s.flow.passed,0);
 s=await practice(s);
 assert.notEqual(s.index,old);
 s=await goal(t,s,"Cytoplasm");
 assert.equal(s.flow.passed,1);
 s=await chat(t,s);
 for(let n=0;n<2;n++)s=await answer(t,s,s.question.includes("controls")?"Cell membrane":"Nucleus");
 assert.ok(s.complete);assert.equal(s.flow.passed,2);
 const original=await chatStart(t,"d1-p3");
 assert.equal(original.flow.passed,lesson.flow.passed);
 assert.equal(original.flow.phase,"intro");
 assert.equal((await chatStart(t,"d1-p3","revision")).flow.passed,2);
 await t.post("reset",{confirm:"RESET PROFILE"});
 assert.deepEqual((await t.get()).progress.goals,[]);
});
