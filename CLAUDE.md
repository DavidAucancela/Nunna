# CLAUDE.md — Nunna

Catálogo digital de personajes ecuatorianos con imanes artesanales como producto físico.
El comprador escanea el QR de la tarjeta del imán → aterriza directamente en la ficha del personaje.
Autor: Jonathan David Aucancela Maguana.

---

## Modelo de negocio

**Producto físico:** imanes (magnetos para refrigeradora) de personajes de los pases riobambeños (Aya Uma, Curiquingue, etc.)
**Formato:** tarjeta ilustrada (~52 × 90 mm) — frente: ilustración en collage de papel del personaje + nombre
en una placa; reverso: la colección de los 6 (círculos de línea, el del personaje iluminado) + `NUNNA-ECU.COM` +
QR + lema **"Escanea, descubre y colecciona"**. Los nombres impresos son "Diablo Huma" (Aya Uma), "Diablo de lata"
y "Danzante" — la web los muestra igual (ver "Nombres alineados con la tarjeta" en decisiones técnicas).
**Una colección de 9 imanes (2026-12-16; antes 12) en 2 tarjetas impresas de 6 círculos — la web no las separa en "series"** — Serie I (los 6 de la
tarjeta V2 ya impresa) y Serie II (Sacha Runa, Curiquingue, Mama Negra, Rey Moro, Capitán y Ángel de la Estrella —
publicados 9; **Rey Moro, Capitán y Ángel están como "próximamente" desde 2026-12-14** hasta tener el arte de su tarjeta:
su ficha vive apartada en `lib/data/personajes-pendientes.json` y sale `Pronto` donde la colección los necesita). Precios: $4 · 3×$10 · 6×$20 · colección completa (9) $30. Ver "Series de la colección".
**QR en la tarjeta** → dirige a `/es/personajes/[slug]?origen=qr` (ficha completa del personaje; un QR único por personaje, sin código)
**La ficha del personaje es el producto digital** — justifica la compra.

Flujo del comprador:
1. Escanea QR de la tarjeta → `/es/personajes/[slug]?origen=qr` (ficha **abierta**, cada vez que escanea)
2. Ve la ficha completa: resumen → historia (leyenda + capítulos + dato del artesano) → galería
3. Al terminar la ficha: modal opcional "Guarda a {nombre}" → cuenta (Google / enlace mágico) →
   el personaje entra a `/mis-personajes` con certificado, logros y sello en la ficha
4. Cross-sell al pie → más imanes de otros personajes

Implicaciones técnicas:
- **Mobile-first absoluto** — el QR se escanea con el teléfono
- **La ficha debe cargar rápido y mostrar todo el contenido narrativo**
- **Cross-sell al pie de cada personaje** — "Conoce a los otros seres" → más imanes
- **OpenGraph rico** — si el comprador comparte en WhatsApp, la preview tiene que lucir bien

---

## Stack técnico

| Capa | Tecnología | Ubicación |
|------|-----------|-----------|
| Frontend | Next.js 15.5.29 (App Router) + TypeScript | `apps/web/` |
| Estilos | Tailwind CSS v3 + PostCSS | `apps/web/tailwind.config.js` |
| i18n | next-intl v3 (es / en) | `apps/web/i18n/` + `apps/web/messages/` |
| Datos | JSON estático en repo | `apps/web/lib/data/` |
| Auth + colección | Supabase (Postgres) | `supabase/schema.sql` |
| Monorepo | Turborepo + pnpm workspaces | `turbo.json`, `pnpm-workspace.yaml` |

> **Sin CMS.** Directus fue eliminado (2026-05-31) por costo. Los datos viven en JSON versionados en el repo.

---

## Infraestructura de producción

| Servicio | Plataforma | Notas |
|---------|------------|-------|
| Frontend (Next.js) | Railway | Único servicio activo |
| Auth + colección | Supabase | **Activo** desde 2026-06-24 — magic-link (+ Google) + tabla `user_unlocks` y RPC `save_personaje`/`count_collectors` (`unlock_codes_archivo` = respaldo del sistema de códigos retirado) |

**Todo en Railway.** No usar Vercel — decisión tomada para centralizar infraestructura.
**Supabase ya no está "solo reservado":** lo usa el desbloqueo de imanes (auth + colección). El contenido
sigue en JSON estático; Supabase entra solo en runtime para auth/colección. Ver decisión técnica abajo.

---

## Cómo correr el proyecto

### Prerrequisitos
- Node.js ≥ 20, pnpm ≥ 9

### Desarrollo
```bash
pnpm install

# Frontend (puerto 3030)
pnpm --filter @seres-del-pase/web dev --port 3030
```

> `apps/api/` (NestJS) y `prisma/` se eliminaron (2026-07-02) — eran exclusivamente para la búsqueda
> semántica, descartada el 2026-06-21. No quedó ningún otro uso real; ver docs/PLAN-V3.md Fase 4.

Frontend: **http://localhost:3030/es**

### Entorno de desarrollo — gotchas (2026-09-21)

- **Un solo `next dev` a la vez.** Todos escriben en `apps/web/.next`; con dos servidores (p. ej. `npm run dev`
  de la raíz vía turbo + el comando con `--port 3030`) se pisan los chunks y aparece
  `Cannot find module './vendor-chunks/@supabase+auth-js@….js'`. Arreglo: parar todos, `rm -rf apps/web/.next`,
  levantar uno. Usa siempre el comando con `--port 3030`: `npm run dev` deja el puerto sin fijar y, si el 3000
  está ocupado (Docker), Next cae al 3001, donde otros proyectos locales (p. ej. `vite`) también escuchan.
- **⚠ iCloud + `node_modules`.** El repo vive en `~/Documents` y si "Escritorio y Documentos" está sincronizado
  con iCloud, macOS puede **evictar** archivos de `node_modules` (flag `dataless`, visible con `ls -lO`). Node
  los lee vacíos y `next dev` muere con errores que cambian entre intentos (`ERR_INVALID_PACKAGE_CONFIG` sobre
  `next/dist/compiled/*/package.json`, `Unexpected end of JSON input`, `_interop_require_default._ is not a
  function`) — no es un problema de la versión de Node ni del código. Leer los archivos con `cat` **no** los
  restaura. Arreglo: borrar todos los `node_modules` (raíz, `apps/*`, `packages/*`) y
  `pnpm install --frozen-lockfile --package-import-method=copy`. Puede repetirse; lo definitivo es mover el
  repo fuera de una carpeta sincronizada (p. ej. `~/Developer`).

### Variables de entorno (`apps/web/.env.local`)
```
# Auth + colección (desbloqueo de imanes)
NEXT_PUBLIC_SUPABASE_URL=https://dhhesajpexcyainibwvl.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<JWT>

# URL canónica (OG/sitemap/robots — lib/site-url.ts). Opcional: si falta, cae
# al dominio de Railway. Cuando haya dominio propio, cambiarla aquí y en Railway.
NEXT_PUBLIC_SITE_URL=https://nunnaec-production.up.railway.app

# Número de WhatsApp del modo compra de /personajes (con código de país, ej. 593991234567). Se incrusta al
# compilar: en Railway ponerla ANTES del build. Sin ella, el modo compra muestra "muy pronto".
NEXT_PUBLIC_WHATSAPP_CONTACTO=
```

No se necesitan variables de entorno para correr el frontend en desarrollo — los datos vienen del JSON.
Sin las de Supabase el gating queda apagado (todo visible), que es lo cómodo en dev.

---

## Estructura de archivos importante

```
apps/web/
├── app/
│   ├── [locale]/
│   │   ├── layout.tsx              → usa MainContent
│   │   ├── page.tsx                → Landing
│   │   ├── personajes/
│   │   │   ├── page.tsx            → ★ Colección + compra en una sola ventana (`PersonajesColeccion`): los 6
│   │   │   │                         círculos del reverso; botón de abajo "Conseguir imanes" → candados, elegir,
│   │   │   │                         pedido y entrega por WhatsApp (absorbió a /contacto, 2026-10-28)
│   │   │   └── [slug]/page.tsx     → ★★ DESTINO QR — ficha completa con historia
│   │   ├── pases/
│   │   │   └── page.tsx            → ★ ventana fija: mapa nacional → provincia → recorrido de un pase
│   │   │                             (/mapa, /calendario y /pases/[slug] redirigen aquí)
│   │   ├── login/page.tsx          → ingreso (Google + enlace mágico) — LoginForm/AuthOpciones
│   │   ├── mis-personajes/page.tsx → ★ colección como serpentina de la comparsa (`ColeccionSerpentina`, 2026-10-29)
│   │   ├── mis-personajes/pase-final/page.tsx → ★★ "El pase final": premio de la colección completa (diorama de papel 3D, 2026-12-10)
│   │   └── sobre/page.tsx
│   └── api/health/route.ts         → healthcheck Railway
├── components/                     → SOLO compartidos entre módulos
│   ├── auth/                       → ColeccionProvider (sesión + colección Supabase, useColeccion/useEnColeccion, guardarPersonaje)
│   ├── layout/                     → Header, Footer, MainContent (wrapper pt-16 + footer)
│   └── ui/                         → FadeUp, RevealText, ScrollToTop, WhatsAppShare, IconoWhatsApp,
│                                     OrigenPlaceholder, LenisProvider, NunnaLogo, NunnaLogoAnimado
├── modules/                        → ★ Componentes por feature
│   ├── home/components/            → HeroSection, ProductoSection, CtaFinal
│   ├── pases/components/           → ★ PasesExplorador (ventana fija de 3 vistas: país → provincia →
│   │                                 pase), MapaEcuador (★★ única instancia MapLibre, no interactiva,
│   │                                 zoom por fitBounds + rutas de la provincia), ListaPaginada (lista
│   │                                 sin scroll, pasa de grupo con flechas), RecorridoScrollytelling
│   │                                 (★★ "Un pase, un camino": recorrido de UN pase que avanza con el
│   │                                 scroll — única vista de /pases que se desplaza)
│   ├── personajes/components/      → PersonajesLibro (★★ estantería horizontal de "lomos" — lista a los 6
│   │                                 en /personajes, cross-sell de la ficha y /mis-personajes; reemplazó
│   │                                 a PersonajesGrid/PersonajeCard/PersonajesEscenario, borrados 2026-09-18),
│   │                                 ParallaxHero, HeroDespertar (★ hero v2 inmersivo),
│   │                                 AnatomiaSection (★ Fase 4 — hotspots scroll-driven),
│   │                                 GaleriaSection (grilla única — imán + en-pase combinados),
│   │                                 HistoriaPresentacion (★ modo presentación — beats visuales),
│   │                                 PersonajeVisualSection (★ fusión Anatomía+Galería), QuoteRevelacion,
│   │                                 SecretoRitual, TarjetaNunna, PersonajesColeccion, ArtesanoSection,
│   │                                 ColeccionCounter; kichwaGlosario (helper compartido, en modules/personajes/).
│   │                                 Código muerto borrado el 2026-11-14 (recuperable con git): NarrativaSection,
│   │                                 PersonajesCarrusel, PersonajeCardProximo, StatsAnimados + useTilt3D,
│   │                                 y del inicio PersonajesShowcase, OrigenesSection, StatsSection + AnimatedCounter
│   ├── coleccion/components/       → ★ GuardarPersonaje (sello + modal "Guarda a {nombre}" + auto-guardado
│   │                                 + CentinelaGuardar), ColeccionClient, CertificadoColeccion, DespertarAnimation
│   ├── auth/components/            → LoginForm, AuthOpciones (Google + enlace mágico, compartido)
│   ├── pase-final/                 → ★★ el pase final (R3F): papel.ts (arte de papel en canvas), components/
│   │                                 (EscenaPaseFinal, CamaraPase, Calle, Publico, Figura, Chispas, Confeti,
│   │                                 CapaRelato, PaseFinalExperiencia/SinWebgl/Cliente) — ver decisión técnica
├── lib/
│   ├── pase-final/                 → ★ guion del desfile + línea de tiempo del scroll (escena.ts, con tests),
│   │                                 calle (camino.ts), estado de la cámara (progreso.ts)
│   ├── contacto/whatsapp.ts        → número (NEXT_PUBLIC_WHATSAPP_CONTACTO), mensajes de pedido/envío, wa.me, hrefContacto() (→ /personajes en modo compra)
│   │                                 (+ precios.ts: $4 · 3×$10 · 6×$20; retiro.ts: coords del retiro)
│   ├── qr-origen.ts                → ★ llegada por QR (`?origen=qr` → marca 24 h en localStorage)
│   ├── supabase/client.ts          → ★ cliente Supabase browser (auth + colección; null si faltan envs)
│   ├── data.ts                     → ★ barrel — re-exporta lib/services/*
│   ├── services/                   → personajes.service.ts (toPersonaje, merge multimedia),
│   │                                 pases.service.ts,
│   │                                 recorrido.service.ts (getRecorridos — multi-pase del mapa)
│   ├── data/
│   │   ├── personajes.json         → 9 personajes publicados (con narrativa, hotspots, imagenBanner,
│   │   │                             multimedia + flags v2: experiencia, audioAmbiente); los 5 sin
│   │   │                             imágenes se retiraron (2026-06-29) hasta tener assets
│   │   ├── pases.json              → pases con fechas y rutas (todo vive en /pases: mapa, calendario);
│   │   │                             `personajeSlug` = clave de cruce con personajes.json;
│   │   │                             `provincia` = clave de cruce con provincias.json
│   │   ├── recorrido.json          → recorridos de /pases: { pases[] }
│   │   ├── provincias.json         → ★ catálogo cerrado de las 24 provincias { slug, nombre, region }
│   │   └── provincias-geo.json     → ★ GENERADO por scripts/build-provincias-svg.mjs — paths SVG
│   │                                 proyectados + centroides + recuadro de Galápagos. No editar a mano.
│   ├── origen-styles.ts            → Estilos por tipo de origen
│   ├── site-url.ts                 → SITE_URL (NEXT_PUBLIC_SITE_URL; base de OG/sitemap/robots)
│   └── seo.ts                      → localeAlternates() — canonical + hreflang por página
├── public/
│   ├── personajes/                 → ★ una carpeta por slug: [slug]/[slug]-[seccion]-[desc].[ext]
│   │                                 (seccion = hero | iman | taller | escenario | pase);
│   │                                 `personaje_ingreso/` = fotos de `imagenIngreso`
│   ├── proyecto/                   → Fotos de la página /sobre
│   ├── informacion_pases/          → Imágenes de los pases (antes public/pases/, movidas 2026-06-14)
│   ├── pases-videos/               → Video de fondo del hero (main-header.mp4, 4.4 MB comprimido)
│   └── audio/                      → Audio ambiente del hero v2 ([slug]-ambiente.mp3) — ver README
├── i18n/routing.ts                 → Locales + pathnames
├── messages/                       → es.json / en.json (incluye secciones "historia" y "experiencia")
├── tailwind.config.js              → CommonJS, NO .ts
└── next.config.ts
```

---

## Capa de datos — `lib/data.ts`

Todas las páginas importan de `@/lib/data` (nunca de Directus ni de APIs externas).

```ts
import { getPersonajes, getPersonaje, getPases } from "@/lib/data";
```

`lib/data.ts` es solo un barrel; la lógica vive en `lib/services/*.service.ts`.
`toPersonaje()` (en `personajes.service.ts`) construye el array `multimedia` mergeando:
1. `imagenPortada` del JSON → como `multimedia[0]` con id `${slug}-portada`
2. Las entradas adicionales del array `multimedia` del JSON (presentaciones, grupo, etc.)

Para agregar o editar contenido: editar directamente los archivos JSON en `lib/data/` y hacer commit.
Las páginas son **SSG puro** — `generateStaticParams` + sin `force-dynamic`.

---

## Imágenes — convenciones

### Carpeta por personaje + nombre autodescriptivo ★ (2026-09-04)

Las imágenes de personaje viven en **una carpeta por slug**: `public/personajes/[slug]/`.
El nombre de archivo declara a qué personaje pertenece, **en qué sección se usa** y qué se ve:

```
public/personajes/[slug]/[slug]-[seccion]-[descripcion].[ext]
                          ↑        ↑          ↑
                          contrato dónde se   qué se ve en la foto
                          del QR   usa
```

| `[seccion]` | Dónde se usa | Campo del JSON |
|-------------|--------------|----------------|
| `hero` | `PersonajesLibro` (lomo activo en móvil), hero de la ficha, pines de `AnatomiaSection` | `imagenPortada` |
| `iman` | Galería — el producto físico sobre fondo limpio | `multimedia[]`, `titulo:"proceso"` |
| `taller` | Galería — la pieza en el taller, entre los filamentos | `multimedia[]`, `titulo:"proceso"` |
| `escenario` | Galería — el imán compuesto en paisaje (Chimborazo, confeti) | `multimedia[]`, `titulo:"proceso"` |
| `pase` | Galería (van **primero**) + waypoints del recorrido + beats de la presentación | `multimedia[]`, `titulo:"en-pase"` |
| `tarjeta` | Arte de la tarjeta impresa: `-tarjeta-ilustracion.png` (frente en collage, **PNG con fondo transparente**) y `-tarjeta-icono.png` (ícono de línea del reverso, cuadrado, negro sobre blanco) | `tarjeta.ilustracion` / `tarjeta.icono` |

El `id` de cada `Media` es el nombre del archivo sin extensión — así el JSON y el disco se leen igual.
Ejemplo: `/personajes/aya-uma/aya-uma-pase-desfile-centro-riobamba.webp` → `id: "aya-uma-pase-desfile-centro-riobamba"`.

> **`recursos/` (raíz del repo, fuera de `public/` → no se publica)** ★ (2026-11-14): material del autor que no
> usa el sitio. `qr-imprenta/` (los QR reales de las tarjetas — salida de `generate-qr.mjs`; en `public/` cualquiera
> podía escanearlos desde la pantalla y guardar sin el imán), `arte-tarjetas/` (arte V2 de las tarjetas) y
> `fotos-sin-usar/` (afiches, fotos de baja resolución, referencias). Reemplaza al viejo buzón
> `public/personajes/otros/`. **Todo lo que esté en `public/` se sirve en nunna-ecu.com** — lo que no se use va aquí.

> ⚠ **Los banners de Cucurucho y Danzante siguen en `public/headers/[slug]-banner.webp`**, fuera de la carpeta
> del personaje (`imagenBanner`). Los de los otros 4 (generados) se borraron el 2026-11-14.

> ⚠ **Nunca renombres una carpeta de personaje**: su nombre es el `slug`, y el slug es el contrato
> permanente del QR impreso (ver "QR — contrato de URL permanente"). Los **archivos** dentro sí se
> pueden renombrar libremente — solo se referencian desde `personajes.json` y `recorrido.json`.

> **Imágenes de pases** (mapa nacional, calendario y tarjetas de `/pases`): en
> `public/informacion_pases/`, referenciadas por `pases.json` como `/informacion_pases/[archivo]`.
> **Video del hero**: `public/pases-videos/main-header.mp4` (poster = `main-header-poster.jpg`).
> Comprimido a 960×540 CRF 30 (6 MB, 2026-07-03) — **trae audio propio** (pista AAC 96k, no un
> `<audio>` separado). El `<video>` arranca `muted` (exigencia de autoplay del navegador) y el botón
> grande de sonido (`HeroSection.tsx`, esquina inferior derecha) alterna `video.muted` con el primer
> gesto del usuario. Si se reemplaza
> el video, mantener el presupuesto (~6 MB) y preservar la pista de audio al comprimir con ffmpeg
> (`-c:a aac -b:a 96k`, no omitir `-c:a`).
> **Audio del hero v2 — retirado (2026-10-27):** la ficha ya no tiene botón de sonido (`HeroDespertar` sin
> `<audio>` ni toggle). El campo `audioAmbiente` sigue en `personajes.json`/tipos pero nadie lo lee; los
> `.mp3` nunca se subieron. No reintroducir el botón sin decisión del autor.
> No usar carpetas con espacios en `public/` — rompen las URLs.

### Galería "En el pase" — mosaico + visor (2026-10-15)
`GaleriaSection.tsx` reemplazó el carrusel: dos filas — una foto grande y debajo las 2 siguientes — con flechas
abajo (‹ n de total ›) que recorren todas las fotos, + visor a pantalla completa (flechas, teclado, swipe,
descripción = `descripcion ?? altText`). Solo fotos `en-pase` por `orden`; se excluyen ids con `afiche`; si hay
menos de 3 de pase completa con el resto (sin la portada). Textos en el namespace `galeria`.

### Galería unificada — convención del campo `titulo` (2026-07-14)

La galería es **una sola grilla** (sin pestañas, `GaleriaSection.tsx`): combina todas las fotos del
personaje. Las de pase (`titulo:"en-pase"`) van **primero** (protagonismo a la festividad), luego el
resto por `orden`.
> **Beats de "Descubre su historia" (2026-10-22):** sin `presentacion[]`, cada capítulo toma una foto
> `en-pase` por `orden` (sin afiches) — antes tomaba `multimedia` en bruto y el primer beat de los 6
> personajes era la foto del imán (`imagenPortada`). Solo si no hay fotos de pase cae a las demás. El `titulo` ya no crea pestañas — solo define el **rank** de aparición y qué fotos
alimentan el recorrido (`en-pase`). Las 3 primeras imágenes también alimentan los beats del modo
presentación (fallback), así que basta con cargar fotos reales de pase para actualizar galería +
presentación + recorrido a la vez.

```json
{
  "id": "payaso-pase-1",
  "tipo": "imagen",
  "url": "/personajes/payaso-pase-1.webp",
  "altText": "Payaso en el pase del Niño Rey de la Paz",
  "titulo": "en-pase",
  "descripcion": "Texto que aparece en hover",
  "orden": 1
}
```

| `titulo` | Rol en la galería unificada |
|----------|---------------|
| `"en-pase"` | Foto real de pase — va **primero** + waypoints del recorrido + beats de presentación |
| `undefined` / `"retrato"` / `"proceso"` | Foto del personaje / imán — va después, por `orden` |

> Antes había 2 pestañas ("El personaje y su imán" / "En el pase"); se fusionaron en una grilla única
> (2026-07-14), ordenada por rank (`en-pase` primero) y luego por el campo `orden` de cada `Media`.

> Terminología estandarizada a **"imán"** en todo el código y datos (commit `b749f53`, 2026-06-11). No reintroducir "llavero".

---

## Ficha pública — ruta `/personajes/[slug]`

**Propósito:** destino del QR — ficha completa, la historia va integrada (no existe ruta `/historia` separada).

### Estructura de la ficha (rediseño "modo presentación" — 2026-07-13, enganche 2026-07-15)

```
1. Hero                    → HeroGated: HeroDespertar (experiencia+desbloqueado) | ParallaxHero (resto)
2. QuoteRevelacion ★★      → gancho corto pintado por scroll + resto plegado bajo "Leer más"
3. (StatsAnimados retirado 2026-10-15 — la ficha de datos ya no se muestra)
4. HistoriaPresentacion ★  → MODO PRESENTACIÓN: leyenda + beats visuales (1 visual + frase breve
                             c/u, efectos de entrada avanzados) + SecretoRitual. Reemplaza el texto
                             largo de NarrativaSection (los capítulos ya no se apilan como muro).
5. PersonajeVisualSection ★→ FUSIÓN Anatomía v2 ★★ (gated, pines + lupa close-up + spotlight +
                             descubrimiento + sello final) + Galería, en UNA sola sección (cabecera
                             paraguas "El personaje", dos movimientos, un solo fondo).
6. Cross-sell              → PersonajesLibro (estantería con los otros personajes)
```

> **El recorrido ya no está en la ficha (2026-10-13).** `PaseInmersivo` ("Recorrido 3D") se retiró y se
> borró: el recorrido pertenece a `/pases` (`RecorridoScrollytelling`). Con él salieron
> `recorridoDePersonaje()`, `CuandoVerloSection`, el namespace i18n `pase_inmersivo` y el campo
> `defaultPaseSlug` de `recorrido.json`. La ficha ya no importa nada de MapLibre.

★ = rediseño 2026-07-13. ★★ = mejoras de enganche 2026-07-15. `NarrativaSection.tsx` dejó de usarse y
se borró el 2026-11-14 (su helper kichwa se había extraído a
`modules/personajes/kichwaGlosario.tsx`, compartido con `HistoriaPresentacion`).
`AnatomiaSection`/`GaleriaSection` ganaron un prop `embedded` (sin `<section>`/header propio) para
componerse dentro de `PersonajeVisualSection`.

**Primera pantalla — gancho + plegado (`QuoteRevelacion.tsx`, 2026-07-15):** el `resumen` completo
(74–119 palabras) ya no se pinta entero palabra por palabra — solo el **gancho** (~1 frase) recibe
ese efecto; el resto queda en un bloque plegado bajo "Leer más" (`historia.leer_mas`/`leer_menos`),
**siempre en el DOM** (SEO intacto, verificado por `view-source`). Fuente del gancho: campo opcional
`resumenCorto` en `personajes.json` (si existe, TODO el `resumen` queda como "resto" plegado); si
falta, `primeraFrase()` (`page.tsx`) deriva el gancho cortando en el primer `.`/`!`/`?`. Objetivo:
que gancho + ficha de datos se lean como una sola escena en el primer scroll (antes el resumen solo
ya llenaba el viewport completo en móvil).

**Anatomía por pasos (2026-10-22):** ya no avanza con el scroll — un elemento a la vez en una tarjeta con
borde completo, sin desplazamiento vertical (antes el texto se cortaba bajo el header/la foto sticky). Se pasa con
‹ › (en móvil a los lados de la foto, en escritorio bajo la tarjeta), deslizando la tarjeta, con los pines, los
chips o las flechas del teclado. Paso -1 = personaje completo ("Empezar"); tras el último, "Ver completo" vuelve
a él. Un molde invisible con todas las tarjetas en la misma celda de grid reserva el alto de la más alta → la
página no salta. Textos nuevos en `anatomia` (`inicio_*`, `empezar`, `anterior`, `siguiente`, `ver_completo`).

**Anatomía — cámara y pines (2026-10-15):** el escenario tiene la proporción exacta de la foto (se lee
en `onLoad`), así los `x,y` % de los hotspots caen sobre la figura — antes `object-contain` en otra caja los
descuadraba. Cada elemento activo mueve la "cámara" (zoom 1.7–1.8 hacia el punto, desplazamiento limitado para
que la foto siempre llene el marco); los pines van fuera de la cámara (no crecen) y se recolocan con
`50 + zoom·(p−50) + t`. Aya Uma: el hotspot "fuete" se cambió por "zamarro" (el pantalón). Al entrar y al terminar los
puntos se ve el personaje completo (`activeIdx = -1`, activo por scroll, no IntersectionObserver); se
retiró el sello "Anatomía completa" del final (y sus claves `sello_*`/`faltan_*`).

**Anatomía v2 — "el corazón del premio" (`AnatomiaSection.tsx`, 2026-07-15):** sobre la base de la
Fase 4 (pines + scroll-driven), se agregó:
- **Lupa close-up** en cada card: medallón circular con la MISMA foto del imán como
  `background-image` a `420%` size, `background-position: {h.x}% {h.y}%` — recorte ampliado exacto
  del elemento, sin generar assets nuevos (usa las coords `x,y` ya calibradas del hotspot).
- **Spotlight**: overlay radial que ilumina la figura en el punto activo y atenúa el resto; se mueve
  con `framer-motion` (`animate={{left,top}}`) usando las mismas coords % del hotspot activo.
- **Conector pin→card** (desktop `lg+`): línea SVG del pin activo al borde del visual — el pin activo
  es el ancla del zoom (`transformOrigin`), así su posición en pantalla coincide siempre con `h.x%,h.y%`
  del contenedor sin escalar, sea cual sea el `activeIdx`.
- **Descubrimiento persistente**: `Set<number>` de índices visitados en `localStorage`
  (`nunna:anatomia:<slug>`) — pines/chips marcan ✓, contador "`n` de `total` descubiertos" + anillo de
  progreso SVG en el encabezado.
- **Sello final "Anatomía completa"**: bloque de cierre tras el último elemento. Si el usuario
  completa la secuencia **en esta sesión**, dispara `useParticleCanvas` (`mode:"orbit"` + `converge()`,
  mismo hook que `SecretoRitual.tsx`) antes de revelar el sello (mismo motivo SVG `textPath` circular
  del secreto del artesano). Si ya venía completo del localStorage, se muestra directo sin animación
  (guard con `useRef`, sin condiciones de carrera entre efectos — la lectura inicial de localStorage es
  síncrona vía lazy `useState`, seguro porque `AnatomiaSection` solo monta client-side tras el gating).
- **Fix móvil**: el fondo del visual sticky pasó de `bg-fondo-oscuro/80` (translúcido, el texto se
  transparentaba debajo) a opaco + degradado inferior suave.
- Bloques de scroll compactados (`min-h-72vh`→`56vh` desktop, `52vh`→`42vh` móvil) — menos vacío negro
  entre elementos.

**Modo presentación (`HistoriaPresentacion.tsx`):** secuencia de "beats" — cada beat es un elemento
visual grande + una frase corta, revelado con `whileInView` (IntersectionObserver, robusto iOS; no
scroll-linked), imagen que se disuelve desde zoom+blur y texto escalonado. Los visuales los **genera
el autor**: campo `presentacion[]` en `personajes.json` (ver abajo). **Fallback:** si `presentacion`
falta, los beats se derivan de `narrativa.capitulos` reutilizando las imágenes existentes del
personaje como visual — la ficha funciona ya, antes de tener los assets dedicados.

```json
"presentacion": [
  {
    "id": "origen",
    "visual": "/personajes/aya-uma-historia-1.webp",  // opcional; si falta → OrigenPlaceholder
    "altText": "…",
    "kicker": "El origen",        // eyebrow corto opcional (si falta, muestra "N de total")
    "titulo": "Frase corta",
    "texto": "1–2 frases máximo."
  }
]
```

**Eliminado de la ficha:** SimbolismoSection, HotspotsViewer, Testimonios, Tags, ScrollProgress; el
muro de capítulos de NarrativaSection (reemplazado por el modo presentación).

### Datos en `personajes.json` que usa la ficha

```json
"narrativa": {
  "leyenda": "Frase poderosa de una línea.",
  "secreto": "Dato del artesano que aparece al pie de la historia.",
  "capitulos": [
    { "titulo": "Título del capítulo", "texto": "3–4 oraciones." },
    { "titulo": "...", "texto": "..." },
    { "titulo": "...", "texto": "..." }
  ]
}
```

`palabrasClave` existe en el JSON pero ya no se usa (era para FaseLeyenda, eliminada).

**`hotspots[]` (Fase 4 — `AnatomiaSection`):** cada elemento del traje con coords `%` calibradas a
`imagenPortada` (la figura del imán). `material` y `artesano` son opcionales (se muestran como filas
etiquetadas en la card). Solo se renderiza si el personaje tiene `experiencia: true`.

```json
"hotspots": [
  {
    "id": "cuernos",
    "x": 50, "y": 12,                         // % sobre imagenPortada (origen arriba-izquierda)
    "titulo": "Los 12 cuernos",
    "cuerpo": "Significado del elemento (1–3 frases).",
    "material": "Cuernos dorados con cintas",  // opcional → fila "Material"
    "artesano": "Quién lo fabrica / dato"      // opcional → fila "Quién lo hace"
  }
]
```

### i18n — claves del namespace `historia`

```json
"historia": {
  "titulo_seccion": "Su historia",
  "leyenda_label": "Leyenda",
  "secreto_label": "El artesano revela",
  "volver": "Volver a los personajes"
}
```

### i18n — claves del namespace `experiencia` (hero v2 "Despertar")

```json
"experiencia": {
  "preludio": "Has despertado a",
  "despertar": "Despertar a {nombre}",
  "toca_para_despertar": "Toca para despertar",
  "descubrir": "Descubrir"
}
```

> ⚠ Las cadenas kichwa (`qu.json`) de este namespace son **tentativas** — pendiente revisión
> con hablante nativo antes de producción.

### i18n — claves del namespace `anatomia` (Fase 4)

```json
"anatomia": {
  "eyebrow": "Anatomía del personaje",
  "titulo": "Cada pieza cuenta algo",
  "hint": "Desplázate para recorrer cada elemento del traje.",
  "contador": "Elemento {n} de {total}",
  "material": "Material",
  "artesano": "Quién lo hace"
}
```

> ⚠ Las cadenas kichwa de `anatomia` también son **tentativas** — revisar con hablante nativo.

---

## Diseño — paleta y tipografía

```
Fondo oscuro:  #0F0E0C  → bg-fondo-oscuro
Fondo claro:   #F5F1EA  → bg-fondo-claro
Acento rojo:   #B8312F  → text-acento-rojo
Acento dorado: #C89B3C  → text-acento-dorado
Acento jade:   #1F4D3F  → bg-acento-jade
Texto claro:   #EFEAE0  → text-texto-claro
Borde sutil:   #2A2724  → border-borde-sutil

Serif: Fraunces (Google Fonts) → font-serif
Sans:  Inter / system-ui       → font-sans
```

Modo oscuro por defecto.

---

## Estado actual

### ✅ Completado
- Monorepo Turborepo + pnpm funcional
- Frontend: todas las páginas con estilos completos (landing, personajes, detalle, pases, calendario, sobre, mapa)
- i18n es/en con rutas localizadas (el idioma quichua `qu` se retiró — 2026-07-03)
- Datos estáticos: 9 personajes publicados (con `narrativa`, `hotspots`, `imagenBanner`, `multimedia`), 30 pases en 7 provincias
- Build de producción SSG sin errores
- Eliminación completa de Directus
- Favicons SVG
- Renombrado marca a "Nunna"
- Nav fusionado — "Pases y Festividades" en un solo punto
- Rediseño ficha de personaje — parallax, lead editorial, galería
- **Banners profesionales** en el hero de 4 personajes (Aya Uma, Diablos de lata, Payaso, Perro)
- **Galería "El imán"** con imágenes de presentación individual para 3 personajes
- **Deploy en producción** → https://nunnaec-production.up.railway.app/
- **Adaptación producto imanes** — llaveros → imanes, QR → ficha directa, historia integrada en ficha (2026-06-04)
- **Ficha completa como destino QR** — Hero + Resumen + Historia (leyenda + capítulos + secreto) + Galería + Cross-sell
- **Fix shimmer título landing** — `text-shimmer` movido de `h1` a cada `motion.span` individual (2026-06-10)
- **Fix mapa "Un pase, un camino"** — tiles CARTO Dark Matter via raster CDN + height forzada antes de init MapLibre (2026-06-10)
- **Rediseño sección recorrido** — split-screen mapa (55%) + panel narrador (45%) con scroll-driven storytelling (`PaseMapSection.tsx`, 2026-06-10)
- **Reorganización a `modules/`** — componentes por feature en `modules/<feature>/components/`; `components/` solo layout y ui
- **Terminología "imán" estandarizada** + multimedia en-pase/proceso para Aya Uma, Payaso, Perro y Diablos de lata (2026-06-11)
- **Fix video del hero** — ruta corregida (`/pases-videos/`) + poster fallback; sin parpadeo (2026-06-14)
- **Reubicación de assets** — `public/pases/` → `informacion_pases/` (imágenes) + `pases-videos/` (video); limpieza de duplicados
- **Recorrido multi-pase** (`PaseMapSection.tsx` + `recorrido.json`, PR #13, 2026-06-16):
  - Datos en `recorrido.json` `{ defaultPaseSlug, pases[] }` vía `getRecorridos()`; rutas snapeadas a calles con `scripts/build-route.mjs` (OSRM)
  - Mapa estático (`fitBounds`, sin `flyTo` → sin lag); punto rojo viaja sincronizado al scroll
  - Panel: fotos rotativas con crossfade, `dato` por waypoint, panel finale con CTA a `/calendario`
  - Selector de pases (visible con ≥2); re-init del mapa al cambiar de pase
  - Anclaje bajo el navbar (`sticky top-16 h-[calc(100vh-4rem)]`)
  - 3 pases sembrados: Instituto Tecnológico (real), Mercado Santa Rosa y Niño Rey de la Paz (demo)
- **Experiencia v2 — Fase 1 "Despertar"** (`HeroDespertar.tsx`, 2026-06-22):
  - Hero inmersivo del destino del QR: pantalla negra inicial → al primer tap/scroll despierta
  - Parallax multicapa (scroll + mouse) sobre la imagen única; nombre letra a letra ("Has despertado a {nombre}")
  - Toggle de sonido **opt-in** (sin autoplay) con audio ambiente por personaje (`audioAmbiente`)
  - Respeta `prefers-reduced-motion` y funciona en tema **claro y oscuro**
  - Activado por flag `experiencia: true` en `personajes.json` (hoy: aya-uma, payaso, perro, diablos-de-lata);
    si es `false`/ausente cae al `ParallaxHero` original. Ver decisión técnica abajo.
- **Experiencia v2 — Fase 4 "Anatomía"** (`AnatomiaSection.tsx`, 2026-06-23):
  - Diagrama interactivo: visual sticky (imán) con pines numerados sobre el `imagenPortada`; cada elemento
    del traje se activa **en secuencia al scroll** (IntersectionObserver, robusto en iOS — no scroll-linked)
  - Card por elemento con significado + `material` + `artesano` (campos nuevos opcionales en `Hotspot`)
  - Pines clicables (saltan a su bloque); mini-nav de elementos; respeta `prefers-reduced-motion` y ambos temas
  - Datos: `hotspots[]` en `personajes.json` (aya-uma 4, payaso 3, perro 3, diablos-de-lata 4), coords
    calibradas a la figura del imán y textos derivados de la narrativa/descripción ya autorizada
  - Gate: `experiencia && hotspots?.length && imagenPortada`; se inserta entre Historia y Galería
- **Desbloqueo de imanes + colección sincronizada** (PR #25/#26, desplegado 2026-06-28):
  - Código de 6 caracteres bajo la tarjeta → canje atómico vía Supabase (RPC `redeem_code`) → colección por
    cuenta (magic-link). La URL del QR no cambia, pero la ficha es gated desde 2026-06-29 (redirect a
    `/desbloquear/[slug]` si no está en la colección). Ver decisión técnica abajo.
  - Páginas `/desbloquear` y `/mis-personajes` (progreso + logros derivados); pestaña condicional en el nav.
  - Ficha gated: experiencia inmersiva = premio del desbloqueo (`HeroGated`/`AnatomiaGated`).
  - **En producción:** schema aplicado, lote-1 sembrado, envs en Railway, redirect en Supabase Auth configurado.
  - Cadenas kichwa de namespaces `desbloquear`/`coleccion`/`logros` **tentativas** — revisar con hablante nativo.
- **CI arreglado** (2026-06-28): conflicto de versión pnpm resuelto + `.eslintrc.json` añadido al web app +
  lint/type-check acotado a `@seres-del-pase/web` (la API NestJS no tiene config ESLint).
- **Navbar rediseñado** (2026-06-29):
  - Banderas de idioma: 🇪🇸 ES / 🇪🇨 QU / 🇺🇸 EN; mobile solo flag en botón compacto, popover con flag + label
  - Glosario eliminado del navbar (accesible por footer); Personajes siempre visible
  - Scroll to top instantáneo al navegar por cualquier link del navbar
- **Grid `/personajes` con gating** (2026-06-29) — ⚠ reemplazado el 2026-09-18 por `PersonajesLibro`
  (misma regla de bloqueo, ahora resuelta dentro del propio componente):
  - `PersonajesGrid.tsx` componente cliente; cards muestran candado + botón a `/desbloquear` si no desbloqueado
  - Sin `FadeUp` en la grilla (causaba flash negro en mobile por hydration con `opacity:0`)
  - `unlocked = !gatingActive || !ready || coleccion.has(slug)` — sin Supabase todos accesibles
- **Stories mode mobile — sección "Un pase, un camino"** (2026-06-29):
  - Mapa fijo 45dvh en la parte superior; imagen rotativa + texto del waypoint en la parte inferior
  - Barra de navegación con flechas ‹ › visibles + puntos clicables; swipe horizontal también funciona
  - Progress bars al borde inferior del mapa; `easeTo` al waypoint activo, `fitBounds` en inicio/finale
  - `attributionControl: false` — oculta el card "CARTO / OpenStreetMap" del mapa
  - Link "Ver ficha" de waypoints → `/personajes` (catálogo)
- **CalendarioGrid rediseñado** (2026-06-29):
  - Grid 2 columnas (era 1); lightbox al clic en cards con foto (zoom nativo touch-action: pinch-zoom)
  - `PaseCard`: imagen `aspect-[4/3]`, badge tipo sobre imagen, ícono zoom hover, metadatos compactos
- **Landing — CTAs intercambiados** (2026-06-29):
  - Hero: "Escanea tu QR" abre `QrScanner` (lazy); `MagneticButton` acepta `onClick` además de `href`
  - `CtaFinal`: "Conoce el proyecto" → `/sobre`
- **ProductoSection — "Cómo funciona" mobile** (2026-06-29):
  - Reemplaza carrusel táctil por pasos apilados verticalmente con `whileInView` al hacer scroll
  - Visual + número grande + título + texto; separador dorado entre pasos; desktop sin cambios
- **Auditoría v3 — Fases 0/1/2 del plan** (`docs/PLAN-V3.md`, 2026-07-01):
  - **Fase 0 (bugs):** `metadataBase` ahora sale de `NEXT_PUBLIC_SITE_URL` (`lib/site-url.ts`) con fallback
    al dominio de Railway — arregla previews de WhatsApp que apuntaban a `seres-del-pase.ec`; `pases.json`
    cruza con personajes por `personajeSlug` (el nombre queda solo como display — arregla huérfanos Rey
    Moro/Curiquingue); `GatedPageRedirect` redirige a `/desbloquear/[slug]` (conserva el personaje del QR);
    `*.tsbuildinfo` al gitignore; videos sin uso borrados de `public/pases-videos/`
  - **Fase 1 (performance móvil):** optimización de imágenes de Next **activada** (se quitó
    `images.unoptimized` — WebP + srcset; sharp viene integrado en `next start` desde Next 15);
    video del hero comprimido 11.9 MB → 4.4 MB (960×540, CRF 32, sin audio)
  - **Fase 2 (SEO):** `app/sitemap.ts` (páginas públicas × 3 locales con hreflang), `app/robots.ts`
    (disallow /mis-personajes), `app/manifest.ts` (PWA básica); canonical + hreflang por página vía
    `localeAlternates()` (`lib/seo.ts`) en todas las páginas públicas incluida la ficha
- **Fixes de verificación del desbloqueo** (PR #45, 2026-07-11):
  - El botón de submit ahora respeta `checkCodeStatus` en tiempo real — antes solo se deshabilitaba por
    longitud/email, dejando pasar submits que ya se sabían inválidos hasta volver del magic-link
  - Con sesión activa ya no se pide correo (el campo se oculta; el canje va directo por `redeemCode`)
  - Se encontró y corrigió que `check_code_status` no estaba aplicada en el Supabase de producción
    (404 "function not found") — el primer fix del submit bloqueaba el desbloqueo para todos hasta
    aplicar la función faltante; ahora el submit solo bloquea ante un estado CONFIRMADO de código malo,
    nunca por un error de red/RPC, y `checkCodeStatus` loguea el error en consola para diagnosticarlo
  - Animación "Despertar" a pantalla completa (`DespertarAnimation.tsx`) tras un canje exitoso: grid
    2×2 de los 4 personajes que se ilumina escalonadamente según la colección, navega a la ficha al
    terminar (~2.2s; inmediata con `prefers-reduced-motion`)
- **Rediseño cinematográfico de la ficha** (PR #46, 2026-07-11/12):
  - Hero (`HeroDespertar`): entrada con zoom-out + blur que se disuelve, capa de partículas de luz
    (`useParticleCanvas`, canvas nativo sin librerías)
  - "La Voz del Espíritu" (`QuoteRevelacion`, nuevo): el resumen editorial se pinta palabra por
    palabra sincronizado al scroll; línea de los tres mundos (Uku/Kay/Hanan Pacha) para origen
    prehispánico
  - "Los Números Sagrados" (`StatsAnimados`, nuevo): la ficha de datos pasa de grilla plana a tarjetas
    con ícono SVG animado (chakana/máscara/convergencia), contador incremental y tilt 3D (`useTilt3D`)
  - `NarrativaSection`: capítulos en scrollytelling sticky (desktop) con número split-flap, serpiente
    de progreso SVG y términos kichwa con tooltip; `SecretoRitual` (nuevo) reemplaza el bloque estático
    del secreto del artesano
  - `PersonajesEscenario` (nuevo) reemplaza `PersonajesCarrusel` en el cross-sell final
    — ⚠ a su vez reemplazado y borrado el 2026-09-18 por `PersonajesLibro`
- **Mapa nacional de Ecuador en `/pases` + fusión de `/calendario`** (2026-08-10):
  - `/pases` pasó de un recorrido con selector de chips a un explorador de una sola página: mapa de
    Ecuador siempre montado (`MapaEcuador.tsx`, SVG con zoom real vía `motion.g`) + detalle de
    provincia debajo (`ProvinciaDetalle.tsx`, 3 secciones: Recorrido/Calendario/Información)
  - `/calendario` se fusionó dentro (redirect 308, mismo patrón que `/mapa`); `CalendarioGrid` sigue
    siendo el mismo componente, ahora consumido como la sección Calendario de cada provincia
  - Modelo de datos nuevo: `lib/data/provincias.json` (catálogo cerrado de 24 provincias),
    `provincia`/`ciudad` en `pases.json`, `provincias-geo.json` (generado por
    `scripts/build-provincias-svg.mjs` desde geoBoundaries CC BY 4.0)
  - El mapa marca provincias con **pases en el calendario** (no solo con recorrido trazado) —
    una provincia puede aparecer y aun así mostrar "próximamente" en su sección Recorrido
  - **9 festividades sembradas** desde `docs/fiestas_y_manifestaciones_ecuatorianas.pdf` (fuentes
    institucionales citadas): Mama Negra (Cotopaxi), Diablada Pillareña (Tungurahua), Pase del Niño
    Viajero (Azuay), Pase del Niño Rey de Reyes (Chimborazo), Carnaval de Guaranda (Bolívar), Inti
    Raymi (multi-región), Fiesta de San Juan (Imbabura), Fiestas de Quito (Pichincha), Fiesta del
    Yamor (Imbabura) — ninguna tiene recorrido trazado todavía, ver `docs/AGREGAR-PROVINCIA.md`
  - Ver la sección técnica completa más abajo (`### /pases — mapa nacional...`)
- **Migración del mapa nacional a MapLibre** (2026-08-10, mismo día — reemplaza la versión SVG de
  arriba):
  - `MapaEcuador.tsx` pasó de SVG+`framer-motion` a una sola instancia MapLibre con `fitBounds` real
    (país↔provincia) sobre geometría geográfica real (`lib/data/provincias.geo.json`, generado por
    `scripts/build-provincias-geojson.mjs` — reemplaza `provincias-geo.json`/`build-provincias-svg.mjs`,
    retirados). Coloreado por `feature-state` (`seleccionada`/`conContenido`); nombre de provincia
    ahora **siempre visible** para las que tienen contenido (antes solo aparecía en hover — bug corregido)
  - `PaseMapSection.tsx` (scrollytelling de un solo recorrido con selector, `300vh` scroll-pinned) se
    retiró — `RecorridosProvincia.tsx` lo reemplaza: mapa estático con **todos** los recorridos de la
    provincia a la vez, cada uno de un color propio (`lib/map/paleta-rutas.ts`) + leyenda; los puntos
    siguen mostrando imagen del personaje + link a su ficha (ahora vía `Popup` nativo de MapLibre, y
    con el link corregido — antes iba a `/personajes` genérico, ahora a `/personajes/[slug]` real)
  - Nuevos módulos compartidos: `lib/map/tile-style.ts` (tiles CARTO, antes duplicado inline),
    `lib/map/bounds.ts` (bbox desde GeoJSON, sin turf.js), `lib/map/paleta-rutas.ts`
  - Namespace i18n `home.recorrido` (17 claves, exclusivas del viejo scrollytelling) retirado por
    completo; `pases.mapa.atribucion` (vacío en es.json) corregido
- **Recorrido con scroll restaurado + contenido de prueba para todas las provincias con pases**
  (`feat/pases-recorrido-scroll`, 2026-09-03):
  - Vuelve el scrollytelling del recorrido (`RecorridoScrollytelling.tsx`, adaptado del retirado
    `PaseMapSection`): mapa 55% + panel narrador con la foto del personaje de cada parada, el
    punto rojo viaja calle por calle sincronizado al scroll, timeline y panel de cierre. **Convive
    bajo `RecorridosProvincia`** (el mapa general de todas las rutas) — no lo reemplaza; el chip que
    se elige arriba y el selector propio del scrollytelling comparten qué pase se recorre, vía el
    wrapper nuevo `RecorridoProvinciaSection.tsx`. Correcciones sobre el original: namespace
    `pases.recorrido` (no el difunto `home.recorrido`), `TILE_STYLE` compartido + `attributionControl`
    nunca `false`, link "ver ficha" a `/personajes/[slug]` real (oculto si el waypoint no tiene ficha).
  - `recorrido.service.ts`: `personajeSlug` ahora **opcional** en el waypoint. Sin él, el waypoint es
    "inline" — trae `nombre`/`leyenda` en el propio JSON y `slug` queda `undefined` (sin link a ficha,
    visual = `OrigenPlaceholder` en vez de foto). Nuevo flag `esDemo` (de `pase.demo` en el JSON).
  - `recorrido.json`: de 3 a 9 recorridos. +1 real de Chimborazo (`nino-familia`, 4 personajes con
    foto) y 5 **demo** (`demo: true`) — uno por cada otra provincia con pases (Cotopaxi/Mama Negra,
    Tungurahua/Diablada, Azuay/Niño Viajero, Imbabura/Yamor, Pichincha/Fiestas de Quito) con calles
    reales de cada ciudad (horneadas por `build-route.mjs`) y waypoints inline con nombres de figuras
    reales. La UI marca las demo ("ruta de referencia · pendiente de verificación en campo"). ⚠ Las
    **coords ancla de las 5 demo son aproximadas** — pendiente de verificación en campo.
- **Cucurucho + Danzante de Yaruquíes — 2 personajes nuevos** (`feat/personajes-cucurucho-danzante`,
  2026-09-08/12): catálogo pasa de 4 a 6 personajes publicados. Fichas completas (narrativa
  verificada con fuentes reales, 4 hotspots c/u, portadas + banners + galería), cruce con
  `pases.json` (pase nuevo `semana-santa-quito` en Pichincha; Danzante dueño de
  `pase-nino-rey-de-reyes-riobamba`), QR generados. De paso: se corrigió un bug real en
  `DespertarAnimation` (grid fijo 2×2 rompía con 5+ personajes) y se limpiaron 3 archivos huérfanos
  sin tracking que rompían `type-check`/`build`. Detalle completo de cada decisión y ajuste (incluye
  una corrección de contenido — la primera versión del Danzante tenía una lectura simbólica sin
  fuente que se reescribió) en `docs/PLAN-CUCURUCHO-DANZANTE.md`; runbook para el próximo personaje
  en `docs/AGREGAR-PERSONAJE.md`. Pendientes propios en 🔄 Siguiente, abajo.
- **Estantería `PersonajesLibro` + foto de grupo + fix del toque en móvil** (PR #80, #81, 2026-09-18/21):
  - `PersonajesLibro.tsx` reemplaza los grids/escenario 3D donde se listan los 6 personajes (`/personajes`,
    cross-sell al pie de la ficha, `/mis-personajes`); se borraron `PersonajesGrid`, `PersonajeCard` y
    `PersonajesEscenario`. Detalle y gotchas en "PersonajesLibro" (decisiones técnicas).
  - Campo nuevo `imagenGrupo` (foto de los 4 imanes juntos) para los 5 personajes que la tienen; el
    Payaso pasó su imán de 4 colores de `.webp` a `.png` (galería y `imagenGrupo` apuntan al `.png`).
  - **Bug de móvil corregido:** el primer toque en un lomo inactivo navegaba directo a
    `/desbloquear/[slug]` en vez de expandirlo (ver decisión técnica).
  - **Entorno:** `node_modules` evictado por iCloud + dos `next dev` compartiendo `.next` rompían el
    arranque — ver "Entorno de desarrollo" en "Cómo correr el proyecto".

- **`/pases` como ventana única de tres vistas + limpieza** (PR #83, 2026-10-13): país (tarjetas de
  provincia) → provincia (mapa con zoom + pases paginados) → pase ("Un pase, un camino", única vista con
  scroll), todo por transiciones y sin footer. Se retiró el recorrido de la ficha (`PaseInmersivo`) y se
  borraron `RecorridosProvincia`, `ProvinciaDetalle`, `CalendarioGrid`, `/pases/[slug]` y código/i18n
  sin uso. Detalle en "`/pases` — ventana única de tres vistas" (decisiones técnicas) y
  `docs/CHANGELOG.md` [0.10.0].

- **Tarjeta impresa en la web + inicio y ficha rediseñados** (PR #84, mergeado 2026-10-15) — detalle en
  `docs/CHANGELOG.md` [0.11.0].
- **Logo de Nunna + política de privacidad** (PR #85, `feat/privacidad-google-oauth`, 2026-10-19):
  isotipo definitivo (concepto R1, ver "Marca" en decisiones técnicas) con entrada animada en el header;
  favicon/apple-touch-icon/manifest nuevos; página `/privacidad` (requisito de Google OAuth). Ver
  `docs/CHANGELOG.md` [0.12.0].
- **Recorridos de Riobamba desde los afiches oficiales** (`feat/pases-rutas-riobamba`, 2026-11-17): Chimborazo
  pasa de 4 a 10 recorridos (Ruta 22 ×3, Divinos Niños, Emmanuel, La Salle + Niñito Inti Huayra, pase nuevo);
  `build-route.mjs` con `anclas` + OSRM peatonal; máx. 10 pases por provincia. Ver `docs/CHANGELOG.md` [0.14.0] y
  `docs/AGREGAR-PROVINCIA.md` paso 3.

- **Pases del 24 de diciembre + panel de gestión** (2026-12-29): 5 recorridos nuevos de Riobamba desde los afiches
  (Germán Abdo Touma, Empresa Eléctrica, Fundador de Lourdes, CEI Alfredo Costales y Cubanito; Chimborazo llega a 15),
  galerías de Curiquingue y Sacha Runa, y `/gestion`. Ver "Panel de gestión" en decisiones técnicas y `docs/CHANGELOG.md`.

### 🔄 Siguiente
- **Panel de gestión**: SQL aplicado en producción el 2026-12-29 (migración `panel_gestion`) y cuenta del autor en
  `public.admins`. Falta entrar con la cuenta real tras el despliegue y ver que los contadores suban.
- **Fechas de enero 2027**: Rey de la Paz, Abyayala, Disck Jockey, Divinos Niños, Emmanuel e Inti Huayra siguen con las de 2026.
- **"Escríbenos" por WhatsApp** (`feat/contacto-whatsapp`, 2026-10-26): poner `NEXT_PUBLIC_WHATSAPP_CONTACTO`
  en Railway antes del deploy; borrar la rama vieja `feat/tienda-fase-1`. Ver `docs/CHANGELOG.md` [0.13.1].
- **Mergear PR #85** cuando el build del CI pase. Revisar en un iPhone real: la animación del logo en el
  header (Safari) y el ícono al "Agregar a pantalla de inicio".
- **Logo — pendientes:** la imagen para compartir de la ficha (`opengraph-image.tsx`) y la OG por defecto
  del sitio aún no llevan el logo; decidir si la entrada animada también va como pantalla de bienvenida a
  pantalla completa (hoy solo en el header, una vez por carga); versión monocroma del isotipo (sello,
  grabado, empaque) y versión para la tarjeta impresa; el verde del logo (`#2F7A63`) es más claro que el
  jade del sitio (`#1F4D3F`) a propósito — decidir si se suma a la paleta como token.
- **Trabajo de colección**: `ColeccionVitrina.tsx` se retiró (2026-10-29), reemplazada por `ColeccionSerpentina` — ver
  "/mis-personajes — la comparsa en serpentina".
- **Pendientes de esa tanda:** ilustraciones de la tarjeta en alta (hoy 183–434 px); texto del zamarro
  (Aya Uma) redactado por Claude — validar con el artesano; foto `payaso-pase-plaza-de-la-alcaldia.jpg`
  lleva el logo "Corazón Riobambeño" (¿sacarla de la galería?); punto de "aberturas de los ojos" del
  Cucurucho algo a la derecha; el nombre "Diablo Huma" va primero
  en `/personajes` pero las fichas siguen con "Aya Uma" (decidir si se cambia en todo el sitio y la regla
  de "nombre originario primero"); el video del hero sigue pixelado (960×540) — reexportar en 1080p si
  aparece el original; Cucurucho no tiene `nombreKichwa` en el JSON ("Chuku runa" solo en `/personajes`).
- **Fotos de los 4 imanes** (`imagenGrupo` + galería): las 5 fotos miden ~1000 px y se muestran a ~950 px en
  un lomo panorámico 2.5:1 (`object-top` recorta ~46 % de abajo; en retina se estiran al doble). Idea
  pendiente: foto propia del lomo (~2400×960) distinta de la de la galería. También pesan de más el PNG del
  Payaso (454 KB), el JPEG de Diablos (260 KB) y `diablos-de-lata-iman-cuatro-vista-cenital.jpg` (522 KB) — pasar
  a WebP. Requiere los originales en alta resolución.
- **Material en `recursos/fotos-sin-usar/`** (movido de `public/` el 2026-11-14; repartido el 2026-11-16 — ver
  `recursos/README.md`): la pintura grupal solo se publica con el nombre y el permiso de quien la pintó. Pendiente
  también `public/personajes/nuevos/` (4 imanes sin fondo, sin commitear).
- **Cerrar el despliegue del QR único** (`docs/PLAN-QR-UNICO.md` Fase 9). ✅ Migración de Supabase
  **aplicada el 2026-11-14** (con confirmación del autor): se borraron `redeem_code`, `check_code_valid` y
  `check_code_status`, y `unlock_codes` quedó como `unlock_codes_archivo` (219 códigos, sin acceso desde la
  API). El 2026-11-12 se había revocado `anon` en `save_personaje`. ✅ Login con Google funcionando
  (verificado por el autor el 2026-11-17) y
  ~~reimprimir las tarjetas con `?origen=qr`~~ — **hecho**: las tarjetas V2 impresas ya llevan
  `https://nunna-ecu.com/es/personajes/<slug>?origen=qr` (los 12 QR del pliego decodificados y verificados, 2026-10-15).
- **`/pases` en un teléfono real**: el flujo se probó con Playwright emulando táctil, no en un dispositivo.
  Revisar sobre todo el paso a la vista del recorrido (fundido + `position: sticky`) en iOS Safari.
- **Fotos de pase por provincia**: la tarjeta de provincia solo tiene foto real en Chimborazo y Pichincha
  (`fotosProvincia` en `pases/page.tsx`); las demás muestran solo la silueta. Las `imagenPortada` de
  `pases.json` son afiches de ruta (solo Chimborazo) y no sirven de fondo. Los pases sin afiche muestran
  un sello con la fecha en su tarjeta.
- **Siluetas con un trazo suelto** (Chimborazo, Imbabura — también visible en el mapa): viene de la
  geometría simplificada de geoBoundaries (`scripts/build-provincias-geojson.mjs`); revisar la
  simplificación o limpiar esos anillos.
- **Panel de provincia con un solo pase** deja espacio vacío bajo la tarjeta (el autor quitó la silueta de
  fondo que lo llenaba). Opciones: subir `maxItemHeight` o centrar la lista.
- **Higiene de ramas**: el remoto acumula ~18 ramas ya mergeadas (`feat/selector-pases-recorrido`,
  `feat/pase-inmersivo-ficha`, `refactor/qr-unico-ficha-abierta`, …). Borrarlas cuando el autor lo
  confirme.
- Fotos propias para la Serie II: banner y galería de Mama Negra, Curiquingue y Sacha Runa (sin fotos), y fotos con
  licencia para Rey Moro, Capitán y Ángel de la Estrella (hoy temporales); redibujar los íconos de línea de los 6
- Fotografías reales "En el pase" (`titulo: "en-pase"`) y del imán físico (`titulo: "proceso"`) para la galería
- **Recorridos de Riobamba trazados desde los afiches oficiales** (2026-11-17): Niño Rey de la Paz, Abyayala y
  Disck Jockey (la misma "Ruta 22": vuelta desde La Merced), Divinos Niños, Niño Emmanuel, La Salle y el **Niñito
  Inti Huayra** (pase nuevo) — 10 de 15 pases de Chimborazo con ruta. La calle sale del afiche; **qué personajes
  desfilan en cada parada no está verificado** (son los 4 de siempre, con fotos variadas). El afiche de **La Salle
  es de 2023** (20 de diciembre): confirmar la fecha de esta temporada. Falta Mercado Santa Rosa con datos de campo.
- **Fechas de la temporada 2026–27**: las de diciembre/enero de Chimborazo son de los afiches 2025–26 (Ruta 22,
  Divinos Niños, Emmanuel, Inti Huayra = enero 2026). Actualizar cuando la Alcaldía publique los nuevos.
- **Verificar en campo las 5 rutas demo** (`demo: true` en `recorrido.json`: Cotopaxi, Tungurahua,
  Azuay, Imbabura, Pichincha) — coords ancla exactas, figuras que desfilan por punto, fotos reales.
  Al quitar `demo` y poner `personajeSlug` reales, se les cae el badge "ruta de referencia". Tras
  editar coords: `node scripts/build-route.mjs`. Ver `docs/AGREGAR-PROVINCIA.md`.
- ~~Bolívar e Inti Raymi sin `mes`/`provincia`~~ — hecho (2026-11-17): Carnaval de Guaranda `mes: 2` (fecha
  móvil), Inti Raymi en **Cayambe (Pichincha)** y San Juan en **Cotacachi** (decisiones del autor).
- Añadir los 5 pases de Chimborazo que faltan al recorrido (hoy 10 de 15): CDI Gotitas de Dulzura, SAFPI, Fiestas
  de Riobamba, Primer Grito y Aya Marcay Quilla (los 2 primeros tienen afiche con ruta).
- **Experiencia v2** — Fases 2, 3, 5-12 del plan de 12 fases (Fases 1 y 4 ya implementadas)
- **Danzante de Yaruquíes**: agregarlo como waypoint en `recorrido.json` cuando haya coordenadas de campo;
  recalibrar hotspots de Anatomía (Cucurucho y Danzante) si algún pin no coincide con la imagen.

### ⏳ Fase 2
- Modo claro/oscuro — el toggle se implementó (commit `58c591e`) pero hoy **no está en el Header**;
  el sitio corre solo en oscuro (`html.dark` fijo en layout). Reintroducirlo es opcional.
- ~~Página de detalle de pase (`/pases/[slug]`)~~ — retirada (2026-10-13): cada pase se abre dentro de `/pases`.

### ⏳ Fase 3
- Hotspots interactivos en el traje ✅ (implementados como `AnatomiaSection.tsx` — Fase 4 v2, 2026-06-23)
- Mapa con MapLibre ✅ (`/pases`) — no interactivo a propósito: la cámara la mueve la app.

### ❌ Descartado
- **Búsqueda semántica** (pgvector + Supabase + NestJS) — funcionalidad cancelada (2026-06-21).
  Se eliminó la página/ruta `/buscar` y su botón del navbar. Ver decisión abajo.

---

## Decisiones técnicas clave

### Panel de gestión — `/es/gestion` ★ (2026-12-29)
Panel del autor, **solo lectura** y solo en español (`modules/gestion/`): Resumen (cuentas, guardados, actividad), Usuarios (qué
personajes tiene cada cuenta, con búsqueda) y Sistema (servicios, contenido, precios vigentes). Sin enlaces públicos, `noindex`.
- **Permisos en el servidor**: la página es SSG sin datos; todo llega por RPC (`admin_resumen`, `admin_usuarios`) que comprueban
  `es_admin()` contra la tabla `admins` y fallan con 42501. Un admin se agrega solo por SQL. No usar la service role en la web.
- **Métricas propias** (`lib/metricas.ts` → RPC `registrar_evento` → `metricas_diarias`): un contador por día · tipo · personaje
  (`escaneo_qr`, `ficha_vista`, `compra_abierta`, `pedido_whatsapp`), sin usuario, IP ni cookie; una vez por pestaña y solo en
  producción. La RPC es pública → cifras orientativas (cualquiera puede inflarlas; tope de 300 filas al día).
  `/privacidad` lo declara: si se cuenta algo más, actualizarla.
- SQL en `supabase/panel-gestion.sql` (idempotente).

### Contacto por WhatsApp — precios visibles, sin carrito ★ (2026-10-26, precios 2026-10-27)
No hay carrito ni pago en el sitio (la rama `feat/tienda-fase-1` con carrito se descartó). Para conseguir un imán:
**"Conseguir imanes"** (modo compra de `/personajes`) → WhatsApp con el pedido ya escrito.
- **Precios** (decisión del autor, 2026-10-27, `lib/contacto/precios.ts`): $4 por imán, promo 3 × $10, colección
  completa 6 × $20. `cotizar(n)` arma el mejor precio (colecciones de 6 → grupos de 3 → sueltos): 4 = $14, 5 = $18.
- **/contacto se fusionó dentro de `/personajes` (2026-10-28)** — `PersonajesColeccion.tsx`, una sola ventana con
  dos modos sobre los mismos círculos del reverso de la tarjeta (opción 3 del lienzo de diseño):
  **Colección** (por defecto: cada círculo abre la ficha, los guardados con anillo dorado + ✓) y **Compra** (botón
  fijo abajo "Conseguir imanes" → el **proceso de compra por pasos**, abajo). `?comprar=1`,
  `?personaje=<slug>` o `?personajes=a,b` abren en compra. `/es/contacto` y `/en/contact` → 308 a
  `/personajes?comprar=1` (`next.config.ts`); se borraron la página, `FormularioContacto` y `EscribenosPersonaje`, y
  "Escríbenos" salió del navbar (el footer lleva "Consigue tus imanes"). Lo de abajo describe el flujo, ahora dentro
  del modo compra.
- Antes, `/contacto` (`FormularioContacto`): se eligen personajes con el nombre y el ícono de línea del reverso de la
  tarjeta (`tarjeta.icono` sobre la placa crema, como `CirculoColeccion`; botón "Elegir los 6");
  al elegir aparece `ResumenPedido` con total, precio tachado y sello animado al llegar a 3 y a 6 (chispas, apagadas
  con `prefers-reduced-motion`). `?personaje=<slug>` lo marca; se lee con `window.location` (página SSG). La sección
  "Qué te interesa" (imán / colección / figura grande) se retiró: la figura grande ya no se ofrece en la web.
- Mensajes (`lib/contacto/whatsapp.ts`): `armarMensajeEnvio` (pedido + plantilla Ciudad/Dirección/Teléfono) y
  `armarMensajeRetiro` (pedido para pasar al mercado). Tono natural: "¡Hola Nunna! Soy {nombre}." con el nombre de
  la cuenta de Google (`user_metadata.full_name`/`name`; con nombre no se pide "Nombre:" en la plantilla); con
  enlace mágico no hay nombre → "Te escribo desde mi cuenta {correo}." Precio: "Serían 3 imanes con la promo
  3 × $10: $10 más el envío." (retiro: "… $10 en total.").
- **Proceso de compra por pasos** ★ (decisión del autor, 2026-10-29): en el modo compra se ve **un paso a la vez**, con
  indicador real (los pasos hechos se pueden tocar) y una barra fija abajo con **Atrás + la acción del paso**:
  1. **Elige** — los círculos ("+ Elegir"/"✓ Elegido", candado en los que no tienes, "Elegir los 6"). Acción:
     "Continuar · n imanes · $X" (deshabilitada sin elegidos). Atrás = volver a la colección.
  2. **Pedido** — chips de los elegidos (quitar con ×, "+ Agregar más" vuelve al paso 1) + `ResumenPedido` (promos).
  3. **Entrega** (`PasoEntrega`) — se elige **una**: Envío a todo Ecuador (los datos se completan en el mensaje de
     WhatsApp) o Retiro en Quito (al elegirlo se despliega `MapaRetiro` + locales/horario + "Cómo llegar"). Pago en
     línea se ve como "Próximamente", no seleccionable. "Continuar" deshabilitado hasta elegir.
  4. **Enviar** (`PasoEnviar`) — resumen: personajes, total (+ "más el envío" o "sin envío"), entrega y a nombre de
     quién, con "Cambiar" para volver al paso. Acción: **"Enviar por WhatsApp"** con el mensaje de la entrega elegida
     o, sin sesión (Supabase activo), **"Inicia sesión para enviar"** → `LoginModal` con `redirectPath`
     `/personajes?comprar=1&personajes=a,b&entrega=…&paso=4`: al volver se cae otra vez en "Enviar" con todo elegido.
     Solo aquí se pide sesión; elegir y armar el pedido no la necesita. Sin número de WhatsApp: "muy pronto".
  `EntregaContacto` (las tres tarjetas a la vez, cada una con su botón) se borró.
- "Escríbenos" aparece solo para quien **no tiene guardado** al personaje: ficha (tarjeta de escaneo, oculto si
  llegó por QR) y la vitrina de `/mis-personajes`. Ambos usan `hrefContacto(slug)` → `/personajes?personaje=<slug>`
  (modo compra con el personaje ya elegido). En `/personajes` el candado aparece solo en modo compra.
- **No reintroducir** carrito ni botones "Comprar" sin una decisión explícita del autor.

### `/pases` — ventana única de tres vistas ★ (2026-10-13)
Reemplaza al explorador con scroll (mapa + secciones Recorrido/Calendario/Información apiladas). Las
secciones de más abajo que describen `ProvinciaDetalle`, `RecorridosProvincia`,
`RecorridoProvinciaSection`, `CalendarioGrid` y `/pases/[slug]` son **registro histórico**: todos esos
archivos se borraron.
- **Una ventana fija, sin scroll de página** (`PasesExplorador`): `h-[calc(100dvh-4rem)]`, con
  `overflow:hidden` en `html`/`body` mientras no se recorre un pase y `data-lenis-prevent` en el
  contenedor (si no, Lenis mueve el scroll por programa aunque `overflow` esté oculto). El footer queda
  fuera de alcance en las vistas 1 y 2. Las vistas se relevan por transición (`AnimatePresence`):
  1. **País** — mapa a la izquierda (arriba en móvil) + índice de provincias a la derecha (abajo).
  2. **Provincia** — el mismo mapa hace zoom a la ciudad y dibuja las rutas trazadas, cada una de un
     color (`colorParaRuta`); al lado, una tarjeta por pase con fecha · ciudad · tipo (ahí se fundieron
     Calendario e Información). Pasar por una tarjeta resalta su ruta. Los pases **sin ruta trazada salen
     apagados** con "Próximamente" y no se puede entrar. Orden: primero los recorribles, luego por fecha.
     **Máximo 15 pases por provincia** (5 desde 2026-10-19; 10 desde 2026-11-17 y **15 desde 2026-12-29**, cuando Chimborazo llegó a 10 y a 15
     recorridos — `limitarPasesPorProvincia` en `provincias.service.ts`,
     aplicado en `pases/page.tsx`): ganan los que tienen más registros — ruta verificada > ruta de
     referencia > personaje > afiche; a igual peso, por fecha. El conteo de la tarjeta ya sale recortado.
  3. **Pase** — `RecorridoScrollytelling` ("Un pase, un camino"). **Es la única vista que usa el
     scroll** (decisión del autor: el recorrido avanza con el scroll, como antes). Se sale con el botón
     "‹ Pases en {provincia}" (`onVolver`), también en el panel de cierre.
- **`MapaEcuador`**: `interactive: false` (no se puede mover; la cámara solo la mueve la app). Solo se
  dibujan **y encuadran** las provincias con pases (`filter` por slug — `feature-state` no sirve en un
  filtro). Estados: `resaltada` (hover, vista país) y `enfocada` (provincia abierta: relleno casi
  transparente para dejar ver las calles). Cámara de provincia = bounds de sus rutas (`maxZoom 15`), o la
  provincia entera si no tiene ninguna. Queda **montado y oculto** (`hidden`) durante la vista 3; un
  `ResizeObserver` hace `resize()` + re-encuadre al volver.
  - ⚠ Al re-mostrar un marcador de provincia hay que poner `display:"flex"`, no `""`: vaciarlo borra el
    `display:flex` inline y el punto (un `span`) pierde su tamaño — bug que ya existía.
  - ⚠ Con `interactive:false` la atribución compacta nunca se pliega sola (MapLibre la pliega al primer
    arrastre): se le quita `maplibregl-compact-show` a mano en `load`. Sigue accesible en su botón ⓘ.
- **`ListaPaginada`**: sin scroll interno. Mide el alto disponible (`ResizeObserver`), muestra los
  elementos que caben y pasa de grupo con flechas ‹ › (decisión del autor). Alto de tarjeta fijo.
- **Mismo diseño en las tres vistas** (2026-10-13, segunda pasada): mapa 55 % a la izquierda (40dvh arriba en
  móvil) + panel a la derecha, las medidas de `RecorridoScrollytelling`. La ventana es `fixed` bajo el
  header; el recorrido se monta encima (`relative z-10`) y la ventana queda `invisible`, no desmontada.
- **Transición provincia → pase en dos tiempos**: (1) `entrando` — el mapa se cierra sobre la ruta elegida
  (`rutaEnfocada`, mismo padding que usa el recorrido) y el panel anuncia el pase con la tipografía de la
  tarjeta inicial del recorrido; (2) a los 800 ms se monta el recorrido en opacidad 0 y se funde solo
  cuando su mapa avisa que pintó (`onMapaListo`, respaldo a los 2,5 s). Solo opacidad: un `transform` en
  un ancestro rompería el `sticky`.
- **Cada foto es un paso del recorrido** (2026-10-19): ya no hay pausas con el punto quieto. Las fotos de
  una parada se reparten entre ella y la siguiente (`construirPasos`), así cada cambio de foto —también
  dentro de la misma parada— hace avanzar el punto rojo. El scroll se reparte por igual entre "nudos"
  (inicio · cada foto · fin de ruta · cierre, `nudosDe`/`enLinea`): cada foto dura lo mismo aunque las
  calles midan distinto. Altura = `100 + 50vh × tramos`. El `progress` de cada parada se **recalcula**
  proyectando su `coord` sobre la ruta (`alinearARuta`): el del JSON era aproximado y la parada se encendía
  antes de que llegara el punto. El JSON no se tocó (el recorrido 3D de `/mis-personajes` lo sigue usando).
- **Paradas = fotos en el mapa, sin números**: marcadores DOM `.wp-punto` (estilos en `styles/globals.css`)
  con `data-estado`: `inicio` (fotos grandes flotando antes de empezar) · `pendiente` (punto gris que
  titila) · `activa` (grande, ondas + destello al cambiar de foto) · `visitada` (pequeña, apagada) ·
  `final`. El tamaño va en la propiedad `scale` para que las animaciones usen `translate` sin pisarlo.
  ⚠ `images.unoptimized: true` en `next.config.ts`: no usar URLs `/_next/image` (dan 404); el punto usa el
  mismo archivo que el panel.
- **Panel con la foto a pantalla completa**: inicio = mosaico grande de las fotos del pase + ficha breve;
  parada = foto (Ken Burns) + calle + leyenda + "Ver ficha"; barra de progreso por foto arriba (agrupada
  por parada). Se retiró la línea de tiempo con los nombres de los personajes y el título grande sobre el
  mapa (tapaba las fotos).
- **Cierre del pase**: bloque "Cuándo es" (fecha · horario, ciudad · tipo y, en escritorio, la
  descripción del calendario) + **2 pases sugeridos** (primero de la misma provincia; si no alcanzan,
  de otras — elegirlos cambia de provincia) + volver.
- **Volver también es una transición**: de pase a provincia el recorrido se desvanece (`saliendo`) sobre la
  ventana, y al desmontarse el mapa se abre de la ruta a todas las rutas; los paneles llevan `sentido`
  (1 avanza y entra por la derecha, −1 vuelve y entra por la izquierda) vía `AnimatePresence custom`.
- **La vista país ya no muestra el mapa** (2026-10-13, tercera pasada): es una capa a ventana completa
  (`absolute inset-0 z-10`, opaca) con el índice de `ProvinciaCard` en 3×2 (2×3 en móvil; las filas se
  estiran con `maxItemHeight`). El mapa sigue montado debajo, encuadrado en el país: al elegir provincia la
  capa se disuelve y aparece el mapa ya volando hacia ella. Por eso `MapaEcuador` perdió los marcadores de
  provincia y el estado de hover (`resaltada`) — nadie los veía.
- **Saltar de un pase a otro** (sugeridos del cierre; el selector "Cambia de pase" de la cabecera se quitó) pasa por `cambiarDePase`:
  sale el recorrido actual (`saliendo`), y `cerrarPase` encadena `entrarAPase` del nuevo — el mapa viaja
  de una ruta a la otra, incluso entre provincias. El recorrido lleva `key={paseSlug}`.
- **Índice del país = `ProvinciaCard`**: tarjeta con la **silueta SVG de la provincia** (sale de
  `provincias.geo.json`, la tienen las 24) + región, nº de pases y próxima fecha; si hay una foto real de
  pase va de fondo atenuada (`fotosProvincia`, calculado en `pases/page.tsx` — hoy solo Chimborazo y
  Pichincha; las `imagenPortada` de `pases.json` son afiches de ruta y no sirven). Encima, un resumen
  (provincias · pases · próxima fiesta). La "próxima" depende de la fecha del visitante: se calcula tras
  montar (`hoy`), nunca en SSG. `ListaPaginada` hace entrar sus elementos escalonados.
- **Sin footer en `/pases`**: `FooterSegunRuta` (`components/layout`) lo omite por pathname.
- **`/pases/[slug]` se retiró** (redirect 308 a `/pases` en `next.config.ts`, es y en). No hay URL por
  provincia ni por pase: el estado vive en `useState`.

### Celular por secciones, sin scroll — `SeccionesMovil` ★ (2026-12-30)
Decisión del autor: en el celular (< 768 px) el **inicio**, la **ficha** y las páginas de abajo no se desplazan; se ve una sección a la vez y cada gesto
funde a la siguiente, como los pasos de "Cómo funciona". En escritorio todo sigue igual (los `div` quedan sin estilos).
- `components/ui/SeccionesMovil.tsx` (lógica pura y tests en `lib/secciones-movil.ts`): recibe `secciones[]` (`pasos` si la sección trae
  varios, `completa` si llena la pantalla, `fundidoPropio` si ya anima sus pasos) y `pie`. El HTML del servidor es el de escritorio,
  completo (SEO); el modo se activa al montar.
- Una sección que necesita saber en qué paso está usa `useSeccionMovil()` (`null` con scroll normal). Lo que dependía del scroll
  (la cita, la historia) se anima al abrirse. Estilos solo para este modo: variante de Tailwind `secciones:`.
- Si algo no cabe, se desplaza por dentro y en el borde el gesto siguiente cambia de sección. "Atrás" retoma la sección (`history.state`).
- ⚠ Las secciones inactivas van con `display: none`: toda ventana o aviso que nazca dentro de una debe pintarse con `EnBody`.
- También van así `/personajes` (los círculos de 6 en 6; cada paso de la compra es una pantalla y se avanza con su botón, no con el
  gesto), `/mis-personajes` (estandarte + parada 1, luego de dos en dos, plaza y logros) y `/sobre`. Con scroll quedan `/privacidad` y
  `/login`; `/pases` ya era una ventana fija.
- Props para páginas con acción fija: `barra` (va sobre los puntos) y `clave` (al cambiar, vuelve a la primera sección).
- **Menú ☰ único en el celular** (2026-12-30): con sesión incluye "Mis personajes", la cuenta y "Cerrar sesión"; sin sesión no aparecen.
  `CuentaMenu` (ícono de persona) queda solo en escritorio. El candado de ingreso sigue junto al ☰ cuando no hay sesión.

### Escenas ancladas al scroll — "un gesto = un paso" ★ (2026-10-22)
`lib/scroll-por-pasos.ts` (`usePasosAnclados`). Las escenas que cambian según el progreso de una pista alta con
escena `sticky` — **Historia** de la ficha (`HistoriaPresentacion`), **"Cómo funciona"** del inicio (escritorio,
`ProductoSection`) y el **recorrido de `/pases`** (`RecorridoScrollytelling`) — se saltaban pasos con un scroll
rápido (fling, trackpad): el paso visible era solo "cuánto de la pista recorriste".
- Cada paso tiene un **ancla** (progreso 0–1, mismo cálculo que la escena: −top / (alto − ventana)). El scroll del
  usuario no cruza más de un ancla por gesto: si lo intenta, se **frena** en la siguiente (`lenis.scrollTo(…,
  {immediate})` — corta también la animación de Lenis) y el freno se mantiene el resto del gesto (inercia de la
  rueda tragada en captura antes de que la vea Lenis; arrastre del dedo con `preventDefault`; momentum corregido
  hasta que pare). Gesto nuevo = rueda tras 200 ms de pausa o con empuje creciente, o dedo en la pantalla.
- Antes del primer paso y después del último la página se mueve normal.
- Solo frena scroll del usuario (rueda, arrastre, flechas/espacio/AvPág en los últimos 2,5 s). Clic, barra de
  scroll, Inicio/Fin y saltos por programa (`irAPaso` del recorrido, `scrollTo`) pasan sin frenar.
- `LenisProvider` expone `getLenis()` para esto.
- ⚠ "Sin input" es `-Infinity`, no `0` (fix 2026-10-26): `performance.now()` arranca en 0 al cargar, así que con 0
  el scroll restaurado por el navegador (recarga a media ficha) en los primeros 2,5 s se frenaba como si fuera
  del usuario y devolvía la página a la Historia.
- Para una escena nueva: `usePasosAnclados(trackRef, anclasDeEscenas(n))` si cambia con `floor(progreso · n)`.
- ⚠ Probado con Playwright (rueda con inercia + gesto táctil con fling de Chromium); **falta confirmarlo en un
  iPhone real** — en iOS el momentum podría pelear con el `scrollTo` del freno.

### `PersonajesLibro` — estantería horizontal de "lomos" (2026-09-18, fix 2026-09-21)
`modules/personajes/components/PersonajesLibro.tsx`. Una fila con los 6 personajes como lomos de libro:
los colapsados muestran solo el nombre en vertical (`writing-mode: vertical-rl`, mín. 44 px); el **activo** se
ensancha y revela retrato/foto + leyenda + CTA. Se monta en 3 sitios: `/personajes`, cross-sell al pie de la
ficha (`otrosPersonajes`) y `/mis-personajes` (`ColeccionClient`). Sustituye a `PersonajesGrid`,
`PersonajeCard` y `PersonajesEscenario`.
- **El ancho anima con una sola transición CSS de `flex-grow`** (no `layout`/`height:auto` de framer-motion):
  las 6 columnas se mueven sincronizadas y sin saltos; el contenido aparece con delay para que "se abra" antes.
- **Autoplay** cada 4200 ms (`autoAdvanceMs`, 0 lo apaga); se pausa con cualquier interacción y con
  `prefers-reduced-motion` queda apagado.
- **Bloqueo resuelto dentro del componente** vía `useColeccion()` (`gatingActive && ready && !coleccion.has(slug)`)
  — no lo calcula cada página. Bloqueado → CTA "Desbloquear" a `/desbloquear/[slug]`; si no, "Ver ficha".
- **Modelo de interacción:** lomo inactivo → expande; lomo activo → navega (`router.push`). En escritorio, pasar el
  mouse ya lo activa, así que hover + clic navega.
- ⚠ **Hover y foco NO deben activar en táctil.** Un toque dispara `mouseenter` emulado y `focus` (el lomo es un
  `div` con `tabIndex=0`) **antes** del `click`; si esos handlers hacen `setActiveIdx(i)`, el `click` ya ve el
  lomo como activo y **navega en el primer toque** en vez de expandir (bug real, verificado con Playwright, los 5
  lomos inactivos). Por eso: `onPointerEnter` solo con `e.pointerType === "mouse"` y `onFocus` solo si
  `e.currentTarget.matches(":focus-visible")` (teclado). No volver a `onMouseEnter`. Para probarlo hay que
  emular táctil de verdad (`isMobile: true, hasTouch: true` + `tap()`); `click()`/`hover()` en escritorio no lo
  reproducen.
- **Foto del lomo activo:** móvil (< `sm`) → `imagenPortada` con `object-top` (el lomo activo es casi cuadrado,
  ~110 px de ancho a 390 px de viewport). Desde `sm` → `imagenGrupo` (landscape de los 4 imanes) con `object-top`;
  si falta, retrato con `object-[50%_18%]`. Con un retrato en un lomo ancho y bajo solo se veía un borde.
- **CTA responsive:** en móvil compacto (`px-2.5 py-1.5 text-[11px]`, contenedor `p-3`) porque el lomo activo mide
  ~110 px y un botón más grande se recortaba (91 px medidos en 110); desde `sm` grande (`px-6 py-3 text-base`).
- Prop `PersonajeLibroItem.imagenGrupo` viene de `PersonajeListItem` (`packages/types`) y de `PersonajeLite`
  (`/mis-personajes`), que también gana `leyenda`.

### `output: "standalone"` — reintroducido con fix (2026-07-12, PR #47)
**Activo en producción.** El intento original (PR #44, 2026-07-11) causó 502 + crash-loop en Railway y se
revirtió (`abbff05`) sin diagnosticar la causa. Investigado el 2026-07-12 con `railway logs <deployment-id> -d`
sobre el deploy fallido (`97703ef3…`): el server arrancaba limpio (`✓ Ready in ~340ms`, sin errores) pero
Railway lo mataba cada **~8-9 minutos** (`Stopping Container` → `ELIFECYCLE Command failed` → reinicio,
en loop). Causa raíz: `Local`/`Network` en los logs mostraban el **mismo hostname literal del contenedor**
(`d43c7c3d0337`) en vez de `localhost`/`0.0.0.0` — el `server.js` standalone de Next hace
`hostname = process.env.HOSTNAME || "0.0.0.0"`, y Docker setea `HOSTNAME` al ID del contenedor en **todo**
contenedor por defecto. El server quedaba escuchando solo en esa interfaz, inalcanzable para el healthcheck
externo de Railway → nunca pasaba a "healthy" → crash-loop hasta que Railway se rendía. Es un gotcha conocido
de Next standalone en cualquier PaaS basado en Docker, no algo específico de esta app.

**Fix:** forzar `HOSTNAME=0.0.0.0` explícito en el comando de arranque (`apps/web/package.json` → `start`):
```
"start": "PORT=${PORT:-3000} HOSTNAME=0.0.0.0 node .next/standalone/apps/web/server.js"
```
Verificado local (reproducido el bug con `HOSTNAME=<id-fake>` → conexión rechazada; confirmado el fix con
`HOSTNAME=0.0.0.0` → `Network: 0.0.0.0`, curl 200) y en producción (`railway logs` sin patrón de crash-loop,
`deployment list` en `SUCCESS`, curl 200 en `/api/health` y rutas reales vía `https://nunna-ecu.com`).
Reduce el footprint de memoria: ~384MB en 3 procesos Node (`next start` vía 2 capas de pnpm) → ~156MB en 1
solo proceso. **Si se toca el start command de Railway de nuevo, no quitar `HOSTNAME=0.0.0.0`** — sin él
vuelve el crash-loop, aunque el build y el arranque local se vean perfectos.

### QR único por personaje + ficha abierta + guardado opcional ★ (2026-10-06)
Reemplaza al desbloqueo por código (sección siguiente, que queda como historia). Plan completo:
`docs/PLAN-QR-UNICO.md`.
- **Un QR por personaje**: `https://nunna-ecu.com/es/personajes/<slug>?origen=qr` (`scripts/generate-qr.mjs`).
  Sin código. Las tarjetas viejas (URL sin marcador) siguen abriendo la ficha, pero no ofrecen guardar.
- **La ficha es abierta para todos**: Despertar y Anatomía se renderizan siempre (el Recorrido 3D se retiró
  el 2026-10-13; también en
  SSR). Se borraron `GatedPageRedirect`, `HeroGated`, `AnatomiaGated`, `PaseInmersivoGated`,
  `/desbloquear/[slug]` (redirect 308 a la ficha en `next.config.ts`), `DesbloquearForm`, `seed-codes.mjs`.
- **Llegada por QR** (`lib/qr-origen.ts`): `useLlegadaPorQr` lee `?origen=qr` con `window.location` (no
  `useSearchParams` → la ficha sigue SSG), guarda `nunna:qr:<slug>` en localStorage (vigencia 24 h) y quita
  **solo** el query param con `replaceState` — el `#hash` se conserva porque ahí llegan los tokens de
  Supabase al volver del login. ⚠ Es una marca client-side: quien conozca `?origen=qr` puede guardar sin el
  imán (limitación aceptada por el autor).
- **Guardar** (`modules/coleccion/components/GuardarPersonaje.tsx`):
  - `CentinelaGuardar` (antes del cross-sell) emite `nunna:fin-ficha` cada vez que entra en pantalla →
    modal "Guarda a {nombre}" si: Supabase activo, sin sesión, llegada QR vigente, no guardado, no descartado.
    "Ahora no" lo descarta hasta el próximo escaneo (queda un enlace discreto junto al sello para reabrir).
  - **Auto-guardado**: sesión + llegada QR vigente + no guardado → `guardarPersonaje(slug)` (RPC
    `save_personaje`). Cubre "escaneo con sesión" y "vuelta del login": el `redirectTo` de Google y del
    enlace mágico es la ficha con `?origen=qr`, así funciona aunque el correo se abra en otro dispositivo.
    **Reintentos + aviso (2026-11-12):** ante `error` o `not_authenticated` (JWT recién emitido que aún no
    valida tras el login) reintenta a los 1,5 s y 4 s (`REINTENTOS_MS`); si aun así falla, aviso fijo abajo
    (`role="alert"`, "Intentar de nuevo") y, si se cierra, un enlace junto al sello. Antes el fallo era
    silencioso. Test: `GuardarPersonaje.test.tsx`.
  - Tras guardar: `DespertarAnimation` → tarjeta de éxito → certificado del personaje
    (`CertificadoColeccion` con `tipo: "personaje"`). Si ya está guardado: sello en la ficha.
- **Modal con 3 opciones** (2026-10-21): Google · "Continuar con correo" · "Ahora no, leer la ficha". El campo
    de correo y "Enviar enlace" solo aparecen al elegir el correo (`AuthOpciones correoPlegado`; sin Google activo
    el formulario sale directo). `/login` no cambia.
  - **Escanear desde la ficha** (2026-10-21): quien llega sin `?origen=qr` (desde la web, o la marca venció) y no
    tiene al personaje ve "¿Tienes el imán de {nombre}? · Escanear QR" (`EscanerQr.tsx`, `html5-qrcode` en carga
    diferida, cámara trasera). QR de este personaje → `marcarEscaneo()` (misma marca de 24 h) → animación →
    el mismo modal (o auto-guardado si hay sesión). QR de otro personaje → abre su ficha con `?origen=qr`.
    Acepta también tarjetas viejas sin marcador. Probado con Playwright + cámara falsa con el QR real.
    **Ubicación (2026-10-26):** la tarjeta va entre la Anatomía y "En el pase" (`RanuraEscanear` en
    `PersonajeVisualSection`); `GuardarPersonaje` la pinta ahí por portal, así el estado sigue en un solo lugar.
    ⚠ **Permiso de cámara denegado tumbaba la ficha** ("Application error", bug real en producción): `stop()` de
    html5-qrcode lanza de forma síncrona si la cámara no arrancó, y ese throw en la limpieza del efecto rompía
    React. Ahora `apagar()` solo llama `stop()` si `isScanning` y va en try/catch. Además la librería no rechaza
    con el `DOMException` sino con un texto ("Error getting userMedia, error = NotAllowedError…") —
    `tipoErrorCamara()` lo clasifica (salía siempre el error genérico). El error trae "Intentar de nuevo".
- **Cuenta**: `AuthOpciones` (Google + enlace mágico), compartido por el modal y `/login`. El botón de Google
  solo aparece con `NEXT_PUBLIC_AUTH_GOOGLE=1` (requiere el proveedor Google activo en Supabase Auth).
- **Supabase**: `user_unlocks` se conserva (la colección); RPC nueva `save_personaje(p_slug)` (SECURITY
  DEFINER, solo `authenticated`, valida formato del slug). `count_collectors` sin cambios. `unlock_codes` y
  sus RPC se retiraron el 2026-11-14 (la tabla quedó renombrada `unlock_codes_archivo`). Ver `supabase/schema.sql`.
- `ColeccionProvider`: `gatingActive` → `authActiva`; `useDesbloqueo` → `useEnColeccion`; fuera
  `redeemCode`/`checkCode*`; nuevos `guardarPersonaje`, `signInWithGoogle`, `buildRedirectUrl`.
- `PersonajesLibro`: todos los lomos llevan a la ficha; los guardados muestran "✓ En tu colección".

### Desbloqueo de imanes + colección sincronizada (desplegado 2026-06-28) — ⚠ RETIRADO 2026-10-06
> Reemplazado por "QR único por personaje" (arriba). Lo que sigue es registro histórico.
Convierte la compra física en una experiencia que **sube de nivel**: cada tarjeta trae un **código de 6
caracteres** impreso debajo; al canjearlo, el personaje entra a la **colección sincronizada por cuenta** del
usuario y su ficha desbloquea la experiencia inmersiva. Branch: `feature/desbloqueo-coleccion-imanes`.
- **La URL del QR no cambia** (`/[locale]/personajes/[slug]` — contrato de URL intacto), pero desde
  2026-06-29 **la ficha es gated** (decisión del autor, ratificada 2026-07-01): el visitante sin el
  personaje en su colección es redirigido client-side a `/desbloquear/[slug]` (`GatedPageRedirect`),
  que conserva el contexto del personaje escaneado. La **única llave de desbloqueo es el código de 6
  caracteres** (vía accesible: se escribe a mano, sin cámara).
  ⚠ Limitación conocida: el gating es client-side sobre HTML SSG — el contenido narrativo viaja en el
  HTML (view-source lo revela) y hay un flash breve de la ficha antes del redirect. Si se quiere un
  teaser real, hay que partir la ficha en secciones client gated (pendiente, ver docs/PLAN-V3.md A5).
- **⚠ Enciende Supabase en producción** (auth + colección). Se aparta del principio "todo estático / sin
  backend"; es el costo de la sincronización entre dispositivos (decisión explícita del autor). El sitio
  **sigue siendo SSG**: Supabase solo entra en runtime para auth y colección; el contenido sigue en JSON.
- **Backend** (`supabase/schema.sql`, aplicar a mano en el proyecto Supabase):
  - `unlock_codes` (catálogo de códigos; **sin policies RLS de lectura** → nunca se exponen al cliente).
  - `user_unlocks` (colección por usuario; RLS: cada quien lee solo la suya).
  - RPC `redeem_code(p_code, p_expected_slug default null)` `SECURITY DEFINER` → canje atómico (un solo
    `UPDATE ... WHERE redeemed_by IS NULL`); devuelve status tipado: `ok` / `invalid` / `wrong_character` /
    `already_yours` / `already_redeemed_by_other` / `not_authenticated`. **Toda validación es server-side.**
    ⚠ **Validación por personaje (2026-07-04):** si `p_expected_slug` no es null y el código pertenece a
    OTRO personaje, devuelve `wrong_character` sin canjear (cada personaje solo acepta sus propios códigos).
    `check_code_valid(p_code, p_expected_slug default null)` acepta el mismo parámetro opcional. La firma
    de ambas RPC cambió → el schema hace `drop function` de las versiones de 1 argumento antes de recrear.
    **Re-aplicar `supabase/schema.sql` a mano tras este cambio.** Backward-compatible: `/desbloquear`
    genérico (sin slug) pasa null y canjea el personaje que traiga el código.
- **Siembra de códigos:** `scripts/seed-codes.mjs` genera códigos únicos de 6 caracteres (alfabeto sin
  ambiguos: sin `I/L/O/0/1`) por personaje e imprime un CSV `code,personaje_slug` para imprenta. Resuelve
  `@supabase/supabase-js` vía `createRequire` anclado a `apps/web` (la dep no está en la raíz del workspace).
  `node --env-file=.env.local scripts/seed-codes.mjs --count 20 --batch lote-1 > codes.csv` (`--dry-run` para
  solo el CSV, sin tocar la DB).
- **Cliente/estado:** `lib/supabase/client.ts` (degrada a `supabase=null` si faltan envs) +
  `components/auth/ColeccionProvider.tsx` (`useColeccion()`, `useDesbloqueo(slug)`), montado en `layout.tsx`
  dentro de `NextIntlClientProvider`. Cache en `localStorage` (`nunna:coleccion`) para hidratar sin parpadeo.
  Auth: **magic-link** por email (`signInWithOtp`), sin contraseñas. El código viaja de dos formas
  redundantes hacia el regreso del enlace: (1) en la propia URL del `emailRedirectTo` como
  `?unlock_code=` — sobrevive aunque el correo se abra en **otro navegador o dispositivo** — y (2) en
  `localStorage` (`nunna:pending_code`) como respaldo same-device. El **formulario**
  (`DesbloquearForm.tsx`) prioriza el query param sobre localStorage y lo canjea al volver del enlace
  (no el provider, para mostrar el resultado). Supabase solo limpia el `#hash` de tokens al procesar el
  magic-link (flujo implicit, confirmado en `auth-js`), nunca el query string, así que `?unlock_code=`
  llega intacto. ⚠ **Fix 2026-07-03**: antes el código *solo* vivía en localStorage — si la persona
  llenaba el formulario en un dispositivo y abría el correo en otro (frecuente), el auto-canje nunca
  disparaba y quedaba varada en el paso 1 (pantalla de código) sin ningún mensaje de error. Ver tests
  `signInWithEmail` en `ColeccionProvider.test.tsx`.
  ⚠ **Fix 2026-07-04 (redirección + robustez):** en un canje exitoso (`ok`/`already_yours`) el formulario
  **redirige directo a `/personajes/[slug]`** (`router.replace`) en vez de mostrar una pantalla de éxito
  estática — el usuario aterriza en la ficha inmersiva tras el enlace. `redeemCode` ya añadió el slug a la
  colección local, así que `GatedPageRedirect` no rebota. Las pantallas `success`/`already_yours` quedan
  solo como fallback (canje sin slug, no debería ocurrir). Además el auto-canje **reintenta** ante un
  `not_authenticated` transitorio (ventana breve tras el clic donde la sesión existe pero `getUser()` aún
  no valida el JWT nuevo) en vez de caer a la fase "email" mostrando el código.
- **Gating de la ficha (degradación segura):** `HeroGated` y `AnatomiaGated` reemplazan a
  `HeroDespertar`/`AnatomiaSection` directos. Lógica vía `useDesbloqueo(slug)`:
  - Sin `experiencia` → `ParallaxHero` (igual que siempre).
  - **Si Supabase no está configurado** (`gatingActive=false`) → muestra la experiencia inmersiva como hoy
    (no rompe nada en builds sin envs). **En Railway hay que poner las envs o el gating queda apagado.**
  - `experiencia` + desbloqueado → `HeroDespertar` + `AnatomiaSection`.
  - `experiencia` + bloqueado → `ParallaxHero` (teaser) + CTA a `/desbloquear`; Anatomía oculta (no duplica CTA).
  - **SSR-safe:** hasta `resolved` (mounted && ready) se renderiza el teaser, igual en server y primer paint
    del cliente → sin mismatch de hidratación.
- **Rutas nuevas** (`i18n/routing.ts`): `/desbloquear` y `/mis-personajes` (qu **tentativo**). La pestaña
  "Mis personajes" en el `Header` aparece **condicional** cuando `coleccion.size > 0` (mantiene 1 fila).
- **Logros derivados, no almacenados:** `/mis-personajes` calcula insignias cruzando la colección con el
  campo `origen` de `personajes.json` (completar un origen, juntar los 9). Progreso con barra.
- **i18n:** namespaces nuevos `desbloquear` / `coleccion` / `logros` + `nav.mis_personajes` en es/qu/en
  (kichwa **tentativo**, revisar con hablante nativo).
- **Despliegue completado (2026-06-28):** schema SQL aplicado en Supabase, lote-1 de códigos sembrado,
  `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` configuradas en Railway, URL de producción
  (`https://nunnaec-production.up.railway.app/**`) permitida como redirect del magic-link en Supabase Auth.

### Email del magic-link — Resend como SMTP custom (2026-08-13)
El correo del magic-link (`ColeccionProvider.signInWithEmail`) salía por el SMTP compartido de
Supabase: rate-limit bajo, mala reputación de IP (caía en spam) y sin branding. Se resuelve
configurando **Resend como SMTP custom de Supabase Auth** — sin tocar el flujo de código
(`signInWithOtp({ email, options: { emailRedirectTo } })` sigue igual, `?unlock_code=` en la URL
sigue igual). Runbook completo, plantillas HTML con la paleta de Nunna y el payload de la
Management API: `supabase/RESEND-SETUP.md` + `supabase/email-templates/`.
- **Por qué SMTP custom y no un Send Email Hook** (Edge Function que reemplaza el envío entero):
  el hook da más control (React Email, multi-proveedor, headers custom) a cambio de más piezas
  (firma de webhook, secretos de Edge Function). El SMTP custom ya cubre lo que hacía falta —
  branding completo vía las plantillas de Auth del dashboard. Migrar a un hook solo si aparece una
  necesidad real que el SMTP no pueda dar (fallback entre proveedores, adjuntos, etc.).
- **Plantillas**: `magic-link.html` (uso normal) + `confirm-signup.html` (algunas versiones de
  Supabase la disparan en vez de "Magic Link" para el primer correo de una cuenta que nunca
  existió — mismo flujo passwordless). Ambas usan `{{ .ConfirmationURL }}` — coincide con el flujo
  actual del cliente; no migrar a la variante `{{ .TokenHash }}` sin also cambiar
  `ColeccionProvider`/`DesbloquearForm`.
- **Dominio**: el sender es `no-reply@nunna-ecu.com`, verificado en Resend (SPF/DKIM en el DNS de
  `nunna-ecu.com`, gestionado donde vive el dominio — no en Railway).
- ⚠ Requiere que el dominio esté verificado en Resend y las credenciales SMTP cargadas en el
  dashboard de Supabase (`NunnaDB`, `dhhesajpexcyainibwvl`) — pasos manuales fuera del repo, ver el
  runbook. Sin ese paso, el gating sigue funcionando igual (cae al SMTP default de Supabase).

### Experiencia inmersiva v2 — hero "Despertar" (2026-06-22)
Rediseño de la ficha `/personajes/[slug]` (destino del QR) hacia scrollytelling inmersivo
(plan de 12 fases del autor). **Fase 1 implementada**; el resto pendiente.
- **Una sola ruta, mejora progresiva.** La v2 vive en la **misma** ruta del QR (no `/experiencia/[slug]`)
  para no romper el contrato de URL de los imanes impresos. Se activa por personaje, no globalmente.
- **Flag por datos:** campo `experiencia: true` en `personajes.json` → la ficha renderiza `HeroDespertar`;
  si es `false`/ausente cae al `ParallaxHero` original (degradación limpia para los personajes sin imágenes).
  Campos nuevos en `@seres-del-pase/types` (`experiencia`, `audioAmbiente`) y mapeados en `personajes.service.ts`.
- **Stack:** `framer-motion` + Lenis (ya instalados). **No se agregó GSAP** — choca con el monorepo
  (Turbopack ya desactivado por `typedRoutes`) y hoy nada lo justifica.
- ~~Audio opt-in con toggle de silencio~~ — **retirado 2026-10-27** (botón quitado de la ficha a pedido del autor).
- **Ambos temas:** los tokens `fondo-oscuro`/`fondo-claro` se **invierten** vía CSS vars en `.dark`
  (`fondo-oscuro` = bg de la página en ambos temas), así el gradiente del hero funde a la página sin banda.
- **Reduce motion:** `useReducedMotion()` apaga parallax (scroll y mouse), rotaciones y pulsos.
- **Reutilizable para fases siguientes (ya en el repo, dormido):** ya no queda nada — `HotspotsViewer`,
  `SimbolismoSection` y `AnimatedCounter` se borraron (este último el 2026-11-14); el campo `simbolismo` sigue en el JSON.
- ⚠ Cadenas kichwa del namespace `experiencia` son **tentativas** — revisar con hablante nativo.

### Calendario — solo meses con pases (2026-06-22)
> ⚠ **Histórico** — reemplazado el 2026-10-13 por "`/pases` — ventana única de tres vistas" (arriba). Se conserva
> como registro; los componentes que nombra ya no existen salvo `MapaEcuador` y `RecorridoScrollytelling`.
> ⚠ `/calendario` se fusionó dentro de `/pases` el 2026-08-10 (redirect 308) — `CalendarioGrid` sigue
> siendo el mismo componente, ahora consumido como una de las 3 secciones de `ProvinciaDetalle` en
> vez de tener su propia página. El resto de esta nota describe su comportamiento, que no cambió.
- `/calendario` ya **no** muestra el grid de los 12 meses. `CalendarioGrid` presenta **solo los meses con
  eventos** como chips con contador (Ene · Abr · Nov · Dic); al elegir uno se ven sus pases **agrupados por
  día** en grid de tarjetas (`PaseCard` con imagen de `informacion_pases` + tipo/horario/ruta/personaje).
- **Fiestas de Riobamba** = dos fechas: **21 abr** (`fiestas-riobamba`, independencia 1820 + Batalla de Tapi
  1822) y **11 nov** (`primer-grito-riobamba`, primer grito 1820). `nino-familia` = 6 ene.

### Hero del inicio — siempre oscuro en ambos temas (2026-06-22)
- El hero es un **video oscuro**: en modo claro los tokens invertidos lavaban el video. Se fuerza el tema
  oscuro **solo en esa sección** (clase `dark` + `bg-fondo-oscuro` en el `<section>`) para conservar el
  contraste en ambos modos. No convertirlo en "claro".

### Tarjeta impresa en la web — `TarjetaNunna` + campo `tarjeta` (2026-10-14)
`modules/personajes/components/TarjetaNunna.tsx` redibuja la tarjeta del imán: `TarjetaFrente`,
`TarjetaReverso`, `CirculoColeccion` y `ordenTarjeta()`. Solo la ilustración y los íconos son imágenes;
marco, placa, textos y grilla van en CSS (`cqw`), nítidos a cualquier tamaño. Colores en `TARJETA`
(tomados del arte final: fondo `#37220A`, dorado `#F4CB1B`, filete `#E0B919`, placa `#FFF9E6`). Los
textos son los impresos, en español, también en `/en`.
- **Datos:** `tarjeta: { nombre, orden, ilustracion, icono, color, llena? }` en `personajes.json`
  (tipo `TarjetaArte`). `nombre` = el impreso ("Diablo Huma"), `orden` = lugar en el reverso (1–6),
  `color` = color del nombre en la placa, `llena` = la ilustración llena el recuadro (Diablo de lata,
  Perro, Payaso) en vez de flotar recortada. Un test verifica archivos y `orden` único.
- **QR de muestra:** el reverso en la web usa `public/qr/qr-muestra.png` (lleva a la portada), **nunca**
  el QR real de un personaje: escanearlo desde la pantalla marcaría `?origen=qr` y permitiría guardar sin
  el imán.
- ⚠ `Marco` tiene `relative`: para posicionar una tarjeta con `absolute`, envuélvela en un `div` (si no,
  `relative` gana y las tarjetas se apilan).
- **Dónde se usa:** "Cómo funciona" (pasos Escanea y Colecciona), `/mis-personajes` (panel "Tu tarjeta
  de colección" — círculo iluminado por cada personaje guardado) y la imagen para compartir de la ficha
  (`personajes/[slug]/opengraph-image.tsx`, `next/og`, generada en el build: ilustración + nombre +
  nombre impreso/kichwa + leyenda; reemplaza a `imagenPortada` como `og:image`).
- ⚠ Las ilustraciones originales son chicas (183–434 px): se ven bien al tamaño actual, pero si la
  tarjeta se muestra más grande hacen falta exportaciones en alta.

### Nombres alineados con la tarjeta impresa (2026-10-14)
La web usa los nombres de la tarjeta, para que quien escanea lea en la ficha lo mismo que tiene en la mano.
Solo cambió `nombre` (y `nombresAlt`) en `personajes.json` — **los slugs no se tocan** (contrato del QR):
- `diablos-de-lata` → nombre **"Diablo de lata"** (singular; antes "Diablos de lata"). El cuerpo del texto
  y los `altText` de fotos de grupo siguen en plural donde describen a varios.
- `danzante-yaruquies` → nombre **"Danzante"** en título y subtítulo (antes "Danzante de Yaruquíes"). El
  origen "de Yaruquíes" se conserva en el resumen/descripción; **no** volver a meterlo en `nombresAlt` (se
  pinta como subtítulo bajo el `h1`).
- `aya-uma` → "Diablo Huma" en `nombresAlt` (antes "Diablo Uma") — la tarjeta dice "Diablo Huma"; el
  `nombre` sigue siendo "Aya Uma" (nombre originario primero).

### "Cómo funciona" — stepper con foco + carrusel móvil (`ProductoSection.tsx`, 2026-06-22; pasos 2026-10-14)
- **Tres pasos = el lema del reverso de la tarjeta:** Escanea (QR del reverso) · Descubre (la ficha) ·
  Colecciona (guardar con cuenta). "El imán + su tarjeta" vive en la introducción, no es un paso. Textos en
  `home.producto` (es/en) — antes estaban escritos en el componente y `/en` salía en español.
- Visuales (2026-10-14): **Escanea** = frente + reverso de la tarjeta en abanico (`TarjetaNunna`) con la
  línea de escaneo sobre el QR; **Colecciona** = los 6 círculos del reverso, la mitad iluminados. El
  personaje protagonista es `DESTACADO` (diablos-de-lata, el mismo de la ficha del paso Descubre).
- **Niveles con foco (`StepperList`, compartido):** los 3 pasos **siempre visibles**; el activo enfocado
  y las demás reducidas/desenfocadas (`blur`+`opacity`+`scale`).
- **Desktop:** escena anclada (sticky), el scroll cambia el nivel. **Móvil:** **carrusel táctil**
  (swipe/botones/tap), **no depende del scroll** (robusto en iOS); el scroll del desktop se ignora en móvil
  (`track.offsetParent === null`).

### Quichua (locale `qu`) y glosario retirados ⚠ (2026-07-03)
En el marco del giro a escala nacional (ver `docs/PLAN-ESCALA-ECUADOR.md`), se retiró el **idioma
quichua como opción de UI** y la **feature de glosario** por completo.
- **i18n queda en `es` (default) + `en`.** `routing.ts` ya no lista `qu`; se borró `messages/qu.json`.
  El selector del `Header` muestra solo ES 🇪🇨 / EN 🇺🇸 (la bandera de ES pasó a la de Ecuador, coherente
  con el alcance nacional).
- **Glosario eliminado entero:** ruta `/glosario` (+ `/glossary`), `app/[locale]/glosario/`,
  `modules/glosario/`, `lib/services/glosario.service.ts`, `lib/data/glosario.json`, el export
  `getGlosario` del barrel, el link del footer, y la clave `nav.glosario`. `validate-data.mjs` y el
  healthcheck ya no lo referencian.
- **Redirect de compatibilidad:** `next.config.ts` manda cualquier `/qu/*` remanente a `/es` (308).
  Los imanes impresos codifican `/es/`, así que **ningún QR queda afectado** (contrato intacto).
- **No reintroducir** el locale `qu` ni el glosario sin una decisión explícita. Los **nombres kichwa
  de los personajes (`nombreKichwa`) se conservan** — son contenido, no la UI retirada (ver Ética).
- ⚠ Deuda: varios cambios históricos abajo mencionan `qu`/glosario como parte del estado de su fecha;
  se dejan como registro. El estado **actual** es el de esta decisión.

### Búsqueda semántica descartada ⚠ (2026-06-21)
- La **búsqueda semántica no se implementará**. Era el motivo principal de Supabase/pgvector y NestJS en Fase 3.
- Se eliminó: la página `app/[locale]/buscar/page.tsx`, la ruta `/buscar` (+ `/maskanakuy` qu / `/search` en) en `i18n/routing.ts`, el botón de búsqueda del `Header`, y las claves `nav.buscar` (es/qu/en).
- **No reintroducir** un botón ni ruta de búsqueda. Si en el futuro se quiere buscar, replantear desde cero.
- Supabase/pgvector quedan sin uso real; si no aparece otro caso de Fase 3 que los necesite, considerar retirarlos.

### Colección de 9 (2026-12-16) — cierre de la Serie II
Decisión del autor: **la colección son los 9 imanes físicos que existen**. Rey Moro, Capitán y Ángel de la Estrella solo son
ideas: ya no cuentan en el total (`TOTAL_COLECCION = 9`), no salen como "Pronto" (`PROXIMOS = []`) y no bloquean el premio;
con los 9 guardados se llega al certificado de Guardián y a "La comparsa está completa". Sus fichas siguen apartadas en
`lib/data/personajes-pendientes.json`. La tarjeta impresa de la Serie II conserva sus 6 círculos: los 3 sin personaje salen
vacíos ("?") solo en su reverso (`HUECOS_TARJETA`, `huecosDeSerie`). Colección completa: 9 × $30 (6×$20 + 3×$10).
Para sumar un personaje nuevo: publicarlo, subir `TOTAL_COLECCION` y quitar su hueco; quien ya tenía los 9 deja de estar "completo".
Lo que sigue describe el modelo de 12 (las cifras son históricas; el mecanismo de `serie`/`orden` no cambió).

### Series de la colección — 2 tarjetas de 6, 12 en total ★ (2026-12-11)
Decisión del autor: en vez de ampliar la tarjeta V2, la Serie II lleva **su propia tarjeta de 6 círculos**; la V2 no se
toca. `apps/web/lib/series.ts` concentra el modelo: `SERIES`, `TAMANO_SERIE` (6), `TOTAL_COLECCION` (12),
`serieDe()`, `porSerieYOrden()`, `agruparPorSerie()` y `PROXIMOS` (los que tienen lugar pero no ficha).
- **Datos:** `tarjeta.serie` opcional (falta = Serie I) y `tarjeta.orden` 1–6 **dentro de su serie** (test: `serie+orden`
  único; los `PROXIMOS` ocupan los lugares libres y no pueden estar también publicados). Al publicar un próximo:
  borrarlo de `PROXIMOS` y usar su mismo `orden`.
- **Reverso** (`TarjetaReverso`): solo los círculos de la serie del personaje; los que faltan salen como `CirculoProximo`
  (borde punteado, "?"). "Cómo funciona" (`ProductoSection`) muestra solo la Serie I.
- **En la web es UNA sola colección** (decisión del autor, 2026-12-11: no se muestra "Serie I/II"). `/personajes`
  (`PersonajesColeccion`) lista los publicados en el orden de las tarjetas + los próximos como círculos "Pronto" no
  interactivos, con un solo botón "Elegir los N · $X" en modo compra. `tarjeta.serie` queda solo como dato interno de
  qué tarjeta impresa lleva a cada personaje. El "Completar los 6" del resumen suma los que falten hasta 6.
- **Precios** (`lib/contacto`): la promo 6×$20 se llama ahora "promo"; **12 = "colección completa 12 × $40"** (dos
  packs). Texto de WhatsApp en `lineaPrecio`.
- **`/mis-personajes`:** total 12, estandarte "n/12", paradas "próximamente" bloqueadas tras las publicadas, certificado
  "Nº n de 12" (`(serie-1)·6 + orden`). Los logros por **origen** siguen calculados sobre los publicados (al entrar
  personajes nuevos de un origen, quien lo tenía completo lo pierde hasta completarlos).
- **Pase final:** el título de Guardián exige los 12 (mientras haya `PROXIMOS` nadie lo alcanza); el desfile reparte prioste/castillo según el número de figuras y la plaza pone
  más de 7 figuras en dos filas. **La ficha** limita el cross-sell a 6 lomos (misma serie primero) y `PersonajesLibro`
  encoge los lomos cerrados para que quepan.
- Sin fotos de pase: la galería muestra "llegan pronto" y los beats usan el placeholder por origen (no repiten la
  portada recortada).
- ⚠ **En esta máquina `jsdom`, `eslint` y `next lint` se cuelgan** (archivos de `node_modules` evictados por iCloud, ver
  "Entorno de desarrollo"): los tests puros corren con `vitest run --environment=node`; los de `jsdom` (`qr-origen`,
  `ColeccionProvider`, `GuardarPersonaje`) y el lint hay que correrlos tras reinstalar `node_modules`.

### El pase final — premio de la colección completa ★★ (2026-12-10)
Decisión del autor (2026-12-10): **opción B, "diorama de papel"**, apuntando a reemplazar cada pieza por su modelo
3D cuando exista (`docs/PLAN-RECORRIDO-3D.md`). Reemplaza al recorrido 3D de un pase real que vivía al pie de
`/mis-personajes` (`PaseCamera*`, `lib/pase-camera/` — borrados; recuperables con git).
- **Ruta propia** `/mis-personajes/pase-final` (en: `/my-characters/final-pase`), `noindex`, sin footer. Se entra
  desde la plaza de la serpentina (el botón "Entrar a tu pase" del Guardián del pase).
- **Se abre con 3 imanes y crece con la colección** (decisión del autor, 2026-12-13; `MIN_PASE_FINAL` en `lib/series.ts`):
  con Supabase activo, con menos de 3 guardados la puerta dice "Tu pase te espera" + cuántos faltan; con 3 o más el
  desfile sale **solo con los guardados** (en orden de tarjeta) y los elementos se acomodan al número (`armarDesfile`).
  El certificado de Guardián y "La comparsa está completa" solo con la colección completa (los 12); con menos, el
  cierre dice "Tu comparsa llegó a la plaza" y ofrece "Sumar más imanes" (`/personajes?comprar=1`). En la serpentina el
  botón sale apagado con candado hasta tener 3. Sin Supabase (dev) queda abierto con todos los publicados.
- **Un pase general, no uno real:** calle genérica que ondula hacia -Z (`lib/pase-final/camino.ts`, funciones
  puras por metros `s`), casas coloniales de papel a los dos lados (dos filas → profundidad de diorama),
  banderines tricolor, público en las aceras, plaza con iglesia y la cordillera con el Chimborazo al fondo.
- **Calle con volumen y cultura** (2026-12-11/13): las casas son volúmenes (paredes laterales, aleros, balcones,
  toldos), con **tiendas**, **capilla** e **iglesia** mezcladas; **puestos de venta** cada ~8 m (`Puestos.tsx`,
  `lib/pase-final/puestos.ts`: canelazo, borrachitos, helados de paila, colada con guaguas de pan, cuy, hornado,
  morocho); friso y banderines con los colores de Ecuador; **banderas** de la nacional en balcones (70 %), en asta sobre
  tejados y en la mano de niños y algunos adultos (`Banderas.tsx`, tela que ondea). Los pendones de provincias se
  probaron y **se retiraron** (decisión del autor; recuperables en el commit `adce676`).
- **Público vivo** (`Publico.tsx`, 32 variantes dibujadas con el mismo estilo — nada de fotos recortadas, el autor pidió un
  solo estilo de dibujo): tres filas por acera, corro de dos anillos en la plaza, saltan más (y se bambolean) cuando la
  cámara pasa cerca, ~16 personas cruzan la calle de una acera a la otra y hay gente asomada a los balcones
  (`Balconeros.tsx`). ~400–500 recortes en escena: medir FPS en gama media.
- **Guion** (`armarDesfile`): chamiza → banda → 2 personajes → prioste → 2 → castillo → 2 → vaca loca → plaza.
  Personajes en orden de tarjeta. Los 6 están (el recorrido viejo solo tenía 4).
- **Todo depende de la distancia figura–cámara** (reversible al volver el scroll): aparece con su entrada
  (`brota` del suelo, `gira`, `cruza` desde detrás de las casas, `cae`), sale al centro, crece y baila mientras la
  cámara está delante, y vuelve a la acera antes de que pase. Chamiza y castillo no caminan (`LATERAL_FIJO`); la
  cámara mira el castillo desde 12 m (`DISTANCIA_PROPIA`). La vaca loca cruza la calle corriendo.
- **Scroll — un gesto = una parada** (2026-12-10, a pedido del autor: un scroll rápido se saltaba figuras):
  `anclasDelPase` pone un ancla en el medio de cada parada y otra en la plaza, y `usePasosAnclados` frena ahí (el
  inicio no lleva ancla: el primer gesto va directo a la primera figura). "Ir a la plaza" es un clic → no se frena.
- **Cámara** (`CamaraPase`, rehecha el 2026-12-10 porque "pateaba"): scroll normal de la página (pista alta +
  `sticky`). La posición sigue una curva cúbica monótona por los nudos (`sEnProgreso`, sin frenar a cero en cada
  nudo) y la cámara camina hacia ella con **amortiguado crítico + velocidad máxima** (`lib/pase-final/suavizado.ts`:
  8 m/s, más rápido solo si el destino queda a >20 m): un salto de scroll nunca la teletransporta.
  **Frenado de llegada** (2026-12-13): la velocidad máxima baja a ~1 m/s a 8 m de cada parada (`ZONA_FRENADO`,
  `VEL_EN_PARADA`) y la curva del scroll tiene tres nudos por parada (`FRENADA`) con pendientes de media armónica,
  así llega despacio, casi no se mueve mientras se ve la figura y arranca de a poco. (Primero solo se cambió la
  tabla del scroll y no se notó: la cámara ignoraba la tabla porque caminaba a velocidad fija.) La mirada
  (yaw/pitch) también va amortiguada y se gira hacia **todas** las figuras cercanas ponderadas por su protagonismo
  (no salta de una a otra); el campo de visión se cierra un poco al mirar a una figura; el balanceo de pasos
  depende de la velocidad (quieta no se mueve). Estado compartido fuera de React (`lib/pase-final/progreso.ts`);
  el cierre se muestra según la posición real de la cámara, no del scroll.
- **Sonido** (`modules/pase-final/sonido.ts` + `useSonidoPase`): sintetizado con Web Audio, sin archivos — banda de
  pueblo con ritmo de sanjuanito (trompetas a terceras, tuba, bombo, platillo), murmullo del público, chisporroteo
  de la chamiza, cohetes del castillo y la vaca loca, campanita cuando se une un personaje y fanfarria en la plaza.
  La mezcla sigue a la cámara. **Apagado por defecto**: botón "Sin sonido/Sonido" arriba; se pausa con la pestaña
  oculta. **La banda es una grabación real** (2026-12-14): `public/audio/banda-pueblo.mp3`, 57 s en bucle (~0,7 MB), de
  «Marching band passing by» de kevp888 (Freesound 705316, **CC BY 4.0**, atribuida en `/sobre` — no quitar la atribución);
  normalizada y comprimida (la primera elección, RTB45, era solo percusión y sonaba a ruido). Si no carga, suena la banda sintetizada; público, chamiza y cohetes siguen
  sintetizados. Para cambiarla, reemplazar el mp3 (mantener ~1 MB) y la atribución.
- **Puerta y pruebas** (2026-12-14): `lib/pase-final/puerta.ts` (`estadoPuerta`; completa = todos los publicados
  guardados); en desarrollo `?imanes=N` simula N imanes, `?calidad=baja|media|alta` fuerza el perfil de
  `lib/pase-final/calidad.ts` (público, balconeros, gente que cruza y resolución según el dispositivo) y `?fps=1`
  muestra los cuadros por segundo. El público se aparta de la vaca loca cuando corre. Prioste, castillo y vaca loca
  se redibujaron con fotos de guía (`public/otros/`, sin commitear).
- **Acabado de papel** (`texturaPapel`, `recortePapel`): grano y fibras, luz suave de arriba y el **canto** oscuro
  del cartón asomando abajo a la derecha. Atardecer con estrellas y luna (`Firmamento`, pegado a la cámara),
  faroles coloniales encendidos cada 12 m con resplandor y charco de luz, viñeta en los bordes. El personaje que
  baila delante lleva un **halo de contraluz del color de su tarjeta** + charco de luz (`Halo`), también en la
  plaza. La tarjeta de la figura activa imita la tarjeta impresa (café, doble filete, placa crema) y su opacidad
  sigue la **distancia real de la cámara** (`opacidadTarjeta`/`tarjetaActiva`): aparece cuando la figura está entera
  y se apaga gradual al seguir. Títulos y nombres en **Caprasimo** (`--font-rotulo`, solo en esta ruta); textos de
  recorrido con voz de narrador de fiesta, botones y cierre cálidos.
- **Arte**: las figuras son la imagen con transparencia del personaje (`imagenIman ?? imagenPortada`) convertida
  en recorte de papel (borde crema + dorso de cartón, `recortePapel`). Casas, gente, elementos del pase, adoquín,
  cielo y montañas se **dibujan en canvas** (`modules/pase-final/papel.ts`) — provisionales, sin assets nuevos.
- **Modelos 3D**: `ActorDesfile.modelo` (ruta a un `.glb`, 1 u = 1 m, pies en y=0). Si está, `Figura` carga el
  modelo con la misma animación; si falta, dibuja el recorte. Se reemplaza pieza por pieza.
- **Sin WebGL o con movimiento reducido** → `PaseFinalSinWebgl` (procesión de tarjetas + mismo cierre).
- **Cierre**: los guardados se levantan uno tras otro en la plaza (arco; dos filas si son más de 7), confeti,
  "La comparsa está completa" + certificado de Guardián (solo con los 12) (mismo `CertificadoColeccion`; datos en `modules/coleccion/certificado-datos.ts`,
  compartidos con `/mis-personajes`).
- **Pendiente:** probar en teléfono real (iOS Safari: freno del scroll con momentum, audio) y medir FPS en un Android
  de gama media; **sonido real** (reemplazar la banda sintetizada por grabaciones con licencia libre: hay que elegir y
  aprobar cada archivo antes de descargarlo); **elementos reales** (castillo, vaca loca, prioste, chamiza, banda): el
  autor subirá fotos de guía a `public/personajes/otros/` y se rehacen como miniaturas fotografiadas o modelos `.glb`;
  la gente se aparta al pasar la vaca loca; emblemas dibujados de memoria (revisar si vuelven los pendones); probar el
  pase con 3, 4 y 5 imanes en una cuenta real.

### /mis-personajes — la comparsa en serpentina ★ (2026-10-29)
Elegida por el autor entre varias rondas de diseño (lienzo "Mis personajes": https://claude.ai/artifact/UaQL4E49x6kw9FR1WhyZ15,
opción **F1 · Serpentina con imanes de pie**). `ColeccionSerpentina.tsx` reemplazó a la vitrina 3D (`ColeccionVitrina`, borrada).
- Arriba un **estandarte** "n/6 bailan contigo"; debajo, una **serpentina** de paradas que alternan izquierda/derecha unidas
  por curvas SVG (dorado sólido lo recorrido, gris punteado lo que falta; dos trazados, móvil y `sm`+, porque los centros de
  las tarjetas cambian: 43/57 % y 29/71 %). Al final la **plaza** = "Guardián del pase".
- Orden: primero los guardados **por fecha real** (`user_unlocks.unlocked_at`, leída por `useFechasColeccion` — solo esta
  página la necesita, por eso no vive en `ColeccionProvider`), luego los que faltan por orden de tarjeta.
  Etiqueta: "Parada 1 · se unió el 3 oct" (o "en tu comparsa" mientras carga la fecha).
- Cada parada pone **de pie el imán real** (`imagenIman ?? imagenPortada`, PNG/WebP transparente) saliendo por encima de la
  tarjeta, con halo del color de la placa (`tarjeta.color`). Los que faltan: silueta clara (`brightness-0 invert` al 16 %)
  + candado + "Conseguir su imán" (`hrefContacto`). Guardados: "Ver su ficha" + "Certificado".
- **La plaza es el gran final** (2026-10-29): tarjeta centrada y destacada (la última curva va al centro) con
  "Guardián del pase", los 6 imanes en fila (silueta los que faltan), barra n/6 y el premio. Incompleta: candado
  "Premio: el recorrido…" + "Conseguir los N que faltan" (`/personajes?personajes=…` → compra con esos elegidos).
  Completa: brillo dorado, "Ver el pase final" (`/mis-personajes/pase-final`, ver la sección siguiente) y "Tu certificado
  de Guardián".
- **"Tus logros"**: una medalla por origen con sus imanes (silueta los que faltan); conseguida → "Ver certificado",
  si no → "Te falta: …".
- **Certificados** (`CertificadoColeccion`, canvas 1080×1350, 4:5 para compartir desde el teléfono), tres plantillas:
  **personaje** (la tarjeta impresa: café + doble filete dorado, imán de pie con halo de su color, placa crema con el
  nombre, "Nº n de 6", leyenda), **Maestro de un origen** (paleta del origen, sus imanes juntos) y **Guardián del
  pase** (dorado, sello circular "GUARDIÁN DEL PASE · 6/6", los 6 en desfile en arco). Todas llevan **titular**
  ("Pertenece a / Otorgado a" + nombre de la cuenta; con enlace mágico, el correo sin dominio — lo lee el propio
  componente de `useColeccion`) y la **fecha real** (`unlocked_at`; la de un logro = la del último personaje que lo
  completó; si falta, hoy). Archivo `nunna-<titulo>.png`. `GuardarPersonaje` (ficha) usa la misma plantilla de
  personaje con los datos que tiene.
- Probado con Playwright (sesión de prueba + respuesta de Supabase simulada); falta verlo con una cuenta real.

### Navbar — botón de sesión = tu colección (2026-10-28)
Un solo botón de sesión a la derecha del header (escritorio y móvil): **sin sesión**, el candado que abre
`LoginModal`; **con sesión**, un ícono de persona (`CuentaMenu`) que **con un clic** (no hover, también en móvil)
despliega la cuenta: nombre/correo · "Mis personajes" · "Cerrar sesión". Se cierra al tocar fuera o con Escape; salir
estando en `/mis-personajes` vuelve al inicio. Cerrar sesión **solo** vive ahí: no hay tarjeta de cuenta en
`/mis-personajes` ni fila de cuenta en el menú hamburguesa, y ya no hay pestaña "Mis personajes" en el nav.
Mientras la sesión se lee no se muestra ni el candado ni el ícono.
- ⚠ **Hidratación** (fix 2026-10-28): `ColeccionProvider` arranca con la colección vacía, igual que el HTML del
  servidor, y aplica la cache de localStorage (`nunna:coleccion`) en un `useLayoutEffect` (antes de pintar). Leerla en
  el `useState` inicial rompía la hidratación ("Has guardado 4 de 6" vs "0 de 6" en `/mis-personajes`).

### Navbar — 3 secciones visibles en móvil (2026-06-21)
- El navbar móvil muestra **las 3 secciones inline** (Pases, Calendario, Glosario) — ya no hay menú hamburguesa.
- El selector de idioma en móvil es un **botón compacto** (`locale` actual + chevron) que abre un popover; en escritorio son pills siempre visibles.
- Mantener el header en **una sola fila** (~64px): muchos lugares dependen de `top-16`/`pt-16` (MainContent, sticky de `ProductoSection`/`AnatomiaSection`). No añadir una segunda fila.

### Marca: "Nunna"
- **Isotipo (2026-10-15, concepto R1):** la N trazada como el recorrido de un pase en tres tramos
  (rojo `#B8312F` · dorado `#C89B3C` · jade `#2F7A63`) dentro de una placa oscura con filete dorado.
  Componente `components/ui/NunnaLogo.tsx` (`NunnaIsotipo`, en Header y Footer) = mismo dibujo que
  `public/favicon.svg`. `apple-icon.svg` es la versión maskable (sin esquinas, N en zona segura) y de ella
  salen `apple-icon.png` (180), `icon-512.png` y `icon-192.png` (este del favicon) — regenerarlos con sharp
  si cambia el dibujo (iOS no acepta SVG como apple-touch-icon).
- **Entrada animada** (`components/ui/NunnaLogoAnimado.tsx`, header): un punto recorre la N tramo por tramo
  (`pathLength` de framer-motion), aparece la placa, se traza el filete y el nombre se revela con
  `clip-path` (no opacidad por letra — gotcha `text-shimmer`). ~2,5 s, una vez por carga (el header no se
  remonta al navegar); quieto con `prefers-reduced-motion`. Tiempos derivados de `T_TRAMO`.
  ⚠ El punto usa `<animateMotion>` nativo (SMIL), **no** `offsetDistance` de framer-motion: en un `<circle>`
  framer lo pasa como atributo → warning de React + mismatch de hidratación (bug real, 2026-10-19).
- Exploración de conceptos descartados (máscara, chakana, colección, recorte, ligadura, sello, inti, cinta…):
  artifact "Nunna Logo Studio" — https://claude.ai/artifact/N5DpPzMQgwFh3WVNUZhrKK
- El nombre público del sistema es **Nunna**
- Los paquetes internos del monorepo (`@seres-del-pase/web`, etc.) **no se cambian** — son identificadores técnicos

### Sin CMS — datos en JSON
- **Directus eliminado** (2026-05-31) — Railway costaba ~$15-20/mes extra
- Los datos viven en `apps/web/lib/data/*.json`, versionados en git
- Para editar contenido: editar el JSON y hacer `git push` → Railway redeploya automáticamente
- Las páginas son SSG puro — `generateStaticParams` + sin `force-dynamic`

### Imágenes — `imagenBanner` vs `imagenPortada`
- `imagenPortada` → retrato portrait, para tarjetas pequeñas y el lomo activo en móvil (`PersonajesLibro`)
- `imagenIman` (opcional) → imán recortado con **fondo transparente** cuando `imagenPortada` trae fondo (hoy solo el
  Danzante: su portada es un webp de 224 px con fondo negro). Lo usa `/mis-personajes`; si falta, cae a `imagenPortada`.
- `imagenGrupo` → foto landscape de los 4 imanes juntos; el lomo activo de `PersonajesLibro` la usa
  desde `sm` (ver "PersonajesLibro" en decisiones técnicas). Opcional: sin ella cae al retrato
- `imagenBanner` → foto **real** de pase, landscape, a pantalla completa en el hero (2026-10-22: Aya Uma, Payaso,
  Perro y Diablo de lata dejaron los banners generados de `public/headers/` — filas de copias del imán — por una
  foto de su galería; Cucurucho y Danzante ya tenían foto real en `headers/`). Su `altText` sale de la misma foto en
  `multimedia`. `imagenBannerPosicion` (opcional, CSS object-position, p. ej. `"30% 50%"`) fija el foco cuando el
  sujeto no está al centro — en el celular el recorte vertical es estrecho (Payaso y Diablo de lata lo usan).
- `ParallaxHero` usa `imagenBanner ?? imagen` (banner primero, retrato como fallback)
- Personajes sin `imagenBanner` muestran `OrigenPlaceholder` artístico en el hero

### Parallax en la ficha de personaje
- Framer Motion `useScroll` + `useTransform` en `ParallaxHero.tsx`
- El contenedor de imagen se extiende `-15%` arriba y abajo
- `y` va de `"0%"` a `"25%"` → imagen más lenta que el scroll
- Respeta `prefers-reduced-motion` con `useReducedMotion()`

### Tailwind CSS
- **v3, no v4** — v4 no genera utilities en pnpm monorepo + Next.js 15.5
- **tailwind.config.js CommonJS** — PostCSS no carga `.ts`
- **Turbopack desactivado** — incompatible con `experimental.typedRoutes`

### next-intl
- `i18n/request.ts` usa `.default` en dynamic import — sin esto React tira error de serialización

### QR — contrato de URL permanente ⚠
El QR de cada imán físico codifica `/[locale]/personajes/<slug>`. Una vez impreso, **esa URL es inmutable** — si cambia, el imán ya vendido da 404 y no hay forma de arreglarlo desde la web.
- **Los slugs de `personajes.json` son un contrato permanente. Nunca renombres un slug a secas.** Para renombrar: cambia el `slug` en el JSON **y** agrega `{ from: "<viejo>", to: "<nuevo>" }` en `lib/data/slug-aliases.ts`. Nunca borres un alias.
- `next.config.ts` (`redirects()`) genera un `308` por cada alias × idioma (`/es/personajes`, `/qu/runakunamanta`, `/en/characters` — deben coincidir con `i18n/routing.ts`). Los redirects de next.config corren **antes** del middleware de next-intl, así que la URL localizada del QR coincide directo.
- Slug muerto sin alias → `app/[locale]/personajes/[slug]/not-found.tsx` (404 amable con salida al catálogo; copy en namespace `error`: `personaje_titulo` / `personaje_desc` / `ver_catalogo`).
- **Riesgo de infraestructura (no resoluble por código):** el QR codifica también el dominio. Hoy es el subdominio autogenerado de Railway (`nunnaec-production.up.railway.app`); si se cambia de hosting o se renombra el proyecto, **todos los imanes impresos se rompen**. Antes de imprimir a escala, usar un **dominio propio** apuntado a Railway.

### text-shimmer con Framer Motion (`HeroSection.tsx`)
- **No poner `text-shimmer` en el padre** cuando los hijos son `motion.span` con `whileHover`
- El problema: `scale` en `whileHover` crea un nuevo compositing layer para el span; ese layer hereda `color: transparent` del padre pero pierde acceso al gradiente `background-clip: text` del `h1` → letra invisible
- **Solución**: aplicar `text-shimmer` directamente en cada `motion.span`, no en el `h1` contenedor

### `/pases` — mapa nacional MapLibre + fusión de `/calendario` (2026-08-10, migrado a MapLibre el mismo día)
> ⚠ **Histórico** — reemplazado el 2026-10-13 por "`/pases` — ventana única de tres vistas" (arriba). Se conserva
> como registro; los componentes que nombra ya no existen salvo `MapaEcuador` y `RecorridoScrollytelling`.
`/pases` absorbió a `/calendario` (redirect 308, mismo patrón que `/mapa` → `/pases`) y es una
página continua de una sola vista (`PasesExplorador.tsx`): el mapa de Ecuador (`MapaEcuador.tsx`)
queda **siempre montado** — nunca se reemplaza por otro componente — y al elegir una provincia hace
**zoom real** sobre ella; debajo aparecen sus 3 secciones (`ProvinciaDetalle.tsx`): Recorrido,
Calendario, Información. Implementa la "Fase 3 — Mapa nacional" de `docs/PLAN-ESCALA-ECUADOR.md`.

⚠ **Historia corta:** la primera versión (misma tarde) era SVG puro con `framer-motion`
(`motion.g`), sin coordenadas geográficas reales. Se migró a MapLibre horas después (mismo día) para
que la transición país→provincia fuera una animación de cámara real (`fitBounds`) sobre una sola
instancia de mapa, y para poder mostrar varias rutas de provincia simultáneas con tiles de fondo. Si
ves referencias a "SVG nacional" en commits/docs viejos, son de esa primera versión — ya no existe.

- **Una sola instancia MapLibre para todo el mapa nacional.** `MapaEcuador.tsx` crea el mapa una vez
  (`useEffect` con import dinámico de `maplibre-gl`, sin gate de `IntersectionObserver` — el mapa es
  lo primero que se ve en `/pases`, así que se inicializa eager) y lo reutiliza durante toda la vida
  de la página: cambiar de provincia nunca destruye/recrea el mapa, solo anima la cámara.
- **Geometría real en `apps/web/lib/data/provincias.geo.json`** — `FeatureCollection` GeoJSON en
  lon/lat WGS84 real (no un `viewBox` artificial), generado por `scripts/build-provincias-geojson.mjs`
  desde la misma fuente que antes (geoBoundaries gbOpen ECU ADM1, CC BY 4.0). La descarga/simplificación
  Douglas-Peucker/mapeo `NOMBRE_A_SLUG` vive en `scripts/lib/provincias-fuente.mjs`, compartida por si
  algún día hace falta otra proyección de los mismos datos.
- **Coloreado por `feature-state`, no por reconstruir el GeoJSON**: `addSource("provincias", {
  promoteId: "slug" })` + capas `fill`/`line` con expresiones `case` sobre `feature-state.seleccionada`
  (rojo `#B8312F`) / `feature-state.conContenido` (jade `#1F4D3F`) / atenuado (gris, sin ninguna de
  las dos). `conContenido` se fija una sola vez por provincia con festividades (criterio sin cambios:
  `getProvinciasConPases()`, "`mes` presente" — no exige recorrido trazado); `seleccionada` se mueve
  de una provincia a otra en cada clic. ⚠ `setFeatureState` solo funciona después de que la fuente
  termine de procesar sus datos — se espera el evento `idle`, nunca inmediatamente tras `addSource`.
- **Nombre de provincia siempre visible** (no solo en hover, como en la versión SVG original): cada
  provincia con contenido tiene un `maplibregl.Marker` con un botón HTML real (accesible por teclado y
  lector de pantalla — el canvas de MapLibre es opaco para ambos) con un dot + label siempre pintado.
  Las provincias sin contenido no tienen ningún marcador ni son clicables.
- **Zoom real, misma instancia:** al cambiar `provinciaActiva`, un `useEffect` llama
  `map.fitBounds(...)` — bounds de la provincia (calculado en runtime desde su geometría,
  `lib/map/bounds.ts`, sin turf.js) o el bounds nacional continental si vuelve a `null`. El bounds
  nacional por defecto **excluye Galápagos** (`region === "insular"`) a propósito: incluir el salto
  oceánico empequeñecería el continente. Hoy ninguna provincia insular tiene festividades cargadas;
  si algún día las tiene, tratar Galápagos como caso especial (mini-mapa/botón dedicado), no meterlo
  al bounds nacional sin más.
- **Con zoom activo se ocultan**: los marcadores de provincia (ya no hace falta clicar nada ahí — la
  provincia enfocada es evidente por el encabezado debajo) y el índice de provincias lateral (las 3
  secciones ocupan ese espacio).
- **`RecorridosProvincia` (Recorrido) se monta y desmonta** dentro de `ProvinciaDetalle` según si la
  provincia tiene ≥1 pase con ruta trazada; si no, un placeholder "próximamente"
  (`pases.mapa.recorrido_proximamente`).
- **`AnimatePresence` alrededor de `ProvinciaDetalle`** (no de toda la página): en SSG
  `provinciaSlug` arranca en `null`, así que no hay nada que parpadee al hidratar — solo anima la
  entrada/salida real al navegar.
- La atribución "Alcaldía de Riobamba · Chimborazo" vive en la sección Información de esa provincia
  únicamente (`provincia.slug === "chimborazo"`), donde es cierta; `/pases` ya no tiene `<header>`
  visible — el mapa es lo primero que se ve. La atribución de los límites (geoBoundaries CC BY 4.0)
  se muestra bajo el mapa en vista país (`pases.mapa.atribucion`); la de CARTO/OSM la pinta MapLibre
  solo (`attributionControl: { compact: true }`, nunca `false` — ver nota de tiles más abajo).
- **Sin sección de galería**: se probó una grilla de `imagenPortada` de los pases de la provincia,
  pero se retiró (2026-08-10) — la mayoría de las provincias sembradas desde el PDF de referencia no
  tienen imagen todavía (ver `docs/AGREGAR-PROVINCIA.md`) y una grilla casi siempre vacía no aportaba.
- **Calendario** reutiliza `CalendarioGrid` sin cambios, acotado a `provincia.pases`.
- Geometría: `scripts/build-provincias-geojson.mjs` (a mano, salida commiteada — como
  `build-route.mjs`). ⚠ Los archivos de geoBoundaries en `raw.githubusercontent.com` son **punteros
  de Git LFS**; hay que pasar por la API, que devuelve una URL anclada a un commit. El script
  verifica que llegaron 24 features y falla si un nombre no está en `NOMBRE_A_SLUG` en vez de
  inventar un slug.

### MapLibre GL en `/pases` (`MapaEcuador` + `RecorridosProvincia` + `RecorridoScrollytelling`)
> ⚠ **Histórico** — reemplazado el 2026-10-13 por "`/pases` — ventana única de tres vistas" (arriba). Se conserva
> como registro; los componentes que nombra ya no existen salvo `MapaEcuador` y `RecorridoScrollytelling`.
Hasta **tres** instancias de MapLibre en la página, cada una con su rol — comparten
`lib/map/tile-style.ts` (estilo vector oscuro — OpenFreeMap) y `lib/map/bounds.ts` (bbox), pero son
mapas independientes:

- **`MapaEcuador.tsx`** (nacional, siempre montado): ver la sección de arriba.
- **`RecorridosProvincia.tsx`** (Recorrido de una provincia, se monta/desmonta): dibuja **todos** los
  pases con ruta trazada de la provincia **a la vez**. Sin scroll-jacking, sin `300vh`: el mapa es
  estático (`fitBounds` una sola vez sobre la unión de todas las rutas visibles) y cada ruta tiene su
  propio color (`lib/map/paleta-rutas.ts`, **nunca** `#B8312F` — reservado para "provincia
  seleccionada" en `MapaEcuador`) + chips (color ↔ nombre del pase) debajo del mapa.
- **`RecorridoScrollytelling.tsx`** (recorrido de UN pase, se monta/desmonta): restaura el retirado
  `PaseMapSection` — `300vh` scroll-pinned, mapa 55% + panel narrador con la foto del personaje de
  cada parada, el punto rojo viaja calle por calle con el scroll, timeline y panel de cierre. Ya **no
  reemplaza** a `RecorridosProvincia`: convive debajo de él (envueltos por `RecorridoProvinciaSection`,
  que les comparte `paseSlug`). Init perezoso por `IntersectionObserver`; mapa `interactive:false`;
  `attributionControl: { compact: true }` (nunca `false`). Waypoint sin foto → `OrigenPlaceholder`.
  - **Una sola capa de líneas para N rutas**: `addSource("rutas")` con un `LineString` por pase
    (`properties.paseSlug`) + una expresión `["match", ["get","paseSlug"], slug0, color0, ...]` en
    `line-color` — evita un `addLayer` por pase.
  - **Puntos = `Marker` + `Popup` nativo de MapLibre** (no un panel lateral en React): cada waypoint es
    un círculo numerado del color de su ruta; click/hover abre un `Popup` con la imagen del personaje,
    su nombre y un link a su ficha. El `Popup` vive fuera del árbol de React (`setHTML` con DOM plano,
    no JSX) — el link no puede usar el `<Link>` de next-intl, así que arma la URL localizada a mano
    (`/personajes/[slug]` es `/characters/[slug]` en inglés, ver `i18n/routing.ts` — un helper local
    `personajeHref(locale, slug)` replica ese mapeo).
- **Datos del recorrido en JSON (multi-pase)**: `lib/data/recorrido.json` tiene la forma
  `{ pases: [{ paseSlug, paseNombre, centro, zoom, demo?, ruta, waypoints }] }`.
  `getRecorridos()` (`lib/services/recorrido.service.ts`): si el waypoint trae `personajeSlug` lo
  une con `personajes.json` (nombre kichwa-first, `narrativa.leyenda`, altText, `slug`); si **no**
  (waypoint "inline", provincias sin catálogo de figuras), usa `nombre`/`leyenda` del propio JSON y
  `slug` queda `undefined` (sin link a ficha). `pase.demo:true` → `esDemo` (la UI lo marca como
  "ruta de referencia"). `dato` opcional hoy sin consumidor. `acotarRecorridos()` acota el objeto
  completo a los pases de una sola provincia (si no, `RecorridosProvincia` mezclaría rutas de
  provincias distintas).
- **Agregar un pase al recorrido**: añadir un objeto a `pases[]` con `paseSlug` (debe existir en
  `pases.json`), `centro`/`zoom`, e waypoints con `coord` ancla por personaje. Luego correr el script
  de ruta (abajo) para generar la geometría.
- **Ruta sobre calles reales**: `scripts/build-route.mjs` pide a OSRM la ruta y hornea la geometría densa en
  `ruta`. Necesita red; producción queda estática (cero llamadas en runtime, sigue SSG). Dos modos:
  - **Con `anclas`** (2026-11-17, recomendado): lista ordenada `[lon,lat]` del inicio, cada giro del afiche y
    el fin — así la ruta sigue la vuelta exacta, también ida y vuelta por la misma calle. Los waypoints se
    colocan sobre la ruta en su `progress`. Los cruces se sacan de OpenStreetMap (Overpass).
  - Sin `anclas`: la ruta une los `coord` de los waypoints y pega cada pin a la calle (los pases viejos).
  - `node scripts/build-route.mjs <slug…>` procesa solo esos pases (sin argumentos, todos).
  - Router: OSRM peatonal de FOSSGIS (`routing.openstreetmap.de/routed-foot`, ignora sentidos de circulación;
    override con `OSRM_BASE`). Antes era el demo `router.project-osrm.org`, que solo corre perfil **car**: los
    pases trazados con él (Instituto, Mercado Santa Rosa, Niño de la Familia, las demo) siguen sentidos de auto
    hasta que se vuelvan a hornear.
- **Tiles**: `lib/map/tile-style.ts` exporta `TILE_STYLE` = **URL** de un estilo vector oscuro.
  Default: **OpenFreeMap** `https://tiles.openfreemap.org/styles/dark` — sin API key, sin límite de
  uso, atribución OSM ya incluida en el style JSON. Override con `NEXT_PUBLIC_MAP_STYLE_URL`.
  - ⚠ **CARTO ya no sirve**: su CDN raster keyless (`{a-d}.basemaps.cartocdn.com/dark_all/...`) devuelve
    desde 2025 un PNG placeholder con marca de agua "API KEY REQUIRED" (HTTP 200, 256×256). El endpoint
    GL vector JSON pide key desde 2023. No volver a CARTO sin `?api_key=` (2026-09-08).
  - `TILE_STYLE` es un string (URL), no un objeto `StyleSpecification` — los consumidores hacen
    `style: TILE_STYLE` igual (MapLibre acepta ambos).
  - Atribución obligatoria → `attributionControl: { compact: true }` en todos los mapas, nunca
    `false` (la versión anterior de `PaseMapSection` lo tenía en `false` pese a esta misma nota — no
    repetir ese descuido)
- **Altura del contenedor de `RecorridosProvincia`**: fijar `container.style.height` en px (leída del
  wrapper) **antes** de `new maplibregl.Map()` — MapLibre lee `offsetHeight` al inicializar; `absolute
  inset-0` no resuelve la altura antes del primer paint → devuelve 300px (default MapLibre). Con
  `ResizeObserver` sobre el wrapper para re-sincronizar en resize/rotación.
- **Init perezoso solo en `RecorridosProvincia`**: se inicializa vía `IntersectionObserver`
  (`rootMargin: "100% 0px"`) cuando la sección se acerca al viewport — no descargar tiles si el
  usuario no llega hasta ahí. `MapaEcuador` es la excepción: se inicializa eager porque siempre está
  sobre el pliegue en `/pases`.
- **prefers-reduced-motion**: controla la duración de `fitBounds` (`0` si está activo) en ambos mapas.
- MapLibre versión: `^4.7.1`

### Infraestructura
- **Todo en Railway** — no Vercel

---

## Personajes en producción

| Slug | Nombre | Origen | Retrato | Banner | Narrativa | Experiencia v2 |
|------|--------|--------|---------|--------|-----------|----------------|
| aya-uma | Aya Uma | prehispanico | ✅ | ✅ | ✅ | ✅ |
| payaso | Payaso | mixto | ✅ | ✅ | ✅ | ✅ |
| perro | Perro | prehispanico | ✅ | ✅ | ✅ | ✅ |
| diablos-de-lata | Diablo de lata | mestizo | ✅ | ✅ | ✅ | ✅ |
| cucurucho | Cucurucho | colonial | ✅ | ✅ | ✅ | ✅ |
| danzante-yaruquies | Danzante | mixto | ✅ | ✅ | ✅ | ✅ |
| mama-negra-latacunga | Mama Negra | mestizo | ✅ | ✅ (foto temporal) | ✅ | ✅ |
| curiquingue | Curiquingue | prehispanico | ✅ | ✅ (foto sin licencia confirmada) | ✅ | ✅ |
| sacha-runa | Sacha Runa | prehispanico | ✅ | — | ✅ | ✅ |
| ~~rey-moro~~ | Rey Moro | mixto | ⏸ próximamente (apartado) | — | — | — |
| ~~capitan~~ | Capitán | colonial | ⏸ próximamente (apartado) | — | — | — |
| ~~angel-de-la-estrella~~ | Ángel de la Estrella | colonial | ⏸ próximamente (apartado) | — | — | — |

> **Serie II** (2026-12-11/12, rama `feat/serie-ii-personajes`): las 6 fichas llevan **arte temporal** (figura recortada
> como hero; íconos de línea de la tarjeta generados por detección de bordes — redibujar).
> **Pendientes (2026-12-14):** Rey Moro, Capitán y Ángel de la Estrella quedaron **bloqueados como "próximamente"** (decisión del
> autor, aún sin arte de la V3): salieron de `personajes.json` a `lib/data/personajes-pendientes.json` (no se carga) y están en
> `PROXIMOS` (`lib/series.ts`). Efecto: sin ficha (404), sin QR público (sus PNG pasaron de `public/qr/` a
> `recursos/qr-imprenta/`), fuera del sitemap, del cross-sell y del pase final; sus dos paradas demo de Latacunga en
> `recorrido.json` volvieron a ser texto propio. Aparecen como `Pronto` solo donde la colección de 12 los necesita:
> `/personajes`, `/mis-personajes` (paradas y "n/12") y los círculos del reverso. Para publicarlos: ver el comentario de `PROXIMOS`.
> **Tarjetas V3** (2026-12-14, `tarjetas Nunna V3.pdf` del autor): Sacha Runa, Curiquingue y Mama Negra ya tienen su arte
> definitivo de la tarjeta — `tarjeta.ilustracion` es el recorte tal como se imprimió (`llena: true`, 584×958) e `icono` el
> ícono de línea dibujado, ambos extraídos del PDF (embebido a baja resolución: ~300 px; pedir los PNG originales).
> Orden del reverso según la V3: **Sacha Runa 1, Curiquingue 2, Mama Negra 3** (4–6: Rey Moro, Capitán, Ángel); colores de
> la placa muestreados del PDF. El `hero` y los `hotspots` de esos tres siguen con el arte temporal (otra figura): al cambiar
> el hero hay que recalibrar los pines. Fuentes del PDF en `recursos/arte-tarjetas/v3-extraido/`. El PDF trae un reverso mal
> (Diablo Huma con la rejilla nueva y rótulo "Diablo de Lata") y la rejilla nueva repite Perro/Danzante/Payaso en los círculos 4–6. El `secreto` de cada una
> cita la fuente, no un artesano. Cruces: Mama Negra ↔ pase `mama-negra-latacunga` (y sus waypoints demo de Ángel y Rey
> Moro en `recorrido.json`), Curiquingue ↔ `instituto-tecnologico-riobamba`; Sacha Runa aún sin pase. Plan y fuentes:
> `docs/PLAN-MAMA-NEGRA-SACHA-CURIQUINGUE.md`.
> **Rey Moro / Capitán / Ángel de la Estrella** (2026-12-12): su material lo dejó el autor en carpetas sueltas; se pasó a
> la carpeta de cada slug (WebP) y los originales quedan en `public/personajes/otros/originales-serie-ii/`. Son fotos de
> prensa y afiches de la Alcaldía de Latacunga **sin licencia confirmada** — reemplazar por fotos propias antes del
> lanzamiento. La figura de cada hero/tarjeta es un recorte (Vision de macOS) del afiche o boceto, no arte del artesano.
> Los textos salen de El Universo (2014), El Comercio (2018/2019), Expreso (2024) y los afiches de la Alcaldía; el
> Rey Moro cuenta que las fuentes no coinciden en quién es.

> **cucurucho / danzante-yaruquies** (2026-09-10, verificado y pulido 2026-09-12): dos personajes
> nuevos — el penitente de la Semana Santa de Quito (Pichincha) y el danzante del Pase del Niño Rey
> de Reyes de Yaruquíes (Chimborazo). `cucurucho` = primer personaje con `origen: "colonial"` →
> nuevo grupo de logro en `/mis-personajes`. Cruces: `cucurucho` → pase nuevo `semana-santa-quito`
> (Pichincha, mes 4); `danzante-yaruquies` → `personajeSlug` de `pase-nino-rey-de-reyes-riobamba`.
> `narrativa.secreto` de ambos **verificado con fuentes reales** (ministerio de cultura, prensa —
> ver `docs/PLAN-CUCURUCHO-DANZANTE.md` §1 para las citas). Portadas: la de Cucurucho se recortó
> para llenar el cuadro 3:4; la del Danzante usa el imán físico real (no una foto de persona). Sin
> audio de hero todavía. QR de imprenta generados (hoy en `recursos/qr-imprenta/qr-cucurucho.png`,
> `qr-danzante-yaruquies.png`) pero **la decisión de si el QR va directo a la ficha o a
> `/es/personajes` genérico sigue abierta** — no se tocó `generate-qr.mjs` para los 4 personajes
> existentes. Hay códigos de **prueba** ya sembrados en Supabase (`batch: prueba-2026-09`, 3 por
> personaje) — borrar a mano antes de un lanzamiento real si no se quieren mezclar con la siembra
> de imprenta. Pendiente a propósito: waypoints en `recorrido.json` (exige coordenadas de campo que
> nadie ha dado todavía). Plan completo con el detalle de cada ajuste:
> `docs/PLAN-CUCURUCHO-DANZANTE.md` (§10 tiene los ajustes posteriores al lanzamiento); runbook
> genérico para el próximo personaje: `docs/AGREGAR-PERSONAJE.md`.

> **Retirados hasta tener imágenes** (2026-06-29) y **ya reincorporados** (2026-12-11/12): Curiquingue, Sacha Runa, Rey Moro,
> Capitán y Ángel (este último con el slug nuevo `angel-de-la-estrella`; el `angel` viejo nunca se imprimió). Se
> escribieron de nuevo con fuentes: la narrativa vieja del historial de git era de Riobamba y sin fuente, no se reusó.

> **Experiencia v2** = flag `experiencia: true` en el JSON → usa `HeroDespertar` (Fase 1) + `AnatomiaSection`
> (Fase 4, si tiene `hotspots[]`). Requiere imágenes completas; los 6 activos coinciden con los que tienen
> retrato + banner. Audio del hero en `public/audio/` (cucurucho y danzante-yaruquies aún sin audio).
> Hotspots: aya-uma 4, payaso 3, perro 3, diablos 4, cucurucho 4, danzante-yaruquies 4.

Para agregar un personaje: editar `apps/web/lib/data/personajes.json` con la estructura existente.
Para agregar imágenes: copiar a `public/personajes/[slug]/` con el nombre
`[slug]-[seccion]-[descripcion].[ext]` (ver "Imágenes — convenciones") y actualizar
`imagenPortada` / `imagenBanner` / `multimedia` en el JSON.

---

## Ética y contenido

- **Nombre originario primero** (en el CONTENIDO, no en la UI): "Aya Uma" antes que "Diablo Huma".
  **Excepción (decisión del autor, 2026-12-30):** la ficha se titula "Diablo Huma", como la tarjeta impresa, con "Aya Uma" encima como
  nombre kichwa. El slug sigue siendo `aya-uma`. La cita de `/sobre` nombra a los dos.
  Aplica a los nombres de los personajes (`nombreKichwa` y equivalentes de cada lengua/región del
  Ecuador). Nota: el idioma quichua como **opción de UI** (locale `qu`) y el glosario kichwa se
  retiraron (2026-07-03, ver decisión abajo) — eso no afecta este principio de contenido.
- **`altText` obligatorio** en todas las imágenes
- **Citar fuentes** en cada testimonio
- **Licencia**: código MIT, contenido CC BY-NC-SA 4.0

---

## Comandos frecuentes

```bash
pnpm --filter @seres-del-pase/web dev --port 3030   # desarrollo
pnpm build                                            # build completo
pnpm --filter @seres-del-pase/web type-check         # verificar tipos
pnpm --filter @seres-del-pase/web lint               # next lint (eslint-config-next core-web-vitals)

# Recorrido del mapa — snap de rutas a calles (OSRM peatonal). Correr tras editar
# `anclas`/coords en recorrido.json. Necesita red; no toca runtime. Con slugs, solo esos pases.
node scripts/build-route.mjs [slug…]

# QR de imprenta — uno por personaje, codifica https://nunna-ecu.com/es/personajes/<slug>?origen=qr
# Salen a recursos/qr-imprenta/ (fuera de public/: no se publican en el sitio)
node scripts/generate-qr.mjs

# Integridad de datos — referencias huérfanas entre personajes.json/pases.json/recorrido.json.
# Corre automáticamente antes de `pnpm build` y en CI; puede invocarse suelto:
pnpm validate-data

# Tests unitarios — vitest + jsdom (servicios de lib/data + flujo de canje mockeando Supabase)
pnpm --filter @seres-del-pase/web test

# Un solo archivo/patrón de test (equivale a `vitest run <patrón>` en apps/web)
pnpm --filter @seres-del-pase/web test -- pases.service
```

Archivos de test hoy: `lib/services/{pases,personajes,provincias,recorrido}.service.test.ts` + `lib/qr-origen.test.ts` +
`components/auth/ColeccionProvider.test.tsx`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
