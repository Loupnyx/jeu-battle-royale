import { createHash, timingSafeEqual } from "node:crypto";

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

/** Compare le mot de passe envoyé (en-tête x-edit-password) à EDIT_PASSWORD, en temps constant. */
export function passwordOk(req: Request): boolean {
  const expected = process.env.EDIT_PASSWORD;
  if (!expected) return false;
  let given = req.headers.get("x-edit-password") ?? "";
  try { given = decodeURIComponent(given); } catch { /* garde la valeur brute */ }
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function unauthorized(): Promise<Response> {
  await new Promise((r) => setTimeout(r, 500)); // ralentit les essais en rafale
  return json({ error: "Mot de passe incorrect." }, 401);
}
