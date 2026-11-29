import { json, currentUser } from "../../_lib/auth.js";
const ADMIN_DISCORD_ID = "1227425503384698967";
async function authorize(request, env) {
  if (!env.DB) return { response: json({ error: "Admin database is not configured." }, 503) };
  const user = await currentUser(request, env);
  if (!user) return { response: json({ error: "Please sign in with Discord first." }, 401) };
  if (user.discord_id !== ADMIN_DISCORD_ID) return { response: json({ error: "Access denied." }, 403) };
  return { user };
}
export async function onRequestGet({ request, env }) {
  const auth = await authorize(request, env); if (auth.response) return auth.response;
  try {
    const result = await env.DB.prepare("SELECT id, player_name, title, category, details, status, created_at FROM player_suggestions ORDER BY created_at DESC LIMIT 100").all();
    return json({ suggestions: result.results || [] });
  } catch (_) { return json({ error: "Suggestions table is not ready. Apply migration 0003_player_suggestions.sql." }, 503); }
}
export async function onRequestPatch({ request, env }) {
  const auth = await authorize(request, env); if (auth.response) return auth.response;
  const origin = request.headers.get("Origin"); let requestOrigin = "";
  try { requestOrigin = new URL(request.url).origin; } catch (_) {}
  if (!origin || origin !== requestOrigin) return json({ error: "Request origin rejected." }, 403);
  let body; try { body = await request.json(); } catch (_) { return json({ error: "Invalid JSON." }, 400); }
  if (typeof body?.id !== "string" || !["approved", "rejected", "pending"].includes(body?.status)) return json({ error: "Invalid suggestion update." }, 400);
  try {
    const result = await env.DB.prepare("UPDATE player_suggestions SET status = ? WHERE id = ?").bind(body.status, body.id).run();
    if (!result.meta?.changes) return json({ error: "Suggestion not found." }, 404);
    return json({ ok: true });
  } catch (_) { return json({ error: "Could not update suggestion." }, 503); }
}
