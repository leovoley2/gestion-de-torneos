import Link from "next/link";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { formatRange } from "@/lib/format";
import { getLandingRankings, getLandingTournaments } from "@/lib/landing";
import { getPublishedNews } from "@/lib/news";
import { getPublicSponsors, getSponsorWhatsapp } from "@/lib/sponsors";
import { formatNewsDate, newsImageUrl } from "@/lib/news-form";
import { Ball, CalendarIcon, HeroScene, NewsPlaceholder, PinIcon, StatusBadge } from "./_landing/bits";
import { MonthCalendar } from "./_landing/MonthCalendar";
import { RankingBox } from "./_landing/RankingBox";
import { Sponsors } from "./_landing/Sponsors";
import { Timeline } from "./_landing/Timeline";
import "./_landing/landing.css";

// En caché (CDN de Vercel): miles de visitas no tocan la base de datos. Cada cambio de un
// administrador invalida la caché al instante (revalidatePath en las acciones del panel); los
// 5 minutos son solo un respaldo.
export const revalidate = 300;

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-barlow" });
const barlowC = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-barlow-c" });

export default async function Home() {
  const [tournaments, rankings, news, sponsors, sponsorWhatsapp] = await Promise.all([
    getLandingTournaments(),
    getLandingRankings(),
    getPublishedNews(4),
    getPublicSponsors(),
    getSponsorWhatsapp(),
  ]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const current = tournaments.filter((t) => t.phase !== "past");
  const past = tournaments.filter((t) => t.phase === "past").reverse();
  const upcoming = current.filter((t) => t.start);

  return (
    <div className={`lp ${barlow.variable} ${barlowC.variable}`}>
      <header className="lp-header">
        <nav className="lp-nav lp-wrap" aria-label="Principal">
          <Link className="lp-brand" href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-balon.png" alt="" width={40} height={40} />
            <span>
              Vóley Playa<small>Torneos en vivo</small>
            </span>
          </Link>
          <div className="lp-links">
            <a href="#torneos">Torneos</a>
            <a href="#calendario" className="lp-hide-xs">
              Calendario
            </a>
            <Link href="/ranking">Ranking</Link>
            <Link href="/atletas">Atletas</Link>
            <Link href="/cuenta">Soy atleta</Link>
          </div>
          <Link className="lp-btn" href="/admin">
            Organización
          </Link>
        </nav>
      </header>

      <main>
        <section className="lp-hero">
          <HeroScene />
          <div className="lp-heroTxt">
            <h1>Resultados, llaves y posiciones en vivo</h1>
            <p>Torneos de la federación y de academias en un solo lugar: calendario, inscripciones de duplas y ranking.</p>
            <div className="lp-btns">
              <a className="lp-btn" href="#torneos">
                Ver torneos
              </a>
              <Link className="lp-btn ghost" href="/cuenta">
                Soy atleta
              </Link>
            </div>
          </div>
        </section>

        <section className="lp-band" id="torneos">
          <div className="lp-wrap">
            <div className="lp-head">
              <div>
                <h2>Torneos</h2>
                <p>Entra a un torneo para ver sus categorías, la programación y los resultados, o para inscribirte con tu dupla.</p>
              </div>
            </div>
            {current.length > 0 ? (
              <ul className="lp-tgrid">
                {current.map((t) => {
                  const when = formatRange(t.start, t.end);
                  return (
                    <li key={t.id}>
                      <article className={`lp-tc ${t.kind === "academia" ? "acad" : ""}`}>
                        <div className="top">
                          <h3>
                            <Link className="stretch" href={`/torneos/${t.id}`}>
                              {t.name}
                            </Link>
                          </h3>
                          <StatusBadge t={t} />
                        </div>
                        <div className="lp-meta">
                          {t.city && (
                            <span>
                              <PinIcon />
                              {t.city}
                            </span>
                          )}
                          {when && (
                            <span>
                              <CalendarIcon />
                              {when}
                            </span>
                          )}
                        </div>
                        <div className="lp-tags">
                          <span className={`lp-tag ${t.kind === "academia" ? "a" : ""}`}>{t.organizer}</span>
                        </div>
                        <span className="lp-go">
                          {t.registering ? "Ver torneo e inscribirme" : "Ver torneo"} <span aria-hidden="true">→</span>
                        </span>
                      </article>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="lp-empty">No hay torneos en curso ni próximos. Vuelve pronto: aquí aparecerán la programación y los resultados.</p>
            )}
            {past.length > 0 && (
              <div className="lp-past">
                <h3 className="lp-past-h">Torneos finalizados</h3>
                <ul className="lp-pgrid">
                  {past.slice(0, 2).map((t) => {
                    const when = formatRange(t.start, t.end);
                    return (
                      <li key={t.id}>
                        <article className={`lp-tc lp-pc ${t.kind === "academia" ? "acad" : ""}`}>
                          <span className="lp-pc-img">
                            {t.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={t.imageUrl} alt="" loading="lazy" />
                            ) : (
                              <Ball academy={t.kind === "academia"} />
                            )}
                          </span>
                          <div className="lp-pc-body">
                            <StatusBadge t={t} />
                            <h4>
                              <Link className="stretch" href={`/torneos/${t.id}`}>
                                {t.name}
                              </Link>
                            </h4>
                            <div className="lp-meta">
                              {t.city && (
                                <span>
                                  <PinIcon />
                                  {t.city}
                                </span>
                              )}
                              {when && (
                                <span>
                                  <CalendarIcon />
                                  {when}
                                </span>
                              )}
                            </div>
                            <span className="lp-pc-cta">
                              Ver resultados <span aria-hidden="true">→</span>
                            </span>
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ul>
                {past.length > 2 && (
                  <details>
                    <summary>Ver torneos anteriores ({past.length - 2})</summary>
                    <ul className="lp-past-list">
                      {past.slice(2).map((t) => (
                        <li key={t.id}>
                          <Link href={`/torneos/${t.id}`}>
                            <span>{t.name}</span>
                            <small>{[t.city, formatRange(t.start, t.end)].filter(Boolean).join(" · ")}</small>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
          </div>
        </section>

        {upcoming.length > 0 && (
          <section className="lp-band lp-sand" id="etapas" aria-label="Próximas etapas">
            <div className="lp-wrap">
              <Timeline items={upcoming} />
            </div>
          </section>
        )}

        <section className="lp-band" id="ranking-calendario">
          <div className="lp-wrap lp-duo">
            <div className="lp-panel">
              <RankingBox rankings={rankings} />
            </div>
            <div className="lp-panel" id="calendario">
              <MonthCalendar items={tournaments} today={today} />
            </div>
          </div>
        </section>

        {news.length > 0 && (
          <section className="lp-band" id="noticias" style={{ paddingTop: 0 }}>
            <div className="lp-wrap">
              <div className="lp-head">
                <h2>Noticias</h2>
                <Link href="/noticias" className="lp-more">
                  Ver todas →
                </Link>
              </div>
              <ul className="lp-news">
                {news.map((n, i) => (
                  <li key={n.id}>
                    <Link href={`/noticias/${n.id}`} className="lp-nc">
                      {n.image_key ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={newsImageUrl(n.id, n.image_updated_at)} alt="" loading="lazy" />
                      ) : (
                        <NewsPlaceholder i={i} />
                      )}
                      <div>
                        <time dateTime={n.published_on}>{formatNewsDate(n.published_on)}</time>
                        <h3>{n.title}</h3>
                        <p>{n.summary}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <Sponsors sponsors={sponsors} whatsapp={sponsorWhatsapp} />

        <section className="lp-band lp-org-band" id="organizar">
          <div className="lp-wrap lp-cta">
            <div>
              <h2>¿Organizas un torneo?</h2>
              <p>
                La federación y las academias autorizadas cargan sus torneos, revisan inscripciones y publican resultados
                desde el panel de organización.
              </p>
            </div>
            <Link className="lp-btn" href="/admin">
              Acceso organización
            </Link>
          </div>
        </section>
      </main>

      <footer className="lp-band lp-footer">
        <div className="lp-wrap">
          <div>
            <b style={{ font: "800 22px var(--display)" }}>Vóley Playa · Torneos en vivo</b>
            <p>Resultados oficiales cargados por la organización del torneo.</p>
          </div>
          <div>
            <p>
              <Link href="/noticias">Noticias</Link> · <Link href="/privacidad">Política de privacidad</Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
