// B1 draft: safe visual data only. Rendering is not academic or safeguarding approval.
const NS = "http://www.w3.org/2000/svg";
export const WHITEBOARD_VERSION = 1;
export const LIMITS = Object.freeze({layers:8,elements:120,points:80,totalPoints:600,text:240,description:1200,width:1200,height:900});
const colours = Object.freeze({ink:"#172b4d",blue:"#1659ad",green:"#176849",orange:"#9a420e",purple:"#6b4294",grey:"#526378",white:"#ffffff",none:"none"});
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const fail = () => { throw new TypeError("Unsupported whiteboard document"); };
function object(v, required, optional=[]) {
  if (!v || typeof v!=="object" || Array.isArray(v) || ![Object.prototype,null].includes(Object.getPrototypeOf(v))) fail();
  if (required.some(k=>!own(v,k)) || Object.keys(v).some(k=>!required.includes(k)&&!optional.includes(k))) fail();
  return v;
}
function num(v,lo,hi) { if(typeof v!=="number"||!Number.isFinite(v)||v<lo||v>hi) fail();return v; }
function string(v,max) { if(typeof v!=="string"||!v.trim()||v.length>max||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(v)) fail();return v; }
function id(v) { if(typeof v!=="string"||!(/^[A-Za-z][A-Za-z0-9_-]{0,39}$/).test(v)) fail();return v; }
function array(v,max,min=1) {if(!Array.isArray(v)||v.length<min||v.length>max)fail();return v;}
function colour(v,allowNone=false) {if(typeof v!=="string"||!own(colours,v)||(!allowNone&&v==="none"))fail();return v;}
export function validateWhiteboard(input) {
  const d=object(input,["version","id","width","height","title","description","layers"]);
  if(d.version!==WHITEBOARD_VERSION)fail();
  const width=num(d.width,160,LIMITS.width),height=num(d.height,100,LIMITS.height);
  const ids=new Set();let count=0,points=0;
  const unique=v=>{const k=id(v);if(ids.has(k))fail();ids.add(k);return k;};
  const x=v=>num(v,0,width),y=v=>num(v,0,height);
  const point=v=>{if(!Array.isArray(v)||v.length!==2)fail();if(++points>LIMITS.totalPoints)fail();return [x(v[0]),y(v[1])];};
  const paint=(e,fill=false)=>({stroke:colour(e.stroke??"ink"),strokeWidth:num(e.strokeWidth??2,1,8),...(fill?{fill:colour(e.fill??"none",true)}:{})});
  function element(raw) {
    if(++count>LIMITS.elements)fail();
    const e=object(raw,["id","type"],["x","y","x1","x2","y1","y2","cx","cy","r","width","height","points","closed","text","size","anchor","stroke","strokeWidth","fill","colour"]);
    const key=unique(e.id),base={id:key,type:e.type};
    const check=(req,opt=[])=>object(e,["id","type",...req],opt);
    switch(e.type) {
      case "point":check(["x","y"],["colour"]);return {...base,x:x(e.x),y:y(e.y),colour:colour(e.colour??"ink")};
      case "line":case "arrow":check(["x1","y1","x2","y2"],["stroke","strokeWidth"]);{
        const coords={x1:x(e.x1),y1:y(e.y1),x2:x(e.x2),y2:y(e.y2)};
        if(e.type==="arrow"&&Math.hypot(coords.x2-coords.x1,coords.y2-coords.y1)<12)fail();
        return {...base,...coords,...paint(e)};
      }
      case "rect":check(["x","y","width","height"],["stroke","strokeWidth","fill"]);{
        const left=x(e.x),top=y(e.y);return {...base,x:left,y:top,width:num(e.width,1,width-left),height:num(e.height,1,height-top),...paint(e,true)};
      }
      case "circle":check(["cx","cy","r"],["stroke","strokeWidth","fill"]);{
        const cx=x(e.cx),cy=y(e.cy);return {...base,cx,cy,r:num(e.r,1,Math.min(cx,cy,width-cx,height-cy)),...paint(e,true)};
      }
      case "path":check(["points"],["closed","stroke","strokeWidth","fill"]);{
        if(own(e,"closed")&&typeof e.closed!=="boolean")fail();const closed=e.closed??false;
        if(!closed&&own(e,"fill")&&e.fill!=="none")fail();
        return {...base,points:array(e.points,LIMITS.points,closed?3:2).map(point),closed,...paint(e,true)};
      }
      case "text":check(["x","y","text"],["size","anchor","colour"]);{
        const anchor=e.anchor??"start";if(!["start","middle","end"].includes(anchor))fail();
        return {...base,x:x(e.x),y:y(e.y),text:string(e.text,LIMITS.text),size:num(e.size??18,12,32),anchor,colour:colour(e.colour??"ink")};
      }
      default:fail();
    }
  }
  const layers=array(d.layers,LIMITS.layers).map(raw=>{
    const l=object(raw,["id","elements"],["label"]);
    return {id:unique(l.id),...(own(l,"label")?{label:string(l.label,LIMITS.text)}:{}),elements:array(l.elements,LIMITS.elements).map(element)};
  });
  return {version:1,id:id(d.id),width,height,title:string(d.title,LIMITS.text),description:string(d.description,LIMITS.description),layers};
}
// Always build a detached figure. The caller must supply an already approved turn.
// A rejected document never mutates the host or clears an existing pupil draft.
export function renderWhiteboard(host,input) {
  const d=validateWhiteboard(input),doc=host.ownerDocument;
  const figure=doc.createElement("figure"),caption=doc.createElement("figcaption");
  const title=doc.createElement("strong"),desc=doc.createElement("p");
  title.textContent=d.title;desc.textContent=d.description;caption.append(title,desc);
  // The SVG has the same checked text alternative. Keep the visible caption
  // without presenting the same title and description twice to assistive tech.
  caption.setAttribute("aria-hidden","true");
  const svg=doc.createElementNS(NS,"svg");
  const attr=(n,k,v)=>n.setAttribute(k,String(v));
  attr(svg,"viewBox",`0 0 ${d.width} ${d.height}`);
  attr(svg,"width","100%");attr(svg,"height","auto");attr(svg,"preserveAspectRatio","xMidYMid meet");
  attr(svg,"role","img");attr(svg,"aria-label",d.title+": "+d.description);
  // Opaque light background keeps the authored palette legible in either app theme.
  const make=(tag,attrs,parent=svg)=>{
    const n=doc.createElementNS(NS,tag);
    for(const [k,v] of Object.entries(attrs))attr(n,k,v);
    parent.append(n);return n;
  };
  make("rect",{x:0,y:0,width:d.width,height:d.height,fill:colours.white});
  const pen=e=>({stroke:colours[e.stroke],"stroke-width":e.strokeWidth,"stroke-linejoin":"round","stroke-linecap":"round",fill:colours[e.fill??"none"]});
  for(const layer of d.layers){
    const g=make("g",{"data-layer":layer.id});
    for(const e of layer.elements){
      let n;
      switch(e.type){
        case "point":n=make("circle",{cx:e.x,cy:e.y,r:4,fill:colours[e.colour]},g);break;
        case "line":case "arrow":{
          n=make("line",{x1:e.x1,y1:e.y1,x2:e.x2,y2:e.y2,...pen(e)},g);
          if(e.type==="arrow"){
            const a=Math.atan2(e.y2-e.y1,e.x2-e.x1),len=10;
            const p=[[-Math.PI/6], [Math.PI/6]].map(([offset])=>[e.x2-len*Math.cos(a+offset),e.y2-len*Math.sin(a+offset)]);
            make("polyline",{points:[p[0],[e.x2,e.y2],p[1]].map(pair=>pair.join(",")).join(" "),...pen(e)},g);
          }break;
        }
        case "rect":n=make("rect",{x:e.x,y:e.y,width:e.width,height:e.height,...pen(e)},g);break;
        case "circle":n=make("circle",{cx:e.cx,cy:e.cy,r:e.r,...pen(e)},g);break;
        case "path":n=make(e.closed?"polygon":"polyline",{points:e.points.map(p=>p.join(",")).join(" "),...pen(e)},g);break;
        case "text":n=make("text",{x:e.x,y:e.y,"font-size":e.size,"font-family":"system-ui, sans-serif","text-anchor":e.anchor,fill:colours[e.colour]},g);n.textContent=e.text;break;
      }
      attr(n,"data-element",e.id);
    }
  }
  figure.append(svg,caption);host.append(figure);return figure;
}
