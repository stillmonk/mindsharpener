# MindSharpener

Extensión de navegador para bloquear las webs que te roban la atención (YouTube, Instagram, TikTok…) mientras trabajas.

**Gratis, de código abierto y 100% local.** Sin cuentas, sin servidores, sin registros. Ver [PRIVACY.md](PRIVACY.md).

Funciona en Brave, Chrome, Edge y otros navegadores basados en Chromium, y en Firefox 140 o superior.

**[Instálala desde la Chrome Web Store](https://chromewebstore.google.com/detail/mindsharpener/abiinaokmjcbkhkgmfbmgienkljkkaml)** (vale también para Brave y Edge) o **[desde Firefox Add-ons](https://addons.mozilla.org/firefox/addon/mindsharpener/)**.

## Así se ve

![Página de foco: aparece en lugar de la web bloqueada, con el tiempo restante y tu tarea](store/screenshots/es/1-focus-page.png)

<table>
  <tr>
    <td width="50%"><img src="store/screenshots/es/3-popup.png" alt="Popup para empezar una sesión de foco"></td>
    <td width="50%"><img src="store/screenshots/es/4-progress.png" alt="Progreso: un lápiz por día y una viruta por sesión"></td>
  </tr>
  <tr>
    <td align="center"><b>Empieza una sesión</b> con <code>Alt+Mayús+F</code></td>
    <td align="center"><b>Tu progreso</b> frente al objetivo diario</td>
  </tr>
  <tr>
    <td width="50%"><img src="store/screenshots/es/5-profiles.png" alt="Perfiles por actividad con sus listas de webs"></td>
    <td width="50%"><img src="store/screenshots/es/2-pause.png" alt="Pausa consciente: la página pregunta a qué vienes antes de dejarte entrar"></td>
  </tr>
  <tr>
    <td align="center"><b>Perfiles</b> por actividad</td>
    <td align="center"><b>Pausa consciente</b> antes de entrar en una web</td>
  </tr>
</table>

## Funcionalidades

- **Sesiones de foco** de 25, 50, 90 minutos o la duración que elijas, con la tarea en la que vas a trabajar.
- **Perfiles por actividad** («Estudio», «Trabajo»…), cada uno con su lista negra o blanca. Eliges el perfil al empezar la sesión y cada horario puede usar el suyo; si coinciden varios, gana lo más estricto.
- **Lista negra o lista blanca**: bloquea solo ciertas webs, o todo excepto las que necesitas para trabajar.
- **Categorías**: añade de golpe redes sociales, vídeo, noticias, compras, juegos o apuestas a la lista negra, o búsqueda, programación, ofimática, correo e IA a la blanca. Las listas van dentro de la extensión.
- **Clic derecho «Bloquear esta web»**: en una página, en un enlace o en el icono, añade su dominio al perfil que elijas.
- **Horarios**: el bloqueo se activa solo (p. ej. de lunes a viernes de 9:00 a 13:00), también en franjas que cruzan la medianoche.
- **Pase temporal**: si de verdad necesitas una web bloqueada, pide unos minutos (por defecto 5 min, 2 al día) pagando la misma fricción que para rendirte. Al acabar, la pestaña vuelve sola a la página de foco.
- **Pausa consciente**: fuera de las sesiones y horarios, las webs que elijas te preguntan a qué vienes antes de dejarte entrar. Esperas unos segundos, escribes tu intención y eliges 1, 5 o 15 minutos; al acabar, la web te pregunta si lo hiciste. Con límite diario opcional por web.
- **Panel lateral** (Chrome, Brave y Edge; barra lateral en Firefox): deja la sesión siempre a la vista junto a la web en la que trabajas.
- **Atajo de teclado**: `Alt+Mayús+F` («F de foco») abre el popup con el cursor en la tarea; Enter empieza la sesión. Se puede cambiar en `brave://extensions/shortcuts`.
- **Redes sociales sin distracciones**: en YouTube bloquea Shorts y oculta el inicio, las recomendaciones y los comentarios; en Instagram, X, Reddit, Facebook y LinkedIn quita el feed de inicio, los Reels, Explorar o las tendencias (experimental: avisa en un issue si algo deja de ocultarse). Durante el foco o siempre, cada red por separado.
- **Pomodoro**: descansos cortos y largos encadenados, con notificaciones.
- **Fricción para rendirse**: elige qué cuesta terminar antes de tiempo (confirmar, esperar, escribir una frase incómoda o modo estricto).
- **Sin trampas fáciles**: con el bloqueo activo puedes endurecer las reglas, pero no relajarlas.
- **Página de foco**: en lugar de la web bloqueada verás el tiempo restante y tu tarea.
- **Progreso**: tiempo de foco de hoy frente a tu objetivo diario, racha de días cumpliéndolo y gráfica de los últimos 7 o 30 días. Solo se guardan totales por día, nunca qué webs visitas.
- **Español e inglés**, automático según el navegador o a elegir.
- **Exportar e importar** toda la configuración en JSON.

## Instalación

La forma más sencilla es instalarla desde la [Chrome Web Store](https://chromewebstore.google.com/detail/mindsharpener/abiinaokmjcbkhkgmfbmgienkljkkaml) (Chrome, Brave y Edge) o desde [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/mindsharpener/). Así se actualiza sola.

Opcional: en los detalles de la extensión, activa **Permitir en modo incógnito** para que el bloqueo también funcione ahí.

### Desde el código

**Opción rápida:** descarga el `.zip` de la [última release](https://github.com/stillmonk/mindsharpener/releases/latest) y descomprímelo. Después sigue los pasos de abajo eligiendo esa carpeta.

**Desde el código:** necesitas [Node.js](https://nodejs.org/) 22.18 o superior.

```bash
git clone https://github.com/stillmonk/mindsharpener.git
cd mindsharpener
npm install
npm run build
```

Después, en Brave (o Chrome):

1. Abre `brave://extensions` (o `chrome://extensions`).
2. Activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta descomprimida del `.zip` o, si la has compilado tú, `.output/chrome-mv3`.
4. Opcional: en los detalles de la extensión, activa **Permitir en modo incógnito** para que el bloqueo también funcione ahí.

En Firefox: `npm run build:firefox`, abre `about:debugging#/runtime/this-firefox`, pulsa **Cargar complemento temporal…** y elige `.output/firefox-mv2/manifest.json` (se quita al cerrar Firefox).

## Desarrollo

```bash
npm run dev       # abre un navegador con la extensión y recarga en caliente
npm run compile   # comprobación de tipos
npm test          # pruebas de dominios, reglas, horarios, perfiles, pases e historial
npm run zip       # genera el .zip para publicar
npm run build:firefox  # compila para Firefox en .output/firefox-mv2
npm run zip:firefox    # genera el .zip de Firefox y el de código fuente para AMO
```

> `npm run dev` abre Chrome por defecto. Para usar Brave, crea un archivo `web-ext.config.ts` (está en `.gitignore`):
>
> ```ts
> import { defineWebExtConfig } from 'wxt';
> export default defineWebExtConfig({
>   binaries: { chrome: 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe' },
> });
> ```

### Estructura

```
entrypoints/
  background.ts        # decide si hay bloqueo (sesión u horario), aplica reglas, Pomodoro
  youtube.content.ts   # oculta Shorts, inicio, recomendaciones y comentarios
  feeds.content.ts     # quita el feed de Instagram, X, Reddit, Facebook y LinkedIn
  popup/               # temporizador, perfil, progreso de hoy, empezar/terminar sesión
  sidepanel/           # el mismo popup en el panel lateral
  options/             # progreso, perfiles, horarios, redes sociales, Pomodoro, fricción, pases, datos
  blocked/             # página que ves al intentar entrar en una web bloqueada (y pase temporal)
components/            # piezas compartidas (anillo de progreso, fricción para rendirse o pedir un pase)
lib/
  rules.ts             # convierte la configuración en reglas declarativeNetRequest
  policy.ts            # lógica pura: combinar perfiles, pases, historial y rachas
  categories.ts        # listas de webs por categoría
  menus.ts             # menú contextual «Bloquear esta web» (lógica pura)
  profiles.ts          # perfiles y migración desde la v0.2
  schedule.ts          # lógica de horarios
  session.ts           # sesiones de foco y descansos
  storage.ts           # datos guardados en local
  i18n.ts              # textos en español e inglés
public/_locales/       # nombre y descripción de la extensión por idioma
```

> Los selectores dependen del HTML de cada web. Si YouTube cambia su diseño y algo deja de ocultarse, el archivo que hay que tocar es `youtube.content.ts`; para el resto de redes, el catálogo `lib/feeds.ts`.

## Hoja de ruta

- [x] Fase 1: sesiones de foco, lista de bloqueo, página de foco y estadísticas
- [x] Fase 2: horarios, lista blanca, YouTube sin distracciones, Pomodoro, fricción para desbloquear e inglés
- [x] v0.3: perfiles por actividad, pase temporal, progreso con objetivo diario y atajo de teclado
- [x] Fase 3a: publicación en la [Chrome Web Store](https://chromewebstore.google.com/detail/mindsharpener/abiinaokmjcbkhkgmfbmgienkljkkaml)
- [x] Fase 3b: publicación en [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/mindsharpener/)
- [x] v0.4: rediseño, panel lateral y redes sociales sin feed
- [x] v0.5: pausa consciente
- [x] v0.6: rediseño del lápiz, pregunta al terminar la tarea y aviso antes de los horarios
- [ ] Fase 4: modo estricto con políticas del navegador

## Licencia

[MIT](LICENSE)
