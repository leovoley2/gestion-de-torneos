// Noticias: validación del formulario del panel (lógica pura, se prueba sin base de datos).

export interface NewsFields {
  title: string;
  summary: string;
  body: string | null;
  publishedOn: string; // AAAA-MM-DD
}

const clean = (v: FormDataEntryValue | null) => String(v ?? "").replace(/\r\n/g, "\n").trim();

/** Lee y valida título, resumen, texto y fecha. `today` (AAAA-MM-DD) se usa si no viene fecha. */
export function parseNewsForm(fd: FormData, today: string): ({ ok: true } & NewsFields) | { ok: false; error: string } {
  const title = clean(fd.get("title")).replace(/\s+/g, " ");
  const summary = clean(fd.get("summary")).replace(/\s+/g, " ");
  const body = clean(fd.get("body")) || null;
  const date = clean(fd.get("published_on")) || today;
  if (title.length < 3 || title.length > 140) return { ok: false, error: "El título debe tener entre 3 y 140 caracteres" };
  if (summary.length < 3 || summary.length > 400) return { ok: false, error: "El resumen debe tener entre 3 y 400 caracteres" };
  if (body && body.length > 8000) return { ok: false, error: "El texto completo admite hasta 8000 caracteres" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return { ok: false, error: "La fecha no es válida" };
  return { ok: true, title, summary, body, publishedOn: date };
}

/** URL de la foto; cambia con cada foto nueva para que la caché no muestre la anterior. */
export const newsImageUrl = (id: string, updatedAt: Date | string | null) =>
  `/api/noticias/${id}/foto?v=${updatedAt ? new Date(updatedAt).getTime().toString(36) : "0"}`;

/** "7 dic 2026". */
export function formatNewsDate(d: string): string {
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return `${day} ${["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][m - 1]} ${y}`;
}
