/* ============================================================
   Moteur de championnat (base v2)
   - calendrier aller/retour (round-robin)
   - classement (3 pts victoire, 1 nul, goal average particulier simplifié)
   - simulation d'un match à partir de la force des clubs
   ============================================================ */

export const POINTS_WIN = 3;
export const POINTS_DRAW = 1;

/* Calendrier complet : chaque club rencontre les autres deux fois. */
export function buildFixtures(clubs) {
  const ids = clubs.map(c => c.id);
  if (ids.length % 2 !== 0) ids.push(null);
  const rounds = [];
  const n = ids.length;
  const list = ids.slice();

  for (let round = 0; round < n - 1; round += 1) {
    const games = [];
    for (let i = 0; i < n / 2; i += 1) {
      const home = list[i];
      const away = list[n - 1 - i];
      if (home && away) {
        games.push(round % 2 === 0 ? { home, away } : { home: away, away: home });
      }
    }
    rounds.push(games);
    list.splice(1, 0, list.pop());
  }

  const second = rounds.map(games => games.map(g => ({ home: g.away, away: g.home })));
  return rounds.concat(second);
}

export function emptyTable(clubs) {
  return clubs.map(c => ({
    clubId: c.id,
    name: c.name,
    played: 0, win: 0, draw: 0, loss: 0,
    goalsFor: 0, goalsAgainst: 0, points: 0
  }));
}

/* Résultat pseudo-aléatoire pondéré par la force des équipes. */
export function simulateScore(homeStrength, awayStrength, rand = Math.random) {
  const homeEdge = 6;
  const diff = (homeStrength + homeEdge) - awayStrength;
  const base = 1.35 + diff / 26;
  const expectedHome = Math.max(0.15, base);
  const expectedAway = Math.max(0.15, 1.35 - diff / 26);
  const poisson = lambda => {
    let L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do { k += 1; p *= rand(); } while (p > L);
    return k - 1;
  };
  return { home: poisson(expectedHome), away: poisson(expectedAway) };
}

export function applyResult(table, homeId, awayId, homeGoals, awayGoals) {
  const home = table.find(r => r.clubId === homeId);
  const away = table.find(r => r.clubId === awayId);
  if (!home || !away) return;
  home.played += 1; away.played += 1;
  home.goalsFor += homeGoals; home.goalsAgainst += awayGoals;
  away.goalsFor += awayGoals; away.goalsAgainst += homeGoals;
  if (homeGoals > awayGoals) { home.win += 1; away.loss += 1; home.points += POINTS_WIN; }
  else if (homeGoals < awayGoals) { away.win += 1; home.loss += 1; away.points += POINTS_WIN; }
  else { home.draw += 1; away.draw += 1; home.points += POINTS_DRAW; away.points += POINTS_DRAW; }
}

export function sortTable(table) {
  return table.slice().sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const dgA = a.goalsFor - a.goalsAgainst;
    const dgB = b.goalsFor - b.goalsAgainst;
    if (dgB !== dgA) return dgB - dgA;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.name.localeCompare(b.name);
  });
}

/* Simule une saison entière et renvoie le classement final. */
export function simulateSeason(clubs, rand = Math.random) {
  const fixtures = buildFixtures(clubs);
  const table = emptyTable(clubs);
  const byId = Object.fromEntries(clubs.map(c => [c.id, c]));
  const results = [];

  fixtures.forEach((round, index) => {
    round.forEach(game => {
      const home = byId[game.home];
      const away = byId[game.away];
      const score = simulateScore(home.strength, away.strength, rand);
      applyResult(table, game.home, game.away, score.home, score.away);
      results.push({ round: index + 1, home: game.home, away: game.away, ...score });
    });
  });

  return { table: sortTable(table), results, fixtures };
}
