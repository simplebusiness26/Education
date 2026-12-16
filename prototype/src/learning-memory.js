import {DATA} from "./curriculum.js";
import {validatePreferences} from "./profiles.js";
const subjects=[...new Set(Object.values(DATA.topics).map(t=>t.subject))];
const norm=s=>s.toLowerCase().replace(/\bmaths?\b/g,"mathematics").replace(/[’]/g,"'");
export function memory(b){
 return b.learning??={version:1,defaults:validatePreferences(b.preferences),subjects:{},topics:{},
  temporary:{},attempts:[],reviews:[],history:[],assignments:[],excluded:[],ignored:[]};
}
export function preferences(b,t){
 const m=memory(b);
 return {scaffold:"adaptive",...m.defaults,...m.subjects[t.subject],...m.topics[t.id],...m.temporary};
}
// Interpret only bounded settings. Never persist the request itself.
export function change(b,t,message,profile){
 const m=memory(b);
 // A negated alternative should not get saved as a second preference.
 let s=norm(message.trim()).replace(/^(?:i )?(?:don't|do not) (?:understand|get it)\b[^.!?;]*[.!?;,]\s*/,"");
 const interest=s.match(/^(?:please )?(remember|forget|replace|actually)(?: that)?(?: i like| my interest in| my interests? with)? (football|music|animals|space|art|games|nature|sport|cooking|dancing|reading|trains|dinosaurs|gardening|swimming|science)[.!]?$/);
 if(interest){
  const [,verb,topic]=interest,rest=(m.interests||[]).filter(x=>x!==topic);
  m.interests=verb==="forget"?rest:verb==="remember"?[...rest,topic].slice(-4):[topic];
  return verb==="forget"?"Interest removed.":"Interest saved. You can ask me to forget it.";
 }
 if(/^(?:please )?forget (?:all |my )?interests[.!]?$/.test(s)){m.interests=[];return "Interests cleared."}
 const explicitSave=/\b(remember|always|prefer|save|default|from now on)\b/.test(s);
 const example=s.match(/\b(chocolate|pizza)\b/);
 const correction=s.match(/(?:instead of|rather than) (.+)$/);
 if(correction)s=s.slice(0,correction.index)+"instead";
 if(/^(?:no|actually)[, ]/.test(s))s="instead "+s;
 if(/\b(?:don't|do not|never|hate|dislike|not)\b/.test(s)&&!correction)return null;
 const subject=subjects.find(x=>s.includes(norm(x)))||t.subject;
 const topic=/for fractions/.test(s)?DATA.topics["mathematics-1"]:Object.values(DATA.topics).find(x=>s.includes(norm(x.title)))||t;
 const scope=/every subject|all subjects|everywhere|in general|my default/.test(s)?"defaults":
  /this topic|only for this|for fractions|for equivalent fractions/.test(s)||s.includes(norm(topic.title))?"topics":"subjects";
 const key=scope==="topics"?topic.id:subject;
 if(/\b(forget|reset|start fresh|fresh start)\b/.test(s)&&
    (/setting|preference|subject|default|topic|everything|fresh|fractions/.test(s)||subjects.some(x=>s.includes(norm(x))))){
  if(/all preferences|everything|all settings/.test(s)){
   m.defaults={...profile.preferences};m.subjects={};m.topics={};m.interests=[];
  }else if(scope==="defaults")m.defaults={...profile.preferences};
  else delete m[scope][key];
  m.temporary={};delete m.pending;
  return "Setting cleared. Your learning record is safe.";
 }
 const patch={};
 const formats=[["pictures",/pictures?|diagrams?|visuals?|images?|number line|fraction bars?|circles?/],["spoken",/spoken|audio|read (it |this )?(aloud|to me)|speech|listening/],["text",/\btext\b|written|words only/],["interactive",/interactive|hands.on/],["worked",/worked example/]];
 const selected=formats.filter(([,re])=>re.test(s)).map(([x])=>x);
 if(selected.length){patch.format=selected[0];patch.methods=selected;if(selected[0]!=="pictures")patch.shape=null;}
 if(/short(er)? steps|small(er)? steps|slow(er)?|one step|less text/.test(s))patch.pace="short";
 else if(/harder|challenge|faster/.test(s))patch.pace="challenge";
 else if(/normal pace|usual speed/.test(s))patch.pace="standard";
 if(/step.by.step|more support|more hints/.test(s))patch.scaffold="steps";
 if(/less support|fewer hints|no hints/.test(s))patch.scaffold="minimal";
 if(/number line|circle|\bbars?\b/.test(s))patch.shape=s.includes("number line")?"number-line":s.includes("circle")?"circle":"bar";
 if(example&&t.id==="mathematics-1"){
  patch.shape=example[1]==="pizza"?"circle":"bar";
  patch.format="pictures";patch.methods=["pictures"];
 }
 let setting={scope,key,patch};
 if(!Object.keys(patch).length){
  const confirm=s.match(/^(?:yes[, ]+)?(?:remember|save)(?: it| that| this)?(?: (?:for|in) (.+?))?[.!]?$/);
  if(m.pending&&confirm){
   if(confirm[1]&&!subjects.some(x=>norm(x)===confirm[1]))return null;
   setting=confirm[1]?{...m.pending,scope:"subjects",key:subject}:m.pending;
  }
  else return null;
 }
 const temporary=/just (for )?(now|today|this)|this lesson|this time|temporar/.test(s);
 const save=!temporary&&explicitSave;
 if(!save){
  Object.assign(m.temporary,patch);m.pending=temporary?null:setting;
  return temporary?"Just for this lesson.":"I’ll try that now.";
 }
 const target=setting.scope==="defaults"?m.defaults:(m[setting.scope][setting.key]??={});
 Object.assign(target,setting.patch);
 if(setting.scope==="defaults"||[t.id,t.subject].includes(setting.key)){
  for(const k of Object.keys(setting.patch))delete m.temporary[k];
 }
 delete m.pending;
 return "Saved for "+(setting.scope==="defaults"?"all subjects":DATA.topics[setting.key]?.title||setting.key)+".";
}
export function recordAttempt(b,t,fields,at,plan=preferences(b,t)){
 const m=memory(b);
 m.attempts.push({id:crypto.randomUUID(),at,objective:t.id,lesson:b.activeKey,plan,...fields});
 m.attempts=m.attempts.slice(-100);
}
export function recommendation(b,t){
 const m=memory(b),rows=m.attempts.filter(x=>x.objective===t.id&&x.independent&&!x.assisted&&!m.excluded.includes(x.id));
 const format=preferences(b,t).format,similar=rows.filter(x=>x.plan.format===format);
 if(similar.length<4||!similar.some(x=>x.delayed))return null;
 const wins=similar.filter(x=>x.correct).length;
 return wins+" of "+similar.length+" independent checks correct using "+format+", including delayed practice in this sample. "+(wins*2<similar.length?"Would you like another approach?":"Keep this approach if it helps.")+" Other factors may matter.";
}
