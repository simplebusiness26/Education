// Future Mode: isolated fractions turn contract. No model binding or deployment activation in this increment.
export function validateFutureTurn(value){
 const fail=()=>{throw Error("INVALID_FUTURE_TURN")};
 const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
 const text=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n&&!/[<>\u0000-\u0008]/.test(s);
 if(!value||!text(value.text,1200))fail();
 const d=value.diagram;
 let diagram=null;
 if(d!=null){
  if(!["bar","circle","grid","objects","number-line"].includes(d.kind)||!int(d.parts,2,24)||!int(d.selected,0,d.parts)||!text(d.label,80))fail();
  diagram={kind:d.kind,parts:d.parts,selected:d.selected,label:d.label};
 }
 const e=value.exercise;let exercise=null;
 if(e!=null){
  if(!["fraction-selected","equivalent-numerator"].includes(e.kind)||!int(e.denominator,2,24)||!int(e.numerator,1,e.denominator-1))fail();
  if(e.kind==="fraction-selected"){
   exercise={kind:e.kind,numerator:e.numerator,denominator:e.denominator,prompt:"What fraction is "+e.numerator+" of "+e.denominator+" equal parts?",answer:e.numerator+"/"+e.denominator};
  }else{
   if(!int(e.multiplier,2,8))fail();
   exercise={kind:e.kind,numerator:e.numerator,denominator:e.denominator,multiplier:e.multiplier,prompt:"Complete "+e.numerator+"/"+e.denominator+" = ?/"+e.denominator*e.multiplier+". Enter the missing numerator.",answer:String(e.numerator*e.multiplier)};
  }
 }
 return {text:value.text.trim(),diagram,exercise};
}

export function markFutureExercise(e,answer){
 if(!e||typeof answer!=="string"||answer.length>50)return false;
 const s=answer.trim();
 if(e.kind==="fraction-selected"){
  const m=/^(\d{1,4})\s*\/\s*(\d{1,4})$/.exec(s);
  return !!m&&Number(m[2])>0&&Number(m[1])*e.denominator===Number(m[2])*e.numerator;
 }
 return e.kind==="equivalent-numerator"&&/^\d{1,4}$/.test(s)&&Number(s)===e.numerator*e.multiplier;
}

export async function createFutureTurn({authorise,reserve,screen,generate,verify},context){
 if(![authorise,reserve,screen,generate,verify].every(f=>typeof f==="function"))throw Error("MISSING_FUTURE_PORT");
 if(!await authorise(context))throw Error("FUTURE_DISABLED");
 if(context.objectiveId!=="mathematics-1"||typeof context.message!=="string"||context.message.length>300)throw Error("UNSUPPORTED_FUTURE_CONTEXT");
 // Screening must distinguish welfare/referral, integrity and off-topic before any model turn.
 if(await screen("input",context.message)!=="SAFE")throw Error("FUTURE_INPUT_DENIED");
 const model=context.complex===true?"advanced":"routine";
 if(!await reserve(model))throw Error("FUTURE_QUOTA");
 const candidate=validateFutureTurn(await generate(model,context));
 if(!await verify(candidate,context))throw Error("FUTURE_ACADEMIC_DENIED");
 if(await screen("output",JSON.stringify(candidate))!=="SAFE")throw Error("FUTURE_OUTPUT_DENIED");
 // Answer keys and internal progression must stay server-side. The caller persists the private exercise.
 const exercise=candidate.exercise;
 return {privateExercise:exercise,publicTurn:{text:candidate.text,diagram:candidate.diagram,exercise:exercise?{kind:exercise.kind,prompt:exercise.prompt}:null,source:"provider-approved"}};
}
