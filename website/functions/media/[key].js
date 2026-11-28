export async function onRequestGet({ params, env }) {
  if (!env.MEDIA) return new Response("Image storage is not configured.", { status: 503 });
  const key = params.key;
  if (typeof key !== "string" || !/^[0-9a-f-]{36}\.(png|jpg|gif|webp|avif)$/.test(key)) {
    return new Response("Not found", { status: 404 });
  }
  const object = await env.MEDIA.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-security-policy", "default-src 'none'; sandbox");
  return new Response(object.body, { headers });
}
