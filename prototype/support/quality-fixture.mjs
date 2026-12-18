// Synthetic transport only. Exercises the real Worker, two reviewers and pupil store.
export const fields=s=>({sessionId:s.id,revision:s.revision});
export async function requestSupport(f,body,{pupil="oliver",session="a".repeat(32),token,teacher=true,origin="http://localhost"}={}){
 const r=await f.serve(new Request("http://localhost/api/future/support",{method:"POST",headers:{
  Origin:origin,"Content-Type":"application/json","X-Demo-Profile":pupil,
  ...(token?{"X-Demo-Access":token}:{"X-Demo-Session":session}),...(teacher?{"X-Demo-View":"teacher-v1"}:{})
 },body:JSON.stringify(body)}));return {...await r.json(),status:r.status};
}
export async function command(f,action,payload={},identity){
 const state=await requestSupport(f,{action:"view"},identity);
 return requestSupport(f,{action,revision:state.revision,lessonRevision:state.lessonRevision,...payload},identity);
}
export async function accept(f,pupil="oliver",verdict="shown"){
 const identity={pupil},owner=await requestSupport(f,{action:"view"},identity);
 return command(f,"review",{id:owner.active.pending.id,verdict},identity);
}
export const examples={
 Mathematics:{diagram:{kind:"proportion",data:[1,3,2,6]},practice:["What must stay unchanged when making an equivalent fraction?","The value","The denominator"],
  concept:["Which operation always preserves the ratio?","Scale both terms equally by a positive factor","Add one to each term"],
  transfer:["A mosaic has three red tiles out of five. Scale to 20 tiles. How many are red?","Twelve red tiles","Nine red tiles"],
  explanation:"Five times four is twenty, so three times four gives twelve. The proportion stays the same."},
 English:{diagram:{kind:"flow",data:["Clue","Possible inference","Test against another clue"]},
  practice:["Where should you look before inferring?","The passage","Your favourite book"],
  concept:["What makes an interpretation convincing?","A relevant quotation and a link","The length of the reply"],
  transfer:["Asha checked the clock twice and tapped her foot. What might this suggest?","She may be impatient","She must be a musician"],
  explanation:"Checking the time and tapping a foot suggest impatience, although she could be anxious."},
 Science:{diagram:{kind:"structure",data:["Typical animal cell","Nucleus"]},
  practice:["Which is a basic living unit?","A cell","A rock"],
  concept:["What is a function of the nucleus?","Housing genetic information","Pumping blood"],
  transfer:["A researcher wants to compare inherited features in two onion cells. Which part should they investigate first?","The nuclei","The outer walls"],
  explanation:"Typical onion cells contain nuclei. Compare the genetic material there in samples from the same tissue."},
 History:{diagram:{kind:"flow",data:["Identify creator","Check purpose","Compare accounts"]},
  practice:["Which is a primary source for a voyage?","A sailor’s log from the voyage","A modern textbook"],
  concept:["Why does the creator matter?","Purpose can shape testimony","Every account is impartial"],
  transfer:["A factory owner praises conditions in a recruitment leaflet. What would help test that claim?","Workers’ diaries from that time","An unrelated travel guide"],
  explanation:"The owner wanted to attract staff, so I would compare accounts from workers and check their dates."},
 Geography:{diagram:{kind:"map",data:[["Bridge",-2,1],["Mill",2,1]]},
  practice:["What helps you interpret a symbol?","A key","The map border"],
  concept:["Why include a scale?","To estimate actual distances","To measure the weather"],
  transfer:["Two paths span 3 grid spaces each. Each space is 5 km. What is the combined distance?","Thirty kilometres","Eight kilometres"],
  explanation:"Two paths of three spaces make six equal intervals. Multiplying by five kilometres gives thirty kilometres."}
};
export function curriculumTurn(c){
 const e=examples[c.subject],guided=c.stage==="guided";
 const [prompt,answer,other]=e[guided?"practice":c.lessonPlan.focus==="concept"?"concept":"transfer"];
 return {text:guided?c.sources[0].excerpt:"Apply this idea independently.",sourceIds:["lesson-reference"],activity:null,
  diagram:guided?{version:2,panels:[structuredClone(e.diagram)]}:null,exercise:{kind:"choice",prompt,answer,options:[answer,other]}};
}
