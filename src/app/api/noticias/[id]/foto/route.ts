import { getAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { can } from "@/lib/permissions";
import { readPrivateFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Foto de una noticia. Pública solo si la noticia está publicada; un borrador solo la ve quien
 * gestiona noticias. La URL lleva ?v=<versión>: una foto nueva cambia la URL.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notFound = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!isUuid(id)) return notFound();

  const [n] = await sql<{ image_key: string | null; image_type: string | null; published: boolean }[]>`
    select image_key, image_type, published from news where id = ${id}`;
  if (!n?.image_key) return notFound();
  if (!n.published) {
    const admin = await getAdmin();
    if (!admin || !can(admin.grants, "news.manage")) return notFound();
  }

  const body = await readPrivateFile(n.image_key);
  if (!body) return notFound();
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": n.image_type ?? "image/jpeg",
      "Cache-Control": n.published ? "public, max-age=86400, s-maxage=86400" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
