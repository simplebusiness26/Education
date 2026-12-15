const el=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
let profile=null,session=null,lesson=null,periods=[],enabled=false,busy=false;
const status=text=>el("futureStatus").textContent=text;
const request=async(path,body)=>{const r=await fetch("/api/"+path,{method:body===undefined?"GET":"POST",headers:{"X-Future-Key":el("access").value,"X-Demo-Session":session||"","X-Demo-Profile":profile?.id||"",...(body===undefined?{}:{"Content-Type":"application/json"})},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});const data=await r.json();if(!r.ok)throw Error(data.error||"Request failed");return data;};
const run=async fn=>{if(busy)return;busy=true;try{await fn()}catch(e){status(e.message)}finally{busy=false}};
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
function show(s,append=true){
 lesson=s;el("assessment").replaceChildren();el("helpForm").hidden=true;el("nextLesson").hidden=true;el("pauseLesson").hidden=true;
 if(!s)return;
 el("openLesson").hidden=!s.complete&&!s.human;el("schedule").hidden=!s.complete&&!s.human;
 if(s.human){el("conversation").append(node("p","This is a supervised, human-led activity. It is not marked complete by AI."));el("nextLesson").hidden=false;return;}
 if(append){const turn=node("div",null,"activity");turn.append(node("strong","Tutor"),node("p",s.feedback||""));const d=draw(s.diagram);if(d)turn.append(d);if(s.feedbackSource==="live-checked")turn.append(node("small","Verified live AI response"));el("conversation").append(turn);}
 if(s.complete){el("nextLesson").hidden=false;status("Lesson complete · independent evidence saved.");return;}
 if(s.welfarePause||s.stage==="awaiting-help"){status("Teaching paused for welfare review. No live school staff are connected.");return;}
 if(s.stage==="paused"){status("Lesson paused.");const b=node("button","Resume adult demonstration");b.onclick=()=>run(async()=>show(await request("future/resume",{sessionId:s.id,revision:s.revision,confirm:"ADULT DEMO RESUME"})));el("assessment").append(b);return;}
 if(s.question){const a=el("assessment");a.append(node("h3",s.stage==="independent"?"Independent check":"Try this"));a.append(node("p",s.question));const submit=answer=>run(async()=>{const next=await request("future/answer",{sessionId:s.id,revision:s.revision,index:s.index,choice:answer});el("conversation").append(node("p","You: "+answer));show(next);});if(s.interaction?.kind==="fraction-selection"){const parts=s.interaction.parts,selected=new Set(),board=node("div",null,"choices"),counter=node("p","0 of "+parts+" selected");board.setAttribute("role","group");board.setAttribute("aria-label","Select equal parts");for(let i=0;i<parts;i++){const b=node("button","Part "+(i+1));b.type="button";b.setAttribute("aria-pressed","false");b.onclick=()=>{if(selected.has(i))selected.delete(i);else selected.add(i);b.setAttribute("aria-pressed",String(selected.has(i)));counter.textContent=selected.size+" of "+parts+" selected";};board.append(b);}const send=node("button","Send my answer");send.onclick=()=>submit(selected.size+"/"+parts);a.append(board,counter,send);}else if(s.options?.length){for(const option of s.options){const b=node("button",option);b.onclick=()=>submit(option);a.append(b);}}else{const form=node("form"),input=node("input");input.required=true;input.maxLength=40;input.setAttribute("aria-label","Your answer");const b=node("button","Send my answer");form.append(input,b);form.onsubmit=e=>{e.preventDefault();submit(input.value)};a.append(form);}}
 el("helpForm").hidden=false;el("pauseLesson").hidden=false;
}
async function open(){const s=await request("future/start",{lessonId:el("schedule").value});el("conversation").replaceChildren();status("Future · live AI test");show(s);}
async function choose(p){if(!enabled){status("Future teaching is not activated. Classic remains available.");return;}profile=p;const state=await request("future/state");el("futureTitle").textContent=p.name+" · Future tutor";el("futureProfiles").hidden=true;el("futureLesson").hidden=false;el("conversation").replaceChildren();if(state.lesson){el("schedule").value=state.lesson.lessonId;show(state.lesson);}else show(null);}
async function init(){try{
 session=localStorage.getItem("astra-future-session-v1");if(!/^[a-f0-9]{32}$/.test(session||"")){session=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");localStorage.setItem("astra-future-session-v1",session);}
 const [data,config,catalog]=await Promise.all([request("tutor/profiles"),request("future/status"),request("curriculum")]);enabled=config.enabled===true;status(enabled?"Future live testing available to authorised adults.":"Future not activated · Classic remains available.");
 periods=catalog.timetable.flatMap(d=>d.lessons);for(const l of periods){const opt=node("option",l.id+" · "+(l.subject||l.title||l.topicId));opt.value=l.id;el("schedule").append(opt);}
 for(const p of data.profiles){const c=node("div",null,"profile-card"),b=node("button","Choose "+p.name);b.onclick=()=>run(()=>choose(p));c.append(node("h2",p.name),node("p",p.description),b);el("futureProfiles").append(c);}
 }catch(e){status("Unable to load Future: "+e.message)}}
 el("backToProfiles").onclick=()=>{profile=null;lesson=null;el("futureLesson").hidden=true;el("futureProfiles").hidden=false;el("conversation").replaceChildren();};
 el("openLesson").onclick=()=>run(open);
 el("nextLesson").onclick=()=>run(async()=>{const i=periods.findIndex(x=>x.id===(lesson.lessonId||lesson.lesson?.id));if(i<0||i+1>=periods.length){status("End of demonstration timetable.");return;}el("schedule").value=periods[i+1].id;await open();});
 el("helpForm").onsubmit=e=>{e.preventDefault();run(async()=>{const message=el("message").value;const next=await request("future/help",{sessionId:lesson.id,revision:lesson.revision,message});el("message").value="";el("conversation").append(node("p",next.welfarePause?"You: [Welfare concern not displayed]":next.feedbackSource==="live-checked"?"You: "+message:"You: [Request processed]"));show(next);});};
 el("pauseLesson").onclick=()=>run(async()=>show(await request("future/human-help",{sessionId:lesson.id,revision:lesson.revision})));
 init();
