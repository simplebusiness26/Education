import {about,blocks,preferences,supportRequest,evidenceForm} from "./lesson-tools.mjs";
import {mountActivity} from "./activity-view.mjs";
import {checkedTeachingDiagram,appendTeachingDiagram,diagramDescription,recoverCards} from "./whiteboard-turn.mjs";
const el=id=>document.getElementById(id);
// The server decides whether synthetic-demo traces are enabled; always collapse the receipt.
const demoTrace=new URLSearchParams(location.search).get("trace")!=="0";
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
let profile=null,session=null,lesson=null,periods=[],enabled=false,busy=false;
const status=text=>el("futureStatus").textContent=text;
let available=[],completed=new Set();
let readAfterRender=false;
let controller,follow=true,lastTurn="",pendingBubble;
const thread=el("thread"),log=el("conversation"),notice=el("progressNote");
const scope=()=>[session,profile?.id,lesson?.id,lesson?.proof?.id].filter(Boolean).join("/");
function latest(){
 follow=true;el("jump").hidden=true;
 thread.scrollTop=thread.scrollHeight;
}
thread.onscroll=()=>{
 const card=log.lastElementChild;
 follow=thread.scrollTop+thread.clientHeight>=thread.scrollHeight-40||
  !!card&&card.getBoundingClientRect().top<=thread.getBoundingClientRect().top+3;
 if(follow)el("jump").hidden=true;
};
function revealReply(){
 latest();
 const card=log.lastElementChild;
 if(card&&card.getBoundingClientRect().top<thread.getBoundingClientRect().top)
  thread.scrollTop+=card.getBoundingClientRect().top-thread.getBoundingClientRect().top;
}
el("jump").onclick=revealReply;
window.addEventListener("pagehide",()=>{if(lesson?.id)sessionStorage.setItem(scope()+"/scroll",follow?"end":String(thread.scrollTop))});
function resize(){
 document.documentElement.style.setProperty("--screen",(window.visualViewport?.height||innerHeight)+"px");
 if(follow&&lesson)revealReply();
}
window.visualViewport?.addEventListener("resize",resize);
resize();
function mine(message){
 pendingBubble=node("p","You · "+message,"mine");log.append(pendingBubble);
 if(follow)latest();
}
const request=async(path,body)=>{
 controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),31000);
 try{
  const r=await fetch("/api/"+path,{signal:controller.signal,method:body===undefined?"GET":"POST",
   headers:{"X-Demo-Session":session||"","X-Demo-Profile":profile?.id||"",...(demoTrace?{"X-Demo-Trace":"1"}:{}),...(body===undefined?{}:{"Content-Type":"application/json"})},
   body:body?JSON.stringify(body):undefined,cache:"no-store"});
  const data=await r.json();
  if(!r.ok)throw Object.assign(Error(data.error),{code:data.outcome?.code,known:true});
  return data;
 }finally{clearTimeout(timer)}
};
el("stopWait").onclick=()=>controller?.abort();
function lock(value){
 busy=value;
 for(const id of ["assessment","helpForm","futureProfiles","options","picker","supportPreferences"])el(id).inert=value;
 for(const id of ["backToProfiles","openLesson","nextLesson","pauseLesson","home","speak"])el(id).disabled=value;
 el("stopWait").hidden=!value;
 if(value)el("assessment").setAttribute("aria-busy","true");else el("assessment").removeAttribute("aria-busy");
}
const run=async fn=>{
 if(busy)return;
 lock(true);notice.textContent="Waiting for your tutor…";pendingBubble=null;
 window.speechSynthesis?.cancel();
 try{await fn();if(notice.textContent==="Waiting for your tutor…")notice.textContent=""}
 catch(e){
  pendingBubble?.remove();
  if(e.code==="revision-conflict"||e.code==="continuation-required"||(!e.known&&profile)){
   try{
    const state=await request("future/state");
    if(state.lesson){
     if(state.lesson.revision!==lesson?.revision||state.lesson.welfarePause)el("message").value="";
     show(state.lesson);
     notice.textContent="Latest saved lesson loaded. Check where you are before trying again.";
     return;
    }
   }catch{}
  }
  notice.textContent=e.known?e.message:"Couldn’t confirm that change. Check your connection and reopen your lesson.";
  if(!e.known&&profile){
   const retry=node("button","Reload saved lesson");retry.onclick=()=>run(()=>choose(profile));notice.append(retry);
  }
  if(el("futureLesson").hidden)status(notice.textContent);
  else if(!lesson&&!el("startCard").hidden&&!el("picker").open){
   el("openLesson").textContent="Try again";

  }
 }finally{
  lock(false);
  if(readAfterRender&&!el("speak").hidden)el("speak").click();
  readAfterRender=false;
 }
};
function fractionBoard(parent,d,shape,save){
 const count=node("p",d.count+" quarters selected · "+d.count+"/4");
 const pizza=shape==="circle",choc=shape==="bar";
 const grid=node("div",null,"parts "+(pizza?"pizza":choc?"choc":"line"));
 grid.setAttribute("role","group");grid.setAttribute("aria-label","Select quarters");

 for(let i=0;i<4;i++){
  const part=node("button",String(i+1));part.type="button";
  part.setAttribute("aria-label",(pizza?"Pizza slice ":choc?"Chocolate square ":"Interval ")+(i+1));
  part.setAttribute("aria-pressed",String(d.parts.includes(i)));
  part.onclick=()=>{
   d.parts=d.parts.includes(i)?d.parts.filter(x=>x!==i):[...d.parts,i];
   d.count=d.parts.length;save();
   part.setAttribute("aria-pressed",String(d.parts.includes(i)));
   count.textContent=d.count+" quarters selected · "+d.count+"/4";
   if(!pizza&&!choc)parent.querySelector("svg").replaceWith(draw({kind:shape,selected:d.count,parts:4,label:"Total"}));
  };
  grid.append(part);
 }
 if(!pizza&&!choc)parent.append(draw({kind:shape,selected:d.count,parts:4,label:"Total"}));
 parent.append(grid,count);
}
function draw(d){
 if(!d)return null;
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 320 150");svg.setAttribute("width","100%");svg.setAttribute("role","img");svg.setAttribute("aria-label",d.label+": "+d.selected+" of "+d.parts+" equal parts");
 const add=(tag,a)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,String(v));svg.append(e);return e};
 const colour=i=>i<d.selected?"#4387c8":"#e2e8f0";
 if(d.kind==="circle"){
  for(let i=0;i<d.parts;i++){const a=-Math.PI/2+2*Math.PI*i/d.parts,b=-Math.PI/2+2*Math.PI*(i+1)/d.parts;add("path",{d:"M160 70 L"+(160+60*Math.cos(a))+" "+(70+60*Math.sin(a))+" A60 60 0 0 1 "+(160+60*Math.cos(b))+" "+(70+60*Math.sin(b))+" Z",fill:colour(i),stroke:"#42526a"});}
 }else if(d.kind==="number-line"){
  add("line",{x1:15,y1:65,x2:305,y2:65,stroke:"#42526a"});for(let i=0;i<=d.parts;i++){const x=15+290*i/d.parts;add("line",{x1:x,x2:x,y1:58,y2:72,stroke:"#42526a"});}add("circle",{cx:15+290*d.selected/d.parts,cy:65,r:5,fill:"#4387c8"});add("text",{x:15,y:88,fill:"currentColor"}).textContent="0";add("text",{x:300,y:88,fill:"currentColor"}).textContent="1";
 }else{
  const cols=d.kind==="bar"?d.parts:Math.min(d.parts,6),w=Math.min(44,290/cols);
  for(let i=0;i<d.parts;i++){const x=15+(i%cols)*w,y=8+Math.floor(i/cols)*29;if(d.kind==="objects")add("circle",{cx:x+w/2,cy:y+13,r:Math.min(12,w/2-1),fill:colour(i),stroke:"#42526a"});else add("rect",{x,y,width:w,height:d.kind==="bar"?46:27,fill:colour(i),stroke:"#42526a"});}
 }
 add("text",{x:160,y:145,"text-anchor":"middle",fill:"currentColor","font-size":12}).textContent=d.label+" · "+d.selected+"/"+d.parts;return svg;
}
function liveDiagram(root,kind,v){
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 300 110");svg.setAttribute("aria-hidden","true");
 const shape=(tag,attrs,label)=>{
  const el=document.createElementNS(svg.namespaceURI,tag);
  for(const [k,x] of Object.entries(attrs))el.setAttribute(k,x);
  if(label!==undefined)el.textContent=label;
  svg.append(el);
 };
 const blue="#3754ac",green="#007c70",gold="#ffbf54";
 const line=(x1,y1,x2,y2,stroke=blue,width=4)=>shape("line",{x1,y1,x2,y2,stroke,"stroke-width":width});
 const dot=(cx,cy,r,fill=green)=>shape("circle",{cx,cy,r,fill});
 const label=(x,y,t)=>shape("text",{x,y,"text-anchor":"middle",fill:"#173254","font-size":15},t);
 switch(kind){
 case "balance":{
  const tilt=Math.sign(v.mass+3-9)*22;
  line(150,45,150,95);line(115,95,185,95);
  line(42,50+tilt,258,50-tilt);
  for(const [x,y,n] of [[42,50+tilt,v.mass+3],[258,50-tilt,9]]){
   line(x,y,x,y+24,green,2);line(x-30,y+24,x+30,y+24,green,6);label(x,y-9,n);
  }
  dot(150,50,7,gold);break;
 }
 case "forces":
  for(const dir of [-1,1]){
   const n=dir<0?v.left:v.right,x=150+dir*(14+9*n),ink=dir<0?blue:green;
   if(n){line(150,55,x,55,ink,7);for(const y of [43,67])line(x-dir*10,y,x,55,ink)}
   label(150+dir*76,25,n+" N");
  }
  shape("rect",{x:136,y:41,width:28,height:28,rx:5,fill:gold});
  label(150,98,v.right===v.left?"0 N":Math.abs(v.right-v.left)+" N "+(v.right>v.left?"→":"←"));break;
 case "numberline":
  line(20,55,280,55);
  for(let i=-10;i<=10;i++){const x=150+i*13;line(x,50,x,61);if(i%2===0)label(x,83,i)}
  dot(98,55,6,gold);dot(150+13*v.position,55,9);label(150+13*v.position,31,v.position);break;
 case "counter":
  for(let i=0;i<12;i++)dot(50+i%6*40,32+Math.floor(i/6)*45,15,i>=v.score?"#dce3f1":i<4?blue:green);break;
 case "map":
  shape("path",{d:"M0 75Q90 -8 150 52T300 29",fill:"none",stroke:"#afe1f9","stroke-width":16});
  for(let i=0;i<=8;i++){line(30+i*30,68,30+i*30,80);label(30+i*30,100,i)}
  line(30,65,270,65);line(30,52,30+v.distance*30,52,green,7);dot(30+v.distance*30,52,9,gold);label(150,23,v.distance*2+" km");break;
 case "binary":
  [v.four,v.two,v.one].forEach((on,i)=>{dot(65+85*i,42,23,on?gold:"#d2dae8");label(65+85*i,47,on);label(65+85*i,94,[4,2,1][i])});break;
 case "tempo":
  for(let i=0;i<4*v.bpm/60;i++)dot(20+65*i*60/v.bpm,52,8,i%2?blue:green);
  label(150,96,"4 s");break;
 default:return false;
 }
 root.append(svg);
 root.append(node("p",Object.entries(v).map(([k,x])=>k+" "+x).join(" · "),"pic-values"));
 return true;
}
function workspace(s,root){
 const a=s.workspace,key=[session,profile.id,s.id,a.id,a.check].join("/");
 let d=JSON.parse(sessionStorage.getItem(key)||"{}");
 const save=()=>{
  const safe={...d};
  if(safe.value&&!/^[0-9.,+% /−-]{1,20}$/.test(safe.value))delete safe.value;
  sessionStorage.setItem(key,JSON.stringify(safe));
 };
 const title=node("h3",a.check?"Recall · on your own":a.title||"Try this");
 title.tabIndex=-1;
 const preview=node("div"),controls=node("div"),hint=node("p",a.hint);
 hint.hidden=s.plan.scaffold!=="steps";preview.setAttribute("aria-live","polite");
 let words=s.plan.format==="text"&&!a.alternate;
 const toggle=node("button","","secondary");
 root.append(title);
 if(a.kind!=="pizza-sharing"){
 if(s.plan.pace==="short"||s.plan.scaffold==="steps"){
  const list=node("ul");for(const line of a.caption.split(/(?<=[.!?])\s+/))list.append(node("li",line));root.append(list);
 }else root.append(node("p",a.caption));
 }
 const pizza=a.kind==="pizza-sharing";
 if(pizza){
  words=false;
  d.parts??=Array.from({length:d.count||0},(_,i)=>i);
  if(d.revision!==s.visualRevision){if(s.visualRevision||!d.changed)d.shape=s.plan.shape;d.revision=s.visualRevision}
 }
 root.append(node("strong",pizza?"Tap three quarters to share with a friend.":a.prompt),preview,controls);
 if(!pizza&&!a.check&&a.kind!=="recall")root.append(toggle);
 function update(){
  save();preview.replaceChildren();toggle.textContent=words?"Show diagram":"Show words";
  if(a.kind==="pizza-sharing"){
   const shape=d.shape||s.plan.shape||(a.alternate?"bar":"circle");
   title.textContent=shape==="circle"?"Share a pizza":shape==="bar"?"Share a chocolate bar":"Quarters on a number line";
   for(const b of controls.querySelectorAll("[data-shape]"))b.setAttribute("aria-pressed",String(b.dataset.shape===shape));
   if(words)preview.append(node("p",d.count+" quarters selected out of four."));
   else fractionBoard(preview,d,shape,save);
  }else if(a.kind==="simulation"){
   if(words||!liveDiagram(preview,a.diagram,d.values))preview.append(node("p",a.controls.map(c=>c.label+" "+d.values[c.id]).join(" · ")));
  }else if(a.kind==="sequence"){
   const names=d.order.map(id=>a.items.find(x=>x.id===id).label);
   preview.append(node("p",names.join(words?", then ":" → "),words?"":"timeline"));
   if(a.topic==="history-2")preview.append(node("small","1066 · Norman Conquest begins. 1215 · Magna Carta. Compare the remaining years."));
  }else if(a.kind==="sort"){
   const item=a.items[d.focus||0];
   preview.append(node("strong",item.label));
   if(a.topic==="science-1"){
    if(words)preview.append(node("p","The membrane surrounds the cytoplasm. The nucleus is inside."));
    else{
     const cell=node("div",null,"cell"),nucleus=node("span","Nucleus");
     cell.append(node("span","Cell membrane"),nucleus,node("span","Cytoplasm"));
     cell.children[[1,0,2][d.focus||0]].className="lit";
     preview.append(cell);
    }
   }
   if(a.topic==="science-2"){
    const i=d.focus||0;
    if(words)preview.append(node("p",["Fixed neighbours","Close, changing neighbours","Large gaps"][i]));
    else{
     const box=node("div",null,"particles");
     for(let j=0;j<9;j++){const dot=node("i");dot.style.left=(i===2?10+36*(j%3):36+9*(j%3)+(i===1?j%2*4:0))+"%";dot.style.top=(i===2?5+37*Math.floor(j/3):38+18*Math.floor(j/3)+(i===1?j%3*4:0))+"%";box.append(dot)}
     preview.append(box);
    }
   }
  }
 }
 toggle.onclick=()=>{words=!words;update()};
 if(a.kind==="pizza-sharing"){
  d.count??=0;
  for(const kind of ["circle","bar","number-line"]){
   const b=node("button",({circle:"Pizza",bar:"Chocolate","number-line":"Number line"})[kind],"secondary");b.dataset.shape=kind;b.onclick=()=>{words=false;d.changed=true;d.shape=kind;update()};controls.append(b);
  }
  controls.className="representations";
  const more=node("details",null,"numberChoice");
  more.append(node("summary","Use numbers or words"),toggle,node("br"));
  root.append(more);
  for(let i=0;i<=4;i++){
   const b=node("button",i+"/4");b.onclick=()=>{d.count=i;d.parts=Array.from({length:i},(_,j)=>j);update()};more.append(b);
  }
 }else if(a.kind==="simulation"){
  d.values??={};
  for(const c of a.controls){
   const label=node("label",c.label),slider=node("input"),value=node("output");
   d.values[c.id]??=c.start;Object.assign(slider,{type:"range",min:c.min,max:c.max,value:d.values[c.id]});
   value.textContent=slider.value;
   slider.oninput=()=>{value.textContent=slider.value;d.values[c.id]=+slider.value;update()};
   label.append(slider,value);controls.append(label);
  }
 }else if(a.kind==="sort"){
  d.placements??={};
  a.items.forEach((item,i)=>{
   const label=node("label",item.label),select=node("select");
   select.add(new Option("Choose a match",""));
   for(const g of a.groups)select.add(new Option(g.label,g.id));
   select.value=d.placements[item.id]||"";
   select.onfocus=()=>{d.focus=i;update()};
   select.onchange=()=>{d.focus=i;d.placements[item.id]=select.value;update()};
   label.append(select);controls.append(label);
  });
 }else if(a.kind==="sequence"){
  d.order??=a.items.map(x=>x.id);
  function order(){
   controls.replaceChildren();
   d.order.forEach((id,i)=>{
    const b=node("button",a.items.find(x=>x.id===id).label+" ↑ Earlier","secondary");b.disabled=i===0;
    b.onclick=()=>{d.order.splice(i,1);d.order.splice(i-1,0,id);order();update();controls.children[Math.max(1,i-1)].focus()};
    controls.append(b);
   });
  }
  order();
 }else{
  const input=node("input");input.setAttribute("aria-label","Your answer");input.maxLength=20;input.value=d.value||"";
  input.oninput=()=>{d.value=input.value;save()};controls.append(input);
 }
 update();
 const send=node("button","Send my answer");
 send.onclick=()=>run(async()=>{
  const field=({"pizza-sharing":"count",sort:"placements",sequence:"order",simulation:"values",recall:"value"})[a.kind];
  if(a.kind==="sort"&&a.items.some(x=>!d.placements[x.id]))return status("Choose a match for every item.");
  mine(d.count!=null?d.count+"/4":"Activity sent");
  const next=await request("future/workspace",{sessionId:s.id,revision:s.revision,action:{activityId:a.id,[field]:d[field]}});
  if(next.workspace?.id!==a.id)sessionStorage.removeItem(key);
  show(next);
 });
 controls.onkeydown=e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT"){e.preventDefault();send.click()}};
 const row=node("div",null,"sendRow");send.className="primary";row.append(send);
 if(pizza)controls.after(row);else root.append(row);
 if(a.hint){const b=node("button","Hint","secondary");b.onclick=()=>{hint.hidden=!hint.hidden;b.textContent=hint.hidden?"Hint":"Hide hint"};if(!hint.hidden)b.textContent="Hide hint";row.append(b);row.after(hint)}
 const source=node("details");source.append(node("summary","About this example"),node("small","Illustrative Year 7 example · "+a.source));root.append(source);
}
// Keep only the last few tutor cards in this tab. Never cache free-form pupil chat.
function rememberCard(s,turn,lines,diagram){
 const key=scope()+"/cards";
 try{
  if(s.welfarePause){sessionStorage.removeItem(key);return}
  const raw=sessionStorage.getItem(key)||"[]";
  const cards=raw.length<=100000?recoverCards(JSON.parse(raw),s.revision):[];
  if(!log.childElementCount){
   for(const card of cards){
    const old=node("div",null,"activity");
    for(const line of card.lines)old.append(node("p",line));
    try{appendTeachingDiagram(old,card.diagram,draw)}catch{/* Keep the checked text. */}
    log.append(old);
   }
  }
  cards.push({revision:s.revision,lines,diagram,diagramSource:diagram?s.feedbackSource:null});
  sessionStorage.setItem(key,JSON.stringify(cards));
 }catch{/* Storage is optional for transcript recovery. */}
}
function show(s){
 const reading=thread.scrollTop,stick=follow;
 notice.textContent="";
 try{render(s)}finally{
  if(stick)revealReply();
  else{thread.scrollTop=reading;el("jump").hidden=false}
 }
}
async function advance(s){
 notice.textContent="Answer saved. Getting the next step…";
 show(await request("future/continue",{sessionId:s.id,revision:s.revision}));
}
async function ask(message){
 const privateText=/hurt|unsafe|scared|abuse|suicid|kill|not safe|harm/i.test(message);
 mine(privateText?"Private request":message);
 const next=await request("future/help",{sessionId:lesson.id,revision:lesson.revision,message,
  ...(lesson.stage==="guided"&&message!=="I’m ready"?{retainQuestion:true}:{})});
 if(next.welfarePause||next.outcome?.code==="unsafe")pendingBubble.textContent="Private request";
 if(next.outcome?.kind!=="service"||privateText)el("message").value="";
 show(next);
}
function appendTeachingTrace(turn,s){
 if(!demoTrace||s.welfarePause||!s.teachingTrace||s.teachingTrace.revision!==s.revision)return;
 const t=s.teachingTrace,details=node("details",null,"teaching-trace");
 details.open=false;details.append(node("summary","Teaching details"));
 details.append(node("p","Outcome · "+t.outcome));
 if(!t.skills.length)details.append(node("p","No teaching skills sent in this turn."));
 for(const skill of t.skills)details.append(node("p","Skill retrieved and sent · "+skill.path+" · v"+skill.version));
 const labels={routine:"Tutor generation",advanced:"Advanced tutor generation",academic:"Academic verification",safety:"Safety screening",intent:"Intent screening"};
 for(const call of t.calls)details.append(node("p",(labels[call.role]||call.role)+" · "+call.model+" · "+(s.feedbackSource==="fixture-checked"?"fixture":call.mode)+" · "+call.result+" · "+call.durationMs+" ms"));
 if(!t.calls.length)details.append(node("p","Local step · no model call"));
 turn.append(details);
}
function render(s){
 lesson=s;el("checkReady").hidden=!s?.proof?.canCheck;el("assessment").replaceChildren();el("helpForm").hidden=true;el("nextLesson").hidden=true;el("pauseLesson").hidden=true;
 el("options").hidden=true;el("options").open=false;el("speak").textContent="Read aloud";el("speak").hidden=true;
 el("picker").hidden=!!s&&!s.complete&&!s.human&&(!s.proof||s.teacherPause);
 el("restart").hidden=!s?.proof||s.stage==="paused"||s.proof.review||s.proof.needsHelp;
 el("supportPreferences").hidden=!!s?.welfarePause;el("picker").open=false;
 el("startCard").hidden=!!s;thread.hidden=!s;
 if(!s){suggest();return;}
 el("futureTitle").textContent=profile.name+" · "+(s.title||s.lesson.title);
 status(s.human?"With a teacher":s.stage==="independent"?"On your own":s.opening?"Meet your tutor":s.workspace?.check?"Quick recap":"Let’s practise");
 if(s.plan){
  const prefs=el("settings");prefs.replaceChildren();
  for(const [name,value] of Object.entries(s.settings)){
   if(value)prefs.append(node("p",name+" · "+[value.methods?.join(" + ")||value.format,value.pace,value.scaffold].filter(Boolean).join(" · ")));
  }
  prefs.append(node("small","Microphone and handwriting uploads are off. Type below. Read aloud uses your device when available."));
  el("options").hidden=false;el("speak").hidden=false;el("requests").hidden=!!s.complete||!!s.pendingContinuation;
  el("settings").append(node("p","Now · "+[(s.plan.methods||[s.plan.format]).join(" + "),s.plan.pace+" pace",s.plan.scaffold+" support",s.suggestion].filter(Boolean).join(" · ")));
  el("speak").onclick=()=>{
   if(!window.speechSynthesis)return status("Read-aloud unavailable on this device.");
   if(speechSynthesis.speaking){speechSynthesis.cancel();el("speak").textContent="Read aloud";return}
   let description="";try{description=diagramDescription(checkedTeachingDiagram(s))}catch{}
   const voice=new SpeechSynthesisUtterance([s.cue,s.feedback,s.proof?.focus&&s.proof.criteria[s.proof.focus],description,s.reflection,s.activity?.spec.title,s.activity?.spec.instructions,s.activity?.spec.scene?.description,el("assessment").querySelector("output")?.textContent,s.workspace?.kind==="pizza-sharing"?"Tap three quarters to share with a friend.":s.workspace?.caption,s.workspace?.kind==="pizza-sharing"?"":s.workspace?.prompt||s.question,...(s.options||[])].filter(Boolean).join(". "));
   voice.lang="en-GB";voice.rate=s.plan.pace==="short"?.85:1;
   const focus=log.lastElementChild;
   voice.onstart=()=>focus?.classList.add("reading");
   voice.onend=voice.onerror=()=>{focus?.classList.remove("reading");el("speak").textContent="Read aloud"};
   el("speak").textContent="Stop audio";speechSynthesis.speak(voice);
  };
 }
 if(s.complete||s.human){
  const current=s.lessonId||s.lesson?.id;
  if(s.complete)completed.add(current);
  const next=periods.some(l=>l.id===current)?nextPeriod(current):null;
  el("nextLesson").textContent=next?"Next lesson · "+[next.subject,next.title].filter(Boolean).join(" · "):"End of timetable";
  el("nextLesson").hidden=!next;
 }
 if(s.human){el("conversation").append(node("p","This is a supervised, human-led activity. It is not marked complete by AI."));return;}
 if(s.welfarePause){
  log.replaceChildren();el("message").value="";window.speechSynthesis?.cancel();
  try{
   const prefix=session+"/"+profile.id+"/";
   for(const k of Object.keys(sessionStorage))if(k.startsWith(prefix))sessionStorage.removeItem(k);
  }catch{}
 }
 const identity=scope()+"/"+s.revision;
 if(lastTurn!==identity||!log.childElementCount){
 lastTurn=identity;
 const turn=node("div",null,"activity");turn.append(node("strong",s.proof?s.proof.teacher.name+" · AI "+s.subject+" teacher":"Tutor"));
 if(s.proof){
  const p=s.proof;
  if(!s.attempts&&!s.complete&&!s.welfarePause&&!log.childElementCount){
   turn.append(node("h3","Welcome, "+profile.name+"."),node("p","Today we’ll explore "+s.title.toLowerCase()+". "+p.criteria.method+"."));
   if(p.prerequisite)turn.append(node("small","Think back to "+p.prerequisite.title+". "+p.prerequisite.reason));
   if(p.kind!=="lesson")turn.append(node("small",p.kind==="restart"?"New attempt · previous evidence saved":"Revision · earlier achievements saved"));
  }
  if(!s.complete&&p.focus)turn.append(node("small","Working towards · "+p.criteria[p.focus]));
  if(p.feedback&&p.feedback!==s.feedback&&!s.complete&&s.outcome?.kind!=="policy")turn.append(node("p",p.feedback,"cue"));
 }
 if(s.cue)turn.append(node("p",s.cue,"cue"));
 if(!s.proof&&s.opening&&s.outcome?.kind!=="service"&&s.outcome?.kind!=="policy"){
  turn.append(node("h3","Let’s get started, "+profile.name+"."));
 }
 const text=s.feedback||"";
 if(s.proof)blocks(turn,text);
 else if(s.plan?.pace==="short"||s.plan?.scaffold==="steps"){
  const list=node("ul");for(const line of text.split(/(?<=[.!?])\s+/))list.append(node("li",line));turn.append(list);
 }else turn.append(node("p",text));
 if(s.feedbackSource==="fixture-checked")turn.append(node("small","Local fixture"));
 if(s.feedbackSource==="live-checked")turn.append(node("small","Verified live AI response"));
 const lines=Array.from(turn.children).map(x=>x.innerText||x.textContent);
 let diagram=null;
 try{diagram=checkedTeachingDiagram(s);appendTeachingDiagram(turn,diagram,draw)}
 catch{diagram=null;const fallback="The diagram is unavailable. You can still use the explanation above.";turn.append(node("p",fallback));lines.push(fallback)}
 rememberCard(s,turn,lines,diagram);log.append(turn);
 appendTeachingTrace(turn,s);
 while(log.childElementCount>20)log.firstElementChild.remove();}
 if(s.complete){if(s.dueAt)el("conversation").append(node("p","Revisit on "+new Date(s.dueAt).toLocaleDateString("en-GB")));status("Lesson complete · independent evidence saved.");return;}
 if(s.welfarePause||s.stage==="awaiting-help"){status("Teaching paused for welfare review. No live school staff are connected.");return;}
 if(s.stage==="paused"){status("Lesson paused. No staff connected.");if(s.teacherPause)return;const b=node("button","Resume adult demonstration");b.onclick=()=>run(async()=>show(await request("future/resume",{sessionId:s.id,revision:s.revision,confirm:"ADULT DEMO RESUME"})));el("assessment").append(b);return;}
 el("helpForm").hidden=false;el("pauseLesson").hidden=false;
 if(s.outcome?.kind==="service"){
  const link=node("a","Use Classic");link.href="/";notice.append(link);
 }
 if(s.pendingContinuation){
  status("Answer saved");
  if(s.outcome?.kind==="service"&&!s.outcome.retryable)return;
  const b=node("button","Continue from saved answer");
  b.onclick=()=>run(()=>advance(s));el("assessment").append(b);return;
 }
 const proofSubmit=(choice,working)=>run(async()=>{
  const next=await request("future/proof",{sessionId:s.id,revision:s.revision,index:s.proof.item,choice,working});
  if(next.outcome?.kind==="service"&&!next.outcome.answerAccepted){
   // Keep an unsent explanation in this tab only. Never write it to web storage.
   s.revision=next.revision;notice.textContent=next.feedback;return;
  }
  show(next);
  if(next.pendingContinuation&&next.outcome?.code==="continuation-required")await advance(next);
 });
 if(evidenceForm(el("assessment"),s,proofSubmit))return;
 if(s.opening){
  readAfterRender=s.plan?.methods?.includes("spoken")||s.plan?.format==="spoken";
  const b=node("button","I’m ready");
  b.onclick=()=>run(()=>ask("I’m ready"));
  b.className="primary";
  el("assessment").append(node("p",s.feedback?.includes("?")?"Reply below or try the activity.":"What do you remember? Reply below or try the activity."),b);
  return;
 }
 if(s.reflection)el("assessment").append(node("h3",s.reflection),node("p","Reply below for feedback. A teacher reviews open responses in a supervised lesson. No automatic mark."));
 if(s.activity&&s.stage==="guided"&&s.outcome?.kind===s.feedbackSource&&["live-checked","fixture-checked"].includes(s.feedbackSource)){
  try{
   mountActivity(el("assessment"),s,scope(),(event,key)=>run(async()=>{
    const next=await request("future/activity",{sessionId:s.id,revision:s.revision,...event});
    try{sessionStorage.removeItem(key)}catch{}
    show(next);
    if(next.pendingContinuation&&next.outcome?.code==="continuation-required")await advance(next);
   }));
  }catch{el("assessment").append(node("p","This activity can’t be shown. Your saved work is safe. Ask for a text explanation below."))}
 }
 if(s.workspace)workspace(s,el("assessment"));
 if(s.question){const a=el("assessment");a.append(node("h3",s.stage==="independent"?"Independent check":"Try this"));a.append(node("p",s.question));const draftKey=scope()+"/answer/"+s.index+"/"+s.questionType;
 let working;
 if(s.proof&&s.stage==="independent"&&s.proof.focus!=="concept"){
  const label=node("label","Show your method"+(s.proof.required!=="any"?" · "+s.proof.required:""));
  working=node("textarea");working.maxLength=300;working.rows=3;
  working.placeholder="Explain your steps or separate calculations with ;";
  label.append(working);a.append(label,node("small","If you used paper, type the steps here. Your teacher can review another valid method."));
 }
 const submit=answer=>{
  if(working?.value.trim())return proofSubmit(answer,working.value);
  if(working){working.focus();status("Show a step or explain how you worked it out.");return}
  return run(async()=>{
  mine(answer);
  const next=await request("future/answer",{sessionId:s.id,revision:s.revision,index:s.index,choice:answer,deferContinuation:true});
  sessionStorage.removeItem(draftKey);
  show(next);
  if(next.pendingContinuation&&next.outcome?.code==="continuation-required"){
   pendingBubble=null;
   await advance(next);
  }
 })};
 if(s.interaction?.kind==="fraction-selection"){const parts=s.interaction.parts,selected=new Set(JSON.parse(sessionStorage.getItem(draftKey)||"[]")),board=node("div",null,"choices"),counter=node("p",selected.size+" of "+parts+" selected");board.setAttribute("role","group");board.setAttribute("aria-label","Select equal parts");for(let i=0;i<parts;i++){const b=node("button","Part "+(i+1));b.type="button";b.setAttribute("aria-pressed",String(selected.has(i)));b.onclick=()=>{if(selected.has(i))selected.delete(i);else selected.add(i);b.setAttribute("aria-pressed",String(selected.has(i)));sessionStorage.setItem(draftKey,JSON.stringify([...selected]));counter.textContent=selected.size+" of "+parts+" selected";};board.append(b);}const send=node("button","Send my answer");send.onclick=()=>submit(selected.size+"/"+parts);a.append(board,counter,send);}else if(s.options?.length){const send=node("button","Send my answer");send.disabled=true;for(const option of s.options){const b=node("button",option);b.onclick=()=>{for(const x of a.querySelectorAll("button[aria-pressed]"))x.setAttribute("aria-pressed","false");b.setAttribute("aria-pressed","true");send.disabled=false;sessionStorage.setItem(draftKey,String(s.options.indexOf(option)));send.onclick=()=>submit(option)};b.setAttribute("aria-pressed","false");a.append(b);if(sessionStorage.getItem(draftKey)===String(s.options.indexOf(option)))b.onclick();}a.append(send);}else{const form=node("form"),input=node("input");input.value=sessionStorage.getItem(draftKey)||"";
 input.oninput=()=>{if(/^[0-9.,+% /−-]{0,40}$/.test(input.value))sessionStorage.setItem(draftKey,input.value);else sessionStorage.removeItem(draftKey)};
 input.required=true;input.maxLength=40;input.setAttribute("aria-label","Your answer");const b=node("button","Send my answer");form.append(input,b);form.onsubmit=e=>{e.preventDefault();submit(input.value)};a.append(form);}}
 if(s.question){el("assessment").firstChild.tabIndex=-1;}
 el("helpForm").hidden=false;el("pauseLesson").hidden=false;
 readAfterRender=s.plan?.methods?.includes("spoken")||s.plan?.format==="spoken";
}
function nextPeriod(id){
 const index=periods.findIndex(l=>l.id===id);
 return periods.slice(index+1).find(l=>!completed.has(l.id));
}
function suggest(){
 const first=nextPeriod(null);
 status("");
 const selected=first||periods[0];
 el("schedule").value=selected.id;
 el("when").textContent=first?"UP NEXT · "+selected.subject:"TIMETABLE FINISHED";
 el("topic").textContent=first?first.title:"You’ve reached the end.";
 el("subjectLine").textContent=first?periodLabel(first):"Open the timetable to revisit a lesson.";
 el("openLesson").hidden=!first;el("openLesson").textContent="Open lesson";
}
function periodLabel(l){
 const match=/^d(\d+)-p(\d+)$/.exec(l.id);
 return match?"Day "+match[1]+" · Lesson "+match[2]:"Optional practice";
}
async function open(id){
 const s=await request("future/start",{lessonId:id});
 log.replaceChildren();follow=true;el("jump").hidden=true;
 el("message").value="";el("schedule").value=id;
 show(s);
 el("futureTitle").focus();
}
async function choose(p){if(!enabled){status("Future teaching is not activated. Classic remains available.");return;}profile=p;const state=await request("future/state");
 const panel=el("supportPreferences");panel.open=false;
 panel.replaceChildren(node("summary","My support and goals"));
 panel.ontoggle=()=>{
  if(panel.open&&panel.childElementCount===1)preferences(panel,session,p,body=>run(async()=>{
   await supportRequest(session,p,body);await choose(p);status("Preferences saved. Your work is safe.");
  })).catch(()=>panel.append(node("p","Support settings unavailable.")));
 };
 completed=new Set(state.progress.lessons.filter(l=>l.complete).map(l=>l.id));
 el("futureTitle").textContent="Hi, "+p.name+"!";el("intro").hidden=true;el("futureProfiles").hidden=true;el("futureLesson").hidden=false;follow=true;el("jump").hidden=true;el("conversation").replaceChildren();if(state.lesson){el("schedule").value=state.lesson.lessonId;show(state.lesson);
 const pos=sessionStorage.getItem(scope()+"/scroll");
 if(pos&&pos!=="end")thread.scrollTop=Number(pos);
 }else show(null);el("futureTitle").focus();}
async function init(){try{
 session=localStorage.getItem("astra-future-session-v1");if(!/^[a-f0-9]{32}$/.test(session||"")){session=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");localStorage.setItem("astra-future-session-v1",session);}
 const [data,config,catalog]=await Promise.all([request("tutor/profiles"),request("future/status"),request("curriculum")]);enabled=config.enabled===true;status(enabled?"":"AI lessons are unavailable. You can still use Classic.");
 periods=catalog.timetable.flatMap(d=>d.lessons);
 available=[...periods,...config.practice];
 for(const l of available){
  el("schedule").add(new Option(periodLabel(l)+" · "+l.subject+" · "+l.title,l.id));
 }
 for(const p of data.profiles){
  const c=node("div",null,"profile-card"),b=node("button","Choose "+p.name),name=node("h2",p.name);
  const portrait=node("span",p.name[0],"avatar");portrait.setAttribute("aria-hidden","true");name.prepend(portrait);
  const info=node("details");info.append(node("summary","About "+p.name),node("p",p.description));
  info.ontoggle=()=>{if(info.open&&!info.dataset.loaded){info.dataset.loaded="1";about(info,session,p)}};
  b.onclick=()=>run(()=>choose(p));b.disabled=!enabled;
  c.append(name,b,info);el("futureProfiles").append(c);
 }
 }catch{status("Couldn’t load your pupils. Refresh to try again, or use Classic.")}
}
function pick(){
 el("welcome").hidden=true;el("intro").hidden=false;el("futureProfiles").hidden=false;
 el("intro").querySelector("h1").focus();
}
el("pupilPath").onclick=pick;
el("home").onclick=()=>{el("intro").hidden=true;el("welcome").hidden=false;el("pupilPath").focus()};
el("backToProfiles").onclick=()=>{
 window.speechSynthesis?.cancel();el("message").value="";el("assessment").replaceChildren();
 el("settings").replaceChildren();el("speak").onclick=null;status("");profile=null;lesson=null;
 follow=true;notice.textContent="";el("futureLesson").hidden=true;log.replaceChildren();pick();
};
el("openLesson").onclick=()=>run(()=>open(nextPeriod(null).id));
el("checkReady").onclick=()=>run(async()=>show(await request("future/check-ready",{sessionId:lesson.id,revision:lesson.revision})));
el("restart").onclick=()=>run(async()=>{
 const next=await request("future/restart",{sessionId:lesson.id,revision:lesson.revision});
 log.replaceChildren();el("message").value="";follow=true;show(next);
});
el("useLesson").onclick=()=>run(()=>open(el("schedule").value));
el("nextLesson").onclick=()=>run(()=>open(nextPeriod(lesson.lessonId||lesson.lesson?.id).id));
for(const [label,message] of [["Pictures","Show me pictures just for now"],["Short steps","Shorter steps just for now"],["A different example","Can you give me another example?"],["Take a break","I need a break"]]){
 const button=node("button",label,"secondary");
 button.onclick=()=>run(()=>ask(message));el("requests").append(button);
}
el("helpForm").onsubmit=e=>{e.preventDefault();run(()=>ask(el("message").value))};
el("pauseLesson").onclick=()=>run(async()=>show(await request("future/human-help",{sessionId:lesson.id,revision:lesson.revision})));
init();
