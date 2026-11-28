import { json, currentUser } from "../../_lib/auth.js";

const ADMIN_DISCORD_ID = "1227425503384698967";
const MAX_BODY_BYTES = 256 * 1024;

async function requireAdmin(request, env) {
  if (!env.DB) return { response: json({ error: "Admin database is not configured." }, 503) };
  const user = await currentUser(request, env);
  if (!user) return { response: json({ error: "Please sign in with Discord first." }, 401) };
  if (user.discord_id !== ADMIN_DISCORD_ID) {
    return { response: json({ error: "This Discord account is not allowed to access the admin panel." }, 403) };
  }
  return { user };
}

function validProducts(products) {
  if (!Array.isArray(products) || products.length > 250) return false;
  const ids = new Set();
  return products.every((p) => {
    if (!p || typeof p !== "object" || Array.isArray(p)) return false;
    if (typeof p.id !== "string" || !/^[a-z0-9][a-z0-9-]{1,79}$/.test(p.id) || ids.has(p.id)) return false;
    ids.add(p.id);
    if (typeof p.name !== "string" || !p.name.trim() || p.name.length > 100) return false;
    if (typeof p.server !== "string" || !["lifesteal", "survival", "network", "bedwars", "pvp"].includes(p.server)) return false;
    if (typeof p.category !== "string" || p.category.length > 40) return false;
    if (!Number.isFinite(Number(p.price)) || Number(p.price) < 0 || Number(p.price) > 10000000) return false;
    if (!Number.isFinite(Number(p.coins)) || Number(p.coins) < 0 || Number(p.coins) > 100000000) return false;
    if (typeof p.description !== "string" || p.description.length > 1200) return false;
    if (p.art !== undefined && (typeof p.art !== "string" || p.art.length > 300 || (!p.art.startsWith("./assets/") && !p.art.startsWith("https://")))) return false;
    return true;
  });
}

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  try {
    const row = await env.DB.prepare(
      "SELECT content_json, updated_at FROM site_content WHERE content_key = ?"
    ).bind("products").first();
    return json({ ok: true, products: row ? JSON.parse(row.content_json) : null, updatedAt: row?.updated_at || null });
  } catch (_) {
    return json({ error: "Could not read admin content. Apply migration 0002_admin_content.sql first." }, 503);
  }
}

export async function onRequestPut({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  const origin = request.headers.get("Origin");
  let requestOrigin = "";\n  try { requestOrigin = new URL(request.url).origin; } catch (_) {}\n  if (!origin || origin !== requestOrigin) return json({ error: "Request origin rejected." }, 403);
  const declaredLength = Number(request.headers.get("Content-Length") || 0);
  if (declaredLength > MAX_BODY_BYTES) return json({ error: "The submitted content is too large." }, 413);
  let body;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return json({ error: "The submitted content is too large." }, 413);
    body = JSON.parse(raw);
  } catch (_) {
    return json({ error: "Invalid JSON request." }, 400);
  }
  if (!validProducts(body?.products)) return json({ error: "Product data is invalid. Check IDs, names, server, prices, coins and descriptions." }, 400);
  try {
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      "INSERT INTO site_content (content_key, content_json, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(content_key) DO UPDATE SET content_json = excluded.content_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by"
    ).bind("products", JSON.stringify(body.products), now, auth.user.discord_id).run();
    return json({ ok: true, updatedAt: now });
  } catch (_) {
    return json({ error: "Could not save. Make sure migration 0002_admin_content.sql has been applied to the connected D1 database." }, 503);
  }
}
