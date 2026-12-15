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
 if(p.guidedActivities?.length){root.append(node("h2","Guided interactive practice"));for(const a of p.guidedActivities)root.append(node("p",a.lessonId+" · "+a.correct+" correct / "+a.attempts+" guided attempts"));}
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
// Jamie's interactive approach: manipulate, check, reflect. No external scripts.
const activityDrafts=new Map();
function interactiveActivity(root,s){
 const a=s.activity;if(!a)return;
 const key=profile.id+":"+(s.id||s.lesson.id)+":"+a.id;
 let d=activityDrafts.get(key);
 if(!d){d={route:prefs.format==="interactive"||prefs.format==="pictures"?"cut":"picture",cuts:0,shared:[],count:null,order:a.items?.map(i=>i.id)||[],placements:{},values:Object.fromEntries((a.controls||[]).map(c=>[c.id,c.start]))};activityDrafts.set(key,d);}
 const panel=node("section",undefined,"interactive-panel"),workspace=node("div"),status=node("p",a.state?.last?.feedback||"","activity-feedback"),tools=node("div",undefined,"controls");
 panel.append(node("small",s.human?"TEACHER-LED PE · planning only":"GUIDED ACTIVITY · try it yourself","muted"),node("h2",a.title),node("p",a.prompt),workspace,tools,status);root.append(panel);status.setAttribute("role","status");
 const local=(label,fn)=>{const b=node("button",label,"secondary");b.type="button";b.addEventListener("click",()=>{if(!busy)fn()});return b;};
 function draw(){
 workspace.replaceChildren();
 if(a.kind==="pizza-sharing"){
 const modes=node("div",undefined,"controls");for(const [v,label] of [["picture","Picture & hints"],["cut","Cut & share"]]){const b=local(label,()=>{d.route=v;draw()});b.setAttribute("aria-pressed",String(d.route===v));modes.append(b);}workspace.append(modes);
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 600 290");svg.setAttribute("aria-label","Pizza cut into equal slices");svg.classList.add("pizza-scene");
 const cut=d.route==="cut",ready=d.cuts===2,x=cut?150:300;
 let art="";
 const plate=(cx,label)=>'<circle cx="'+cx+'" cy="128" r="122" fill="#fff" stroke="#80c9bb" stroke-width="5"/><circle cx="'+cx+'" cy="128" r="104" fill="#eaf8f6"/><text x="'+cx+'" y="277" font-size="19" text-anchor="middle" fill="#302554">'+label+'</text>';
 art+=plate(x,cut?"Your pizza":"One whole pizza");if(cut)art+=plate(450,"Friend's plate");
 for(let i=0;i<4;i++){const shared=cut&&ready&&d.shared.includes(i);art+='<g transform="translate('+(shared?450:x)+' 128) rotate('+90*i+')" '+(cut&&ready?'data-piece="'+i+'" tabindex="0" role="button" aria-label="Move slice '+(i+1)+'"':'')+'><path d="M0 0V-111A111 111 0 0 1 111 0Z" fill="#dc782e"/><path d="M0 0V-98A98 98 0 0 1 98 0Z" fill="#ffd568"/><circle cx="28" cy="-64" r="15" fill="#c94332"/><circle cx="75" cy="-25" r="13" fill="#c94332"/>'+(!cut||ready?'<path d="M0 -111V0H111" stroke="white" stroke-width="4" fill="none"/>':'')+'</g>';}
 if(cut&&d.cuts===1)art+='<path d="M150 17V239" stroke="white" stroke-width="5"/>';
 if(cut&&!ready)art+='<path d="'+(d.cuts?'M39 128H261':'M150 17V239')+'" stroke="#633cc8" stroke-dasharray="7 6" stroke-width="5"/><g data-piece="-1" transform="translate('+(d.cuts?'39 128':'150 17')+')"><circle r="24" fill="white" stroke="#633cc8" stroke-width="5"/><path d="M0 0L26 -12" stroke="#633cc8" stroke-width="10" stroke-linecap="round"/></g>';
 svg.innerHTML=art;workspace.append(svg);
 const move=i=>{if(d.shared.includes(i))d.shared=d.shared.filter(j=>j!==i);else d.shared.push(i);draw();};
 const advance=()=>{d.cuts=Math.min(2,d.cuts+1);draw();};
 let drag=null;const point=e=>{const m=svg.getScreenCTM();return m?new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()):null;};
 svg.addEventListener("pointerdown",e=>{const el=e.target.closest("[data-piece]"),p=point(e);if(busy||!el||!p||drag||e.button!==0)return;e.preventDefault();drag={el,i:Number(el.dataset.piece),p,id:e.pointerId,t:el.getAttribute("transform")};svg.setPointerCapture(e.pointerId);});
 svg.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId)return;const p=point(e);if(!p)return;const dx=p.x-drag.p.x,dy=p.y-drag.p.y;drag.el.setAttribute("transform","translate("+dx+" "+dy+") "+drag.t);});
 svg.addEventListener("pointerup",e=>{if(drag?.id!==e.pointerId)return;const p=point(e),z=drag;drag=null;if(!p){draw();return;}if(z.i===-1){if((d.cuts?p.x-z.p.x:p.y-z.p.y)>=185)advance();else{draw();status.textContent="Follow the dotted line all the way across."}}else if(Math.hypot(p.x-z.p.x,p.y-z.p.y)<8||(p.x>300)!==d.shared.includes(z.i))move(z.i);else draw();});
 svg.addEventListener("pointercancel",()=>{drag=null;draw()});
 svg.addEventListener("keydown",e=>{const el=e.target.closest("[data-piece]");if(!busy&&el&&(e.key==="Enter"||e.key===" ")){e.preventDefault();move(Number(el.dataset.piece));}});
 const row=node("div",undefined,"controls");
 if(!cut){for(let i=0;i<=4;i++){const b=local(String(i),()=>{d.count=i;draw()});b.setAttribute("aria-pressed",String(d.count===i));row.append(b);}}
 else if(!ready)row.append(local(d.cuts?"Cut across":"Cut down the middle",advance));
 else{row.append(node("p",d.shared.length+" of 4 slices shared"));for(let i=0;i<4;i++)row.append(local((d.shared.includes(i)?"Return":"Share")+" slice "+(i+1),()=>move(i)));}
 workspace.append(node("p",cut?(ready?"Drag, tap or use the buttons to share slices.":"Drag the cutter along the dotted line, or use the cut button."):"Select how many slices to share."),row);
 }else if(a.kind==="sequence"){
 const list=node("ol",undefined,"activity-sequence");
 d.order.forEach((id,i)=>{const item=node("li"),label=node("span",a.items.find(x=>x.id===id).label);item.draggable=true;item.addEventListener("dragstart",e=>e.dataTransfer.setData("text/plain",id));item.addEventListener("dragover",e=>e.preventDefault());item.addEventListener("drop",e=>{e.preventDefault();const from=d.order.indexOf(e.dataTransfer.getData("text/plain"));if(from>=0){d.order.splice(from,1);d.order.splice(i,0,e.dataTransfer.getData("text/plain"));draw();}});
 // Keyboard/touch alternatives
 item.append(label);for(const [delta,name] of [[-1,"Move up"],[1,"Move down"]])if(i+delta>=0&&i+delta<d.order.length)item.append(local(name,()=>{[d.order[i],d.order[i+delta]]=[d.order[i+delta],d.order[i]];draw()}));list.append(item);});workspace.append(list);
 }else if(a.kind==="sort"){
 const cards=node("div",undefined,"sort-cards");for(const item of a.items){const card=node("div",undefined,"sort-card");card.draggable=true;card.addEventListener("dragstart",e=>e.dataTransfer.setData("text/plain",item.id));card.append(node("strong",item.label));const select=node("select");select.setAttribute("aria-label","Group for "+item.label);const blank=node("option","Choose a group");blank.value="";select.append(blank);for(const g of a.groups){const opt=node("option",g.label);opt.value=g.id;select.append(opt);}select.value=d.placements[item.id]||"";select.addEventListener("change",()=>{if(select.value)d.placements[item.id]=select.value;else delete d.placements[item.id];draw()});card.append(select);cards.append(card);}workspace.append(cards);
 const bins=node("div",undefined,"sort-bins");for(const g of a.groups){const bin=node("div",undefined,"sort-bin");bin.append(node("strong",g.label));for(const item of a.items.filter(i=>d.placements[i.id]===g.id))bin.append(node("p",item.label));bin.addEventListener("dragover",e=>e.preventDefault());bin.addEventListener("drop",e=>{e.preventDefault();const id=e.dataTransfer.getData("text/plain");if(a.items.some(i=>i.id===id)){d.placements[id]=g.id;draw()}});bins.append(bin);}workspace.append(bins);
 }else if(a.kind==="simulation"){
 const preview=node("div",undefined,"simulation-preview");workspace.append(preview);
 const render=()=>{const v=d.values;preview.replaceChildren();
 const cells=(n,fill,cols)=>{const g=node("div",undefined,"sim-grid");g.style.gridTemplateColumns="repeat("+cols+",minmax(0,1fr))";for(let i=0;i<n;i++){const e=node("span",fill(i));g.append(e);}preview.append(g);};
 switch(a.diagram){
 case "numberline":cells(21,i=>i-10===v.position?"● "+(i-10):String(i-10),7);break;
 case "balance":preview.append(node("p","Left: "+(v.mass+3)+" units  ⚖  Right: 9 units"),node("p",v.mass+3===9?"Balanced":v.mass+3<9?"Right is heavier":"Left is heavier"));break;
 case "grid":cells(v.length*v.width,()=>"■",v.length);preview.append(node("p","Area "+v.length*v.width+" · perimeter "+2*(v.length+v.width)));break;
 case "forces":preview.append(node("p","← "+v.left+" N    |    "+v.right+" N →"),node("p","Resultant "+Math.abs(v.right-v.left)+" N "+(v.right===v.left?"balanced":v.right>v.left?"right":"left")));break;
 case "map":preview.append(node("p",v.distance+" cm on map = "+v.distance*2+" km"));break;
 case "binary":preview.append(node("p",""+v.four+v.two+v.one+" = "+(4*v.four+2*v.two+v.one)));break;
 case "tone":{const sw=node("div",undefined,"tone-swatch");sw.style.backgroundColor="rgb("+[60,105,180].map(c=>Math.round(c+(255-c)*v.white/100)).join(",")+")";preview.append(sw,node("p",v.white+"% white"));break;}
 case "composition":cells(9,i=>i===v.y*3+v.x?"●":"·",3);break;
 case "rhythm":cells(v.beats*v.division,i=>i%v.division===0?"●":"·",v.division);break;
 case "tempo":preview.append(node("p",v.bpm+" BPM · "+(v.bpm/60).toFixed(2)+" beats per second"));break;
 case "dynamics":preview.append(node("p","First "+ "▮".repeat(v.first)+" · Second "+"▮".repeat(v.second)));break;
 case "texture":preview.append(node("p","Melody "+"♪ ".repeat(v.lines)),node("p","Accompaniment "+"♫ ".repeat(v.accompaniment)));break;
 default:preview.append(node("p",Object.entries(v).map(([k,n])=>k+": "+n).join(" · ")));
 }};
 for(const c of a.controls){const label=node("label",c.label+" "),value=node("strong",String(d.values[c.id])),input=node("input");input.type="range";input.min=c.min;input.max=c.max;input.step=1;input.value=d.values[c.id];input.setAttribute("aria-label",c.label);label.append(value,input);input.addEventListener("input",()=>{d.values[c.id]=Number(input.value);value.textContent=input.value;render()});workspace.append(label);}render();
 }
 }
 tools.append(local("Listen",()=>readAloud(a.prompt)),local("Hint",()=>{status.textContent=a.hint}),button("Check activity",async()=>{
 let payload={activityId:a.id};
 if(a.kind==="pizza-sharing"){if(d.route==="cut"&&d.cuts!==2){status.textContent="Finish both cuts first.";return;}if(d.route==="picture"&&d.count===null){status.textContent="Choose a number first.";return;}Object.assign(payload,{route:d.route,count:d.route==="cut"?d.shared.length:d.count,cuts:d.cuts});}
 else if(a.kind==="sequence")payload.order=d.order;
 else if(a.kind==="sort"){if(Object.keys(d.placements).length!==a.items.length){status.textContent="Place every card in a group first.";return;}payload.placements=d.placements;}
 else payload.values=d.values;
 if(s.human){const result=await api("tutor/human-activity",{...payload,lessonId:s.lesson.id,revision:s.revision});status.textContent=result.feedback;return;}
 const result=await api("tutor/activity",{...payload,sessionId:s.id,revision:s.revision});lesson(result);
 }));
 if(a.state?.last?.correct){panel.append(node("h3","Explain your reasoning"),node("p","Say how you worked it out, or think through the steps. Spoken reasoning is not recorded or marked."),local("Hear the explanation",()=>readAloud(a.state.last.feedback)));}
 draw();
}

function lesson(s){
 stopVoice();current=s.human?null:s;show("lesson");const root=$("lessonBody");root.replaceChildren();$("lessonPrefs").replaceChildren();
 if(s.human){$("lessonTitle").textContent=s.lesson.subject+" · "+s.lesson.title;$("lessonMeta").textContent="Human-led session";root.append(node("p",typeof s.activity==="string"?s.activity:"Your teacher leads this physical lesson. Use the planning activity below."));interactiveActivity(root,s);$("helpArea").hidden=true;return;}
 if(s.preferences)updatePrefs(s.preferences);
 $("lessonTitle").textContent=s.subject+" · "+s.title;$("lessonMeta").textContent=profile.name+" · "+s.stage+" · "+s.attempts+" answers recorded";
 const meta=node("p",formatLabels[prefs.format]+" · "+paceLabels[prefs.pace]+" · "+(s.teaching?.level||"guided")+" · same curriculum objective","muted");root.append(meta);
 const conversation=node("div",undefined,"conversation");conversation.setAttribute("aria-live","polite");
 for(const t of s.turns||[]){const bubble=node("article",undefined,t.role==="pupil"?"bubble pupil":"bubble tutor");bubble.append(node("strong",t.role==="pupil"?profile.name:"AI tutor"),node("p",t.text));if(t.role==="tutor")bubble.append(node("small",t.source==="live-checked"?"Verified model response":t.source==="authored-fallback"||t.source==="authored-explanation"?"Authored teaching · live AI unavailable":"Lesson policy / assessment","muted"));conversation.append(bubble);}
 root.append(conversation);visual(root,s.visual,prefs.format==="interactive");if(s.stage==="guided")interactiveActivity(root,s);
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
$("reset").addEventListener("click",()=>task(async()=>{if(!window.confirm("Reset only this pupil’s synthetic learning record?"))return;await api("tutor/reset",{confirm:"RESET PROFILE"});for(const key of activityDrafts.keys())if(key.startsWith(profile.id+":"))activityDrafts.delete(key);current=null;$("lessonTitle").textContent="Open a timetable lesson";$("lessonMeta").textContent="";$("lessonBody").replaceChildren();$("helpArea").hidden=true;await progress();}));
