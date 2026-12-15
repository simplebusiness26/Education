// The deployed wrapper adds Workers-native RPC without changing the existing class name or storage namespace.
import {DurableObject} from "cloudflare:workers";
import app,{PupilState as LessonHandler} from "./worker.js";
export class PupilState extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.lessonHandler=new LessonHandler(ctx,env);}
 fetch(req){return this.lessonHandler.fetch(req);}
 future(req,inference,grant){return this.lessonHandler.future(req,inference,grant);}
}
export default app;
