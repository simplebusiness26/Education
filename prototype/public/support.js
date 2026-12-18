const el=id=>document.getElementById(id),root=el("panels");
let session=localStorage.getItem("astra-future-session-v1");
if(!/^[a-f0-9]{32}$/.test(session||"")){
 session=crypto.randomUUID().replaceAll("-","");localStorage.setItem("astra-future-session-v1",session);
}
let access,record,busy=false;
const add=(host,type,value,cls)=>{const node=document.createElement(type);if(value!=null)node.textContent=value;if(cls)node.className=cls;host.append(node);return node};
const button=(host,label,fn)=>{const b=add(host,"button",label);b.onclick=fn;return b};
function field(host,title,values,current){
 const label=add(host,"label",title),n=add(label,values?"select":"input");
 if(values)for(const s of values)n.add(new Option(s,s,false,s===current));
 else{n.maxLength=24;n.value=current||""}
 return n;
}
const date=t=>new Date(t).toLocaleString("en-GB");
const pretty=s=>s.replace(/([A-Z])/g," $1").replaceAll("-"," ");
function detail(parent,label,content){
 const d=add(parent,"details");add(d,"summary",label);
 if(content)describe(d,content);
 return d;
}
function describe(host,x){
 for(const [k,v] of Object.entries(x||{})){
  if(v==null||["id","item","attempt","proofId","target"].includes(k))continue;
  if(typeof v==="object"){
   if(!Object.keys(v).length)continue;
   if(Array.isArray(v)&&v.every(s=>typeof s==="string"))add(host,"p",pretty(k)+" · "+v.join(", "));
   else detail(host,Array.isArray(x)?"Entry "+(+k+1):pretty(k),v);
  }else add(host,"p",pretty(k)+" · "+(typeof v==="number"&&/^(at|submitted|sourceDate|reviewAt|withdrawn)$/.test(k)?date(v):v));
 }
}
async function request(body,key){
 const response=await fetch("/api/future/support",{method:"POST",headers:{"Content-Type":"application/json",
  "X-Demo-Profile":el("pupil").value,...(key?{"X-Demo-Access":key}:{"X-Demo-View":"teacher-v1","X-Demo-Session":session})},body:JSON.stringify(body)});
 if(!response.ok)throw Error("This invitation or view is unavailable. Check the pupil and refresh.");
 return response.json();
}
async function act(action="view",fields={}){
 if(busy)return;
 busy=true;el("case").inert=true;
 try{
  if(action==="redeem"){
   const r=await request({action},el("code").value.trim());
   access=r.access;el("code").value="";action="view";
   sessionStorage.setItem("support-"+el("pupil").value,access);
  }
  record=await request({action,revision:record?.revision,lessonRevision:record?.lessonRevision,...fields},access);
  render(record);el("status").textContent=action==="view"?"View updated.":"Saved in the fictional demo.";
  el("refresh").hidden=false;
 }catch(e){el("status").textContent=e.message}
 finally{el("case").inert=false;busy=false}
}
const section=title=>{const n=add(root,"section",null,"panel");add(n,"h2",title);return n};
function render(r){
 root.replaceChildren();
 const o=r.options;
 add(root,"h2",r.name+" · "+r.role+" · "+r.actor);
 if(r.role==="teacher"){
  const work=section("Evidence and next steps"),a=r.active;
  if(a?.criteria){
   add(work,"h3",a.objective);add(work,"p",a.reference);
   for(const [id,text] of Object.entries(a.criteria))add(work,"p",(a.shown.includes(id)?"Shown":"Still to check")+" · "+text);
   if(a.gap)add(work,"p","Focus the next check on "+a.gap+".");
   if(a.feedback)add(work,"p",a.feedback);
   if(a.needsHelp)button(work,"I reviewed the gap · try a supported check",()=>act("coach"));
   if(a.balance&&!a.pending){
    const required=field(work,"Method required for this objective",["any","expand","inverse"],a.required);
    button(work,"Set method",()=>act("require",{method:required.value}));
   }
   if(a.pending){
    const row=add(work,"article");add(row,"h3","Review "+a.pending.kind);describe(row,a.pending);
    add(row,"p","Check the reasoning against the lesson objective. Accept an equivalent valid method unless a specific one was requested. Do not mark unseen work.");
    for(const [verdict,label] of [["shown","Evidence meets criterion"],["expression","Offer another response format"],["gap","Check the gap"]])
     button(row,label,()=>act("review",{id:a.pending.id,verdict}));
   }
   detail(work,"Process evidence",a.checks);
  }else add(work,"p","No active work for review.");
  detail(work,"Previous attempts",r.attempts);
  add(work,"p",r.report.eligible+" checked teaching turns in the retained sample. "+r.report.caveat);
  detail(work,"Strategy observations",r.report.strategies);detail(work,"Guidance dispatch counts",r.report.uses);
  detail(work,"Timing and usage",r.report.metrics);detail(work,"Turn receipts",r.report.turns);
  const checked=r.report.turns.filter(x=>x.verified&&x.skills.length);
  if(checked.length){
   const log=detail(work,"Record support seen in a checked turn");
   const turn=field(log,"Teaching turn",checked.map(t=>t.revision));
   checked.forEach((t,i)=>turn.options[i].text=t.subject+" · "+date(t.at)+" · "+t.revision);
   const skill=field(log,"Guidance supplied",[]);
   turn.onchange=()=>{skill.replaceChildren();for(const s of checked.find(t=>t.revision===+turn.value).skills)skill.add(new Option(s.path+" v"+s.version,s.id))};
   turn.onchange();
   const support=field(log,"What you observed",o.support),observation=field(log,"Subsequent evidence",o.observation);
   button(log,"Record my observation",()=>act("observed-use",{turn:+turn.value,skill:skill.value,support:support.value,observation:observation.value}));
  }
  const config=section("AI subject teacher");
  const sub=field(config,"Subject",r.subjects),settings=add(config,"div");
  sub.onchange=()=>{
   settings.replaceChildren();const list=r.teachers[sub.value],v=list.at(-1);
   const name=field(settings,"Fictional AI display name",null,v.name),tone=field(settings,"Tone",o.tone,v.tone),
    method=field(settings,"Approach",o.method,v.method),expectation=field(settings,"Working",o.expectation,v.expectation);
   button(settings,"Approve next version",()=>act("publish",{subject:sub.value,name:name.value,tone:tone.value,method:method.value,expectation:expectation.value}));
   for(const row of list.slice(0,-1))button(settings,"Restore "+row.name+" v"+row.version,()=>act("rollback",{subject:sub.value,version:row.version}));
  };sub.onchange();
  const duration=field(config,"Suggested lesson length in minutes",[20,30,40,50,60],r.period||50);
  button(config,"Set future lesson length",()=>act("period",{minutes:+duration.value}));
  const review=section("Agree support");
  detail(review,"Pupil’s request",r.preference);detail(review,"Dated home observations",r.observations);
  detail(review,"Before and after adjustments",r.adjustments);detail(review,"Submitted recommendations",r.submitted);
  const subject=field(review,"Subject",r.subjects),source=field(review,"Evidence source",o.source),support=field(review,"Adjustment",o.support),days=field(review,"Review in days",[7,14,28,60]);
  button(review,"Approve support and requested goal",()=>act("adjust",{subject:subject.value,source:source.value,support:support.value,days:+days.value}));
  const release=section("Review before sharing");
  for(const audience of ["carer","professional"]){
   const d=detail(release,"Preview for "+audience,r.preview[audience]);
   button(d,"Approve and share this snapshot with "+audience,()=>act("share",{audience,confirm:true}));
   if(audience==="carer"&&r.submitted){
    const extra=detail(d,"Optional contribution for the carer",r.submitted);
    button(extra,"Approve snapshot with this contribution",()=>act("share",{audience,confirm:true,contribution:r.submitted.id}));
   }
  }
  for(const row of r.shared.filter(x=>!x.withdrawn)){
   const d=detail(release,row.audience+" · "+date(row.at),row.content);
   button(d,"Withdraw snapshot",()=>act("withdraw",{id:row.id}));
  }
  const invites=section("Simulated invitations");
  add(invites,"p","Each code works once for 15 minutes. A new code replaces the previous link for that role. Use only in this fictional demonstration.");
  for(const role of ["carer","professional","lead","deputy"]){
   const box=add(invites,"div");button(box,"Invite "+role,()=>act("invite",{role}));
   button(box,"Revoke "+role,()=>act("revoke",{role})).className="secondary";
  }
  if(r.token){
   const code=field(invites,"Single-use code",null,r.token);code.readOnly=true;
   button(invites,"Try this invitation",()=>{el("code").value=r.token;act("redeem")});
   invites.scrollIntoView();
  }
  detail(invites,"Review history",r.audit);
 }else if(["lead","deputy"].includes(r.role)){
  const n=section("Simulated safeguarding route");
  if(!r.referral){add(n,"p","No notification assigned here.");return}
  describe(n,r.referral);detail(n,"Routing history",r.history);
  if(r.referral.state==="awaiting acknowledgement"){
   button(n,"Acknowledge",()=>act("acknowledge",{id:r.referral.id}));
   button(n,"Simulate failed delivery",()=>act("delivery-failed",{id:r.referral.id}));
  }
 }else{
  const shared=section("Agreed learning evidence");
  if(!r.shared.length)add(shared,"p","No approved evidence has been shared.");
  for(const row of r.shared)detail(shared,"Approved by "+row.actor+" · "+date(row.at),row.content);
  const professional=r.role==="professional";
  const form=section(professional?"Educational contribution":"Home observations");
  if(professional&&!r.shared.length)return;
  if(professional&&r.submission){describe(form,r.submission);add(form,"p","Waiting for teacher approval.");return}
  const d=r.draft;
  const support=field(form,professional?"Recommended support":"What did you try?",o.support,d?.recommendation);
  const observation=field(form,"What did you notice?",o.observation,d?.observation);
  if(professional){
   const agreement=field(form,"How do the accounts compare?",o.agreement,d?.agreement),confidence=field(form,"Extent of evidence",o.confidence,d?.confidence);
   const source=field(form,"Dated evidence",r.shared.map(x=>x.id),d?.source);
   r.shared.forEach((x,i)=>source.options[i].text=date(x.at)+" · "+(x.content.objective||"Support"));
   button(form,"Save private draft",()=>act("draft",{support:support.value,observation:observation.value,agreement:agreement.value,confidence:confidence.value,source:source.value}));
   if(d){
    const preview=detail(form,"Preview saved draft for the assigned teacher",d);
    add(preview,"p","Only this saved version goes to the teacher. Sharing with the carer requires separate approval.");
    button(preview,"Submit saved contribution",()=>act("submit"));
   }
  }else{
   button(form,"Record observation",()=>act("observe",{support:support.value,observation:observation.value}));
   detail(form,"Your observations",r.observations);
  }
 }
}
function reset(){
 access=null;record=null;root.replaceChildren();el("refresh").hidden=true;el("status").textContent="";
 el("code").value="";
 const key=sessionStorage.getItem("support-"+el("pupil").value);
 if(key)button(root,"Resume invited view",()=>{access=key;act()});
}
el("pupil").onchange=reset;
el("teacher").onclick=()=>{access=null;act()};
el("redeem").onclick=()=>act("redeem");
el("refresh").onclick=()=>act();
const pupils=await (await fetch("/api/tutor/profiles")).json();
for(const p of pupils.profiles)el("pupil").add(new Option(p.name,p.id));
reset();
