"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { buildFromSetup, parseSetup } from "@/lib/format-preset-setup";
import { generateFormat } from "@/lib/engine";

// Formatos propios de la federación. Guardarlos o borrarlos exige un rol global que cree torneos
// (administrador general u organizador de todos los torneos); los usa cualquiera que edite formatos.

type Result = { ok: true; message?: string; id?: string } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });

export async function saveFormatPreset(name: string, description: string, setupJson: string): Promise<Result> {
  const admin = await requirePermission("tournament.create");
  const cleanName = String(name ?? "").trim().replace(/\s+/g, " ");
  if (cleanName.length < 3 || cleanName.length > 80) return fail("Ponle un nombre de 3 a 80 caracteres");
  const cleanDescription = String(description ?? "").trim().slice(0, 300) || null;
  let raw: unknown;
  try {
    raw = JSON.parse(String(setupJson ?? ""));
  } catch {
    return fail("Formato inválido");
  }
  const setup = parseSetup(raw);
  if (!setup) return fail("Formato inválido");
  try {
    // Debe poder generarse (con las duplas para las que se pensó, o 16 si es una receta).
    generateFormat(buildFromSetup(setup, setup.kind === "definition" ? setup.teams : 16));
  } catch (e) {
    return fail(`No se puede guardar: ${(e as Error).message}`);
  }
  const [dup] = await sql<{ id: string }[]>`select id from format_presets where lower(name) = lower(${cleanName})`;
  if (dup) return fail("Ya hay un formato con ese nombre");
  const [row] = await sql<{ id: string }[]>`
    insert into format_presets (name, description, setup, created_by)
    values (${cleanName}, ${cleanDescription}, ${sql.json(JSON.parse(JSON.stringify(setup)))}, ${admin.id})
    returning id`;
  revalidatePath("/admin/categorias/[id]", "page");
  return { ok: true, message: `Guardado «${cleanName}»: ya aparece en la lista de formatos`, id: row.id };
}

export async function deleteFormatPreset(id: string): Promise<Result> {
  await requirePermission("tournament.create");
  if (!isUuid(id)) return fail("Formato no encontrado");
  await sql`delete from format_presets where id = ${id}`;
  revalidatePath("/admin/categorias/[id]", "page");
  return { ok: true, message: "Formato eliminado" };
}
