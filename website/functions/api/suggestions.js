import { json } from "../_lib/auth.js";
const clean = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
async function hash(value) { const bytes = new TextEncoder().encode(value); const digest = await crypto.subtle.digest("SHA-256", bytes); return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join(""); }
export async function onRequestPost({request,env}) {
  if (!env.DB) return json({error:"Suggestion service is not configured yet."},503);
  let body; try { body=await request.json(); } catch (_) { return json({error:"Invalid request."},400); }
  if (clean(body?.website,100)) return json({ok:true});
  const playerName=clean(body?.playerName,16), title=clean(body?.title,90), category=clean(body?.category,30), details=clean(body?.details,1500);
  if (!/^[A-Za-z0-9_]{3,16}$/.test(playerName)) return json({error:"Enter a valid Minecraft username."},400);
  if (title.length<4 || details.length<15 || !["Gameplay","New feature","Events","Store","Other"].includes(category)) return json({error:"Please complete all fields with a little more detail."},400);
  const ip=request.headers.get("CF-Connecting-IP")||"unknown"; const sourceHash=await hash(ip+"|mortalshade-suggestions");
  try {
    const recent=await env.DB.prepare("SELECT COUNT(*) AS total FROM player_suggestions WHERE source_hash=? AND created_at>?").bind(sourceHash,Math.floor(Date.now()/1000)-3600).first();
    if ((recent?.total||0)>=3) return json({error:"You have submitted 3 suggestions this hour. Please try again later."},429);
    await env.DB.prepare("INSERT INTO player_suggestions (id,player_name,title,category,details,status,created_at,source_hash) VALUES (?,?,?,?,?,'pending',?,?)").bind(crypto.randomUUID(),playerName,title,category,details,Math.floor(Date.now()/1000),sourceHash).run();
    return json({ok:true},201);
  } catch (_) { return json({error:"Could not save your suggestion. Please try again later."},503); }
}
