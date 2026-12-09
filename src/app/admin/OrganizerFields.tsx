import { ORGANIZER_KIND_LABEL, type OrganizerKind } from "@/lib/organizer";

/** Campos "Organiza" de los formularios de torneo. La landing pública los usa para color y filtro. */
export function OrganizerFields({ kind = "federacion", name = null }: { kind?: OrganizerKind; name?: string | null }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-3">
      <label className="block text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">Organiza</span>
        <select name="organizer_kind" defaultValue={kind} className="input">
          {(Object.keys(ORGANIZER_KIND_LABEL) as OrganizerKind[]).map((k) => (
            <option key={k} value={k}>
              {ORGANIZER_KIND_LABEL[k]}
            </option>
          ))}
        </select>
      </label>
      <label className="block min-w-0 text-sm">
        <span className="mb-1.5 block font-medium text-navy-700">Nombre</span>
        <input
          name="organizer_name"
          defaultValue={name ?? ""}
          maxLength={80}
          placeholder="Ej. Academia Arena Sur"
          className="input"
        />
      </label>
      <p className="col-span-2 -mt-1 text-xs text-navy-400">
        Obligatorio si es una academia o club. Para la federación puedes dejarlo vacío.
      </p>
    </div>
  );
}
