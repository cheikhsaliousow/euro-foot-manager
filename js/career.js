/* ============================================================
   Carrière : calendrier, journées, classement, finances.
   ============================================================ */

import { buildFixtures, emptyTable, applyResult, simulateScore, sortTable } from './league-engine.js';

export const TICKET_PRICE = 22;
export const HOME_FILL = 0.78;

export function createCareer(league, club, manager) {
  return {
    version: 2,
    createdAt: Date.now(),
    leagueId: league.id,
    leagueName: league.name,
    country: league.country,
    clubId: club.id,
    clubName: club.name,
    manager,
    season: 1,
    round: 1,
    money: Math.round(club.budgetM * 1_000_000),
    fixtures: buildFixtures(league.clubs).map(round => round.map(game => ({ home: game.home, away: game.away }))),
    results: []
  };
}

export function totalRounds(career) {
  return Array.isArray(career.fixtures) ? career.fixtures.length : 0;
}

export function isSeasonOver(career) {
  return career.round > totalRounds(career);
}

export function fixtureOfRound(career, index) {
  if (!Array.isArray(career.fixtures)) return [];
  return career.fixtures[index] || [];
}

export function userFixture(career) {
  if (isSeasonOver(career)) return null;
  return fixtureOfRound(career, career.round - 1).find(g => g.home === career.clubId || g.away === career.clubId) || null;
}

export function computeTable(career, league) {
  const table = emptyTable(league.clubs);
  (career.results || []).forEach(result => {
    applyResult(table, result.home, result.away, result.homeGoals, result.awayGoals);
  });
  return sortTable(table);
}

export function playRound(career, league) {
  if (isSeasonOver(career)) return { played: false, reason: 'Saison terminée' };
  const index = career.round - 1;
  const games = fixtureOfRound(career, index);
  const byId = Object.fromEntries(league.clubs.map(c => [c.id, c]));
  const roundResults = [];
  let userMatch = null;

  games.forEach(game => {
    const home = byId[game.home];
    const away = byId[game.away];
    if (!home || !away) return;
    const score = simulateScore(home.strength, away.strength);
    const result = { round: career.round, home: game.home, away: game.away, homeGoals: score.home, awayGoals: score.away };
    roundResults.push(result);
    if (game.home === career.clubId || game.away === career.clubId) userMatch = result;
  });

  career.results = [...(career.results || []), ...roundResults];

  if (userMatch) {
    if (userMatch.home === career.clubId) {
      const club = byId[career.clubId];
      const gate = Math.round((club.capacity || 15000) * HOME_FILL * TICKET_PRICE);
      career.money += gate;
    } else {
      career.money += 120000;
    }
  }

  career.round += 1;
  return { played: true, userMatch, results: roundResults };
}

export function seasonAwards(career, league) {
  const table = computeTable(career, league);
  return {
    table,
    champion: table[0] || null,
    relegated: table.slice(-2),
    promoted: null
  };
}

export function moneyLabel(value) {
  const amount = Number(value) || 0;
  if (Math.abs(amount) >= 1_000_000) return (amount / 1_000_000).toFixed(1).replace('.', ',') + ' M€';
  if (Math.abs(amount) >= 1000) return Math.round(amount / 1000) + ' k€';
  return Math.round(amount) + ' €';
}
