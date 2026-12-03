# Registro de partidas de juegos de mesa

A web page to log board game sessions, filter the history and see simple statistics.
Built with HTML, CSS and JavaScript, without frameworks. Data stays in the browser.
This is a student project.

**Demo:** https://redscarf21.github.io/registro-partidas-mesa/

## Qué hace

- Registra partidas con juego, fecha, duración, notas y de 2 a 8 jugadores, con o sin puntaje.
- Calcula los ganadores por puntaje, con empates, o deja marcarlos a mano.
- Permite editar y eliminar, con confirmación.
- Filtra el historial por juego, jugador y mes.
- Muestra partidas por juego, victorias por jugador y puntaje promedio.

Los nombres de juegos y personas de las capturas y las pruebas son ficticios.

## Capturas

Formulario:

![Formulario con cuatro jugadores](docs/capturas/formulario.png)

Historial filtrado:

![Historial filtrado por juego y mes](docs/capturas/historial.png)

Estadísticas:

![Estadísticas](docs/capturas/estadisticas.png)

Validación:

![Mensajes de validación](docs/capturas/validacion.png)

## Cómo ejecutarlo

La página usa módulos de JavaScript, así que necesita un servidor local. Con Python:

```
git clone https://github.com/redscarf21/registro-partidas-mesa.git
cd registro-partidas-mesa
python -m http.server 8000
```

Después abre http://localhost:8000. Las pruebas están en http://localhost:8000/tests/tests.html.

## Tecnologías

- HTML, CSS y JavaScript con módulos ES
- `localStorage`
- Pruebas propias en el navegador, sin librerías

## Cómo está organizado

| Archivo | Qué hace |
|---|---|
| `js/calculos.js` | Ganadores, filtros y estadísticas |
| `js/validacion.js` | Reglas del formulario y de los datos guardados |
| `js/storage.js` | Lee y guarda en el navegador |
| `js/formulario.js` | Filas de jugadores y errores junto a cada campo |
| `js/interfaz.js` | Tarjetas, tablas, barras y diálogo |
| `js/app.js` | Conecta todo |

`calculos.js` y `validacion.js` no usan la página ni el almacenamiento, y por eso se pueden probar solos.

## Decisiones

- **Ganadores:** con puntaje ganan todos los que tengan el más alto. Sin puntaje se marcan a mano.
- **Nombres:** se comparan sin mayúsculas, tildes ni espacios sobrantes. La ñ se conserva, para no juntar «Peña» con «Pena».
- **Sin frameworks:** quería practicar el DOM y los módulos, y poder explicar cada parte.
- **`localStorage`:** no necesita servidor. La clave lleva el nombre del proyecto, porque las páginas de un mismo dominio comparten el almacenamiento.
- **Datos dañados:** no se sobrescriben hasta que la persona acepta borrarlos.
- **Texto:** se escribe con `textContent`, nunca como HTML.

## Limitaciones

- Los datos viven solo en ese navegador. Si se borran los datos del sitio, se pierden.
- No hay copia de seguridad ni sincronización.
- Cada partida necesita al menos un ganador, así que no sirve para juegos cooperativos que se pierden.
- La página y el formulario no tienen pruebas automáticas; solo la lógica y el guardado.
- Solo se probó en navegadores basados en Chromium, en Windows.

## Mejoras futuras

- Exportar e importar las partidas.
- Ranking de jugadores por juego.
- Modo oscuro.
