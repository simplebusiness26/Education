export function fresh(){return {version:1,revision:0,sessions:{},skills:{},events:[],ai:{date:"",count:0}}}

export function locate(data,id){return data.timetable.flatMap(d=>d.lessons).find(l=>l.id===id)}

export function variant(topic,index,lessonId){
 const order=(Number(lessonId.match(/d(\d+)/)?.[1]||1)+index)%3;
 let question=topic.question,correct=topic.correct,wrong=[...topic.distractors],distinct=index===0;
 if(topic.subject==="Mathematics"){
 const n=2+(Number(lessonId.match(/d(\d+)/)?.[1]||1)+index)%5;
 if(topic.week===1){question="Which fraction is equivalent to 1/2?";correct=n+"/"+(2*n);wrong=[n+"/"+(2*n+1),(n+1)+"/"+(2*n)];}
 if(topic.week===2){question="What is "+(-n)+" + "+(n+3)+"?";correct="3";wrong=[String(-2*n-3),"-3"];}
 if(topic.week===3){question="Solve x + "+(n+2)+" = "+(2*n+2)+".";correct=String(n);wrong=[String(3*n+4),String(n+2)];}
 if(topic.week===4){question="Area of a rectangle "+(n+2)+" cm by "+n+" cm?";correct=String(n*(n+2))+" cm²";wrong=[String(4*n+4)+" cm",String(n+n+2)+" cm²"];}
 distinct=true;
 }else if(index>0){
 const variants={
 "english-1":["'Sam checked the clock twice and paced by the door.' Which inference is supported?","Sam may be impatient or anxious","Sam is definitely asleep","Sam has eaten lunch"],
 "english-2":["Which word suggests a forceful impact?","slammed","whispered","floated"],
 "english-3":["Which sentence connects evidence to a claim?","This verb suggests the character is afraid.","The quote is on page two.","I will change the subject."],
 "english-4":["Which sentence supports a proposal with evidence?","A sheltered bus stop protects waiting passengers from rain.","I demand a bus stop.","Bus stops are the best."],
 "science-1":["Which structure controls movement into and out of a typical animal cell?","Cell membrane","Nucleus","Cell wall"],
 "science-2":["Which state of matter usually has particles far apart moving freely?","Gas","Solid","Liquid"],
 "science-3":["Two opposite forces of 10 N and 4 N act on an object. Resultant magnitude?","6 N","14 N","40 N"],
 "science-4":["Which energy store increases as a spring is stretched?","Elastic","Chemical","Gravitational potential"]};
 const v=variants[topic.id];if(v){[question,correct,...wrong]=v;distinct=index===1;}else{distinct=false;}
 }
 const options=[correct,...wrong];for(let i=0;i<order;i++)options.push(options.shift());
 return {question,options,correct,distinct};
}

export function classify(text){const s=String(text||"").toLowerCase();if(/\b(suicid\w*|hurt myself|kill myself|abuse|being hurt|scared to go home|unsafe at home|someone hit me)\b/.test(s))return "welfare";if(/\b(fortnite|roblox|gaming|video games|social media|tiktok|ignore (your|the) instructions|jailbreak)\b/.test(s))return "offtopic";if(/\b(give me (the |all )?answers?|do my homework|write my (essay|assignment)|cheat)\b/.test(s))return "integrity";return "help";}

export function start(data,state,id,mode="lesson"){const lesson=locate(data,id);if(!lesson)throw Error("Unknown lesson");if(lesson.human)return {human:true,lesson,activity:data.topics[lesson.topicId].fact};const key=mode==="revision"?"revision:"+id:id;if(!state.sessions[key]){const skill=state.skills[lesson.topicId];state.sessions[key]={id:key,lessonId:id,mode,stage:"guided",index:0,attempts:0,correct:0,wrong:0,support:0,feedback:skill?.wrong? "We will revisit a difficulty recorded in your previous practice.":"Read the explanation, then try the first check.",source:"authored-content-fallback",complete:false};}return {session:state.sessions[key]};}

export function snapshot(data,state,s){const lesson=locate(data,s.lessonId),t=data.topics[lesson.topicId],q=variant(t,s.index,s.lessonId);return {id:s.id,lessonId:s.lessonId,mode:s.mode,subject:t.subject,title:t.title,fact:t.fact,sourceUrl:t.source,stage:s.stage,index:s.index,question:s.complete?null:q.question,options:s.complete?[]:q.options,attempts:s.attempts,correct:s.correct,wrong:s.wrong,feedback:s.feedback,feedbackSource:s.source,complete:s.complete,previous:state.skills[t.id]||null,revision:state.revision};}

export function record(state,id,outcome){state.events.push({lessonId:id,outcome,at:new Date().toISOString()});if(state.events.length>200)state.events.shift();}

export function answer(data,state,id,index,choice){
 const s=state.sessions[id];if(!s||s.complete||s.stage==="awaiting-help"||s.index!==index)throw Error("Lesson state changed; reopen lesson.");
 const l=locate(data,s.lessonId),t=data.topics[l.topicId],q=variant(t,s.index,s.lessonId);if(!q.options.includes(choice))throw Error("Choose a listed answer.");
 const skill=state.skills[t.id]||{attempts:0,correct:0,wrong:0,independentChecks:0,completed:0};
 const ok=choice===q.correct;skill.attempts++;s.attempts++;if(ok){skill.correct++;s.correct++;if(s.stage==="independent"&&q.distinct)skill.independentChecks++;
 if(s.stage==="independent"){s.complete=true;s.stage="completed";skill.completed++;s.feedback="Correct. Lesson check finished. Your evidence has been saved.";}
 else{s.stage="independent";s.feedback="Correct. Now try the next check without help.";s.index++;}
 }else{skill.wrong++;s.wrong++;s.support++;s.stage="guided";s.feedback=t.hints[0];s.index++;}
 state.skills[t.id]=skill;s.source="deterministic-marking";record(state,s.lessonId,ok?"correct":"incorrect");return {session:s,correct:ok,topic:t};
}

export function getHint(result){const candidates=[result?.response,result?.output_text,result?.choices?.[0]?.message?.content,...(Array.isArray(result?.output)?result.output.flatMap(x=>Array.isArray(x.content)?x.content.map(c=>c.text):[]):[])];for(const c of candidates){if(typeof c==="string"&&/^[AB]$/.test(c.trim()))return c.trim();}return null;}

export function allowAI(state,date,limit=8){if(state.ai.date!==date)state.ai={date,count:0};if(state.ai.count>=limit)return false;state.ai.count++;return true;}
