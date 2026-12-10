import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { can, canInSomeTournament } from "@/lib/permissions";
import { isEmailEnabled } from "@/lib/email";
import { signOut } from "@/app/login/actions";
import { Wordmark } from "@/components/Brand";
import { AdminNav, type NavItem } from "./AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/login");
  const items: NavItem[] = [
    { href: "/admin", label: "Inicio", also: ["/admin/torneos", "/admin/categorias", "/admin/archivo"] },
    ...(canInSomeTournament(admin.grants, "schedule.edit") ? [{ href: "/admin/arbitros", label: "Árbitros" }] : []),
    ...(can(admin.grants, "athletes.support") ? [{ href: "/admin/atletas", label: "Atletas" }] : []),
    ...(can(admin.grants, "ranking.manage") ? [{ href: "/admin/ranking", label: "Ranking" }] : []),
    ...(can(admin.grants, "news.manage") ? [{ href: "/admin/noticias", label: "Noticias" }] : []),
    ...(can(admin.grants, "sponsors.manage") ? [{ href: "/admin/auspiciadores", label: "Auspiciadores" }] : []),
    ...(can(admin.grants, "staff.manage") ? [{ href: "/admin/equipo", label: "Equipo", also: ["/admin/correos", "/admin/sistema"] }] : []),
    // "Correos" solo aparece en el menú si el envío no funciona; si no, se entra desde Equipo.
    ...(can(admin.grants, "staff.manage") && !isEmailEnabled() ? [{ href: "/admin/correos", label: "Correos" }] : []),
  ];
  return (
    <div className="min-h-screen">
      <header className="bg-ocean sticky top-0 z-20 print:hidden text-white shadow-[0_8px_24px_-16px_rgb(6_30_36/0.6)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-center gap-3 rounded-lg">
            <Wordmark dark />
            <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 ring-1 ring-white/15 ring-inset sm:inline">
              Panel
            </span>
          </Link>
          <nav className="-mr-2 flex min-w-0 items-center gap-1 overflow-x-auto text-sm" aria-label="Panel">
            <AdminNav items={items} />
            <Link href="/" className="btn-ghost hidden px-3 py-1.5 text-xs font-medium sm:inline-flex">
              Sitio público ↗
            </Link>
            <span className="hidden px-2 text-xs text-sky-200/80 lg:inline">{admin.name || admin.email}</span>
            <form action={signOut}>
              <button className="btn-ghost px-3 py-1.5 text-xs font-medium">Salir</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}
