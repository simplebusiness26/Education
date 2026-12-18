// Handwritten transport cases. These are not evidence of hosted generation.
export function turn(c){
 const independent=c.stage==="independent",n=c.usedPrompts.length+1;
 const scene={version:1,id:"plot",width:320,height:170,title:"Distance over time",description:"The marker moves along a straight line, two metres each second.",
  layers:[{id:"axes",elements:[
   {id:"x",type:"line",x1:40,y1:130,x2:280,y2:130},
   {id:"y",type:"line",x1:40,y1:130,x2:40,y2:20},
   {id:"line",type:"line",x1:40,y1:130,x2:240,y2:30,stroke:"blue"},
   {id:"distance",type:"text",x:45,y:24,text:"10 m"},
   {id:"time",type:"text",x:230,y:153,text:"5 s"},
   {id:"marker",type:"point",x:40,y:130,colour:"orange"}]}]};
 const activity={version:1,title:"Move the marker",instructions:"Find when the distance reaches six metres.",scene,
  controls:[{id:"t",label:"Seconds",kind:"range",min:0,max:5,step:1,initial:0}],
  bindings:[{element:"marker",field:"x",expr:["+",40,["*",40,["var","t"]]]},{element:"marker",field:"y",expr:["-",130,["*",20,["var","t"]]]}]};
 const base={sourceIds:["lesson-reference"],diagram:null,exercise:null,activity:null};
 if(independent)return {...base,text:"Try this independently.",exercise:{kind:"calculation",expression:["*",4,n+2],...(c.lessonPlan?.focus==="transfer"?{situation:"A second journey takes 5 seconds at 4 metres per second. How many metres?"}:{})}};
 if(c.retainQuestion)return {...base,text:"Example "+c.priorExplanations.length+". Compare the same time interval at a different speed.",diagram:scene};
 if(c.previousOutcome)return {...base,text:"Look at each interval again.",exercise:{kind:"calculation",expression:["+",3,n]}};
 return {...base,text:"Move the marker to investigate a steady speed.",activity,exercise:{kind:"activity",target:{t:3},rule:["eq",["*",2,["var","t"]],6]}};
}
