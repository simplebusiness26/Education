const el=id=>document.getElementById(id);
const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
const button=(label,click)=>{const n=make("button",label);n.onclick=click;return n};
const when=ms=>new Date(ms).toLocaleString("en-GB");
const open=r=>["open","acknowledged"].includes(r.status);
let rows=[],selected="",busy=false;
const key="astra-future-session-v1";
let session=localStorage.getItem(key);
if(!/^[a-f0-9]{32}$/.test(session||"")){
 session=crypto.randomUUID().replaceAll("-","");localStorage.setItem(key,session);
}
async function request(profile,body){
 const response=await fetch("/api/future/teacher",{method:body?"POST":"GET",cache:"no-store",
  headers:{"X-Demo-View":"teacher-v1","X-Demo-Profile":profile,"X-Demo-Session":session,"Content-Type":"application/json"},
  body:JSON.stringify(body)});
 const result=await response.json();if(!response.ok)throw Error(result.error);
 return result;
}
async function load(profile,body){
 if(busy)return;
 busy=true;el("status").textContent="Checking records…";
 try{
  if(body)await request(profile,body);
  const {profiles}=await (await fetch("/api/tutor/profiles")).json();
  rows=await Promise.all(profiles.map(p=>request(p.id)));
  for(const p of rows){
   if(el("pupil").options.length<=rows.length)el("pupil").add(new Option(p.name,p.id));
   for(const s of [p.subject,...p.objectives.map(x=>x.subject)]){
    if(s&&![...el("subject").options].some(o=>o.value===s))el("subject").add(new Option(s,s));
   }
  }
  el("status").textContent=(body?"Recorded in this demo. ":"")+(rows[0].enabled?"Future enabled.":"Future inference disabled. Saved evidence only.")+" Updated "+when(Date.now());
  render();
 }catch(e){el("status").textContent=e.message}
 finally{busy=false}
}
function controls(root,p,target,actions){
 const reason=make("select","");reason.setAttribute("aria-label","Intervention note or reason");
 reason.add(new Option("Select a note…",""));for(const text of p.reasons)reason.add(new Option(text,text));
 root.append(reason);
 for(const action of actions)root.append(button(action.replaceAll("-"," "),()=>{
  if(!reason.value){reason.focus();el("status").textContent="Choose a note first.";return}
  load(p.id,{action,target,revision:p.revision,reason:reason.value});
 }));
}
function inspect(id){selected=id;render();el("detail").scrollIntoView();el("detail").querySelector("h2")?.focus()}
function render(){
 const roster=el("roster"),queue=el("queue"),detail=el("detail");
 const operations=el("operations");
 for(const r of [roster,queue,detail,operations])r.replaceChildren();
 detail.hidden=true;
 const urgency=el("urgency").value,subject=el("subject").value;
 const events=[];
 const active=rows.filter(p=>p.lesson).length;
 const count=rows.reduce((n,p)=>n+p.reviews.filter(r=>open(r)&&r.type!=="service").length,0);
 el("overview").textContent=count?count+" open "+(count===1?"request":"requests")+" to check. Select Needs support.":active?"Select a pupil to see their latest work.":"Try a pupil lesson first, then return here and press Refresh.";
 for(const p of rows){
  if(el("pupil").value&&el("pupil").value!==p.id)continue;
  if(subject&&subject!==p.subject&&!p.objectives.some(o=>o.subject===subject))continue;
  const card=make("article","");
  card.append(make("h3",p.name),make("strong",p.title||"No lesson yet"),make("p",[p.subject,p.stage,p.completed+" completed"].filter(Boolean).join(" · ")),
   make("p",p.plan.format+" · "+p.plan.pace+" pace"),
   make("p",p.objectives.reduce((n,o)=>n+o.independent,0)+" independent passes · "+p.reviews.filter(r=>r.type!=="service"&&open(r)).length+" open"),
   make("p",p.objectives.filter(o=>["difficulty","needs verification","due"].includes(o.status)).map(o=>o.title+" · "+o.status).join(", ")),
   button("Inspect "+p.name,()=>inspect(p.id)));
  const badge=make("span",p.name[0]);badge.className="avatar";badge.setAttribute("aria-hidden","true");
  card.firstChild.prepend(badge);
  roster.append(card);
  for(const r of p.reviews){
   if(urgency==="closed"?open(r):!open(r)||urgency&&urgency!==r.severity)continue;
   if(subject&&(p.objectives.find(o=>o.id===r.objective)?.subject||p.subject)!==subject)continue;
   events.push([p,r]);
  }
  if(p.id!==selected)continue;
  detail.hidden=false;
  const title=make("h2",p.name+" · learning record");title.tabIndex=-1;
  detail.append(title,make("p",p.adjustments.join(" · ")),make("p",p.missing.length?"Earlier lessons with no record · "+p.missing.map(x=>x.replace(/^d(\d+)-p(\d+)$/,"Day $1, lesson $2")).join(" · "):""));
  if(p.coverage){
   const c=p.coverage,review=make("details","");
   review.append(make("summary",c.scheduled+" scheduled periods · "+c.objectives+" objectives · "+c.review.length+" mappings awaiting teacher validation"),make("p",c.review.join(", ")));
   detail.append(review);
  }
  if(p.lesson)detail.append(make("p","Choose a note before taking action."));
  if(p.lesson&&p.stage!=="completed")controls(detail,p,p.lesson,[p.stage==="paused"?"resume":"pause","review"]);
  for(const o of p.objectives){
   const a=make("article","");
   a.append(make("h3",o.title+" · "+o.status),make("p",o.independent+" independent passes · "+o.assisted+" assisted passes"+(o.due?" · revisit "+when(o.due):"")+(o.assigned?" · practice assigned":"")));
   if(o.suggestion)a.append(make("p",o.suggestion));
   const links=Object.entries(p.links).filter(([,v])=>v[0]===o.id);
   for(const [to,[,why]] of links)a.append(make("p","Link to "+to+" · "+why));
   controls(a,p,o.id,[...o.assigned?[]:["assign"],...links.length?[o.ignored?"restore-link":"ignore-link"]:[]]);
   detail.append(a);
  }
  detail.append(make("h3","Evidence · latest first"));
  for(const x of [...p.attempts].reverse()){
   const a=make("details","");a.append(make("summary",[p.objectives.find(o=>o.id===x.objective)?.title||x.objective,x.independent?"Independent":"Guided",x.correct?"correct":"retry",x.disputed?"disputed":""].join(" ")),
    make("p",[when(x.at),x.kind,x.source,x.plan.format,x.plan.pace,"difficulty "+x.difficulty,x.delayed?"delayed recall":"",x.detail].filter(Boolean).join(" · ")));
   controls(a,p,x.id,[x.disputed?"restore":"dispute"]);detail.append(a);
  }
  const audit=make("details","");audit.append(make("summary","Action history"));detail.append(audit);
  for(const x of [...p.history].reverse())audit.append(make("p",[when(x.at),x.action,x.target,x.reason].join(" · ")));
 }
 if(!roster.childElementCount)roster.append(make("p","No pupils match these filters."));
 events.sort(([,a],[,b])=>a.severity.localeCompare(b.severity)||b.updated-a.updated);
 for(const [p,r] of events){
  const a=make("article","");
  if(r.severity==="priority")a.className="priority";
  a.append(make("h3",p.name+" · "+r.reason),make("strong",[r.severity,r.status,r.objective,r.lesson].join(" · ")),
   make("p",when(r.updated)+" · "+r.source+" · count "+r.count),make("p",r.detail||""),make("p",r.tried+". "+r.next+"."),
   button("Open evidence",()=>inspect(p.id)));
  for(const h of r.history)a.append(make("p",when(h.at)+" · "+h.action+" · "+h.reason));
  if(open(r))controls(a,p,r.id,[...r.status==="open"?["acknowledge"]:[],"note","resolve","dismiss"]);
  (r.type==="service"?operations:queue).append(a);
 }
 if(!operations.childElementCount)operations.append(make("p","No matching interruptions."));
 if(!queue.childElementCount)queue.append(make("p","No matching requests."));
}
for(const id of ["pupil","subject","urgency"])el(id).onchange=render;
el("refresh").onclick=()=>load();load();
