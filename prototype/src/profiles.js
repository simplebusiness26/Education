// Synthetic, adult-operated profiles. No diagnostic inference from SATs.
export const TUTOR_VERSION="0.4.0";
const evidence=(answers,skill)=>answers.map((correct,i)=>({id:skill+"-"+(i+1),correct,independent:true,source:"synthetic-entry-diagnostic",date:"2026-09-01"}));
const profile=(id,name,needs,sats,description,adjustments,preferences,skills)=>({id,name,needs,year:7,sats,description,adjustments,preferences,skills});
export const PROFILES=Object.freeze({
 oliver:profile("oliver","Oliver","No identified additional support needs",{maths:104,reading:105,gps:102},"Generally secure prior attainment, but comparing unlike denominators needs more practice.",["Flexible presentation and pacing; can request any of the same support options."],{format:"text",pace:"standard"},{
  "mathematics-1":evidence([true,true,false,true],"equivalence"),"english-1":evidence([true,true,false,true],"inference"),"comparing-fractions":evidence([false,true,false],"comparison")}),
 amelia:profile("amelia","Amelia","Dyslexia",{maths:112,reading:91,gps:94},"Strong mathematical evidence; benefits from reduced reading load and vocabulary support.",["Short readable text","Optional read-aloud","Diagrams and reduced copying"],{format:"pictures",pace:"standard"},{
  "mathematics-1":evidence([true,true,true,true],"equivalence"),"english-1":evidence([true,false,false,true],"inference"),"comparing-fractions":evidence([true,true,true],"comparison")}),
 jacob:profile("jacob","Jacob","ADHD",{maths:99,reading:108,gps:101},"Secure reading inference; needs support consolidating equivalent fractions.",["One task at a time","Visible progress","Optional breaks"],{format:"interactive",pace:"short"},{
  "mathematics-1":evidence([true,false,true,false],"equivalence"),"english-1":evidence([true,true,true,true],"inference"),"comparing-fractions":evidence([false,true,false],"comparison")}),
 sophie:profile("sophie","Sophie","Autism",{maths:94,reading:115,gps:110},"Strong literacy; needs explicit foundations for fraction equivalence.",["Predictable sequence","Literal instructions","Worked examples and clear transitions"],{format:"worked",pace:"structured"},{
  "mathematics-1":evidence([false,true,false,false],"equivalence"),"english-1":evidence([true,true,true,true],"inference"),"comparing-fractions":evidence([false,false,false],"comparison")})
});
export const FORMATS=Object.freeze(["text","pictures","spoken","worked","interactive"]);
export const PACES=Object.freeze(["standard","short","structured","challenge"]);
export function getProfile(id){return typeof id==="string"&&Object.hasOwn(PROFILES,id)?PROFILES[id]:null;}
export function validatePreferences(value){
 if(!value||!FORMATS.includes(value.format)||!PACES.includes(value.pace))throw Error("INVALID_PREFERENCES");
 return {format:value.format,pace:value.pace};
}
export function baseline(profile,topicId){
 const items=profile?.skills?.[topicId]||[],correct=items.filter(x=>x.correct).length;
 return {attempts:items.length,correct,wrong:items.length-correct,independent:correct,assisted:0,source:"synthetic-entry-diagnostic"};
}
export function teachingPlan(profile,preferences,topicId,evidence){
 const b=baseline(profile,topicId),e=evidence?.attempts?evidence:b;
 const accuracy=e.attempts?e.correct/e.attempts:null;
 // The chosen support comes from individual preference, not the diagnosis label.
 const level=accuracy===null?"diagnostic":accuracy<.6?"foundations":accuracy>=.9?"extension":"consolidation";
 return {format:preferences.format,pace:preferences.pace,level,source:evidence?.attempts?"lesson-evidence":"synthetic-entry-diagnostic"};
}
export function preferenceIntent(message,current){
 if(typeof message!=="string"||message.length>120)return null;
 const m=message.trim().toLowerCase().replace(/[.!?]+$/,"");
 // Restrict to complete, explicit preference statements; do not capture arbitrary text.
 const pairs=[[/^(?:i (?:prefer|learn best (?:with|from|by)|want) |(?:please )?(?:use|show me|explain with) )?(?:pictures|diagrams|visuals|images)$/,"pictures"],[/^(?:i (?:prefer|learn best (?:with|from|by)|want) |(?:please )?(?:use|explain with) )?(?:text|reading|written explanations)$/,"text"],[/^(?:i (?:prefer|learn best (?:with|from|by)|want) |(?:please )?(?:use|explain with) )?(?:spoken explanations|audio|being spoken to|listening|speech)$/,"spoken"],[/^(?:i (?:prefer|want) |(?:please )?(?:use|show me) )?(?:worked examples|examples|step by step)$/,"worked"],[/^(?:i (?:prefer|want) |(?:please )?(?:use|show me) )?(?:interactive activities|activities|interactive exercises)$/,"interactive"]];
 for(const [re,format] of pairs)if(re.test(m))return {format,pace:current.pace};
 if(/^(?:please )?(?:smaller steps|shorter steps|slow down|one step at a time)$/.test(m))return {...current,pace:"short"};
 if(/^(?:please )?(?:more challenge|challenge me|harder questions)$/.test(m))return {...current,pace:"challenge"};
 return null;
}
export function tutorQuestionIntent(message,topic){
 if(typeof message!=="string"||message.length>300)return null;
 const m=message.trim().toLowerCase().replace(/[?!.,]+$/,"");
 if(/^(?:i (?:don't|do not) understand(?: this)?|(?:please )?(?:help|explain|give me a hint)(?: please)?|(?:can you )?(?:explain again|explain that again|show another example|give me an example|repeat that|explain in another way)|(?:why|how) does that work)$/.test(m))return "explain";
 if(topic.id==="mathematics-1"){
  if(/^(?:what is|what does|what are|explain) (?:a |the )?(?:fraction|fractions|numerator|denominator|equivalent fraction|equivalent fractions)(?: mean)?$/.test(m))return m.includes("numerator")?"numerator":m.includes("denominator")?"denominator":m.includes("equivalent")?"equivalent":"fraction";
  if(/^(?:why|how) (?:do|does|can) (?:we|you|i) (?:multiply|change) (?:the )?(?:top and bottom|numerator and denominator|both)(?: by the same number)?$/.test(m))return "equivalent";
 }
 const title=topic.title.toLowerCase();
 if(["what is "+title,"what are "+title,"explain "+title,"what does "+title+" mean","how does "+title+" work"].includes(m))return "explain";
 return null;
}
export function explanation(topic,plan,{intent="explain",intro=false,incorrect=false}={}){
 const p=plan,frac=topic.id==="mathematics-1",english=topic.id==="english-1";
 let lead=intro?"Today we are learning "+topic.title.toLowerCase()+". ":incorrect?"Not quite. Let's approach that differently. ":"";
 if(p.pace==="structured")lead+=(intro?"Our sequence is definition, example, practice, then an independent check. ":"We'll stay on the current step before moving on. ");
 if(p.pace==="short")lead+=(intro?"One short step at a time. ":"Let's focus on one step. ");
 if(frac){
  if(intent==="numerator")return lead+"The numerator is the top number. It counts the equal parts selected. The denominator tells us how many equal parts make the whole.";
  if(intent==="denominator")return lead+"The denominator is the bottom number. It tells us how many equal parts make the whole. In three fifths, the whole has five equal parts.";
  if(intent==="fraction")return lead+"A fraction describes part of a whole divided into equal parts. The top number counts selected parts; the bottom number counts all the equal parts.";
  if(intent==="equivalent")return lead+"Equivalent fractions describe the same amount. Multiplying the numerator and denominator by the same non-zero number changes the number of equal pieces, not the amount represented.";
  const start=p.level==="foundations"?"A fraction describes equal parts of a whole. The numerator counts selected parts; the denominator counts all parts. ":p.level==="extension"?"Your starting evidence suggests you already understand equivalence. We'll use that knowledge to solve missing-number problems. ":"Recall that equivalent fractions represent the same amount. ";
  const methods={
   text:"Multiply or divide the numerator and denominator by the same non-zero number. For example, one third and two sixths name the same amount.",
   pictures:"Look at the fraction bars: one third of a rectangle covers exactly the same length as two sixths. The pieces change size, but the shaded amount stays the same.",
   spoken:"Listen to this explanation: one third means one of three equal parts. Split each part in two, and the same amount is two sixths. Both numbers were doubled.",
   worked:"Step 1: start with one third. Step 2: multiply the numerator by two. Step 3: multiply the denominator by two. This gives two sixths. The value has not changed.",
   interactive:"Imagine a rectangle split into three equal parts. Shade one. Now split each part into two equal pieces without changing the shading. Two of the six pieces are shaded. The amount stays the same."
  };
  return lead+start+methods[p.format]+(p.pace==="challenge"?" Next, use the relationship to work out a missing numerator.":"");
 }
 if(english){
  const start=p.level==="foundations"?"An inference is a sensible conclusion based on clues, not a guess with no evidence. ":"An inference combines a clue with a reasoned interpretation. ";
  const methods={text:"For example, 'Lee opened an umbrella' suggests it may be raining. The umbrella is evidence; rain is an interpretation.",pictures:"Picture Lee opening an umbrella. The action is a clue. It suggests rain, but does not prove it. The clue and interpretation connect.",spoken:"Listen: Lee opened an umbrella. What does that suggest? It may be raining. We use the action as evidence.",worked:"Step 1: identify the clue, Lee opened an umbrella. Step 2: infer possible rain. Step 3: explain why that clue supports the inference.",interactive:"Imagine Lee opening an umbrella. First identify the clue. Then think of one plausible explanation. Check whether the explanation goes beyond the evidence."};
  return lead+start+methods[p.format];
 }
 // All other topics use original authored curriculum facts; richer visual assets
 // must be added per topic rather than claiming generated pictures.
 const fact=topic.fact;
 if(p.format==="worked")return lead+"First, identify the key concept. "+fact+" Next, apply that rule to the question and explain your reasoning.";
 if(p.format==="interactive")return lead+fact+" Let's apply this idea to one short task.";
 if(p.format==="spoken")return lead+"Listen to this explanation. "+fact+" Then try the question.";
 if(p.format==="pictures")return lead+fact+" Focus on the key terms in the activity. A topic-specific diagram is not yet available for this lesson.";
 return lead+fact+" Use this idea when you answer.";
}
export function visualFor(topic,plan,stage){
 if(stage!=="guided"||!["pictures","interactive"].includes(plan.format))return null;
 if(topic.id==="mathematics-1")return {type:"fraction-bars",rows:[{parts:3,filled:1,label:"1/3"},{parts:6,filled:2,label:"2/6"}],caption:"Same length shaded, different number of equal parts."};
 if(topic.id==="english-1")return {type:"concept-map",items:["Clue: Lee opens an umbrella","Possible inference: rain","Explain the connection"],caption:"Evidence supports an interpretation."};
 return null;
}
