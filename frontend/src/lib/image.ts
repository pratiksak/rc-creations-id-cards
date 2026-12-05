// Client-side image compression: uploaded photos become small base64 data URLs
// that store directly on the Mongo document (no file server needed for the demo).
// Use "image/png" for logos and signatures so transparency survives.

export async function fileToDataUrl(
  file: File,
  maxSide: number,
  mime: "image/jpeg" | "image/png" = "image/jpeg",
  quality = 0.85,
): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas unavailable");
    if (mime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas.toDataURL(mime, quality);
  } finally {
    bitmap.close();
  }
}
