import { json, passwordOk, unauthorized } from "./_lib.js";

export async function POST(req: Request): Promise<Response> {
  if (!passwordOk(req)) return unauthorized();
  return json({ ok: true });
}
