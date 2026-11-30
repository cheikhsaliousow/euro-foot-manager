/*
 * Test conceptuel des prêts entre clubs IA.
 * Compare : transferts IA seuls / transferts + prêts IA.
 *
 * Lancer : node tests/ai-loans-sim.mjs
 */
const LEAGUES = 250;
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

const active = c => c.players.filter(p => !p.loanFrom);
const avg = c => {
  const a = active(c);
  return a.reduce((s, p) => s + p.ovr, 0) / Math.max(1, a.length);
};

function season(clubs, r, useLoans) {
  // Retours de prêt avant vieillissement.
  for (const c of clubs) {
    for (const p of c.players) {
      if (p.loanFrom != null) {
        const parent = clubs[p.loanFrom];
        parent.players.push(p);
        p.loanFrom = null;
      }
    }
    c.players = c.players.filter(p => p.loanFrom == null);
  }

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
    while (active(club).length < 18 && guard++ < 40) {
      const ovr = clamp(Math.round(avg(club) - 6 + gauss(r) * 3), 40, 85);
      club.players.push({ id: club.id + '-y' + guard + '-' + Math.floor(r() * 1e6), ovr, age: 18, value: valueOf(ovr, 18) });
    }
    club.budget += 8e6 + avg(club) * 0.15e6;
  }

  let transfers = 0;
  for (const buyer of clubs) {
    if (buyer.budget < 8e6 || active(buyer).length >= 26) continue;
    const buyerAvg = avg(buyer);
    let best = null, bestSeller = null;
    for (const seller of clubs) {
      if (seller === buyer || active(seller).length <= 18) continue;
      for (const p of active(seller)) {
        if (p.ovr <= buyerAvg + 2 || p.value > buyer.budget * 0.55) continue;
        if (!best || p.ovr > best.p.ovr) best = { p, seller };
      }
    }
    if (!best || best.p.ovr < buyerAvg + 3) continue;
    buyer.budget -= best.p.value;
    best.seller.budget += best.p.value;
    best.seller.players = best.seller.players.filter(x => x.id !== best.p.id);
    buyer.players.push(best.p);
    transfers += 1;
  }

  let loans = 0;
  if (useLoans) {
    for (const buyer of clubs) {
      if (active(buyer).length >= 25) continue;
      const buyerAvg = avg(buyer);
      let best = null, bestSeller = null;
      for (const seller of clubs) {
        if (seller === buyer || active(seller).length <= 25) continue;
        for (const p of active(seller)) {
          if (p.age > 23 || p.ovr < buyerAvg - 5 || p.ovr > buyerAvg + 4) continue;
          if (!best || p.ovr > best.p.ovr) best = { p, seller };
        }
      }
      if (!best) continue;
      best.seller.players = best.seller.players.filter(x => x.id !== best.p.id);
      best.p.loanFrom = best.seller.id;
      buyer.players.push(best.p);
      loans += 1;
    }
  }
  return { transfers, loans };
}

function run(useLoans) {
  let transfers = 0, loans = 0, totalStd = 0, totalGap = 0, minSquad = 99;
  for (let l = 0; l < LEAGUES; l += 1) {
    const r = rng(9000 + l * 37);
    const clubs = newLeague(r);
    for (let s = 0; s < SEASONS; s += 1) {
      const x = season(clubs, r, useLoans);
      transfers += x.transfers;
      loans += x.loans;
      for (const c of clubs) minSquad = Math.min(minSquad, active(c).length);
    }
    const avgs = clubs.map(avg).sort((a, b) => b - a);
    const mean = avgs.reduce((a, b) => a + b, 0) / avgs.length;
    totalStd += Math.sqrt(avgs.reduce((a, b) => a + (b - mean) ** 2, 0) / avgs.length);
    totalGap += avgs[0] - avgs[avgs.length - 1];
  }
  console.log([
    useLoans ? 'Transferts + prêts IA' : 'Transferts IA seuls',
    'transferts/saison ' + (transfers / (LEAGUES * SEASONS)).toFixed(1),
    'prêts/saison ' + (loans / (LEAGUES * SEASONS)).toFixed(1),
    'écart-type ' + (totalStd / LEAGUES).toFixed(2),
    'écart top-bas ' + (totalGap / LEAGUES).toFixed(2),
    'effectif min ' + minSquad
  ].join('  '));
}

run(false);
run(true);
