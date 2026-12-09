"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { todayLima } from "@/lib/athletes";
import { isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { parseNewsForm } from "@/lib/news-form";
import { voucherType } from "@/lib/registrations";
import { deletePrivateFile, savePrivateFile } from "@/lib/storage";
import { MAX_UPLOAD_BYTES, tooBigMessage } from "@/lib/upload-limits";

// Noticias de la página de inicio. TODA acción empieza con requirePermission("news.manage"): solo
// roles de toda la organización (administrador general u organizador). actions.test.ts lo verifica.

export type NewsResult = { ok: true; message?: string } | { ok: false; error: string } | null;

const IMAGE_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function assertId(id: string) {
  if (!isUuid(id)) throw new Error("Identificador inválido");
}

function refresh(id?: string) {
  revalidatePath("/admin/noticias");
  if (id) revalidatePath(`/admin/noticias/${id}`);
  revalidatePath("/", "layout");
}

/** Valida la foto por su contenido (JPG, PNG o WEBP) y la guarda como archivo privado. */
async function saveImage(fd: FormData, id: string): Promise<{ key: string; type: string } | { error: string } | null> {
  const file = fd.get("image");
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) return { error: tooBigMessage(file.size) };
  const data = Buffer.from(await file.arrayBuffer());
  const type = voucherType(data);
  if (!type || !IMAGE_EXT[type]) return { error: "La foto debe ser JPG, PNG o WEBP" };
  return { key: await savePrivateFile(`noticias/${id}.${IMAGE_EXT[type]}`, data, type), type };
}

export async function createNews(_prev: NewsResult, fd: FormData): Promise<NewsResult> {
  await requirePermission("news.manage");
  const parsed = parseNewsForm(fd, todayLima());
  if (!parsed.ok) return parsed;
  const id = crypto.randomUUID();
  const image = await saveImage(fd, id);
  if (image && "error" in image) return { ok: false, error: image.error };
  await sql`
    insert into news (id, title, summary, body, published_on, image_key, image_type, image_updated_at)
    values (${id}, ${parsed.title}, ${parsed.summary}, ${parsed.body}, ${parsed.publishedOn},
      ${image?.key ?? null}, ${image?.type ?? null}, ${image ? new Date() : null})`;
  refresh(id);
  redirect(`/admin/noticias/${id}`);
}

export async function updateNews(id: string, _prev: NewsResult, fd: FormData): Promise<NewsResult> {
  await requirePermission("news.manage");
  assertId(id);
  const parsed = parseNewsForm(fd, todayLima());
  if (!parsed.ok) return parsed;
  const [old] = await sql<{ image_key: string | null }[]>`select image_key from news where id = ${id}`;
  if (!old) return { ok: false, error: "Noticia no encontrada" };
  const image = await saveImage(fd, id);
  if (image && "error" in image) return { ok: false, error: image.error };
  await sql`
    update news set title = ${parsed.title}, summary = ${parsed.summary}, body = ${parsed.body},
      published_on = ${parsed.publishedOn}, updated_at = now(),
      image_key = ${image ? image.key : old.image_key},
      image_type = case when ${Boolean(image)} then ${image?.type ?? null} else image_type end,
      image_updated_at = case when ${Boolean(image)} then now() else image_updated_at end
    where id = ${id}`;
  if (image && old.image_key && old.image_key !== image.key) await deletePrivateFile(old.image_key);
  refresh(id);
  return { ok: true, message: "Noticia guardada" };
}

export async function setNewsPublished(id: string, published: boolean) {
  await requirePermission("news.manage");
  assertId(id);
  await sql`update news set published = ${published === true}, updated_at = now() where id = ${id}`;
  refresh(id);
}

export async function removeNewsImage(id: string) {
  await requirePermission("news.manage");
  assertId(id);
  const [old] = await sql<{ image_key: string | null }[]>`
    update news x set image_key = null, image_type = null, image_updated_at = now(), updated_at = now()
    from (select id, image_key from news where id = ${id}) old
    where x.id = old.id returning old.image_key`;
  if (old?.image_key) await deletePrivateFile(old.image_key);
  refresh(id);
}

export async function deleteNews(id: string) {
  await requirePermission("news.manage");
  assertId(id);
  const [old] = await sql<{ image_key: string | null }[]>`delete from news where id = ${id} returning image_key`;
  if (old?.image_key) await deletePrivateFile(old.image_key);
  refresh();
  redirect("/admin/noticias");
}
