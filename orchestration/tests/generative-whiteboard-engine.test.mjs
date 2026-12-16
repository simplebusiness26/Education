import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {checkedWhiteboard,createOrchestrator,initialState} from "../src/core.mjs";
import {makeModelProvider} from "../src/providers.mjs";
const scene={version:1,id:"scene",width:400,height:240,title:"Evaporation",description:"Water particles leave the surface as vapour.",layers:[{id:"main",elements:[{id:"water",type:"rect",x:20,y:130,width:360,height:90,fill:"blue"},{id:"rise",type:"arrow",x1:180,y1:130,x2:180,y2:60},{id:"label",type:"text",x:180,y:40,text:"Water vapour",anchor:"middle"}]}]};
const objective={id:"science-new",schoolId:"school",version:"v1",approved:true,subject:"Science",title:"Changes of state",sources:[{id:"ref",version:"v1",licence:"demo",excerpt:"Evaporation changes liquid to gas; condensation changes gas to liquid."}],fallback:"Review changes of state.",questions:[{id:"q1",type:"choice",prompt:"What changes gas to liquid?",options:["Condensation","Evaporation","Melting"],answer:"Condensation",difficulty:2,hint:"Think of cooling."}]};
const fixture=(opts={})=>{
 let state=initialState(),reviewed=[],screened=[],calls=0;
 const teach=async c=>{calls++;return {text:calls===1?"Water can become vapour.":"Look at the rising particles in this new example.",sourceIds:["ref"],diagram:opts.bad?{...scene,version:2}:scene,exercise:{kind:"choice",prompt:calls===1?"What is condensation?":"Which change turns ice into liquid?",options:calls===1?["Gas to liquid","Liquid to gas","Solid to liquid"]:["Melting","Freezing","Boiling"],answer:calls===1?"Gas to liquid":"Melting"}}};
 const registry=Object.fromEntries([["routine","teach"],["academic","verify"],["safety","screen"]].map(([role,capability])=>[role,{id:role,capability,enabled:true,mode:"fixture",units:1}]));
 const engine=createOrchestrator({auth:{resolve:async()=>({schoolId:"school",pupilId:"pupil",role:"pupil"})},curriculum:{load:async()=>objective},schedule:{authorise:async()=>true},store:{transact:async(_,f)=>{const x=await f(JSON.parse(JSON.stringify(state)));state=x.state;return x.result;}},budget:{reserve:async()=>({ok:true})},registry,providers:{routine:{teach},academic:{verify:async c=>{reviewed.push(c);return opts.reject?"REJECT":"PASS"}},safety:{screen:async c=>{screened.push(c);return c.kind==="output"&&opts.unsafe?"UNSAFE":"SAFE"}}},digest:async v=>createHash("sha256").update(v).digest("hex"),maxCalls:80,generative:true,whiteboardVersion:opts.legacy?0:1});
 return {engine,state:()=>state,reviewed,screened};
};
const start=f=>f.engine.execute("demo",{requestId:"start",action:"start",expectedRevision:0,objectiveId:objective.id,mode:"lesson"});
test("subject-neutral scene and server-only validation",()=>{
 assert.equal(checkedWhiteboard(scene).layers[0].elements.length,3);
 for(const d of [{...scene,version:2},{...scene,title:"<script>bad</script>"},{...scene,description:"https://example.com"},{...scene,layers:[{id:"main",elements:Array.from({length:33},(_,i)=>({id:"p"+i,type:"point",x:20,y:20}))}]}])assert.throws(()=>checkedWhiteboard(d),{code:"INVALID_GENERATED_DIAGRAM"});
});
test("model adapter uses optional generic scene vocabulary, legacy remains unchanged",async()=>{
 let prompt;
 const provider=makeModelProvider(async(m,o)=>{prompt=o;return {response:{text:"Water changes state.",sourceIds:["ref"],diagram:scene,exercise:{kind:"choice",prompt:"What is condensation?",options:["Gas to liquid","Liquid to gas","Solid to liquid"],answer:"Gas to liquid"}}}},"fixture");
 await provider.teach({generative:true,whiteboardVersion:1,objectiveId:"science-new",stage:"guided"});
 assert.match(prompt.messages[0].content,/Compose geometry yourself/);assert.doesNotMatch(prompt.messages[0].content,/For other subjects diagram null/);assert.equal(prompt.max_tokens,3072);
 await provider.teach({generative:true,objectiveId:"science-new",stage:"guided",sources:[{id:"ref"}]});
 assert.equal(prompt.max_tokens,1024);assert.match(prompt.messages[0].content,/For other subjects diagram null/);
});
test("new non-fraction scene passes both checks before persistence; help retains question",async()=>{
 const f=fixture();const s=await start(f);
 assert.equal(s.feedback.diagram.version,1);assert.equal(f.state().active.generatedDiagram.version,1);
 assert.equal(f.reviewed[0].candidate.diagram.layers.length,1);assert.match(f.screened[0].text,/Water vapour/);
 const h=await f.engine.execute("demo",{requestId:"help",action:"help",expectedRevision:s.revision,message:"Show another explanation",retainQuestion:true});
 assert.equal(h.session.question.id,s.session.question.id);assert.equal(h.feedback.diagram.version,1);
});
test("bad scene, academic rejection, guard rejection and legacy gate fail closed",async()=>{
 for(const o of [{bad:true},{reject:true},{unsafe:true},{legacy:true}]){const f=fixture(o);await assert.rejects(start(f));assert.equal(f.state().active,null);}
});
