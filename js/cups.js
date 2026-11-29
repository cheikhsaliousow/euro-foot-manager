/* ============================================================
   Euro Foot Manager — coupes nationales (noms et formats réels)
   ============================================================ */
(function () {
  'use strict';

  const CUPS = {
    en: { id: 'en', name: 'FA Cup', country: 'Angleterre', twoLegged: [] },
    es: { id: 'es', name: 'Copa del Rey', country: 'Espagne', twoLegged: ['sf'] },
    it: { id: 'it', name: 'Coppa Italia', country: 'Italie', twoLegged: ['sf'] },
    de: { id: 'de', name: 'DFB-Pokal', country: 'Allemagne', twoLegged: [] },
    fr: { id: 'fr', name: 'Coupe de France', country: 'France', twoLegged: [] },
    pt: { id: 'pt', name: 'Taça de Portugal', country: 'Portugal', twoLegged: ['sf'] },
    nl: { id: 'nl', name: 'KNVB Beker', country: 'Pays-Bas', twoLegged: [] },
    be: { id: 'be', name: 'Croky Cup', country: 'Belgique', twoLegged: ['sf'] },
    tr: { id: 'tr', name: 'Ziraat Türkiye Kupası', country: 'Turquie', twoLegged: [] },
    pl: { id: 'pl', name: 'Puchar Polski', country: 'Pologne', twoLegged: [] }
  };

  function forCountry(country) {
    return Object.values(CUPS).find(cup => cup.country === country) || null;
  }

  function forLeague(leagueId) {
    return CUPS[String(leagueId || '').replace(/2$/, '')] || null;
  }

  function labelFor(remaining) {
    if (remaining === 2) return 'Finale';
    if (remaining === 4) return 'Demi-finales';
    if (remaining === 8) return 'Quarts de finale';
    if (remaining === 16) return '1/8 de finale';
    if (remaining === 32) return '1/16 de finale';
    if (remaining === 64) return '1/32 de finale';
    return 'Tour à ' + remaining + ' équipes';
  }

  window.EFM = window.EFM || {};
  window.EFM.cups = { CUPS, forCountry, forLeague, labelFor };
})();
