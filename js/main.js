/* ============================================================
   Euro Foot Manager — base v2
   Point d'entrée : splash studio puis choix du championnat.
   L'ancien gameplay (engine.js / data.js / ui.js) est archivé
   dans legacy/ et n'est plus chargé.
   ============================================================ */

import { LEAGUES, TOTAL_CLUBS } from './data-leagues.js';

/* ── Splash studio (identique Euro Coach) ── */
function runSplash() {
  const splash = document.getElementById('studio-splash');
  if (!splash) return;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    splash.classList.add('is-done');
    setTimeout(() => { if (splash.parentElement) splash.remove(); }, 560);
  };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(close, reduce ? 1500 : 4000);
  const skipAt = performance.now() + 600;
  window.addEventListener('pointerdown', () => { if (performance.now() >= skipAt) close(); }, { once: true });
  window.addEventListener('keydown', () => { if (performance.now() >= skipAt) close(); }, { once: true });
}

/* ── Écran de choix du championnat ── */
function boot() {
  const screen = document.getElementById('start-screen');
  if (!screen) return;

  const cards = LEAGUES.map(league => `
    <button type="button" class="efm-league" data-league="${league.id}">
      <span class="efm-league__flag">${league.flag}</span>
      <span class="efm-league__body">
        <span class="efm-league__name">${league.name}</span>
        <span class="efm-league__sub">${league.country} · ${league.clubs.length} clubs</span>
      </span>
      <span class="efm-league__go">Choisir</span>
    </button>`).join('');

  screen.innerHTML = `
    <div class="start-bg" aria-hidden="true"></div>
    <div class="efm-topbar">
      <div class="efm-brand">
        <span class="efm-brand__bar"></span>
        <div>
          <p class="efm-brand__title">Euro Foot Manager</p>
          <p class="efm-brand__sub">Football · Gestion</p>
        </div>
      </div>
      <div class="efm-topright">
        <span class="efm-chip"><span aria-hidden="true">🇫🇷</span> Français</span>
        <span class="efm-chip efm-chip--ghost">Se connecter</span>
      </div>
    </div>

    <main class="efm-main">
      <p class="efm-eyebrow">Vos championnats</p>
      <h1 class="efm-title">Choisissez votre championnat</h1>
      <p class="efm-sub">${LEAGUES.length} championnats européens · ${TOTAL_CLUBS} clubs.</p>
      <div class="efm-leagues">${cards}</div>
    </main>`;

  screen.classList.remove('hidden');

  screen.querySelectorAll('.efm-league').forEach(button => {
    button.addEventListener('click', () => {
      screen.querySelectorAll('.efm-league').forEach(el => el.classList.remove('is-selected'));
      button.classList.add('is-selected');
    });
  });
}

function start() {
  runSplash();
  boot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start);
} else {
  start();
}
