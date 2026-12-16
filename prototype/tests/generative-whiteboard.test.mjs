import test from "node:test";
import assert from "node:assert/strict";
import {validateWhiteboard,renderWhiteboard,LIMITS} from "../public/generative-whiteboard.mjs";
const board=(elements=[{id:"edge",type:"line",x1:20,y1:30,x2:100,y2:30}])=>({version:1,id:"scene",width:400,height:240,title:"A diagram",description:"A line connects two points.",layers:[{id:"main",elements}]});
test("subject neutral compositions validate",()=>{
  const elements=[{id:"a",type:"arrow",x1:30,y1:180,x2:30,y2:40},{id:"b",type:"path",points:[[30,180],[100,100],[180,70]]},{id:"c",type:"circle",cx:250,cy:90,r:20},{id:"d",type:"rect",x:290,y:50,width:30,height:60},{id:"e",type:"text",x:130,y:200,text:"x² + y²",anchor:"middle"},{id:"f",type:"point",x:100,y:100}];
  assert.equal(validateWhiteboard(board(elements)).layers[0].elements.length,6);
});
test("unknown versions, unsupported keys and unsafe paint rejected",()=>{
  for(const d of [{...board(),version:2},{...board(),url:"https://example.com"},{...board(),onload:"alert(1)"},board([{id:"a",type:"image",url:"https://example.com"}]),board([{id:"a",type:"line",x1:1,y1:2,x2:3,y2:4,stroke:"url(https://example.com)"}]),board([{id:"a",type:"text",x:10,y:10,text:"hello",onload:"alert(1)"}])])assert.throws(()=>validateWhiteboard(d),TypeError);
});
test("nonfinite and out of bounds geometry, duplicates and point budgets rejected",()=>{
  const line=board().layers[0].elements[0];
  for(const d of [board([{...line,x2:Infinity}]),board([{...line,x2:401}]),board([line,line]),board([{id:"a",type:"circle",cx:5,cy:10,r:6}]),board(Array.from({length:LIMITS.elements+1},(_,i)=>({...line,id:"e"+i}))),board(Array.from({length:8},(_,i)=>({id:"p"+i,type:"path",points:Array.from({length:80},()=>[10,10])})))])assert.throws(()=>validateWhiteboard(d),TypeError);
});
test("normalization does not mutate source",()=>{const d=board();const before=JSON.stringify(d);const v=validateWhiteboard(d);assert.equal(JSON.stringify(d),before);assert.equal(v.layers[0].elements[0].stroke,"ink");});
function fakeHost(){
 const doc={createElement:tag=>node(tag),createElementNS:(_,tag)=>node(tag)};
 function node(tag){return {tag,ownerDocument:doc,children:[],attrs:{},textContent:"",setAttribute(k,v){this.attrs[k]=v},append(...v){this.children.push(...v)}};}
 return node("div");
}
test("renderer uses text nodes and preserves previous turns/drafts on rejection",()=>{
 const host=fakeHost();const draft={draft:"my answer"};host.append(draft);
 const literal="<script>alert(1)</script>";const first=renderWhiteboard(host,board([{id:"label",type:"text",x:12,y:30,text:literal}]));
 assert.equal(first.children[0].children[1].children[0].textContent,literal);
 assert.equal(first.children[0].attrs.role,"img");
 assert.equal(first.children[0].attrs["aria-label"],"A diagram: A line connects two points.");
 assert.equal(first.children[1].attrs["aria-hidden"],"true");
 assert.equal(first.children[1].children[1].textContent,"A line connects two points.");
 assert.throws(()=>renderWhiteboard(host,{...board(),version:99}),TypeError);assert.equal(host.children.length,2);
 renderWhiteboard(host,board());assert.equal(host.children.length,3);assert.equal(host.children[0],draft);
});
test("control characters and overlong labels rejected",()=>{
 assert.throws(()=>validateWhiteboard({...board(),description:"a\u0000b"}),TypeError);
 assert.throws(()=>validateWhiteboard({...board(),title:"x".repeat(LIMITS.text+1)}),TypeError);
});
