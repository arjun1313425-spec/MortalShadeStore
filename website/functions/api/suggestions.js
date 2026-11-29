import { json } from "../_lib/auth.js";
const COOKIE = "ms_suggest_visitor";
async function hash(value) { const bytes=new TextEncoder().encode(value); const digest=await crypto.subtle.digest("SHA-256",bytes); return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join(""); }
function cookieValue(request) { const raw=request.headers.get("Cookie")||""; const match=raw.match(new RegExp("(?:^|;\\s*)"+COOKIE+"=([^;]+)")); return match?decodeURIComponent(match[1]):""; }
function cookieHeader(value) { return COOKIE+"="+encodeURIComponent(value)+"; Path=/api/suggestions; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax"; }

export async function onRequestGet({request,env}) {
  if(!env.DB) return json({error:"Suggestion board is not configured yet."},503);
  let visitor=cookieValue(request); const isNew=!visitor||!/^[a-f0-9-]{36}$/i.test(visitor); if(isNew) visitor=crypto.randomUUID();
  const visitorHash=await hash(visitor+"|mortalshade-reactions");
  try {
    const [items,totals,mine]=await Promise.all([
      env.DB.prepare("SELECT id,player_name,title,category,details,created_at FROM player_suggestions WHERE status='approved' ORDER BY created_at DESC LIMIT 100").all(),
      env.DB.prepare("SELECT suggestion_id,emoji,COUNT(*) AS total FROM suggestion_reactions GROUP BY suggestion_id,emoji").all(),
      env.DB.prepare("SELECT suggestion_id,emoji FROM suggestion_reactions WHERE visitor_hash=?").bind(visitorHash).all()
    ]);
    const counts={},reacted={};
    for(const row of totals.results||[]){counts[row.suggestion_id]||={};counts[row.suggestion_id][row.emoji]=row.total;}
    for(const row of mine.results||[]){reacted[row.suggestion_id]||=[];reacted[row.suggestion_id].push(row.emoji);}
    const response=json({suggestions:(items.results||[]).map(item=>({...item,reactions:counts[item.id]||{},myReactions:reacted[item.id]||[]}))});
    if(isNew) response.headers.append("Set-Cookie",cookieHeader(visitor));
    response.headers.set("Cache-Control","no-store"); return response;
  } catch(_) { return json({error:"Suggestions are not ready. Apply migration 0004_suggestion_reactions.sql."},503); }
}
export async function onRequestPost({request,env}) {
  if(!env.DB) return json({error:"Suggestion service is not configured yet."},503);
  let body;try{body=await request.json();}catch(_){return json({error:"Invalid request."},400);}
  if(String(body?.website||"").trim()) return json({ok:true});
  const clean=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
  const playerName=clean(body?.playerName,16),title=clean(body?.title,90),category=clean(body?.category,30),details=clean(body?.details,1500);
  if(!/^[A-Za-z0-9_]{3,16}$/.test(playerName)) return json({error:"Enter a valid Minecraft username."},400);
  if(title.length<4||details.length<15||!["Gameplay","New feature","Events","Store","Other"].includes(category)) return json({error:"Please complete all fields with a little more detail."},400);
  const ip=request.headers.get("CF-Connecting-IP")||"unknown",sourceHash=await hash(ip+"|mortalshade-suggestions");
  try {
    const recent=await env.DB.prepare("SELECT COUNT(*) AS total FROM player_suggestions WHERE source_hash=? AND created_at>?").bind(sourceHash,Math.floor(Date.now()/1000)-3600).first();
    if((recent?.total||0)>=3) return json({error:"You have submitted 3 suggestions this hour. Please try again later."},429);
    await env.DB.prepare("INSERT INTO player_suggestions (id,player_name,title,category,details,status,created_at,source_hash) VALUES (?,?,?,?,?,'pending',?,?)").bind(crypto.randomUUID(),playerName,title,category,details,Math.floor(Date.now()/1000),sourceHash).run();
    return json({ok:true},201);
  }catch(_){return json({error:"Could not save your suggestion. Please try again later."},503);}
}
