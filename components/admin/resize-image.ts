// Shrinks a blog image in the browser before upload, so pages stay fast:
// at most 1600px on the longest side, saved as a compressed WebP (or JPEG in
// browsers that can't make WebP). Smaller images are only re-compressed.

const MAX_SIDE = 1600;

export async function resizeImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't prepare the image. Try Chrome or Edge.");
  ctx.fillStyle = "#ffffff"; // white behind transparent PNGs
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let blob = await toBlob("image/webp", 0.82);
  let type = "image/webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await toBlob("image/jpeg", 0.85);
    type = "image/jpeg";
  }
  if (!blob) throw new Error("Couldn't prepare the image.");
  const base = file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${base}.${type === "image/webp" ? "webp" : "jpg"}`, { type });
}
