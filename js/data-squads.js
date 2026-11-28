/* ============================================================
   Génération d'effectifs (base v2)
   18 joueurs par club : 2 GK, 6 DF, 6 MF, 4 FW.
   Noms stables : la graine dépend de l'identifiant du club.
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

const POSITIONS = [
  ['GK', 2], ['DF', 6], ['MF', 6], ['FW', 4]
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

function pick(list, rand) {
  return list[Math.floor(rand() * list.length)];
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function generateSquad(club) {
  const rand = makeRandom(hashSeed(club.id));
  const players = [];
  let shirt = 1;

  POSITIONS.forEach(([pos, count]) => {
    for (let i = 0; i < count; i += 1) {
      const base = club.strength + (pos === 'GK' ? -2 : pos === 'FW' ? 1 : 0);
      const variance = Math.round((rand() - 0.5) * 14);
      const overall = clamp(base + variance, 45, 95);
      const age = 18 + Math.floor(rand() * 17);
      players.push({
        id: club.id + '-p' + shirt,
        clubId: club.id,
        number: shirt,
        name: pick(FIRST, rand) + ' ' + pick(LAST, rand),
        pos,
        age,
        overall,
        pace: clamp(overall + Math.round((rand() - 0.5) * 16), 30, 99),
        shoot: clamp(overall + (pos === 'FW' ? 8 : -4) + Math.round((rand() - 0.5) * 14), 25, 99),
        pass: clamp(overall + (pos === 'MF' ? 6 : -2) + Math.round((rand() - 0.5) * 12), 25, 99),
        defend: clamp(overall + (pos === 'DF' ? 8 : pos === 'GK' ? 4 : -8) + Math.round((rand() - 0.5) * 14), 25, 99),
        form: 70 + Math.floor(rand() * 25),
        valueM: Math.max(0.2, Math.round(((overall - 40) ** 2) / 90 * 10) / 10),
        wageK: Math.max(2, Math.round((overall - 40) * 1.6))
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
