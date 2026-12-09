import { getAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { can } from "@/lib/permissions";
import { readPrivateFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Imagen (logo o foto) de un torneo. Pública si el torneo está publicado; si no, solo la ve quien
 * puede editar ese torneo. La URL lleva ?v=<versión>: una imagen nueva cambia la URL.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notFound = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!isUuid(id)) return notFound();

  const [t] = await sql<{ image_key: string | null; image_type: string | null; published: boolean }[]>`
    select image_key, image_type, published from tournaments where id = ${id}`;
  if (!t?.image_key) return notFound();
  if (!t.published) {
    const admin = await getAdmin();
    if (!admin || !can(admin.grants, "tournament.edit", id)) return notFound();
  }

  const body = await readPrivateFile(t.image_key);
  if (!body) return notFound();
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": t.image_type ?? "image/jpeg",
      "Cache-Control": t.published ? "public, max-age=86400, s-maxage=86400" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
