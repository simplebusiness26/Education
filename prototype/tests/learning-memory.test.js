import test from "node:test";
import assert from "node:assert/strict";
import {memory,preferences,change,recordAttempt,recommendation} from "../src/learning-memory.js";
import {DATA} from "../src/curriculum.js";
import {PROFILES} from "../src/profiles.js";
const p=PROFILES.oliver, maths=DATA.topics["mathematics-1"],history=DATA.topics["history-2"];
test("migration, individual fields, scopes, temporary changes and correction",()=>{
 const b={preferences:{format:"worked",pace:"structured"},core:{revision:7}};
 assert.equal(preferences(b,maths).format,"worked");assert.equal(memory(b).attempts.length,0);
 change(b,maths,"Always use pictures in maths",p);
 change(b,history,"I prefer short steps for history",p);
 change(b,history,"show me pictures",p);
 assert.equal(memory(b).subjects.History.format,undefined);
 change(b,history,"remember that",p);
 const restored=structuredClone(b);
 assert.equal(preferences(restored,history).format,"pictures");
 assert.equal(preferences(restored,history).pace,"short");
 assert.equal(preferences(restored,maths).pace,"structured");
 change(restored,history,"Always use audio and text with step by step support for this topic",p);
 assert.deepEqual(preferences(restored,history).methods,["spoken","text"]);
 assert.equal(preferences(restored,DATA.topics["history-1"]).format,"pictures");
 change(restored,history,"forget this topic",p);
 change(restored,history,"Just for now use text and slow down",p);
 assert.equal(preferences(restored,history).format,"text");
 memory(restored).temporary={};
 assert.equal(preferences(restored,history).format,"pictures");
 change(restored,history,"reset history",p);
 assert.equal(preferences(restored,history).format,"worked");
 assert.equal(preferences(restored,maths).format,"pictures");
 assert.equal(restored.core.revision,7);
});
test("assistance and immediate success cannot imply retained effectiveness",()=>{
 const b={preferences:p.preferences};
 for(let i=0;i<6;i++)recordAttempt(b,maths,{correct:true,independent:true,assisted:i<2,delayed:i<2},i);
 assert.equal(recommendation(b,maths),null);
 recordAttempt(b,maths,{correct:false,independent:true,assisted:false,delayed:true},90000000);
 assert.match(recommendation(b,maths),/4 of 5/);
});

test("casual help stays temporary until a pupil explicitly saves it",()=>{
 const b={preferences:{format:"worked",pace:"structured"},core:{revision:7}};
 change(b,maths,"Always use audio in maths",p);
 for(const msg of ["Use pictures instead","I don't understand. Please use pictures"]){
  assert.match(change(b,history,msg,p),/try that now/);
  assert.equal(preferences(b,history).format,"pictures");
  assert.equal(memory(b).subjects.History?.format,undefined);
 }
 assert.equal(change(b,history,"Don't use pictures instead",p),null);
 assert.equal(change(b,history,"Remember that for History",p),"Saved for History.");
 const restored=structuredClone(b);
 assert.equal(preferences(restored,history).format,"pictures");
 assert.equal(preferences(restored,maths).format,"spoken");
});
