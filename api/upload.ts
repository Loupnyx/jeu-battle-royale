import { randomUUID } from "node:crypto";
import { del, put } from "@vercel/blob";
import { json, passwordOk, unauthorized } from "./_lib.js";

const MAX = 3_000_000;
const EXT: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif" };

export async function POST(req: Request): Promise<Response> {
  if (!passwordOk(req)) return unauthorized();
  const type = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const ext = EXT[type];
  if (!ext) return json({ error: "Format d'image non accepté (webp, jpeg, png, gif)." }, 415);
  if (Number(req.headers.get("content-length") || 0) > MAX) return json({ error: "Image trop lourde." }, 413);
  const buf = await req.arrayBuffer();
  if (buf.byteLength === 0 || buf.byteLength > MAX) return json({ error: "Image vide ou trop lourde." }, 413);
  const blob = await put("images/" + randomUUID() + "." + ext, buf, {
    access: "public",
    contentType: type,
    addRandomSuffix: false,
    cacheControlMaxAge: 31536000,
  });
  return json({ ok: true, url: blob.url });
}

/** Supprime une image envoyée (protégé par mot de passe). Corps : { "url": "..." } */
export async function DELETE(req: Request): Promise<Response> {
  if (!passwordOk(req)) return unauthorized();
  let url = "";
  try { url = String(((await req.json()) as { url?: unknown }).url ?? ""); } catch { /* ignore */ }
  let u: URL;
  try { u = new URL(url); } catch { return json({ error: "Adresse invalide." }, 400); }
  if (!u.hostname.endsWith(".public.blob.vercel-storage.com") || !u.pathname.startsWith("/images/")) {
    return json({ error: "Adresse non autorisée." }, 400);
  }
  await del(url);
  return json({ ok: true });
}
