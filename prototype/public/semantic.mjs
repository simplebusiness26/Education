// Source data only. Geometry, scale, legends and captions are derived together.
// No model-controlled attributes, CSS, HTML, caption or screen coordinates.
const valid=x=>{if(!x)throw new TypeError("Invalid semantic graphic")};
const keys=(x,k)=>valid(x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join()===k);
const integer=(x,min=0,max=100)=>Number.isInteger(x)&&x>=min&&x<=max;
const label=x=>typeof x==="string"&&x.trim()===x&&x.length&&x.length<=40&&/^[\p{L}\p{M}0-9 °²³%()+,’'-]+$/u.test(x);
const range=n=>Array.from({length:n},(_,i)=>i);
const ink="#143052",blue="#145399",green="#007363",orange="#af450b",pale="#e7eff8";
function build(panel){
 keys(panel,"data,kind");
 const {kind:k,data:d}=panel;
 valid(Array.isArray(d)&&d.length>0&&d.length<=12);
 const marks=[],notes=[];
 let height=160,title,control;
 const add=(type,a,value)=>marks.push({type,a,value});
 const line=(x1,y1,x2,y2,stroke=ink,width=2)=>add("line",{x1,y1,x2,y2,stroke,"stroke-width":width});
 const rect=(x,y,width,height,fill=blue)=>add("rect",{x,y,width,height,fill,stroke:ink,"stroke-width":1});
 const dot=(cx,cy,r=5,fill=orange)=>add("circle",{cx,cy,r,fill,stroke:"#fff","stroke-width":1});
 const text=(x,y,value,fill=ink)=>add("text",{x,y,fill,"text-anchor":"middle","font-size":16,"font-weight":600},String(value));
 const list=(n=6)=>valid(d.length<=n&&d.every(label)&&new Set(d).size===d.length);
 const [a,b,c,h]=d;
 switch(k){
 case "fraction":case "proportion":{
  valid(d.length===(k==="fraction"?2:4)&&integer(b,2,24)&&integer(a,0,b));
  if(k==="proportion")valid(integer(h,2,24)&&integer(c,0,h)&&a*h===c*b);
  const rows=k==="fraction"?[[a,b]]:[[a,b],[c,h]];
  title=k==="fraction"?"Equal parts":"Equivalent proportions";height=rows.length*72+8;
  rows.forEach(([n,m],r)=>{
   for(const i of range(m))rect(12+i*256/m,10+r*72,256/m,32,i<n?green:pale);
   text(140,63+r*72,n+" / "+m);notes.push(n+" of "+m+" equal parts shaded");
  });
  break;
 }
 case "line":{
  valid(d.length===4&&integer(a,-100)&&integer(b,-100)&&b>a&&integer(c,1,100)&&Number.isInteger((b-a)/c)&&(b-a)/c<=20&&integer(h,a,b)&&(h-a)%c===0);
  title="Number line";height=100;line(22,48,258,48);
  const n=(b-a)/c,x=i=>22+236*i/n;
  for(const i of range(n+1)){line(x(i),42,x(i),55);if(!i||i===n||n<=4)text(x(i),78,a+c*i)}
  dot(x((h-a)/c),48,7);text(Math.max(23,Math.min(257,x((h-a)/c))),25,h,orange);
  notes.push("From "+a+" to "+b+" in steps of "+c+". Marker at "+h);break;
 }
 case "equation":{
  valid(d.length===3&&integer(a,2,20)&&integer(b,-20,20)&&integer(c,-100)&&c%a===0);
  const sign=b<0?" − ":" + ",term=sign+Math.abs(b);
  title="Keeping both sides equal";height=138;
  text(140,23,a+"(x"+term+") = "+c);text(140,66,"x"+term+" = "+c/a);text(140,110,"x = "+(c/a-b),green);
  notes.push("Divide both sides by "+a+". Then "+(b<0?"add ":"subtract ")+Math.abs(b)+" on both sides. Solution "+(c/a-b));break;
 }
 case "rectangle":{
  valid(d.length===2&&integer(a,1,50)&&integer(b,1,50)&&Math.max(a,b)/Math.min(a,b)<=10);
  const u=Math.min(206/a,125/b),w=a*u,y=b*u;
  title="Rectangle to scale";height=y+62;rect(40,35,w,y,pale);text(40+w/2,24,a);text(19,39+y/2,b);
  notes.push(a+" by "+b+" units. Area "+a*b+" square units. Perimeter "+2*(a+b)+" units");break;
 }
 case "bars":case "timeline":{
  const time=k==="timeline";
  valid(d.length>=2&&d.length<=7&&d.every((r,i)=>Array.isArray(r)&&r.length===2&&label(r[0])&&integer(r[1],time?-3000:0,9999)&&(!time||!i||r[1]>d[i-1][1]))&&new Set(d.map(x=>x[0])).size===d.length);
  title=time?"Chronology · intervals not to scale":"Comparison · scale starts at zero";
  const max=Math.max(...d.map(x=>x[1]));valid(time||max>0);height=42*d.length+14;
  if(time)line(24,24,24,height-32,blue,3);
  d.forEach(([name,value],i)=>{
   const y=i*42+12;if(!time)text(14,y+17,i+1);
   if(time){dot(24,y+12,13,blue);text(24,y+18,i+1,"white");text(103,y+18,value)}
   else{if(value)rect(34,y,176*value/max,24,green);text(246,y+18,value)}
   notes.push(name+" · "+value);
  });break;
 }
 case "plot":case "map":{
  const map=k==="map";
  valid(d.length>=2&&d.length<=8&&d.every(r=>Array.isArray(r)&&r.length===3&&label(r[0])&&r.slice(1).every(x=>integer(x,-10,10))));
  title=map?"Illustrative grid map · north up":"Coordinate plane";
  height=275;
  const extent=Math.max(1,...d.flatMap(r=>r.slice(1).map(Math.abs))),u=105/extent;
  const points=d.map(([,x,y])=>[140+x*u,136-y*u]);
  valid(points.every(([x,y],i)=>points.slice(0,i).every(([a,b])=>Math.hypot(x-a,y-b)>=25)));
  for(let i=-extent;i<=extent;i++){
   line(35,136+i*u,245,136+i*u,i?pale:ink,i?1:2);
   line(140+i*u,31,140+i*u,241,i?pale:ink,i?1:2);
  }
  text(140,21,map?"N":"y");text(262,141,map?"E":"x");
  text(35,264,-extent);text(245,264,extent);text(140,264,0);
  points.forEach(([x,y],i)=>{dot(x,y,12,blue);text(x,y+6,i+1,"white");notes.push(d[i][0]+" ("+d[i][1]+", "+d[i][2]+")")});
  notes.push(map?"Constructed practice map. Each grid interval represents one unit. No real locations.":"Each grid interval is one unit.");break;
 }
 case "structure":case "flow":{
  list(5);valid(d.length>1);
  const nested=k==="structure";
  title=nested?"Nested structures · schematic":"Process";height=nested?214:52*d.length;
  d.forEach((s,i)=>{
   if(nested){
    const rx=120-20*i,ry=95-19*i;
    add("ellipse",{cx:140,cy:106,rx,ry,fill:i%2?"#e4f5f0":pale,stroke:blue});
    text(140,106-ry+16,i+1);
   }else{
    rect(88,52*i+5,104,30,pale);text(140,52*i+26,i+1);
    if(i<d.length-1){const y=52*i+35;line(140,y,140,y+19);line(135,y+13,140,y+19);line(145,y+13,140,y+19)}
   }
   notes.push(s);
  });break;
 }
 case "motion":{
  valid(d.length===2&&integer(a,1,20)&&integer(b,2,12));
  title="Constant speed";height=82;line(17,41,263,41,blue);
  for(const i of range(b+1))line(17+i*246/b,35,17+i*246/b,47);
  dot(17,41,10);control={rate:a,seconds:b};notes.push(a+" metres each second for "+b+" seconds. Each interval is "+a+" metres.");break;
 }
 default:valid(false);
 }
 return {marks,notes,title,height,control};
}
export function semantic(input){
 keys(input,"panels,version");
 valid(input.version===2&&Array.isArray(input.panels)&&input.panels.length>=1&&input.panels.length<=3&&JSON.stringify(input).length<=2800);
 const layouts=input.panels.map(build);
 return {version:2,panels:input.panels,title:layouts.map(l=>l.title).join(" · "),description:layouts.map(l=>l.notes.join(". ")).join(". ")};
}
export function normalSemantic(value){
 keys(value,"description,panels,title,version");
 const d=semantic({version:value.version,panels:value.panels});
 valid(value.title===d.title&&value.description===d.description);return d;
}
export function renderSemantic(host,value){
 const doc=host.ownerDocument,figure=doc.createElement("figure");
 figure.className="semantic";
 for(const panel of normalSemantic(value).panels){
  const {marks,notes,title,height,control}=build(panel);
  const put=(type,content,parent=figure)=>{const e=doc.createElement(type);e.textContent=content;parent.append(e);return e};
  put("strong",title);
  const svg=doc.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 280 "+height);
  svg.setAttribute("aria-hidden","true");figure.append(svg);
  for(const {type,a,value} of marks){
   const mark=doc.createElementNS(svg.namespaceURI,type);
   for(const [key,v] of Object.entries(a))mark.setAttribute(key,String(v));
   if(value!=null)mark.textContent=value;svg.append(mark);
  }
  const legend=put(notes.length>1?"ol":"p",notes.length>1?"":notes[0]);
  if(notes.length>1)for(const n of notes)put("li",n,legend);
  if(control){
   const label=put("label","Time in seconds"),input=put("input","",label),out=put("output","");
   input.type="range";input.min=0;input.max=control.seconds;input.step=1;input.value=0;
   input.oninput=()=>{
    const seconds=Number(input.value);
    svg.lastElementChild.setAttribute("cx",17+seconds*246/control.seconds);
    out.textContent=seconds+" seconds · "+seconds*control.rate+" metres";
    input.setAttribute("aria-valuetext",out.textContent);
   };input.oninput();
  }
 }
 host.append(figure);return figure;
}
