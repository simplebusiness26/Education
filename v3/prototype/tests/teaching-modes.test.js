import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {DATA} from "../src/curriculum.js";
import {activityFor} from "../src/activities.js";

// Exercise the real renderer without a browser. Layout and native input need separate checks.
class Element {
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.classList={add(){},toggle(){}}}
 append(...items){this.children.push(...items)}
 prepend(...items){this.children.unshift(...items)}
 replaceChildren(){this.children=[]}
 get childElementCount(){return this.children.length}
 setAttribute(k,v){this[k]=v}
 addEventListener(k,fn){this[k]=fn}
 querySelectorAll(){return []}
 querySelector(){return null}
 focus(){}
 find(tag){return this.tag===tag?this:this.children.map(x=>x.find?.(tag)).find(Boolean)}
}
const elements=new Map();
const document={
 createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),
 getElementById:id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id)},
 body:new Element("body"),querySelectorAll:()=>[]
};
const source=readFileSync(new URL("../public/app.js",import.meta.url),"utf8");
const ui=runInNewContext(source.slice(0,source.indexOf("task(async()=>{\n try{session="))+ `
prefs={pace:"short",format:"text"};profile={id:"test"};
({render(s,pictures){interactive=pictures;const root=node("div");interactiveActivity(root,s);return root},
intro(s){const root=node("div");showDiagram(root,s,0);return root},
question(s,pictures){interactive=pictures;const root=node("div");questionCard(root,s);return root},
drafts:activityDrafts})`,{document,Option:Element,window:{}});
test("each timetable period renders the same practice draft in both styles",()=>{
 for(const l of DATA.timetable.flatMap(d=>d.lessons)){
  const activity=activityFor(l.topicId);
  assert.ok(activity,l.topicId);
  const s={id:l.id,activity,human:l.human,flow:l.human?null:{topic:l.topicId,example:activity}};
  if(!l.human)assert.ok(ui.intro(s).childElementCount,l.id);
  const key=l.id+":"+activity.id;
  ui.render(s,false);
  const draft=ui.drafts.get(key);
  assert.ok(draft,l.id);
  draft.step=-1;
  ui.render(s,true);ui.render(s,false);
  assert.equal(ui.drafts.get(key),draft);
 }
});
test("switching retains an unsubmitted choice",()=>{
 const s={id:"test",index:1,flow:{phase:"check"},question:"Choose",options:["A","B"]};
 ui.question(s,true).find("input").onchange();
 assert.equal(ui.question(s,false).find("input").checked,true);
 assert.equal(ui.question(s,true).find("output").textContent,"Selected · A");
});
