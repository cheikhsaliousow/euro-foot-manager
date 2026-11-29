/* ============================================================
   Euro Foot Manager — coupes nationales (noms et formats réels)
   Dates de finale : saisons 2026-27 (recherches UEFA / fédérations)
   ============================================================ */
(function () {
  'use strict';

  const CUPS = {
    en: { id: 'en', name: 'FA Cup', country: 'Angleterre', twoLegged: [], finalMD: '05-22', finalVenue: 'Wembley, Londres' },
    es: { id: 'es', name: 'Copa del Rey', country: 'Espagne', twoLegged: ['sf'], finalMD: '04-24', finalVenue: 'La Cartuja, Séville' },
    it: { id: 'it', name: 'Coppa Italia', country: 'Italie', twoLegged: ['sf'], finalMD: '05-19', finalVenue: 'Stadio Olimpico, Rome' },
    de: { id: 'de', name: 'DFB-Pokal', country: 'Allemagne', twoLegged: [], finalMD: '05-29', finalVenue: 'Olympiastadion, Berlin' },
    fr: { id: 'fr', name: 'Coupe de France', country: 'France', twoLegged: [], finalMD: '05-15', finalVenue: 'Stade de France, Saint-Denis' },
    pt: { id: 'pt', name: 'Taça de Portugal', country: 'Portugal', twoLegged: ['sf'], finalMD: '05-30', finalVenue: 'Estádio Nacional, Jamor' },
    nl: { id: 'nl', name: 'KNVB Beker', country: 'Pays-Bas', twoLegged: [], finalMD: '04-18', finalVenue: 'De Kuip, Rotterdam' },
    be: { id: 'be', name: 'Croky Cup', country: 'Belgique', twoLegged: ['sf'], finalMD: '05-09', finalVenue: 'Stade Roi Baudouin, Bruxelles' },
    tr: { id: 'tr', name: 'Ziraat Türkiye Kupası', country: 'Turquie', twoLegged: [], finalMD: '05-29', finalVenue: 'Stade olympique Atatürk, Istanbul' },
    pl: { id: 'pl', name: 'Puchar Polski', country: 'Pologne', twoLegged: [], finalMD: '05-02', finalVenue: 'Stadion Narodowy, Varsovie' }
  };

  /* Coupes de la Ligue : les seules compétitions réservées
     (en partie) aux clubs de deuxième division en Europe. */
  const LEAGUE_CUPS = {
    en: {
      id: 'efl', name: 'EFL Cup', country: 'Angleterre', kind: 'league',
      twoLegged: ['sf'], finalMD: '03-21', finalVenue: 'Wembley, Londres',
      slots: ['08-12', '08-26', '09-23', '10-28', '12-16', '03-21'],
      pool: 'all'
    },
    pt: {
      id: 'tal', name: 'Taça da Liga', country: 'Portugal', kind: 'league',
      twoLegged: [], finalMD: '01-09', finalVenue: 'Estádio Municipal de Braga',
      slots: ['10-27', '12-16', '01-09'],
      pool: 'top8'
    }
  };

  function forCountry(country) {
    return Object.values(CUPS).find(cup => cup.country === country) || null;
  }

  function leagueCupForCountry(country) {
    return Object.values(LEAGUE_CUPS).find(cup => cup.country === country) || null;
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
  window.EFM.cups = { CUPS, LEAGUE_CUPS, forCountry, leagueCupForCountry, forLeague, labelFor };
})();
