const el=id=>document.getElementById(id);
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
async function init(){
 try{
 const r=await fetch("/api/tutor/profiles",{cache:"no-store"});if(!r.ok)throw Error();
 const data=await r.json();
 if(data.syntheticOnly!==true||!Array.isArray(data.profiles))throw Error();
 el("futureStatus").textContent="Development preview · Generative teaching is not yet available.";
 for(const p of data.profiles){const card=node("div",null,"profile-card");const b=node("button","Choose "+p.name);b.addEventListener("click",()=>{el("futureTitle").textContent=p.name+" · Future tutor";el("futureProfiles").hidden=true;el("futureLesson").hidden=false;});card.append(node("h2",p.name),node("p",p.description),b);el("futureProfiles").append(card);}
 }catch{el("futureStatus").textContent="Unable to load synthetic profiles. Return to Classic or refresh.";}
}
el("backToProfiles").addEventListener("click",()=>{el("futureLesson").hidden=true;el("futureProfiles").hidden=false;});
init();
