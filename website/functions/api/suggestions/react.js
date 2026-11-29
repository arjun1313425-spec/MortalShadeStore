import { json } from "../../_lib/auth.js";
const ALLOWED_EMOJI=["👍","❤️","🔥"],COOKIE="ms_suggest_visitor";
async function hash(value){const bytes=new TextEncoder().encode(value);const digest=await crypto.subtle.digest("SHA-256",bytes);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");}
function cookieValue(request){const raw=request.headers.get("Cookie")||"";const match=raw.match(new RegExp("(?:^|;\\s*)"+COOKIE+"=([^;]+)"));return match?decodeURIComponent(match[1]):"";}
export async function onRequestPost({request,env}){
 if(!env.DB)return json({error:"Suggestion board is not configured yet."},503);
 const origin=request.headers.get("Origin");if(!origin||origin!==new URL(request.url).origin)return json({error:"Request origin rejected."},403);
 const visitor=cookieValue(request);if(!/^[a-f0-9-]{36}$/i.test(visitor))return json({error:"Reload the suggestions page and try again."},400);
 let body;try{body=await request.json();}catch(_){return json({error:"Invalid request."},400);}
 const id=typeof body?.id==="string"?body.id.slice(0,64):"",emoji=body?.emoji;
 if(!id||!ALLOWED_EMOJI.includes(emoji))return json({error:"Choose one of the available reactions."},400);
 const visitorHash=await hash(visitor+"|mortalshade-reactions");
 try{
  const exists=await env.DB.prepare("SELECT id FROM player_suggestions WHERE id=? AND status='approved'").bind(id).first();
  if(!exists)return json({error:"Suggestion not found."},404);
  const current=await env.DB.prepare("SELECT id FROM suggestion_reactions WHERE suggestion_id=? AND visitor_hash=? AND emoji=?").bind(id,visitorHash,emoji).first();
  if(current)await env.DB.prepare("DELETE FROM suggestion_reactions WHERE suggestion_id=? AND visitor_hash=? AND emoji=?").bind(id,visitorHash,emoji).run();
  else await env.DB.prepare("INSERT OR IGNORE INTO suggestion_reactions (id,suggestion_id,visitor_hash,emoji,created_at) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(),id,visitorHash,emoji,Math.floor(Date.now()/1000)).run();
  const [rows,mine]=await Promise.all([
   env.DB.prepare("SELECT emoji,COUNT(*) AS total FROM suggestion_reactions WHERE suggestion_id=? GROUP BY emoji").bind(id).all(),
   env.DB.prepare("SELECT emoji FROM suggestion_reactions WHERE suggestion_id=? AND visitor_hash=?").bind(id,visitorHash).all()
  ]);
  const reactions={};for(const row of rows.results||[])reactions[row.emoji]=row.total;
  return json({ok:true,reactions,myReactions:(mine.results||[]).map(row=>row.emoji)});
 }catch(_){return json({error:"Could not save your reaction. Apply migration 0004 if needed."},503);}
}