export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

const hdr = (pw: string) => ({ "x-edit-password": encodeURIComponent(pw) });

async function check(r: Response): Promise<Response> {
  if (r.ok) return r;
  let msg = "Erreur " + r.status;
  try { const j = await r.json(); if (j && typeof j.error === "string") msg = j.error; } catch { /* pas de JSON */ }
  throw new ApiError(r.status, msg);
}

export async function fetchServer(): Promise<{ data: unknown | null; updatedAt: string | null }> {
  const r = await check(await fetch("/api/data", { cache: "no-store" }));
  return r.json();
}

export async function apiLogin(pw: string): Promise<void> {
  await check(await fetch("/api/login", { method: "POST", headers: hdr(pw) }));
}

export async function putData(pw: string, data: unknown): Promise<{ updatedAt: string }> {
  const r = await check(await fetch("/api/data", {
    method: "PUT",
    headers: { ...hdr(pw), "content-type": "application/json" },
    body: JSON.stringify({ data }),
  }));
  return r.json();
}

export async function uploadBlob(pw: string, blob: Blob): Promise<string> {
  const r = await check(await fetch("/api/upload", { method: "POST", headers: { ...hdr(pw), "content-type": blob.type || "image/webp" }, body: blob }));
  const j = await r.json();
  return j.url as string;
}

export async function uploadDataUrl(pw: string, dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  return uploadBlob(pw, blob);
}

export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(b);
  });
}
