import { json } from "../_lib/auth.js";

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ products: null, site: null }, 200);
  try {
    const rows = await env.DB.prepare(
      "SELECT content_key, content_json FROM site_content WHERE content_key IN (?, ?)"
    ).bind("products", "site").all();
    const result = { products: null, site: null };
    for (const row of rows.results || []) {
      try {
        const parsed = JSON.parse(row.content_json);
        if (row.content_key === "products" && Array.isArray(parsed)) result.products = parsed;
        if (row.content_key === "site" && parsed && typeof parsed === "object" && !Array.isArray(parsed)) result.site = parsed;
      } catch (_) {}
    }
    return json(result);
  } catch (_) {
    return json({ products: null, site: null });
  }
}
