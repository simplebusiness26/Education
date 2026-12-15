import {DATA} from "./curriculum.js";
import {locate,classify} from "./engine.js";
import {DemoOrchestration} from "./orchestration-adapter.js";
import {PROFILES,FORMATS,PACES,TUTOR_VERSION,getProfile,validatePreferences,baseline,teachingPlan,preferenceIntent,tutorQuestionIntent,explanation,visualFor} from "./profiles.js";
const error=code=>Object.assign(Error(code),{code});
import {activityFor,markActivity} from "./activities.js";
const activityState=(b,key,id)=>b.activities?.[key]?.[id]||{attempts:0,correct:0,last:null};
const validSession=s=>typeof s==="string"&&/^[a-f0-9]{32}$/.test(s);
export function publicProfiles(){
 return {version:TUTOR_VERSION,profiles:Object.values(PROFILES),formats:FORMATS,paces:PACES,syntheticOnly:true};
}
// Two distinct checks per introductory goal. Only the selected public choices
// leave the server. The engine owns the final application and its evidence.
const checks={
 "mathematics-1":[["Two of five equal pieces are blue. What fraction is blue?","2/5","5/2","3/5"],["One of six equal pieces is left. Which fraction remains?","1/6","5/6","6/1"]],
 "halves":[["Which is equal to half?","5/10","5/9","4/10"],["Which is equal to a third?","3/9","3/6","1/9"]],
 "mathematics-2":[["Start at −2. Move 5 steps left.","−7","3","7"],["Start at −8. Move 6 right.","−2","−14","2"]],
 "mathematics-3":[["A box plus 4 kg balances 11 kg. Find the box mass.","7 kg","15 kg","4 kg"],["A bag plus 2 kg balances 10 kg. Find the bag mass.","8 kg","12 kg","5 kg"]],
 "mathematics-4":[["A square has sides of 5 cm. Find its perimeter.","20 cm","25 cm","10 cm"],["A 3 by 7 metre garden needs fencing. How much?","20 m","21 m","10 m"]],
 "english-1":[["Max yawned. Which is directly observed?","A yawn","Max was bored","Max slept badly"],["Jo ran to the bus. What do we know?","Jo ran","Jo was late","Jo was excited"]],
 "english-2":[["Which verb gives a gentle mood?","drifted","crashed","thundered"],["Which suggests a rush?","dashed","rested","strolled"]],
 "english-3":[["Which is an explanation of ‘trembled’?","It suggests fear.","Page 8","‘She trembled.’"],["Which part gives direct evidence?","A quote","A prediction","A title only"]],
 "english-4":[["Which supports a longer lunch with data?","60% need more time","I say so","It must be best"],["Which backs a cycle shelter with evidence?","We counted 27 wet bikes","I like shelters","Everyone must want it"]],
 "science-1":[["Which controls what enters a cell?","Membrane","Nucleus","Cytoplasm"],["Where do many cell reactions happen?","Cytoplasm","Membrane only","Outside the cell"]],
 "science-2":[["Which state has close particles that slide past each other?","Liquid","Gas","Solid"],["Which state spreads through a room?","Gas","Liquid","Solid"]],
 "science-3":[["Forces of 6 N left and 6 N right. Resultant?","0 N","6 N","12 N"],["8 N left and 5 N right. Which way is the resultant?","Left","Right","Balanced"]],
 "science-4":[["Which store grows as a runner speeds up?","Kinetic","Elastic","Chemical"],["Which store grows when a spring is stretched?","Elastic","Kinetic","Nuclear"]],
 "history-1":[["Which came from the time of an election?","A ballot from that election","A later textbook","A modern re-enactment"],["Which is a later account of 1666?","A 2020 history book","A 1666 letter","A 1666 diary"]],
 "history-2":[["Which year is latest?","1603","1306","1063"],["Which year falls before 1400?","1399","1401","1499"]],
 "history-3":[["A tenant owes work each week. What is this?","An obligation","A gift","A harvest"],["Which resource could feed a household?","Farmland","An oath","A debt"]],
 "history-4":[["Rain flooded a road. What was the cause?","Rain","The flood","A later detour"],["A storm broke a window. What was the effect?","Broken glass","The storm","Earlier sunshine"]],
 "geography-1":[["1 cm means 3 km. What is 2 cm?","6 km","5 km","3 km"],["1 cm means 4 km. What is 3 cm?","12 km","7 km","1 km"]],
 "geography-2":[["Which describes weather?","Fog this morning","Mean rainfall over 30 years","Typical summers over decades"],["Which describes climate?","Winters usually mild over decades","Snow today","Rain at noon"]],
 "geography-3":[["A river carries gravel. Which process?","Transportation","Deposition","Evaporation"],["A river cuts into rock. Which process?","Erosion","Deposition","Condensation"]],
 "geography-4":[["Which feature is natural?","A sheltered bay","A railway","A shop"],["Which is a human feature?","A port","A valley","A spring"]],
 "computing-1":[["What must happen before pouring into a cup?","Get the cup","Drink the water","Wash up afterwards"],["Which step is precise?","Turn 90° left","Turn a bit","Go somewhere"]],
 "computing-2":[["x starts at 6. Add 5. What is x?","11","6","1"],["x starts at 8. Subtract 3. What is x?","5","11","3"]],
 "computing-3":[["If x is less than 4, when is that true?","3","4","5"],["If x is above 6, which passes?","7","6","0"]],
 "computing-4":[["Binary 110 means what in decimal?","6","3","7"],["Which binary number means 3?","011","101","110"]],
 "french-1":[["What would you say when leaving?","Au revoir","Bonjour","Merci"],["Which means see you soon?","À bientôt","Bonjour","Oui"]],
 "french-2":[["Which comes after deux?","trois","un","quatre"],["Which comes before deux?","un","trois","quatre"]],
 "french-3":[["Complete Je … Sam.","m’appelle","suis le","aime le"],["Which tells someone your name?","Je m’appelle Noé","Bonjour","À bientôt"]],
 "french-4":[["Which means I dislike sport?","Je n’aime pas le sport","J’aime le sport","Je joue"],["What does J’aime le vélo mean?","I like cycling","I dislike cycling","I like music"]],
 "art-and-design-1":[["Which is an enclosed shape?","A filled square","An open curve","A single dash"],["Which is a line?","An open zigzag","A filled oval","A solid triangle"]],
 "art-and-design-2":[["More white makes blue…","lighter","darker","black"],["Which mixture makes the palest tint?","80% white","40% white","10% white"]],
 "art-and-design-3":[["Which colour usually feels cool?","Blue","Red","Orange"],["Which is usually warm?","Orange","Blue","Blue-green"]],
 "art-and-design-4":[["What guides the eye first?","A focal point","The brush handle","The frame cost"],["How could you shift focus left?","Place the main shape left","Change the paper brand","Clean the brush"]],
 "design-and-technology-1":[["Which is a size constraint?","Under 30 cm","Looks cheerful","Easy to hold"],["Which is a budget limit?","Costs under £5","Fits a book","Feels soft"]],
 "design-and-technology-2":[["Which property suits a bendy wrist strap?","Flexibility","Brittleness","Rigidity"],["Which suits a stiff frame?","Rigidity","Stretch","Absorbency"]],
 "design-and-technology-3":[["A trial handle breaks. What next?","Improve and retest","Sell it","Ignore the test"],["What follows building a model?","Test it","Skip checks","Hide faults"]],
 "design-and-technology-4":[["Which reports a measured result?","Held 6 kg","Feels nice","Looks cool"],["Which is an opinion?","Best colour ever","Mass 90 g","Width 8 cm"]],
 "music-1":[["Three beats split in two give how many parts?","6","5","3"],["Four beats with three parts each give…","12","7","4"]],
 "music-2":[["How many beats in 30 seconds at 60 BPM?","30","60","120"],["How many beats in a minute at 90 BPM?","90","45","180"]],
 "music-3":[["Which change makes a louder sound?","Raise volume","Play faster","Play higher"],["A sound fades. What falls?","Volume","Tempo","Pitch"]],
 "music-4":[["How many tunes are in a lone unaccompanied melody?","One","Two","Three"],["Which adds a layer?","Add a bass part","Play faster","Pause"]],
 "citizenship-1":[["Which applies beyond a club?","A national law","A club dress code","A game rule"],["Which can a class agree together?","A turn-taking rule","A national law","A road speed limit"]],
 "citizenship-2":[["What comes before a fair vote?","Explain the options","Announce a winner","Ignore views"],["How should votes be treated?","Count each once","Count friends twice","Discard objections"]],
 "citizenship-3":[["How can others be heard?","Take turns","Shout over them","Ban questions"],["Someone disagrees. What respects their voice?","Listen first","Mock them","Exclude them"]],
 "citizenship-4":[["How do we find local needs?","Ask residents","Assume","Ignore feedback"],["How do we know a project helped?","Review results","Guess","Avoid questions"]],
 "religious-education-1":[["How could you learn about a custom?","Ask respectfully","Assume","Ridicule"],["Two accounts differ. What helps?","Hear both","Dismiss one","Mock both"]],
 "religious-education-2":[["Which gives historical context?","When it was written","A repeated word","The font size"],["Which comes directly from a passage?","A quotation","A later review","A reader’s memory"]],
 "religious-education-3":[["Which step weighs consequences?","Consider who may be affected","Ignore others","Pick randomly"],["What supports a fair choice?","Explain reasons","Hide reasons","Refuse to listen"]],
 "religious-education-4":[["Can people sharing a faith disagree?","Yes, views vary","Never","Only on dates"],["What can a label tell us?","Only part of a view","Every belief","Every choice"]],
 "pshe-1":[["A friend disagrees. What helps first?","Listen","Interrupt","Blame"],["What helps resolve a disagreement?","Agree a next step","Laugh at someone","Shout"]],
 "pshe-2":[["Before posting a friend’s picture…","Ask permission","Tag strangers","Share their address"],["Which should stay private?","A password","A public poster","A school play title"]],
 "pshe-3":[["Who can help with a worry?","A trusted adult","An unknown account","A stranger in a chat"],["A worry continues. What next?","Tell another trusted adult","Hide it","Post private details"]],
 "pshe-4":[["Which supports focus?","Short breaks","Skipping sleep","No rest"],["Which supports a routine?","Regular sleep","Studying all night","Missing meals"]]
};
function goalsFor(t,legacy){
 if(legacy)return [t.title];
 return t.id==="mathematics-1"?["Equal parts","Same amount","Scale fractions"]:[activityFor(t.id).title,t.title];
}
function phaseOf(f,s){
 if(s.complete)return "complete";
 if(s.stage!=="guided")return s.stage;
 return f.phase;
}
function checkItem(f,t){
 const pair=checks[f.goal===1?"halves":t.id][f.used];
 const [question,correct,...options]=pair;
 options.splice((f.seed+f.goal+f.used)%3,0,correct);
 return {index:"goal-"+f.goal+"-"+f.used,question,options,correct};
}
function presentFlow(b,s,t,view){
 const f=b.paths?.[s.id];if(!f)return view;
 const phase=phaseOf(f,s),goals=goalsFor(t,f.legacy);
 const independent=phase==="check"||phase==="independent";
 const flow={version:1,phase,goals,goal:f.goal,passed:s.complete?goals.length:f.goal,
  topic:t.id,example:s.stage==="guided"&&!independent?activityFor(t.id):null,
  diagram:!independent&&f.diagram,review:f.errors,legacy:f.legacy};
 const result={...view,flow,activity:phase==="practice"?view.activity:null,
  visual:independent?null:view.visual,question:null,index:null,options:[],questionType:null};
 if(phase==="check"){
  const {question,index,options}=checkItem(f,t);
  Object.assign(result,{question,index,options,questionType:"choice"});
 }else if(phase==="pair"){
  Object.assign(result,{question:"Half a bar is shaded. How many of 8 equal blocks is that?",options:["2","4","6"],index:"bar",questionType:"choice"});
 }else if(phase==="apply"||phase==="independent"){
  Object.assign(result,{question:s.question,index:s.index,options:s.options,questionType:s.questionType});
 }
 if(independent){
  const recent=b.threads[s.id]?.at(-1);
  result.turns=[{role:"tutor",text:recent?.source==="deterministic-policy"&&recent.text?recent.text:"Try this on your own. You can ask for help.",source:"assessment-policy"}];
  result.fact=null;
 }
 if(!independent&&phase!=="awaiting-help"&&!b.threads[s.id]?.length){
  result.turns=[{role:"tutor",text:s.complete?"Your work is saved.":concept(f,t,b.preferences),source:"authored-explanation"}];
 }
 return result;
}
function concept(f,t,prefs){
 if(f.legacy)return t.fact;
 if(t.id==="mathematics-1"){
  if(f.goal===0)return prefs.pace==="short"?"One whole. Four equal pieces. Each is ¼.":prefs.pace==="structured"?"First split a whole into equal parts. Then count the parts you take.":"Today we’re exploring fractions. A fraction shows part of a whole.";
  if(f.goal===1)return "Cut each half in two. Two quarters still cover half. The pieces change size, but the amount stays the same.";
  return "Scale both numbers by the same factor. For example, 1/3 becomes 2/6 when both double.";
 }
 if(f.goal===0){
  const a=activityFor(t.id);
  return prefs.pace==="short"?a.hint:"Let’s explore "+t.title.toLowerCase()+". "+a.hint;
 }
 return t.fact;
}
function interruptCheck(f){
 if(f.phase!=="check")return;
 f.used++;
 f.phase=f.used>=2?"review":f.goal===0?"practice":"pair";
}
export function createTutor(storage,env,session,id,options={}){
 const profile=getProfile(id);
 if(!profile||!validSession(session))throw error("INVALID_PROFILE");
 const stateKey="tutor-v1:"+session+":"+id;
 const demo=new DemoOrchestration(storage,env,{...options,profile,stateKey,pupilId:id+"-"+session});
 const save=async b=>storage.put(stateKey,b);
 const add=(b,key,turn)=>{
  if(!b.threads||!b.threadOrder){b.threads={};b.threadOrder=[];}
  const list=b.threads[key]||[];
  list.push(turn);b.threads[key]=list.slice(-12);
  b.threadOrder=b.threadOrder.filter(k=>k!==key);b.threadOrder.push(key);
  while(b.threadOrder.length>8)delete b.threads[b.threadOrder.shift()];
 };
 const current=async b=>b.activeKey?demo.view(b,await demo.run(b,"status")):null;
 const decorate=(b,s)=>{
  if(!s||s.human)return s;
  const l=locate(DATA,s.lessonId),t=DATA.topics[l.topicId],plan=teachingPlan(profile,b.preferences,t.id,b.core.evidence[t.id]);
  const visible=s.stage==="independent"?[{role:"tutor",text:s.feedback||"Now try this independently.",source:"assessment-policy"}]:(b.threads[b.activeKey]||[]);
  return presentFlow(b,s,t,{...s,profileId:id,preferences:b.preferences,teaching:plan,startingEvidence:baseline(profile,t.id),
   turns:visible.length?visible:[{role:"tutor",text:s.feedback,source:s.feedbackSource}],
   visual:visualFor(t,plan,s.stage),activity:s.stage==="guided"&&activityFor(t.id)?{...activityFor(t.id),state:activityState(b,b.activeKey,activityFor(t.id).id)}:null,tutorVersion:TUTOR_VERSION});
 };
 const turn=(b,s,text=s.feedback,source=s.feedbackSource)=>{
  const f=b.paths?.[b.activeKey];
  add(b,b.activeKey,{role:"tutor",text,source,...(f?.diagram&&source==="authored-explanation"?{diagram:f.goal}:{})});
 };
 const check=(b,body)=>{
  if(!body||body.sessionId!==b.activeKey||body.revision!==b.core.revision)throw error("STALE_REVISION");
 };
 async function preferences(b,body){
  const next=validatePreferences(body.preferences);
  if(b.activeKey)check(b,body);
  if(b.core.active?.stage==="awaiting-teacher")throw error("WELFARE_REVIEW_REQUIRED");
  const path=b.paths?.[b.activeKey];
  if(path)interruptCheck(path);
  b.preferences=next;
  let s=null;
  if(b.activeKey&&(b.core.active?.stage==="guided"||(path&&b.core.active?.stage==="independent"))){
   s=await demo.action(b,"help",{sessionId:b.activeKey,revision:b.core.revision,message:"Please explain"});
   add(b,b.activeKey,{role:"pupil",text:"Please change my learning preferences."});
   if(path){
    path.diagram=next.format==="pictures";
    turn(b,s,concept(path,DATA.topics[b.core.active.objectiveId],next),"authored-explanation");
   }else turn(b,s,s.feedback,s.feedbackSource);
  }else{
   b.core.revision++;
   s=await current(b);
  }
  await save(b);return {preferences:next,lesson:decorate(b,s)};
 }
 return {async get(){
  const b=await demo.load();
  return {profile,preferences:b.preferences,lesson:decorate(b,await current(b)),progress:{...await demo.progress(b),goals:Object.entries(b.paths||{}).map(([lessonId,f])=>({lessonId,passed:f.evidence.length,total:goalsFor(DATA.topics[locate(DATA,lessonId.replace(/^revision:/,"")).topicId],f.legacy).length,review:f.errors})),guidedActivities:Object.entries(b.activities||{}).flatMap(([lessonId,a])=>Object.entries(a).map(([activityId,state])=>({lessonId,activityId,...state})))},liveAIEnabled:demo.live(),tutorVersion:TUTOR_VERSION};
 },async post(action,body){
  const b=await demo.load();
  if(action==="preferences")return preferences(b,body);
  if(action==="reset"){
   if(body.confirm!=="RESET PROFILE")throw error("CONFIRM_RESET");
   return demo.reset();
  }
  if(action==="start"){
   const s=await demo.start(b,body.lessonId,body.mode);
   if(!s.human&&body.flowVersion===1&&!b.paths?.[s.id]&&["guided","independent","completed"].includes(s.stage)){
    const t=DATA.topics[b.core.active.objectiveId];
    const legacy=s.attempts>0;
    const previous=activityState(b,s.id,activityFor(t.id).id);
    const phase=legacy?"apply":previous.last?.correct?"reflect":previous.attempts?"practice":"intro";
    b.paths||={};
    const f=b.paths[s.id]={version:1,goal:0,used:0,phase,legacy,seed:b.core.revision%3,evidence:[],errors:0,diagram:["pictures","interactive"].includes(b.preferences.format)};
    b.core.revision++;
    if(s.complete)f.evidence.push({item:"prior-completion",independent:true});
    turn(b,s,s.complete?"Your previous result is saved.":phase==="intro"?concept(f,t,b.preferences):"Welcome back. Let’s pick up where you left off.","authored-explanation");
    await save(b);return decorate(b,await current(b));
   }
   if(!s.human&&!(b.threads[b.activeKey]||[]).length){
    turn(b,s,s.feedback,s.feedbackSource);await save(b);
   }
   return s.human?{...s,activity:activityFor(s.lesson.topicId),revision:b.core.revision}:decorate(b,s);
  }
  if(action==="human-activity"){
   const l=locate(DATA,body.lessonId);if(!l?.human||body.revision!==b.core.revision||b.core.active?.stage==="awaiting-teacher")throw error("ACTIVITY_UNAVAILABLE");
   const result=markActivity(l.topicId,body);return {...result,planningOnly:true};
  }
  check(b,body);
  const f=b.paths?.[b.activeKey];
  const t=f?DATA.topics[b.core.active.objectiveId]:null;
  const pupil=text=>add(b,b.activeKey,{role:"pupil",text});
  const reply=async(text,diagram=false)=>{
   f.diagram=diagram;
   b.core.revision++;
   turn(b,null,text,"authored-explanation");
   await save(b);return decorate(b,await current(b));
  };
  if(f&&action==="answer"&&(f.phase!=="apply"||!["guided","independent"].includes(b.core.active.stage)))throw error("NOT_READY");
  if(f&&action==="activity"&&f.phase!=="practice")throw error("NOT_READY");
  if(f&&action==="goal"){
   if(b.core.active.stage!=="guided"||!["pair","check"].includes(f.phase))throw error("NOT_READY");
   if(f.phase==="pair"){
    if(body.index!=="bar"||!["2","4","6"].includes(body.choice))throw error("INVALID_ANSWER");
    pupil(body.choice+" blocks");
    if(body.choice!=="4")return reply("Split eight blocks into two equal rows. Count one row.",true);
    f.phase="reflect";return reply("Yes. Four eighths cover half. Why does splitting each block leave the amount unchanged?");
   }
   const item=checkItem(f,t);
   if(body.index!==item.index||!item.options.includes(body.choice))throw error("INVALID_ANSWER");
   pupil(body.choice);
   if(body.choice!==item.correct){
    f.errors++;interruptCheck(f);
    return reply(f.phase==="review"?"We’ve used both examples. Let’s revisit this with a teacher.":"Let’s practise again. "+concept(f,t,b.preferences),true);
   }
   f.evidence.push({item:item.index,independent:true});
   f.goal++;f.used=0;f.phase="intro";
   return reply("You showed that independently. "+concept(f,t,b.preferences),true);
  }
  if(f&&action==="human-help")interruptCheck(f);
  if(action==="activity"){
   const s=await current(b);
   const topicId=s&&locate(DATA,s.lessonId)?.topicId;
   if(!s||s.stage!=="guided"||!activityFor(topicId))throw error("ACTIVITY_UNAVAILABLE");
   const result=markActivity(topicId,body),aid=activityFor(topicId).id,old=activityState(b,b.activeKey,aid);
   b.activities||={};b.activities[b.activeKey]||={};b.activities[b.activeKey][aid]={attempts:old.attempts+1,correct:old.correct+(result.correct?1:0),last:{...result,...(topicId==="mathematics-1"?{route:body.route,count:body.count,cuts:body.cuts}:{})}};
   b.core.revision++;
   if(f){
    f.diagram=false;
    if(result.correct)f.phase="reflect";
    pupil(topicId==="mathematics-1"?body.count+" of 4 slices.":"Here’s my answer.");
   }else pupil("Submitted a guided interactive activity.");
   const pizzaHint=["Move a slice to start.","One quarter so far. How many more make three?","That’s two quarters. Add one more to make three quarters.", "Yes! Three quarters. What’s left?", "That’s the whole pizza. Put one slice back."];
   turn(b,s,f&&topicId==="mathematics-1"?pizzaHint[body.count]:result.feedback,"authored-explanation");
   await save(b);return decorate(b,await current(b));
  }
  if(action==="message"){
   const message=typeof body.message==="string"?body.message.trim():"";
   if(!message||message.length>300)throw error("INVALID_MESSAGE");
   const s0=await current(b);
   if(!s0||s0.complete||s0.stage==="paused"||s0.stage==="awaiting-help")throw error("LESSON_PAUSED");
   const l=locate(DATA,s0.lessonId),t=DATA.topics[l.topicId];
   const kind=classify(message);
   // Existing welfare and integrity rules take priority. Unrecognised free text
   // is neither stored nor sent to a model; only a bounded, recognised intent.
   if(kind==="help"){
    if(f){
     const m=message.trim().toLowerCase().replace(/’/g,"'").replace(/[.!?]+$/,"").replace(/^(can you |could you |please )/,"").replace(/ please$/,"");
     const ready=/^(i understand( now)?|i get it( now)?|i am ready|i'm ready|ready|let me try|my turn|next|yes)$/.test(m);
     const unsure=/^(i (don't|do not) (understand|get)( (this|that|it))?( exercise| question| activity)?|why|how|help( me)?|i'm (not sure|stuck)|i (don't|do not) know how i learn|i am (not sure|stuck)|i don't know|not sure|explain differently|(i need|give me) (a )?hint|show me how|explain( that| this)? again)$/.test(m);
     if(/^(take a (short )?break|break|pause|i need a break)$/.test(m)){
      interruptCheck(f);
      const paused=await demo.action(b,"human-help",body);
      pupil("I need a break.");turn(b,paused,"We can pause here.");await save(b);return decorate(b,paused);
     }
     if(ready&&s0.stage==="guided"){
      pupil(f.phase==="reflect"?"I’m ready to try on my own.":"I understand now.");
      if(f.phase==="intro"){
       const final=f.goal===goalsFor(t,f.legacy).length-1;
       f.phase=final?"apply":f.goal===0?"practice":"pair";
       return reply(final?"Try using the idea here.":f.goal===0?"Your turn. "+activityFor(t.id).prompt:"Try another way to show half.");
      }
      if(f.phase==="reflect"){
       f.phase="check";return reply("Try this on your own.");
      }
      return reply("Show me with the current task. Take your time.");
     }
     const pref=preferenceIntent(m,b.preferences)||(
      /^(show( me)? |use )?(a )?(diagram|picture|drawing|visual|pictures|diagrams)$/.test(m)?{...b.preferences,format:"pictures"}:
      /^(read( it| this| that)?( out)?( aloud| loud)?|speak( to me)?|talk to me)$/.test(m)?{...b.preferences,format:"spoken"}:
      /^(go slower|slower|slow down|make it shorter|break it down|smaller steps|shorter steps)$/.test(m)?{...b.preferences,pace:"short"}:
      /^(harder|make it harder|challenge me)$/.test(m)?{...b.preferences,pace:"challenge"}:
      /^(show( me)? (an|another) example|give me an example)$/.test(m)?{...b.preferences,format:"worked"}:null);
     const intent=tutorQuestionIntent(m,t);
     if(pref||unsure||intent){
      const returning=f.phase==="check"||s0.stage==="independent";
      interruptCheck(f);
      if(pref)b.preferences=pref;
      if(s0.stage==="independent")await demo.action(b,"help",{...body,message:"Please explain"});
      const plan=teachingPlan(profile,b.preferences,t.id,b.core.evidence[t.id]);
      const hint=activityFor(t.id).hint;
      const pizza=t.id==="mathematics-1"&&f.goal===0&&!f.legacy;
      const short=pref?.pace==="short"&&/short|slow|smaller|break it down/.test(m);
      const picture=pref?.format==="pictures"||unsure;
      const requestLabel=short?"Shorter steps, please.":/challenge|harder/.test(m)?"Make it harder.":
       picture?"Show me a diagram.":pref?.format==="spoken"?"Read it aloud.":"Please change the explanation.";
      pupil(pref?requestLabel:unsure?(f.phase==="intro"?"I don’t understand.":"I don’t understand that exercise."):intent==="explain"?"Please explain again.":"Can you explain "+intent+"?");
      let text=concept(f,t,b.preferences);
      if(m.includes("how i learn"))text="Let’s start with a picture. Would you like to try it?";
      else if(intent&&intent!=="explain")text=explanation(t,plan,{intent});
      else if(short)text=pizza?"Count all four pieces. Now count the ones you move.":(f.goal===0&&!f.legacy?hint:text).split(". ")[0].replace(/\.$/,"")+".";
      else if(pref?.pace==="challenge"&&/harder|challenge/.test(m))text="Predict what changes. Can you explain why? "+text;
      else if(unsure&&f.phase==="practice"&&!pizza){
       const a=activityFor(t.id);
       const technique={sort:"Choose a card, then its group.",sequence:"Use the arrows to move one step.",simulation:"Move one slider. Watch what changes."};
       text=technique[a.kind]+" "+a.hint;
      }
      else if(picture||!pref)text=pizza&&f.phase==="practice"?"Tap one slice for each quarter. Tap again to undo.":pizza?"Imagine four equal pizza slices. Each slice is one quarter.":f.goal===0&&!f.legacy?hint+" "+t.fact:text;
      else if(pref.format==="worked")text=pizza?"Take one of four slices. That’s ¼. Take two and you have ½.":explanation(t,plan);
      return reply((returning?"Back to practice. ":"")+text,picture||short||pref?.format==="worked");
     }
    }

    const pref=preferenceIntent(message,b.preferences);
    if(pref)return (await preferences(b,{...body,preferences:pref})).lesson;
    const intent=tutorQuestionIntent(message,t);
    if(intent){
     const s=await demo.action(b,"help",{...body,message:"Please explain"});
     const plan=teachingPlan(profile,b.preferences,t.id,b.core.evidence[t.id]);
     add(b,b.activeKey,{role:"pupil",text:intent==="explain"?"Please explain this again.":"Can you explain "+intent+"?"});
     // Specific authored explanations avoid forwarding unrestricted text.
     turn(b,s,intent==="explain"?s.feedback:explanation(t,plan,{intent}),intent==="explain"?s.feedbackSource:"authored-explanation");
     await save(b);return decorate(b,s);
    }
   }
   const s=await demo.action(b,"help",{...body,message});

   add(b,b.activeKey,{role:"pupil",text:"Asked the tutor a question."});
   turn(b,s);await save(b);return decorate(b,s);
  }
  if(!["answer","human-help","resume"].includes(action))throw error("NOT_FOUND");
  let submittedLabel="Submitted an answer.";
  if(f&&action==="answer"){
   const before=await current(b);
   if(before.options.includes(body.choice))submittedLabel=body.choice;
   if(before.options.length?!before.options.includes(body.choice):typeof body.choice!=="string"||!/^[-+]?\d+(?:[./]\d+)?$/.test(body.choice)||body.choice.length>24)throw error("INVALID_ANSWER");
  }
  const s=await demo.action(b,action,body);
  if(action==="answer"){
   pupil(submittedLabel);
   if(f){
    f.diagram=false;
    if(s.complete)f.evidence.push({item:body.index,independent:true});
    else if(s.stage==="guided")f.errors++;
   }
  }
  turn(b,s);await save(b);return decorate(b,s);
 }};
}
