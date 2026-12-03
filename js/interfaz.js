// Piezas de la interfaz que no guardan datos. El texto se escribe siempre como texto, nunca como HTML.

export const $ = (selector) => document.querySelector(selector);

export function element(tag, { text, className, ...attributes } = {}, children = []) {
  const node = document.createElement(tag);
  if (text !== undefined) {
    node.textContent = text;
  }
  if (className) {
    node.className = className;
  }
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

export function formatDate(text) {
  return text.split("-").reverse().join("/");
}

// Muestra el diálogo y responde verdadero si se acepta. Cerrar con Escape cuenta como cancelar.
export function askConfirm(message, acceptLabel) {
  const dialog = $("#confirm-dialog");
  $("#confirm-message").textContent = message;
  $("#confirm-yes").textContent = acceptLabel;
  $("#confirm-yes").onclick = () => dialog.close("si");
  $("#confirm-no").onclick = () => dialog.close("no");
  dialog.returnValue = "no";
  dialog.showModal();
  $("#confirm-no").focus();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "si"), { once: true });
  });
}

function scoreItem(game, player) {
  const won = game.ganadores.includes(player.nombre);
  const parts = [element("span", { text: player.nombre })];
  if (won) {
    parts.push(" ", element("span", { text: "Ganó", className: "tag" }));
  }
  if (game.usaPuntaje) {
    parts.push(" ", element("span", { text: String(player.puntaje), className: "points" }));
  }
  return element("li", won ? { className: "winner" } : {}, parts);
}

export function gameCard(game, { onEdit, onDelete }) {
  const date = formatDate(game.fecha);
  const button = (label, className, action) => {
    const node = element("button", {
      text: label, className: `button small ${className}`.trim(), type: "button",
      "aria-label": `${label} ${game.juego} del ${date}`,
    });
    node.addEventListener("click", () => action(game.id));
    return node;
  };
  const meta = element("p", { className: "meta" }, [element("time", { text: date, datetime: game.fecha })]);
  if (game.duracionMin !== null) {
    meta.append(` · ${game.duracionMin} min`);
  }
  const card = element("li", { className: "game" }, [
    element("div", { className: "game-head" }, [element("h3", { text: game.juego }), meta]),
    element("ul", { className: "scores" }, game.jugadores.map((player) => scoreItem(game, player))),
  ]);
  if (game.notas) {
    card.append(element("p", { text: game.notas, className: "notes" }));
  }
  card.append(element("div", { className: "actions" }, [
    button("Editar", "", onEdit), button("Eliminar", "danger", onDelete),
  ]));
  return card;
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];

export function formatMonth(text) {
  const [year, month] = text.split("-");
  return `${MONTHS[Number(month) - 1]} de ${year}`;
}

// Cambia las opciones y conserva la elegida. Si ya no existe, vuelve a «Todos».
export function fillSelect(select, options) {
  const current = select.value;
  select.replaceChildren(
    element("option", { text: "Todos", value: "" }),
    ...options.map(({ value, label }) => element("option", { text: label, value })),
  );
  select.value = options.some((option) => option.value === current) ? current : "";
}

function row(title, cells) {
  return element("tr", {}, [
    element("th", { text: title, scope: "row" }),
    ...cells.map((text) => element("td", { text })),
  ]);
}

function chartItem({ name, count, barPercent }) {
  const bar = element("span");
  bar.style.width = `${barPercent}%`;
  return element("li", {}, [
    element("span", { text: name, className: "chart-label" }),
    element("span", { className: "chart-bar", "aria-hidden": "true" }, [bar]),
    element("span", { text: String(count), className: "chart-value" }),
  ]);
}

export function showStats(stats) {
  $("#total-games").textContent = String(stats.total);
  $("#total-label").textContent = stats.total === 1 ? "partida" : "partidas";
  $("#stats-detail").hidden = stats.total === 0;
  $("#games-chart").replaceChildren(...stats.byGame.map(chartItem));
  $("#players-table").replaceChildren(...stats.byPlayer.map((one) =>
    row(one.name, [String(one.played), String(one.wins), `${one.winPercent.toFixed(1)} %`])));
  $("#averages-table").replaceChildren(...stats.byGame.map((item) =>
    row(item.name, [item.average === null ? "—" : item.average.toFixed(1)])));
}
