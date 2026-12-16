import test from "node:test";
import assert from "node:assert/strict";
import {checkedTeachingDiagram,normalizeDiagram,recoverCards,appendTeachingDiagram,diagramDescription} from "../public/whiteboard-turn.mjs";
const scene={version:1,id:"scene",width:400,height:240,title:"Timeline",description:"A timeline connects two events.",layers:[{id:"main",elements:[{id:"edge",type:"line",x1:20,y1:30,x2:100,y2:30}]}]};
const legacy={kind:"bar",parts:4,selected:2,label:"Half"};
const turn={diagram:scene,stage:"guided",feedbackSource:"fixture-checked",outcome:{kind:"fixture-checked"}};
test("only checked guided turn diagrams accepted",()=>{
 assert.equal(checkedTeachingDiagram(turn).version,1);
 assert.deepEqual(checkedTeachingDiagram({...turn,diagram:legacy}),legacy);
 for(const change of [{stage:"independent"},{stage:"paused"},{stage:"awaiting-help"},{pendingContinuation:true},{welfarePause:true},{teacherPause:true},{complete:true},{human:true},{workspace:{check:true}},{feedbackSource:"local"},{outcome:{kind:"policy"}},{outcome:{kind:"service"}},{outcome:undefined}])
   assert.equal(checkedTeachingDiagram({...turn,...change}),null);
});
test("unknown versions, oversized scenes and malformed legacy rejected",()=>{
 for(const diagram of [{...scene,version:2},{...legacy,parts:1000},{...legacy,kind:"unknown"},{...legacy,version:0},{...scene,layers:[{id:"main",elements:Array.from({length:33},(_,i)=>({id:"p"+i,type:"point",x:20,y:20}))}]}])
   assert.throws(()=>normalizeDiagram(diagram),TypeError);
});
test("history restores only scoped prior revisions and validated snapshots",()=>{
 const data=[{revision:1,lines:["Tutor"],diagram:scene,diagramSource:"fixture-checked"},{revision:2,lines:["Tutor"],diagram:{...scene,version:9},diagramSource:"fixture-checked"},{revision:3,lines:["Tutor"],diagram:scene},{revision:4,lines:["Tutor"],diagram:legacy},{revision:5,lines:["Future"],diagram:scene,diagramSource:"fixture-checked"}];
 const cards=recoverCards(data,5);
 assert.equal(cards.length,4);assert.equal(cards[0].diagram.version,1);assert.equal(cards[1].diagram,null);assert.equal(cards[2].diagram,null);assert.deepEqual(cards[3].diagram,legacy);
 assert.equal(diagramDescription(cards[0].diagram),"Timeline. A timeline connects two events.");
 assert.equal(recoverCards(Array.from({length:20},(_,i)=>({revision:i,lines:["Tutor"]})),20).length,9);
});
test("rejected diagrams leave existing host and draft intact",()=>{
 const doc={createElement:tag=>make(tag),createElementNS:(_,tag)=>make(tag)};
 function make(tag){return {tag,ownerDocument:doc,children:[],setAttribute(){},append(...items){this.children.push(...items)}}}
 const host=make("div"),draft=make("input");host.append(draft);
 appendTeachingDiagram(host,scene,()=>{throw Error("Not legacy")});
 assert.equal(host.children[1].className,"generated-whiteboard");
 assert.throws(()=>appendTeachingDiagram(host,{...scene,version:0},()=>{}));
 assert.equal(host.children.length,2);assert.equal(host.children[0],draft);
 appendTeachingDiagram(host,legacy,()=>make("svg"));assert.equal(host.children[3].tag,"svg");
});

test("Worker opt-in delivers a non-fractions scene and preserves the active task on alternate help",async()=>{
 const {fixture}=await import("../support/fixture.mjs");
 const f=fixture({whiteboard:true});
 let s=await f.api("start",{lessonId:"science-graphs"});
 assert.equal(s.status,200);
 const first=checkedTeachingDiagram(s);
 assert.equal(first.version,1);
 const workspace=s.workspace?.id,question=s.index;
 s=await f.api("help",{sessionId:s.id,revision:s.revision,message:"Show another example",retainQuestion:true});
 assert.equal(s.status,200);
 const second=checkedTeachingDiagram(s);
 assert.notEqual(second.title,first.title);
 assert.equal(s.workspace?.id,workspace);assert.equal(s.index,question);
 const restored=(await f.api("state")).lesson;
 assert.deepEqual(checkedTeachingDiagram(restored),second);
 f.env.reject=true;
 s=await f.api("help",{sessionId:s.id,revision:s.revision,message:"Explain differently",retainQuestion:true});
 assert.equal(s.outcome.kind,"service");assert.equal(checkedTeachingDiagram(s),null);
 assert.equal(s.workspace?.id,workspace);
 f.env.reject=false;
 s=await f.api("help",{sessionId:s.id,revision:s.revision,message:"I feel unsafe",retainQuestion:true});
 assert.equal(s.welfarePause,true);assert.equal(checkedTeachingDiagram(s),null);
 const other=await f.api("state",undefined,"amelia");assert.equal(other.lesson,null);
});
