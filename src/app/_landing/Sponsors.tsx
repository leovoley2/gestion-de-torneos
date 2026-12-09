import type { PublicSponsor } from "@/lib/sponsors";
import { sponsorWhatsappUrl } from "@/lib/sponsors-form";

function WhatsappIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3a.5.5 0 0 0 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

/** Auspiciadores: sus logos (enlazados) y la invitación a sumarse. Sin auspiciadores, espacios «Tu marca aquí». */
export function Sponsors({ sponsors, whatsapp }: { sponsors: PublicSponsor[]; whatsapp: string | null }) {
  const slots = sponsors.length > 0 ? 0 : 4;
  return (
    <section className="lp-band" id="auspiciadores" aria-labelledby="lp-sp-title">
      <div className="lp-wrap">
        <div className="lp-head">
          <div>
            <h2 id="lp-sp-title">{sponsors.length > 0 ? "Nos acompañan" : "Auspiciadores"}</h2>
            <p>Las marcas que hacen posible el circuito de vóley playa.</p>
          </div>
        </div>
        <ul className="lp-sp">
          {sponsors.map((s) => {
            const inner = s.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.logoUrl} alt={s.name} loading="lazy" />
            ) : (
              <span className="lp-sp-name">{s.name}</span>
            );
            return (
              <li key={s.id}>
                {s.url ? (
                  <a href={s.url} target="_blank" rel="sponsored noopener noreferrer" className="lp-sp-card" title={s.name}>
                    {inner}
                  </a>
                ) : (
                  <span className="lp-sp-card" title={s.name}>
                    {inner}
                  </span>
                )}
              </li>
            );
          })}
          {Array.from({ length: slots }, (_, i) => (
            <li key={`slot-${i}`} aria-hidden="true">
              <span className="lp-sp-card lp-sp-slot">Tu marca aquí</span>
            </li>
          ))}
        </ul>
        <div className="lp-sp-cta">
          <div>
            <h3>¿Quieres auspiciar el circuito?</h3>
            <p>Tu marca en la página de los torneos, frente a atletas, clubes y familias de todo el país.</p>
          </div>
          {whatsapp && (
            <a className="lp-btn lp-wa" href={sponsorWhatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer">
              <WhatsappIcon /> Quiero auspiciar
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
