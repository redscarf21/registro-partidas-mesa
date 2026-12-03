// Conecta la interfaz con la lógica.
import { filterGames, getOptions, getStats, sortGames } from "./calculos.js";
import { clearErrors, fillForm, readForm, resetForm, showErrors } from "./formulario.js";
import { $, askConfirm, fillSelect, formatDate, formatMonth, gameCard, showStats } from "./interfaz.js";
import { createStore, getBrowserStorage, STORAGE_KEY } from "./storage.js";
import { toDateText, validateGame } from "./validacion.js";

const store = createStore(getBrowserStorage());
let { status, games } = store.load();
let editingId = null;

function say(message) {
  $("#status").textContent = message;
}

// Sin almacenamiento, el cambio existe solo mientras la página está abierta.
function savedMessage(saved, temporary) {
  return status === "no disponible" ? `${temporary} Solo hasta cerrar o recargar la página.` : saved;
}

function showStorageWarning() {
  const messages = {
    "dañado": "Los datos guardados están dañados y no se pueden leer. No se borraron. Para guardar partidas nuevas, primero bórralos.",
    "no disponible": "El navegador no permite guardar datos. Las partidas se perderán al cerrar o recargar la página.",
    "lleno": "No queda espacio en el navegador. El último cambio no se guardó.",
  };
  $("#storage-warning").hidden = !messages[status];
  $("#storage-message").textContent = messages[status] ?? "";
  $("#discard-damaged").hidden = status !== "dañado";
}

function readFilters() {
  return { game: $("#filter-game").value, player: $("#filter-player").value, month: $("#filter-month").value };
}

function fillFilters() {
  const options = getOptions(games);
  const toOption = ({ key, name }) => ({ value: key, label: name });
  fillSelect($("#filter-game"), options.games.map(toOption));
  fillSelect($("#filter-player"), options.players.map(toOption));
  fillSelect($("#filter-month"), options.months.map((month) => ({ value: month, label: formatMonth(month) })));
}

// El historial y las estadísticas usan las mismas partidas visibles.
function renderVisible() {
  const visible = filterGames(games, readFilters());
  const cards = sortGames(visible).map((game) => gameCard(game, { onEdit: startEdit, onDelete: deleteGame }));
  $("#history").replaceChildren(...cards);
  $("#history-empty").hidden = visible.length > 0;
  showStats(getStats(visible, games));
}

function render() {
  fillFilters();
  renderVisible();
  showStorageWarning();
}

// Aviso si los filtros esconden la partida recién guardada.
function hiddenNote(game) {
  return filterGames([game], readFilters()).length ? "" : " No se ve por los filtros elegidos.";
}

// Vuelve a leer antes de cambiar, por si otra pestaña guardó algo.
function refresh() {
  if (status !== "no disponible") {
    ({ status, games } = store.load());
  }
}

// Aplica un cambio a la lista. Responde verdadero si quedó hecho.
function commit(change) {
  refresh();
  const updated = change(games);
  if (status !== "no disponible") {
    const result = store.save(updated);
    if (!result.ok) {
      status = result.reason;
      render();
      say("No se guardó el cambio.");
      return false;
    }
  }
  games = updated;
  render();
  return true;
}

function newId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function stopEdit() {
  editingId = null;
  $("#form-title").textContent = "Nueva partida";
  $("#game-form [type=submit]").textContent = "Guardar partida";
  $("#cancel-edit").hidden = true;
  resetForm();
}

function startEdit(id) {
  const game = games.find((item) => item.id === id);
  editingId = id;
  fillForm(game);
  $("#form-title").textContent = "Editar partida";
  $("#game-form [type=submit]").textContent = "Guardar cambios";
  $("#cancel-edit").hidden = false;
  say(`Editando ${game.juego} del ${formatDate(game.fecha)}.`);
  $("#game").focus();
  $("#form-title").scrollIntoView({ block: "start" });
}

async function deleteGame(id) {
  const game = games.find((item) => item.id === id);
  if (!await askConfirm(`¿Eliminar ${game.juego} del ${formatDate(game.fecha)}? No se puede deshacer.`, "Eliminar")) {
    return;
  }
  if (commit((list) => list.filter((item) => item.id !== id))) {
    if (editingId === id) {
      stopEdit();
    }
    say("Partida eliminada.");
    $("#history-title").focus();
  }
}

function submit(event) {
  event.preventDefault();
  const { errors, game } = validateGame(readForm(), toDateText(new Date()));
  if (!game) {
    say("Revisa los campos marcados. No se guardó la partida.");
    showErrors(errors);
    return;
  }
  clearErrors();
  if (editingId === null) {
    const created = { id: newId(), ...game, creadoEn: new Date().toISOString() };
    if (commit((list) => [...list, created])) {
      stopEdit();
      say(savedMessage("Partida guardada.", "Partida agregada.") + hiddenNote(created));
      $("#game").focus();
    }
    return;
  }
  refresh();
  if (!games.some((item) => item.id === editingId)) {
    render();
    say("La partida ya no existe y no se guardaron los cambios.");
    return;
  }
  if (commit((list) => list.map((item) => item.id === editingId ? { ...item, ...game } : item))) {
    stopEdit();
    say(savedMessage("Cambios guardados.", "Cambios hechos.") + hiddenNote(game));
    $("#history-title").focus();
  }
}

async function discardDamaged() {
  if (await askConfirm("¿Borrar los datos dañados? No se puede deshacer.", "Borrar")) {
    store.discardDamaged();
    refresh();
    render();
    say("Datos dañados borrados.");
    $("#game").focus();
  }
}

$("#game-form").addEventListener("submit", submit);
$("#cancel-edit").addEventListener("click", () => {
  stopEdit();
  say("Edición cancelada.");
  $("#game").focus();
});
for (const id of ["#filter-game", "#filter-player", "#filter-month"]) {
  $(id).addEventListener("change", renderVisible);
}
$("#discard-damaged").addEventListener("click", discardDamaged);
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    refresh();
    render();
  }
});

resetForm();
render();
