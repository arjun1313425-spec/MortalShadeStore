import { json, currentUser } from "../../_lib/auth.js";

const ADMIN_DISCORD_ID = "1227425503384698967";
const MAX_BODY_BYTES = 512 * 1024;
const IMAGE_PREFIXES = ["./assets/", "https://", "/media/"];

async function requireAdmin(request, env) {
  if (!env.DB) return { response: json({ error: "Admin database is not configured." }, 503) };
  const user = await currentUser(request, env);
  if (!user) return { response: json({ error: "Please sign in with Discord first." }, 401) };
  if (user.discord_id !== ADMIN_DISCORD_ID) return { response: json({ error: "This Discord account is not allowed to access the admin panel." }, 403) };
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
    if (p.art !== undefined && (typeof p.art !== "string" || p.art.length > 500 || !IMAGE_PREFIXES.some(prefix => p.art.startsWith(prefix)))) return false;
    return true;
  });
}

const TEXT_KEYS = new Set([
  "homeHeroTitle", "homeHeroAccent", "homeHeroCopy", "homeHeroButton", "homeHeroButtonLink",
  "serverIp", "bedrockPort", "heroNote", "gameHeading", "gameAccent", "gameIntro",
  "recentTitle", "recentAccent", "recentIntro", "faqTitle", "faqAccent", "faqIntro",
  "storeTitle", "storeAccent", "discordInvite", "footerNote",
  "eventTitle", "eventDescription", "eventDate", "eventLabel",
  "gameSurvivalTitle", "gameSurvivalCopy", "gameSurvivalTag",
  "gameLifestealTitle", "gameLifestealCopy", "gameLifestealTag",
  "gameBedwarsTitle", "gameBedwarsCopy", "gameBedwarsTag",
  "gamePvpTitle", "gamePvpCopy", "gamePvpTag",
  "gameMinigamesTitle", "gameMinigamesCopy", "gameMinigamesTag",
  "faq1Question", "faq1Answer", "faq2Question", "faq2Answer", "faq3Question", "faq3Answer", "faq4Question", "faq4Answer"
]);
const IMAGE_KEYS = new Set(["brandLogo", "heroLogo", "gameSurvivalImage", "gameLifestealImage", "gameBedwarsImage", "gamePvpImage", "gameMinigamesImage"]);

function validSite(site) {
  if (!site || typeof site !== "object" || Array.isArray(site)) return false;
  if (site.eventDate && (typeof site.eventDate !== "string" || !Number.isFinite(Date.parse(site.eventDate)))) return false;
  for (const [key, value] of Object.entries(site)) {
    if (TEXT_KEYS.has(key)) {
      if (typeof value !== "string" || value.length > 2000) return false;
      if (["homeHeroButtonLink", "discordInvite"].includes(key) && value && !/^(https:\/\/|\.\/|#)/.test(value)) return false;
    } else if (IMAGE_KEYS.has(key)) {
      if (typeof value !== "string" || value.length > 800 || (value && !IMAGE_PREFIXES.some(prefix => value.startsWith(prefix)))) return false;
    } else if (key === "customSections") {
      if (!Array.isArray(value) || value.length > 12) return false;
      if (!value.every(section => section && typeof section === "object" &&
        typeof section.title === "string" && section.title.length <= 120 &&
        typeof section.body === "string" && section.body.length <= 2000 &&
        typeof (section.image || "") === "string" && (section.image || "").length <= 800 &&
        (!(section.image || "") || IMAGE_PREFIXES.some(prefix => section.image.startsWith(prefix))) &&
        typeof (section.buttonLabel || "") === "string" && (section.buttonLabel || "").length <= 60 &&
        typeof (section.buttonUrl || "") === "string" && (section.buttonUrl || "").length <= 500 &&
        (!(section.buttonUrl || "") || /^(https:\/\/|\.\/|#|mailto:)/.test(section.buttonUrl)) &&
        typeof section.enabled === "boolean")) return false;
    } else {
      return false;
    }
  }
  return true;
}

async function readContent(env, key) {
  const row = await env.DB.prepare("SELECT content_json, updated_at FROM site_content WHERE content_key = ?").bind(key).first();
  return row ? { value: JSON.parse(row.content_json), updatedAt: row.updated_at || null } : { value: null, updatedAt: null };
}

async function writeContent(env, key, value, userId, now) {
  await env.DB.prepare(
    "INSERT INTO site_content (content_key, content_json, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(content_key) DO UPDATE SET content_json = excluded.content_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by"
  ).bind(key, JSON.stringify(value), now, userId).run();
}

export async function onRequestGet({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  try {
    const [products, site] = await Promise.all([readContent(env, "products"), readContent(env, "site")]);
    return json({ ok: true, products: products.value, site: site.value, updatedAt: Math.max(products.updatedAt || 0, site.updatedAt || 0) || null });
  } catch (_) {
    return json({ error: "Could not read admin content. Check that migration 0002_admin_content.sql was applied to the D1 database connected as DB." }, 503);
  }
}

export async function onRequestPut({ request, env }) {
  const auth = await requireAdmin(request, env);
  if (auth.response) return auth.response;
  const origin = request.headers.get("Origin");
  let requestOrigin = "";
  try { requestOrigin = new URL(request.url).origin; } catch (_) {}
  if (!origin || origin !== requestOrigin) return json({ error: "Request origin rejected." }, 403);
  const declaredLength = Number(request.headers.get("Content-Length") || 0);
  if (declaredLength > MAX_BODY_BYTES) return json({ error: "The submitted content is too large." }, 413);
  let body;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return json({ error: "The submitted content is too large." }, 413);
    body = JSON.parse(raw);
  } catch (_) { return json({ error: "Invalid JSON request." }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid content payload." }, 400);
  if (Object.prototype.hasOwnProperty.call(body, "products") && !validProducts(body.products)) return json({ error: "Product data is invalid. Check IDs, names, server, prices, coins and descriptions." }, 400);
  if (Object.prototype.hasOwnProperty.call(body, "site") && !validSite(body.site)) return json({ error: "Website content is invalid. Check text, image paths and custom sections." }, 400);
  if (!Object.prototype.hasOwnProperty.call(body, "products") && !Object.prototype.hasOwnProperty.call(body, "site")) return json({ error: "Nothing to save." }, 400);
  try {
    const now = Math.floor(Date.now() / 1000);
    if (Object.prototype.hasOwnProperty.call(body, "products")) await writeContent(env, "products", body.products, auth.user.discord_id, now);
    if (Object.prototype.hasOwnProperty.call(body, "site")) await writeContent(env, "site", body.site, auth.user.discord_id, now);
    return json({ ok: true, updatedAt: now });
  } catch (_) {
    return json({ error: "Could not save. Check the D1 binding and migration 0002_admin_content.sql." }, 503);
  }
}
