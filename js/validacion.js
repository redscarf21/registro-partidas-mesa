// Reglas de validación. No usa el DOM ni localStorage.
import { cleanText, getWinners, normalize } from "./calculos.js";

export const LIMITS = {
  minPlayers: 2,
  maxPlayers: 8,
  game: 60,
  player: 30,
  notes: 200,
  minDuration: 1,
  maxDuration: 600,
  minScore: -999,
  maxScore: 9999,
};

export function parseInteger(text) {
  const value = /^[+-]?\d+$/.test(text.trim()) ? Number(text) : NaN;
  return Number.isSafeInteger(value) ? value + 0 : null;
}

// Comprueba que la fecha exista; por ejemplo, rechaza 2026-02-30.
export function isRealDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) {
    return false;
  }
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

// Fecha local en formato yyyy-MM-dd.
export function toDateText(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function inRange(value, min, max) {
  return value !== null && value >= min && value <= max;
}

function validateText(text, max, emptyMessage) {
  if (!text) {
    return emptyMessage;
  }
  return text.length > max ? `Usa como máximo ${max} caracteres.` : "";
}

function validateDate(text, today) {
  if (!text) {
    return "Elige una fecha.";
  }
  if (!isRealDate(text)) {
    return "Escribe una fecha válida.";
  }
  return text > today ? "La fecha no puede ser futura." : "";
}

function validatePlayers(players, usesScore) {
  const seen = new Set();
  return players.map((player) => {
    const name = cleanText(player.nombre);
    const nameError = validateText(name, LIMITS.player, "Escribe un nombre.");
    if (nameError) {
      return nameError;
    }
    const key = normalize(name);
    if (seen.has(key)) {
      return "Este nombre está repetido.";
    }
    seen.add(key);
    if (usesScore && !inRange(parseInteger(player.puntaje), LIMITS.minScore, LIMITS.maxScore)) {
      return `Escribe un puntaje entero entre ${LIMITS.minScore} y ${LIMITS.maxScore}.`;
    }
    return "";
  });
}

function validatePlayerList(players, usesScore) {
  if (players.length < LIMITS.minPlayers || players.length > LIMITS.maxPlayers) {
    return `Debe haber entre ${LIMITS.minPlayers} y ${LIMITS.maxPlayers} jugadores.`;
  }
  return !usesScore && !players.some((player) => player.gano) ? "Marca al menos un ganador." : "";
}

// Recibe los textos del formulario y la fecha de hoy. Devuelve los errores por campo
// y, si no hay ninguno, la partida lista para guardar.
export function validateGame(draft, today) {
  const game = cleanText(draft.juego);
  const notes = draft.notas.trim();
  const durationText = draft.duracion.trim();
  const duration = durationText ? parseInteger(durationText) : null;

  const errors = {
    juego: validateText(game, LIMITS.game, "Escribe el nombre del juego."),
    fecha: validateDate(draft.fecha, today),
    duracion: durationText && !inRange(duration, LIMITS.minDuration, LIMITS.maxDuration)
      ? `Escribe un número entero entre ${LIMITS.minDuration} y ${LIMITS.maxDuration}.`
      : "",
    jugadores: validatePlayerList(draft.jugadores, draft.usaPuntaje),
    notas: notes.length > LIMITS.notes ? `Usa como máximo ${LIMITS.notes} caracteres.` : "",
    filas: validatePlayers(draft.jugadores, draft.usaPuntaje),
  };
  const hasErrors = Object.values(errors).flat().some(Boolean);
  if (hasErrors) {
    return { errors, game: null };
  }

  const players = draft.jugadores.map((player) => ({
    nombre: cleanText(player.nombre),
    puntaje: draft.usaPuntaje ? parseInteger(player.puntaje) : null,
  }));
  const winners = draft.usaPuntaje
    ? getWinners(players)
    : players.filter((_, index) => draft.jugadores[index].gano).map((player) => player.nombre);

  return {
    errors,
    game: {
      juego: game,
      fecha: draft.fecha,
      duracionMin: duration,
      usaPuntaje: draft.usaPuntaje,
      jugadores: players,
      ganadores: winners,
      notas: notes,
    },
  };
}

function isText(value, max, min = 1) {
  return typeof value === "string" && value.length >= min && value.length <= max;
}

function isIntegerIn(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

// Comprueba la forma de una partida leída del almacenamiento.
export function isStoredGame(game) {
  if (typeof game !== "object" || game === null || !Array.isArray(game.jugadores) || !Array.isArray(game.ganadores)) {
    return false;
  }
  const validPlayers = game.jugadores.every((player) =>
    typeof player === "object" && player !== null &&
    isText(player.nombre, LIMITS.player) && cleanText(player.nombre) !== "" &&
    (game.usaPuntaje ? isIntegerIn(player.puntaje, LIMITS.minScore, LIMITS.maxScore) : player.puntaje === null));
  if (!validPlayers) {
    return false;
  }
  const names = game.jugadores.map((player) => player.nombre);
  return isText(game.id, 100) &&
    isText(game.juego, LIMITS.game) && cleanText(game.juego) !== "" &&
    typeof game.fecha === "string" && isRealDate(game.fecha) &&
    (game.duracionMin === null || isIntegerIn(game.duracionMin, LIMITS.minDuration, LIMITS.maxDuration)) &&
    typeof game.usaPuntaje === "boolean" &&
    names.length >= LIMITS.minPlayers && names.length <= LIMITS.maxPlayers &&
    new Set(names.map(normalize)).size === names.length &&
    game.ganadores.length > 0 && game.ganadores.every((winner) => names.includes(winner)) &&
    isText(game.notas, LIMITS.notes, 0) &&
    isText(game.creadoEn, 40) && !Number.isNaN(Date.parse(game.creadoEn));
}
