# Ficha de la Chrome Web Store

Todo lo necesario para publicar MindSharpener en la Chrome Web Store (también vale para Edge Add-ons). Copia cada bloque en su campo del [panel de desarrollador](https://chrome.google.com/webstore/devconsole).

**Publicada:** https://chromewebstore.google.com/detail/mindsharpener/abiinaokmjcbkhkgmfbmgienkljkkaml
(ID de la extensión: `abiinaokmjcbkhkgmfbmgienkljkkaml`)

## Publicar una versión nueva

1. Sube la versión en `package.json`. El manifiesto la toma de ahí.
2. Si cambian permisos, funciones o la interfaz, actualiza aquí la descripción, la justificación de permisos y las capturas, y cópialas también en los paneles de las tiendas: el envío automático solo manda el paquete.
3. Fusiona en `main` y etiqueta: `git tag -a v0.6.0 -m "MindSharpener v0.6.0"` y `git push origin v0.6.0`.
4. GitHub crea la release con los zip. Si están las claves de abajo, los envía a revisión en las dos tiendas; se sigue en la pestaña *Actions*.

Sin claves, súbelos a mano desde la release: en el [panel de Chrome](https://chrome.google.com/webstore/devconsole), **Paquete** → **Subir paquete nuevo** → **Enviar a revisión**; en Firefox, el apartado *Versiones nuevas* del final.

## Claves para el envío automático (una sola vez)

Se guardan en GitHub: **Settings → Secrets and variables → Actions → New repository secret**. No las pongas en ningún archivo del proyecto. Mientras no estén, el envío automático no hace nada.

**Firefox**

1. Genera las credenciales en https://addons.mozilla.org/developers/addon/api/key/.
2. Guarda el emisor de JWT como `FIREFOX_JWT_ISSUER` y el secreto como `FIREFOX_JWT_SECRET`.

**Chrome** ([documentación](https://developer.chrome.com/docs/webstore/service-accounts))

1. En https://console.cloud.google.com crea un proyecto, busca «Chrome Web Store API» y actívala.
2. Crea una cuenta de servicio, sin permisos, y en ella una clave de tipo JSON. Se descarga un archivo.
3. En el [panel de desarrollador](https://chrome.google.com/webstore/devconsole), sección **Cuenta**, añade el correo de la cuenta de servicio.
4. Guarda el contenido completo del archivo como `CHROME_SERVICE_ACCOUNT_JSON` y borra el archivo.
5. Guarda tu ID de editor como `CHROME_PUBLISHER_ID`.

**Probarlas:** con esto ya en `main`, **Actions → Tiendas → Run workflow**, con una etiqueta que exista y el simulacro marcado. Comprueba las claves sin subir nada.

## Notas de la versión 0.6.0

No hay permisos nuevos. La 0.5.0 no llegó a subirse, así que estas notas la incluyen. Actualiza en los paneles las dos descripciones, las justificaciones de `storage` y `notifications` y todas las capturas.

```
Novedades de la 0.6.0
• Nuevo diseño: un lápiz que se gasta mientras te concentras y cuya viruta cierra el anillo.
• Pausa consciente: fuera de las sesiones, las webs que elijas te preguntan a qué vienes antes de dejarte entrar, y se cierran al acabar el tiempo que pediste. Con límite diario opcional.
• Al terminar una sesión te pregunta si has acabado la tarea. Si no, sigues con ella con un clic.
• Aviso 5 minutos antes de que empiece un horario.
• Ajustes más claros, con una sección cada vez.
• Firefox: el icono muestra los minutos que quedan y se corrige el error al pedir un pase.
```

```
What's new in 0.6.0
• New look: a pencil that wears down while you focus, with a shaving that closes the ring.
• Mindful pause: outside sessions, the sites you choose ask what you came for before letting you in, and close when the time you asked for is up. Optional daily limit.
• When a session ends, it asks whether you finished your task. If not, you carry on with one click.
• A heads-up 5 minutes before a schedule starts.
• Clearer settings, one section at a time.
• Firefox: the icon shows the minutes left, and asking for a pass no longer fails.
```

## Primera publicación (ya hecha)

1. Crea la cuenta de desarrollador en el panel (pago único de 5 $) y verifica el correo de contacto.
2. **Nuevo elemento** → sube `mindsharpener-0.3.0-chrome.zip` (el de la release de GitHub o `npm run zip`).
3. Rellena las pestañas **Ficha de Play Store**, **Privacidad** y **Distribución** con lo de abajo.
4. **Enviar a revisión.** Con el permiso de acceso a todos los sitios la revisión puede tardar de unos días a un par de semanas.

## Ficha

| Campo | Valor |
|---|---|
| Nombre | MindSharpener (sale del manifiesto) |
| Resumen | Sale del manifiesto (`public/_locales/*/messages.json`) |
| Categoría | Productividad → Flujo de trabajo y planificación |
| Idioma | Inglés (por defecto) y español: añade el español en *Idiomas* para la ficha traducida |
| Icono de la tienda (128×128) | `store/icon-128.png` (el icono a 96×96 con 16 px de margen transparente, como pide Google) |
| Capturas (1280×800) | `store/screenshots/<idioma>/1…5-*.png`, en ese orden |
| Imagen promocional pequeña (440×280) | `store/screenshots/<idioma>/promo-small-440x280.png` |
| Vídeo promocional | Enlace de YouTube, uno por idioma (ver *Vídeo promocional*) |
| Sitio web | https://github.com/stillmonk/mindsharpener |
| Asistencia | https://github.com/stillmonk/mindsharpener/issues |

### Descripción (español)

```
Bloquea las webs que te roban la atención mientras trabajas o estudias. Gratis, de código abierto y 100% local: sin cuentas, sin servidores y sin registros.

CÓMO FUNCIONA
Pulsa Alt+Mayús+F, escribe en qué vas a trabajar y pulsa Enter. Hasta que acabe la sesión, las webs que te distraen se sustituyen por una página de foco con el tiempo que te queda y tu tarea.

FUNCIONES
• Sesiones de foco de 25, 50, 90 minutos o la duración que quieras.
• Perfiles por actividad: unas webs bloqueadas para estudiar, otras para trabajar.
• Lista negra (bloquea solo algunas webs) o lista blanca (bloquea todo menos lo que necesitas).
• Categorías: añade de golpe redes sociales, vídeo, noticias, compras, juegos o apuestas.
• Clic derecho «Bloquear esta web»: bloquea la página o el enlace en el que estás, sin ir a Ajustes.
• Horarios: el bloqueo se activa solo, por ejemplo de lunes a viernes de 9:00 a 13:00, y te avisa 5 minutos antes.
• Pomodoro: descansos cortos y largos encadenados, con avisos.
• Tu tarea, hasta el final: al acabar la sesión te pregunta si la has terminado, y si no, sigues con un clic.
• Redes sociales sin distracciones: en YouTube bloquea los Shorts y oculta el inicio, las recomendaciones y los comentarios. En Instagram, X, Reddit, Facebook y LinkedIn quita el feed, los Reels, Explorar o las tendencias (experimental).
• Panel lateral: deja la sesión a la vista junto a la web en la que trabajas.
• Fricción para rendirte: elige qué cuesta terminar antes de tiempo (confirmar, esperar, escribir una frase incómoda o modo estricto).
• Pausa consciente: fuera de las sesiones, las webs que elijas te preguntan a qué vienes antes de dejarte entrar, y se vuelven a cerrar cuando se acaba el tiempo que pediste. Con límite diario opcional.
• Pase temporal: si de verdad necesitas una web, pide 5 minutos. Tendrás que ganártelo, y al acabar se vuelve a bloquear sola.
• Progreso: tiempo de foco de hoy frente a tu objetivo diario, racha de días y gráfica de 7 o 30 días.
• Sin trampas fáciles: con el bloqueo activo puedes endurecer las reglas, pero no relajarlas.
• En español e inglés. Exporta e importa tu configuración en JSON.

PRIVACIDAD
Todo se queda en tu navegador. Las estadísticas son solo totales por día: nunca se guarda qué webs visitas. El código está en GitHub para que lo compruebes: https://github.com/stillmonk/mindsharpener
```

### Descripción (inglés)

```
Block the sites that steal your attention while you work or study. Free, open source and 100% local: no accounts, no servers, no tracking.

HOW IT WORKS
Press Alt+Shift+F, type what you are working on and press Enter. Until the session ends, distracting sites are replaced by a focus page showing your time left and your task.

FEATURES
• Focus sessions of 25, 50, 90 minutes or any length you like.
• Profiles per activity: block some sites while you study and others while you work.
• Blocklist (block only some sites) or allowlist (block everything except what you need).
• Categories: add social media, video, news, shopping, games or gambling in one click.
• Right-click “Block this site”: block the page or link you're on without opening Settings.
• Schedules: blocking turns on by itself, e.g. Monday to Friday from 9:00 to 13:00, with a heads-up 5 minutes before.
• Pomodoro: chained short and long breaks, with notifications.
• Your task, all the way: when a session ends it asks whether you finished, and if not you carry on with one click.
• Distraction-free social media: on YouTube, block Shorts and hide the home feed, recommendations and comments. On Instagram, X, Reddit, Facebook and LinkedIn, remove the feed, Reels, Explore or trends (experimental).
• Side panel: keep your session in view next to the site you are working on.
• Friction to quit: choose what it takes to end early (confirm, wait, type an uncomfortable phrase, or strict mode).
• Mindful pause: outside sessions, the sites you choose ask what you came for before letting you in, and close again when the time you asked for is up. Optional daily limit.
• Temporary pass: if you really need a site, ask for 5 minutes. You have to earn it, and it blocks itself again when time is up.
• Progress: today's focus time against your daily goal, day streak and a 7 or 30-day chart.
• No easy cheating: while blocking is on you can tighten the rules, but not loosen them.
• English and Spanish. Export and import your settings as JSON.

PRIVACY
Everything stays in your browser. Statistics are daily totals only: the sites you visit are never stored. The code is on GitHub so you can check it yourself: https://github.com/stillmonk/mindsharpener
```

## Privacidad (pestaña *Privacy practices*)

La tienda pide estas respuestas en inglés.

**Single purpose**

```
MindSharpener helps users stay focused by blocking distracting websites during focus sessions or scheduled times, and by hiding distracting parts of YouTube and social networks (feeds, Shorts, Reels).
```

**Permission justifications**

| Permiso | Justificación |
|---|---|
| `declarativeNetRequest` | `Core feature: redirects the websites on the user's block lists to the extension's focus page during focus sessions and schedules. Rules are built only from the user's own lists.` |
| `storage` | `Stores the user's profiles, block/allow lists, schedules, settings, the current session and its task, open mindful pauses and daily totals (focus minutes, sessions, blocked attempts) locally. Nothing is sent anywhere.` |
| `alarms` | `Ends focus sessions, breaks, temporary passes, mindful pauses and schedules on time, even if the service worker was stopped.` |
| `notifications` | `Tells the user when a focus session or a break has finished (and asks whether the task is done) or when one of their schedules is about to start, and confirms when a site was blocked from the context menu.` |
| `contextMenus` | `Adds "Block this site" to the right-click menu (page, link and toolbar icon). When the user clicks it, the domain of that page or link is added to the chosen block list. Nothing else is read or stored.` |
| `sidePanel` | `Shows the extension's own focus timer and session controls in the browser side panel, so the user can keep the session in view while working. It does not access any website.` |
| Host permission `<all_urls>` | `The user can block any website, so redirect rules must be able to apply to any URL. On youtube.com a content script hides Shorts, the home feed, recommendations and comments when the user enables those options. On instagram.com, x.com, reddit.com, facebook.com and linkedin.com a content script hides the feed, Reels, Explore or trends when the user enables those options; it only checks the page path and never reads posts or messages. When a temporary pass or a mindful pause expires, open tabs on that site are reloaded so the block applies again. No page content or browsing data is read, stored or transmitted.` |

**Remote code:** No, I am not using remote code.

**Data usage:** no marques ninguna categoría (la extensión no recoge datos). Marca las tres certificaciones:
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://github.com/stillmonk/mindsharpener/blob/main/PRIVACY.md

## Distribución

- Visibilidad: **Pública**.
- Regiones: todas.
- Precio: gratis.

## Regenerar las capturas

Las capturas se hicieron con la extensión real y datos de ejemplo (sin datos personales). Si cambia la interfaz, vuelve a generarlas antes de actualizar la ficha.

## Vídeo promocional

46 segundos con la extensión real, datos de ejemplo y una web inventada. Con Brave y `ffmpeg` instalados:

```
npm run build
node scripts/promo-video.mjs store/video <carpeta-temporal>
```

Deja `mindsharpener-es.mp4` y `mindsharpener-en.mp4` en `store/video/`, que no se guarda en git, y una copia de cada uno con música (`-musica.mp4`), sintetizada por el propio script (`scripts/promo-music.mjs`). Súbelos a YouTube y pega los enlaces en la ficha de cada idioma. AMO solo admite imágenes.

---

# Ficha de Firefox Add-ons (AMO)

Se publica en https://addons.mozilla.org/developers/ con una cuenta de Mozilla (gratis). Los textos son los mismos que los de Chrome.

## Paquetes

`npm run zip:firefox` (o la release de GitHub) genera dos archivos en `.output/`:

- `mindsharpener-<versión>-firefox.zip`: la extensión (Manifest V2, Firefox 140 o superior).
- `mindsharpener-<versión>-sources.zip`: el código fuente. AMO lo pide porque el paquete está generado con Vite.

ID de la extensión: `mindsharpener@stillmonk` (en `wxt.config.ts`). **No se puede cambiar después de publicar.**

## Probar antes de subir

1. `npm run build:firefox`
2. En Firefox, abre `about:debugging#/runtime/this-firefox` → **Cargar complemento temporal…** → elige `.output/firefox-mv2/manifest.json`.
3. Comprueba: sesión de foco y redirección a la página de foco, atajo `Alt+Mayús+F`, pase temporal, opciones de YouTube y horarios.

## Primera publicación

1. **Enviar un nuevo complemento** → **En este sitio** (listado en la tienda).
2. Sube `mindsharpener-<versión>-firefox.zip` y revisa los avisos del validador.
3. ¿El código está compilado, minificado o generado? **Sí** → sube `mindsharpener-<versión>-sources.zip`. Notas para los revisores:

```
Built with WXT (Vite). To reproduce:
  npm ci
  npm run zip:firefox
Requires Node.js 22.18 or newer. The unpacked build is in .output/firefox-mv2.
```

4. Ficha:

| Campo | Valor |
|---|---|
| Nombre / resumen | Salen del manifiesto |
| Descripción | La misma que la de Chrome (arriba), en inglés y en español |
| Categoría | Productividad |
| Etiquetas | productivity, focus, blocker |
| Licencia | MIT |
| Política de privacidad | El texto de `PRIVACY.md` |
| Página web | https://github.com/stillmonk/mindsharpener |
| Asistencia | https://github.com/stillmonk/mindsharpener/issues |
| Capturas | `store/screenshots/<idioma>/1…5-*.png` |

5. **Enviar versión.** Con el acceso a todos los sitios la revisión puede ser manual y tardar unos días.

## Versiones nuevas

**Gestionar versiones** → **Subir una nueva versión** → los dos zips de la nueva versión, igual que en la primera publicación.
