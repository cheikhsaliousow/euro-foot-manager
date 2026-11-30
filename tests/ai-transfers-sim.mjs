/*
 * Test conceptuel des transferts entre clubs IA.
 * Compare une ligue statique et une ligue où les clubs IA achètent
 * les meilleurs joueurs des clubs plus faibles.
 *
 * Lancer : node tests/ai-transfers-sim.mjs
 */
const LEAGUES = 300;
const SEASONS = 8;
const CLUBS = 20;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = r => {
  let u = 0, v = 0;
  while (u === 0) u = r();
  while (v === 0) v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const valueOf = (ovr, age) => {
  const ageF = age <= 20 ? 1.2 : age <= 23 ? 1.15 : age <= 26 ? 1.05 : age <= 29 ? 0.9 : age <= 32 ? 0.6 : 0.35;
  return Math.round(Math.pow(Math.max(0, ovr - 50), 2.4) * 2800 * ageF / 10000) * 10000;
};

function newLeague(r) {
  const clubs = [];
  for (let i = 0; i < CLUBS; i += 1) {
    const strength = 62 + (i < 4 ? 18 - i * 3 : i < 10 ? 6 - (i - 4) : 0) + gauss(r) * 1.5;
    const players = [];
    for (let j = 0; j < 24; j += 1) {
      const ovr = clamp(Math.round(strength + gauss(r) * 4), 40, 94);
      const age = clamp(Math.round(18 + r() * 16), 16, 34);
      players.push({ id: i + '-' + j, ovr, age, value: valueOf(ovr, age) });
    }
    clubs.push({ id: i, strength, players, budget: 20e6 + r() * 25e6 });
  }
  return clubs;
}

function avg(club) {
  return club.players.reduce((a, p) => a + p.ovr, 0) / Math.max(1, club.players.length);
}

function season(clubs, r, aiTransfers) {
  // Vieillissement + progression/régression.
  for (const club of clubs) {
    for (const p of club.players) {
      p.age += 1;
      if (p.age <= 21) p.ovr = clamp(p.ovr + Math.round(1 + r() * 2), 40, 95);
      else if (p.age <= 27) p.ovr = clamp(p.ovr + Math.round(r() * 2), 40, 95);
      else if (p.age <= 31) p.ovr = clamp(p.ovr - Math.round(r()), 40, 95);
      else p.ovr = clamp(p.ovr - Math.round(1 + r() * 2), 40, 95);
      p.value = valueOf(p.ovr, p.age);
    }
    club.players = club.players.filter(p => p.age < 38 || r() < 0.4);
    let guard = 0;
    while (club.players.length < 24 && guard++ < 40) {
      const ovr = clamp(Math.round(avg(club) - 6 + gauss(r) * 3), 40, 85);
      club.players.push({ id: club.id + '-y' + guard, ovr, age: 18, value: valueOf(ovr, 18) });
    }
    club.budget += 8e6 + avg(club) * 0.15e6;
  }

  if (!aiTransfers) return 0;

  let moves = 0;
  for (const buyer of clubs) {
    if (buyer.budget < 8e6 || buyer.players.length >= 26) continue;
    const buyerAvg = avg(buyer);
    let best = null;
    for (const seller of clubs) {
      if (seller === buyer || seller.players.length <= 18) continue;
      for (const p of seller.players) {
        if (p.ovr <= buyerAvg + 2) continue;
        if (p.value > buyer.budget * 0.55) continue;
        if (!best || p.ovr > best.p.ovr) best = { p, seller };
      }
    }
    if (!best) continue;
    if (best.p.ovr < buyerAvg + 3) continue;
    buyer.budget -= best.p.value;
    best.seller.budget += best.p.value;
    best.seller.players = best.seller.players.filter(x => x.id !== best.p.id);
    best.p.value = valueOf(best.p.ovr, best.p.age);
    buyer.players.push(best.p);
    moves += 1;
  }
  return moves;
}

function run(ai) {
  let totalMoves = 0;
  let totalStd = 0;
  let totalGap = 0;
  for (let l = 0; l < LEAGUES; l += 1) {
    const r = rng(9000 + l * 37);
    const clubs = newLeague(r);
    for (let s = 0; s < SEASONS; s += 1) totalMoves += season(clubs, r, ai);
    const avgs = clubs.map(avg).sort((a, b) => b - a);
    const mean = avgs.reduce((a, b) => a + b, 0) / avgs.length;
    const variance = avgs.reduce((a, b) => a + (b - mean) ** 2, 0) / avgs.length;
    totalStd += Math.sqrt(variance);
    totalGap += avgs[0] - avgs[avgs.length - 1];
  }
  console.log([
    ai ? 'Avec transferts IA' : 'Sans transferts IA',
    'transferts/saison ' + (totalMoves / (LEAGUES * SEASONS)).toFixed(1),
    'écart-type ' + (totalStd / LEAGUES).toFixed(2),
    'écart top-bas ' + (totalGap / LEAGUES).toFixed(2)
  ].join('  '));
}

run(false);
run(true);
