// Ganadores, filtros y estadísticas. No usa el DOM ni localStorage.

// Quita los espacios sobrantes.
export function cleanText(text) {
  return text.trim().replace(/\s+/g, " ");
}

// Clave para comparar nombres: sin espacios sobrantes, mayúsculas ni tildes. Conserva la ñ.
export function normalize(text) {
  return cleanText(text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/n\u0303/g, "ñ")
    .replace(/[\u0300-\u036f]/g, "");
}

// Todos los que tienen el puntaje más alto. Si hay empate, son varios.
export function getWinners(players) {
  const best = Math.max(...players.map((player) => player.puntaje));
  return players.filter((player) => player.puntaje === best).map((player) => player.nombre);
}

// Un filtro vacío no limita. El juego y el jugador son claves normalizadas; el mes es yyyy-MM.
export function filterGames(games, { game = "", player = "", month = "" } = {}) {
  return games.filter((item) =>
    (!game || normalize(item.juego) === game) &&
    (!player || item.jugadores.some((one) => normalize(one.nombre) === player)) &&
    (!month || item.fecha.startsWith(`${month}-`)));
}

// De la más reciente a la más antigua, sin cambiar la lista original.
export function sortGames(games) {
  return [...games].sort((a, b) =>
    b.fecha.localeCompare(a.fecha) || b.creadoEn.localeCompare(a.creadoEn));
}

// Nombre de cada clave, tal como se escribió la primera vez.
function firstNames(games, getNames) {
  const names = new Map();
  const byCreation = [...games].sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
  for (const game of byCreation) {
    for (const name of getNames(game)) {
      const key = normalize(name);
      if (!names.has(key)) {
        names.set(key, name);
      }
    }
  }
  return names;
}

const gameNames = (games) => firstNames(games, (game) => [game.juego]);
const playerNames = (games) => firstNames(games, (game) => game.jugadores.map((player) => player.nombre));

// Valores para los filtros.
export function getOptions(games) {
  const toList = (names) => [...names]
    .map(([key, name]) => ({ key, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
  return {
    games: toList(gameNames(games)),
    players: toList(playerNames(games)),
    months: [...new Set(games.map((game) => game.fecha.slice(0, 7)))].sort().reverse(),
  };
}

// Redondea a un decimal. Sumar 0 evita mostrar "-0".
function roundOne(value) {
  return Math.round(value * 10) / 10 + 0;
}

// Estadísticas de las partidas visibles. Los nombres se toman de todas las partidas.
export function getStats(games, allGames = games) {
  const gameLabels = gameNames(allGames);
  const playerLabels = playerNames(allGames);
  const byGame = new Map();
  const byPlayer = new Map();

  for (const game of games) {
    const gameKey = normalize(game.juego);
    const entry = byGame.get(gameKey) ?? { key: gameKey, name: gameLabels.get(gameKey), count: 0, sum: 0, scores: 0 };
    entry.count += 1;
    byGame.set(gameKey, entry);

    const winners = new Set(game.ganadores.map(normalize));
    for (const player of game.jugadores) {
      if (game.usaPuntaje) {
        entry.sum += player.puntaje;
        entry.scores += 1;
      }
      const key = normalize(player.nombre);
      const one = byPlayer.get(key) ?? { key, name: playerLabels.get(key), played: 0, wins: 0 };
      one.played += 1;
      one.wins += winners.has(key) ? 1 : 0;
      byPlayer.set(key, one);
    }
  }

  const gameList = [...byGame.values()]
    .map(({ key, name, count, sum, scores }) => ({ key, name, count, average: scores ? roundOne(sum / scores) : null }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
  const most = gameList.length ? gameList[0].count : 0;

  return {
    total: games.length,
    byGame: gameList.map((entry) => ({ ...entry, barPercent: roundOne((entry.count / most) * 100) })),
    byPlayer: [...byPlayer.values()]
      .map((one) => ({ ...one, winPercent: roundOne((one.wins / one.played) * 100) }))
      .sort((a, b) => b.wins - a.wins || b.played - a.played || a.name.localeCompare(b.name, "es")),
  };
}
