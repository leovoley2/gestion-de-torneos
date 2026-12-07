"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeAthletePhoto, updateAthleteCard } from "@/app/admin/registration-actions";

const MAX_SIDE = 900; // px del lado mayor: nítida en tarjetas grandes y liviana (≈100–200 KB)

/** Reduce la foto en el navegador (WEBP, lado mayor 900 px) antes de subirla. */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.85));
  return blob ? new File([blob], "foto.webp", { type: "image/webp" }) : file;
}

export interface CardFormValues {
  sportName: string | null;
  heightCm: number | null;
  weightKg: number | null;
  photoUrl: string | null;
  mediaConsent: boolean;
}

/**
 * Ficha pública del atleta en el panel. `needsConsent`: menor de edad o sin fecha de nacimiento;
 * su foto, edad y datos físicos solo se publican con la autorización del apoderado.
 */
export function AthleteCardForm({ athleteId, name, values, needsConsent }: { athleteId: string; name: string; values: CardFormValues; needsConsent: boolean }) {
  const [preview, setPreview] = useState<string | null>(values.photoUrl);
  const [photo, setPhoto] = useState<File | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  return (
    <details className="group w-full border-t border-navy-50 pt-3">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-navy-700 hover:text-sky-700">
        <span className="transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true">›</span>
        Ficha pública
        <span className="text-xs font-normal text-navy-400">
          {[values.photoUrl ? "con foto" : "sin foto", values.sportName].filter(Boolean).join(" · ")}
        </span>
      </summary>

      <form
        className="mt-4 grid gap-5 sm:grid-cols-[9rem_1fr]"
        action={(fd) =>
          start(async () => {
            fd.delete("photo");
            if (photo) fd.set("photo", photo);
            const r = await updateAthleteCard(athleteId, fd);
            setMsg(r.ok ? { ok: true, text: r.message ?? "Guardado" } : { ok: false, text: r.error });
            if (r.ok) {
              setPhoto(null);
              router.refresh();
            }
          })
        }
      >
        <div className="flex flex-col items-start gap-2">
          <div className="aspect-[4/5] w-36 overflow-hidden rounded-xl bg-gradient-to-b from-navy-700 to-navy-950 ring-1 ring-navy-100">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt={`Foto de ${name}`} className="size-full object-cover object-top" />
            ) : (
              <span className="grid size-full place-items-center text-3xl font-bold text-white/80">{initials}</span>
            )}
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            id={`photo-${athleteId}`}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const small = await shrink(f);
                setPhoto(small);
                setPreview(URL.createObjectURL(small));
                setMsg(null);
              } catch {
                setMsg({ ok: false, text: "No se pudo leer la imagen. Prueba con un JPG o PNG." });
              }
            }}
          />
          <div className="flex flex-wrap gap-2">
            <label htmlFor={`photo-${athleteId}`} className="btn cursor-pointer px-3 py-1.5 text-xs">
              {preview ? "Cambiar foto" : "Subir foto"}
            </label>
            {values.photoUrl && !photo && (
              <button
                type="button"
                className="btn px-3 py-1.5 text-xs"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    if (!window.confirm("¿Quitar la foto? Deja de verse en todas las páginas.")) return;
                    const r = await removeAthletePhoto(athleteId);
                    setMsg(r.ok ? { ok: true, text: r.message ?? "Listo" } : { ok: false, text: r.error });
                    if (r.ok) {
                      setPreview(null);
                      router.refresh();
                    }
                  })
                }
              >
                Quitar
              </button>
            )}
          </div>
          <p className="text-[11px] leading-snug text-navy-400">De frente, de la cintura para arriba, vertical.</p>
        </div>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-navy-700">Nombre deportivo</span>
              <input name="sport_name" defaultValue={values.sportName ?? ""} maxLength={30} placeholder="Como lo conocen" className="input" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-navy-700">Altura (cm)</span>
              <input name="height_cm" type="number" inputMode="numeric" min={120} max={230} defaultValue={values.heightCm ?? ""} placeholder="185" className="input" />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-navy-700">Peso (kg)</span>
              <input name="weight_kg" type="number" inputMode="numeric" min={30} max={200} defaultValue={values.weightKg ?? ""} placeholder="78" className="input" />
            </label>
          </div>

          {needsConsent ? (
            <label className="flex items-start gap-2.5 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-900 ring-1 ring-amber-200 ring-inset">
              <input type="checkbox" name="media_consent" defaultChecked={values.mediaConsent} className="mt-0.5 size-4 accent-sky-600" />
              <span>
                <span className="font-semibold">Su apoderado autorizó publicar su foto, edad y datos físicos.</span>{" "}
                Es menor de edad o no tiene fecha de nacimiento: sin esta autorización, en la web solo se ve su nombre.
              </span>
            </label>
          ) : (
            values.mediaConsent && <input type="hidden" name="media_consent" value="on" />
          )}

          <div className="flex items-center gap-3">
            <button className="btn-primary px-4 py-2 text-sm" disabled={pending}>
              {pending ? "Guardando…" : "Guardar ficha"}
            </button>
            {msg && (
              <p className={`text-sm ${msg.ok ? "text-sky-700" : "text-red-700"}`} role="status">
                {msg.text}
              </p>
            )}
          </div>
        </div>
      </form>
    </details>
  );
}
