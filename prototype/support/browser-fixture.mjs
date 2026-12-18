// Run from prototype/ on loopback only. Uses real handlers with disposable storage.
import http from "node:http";
import {readFile} from "node:fs/promises";
import {fixture} from "./fixture.mjs";
const {serve}=fixture({autonomous:process.env.FIXTURE_AUTONOMY==="1",whiteboard:process.env.FIXTURE_WHITEBOARD==="1"});
http.createServer(async(req,res)=>{
 try{
  if(req.url.startsWith("/api/")){
   let body="";for await(const chunk of req)body+=chunk;
   const response=await serve(new Request("http://"+req.headers.host+req.url,{method:req.method,headers:req.headers,body:body||undefined}));
   res.writeHead(response.status,Object.fromEntries(response.headers));res.end((await response.text()).replaceAll("live-checked","fixture-checked").replaceAll("demo event","fixture event"));return;
  }
  const path=req.url==="/"?"/index.html":req.url;
  if(!/^\/[\w-]+\.(m?js|html|css)$/.test(path))throw Error();
  const file=await readFile((["/test.html","/autonomy.html","/visual-check.html"].includes(path)?"support":"public")+path,"utf8");
  res.setHeader("Content-Type",/\.m?js$/.test(path)?"text/javascript":path.endsWith(".css")?"text/css":"text/html");
  res.end(file.replace("<body>",'<body><strong>LOCAL MODEL FIXTURE · no hosted AI</strong>').replaceAll("Verified live AI response","Fixture response").replaceAll("Future · live AI test","Future fixture"));
 }catch{res.writeHead(404);res.end()}
}).listen(4187,"127.0.0.1");
