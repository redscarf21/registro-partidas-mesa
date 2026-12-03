import { createStore, STORAGE_KEY } from "../js/storage.js";
import { cleanText, filterGames, getOptions, getStats, getWinners, normalize, sortGames } from "../js/calculos.js";
import { isRealDate, isStoredGame, parseInteger, toDateText, validateGame } from "../js/validacion.js";

const results = [];

function test(name, run) {
  try {
    run();
    results.push({ name, error: null });
  } catch (error) {
    results.push({ name, error: error.message });
  }
}

function assert(condition, message = "La condición no se cumple") {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual(actual, expected) {
  const [left, right] = [JSON.stringify(actual), JSON.stringify(expected)];
  assert(left === right, `Se esperaba ${right} y se obtuvo ${left}`);
}

const TODAY = "2026-12-03";
let counter = 0;

function game(juego, fecha, scores, extra = {}) {
  counter += 1;
  const jugadores = Object.entries(scores).map(([nombre, puntaje]) => ({ nombre, puntaje }));
  const usaPuntaje = jugadores.every((player) => player.puntaje !== null);
  return {
    id: `p${counter}`, juego, fecha, duracionMin: null, usaPuntaje, jugadores,
    ganadores: usaPuntaje ? getWinners(jugadores) : [jugadores[0].nombre],
    notas: "", creadoEn: `2026-01-01T00:00:00.${String(counter).padStart(3, "0")}Z`, ...extra,
  };
}

function draft(extra = {}) {
  return {
    juego: "Torres", fecha: "2026-12-01", duracion: "", usaPuntaje: true, notas: "",
    jugadores: [{ nombre: "Lía", puntaje: "10", gano: false }, { nombre: "Bruno", puntaje: "7", gano: false }],
    ...extra,
  };
}

const errorsOf = (extra) => validateGame(draft(extra), TODAY).errors;
const players = (...rows) => ({ jugadores: rows.map(([nombre, puntaje = "1", gano = false]) => ({ nombre, puntaje, gano })) });

// Almacenamiento
test("La clave de almacenamiento incluye el proyecto y la versión", () => {
  assertEqual(STORAGE_KEY, "registro-partidas-mesa.partidas.v1");
});

// Nombres
test("Quita los espacios sobrantes", () => {
  assertEqual(cleanText("  Ana   María "), "Ana María");
});
test("Iguala mayúsculas, tildes y espacios", () => {
  assertEqual(["Ana", "ana ", "Aná", "ANÁ"].map(normalize), ["ana", "ana", "ana", "ana"]);
  assertEqual(normalize("Pingüino"), "pinguino");
});
test("Conserva la ñ, escrita de las dos formas", () => {
  assert(normalize("Peña") !== normalize("Pena"));
  assertEqual(normalize("Peña"), normalize("PEN\u0303A"));
});

// Ganadores
test("Gana el puntaje más alto", () => {
  assertEqual(getWinners([{ nombre: "A", puntaje: 3 }, { nombre: "B", puntaje: 9 }]), ["B"]);
});
test("Un empate da varios ganadores", () => {
  assertEqual(getWinners([{ nombre: "A", puntaje: 9 }, { nombre: "B", puntaje: 2 }, { nombre: "C", puntaje: 9 }]), ["A", "C"]);
});
test("Si todos empatan, todos ganan", () => {
  assertEqual(getWinners([{ nombre: "A", puntaje: 0 }, { nombre: "B", puntaje: 0 }]), ["A", "B"]);
});
test("Funciona con puntajes negativos", () => {
  assertEqual(getWinners([{ nombre: "A", puntaje: -5 }, { nombre: "B", puntaje: -2 }]), ["B"]);
});

// Filtros
const sample = [
  game("Catan", "2026-10-05", { Ana: 10, Bruno: 8 }),
  game("catan ", "2026-11-10", { "ana ": 5, Lía: 9 }),
  game("Faro", "2026-11-20", { Bruno: null, Aná: null }),
];
test("Sin filtros devuelve todo", () => {
  assertEqual(filterGames(sample).length, 3);
  assertEqual(filterGames(sample, { game: "", player: "", month: "" }).length, 3);
});
test("Filtra por juego, jugador y mes", () => {
  assertEqual(filterGames(sample, { game: "catan" }).length, 2);
  assertEqual(filterGames(sample, { player: "bruno" }).length, 2);
  assertEqual(filterGames(sample, { month: "2026-11" }).length, 2);
});
test("Los filtros se combinan", () => {
  assertEqual(filterGames(sample, { game: "catan", player: "ana", month: "2026-11" }), [sample[1]]);
  assertEqual(filterGames(sample, { game: "faro", month: "2026-10" }), []);
});
test("El mes no se confunde con otro año", () => {
  assertEqual(filterGames([game("X", "2025-11-01", { A: 1, B: 2 })], { month: "2026-11" }), []);
});
test("Las opciones no se repiten y usan el primer nombre", () => {
  const options = getOptions(sample);
  assertEqual(options.games.map((item) => item.name), ["Catan", "Faro"]);
  assertEqual(options.players.map((item) => item.name), ["Ana", "Bruno", "Lía"]);
  assertEqual(options.months, ["2026-11", "2026-10"]);
});
test("Ordena de la más reciente a la más antigua sin cambiar la lista", () => {
  const before = sample.map((item) => item.id);
  assertEqual(sortGames(sample).map((item) => item.fecha), ["2026-11-20", "2026-11-10", "2026-10-05"]);
  assertEqual(sample.map((item) => item.id), before);
});
test("Con la misma fecha, primero la creada al final", () => {
  const [first, second] = [game("A", "2026-01-01", { X: 1, Y: 2 }), game("B", "2026-01-01", { X: 1, Y: 2 })];
  assertEqual(sortGames([first, second]).map((item) => item.juego), ["B", "A"]);
});

// Estadísticas
test("Sin partidas no divide entre cero", () => {
  assertEqual(getStats([]), { total: 0, byGame: [], byPlayer: [] });
});
test("Con una partida", () => {
  const stats = getStats([game("Solo", "2026-01-01", { A: 1, B: 2 })]);
  assertEqual(stats.byGame[0], { key: "solo", name: "Solo", count: 1, average: 1.5, barPercent: 100 });
  assertEqual(stats.byPlayer.map((one) => [one.name, one.played, one.wins, one.winPercent]), [["B", 1, 1, 100], ["A", 1, 0, 0]]);
});
test("Agrupa los nombres escritos de distinta forma", () => {
  const stats = getStats(sample);
  assertEqual(stats.byGame.map((item) => [item.name, item.count, item.average, item.barPercent]), [["Catan", 2, 8, 100], ["Faro", 1, null, 50]]);
  assertEqual(stats.byPlayer.find((one) => one.key === "ana"), { key: "ana", name: "Ana", played: 3, wins: 1, winPercent: 33.3 });
});
test("El promedio usa solo partidas con puntaje", () => {
  const stats = getStats([game("X", "2026-01-01", { A: 10, B: 20 }), game("X", "2026-01-02", { A: null, B: null })]);
  assertEqual([stats.byGame[0].count, stats.byGame[0].average], [2, 15]);
});
test("Un promedio negativo muy pequeño queda como 0", () => {
  const scores = Object.fromEntries([["A", -1], ...Array.from({ length: 7 }, (_, index) => [`J${index}`, 0])]);
  const many = Array.from({ length: 4 }, () => game("X", "2026-01-01", { A: 0, B: 0, C: 0, D: 0 }));
  const { average } = getStats([game("X", "2026-01-01", scores), ...many]).byGame[0];
  assert(Object.is(average, 0), `Se obtuvo ${average}`);
});
test("Un empate suma una victoria a cada ganador", () => {
  const stats = getStats([game("X", "2026-01-01", { A: 5, B: 5, C: 1 })]);
  assertEqual(stats.byPlayer.map((one) => one.wins), [1, 1, 0]);
});
test("El nombre es el de la primera vez, aunque el filtro la oculte", () => {
  assertEqual(getStats([sample[1]], sample).byGame[0].name, "Catan");
});
test("Con 500 partidas los totales cuadran con las visibles", () => {
  const many = Array.from({ length: 500 }, (_, index) =>
    game(`Juego ${index % 7}`, `2026-${String((index % 12) + 1).padStart(2, "0")}-01`, { A: index % 5, B: index % 3, [`J${index % 4}`]: 1 }));
  for (const visible of [many, filterGames(many, { month: "2026-03" }), filterGames(many, { player: "j2" })]) {
    const stats = getStats(visible, many);
    assert(visible.length > 0);
    assertEqual(stats.total, visible.length);
    assertEqual(stats.byGame.reduce((sum, item) => sum + item.count, 0), visible.length);
    assertEqual(stats.byPlayer.reduce((sum, one) => sum + one.played, 0), visible.reduce((sum, item) => sum + item.jugadores.length, 0));
    assertEqual(stats.byPlayer.reduce((sum, one) => sum + one.wins, 0), visible.reduce((sum, item) => sum + item.ganadores.length, 0));
  }
});

// Validación
test("Una partida válida queda lista para guardar", () => {
  const { errors, game: saved } = validateGame(draft({ juego: "  Torres  de  Arcilla ", duracion: "75", notas: " Bien " }), TODAY);
  assert(Object.values(errors).flat().every((error) => error === ""));
  assertEqual(saved, {
    juego: "Torres de Arcilla", fecha: "2026-12-01", duracionMin: 75, usaPuntaje: true,
    jugadores: [{ nombre: "Lía", puntaje: 10 }, { nombre: "Bruno", puntaje: 7 }], ganadores: ["Lía"], notas: "Bien",
  });
});
test("Con errores no devuelve una partida", () => {
  assertEqual(validateGame(draft({ juego: "" }), TODAY).game, null);
});
test("El juego es obligatorio y tiene hasta 60 caracteres", () => {
  assert(errorsOf({ juego: "   " }).juego);
  assert(errorsOf({ juego: "a".repeat(61) }).juego);
  assertEqual(errorsOf({ juego: "a".repeat(60) }).juego, "");
});
test("La fecha es obligatoria, real y no futura", () => {
  for (const fecha of ["", "2026-02-30", "01/12/2026", "2026-12-04"]) {
    assert(errorsOf({ fecha }).fecha, `Se aceptó ${fecha}`);
  }
  assertEqual(errorsOf({ fecha: TODAY }).fecha, "");
});
test("Reconoce años bisiestos", () => {
  assertEqual([isRealDate("2024-02-29"), isRealDate("2026-02-29"), isRealDate("2026-13-01")], [true, false, false]);
});
test("La fecha de hoy usa la hora local", () => {
  assertEqual(toDateText(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});
test("La duración es opcional y va de 1 a 600", () => {
  for (const duracion of ["0", "601", "1.5", "abc", "-3"]) {
    assert(errorsOf({ duracion }).duracion, `Se aceptó ${duracion}`);
  }
  for (const duracion of ["", " ", "1", "600"]) {
    assertEqual(errorsOf({ duracion }).duracion, "");
  }
});
test("Las notas tienen hasta 200 caracteres", () => {
  assert(errorsOf({ notas: "a".repeat(201) }).notas);
  assertEqual(errorsOf({ notas: "a".repeat(200) }).notas, "");
});
test("Debe haber entre 2 y 8 jugadores", () => {
  const list = (count) => players(...Array.from({ length: count }, (_, index) => [`J${index}`]));
  assertEqual([1, 2, 8, 9].map((count) => Boolean(errorsOf(list(count)).jugadores)), [true, false, false, true]);
});
test("Los nombres son obligatorios, de hasta 30 caracteres y no se repiten", () => {
  assert(errorsOf(players(["Ana"], [" "])).filas[1]);
  assert(errorsOf(players(["Ana"], ["a".repeat(31)])).filas[1]);
  assertEqual(errorsOf(players(["Ana"], ["ana "], ["Áná"])).filas.map(Boolean), [false, true, true]);
  assertEqual(errorsOf(players(["Peña"], ["Pena"])).filas, ["", ""]);
});
test("Los puntajes son enteros entre -999 y 9999", () => {
  for (const score of ["", "1.5", "abc", "-1000", "10000", "1e3", "0x1"]) {
    assert(errorsOf(players(["A", score], ["B"])).filas[0], `Se aceptó ${score}`);
  }
  for (const score of ["-999", "9999", "0", " 5 "]) {
    assertEqual(errorsOf(players(["A", score], ["B"])).filas[0], "");
  }
});
test("Convierte enteros y -0 queda como 0", () => {
  assertEqual([parseInteger("-3"), parseInteger("+4"), parseInteger("4.0")], [-3, 4, null]);
  assert(Object.is(parseInteger("-0"), 0));
});
test("Sin puntaje exige marcar un ganador y guarda puntajes nulos", () => {
  assert(errorsOf({ usaPuntaje: false, ...players(["A"], ["B"]) }).jugadores);
  const { game: saved } = validateGame(draft({ usaPuntaje: false, ...players(["A", "5"], ["B", "", true]) }), TODAY);
  assertEqual([saved.ganadores, saved.jugadores.map((player) => player.puntaje)], [["B"], [null, null]]);
});
test("Con puntaje ignora las marcas de ganador", () => {
  const { game: saved } = validateGame(draft(players(["A", "1", true], ["B", "5"])), TODAY);
  assertEqual(saved.ganadores, ["B"]);
});
test("Conserva los símbolos como texto", () => {
  const { game: saved } = validateGame(draft({ juego: "<b>Dados & \"Cía\"</b>" }), TODAY);
  assertEqual(saved.juego, "<b>Dados & \"Cía\"</b>");
});

// Guardado
function fakeStorage(initial = null) {
  let value = initial;
  return {
    getItem: () => value,
    setItem: (key, text) => { value = text; },
    removeItem: () => { value = null; },
    peek: () => value,
  };
}
test("Sin datos empieza con la lista vacía", () => {
  assertEqual(createStore(fakeStorage()).load(), { status: "ok", games: [] });
});
test("Guarda y vuelve a leer lo mismo", () => {
  const store = createStore(fakeStorage());
  assertEqual(store.save(sample), { ok: true });
  assertEqual(store.load(), { status: "ok", games: sample });
});
test("Los datos dañados se detectan y no se sobrescriben", () => {
  const duplicated = JSON.stringify([sample[0], sample[0]]);
  for (const bad of ["{", "null", "{}", "[1]", "", JSON.stringify([{ ...sample[0], ganadores: [] }]), duplicated]) {
    const storage = fakeStorage(bad);
    const store = createStore(storage);
    assertEqual(store.load(), { status: "dañado", games: [] });
    assertEqual(store.save(sample), { ok: false, reason: "dañado" });
    assertEqual(storage.peek(), bad);
  }
});
test("Solo borra los datos dañados cuando se pide", () => {
  const storage = fakeStorage("{");
  const store = createStore(storage);
  store.discardDamaged();
  assertEqual(storage.peek(), null);
  assertEqual(store.save(sample), { ok: true });
  store.discardDamaged();
  assertEqual(store.load().games.length, sample.length);
});
test("Sin almacenamiento avisa y no falla", () => {
  for (const storage of [null, { getItem() { throw new Error("bloqueado"); } }]) {
    const store = createStore(storage);
    assertEqual(store.load(), { status: "no disponible", games: [] });
    assertEqual(store.save(sample), { ok: false, reason: "no disponible" });
  }
});
test("Con el almacenamiento lleno conserva lo anterior", () => {
  const storage = fakeStorage(JSON.stringify([sample[0]]));
  storage.setItem = () => { throw new Error("lleno"); };
  const store = createStore(storage);
  assertEqual(store.save(sample), { ok: false, reason: "lleno" });
  assertEqual(store.load().games, [sample[0]]);
});
test("Rechaza partidas guardadas con datos inválidos", () => {
  const base = sample[0];
  const bad = [
    { id: "" }, { juego: " " }, { fecha: "2026-02-30" }, { duracionMin: 0 }, { usaPuntaje: "si" }, { notas: null },
    { creadoEn: "ayer" }, { ganadores: ["Nadie"] }, { jugadores: [base.jugadores[0]] },
    { jugadores: [{ nombre: "Ana", puntaje: 1.5 }, { nombre: "Bruno", puntaje: 1 }] },
    { jugadores: [{ nombre: "Ana", puntaje: 1 }, { nombre: "aná", puntaje: 1 }], ganadores: ["Ana"] },
    { usaPuntaje: false }, { jugadores: [null, null] },
  ];
  assert(isStoredGame(base));
  for (const change of bad) {
    assert(!isStoredGame({ ...base, ...change }), `Se aceptó ${JSON.stringify(change)}`);
  }
});

const failed = results.filter((result) => result.error);
document.querySelector("#resumen").textContent = `${results.length - failed.length} pasan, ${failed.length} fallan.`;
for (const { name, error } of results) {
  const item = document.createElement("li");
  item.textContent = error ? `Falla: ${name}. ${error}` : `Pasa: ${name}`;
  document.querySelector("#resultados").append(item);
}
