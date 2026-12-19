import test from "node:test";
import assert from "node:assert/strict";
import {validateFutureTurn,markFutureExercise,createFutureTurn} from "../src/future-teacher.js";
const fixture={"text":"Imagine a chocolate bar divided into six equal pieces.","diagram":{"kind":"bar","parts":6,"selected":2,"label":"Chocolate bar"},"exercise":{"kind":"fraction-selected","numerator":2,"denominator":6}};
const ports={authorise:async()=>true,reserve:async()=>true,screen:async()=>"SAFE",generate:async()=>fixture,verify:async()=>true};
const ctx={"objectiveId":"mathematics-1","message":"Can you explain with chocolate?"};
test("dynamic fractions: diagram bounds and equivalent marking",()=>{const t=validateFutureTurn(fixture);assert.equal(t.diagram.parts,6);assert.equal(markFutureExercise(t.exercise,"1/3"),true);assert.equal(markFutureExercise(t.exercise,"2/5"),false);assert.throws(()=>validateFutureTurn({...fixture,diagram:{...fixture.diagram,selected:7}}));assert.throws(()=>validateFutureTurn({...fixture,text:"<script>"}));});
test("approved turn hides answer key",async()=>{const r=await createFutureTurn(ports,ctx);assert.equal(r.privateExercise.answer,"2/6");assert.equal(Object.hasOwn(r.publicTurn.exercise,"answer"),false);});
test("fail closed without authorisation, quota, input/output screening or academic approval",async()=>{for(const p of [{authorise:async()=>false},{reserve:async()=>false},{screen:async()=>"UNSAFE"},{verify:async()=>false},{screen:async(k)=>k==="input"?"SAFE":"UNSAFE"}])await assert.rejects(createFutureTurn({...ports,...p},ctx));await assert.rejects(createFutureTurn(ports,{...ctx,objectiveId:"science-1"}));});
