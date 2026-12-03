# Progreso

## Hecho

- 2026-12-03: repositorio y archivos iniciales creados.
- 2026-12-03: fase 0. Estructura con rutas relativas. Abre en la raíz y en una subcarpeta, sin errores de consola. 1 prueba pasa.
- 2026-12-03: fase 1. Diseño sin lógica, con ejemplos ficticios. Revisado a 390 y 1280 px, con texto al 200 %, contraste y foco.
- 2026-12-03: fase 2. Cálculos y validación sin DOM. 38 pruebas pasan y detectan 18 alteraciones hechas a propósito.
- 2026-12-03: fase 3. Alta, edición, eliminación y guardado. 45 pruebas pasan y se recorrió la página con datos válidos, inválidos y dañados.
- 2026-12-03: fase 4. Filtros combinables y estadísticas. Con 500 partidas los totales en pantalla coinciden con las visibles. 45 pruebas pasan.
- 2026-12-03: fase 5. Confirmación al borrar puntajes y recorrido de los casos límite, también sin almacenamiento, sin espacio y solo con teclado. 45 pruebas pasan.
- 2026-12-03: fase 6. Publicado en GitHub Pages; 45 pruebas pasan allí y una partida sobrevive a la recarga. README y capturas.
- 2026-12-03: Pull Requests 1 a 7 fusionados. La persona dueña dio el proyecto por terminado y se creó la etiqueta `v1.0.0` en `7f8289f`.

## Pendiente

- Probar en Firefox y en un teléfono real.

## Decisiones

- 2026-12-03: hacer el primer commit directo en `main`, porque un Pull Request necesita una rama base. El resto pasa por ramas.
- 2026-12-03: usar `python -m http.server` como servidor local, porque no instala nada.
- 2026-12-03: guardar con la clave `registro-partidas-mesa.partidas.v1`, porque las páginas de un mismo dominio comparten `localStorage`.
- 2026-12-03: al comparar nombres se quitan las tildes y se conserva la ñ, para no juntar «Peña» con «Pena».
- 2026-12-03: poner las pruebas en `tests/tests.js` y dejar `tests.html` solo para mostrarlas, porque son muchas.
- 2026-12-03: pasar la fecha de hoy como dato a la validación, para probarla con una fecha fija.
- 2026-12-03: separar `interfaz.js` y `formulario.js` de `app.js`, para que cada archivo haga una sola cosa.
- 2026-12-03: adelantar a la fase 3 el aviso de datos dañados, porque guardar sin él podría borrar datos.
- 2026-12-03: releer el almacenamiento antes de cada cambio, por si otra pestaña guardó algo.
- 2026-12-03: avisar cuando los filtros esconden la partida recién guardada, para que no parezca perdida.
- 2026-12-03: publicar en GitHub Pages desde `main`, sin paso de compilación.
- 2026-12-03: las capturas muestran la página real con datos ficticios, tomadas con Edge.
