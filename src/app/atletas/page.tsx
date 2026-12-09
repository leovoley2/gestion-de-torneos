import { SiteFooter, SiteHeader } from "@/components/Brand";
import { getGallery } from "@/lib/athlete-gallery";
import { AthleteGallery } from "./AthleteGallery";

// En caché como las demás páginas públicas; cada cambio de la organización la invalida.
export const revalidate = 300;

export const metadata = {
  title: "Atletas · Vóley Playa",
  description: "Jugadoras y jugadores del circuito de vóley playa: foto, ficha y ranking.",
};

export default async function Athletes() {
  const athletes = await getGallery();
  return (
    <>
      <SiteHeader>
        <p className="eyebrow text-sky-300">Circuito</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Atletas</h1>
        <p className="mt-2 max-w-xl text-sky-100/80">
          Quienes juegan el circuito. Toca el botón turquesa de una tarjeta para ver su ficha.
        </p>
      </SiteHeader>
      <main className="mx-auto -mt-5 max-w-6xl px-4 sm:px-6">
        <AthleteGallery athletes={athletes} />
      </main>
      <SiteFooter />
    </>
  );
}
