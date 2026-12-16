import {normalizeDiagram} from "./whiteboard-turn.mjs";

export function requireValid(ok){
 if(!ok)throw new TypeError("Invalid investigation");
}
export function shape(x,keys){
 requireValid(x && Object.getPrototypeOf(x)===Object.prototype &&
  Object.keys(x).length===keys.length && keys.every(k=>Object.hasOwn(x,k)));
}
export function label(x,n=120){
 requireValid(typeof x==="string" && x.trim() && x.length<=n &&
  !/[<>{}@\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]|\b\d{7,}|www\.|:\/\/|(?:data|file|javascript):/i.test(x));
 return x;
}
const number=x=>typeof x==="number"&&Number.isFinite(x)&&Math.abs(x)<=1e6;
const identifier=x=>typeof x==="string"&&/^[a-zA-Z][a-zA-Z0-9_-]{0,31}$/.test(x)&&!Object.hasOwn(Object.prototype,x)&&x!=="prototype";
const unique=arr=>new Set(arr).size===arr.length;
function domain(c){
 const fields=["id","label","kind","initial"];
 requireValid(identifier(c.id));label(c.label,80);
 if(c.kind==="range"){
  shape(c,[...fields,"min","max","step"]);
  const {min,max,step}=c;
  requireValid([min,max,step].every(x=>number(x)&&Number.isInteger(x))&&min<max&&step>0&&
   (max-min)%step===0&&(max-min)/step<=100);
  return Array.from({length:1+(max-min)/step},(_,i)=>min+i*step);
 }
 if(c.kind==="toggle"){shape(c,fields);return [false,true]}
 requireValid(["select","order"].includes(c.kind));shape(c,[...fields,"options"]);
 const options=c.options;
 requireValid(Array.isArray(options)&&options.length>=2&&options.length<=8&&
  unique(options.map(x=>label(x,60).trim().toLowerCase())));
 return options;
}
export function initial(a){return Object.fromEntries(a.controls.map(c=>[c.id,c.initial]))}
export function checkState(a,state){
 shape(state,a.controls.map(c=>c.id));
 for(const c of a.controls){
  const value=state[c.id],values=domain(c);
  if(c.kind==="order")requireValid(Array.isArray(value)&&unique(value)&&value.length===values.length&&value.every(x=>values.includes(x)));
  else requireValid(values.includes(value));
 }
}
// Eager evaluation checks both branches, including the one not currently visible.
export function evaluate(expr,state={},budget={left:64},depth=1){
 requireValid(depth<=8&&--budget.left>=0);
 if(!Array.isArray(expr)){
  if(typeof expr==="string")return label(expr,60);
  requireValid(number(expr)||typeof expr==="boolean");return expr;
 }
 const [op,key]=expr;
 if(op==="var"){
  requireValid(expr.length===2&&identifier(key)&&Object.hasOwn(state,key)&&!Array.isArray(state[key]));
  return state[key];
 }
 requireValid(expr.length===(op==="if"?4:3));
 const [a,b,c]=expr.slice(1).map(x=>evaluate(x,state,budget,depth+1));
 if(op==="if"){requireValid(typeof a==="boolean"&&typeof b===typeof c);return a?b:c}
 requireValid(typeof a===typeof b);
 if(op==="eq")return a===b;
 if(op==="and"||op==="or"){requireValid(typeof a==="boolean");return op==="and"?a&&b:a||b}
 requireValid(number(a));
 switch(op){
  case "lt":return a<b;
  case "gt":return a>b;
  case "+":case "-":case "*":case "/":{
   const result=op==="+"?a+b:op==="-"?a-b:op==="*"?a*b:a/b;
   requireValid(number(result));return result;
  }
  default:throw new TypeError("Unsupported operation");
 }
}
function frame(a,state){
 const scene=structuredClone(a.scene),budget={left:64},targets=new Set();
 for(const m of a.bindings){
  const vertex=Object.hasOwn(m,"vertex");
  shape(m,vertex?["element","field","expr","vertex"]:["element","field","expr"]);
  const e=scene.layers.flatMap(l=>l.elements).find(e=>e.id===m.element);
  const key=m.element+"/"+m.field+"/"+(vertex?m.vertex:"");
  if(vertex){
   requireValid(e?.type==="path"&&["x","y"].includes(m.field)&&Number.isInteger(m.vertex)&&
    m.vertex>=0&&m.vertex<e.points.length&&!targets.has(key));
   targets.add(key);
   e.points[m.vertex][m.field==="x"?0:1]=evaluate(m.expr,state,budget);
   continue;
  }
  requireValid(e&&["x","y","x1","x2","y1","y2","cx","cy","r","width","height","stroke","fill","colour","text"].includes(m.field)&&
   Object.hasOwn(e,m.field)&&!targets.has(key));
  targets.add(key);
  const value=evaluate(m.expr,state,budget);
  e[m.field]=m.field==="text"?label(String(value)):value;
 }
 return normalizeDiagram(scene);
}
export function preview(a,state){
 checkState(a,state);
 return a.scene?frame(a,state):null;
}
export function validateActivity(a){
 shape(a,["version","title","instructions","controls","scene","bindings"]);
 requireValid(a.version===1&&new TextEncoder().encode(JSON.stringify(a)).length<=12000);
 label(a.title);label(a.instructions,350);
 requireValid(Array.isArray(a.controls)&&a.controls.length>=1&&a.controls.length<=16&&
  unique(a.controls.map(c=>c.id))&&Array.isArray(a.bindings)&&a.bindings.length<=32);
 const state=initial(a);checkState(a,state);
 requireValid(new TextEncoder().encode(JSON.stringify(state)).length<=1600);
 if(a.scene===null){requireValid(!a.bindings.length);return a}
 requireValid(a.scene?.version===1);
 const d=normalizeDiagram(a.scene);
 label(d.title,240);label(d.description,1200);
 for(const layer of d.layers){
  if(layer.label)label(layer.label,240);
  for(const e of layer.elements)if(e.type==="text")label(e.text,240);
 }
 // Exhaustively prove the reachable geometry of mapped controls before publication.
 frame(a,state);
 const refs=new Set();
 function collect(x){
  if(!Array.isArray(x))return;
  if(x[0]==="var")refs.add(x[1]);else x.slice(1).forEach(collect);
 }
 a.bindings.forEach(m=>collect(m.expr));
 let states=[state];
 for(const c of a.controls.filter(c=>refs.has(c.id))){
  const values=domain(c);requireValid(states.length*values.length<=256);
  states=states.flatMap(s=>values.map(v=>({...s,[c.id]:v})));
 }
 for(const s of states)frame(a,s);
 return a;
}
