// Run from repository root: node prototype/support/compile-teaching-skills.mjs
import {readdir,readFile,writeFile} from "node:fs/promises";
const root=new URL("../../teaching-skills/",import.meta.url);
async function list(dir=""){
 const paths=[];
 for(const e of await readdir(new URL(dir,root),{withFileTypes:true})){
  const p=dir+e.name;
  if(e.isDirectory())paths.push(...await list(p+"/"));
  else if(e.isFile()&&p.endsWith(".md")&&p!=="README.md")paths.push(p);
 }
 return paths;
}
const records=[];
for(const path of (await list()).sort()){
 const text=await readFile(new URL(path,root),"utf8");
 const m=text.match(/^# [^\n]+\n\nVersion: (\d+)\nScope: (general|subject|school|teacher|need|behaviour|department)\nKey: ([a-z-]+)\nStatus: [^\n]+\nSource: [^\n]+\n\n## Guidance\n\n([^\n]+)\n$/);
 if(!m||m[1]!=="1"||m[4].length>600||/[<>{}]/.test(m[4]))throw Error("Invalid skill: "+path);
 const id=path.slice(0,-3).replaceAll("/","-");
 if(!/^[a-z][a-z-]*$/.test(id)||records.some(x=>x.id===id))throw Error("Invalid skill id: "+path);
 // Only approved path/scope associations; teacher demo is explicitly assigned server-side.
 const valid=m[2]==="general"?path==="general.md"&&m[3]==="general":m[2]==="behaviour"?path==="behaviours/"+m[3]+".md":m[2]==="need"?path==="needs/"+m[3]+".md":m[2]==="subject"?path==="subjects/"+m[3]+".md":m[2]==="school"?path==="schools/demo-school/school.md"&&m[3]==="demo-school":m[2]==="department"?path==="schools/demo-school/departments/"+m[3]+".md":path==="schools/demo-school/teachers/"+(m[3]==="mathematics"?"maths":m[3])+"-demo.md";
 if(!valid)throw Error("Invalid scope: "+path);
 records.push({id,path,version:1,scope:m[2],key:m[3],guidance:m[4]});
}
if(records.length>32)throw Error("Skill catalogue too large");
const output="// Generated from the reviewed teaching-skills Markdown files. Do not hand-edit the catalogue.\nexport const SKILLS = Object.freeze("+JSON.stringify(records,null,2)+".map(Object.freeze));\n";
const target=new URL("../src/teaching-skills.generated.js",import.meta.url);
if(process.argv.includes("--check")){if(await readFile(target,"utf8")!==output)throw Error("Stale compiled teaching skills");}
else await writeFile(target,output);
