/* ============================================================
   EURO FOOT MANAGER — amorçage
   ============================================================ */
(function () {
  'use strict';

  function start() {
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
