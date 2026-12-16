import test from "node:test";
import assert from "node:assert/strict";
import {turn} from "../support/turn-fixture.mjs";
import {mountActivity} from "../public/activity-view.mjs";
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.ownerDocument=globalThis.document}
 setAttribute(k,v){this[k]=v}
 append(...args){this.children.push(...args)}
 replaceChildren(){this.children=[]}
 querySelectorAll(tag){return this.children.flatMap(c=>[...(c.tag===tag?[c]:[]),...c.querySelectorAll(tag)])}
 querySelector(tag){return this.querySelectorAll(tag)[0]}
 focus(){this.focused=true}
}
test("DOM component updates graph, preserves unsaved work only within scope and sends typed states",()=>{
 const storage=new Map();
 globalThis.sessionStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 globalThis.document={createElement:t=>new Element(t),createElementNS:(_,t)=>new Element(t)};
 try{
  const lesson={activity:{id:"test",spec:turn({usedPrompts:[]}).activity,state:{t:0},savedRevision:0}};
  let sent;
  function mount(scope){
   const host=new Element("div");mountActivity(host,lesson,scope,x=>sent=x);return host;
  }
  const root=mount("oliver"),input=root.querySelector("input");
  assert.equal(input.type,"range");input.value="3";input.oninput();
  assert.equal(root.querySelector("circle").cx,"160");
  assert.equal(mount("oliver").querySelector("input").value,3);
  assert.equal(mount("amelia").querySelector("input").value,0);
  root.querySelectorAll("button").at(-1).onclick();
  assert.deepEqual(sent.payload,{t:3});assert.equal(sent.action,"submit");
  lesson.activity.savedRevision=2;assert.equal(mount("oliver").querySelector("input").value,0);
  lesson.activity.spec.version=55;assert.throws(()=>mount("oliver"));
 }finally{delete globalThis.document;delete globalThis.sessionStorage}
});
