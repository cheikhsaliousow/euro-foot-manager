/* ============================================================
   Génération d'effectifs (base v2)
   Le nom correspond à la nationalité : chaque pays a ses pools
   de prénoms/noms, et seuls les pays dont le drapeau existe
   sont utilisés.
   ============================================================ */

import { countryFlagSVG } from './country-flags.js';

const NATIONS = [
  { code: 'FR', label: 'France', first: ['Lucas', 'Hugo', 'Théo', 'Nathan', 'Enzo', 'Jules', 'Mathis', 'Louis'], last: ['Moreau', 'Lefevre', 'Girard', 'Bernard', 'Dubois', 'Roux', 'Fontaine', 'Marchand'] },
  { code: 'GB', label: 'Angleterre', first: ['Harry', 'Jack', 'Oliver', 'George', 'Charlie', 'Thomas', 'James', 'Alfie'], last: ['Smith', 'Taylor', 'Brown', 'Wilson', 'Walker', 'Wright', 'Clark', 'Hall'] },
  { code: 'ES', label: 'Espagne', first: ['Sergio', 'Pablo', 'Álvaro', 'Diego', 'Javier', 'Adrián', 'Iker', 'Marco'], last: ['García', 'Martínez', 'López', 'Sánchez', 'Romero', 'Torres', 'Navarro', 'Iglesias'] },
  { code: 'IT', label: 'Italie', first: ['Marco', 'Luca', 'Andrea', 'Matteo', 'Davide', 'Simone', 'Federico', 'Alessio'], last: ['Rossi', 'Ricci', 'Conti', 'Greco', 'Marino', 'Romano', 'Galli', 'Costa'] },
  { code: 'DE', label: 'Allemagne', first: ['Leon', 'Felix', 'Jonas', 'Nico', 'Tim', 'Lukas', 'Finn', 'Max'], last: ['Müller', 'Schmidt', 'Weber', 'Wagner', 'Becker', 'Hoffmann', 'Klein', 'Wolf'] },
  { code: 'PT', label: 'Portugal', first: ['João', 'Rafael', 'Tiago', 'Diogo', 'Bruno', 'Miguel', 'Pedro', 'André'], last: ['Silva', 'Santos', 'Pereira', 'Almeida', 'Costa', 'Ferreira', 'Sousa', 'Rocha'] },
  { code: 'BR', label: 'Brésil', first: ['Gabriel', 'Matheus', 'Lucas', 'Vinícius', 'Rodrigo', 'Felipe', 'Caio', 'Éder'], last: ['Oliveira', 'Souza', 'Lima', 'Barbosa', 'Ribeiro', 'Cardoso', 'Alves', 'Nogueira'] },
  { code: 'NL', label: 'Pays-Bas', first: ['Daan', 'Sem', 'Lars', 'Bram', 'Thijs', 'Ruben', 'Koen', 'Jesse'], last: ['de Jong', 'Bakker', 'Visser', 'Smit', 'Meijer', 'Mulder', 'de Boer', 'Kok'] },
  { code: 'BE', label: 'Belgique', first: ['Arne', 'Wout', 'Lander', 'Jelle', 'Thibaut', 'Senne', 'Milan', 'Yorbe'], last: ['Peeters', 'Janssens', 'Maes', 'Claes', 'Wouters', 'Vermeulen', 'De Smet', 'Pauwels'] },
  { code: 'TR', label: 'Turquie', first: ['Emre', 'Mert', 'Can', 'Berk', 'Oğuz', 'Kaan', 'Yiğit', 'Serkan'], last: ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Aydın', 'Öztürk', 'Arslan'] },
  { code: 'PL', label: 'Pologne', first: ['Jakub', 'Kamil', 'Piotr', 'Michał', 'Bartosz', 'Adam', 'Filip', 'Mateusz'], last: ['Nowak', 'Kowalski', 'Wiśniewski', 'Lewandowski', 'Zieliński', 'Szymański', 'Woźniak', 'Kaczmarek'] },
  { code: 'HR', label: 'Croatie', first: ['Ivan', 'Marko', 'Luka', 'Josip', 'Ante', 'Filip', 'Mateo', 'Stipe'], last: ['Horvat', 'Kovačević', 'Babić', 'Marić', 'Jurić', 'Novak', 'Radić', 'Perić'] }
];

/* On ne garde que les pays dont le drapeau est réellement dessiné. */
const FR_SAMPLE = countryFlagSVG('FR', 10);
const FLAGGED = NATIONS.filter(nation => nation.code === 'FR' || countryFlagSVG(nation.code, 10) !== FR_SAMPLE);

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
  const usedNames = new Set();
  let shirt = 1;

  const localCode = { FR: 'FR', EN: 'GB', ES: 'ES', IT: 'IT', DE: 'DE', TR: 'TR', PT: 'PT', NL: 'NL', BE: 'BE', PL: 'PL' }[club.country] || 'FR';
  const localNation = FLAGGED.find(n => n.code === localCode) || FLAGGED[0];
  const foreign = FLAGGED.filter(n => n.code !== localNation.code);

  LINES.forEach(line => {
    for (let i = 0; i < line.count; i += 1) {
      const detail = line.detail[i] || line.pos;
      const base = club.strength + (line.pos === 'GK' ? -2 : line.pos === 'FW' ? 1 : 0);
      const overall = clamp(base + Math.round((rand() - 0.5) * 14), 45, 95);
      const nation = rand() < 0.62 ? localNation : pick(foreign, rand);
      const height = detail === 'GK' ? 188 + Math.floor(rand() * 10) : 172 + Math.floor(rand() * 18);
      const weight = Math.round(height - 100 + (rand() - 0.5) * 8);

      let fullName = pick(nation.first, rand) + ' ' + pick(nation.last, rand);
      let guard = 0;
      while (usedNames.has(fullName) && guard < 25) { fullName = pick(nation.first, rand) + ' ' + pick(nation.last, rand); guard += 1; }
      usedNames.add(fullName);

      players.push({
        id: club.id + '-p' + shirt,
        clubId: club.id,
        number: shirt,
        name: fullName,
        pos: line.pos,
        detail,
        age: 18 + Math.floor(rand() * 17),
        overall,
        potential: clamp(overall + Math.floor(rand() * 9), overall, 99),
        nationality: nation.label,
        nationCode: nation.code,
        foot: rand() > 0.78 ? 'Gauche' : 'Droit',
        height,
        weight,
        form: 70 + Math.floor(rand() * 25),
        morale: 60 + Math.floor(rand() * 35),
        fitness: 88 + Math.floor(rand() * 12),
        attributes: buildAttributes(overall, detail, rand),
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
