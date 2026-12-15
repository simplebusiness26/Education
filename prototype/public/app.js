const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let catalog=null,config=null,current=null,day=1,busy=false;
function say(text){$("status").textContent=text||"";}
async function api(path,body){
 const r=await fetch("/api/"+path,{method:body===undefined?"GET":"POST",headers:{...(body===undefined?{}:{"Content-Type":"application/json"})},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
 const data=await r.json();if(!r.ok)throw Error(data.error||"Request failed");return data;
}
async function task(fn){if(busy)return;busy=true;say("Working…");document.querySelectorAll("button").forEach(b=>b.disabled=true);try{await fn();say("");}catch(e){say(e.message||"Something went wrong");}finally{busy=false;document.querySelectorAll("button").forEach(b=>b.disabled=false);$("prevDay").disabled=day===1;$("nextDay").disabled=day===20;}}
function show(page){document.querySelectorAll(".page").forEach(p=>p.hidden=p.id!==page);}
function button(label,fn,cls){const b=node("button",label,cls);b.type="button";b.addEventListener("click",()=>task(fn));return b;}
function setAi(status){$("aiStatus").textContent=status;}
function drawSchedule(){
 $("day").value=String(day);const panel=$("schedule");panel.replaceChildren();const d=catalog.timetable[day-1];
 panel.append(node("h2","Week "+d.week+" · "+d.label));
 panel.append(node("p","08:30 Registration","muted"));
 for(const [i,l] of d.lessons.entries()){
  if(i===2)panel.append(node("p","11:00 Morning break","muted"));
  if(i===3)panel.append(node("p","12:20 Lunch","muted"));
  const row=node("div",undefined,"period");const label=node("div");
  label.append(node("strong",l.time+" · "+l.subject),node("p",l.title+(l.human?" · Human-led":""),"muted"));
  const buttons=node("div",undefined,"controls");buttons.append(button(l.human?"View activity":"Start lesson",()=>openLesson(l.id,"lesson")));
  if(!l.human)buttons.append(button("Revise",()=>openLesson(l.id,"revision"),"secondary"));row.append(label,buttons);panel.append(row);
 }
 panel.append(node("p","15:00 End of school • revision remains available","muted"));
}
function annual(){const p=$("annualList");p.replaceChildren();for(const [subject,terms] of Object.entries(catalog.annual)){const u=node("details",undefined,"unit");u.append(node("summary",subject));const list=node("ol");terms.forEach((t,i)=>list.append(node("li","Half-term "+(i+1)+": "+t)));u.append(list);p.append(u);}}
async function progress(){const p=await api("progress"),root=$("progressList");root.replaceChildren();root.append(node("p",p.lessons.filter(s=>s.complete).length+" completed lesson checks · "+p.aiToday+" / "+config.dailyAICallLimit+" weighted AI units today"));
 if(!Object.keys(p.skills).length)root.append(node("p","No learning evidence yet. Complete an activity to begin."));
 for(const [name,s] of Object.entries(p.skills)){const el=node("div",undefined,"evidence");el.append(node("strong",name.replace(/-/g," ")),node("p",s.correct+" correct / "+s.attempts+" attempts · "+s.wrong+" incorrect · "+s.independentChecks+" distinct independent checks"));root.append(el);}
 if(p.events.length){root.append(node("h2","Recent activity"));for(const e of p.events.slice().reverse())root.append(node("p",e.lessonId+" · "+e.outcome,"muted"));}
}
function fractionsBoard(root){const p=node("div",undefined,"activity");p.append(node("strong","Visual example — equal parts"));for(const [count,filled,label] of [[2,1,"1/2"],[4,2,"2/4"]]){const bar=node("div",undefined,"bar");bar.style.gridTemplateColumns="repeat("+count+",1fr)";bar.setAttribute("aria-label",label+" shaded");for(let i=0;i<count;i++)bar.append(node("span",undefined,i<filled?"filled":""));p.append(node("p",label),bar);}root.append(p);}
function lesson(s){
 current=s.human?null:s;show("lesson");const root=$("lessonBody");root.replaceChildren();
 if(s.human){$("lessonTitle").textContent=s.lesson.subject+" · "+s.lesson.title;$("lessonMeta").textContent="Human-led session";root.append(node("p",s.activity));$("helpArea").hidden=true;return;}
 $("lessonTitle").textContent=s.subject+" · "+s.title;$("lessonMeta").textContent=s.mode+" · "+s.stage+" · "+s.attempts+" answers recorded";
 if(s.stage!=="independent"){root.append(node("div",s.fact,"activity"));if(s.subject==="Mathematics"&&s.title==="Equivalent fractions")fractionsBoard(root);}
 const f=node("div",undefined,"feedback");f.append(node("strong","Tutor feedback"),node("p",s.feedback),node("small","Source: "+s.feedbackSource+(s.aiStatus?" · "+s.aiStatus:""),"muted"));root.append(f);
 if(s.previous)root.append(node("p","Saved evidence on this topic: "+s.previous.correct+" correct, "+s.previous.wrong+" incorrect.","muted"));
 $("helpArea").hidden=s.complete||s.stage==="awaiting-help"||s.stage==="paused";
 if(s.stage==="awaiting-help"){root.append(node("p","Welfare demonstration paused. No school staff are connected. Use the learning record to reset the demonstration."));return;}
 if(s.stage==="paused"){if(s.exhausted){root.append(node("p","No unused questions remain for this topic. Choose another lesson; no independent completion has been recorded."));}else{root.append(button("Resume as adult demonstrator",async()=>lesson(await api("resume",{sessionId:s.id,revision:s.revision,confirm:"ADULT DEMO RESUME"}))));}return;}
 if(s.complete){root.append(node("h2","Learning record saved"),button("View learning record",async()=>{await progress();show("progress");}));return;}
 root.append(node("h2",s.question));const choices=node("div",undefined,"choices");
 for(const choice of s.options)choices.append(button(choice,async()=>lesson(await api("answer",{sessionId:s.id,revision:s.revision,index:s.index,choice}))));
 root.append(choices);
}
async function openLesson(id,mode){lesson(await api("start",{lessonId:id,mode}));}
task(async()=>{config=await api("config");catalog=await api("curriculum");$("loading").hidden=true;$("app").hidden=false;setAi("Orchestration "+config.orchestrationVersion+" · "+(config.liveAIEnabled?"Live provider enabled · shared weighted cap "+config.dailyAICallLimit:"Authored-content fallback · live AI not enabled"));$("day").replaceChildren();for(const d of catalog.timetable){const opt=node("option","Week "+d.week+" · "+d.label);opt.value=String(d.day);$("day").append(opt);}drawSchedule();annual();show("today");});
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>task(async()=>{const page=b.dataset.page;if(page==="progress")await progress();show(page);})));
$("day").addEventListener("change",()=>{day=Number($("day").value);drawSchedule();$("prevDay").disabled=day===1;$("nextDay").disabled=day===20;});
$("prevDay").addEventListener("click",()=>task(async()=>{day=Math.max(1,day-1);drawSchedule();}));
$("nextDay").addEventListener("click",()=>task(async()=>{day=Math.min(20,day+1);drawSchedule();}));
$("helpForm").addEventListener("submit",e=>{e.preventDefault();task(async()=>{if(!current)return;const message=$("message").value;if(!message.trim())return;$("message").value="";lesson(await api("help",{sessionId:current.id,revision:current.revision,message}));});});
$("humanHelp").addEventListener("click",()=>task(async()=>{if(current)lesson(await api("human-help",{sessionId:current.id,revision:current.revision}));}));
$("speak").addEventListener("click",()=>{if(!current)return;if(!("speechSynthesis" in window)){say("Read-aloud is not supported on this device.");return;}const voices=window.speechSynthesis.getVoices().filter(v=>v.localService);if(!voices.length){say("No local speech voice is available on this device.");return;}window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance((current.stage==="independent"?"":current.fact+" ")+current.feedback+" "+(current.question||""));u.voice=voices.find(v=>v.lang==="en-GB")||voices[0];u.rate=.9;window.speechSynthesis.speak(u);});
$("reset").addEventListener("click",()=>task(async()=>{if(!window.confirm("Reset the shared demonstration learning record for all visitors?"))return;await api("reset",{confirm:"RESET DEMO"});current=null;$("lessonTitle").textContent="Open a timetable lesson";$("lessonMeta").textContent="";$("lessonBody").replaceChildren();$("helpArea").hidden=true;await progress();}));
