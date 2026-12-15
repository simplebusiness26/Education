const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let catalog=null,config=null,current=null,day=1,busy=false,profile=null,prefs=null,session=null;
function say(text){$("status").textContent=text||"";}
async function api(path,body){
 const r=await fetch("/api/"+path,{method:body===undefined?"GET":"POST",headers:{...(body===undefined?{}:{"Content-Type":"application/json"}),...(profile?{"X-Demo-Session":session,"X-Demo-Profile":profile.id}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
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
async function progress(){const p=(await api("tutor/state")).progress,root=$("progressList");root.replaceChildren();root.append(node("p",p.lessons.filter(s=>s.complete).length+" completed lesson checks · "+p.aiToday+" / "+config.dailyAICallLimit+" weighted AI units today"));
 if(!Object.keys(p.skills).length)root.append(node("p","No learning evidence yet. Complete an activity to begin."));
 for(const [name,s] of Object.entries(p.skills)){const el=node("div",undefined,"evidence");el.append(node("strong",name.replace(/-/g," ")),node("p",s.correct+" correct / "+s.attempts+" attempts · "+s.wrong+" incorrect · "+s.independentChecks+" distinct independent checks"));root.append(el);}
 if(p.events.length){root.append(node("h2","Recent activity"));for(const e of p.events.slice().reverse())root.append(node("p",e.lessonId+" · "+e.outcome,"muted"));}
}
const formatLabels={text:"Written explanation",pictures:"Pictures and diagrams",spoken:"Spoken explanation",worked:"Worked examples",interactive:"Interactive activities"};
const paceLabels={standard:"Standard pace",short:"Smaller steps",structured:"Clear step-by-step sequence",challenge:"More challenge"};
function stopVoice(){if("speechSynthesis" in window)window.speechSynthesis.cancel();}
function readAloud(text,question=""){
 if(!("speechSynthesis" in window)){say("Read-aloud is unavailable on this device.");return;}
 const voices=window.speechSynthesis.getVoices().filter(v=>v.localService);
 if(!voices.length){say("No local voice available; the written explanation remains accessible.");return;}
 stopVoice();const u=new SpeechSynthesisUtterance(text+" "+question);u.voice=voices.find(v=>v.lang==="en-GB")||voices[0];u.rate=prefs?.pace==="short"?.8:.9;window.speechSynthesis.speak(u);
}
function updatePrefs(p){prefs=p;$("format").value=p.format;$("pace").value=p.pace;}
function briefing(state){
 profile=state.profile;updatePrefs(state.preferences);$("activeProfile").textContent=profile.name+" · Year 7";
 $("briefingTitle").textContent=profile.name+" — "+profile.needs;
 const r=$("briefingBody");r.replaceChildren(node("p",profile.description),node("h2","Synthetic KS2 SATs scores"));
 const scores=node("div",undefined,"scores");for(const [label,k] of [["Maths","maths"],["Reading","reading"],["Grammar, punctuation, spelling","gps"]]){const item=node("div",undefined,"activity");item.append(node("strong",String(profile.sats[k])),node("p",label));scores.append(item);}r.append(scores,node("p","100 is the expected standard. Scores alone do not identify specific learning gaps.","muted"),node("h2","Starting diagnostic evidence"));
 for(const [k,v] of Object.entries(profile.skills)){r.append(node("p",k.replace("mathematics-1","Equivalent fractions").replace("english-1","Reading inference").replace(/-/g," ")+": "+v.filter(x=>x.correct).length+" / "+v.length+" correct (synthetic independent items)"));}
 r.append(node("h2","Individual adjustments"));for(const a of profile.adjustments)r.append(node("p",a));
 current=state.lesson;show("briefing");
}
async function selectProfile(p){
 stopVoice();profile=p;current=null;$("lessonBody").replaceChildren();$("lessonPrefs").replaceChildren();$("helpArea").hidden=true;
 $("lessonTitle").textContent="Open a timetable lesson";$("lessonMeta").textContent="";
 const state=await api("tutor/state");briefing(state);$("profilePicker").hidden=true;$("app").hidden=false;drawSchedule();annual();
}
async function savePrefs(next){
 const result=await api("tutor/preferences",{preferences:next,...(current?{sessionId:current.id,revision:current.revision}:{})});
 updatePrefs(result.preferences);if(result.lesson){current=result.lesson;if(!$("lesson").hidden)lesson(result.lesson);}
}
function visual(root,v,interactive){
 if(!v)return;const p=node("div",undefined,"activity");p.append(node("strong","Tutor illustration"));
 if(v.type==="fraction-bars"){
 for(const row of v.rows){const bar=node("div",undefined,"bar");bar.style.gridTemplateColumns="repeat("+row.parts+",1fr)";bar.setAttribute("aria-label",row.label+" shaded");for(let i=0;i<row.parts;i++)bar.append(node("span",undefined,i<row.filled?"filled":""));p.append(node("p",row.label),bar);}
 if(interactive){const lab=node("p","Compare the shaded areas. Are they the same length?");const b=node("button","Reveal comparison","secondary");b.type="button";b.addEventListener("click",()=>{lab.textContent="Yes — the same length is shaded even though the number of pieces changes.";});p.append(lab,b);}
 }else if(v.type==="concept-map"){const list=node("ol");for(const item of v.items)list.append(node("li",item));p.append(list);}
 p.append(node("p",v.caption,"muted"));root.append(p);
}
function lesson(s){
 stopVoice();current=s.human?null:s;show("lesson");const root=$("lessonBody");root.replaceChildren();$("lessonPrefs").replaceChildren();
 if(s.human){$("lessonTitle").textContent=s.lesson.subject+" · "+s.lesson.title;$("lessonMeta").textContent="Human-led session";root.append(node("p",s.activity));$("helpArea").hidden=true;return;}
 if(s.preferences)updatePrefs(s.preferences);
 $("lessonTitle").textContent=s.subject+" · "+s.title;$("lessonMeta").textContent=profile.name+" · "+s.stage+" · "+s.attempts+" answers recorded";
 const meta=node("p",formatLabels[prefs.format]+" · "+paceLabels[prefs.pace]+" · "+(s.teaching?.level||"guided")+" · same curriculum objective","muted");root.append(meta);
 const conversation=node("div",undefined,"conversation");conversation.setAttribute("aria-live","polite");
 for(const t of s.turns||[]){const bubble=node("article",undefined,t.role==="pupil"?"bubble pupil":"bubble tutor");bubble.append(node("strong",t.role==="pupil"?profile.name:"AI tutor"),node("p",t.text));if(t.role==="tutor")bubble.append(node("small",t.source==="live-checked"?"Verified model response":t.source==="authored-fallback"||t.source==="authored-explanation"?"Authored teaching · live AI unavailable":"Lesson policy / assessment","muted"));conversation.append(bubble);}
 root.append(conversation);visual(root,s.visual,prefs.format==="interactive");
 $("helpArea").hidden=s.complete||s.stage==="awaiting-help"||s.stage==="paused";
 if(s.stage==="awaiting-help"){root.append(node("p","Welfare demonstration paused. No real school staff connected. Reset this synthetic profile for a new demonstration."));return;}
 if(s.stage==="paused"){if(s.exhausted){root.append(node("p","No unused questions remain. Choose another lesson; no independent completion recorded."));}else root.append(button("Resume as adult demonstrator",async()=>lesson(await api("tutor/resume",{sessionId:s.id,revision:s.revision,confirm:"ADULT DEMO RESUME"}))));return;}
 if(s.complete){root.append(node("h2","Independent check complete"),button("View learning record",async()=>{await progress();show("progress");}));return;}
 const question=node("div",undefined,"bubble tutor");question.append(node("strong",s.stage==="independent"?"Independent check":"Your tutor asks"),node("p",s.question));root.append(question);
 const answer=choice=>api("tutor/answer",{sessionId:s.id,revision:s.revision,index:s.index,choice}).then(lesson);
 if(s.options?.length){const choices=node("div",undefined,"choices");for(const choice of s.options)choices.append(button(choice,()=>answer(choice)));root.append(choices);}
 else{const form=node("form",undefined,"controls"),input=node("input");input.type="text";input.inputMode="decimal";input.maxLength=24;input.placeholder="Type your answer";input.setAttribute("aria-label","Your answer");const submit=node("button","Send answer");submit.type="submit";form.append(input,submit);form.addEventListener("submit",e=>{e.preventDefault();task(()=>answer(input.value.trim()));});root.append(form);}
 if(s.stage==="guided"){
 for(const [k,label] of Object.entries(formatLabels))$("lessonPrefs").append(button(label,()=>savePrefs({...prefs,format:k}),"secondary"));
 for(const [k,label] of Object.entries(paceLabels))if(k!=="standard")$("lessonPrefs").append(button(label,()=>savePrefs({...prefs,pace:k}),"secondary"));
 $("lessonPrefs").append(button("Take a short break",async()=>lesson(await api("tutor/human-help",{sessionId:s.id,revision:s.revision})),"secondary"));
 }
 if(prefs.format==="spoken"){const t=s.turns?.filter(x=>x.role==="tutor").at(-1)?.text||s.feedback;readAloud(t,s.question||"");}
}
async function openLesson(id,mode){lesson(await api("tutor/start",{lessonId:id,mode}));}
task(async()=>{
 try{session=localStorage.getItem("astra-demo-session-v1");}catch{}
 if(!/^[a-f0-9]{32}$/.test(session||"")){session=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");try{localStorage.setItem("astra-demo-session-v1",session);}catch{}}
 config=await api("config");catalog=await api("curriculum");const data=await api("tutor/profiles");
 setAi("Tutor "+data.version+" · "+(config.liveAIEnabled?"Live provider enabled; response labels distinguish sources":"Authored teaching mode · live AI not enabled"));
 for(const [id,labels] of [["format",formatLabels],["pace",paceLabels]])for(const [key,label] of Object.entries(labels)){const o=node("option",label);o.value=key;$(id).append(o);}
 for(const d of catalog.timetable){const opt=node("option","Week "+d.week+" · "+d.label);opt.value=String(d.day);$("day").append(opt);}
 for(const p of data.profiles){const card=node("div",undefined,"profile-card");card.append(node("h2",p.name),node("p",p.needs,"muted"),node("p",p.description),node("p","SATs: Maths "+p.sats.maths+" · Reading "+p.sats.reading+" · GPS "+p.sats.gps),button("Enter "+p.name+"'s profile",()=>selectProfile(p)));$("profileCards").append(card);}
 $("loading").hidden=true;$("profilePicker").hidden=false;
});
$("changeProfile").addEventListener("click",()=>task(async()=>{stopVoice();profile=null;current=null;$("app").hidden=true;$("profilePicker").hidden=false;$("lessonBody").replaceChildren();$("message").value="";}));
$("enterTimetable").addEventListener("click",()=>task(async()=>show("today")));
$("compareLesson").addEventListener("click",()=>task(()=>openLesson("d1-p1","lesson")));
$("preferencesForm").addEventListener("submit",e=>{e.preventDefault();task(()=>savePrefs({format:$("format").value,pace:$("pace").value}));});
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>task(async()=>{const page=b.dataset.page;if(page==="progress")await progress();if(page==="briefing"){briefing(await api("tutor/state"));return;}if(page==="lesson"){const s=(await api("tutor/state")).lesson;if(s){lesson(s);return;}}show(page);})));
$("day").addEventListener("change",()=>{day=Number($("day").value);drawSchedule();$("prevDay").disabled=day===1;$("nextDay").disabled=day===20;});
$("prevDay").addEventListener("click",()=>task(async()=>{day=Math.max(1,day-1);drawSchedule();}));
$("nextDay").addEventListener("click",()=>task(async()=>{day=Math.min(20,day+1);drawSchedule();}));
$("helpForm").addEventListener("submit",e=>{e.preventDefault();task(async()=>{if(!current)return;const message=$("message").value;if(!message.trim())return;$("message").value="";lesson(await api("tutor/message",{sessionId:current.id,revision:current.revision,message}));});});
$("humanHelp").addEventListener("click",()=>task(async()=>{if(current)lesson(await api("tutor/human-help",{sessionId:current.id,revision:current.revision}));}));
$("speak").addEventListener("click",()=>{if(current)readAloud(current.turns?.filter(x=>x.role==="tutor").at(-1)?.text||current.feedback,current.question||"");});
$("reset").addEventListener("click",()=>task(async()=>{if(!window.confirm("Reset only this pupil’s synthetic learning record?"))return;await api("tutor/reset",{confirm:"RESET PROFILE"});current=null;$("lessonTitle").textContent="Open a timetable lesson";$("lessonMeta").textContent="";$("lessonBody").replaceChildren();$("helpArea").hidden=true;await progress();}));
