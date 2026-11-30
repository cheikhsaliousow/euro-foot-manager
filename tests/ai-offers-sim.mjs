/*
 * Combien d'offres un club reçoit-il pendant une fenêtre de 60 jours ?
 * Compare EFM actuel, FootLord et une cadence hebdomadaire.
 *
 * Lancer : node tests/ai-offers-sim.mjs
 */
const RUNS = 5000;
const DAYS = 60;
const SQUAD = 25;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function simEfm(r) {
  // 2 à 4 offres à l'ouverture, une seule fois.
  return 2 + Math.floor(r() * 3);
}

function simFootLord(r) {
  // Chaque jour : 20 % pour les joueurs listés, sinon 1/(3.5 * N).
  // On suppose 30 % de chances qu'un club intéressé existe.
  let offers = 0;
  for (let d = 0; d < DAYS; d += 1) {
    for (let p = 0; p < SQUAD; p += 1) {
      const listed = r() < 0.15;
      const prob = listed ? 0.2 : 1 / (3.5 * SQUAD);
      if (r() < prob && r() < 0.3) offers += 1;
    }
  }
  return offers;
}

function simWeekly(r) {
  // Tous les 5 jours : 65 % de chances d'1 offre, maximum 5 en attente.
  let offers = 0;
  let pending = [];
  for (let d = 0; d < DAYS; d += 1) {
    pending = pending.filter(x => d - x < 7);
    if (d % 5 === 0 && r() < 0.65 && pending.length < 5) {
      offers += 1;
      pending.push(d);
    }
  }
  return offers;
}

function stats(label, fn) {
  const all = [];
  let peak = 0;
  for (let run = 0; run < RUNS; run += 1) {
    const r = rng(1000 + run * 97);
    const n = fn(r);
    all.push(n);
    peak = Math.max(peak, n);
  }
  all.sort((a, b) => a - b);
  const avg = all.reduce((a, b) => a + b, 0) / all.length;
  const median = all[Math.floor(all.length / 2)];
  const p90 = all[Math.floor(all.length * 0.9)];
  console.log([
    label.padEnd(12),
    'moyenne ' + avg.toFixed(1).padStart(5),
    'médiane ' + String(median).padStart(3),
    'p90 ' + String(p90).padStart(3),
    'max ' + String(peak).padStart(3)
  ].join('  '));
}

console.log('Offres reçues sur une fenêtre de 60 jours :');
stats('EFM actuel', simEfm);
stats('FootLord', simFootLord);
stats('Hebdo 5j', simWeekly);
