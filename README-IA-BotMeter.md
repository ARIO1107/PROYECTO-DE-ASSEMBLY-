# BotMeter — guía de integración de marca y mascota (para un agente de código)

Este documento explica cómo usar los **logos** y las **36 animaciones** de la mascota (v3, v4 y v5) dentro de la web del repo [ARIO1107/PROYECTO-DE-ASSEMBLY-](https://github.com/ARIO1107/PROYECTO-DE-ASSEMBLY-).

Está escrito para un agente que va a integrar los assets en ese repositorio. No cambia el motor de análisis: solo marca, favicons y la mascota en la interfaz.

**No subas secretos.** El `.env` ya está en `.gitignore`. Este paquete no incluye claves.

---

## 1. Contexto real del repo (solo lectura, commit `8aa81a9`)

| Pieza | Ruta real | Notas |
|---|---|---|
| App FastAPI | `app.py` | Jinja2 + uvicorn. En Render el arranque es `python app.py`. |
| HTML fuente | `templates/index.html` | SPA. Hoy el logo del header es un recuadro naranja + texto; el favicon es un SVG inline con el acento antiguo `#ff5c35`. |
| CSS de la app | `static/styless.css`, `static/tailwind.css` | Tailwind se recompila con `npm run build` (que además corre `scripts/sync-public.js`). |
| Estáticos montados | `app.py` hace `app.mount("/static", StaticFiles(directory=static/))` | Si no existe `static/`, cae a `public/static`. **Hoy no se sirve `/animacion` ni `/logos`.** Hay que montarlos (ver §7). |
| GZip | no está | Starlette ya trae `GZipMiddleware`; no hace falta dependencia nueva (ver §10). |
| Sync Vercel | `scripts/sync-public.js` | Copia `templates/index.html` → `public/index.html` y `index.html` de la raíz; copia el CSS de `static/` a `public/static` y `templates/static`. |
| Vercel | `vercel.json` (`framework: fastapi`) | Lo que esté en `public/` se sirve en la raíz (`/animacion/...`, `/favicon.ico`, …). |
| Render | `render.yaml` | Solo `pip install` + `python app.py`. Lo que no esté en el repo o no se monte en FastAPI no se verá. |
| Docker | `Dockerfile` | Hoy hace `COPY` de `app.py`, `templates/` y `static/`. **Falta `COPY public ./public`.** |
| Asistente | `#ai-widget` / “boti” en `templates/index.html` | Si no hay `GROQ_API_KEY` o se agotó la cuota del LLM, pasa a modo mantenimiento (no desaparece). |
| Errores de YouTube | `API_ERROR_HINTS` en `app.py` | `quotaExceeded`, `videoNotFound`, `commentsDisabled`, `networkError`, etc. El front los muestra en `#error-box`. |
| Loader | `#loader`, fases `PHASES` / `SIM_PHASES` / `UPLOAD_PHASES` | Análisis YouTube, simulación o archivo subido. |
| Paleta actual de la UI | `#fafaf9`, acento `#ff5c35` (Tailwind `brand`, `AGENTS.md`) | La paleta oficial de la marca nueva es otra (ver §8). Puedes ir migrando tokens al integrar; no es un rediseño obligatorio para que los assets funcionen. |

---

## 2. Dónde están los archivos en el proyecto (rutas exactas)

El propietario ya colocó los assets así:

- **Animaciones:** `public/animacion/`
- **Logos:** `src/logos/`
- **Favicons:** deben vivir en `public/` (en la raíz de `public`, para que Vercel los sirva como `/favicon.ico`, `/icon-192.png`, etc.).

### 2.1 Supuesto sobre v3 / v4 / v5 (fácil de ajustar)

Este README asume subcarpetas:

```text
public/animacion/v3/     ← 01-saludo … 12-pensando   (.svg .gif .mp4)
public/animacion/v4/     ← 01-saludo … 12-pensando   (.svg .gif .mp4)
public/animacion/v5/     ← 13-despedida … 24-sesion-expirada  (.svg .gif .mp4)
```

Si en el disco del proyecto los archivos están planos en `public/animacion/` (sin `v3`/`v4`/`v5`) o con otros nombres de carpeta, **no los muevas a la fuerza**: cambia solo las constantes `BM_BASE` / rutas del helper (§6). El resto de la guía sigue igual.

URLs resultantes (Vercel, y FastAPI cuando esté el mount de §7):

- `/animacion/v4/01-saludo.svg`
- `/animacion/v5/15-subiendo-archivo.gif`
- `/animacion/v3/08-cuota-agotada.mp4`

### 2.2 Logos en `src/logos` (no se sirven solos)

`src/` en este repo hoy solo contiene `src/input.css` (entrada de Tailwind). **No hay bundler de imágenes.** Un `<img src="/src/logos/...">` no funcionará ni en Render ni en Vercel.

Hay que **copiar** (o, si más adelante hay un bundler, importar) los logos a un sitio público:

1. Origen de verdad: `src/logos/` (se edita aquí).
2. `scripts/sync-public.js` copia `src/logos/` → `public/logos/` (línea exacta en §7).
3. En el HTML se usa `/logos/logo-horizontal-color.svg`.
4. En FastAPI se monta `public/logos` en `/logos`.
5. Ejecuta el sync en local y **commitea también `public/logos/`**, porque Render no corre Node.

**`src/logos/` contiene exactamente 12 logos (12 SVG + 12 PNG = 24 archivos)**, los de la hoja de logos del concepto B, y nada más. Los favicons, iconos de app y el manifest **no** forman parte de esos 12: van aparte, en `public/` (§5.2).

Los SVG son **autocontenidos**: todo está en trazados (también «Bot» y «meter», sin `<text>`), sin fuentes externas, sin CSS, sin `clipPath`, sin filtros, sin `vector-effect` y sin imágenes raster. No hace falta tener Super Arcade ni Roboto instalados para mostrar el logo.

### 2.3 Qué copiar desde los zips / el kit

Desde el kit (`BotMeter-kit-web-*.zip`) o desde los zips sueltos de assets:

| Origen en el kit o zip | Destino en el repo |
|---|---|
| `public/animacion/v3/*` (o los GIF/MP4/SVG de v3) | `public/animacion/v3/` |
| `public/animacion/v4/*` | `public/animacion/v4/` |
| `public/animacion/v5/*` | `public/animacion/v5/` |
| `BotMeter-logos-12.zip` → los 24 archivos `logo-*.svg` / `logo-*.png` | `src/logos/` y, tras el sync, `public/logos/` |
| `public/favicon-16.png`, `favicon-32.png`, `favicon.svg`, `favicon.ico`, `apple-touch-icon-180.png`, `icon-192.png`, `icon-512.png`, `site.webmanifest` (kit aparte, no van dentro de los 12) | `public/` (raíz) |
| `public/css/botmeter-marca.css` (opcional) | `public/css/botmeter-marca.css` (y cópialo a `static/` o enlázalo tras servir `/css/...`) |
| `public/js/botmeter-mascota.js` (opcional) | `public/js/botmeter-mascota.js` |

Formatos por animación:

- **SVG animado:** transparente, nítido, funciona en `<img>`, trae `prefers-reduced-motion: reduce` (pausa el CSS). Pesa más en crudo (cientos de KB); GZip lo deja mucho más pequeño.
- **GIF:** fondo **transparente real** (alpha + disposal 2, sin halo). Pesa ~0,7–1,3 MB. Úsalo como fallback de `<img>` o cuando necesites transparencia y no puedas usar SVG.
- **MP4:** h264, CRF 18, 720 px, 30 fps. Fondo **sólido `#F7F8F9`** (no es transparente). Más ligero que el GIF y mejor en tamaños grandes, solo sobre fondo claro parecido a ese color.

---

## 3. Regla v3 / v4 / v5

- **v3 y v4 son las mismas 12 situaciones** (saludo, análisis, errores, medidor, etc.). v4 tiene la misma puesta en escena con **ojos y expresiones más vivas** (escala según emoción).
- **Usa v4 por defecto.** v3 es alternativa o variedad (rotar, A/B, o un tono un poco más sobrio). Mismo nombre de archivo: basta cambiar `/animacion/v4/` por `/animacion/v3/`.
- **v5 son 12 situaciones nuevas** (13–24): no repiten saludo/análisis/error/medidor. Úsalas para subida de archivo, mantenimiento de boti, tips, ayuda, sesión, etc.

---

## 4. Tabla de las 36 animaciones

Ruta: `/animacion/{v3\|v4\|v5}/{archivo}.{svg\|gif\|mp4}`.

### 4.1 v3 y v4 (misma situación; preferir v4)

| Archivo | Formatos | Cuándo usarla en la página |
|---|---|---|
| `01-saludo` | SVG, GIF trans., MP4 | Vista de bienvenida, idle, “Explorar”, apertura del panel de boti. |
| `02-analizando` | SVG, GIF trans., MP4 | Loader de análisis (`#loader`) cuando corren las heurísticas: fases «Extrayendo features…», «Aplicando 9 heurísticas…», «Calculando riesgo…» (`PHASES`, `SIM_PHASES`, `UPLOAD_PHASES` a partir de la extracción). |
| `03-buscando` | SVG, GIF trans., MP4 | Primera fase del análisis YouTube: «Conectando con YouTube API…». También si hay una búsqueda en curso. |
| `04-bot-detectado` | SVG, GIF trans., MP4 | Resultado con riesgo alto / porcentaje de bots elevado (`renderVerdict`, `data.risk.level` alto). |
| `05-humano-verificado` | SVG, GIF trans., MP4 | Resultado con riesgo bajo: el conjunto se parece más a humanos. |
| `06-error-conexion` | SVG, GIF trans., MP4 | Fallo de red: «Failed to fetch», `networkError`, `serviceUnavailable`, `backendError`, 5xx/429. Mensajes de `#error-box` por no poder hablar con la API o con el servidor. |
| `07-error-404` | SVG, GIF trans., MP4 | Video inexistente o inaccesible (`videoNotFound`, `resourceNotFound`, `invalidParameter`). También una futura página 404 de la app. |
| `08-cuota-agotada` | SVG, GIF trans., MP4 | Cuota de la **YouTube Data API** agotada (`quotaExceeded`, `dailyLimitExceeded` en `YouTubeApiError.is_quota_exhausted`). No confundir con la cuota del LLM de boti (esa es v5 `22-mantenimiento`). |
| `09-sin-comentarios` | SVG, GIF trans., MP4 | Sin comentarios o comentarios desactivados (`commentsDisabled`, HTTP 422 «No hay comentarios suficientes para analizar.»). |
| `10-medidor` | SVG, GIF trans., MP4 | Bloque del veredicto / medidor de riesgo en `#results` (junto al porcentaje). Complementa 04 o 05; no sustituye el dato. |
| `11-celebracion` | SVG, GIF trans., MP4 | Análisis terminado con éxito (sobre todo riesgo bajo o demo completada). Momento «listo». |
| `12-pensando` | SVG, GIF trans., MP4 | Espera corta, boti «pensando» una respuesta, o fase intermedia del loader si quieres variar 02. |

### 4.2 v5 (situaciones nuevas)

| Archivo | Formatos | Cuándo usarla en la página |
|---|---|---|
| `13-despedida` | SVG, GIF trans., MP4 | Cierre: el usuario termina, «hasta pronto», o se oculta el panel de boti. |
| `14-durmiendo` | SVG, GIF trans., MP4 | Idle largo (la pestaña lleva rato en la bienvenida sin acción). |
| `15-subiendo-archivo` | SVG, GIF trans., MP4 | Flujo «Otras redes»: leyendo el CSV/JSON (`UPLOAD_PHASES`: «Leyendo el archivo subido…»). |
| `16-furioso-spam` | SVG, GIF trans., MP4 | Hallazgos de campaña de spam / ráfaga de bots (demo en vivo o `cluster_reasons` de spam). |
| `17-aburrido-esperando` | SVG, GIF trans., MP4 | Espera media (cola, «Analizando…» que se alarga), distinta de 14 (sueño) y de 12 (pensando). |
| `18-me-gusta` | SVG, GIF trans., MP4 | Feedback positivo, thanks, o un momento informal de «like». |
| `19-alerta-seguridad` | SVG, GIF trans., MP4 | Aviso de seguridad (clave inválida, acceso no configurado, `keyInvalid` / `forbidden` / `accessNotConfigured`) o un futuro aviso de sesión/permiso. |
| `20-consejo-tip` | SVG, GIF trans., MP4 | Tips de uso, tooltips, textos de ayuda contextual. |
| `21-tutorial-ayuda` | SVG, GIF trans., MP4 | Ayuda / onboarding / «¿Te ayudo?» en boti o un panel de tutorial. |
| `22-mantenimiento` | SVG, GIF trans., MP4 | Boti en mantenimiento: sin `GROQ_API_KEY` o cuota del LLM agotada (`llm_quota_exhausted`, `aiState === 'maintenance'`). No usar 08 (esa es la cuota de YouTube). |
| `23-mensaje-enviado` | SVG, GIF trans., MP4 | El usuario acaba de enviar un mensaje al chat de boti. |
| `24-sesion-expirada` | SVG, GIF trans., MP4 | Sesión caducada o idle extremo. La app hoy no tiene login; reserva esta animación para cuando exista sesión, o para un «se perdió el análisis en memoria». |

---

## 5. Fragmentos listos para pegar

### 5.1 Logo en el header (fondo claro)

Sustituye el recuadro naranja + «BotMeter» de `#header-home` en `templates/index.html`:

```html
<div id="header-home" role="button" tabindex="0"
     class="flex shrink-0 items-center gap-2 rounded p-1 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
     aria-label="BotMeter. Inicio">
  <img src="/logos/logo-horizontal-color.svg"
       alt="BotMeter"
       class="bm-logo hidden h-8 w-auto sm:block"
       width="75" height="32">
  <img src="/logos/logo-icono-color.svg"
       alt="BotMeter"
       class="bm-logo h-8 w-auto sm:hidden"
       width="38" height="32">
</div>
```

En un footer o hero oscuro (`#102A2E`) usa `logo-horizontal-blanco.svg` o `logo-icono-blanco.svg`. En un solo color (prensa, fax, grabado): `logo-*-mono.svg` (claro) o `logo-*-mono-blanco.svg` (oscuro).

### 5.2 Favicons y manifest en `<head>`

Sustituye el `<link rel="icon" … data:image/svg+xml…>` actual:

```html
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
<link rel="apple-touch-icon" href="/apple-touch-icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#102A2E">
```

`apple-touch-icon-180`, `icon-192` e `icon-512` llevan baldosa blanca (así deben ir en iOS y en la pantalla de inicio). `favicon-16`, `favicon-32` y `favicon.svg` son transparentes.

### 5.3 Mascota en `<img>` (opción por defecto en la UI)

El SVG animado funciona dentro de `<img>` y ya respeta `prefers-reduced-motion`:

```html
<img src="/animacion/v4/02-analizando.svg"
     width="200" height="200"
     alt="Analizando comentarios"
     class="bm-mascota"
     decoding="async">
```

Para un GIF transparente:

```html
<img src="/animacion/v4/06-error-conexion.gif"
     width="200" height="200"
     alt="Error de conexión"
     class="bm-mascota"
     loading="lazy" decoding="async">
```

### 5.4 Bloque grande: MP4 con fallback GIF (solo sobre fondo claro ≈ `#F7F8F9`)

`<picture>` no sirve para vídeo. Usa `<video>` + `<img>`:

```html
<div class="bm-mascota-wrap">
  <video class="bm-mascota bm-mascota--video"
         autoplay muted loop playsinline
         width="320" height="320"
         aria-hidden="true">
    <source src="/animacion/v4/11-celebracion.mp4" type="video/mp4">
  </video>
  <img class="bm-mascota bm-mascota--gif"
       src="/animacion/v4/11-celebracion.gif"
       width="320" height="320"
       alt="Análisis completado"
       loading="lazy">
</div>
```

```css
.bm-mascota-wrap { position: relative; width: 320px; height: 320px; }
.bm-mascota-wrap .bm-mascota { width: 100%; height: 100%; object-fit: contain; }
.bm-mascota-wrap .bm-mascota--gif { display: none; }
/* Si el vídeo no puede arrancar, un script pequeño puede mostrar el GIF.
   Con movimiento reducido se ocultan ambos y se deja un SVG estático (el SVG ya se pausa solo). */
@media (prefers-reduced-motion: reduce) {
  .bm-mascota--video, .bm-mascota--gif { display: none !important; }
  .bm-mascota-wrap::after {
    content: "";
    display: block;
    width: 100%; height: 100%;
    background: url("/animacion/v4/11-celebracion.svg") center / contain no-repeat;
  }
}
```

### 5.5 CSS de tamaño y marca

Enlaza `public/css/botmeter-marca.css` (cópialo también a `static/css/` o sírvelo montando `/css`). Fragmento mínimo:

```css
:root {
  --bm-primario: #102A2E;
  --bm-acento:   #D94E28;
  --bm-calido:   #E89B5A;
  --bm-grafico:  #244B52;
  --bm-fondo:    #F7F8F9;
  --bm-youtube:  #FF0000; /* SOLO el ícono de YouTube */
}
.bm-mascota { width: 160px; height: 160px; display: block; object-fit: contain; }
.bm-mascota--sm { width: 96px; height: 96px; }
.bm-avatar { width: 40px; height: 40px; display: block; }
.bm-logo { display: block; height: 2rem; width: auto; }
/* Espacio mínimo alrededor del logo: 25 % de su altura */
.bm-logo-safe { padding: 0.25em; }
```

### 5.6 Helper JS: estado de la UI → animación

Puedes copiar `public/js/botmeter-mascota.js` o pegar esto en `templates/index.html`. Si las carpetas no son `v3`/`v4`/`v5`, cambia `BM_BASE` o el campo `ver`.

```javascript
/** Preferir v4. v3 es la misma situación, menos expresiva. v5 = situaciones nuevas. */
const BM_BASE = '/animacion';

const BM_STATES = {
  welcome:        { ver: 'v4', slug: '01-saludo' },
  idle:           { ver: 'v4', slug: '01-saludo' },
  buscando:       { ver: 'v4', slug: '03-buscando' },
  analizando:     { ver: 'v4', slug: '02-analizando' },
  pensando:       { ver: 'v4', slug: '12-pensando' },
  bot:            { ver: 'v4', slug: '04-bot-detectado' },
  humano:         { ver: 'v4', slug: '05-humano-verificado' },
  medidor:        { ver: 'v4', slug: '10-medidor' },
  exito:          { ver: 'v4', slug: '11-celebracion' },
  errorRed:       { ver: 'v4', slug: '06-error-conexion' },
  error404:       { ver: 'v4', slug: '07-error-404' },
  cuotaYoutube:   { ver: 'v4', slug: '08-cuota-agotada' },
  sinComentarios: { ver: 'v4', slug: '09-sin-comentarios' },
  despedida:      { ver: 'v5', slug: '13-despedida' },
  durmiendo:      { ver: 'v5', slug: '14-durmiendo' },
  subiendo:       { ver: 'v5', slug: '15-subiendo-archivo' },
  spam:           { ver: 'v5', slug: '16-furioso-spam' },
  esperando:      { ver: 'v5', slug: '17-aburrido-esperando' },
  meGusta:        { ver: 'v5', slug: '18-me-gusta' },
  alerta:         { ver: 'v5', slug: '19-alerta-seguridad' },
  tip:            { ver: 'v5', slug: '20-consejo-tip' },
  ayuda:          { ver: 'v5', slug: '21-tutorial-ayuda' },
  mantenimiento:  { ver: 'v5', slug: '22-mantenimiento' },
  enviado:        { ver: 'v5', slug: '23-mensaje-enviado' },
  sesionExpirada: { ver: 'v5', slug: '24-sesion-expirada' },
};

function bmSrc(state, ext) {
  const s = BM_STATES[state];
  if (!s) return null;
  return BM_BASE + '/' + s.ver + '/' + s.slug + '.' + (ext || 'svg');
}

/** Alternativa v3 (misma situación 01–12). v5 no tiene gemelo en v3. */
function bmSrcV3(state, ext) {
  const s = BM_STATES[state];
  if (!s || s.ver === 'v5') return bmSrc(state, ext);
  return BM_BASE + '/v3/' + s.slug + '.' + (ext || 'svg');
}

function bmShow(imgEl, state, ext) {
  const src = bmSrc(state, ext || 'svg');
  if (imgEl && src) imgEl.src = src;
}

/* Ejemplos de enganche en la app actual:
 *  - setLoading(true, 'youtube')  →  bmShow(el, 'buscando') y luego 'analizando'
 *  - setLoading(true, 'file')     →  bmShow(el, 'subiendo') y luego 'analizando'
 *  - showError(msg):
 *      /cuota|agotad/i            →  cuotaYoutube
 *      /no existe|eliminado|404|no encontrado/i → error404
 *      /comentarios desactiv|suficientes/i      → sinComentarios
 *      /fetch|red|servidor|network/i            → errorRed
 *  - renderVerdict: risk alto → bot; risk bajo → humano; siempre puedes mostrar medidor al lado
 *  - análisis OK → exito (breve) y luego el veredicto
 *  - aiState === 'maintenance' → mantenimiento
 *  - mensaje de boti enviado → enviado
 */
```

---

## 6. Logos: los 12 de `src/logos/`

Exactamente **12 logos**, cada uno como `.svg` y `.png`. Todos con fondo **transparente**, con margen interior de ~5 % y el contenido completo dentro del lienzo.

| Forma | Color | Blanco | Mono | Mono blanco |
|---|---|---|---|---|
| Horizontal | `logo-horizontal-color` | `logo-horizontal-blanco` | `logo-horizontal-mono` | `logo-horizontal-mono-blanco` |
| Vertical | `logo-vertical-color` | `logo-vertical-blanco` | `logo-vertical-mono` | `logo-vertical-mono-blanco` |
| Ícono | `logo-icono-color` | `logo-icono-blanco` | `logo-icono-mono` | `logo-icono-mono-blanco` |

Cada nombre existe como `.svg` y como `.png` (2048 px de ancho). Se sirven como `/logos/<nombre>.svg` o `/logos/<nombre>.png`.

| Variante | Fondo donde va |
|---|---|
| `*-color` | Fondo **claro** (`#FFFFFF`, `#F7F8F9`, el header blanco actual). Colores: tinta `#102A2E`, «meter» `#D94E28`, cojín `#244B52`. |
| `*-blanco` | Fondo **oscuro** (`#102A2E`). Cara blanca, «Bot» blanco y **audífonos y «meter» en `#E89B5A` (naranja cálido)**: es el diseño de la hoja, no un error. El cojín del auricular usa `#C9824A`, un tono de sombra del naranja. Sin placa oscura: solo transparencia. |
| `*-mono` | Fondo claro, una sola tinta (`#102A2E`) + blanco |
| `*-mono-blanco` | Fondo oscuro, una sola tinta blanca (la cara va rellena con `#102A2E`) |

**Cuidado en vista previa:** los `*-blanco` y `*-mono-blanco` son blancos sobre transparente. Sobre un visor con fondo blanco «desaparecen» y en algunos visores la transparencia se pinta negra. Compruébalos sobre `#102A2E`, nunca sobre blanco.

- **SVG:** preferido en web (ligero, nítido a cualquier tamaño). **PNG:** redes sociales, documentos, vista previa.
- **Header:** `logo-horizontal-color.svg` en desktop; `logo-icono-color.svg` en móvil.
- **Footer claro:** horizontal color. **Footer oscuro:** `logo-horizontal-blanco.svg`.
- **Favicons / PWA:** no están entre los 12. Van en `public/` (16, 32, 180, 192, 512). No uses el horizontal como favicon.
- Proporciones (ancho:alto) de los SVG: horizontal ≈ 716:305, vertical ≈ 344:517, ícono ≈ 486:405. Usa siempre `height` o `width` con `auto` en el otro eje, nunca los dos fijos.

---

## 7. Cambios de código en el repo

### 7.1 Línea a agregar en `scripts/sync-public.js`

Añade un copiado recursivo de directorios y, al final del script (antes del `console.log` de sincronización completada):

```javascript
function copyDirSync(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
        const from = path.join(src, name);
        const to = path.join(dest, name);
        if (fs.statSync(from).isDirectory()) copyDirSync(from, to);
        else copyFile(from, to);
    }
}

// Logos: el origen es src/logos (no se sirve solo). Vercel y FastAPI los sirven desde public/logos → /logos/...
const logosSrc = path.join(root, 'src', 'logos');
const logosDest = path.join(root, 'public', 'logos');
if (fs.existsSync(logosSrc)) {
    copyDirSync(logosSrc, logosDest);
} else {
    console.warn('No encontrado: src/logos');
}
```

`npm run build` ya ejecuta este script. En local, si solo cambias logos: `node scripts/sync-public.js`. Luego commitea `src/logos/` **y** `public/logos/`.

Las animaciones ya están en `public/animacion/`: el script no hace falta que las copie.

### 7.2 FastAPI: montar carpetas, favicons y GZip (`app.py`)

Junto a los `app.mount` actuales (después de crear `app = FastAPI(...)`):

```python
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse

app.add_middleware(GZipMiddleware, minimum_size=1000)

PUBLIC_DIR = BASE_DIR / "public"
if (PUBLIC_DIR / "animacion").is_dir():
    app.mount("/animacion", StaticFiles(directory=str(PUBLIC_DIR / "animacion")), name="animacion")
if (PUBLIC_DIR / "logos").is_dir():
    app.mount("/logos", StaticFiles(directory=str(PUBLIC_DIR / "logos")), name="logos")
if (PUBLIC_DIR / "css").is_dir():
    app.mount("/css", StaticFiles(directory=str(PUBLIC_DIR / "css")), name="css")
if (PUBLIC_DIR / "js").is_dir():
    app.mount("/js", StaticFiles(directory=str(PUBLIC_DIR / "js")), name="js")
```

Favicons en la raíz (Vercel ya los sirve; Render/Docker no, sin esto):

```python
def _public_file(name: str) -> FileResponse:
    path = PUBLIC_DIR / name
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Not found")
    return FileResponse(path)

@app.get("/favicon.ico", include_in_schema=False)
async def favicon_ico() -> FileResponse:
    return _public_file("favicon.ico")

@app.get("/favicon.svg", include_in_schema=False)
async def favicon_svg() -> FileResponse:
    return _public_file("favicon.svg")

@app.get("/favicon-16.png", include_in_schema=False)
async def favicon_16() -> FileResponse:
    return _public_file("favicon-16.png")

@app.get("/favicon-32.png", include_in_schema=False)
async def favicon_32() -> FileResponse:
    return _public_file("favicon-32.png")

@app.get("/apple-touch-icon-180.png", include_in_schema=False)
async def apple_touch() -> FileResponse:
    return _public_file("apple-touch-icon-180.png")

@app.get("/icon-192.png", include_in_schema=False)
async def icon_192() -> FileResponse:
    return _public_file("icon-192.png")

@app.get("/icon-512.png", include_in_schema=False)
async def icon_512() -> FileResponse:
    return _public_file("icon-512.png")

@app.get("/site.webmanifest", include_in_schema=False)
async def webmanifest() -> FileResponse:
    return _public_file("site.webmanifest")
```

No montes todo `public/` en `/`: pisarías `/`, `/docs` y la API.

### 7.3 Dockerfile

Añade, junto a los otros `COPY`:

```dockerfile
COPY --chown=appuser:appuser public ./public
```

(`src/logos` no hace falta en la imagen si `public/logos` ya va commiteado tras el sync.)

---

## 8. Paleta y tipografías

| Hex | Token sugerido | Rol |
|---|---|---|
| `#102A2E` | `--bm-primario` | Navegación, texto principal, wordmark «Bot», auriculares en color/mono |
| `#D94E28` | `--bm-acento` | CTA, alertas, la palabra «meter» del logo |
| `#E89B5A` | `--bm-calido` | Apoyo cálido, riesgo medio, «meter» en la versión blanca |
| `#244B52` | `--bm-grafico` | Gráficos, teal, acento de éxito / humano |
| `#FFFFFF` | `--bm-tarjeta` | Tarjetas, cara de la mascota |
| `#F7F8F9` | `--bm-fondo` | Fondo de app **y fondo de los MP4** |
| `#5A6B70` | `--bm-texto-2` | Texto secundario |
| `#E2E6EA` | `--bm-borde` | Bordes |
| `#FF0000` | `--bm-youtube` | **Solo** el ícono de YouTube. Nunca como color de marca (el acento es `#D94E28`). |

La UI actual usa `#ff5c35` y `#fafaf9`. Al tocar `tailwind.config.js` / `styless.css` puedes mapear `brand` a `#D94E28` y el fondo a `#F7F8F9`, pero no es bloqueante para colocar logos y mascota.

**Tipografías**

- **Super Arcade:** solo la palabra «Bot» del isotipo. Ya va trazada en los SVG/PNG del logo: **no la reconstruyas en HTML**. Si un día pones «Bot» como texto, sería `@font-face` con el archivo local (no está en Google Fonts).
- **Roboto:** la palabra «meter» del logo (también ya trazada) y, si unificas la UI, el texto de la interfaz. Carga desde Google Fonts:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
```

```css
font-family: "Roboto", system-ui, sans-serif;
```

Hoy la app carga Outfit, Plus Jakarta Sans y JetBrains Mono. Puedes dejarlas en el cuerpo y usar Roboto al ir migrando, o sustituir `font-sans` / `font-display` en `tailwind.config.js`.

---

## 9. Reglas de marca

1. **Rojo YouTube `#FF0000`:** únicamente en el icono de YouTube (play). El acento de BotMeter es `#D94E28`.
2. **No deformar el logo ni la mascota:** `object-fit: contain`; no estirar, no rotar «por diseño», no recortar la cara, no añadir trazo ni sombra ajenos, no recolorear «a ojo». Para invertir o pasar a mono, usa la variante oficial.
3. **Espacio mínimo:** deja alrededor del logo un margen libre de al menos **un 25 % de su altura**. No pegues el wordmark al borde del header.
4. **Versiones blancas:** fondo transparente, no una placa `#102A2E`. Colócalas tú sobre el fondo oscuro.
5. **La mascota no tiene brazos:** los gestos van en la pose, los props y los emotes. No le dibujes brazos.
6. **GIF:** la sombra suave del suelo desaparece (alpha binario). En el MP4 sí se ve, porque el fondo es `#F7F8F9`. En v5 `24-sesion-expirada` el fundido del GIF es un dissolve punteado; en SVG/MP4 es un fade suave.

---

## 10. Rendimiento

- **No cargues las 36 animaciones.** Una (o dos) según el estado, a demanda con el helper.
- **En UI (loader, error, boti, veredicto):** preferir **SVG** (transparente + `prefers-reduced-motion` incluido).
- **En un bloque grande sobre fondo claro:** preferir **MP4** (`autoplay muted loop playsinline`) antes que GIF.
- **GIF:** el más pesado; `loading="lazy"` si no está a la vista; evítalo a 2× o 3× de tamaño. Úsalo cuando haga falta transparencia y no baste el SVG.
- **GZipMiddleware** (§7.2): los SVG de 0,4–1,2 MB bajan mucho; GIF y MP4 apenas (ya van comprimidos).
- Tras integrar, `loading="lazy"` y `decoding="async"` en mascotas fuera del primer viewport.

---

## 11. Checklist para la IA que integra

1. Confirmar en el disco si `public/animacion` tiene subcarpetas `v3`/`v4`/`v5`. Si no, ajustar `BM_BASE` / `ver` y no reorganizar sin pedirlo.
2. Dejar en `src/logos/` solo los 12 logos (24 archivos `logo-*.svg|png`) y los favicons + `site.webmanifest` en `public/`. No dejar versiones antiguas (`*-1024`, `*-512`, `logo-*` viejos): borrarlas.
3. Añadir el copiado `src/logos` → `public/logos` en `scripts/sync-public.js` (§7.1) y ejecutarlo. Commitear **las dos** carpetas.
4. Montar `/animacion`, `/logos` (y `/css`, `/js` si los usas) en `app.py`. Añadir rutas de favicon y manifest. Añadir `GZipMiddleware`.
5. `COPY public ./public` en el `Dockerfile`.
6. Sustituir el favicon inline y el logo del `#header-home` en `templates/index.html`. Añadir tags del §5.2. En footer, la variante que toque según el fondo.
7. Enganchar el helper a `#loader`, `showError`, `renderVerdict`, el modo mantenimiento de boti y, si encaja, subida de archivo / mensaje enviado.
8. Enlazar `botmeter-marca.css` (o copiar los tokens). Opcional: migrar `brand` de `#ff5c35` a `#D94E28`.
9. Comprobar:
   - Local (`python app.py`): `/logos/logo-horizontal-color.svg`, `/animacion/v4/01-saludo.svg`, `/favicon.ico` responden 200.
   - Logo color sobre header blanco; logo blanco sobre `#102A2E` (sin placa).
   - GIF sobre fondo oscuro o de marca: sin halo blanco.
   - MP4 solo sobre fondo claro ≈ `#F7F8F9`.
   - `prefers-reduced-motion: reduce`: el SVG se queda en el fotograma estático.
   - No se cargan decenas de GIF a la vez.
10. No deformar logos, no usar `#FF0000` salvo el icono de YouTube, respetar el espacio mínimo.
11. No subir `.env` ni claves. Este README no se pushea desde el paquete de assets; el commit en el repo del proyecto lo hace quien integre, según `AGENTS.md`.

---

## 12. Contenido de este kit

El kit sigue las rutas del proyecto (`public/animacion`, `src/logos`, favicons en `public/`). Si un zip único superaba ~25 MB va partido; junta las partes en la raíz del repo sin anidar otra carpeta `public/public`.

```text
README.md                          ← esta guía (cópiala al repo si te sirve)
public/animacion/v3|v4|v5/         ← SVG + GIF transparente + MP4
public/favicon-16.png
public/favicon-32.png
public/favicon.svg
public/favicon.ico
public/apple-touch-icon-180.png
public/icon-192.png
public/icon-512.png
public/site.webmanifest
public/css/botmeter-marca.css      ← opcional
public/js/botmeter-mascota.js      ← opcional (el mismo helper del §5.6)
src/logos/                         ← 12 logos: 12 SVG + 12 PNG (2048 px), fondo transparente
```
