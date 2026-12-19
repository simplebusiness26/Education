import test from "node:test";
import assert from "node:assert/strict";
import {makeModelProvider,expandModelScene} from "../src/providers.mjs";
import {checkedWhiteboard} from "../src/core.mjs";
import {validateActivity} from "../../prototype/public/investigation.mjs";

const scope={generative:true,whiteboardVersion:1,autonomous:true,stage:"guided",
 sources:[{id:"approved-source",excerpt:"Synthetic benchmark excerpt"}]};
const readPrompt=async options=>{
 let prompt;
 const provider=makeModelProvider(async(_model,args)=>{
  prompt=args.messages[0].content;
  return {response:{text:"Synthetic shape test",sourceIds:["approved-source"],diagram:null,activity:null,exercise:null}};
 },"@cf/openai/gpt-oss-20b");
 await provider.teach({...scope,...options});
 const example=JSON.parse(prompt.split("Example of shape only: ")[1].split(" Write your own content:")[0]);
 return {prompt,example};
};
test("guided wire example uses the real source ID and legal scene keys",async()=>{
 const {example}=await readPrompt({});
 assert.deepEqual(Object.keys(example),["text","sourceIds","diagram","exercise","activity"]);
 assert.deepEqual(example.sourceIds,["approved-source"]);
 assert.equal(checkedWhiteboard(expandModelScene(example.diagram)).version,1);
 assert.equal(example.exercise,null);
 assert.equal(example.activity,null);
});
test("retained task wire output cannot suggest a replacement exercise",async()=>{
 const {prompt,example}=await readPrompt({retainQuestion:true,retryFormat:true});
 assert.equal(example.exercise,null);
 assert.equal(example.activity,null);
 assert.match(prompt,/leave the old question unanswered/);
 assert.match(prompt,/all keys and exact value types/);
});
test("independent wire output keeps visuals out and requires a fresh question",async()=>{
 const {prompt,example}=await readPrompt({stage:"independent"});
 assert.equal(example.diagram,null);
 assert.equal(example.activity,null);
 assert.equal(example.exercise.kind,"choice");
 assert.match(prompt,/never a model-keyed numeric choice/);
});
test("explicit visual intent gets compact geometry while retained tasks stay locked",async()=>{
 const {prompt,example}=await readPrompt({retainQuestion:true,pupilMessage:"Please show a different labelled diagram."});
 assert.match(prompt,/The pupil asked for a visual/);
 assert.equal(example.exercise,null);
 assert.doesNotMatch((await readPrompt({pupilMessage:"Please explain without a diagram"})).prompt,/The pupil asked for a visual/);
 assert.match((await readPrompt({pupilMessage:"Start a new investigation"})).prompt,/uniquely reachable coordinate/);
});
test("academic prompt distinguishes a dialogue from an assessment without skipping review",async()=>{
 let p;
 const model=makeModelProvider(async(_model,args)=>{p=args.messages[0].content;return {response:"REJECT"};},"@cf/openai/gpt-oss-20b");
 assert.equal(await model.verify(scope),"REJECT");
 assert.match(p,/dialogue turn is legitimate with no exercise/);
 assert.match(p,/target is reachable and unique/);
 assert.match(p,/unsupported facts, inappropriate content or uncertain correctness/);
 assert.match(p,/Return exactly PASS or REJECT/);
});
test("investigation wire example has a valid typed control and in-bounds geometry",async()=>{
 const {example}=await readPrompt({pupilMessage:"Start a new investigation"});
 const model=makeModelProvider(async()=>({response:example}),"@cf/openai/gpt-oss-20b");
 const converted=await model.teach(scope),activity=validateActivity(converted.activity);
 assert.equal(converted.diagram,null);
 assert.equal(activity.bindings.length,1);
 assert.deepEqual(converted.exercise.target,{n:3});
 for(const mod of [{goal:[1,2]},{goal:[3,2]},{move:[1,"x",19]},{control:["quantity",0,2,1,0]},{goal:[2,4]}]){
  const bad=makeModelProvider(async()=>({response:{...example,activity:{...example.activity,...mod}}}),"@cf/openai/gpt-oss-20b");
  await assert.rejects(bad.teach(scope),SyntaxError);
 }
});

test("compact transport cannot bypass bounds or smuggle markup and extras",async()=>{
 const {example:{diagram}}=await readPrompt({});
 assert.throws(()=>expandModelScene({...diagram,script:"attacker"}));
 assert.throws(()=>expandModelScene({...diagram,marks:[["rect",20,30,80,48,"bad"]]}));
 assert.throws(()=>checkedWhiteboard(expandModelScene({...diagram,marks:[["rect",359,179,80,48]]})));
 assert.throws(()=>checkedWhiteboard(expandModelScene({...diagram,marks:[["text",24,25,"<img>"]]})));
 const model=makeModelProvider(async()=>({response:{text:"Fixture",sourceIds:["approved-source"],diagram,exercise:null,activity:null}}),"@cf/openai/gpt-oss-20b");
 assert.deepEqual((await model.teach(scope)).diagram,expandModelScene(diagram));
});

test("investigation request separates an observable task from its private answer",async()=>{
 const {prompt}=await readPrompt({pupilMessage:"Start a new investigation"});
 assert.match(prompt,/server derives the private answer; do not output it/);
 assert.doesNotMatch(prompt,/Guided investigation: diagram null, activity/);
 assert.match(prompt,/diagram and exercise siblings are explicitly null/);
 assert.match(prompt,/uniquely reachable coordinate different from the initial mark/);
 assert.match(prompt,/Invented measurements must be explicitly illustrative/);
});

test("only the guided GPT-OSS autonomous generation requests JSON object mode",async()=>{
 let sent;
 const p=makeModelProvider(async(_m,args)=>{sent=args;return {response:{text:"Synthetic",sourceIds:["approved-source"],diagram:null,exercise:null,activity:null}};},"@cf/openai/gpt-oss-20b");
 await p.teach(scope);assert.deepEqual(sent.response_format,{type:"json_object"});
 await p.teach({...scope,stage:"independent"});assert.equal(sent.response_format,undefined);
});

test("indexed activity preserves the authored plot and clips only unreachable tail",async()=>{
 const {example}=await readPrompt({pupilMessage:"Start a new investigation"});
 const mod=structuredClone(example);mod.activity.control=["quantity",0,1,20];mod.activity.goal=[2,2];
 const model=makeModelProvider(async()=>({response:mod}),"@cf/openai/gpt-oss-20b");
 const converted=await model.teach(scope);
 validateActivity(converted.activity);
 assert.deepEqual(converted.exercise.target,{n:2});
 assert.equal(converted.activity.controls[0].max,10);
});

test("a history timeline uses grounded or explicitly hypothetical dates without giving a retained answer",async()=>{
 const {prompt,example}=await readPrompt({subject:"History",pupilMessage:"Can you show a different example as a simple labelled timeline?",retainQuestion:true});
 assert.match(prompt,/clearly hypothetical practice example/);assert.match(prompt,/in increasing order/);
 assert.match(prompt,/Use different dates from any retained task/);assert.equal(example.exercise,null);
});

test("V2 guided visual help offers valid semantic examples without unlocking the task",async()=>{
 const {semantic}=await import("../../prototype/public/semantic.mjs");
 for(const [subject,objectiveId,kind] of [["Mathematics","mathematics-1","fraction"],["Science","science-1","structure"],["Geography","geography-1","map"],["History","history-1","timeline"],["English","english-1","flow"]]){
  const {prompt,example}=await readPrompt({subject,objectiveId,lessonPlan:{focus:"concept"},retainQuestion:true,pupilMessage:"Show a different labelled diagram without changing my question."});
  assert.equal(semantic(example.diagram).version,2);
  assert.equal(example.diagram.panels[0].kind,kind);
  assert.equal(example.exercise,null);
  assert.equal(example.activity,null);
  assert.match(prompt,/Return a non-null semantic diagram with version 2/);
 }
});

test("V2 independent fraction concepts request JSON and a server-marked exercise without a visual or answer",async()=>{
 const {autonomousTurn}=await import("../src/autonomous.mjs");
 const context={stage:"independent",lessonPlan:{focus:"concept"},subject:"Mathematics",objectiveId:"mathematics-1"};
 const {example}=await readPrompt(context);
 let sent;
 const p=makeModelProvider(async(_model,args)=>{sent=args;return {response:example};},"@cf/openai/gpt-oss-20b");
 const actual=await p.teach({...scope,...context});
 assert.deepEqual(sent.response_format,{type:"json_object"});
 assert.equal(actual.diagram,null);
 assert.equal(actual.activity,null);
 assert.deepEqual(Object.keys(actual.exercise).sort(),["bottom","factor","kind","top"]);
 const result=autonomousTurn(actual,{sources:scope.sources},{stage:"independent"},null,checkedWhiteboard);
 assert.equal(result.question.answer,6);
 assert.match(result.question.prompt,/2\/7 = \?\/21/);
});

test("targeted V2 fractions and diagrams have no contradictory legacy wire examples",async()=>{
 const m=await readPrompt({lessonPlan:{focus:"concept"},objectiveId:"mathematics-1",stage:"independent"});
 assert.match(m.prompt,/no other exercise shape is valid for this call/);
 assert.doesNotMatch(m.prompt,/Independent requires a new choice|Guided investigation|Scene \(c1\): exact keys/);
 const v=await readPrompt({lessonPlan:{focus:"concept"},subject:"Science",pupilMessage:"Could you show a labelled diagram?",retainQuestion:true});
 assert.match(v.prompt,/diagram object has exactly version and panels/);
 assert.doesNotMatch(v.prompt,/Scene \(c1\): exact keys|Guided investigation:/);
 assert.equal(v.example.diagram.version,2);
});

test("semantic visual explanations stay within the existing student text limit without exposing an answer",async()=>{
 const {prompt,example}=await readPrompt({subject:"Science",objectiveId:"science-1",lessonPlan:{focus:"concept"},pupilMessage:"Use a labelled diagram.",retainQuestion:true});
 assert.match(prompt,/180–300 characters/);
 assert.match(prompt,/Hard maximum: 600 characters for text/);
 assert.match(prompt,/rewrite it shorter before returning JSON/);
 assert.match(prompt,/exactly one supplied source ID/);
 assert.match(prompt,/No line breaks, tabs, lists, numbering or question/);
 assert.doesNotMatch(prompt,/numbered working and one clear question|Ask for recall or ask a precise diagnostic/);
 assert.match(prompt,/do not reuse the wording or options of that question/);
 assert.equal(example.diagram.version,2);
 assert.equal(example.exercise,null);
});
test("the independent fractions transfer wire uses an unfamiliar contextual computed question",async()=>{
 const {prompt,example}=await readPrompt({subject:"Mathematics",objectiveId:"mathematics-1",stage:"independent",lessonPlan:{focus:"transfer"}});
 assert.match(prompt,/unfamiliar practical setting/);
 assert.match(prompt,/enter the answer and show working/);
 assert.match(prompt,/make every numeric operand appear as a digit in the story exactly once/);
 assert.match(prompt,/put all story details in exercise\.situation/);
 assert.deepEqual(Object.keys(example.exercise).sort(),["expression","kind","situation"]);
 assert.equal(example.exercise.kind,"calculation");
 assert.equal(example.diagram,null);
 assert.equal(example.activity,null);
 assert.doesNotMatch(prompt,/never a model-keyed numeric choice/);
});

test("academic checks distinguish a symbolic first fraction concept from contextual transfer",async()=>{
 let prompt;
 const provider=makeModelProvider(async(_m,args)=>{prompt=args.messages[0].content;return {response:"REJECT"};},"@cf/openai/gpt-oss-20b");
 const context={...scope,subject:"Mathematics",objectiveId:"mathematics-1",stage:"independent",lessonPlan:{focus:"concept"},candidate:{question:{scale:[2,7,3]}}};
 assert.equal(await provider.verify(context),"REJECT");
 assert.match(prompt,/symbolic concept check, not the later transfer check/);
 assert.match(prompt,/Reject any hints, arithmetic error, recycled question or disclosed answer/);
 assert.match(prompt,/Return exactly PASS or REJECT/);
 await provider.verify({...context,lessonPlan:{focus:"transfer"}});
 assert.doesNotMatch(prompt,/symbolic concept check, not the later transfer check/);
 assert.match(prompt,/parse candidate\.question\.formula as a JSON prefix array/);
 assert.match(prompt,/reviewer-only metadata, not a pupil-facing leak/);
 assert.match(prompt,/not a bare computation/);
});

test("an explicit guided Science practice request supplies one graded choice without revealing its answer",async()=>{
 const options={subject:"Science",objectiveId:"science-1",lessonPlan:{focus:"concept"},pupilMessage:"Give me a new question."};
 const {prompt,example}=await readPrompt(options);
 assert.match(prompt,/one fresh, short, curriculum-grounded guided practice question/);
 assert.match(prompt,/do not reveal the answer in the pupil-visible text/);
 assert.equal(example.exercise.kind,"choice");
 assert.equal(example.diagram,null);
 assert.equal(example.activity,null);
 assert.equal((await readPrompt({...options,retainQuestion:true})).example.exercise,null);
});


test("a retained visual retry repairs overlap without receiving a private answer",async()=>{
 const {prompt,example}=await readPrompt({subject:"Science",objectiveId:"science-1",lessonPlan:{focus:"concept"},pupilMessage:"Use a labelled diagram.",retainQuestion:true,retryFormat:true,validationCheck:"retained-answer-overlap"});
 assert.match(prompt,/Do not guess or name any answer option/);
 assert.match(prompt,/analogy from a different setting/);
 assert.equal(example.exercise,null);
 assert.equal(example.activity,null);
});

test("retained diagram validation reports a private reason code without weakening the answer guard",async()=>{
 const {autonomousTurn}=await import("../src/autonomous.mjs");
 const scope={sources:[{id:"ref"}]},state={stage:"guided"};
 const held={id:"locked",type:"choice",prompt:"Which name is used in the original activity?",answer:"Plasma",options:["Plasma","Steam"]};
 const v={text:"Compare a suitcase that contains a smaller zipped bag.",sourceIds:["ref"],diagram:{version:2,panels:[{kind:"structure",data:["Suitcase","Small bag"]}]},exercise:null,activity:null};
 const good=autonomousTurn(v,scope,state,held,()=>{throw Error("unexpected primitive call")});
 assert.equal(good.question,held);
 assert.equal(good.diagram.version,2);
 assert.throws(()=>autonomousTurn({...v,text:"The answer is plasma."},scope,state,held),e=>e.code==="INVALID_GENERATED_TURN"&&e.validationCheck==="retained-answer-overlap"&&!JSON.stringify(e).includes("plasma"));
 assert.throws(()=>autonomousTurn({...v,exercise:{}},scope,state,held),e=>e.code==="INVALID_GENERATED_TURN"&&e.validationCheck==="retained-siblings");
});
