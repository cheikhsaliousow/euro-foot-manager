/* ============================================================
   Euro Foot Manager — championnats européens (v2)
   Nombre de clubs = format officiel de chaque championnat.
   Les clubs « core » sont nommés ; les autres sont générés à
   partir de villes réelles pour compléter l'effectif du championnat.
   ============================================================ */

import { REAL_CLUBS } from './data-clubs-real.js';
import { FAKE_CLUBS } from './data-clubs-fake.js';
import { stadiumFor } from './data-stadiums.js';

const CODES = { fr: 'FR', en: 'GB', es: 'ES', it: 'IT', de: 'DE', tr: 'TR', pt: 'PT', nl: 'NL', be: 'BE', sct: 'GB', ch: 'CH', gr: 'GR', pl: 'PL' };

function club(id, country, name, city, stadium, capacity, budget, strength) {
  return { id, country, name, city, stadium, capacity, budgetM: budget, strength };
}

const SUFFIX = ['FC', 'United', 'Sporting', 'Athletic', 'City', 'Rovers', 'SC', 'Town'];

const RAW = [
  {
    id: 'fr', country: 'France', name: 'Ligue 1', size: 18,
    d2: { name: 'Ligue 2', size: 18 },
    core: [
      ['Olympique de Valmy', 'Lyon', 'Stade de Valmy', 48000, 15, 78],
      ['AS Fontvieille', 'Monaco', 'Stade Fontvieille', 18500, 22, 82],
      ['Provence Sporting', 'Marseille', 'Stade Provence', 60000, 18, 80],
      ['Nord Métropole', 'Lille', 'Stade Nord', 50000, 12, 76],
      ['Côte d’Azur FC', 'Nice', 'Allianz Azur', 36000, 11, 74],
      ['FC Estuaire', 'Nantes', 'Stade Estuaire', 37000, 9, 70],
      ['Bordeaux Atlantique', 'Bordeaux', 'Matmut Atlantique', 42000, 10, 72],
      ['Racing Sevran', 'Sevran', 'Parc Sevran', 32000, 9, 71]
    ],
    cities: ['Rennes', 'Reims', 'Toulouse', 'Montpellier', 'Strasbourg', 'Lens', 'Brest', 'Auxerre', 'Le Havre', 'Angers', 'Metz', 'Lorient']
  },
  {
    id: 'en', country: 'Angleterre', name: 'Premier League', size: 20,
    d2: { name: 'Championship', size: 24 },
    core: [
      ['London City', 'Londres', 'City Ground', 60000, 40, 88],
      ['Mersey Rovers', 'Liverpool', 'Mersey Park', 54000, 34, 85],
      ['Manchester Union', 'Manchester', 'Union Stadium', 62000, 42, 89],
      ['Thames Athletic', 'Londres', 'Thames Arena', 48000, 26, 81],
      ['Tyneside United', 'Newcastle', 'Tyneside Park', 52000, 24, 80],
      ['Midlands Rovers', 'Birmingham', 'Midlands Ground', 42000, 18, 76]
    ],
    cities: ['Leeds', 'Brighton', 'Bristol', 'Sheffield', 'Nottingham', 'Norwich', 'Southampton', 'Leicester', 'Wolverhampton', 'Everton', 'Fulham', 'Brentford', 'Crystal Palace', 'Bournemouth']
  },
  {
    id: 'es', country: 'Espagne', name: 'LaLiga', size: 20,
    d2: { name: 'Segunda División', size: 22 },
    core: [
      ['Real Alcázar', 'Séville', 'Estadio Alcázar', 57000, 30, 86],
      ['Catalunya FC', 'Barcelone', 'Camp Catalunya', 81000, 38, 88],
      ['Madrid Unión', 'Madrid', 'Estadio Unión', 76000, 40, 89],
      ['Valencia CF', 'Valence', 'Mestalla Nueva', 49000, 18, 78],
      ['Bilbao Athletic', 'Bilbao', 'San Mamés Nueva', 53000, 16, 77]
    ],
    cities: ['Málaga', 'Vigo', 'Saragosse', 'Valladolid', 'Las Palmas', 'Murcie', 'Oviedo', 'Grenade', 'Elche', 'Getafe', 'Osasuna', 'Rayo', 'Alavés', 'Mallorca', 'Cadix']
  },
  {
    id: 'it', country: 'Italie', name: 'Serie A', size: 20,
    d2: { name: 'Serie B', size: 20 },
    core: [
      ['Lombardia FC', 'Milan', 'San Siro Lombardia', 75000, 34, 87],
      ['Piemonte Calcio', 'Turin', 'Stadio Piemonte', 41000, 26, 82],
      ['Roma Capitale', 'Rome', 'Stadio Olimpico', 70000, 28, 84],
      ['Napoli Partenopei', 'Naples', 'San Paolo', 60000, 22, 81],
      ['Toscana FC', 'Florence', 'Artemio Franchi', 43000, 14, 74]
    ],
    cities: ['Venise', 'Gênes', 'Bologne', 'Palerme', 'Bari', 'Cagliari', 'Vérone', 'Bergame', 'Udine', 'Lecce', 'Parme', 'Côme', 'Monza', 'Salerne', 'Turin']
  },
  {
    id: 'de', country: 'Allemagne', name: 'Bundesliga', size: 18,
    d2: { name: '2. Bundesliga', size: 18 },
    core: [
      ['Bayern Süd', 'Munich', 'Süd Arena', 75000, 45, 90],
      ['Ruhr Verein', 'Dortmund', 'Ruhrstadion', 81000, 30, 85],
      ['Rheinstadt FC', 'Cologne', 'Rheinstadion', 50000, 24, 82],
      ['Sachsen United', 'Leipzig', 'Sachsen Arena', 47000, 22, 80],
      ['Schwaben FC', 'Stuttgart', 'Schwaben Arena', 60000, 20, 78]
    ],
    cities: ['Hambourg', 'Francfort', 'Berlin', 'Brême', 'Hanovre', 'Fribourg', 'Mayence', 'Augsbourg', 'Wolfsburg', 'Mönchengladbach', 'Hoffenheim', 'St-Pauli', 'Heidenheim']
  },
  {
    id: 'tr', country: 'Turquie', name: 'Süper Lig', size: 18,
    d2: { name: 'TFF 1. Lig', size: 20 },
    core: [
      ['Istanbul Boğaz', 'Istanbul', 'Boğaz Arena', 52000, 20, 79],
      ['Galata SK', 'Istanbul', 'Galata Park', 52000, 18, 78],
      ['Fener Sahil', 'Istanbul', 'Sahil Stadı', 50000, 17, 77],
      ['Ankara Başkent', 'Ankara', 'Başkent Arena', 45000, 12, 73],
      ['İzmir Ege', 'Izmir', 'Ege Stadı', 42000, 10, 71]
    ],
    cities: ['Bursa', 'Trabzon', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Kayseri', 'Samsun', 'Rizespor', 'Alanya', 'Kasımpaşa', 'Karagümrük', 'Sivasspor']
  },
  {
    id: 'pt', country: 'Portugal', name: 'Primeira Liga', size: 18,
    d2: { name: 'Segunda Liga', size: 18 },
    core: [
      ['Lisboa Águias', 'Lisbonne', 'Estádio Águias', 65000, 22, 82],
      ['Porto Douro', 'Porto', 'Estádio Douro', 50000, 20, 81],
      ['Braga Minho', 'Braga', 'Minho Arena', 30000, 12, 75],
      ['Sporting Tejo', 'Lisbonne', 'Tejo Stadium', 50000, 18, 79]
    ],
    cities: ['Guimarães', 'Coimbra', 'Faro', 'Aveiro', 'Setúbal', 'Leiria', 'Funchal', 'Ponta Delgada', 'Viseu', 'Chaves', 'Estoril', 'Rio Ave', 'Arouca', 'Moreirense']
  },
  {
    id: 'nl', country: 'Pays-Bas', name: 'Eredivisie', size: 18,
    d2: { name: 'Eerste Divisie', size: 20 },
    core: [
      ['Amstel Rovers', 'Amsterdam', 'Amstel Arena', 55000, 20, 80],
      ['Rotterdam Haven', 'Rotterdam', 'Haven Stadion', 51000, 18, 78],
      ['Eindhoven Licht', 'Eindhoven', 'Licht Arena', 35000, 15, 76]
    ],
    cities: ['Utrecht', 'Alkmaar', 'Twente', 'Heerenveen', 'Groningue', 'Nimègue', 'Arnhem', 'Breda', 'Sittard', 'Zwolle', 'Almelo', 'Leeuwarden', 'Kerkrade', 'Volendam', 'Waalwijk']
  },
  {
    id: 'be', country: 'Belgique', name: 'Pro League', size: 18,
    d2: { name: 'Challenger Pro League', size: 15 },
    core: [
      ['Royal Meuse', 'Liège', 'Stade de la Meuse', 27000, 9, 74],
      ['Bruxelles Union', 'Bruxelles', 'Union Park', 28000, 12, 76],
      ['Flandre FC', 'Bruges', 'Flandre Arena', 29000, 13, 76]
    ],
    cities: ['Anvers', 'Gand', 'Charleroi', 'Genk', 'Malines', 'Louvain', 'Courtrai', 'Saint-Trond', 'Westerlo', 'Eupen', 'Ostende', 'Beveren', 'Dender']
  },
  {
    id: 'sct', country: 'Écosse', name: 'Scottish Premiership', size: 12,
    core: [
      ['Glasgow Celtic', 'Glasgow', 'Celtic Park', 60000, 12, 77],
      ['Glasgow Rangers', 'Glasgow', 'Ibrox', 50000, 11, 76],
      ['Edinburgh Hearts', 'Édimbourg', 'Tynecastle', 20000, 5, 68]
    ],
    cities: ['Aberdeen', 'Dundee', 'Motherwell', 'Kilmarnock', 'Perth', 'Livingston', 'Paisley', 'Falkirk']
  },
  {
    id: 'ch', country: 'Suisse', name: 'Super League', size: 12,
    core: [
      ['Bâle Rheinstadt', 'Bâle', 'St. Jakob', 38000, 12, 75],
      ['Zurich FC', 'Zurich', 'Letzigrund', 26000, 10, 74],
      ['Genève Servette', 'Genève', 'Stade de Genève', 30000, 9, 72]
    ],
    cities: ['Berne', 'Lucerne', 'Saint-Gall', 'Lugano', 'Sion', 'Lausanne', 'Yverdon', 'Winterthour', 'Zurich']
  },
  {
    id: 'gr', country: 'Grèce', name: 'Super League', size: 14,
    core: [
      ['Athènes Olympique', 'Athènes', 'Olympic Arena', 45000, 10, 74],
      ['Le Pirée FC', 'Le Pirée', 'Karaiskakis', 32000, 9, 73],
      ['Thessalonique FC', 'Thessalonique', 'Toumba', 28000, 7, 70]
    ],
    cities: ['Patras', 'Héraklion', 'Larissa', 'Volos', 'Ioannina', 'Kalamata', 'Rhodes', 'Serres', 'Trieste', 'Kifisia', 'Panetolikos']
  },
  {
    id: 'pl', country: 'Pologne', name: 'Ekstraklasa', size: 18,
    d2: { name: 'I Liga', size: 18 },
    core: [
      ['Varsovie Legia', 'Varsovie', 'Stadion Legii', 31000, 8, 71],
      ['Cracovie Wisla', 'Cracovie', 'Stadion Wisly', 33000, 7, 70],
      ['Poznan Lech', 'Poznań', 'Stadion Miejski', 42000, 7, 70]
    ],
    cities: ['Gdańsk', 'Wrocław', 'Katowice', 'Łódź', 'Lublin', 'Szczecin', 'Białystok', 'Zabrze', 'Chorzów', 'Radom', 'Kielce', 'Częstochowa', 'Płock', 'Gliwice']
  }
];

function makeClubs(raw, leagueId, size, core, baseStrength) {
  const real = REAL_CLUBS[leagueId];
  if (Array.isArray(real) && real.length) {
    const fake = FAKE_CLUBS[leagueId] || [];
    return real.map((name, index) => {
      const displayName = fake[index] || name;
      const city = raw.cities[index % raw.cities.length];
      const strength = Math.max(45, Math.min(90, baseStrength + 18 - Math.round(index * (22 / Math.max(1, real.length)))));
      const realStadium = stadiumFor(name);
      return club(
        leagueId + (index + 1),
        raw.country,
        displayName,
        city,
        realStadium ? realStadium[0] : `${city} Arena`,
        realStadium ? realStadium[1] : 15000 + (index % 6) * 6000,
        Math.max(2, Math.round(baseStrength / 8) + (index % 7)),
        strength
      );
    });
  }

  const clubs = [];
  raw.core && core.forEach((row, index) => {
    const [name, city, stadium, capacity, budget, strength] = row;
    clubs.push(club(leagueId + (index + 1), raw.country, name, city, stadium, capacity, budget, strength));
  });

  let cityIndex = 0;
  while (clubs.length < size) {
    const city = raw.cities[cityIndex % raw.cities.length];
    const suffix = SUFFIX[Math.floor(cityIndex / raw.cities.length) % SUFFIX.length];
    cityIndex += 1;
    const n = clubs.length;
    const strength = Math.min(84, baseStrength + (n % 7) * 3);
    const capacity = 12000 + (n % 6) * 5000;
    const budget = Math.max(1, Math.round(baseStrength / 12) + (n % 6));
    clubs.push(club(
      leagueId + (n + 1),
      raw.country,
      `${city} ${suffix}`,
      city,
      `${city} Arena`,
      capacity,
      budget,
      strength
    ));
  }

  return clubs;
}

function buildLeague(raw, div) {
  const isSecond = div === 2;
  const id = isSecond ? raw.id + '2' : raw.id;
  const name = isSecond ? raw.d2.name : raw.name;
  const size = isSecond ? raw.d2.size : raw.size;
  const core = isSecond ? [] : raw.core;
  const baseStrength = isSecond ? 48 : 60;

  return {
    id,
    country: raw.country,
    name,
    code: CODES[raw.id],
    division: div,
    size,
    clubs: makeClubs(raw, id, size, core, baseStrength)
  };
}

const ORDER = ['en', 'es', 'it', 'de', 'fr', 'pt', 'nl', 'be', 'tr', 'pl'];

export const LEAGUES = ORDER
  .flatMap(id => {
    const raw = RAW.find(league => league.id === id);
    return raw ? [buildLeague(raw, 1), buildLeague(raw, 2)] : [];
  });

export const LEAGUE_BY_ID = Object.fromEntries(LEAGUES.map(l => [l.id, l]));

export const TOTAL_CLUBS = LEAGUES.reduce((sum, l) => sum + l.clubs.length, 0);

export function leagueClubs(leagueId) {
  return (LEAGUE_BY_ID[leagueId] || LEAGUES[0]).clubs;
}

export function clubById(leagueId, clubId) {
  return leagueClubs(leagueId).find(c => c.id === clubId) || null;
}
