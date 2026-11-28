/* ============================================================
   Euro Foot Manager — Base v2
   5 championnats européens × 12 clubs.
   Format compact : [nom, ville, stade, capacité, budget M€, force]
   ============================================================ */

function make(id, country, row) {
  const [name, city, stadium, capacity, budget, strength] = row;
  return { id, name, city, stadium, capacity, budgetM: budget, strength, country };
}

const FR = [
  ['Olympique de Valmy', 'Lyon', 'Stade de Valmy', 48000, 15, 78],
  ['Racing Sevran', 'Sevran', 'Parc Sevran', 32000, 9, 71],
  ['AS Fontvieille', 'Monaco', 'Stade Fontvieille', 18500, 22, 82],
  ['ES Garona', 'Toulouse', 'Stade Garona', 33000, 8, 69],
  ['FC Armor', 'Rennes', 'Roazhon Armor', 29000, 7, 68],
  ['Côte d’Azur FC', 'Nice', 'Allianz Azur', 36000, 11, 74],
  ['Nord Métropole', 'Lille', 'Stade Nord', 50000, 12, 76],
  ['RC Vesle', 'Reims', 'Stade Vesle', 21000, 5, 64],
  ['FC Estuaire', 'Nantes', 'Stade Estuaire', 37000, 9, 70],
  ['Alpes United', 'Grenoble', 'Stade des Alpes', 20000, 4, 62],
  ['Bordeaux Atlantique', 'Bordeaux', 'Matmut Atlantique', 42000, 10, 72],
  ['Provence Sporting', 'Marseille', 'Stade Provence', 60000, 18, 80]
];

const EN = [
  ['London City', 'Londres', 'City Ground', 60000, 40, 88],
  ['Mersey Rovers', 'Liverpool', 'Mersey Park', 54000, 34, 85],
  ['Manchester Union', 'Manchester', 'Union Stadium', 62000, 42, 89],
  ['Thames Athletic', 'Londres', 'Thames Arena', 48000, 26, 81],
  ['Yorkshire FC', 'Leeds', 'Yorkshire Park', 38000, 16, 75],
  ['Midlands Rovers', 'Birmingham', 'Midlands Ground', 42000, 18, 76],
  ['Tyneside United', 'Newcastle', 'Tyneside Park', 52000, 24, 80],
  ['South Coast FC', 'Brighton', 'Coast Arena', 32000, 14, 73],
  ['Bristol Rovers', 'Bristol', 'Bristol Ground', 27000, 9, 69],
  ['Sheffield Steel', 'Sheffield', 'Steel Park', 39000, 15, 74],
  ['Nottingham Forest FC', 'Nottingham', 'Forest Ground', 30000, 11, 71],
  ['East Anglia FC', 'Norwich', 'Anglia Park', 27000, 8, 67]
];

const ES = [
  ['Real Alcázar', 'Séville', 'Estadio Alcázar', 57000, 30, 86],
  ['Catalunya FC', 'Barcelone', 'Camp Catalunya', 81000, 38, 88],
  ['Madrid Unión', 'Madrid', 'Estadio Unión', 76000, 40, 89],
  ['Valencia CF', 'Valence', 'Mestalla Nueva', 49000, 18, 78],
  ['Bilbao Athletic', 'Bilbao', 'San Mamés Nueva', 53000, 16, 77],
  ['Andalucía CF', 'Málaga', 'La Rosaleda', 30000, 9, 69],
  ['Galicia Sporting', 'Vigo', 'Balaídos', 29000, 8, 68],
  ['Aragón FC', 'Saragosse', 'La Romareda', 34000, 7, 66],
  ['Castilla Real', 'Valladolid', 'Zorrilla', 27000, 6, 64],
  ['Canarias FC', 'Las Palmas', 'Gran Canaria', 32000, 7, 65],
  ['Murcia Unión', 'Murcie', 'Nueva Condomina', 31000, 5, 62],
  ['Asturias CF', 'Oviedo', 'Carlos Tartiere', 30000, 6, 63]
];

const IT = [
  ['Lombardia FC', 'Milan', 'San Siro Lombardia', 75000, 34, 87],
  ['Piemonte Calcio', 'Turin', 'Stadio Piemonte', 41000, 26, 82],
  ['Roma Capitale', 'Rome', 'Stadio Olimpico', 70000, 28, 84],
  ['Napoli Partenopei', 'Naples', 'San Paolo', 60000, 22, 81],
  ['Toscana FC', 'Florence', 'Artemio Franchi', 43000, 14, 74],
  ['Veneto United', 'Venise', 'Penzo Arena', 30000, 9, 68],
  ['Genova 1893', 'Gênes', 'Marassi', 36000, 11, 71],
  ['Bologna Rosso', 'Bologne', "Renato Dall'Ara", 38000, 10, 70],
  ['Sicilia Calcio', 'Palerme', 'Barbera', 36000, 8, 67],
  ['Puglia Sport', 'Bari', 'San Nicola', 58000, 7, 65],
  ['Sardegna FC', 'Cagliari', 'Unipol Domus', 16000, 6, 63],
  ['Verona Arena', 'Vérone', 'Bentegodi', 39000, 9, 68]
];

const DE = [
  ['Rheinstadt FC', 'Cologne', 'Rheinstadion', 50000, 24, 82],
  ['Bayern Süd', 'Munich', 'Süd Arena', 75000, 45, 90],
  ['Ruhr Verein', 'Dortmund', 'Ruhrstadion', 81000, 30, 85],
  ['Hansa Nord', 'Hambourg', 'Nord Arena', 57000, 18, 76],
  ['Schwaben FC', 'Stuttgart', 'Schwaben Arena', 60000, 20, 78],
  ['Hessen 05', 'Francfort', 'Hessen Park', 51000, 17, 76],
  ['Sachsen United', 'Leipzig', 'Sachsen Arena', 47000, 22, 80],
  ['Berliner SC', 'Berlin', 'Olympiastadion', 74000, 19, 77],
  ['Weser Bremen', 'Brême', 'Weserstadion', 42000, 11, 71],
  ['Niedersachsen FC', 'Hanovre', 'Niedersachsen Arena', 49000, 12, 72],
  ['Pfalz Kaiserslautern', 'Kaiserslautern', 'Betzenberg', 49000, 8, 66],
  ['Baden Freiburg', 'Fribourg', 'Baden Arena', 34000, 9, 68]
];

export const LEAGUES = [
  { id: 'fr', country: 'France', name: 'Championnat de France', flag: '🇫🇷', color: '#2563eb', clubs: FR.map((r, i) => make('fr' + (i + 1), 'FR', r)) },
  { id: 'en', country: 'Angleterre', name: 'English Premier League', flag: '🇬🇧', color: '#dc2626', clubs: EN.map((r, i) => make('en' + (i + 1), 'EN', r)) },
  { id: 'es', country: 'Espagne', name: 'Liga Española', flag: '🇪🇸', color: '#f59e0b', clubs: ES.map((r, i) => make('es' + (i + 1), 'ES', r)) },
  { id: 'it', country: 'Italie', name: 'Serie Italia', flag: '🇮🇹', color: '#16a34a', clubs: IT.map((r, i) => make('it' + (i + 1), 'IT', r)) },
  { id: 'de', country: 'Allemagne', name: 'Bundesliga', flag: '🇩🇪', color: '#111827', clubs: DE.map((r, i) => make('de' + (i + 1), 'DE', r)) }
];

export const LEAGUE_BY_ID = Object.fromEntries(LEAGUES.map(l => [l.id, l]));

export function leagueClubs(leagueId) {
  return (LEAGUE_BY_ID[leagueId] || LEAGUES[0]).clubs;
}

export function clubById(leagueId, clubId) {
  return leagueClubs(leagueId).find(c => c.id === clubId) || null;
}

export const TOTAL_CLUBS = LEAGUES.reduce((sum, l) => sum + l.clubs.length, 0);
