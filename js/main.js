/* ============================================================
   EURO FOOT MANAGER — amorçage
   ============================================================ */
(function () {
  'use strict';

  /* Splash studio : 4 s comme Euro Coach, écourté par un clic après 600 ms. */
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

  function start() {
    runSplash();
    try {
      window.EFM.ui.boot();
    } catch (err) {
      console.error('Démarrage impossible', err);
      const main = document.getElementById('mainContent');
      if (main) {
        main.innerHTML = '<div class="panel p-6 m-6"><p class="text-[13px] font-semibold">Le jeu n\'a pas pu démarrer.</p><p class="text-[11px] text-slate-500 mt-1">Ouvrez la console du navigateur pour voir l\'erreur.</p></div>';
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
