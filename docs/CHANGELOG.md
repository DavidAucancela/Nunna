# Changelog — Seres del Pase

---

## [Sin publicar] — 2026-12-29 (seguridad de dependencias)

### Seguridad
- `pnpm audit` pasa de 76 alertas (3 críticas, 32 altas) a **0**. MapLibre 4 → 5.24, next-intl 3 → 4.17, Next 15.5.31, sharp 0.35,
  Vite 8.1.7+, Vitest 4.1.12 y las indirectas de ESLint, jsdom y PostCSS.

### Cambiado
- El selector de idioma usa el router de next-intl: con la versión 4, el anterior dejaba de recordar el idioma elegido.
- `NEXT_LOCALE` sigue durando un año (la versión 4 la borra al cerrar el navegador si no se indica).

## [Sin publicar] — 2026-12-29 (pases del 24 de diciembre y panel de gestión)

### Agregado
- **5 pases de Riobamba del 24 de diciembre** con recorrido según el afiche de la Alcaldía: Divino Niño Germán Abdo Touma
  (San Nicolás 2, 1,93 km), Empresa Eléctrica (2,17 km), Niño Jesús Fundador de Lourdes (2,14 km), CEI Alfredo Costales
  (1,75 km) y Niño Cubanito (3,14 km).
- **Panel de gestión** en `/es/gestion` (solo lectura) y conteo anónimo de escaneos, fichas, compras y pedidos.
  SQL: `supabase/panel-gestion.sql` (aplicado en producción el 2026-12-29).
- Fotos de pase en las fichas de Curiquingue (3, y portada) y Sacha Runa (2).

### Cambiado
- `/pases` muestra hasta **15** pases por provincia (antes 10). En celulares bajos caben 2 por página (antes 1) y las tarjetas
  ya no repiten "Pase del Niño —", que cortaba el nombre.
- La nota de Chimborazo ya no dice que los recorridos son "para el 20 de diciembre".
- `/privacidad`: conteo anónimo y acceso del equipo a las cuentas.

### Pendiente
- Qué personaje desfila en cada parada no está verificado: los afiches no lo dicen.
- Las fotos nuevas de Curiquingue y Sacha Runa no tienen licencia confirmada.
- En San Nicolás 2, OSM nombra distinto varias calles del afiche; la ruta sigue la **forma** del afiche.

## 2026-12-30 — Celular por secciones y arreglos del video de revisión

- `/personajes`, `/mis-personajes` y `/sobre` también van por secciones en el celular; la compra pone un paso por pantalla.
- Menú ☰ único en el celular: la cuenta y "Mis personajes" viven dentro y solo aparecen con sesión.
- Nueva cita en `/sobre`: nombra a Diablo Huma y a Aya Uma como el mismo ser.
- En el celular, el inicio y la ficha se ven una sección a la vez (`SeccionesMovil`); escritorio sin cambios.
- "Diablo Huma" es el nombre principal de `aya-uma`; "Aya Uma" queda como nombre kichwa.
- La ficha ya no es más ancha que la pantalla (chispas del secreto y globito kichwa).
- Con sesión iniciada, el inicio ofrece "Ver mis personajes" en vez de iniciar sesión.
- Los pases sugeridos al terminar un recorrido son los próximos desde hoy.
- La Mama Negra sale con sus fotos en su recorrido; el nombre kichwa ya no se repite en el hero.
- Fechas 2027: los seis pases de enero de Riobamba son **estimadas** (mismo día de la semana que en 2026, dadas por el autor;
  sin afiche todavía). Carnaval de Guaranda (8 feb) y Procesión de Jesús del Gran Poder (26 mar) salen de la Pascua.

## [Sin publicar] — 2026-12-16 (seguridad)

### Agregado
- **Bloqueo de escáneres de vulnerabilidades** en el middleware (`lib/seguridad/escaneres.ts`, con tests): `wp-*`, `xmlrpc.php`,
  `wlwmanifest.xml`, `phpmyadmin`, `.env`, `.git`, `cgi-bin`, `*.php`/`.asp`/`.jsp`… responden 404 directo antes de next-intl.
  Rescatado de la rama `fix/bloqueo-bots-escaner-middleware` (jul-2026) y ampliado.

## [0.14.0] — 2026-11-17 — Recorridos de Riobamba desde los afiches oficiales

Rama `feat/pases-rutas-riobamba`.

### Agregado
- **Niñito Inti Huayra** (sábado 31 de enero, 11:00, desde la Santa Faz): pase nuevo con su recorrido.
- Recorridos trazados calle por calle según el afiche de la Alcaldía de Riobamba:
  - **Ruta 22**: Niño Rey de la Paz, Niño Abyayala y Niño Disck Jockey (vuelta desde La Merced, 1,85 km).
  - **Divinos Niños**: vuelta desde Jesús Obrero, 1,70 km (el afiche dice 1,68 km).
  - **Niño Emmanuel**: vuelta desde San Antonio de Padua, 1,45 km.
  - **La Salle**: 1,67 km.
- Chimborazo pasa de 4 a 10 pases con recorrido.
- `scripts/build-route.mjs`:
  - Acepta `anclas` por pase (inicio, giros y fin del afiche) para seguir la vuelta exacta.
  - Puede trazar solo los pases que se le indiquen: `node scripts/build-route.mjs <slug…>`.
  - Guía: `docs/AGREGAR-PROVINCIA.md`, paso 3.

### Cambiado
- El recorrido del Niño Rey de la Paz se volvió a trazar: el anterior no seguía su afiche.
- Las rutas se calculan con el OSRM peatonal de FOSSGIS. El demo de project-osrm.org solo calculaba en auto y seguía los sentidos de las calles.
- `/pases` muestra hasta **10** pases por provincia (antes 5).
- Pases que no aparecían en el mapa:
  - Carnaval de Guaranda: febrero, fecha móvil.
  - Inti Raymi: Cayambe, Pichincha.
  - San Juan: Cotacachi.

### Pendiente
- En los recorridos nuevos, qué personaje desfila en cada parada no está verificado: los afiches no lo dicen.
- El afiche de La Salle es de 2023, así que hay que confirmar la fecha de esta temporada.
- Las fechas de enero son de 2026: actualizarlas cuando se publiquen los afiches 2026–27.

---

## [0.13.2] — 2026-10-27 — `/contacto` con precios, envío por WhatsApp y mapa del retiro

### Cambiado
- Se retiró la sección "Qué te interesa" (imán / colección / figura grande).
- Al elegir personajes aparece "Tu pedido": $4 por unidad, promo 3 × $10 y colección completa 6 × $20 (4 = $14,
  5 = $18), con precio tachado, sello animado y chispas al llegar a 3 y a 6, y aviso de cuántos faltan para la
  próxima promo. Botón "Elegir los 6". El mensaje de WhatsApp lleva la lista y el total ("sin envío").
- Entrega en tres partes: **Envío a todo Ecuador** abre WhatsApp con el pedido y una plantilla de datos de envío ·
  **Pago en línea** (Próximamente: pasarela y costo de envío por ciudad) · **Retiro en Quito** con mapa del
  Mercado Artesanal La Mariscal y enlace "Cómo llegar".

## [0.13.1] — 2026-10-26 — "Escríbenos": contacto por WhatsApp, sin tienda

Rama `feat/contacto-whatsapp`. Reemplaza a `feat/tienda-fase-1` (carrito + precios, nunca mergeada): el autor
no quiere carrito ni precios, solo invitaciones a escribir por WhatsApp.

### Agregado
- Página `/contacto` (`/contact` en inglés), en menú, footer y sitemap: qué se puede pedir (imán con su tarjeta,
  colección de 6 en caja de regalo, figura grande — sin precios), los 6 personajes para marcar, botón
  "Escribir por WhatsApp" con el mensaje ya escrito, y entrega (envío a todo Ecuador / retiro en La Mariscal, Quito).
- "Escríbenos" para quien no tiene al personaje guardado, siempre hacia `/contacto?personaje=<slug>` (llega marcado):
  - Ficha: en la tarjeta "¿Tienes el imán? Escanear QR" (no aparece si llegó por QR).
  - `/personajes`: candado + "Escríbenos" en la esquina de cada tarjeta (sin sesión, en las 6); "✓ En tu colección" si ya lo tiene.
  - `/mis-personajes`: bajo "Ver personaje" en los que están "Sin guardar".
- Variable `NEXT_PUBLIC_WHATSAPP_CONTACTO` (número con código de país). Sin ella, `/contacto` dice "muy pronto".
- `lib/contacto/whatsapp.ts` (+ test) y `components/ui/IconoWhatsApp.tsx` (compartido con `WhatsAppShare`).

---

## [0.12.0] — 2026-10-19 — Logo de Nunna y política de privacidad

PR #85 (`feat/privacidad-google-oauth`).

### Agregado
- **Isotipo definitivo** (concepto R1, elegido entre ~15 propuestas): la N como el recorrido de un pase en
  tres tramos — rojo, dorado, jade — dentro de una placa oscura con filete dorado (el marco de la tarjeta).
  `components/ui/NunnaLogo.tsx` (`NunnaIsotipo`), usado en el footer.
- **Entrada animada del logo** en el header (`NunnaLogoAnimado.tsx`): un punto recorre la N dejando el
  camino, aparece la placa y se revela "Nunna". Respeta `prefers-reduced-motion`.
- Íconos: `favicon.svg` nuevo (reemplaza el destello genérico), `apple-icon.svg` maskable,
  `apple-icon.png` 180, `icon-192.png`, `icon-512.png`; manifest y metadata apuntan a los PNG.
- Página `/privacidad` (requisito de Google OAuth), en sitemap y footer; contacto soporte@nunna-ecu.com.

### Corregido
- El punto de la animación usaba `offsetDistance` de framer-motion → React lo pintaba como atributo del
  `<circle>` (warning + mismatch de hidratación). Ahora `<animateMotion>` nativo.

### Pendiente
- Logo en las imágenes OpenGraph; versión monocroma y para la tarjeta impresa; probar en iPhone real.

---

## [0.11.0] — 2026-10-15 — Tarjeta impresa en la web, inicio y ficha rediseñados

Rama `feat/tarjeta-inicio-ficha`. Sesión larga de pulido guiada por el autor; las decisiones que se
probaron y se descartaron están anotadas abajo para no repetirlas.

### Agregado
- **Tarjeta impresa en la web** (`TarjetaNunna.tsx`, campo `tarjeta` en `personajes.json`): frente con
  la ilustración en collage + placa, reverso con los 6 círculos y un **QR de muestra** (`public/qr/qr-muestra.png`,
  lleva a la portada — nunca el QR real, permitiría guardar sin imán). Arte en
  `public/personajes/[slug]/[slug]-tarjeta-{ilustracion,icono}.png` (recortados del arte del autor con
  Pillow: fondo blanco → transparente). Test: archivos existen y `orden` único.
- `/mis-personajes`: panel "Tu tarjeta de colección" (círculo iluminado por personaje guardado).
- Imagen para compartir por personaje (`personajes/[slug]/opengraph-image.tsx`, `next/og`).

### Cambiado
- **Nombres = los de la tarjeta**: "Diablo de lata" (singular), "Danzante" (sin "de Yaruquíes" en
  títulos), `nombresAlt` de Aya Uma "Diablo Huma". Slugs intactos.
- **Inicio**: "Cómo funciona" = escenas fijas con fundido (intro → Escanea → Descubre → Colecciona, puntos
  de progreso); paso 1 = tarjeta 3D que se inclina con el mouse, se gira al clic y se mece sola en táctil;
  visuales de los pasos 2-3 al 60 % (`zoom`) en móvil. Fuera "— opcional, con tu cuenta —" y
  "—su historia y su cosmovisión kichwa—".
- **`/personajes`**: una sola pantalla — grilla 3×2 (2×3 móvil) con foto real de pase (`FOTO_PASE`),
  título = nombre impreso de la tarjeta, subtítulo kichwa con excepciones (`SUBTITULO`: Aya Uma →
  "Aya Huma", Cucurucho → "Chuku runa"), velo oscuro para leer los títulos, "Más personajes, próximamente".
  El acordeón `PersonajesLibro` sigue en el cross-sell de la ficha y en `/mis-personajes`.
- **Ficha — "Descubre su historia"** (`HistoriaPresentacion`): escenas fijas con fundido, título fijo
  arriba en cada punto, pista animada "Desliza para seguir", puntos de progreso. Sin la leyenda repetida.
- **Ficha — "Míralo de cerca"** (`AnatomiaSection`): escenario con la proporción exacta de la foto (los
  pines antes caían mal por `object-contain`), cámara que acerca y centra cada pieza (límite para no
  mostrar bordes vacíos), pines más visibles fuera de la cámara; personaje completo al entrar y al
  terminar. Aya Uma: hotspot "fuete" → "zamarro" (texto redactado por Claude, revisar con el artesano).
- **Ficha — galería "En el pase"** (`GaleriaSection`): foto grande + 2 debajo, flechas que pasan de 3 en
  3 (‹ grupo de total ›), visor a pantalla completa con descripción y flechas abajo. Solo fotos `en-pase`,
  sin afiches. Sin textos en la grilla.
- Cerrar sesión en `/mis-personajes` → vuelve al inicio.

### Eliminado
- `MarqueeStrip` (barra de nombres del inicio) y los indicadores "Descubrir ↓" (hero del inicio y de la ficha).
- Ficha: `StatsAnimados` (Origen/Festividad/También conocido como; el archivo queda sin uso), sello
  "Anatomía completa" y claves `anatomia.sello_*`/`faltan_*`, `presentacion.eyebrow`, `galeria.hint`.

### Probado y descartado (no repetir sin pedirlo)
- Franja de íconos de la tarjeta bajo el hero → "peor"; se quitó la sección entera.
- Reemplazar el video del hero por una presentación de fotos (pase + imán) → no le gustó; volvió el video.
- Intro de 3 s con solo el video (header y textos ocultos) → se quitó.
- La galería en escenas con fundido o tira horizontal (se maquetaron; eligió el mosaico).

## [0.10.0] — 2026-10-13 — `/pases` como ventana única y limpieza de la sección

PR #83 (`refactor/pases-limpieza`). `/pases` deja de ser una página con scroll (mapa nacional + secciones
Recorrido / Calendario / Información apiladas) y pasa a ser una ventana fija de tres vistas que se relevan
por transición. El recorrido sale de la ficha del personaje.

### Cambiado
- **Vista país**: índice de tarjetas de provincia a ventana completa (`ProvinciaCard`: silueta SVG de la
  provincia, nº de pases, próxima fecha, foto de fondo donde existe) + resumen (provincias · pases ·
  próxima fiesta). Ya no se muestra el mapa general.
- **Vista provincia**: el mapa (`interactive: false`) hace zoom a la ciudad y dibuja todas sus rutas; al
  lado, los pases en tarjetas paginadas con flechas (`ListaPaginada`, sin scroll). Sin ruta trazada →
  tarjeta apagada "Próximamente". Calendario e Información se fundieron en las tarjetas.
- **Vista pase** ("Un pase, un camino", `RecorridoScrollytelling`): única con scroll. Transiciones de
  entrada, salida y entre pases; el scroll pasa las fotos de cada parada antes de seguir (antes rotaban
  con un temporizador); cierre con "Cuándo es" + 2 pases sugeridos; ficha rápida fecha · ciudad · paradas.
- Tipografía más grande en las tres vistas.

### Eliminado
- Ficha del personaje: `PaseInmersivo` ("Recorrido 3D") y `CuandoVerloSection`.
- `/pases/[slug]` (308 a `/pases`), `RecorridosProvincia`, `RecorridoProvinciaSection`, `ProvinciaDetalle`,
  `CalendarioGrid` (módulo `festividades`), selector "Cambia de pase" de la cabecera del recorrido.
- `recorridoDePersonaje()`, `provinciaDePase()`, campo `defaultPaseSlug` de `recorrido.json`, namespace
  i18n `pase_inmersivo` y ~30 claves sin uso. Footer en `/pases` (`FooterSegunRuta`).

### Corregido
- Los marcadores de provincia del mapa perdían el tamaño de su punto al re-mostrarse (`display: ""`).
- Con `interactive: false` la atribución compacta de MapLibre nunca se plegaba y tapaba el mapa en móvil.

---

## [0.9.0] — 2026-10-06 — QR único por personaje, ficha abierta y guardado opcional

Rama `refactor/qr-unico-ficha-abierta`. Plan: `docs/PLAN-QR-UNICO.md`.

### Cambiado
- La ficha `/personajes/[slug]` es **abierta**: sin redirect a `/desbloquear`; Despertar, Recorrido 3D y
  Anatomía visibles para todos y en el HTML del servidor.
- QR de imprenta regenerados: `https://nunna-ecu.com/es/personajes/<slug>?origen=qr`.
- `PersonajesLibro`: sin candados; marca "✓ En tu colección". `ProductoSection`: paso 04 "Guárdalo en tu
  colección (opcional)".
- `/login` usa el nuevo `AuthOpciones` (Google + enlace mágico).

### Añadido
- `GuardarPersonaje` + `CentinelaGuardar`: modal "Guarda a {nombre}" al terminar la ficha (solo llegada por
  QR), auto-guardado con sesión, sello en la ficha y certificado por personaje.
- `lib/qr-origen.ts` (+ tests), RPC `save_personaje`, namespace i18n `guardar`.

### Eliminado
- Desbloqueo por código: `/desbloquear/[slug]` (308 a la ficha), `DesbloquearForm`, `DesbloqueoHero`,
  `GatedPageRedirect`, `HeroGated`, `AnatomiaGated`, `PaseInmersivoGated`, `scripts/seed-codes.mjs`,
  namespace i18n `desbloquear`, RPC `redeem_code`/`check_code_valid`/`check_code_status`.

---

## [0.8.0] — 2026-09-21 — Estantería de personajes, foto de grupo y fix del toque en móvil

PR #80 (`feat/ficha-mejoras-diseno`) y PR #81 (`fix/libro-imagen-grupo-toque-movil`). La lista de los 6
personajes deja de ser un grid y pasa a una estantería horizontal de "lomos".

> Nota: las entradas de Cucurucho + Danzante de Yaruquíes (2026-09-10/12) no están en este changelog; su
> detalle vive en `docs/PLAN-CUCURUCHO-DANZANTE.md`.

### Añadido

- **`PersonajesLibro.tsx`** (nuevo — `modules/personajes/components/`): fila horizontal de lomos; los
  colapsados muestran el nombre en vertical, el activo se ensancha con portada + leyenda + CTA. El ancho anima
  con una sola transición CSS de `flex-grow`; autoplay cada 4200 ms que se pausa al interactuar y respeta
  `prefers-reduced-motion`; el estado de bloqueo se resuelve dentro (`useColeccion()`).
- **Campo `imagenGrupo`** (foto de los 4 imanes juntos, landscape) en `PersonajeListItem`
  (`packages/types`), `personajes.service.ts`, `PersonajeLite` y `personajes.json` para Aya Uma, Payaso,
  Diablos de lata, Cucurucho y Danzante. Desde `sm` el lomo activo la usa en vez del retrato.
- `PersonajeLite.leyenda` (frase corta) para `/mis-personajes`.

### Cambiado

- `/personajes`, el cross-sell al pie de la ficha y `/mis-personajes` usan `PersonajesLibro` en vez de
  `PersonajesGrid` / `PersonajesEscenario` / el grid inline de `ColeccionClient`.
- CTA "Desbloquear / Ver ficha": grande desde `sm`; en móvil compacto (`px-2.5`, 11 px) con contenedor `p-3`.
- Imán de 4 colores del Payaso: `.webp` → `.png` (`imagenGrupo` y entrada de galería).
- Banners con texto en inglés recortados y animaciones de la ficha pulidas (`64543bf`).

### Corregido

- **Móvil: el primer toque en un lomo inactivo navegaba a `/desbloquear/[slug]`** en vez de expandirlo. El toque
  dispara `mouseenter` emulado y `focus` antes del `click`, dejando el lomo ya activo. Ahora el hover solo cuenta
  con mouse real (`onPointerEnter` + `pointerType`) y el foco solo por teclado (`:focus-visible`). Verificado con
  emulación táctil: 1er toque expande, 2º navega.
- **CTA recortado en móvil:** el botón medía 101 px dentro de un lomo de ~110 px con padding; ahora 91 px.
- **Foto rota en la galería del Payaso:** al pasar el imán de 4 colores a `.png` se borró el `.webp` pero la entrada
  de `multimedia` (`orden: 13`) seguía apuntándole.

### Eliminado

- `PersonajesGrid.tsx`, `PersonajeCard.tsx` y `PersonajesEscenario.tsx` (sin uso).

### Entorno de desarrollo (documentado en `CLAUDE.md`)

- Dos `next dev` a la vez comparten `apps/web/.next` y se pisan los chunks (`Cannot find module
  './vendor-chunks/…'`).
- `node_modules` evictado por iCloud (flag `dataless`) rompe el arranque de `next dev`; arreglo: borrar
  `node_modules` y `pnpm install --frozen-lockfile --package-import-method=copy`.

### Pendiente

- Foto propia y de mayor resolución para el lomo (hoy ~1000 px estirados a ~950 px, con `object-top` se recorta
  ~46 % de abajo) y pasar a WebP el PNG del Payaso, el JPEG de Diablos y el JPG cenital.
- Archivos sin referenciar sin commitear: PNG sueltos del danzante y `public/personajes/otros/`.
- Audios de hero (`/audio/*-ambiente.mp3`) siguen sin existir: 4 rutas rotas en `personajes.json`.

---

## [0.7.0] — 2026-09-08 — Recorrido inmersivo 3D en la ficha del personaje

Rama `feat/fotos-personajes-galeria`. La sección "Cuándo y dónde verlo" de la ficha
`/personajes/[slug]` (lista plana de pases con fecha) se reemplaza por un **recorrido con scroll**
del pase real, con el panel narrador en 3D.

### `PaseInmersivo.tsx` (nuevo — `modules/personajes/components/`)

Reusa la mecánica de `RecorridoScrollytelling` de `/pases` (`getRouteAtProgress`, `paintMap`, init
de MapLibre perezoso por `IntersectionObserver`, `300vh` sticky `top-16`, punto rojo sincronizado al
scroll, timeline), pero para **un solo pase** y con el panel narrador en 3D:

- Contenedor con `perspective: 1400px`; al cambiar de parada la foto entra desde
  `rotateY:-18° / translateZ:-160px / y:32` → reposo (`cubic-bezier(.22,1,.36,1)`, 0.85s).
- Capa de profundidad: la misma foto, detrás, `translateZ(-90px)` + `blur-xl` + `opacity-40`.
- Parallax vivo con el puntero (`rotateX/rotateY` spring, solo `pointerType === "mouse"`) +
  inclinación `rotateX` ligada a `scrollYProgress`, en una capa interna para no chocar con el giro
  de entrada del contenedor.
- La parada del personaje dueño de la ficha se resalta: pin del mapa más grande, dot del timeline
  con anillo del color de origen, badge "Aquí va {nombre}". Su enlace "ver su ficha" se oculta
  (ya estás en ella); las otras paradas sí enlazan a `/personajes/[slug]`.
- `prefers-reduced-motion` → sin transformaciones 3D, cae al crossfade + `y` como el original.

### `PaseInmersivoGated.tsx` (nuevo) — mismo patrón que `AnatomiaGated`

`useDesbloqueo(slug)`: bloqueado o sin resolver → no renderiza nada (el CTA vive en el hero y la
ficha entera redirige a `/desbloquear/[slug]`); desbloqueado o backend apagado → `PaseInmersivo`.

### Datos y selección de recorrido

- `recorrido.service.ts`: nueva función `recorridoDePersonaje(recorridos, slug)` — el primer
  recorrido **no demo** cuyos waypoints incluyan al personaje; si solo lo mencionan demos, el
  primero de esos; `null` si ninguno lo incluye (la sección no se monta). Hoy los 4 personajes
  publicados caen en `instituto-tecnologico-riobamba` (real, 4 paradas, 4 fotos).
- No se agregó ningún archivo de datos nuevo — se reusa `recorrido.json` tal cual.
- i18n: namespace nuevo `pase_inmersivo` en `es.json` / `en.json`.

### Ficha `/personajes/[slug]`

- `page.tsx`: `<CuandoVerloSection>` (sección 4) → `<PaseInmersivoGated>`. `CuandoVerloSection.tsx`
  queda en el repo sin uso (como `NarrativaSection.tsx`). El conteo de festividades sigue
  alimentando `StatsAnimados` desde `pasesDelPersonaje`.

### Tiles del mapa — CARTO → OpenFreeMap

Al montar el mapa nuevo se detectó que **CARTO cerró su CDN raster keyless** (2025): cada tile
`{a-d}.basemaps.cartocdn.com/dark_all/...` vuelve como un PNG placeholder 256×256 con la marca de
agua "API KEY REQUIRED" (HTTP 200). Afectaba **todos** los mapas de la app (`/pases` + la ficha).

`lib/map/tile-style.ts` pasó de un objeto `StyleSpecification` raster hecho a mano a una **URL** de
estilo vector: **OpenFreeMap** `https://tiles.openfreemap.org/styles/dark` — sin API key, sin límite
de uso, atribución OSM incluida en el propio style JSON (proyecto comunitario de OpenStreetMap).
Override con `NEXT_PUBLIC_MAP_STYLE_URL` (p. ej. CARTO con `?api_key=`, Stadia, o un pmtiles propio).
`TILE_STYLE` es ahora un string; los 4 consumidores (`MapaEcuador`, `RecorridosProvincia`,
`RecorridoScrollytelling`, `PaseInmersivo`) no cambian — MapLibre acepta URL u objeto en `style`.

---

## [0.6.0] — 2026-09-03 — Recorrido con scroll restaurado + rutas de prueba para todas las provincias

Rama `feat/pases-recorrido-scroll`. La pestaña `/pases` mostraba "próximamente" en la sección
Recorrido de casi todas las provincias (solo Chimborazo tenía rutas trazadas, y sin la experiencia
narrativa que existía antes). Esta entrega la completa.

### `RecorridoScrollytelling.tsx` (nuevo — restaura `PaseMapSection`, retirado el 2026-08-10)

Recorrido de un solo pase que **avanza con el scroll**: `300vh` scroll-pinned, mapa 55% + panel
narrador con la foto del personaje de cada parada, el punto rojo viaja calle por calle sincronizado
al scroll, timeline de paradas y panel de cierre con botón al calendario de la provincia. Carrusel
táctil en móvil, respeta `prefers-reduced-motion`, init de MapLibre perezoso por `IntersectionObserver`.

- **Convive con `RecorridosProvincia`** (no lo reemplaza): la sección Recorrido es ahora el mapa
  general de todas las rutas (con chips) **arriba** + el scrollytelling del pase elegido **abajo**.
  El wrapper nuevo `RecorridoProvinciaSection.tsx` posee `paseSlug` y lo comparte con las dos vistas
  — elegir un chip arriba cambia el pase que recorre el scrollytelling, y viceversa.
- Correcciones respecto al `PaseMapSection` original: namespace i18n `pases.recorrido` (el viejo
  `home.recorrido` se había borrado); `TILE_STYLE` compartido de `lib/map/tile-style.ts` con
  `attributionControl: { compact: true }` (el original lo tenía en `false`, contra la nota de
  CLAUDE.md); link "ver ficha completa" a `/personajes/[slug]` real vía `<Link>` de next-intl (el
  original iba al catálogo genérico), oculto cuando el waypoint no tiene ficha.

### Capa de datos — `personajeSlug` opcional en el waypoint

`recorrido.service.ts`: un waypoint puede venir **sin `personajeSlug`** ("inline"), con `nombre` y
`leyenda` en el propio JSON. En ese caso `slug` queda `undefined` (sin link a ficha) y el visual
cae a `OrigenPlaceholder` en vez de una foto. Nuevo flag `esDemo` derivado de `pase.demo`. Permite
sembrar recorridos en provincias cuyo catálogo de figuras todavía no existe en `personajes.json`,
sin crear fichas de personaje a medias.

### Contenido de prueba — `recorrido.json` de 3 a 9 recorridos

- **+1 real de Chimborazo**: `nino-familia` (Parque Guayaquil → Oratorio de Santa Rosa) con los 4
  personajes que ya tienen fotografía de pase.
- **+5 demo** (`demo: true`), una por cada otra provincia con pases: Cotopaxi (Mama Negra),
  Tungurahua (Diablada Pillareña), Azuay (Niño Viajero), Imbabura (Fiesta del Yamor), Pichincha
  (Fiestas de Quito). Calles reales de cada ciudad (horneadas con `scripts/build-route.mjs` / OSRM),
  waypoints inline con nombres de figuras reales de cada fiesta y una leyenda breve. La UI las marca
  ("ruta de referencia · pendiente de verificación en campo" en el scrollytelling, "· ref." en los
  chips). ⚠ **Las coords ancla de las 5 demo son aproximadas** — pendiente de verificación en campo
  (ver `docs/AGREGAR-PROVINCIA.md` y CLAUDE.md § Siguiente).

### i18n

Namespace nuevo `pases.recorrido` (es/en) + `pases.mapa.ref_corto`. El `home.recorrido` retirado
en 0.5.0 **no** se reintrodujo — las claves viven ahora bajo `pases`.

### Otros

- `RecorridosProvincia.tsx`: prop `onSelectPase`; popup y grilla de personajes toleran waypoints sin
  `slug`/`imagen` (link omitido, `OrigenPlaceholder` de respaldo).
- Tests: `recorrido.service.test.ts` cubre el waypoint inline y `esDemo`;
  `provincias.service.test.ts` — el test que asumía "hay provincias marcadas sin ninguna ruta" se
  reescribió para verificar el mecanismo (cobertura parcial por pase), ya que ahora toda provincia
  con pases tiene ≥1 ruta.

---

## [0.5.0] — 2026-08-15 — Mapa nacional MapLibre, fixes de producción y setup de Resend

Cubre PR #63–#68. #63 (mapa nacional + fusión de `/calendario`) ya estaba documentado en
`CLAUDE.md` (sección `/pases`); esta entrada se enfoca en los fixes y features posteriores,
descubiertos al revisar el sitio recién desplegado.

### Fixes en producción (PR #64, #65, #66)

- **Crash al navegar fuera de `/pases`** (`MapaEcuador.tsx`): los 4 `useEffect` del mapa
  limpian en orden de declaración al desmontar; el cleanup del efecto de Hover corría
  después del de Init (que ya había llamado `map.remove()`), y seguía llamando
  `setFeatureState` sobre un mapa MapLibre ya destruido → `Cannot read properties of
  undefined (reading 'setFeatureState')`, tumbaba toda la app. Fix: ref `mapRemovedRef`
  marcado en el cleanup de Init, respetado por el cleanup de Hover.
- **Mapa nacional se veía completamente en negro**: `maplibre-gl` trae su propia hoja de
  estilos con `.maplibregl-map { position: relative }`, que se aplica al contenedor apenas
  se inicializa el mapa y le gana a la clase `absolute` de Tailwind por orden de carga de
  CSS. Sin `position: absolute`, `inset-0` deja de funcionar, el contenedor colapsa a
  `height: 0`, y MapLibre cae a su canvas por defecto (480×300). Fix: mover
  `position`/`inset` a inline style (máxima especificidad, gana siempre sobre cualquier
  stylesheet externa).
- **Fotos de portada desactualizadas**: nuevas fotos del imán (fondo transparente,
  recortadas al bounding box) para Payaso, Diablos de lata y Perro — la de Perro traía
  mucho espacio vacío alrededor de la figura en el archivo original. Aya Uma no cambió.
  Mismo path que las portadas actuales (`public/personajes/[slug].webp`), sin tocar
  `personajes.json` ni ningún componente.
- **Resumen editorial se veía como un muro de texto** en `QuoteRevelacion.tsx` (reproducido
  en Aya Uma): el `resto` plegado bajo "Leer más" se pintaba en un solo `<p>` con el string
  crudo de `personajes.json`; cuando el resumen trae varios párrafos separados por línea en
  blanco, el navegador colapsa esos `\n\n` a un espacio. Fix: separar `resto` por línea en
  blanco y renderizar cada párrafo en su propio `<p>` con espaciado entre ellos.

### Selector de pases en `RecorridosProvincia.tsx` (PR #67 — ⚠ ver Pendientes)

Provincias con varios pases trazados (ej. Chimborazo, 3 rutas) solo mostraban todas las
rutas a la vez, con los personajes visibles únicamente al pasar el mouse por cada marcador
del mapa uno por uno. Los chips de la leyenda (color ↔ pase) ahora son botones:
- **"Todos"** — comportamiento original, las N rutas a la vez.
- **Un pase específico** — atenúa/oculta las demás rutas y marcadores, la cámara encuadra
  solo esa ruta (`fitBounds`), y aparece una grilla "Personajes de este pase" (foto + link
  a la ficha) para no depender de pasar el mouse marcador por marcador.
- Con un solo pase trazado no cambia nada (sigue como leyenda simple, sin botón).

### Email del magic-link — Resend como SMTP custom (PR #68, solo docs)

El correo del magic-link (`ColeccionProvider.signInWithEmail`) sale hoy por el SMTP
compartido de Supabase: rate-limit bajo, mala reputación de IP (cae en spam) y sin
branding. Se agrega el runbook completo (`supabase/RESEND-SETUP.md`) + plantillas HTML
branded (`supabase/email-templates/{magic-link,confirm-signup}.html`) para configurar
Resend como SMTP custom de Supabase Auth. **No toca código de la app** — mismo
`signInWithOtp`, mismo `?unlock_code=` en la URL. Los pasos manuales (verificar dominio en
Resend, cargar credenciales en el dashboard de Supabase, pegar las plantillas) quedan
pendientes de ejecución — ver Pendientes abajo.

### Pendientes

- **⚠ PR #67 no llegó a `main`.** Se abrió con base `fix/mapa-ecuador-setfeaturestate-crash`
  (para poder probarlo, ya que sin esos fixes el mapa no renderiza) y se mergeó ahí — pero
  esa rama se mergeó a `main` de forma independiente por otro PR (#64), dejando el commit
  del selector de pases (`eb7f322`) huérfano en una rama que ya no apunta a nada útil desde
  `main`. El código no se perdió (`git ls-remote` confirma que
  `feat/selector-pases-recorrido` sigue en origin), pero **hay que abrir un PR nuevo de
  `feat/selector-pases-recorrido` contra `main`** para que el selector de pases llegue a
  producción.
- **Resend**: pasos manuales fuera del repo (dominio verificado, credenciales SMTP,
  plantillas pegadas en el dashboard) — sin esto el gating sigue funcionando igual, solo
  que el correo sigue saliendo del SMTP default de Supabase.
- **WhatsApp como canal alternativo** (código de desbloqueo o magic-link): evaluado a nivel
  de viabilidad, no implementado. Dos rutas posibles — Supabase Phone Auth + Twilio Verify
  (nativo, pero requiere número de WhatsApp Business aprobado por Meta, trámite de
  días/semanas) o reenviar el mismo magic-link por WhatsApp desde un endpoint server-side
  nuevo (primer uso real de `SERVICE_ROLE_KEY` en runtime, rompe un poco el "sin backend
  propio"). Sin decisión tomada.

---

## [0.3.0] — 2026-07-12 — Rediseño cinematográfico de la ficha + fixes de desbloqueo

> ⚠ Entre 0.2.0 y esta versión hubo trabajo no registrado aquí (eliminación de Directus,
> desbloqueo de imanes, experiencia v2 fases 1/4, retiro del quichua/glosario, etc.).
> El registro fiel de ese período vive en `CLAUDE.md` (Estado actual + Decisiones) y el
> historial de git. Esta entrada cubre los PR #45 y #46.

### Rediseño cinematográfico de `/personajes/[slug]` (PR #46)

**Componentes nuevos** (`modules/personajes/`)
- `QuoteRevelacion.tsx` — "La Voz del Espíritu": el resumen editorial se pinta palabra por
  palabra sincronizado al scroll; comilla con glow del acento; línea de los tres mundos
  (Uku/Kay/Hanan Pacha) con hover, solo para origen prehispánico
- `StatsAnimados.tsx` — "Los Números Sagrados": ficha de datos como tarjetas con tilt 3D,
  íconos SVG que se dibujan (chakana / máscara / convergencia) y contador animado de
  festividades (cruce real con `pases.json`)
- `SecretoRitual.tsx` — "El Ritual del Desbloqueo": partículas doradas orbitando la card
  sellada → convergencia → destello radial → texto que se descifra carácter a carácter →
  sello circular "SECRETO REVELADO"; una sola vía (revelado queda revelado)
- `PersonajesEscenario.tsx` — cross-sell como escenario teatral 3D: tarjeta central al
  frente, laterales en perspectiva (`rotateY ±15°`); hover/tap la trae al centro y muestra
  su leyenda como texto de relación. Reemplaza a `PersonajesCarrusel` en la ficha
- `hooks/useParticleCanvas.ts` — canvas nativo compartido (modos `drift`/`orbit`,
  `converge()`, cleanup rAF, apagado con reduced-motion)
- `hooks/useTilt3D.ts` — tilt 3D con springs según posición del mouse

**Componentes refactorizados**
- `HeroDespertar.tsx` — entrada cinematográfica al despertar (zoom-out 1.35→1.0 + blur que
  se disuelve), 12 puntos de luz en canvas, ondas concéntricas en el botón de audio mientras
  suena, indicador de scroll como línea SVG que se dibuja
- `NarrativaSection.tsx` — número de capítulo con flip split-flap, serpiente SVG de progreso
  entre capítulos (puntos clicables), `palabrasClave` del JSON enfatizadas en los capítulos y
  términos kichwa con tooltip de traducción (glosario **tentativo** — revisar con hablante
  nativo); el secreto delega en `SecretoRitual`
- `AnatomiaSection.tsx` — zoom suave (1.22) hacia el hotspot activo con `transformOrigin` en
  el pin (queda anclado); anillos concéntricos escalonados tipo onda sonora en el pin activo
- `GaleriaSection.tsx` — efecto carta al hover (elevación + glow del acento), swipe
  horizontal en el lightbox, caption con entrada desde abajo

**Tipos y datos**
- `Narrativa.palabrasClave?` y `PersonajeListItem.leyenda?` en `@seres-del-pase/types`;
  `toListItem()` mapea la leyenda (texto de relación del escenario)

**Decisiones**
- Sin GSAP (decisión previa del proyecto se mantiene): todo con Framer Motion + canvas nativo
- Anatomía sigue vertical en móvil (IntersectionObserver) — el scroll horizontal scroll-linked
  es lo que iOS Safari congela
- Todo respeta `prefers-reduced-motion` y los acentos por origen existentes

### Fixes de verificación del desbloqueo (PR #45)
- El submit respeta `checkCodeStatus` en tiempo real; solo bloquea ante código CONFIRMADO
  como inválido, nunca por error de red/RPC (la función faltaba en el Supabase de producción
  y el primer fix bloqueaba todos los canjes)
- Con sesión activa ya no se pide correo (canje directo por `redeemCode`)
- `DespertarAnimation.tsx` — animación a pantalla completa tras el canje: grid 2×2 de los 4
  personajes que se ilumina según la colección y navega a la ficha (~2.2s; inmediata con
  `prefers-reduced-motion`)

### Infraestructura
- `output: "standalone"` probado y **revertido** (PR #44 → revert): ~156MB vs ~384MB en local,
  pero 502 total al desplegar en Railway. No reintroducir sin reproducir el fallo real
  (ver decisión en `CLAUDE.md`)

### Documentación
- `CLAUDE.md`: registra PR #45/#46 y la decisión del revert de standalone
- `docs/CHANGELOG.md`: esta entrada

---

## [0.2.0] — 2026-05-25 — MVP conectado + catálogo base

### Modelo de negocio definido
- Producto: llaveros 3D de personajes ecuatorianos con QR
- QR → `/es/personajes/[slug]` — la ficha del personaje es el producto digital
- Infraestructura: todo en Railway (no Vercel)

### Infraestructura
- Directus desplegado en Railway conectado a Supabase
- `apps/web/.env.local` configurado con credenciales reales de producción
- 13 colecciones creadas en Directus via `scripts/setup-directus.mjs`
- Script idempotente: se puede re-ejecutar sin duplicar datos

### Contenido cargado
- **8 personajes** con fichas completas: Aya Uma, Curiquingue, Sacha Runa, Payaso, Rey Moro, Capitán, Ángel, Perro
- **8 entradas** de glosario kichwa (Aya Uma, Aya, Uma, Kallpa, Pachamama, Hanan Pacha, Kay Pacha, Yanantin)
- **1 pase**: Corpus Christi de Riobamba con ubicación Centro Histórico
- Aya Uma vinculado al Corpus Christi como personaje principal

### Correcciones técnicas
- `i18n/request.ts`: tipo `AbstractIntlMessages` en lugar de `Record<string, unknown>`
- `lib/directus.ts`: eliminados campos `createdAt`/`updatedAt` (no existen en Directus — usar `date_created`)
- `lib/directus.ts`: fix de cast `as unknown as` para evitar error TS de conversión
- Campo `origen` en personajes: códigos cortos (`prehispanico | colonial | mestizo | mixto`)

### Documentación
- `CLAUDE.md`: reescrito con estado real, modelo de negocio, decisiones tomadas
- `docs/IMPLEMENTACION.md`: actualizado para Railway, fases actuales
- `docs/CHANGELOG.md`: este archivo
- Eliminado: `vercel.json` (decisión: Railway en lugar de Vercel)
- Eliminado: `docs/PLAN.md` (redundante con `Guia.md`)
- Memoria persistente: `project_modelo_negocio.md`

---

## [0.1.0] — 2026-05-25 — Estructura base + frontend funcional

### Añadido

**Monorepo**
- `package.json` raíz con Turborepo (build, dev, lint, type-check)
- `pnpm-workspace.yaml` + `turbo.json`
- `.gitignore`, `.env.example`, `README.md`
- `.github/workflows/ci.yml` con lint, type-check, build en Node 20

**Frontend — `apps/web`**
- Next.js 15.1 App Router + TypeScript estricto
- Rutas localizadas `app/[locale]/` con `generateStaticParams`
- Páginas: landing, /personajes, /personajes/[slug], /pases, /glosario
- Layout con skip-to-content, Header fijo, Footer
- Componentes: Header, Footer, PersonajeCard, Badge
- Sistema de diseño: paleta andina, Fraunces serif, modo oscuro
- i18n: es/qu/en con pathnames localizados
- Cliente Directus: `lib/directus.ts`

**Backend — `apps/api`**
- NestJS con Fastify adapter
- Módulo `busqueda`: full-text + semántico pgvector (esqueleto Fase 3)
- Módulo `webhooks`: invalida caché Next.js on-demand
- Swagger en `/docs`

**Paquetes compartidos**
- `packages/types`: tipos TypeScript del dominio
- `packages/ui`: componente Badge
- `packages/config`: TSConfig, ESLint base

**Base de datos**
- `prisma/schema.prisma` v5: todos los modelos del dominio

**Documentación**
- `CLAUDE.md`, `docs/IMPLEMENTACION.md`, `Guia.md`
- `docs/decisiones/`: ADRs (Tailwind v3, Prisma v5, Supabase)
- `.claude/skills/run-web/SKILL.md`

### Cambios respecto al plan original

| Plan | Cambio | Razón |
|------|--------|-------|
| Tailwind v4 | → v3 | No genera utilities en pnpm monorepo + Next.js 15.1 |
| `prisma@^6` | → `^5` | v6 cambió API de datasource |
| `tailwind.config.ts` | → `.js` CommonJS | PostCSS no carga configs TypeScript |
| `next dev --turbopack` | → `next dev` | `experimental.typedRoutes` incompatible |
| Vercel (frontend) | → Railway | Centralizar infraestructura |
