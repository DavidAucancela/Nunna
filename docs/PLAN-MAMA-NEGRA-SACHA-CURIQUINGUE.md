# Plan de integración — Mama Negra, Sacha Runa y Curiquingue

> Revisión inicial (2026-12-10). **Nada de esto se ha cargado todavía**: este documento reúne lo que hay,
> lo que falta, lo que ya se verificó con fuentes y lo que el autor debe decidir antes de tocar datos.
> Runbook genérico: `docs/AGREGAR-PERSONAJE.md`. Antecedente: `docs/PLAN-CUCURUCHO-DANZANTE.md`.
>
> **Actualizado 2026-12-11:** el autor decidió una **Serie II** de 6 personajes en tarjeta nueva. Lo que dice §0
> manda sobre el resto; §3.1 (análisis 6→9) queda como referencia.

---

## 0. Decisiones del autor (2026-12-11) — mandan sobre el resto del documento

> «Para facilitar, vamos a buscar 3 más para tener los nuevos 6 personajes en tarjetas nuevas con 6 círculos;
> la promo se mantiene de 6 por 20 y la colección completa por 40.»

| Tema | Decisión |
|---|---|
| Catálogo | **12 personajes en dos series de 6.** Serie I = los 6 publicados (tarjeta V2 ya impresa: no se toca ni se reimprime). Serie II = Mama Negra, Sacha Runa, Curiquingue + **3 por definir**. |
| Tarjeta | Tarjeta nueva con reverso propio de **6 círculos** (los de la Serie II). Reemplaza la Q2 anterior (9 círculos / reimpresión). |
| Precios | $4 unidad · 3 × $10 · **6 × $20** (se mantiene) · **colección completa (12) $40**. |

**Sobre los precios.** `cotizar()` ya da $40 para 12 (dos packs de 6) sin tocar el algoritmo ni las constantes: la
"colección completa" cuesta lo mismo que comprar las dos series por separado, es decir, no añade descuento. Si se
quiere un incentivo extra tendría que ser menor a $40. Por defecto el pack de 6 vale con **cualquier** 6 imanes (no
hace falta que sean de la misma serie).

### 0.1 Candidatos para los 3 que faltan

| Personaje | Slug histórico | Por qué encaja |
|---|---|---|
| **Rey Moro** | `rey-moro` | Estuvo en el catálogo original de 11 (retirado el 2026-06-29 por falta de imágenes) y es parada del recorrido demo de Cotopaxi. Representa el poder político y económico en la Mama Negra (El Universo). |
| **Capitán** | `capitan` | Mismo caso: catálogo original. Personaje del séquito; la fiesta también se conoce como Fiesta de la Capitanía. |
| **Ángel de la Estrella** | `angel` | Mismo caso: arcángel que bendice la procesión; parada del recorrido demo. |

Con ellos la Serie II queda como **"La Mama Negra y el Pase del Niño"**: Mama Negra, Rey Moro, Capitán y Ángel
(Latacunga) + Curiquingue (desfila en las dos fiestas) + Sacha Runa (Riobamba). El **4.º arte** recibido (corona de
espejos, máscara con bigote, capa de colores, bastón) podría ser el Rey Moro o el Capitán: si se confirma, ya habría
4 de los 6 con arte (Q1). Otras opciones con pase ya cargado en `pases.json`: el Diablo de la Diablada Pillareña
(Tungurahua) y los Huacos (Cotopaxi).

⚠ Los slugs históricos **nunca se imprimieron** (`public/qr/` solo tiene los 6 publicados), así que todavía se pueden
cambiar. Conviene decidirlos ahora (Q7), p. ej. `angel` → `angel-de-la-estrella`.

### 0.2 Qué cambia en el código con el modelo de series

| Dónde | Qué hay que hacer |
|---|---|
| `TarjetaArte` (`packages/types`) + `personajes.json` | Campo nuevo `serie: 1 \| 2` (omitido = 1; los 6 actuales no se tocan). `orden` 1–6 pasa a ser único **por serie** (ajustar el test de `personajes.service`). |
| `TarjetaReverso` / `ordenTarjeta()` | El reverso pinta solo los 6 de su serie; el `grid-cols-3` actual no cambia. La web muestra así el reverso que coincide con la tarjeta física que tengan en la mano. Falta el diseño del reverso II (¿mismo marco con otro color/título «Colección II»?). |
| `lib/contacto/precios.ts` | Sin cambio de algoritmo ni constantes. Solo copy: «Elegir los 6» → «Elegir la serie» / «Elegir los 12», y en `PersonajesColeccion` dos grupos de 6 círculos. Test nuevo: `cotizar(12).total === 40`. |
| `PersonajesLibro` y `PersonajesColeccion` | 12 lomos × 44 px = 528 px > 390 px de un iPhone: **desborda más que con 9**. Agrupar por serie (pestañas o dos estantes). |
| Guardián / pase final / `/mis-personajes` / logros | Calcularlos **por serie**: así quien ya completó la Serie I no pierde nada (con un total global de 12 perdería el Guardián y los «Maestro de {origen}»; p. ej. «colonial» hoy tiene 1 solo personaje). `armarDesfile` toma todos los personajes → hay que filtrarlo a la Serie I (el diorama ya está hecho con 6). |
| Textos fijos `6/6`, «los seis» (`es.json`/`en.json`) | Siguen siendo ciertos **por serie**, pero hay que decir cuál («Guardián del pase · Serie I»). |
| `DespertarAnimation` | Revisar con 12 (hoy cubre hasta 3×3). |
| QR / OG / sitemap / `validate-data` / RPC `save_personaje` | Sin cambios (iteran el JSON o solo validan el formato del slug). |

### 0.3 Orden y rama

La Serie II toca archivos que hoy tienen cambios sin commitear en `feat/pase-final-diorama` (`lib/pase-final/escena.ts`,
`ColeccionSerpentina`, `ColeccionClient`, `messages/*.json`). Antes de empezar conviene cerrar esa rama (commit + PR) y
abrir la de la Serie II desde `main` (Q8). Mientras llegan los 3 personajes que faltan se pueden cargar los que ya
tienen arte; la Serie II no se anuncia en `/personajes` hasta tener los 6 (Q9).

### 0.4 Segunda tanda de decisiones (2026-12-11) y qué quedó hecho

- **Serie II = Mama Negra, Curiquingue, Sacha Runa + Rey Moro, Capitán y Ángel de la Estrella** (el autor dio por
  buenos los 6). Los 3 últimos **no tienen arte ni ficha**: salen como **"próximamente"** (`PROXIMOS` en
  `apps/web/lib/series.ts`) — círculo vacío con "?" en el reverso de la tarjeta y en `/personajes`, parada reservada
  en `/mis-personajes`.
- **La 4.ª ilustración sigue sin identificar** (el autor tampoco sabe quién es). No se publica; queda en
  `public/personajes/nuevos/`. Según El Comercio no coincide con el Rey Moro (chaqueta blanca, capa de terciopelo
  negro) ni con el Capitán (sombrero napoleónico); quizá sea el Ángel de la Estrella, sin confirmar.
- **Fotos temporales:** no hay fotos reales de pase. Las fichas usan solo el arte (figura recortada) como hero, sin
  banner ni galería: la galería muestra "Las fotos del pase llegan pronto" y los beats de la historia usan el
  placeholder por origen. Los **íconos de línea de las 3 tarjetas son temporales** (generados por detección de
  bordes a partir de la ilustración; hay que redibujarlos).
- **El pase final se abre con los 12** (`TOTAL_COLECCION`). Con solo 9 publicados y Supabase activo **no se puede
  abrir** hasta que salgan los 3 que faltan (sin Supabase, en desarrollo, queda abierto con los 9).
- Hecho en código: `tarjeta.serie` (tipos), `lib/series.ts`, reverso por serie (`TarjetaReverso` + `CirculoProximo`),
  `/personajes` agrupado por serie con "Elegir los 6" por serie, `cotizar(12)=$40` y mensajes de WhatsApp
  ("colección completa 12 × $40"), `/mis-personajes` y certificados en 12, gate del pase final en 12, desfile y plaza
  adaptados a 9–12 figuras, cross-sell de la ficha limitado a 6 lomos (misma serie primero), QR de los 3 nuevos.
- Cruces: `mama-negra-latacunga` ↔ pase `mama-negra-latacunga` (y su waypoint demo del recorrido);
  `curiquingue` ↔ pase `instituto-tecnologico-riobamba` (el afiche lo muestra). **Sacha Runa sin pase todavía**: los
  candidatos de Chimborazo son `nino-rey-de-la-paz`, `safpi` y `nino-abyayala` (un pase = un personaje; el
  `pase-nino-rey-de-reyes-riobamba` ya es del Danzante).
- **Una sola colección en la web (2026-12-11, tercera decisión):** se quitaron los encabezados "Serie I/II" y los
  botones por serie de `/personajes`; hay un solo "Elegir los N · $X". La tarjeta impresa sigue teniendo su reverso
  de 6 círculos, por eso `tarjeta.serie` se conserva como dato interno.
- **Consecuencias a vigilar:** (1) quien ya guardó los 6 de la Serie I deja de ser "Guardián del pase" hasta tener
  los 12; (2) los logros por origen se calculan sobre todos los publicados: al entrar Curiquingue/Sacha Runa
  (prehispánico) y Mama Negra (mestizo), quien tenía "Maestro prehispánico" o "mestizo" lo pierde hasta completarlos.
- Pendiente del autor: arte + ficha de Rey Moro, Capitán y Ángel de la Estrella (al publicar uno: borrarlo de
  `PROXIMOS`, su entrada ocupa el mismo `orden`); fotos reales de pase y del taller; significado de la muñeca, el
  látigo, la cabellera y las palomas (hoy dicen "próximamente"); confirmar los slugs antes de imprimir los QR.

---

## 1. Qué llegó (arte en `public/personajes/nuevos/`, sin trackear)

Cuatro PNG con fondo transparente (render tipo arcilla/plastilina, la misma línea de los imanes):

| Archivo (WhatsApp 2026-11-09) | Tamaño | Personaje | Confianza |
|---|---|---|---|
| `…13.21.14 Background Removed.png` | 1206×1304 | **Curiquingue** — cono rosa/celeste con flores, antifaz y pico dorado, alas azul/plata, delantal con palomas | Alta: coincide con el afiche real del Pase del Niño del Instituto Tecnológico (`informacion_pases/instituto-tecnologico.jpg`) y con la pintura grupal de `otros/` |
| `…13.21.14 (1) Background Removed.png` | 1126×1397 | **Mama Negra** — mujer con botella dorada en alto y una guagua en brazos | Alta |
| `…13.21.15 Background Removed.png` | 1126×1397 | **Sacha Runa** — máscara verde, cabellera amarilla trenzada, traje de musgo, látigo | Alta |
| `…13.21.14 (2) Background Removed.png` | 1126×1397 | **Sin identificar** — corona dorada con espejos y plumas, máscara con bigote, capa de cuadros de colores, bastón de mando | — ver pregunta Q1 |

Faltan para cada uno (ver `AGREGAR-PERSONAJE.md` Paso 1): hero/portada ≥650 px, banner 1376×768, ≥3 fotos
`en-pase` reales, foto del imán, arte de tarjeta (`-tarjeta-ilustracion.png` transparente + `-tarjeta-icono.png`
de línea, cuadrado), `alt` en todo. **Hoy no hay ninguna foto real de pase de estos tres en el repo**
(solo el afiche del Instituto Tecnológico y la pintura `otros/pintura-grupal-sacharuna-…`).

---

## 2. Estado actual en los datos

- `personajes.json`: **no existen** (6 publicados). Los borradores de Curiquingue y Sacha Runa de
  mayo 2026 están en git (`git show 91098a5^:apps/web/lib/data/personajes.json`).
- `pases.json`:
  - `mama-negra-latacunga` existe (Cotopaxi, 24 sep, sin afiche, **sin** `personajeSlug`).
  - `instituto-tecnologico-riobamba` aún dice `personaje: "Curiquingue"` (solo display, sin slug).
  - `safpi` dice `personaje: "Rey Moro"` (dato viejo de display).
  - Ningún pase menciona Sacha Runa.
- `recorrido.json`: `mama-negra-latacunga` es **demo** (4 paradas inline: Mama Negra, Ángel de la Estrella, Rey
  Moro, Huacos; sin fotos, coordenadas aproximadas). Los 4 recorridos reales de Chimborazo solo tienen a los 4
  personajes originales.
- QR: `public/qr/` solo tiene los 6 publicados. `scripts/generate-qr.mjs` itera el JSON.

---

## 3. Hallazgos de la revisión (lo que cambia el alcance)

### 3.1 El catálogo pasa de 6 a 9: hay cosas cableadas a "6" — *análisis previo, superado por §0*

> Con la decisión de la Serie II el reverso no pasa a 9 círculos y los precios no cambian. La tabla se conserva como
> lista de los lugares con un `6` cableado; lo que hay que hacer en cada uno está en §0.2.

| Dónde | Qué pasa con 9 |
|---|---|
| **Tarjeta impresa V2** (ya impresa) | El reverso muestra "la colección de los 6". Los 3 imanes nuevos no estarían en esos círculos. **Decisión de producto** (Q2). |
| `TarjetaReverso` (`TarjetaNunna.tsx`) | `grid-cols-3` con todos los personajes → 9 círculos = 3 filas; en 52×90 mm aprieta el QR. Y la web dejaría de coincidir con la tarjeta física de los 6. |
| `lib/contacto/precios.ts` | `TAMANO_COLECCION = 6` ($20). Con 9, `cotizar(9)` = $30 (6×$20 + 3×$10). "Colección completa 6 × $20" ya no sería la colección completa (Q3). |
| `messages/es.json` / `en.json` | `cert_sello_guardian: "…6/6…"`, `pase_final.intro: "Reuniste a los seis"` (literales). El resto usa `{total}`. |
| Guardián del pase / "Maestro {origen}" | Se calcula contra el total: quien reunió los 6 dejaría de ser Guardián (¿se respeta lo ganado? Q4). |
| `lib/pase-final/escena.ts` | El guion se adapta a ≠6 (comentario en `armarDesfile`), pero solo hay 2 elementos intermedios (prioste, castillo): con 9 salen 5 tandas y los intermedios sobrantes se omiten; el scroll se alarga. Probar. |
| `PersonajesLibro` (estantería) | Lomos mín. 44 px: 9×44 = 396 px > 390 px de un iPhone; el activo se ensancha. **Probable overflow en móvil** — hay que probarlo. |
| `DespertarAnimation` | Ya contempla 3×3 (comentario en el código). OK. |
| OG, sitemap, `validate-data`, `ColeccionProvider`, RPC `save_personaje` | Iteran el JSON / solo validan formato del slug. Sin cambios. |

`docs/AGREGAR-PERSONAJE.md` § "Qué SÍ tiene listas a mano" está desactualizada: `PROXIMOS`, `MarqueeStrip` y
`StatsSection` ya no existen. Conviene corregirla al terminar.

### 3.2 Los borradores viejos NO se pueden reutilizar tal cual
El texto de mayo 2026 (Curiquingue / Sacha Runa) no tiene fuentes y contiene afirmaciones dudosas o falsas:
- «Ave Nacional del Ecuador» (Curiquingue): **no hallé ninguna fuente**; el ave emblemática es el cóndor andino
  (representado en el Escudo; Día Nacional del Cóndor el 7 de julio). Hay un área protegida "Curiquingue-Gallocantana"
  (Azuay), no una declaratoria del ave. Se elimina.
- «Danza siempre en pareja, macho oscuro / hembra blanca», «máscara de papel maché con carúnculo rojo»:
  sin fuente. Lo único que encontré del traje en Riobamba: **traje celeste adornado con piedras y trozos de vidrio**
  (El Universo, 2014) — y el afiche oficial 2023 lo muestra solo, con pico en el cono y alas con flores.
- Etimología «Kuriquingui = el dorado»: solo hay una tradición oral local (*kurikinka*, de *kuri* oro + *inka*;
  El Telégrafo, 2020) — **no es académica**; no ponerla como `nombreKichwa` sin respaldo.
- Sacha Runa «bufón sagrado» y traje de achupalla: sin fuente; las fuentes hablan de un ser cubierto de **musgo**,
  guardián del páramo; el resto varía por comunidad.

### 3.3 Modelo de datos: un pase ↔ un personaje
`pases.json.personajeSlug` es 1:1, pero la realidad no: **los curiquingues también desfilan en la Mama Negra de
Latacunga** (Primicias, 2024) y el Sacha Runa sale en varios pases del Niño de Riobamba. `PLAN-ESCALA-ECUADOR.md`
ya propone `festividades: string[]` en el personaje. Por ahora se usa el pase "principal" de cada uno (ver §5).

### 3.4 Git
La rama actual es `feat/pase-final-diorama` y tiene mucho trabajo **sin commitear** (pase final 3D, refactor de
`/mis-personajes`) además de `nuevos/` sin trackear. Estos 3 personajes deberían ir en **su propia rama desde
`main`**, no mezclados. No he cambiado de rama ni movido ningún archivo.

---

## 4. Información recopilada (con fuentes) — para redactar las fichas

Todo lo de esta sección es **material de partida**; la ficha final se redacta con fuente citada en
`narrativa.secreto`/`descripcion` (regla de `AGREGAR-PERSONAJE.md`). Marcado ✔ = respaldado por una fuente
consultada; ❓ = por verificar.

### 4.1 Mama Negra (Latacunga, Cotopaxi)
- ✔ Fiesta de la Mama Negra o **Fiesta de la Capitanía**; orígenes coloniales: promesa a la **Virgen de la
  Merced** por la protección ante erupciones/desastres; mezcla indígena, africana y española.
  [SciELO preprint](https://preprints.scielo.org/index.php/scielo/preprint/view/671) ·
  [Wikipedia](https://en.wikipedia.org/wiki/Mama_Negra)
- ✔ Dos ediciones: **~23-24 de septiembre** (Merced) y **noviembre** (independencia, 11 nov). Declarada
  patrimonio inmaterial en **2005** (las fuentes difieren: 31 oct vs. nov 2005 → citar solo "2005").
- ✔ Séquito: Rey Moro (poder político/económico; fusión de culturas — [El Universo](https://www.eluniverso.com/vida-estilo/2014/09/12/nota/3841476/personajes-folcloricos-solemne-rey-moro/)),
  Ángel de la Estrella (arcángel Gabriel, bendice), Capitán, Abanderado, Embajador, huacos, ashangueros, carishinas,
  loeros, cholas, champuseros, **curiquingues** ([Primicias](https://primicias.ec/sociedad/cholas-champuseros-curiquingues-listos-mama-negra-latacunga-cotopaxi-82466)).
- ❓ **Qué lleva la Mama Negra** (la botella dorada y la guagua del arte): ninguna búsqueda lo confirmó. Verificar
  en la [tesis UTA sobre los personajes](https://repositorio.uta.edu.ec/jspui/bitstream/123456789/31679/1/Abigail%20Mosquera%20Tesis%20Final.pdf)
  y en [FLACSO](https://biblio.flacsoandes.edu.ec/libros/digital/48537.pdf) antes de escribir el hotspot.
- ❓ Quién la interpreta y su significado (hombre vestido de mujer, etc.) — tratar con cuidado y con fuente.
- Otras: [Expreso](https://www.expreso.ec/actualidad/lsquo-mama-negra-rsquo-mujerona-coqueta-77944.html),
  [museo de la Mama Negra](https://www.elcomercio.com/tendencias/mama-negra-museo-centro-latacunga).

### 4.2 Curiquingue (Chimborazo / Cañar / Azuay)
- ✔ Danza ancestral al **curiquingue (caracara andino)**, ave sagrada que anunciaba buena cosecha para incas y
  cañaris; se bailaba en *Hallmay Pacha* (aporque, diciembre) y *Pallay Pacha* (cosecha, junio).
  [El Telégrafo](https://www.eltelegrafo.com.ec/noticias/sociedad/220/baile-ancestral-curiquingue-cuenca) ·
  [El Telégrafo II](https://www.eltelegrafo.com.ec/noticias/cultura/213/baile-curiquingue-tributo-vida) ·
  [El Mercurio](https://elmercurio.com.ec/?p=1225474)
- ✔ En Riobamba: traje **celeste** con piedras y trozos de vidrio; salta y zapatea.
  [El Universo](https://www.eluniverso.com/vida-estilo/2014/12/02/nota/4296996/curiquingues-su-bella-danza/)
- ✔ Aparece en el **Pase del Niño de Riobamba** (con danzante, payaso, perro, sacha runa — tesis UASB) y en la
  Mama Negra de Latacunga.
- ✔ El plumaje en el Cañar incásico = poder político, económico y religioso (guía local citado por El Telégrafo).
- ❓ Descripción del arte (palomas, corazón, flores, antifaz y pico dorado): sale de la imaginería del traje; pedir al
  artesano qué simboliza cada elemento (son los hotspots de Anatomía).

### 4.3 Sacha Runa (Chimborazo)
- ✔ Kichwa *sacha* (selva/monte) + *runa* (persona): "hombre de la selva/del monte", también "espíritu de la
  montaña"; mucha gente lo asocia con el "diablo del monte" y protector del páramo y sus animales
  ([Expreso](https://www.expreso.ec/actualidad/lsquo-sacha-runa-rsquo-mito-realidad-paramos-77700.html)).
- ✔ Muy ligado al **Pase del Niño Rey de Reyes de Riobamba**; se representa cubierto de **musgo**; el resto del
  atuendo varía por comunidad. Tesis UNACH
  [«Sincretismo y función social del Sacharuna…»](https://rraae.cedia.edu.ec/vufind/Record/UNACH_2747d1cfd4c3e2f3500d8636d08559a8);
  [UASB, Montalvo «El pase»](https://repositorio.uasb.edu.ec/bitstream/10644/8827/1/T3865-MGCPC-Montalvo-El%20pase.pdf)
  (capítulo con fotos de cada personaje); [EUMED, origen mítico](https://www.eumed.net/libros-gratis/actas/2017/turismo/54-descontextualizacion-del-origen-mitico-del-sacharuna.pdf).
- ✔ Los "perros" protegen al Sacha Runa en el pase (de ahí el vínculo con el personaje Perro, ya publicado).
- ❓ Látigo y cabellera amarilla del arte: no confirmados en las fuentes; consultar las tesis arriba.

---

## 5. Propuesta de integración

### Slugs (⚠ contrato del QR — confirmar antes de generar nada)
| Personaje | Slug propuesto | Motivo |
|---|---|---|
| Mama Negra | `mama-negra-latacunga` | `PLAN-ESCALA-ECUADOR.md` ya lo nombra; hay otras "mama negra" (Saquisilí, etc.) |
| Curiquingue | `curiquingue` | el slug original; la figura del arte es la de Riobamba. Si el autor quiere prevenir colisión con Cañar → `curiquingue-riobamba` |
| Sacha Runa | `sacha-runa` | slug original; ninguna colisión conocida |

### Pases
- **Mama Negra** → `mama-negra-latacunga`: añadir `personajeSlug`; convertir el waypoint inline "La Mama Negra"
  del recorrido demo a `personajeSlug`; pedir **afiche** y **fotos reales** (hoy 0). Las otras 3 paradas (Ángel,
  Rey Moro, Huacos) se quedan inline hasta que sean personajes.
- **Curiquingue** → `instituto-tecnologico-riobamba` (ya lo nombraba, y su afiche lo muestra). Añadirlo como parada
  del recorrido **real** necesita su coordenada y foto en ese pase.
- **Sacha Runa** → pendiente de saber en qué pase tienes fotos reales (Q5). Candidatos libres en Chimborazo:
  `nino-rey-de-la-paz`, `safpi`, `nino-abyayala`…; `pase-nino-rey-de-reyes-riobamba` (6 ene) ya es del Danzante.
- Limpiar `safpi.personaje: "Rey Moro"` (dato viejo).
- Tras tocar coords: `node scripts/build-route.mjs`. Cotopaxi sería la primera provincia con un personaje real
  fuera de Chimborazo y Pichincha (revisar su `ProvinciaCard`/`fotosProvincia`).

### `origen` (afecta los logros de `/mis-personajes`)
Propuesta de partida, a validar con el autor: Curiquingue → `prehispanico`; Sacha Runa → `prehispanico`;
Mama Negra → `mestizo`. `PLAN-ESCALA` sugiere valores nuevos (`afroecuatoriano`…) — aditivo y crearía un grupo
de logro con 1 solo personaje, así que no lo recomiendo por ahora.

### Orden de trabajo (cuando se apruebe)
1. Rama nueva desde `main` (aislada del pase final) y mover/renombrar arte a `public/personajes/[slug]/`
   (`[slug]-hero-figura-frontal.webp`, `-iman-…`, `-tarjeta-ilustracion.png`, `-tarjeta-icono.png`).
2. Redactar las 3 entradas de `personajes.json` con fuentes, 3-4 hotspots calibrados cada una, `tarjeta`.
3. Cruzar pases/recorrido (§5) + `build-route.mjs` + `pnpm validate-data`.
4. Resolver la Serie II según §0.2 (campo `serie`, reverso por serie, estantería agrupada, Guardián y pase final por
   serie, copy de precios + test `cotizar(12)`), y diseñar el reverso II.
5. QR (`node scripts/generate-qr.mjs`), escanear con teléfono real.
6. Tests, build, `graphify update .`, actualizar CLAUDE.md y el runbook.

---

## 6. Preguntas — estado al 2026-12-11

- ~~**Q2. Tarjeta**~~ y ~~**Q3. Precios**~~ — **resueltas** (§0): Serie II con reverso propio de 6 círculos; 6 × $20 y
  colección completa (12) $40.
- **Q1.** ¿Quiénes son los 3 que faltan? Propongo Rey Moro, Capitán y Ángel de la Estrella (§0.1). ¿Y quién es el
  4.º arte (corona de espejos, bigote, bastón)? Probablemente uno de ellos.
- **Q4. Premios por serie:** propongo calcular Guardián, logros y pase final **por serie** (quien tiene la Serie I no
  pierde nada). ¿La Serie II tiene su propio premio (otro diorama, p. ej. el desfile de la Mama Negra, o solo
  certificado)? ¿Hay un título para quien reúne los 12?
- **Q5. Material real:** ¿qué fotos tienes (pase y fecha) de cada uno, y de los imanes físicos? ¿Los PNG recibidos
  son los imanes ya fabricados o diseños? ¿Hay afiche de la Mama Negra?
- **Q6. Artesano:** ¿puedes consultar qué simboliza cada elemento (botella, guagua, palomas, látigo) para los
  hotspots y el `secreto` de cada ficha?
- **Q7.** Confirmar slugs: `mama-negra-latacunga`, `curiquingue`, `sacha-runa` (§5) y los 3 nuevos (§0.1).
- **Q8.** ¿Cerramos primero `feat/pase-final-diorama` (commit + PR) y abro la rama de la Serie II desde `main`?
- **Q9.** Mientras la Serie II no tenga sus 6: ¿se publican ya las fichas que estén listas o se espera a tener los 6
  y la tarjeta impresa?

---

## 7. Tercera tanda (2026-12-12) — Rey Moro, Capitán y Ángel de la Estrella publicados

El autor dejó material suelto en carpetas (`angel/`, `capitan/`, `rey moro/`, `mama negra/`) y pidió mantener los **12 para
desbloquear el pase final**. Con eso los 12 lugares quedan ocupados y `PROXIMOS` quedó vacío (el mecanismo sigue por si
la colección crece).

**Qué se hizo**
- Carpetas pasadas al slug (el nombre de la carpeta es el contrato del QR; además `mama negra/` había arrastrado los
  archivos de `mama-negra-latacunga/`, que dejó de existir y rompía las imágenes). Fotos a WebP en la carpeta de cada
  slug; **originales en `public/personajes/otros/originales-serie-ii/<slug>/`** (buzón, no se sirven desde el JSON).
- **Slugs:** `rey-moro`, `capitan`, `angel-de-la-estrella` (el `angel` viejo nunca llegó a una tarjeta impresa). QR
  generados con las mismas opciones de `scripts/generate-qr.mjs`: `public/qr/qr-<slug>.png`.
- **Figura (hero + tarjeta):** recorte con la API de recorte de sujeto de macOS (`VNGenerateForegroundInstanceMaskRequest`,
  un script Swift de 20 líneas) del afiche de la Alcaldía (Ángel, Capitán) y del boceto del traje (Rey Moro); ampliado
  3× con Lanczos, así que se ve blando. **Íconos de línea de la tarjeta: temporales** (Sobel), igual que los otros 3.
- **Banner:** una foto de la galería de cada uno (`imagenBanner` = misma URL que en `multimedia`, así el `altText` sale
  de la galería): Rey Moro 1600×900, Capitán 1000×655, Ángel 678×452 (la más chica; en pantalla grande se nota).
- **Mama Negra:** la foto del maquillaje entró como `proceso` (no es foto de pase); sigue sin banner.
- **Recorrido demo de la Mama Negra:** los waypoints "El Ángel de la Estrella" y "El Rey Moro" ahora enlazan a sus fichas
  (`personajeSlug`); se quitó su leyenda inline, que era de relleno. El Capitán no tiene waypoint: sus coordenadas
  exigen verificación en campo.

**Fuentes de las fichas** (todas parafraseadas; ninguna de las notas antiguas de Riobamba del historial de git se reusó:
eran sin fuente y de otro contexto)
- Afiches «Nuestro patrimonio» de la Alcaldía de Latacunga (60 años de la Mama Negra, 9 nov 2024): Ángel (alas, cetro con
  estrella, corona, túnica de seda, capa; recita versos a la Virgen de las Mercedes con sus negros loeros) y Capitán
  (el Corregidor; tahalí, charreteras, chistera de media luna, guantes, sable; escoltas con escopetas que hacen salvas).
- El Universo, 12-sep-2014, «El solemne Rey Moro»: capirote como el de los orejones, capa roja o azul, tahalí, gafas
  oscuras, discurso improvisado a la Virgen de la Merced que el público debe escuchar.
- El Comercio, 2018 («El primer encuentro de Rey Moros…»): Germánico Alvear (Casa de la Cultura, Cotopaxi), influencia
  morisca, cetro de autoridad, exreyes 1988–2017. El Comercio, 2019 («Los trajes que lucirán…»): trajes de ese año.
- Expreso, nov 2024 (cambio de insignias y desfile de la edición 60): el Ángel es el arcángel San Gabriel y fue el
  primero en desfilar a caballo blanco; el Rey Moro representa la influencia africana; el Capitán recibe el sable
  (el de 2024 perteneció al general Miguel Iturralde, fallecido en 1994).

**Pendiente (para el autor)**
- ⚠ **Las fotos no tienen licencia confirmada** (prensa, afiches municipales, un boceto firmado «Pablo», una captura de
  video). Hay que reemplazarlas por fotos propias o pedir permiso antes del lanzamiento. No se muestran créditos.
- Íconos de línea definitivos y arte en collage del artesano para los 6 (hoy: recortes y detección de bordes).
- Significados que quedaron en «próximamente»: capa del Ángel, corona, charreteras y guantes del Capitán.
- Un pase para Sacha Runa; y confirmar si el Rey Moro de `safpi` (Riobamba) debe enlazarse a esta ficha, que cuenta el
  de Latacunga.
- Con Supabase activo el pase final **ya puede abrirse con los 12**; quien tenía los 6 originales pierde "Guardián"
  hasta reunir los 12 (avisar antes de desplegar).

## 8. Tarjetas V3 del autor (2026-12-14)

El autor entregó `tarjetas Nunna V3.pdf` (2 páginas A4, 4×3 tarjetas de ~52×90 mm: frentes y reversos en espejo).
Revisado y aplicado:

- **QR:** los 12 del reverso decodifican a `https://nunna-ecu.com/es/personajes/<slug>?origen=qr` y cada uno corresponde al
  personaje de su frente. Los de Sacha Runa, Mama Negra (`mama-negra-latacunga`) y Curiquingue se generaron en
  `recursos/qr-imprenta/` (no en `public/`: un QR real publicado permitiría guardar sin el imán).
- **Orden de los círculos** según la V3: Sacha Runa 1, Curiquingue 2, Mama Negra 3 (antes Mama Negra 1, Sacha Runa 3).
  Afecta `/personajes`, el orden de paradas de `/mis-personajes`, el "Nº n de 12" del certificado y el desfile del pase final.
- **Colores de la placa** (muestreados del render; control: Diablo Huma da `#6285B6` vs `#6184B6` real): Sacha Runa `#418351`,
  Curiquingue `#6184B6`, Mama Negra `#D1AB66`.
- **Arte:** `tarjeta-ilustracion.png` (584×958, opaco, `llena: true`) = recorte del frente impreso; `tarjeta-icono.png` (512²) =
  ícono de línea del PDF ampliado y reafilado. El PDF solo trae el arte a ~300 px (Canva lo reduce): conviene pedir los PNG.
  Figuras completas con transparencia e íconos originales guardados en `recursos/arte-tarjetas/v3-extraido/`.
- **Imagen para compartir** (`opengraph-image.tsx`): el arte `llena` se alinea arriba (satori ignora `object-position`) para no
  cortar la cabeza de Curiquingue.
- **Pendiente / errores del PDF:** el reverso de Diablo Huma usa la rejilla nueva con el rótulo "Diablo de Lata"; la rejilla
  nueva repite Perro, Danzante y Payaso (relleno) en los círculos 4–6 — hay que definir esos tres (la web tiene Rey Moro,
  Capitán y Ángel); sin sangrado ni marcas de corte.

### Fotos de Mama Negra (2026-12-14)
El autor dejó 5 fotos en su carpeta y mandó la foto de su imán físico. Quedan: banner del hero = `…-pase-capa-roja-y-guagua-en-el-hombro`
(`imagenBannerPosicion` `55% 4%`), 4 fotos `en-pase` (capa roja, brazos en alto a caballo, primer plano, comparsa) y el imán
(`…-iman-con-biberon-y-guagua`, `titulo: "proceso"`, foto propia del autor). Originales en
`public/personajes/otros/originales-serie-ii/mama-negra-latacunga/` (incluye una **pintura de autor desconocido**, no publicada).
⚠ Las fotos de la fiesta son de prensa/web **sin licencia confirmada** (temporales, como las de los otros personajes).
⚠ La galería solo muestra fotos `en-pase` cuando hay 3 o más (el imán se ve en "Míralo de cerca" = Anatomía sobre
`imagenPortada`), así que la foto del imán **no aparece en la galería**. Para usarla como figura del imán (portada + pines +
pase final) hace falta una foto más cercana y limpia: el imán mide ~225×385 px en la foto actual y se vería borroso.

## 9. Rey Moro, Capitán y Ángel de la Estrella — bloqueados como "próximamente" (2026-12-14)

Decisión del autor: los círculos 4–6 de la tarjeta V3 no tienen aún arte, así que esos tres no se publican. Qué se hizo:
- Las 3 fichas completas se apartaron (sin perder nada) a `lib/data/personajes-pendientes.json`; `personajes.json` queda con 9.
- `PROXIMOS` (`lib/series.ts`) los lista con su serie y `orden` (4, 5, 6): salen `Pronto` en `/personajes`, en las paradas de
  `/mis-personajes` (y en el "n/12") y como círculos punteados en el reverso. `TOTAL_COLECCION` sigue en 12.
- Ficha → 404 y fuera del sitemap/cross-sell/pase final. Sus QR pasaron de `public/qr/` a `recursos/qr-imprenta/`.
- Las dos paradas demo de Latacunga (`recorrido.json`: "El Ángel de la Estrella" y "El Rey Moro") volvieron a ser texto propio.
- Los archivos de imagen siguen en `public/personajes/{rey-moro,capitan,angel-de-la-estrella}/` (se sirven como archivos
  estáticos aunque no haya ficha: fotos temporales sin licencia — decidir si se commitean ya).
- ⚠ Con 3 pendientes el título de Guardián (los 12) es inalcanzable hasta publicarlos; el pase final sí abre con 3 imanes.

