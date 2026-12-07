import { canShowMedia } from "@/lib/athlete-card";
import { getAdmin } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { sql } from "@/lib/db";
import { can } from "@/lib/permissions";
import { readPrivateFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * Foto pública de un atleta. Se entrega solo si se puede publicar (mayor de edad, o menor con
 * autorización del apoderado); si no, 404 aunque se conozca el enlace. Quien atiende atletas en el
 * panel la ve siempre, para revisarla antes de publicarla. La URL lleva ?v=<versión>, así que el
 * navegador y la CDN pueden guardarla: una foto nueva cambia la URL.
 */
export async function GET(_: Request, { params }: { params: Promise<{ athleteId: string }> }) {
  const { athleteId } = await params;
  const notFound = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!isUuid(athleteId)) return notFound();

  const [a] = await sql<{ photo_key: string | null; photo_type: string | null; birthdate: string | null; media_consent_at: Date | null }[]>`
    select photo_key, photo_type, birthdate::text, media_consent_at from athletes where id = ${athleteId}`;
  if (!a?.photo_key) return notFound();

  const isPublic = canShowMedia(a);
  if (!isPublic) {
    const admin = await getAdmin();
    if (!admin || !can(admin.grants, "athletes.support")) return notFound();
  }

  const body = await readPrivateFile(a.photo_key);
  if (!body) return notFound();
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": a.photo_type ?? "image/jpeg",
      // Pública: un día en el navegador y en la CDN (si se retira la autorización deja de verse como
      // mucho en ese plazo). Privada (vista del panel): sin caché compartida.
      "Cache-Control": isPublic ? "public, max-age=86400, s-maxage=86400" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
