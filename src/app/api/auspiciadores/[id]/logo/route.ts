import { getAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { can } from "@/lib/permissions";
import { readPrivateFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Logo de un auspiciador. Público si está visible; uno oculto solo lo ve quien gestiona auspiciadores. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notFound = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!isUuid(id)) return notFound();

  const [s] = await sql<{ logo_key: string | null; logo_type: string | null; active: boolean }[]>`
    select logo_key, logo_type, active from sponsors where id = ${id}`;
  if (!s?.logo_key) return notFound();
  if (!s.active) {
    const admin = await getAdmin();
    if (!admin || !can(admin.grants, "sponsors.manage")) return notFound();
  }

  const body = await readPrivateFile(s.logo_key);
  if (!body) return notFound();
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": s.logo_type ?? "image/png",
      "Cache-Control": s.active ? "public, max-age=86400, s-maxage=86400" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
