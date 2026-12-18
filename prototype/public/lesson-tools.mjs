const node=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e};
const add=(host,tag,text)=>{const n=node(tag,text);host.append(n);return n};
function select(host,title,values,value){
 const label=add(host,"label",title);
 const field=add(label,"select");
 for(const s of values)field.add(new Option(s,s,false,value===s));
 return field;
}
export function blocks(host,value){
 let steps=null;
 for(const line of value.split(/\n+|\s+(?=\d+[.)]\s+)|(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean)){
  if(/^\d+[.)]\s/.test(line)){
   steps??=add(host,"ol");add(steps,"li",line.replace(/^\d+[.)]\s+/,""));continue;
  }
  steps=null;
  const el=add(host,/^(?:example|method|your turn|why it works|check|step \d+)\s*[:·]/i.test(line)?"h4":line.endsWith("?")?"strong":"p");
  for(const part of line.split(/(\b\d{1,4}\/\d{1,4}\b)/)){
   if(!/^\d+\/\d+$/.test(part)){el.append(document.createTextNode(part));continue}
   const [n,d]=part.split("/");
   const math=document.createElementNS("http://www.w3.org/1998/Math/MathML","math"),fraction=document.createElementNS(math.namespaceURI,"mfrac");
   for(const x of [n,d]){const digit=document.createElementNS(math.namespaceURI,"mn");digit.textContent=x;fraction.append(digit)}
   math.append(fraction);math.setAttribute("aria-label",n+" over "+d);el.append(math);
  }
 }
}
export async function supportRequest(session,profile,body,path="support"){
 const response=await fetch("/api/future/"+path,{method:"POST",headers:{"Content-Type":"application/json",
  "X-Demo-Session":session,"X-Demo-Profile":profile.id},body:JSON.stringify(body)});
 if(!response.ok)throw Error("Unable to refresh");return response.json();
}
export async function about(host,session,p){
 try{
  const x=await supportRequest(session,p,{},"about");
  host.replaceChildren(node("summary","About "+p.name));
  add(host,"strong","Fictional profile · "+x.needs);
  add(host,"p",x.description);add(host,"p","SATs · Maths "+x.sats.maths+" · Reading "+x.sats.reading+" · GPS "+x.sats.gps);
  const list=add(host,"ul");
  for(const t of x.adjustments)add(list,"li",t);
  add(host,"p","Preferred presentation · "+x.settings.format+" · "+x.settings.pace+" pace");
  add(host,"strong","Starting observations");
  for(const r of x.baseline)add(host,"p",r.skill+" · "+r.correct+" of "+r.count+" correct · "+r.at);
  if(x.recent?.length){
   add(host,"strong","Recent work");
   for(const r of x.recent)add(host,"p",new Date(r.at).toLocaleDateString("en-GB")+" · "+r.title+" · "+r.mode+" · "+r.result+(r.method?" · method "+r.method:""));
  }
  if(x.reported?.length){
   add(host,"strong","Reported at home · reviewed support");
   for(const r of x.reported)add(host,"p",r.support+" · "+r.observation);
  }
  add(host,"small","A preference or a support request does not establish a condition.");
  for(const card of x.published){
   const row=add(host,"details"),uses=x.observed[card.id+" v"+card.version]||0;
   add(row,"summary",card.path+" · v"+card.version);
   add(row,"p",card.guidance);add(row,"small",(card.scope==="behaviour"?"Conditional":"Available")+" · Sent on "+uses+" checked AI turns");
  }
 }catch{add(host,"p","More profile details are temporarily unavailable.")}
}
export async function preferences(host,session,p,refresh){
 host.replaceChildren(node("summary","My support and goals"));
 const x=await supportRequest(session,p,{action:"view"});
 if(!host.isConnected)return;
 const root=add(host,"div");
 add(root,"p","Optional. You can change this at any time.");
 if(x.agreed)add(root,"p","Agreed goal · "+x.agreed.goal);
 const format=select(root,"How should we start?",x.options.format,x.preference?.format||p.preferences.format);
 const goal=select(root,"What would you like to practise?",x.options.goal,x.preference?.goal);
 const listen=add(root,"button","Listen"),save=add(root,"button","Save preferences"),skip=add(root,"button","Skip for now");
 const note=add(root,"p");note.role="status";
 skip.onclick=()=>host.open=false;
 listen.onclick=()=>{
  if(!window.speechSynthesis){note.textContent="Read aloud isn’t available on this device.";return}
  speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance("How should we start? "+format.value+". What would you like to practise? "+goal.value));
 };
 save.onclick=()=>refresh({action:"preference",revision:x.revision,format:format.value,goal:goal.value});
}
export function evidenceForm(root,s,submit){
 const p=s.proof;
 if(!p)return false;
 if(p.review||p.needsHelp){
  add(root,"strong",p.review?"Waiting for a teacher to review your work":"Time for help from a teacher");
  add(root,"p","In this demo an adult can review your work. You can switch lessons and come back.");
  const link=add(root,"a","Demo teacher review");link.href="/support.html";return true;
 }
 if(s.stage!=="independent")return false;
 if(p.summary){
  const form=add(root,"form");
  const field=add(add(form,"label","What did you learn? Explain why your method works or give your own example."),"textarea");
  field.maxLength=300;field.required=true;
  add(form,"button","Submit my summary");
  form.onsubmit=e=>{e.preventDefault();submit("",field.value)};
  return true;
 }
 return false;
}
