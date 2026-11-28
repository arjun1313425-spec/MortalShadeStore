import { json, currentUser } from "../../_lib/auth.js";

const ADMIN_DISCORD_ID = "1227425503384698967";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const TYPES = {
  "image/png": { ext: "png", signature: bytes => bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a },
  "image/jpeg": { ext: "jpg", signature: bytes => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  "image/gif": { ext: "gif", signature: bytes => bytes.length >= 6 && String.fromCharCode(...bytes.slice(0, 6)).match(/^GIF8[79]a$/) !== null },
  "image/webp": { ext: "webp", signature: bytes => bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP" },
  "image/avif": { ext: "avif", signature: bytes => bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 12)).includes("ftypavif") }
};

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "Admin database is not configured." }, 503);
  const user = await currentUser(request, env);
  if (!user) return json({ error: "Please sign in with Discord first." }, 401);
  if (user.discord_id !== ADMIN_DISCORD_ID) return json({ error: "This Discord account is not allowed to upload images." }, 403);
  if (!env.MEDIA) return json({ error: "Image storage is not connected yet. Add the Cloudflare R2 bucket binding named MEDIA." }, 503);

  const origin = request.headers.get("Origin");
  let requestOrigin = "";
  try { requestOrigin = new URL(request.url).origin; } catch (_) {}
  if (!origin || origin !== requestOrigin) return json({ error: "Request origin rejected." }, 403);

  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > MAX_IMAGE_BYTES + 64 * 1024) return json({ error: "Image is too large. Maximum size is 8 MB." }, 413);

  let form;
  try { form = await request.formData(); } catch (_) { return json({ error: "Choose an image file to upload." }, 400); }
  const file = form.get("file");
  if (!file || typeof file.arrayBuffer !== "function") return json({ error: "Choose an image file first." }, 400);
  if (file.size < 1 || file.size > MAX_IMAGE_BYTES) return json({ error: "Image must be smaller than 8 MB." }, 413);

  const type = TYPES[file.type];
  if (!type) return json({ error: "Unsupported image type. Use PNG, JPG, GIF, WebP or AVIF." }, 415);

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!type.signature(bytes)) return json({ error: "The file content does not match its image type." }, 415);

  const key = crypto.randomUUID() + "." + type.ext;
  try {
    await env.MEDIA.put(key, bytes, {
      httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" },
      customMetadata: { uploadedBy: user.discord_id }
    });
    return json({ ok: true, path: "/media/" + key, size: file.size, type: file.type });
  } catch (_) {
    return json({ error: "Upload failed while saving to Cloudflare R2." }, 503);
  }
}
