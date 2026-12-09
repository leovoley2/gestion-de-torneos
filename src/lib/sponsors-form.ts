// Validación de auspiciadores y del WhatsApp de contacto (lógica pura, sin base de datos).

export type SponsorParse = { ok: true; name: string; url: string | null } | { ok: false; error: string };

const clean = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

/** Nombre (2–80) y enlace opcional; sin «https://» se agrega. Solo http(s). */
export function parseSponsorForm(fd: FormData): SponsorParse {
  const name = clean(fd.get("name"));
  if (name.length < 2 || name.length > 80) return { ok: false, error: "El nombre debe tener entre 2 y 80 caracteres" };
  let url: string | null = clean(fd.get("url")).replace(/ /g, "") || null;
  if (url) {
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      const u = new URL(url);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) throw new Error();
      url = u.toString();
    } catch {
      return { ok: false, error: "El enlace no es válido (ej. https://marca.com o instagram.com/marca)" };
    }
    if (url.length > 300) return { ok: false, error: "El enlace es demasiado largo" };
  }
  return { ok: true, name, url };
}

/**
 * Número de WhatsApp con código de país, solo dígitos (ej. 51999888777). Un celular peruano de 9
 * dígitos que empieza con 9 recibe el 51 delante. Vacío = sin botón de contacto.
 */
export function parseWhatsappNumber(raw: string): { ok: true; number: string | null } | { ok: false; error: string } {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return { ok: true, number: null };
  const n = digits.length === 9 && digits.startsWith("9") ? `51${digits}` : digits;
  if (n.length < 10 || n.length > 15) return { ok: false, error: "Escribe el número con código de país, ej. 51 999 888 777" };
  return { ok: true, number: n };
}

export const SPONSOR_MESSAGE = "¡Hola! Me interesa auspiciar el circuito de vóley playa. ¿Me pasan información?";

/** Abre un chat de WhatsApp con ese número y el mensaje listo. */
export const sponsorWhatsappUrl = (number: string) => `https://wa.me/${number}?text=${encodeURIComponent(SPONSOR_MESSAGE)}`;

export const sponsorLogoUrl = (id: string, updatedAt: Date | string | null) =>
  `/api/auspiciadores/${id}/logo?v=${updatedAt ? new Date(updatedAt).getTime().toString(36) : "0"}`;
