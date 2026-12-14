import { BlobNotFoundError, del, head, put } from "@vercel/blob";
import { json, passwordOk, unauthorized } from "./_lib.js";

const PATH = "game/data.json";
const MAX_BYTES = 1_000_000;

export async function GET(): Promise<Response> {
  try {
    const h = await head(PATH);
    const r = await fetch(h.url + "?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return json({ error: "Lecture impossible." }, 502);
    const doc = (await r.json()) as { data: unknown; updatedAt: string };
    return json({ data: doc.data ?? null, updatedAt: doc.updatedAt ?? null });
  } catch (e) {
    if (e instanceof BlobNotFoundError) return json({ data: null, updatedAt: null });
    return json({ error: "Erreur serveur." }, 500);
  }
}

function validate(d: unknown): string | null {
  if (!d || typeof d !== "object") return "Données invalides.";
  const o = d as Record<string, unknown>;
  for (const k of ["offCards", "defCards", "heroes", "tiles"]) {
    if (!Array.isArray(o[k])) return "Champ manquant : " + k;
  }
  if ((o.tiles as unknown[]).length !== 24) return "Il faut exactement 24 tuiles.";
  if ((o.offCards as unknown[]).length > 1000 || (o.defCards as unknown[]).length > 1000 || (o.heroes as unknown[]).length > 500) return "Trop d'éléments.";
  if (typeof o.title !== "string" || typeof o.rules !== "string") return "Titre ou règles invalides.";
  // Paquets : nouveaux champs copiesAttack / copiesDefense (entier ≥ 0), ou ancien champ copies (rétro-compatibilité).
  for (const list of [o.offCards, o.defCards] as unknown[][]) {
    for (const c of list) {
      if (!c || typeof c !== "object") return "Carte invalide.";
      const k = c as Record<string, unknown>;
      for (const f of ["copiesAttack", "copiesDefense"]) {
        const v = k[f];
        if (v !== undefined && (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 999)) return "Nombre d'exemplaires invalide (" + f + ").";
      }
    }
  }
  if (o.deckTargets !== undefined && (typeof o.deckTargets !== "object" || o.deckTargets === null)) return "Objectifs de paquets invalides.";
  return null;
}

export async function PUT(req: Request): Promise<Response> {
  if (!passwordOk(req)) return unauthorized();
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > MAX_BYTES) return json({ error: "Données trop volumineuses." }, 413);
  const text = await req.text();
  if (text.length > MAX_BYTES) return json({ error: "Données trop volumineuses." }, 413);
  let body: { data?: unknown };
  try { body = JSON.parse(text); } catch { return json({ error: "JSON invalide." }, 400); }
  const err = validate(body.data);
  if (err) return json({ error: err }, 400);
  if (/"data:[a-z]+\/[a-z0-9.+-]+;base64,/i.test(JSON.stringify(body.data))) {
    return json({ error: "Les images doivent d'abord être envoyées (/api/upload)." }, 400);
  }
  const updatedAt = new Date().toISOString();
  await put(PATH, JSON.stringify({ data: body.data, updatedAt }), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
  });
  return json({ ok: true, updatedAt });
}

/** Efface les données du serveur (protégé par mot de passe). Non utilisé par l'interface. */
export async function DELETE(req: Request): Promise<Response> {
  if (!passwordOk(req)) return unauthorized();
  try {
    const h = await head(PATH);
    await del(h.url);
  } catch (e) {
    if (!(e instanceof BlobNotFoundError)) return json({ error: "Erreur serveur." }, 500);
  }
  return json({ ok: true });
}
