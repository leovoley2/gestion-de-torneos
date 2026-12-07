// Ficha pública del atleta (foto, nombre deportivo, altura, peso, edad). Lógica pura: se puede
// probar a fondo. Regla de privacidad: la foto, la edad y los datos físicos solo se publican si el
// atleta es mayor de edad, o si es menor y hay autorización de su apoderado. Si no se conoce la
// fecha de nacimiento, se trata como menor (no se publica nada sin autorización).
import { ADULT_AGE, ageOn, todayLima } from "@/lib/athletes";

export interface CardFields {
  id: string;
  first_name: string;
  last_name: string;
  birthdate: string | null;
  sport_name: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  photo_key: string | null;
  photo_updated_at: Date | string | null;
  media_consent_at: Date | string | null;
}

export interface PublicCard {
  sportName: string | null;
  /** null si no hay foto o no se puede publicar. */
  photoUrl: string | null;
  heightCm: number | null;
  weightKg: number | null;
  age: number | null;
}

/** ¿Se pueden publicar la foto, la edad y los datos físicos de este atleta? */
export function canShowMedia(a: Pick<CardFields, "birthdate" | "media_consent_at">, today = todayLima()): boolean {
  if (a.media_consent_at) return true;
  return Boolean(a.birthdate) && ageOn(a.birthdate!, today) >= ADULT_AGE;
}

/** URL de la foto; cambia con cada foto nueva para que la caché nunca muestre la anterior. */
export const photoUrl = (id: string, updatedAt: Date | string | null) =>
  `/api/fotos/${id}?v=${updatedAt ? new Date(updatedAt).getTime().toString(36) : "0"}`;

/** Lo que se puede mostrar en las páginas públicas. */
export function publicCard(a: CardFields, today = todayLima()): PublicCard {
  const media = canShowMedia(a, today);
  return {
    sportName: a.sport_name?.trim() || null,
    photoUrl: media && a.photo_key ? photoUrl(a.id, a.photo_updated_at) : null,
    heightCm: media ? a.height_cm : null,
    weightKg: media ? a.weight_kg : null,
    age: media && a.birthdate ? ageOn(a.birthdate, today) : null,
  };
}

/** Lee y valida los campos de la ficha enviados por el formulario del panel. */
export function parseCardForm(fd: FormData): { ok: true; sportName: string | null; heightCm: number | null; weightKg: number | null } | { ok: false; error: string } {
  const sportName = String(fd.get("sport_name") ?? "").trim().replace(/\s+/g, " ") || null;
  if (sportName && (sportName.length < 2 || sportName.length > 30)) return { ok: false, error: "El nombre deportivo debe tener entre 2 y 30 caracteres" };
  const int = (k: string) => {
    const v = String(fd.get(k) ?? "").trim();
    return v === "" ? null : Number(v);
  };
  const heightCm = int("height_cm");
  const weightKg = int("weight_kg");
  if (heightCm !== null && (!Number.isInteger(heightCm) || heightCm < 120 || heightCm > 230)) return { ok: false, error: "La altura va en centímetros, entre 120 y 230" };
  if (weightKg !== null && (!Number.isInteger(weightKg) || weightKg < 30 || weightKg > 200)) return { ok: false, error: "El peso va en kilos, entre 30 y 200" };
  return { ok: true, sportName, heightCm, weightKg };
}

/** "Altura 1,92 m"… sin decimales sobrantes. */
export const formatHeight = (cm: number) => `${(cm / 100).toFixed(2).replace(".", ",")} m`;
