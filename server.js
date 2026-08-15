const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const {URL} = require("url");

const PORT = process.env.PORT || 3000;
const PASSWORD = process.env.ADMIN_PASSWORD || "829";
const DATA = path.join(__dirname, "data");
const DB = path.join(DATA, "scripts.json");

fs.mkdirSync(DATA, {recursive:true});
if(!fs.existsSync(DB)) fs.writeFileSync(DB, "[]", "utf8");

const tokens = new Map();

function readDB(){ try{return JSON.parse(fs.readFileSync(DB,"utf8"))}catch{return[]} }
function writeDB(x){fs.writeFileSync(DB, JSON.stringify(x,null,2),"utf8")}
function send(res,status,data,type="application/json; charset=utf-8"){
 res.writeHead(status,{"Content-Type":type,"Cache-Control":"no-store"});
 res.end(type.startsWith("application/json")?JSON.stringify(data):data);
}
function tokenFrom(req){
 const h=req.headers.authorization||"";
 return h.startsWith("Bearer ")?h.slice(7):null;
}
function auth(req,res){
 const t=tokenFrom(req);
 if(!t||!tokens.has(t)){send(res,401,{error:"Unauthorized"});return null}
 return t;
}
function id(){return crypto.randomBytes(9).toString("hex")}
function body(req){
 return new Promise((resolve,reject)=>{
  let s="";req.on("data",c=>{s+=c;if(s.length>5e6)req.destroy()});
  req.on("end",()=>{try{resolve(JSON.parse(s||"{}"))}catch(e){reject(e)}});
  req.on("error",reject);
 });
}
function safeName(n){
 n=String(n||"script.lua").replace(/[\/\\:*?"<>|]/g,"_").trim();
 if(!n.toLowerCase().endsWith(".lua"))n+=".lua";
 return n.slice(0,120)||"script.lua";
}
function findScript(idv){return readDB().find(x=>x.id===idv)}

const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,"http://localhost");
 try{
  if(req.method==="GET" && u.pathname==="/"){
   const html=fs.readFileSync(path.join(__dirname,"index.html"));
   return send(res,200,html.toString(),"text/html; charset=utf-8");
  }

  if(req.method==="POST" && u.pathname==="/api/login"){
   const b=await body(req);
   if(String(b.password)!==PASSWORD)return send(res,401,{error:"كلمة المرور غير صحيحة"});
   const t=crypto.randomBytes(32).toString("hex");tokens.set(t,Date.now());
   return send(res,200,{token:t});
  }

  if(req.method==="GET" && u.pathname==="/api/me"){
   if(!auth(req,res))return; return send(res,200,{ok:true});
  }

  if(u.pathname.startsWith("/raw/")){
   const idv=u.pathname.slice(5);
   const f=findScript(idv);
   if(!f)return send(res,404,"Not found","text/plain; charset=utf-8");
   res.writeHead(200,{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-cache"});
   return res.end(f.code);
  }

  if(u.pathname.startsWith("/api/scripts")){
   if(!auth(req,res))return;
   const parts=u.pathname.split("/").filter(Boolean), idv=parts[2];
   if(req.method==="GET" && !idv){
    return send(res,200,{scripts:readDB().map(({code,...x})=>x)});
   }
   if(req.method==="GET" && idv){
    const f=findScript(idv); if(!f)return send(res,404,{error:"Not found"});
    return send(res,200,{script:f});
   }
   if(req.method==="POST" && !idv){
    const b=await body(req); if(typeof b.code!=="string")return send(res,400,{error:"Code required"});
    const f={id:id(),name:safeName(b.name),code:b.code,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    const db=readDB();db.unshift(f);writeDB(db);return send(res,201,{script:f});
   }
   if(idv){
    const db=readDB(), i=db.findIndex(x=>x.id===idv); if(i<0)return send(res,404,{error:"Not found"});
    if(req.method==="PUT"){
     const b=await body(req);if(typeof b.code!=="string")return send(res,400,{error:"Code required"});
     db[i].name=safeName(b.name);db[i].code=b.code;db[i].updatedAt=new Date().toISOString();writeDB(db);
     return send(res,200,{script:db[i]});
    }
    if(req.method==="DELETE"){db.splice(i,1);writeDB(db);return send(res,200,{ok:true})}
   }
  }

  if(req.method==="GET" && u.pathname.startsWith("/assets/"))return send(res,404,"Not found","text/plain");
  return send(res,404,{error:"Not found"});
 }catch(e){console.error(e);send(res,500,{error:"Server error"})}
});
server.listen(PORT,()=>console.log(`ScriptHub running on port ${PORT}`));
