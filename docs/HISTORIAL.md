# Historial de Nunna

Secciones que vivían en `CLAUDE.md` y ya no describen el sitio actual. Se movieron **sin editar** el 2026-12-29: los archivos, rutas
y comportamientos que nombran pueden no existir. Lo vigente está en `CLAUDE.md`; los cambios por versión, en `CHANGELOG.md`.

---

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

### Navbar — 3 secciones visibles en móvil (2026-06-21)
- El navbar móvil muestra **las 3 secciones inline** (Pases, Calendario, Glosario) — ya no hay menú hamburguesa.
- El selector de idioma en móvil es un **botón compacto** (`locale` actual + chevron) que abre un popover; en escritorio son pills siempre visibles.
- Mantener el header en **una sola fila** (~64px): muchos lugares dependen de `top-16`/`pt-16` (MainContent, sticky de `ProductoSection`/`AnatomiaSection`). No añadir una segunda fila.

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

### Pendientes ya cerrados (retirados de "Siguiente" el 2026-12-29)

- **"Escríbenos" por WhatsApp** (`feat/contacto-whatsapp`, 2026-10-26): poner `NEXT_PUBLIC_WHATSAPP_CONTACTO`
  en Railway antes del deploy; borrar la rama vieja `feat/tienda-fase-1`. Ver `docs/CHANGELOG.md` [0.13.1].
- **Mergear PR #85** cuando el build del CI pase. Revisar en un iPhone real: la animación del logo en el
  header (Safari) y el ícono al "Agregar a pantalla de inicio".
- **Trabajo de colección**: `ColeccionVitrina.tsx` se retiró (2026-10-29), reemplazada por `ColeccionSerpentina` — ver
  "/mis-personajes — la comparsa en serpentina".
- **Cerrar el despliegue del QR único** (`docs/PLAN-QR-UNICO.md` Fase 9). ✅ Migración de Supabase
  **aplicada el 2026-11-14** (con confirmación del autor): se borraron `redeem_code`, `check_code_valid` y
  `check_code_status`, y `unlock_codes` quedó como `unlock_codes_archivo` (219 códigos, sin acceso desde la
  API). El 2026-11-12 se había revocado `anon` en `save_personaje`. ✅ Login con Google funcionando
  (verificado por el autor el 2026-11-17) y
  ~~reimprimir las tarjetas con `?origen=qr`~~ — **hecho**: las tarjetas V2 impresas ya llevan
  `https://nunna-ecu.com/es/personajes/<slug>?origen=qr` (los 12 QR del pliego decodificados y verificados, 2026-10-15).
- **Higiene de ramas**: el remoto acumula ~18 ramas ya mergeadas (`feat/selector-pases-recorrido`,
  `feat/pase-inmersivo-ficha`, `refactor/qr-unico-ficha-abierta`, …). Borrarlas cuando el autor lo
  confirme.
- ~~Bolívar e Inti Raymi sin `mes`/`provincia`~~ — hecho (2026-11-17): Carnaval de Guaranda `mes: 2` (fecha
  móvil), Inti Raymi en **Cayambe (Pichincha)** y San Juan en **Cotacachi** (decisiones del autor).
