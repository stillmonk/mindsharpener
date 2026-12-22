# Rediseño «lápiz y viruta»

Fecha: 22 de diciembre de 2026. Estado: aprobado.
Maqueta de referencia: `2026-12-22-lapiz-y-viruta-maqueta.html`, en esta misma carpeta.

## Cambios tras probarlo (22 de diciembre)

Mandan sobre lo que dice el resto del documento y sobre la maqueta:

- **Letra:** Kreon sustituye a Rokkitt. Es más cálida y se lee mejor.
- **Ajustes:** el índice abre una sección cada vez, en lugar de una página única. El formulario de horarios se abre con un botón.
- **Textos:** fuera los que explican lo evidente, empezando por el del pie del índice.
- **Movimiento:** el lápiz se afila al abrir la página de foco y el popup, y los de la gráfica crecen. Nada se mueve si el sistema pide menos movimiento.
- **Popup en reposo:** el lápiz de la duración va en el anillo, como durante la sesión, y no entre los perfiles y los tiempos.
- **Controles:** desplegables y tabla con estilo propio.

## Por qué

La extensión funciona, pero su aspecto podría ser el de cualquier app y parece hecho por una IA. Queremos que sea bonita y se reconozca al verla en las tiendas. La idea sale del nombre: un lápiz que se gasta mientras te concentras.

**Entra:** aspecto de todas las pantallas, icono, capturas de las tiendas y pasos para publicar.
**No entra:** funciones, permisos, datos guardados ni la estructura de Ajustes.
**Sería un fracaso si** el dibujo estorba para leer el tiempo, o si el lápiz acaba de adorno sin decir nada.

## Opciones consideradas

1. **Lápiz plano, alineado a la izquierda.** Muy distinto, pero le faltaba profundidad. Descartada al verla.
2. **Retocar el estilo Oura anterior.** Barato, pero no arregla la falta de identidad.
3. **Combinar los dos (elegida).** El anillo de Oura es la viruta que sale del lápiz. El logo es el lápiz solo, en diagonal y plano, como en la primera maqueta.

## Reglas comunes

- **El lápiz es el tiempo que queda; la viruta, el tiempo concentrado.** Si no sabemos cuánto ha pasado, no hay viruta.
- **El amarillo es solo para el lápiz y la viruta.** Lo seleccionado, los interruptores y los avisos usan blanco sobre verde.
- **Colores:** noche `#0a2018`, luz `#22574a`, papel `#eef4f1`, salvia `#a5beb3`, laca `#f2b51d`, madera `#e6c08c`, descanso `#9fd0d6`. Los errores siguen en rojo.
- **Lápiz:** liso, sin texto, con la goma rosa-roja `#d94f5e`. El logo lleva la misma goma, en plano.
- **Letra:** Rokkitt fina para títulos y números; Source Sans 3 para el resto. Van dentro de la extensión y sustituyen a Manrope.
- **Sin** etiquetas en mayúsculas, puntos de color ni textos unidos con «·». Los tiempos se escriben «1 h 15 min».
- **Ondas:** una por minuto en sesiones de 20 a 60 minutos. En las demás se ajusta para que la vuelta tenga entre 20 y 60.

## Pantallas que ya están en la maqueta

**Página de foco, pausa, popup en reposo y Progreso** siguen la maqueta, con estos ajustes:

- **Página de foco:** conserva la frase de distracciones frenadas o la cita, en una línea bajo el anillo. En ventanas bajas, el anillo encoge para que el botón se vea sin desplazarse.
- **Popup en reposo:** conserva la frase del día, los perfiles, el atajo y los botones de panel y Ajustes. La racha pasa a la cabecera, en lugar de la fecha. El número de sesiones de hoy se ve durante la sesión y en Progreso. Todo debe caber en 600 px de alto, el máximo de Chrome.
- **Progreso:** conserva la tabla, el detalle al pasar el ratón, el objetivo y los totales. El anillo de hoy desaparece, porque hoy ya es un lápiz. Un día muy corto se dibuja con un lápiz más pequeño, no más largo de lo real.
- **Virutas de la semana:** todas iguales, una por sesión terminada. Si hay más de 36, se dibujan 36 y se escribe el total.

## Resto de pantallas

También están en la maqueta, salvo pedir un pase y terminar antes.

### Sesión en curso (popup y panel lateral)

El mismo anillo con lápiz de la página de foco, a escala. Debajo, la tarea, el perfil, los minutos de hoy, la racha y «Terminar antes».

### Descanso

No se afila nada, así que no hay viruta: una línea fina color descanso avanza por el círculo y un lápiz entero espera debajo.

```
          Descanso
        ╭─────────╮
       │   04:12   │      línea fina, sin viruta
       │ luego, la │
       │  sesión 3 │
        ╰─────────╯
   ▐████████████████▓▒>   el lápiz de la próxima sesión

 [ Saltar descanso ]  Terminar
```

Solo aparece en el popup y el panel: durante los descansos las webs no se bloquean.

### Bloqueo programado

Sabemos cuándo acaba, pero la página no sabe cuándo empezó. El lápiz sale entero sobre el círculo tenue, sin viruta.

```
   youtube.com puede esperar.
      Bloqueo programado

   ▐██████████████▓▒>──╮
             │  1:42:10  │
             │ hasta las │
             │   13:00   │
              ╰─────────╯
      [ Volver al trabajo ]
```

Vale también cuando un horario se alarga más allá de la sesión.

### Shorts, Reels y similares, sin sesión

No hay tiempo que contar: título, lápiz tumbado entero, la frase y el botón. Sin círculo ni números.

### Bloqueo terminado

El anillo de viruta cerrado, con «Buen trabajo.» dentro y el botón para ir a la web.

### Resto de la pausa consciente

- **«¿Has hecho lo que venías a hacer?»:** lo que escribiste aparece sobre la línea, con el lápiz al final.
- **Límite del día agotado:** la línea vacía y un lápiz gastado hasta el cabo.

### Pedir un pase o terminar antes

Mismo funcionamiento. La frase se escribe sobre una línea, como en la pausa, pero sin lápiz: aquí no queremos animar a seguir. Terminar la sesión sigue en rojo.

### Ajustes

- Mismo índice a la izquierda y mismas secciones, en el mismo orden.
- Títulos en Rokkitt fina y subtítulos en minúscula normal.
- Una sola tarjeta por grupo de opciones, sin cajas dentro de cajas. Las listas de webs van sueltas sobre el fondo.
- Perfil, modo o día elegido: relleno blanco suave y borde claro.
- Aviso de «bloqueo activo»: texto claro sobre un panel verde, arriba del todo.
- Cabecera: el logo y el nombre en un solo color.

### Icono

El lápiz diagonal de la primera maqueta en 128, 96, 48 y 32 px. A 16 px, el mismo dibujo con menos piezas y el lápiz más grande. El número sobre el icono usa la laca en foco y el color de descanso en las pausas.

## Accesibilidad

- El tiempo y el progreso siempre están también en texto; los dibujos se ocultan a los lectores de pantalla.
- Contraste mínimo de 4,5:1 en textos, foco visible con teclado y sin animaciones si el sistema pide reducir el movimiento.

## Tiendas y versión

- Sale como **0.6.0** e incluye la pausa consciente de la 0.5.0, que no llegó a subirse. «Sin trampas» pasa a la 0.7.
- Chrome admite cinco capturas: foco, pausa, popup, progreso y perfiles. La de la pausa sustituye a la del pase. En español e inglés, más la imagen promocional.
- Se entrega con la lista de pasos para subirla a mano a Chrome y Firefox.

## Cómo sabremos que está bien

- Compilación, tests y versiones de Chrome y Firefox sin errores.
- Capturas revisadas de todas las pantallas de este documento, en español e inglés, con sesiones de 1, 25, 50 y 600 minutos.
- El popup no pasa de 600 px con tres perfiles.
- Lo pruebas tú en el navegador antes de publicar.

## A criterio de quien lo construya

Cómo se reparte el código, cómo se dibuja el anillo sin gastar de más al refrescarse cada segundo, y los espacios y tamaños exactos entre pantallas.
