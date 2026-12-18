// Offline input to Dot's existing guarded bridge. No upload, credential, environment or trigger.
import {readFileSync,readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve,posix} from "node:path";
import {createHash} from "node:crypto";
import {gzipSync} from "node:zlib";
import assert from "node:assert/strict";
const root=fileURLToPath(new URL("../../",import.meta.url));
export const shared=["generative-whiteboard.mjs","whiteboard-turn.mjs","investigation.mjs","semantic.mjs"];
export const moduleName=p=>p.startsWith("prototype/src/")?posix.basename(p):
 p.startsWith("orchestration/src/")?"orchestration-"+posix.basename(p):
 shared.some(name=>p==="prototype/public/"+name)?"shared-"+posix.basename(p):null;
export function packageInput(){
 const sources={},modules={},files={},assets=[];
 for(const folder of ["prototype/src","orchestration/src","prototype/public"]){
  for(const name of readdirSync(resolve(root,folder)).sort()){
   const path=folder+"/"+name;
   assert.match(name,/^[\w.-]+\.(?:m?js|css|html)$/);
   sources[path]=readFileSync(resolve(root,path),"utf8");
   files[path]=createHash("sha256").update(sources[path]).digest("hex");
   if(folder==="prototype/public")assets.push("/"+name);
  }
 }
 for(const [path,source] of Object.entries(sources)){
  const name=moduleName(path);
  const body=source.replace(/(\bfrom\s*["'])(\.[^"']+)(["'])/g,(_,before,target,after)=>{
   const resolved=posix.join(posix.dirname(path),target),dest=moduleName(resolved);
   assert.ok(Object.hasOwn(sources,resolved),"Missing "+resolved);
   if(name)assert.ok(dest,"Missing server module "+resolved);
   if(path.startsWith("prototype/public/"))assert.ok(resolved.startsWith("prototype/public/"));
   return before+"./"+dest+after;
  });
  if(name){
   assert.ok(!Object.hasOwn(modules,name));
   modules[name]=body;
  }
  if(path.endsWith(".html"))for(const [,asset] of source.matchAll(/(?:src|href)="(\/[^"?#]+)"/g))assert.ok(assets.includes(asset),asset);
 }
 for(const path of ["/support.html","/support.js","/lesson-tools.mjs","/semantic.mjs"])assert.ok(assets.includes(path));
 assert.match(modules["worker.js"],/return env\.ASSETS\.fetch\(request\);/);
 assert.ok(Object.keys(modules).includes("shared-semantic.mjs"));
 const manifest={files,assets,modules:Object.keys(modules),entry:"cloudflare-entry.js",
  sourceGzipBytes:gzipSync(JSON.stringify(sources)).length};
 return {manifest,sources,modules};
}
export function assertFirstIndependent({lesson,progress},objective){
 assert.equal(lesson.complete,false);
 assert.equal(lesson.proof.focus,"transfer");
 assert.deepEqual(lesson.proof.shown,["concept"]);
 assert.equal(progress.skills[objective].independent,1);
 assert.equal(progress.skills[objective].completed,0);
}
export function assertReviewedClosure({lesson,progress},objective){
 assert.equal(lesson.complete,true);
 assert.deepEqual([...lesson.proof.shown].sort(),["concept","method","summary","transfer"]);
 assert.ok(progress.skills[objective].independent>=2);
 assert.equal(progress.skills[objective].completed,1);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const {sources,manifest}=packageInput();
 console.log(process.argv.includes("--sources")?"export const sources="+JSON.stringify(sources)+";":JSON.stringify(manifest,null,2));
}
