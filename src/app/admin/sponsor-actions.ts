"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { voucherType } from "@/lib/registrations";
import { parseSponsorForm, parseWhatsappNumber } from "@/lib/sponsors-form";
import { deletePrivateFile, savePrivateFile } from "@/lib/storage";
import { MAX_UPLOAD_BYTES, tooBigMessage } from "@/lib/upload-limits";

// Auspiciadores de la página de inicio. TODA acción empieza con requirePermission("sponsors.manage"):
// solo roles de toda la organización (administrador general u organizador). actions.test.ts lo verifica.

export type SponsorResult = { ok: true; message: string } | { ok: false; error: string } | null;

const IMAGE_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function refresh() {
  revalidatePath("/admin/auspiciadores");
  revalidatePath("/", "layout");
}

function assertId(id: string) {
  if (!isUuid(id)) throw new Error("Identificador inválido");
}

/** Valida el logo por su contenido (JPG, PNG o WEBP) y lo guarda como archivo privado. */
async function saveLogo(fd: FormData, id: string): Promise<{ key: string; type: string } | { error: string } | null> {
  const file = fd.get("logo");
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_UPLOAD_BYTES) return { error: tooBigMessage(file.size) };
  const data = Buffer.from(await file.arrayBuffer());
  const type = voucherType(data);
  if (!type || !IMAGE_EXT[type]) return { error: "El logo debe ser JPG, PNG o WEBP" };
  const key = await savePrivateFile(`auspiciadores/${id}-${Date.now().toString(36)}.${IMAGE_EXT[type]}`, data, type);
  return { key, type };
}

export async function createSponsor(_prev: SponsorResult, fd: FormData): Promise<SponsorResult> {
  await requirePermission("sponsors.manage");
  const parsed = parseSponsorForm(fd);
  if (!parsed.ok) return parsed;
  const id = crypto.randomUUID();
  const logo = await saveLogo(fd, id);
  if (logo && "error" in logo) return { ok: false, error: logo.error };
  await sql`
    insert into sponsors (id, name, url, sort_order, logo_key, logo_type, logo_updated_at)
    values (${id}, ${parsed.name}, ${parsed.url}, (select coalesce(max(sort_order), 0) + 1 from sponsors),
      ${logo?.key ?? null}, ${logo?.type ?? null}, ${logo ? new Date() : null})`;
  refresh();
  return { ok: true, message: `${parsed.name} agregado` };
}

export async function updateSponsor(id: string, _prev: SponsorResult, fd: FormData): Promise<SponsorResult> {
  await requirePermission("sponsors.manage");
  assertId(id);
  const parsed = parseSponsorForm(fd);
  if (!parsed.ok) return parsed;
  const [old] = await sql<{ logo_key: string | null }[]>`select logo_key from sponsors where id = ${id}`;
  if (!old) return { ok: false, error: "Auspiciador no encontrado" };
  const logo = await saveLogo(fd, id);
  if (logo && "error" in logo) return { ok: false, error: logo.error };
  if (logo) {
    await sql`update sponsors set name = ${parsed.name}, url = ${parsed.url}, logo_key = ${logo.key},
      logo_type = ${logo.type}, logo_updated_at = now() where id = ${id}`;
    if (old.logo_key) await deletePrivateFile(old.logo_key);
  } else {
    await sql`update sponsors set name = ${parsed.name}, url = ${parsed.url} where id = ${id}`;
  }
  refresh();
  return { ok: true, message: "Guardado" };
}

export async function setSponsorActive(id: string, active: boolean) {
  await requirePermission("sponsors.manage");
  assertId(id);
  await sql`update sponsors set active = ${active} where id = ${id}`;
  refresh();
}

/** Sube (-1) o baja (+1) un lugar en el orden. */
export async function moveSponsor(id: string, dir: number) {
  await requirePermission("sponsors.manage");
  assertId(id);
  const list = await sql<{ id: string }[]>`select id from sponsors order by sort_order, created_at`;
  const i = list.findIndex((s) => s.id === id);
  const j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await sql.begin(async (tx) => {
    for (const [k, s] of list.entries()) await tx`update sponsors set sort_order = ${k} where id = ${s.id}`;
  });
  refresh();
}

export async function deleteSponsor(id: string) {
  await requirePermission("sponsors.manage");
  assertId(id);
  const [gone] = await sql<{ logo_key: string | null }[]>`delete from sponsors where id = ${id} returning logo_key`;
  if (gone?.logo_key) await deletePrivateFile(gone.logo_key);
  refresh();
}

export async function setSponsorWhatsapp(_prev: SponsorResult, fd: FormData): Promise<SponsorResult> {
  await requirePermission("sponsors.manage");
  const parsed = parseWhatsappNumber(String(fd.get("whatsapp") ?? ""));
  if (!parsed.ok) return parsed;
  if (parsed.number) {
    await sql`insert into site_settings (key, value) values ('sponsor_whatsapp', ${parsed.number})
      on conflict (key) do update set value = excluded.value, updated_at = now()`;
  } else {
    await sql`delete from site_settings where key = 'sponsor_whatsapp'`;
  }
  refresh();
  return { ok: true, message: parsed.number ? "WhatsApp guardado" : "Botón de WhatsApp quitado" };
}
