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

  /* Coupes nationales des autres pays FootLord. Le nom reste générique
     quand la fédération n'est pas connue, mais la compétition existe. */
  const EXTRA_CUPS = {
    'Algérie': "Coupe d'Algérie",
    'Argentine': 'Copa Argentina',
    'Australie': 'Australia Cup',
    'Autriche': 'ÖFB-Cup',
    'Azerbaïdjan': 'Azerbaijan Cup',
    'Bolivie': 'Copa Bolivia',
    'Bosnie-Herzégovine': 'Kup Bosne i Hercegovine',
    'Brésil': 'Copa do Brasil',
    'Bulgarie': 'Bulgarian Cup',
    'Chili': 'Copa Chile',
    'Chine': 'Chinese FA Cup',
    'Colombie': 'Copa Colombia',
    'Croatie': 'Hrvatski nogometni kup',
    'Chypre': 'Cypriot Cup',
    'Tchéquie': 'Czech Cup',
    'Danemark': 'Danish Cup',
    'Équateur': 'Copa Ecuador',
    'Égypte': 'Egypt Cup',
    'Finlande': 'Finnish Cup',
    'Grèce': 'Greek Football Cup',
    'Hongrie': 'Magyar Kupa',
    'Islande': 'Icelandic Cup',
    'Inde': 'Super Cup',
    'Indonésie': 'Piala Indonesia',
    'Iran': 'Hazfi Cup',
    'Irlande': 'FAI Cup',
    'Israël': 'Israel State Cup',
    'Japon': "Emperor's Cup",
    'Kazakhstan': 'Kazakhstan Cup',
    'Malaisie': 'Malaysia FA Cup',
    'Mexique': 'Copa MX',
    'Maroc': 'Coupe du Trône',
    'Nigeria': 'Nigerian FA Cup',
    'Norvège': 'Norwegian Cup',
    'Paraguay': 'Copa Paraguay',
    'Pérou': 'Copa Perú',
    'Qatar': 'Emir of Qatar Cup',
    'Roumanie': 'Cupa României',
    'Russie': 'Russian Cup',
    'Saint-Marin': 'Coppa Titano',
    'Arabie saoudite': 'King Cup',
    'Écosse': 'Scottish Cup',
    'Serbie': 'Serbian Cup',
    'Slovaquie': 'Slovak Cup',
    'Slovénie': 'Slovenian Cup',
    'Afrique du Sud': 'Nedbank Cup',
    'Corée du Sud': 'Korean FA Cup',
    'Suède': 'Svenska Cupen',
    'Suisse': 'Swiss Cup',
    'Thaïlande': 'Thai FA Cup',
    'Tunisie': 'Tunisian Cup',
    'Ukraine': 'Ukrainian Cup',
    'Émirats arabes unis': "UAE President's Cup",
    'États-Unis': 'US Open Cup',
    'Uruguay': 'Copa Uruguay',
    'Venezuela': 'Copa Venezuela'
  };

  function slug(value) {
    return String(value || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  function forCountry(country) {
    const existing = Object.values(CUPS).find(cup => cup.country === country);
    if (existing) return existing;
    if (!country) return null;
    return {
      id: 'cup-' + slug(country),
      name: EXTRA_CUPS[country] || ('Coupe nationale · ' + country),
      country,
      twoLegged: [],
      finalMD: '05-20',
      finalVenue: ''
    };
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
