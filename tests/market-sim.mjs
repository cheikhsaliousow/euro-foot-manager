/*
 * Simulation du marché / des négociations.
 * Compare :
 *   - EFM actuel : seuils simples, aucune mémoire
 *   - FootLord : tension + probabilités + contre-offres
 *   - Hybride proposé : tension + seuils lisibles + contre-offres
 *
 * Lancer : node tests/market-sim.mjs
 */

const RUNS = 10;
const N = 2000;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pickWeighted = (weights, r) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = r() * total;
  for (let i = 0; i < weights.length; i += 1) {
    x -= weights[i];
    if (x <= 0) return i;
  }
  return weights.length - 1;
};

function footlordResponse(pct) {
  if (pct < 5) return [1, 3, 16, 80];
  if (pct < 10) return [5, 10, 20, 65];
  if (pct < 15) return [10, 25, 25, 35];
  if (pct < 20) return [15, 30, 30, 25];
  if (pct < 25) return [25, 35, 25, 15];
  if (pct < 30) return [40, 30, 25, 5];
  if (pct < 50) return [60, 30, 8, 2];
  if (pct < 75) return [90, 8, 2, 0];
  return [100, 0, 0, 0];
}

function tensionMods(weights, tension) {
  const mods = tension >= 0.8 ? [1.8, 1.4, 1 / 1.4, 1 / 1.8]
    : tension >= 0.6 ? [1.6, 1.3, 1 / 1.3, 1 / 1.6]
    : tension >= 0.4 ? [1.4, 1.2, 1 / 1.2, 1 / 1.4]
    : tension >= 0.2 ? [1.2, 1.1, 1 / 1.1, 1 / 1.2]
    : [1, 1, 1, 1];
  return weights.map((w, i) => w * mods[i]);
}

/** Renvoie {ok, fee, attempts, locked}. */
function negotiateFootLord(ask, strategy, r) {
  let last = 0;
  let tension = 0;
  let attempts = 0;
  let same = 0;
  for (const pct of strategy) {
    attempts += 1;
    let offer = ask * pct;
    if (last > 0 && offer < last) return { ok: false, fee: 0, attempts, locked: true };
    if (last > 0 && offer === last && same > 0) return { ok: false, fee: 0, attempts, locked: true };
    if (offer >= ask * 0.99) return { ok: true, fee: offer, attempts, locked: false };
    const weights = tensionMods(footlordResponse((1 - offer / ask) * 100), tension);
    const outcome = pickWeighted(weights, r);
    const delta = outcome === 0 ? 0.4 : outcome === 1 ? 0.2 : outcome === 2 ? 0.1 : 0;
    tension = Math.min(1, tension + delta);
    if (tension >= 1) return { ok: false, fee: 0, attempts, locked: true };
    if (outcome === 3) return { ok: true, fee: offer, attempts, locked: false };
    if (outcome === 2) offer = ask - (ask - offer) * (0.3 + r() * 0.4);
    else if (outcome === 1) offer = ask - (ask - offer) * (0.1 + r() * 0.2);
    else offer = ask;
    last = offer;
    same += 1;
  }
  return { ok: false, fee: 0, attempts, locked: false };
}

function negotiateEfm(ask, strategy) {
  let attempts = 0;
  for (const pct of strategy) {
    attempts += 1;
    if (pct >= 0.95) return { ok: true, fee: ask * pct, attempts, locked: false };
    if (pct >= 0.75) {
      // contre-offre au prix demandé : le prochain tour peut accepter
      continue;
    }
    // refus, mais aucune mémoire : on peut réessayer
  }
  return { ok: false, fee: 0, attempts, locked: false };
}

function negotiateHybrid(ask, strategy, r) {
  let last = 0;
  let tension = 0;
  let attempts = 0;
  for (const pct of strategy) {
    attempts += 1;
    const offer = ask * pct;
    if (last > 0 && offer < last) return { ok: false, fee: 0, attempts, locked: true };
    if (last > 0 && Math.abs(offer - last) < ask * 0.005) {
      tension += 0.35;
      if (tension >= 1) return { ok: false, fee: 0, attempts, locked: true };
      continue;
    }
    if (offer >= ask * 0.97) return { ok: true, fee: offer, attempts, locked: false };
    if (offer < ask * 0.70) {
      tension += 0.30;
      if (tension >= 1) return { ok: false, fee: 0, attempts, locked: true };
      last = offer;
      continue;
    }
    // Contre-offre : plus l'offre est basse, plus la tension monte.
    tension += offer < ask * 0.85 ? 0.18 : 0.08;
    if (tension >= 1) return { ok: false, fee: 0, attempts, locked: true };
    // Le club accepte parfois un peu sous le prix demandé.
    if (offer >= ask * 0.90 && r() < 0.35) return { ok: true, fee: offer, attempts, locked: false };
    last = offer;
  }
  return { ok: false, fee: 0, attempts, locked: false };
}

function negotiateHybrid2(ask, strategy, r) {
  let last = 0;
  let tension = 0;
  let attempts = 0;
  for (const pct of strategy) {
    attempts += 1;
    const offer = ask * pct;
    if (last > 0 && offer < last) return { ok: false, fee: 0, attempts, locked: true };
    if (last > 0 && Math.abs(offer - last) < ask * 0.005) {
      tension += 0.40;
      if (tension >= 0.60) return { ok: false, fee: 0, attempts, locked: true };
      continue;
    }
    if (offer >= ask * 0.97) return { ok: true, fee: offer, attempts, locked: false };
    if (offer < ask * 0.70) {
      tension += 0.35;
      if (tension >= 0.60) return { ok: false, fee: 0, attempts, locked: true };
      last = offer;
      continue;
    }
    if (offer < ask * 0.80) tension += 0.25;
    else if (offer < ask * 0.90) tension += 0.15;
    else tension += 0.05;
    if (tension >= 0.60) return { ok: false, fee: 0, attempts, locked: true };
    if (offer >= ask * 0.90 && r() < 0.35) return { ok: true, fee: offer, attempts, locked: false };
    last = offer;
  }
  return { ok: false, fee: 0, attempts, locked: false };
}

const strategies = {
  'patient 65→100': [0.65, 0.75, 0.85, 0.92, 0.97, 1.0],
  'lowball 70 x5': [0.70, 0.70, 0.70, 0.70, 0.70],
  'fair 95': [0.95],
  'fair 99': [0.99],
  'realiste 85→100': [0.85, 0.90, 0.95, 1.0],
  'realiste 90→100': [0.90, 0.95, 1.0],
  'rapide 95→100': [0.95, 1.0],
  'agressif 75→100': [0.75, 0.80, 0.85, 0.90, 0.95, 1.0]
};

for (const [label, strategy] of Object.entries(strategies)) {
  for (const model of ['efm', 'footlord', 'hybride', 'hybride2']) {
    let success = 0, locked = 0, totalFee = 0, totalAttempts = 0;
    for (let run = 0; run < RUNS; run += 1) {
      const r = rng(12345 + run * 999);
      for (let i = 0; i < N; i += 1) {
        const ask = 10000000;
        const out = model === 'efm' ? negotiateEfm(ask, strategy)
          : model === 'footlord' ? negotiateFootLord(ask, strategy, r)
          : model === 'hybride' ? negotiateHybrid(ask, strategy, r)
          : negotiateHybrid2(ask, strategy, r);
        if (out.ok) { success += 1; totalFee += out.fee; totalAttempts += out.attempts; }
        if (out.locked) locked += 1;
      }
    }
    const total = RUNS * N;
    console.log([
      label.padEnd(20),
      model.padEnd(9),
      'réussite ' + (100 * success / total).toFixed(1).padStart(5) + '%',
      'prix/ask ' + (success ? (100 * totalFee / success / 10000000).toFixed(1) : '0').padStart(5) + '%',
      'essais ' + (success ? (totalAttempts / success).toFixed(2) : '0').padStart(4),
      'blocages ' + (100 * locked / total).toFixed(1).padStart(5) + '%'
    ].join('  '));
  }
  console.log('');
}
