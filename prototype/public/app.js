const $=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
let catalog=null,config=null,current=null,day=1,busy=false,profile=null,prefs=null,session=null;
function say(text){$("status").textContent=text||"";}
async function api(path,body){
 const r=await fetch("/api/"+path,{method:body===undefined?"GET":"POST",headers:{...(body===undefined?{}:{"Content-Type":"application/json"}),...(profile?{"X-Demo-Session":session,"X-Demo-Profile":profile.id}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
 const data=await r.json();if(!r.ok)throw Error(data.error||"Request failed");return data;
}
async function task(fn){if(busy)return;busy=true;say("Working…");document.querySelectorAll("button").forEach(b=>b.disabled=true);try{await fn();say("");}catch(e){say(e.message||"Something went wrong");}finally{busy=false;document.querySelectorAll("button").forEach(b=>b.disabled=false);$("prevDay").disabled=day===1;$("nextDay").disabled=day===20;}}
function show(page){document.body.classList.toggle("teaching",page==="lesson");document.querySelectorAll(".page").forEach(p=>p.hidden=p.id!==page);}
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
 stopVoice();profile=p;restoreDrafts();current=null;$("lessonBody").after($("lessonPrefs"));$("lessonBody").replaceChildren();$("lessonPrefs").replaceChildren();$("helpArea").hidden=true;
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
// Picture captions follow the public item order. No marking keys in the client.
const pictureCards={
 "english-1":["✉️ Hide letter|🤫 A secret?|🕒 Check clock|🚪 Waiting?","See|Infer"],
 "english-2":["🐾 crept|🏃 charged|🩰 tiptoed|🤺 lunged","Quiet|Strong"],
 "english-3":["💭 Suggests fear|😟 Maya seems nervous|🤲 Grips rail"],
 "english-4":["🌳 Trees give shade|🏆 We’re best!|📊 Poll backs shade|📢 All must agree","Has proof|Just a claim"],
 "science-1":["cell0 Nucleus|cell1 Cell membrane|cell2 Cytoplasm","DNA store|In and out|Reactions"],
 "science-2":["dots0 Shake in place|dots1 Slide past|dots2 Fly free","Solid|Liquid|Gas"],
 "science-4":["🚴 Speed up|📚 Lift book|♨️ Heat water","Motion|Height|Heat"],
 "history-1":["📔 Diary at time|📕 Book 100y later|📷 Photo at time|🎬 Film made later","At the time|Later story"],
 "history-2":["🏰 1485|📜 1215|👑 1066|🏘️ 1348"],
 "history-3":["🏞️ Land to use|🛡️ Service owed|🪙 Farm income|🧾 Rent due","Get|Owe"],
 "history-4":["⛔ Bridge shut|🌊 Flood hits bridge|↪️ Routes change"],
 "geography-2":["🌧️ Rain today|🌡️ 30 winters’ mean|💨 Wind tomorrow|🌦️ Rain over decades","Weather|Climate"],
 "geography-3":["🌊 Banks wear away|🪨 Stones move|🏖️ Sand settles","Erosion|Transport|Deposition"],
 "geography-4":["🌄 Flat land|💼 Jobs|🏞️ River|🚂 Rail links","Nature|People"],
 "computing-1":["😋 Drink|🥛 Get empty cup|🚰 Fill cup"],
 "computing-3":["③ 3|⑤ 5|⑧ 8|⓪ 0","5 or more|Less than 5"],
 "french-1":["👋 Bonjour|🚶 Au revoir|🌙 Bonsoir|🗓️ À bientôt","Hello|Bye"],
 "french-2":["●●● trois|● un|●●●● quatre|●● deux"],
 "french-3":["🧑 Alex|🙋 Je|🏷️ m’appelle"],
 "french-4":["⚽ J’aime le sport|⚽ Je n’aime pas le sport|🎵 J’aime la musique|🎵 Je n’aime pas la musique","Like|Dislike"],
 "art-and-design-1":["◯ Outline|● Disc|〽 Zigzag|▲ Triangle","Line|Shape"],
 "art-and-design-3":["🟠 Orange|🔵 Blue|🔴 Red|🟢 Green","Warm|Cool"],
 "design-and-technology-1":["🎒 Easy to carry|📏 Size limit|🗂️ Keep tidy|💷 Cost limit","Need|Limit"],
 "design-and-technology-2":["💧 Keeps dry|➰ Bends safely|🧱 Stays stiff","Rain cover|Soft strap|Firm frame"],
 "design-and-technology-3":["🛠️ Improve|📦 Make model|📏 Test"],
 "design-and-technology-4":["⚖️ Strength test passed|😍 Looks best|🔓 Users opened it|⭐ Must be perfect","Test result|View"],
 "citizenship-1":["🙋 Class turns|🚗 Speed limit|🎲 Game rule|⚖️ Theft ban","Group rule|Law"],
 "citizenship-2":["🔢 Count votes|💬 Explain choices|🗳️ Vote"],
 "citizenship-3":["👂 Hear other views|📣 Shout over|🎤 Let others speak|🚫 Ban other views","Respect|Disrespect"],
 "citizenship-4":["📊 Check results|💬 Ask locals|🤝 Act together"],
 "religious-education-1":["❓ Ask what it means|💬 Assume all agree|👂 Hear other views|🙉 Ignore views","Fair enquiry|Assume"],
 "religious-education-2":["📖 Words in text|🏛️ Past events|🔁 Repeated words|👥 Group tradition","Text|Context"],
 "religious-education-3":["💬 Give reasons|🔍 Spot issue|⚖️ Weigh choices"],
 "religious-education-4":["👥 Faith or none|🟰 All think alike|💬 Same faith, views vary|🏷️ Labels tell all","Views vary|All alike"],
 "pshe-1":["🤝 Agree next step|👂 Listen|💬 Speak calmly"],
 "pshe-2":["📷 Ask before posting|🏠 Post their address|🧑 Ask trusted adult|🔑 Share their password","Safe|Risk"],
 "pshe-3":["🧑 Tell trusted adult|🤐 Hide worry|🏫 Tell school staff|🌐 Tell strangers details","Get help|Unsafe"],
 "pshe-4":["☕ Take breaks|🌙 Skip sleep|🚶 Move|⌛ No breaks","Balanced|Off balance"],
 "physical-education-1":["💬 Review with teacher|👂 Hear safety rules|🏃 Led warm-up"],
 "physical-education-2":["🤝 Invite all|🚫 Leave one out|👂 Hear team|👉 Blame others","Team play|Unfair"],
 "physical-education-3":["💭 Reflect|👀 Watch teacher|🏃 Practise with teacher"],
 "physical-education-4":["🎯 Pick next skill|👉 Blame others|💬 Say what worked|🤷 Guess progress","Helpful|Unhelpful"]
};
const pictureGoals={
 numberline:"−4 → 7 steps right",balance:"□ + 3 = 9",grid:"Build 5 × 3",
 forces:"4 N ← ▣ → 9 N",map:"Set 4 cm · 1 cm = 2 km",counter:"4 + 3 = ?",
 binary:"Make 5",tone:"Mix 75% white",composition:"Top right ↗",
 rhythm:"4 beats · 2 parts each",tempo:"Set 120 BPM",dynamics:"Soft 2 → Loud 4",texture:"1 tune · No backing"
};
function pictureIcon(code){
 const icon=node("span",undefined,"pic-icon");
 icon.setAttribute("aria-hidden","true");
 if(code.startsWith("cell")){
  icon.classList.add("cell",code);
  icon.append(node("i"));
 }else if(code.startsWith("dots")){
  icon.classList.add("particles",code);
  for(let i=0;i<9;i++)icon.append(node("i"));
 }else icon.textContent=code;
 return icon;
}
function pictureBoard(workspace,a,d,model,local,draw){
 const [labels,bins]=pictureCards[a.id.replace("-activity-v1","")];
 const cards=labels.split("|"),sort=a.kind==="sort";
 const tray=node("div",undefined,"pic-tray");
 const makeCard=id=>{
  const i=a.items.findIndex(item=>item.id===id);
  const [icon,...words]=cards[i].trim().split(" ");
  const el=sort?local("",()=>{d.selected=d.selected===id?null:id;draw()}):node("div");
  el.className="pic-card";el.append(pictureIcon(icon),node("span",words.join(" ")));
  el.setAttribute("aria-label",a.items[i].label);
  if(sort)el.setAttribute("aria-pressed",String(d.selected===id));else el.setAttribute("role","img");
  el.draggable=true;
  el.ondragstart=e=>e.dataTransfer.setData("text/plain",id);
  return el;
 };
 function target(el,put){
  el.ondragover=e=>e.preventDefault();
  el.ondrop=e=>{
   e.preventDefault();const id=e.dataTransfer.getData("text/plain");
   if(!busy&&a.items.some(x=>x.id===id))put(id);
  };
 }
 if(sort){
  for(const item of a.items)if(!d.placements[item.id])tray.append(makeCard(item.id));
  if(tray.childElementCount)workspace.append(tray);
  const groups=node("div",undefined,"pic-groups");
  a.groups.forEach((g,i)=>{
   const bin=node("div",undefined,"pic-bin");
   const put=id=>{d.placements[id]=g.id;d.selected=null;draw()};
   const drop=local(bins.split("|")[i],()=>{if(d.selected)put(d.selected);else tray.querySelector("button")?.focus()});
   drop.setAttribute("aria-label",g.label);bin.append(drop);target(bin,put);
   for(const item of a.items)if(d.placements[item.id]===g.id)bin.append(makeCard(item.id));
   groups.append(bin);
  });
  workspace.append(groups);
 }else{
  d.order.forEach((id,i)=>{
   const row=node("div",undefined,"pic-row");
   const move=from=>{d.order.splice(i,0,d.order.splice(from,1)[0]);draw()};
   target(row,other=>move(d.order.indexOf(other)));
   row.append(node("strong",String(i+1)),makeCard(id));
   if(!model)for(const delta of [-1,1])if(d.order[i+delta]){
    const b=local(delta<0?"↑":"↓",()=>{[d.order[i],d.order[i+delta]]=[d.order[i+delta],id];draw()});
    b.setAttribute("aria-label",a.items.find(x=>x.id===id).label+(delta<0?" up":" down"));row.append(b);
   }
   workspace.append(row);
  });
 }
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

function usesPictures(){
 try{return sessionStorage.getItem(draftKey()+":view")!=="words"}catch{return true}
}
const activityDrafts=new Map();
function draftKey(){return "astra-work:"+session+":"+profile.id;}
function saveDrafts(){
 try{sessionStorage.setItem(draftKey(),JSON.stringify([...activityDrafts]));}catch{}
}
function restoreDrafts(){
 activityDrafts.clear();
 try{for(const [key,draft] of JSON.parse(sessionStorage.getItem(draftKey())||"[]"))activityDrafts.set(key,draft);}catch{}
}

// Predictable, read-only worked example. Never submit a demonstration as a pupil action.
function modelStep(a,d,step){
 if(a.kind==="pizza-sharing"){
  d.route="cut";d.cuts=step?2:1;d.shared=step===2?[0,1]:[];
  return [
   "I cut through the centre. Each side is half. What if I halve both pieces?",
   "Now there are four equal parts. The bottom number counts all four. Watch me move half.",
   "I moved two quarters. The plates match, so 2/4 = 1/2. How could you give your friend more than half?"
  ][step];
 }
 if(!step)return a.hint;
 if(a.kind==="sequence"){
  d.order=[a.firstStep,...d.order.filter(id=>id!==a.firstStep)];
  return "I started with “"+a.items.find(i=>i.id===a.firstStep).label+"”. What should follow, and why?";
 }
 if(a.kind==="sort"){
  d.placements[a.items[0].id]=a.firstGroup;
  return "I put “"+a.items[0].label+"” in “"+a.groups.find(g=>g.id===a.firstGroup).label+"”. Which clue helped me decide?";
 }
 const c=a.controls[0],next=c.start+(c.start<c.max?1:-1);
 d.values[c.id]=next;
 return "I changed "+c.label+" from "+c.start+" to "+next+". Look at the result. What would happen if we reversed that change?";
}
function interactiveActivity(root,s){
 const a=s.activity;if(!a||typeof a==="string")return;
 const key=(s.id||s.lesson.id)+":"+a.id;
 const fresh=()=>({route:"cut",cuts:0,shared:[],count:null,order:a.items?.map(i=>i.id)||[],placements:{},values:Object.fromEntries((a.controls||[]).map(c=>[c.id,c.start]))});
 const draft=activityDrafts.get(key)||{...fresh(),step:a.state?.attempts?-1:0};
 activityDrafts.set(key,draft);
 const modelling=draft.step>=0, d=modelling?fresh():draft;
 const pictures=usesPictures();
 const cue=modelling?modelStep(a,d,draft.step):a.prompt;
 const latest=s.turns?.at(-1)?.text;
 const instruction=prefs.pace==="structured"?(modelling?"Watch → Try → Explain → Check. ":"Try → Explain → Check. "):"";
 const challenge=prefs.pace==="challenge"&&!modelling?" Predict the result before you change anything.":"";
 const panel=node("section",undefined,"interactive-panel"),workspace=node("div"),status=node("p","","activity-feedback"),tools=node("div",undefined,"controls");
 const heading=node("h2",a.title);
 const shortGoal=a.kind==="pizza-sharing"?(modelling?["Two halves","Four quarters","½ = 2/4"][draft.step]:"Share ¾"):
 a.kind==="simulation"?pictureGoals[a.diagram]:
 a.kind==="sort"?(modelling?(draft.step?"One match":"Look at the cards"):"Tap a card, then a group"):
 (modelling?(draft.step?"First step":"Watch the order"):"Put in order");
 if(pictures){
  panel.classList.add("picture-mode");
  heading.textContent=shortGoal;
 }
 heading.tabIndex=-1;
 panel.append(node("small",s.human?"TEACHER-LED PE · planning only":modelling?"1 · Watch me":"2 · Your turn","muted"),heading,...(pictures?[]:[node("p",instruction+cue+challenge)]),workspace,tools,status);
 root.append(panel);status.setAttribute("role","status");
 const local=(label,fn)=>{const b=node("button",label,"secondary");b.type="button";b.addEventListener("click",()=>{if(!busy)fn()});return b;};
 function changeStep(step){
  draft.step=step;saveDrafts();lesson(s);
 }
 function draw(){
 const selector=document.activeElement?.matches("[data-piece]")?"[data-piece]":"button,select";
 const focus=[...workspace.querySelectorAll(selector)].indexOf(document.activeElement);
 saveDrafts();
 workspace.replaceChildren();
 if(pictures&&(a.kind==="sort"||a.kind==="sequence")){
  pictureBoard(workspace,a,d,modelling,local,draw);
 }else if(a.kind==="pizza-sharing"){
 const modes=node("div",undefined,"controls");for(const [v,label] of [["picture","Picture & hints"],["cut","Cut & share"]]){const b=local(label,()=>{d.route=v;draw()});b.setAttribute("aria-pressed",String(d.route===v));modes.append(b);}if(!pictures)workspace.append(modes);
 else if(d.route==="picture"&&d.count!==null){
  d.cuts=2;d.shared=Array.from({length:d.count},(_,i)=>i);d.route="cut";saveDrafts();
 }else d.route="cut";
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 600 290");svg.setAttribute("aria-label","Pizza cut into equal slices");svg.classList.add("pizza-scene");
 const cut=d.route==="cut",ready=d.cuts===2,x=cut?150:300;
 let art="";
 const plate=(cx,label)=>'<circle cx="'+cx+'" cy="128" r="122" fill="#fff" stroke="#80c9bb" stroke-width="5"/><circle cx="'+cx+'" cy="128" r="104" fill="#eaf8f6"/><text x="'+cx+'" y="277" font-size="19" text-anchor="middle" fill="#302554">'+label+'</text>';
 art+=plate(x,cut?"Your pizza":"One whole pizza");if(cut)art+=plate(450,"Friend's plate");
 for(let i=0;i<4;i++){const shared=cut&&ready&&d.shared.includes(i);art+='<g transform="translate('+(shared?450:x)+' 128) rotate('+90*i+')" '+(cut&&ready?'data-piece="'+i+'" tabindex="0" role="button" aria-label="Move slice '+(i+1)+'"':'')+'><path d="M0 0V-111A111 111 0 0 1 111 0Z" fill="#dc782e"/><path d="M0 0V-98A98 98 0 0 1 98 0Z" fill="'+(!cut&&i<d.count?"#7ed3bb":"#ffd568")+'"/><circle cx="28" cy="-64" r="15" fill="#c94332"/><circle cx="75" cy="-25" r="13" fill="#c94332"/>'+(!cut||ready?'<path d="M0 -111V0H111" stroke="white" stroke-width="4" fill="none"/>':'')+'</g>';}
 if(cut&&d.cuts===1)art+='<path d="M150 17V239" stroke="white" stroke-width="5"/>';
 if(cut&&!ready)art+='<path d="'+(d.cuts?'M39 128H261':'M150 17V239')+'" stroke="#633cc8" stroke-dasharray="7 6" stroke-width="5"/><g data-piece="-1" transform="translate('+(d.cuts?'39 128':'150 17')+')"><circle r="24" fill="white" stroke="#633cc8" stroke-width="5"/><path d="M0 0L26 -12" stroke="#633cc8" stroke-width="10" stroke-linecap="round"/></g>';
 svg.innerHTML=art;workspace.append(svg);
 const move=i=>{if(i<0||i>3)return;if(d.shared.includes(i))d.shared=d.shared.filter(j=>j!==i);else d.shared.push(i);draw();status.textContent=pictures?d.shared.length+"/4 shared":d.shared.length+" quarters on your friend’s plate, "+(4-d.shared.length)+" on yours.";};
 const advance=()=>{d.cuts=Math.min(2,d.cuts+1);draw();status.textContent=pictures?(d.cuts===1?"2 halves":"4 quarters"):d.cuts===1?"Two equal halves. Halve each again.":"Four quarters. How many go on the other plate?";};
 let drag=null;const point=e=>{const m=svg.getScreenCTM();return m?new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()):null;};
 svg.addEventListener("pointerdown",e=>{const el=e.target.closest("[data-piece]"),p=point(e);if(busy||!el||!p||drag||e.button!==0)return;e.preventDefault();drag={el,i:Number(el.dataset.piece),p,id:e.pointerId,t:el.getAttribute("transform")};svg.setPointerCapture(e.pointerId);});
 svg.addEventListener("pointermove",e=>{if(drag?.id!==e.pointerId)return;const p=point(e);if(!p)return;const dx=p.x-drag.p.x,dy=p.y-drag.p.y;drag.el.setAttribute("transform","translate("+dx+" "+dy+") "+drag.t);});
 svg.addEventListener("pointerup",e=>{if(drag?.id!==e.pointerId)return;const p=point(e),z=drag;drag=null;if(!p){draw();return;}if(z.i===-1){if((d.cuts?p.x-z.p.x:p.y-z.p.y)>=185)advance();else{draw();status.textContent="Follow the dotted line all the way across."}}else if(Math.hypot(p.x-z.p.x,p.y-z.p.y)<8||(p.x>300)!==d.shared.includes(z.i))move(z.i);else draw();});
 svg.addEventListener("pointercancel",()=>{drag=null;draw()});
 svg.addEventListener("keydown",e=>{const el=e.target.closest("[data-piece]");if(!busy&&el&&(e.key==="Enter"||e.key===" ")){e.preventDefault();move(Number(el.dataset.piece));}});
 const row=node("div",undefined,"controls");
 if(!cut){for(let i=0;i<=4;i++){const b=local(String(i),()=>{d.count=i;draw();status.textContent=i+" of four quarters selected."});b.setAttribute("aria-pressed",String(d.count===i));row.append(b);}}
 else if(!ready)row.append(local(pictures?(d.cuts?"Cut →":"Cut ↓"):d.cuts?"Cut across":"Cut down the middle",advance));
 else{row.append(node("p",pictures?d.shared.length+"/4":d.shared.length+" of 4 slices shared"));for(let i=0;i<4;i++)row.append(local(pictures?(d.shared.includes(i)?"↩ ":"→ ")+(i+1):(d.shared.includes(i)?"Return":"Share")+" slice "+(i+1),()=>move(i)));}
 workspace.append(node("p",pictures?(ready?"Tap a slice":"Follow the line"):cut?(ready?"Drag, tap or use the buttons to share slices.":"Drag the cutter along the dotted line, or use the cut button."):"Select how many slices to share."),row);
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
 if(pictures&&liveDiagram(preview,a.diagram,v))return;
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
 for(const c of a.controls){const label=node("label",c.label+" "),value=node("strong",String(d.values[c.id])),input=node("input");input.type="range";input.min=c.min;input.max=c.max;input.step=1;input.value=d.values[c.id];input.setAttribute("aria-label",c.label);label.append(value,input);input.addEventListener("input",()=>{d.values[c.id]=Number(input.value);value.textContent=input.value;render();saveDrafts()});workspace.append(label);}render();
 }
 if(focus>=0){
  const controls=workspace.querySelectorAll(selector);
  controls[Math.min(focus,controls.length-1)]?.focus();
 }
 }
 if(modelling){
  draw();workspace.inert=true;
  workspace.querySelectorAll("button:not(.pic-card):not(.pic-bin > button),select,input").forEach(el=>el.hidden=true);
  if(a.kind==="pizza-sharing")workspace.querySelectorAll("p").forEach(el=>el.hidden=true);
  const last=draft.step===(a.kind==="pizza-sharing"?2:1);
  tools.append(button(last?"My turn":pictures?"Next →":"Show the next step",()=>changeStep(last?-1:draft.step+1)),local("Listen",()=>readAloud(cue)));
  if(prefs.format==="spoken")readAloud(draft.step===0?latest||"": "",cue);
  heading.focus({preventScroll:true});$("lesson").scrollIntoView();
  return;
 }
 tools.append(local(pictures?"Replay":"Watch again",()=>changeStep(0)),local("Listen",()=>readAloud(a.prompt)),local("Hint",()=>{status.textContent=a.hint}),button("Send my answer",async()=>{
 let payload={activityId:a.id};
 if(a.kind==="pizza-sharing"){if(d.route==="cut"&&d.cuts!==2){status.textContent=pictures?"Cut twice.":"Finish both cuts first.";return;}if(d.route==="picture"&&d.count===null){status.textContent="Choose a number first.";return;}Object.assign(payload,{route:d.route,count:d.route==="cut"?d.shared.length:d.count,cuts:d.cuts});}
 else if(a.kind==="sequence")payload.order=d.order;
 else if(a.kind==="sort"){if(Object.keys(d.placements).length!==a.items.length){status.textContent=pictures?"Match all cards.":"Place every card in a group first.";return;}payload.placements=d.placements;}
 else payload.values=d.values;
 if(s.human){const result=await api("tutor/human-activity",{...payload,lessonId:s.lesson.id,revision:s.revision});status.textContent=result.feedback;return;}
 const result=await api("tutor/activity",{...payload,sessionId:s.id,revision:s.revision});lesson(result);
 }));
 if(a.state?.last?.correct){
  if(pictures)panel.append(node("p","Why? Think or say. · Not marked"));else panel.append(node("p",a.kind==="pizza-sharing"?"If every slice split in two, why would your friend still have the same share?":"Which feature helped you decide? What would change your answer?"));
  if(!pictures)panel.append(node("h3","Explain your reasoning"),node("p","Say how you worked it out, or think through the steps. Spoken reasoning is not recorded or marked."),local("Hear the explanation",()=>readAloud(a.state.last.feedback)));}
 draw();
 if(prefs.format==="spoken"&&draft.reflect!==s.index)readAloud(latest||"",cue);
 heading.focus({preventScroll:true});$("lesson").scrollIntoView();
}

function lesson(s){
 $("lessonBody").after($("lessonPrefs"));stopVoice();current=s.human?null:s;show("lesson");const root=$("lessonBody");root.replaceChildren();$("lessonPrefs").replaceChildren();
 const pictures=usesPictures();
 $("message").placeholder="Ask a question…";
 $("speak").textContent=pictures?"Read aloud":"Read explanation aloud";
 $("humanHelp").textContent=pictures?"Human help (demo)":"Request human help (demo)";
 const bar=node("div",undefined,"view-bar");
 const back=button("← Back",()=>{stopVoice();show("today")},"secondary");
 bar.append(back);
 if(s.human||s.stage==="guided"){
  for(const [label,value] of [["Words","words"],["Pictures","pictures"]]){
   const b=button(label,()=>{
    try{sessionStorage.setItem(draftKey()+":view",value)}catch{throw Error("Enable tab storage to change view.")}
    lesson(s);
   },"secondary");
   b.setAttribute("aria-pressed",String(pictures===(value==="pictures")));bar.append(b);
  }
 }
 root.append(bar);
 $("lessonMeta").textContent="Adult demo · Authored";
 if(s.human){$("lessonTitle").textContent=s.lesson.subject+" · "+s.lesson.title;$("lessonMeta").textContent="Human-led session";if(!pictures)root.append(node("p",typeof s.activity==="string"?s.activity:"Your teacher leads this physical lesson. Use the planning activity below."));interactiveActivity(root,s);$("helpArea").hidden=true;return;}
 if(s.preferences)updatePrefs(s.preferences);
 $("lessonTitle").textContent=s.subject+" · "+s.title;$("lessonMeta").textContent="Adult demo · Authored · "+(s.complete?"Complete":s.stage==="independent"?"Check":s.stage==="guided"?"Practice":s.stage);
 const meta=node("p",formatLabels[prefs.format]+" · "+paceLabels[prefs.pace]+" · "+(s.teaching?.level||"guided")+" · same curriculum objective","muted");if(!pictures)root.append(meta);
 const conversation=node("div",undefined,"conversation");conversation.setAttribute("aria-live","polite");
 for(const t of (s.turns||[]).slice(-1)){const bubble=node("article",undefined,t.role==="pupil"?"bubble pupil":"bubble tutor");bubble.append(node("strong",t.role==="pupil"?profile.name:"AI tutor"),node("p",t.text));if(t.role==="tutor")bubble.append(node("small",t.source==="live-checked"?"Verified model response":t.source==="authored-fallback"||t.source==="authored-explanation"?"Authored teaching · live AI unavailable":"Lesson policy / assessment","muted"));conversation.append(bubble);}
 if(pictures&&s.stage==="guided"){
  const turn=s.turns?.at(-1),last=s.activity?.state?.last;
  const more=node("details",undefined,"tutor-more");
  const checked=last&&turn?.text===last.feedback;
  const item=s.activity?.items?.find(x=>turn?.text?.includes("“"+x.label+"”"));
  const card=item&&pictureCards[s.activity.id.replace("-activity-v1","")][0].split("|")[s.activity.items.indexOf(item)];
  const step=turn?.text?.match(/^Look at step (\d+)/);
  const retry=card?"Check "+card.split(" ").slice(1).join(" "):step?"Check step "+step[1]:"Try again · See hint";
  const summary=checked?(last.correct?"✓ Well done":last.count===2?"½ now · Add 1":last.count===4?"Take 1 back":last.count===1?"Add 2 more":last.count===0?"Move 3 slices":retry):"Tutor · More";
  more.append(node("summary",summary),conversation);
  more.open=!checked&&s.turns?.at(-2)?.role==="pupil";
  root.append(more);
 }else root.append(conversation);
 if(s.stage==="guided"){
  const options=node("details");
  options.append(node("summary",pictures?"Pace & help":"Change pace, presentation or take a break"),$("lessonPrefs"));
  if(!pictures)root.append(options);
  if(s.visual&&!pictures){
   const extra=node("details");
   extra.append(node("summary","Compare another example"));
   visual(extra,s.visual,true);
   root.append(extra);
  }
  const active=activityDrafts.get(s.id+":"+s.activity?.id);
  const answering=active?.step===-1&&s.activity?.state.last?.correct&&active.reflect===s.index;
  if(!pictures||!answering)interactiveActivity(root,s);
  if(pictures)root.append(options);
 }
 $("helpArea").hidden=s.complete||s.stage==="awaiting-help"||s.stage==="paused";
 if(s.stage==="awaiting-help"){root.append(node("p","Welfare demonstration paused. No real school staff connected. Reset this synthetic profile for a new demonstration."));return;}
 if(s.stage==="paused"){if(s.exhausted){root.append(node("p","No unused questions remain. Choose another lesson; no independent completion recorded."));}else root.append(button("Resume as adult demonstrator",async()=>lesson(await api("tutor/resume",{sessionId:s.id,revision:s.revision,confirm:"ADULT DEMO RESUME"}))));return;}
 if(s.complete){root.tabIndex=-1;root.focus();root.append(node("h2","Independent check complete"),node("p",s.fact),node("p","You answered independently. Your guided practice and spoken thinking are separate from this result."),button("View learning record",async()=>{await progress();show("progress");}));return;}
 if(s.stage==="guided"){
 for(const [k,label] of Object.entries(formatLabels))$("lessonPrefs").append(button(label,()=>savePrefs({...prefs,format:k}),"secondary"));
 for(const [k,label] of Object.entries(paceLabels))$("lessonPrefs").append(button(label,()=>savePrefs({...prefs,pace:k}),"secondary"));
 $("lessonPrefs").append(button("Take a short break",async()=>lesson(await api("tutor/human-help",{sessionId:s.id,revision:s.revision})),"secondary"));
 }
 if(s.stage==="guided"&&s.activity){
  const draft=activityDrafts.get(s.id+":"+s.activity.id);
  if(!s.activity.state.last?.correct||draft.step>=0)return;
  if(draft.reflect!==s.index){
   root.append(button(pictures?"Try a question →":"I’ve thought it through · try a question",()=>{draft.reflect=s.index;saveDrafts();lesson(s);}));
   return;
  }
 }
 const question=node("div",undefined,"bubble tutor");question.append(node("strong",s.stage==="independent"?"Independent check":"Your tutor asks"),node("p",s.question));root.append(question);question.tabIndex=-1;question.focus();
 const answer=choice=>api("tutor/answer",{sessionId:s.id,revision:s.revision,index:s.index,choice}).then(lesson);
 if(s.options?.length){const choices=node("div",undefined,"choices");for(const choice of s.options)choices.append(button(choice,()=>answer(choice)));root.append(choices);}
 else{const form=node("form",undefined,"controls"),input=node("input");input.type="text";input.inputMode="decimal";input.maxLength=24;input.placeholder="Type your answer";input.setAttribute("aria-label","Your answer");const submit=node("button","Send answer");submit.type="submit";form.append(input,submit);form.addEventListener("submit",e=>{e.preventDefault();task(()=>answer(input.value.trim()));});root.append(form);}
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
$("changeProfile").addEventListener("click",()=>task(async()=>{document.body.classList.remove("teaching");stopVoice();profile=null;current=null;$("app").hidden=true;$("profilePicker").hidden=false;$("lessonBody").after($("lessonPrefs"));$("lessonBody").replaceChildren();$("message").value="";}));
$("enterTimetable").addEventListener("click",()=>task(async()=>show("today")));
$("compareLesson").addEventListener("click",()=>task(()=>openLesson("d1-p1","lesson")));
$("preferencesForm").addEventListener("submit",e=>{e.preventDefault();task(()=>savePrefs({format:$("format").value,pace:$("pace").value}));});
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>task(async()=>{const page=b.dataset.page;if(page==="progress")await progress();if(page==="briefing"){briefing(await api("tutor/state"));return;}if(page==="lesson"){const s=(await api("tutor/state")).lesson;if(s){lesson(s);return;}show("today");say("Pick a lesson first.");return;}show(page);})));
$("day").addEventListener("change",()=>{day=Number($("day").value);drawSchedule();$("prevDay").disabled=day===1;$("nextDay").disabled=day===20;});
$("prevDay").addEventListener("click",()=>task(async()=>{day=Math.max(1,day-1);drawSchedule();}));
$("nextDay").addEventListener("click",()=>task(async()=>{day=Math.min(20,day+1);drawSchedule();}));
$("helpForm").addEventListener("submit",e=>{e.preventDefault();task(async()=>{if(!current)return;const message=$("message").value;if(!message.trim())return;$("message").value="";lesson(await api("tutor/message",{sessionId:current.id,revision:current.revision,message}));});});
$("humanHelp").addEventListener("click",()=>task(async()=>{if(current)lesson(await api("tutor/human-help",{sessionId:current.id,revision:current.revision}));}));
$("speak").addEventListener("click",()=>{if(current)readAloud(current.turns?.filter(x=>x.role==="tutor").at(-1)?.text||current.feedback,current.stage==="guided"?current.activity?.prompt||"":current.question||"");});
$("reset").addEventListener("click",()=>task(async()=>{if(!window.confirm("Reset only this pupil’s synthetic learning record?"))return;await api("tutor/reset",{confirm:"RESET PROFILE"});activityDrafts.clear();saveDrafts();try{sessionStorage.removeItem(draftKey()+":view")}catch{}current=null;stopVoice();$("lessonPrefs").replaceChildren();$("lessonTitle").textContent="Open a timetable lesson";$("lessonMeta").textContent="";$("lessonBody").after($("lessonPrefs"));$("lessonBody").replaceChildren();$("helpArea").hidden=true;await progress();}));
