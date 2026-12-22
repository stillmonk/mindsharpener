# Lápiz y viruta: plan de implementación

**Objetivo:** aplicar el diseño aprobado a toda la extensión sin cambiar funciones, permisos ni datos.
**Diseño:** `../specs/2026-12-22-lapiz-y-viruta-design.md`. La maqueta de esa carpeta manda en medidas y colores.
**Arquitectura:** la geometría va en `lib/pencil.ts`, pura y con tests. Los componentes solo la pintan. La viruta se agrupa en 10 trazos por color, para no crear cientos de nodos cada segundo.
**Ejecución:** en esta sesión, en la rama `feat/lapiz-y-viruta`.

## Casos que hay que vigilar

- Sesiones de 1 y de 600 minutos: siempre entre 20 y 60 ondas.
- Días de pocos minutos en Progreso: el lápiz no puede ser más alto que el dato.
- Horario activo sin sesión o durante un descanso: el popup no puede decir que las webs están libres.
- Intención de 200 caracteres: el texto no se sale y el lápiz no lo tapa.
- Ventana baja (650 px) y popup con tres perfiles (600 px).

## Tareas

- [x] **1. Geometría.** `lib/pencil.ts` y `tests/core.test.mts`: `waveCount(minutes)`, `wornLength(room, min, progress)`, `barThickness(height, max)`, `shavingPaths(opts)`. `formatMinutes` pasa a «1 h 15 min». Primero los tests.
- [x] **2. Base visual.** Fuentes, colores y piezas: `Pencil`, `Shaving`, `FocusDial`, `WriteLine`. Se retiran `Ring`, `Eyebrow` y Manrope.
- [x] **3. Página de foco y pausa.** Sesión, horario, Reels, terminado, llegada, vuelta y límite.
- [x] **4. Popup y panel.** Reposo, sesión y descanso.
- [x] **5. Ajustes y Progreso.**
- [x] **6. Icono.** SVG de origen y PNG de 16 a 128.
- [x] **7. Comprobación.** Compilar, tests, Chrome y Firefox; capturas de cada estado en español e inglés.
- [x] **8. Capturas de las tiendas**, con la pausa.
