# Agregar un personaje al catálogo

Todo lo que renderiza un personaje (grid de `/personajes`, ficha `/personajes/[slug]`, cross-sell,
`sitemap`, colección, logros, QR, siembra de códigos) sale de **una entrada en
`apps/web/lib/data/personajes.json`**. `getPersonajes()` / `getPersonaje()` no tienen listas fijas:
añadir la entrada + las imágenes es casi todo el trabajo.

> ⚠️ **Verifica el contenido antes de cargarlo.** Nombres originarios, historia, simbolismo y
> atribución del artesano son datos culturales: vienen de una fuente real (bibliografía, la
> comunidad, el propio artesano), no de memoria. **Cita las fuentes** en `narrativa.secreto` y en la
> `descripcion` cuando afirmes algo histórico. Licencia del contenido: CC BY-NC-SA 4.0.

> ⚠️ **El `slug` es un contrato permanente.** Se imprime en el QR del imán. Una vez impreso no se
> puede cambiar sin dejar 404s. Si algún día hay que renombrarlo: cambia `slug` en el JSON **y**
> agrega `{ from, to }` en `lib/data/slug-aliases.ts` (nunca lo borres). Elige el slug **antes** de
> generar los QR. Para nombres que pueden colisionar entre regiones usa desambiguador
> (`danzante-pujili`, `mama-negra-latacunga`); los slugs de Riobamba ya impresos se congelan.

---

## Los archivos

| Archivo | Qué aporta | ¿Obligatorio? |
|---|---|---|
| `apps/web/lib/data/personajes.json` | La entrada completa del personaje | **Sí** |
| `apps/web/public/personajes/[slug]/` | Carpeta de imágenes (una por slug) | **Sí** (al menos la portada) |
| `apps/web/public/headers/[slug]-banner.webp` | Banner landscape del hero de la ficha | Recomendado |
| `apps/web/public/personajes/personaje_ingreso/[slug]-inicio.webp` | Foto de escena del hero de `/desbloquear/[slug]` | Recomendado (cae a `imagenBanner`) |
| `apps/web/public/audio/[slug]-ambiente.mp3` | Audio ambiente opt-in del hero v2 | Opcional |
| `apps/web/lib/data/pases.json` | Cruza el personaje con una festividad (`personajeSlug`) | Recomendado |
| `apps/web/lib/data/recorrido.json` | Añade el personaje como parada de un recorrido | Opcional |

Nada en `messages/*.json` — no hay copy por personaje; el contenido vive en el JSON (solo español,
el locale `en` muestra el mismo texto).

---

## Paso 1 — Imágenes

Convención (ver CLAUDE.md § "Imágenes"): **una carpeta por slug**, nombre autodescriptivo
`[slug]-[seccion]-[descripcion].[ext]`. El `id` de cada `Media` es el nombre del archivo sin
extensión.

```
public/personajes/[slug]/
  [slug]-hero-figura-<desc>.webp      → imagenPortada (figura del imán, frontal, fondo limpio)
  [slug]-pase-<desc>.webp             → titulo:"en-pase"  (el personaje real en la festividad)
  [slug]-iman-<desc>.webp             → titulo:"proceso"  (el imán sobre fondo limpio)
  [slug]-taller-<desc>.webp           → titulo:"proceso"  (la pieza entre filamentos)
  [slug]-escenario-<desc>.webp        → titulo:"proceso"  (el imán compuesto en paisaje)
public/headers/[slug]-banner.webp     → imagenBanner (1376×768)
public/personajes/personaje_ingreso/[slug]-inicio.webp → imagenIngreso (landscape)
```

| Rol | Mínimo | Notas |
|---|---|---|
| `imagenPortada` | **1** | retrato ~2:3 (referencia 658×1014), ≥ 650 px de ancho — la lupa de `AnatomiaSection` la reencuadra al 420 % |
| `imagenBanner` | 1 | 1376×768; sin ella el hero cae a `OrigenPlaceholder` |
| `en-pase` | **3** | van **primero** en la galería + alimentan los waypoints del recorrido + las 3 primeras son el fallback de los beats del modo presentación |
| `iman` (proceso) | 1 | el producto físico |
| `taller` / `escenario` | 0 | opcionales |

> `public/personajes/otros/` es un buzón para figuras sin ficha y material sin clasificar — **nada
> de ahí se referencia desde el JSON**. Si vas a publicar una figura que hoy vive en `otros/`,
> mueve y renombra sus archivos a `public/personajes/[slug]/`.

---

## Paso 2 — La entrada en `personajes.json`

Añade un objeto al array. Campos que el servicio (`lib/services/personajes.service.ts →
toPersonaje`) lee:

```jsonc
{
  "id": "cucurucho",                       // = slug
  "slug": "cucurucho",                     // ⚠ contrato QR permanente
  "nombre": "Cucurucho",
  "nombreKichwa": "…",                     // opcional — omítelo si la figura no tiene nombre kichwa
  "nombresAlt": ["…", "…"],                // 2–3 nombres alternativos (se muestran en StatsAnimados)
  "origen": "colonial",                    // "prehispanico" | "colonial" | "mestizo" | "mixto"
  "resumen": "74–119 palabras…",           // OG description + primera pantalla de la ficha
  "resumenCorto": "Una frase gancho.",     // opcional; si falta se corta la 1ª frase del resumen
  "descripcion": "<h2>…</h2><p>…</p>",     // HTML, 3–4 bloques h2+p
  "simbolismo": "2–3 frases.",             // opcional
  "experiencia": true,                     // activa hero "Despertar" + Anatomía (requiere imagenPortada)
  "audioAmbiente": "/audio/cucurucho-ambiente.mp3",  // opcional; botón mudo si falta el archivo
  "imagenPortada": "/personajes/cucurucho/cucurucho-hero-figura-frontal.webp",
  "imagenBanner": "/headers/cucurucho-banner.webp",
  "imagenIngreso": "/personajes/personaje_ingreso/cucurucho-inicio.webp",
  "narrativa": {
    "leyenda": "Una línea potente.",
    "secreto": "Dato del artesano (con fuente). Pie de la sección historia.",
    "capitulos": [
      { "titulo": "…", "texto": "3–4 oraciones." },
      { "titulo": "…", "texto": "…" },
      { "titulo": "…", "texto": "…" }
    ],
    "palabrasClave": ["…"]                 // opcional — términos a enfatizar; los kichwa muestran tooltip
  },
  "hotspots": [                            // 3–4 elementos del traje — solo se renderiza si experiencia:true
    {
      "id": "capirote",
      "x": 50, "y": 12,                    // % sobre imagenPortada (origen arriba-izquierda)
      "titulo": "El capirote",
      "cuerpo": "Significado (1–3 frases).",
      "material": "…",                     // opcional → fila "Material"
      "artesano": "…"                      // opcional → fila "Quién lo hace"
    }
  ],
  "multimedia": [
    {
      "id": "cucurucho-pase-procesion-gran-poder",   // = nombre del archivo sin extensión
      "tipo": "imagen",
      "url": "/personajes/cucurucho/cucurucho-pase-procesion-gran-poder.webp",
      "altText": "…",                      // ⚠ OBLIGATORIO
      "titulo": "en-pase",                 // "en-pase" (va primero) | "proceso" | omitir
      "descripcion": "Texto en hover.",
      "orden": 1
    }
  ],
  "variantes": [], "elementos": [], "apariciones": [], "testimonios": [], "tags": [],
  "publicadoEn": "2026-09-08T12:00:00",
  "createdAt": "2026-09-08T12:00:00",
  "updatedAt": "2026-09-08T12:00:00"
}
```

Notas:
- `toPersonaje()` inyecta `imagenPortada` como `multimedia[0]` automáticamente (id `${slug}-portada`).
  No la dupliques en el array.
- Sin `imagenPortada`, el personaje **no aparece** en `/personajes` (`withImage: true`) y
  `validate-data` **falla** si `experiencia: true`.
- `presentacion[]` (beats con visual + frase del autor) es opcional; si falta, los beats se derivan
  de `narrativa.capitulos` reusando las imágenes existentes. Ver CLAUDE.md § "Modo presentación".
- `origen` nuevo en el catálogo (p. ej. el primer `colonial`) crea un **grupo de logro nuevo** en
  `/mis-personajes` — no requiere código, pero tenlo presente.

---

## Paso 3 — Cruzar con una festividad (`pases.json`)

Para que la ficha muestre "N fiestas populares" (en vez del texto genérico) y el personaje aparezca
en el mapa nacional:

- **Festividad ya sembrada:** asígnale `"personajeSlug": "[slug]"` a un pase que hoy no tenga dueño.
  Es 1:1 — un pase, un personaje.
- **Festividad nueva:** añade el objeto a `pases.json` (ver `docs/AGREGAR-PROVINCIA.md` para la
  forma completa) con `provincia` (debe existir en `provincias.json`), `mes` (para que aparezca en
  `/pases` y cuente para su provincia) y `personajeSlug`.

---

## Paso 4 — Añadirlo a un recorrido (`recorrido.json`, opcional)

Añade un waypoint a `pases[].waypoints[]` del recorrido correspondiente:

```jsonc
{ "personajeSlug": "danzante", "coord": [lng, lat], "label": "Danzante", "orden": 5 }
```

Esto lo hace aparecer como parada del recorrido "Un pase, un camino" en `/pases`
(`RecorridoScrollytelling`), con foto, leyenda y enlace a su ficha. La ficha del personaje ya **no**
muestra recorrido (se retiró `PaseInmersivo`, 2026-10-13). Un waypoint sin `personajeSlug` es "inline"
(trae `nombre`/`leyenda` propios, sin link a ficha).

**Tras editar cualquier `coord`:** `node scripts/build-route.mjs` (necesita red — hornea la
geometría OSRM y alinea los pines a la calle; producción queda estática).

---

## Paso 5 — QR

La ficha es abierta (sin códigos desde 2026-10-06, ver `docs/PLAN-QR-UNICO.md`): basta con el QR.

```bash
# QR de imprenta (uno por personaje) → https://nunna-ecu.com/es/personajes/[slug]?origen=qr
node scripts/generate-qr.mjs
#   → recursos/qr-imprenta/qr-[slug].png (fuera de public/: no se publica)
```

El marcador `?origen=qr` es lo que habilita "guardar en mi colección"; no lo quites del QR. Escanea el PNG
con un teléfono real antes de mandarlo a imprenta.

---

## Paso 6 — Verificar

```bash
pnpm validate-data                                # integridad referencial (corre en CI y antes del build)
pnpm --filter @seres-del-pase/web type-check
pnpm --filter @seres-del-pase/web lint
pnpm --filter @seres-del-pase/web test
pnpm build                                        # SSG completo
graphify update .                                 # refrescar el grafo
```

Checklist manual (dev en `:3030`, **y en un móvil real** — el QR se escanea con el teléfono):
- [ ] `/es/personajes` → el lomo nuevo aparece
- [ ] `/es/personajes/[slug]?origen=qr` sin sesión → ficha completa; al final, modal "Guarda a {nombre}"
- [ ] Guardar (enlace mágico) → vuelve a la ficha, `DespertarAnimation` muestra **todas** las figuras + sello
- [ ] Ficha: hero Despertar · gancho + "Leer más" · StatsAnimados · modo presentación ·
      Anatomía con hotspots · Galería · cross-sell
- [ ] `/es/pases` → la tarjeta de su provincia existe; al abrirla, su pase aparece en la lista
      (y, si tiene waypoint, su parada sale en el recorrido)
- [ ] `/mis-personajes` → progreso y logros cuentan al personaje nuevo
- [ ] Compartir la ficha en WhatsApp → la preview OG luce bien
- [ ] Escanear `qr-[slug].png` con la cámara → aterriza en la ficha

---

## Qué NO hay que tocar (escala solo)

`app/sitemap.ts`, `generateStaticParams` de la ficha y de `/desbloquear`, `PersonajesGrid`,
`PersonajesEscenario` (cross-sell), `/mis-personajes` + logros, `scripts/generate-qr.mjs`,
`scripts/validate-data.mjs`, los tests — todos iteran el JSON.

## Tarjetas de 6 y "próximamente" (2026-12-11)

En la web es **una sola colección** (no se muestra "Serie I/II"); `tarjeta.serie` solo dice a qué tarjeta impresa va
cada personaje. Son **dos tarjetas de 6** (cada una = una tarjeta impresa con su reverso de 6 círculos): la Serie I (los 6
primeros, sin campo `serie`) y la Serie II (`"serie": 2`). La colección completa son 12 y abre el pase final.

- En la entrada de `personajes.json`, `tarjeta` lleva `serie` (omítelo para la Serie I) y `orden` **1–6 dentro de su
  serie** (el test exige que `serie + orden` no se repita).
- Los personajes que ya tienen lugar pero aún no tienen ficha viven en `PROXIMOS` (`apps/web/lib/series.ts`) y salen
  como "próximamente". **Al publicar uno, bórralo de `PROXIMOS`** y dale a su entrada el mismo `orden`: el reverso de
  la tarjeta no cambia. El test `tarjeta impresa` falla si un "próximo" también está publicado.
- Un personaje con la ficha ya escrita pero **bloqueado** (Rey Moro, Capitán y Ángel de la Estrella, desde 2026-12-14) tiene
  su entrada completa en `apps/web/lib/data/personajes-pendientes.json` (la web no la carga) y su QR en
  `recursos/qr-imprenta/` (nunca en `public/`). Para publicarlo: mover la entrada a `personajes.json`, borrarlo de
  `PROXIMOS` y devolver el `personajeSlug` a los waypoints de `recorrido.json` que lo nombren.
- Si algún día hay una Serie III: sumarla a `SERIES` en `lib/series.ts` y los textos `serie_3`/`serie_3_sub`
  (namespace `personajes`) + su entrada en `SERIE_CLAVES` de `PersonajesColeccion.tsx`.

### Recortar una figura de una foto o afiche (macOS)

Para el arte temporal de la tarjeta/hero hace falta un PNG con fondo transparente. En macOS sirve el recorte de sujeto
de Vision (`VNGenerateForegroundInstanceMaskRequest` → `generateMaskedImage(ofInstances:from:croppedToInstancesExtent:)`),
en un script Swift suelto compilado con `swiftc`: recorta bien ilustraciones y personas y quita los textos sueltos de un
afiche. Después: `trim`, ampliar con Lanczos (hero 900 px, tarjeta 600–700 px) y el ícono de línea por Sobel. Es arte
**temporal**: el definitivo es el collage del artesano.

## Qué SÍ tiene listas a mano

- `modules/home/components/MarqueeStrip.tsx` — `ITEMS` con los nombres del marquee de la landing.
- `lib/series.ts` — `PROXIMOS` (ver arriba). `app/[locale]/personajes/page.tsx` ya no tiene lista propia.
