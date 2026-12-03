// Formulario de partidas: filas de jugadores, lectura de los datos y errores junto a cada campo.
import { $, askConfirm } from "./interfaz.js";
import { LIMITS } from "./validacion.js";

const form = $("#game-form");
const list = $("#players");
const fields = { juego: $("#game"), fecha: $("#date"), duracion: $("#duration"), notas: $("#notes") };
const usesScore = $("#uses-score");
let rowCounter = 0;

const rows = () => [...list.children];
const part = (row, name) => row.querySelector(`[data-part="${name}"]`);

// Numera las filas y ajusta lo que se ve según el juego use puntaje o no.
function refreshRows() {
  const all = rows();
  for (const [index, row] of all.entries()) {
    part(row, "name").setAttribute("aria-label", `Nombre del jugador ${index + 1}`);
    part(row, "score").setAttribute("aria-label", `Puntaje del jugador ${index + 1}`);
    part(row, "winner").setAttribute("aria-label", `Ganó el jugador ${index + 1}`);
    part(row, "remove").setAttribute("aria-label", `Quitar jugador ${index + 1}`);
    part(row, "remove").disabled = all.length <= LIMITS.minPlayers;
    row.querySelector(".score-field").hidden = !usesScore.checked;
    row.querySelector(".winner-field").hidden = usesScore.checked;
  }
  $("#add-player").disabled = all.length >= LIMITS.maxPlayers;
  $("#players-hint").textContent = usesScore.checked
    ? "De 2 a 8. Gana el puntaje más alto; si hay empate, ganan todos los empatados."
    : "De 2 a 8. Marca quién ganó; puede ser más de uno.";
}

function addRow({ nombre = "", puntaje = "", gano = false } = {}) {
  rowCounter += 1;
  const row = $("#player-template").content.firstElementChild.cloneNode(true);
  for (const name of ["name", "score", "winner", "error"]) {
    part(row, name).id = `player-${rowCounter}-${name}`;
    row.querySelector(`[data-for="${name}"]`)?.setAttribute("for", `player-${rowCounter}-${name}`);
  }
  for (const name of ["name", "score"]) {
    part(row, name).setAttribute("aria-describedby", `player-${rowCounter}-error`);
  }
  part(row, "name").value = nombre;
  part(row, "score").value = puntaje;
  part(row, "winner").checked = gano;
  part(row, "remove").addEventListener("click", () => {
    const index = rows().indexOf(row);
    row.remove();
    refreshRows();
    part(rows()[Math.min(index, rows().length - 1)], "name").focus();
  });
  list.append(row);
  refreshRows();
  return row;
}

function setError(input, message, text) {
  text.textContent = message;
  if (input) {
    input.toggleAttribute("aria-invalid", false);
    if (message) {
      input.setAttribute("aria-invalid", "true");
    }
  }
}

export function clearErrors() {
  showErrors({ juego: "", fecha: "", duracion: "", notas: "", jugadores: "", filas: rows().map(() => "") });
}

// Escribe los errores y lleva el foco al primer campo con error.
export function showErrors(errors) {
  for (const [name, input] of Object.entries(fields)) {
    setError(input, errors[name], $(`#${input.id}-error`));
  }
  setError(null, errors.jugadores, $("#players-error"));
  for (const [index, row] of rows().entries()) {
    const message = errors.filas[index] ?? "";
    const isScore = message.includes("puntaje");
    setError(part(row, "name"), isScore ? "" : message, part(row, "error"));
    setError(part(row, "score"), isScore ? message : "", part(row, "error"));
    part(row, "error").textContent = message;
  }
  const first = form.querySelector('[aria-invalid="true"]');
  if (first) {
    first.focus();
  } else if (errors.jugadores) {
    part(rows()[0], usesScore.checked ? "name" : "winner").focus();
  }
}

export function readForm() {
  return {
    juego: fields.juego.value,
    fecha: fields.fecha.value,
    duracion: fields.duracion.value,
    notas: fields.notas.value,
    usaPuntaje: usesScore.checked,
    jugadores: rows().map((row) => ({
      nombre: part(row, "name").value,
      puntaje: part(row, "score").value,
      gano: part(row, "winner").checked,
    })),
  };
}

export function resetForm() {
  form.reset();
  list.replaceChildren();
  addRow();
  addRow();
  clearErrors();
}

export function fillForm(game) {
  form.reset();
  fields.juego.value = game.juego;
  fields.fecha.value = game.fecha;
  fields.duracion.value = game.duracionMin ?? "";
  fields.notas.value = game.notas;
  usesScore.checked = game.usaPuntaje;
  list.replaceChildren();
  for (const player of game.jugadores) {
    addRow({ nombre: player.nombre, puntaje: player.puntaje ?? "", gano: !game.usaPuntaje && game.ganadores.includes(player.nombre) });
  }
  clearErrors();
}

// Si ya hay puntajes escritos, pide confirmación antes de borrarlos.
async function changeUsesScore() {
  const scores = rows().map((row) => part(row, "score"));
  if (!usesScore.checked && scores.some((input) => input.value.trim())) {
    if (!await askConfirm("Se borrarán los puntajes escritos. ¿Continuar?", "Borrar puntajes")) {
      usesScore.checked = true;
      return;
    }
    for (const input of scores) {
      input.value = "";
    }
  }
  clearErrors();
  refreshRows();
}

$("#add-player").addEventListener("click", () => part(addRow(), "name").focus());
usesScore.addEventListener("change", changeUsesScore);
