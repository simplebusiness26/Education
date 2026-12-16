import {preview,validateActivity} from "./investigation.mjs";
import {renderWhiteboard} from "./generative-whiteboard.mjs";

export function mountActivity(host,lesson,scope,send){
 const {spec,id,state,savedRevision}=lesson.activity;
 const a=validateActivity(spec);
 const key=scope+"/draft/"+id;
 let draft=structuredClone(state);
 try{
  const stored=JSON.parse(sessionStorage.getItem(key));
  if(stored?.savedRevision===savedRevision){preview(a,stored.state);draft=stored.state}
 }catch{/* Prefer the last server state. */}
 const make=(tag,text)=>{
  const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x;
 };
 const box=make("fieldset"),visual=make("div"),summary=make("output");
 box.className="investigation";
 box.append(make("legend",a.title),make("p",a.instructions),visual);
 summary.setAttribute("aria-live","polite");
 function draw(){
  const d=preview(a,draft);
  const old=visual.querySelector("svg");
  visual.replaceChildren();
  if(d){
   const figure=renderWhiteboard(visual,d);figure.className="generated-whiteboard";
   figure.querySelector("svg").style.minWidth=d.width+"px";
   figure.tabIndex=0;
   if(old&&globalThis.matchMedia&&!globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches){
    for(const el of figure.querySelectorAll("[data-element]")){
     const before=old.querySelector('[data-element="'+el.dataset.element+'"]');
     if(before&&!before.isEqualNode(el))el.animate?.([{opacity:.45},{opacity:1}],{duration:200});
    }
   }
  }
  summary.textContent=a.controls.map(c=>c.label+" · "+[draft[c.id]].flat().join(", ")).join("  /  ");
 }
 function update(c,value){
  draft={...draft,[c.id]:value};draw();
  try{sessionStorage.setItem(key,JSON.stringify({savedRevision,state:draft}))}
  catch{summary.textContent+=" · Use Save to keep these changes."}
 }
 function button(text,fn){
  const b=make("button",text);b.type="button";b.onclick=fn;return b;
 }
 for(const c of a.controls){
  if(c.kind==="order"){
   const list=make("ol");list.setAttribute("aria-label",c.label);
   function reorder(){
    list.replaceChildren();
    draft[c.id].forEach((value,i)=>{
     const li=make("li",value+" ");
     for(const direction of [-1,1]){
      const j=i+direction,word=direction<0?"up":"down";
      const move=button(word,()=>{
       const arr=[...draft[c.id]];[arr[i],arr[j]]=[arr[j],arr[i]];
       update(c,arr);reorder();
       const buttons=list.children[j].querySelectorAll("button");
       Array.from(buttons).find(b=>!b.disabled)?.focus();
      });
      move.disabled=j<0||j>=draft[c.id].length;
      move.setAttribute("aria-label","Move "+value+" "+word);li.append(move);
     }
     list.append(li);
    });
   }
   reorder();box.append(make("strong",c.label),list);continue;
  }
  const label=make("label",c.label+" "),input=make(c.kind==="select"?"select":"input");
  if(c.kind==="select")for(const value of c.options)input.append(make("option",value));
  else if(c.kind==="toggle"){input.type="checkbox";input.checked=draft[c.id]}
  else Object.assign(input,{type:"range",min:c.min,max:c.max,step:c.step});
  input.value=draft[c.id];
  input.oninput=()=>update(c,c.kind==="toggle"?input.checked:c.kind==="range"?Number(input.value):input.value);
  label.append(input);box.append(label);
 }
 draw();box.append(summary,make("small","Explore freely. Only Submit checks your work."));
 for(const [action,title] of [["reset","Reset"],["explore","Save"],["submit","Submit"]]){
  const b=button(title,()=>send({activityId:id,requestId:crypto.randomUUID(),action,payload:action==="reset"?null:draft},key));
  b.className=action==="submit"?"primary":"secondary";box.append(b);
 }
 host.append(box);
}
