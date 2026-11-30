/*
 * Négociation avec suivi des contre-offres.
 * Le buyer commence à un pourcentage, puis accepte la contre-offre
 * (ou propose le prix demandé) tant que ce n'est pas verrouillé.
 *
 * Lancer : node tests/market-negotiation-sim.mjs
 */
const RUNS = 10;
const N = 2000;
const ASK = 10000000;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function weighted(weights, r) {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = r() * total;
  for (let i = 0; i < weights.length; i += 1) { x -= weights[i]; if (x <= 0) return i; }
  return weights.length - 1;
}

function efmStep(offer) {
  if (offer >= ASK * 0.95) return { type: 'accept', fee: offer };
  if (offer >= ASK * 0.75) return { type: 'counter', fee: ASK };
  return { type: 'reject', fee: 0 };
}

function flWeights(pct) {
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
function modTension(w, t) {
  const m = t >= 0.8 ? [1.8, 1.4, 1 / 1.4, 1 / 1.8]
    : t >= 0.6 ? [1.6, 1.3, 1 / 1.3, 1 / 1.6]
    : t >= 0.4 ? [1.4, 1.2, 1 / 1.2, 1 / 1.4]
    : t >= 0.2 ? [1.2, 1.1, 1 / 1.1, 1 / 1.2]
    : [1, 1, 1, 1];
  return w.map((x, i) => x * m[i]);
}
function footlordStep(offer, st, r) {
  if (st.last > 0 && offer < st.last) return { type: 'locked', fee: 0 };
  if (st.last > 0 && offer === st.last && st.same > 0) return { type: 'locked', fee: 0 };
  if (offer >= ASK * 0.99) return { type: 'accept', fee: offer };
  const out = weighted(modTension(flWeights((1 - offer / ASK) * 100), st.tension), r);
  st.tension = Math.min(1, st.tension + (out === 0 ? 0.4 : out === 1 ? 0.2 : out === 2 ? 0.1 : 0));
  if (st.tension >= 1) return { type: 'locked', fee: 0 };
  if (out === 3) return { type: 'accept', fee: offer };
  let counter = ASK;
  if (out === 2) counter = ASK - (ASK - offer) * (0.3 + r() * 0.4);
  else if (out === 1) counter = ASK - (ASK - offer) * (0.1 + r() * 0.2);
  st.last = offer;
  st.same += 1;
  return { type: 'counter', fee: counter };
}
function hybridStep(offer, st, r) {
  if (st.last > 0 && offer < st.last) return { type: 'locked', fee: 0 };
  if (st.last > 0 && Math.abs(offer - st.last) < ASK * 0.005) {
    st.tension += 0.4;
    if (st.tension >= 0.85) return { type: 'locked', fee: 0 };
  }
  if (offer >= ASK * 0.97) return { type: 'accept', fee: offer };
  if (offer < ASK * 0.70) {
    st.tension += 0.6;
    if (st.tension >= 0.85) return { type: 'locked', fee: 0 };
    st.last = offer;
    return { type: 'counter', fee: ASK };
  }
  if (offer < ASK * 0.80) st.tension += 0.15;
  else if (offer < ASK * 0.90) st.tension += 0.10;
  else st.tension += 0.03;
  if (st.tension >= 0.85) return { type: 'locked', fee: 0 };
  st.last = offer;
  return { type: 'counter', fee: ASK };
}

function run(model, startPct) {
  let success = 0, locked = 0, totalFee = 0, totalSteps = 0;
  for (let run = 0; run < RUNS; run += 1) {
    const r = rng(777 + run * 131);
    for (let i = 0; i < N; i += 1) {
      let offer = ASK * startPct;
      const st = { last: 0, same: 0, tension: 0 };
      let steps = 0;
      let done = false;
      while (steps < 8) {
        steps += 1;
        let out;
        if (model === 'efm') out = efmStep(offer);
        else if (model === 'footlord') out = footlordStep(offer, st, r);
        else out = hybridStep(offer, st, r);
        if (out.type === 'accept') { success += 1; totalFee += out.fee; totalSteps += steps; done = true; break; }
        if (out.type === 'locked') { locked += 1; done = true; break; }
        offer = Math.min(ASK, out.fee);
      }
      if (!done) locked += 1;
    }
  }
  const total = RUNS * N;
  return {
    success: 100 * success / total,
    price: success ? 100 * totalFee / success / ASK : 0,
    steps: success ? totalSteps / success : 0,
    locked: 100 * locked / total
  };
}

for (const start of [0.60, 0.70, 0.80, 0.90, 0.95]) {
  for (const model of ['efm', 'footlord', 'hybride']) {
    const x = run(model, start);
    console.log([
      'départ ' + Math.round(start * 100) + '%',
      model.padEnd(9),
      'réussite ' + x.success.toFixed(1).padStart(5) + '%',
      'prix/ask ' + x.price.toFixed(1).padStart(5) + '%',
      'étapes ' + x.steps.toFixed(2),
      'échecs ' + x.locked.toFixed(1).padStart(5) + '%'
    ].join('  '));
  }
  console.log('');
}
