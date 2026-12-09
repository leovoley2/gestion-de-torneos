import "server-only";
import { sql } from "@/lib/db";
import { sponsorLogoUrl } from "@/lib/sponsors-form";

export interface Sponsor {
  id: string;
  name: string;
  url: string | null;
  active: boolean;
  sort_order: number;
  logo_key: string | null;
  logo_updated_at: Date | null;
}

export interface PublicSponsor {
  id: string;
  name: string;
  url: string | null;
  logoUrl: string | null;
}

const COLS = sql`id, name, url, active, sort_order, logo_key, logo_updated_at`;

/** Todos (panel), en el orden en que se muestran. */
export function getAllSponsors(): Promise<Sponsor[]> {
  return sql<Sponsor[]>`select ${COLS} from sponsors order by sort_order, created_at`;
}

/** Los visibles en la página de inicio. */
export async function getPublicSponsors(): Promise<PublicSponsor[]> {
  const rows = await sql<Sponsor[]>`select ${COLS} from sponsors where active order by sort_order, created_at`;
  return rows.map((s) => ({
    id: s.id,
    name: s.name,
    url: s.url,
    logoUrl: s.logo_key ? sponsorLogoUrl(s.id, s.logo_updated_at) : null,
  }));
}

/** WhatsApp de contacto para auspiciadores (solo dígitos, con código de país) o null. */
export async function getSponsorWhatsapp(): Promise<string | null> {
  const [r] = await sql<{ value: string }[]>`select value from site_settings where key = 'sponsor_whatsapp'`;
  return r?.value || null;
}
