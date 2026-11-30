/*
 * Test des clauses de prêt.
 *
 * Le club vendeur accepte :
 *   - prêt simple : seulement si le joueur est loan-listed ;
 *   - option d'achat : loan-listed ou transfer-listed ;
 *   - obligation d'achat : n'importe quel joueur.
 *
 * Le buyer choisit une stratégie :
 *   - simple : pas de clause ;
 *   - option : tente simple, puis option ;
 *   - obligation : force l'obligation ;
 *   - intelligente : simple si loan-listed, option si transfer-listed,
 *     obligation sinon.
 *
 * Lancer : node tests/loan-sim.mjs
 */
const RUNS = 20;
const N = 1000;

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const VALUE = 10000000;
const LOAN_FEE = 300000;
const OPTION_FEE = 8000000;
const OBLIGATION_FEE = 9000000;
const OPTION_EXERCISE = 0.45;

function profile(r) {
  const x = r();
  return x < 0.40 ? 'loan' : x < 0.70 ? 'transfer' : 'none';
}

function attempt(profile, strategy) {
  if (strategy === 'simple') {
    return profile === 'loan'
      ? { deal: true, upfront: LOAN_FEE, future: 0 }
      : { deal: false, upfront: 0, future: 0 };
  }
  if (strategy === 'option') {
    if (profile === 'loan') return { deal: true, upfront: LOAN_FEE, future: 0 };
    if (profile === 'transfer') return { deal: true, upfront: LOAN_FEE * 1.10, future: OPTION_FEE * OPTION_EXERCISE };
    return { deal: false, upfront: 0, future: 0 };
  }
  if (strategy === 'obligation') {
    return { deal: true, upfront: LOAN_FEE * 1.25, future: OBLIGATION_FEE };
  }
  // intelligente
  if (profile === 'loan') return { deal: true, upfront: LOAN_FEE, future: 0 };
  if (profile === 'transfer') return { deal: true, upfront: LOAN_FEE * 1.10, future: OPTION_FEE * OPTION_EXERCISE };
  return { deal: true, upfront: LOAN_FEE * 1.25, future: OBLIGATION_FEE };
}

function run(label, strategy) {
  let deals = 0, upfront = 0, future = 0, cost = 0;
  for (let run = 0; run < RUNS; run += 1) {
    const r = rng(4242 + run * 313);
    for (let i = 0; i < N; i += 1) {
      const p = profile(r);
      const x = attempt(p, strategy);
      if (!x.deal) continue;
      deals += 1;
      upfront += x.upfront;
      future += x.future;
      cost += x.upfront + x.future;
    }
  }
  const total = RUNS * N;
  console.log([
    label.padEnd(14),
    'accords ' + (100 * deals / total).toFixed(1).padStart(5) + '%',
    'apport ' + (upfront / Math.max(1, deals) / 1e6).toFixed(2) + ' M€',
    'futur ' + (future / Math.max(1, deals) / 1e6).toFixed(2) + ' M€',
    'total ' + (cost / Math.max(1, deals) / 1e6).toFixed(2) + ' M€'
  ].join('  '));
}

console.log('Stratégies de prêt sur 20 000 dossiers :');
run('Simple', 'simple');
run('Option', 'option');
run('Obligation', 'obligation');
run('Intelligente', 'smart');
