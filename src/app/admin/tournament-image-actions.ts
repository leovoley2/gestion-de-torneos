"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { voucherType } from "@/lib/registrations";
import { deletePrivateFile, savePrivateFile } from "@/lib/storage";
import { MAX_UPLOAD_BYTES, tooBigMessage } from "@/lib/upload-limits";

// Imagen del torneo (logo o foto) para el círculo de «Próximas etapas». TODA acción empieza con
// requirePermission("tournament.edit") del torneo: los mismos que editan sus datos. actions.test.ts
// lo verifica.

export type ImageResult = { ok: true; message: string } | { ok: false; error: string } | null;

const IMAGE_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function refresh(id: string) {
  revalidatePath(`/admin/torneos/${id}`);
  revalidatePath("/", "layout");
}

export async function setTournamentImage(id: string, _prev: ImageResult, fd: FormData): Promise<ImageResult> {
  await requirePermission("tournament.edit", { tournamentId: id });
  if (!isUuid(id)) return { ok: false, error: "Torneo no encontrado" };
  const file = fd.get("image");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Elige una imagen" };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: tooBigMessage(file.size) };
  const data = Buffer.from(await file.arrayBuffer());
  const type = voucherType(data);
  if (!type || !IMAGE_EXT[type]) return { ok: false, error: "La imagen debe ser JPG, PNG o WEBP" };

  const [old] = await sql<{ image_key: string | null }[]>`select image_key from tournaments where id = ${id}`;
  if (!old) return { ok: false, error: "Torneo no encontrado" };
  // Nombre nuevo en cada cambio: la imagen anterior se borra después de actualizar la fila.
  const key = await savePrivateFile(`torneos/${id}-${Date.now().toString(36)}.${IMAGE_EXT[type]}`, data, type);
  await sql`update tournaments set image_key = ${key}, image_type = ${type}, image_updated_at = now() where id = ${id}`;
  if (old.image_key && old.image_key !== key) await deletePrivateFile(old.image_key);
  refresh(id);
  return { ok: true, message: "Imagen guardada" };
}

export async function removeTournamentImage(id: string) {
  await requirePermission("tournament.edit", { tournamentId: id });
  if (!isUuid(id)) throw new Error("Identificador inválido");
  const [old] = await sql<{ image_key: string | null }[]>`
    update tournaments t set image_key = null, image_type = null, image_updated_at = now()
    from (select image_key from tournaments where id = ${id}) o
    where t.id = ${id} returning o.image_key`;
  if (old?.image_key) await deletePrivateFile(old.image_key);
  refresh(id);
}
