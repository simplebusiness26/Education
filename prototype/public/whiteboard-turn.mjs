// This is a presentation boundary, not a substitute for server academic/safety checks.
import {normalSemantic,renderSemantic} from "./semantic.mjs";
import {validateWhiteboard, renderWhiteboard} from "./generative-whiteboard.mjs";
const CHECKED = new Set(["live-checked","fixture-checked"]);
const LEGACY = new Set(["bar","circle","grid","objects","number-line"]);

export function normalizeDiagram(d) {
  if(d==null)return null;
  if(typeof d!=="object"||Array.isArray(d))throw new TypeError("Unsupported diagram");
  if(d.version===2)return normalSemantic(d);
  if(Object.hasOwn(d,"version")){
    // Match the tighter server-side limits, even on a recovered browser card.
    if(JSON.stringify(d).length>6000)throw new TypeError("Diagram too large");
    const scene=validateWhiteboard(d);
    if(scene.layers.reduce((n,l)=>n+l.elements.length,0)>32||JSON.stringify(scene).length>6000)
      throw new TypeError("Diagram too large");
    return scene;
  }
  if(Object.keys(d).sort().join(",")!=="kind,label,parts,selected"||!LEGACY.has(d.kind)||
    !Number.isInteger(d.parts)||d.parts<2||d.parts>24||!Number.isInteger(d.selected)||
    d.selected<0||d.selected>d.parts||typeof d.label!=="string"||!d.label.trim()||d.label.length>80)
    throw new TypeError("Unsupported fraction diagram");
  return {kind:d.kind,label:d.label,parts:d.parts,selected:d.selected};
}
export function checkedTeachingDiagram(turn) {
  if(!turn||turn.stage!=="guided"||turn.complete||turn.human||turn.welfarePause||
    turn.teacherPause||turn.pendingContinuation||turn.workspace?.check||
    !CHECKED.has(turn.feedbackSource)||!CHECKED.has(turn.outcome?.kind))return null;
  return normalizeDiagram(turn.diagram);
}
export function appendTeachingDiagram(host,diagram,drawLegacy) {
  const d=normalizeDiagram(diagram);
  if(!d)return;
  if(d.version===2)return renderSemantic(host,d);
  if(d.version===1){
    const figure=renderWhiteboard(host,d);
    figure.className="generated-whiteboard";
    const svg=figure.querySelector?.("svg");
    if(svg){svg.style.minWidth=d.width+"px";figure.tabIndex=0}
    return figure;
  }
  const heading=host.ownerDocument.createElement("strong");
  heading.textContent="Teaching example";
  const visual=drawLegacy(d);
  host.append(heading,visual);
  return visual;
}
export function diagramDescription(d) {
  return d?.version===1||d?.version===2?d.title+". "+d.description:"";
}
// Keep checked diagram snapshots separate from card text, so captions do not duplicate on reload.
export function recoverCards(raw,revision) {
  if(!Array.isArray(raw))return [];
  return raw.filter(c=>c&&Number.isSafeInteger(c.revision)&&c.revision>=0&&c.revision<revision&&
    Array.isArray(c.lines)&&c.lines.length<=8&&c.lines.every(line=>typeof line==="string"&&line.length<=1200)&&c.lines.join("").length<=2400).slice(-9).map(c=>{
    let diagram=null;
    try{
      // Pre-v1 cards can contain only old bounded fraction diagrams.
      if(CHECKED.has(c.diagramSource)||c.diagram&&!Object.hasOwn(c.diagram,"version"))diagram=normalizeDiagram(c.diagram);
    }catch{}
    return {revision:c.revision,lines:c.lines,diagram,diagramSource:c.diagramSource};
  });
}
