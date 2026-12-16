import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {teachingSkills} from "../src/teaching-skills.js";
test("Markdown source and compiled catalogue match",()=>{
 execFileSync(process.execPath,[fileURLToPath(new URL("../support/compile-teaching-skills.mjs",import.meta.url)),"--check"]);
});
test("trusted subject, school, teacher and explicit support needs select only applicable guidance",()=>{
 const ids=(subject,needs,schoolId="demo-school")=>teachingSkills({schoolId,subject,profile:{needs}}).map(s=>s.id);
 assert.deepEqual(ids("Maths","Dyslexia"),["general","needs-dyslexia","schools-demo-school-departments-mathematics","schools-demo-school-school","schools-demo-school-teachers-maths-demo","subjects-mathematics"]);
 assert.deepEqual(ids("History","ADHD"),["general","needs-adhd","schools-demo-school-departments-history","schools-demo-school-school","schools-demo-school-teachers-history-demo","subjects-history"]);
 assert.deepEqual(ids("Science","No identified additional support needs"),["general","schools-demo-school-departments-science","schools-demo-school-school","schools-demo-school-teachers-science-demo","subjects-science"]);
 assert.deepEqual(ids("Maths","Dyslexia","another-school"),[]);
 assert.deepEqual(ids("__proto__","../../needs/dyslexia"),["general","schools-demo-school-school"]);
});

test("behaviour response is based on observed evidence, not a pupil label",()=>{
 const ids=evidence=>teachingSkills({schoolId:"demo-school",subject:"Science",profile:{needs:"ADHD"},evidence}).map(s=>s.id);
 assert.ok(!ids({wrong:0}).includes("behaviours-confusion"));
 assert.ok(ids({wrong:2}).includes("behaviours-confusion"));
 assert.ok(!ids({wrong:2}).includes("behaviours-distraction"));
});
