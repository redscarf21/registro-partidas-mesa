// Lee y guarda las partidas en localStorage.
import { isStoredGame } from "./validacion.js";

// La clave lleva el nombre del proyecto porque las páginas de un mismo dominio comparten el almacenamiento.
export const STORAGE_KEY = "registro-partidas-mesa.partidas.v1";

// En modo privado o con los datos bloqueados, leer localStorage puede fallar.
export function getBrowserStorage() {
  try {
    const storage = window.localStorage;
    const probe = `${STORAGE_KEY}.prueba`;
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch (error) {
    // Si está lleno, todavía se puede leer.
    return error?.name === "QuotaExceededError" ? window.localStorage : null;
  }
}

function parse(text) {
  try {
    const games = JSON.parse(text);
    const valid = Array.isArray(games) && games.every(isStoredGame) && new Set(games.map((game) => game.id)).size === games.length;
    return valid ? games : null;
  } catch {
    return null;
  }
}

// Recibe el almacenamiento para poder probarlo con uno falso.
export function createStore(storage) {
  // Estados: "ok", "dañado" o "no disponible".
  function load() {
    let text;
    try {
      text = storage.getItem(STORAGE_KEY);
    } catch {
      return { status: "no disponible", games: [] };
    }
    if (text === null) {
      return { status: "ok", games: [] };
    }
    const games = parse(text);
    return games ? { status: "ok", games } : { status: "dañado", games: [] };
  }

  // No sobrescribe datos dañados: antes hay que llamar a discardDamaged.
  function save(games) {
    const { status } = load();
    if (status !== "ok") {
      return { ok: false, reason: status };
    }
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(games));
      return { ok: true };
    } catch {
      return { ok: false, reason: "lleno" };
    }
  }

  function discardDamaged() {
    if (load().status === "dañado") {
      storage.removeItem(STORAGE_KEY);
    }
  }

  return { load, save, discardDamaged };
}
