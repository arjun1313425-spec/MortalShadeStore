import { json } from "../_lib/auth.js";

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ products: null }, 200);
  try {
    const row = await env.DB.prepare(
      "SELECT content_json FROM site_content WHERE content_key = ?"
    ).bind("products").first();
    if (!row) return json({ products: null });
    const parsed = JSON.parse(row.content_json);
    return json({ products: Array.isArray(parsed) ? parsed : null });
  } catch (_) {
    return json({ products: null });
  }
}
