import "server-only";
import { sql } from "@/lib/db";
import { parseSetup, type FormatPreset } from "@/lib/format-preset-setup";

/** Formatos propios de la federación, por nombre. Los que no se puedan leer se omiten. */
export async function listFormatPresets(): Promise<FormatPreset[]> {
  const rows = await sql<{ id: string; name: string; description: string | null; setup: unknown }[]>`
    select id, name, description, setup from format_presets order by lower(name)`;
  return rows.flatMap((r) => {
    const setup = parseSetup(r.setup);
    return setup ? [{ id: r.id, name: r.name, description: r.description, setup }] : [];
  });
}
