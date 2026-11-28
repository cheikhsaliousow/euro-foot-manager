/* ============================================================
   Génération d'effectifs (base v2)
   18 joueurs par club, avec profil complet façon jeu de foot :
   poste détaillé, nationalité, pied fort, taille, attributs par
   famille, contrat et statistiques de saison.
   ============================================================ */

const FIRST = [
  'Lucas', 'Hugo', 'Théo', 'Nathan', 'Enzo', 'Léo', 'Mathis', 'Jules', 'Adam', 'Rayan',
  'Noah', 'Gabriel', 'Louis', 'Arthur', 'Ethan', 'Sacha', 'Tom', 'Yanis', 'Ilan', 'Malo',
  'Diego', 'Marco', 'Luca', 'Andrea', 'Mateo', 'Pablo', 'Sergio', 'Bruno', 'Joao', 'Rafael',
  'Kai', 'Liam', 'Owen', 'Finn', 'Noel', 'Jonas', 'Felix', 'Leon', 'Milan', 'Nico'
];

const LAST = [
  'Moreau', 'Lefevre', 'Girard', 'Bernard', 'Dubois', 'Roux', 'Fontaine', 'Chevalier', 'Marchand', 'Perrin',
  'Rossi', 'Ricci', 'Conti', 'Greco', 'Marino', 'Costa', 'Silva', 'Santos', 'Pereira', 'Almeida',
  'Garcia', 'Martinez', 'Lopez', 'Sanchez', 'Romero', 'Torres', 'Navarro', 'Iglesias', 'Vidal', 'Serrano',
  'Smith', 'Taylor', 'Brown', 'Wilson', 'Walker', 'Wright', 'Clark', 'Hall', 'Young', 'King',
  'Muller', 'Schmidt', 'Weber', 'Wagner', 'Becker', 'Hoffmann', 'Klein', 'Wolf', 'Neumann', 'Schwarz'
];

const NATIONS = {
  FR: 'France', EN: 'Angleterre', ES: 'Espagne', IT: 'Italie', DE: 'Allemagne',
  TR: 'Turquie', PT: 'Portugal', NL: 'Pays-Bas', BE: 'Belgique', PL: 'Pologne',
  BR: 'Brésil', AR: 'Argentine', NG: 'Nigéria', SN: 'Sénégal', MA: 'Maroc', HR: 'Croatie'
};

/* Postes détaillés par ligne. */
const LINES = [
  { pos: 'GK', detail: ['GK'], count: 2 },
  { pos: 'DF', detail: ['CB', 'CB', 'LB', 'RB', 'CB', 'LB'], count: 6 },
  { pos: 'MF', detail: ['CDM', 'CM', 'CAM', 'CM', 'CDM', 'CAM'], count: 6 },
  { pos: 'FW', detail: ['ST', 'ST', 'LW', 'RW'], count: 4 }
];

function hashSeed(value) {
  let h = 2166136261;
  const text = String(value);
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRandom(seed) {
  let state = seed || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const vary = (base, spread, rand) => clamp(Math.round(base + (rand() - 0.5) * spread), 25, 99);

function buildAttributes(overall, detail, rand) {
  const attacking = ['ST', 'LW', 'RW', 'CAM'].includes(detail);
  const defensive = ['CB', 'LB', 'RB', 'CDM'].includes(detail);
  return {
    technique: {
      finition: vary(overall + (attacking ? 8 : -6), 14, rand),
      passe: vary(overall + (detail === 'CAM' || detail === 'CM' ? 7 : 0), 12, rand),
      dribble: vary(overall + (attacking ? 6 : 0), 14, rand),
      centre: vary(overall + (detail === 'LW' || detail === 'RW' || detail === 'LB' || detail === 'RB' ? 7 : -4), 14, rand),
      controle: vary(overall, 12, rand)
    },
    mental: {
      vision: vary(overall + (detail === 'CAM' ? 8 : 0), 14, rand),
      decision: vary(overall, 14, rand),
      sang_froid: vary(overall + (attacking ? 4 : 0), 14, rand),
      agressivite: vary(overall + (defensive ? 8 : -4), 16, rand),
      placement: vary(overall + (defensive ? 6 : 0), 12, rand)
    },
    physique: {
      vitesse: vary(overall + (attacking ? 6 : 0), 16, rand),
      endurance: vary(overall, 14, rand),
      force: vary(overall + (defensive ? 6 : -2), 16, rand),
      detente: vary(overall + (detail === 'GK' || detail === 'CB' ? 6 : 0), 16, rand)
    },
    gardien: detail === 'GK' ? {
      reflexe: vary(overall + 4, 12, rand),
      plongeon: vary(overall, 14, rand),
      main: vary(overall, 12, rand),
      relance: vary(overall - 6, 16, rand)
    } : null
  };
}

export function generateSquad(club) {
  const rand = makeRandom(hashSeed(club.id));
  const players = [];
  let shirt = 1;

  LINES.forEach(line => {
    for (let i = 0; i < line.count; i += 1) {
      const detail = line.detail[i] || line.pos;
      const base = club.strength + (line.pos === 'GK' ? -2 : line.pos === 'FW' ? 1 : 0);
      const overall = clamp(base + Math.round((rand() - 0.5) * 14), 45, 95);
      const stats = buildAttributes(overall, detail, rand);
      const nationality = pick(Object.keys(NATIONS), rand);
      const height = detail === 'GK' ? 188 + Math.floor(rand() * 10) : 172 + Math.floor(rand() * 18);
      const weight = Math.round(height - 100 + (rand() - 0.5) * 8);

      players.push({
        id: club.id + '-p' + shirt,
        clubId: club.id,
        number: shirt,
        name: pick(FIRST, rand) + ' ' + pick(LAST, rand),
        pos: line.pos,
        detail,
        age: 18 + Math.floor(rand() * 17),
        overall,
        potential: clamp(overall + Math.floor(rand() * 9), overall, 99),
        nationality: NATIONS[nationality],
        nationCode: nationality,
        foot: rand() > 0.76 ? 'Gauche' : rand() > 0.5 ? 'Droit' : 'Droit',
        height,
        weight,
        form: 70 + Math.floor(rand() * 25),
        morale: 60 + Math.floor(rand() * 35),
        fitness: 88 + Math.floor(rand() * 12),
        attributes: stats,
        contractYears: 1 + Math.floor(rand() * 4),
        valueM: Math.max(0.2, Math.round(((overall - 40) ** 2) / 90 * 10) / 10),
        wageK: Math.max(2, Math.round((overall - 40) * 1.6)),
        season: { apps: 0, goals: 0, assists: 0, minutes: 0, yellow: 0, red: 0, rating: 0 }
      });
      shirt += 1;
    }
  });

  return players.sort((a, b) => b.overall - a.overall);
}

export function squadStrength(players) {
  if (!players.length) return 0;
  const best = players.slice(0, 11);
  return Math.round(best.reduce((sum, p) => sum + p.overall, 0) / best.length);
}

export function squadValue(players) {
  return Math.round(players.reduce((sum, p) => sum + p.valueM, 0) * 10) / 10;
}
