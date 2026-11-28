import { LEAGUES, TOTAL_CLUBS } from '../js/data-leagues.js';
import { buildFixtures, simulateSeason } from '../js/league-engine.js';

console.log('Championnats :', LEAGUES.length);
console.log('Clubs au total :', TOTAL_CLUBS);

for (const league of LEAGUES) {
  console.log(`\n${league.flag} ${league.name} — ${league.clubs.length} clubs`);
  console.log('  forces :', league.clubs.map(c => c.strength).join(' / '));

  const fixtures = buildFixtures(league.clubs);
  console.log('  journées :', fixtures.length, '(attendu 22)');
  console.log('  matchs par journée :', fixtures[0].length, '(attendu 6)');

  const { table } = simulateSeason(league.clubs);
  const totalMatches = table.reduce((s, r) => s + r.played, 0) / 2;
  console.log('  matchs joués :', totalMatches, '(attendu 132)');

  const champion = table[0];
  const relegated = table.slice(-2);
  console.log('  champion :', champion.name, champion.points, 'pts');
  console.log('  relégués :', relegated.map(r => r.name).join(', '));
}
