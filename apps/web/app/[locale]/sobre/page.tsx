import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { SeccionesMovil, type SeccionMovil } from "@/components/ui/SeccionesMovil";
import { localeAlternates } from "@/lib/seo";

interface SobrePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: SobrePageProps): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: "Sobre el proyecto | Personajes del Pase",
    description:
      "Nunna es un catálogo digital de los personajes de las fiestas populares del Ecuador — tradición viva de todo el país.",
    alternates: localeAlternates("/sobre", locale),
  };
}

const TEXTO =
  "space-y-8 text-lg leading-relaxed text-stone-400 secciones:space-y-5 secciones:px-6 secciones:text-base secciones:leading-relaxed";

export default function SobrePage() {
  // Un solo artículo en escritorio; en el celular, una pantalla por bloque (ver `SeccionesMovil`).
  const secciones: SeccionMovil[] = [
    {
      id: "que-es",
      contenido: (
        <div>
          <header className="mb-12 secciones:mb-6 secciones:px-6">
            <p className="text-sm uppercase tracking-[0.2em] text-acento-dorado">El proyecto</p>
            <h1 className="mt-2 font-serif text-4xl font-bold text-texto-claro md:text-5xl">Sobre el proyecto</h1>
          </header>

          <div className={TEXTO}>
            <p>
              <strong className="text-texto-claro">Nunna</strong> es un catálogo digital dedicado a los personajes de
              las fiestas populares del Ecuador — una tradición festiva viva a lo largo de todo el país.
            </p>

            <p>
              Cada imán llega con una tarjeta ilustrada del personaje, y en su reverso está su QR. Al escanearlo, el
              comprador accede a la ficha completa del ser: su historia, simbolismo, traje y su lugar en la cosmovisión
              kichwa andina.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "mascaras",
      contenido: (
        <div className={`${TEXTO} pt-8 secciones:pt-0`}>
          <figure>
            <Image
              src="/proyecto/estante-de-mascaras-de-los-pases.webp"
              alt="Estante de madera con máscaras de los pases: diablos rojos con cuernos, un payaso, caras verdes, zorros y perros"
              width={1200}
              height={900}
              sizes="(min-width: 768px) 768px, 100vw"
              className="w-full rounded-lg"
            />
            <figcaption className="mt-3 text-sm text-stone-500">
              Diablos, payasos, perros y zorros: las máscaras de los pases, hechas a mano.
            </figcaption>
          </figure>
        </div>
      ),
    },
    {
      id: "por-que",
      contenido: (
        <div className={`${TEXTO} pt-8 secciones:pt-0`}>
          <p>
            El proyecto nace de la convicción de que las tradiciones culturales no se preservan encerrándolas en museos,
            sino poniéndolas en las manos — y en los bolsillos — de la gente.
          </p>

          <div className="border-l-2 border-acento-dorado pl-6">
            <p className="text-stone-300">
              &ldquo;Diablo Huma en la fiesta, Aya Uma en kichwa: el mismo ser. Los nombres importan porque los nombres
              son memoria.&rdquo;
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "licencias",
      contenido: (
        <div className={`${TEXTO} pt-8 secciones:pt-0`}>
          <p>
            El contenido está publicado bajo{" "}
            <a
              href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-acento-dorado hover:underline"
            >
              CC BY-NC-SA 4.0
            </a>
            . El código bajo{" "}
            <a
              href="https://opensource.org/licenses/MIT"
              target="_blank"
              rel="noopener noreferrer"
              className="text-acento-dorado hover:underline"
            >
              MIT
            </a>
            .
          </p>

          <p className="text-sm text-stone-400">
            Sonido del pase final: la banda es la grabación{" "}
            <a
              href="https://freesound.org/people/kevp888/sounds/705316/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-acento-dorado hover:underline"
            >
              &ldquo;231008_2564_FR_Marching_band_passing_by&rdquo;
            </a>{" "}
            de kevp888, bajo{" "}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-acento-dorado hover:underline"
            >
              CC BY 4.0
            </a>
            ; se normalizó el volumen y se comprimió.
          </p>
          <div className="pt-8 secciones:pt-2">
            <Link
              href="/personajes"
              className="rounded-full bg-acento-rojo px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-700"
            >
              Conoce a los personajes →
            </Link>
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-6 py-24 secciones:p-0">
      <SeccionesMovil secciones={secciones} pie={<Footer />} />
    </div>
  );
}
