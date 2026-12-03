# Progreso

## Hecho

- 2026-12-03: repositorio y archivos iniciales creados.
- 2026-12-03: fase 0. Estructura con rutas relativas. Abre en la raíz y en una subcarpeta, sin errores de consola. 1 prueba pasa.
- 2026-12-03: fase 1. Diseño sin lógica, con ejemplos ficticios. Revisado a 390 y 1280 px, con texto al 200 %, contraste y foco.

## Pendiente

- Fase 2: lógica y pruebas.

## Decisiones

- 2026-12-03: hacer el primer commit directo en `main`, porque un Pull Request necesita una rama base. El resto pasa por ramas.
- 2026-12-03: usar `python -m http.server` como servidor local, porque no instala nada.
- 2026-12-03: guardar con la clave `registro-partidas-mesa.partidas.v1`, porque las páginas de un mismo dominio comparten `localStorage`.
- 2026-12-03: al comparar nombres se quitan las tildes y se conserva la ñ, para no juntar «Peña» con «Pena».
