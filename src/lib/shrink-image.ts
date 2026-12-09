// Solo en el navegador. Reduce una foto (WEBP, lado mayor `maxSide` px) antes de subirla: las fotos
// del celular pesan 3–10 MB y Vercel rechaza solicitudes de más de 4,5 MB antes de llegar a la app.
// Si el navegador no puede leer la imagen, devuelve el archivo original (el servidor la valida igual).
export async function shrinkImage(file: File, maxSide: number, quality = 0.85): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", quality));
    return blob ? new File([blob], "foto.webp", { type: "image/webp" }) : file;
  } catch {
    return file;
  }
}
