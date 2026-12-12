/** Redimensionne une image à 600 px maximum et la compresse en data URL. */
export async function fileToDataUrl(file: File, max = 600): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Impossible de lire cette image."));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Navigateur non compatible.");
    ctx.drawImage(img, 0, 0, w, h);
    let out = canvas.toDataURL("image/webp", 0.8);
    if (!out.startsWith("data:image/webp")) {
      const c2 = document.createElement("canvas");
      c2.width = w;
      c2.height = h;
      const x2 = c2.getContext("2d")!;
      x2.fillStyle = "#ffffff";
      x2.fillRect(0, 0, w, h);
      x2.drawImage(img, 0, 0, w, h);
      out = c2.toDataURL("image/jpeg", 0.8);
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}
