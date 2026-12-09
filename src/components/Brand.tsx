import Link from "next/link";

/** Marca: el balón de vóley del logo (public/logo-balon.png). */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-balon.png" alt="" width={32} height={32} className={`${className} shrink-0 object-contain`} />;
}

export function Wordmark({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-none">
        <span className={`block text-[15px] font-bold tracking-tight ${dark ? "text-white" : "text-navy-900"}`}>
          Vóley Playa
        </span>
        <span className={`block text-[11px] font-medium ${dark ? "text-sky-300" : "text-sky-600"}`}>
          Torneos en vivo
        </span>
      </span>
    </span>
  );
}

/** Cabecera pública: franja marina con brillo cielo. `children` va debajo (título de la página). */
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="bg-ocean text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="rounded-lg outline-offset-4">
          <Wordmark dark />
        </Link>
        <nav className="flex items-center gap-1">
          <Link href="/atletas" className="btn-ghost px-2 py-1.5 text-xs font-semibold whitespace-nowrap text-white sm:px-3">
            Atletas
          </Link>
          <Link href="/ranking" className="btn-ghost px-2 py-1.5 text-xs font-semibold whitespace-nowrap text-white sm:px-3">
            Ranking
          </Link>
          <Link href="/cuenta" className="btn-ghost px-2 py-1.5 text-xs font-semibold whitespace-nowrap text-white sm:px-3">
            Soy atleta
          </Link>
          <Link href="/admin" className="btn-ghost hidden px-3 py-1.5 text-xs font-medium sm:inline-flex">
            Organización
          </Link>
        </nav>
      </div>
      {children && <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6 sm:pt-10 sm:pb-14">{children}</div>}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 px-4 py-10 text-xs text-navy-300 sm:px-6">
      <span>Resultados oficiales cargados por la organización del torneo.</span>
      <Link href="/privacidad" className="hover:text-navy-600">
        Política de privacidad
      </Link>
    </footer>
  );
}
