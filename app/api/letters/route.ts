import { env } from "cloudflare:workers";
export const dynamic = "force-dynamic";
const DAY=86_400_000, SESSION=30*DAY;
const enc = new TextEncoder();
const hex = (v: ArrayBuffer | Uint8Array) => Array.from(v instanceof Uint8Array?v:new Uint8Array(v), n=>n.toString(16).padStart(2,"0")).join("");
const random = (size=24) => hex(crypto.getRandomValues(new Uint8Array(size)));
const digest = async(s:string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function passwordHash(password:string, salt:string) {
  const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode(salt),iterations:100000},key,256));
}
function same(a:string,b:string) {
  if(a.length!==b.length)return false; let result=0;
  for(let i=0;i<a.length;i++)result|=a.charCodeAt(i)^b.charCodeAt(i);return result===0;
}
const db=()=>{if(!env.DB)throw new Error("db unavailable"); return env.DB;};
const response=(data:unknown,status=200, cookie?:string)=>new Response(JSON.stringify(data),{
  status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...(cookie?{"Set-Cookie":cookie}:{})}
});
const error=(message:string,status=400)=>response({error:message},status);
const cookieName="letter_session";
function token(request:Request){return request.headers.get("cookie")?.match(/(?:^|;\s*)letter_session=([a-f0-9]{64})(?:;|$)/)?.[1];}
const sessionCookie=(value:string,maxAge:number)=>`${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
type Account={id:string;username:string;nickname:string;link:string;salt:string;password_hash:string};
async function account(request:Request) {
  const t=token(request); if(!t)return null;
  return db().prepare("SELECT a.id,a.username,a.nickname,a.link FROM accounts a JOIN sessions s ON s.account_id=a.id WHERE s.token_hash=? AND s.expires_at>?").bind(await digest(t),Date.now()).first<Account>();
}
async function startSession(a:Account){
  const t=random(32); const now=Date.now();
  await db().prepare("INSERT INTO sessions (token_hash,account_id,expires_at) VALUES (?,?,?)").bind(await digest(t),a.id,now+SESSION).run();
  return response({ok:true},200,sessionCookie(t,Math.floor(SESSION/1000)));
}
async function allowed(request:Request,scope:string,max:number,period:number){
  const ip=request.headers.get("cf-connecting-ip")||"unknown"; const now=Date.now();
  const window=Math.floor(now/period);
  const key=await digest(scope+"|"+ip+"|"+window);
  const r=await db().prepare("INSERT INTO rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count").bind(key,(window+1)*period).first<{count:number}>();
  if(Math.random()<0.02)await db().prepare("DELETE FROM rate_limits WHERE expires_at<?").bind(now).run();
  return !!r&&r.count<=max;
}
const validLink=(s:unknown):s is string=>typeof s==="string"&&/^[a-f0-9]{32}$/.test(s);
export async function GET(request:Request){
  try {
    const params=new URL(request.url).searchParams, link=params.get("link");
    if(link!==null){
      if(!validLink(link))return error("존재하지 않는 편지함이에요.",404);
      const a=await db().prepare("SELECT nickname,link FROM accounts WHERE link=?").bind(link).first<{nickname:string;link:string}>();
      if(!a)return error("존재하지 않는 편지함이에요.",404);
      return response({recipient:a});
    }
    const a=await account(request);
    if(!a)return response({account:null});
    const count=await db().prepare("SELECT COUNT(*) AS count FROM notes WHERE account_id=?").bind(a.id).first<{count:number}>();
    const r=await db().prepare("SELECT id,sender,body,created_at FROM notes WHERE account_id=? ORDER BY created_at DESC").bind(a.id).all();
    return response({account:{username:a.username,nickname:a.nickname,link:a.link},count:count?.count??0,letters:r.results});
  }catch{return error("잠시 후 다시 시도해 주세요.",500);}
}
export async function POST(request:Request){
  try {
    const origin=request.headers.get("origin");
    if(origin && origin!==new URL(request.url).origin)return error("허용되지 않는 요청이에요.",403);
    if(!request.headers.get("content-type")?.startsWith("application/json"))return error("잘못된 요청이에요.");
    const raw=await request.text();if(raw.length>12000)return error("내용이 너무 길어요.",413);
    let data:Record<string,unknown>;try{data=JSON.parse(raw);}catch{return error("잘못된 요청이에요.");}
    if(!data||typeof data!=="object")return error("잘못된 요청이에요.");
    const op=data.op;
    if(op==="signup"||op==="login"){
      const username=typeof data.username==="string"?data.username.trim().toLowerCase():"";
      const password=typeof data.password==="string"?data.password:"";
      if(!/^[a-z0-9_]{4,24}$/.test(username)||password.length<8||password.length>128)return error("아이디는 영문·숫자·밑줄 4~24자, 비밀번호는 8~128자로 입력해 주세요.");
      if(!await allowed(request,op,op==="signup"?12:30,15*60*1000))return error("잠시 후 다시 시도해 주세요.",429);
      if(op==="signup"){
        const nickname=typeof data.nickname==="string"?data.nickname.trim():"";
        if(!nickname||nickname.length>20)return error("닉네임은 1~20자로 입력해 주세요.");
        if(await db().prepare("SELECT id FROM accounts WHERE username=?").bind(username).first())return error("이미 사용 중인 아이디예요.",409);
        const a={id:random(16),username,nickname,link:random(16),salt:random(16),password_hash:""};
        a.password_hash=await passwordHash(password,a.salt);
        try {await db().prepare("INSERT INTO accounts (id,username,nickname,link,salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?)").bind(a.id,a.username,a.nickname,a.link,a.salt,a.password_hash,Date.now()).run();}
        catch(e){if(String(e).includes("UNIQUE"))return error("이미 사용 중인 아이디예요.",409);throw e;}
        return startSession(a);
      }
      const a=await db().prepare("SELECT * FROM accounts WHERE username=?").bind(username).first<Account>();
      const candidate=await passwordHash(password,a?.salt??"invalid-salt-for-timing");
      if(!a||!same(candidate,a.password_hash))return error("아이디 또는 비밀번호가 올바르지 않아요.",401);
      return startSession(a);
    }
    if(op==="logout"){
      const t=token(request);if(t)await db().prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(t)).run();
      return response({ok:true},200,sessionCookie("",0));
    }
    if(op==="delete"){
      const a=await account(request); if(!a)return error("로그인이 필요해요.",401);
      if(typeof data.id!=="string"||!/^[a-f0-9]{32}$/.test(data.id))return error("잘못된 요청이에요.");
      await db().prepare("DELETE FROM notes WHERE id=? AND account_id=?").bind(data.id,a.id).run();
      return response({ok:true});
    }
    if(op==="send"){
      const link=data.link;
      const sender=typeof data.sender==="string"?data.sender.trim():"";
      const body=typeof data.body==="string"?data.body.trim():"";
      if(!validLink(link)||sender.length>25||!body||body.length>1000)return error("보내는 이름은 25자 이하, 편지는 1~1000자로 작성해 주세요.");
      if(!await allowed(request,"send:"+link,20,60*60*1000))return error("편지는 잠시 후 다시 보내주세요.",429);
      const a=await db().prepare("SELECT id FROM accounts WHERE link=?").bind(link).first<{id:string}>();
      if(!a)return error("존재하지 않는 편지함이에요.",404);
      await db().prepare("INSERT INTO notes (id,account_id,sender,body,created_at) VALUES (?,?,?,?,?)").bind(random(16),a.id,sender||"익명",body,Date.now()).run();
      return response({ok:true});
    }
    return error("잘못된 요청이에요.");
  }catch{return error("잠시 후 다시 시도해 주세요.",500);}
}
