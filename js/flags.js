/* Drapeaux SVG (bundle classic, repris du projet) */
(function () {
  "use strict";
/* ============================================================
   Drapeaux SVG des pays jouables
   Rendu identique sur tous les systèmes (pas d'emojis).
   ============================================================ */

const FLAGS = {
  FR: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="8" height="16" fill="#0055A4"/><rect x="8" width="8" height="16" fill="#ffffff"/><rect x="16" width="8" height="16" fill="#EF4135"/>'
  },
  DE: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#000000"/><rect y="5.33" width="24" height="5.34" fill="#DD0000"/><rect y="10.66" width="24" height="5.34" fill="#FFCE00"/>'
  },
  IT: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="8" height="16" fill="#009246"/><rect x="8" width="8" height="16" fill="#ffffff"/><rect x="16" width="8" height="16" fill="#CE2B37"/>'
  },
  ES: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#AA151B"/><rect y="4" width="24" height="8" fill="#F1BF00"/>'
  },
  PT: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="9.6" height="16" fill="#046A38"/><rect x="9.6" width="14.4" height="16" fill="#DA291C"/><circle cx="9.6" cy="8" r="3.2" fill="#FFD100"/><circle cx="9.6" cy="8" r="1.7" fill="#DA291C"/>'
  },
  GB: {
    viewBox: '0 0 60 30',
    ratio: 1.5,
    shapes: '<rect width="60" height="30" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#ffffff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#ffffff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/>'
  },
  BE: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="8" height="16" fill="#000000"/><rect x="8" width="8" height="16" fill="#FDDA24"/><rect x="16" width="8" height="16" fill="#EF3340"/>'
  },
  CH: {
    viewBox: '0 0 32 32',
    ratio: 1,
    shapes: '<rect width="32" height="32" fill="#DA291C"/><rect x="13" y="6" width="6" height="20" fill="#ffffff"/><rect x="6" y="13" width="20" height="6" fill="#ffffff"/>'
  },
  JP: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#ffffff"/><circle cx="12" cy="8" r="4.2" fill="#BC002D"/>'
  },
  US: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#ffffff"/><g fill="#B22234"><rect width="24" height="1.85"/><rect y="3.7" width="24" height="1.85"/><rect y="7.4" width="24" height="1.85"/><rect y="11.1" width="24" height="1.85"/><rect y="14.8" width="24" height="1.2"/></g><rect width="10.5" height="8.6" fill="#3C3B6E"/><g fill="#ffffff"><circle cx="2" cy="2" r="0.55"/><circle cx="4.5" cy="2" r="0.55"/><circle cx="7" cy="2" r="0.55"/><circle cx="9" cy="2" r="0.55"/><circle cx="3.2" cy="4.2" r="0.55"/><circle cx="5.7" cy="4.2" r="0.55"/><circle cx="8.2" cy="4.2" r="0.55"/><circle cx="2" cy="6.4" r="0.55"/><circle cx="4.5" cy="6.4" r="0.55"/><circle cx="7" cy="6.4" r="0.55"/><circle cx="9" cy="6.4" r="0.55"/></g>'
  },
  CA: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#ffffff"/><rect width="6" height="16" fill="#D80621"/><rect x="18" width="6" height="16" fill="#D80621"/><path d="M12 3l1 3 2-1-1 3 2 1-2 1 1 3-3-1.4L12 14l0-2.4L9 13l1-3-2-1 2-1-1-3 2 1z" fill="#D80621"/>'
  },
  BR: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#009C3B"/><path d="M12 2l10 6-10 6L2 8z" fill="#FFDF00"/><circle cx="12" cy="8" r="3.4" fill="#002776"/><path d="M8.6 7.3c2 1.5 4.8 1.5 6.8 0" stroke="#ffffff" stroke-width="0.9" fill="none"/>'
  },
  SE: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#006AA7"/><rect x="7" width="3.2" height="16" fill="#FECC00"/><rect y="6.4" width="24" height="3.2" fill="#FECC00"/>'
  },
  NL: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#AE1C28"/><rect y="5.33" width="24" height="5.34" fill="#ffffff"/><rect y="10.66" width="24" height="5.34" fill="#21468B"/>'
  },
  AT: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#ED2939"/><rect y="5.33" width="24" height="5.34" fill="#ffffff"/><rect y="10.66" width="24" height="5.34" fill="#ED2939"/>'
  },
  CZ: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="8" fill="#ffffff"/><rect y="8" width="24" height="8" fill="#D7141A"/><path d="M0 0l12 8-12 8z" fill="#11457E"/>'
  },
  IE: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="8" height="16" fill="#169B62"/><rect x="8" width="8" height="16" fill="#ffffff"/><rect x="16" width="8" height="16" fill="#FF883E"/>'
  },
  DK: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#C8102E"/><rect x="7" width="3.2" height="16" fill="#ffffff"/><rect y="6.4" width="24" height="3.2" fill="#ffffff"/>'
  },
  PL: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="8" fill="#ffffff"/><rect y="8" width="24" height="8" fill="#DC143C"/>'
  },
  NO: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#BA0C2F"/><rect x="6" width="4" height="16" fill="#ffffff"/><rect y="6" width="24" height="4" fill="#ffffff"/><rect x="7" width="2" height="16" fill="#00205B"/><rect y="7" width="24" height="2" fill="#00205B"/>'
  },
  FI: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#ffffff"/><rect x="7" width="4" height="16" fill="#002F6C"/><rect y="6" width="24" height="4" fill="#002F6C"/>'
  },
  GR: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#0D5EAF"/><g fill="#ffffff"><rect y="1.78" width="24" height="1.78"/><rect y="5.34" width="24" height="1.78"/><rect y="8.9" width="24" height="1.78"/><rect y="12.46" width="24" height="1.78"/></g><rect width="10.5" height="8.9" fill="#0D5EAF"/><rect x="4.5" width="1.8" height="8.9" fill="#ffffff"/><rect y="3.55" width="10.5" height="1.8" fill="#ffffff"/>'
  },
  RO: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="8" height="16" fill="#002B7F"/><rect x="8" width="8" height="16" fill="#FCD116"/><rect x="16" width="8" height="16" fill="#CE1126"/>'
  },
  HU: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#CE2939"/><rect y="5.33" width="24" height="5.34" fill="#ffffff"/><rect y="10.66" width="24" height="5.34" fill="#477050"/>'
  },
  HR: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#FF0000"/><rect y="5.33" width="24" height="5.34" fill="#ffffff"/><rect y="10.66" width="24" height="5.34" fill="#171796"/><g><rect x="9" y="4" width="6" height="6" fill="#ffffff"/><g fill="#FF0000"><rect x="9" y="4" width="2" height="2"/><rect x="13" y="4" width="2" height="2"/><rect x="11" y="6" width="2" height="2"/><rect x="9" y="8" width="2" height="2"/><rect x="13" y="8" width="2" height="2"/></g></g>'
  },
  RS: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#C6363C"/><rect y="5.33" width="24" height="5.34" fill="#0C4076"/><rect y="10.66" width="24" height="5.34" fill="#ffffff"/><g><rect x="9" y="4" width="6" height="7" rx="0.6" fill="#EDB92E"/><rect x="10.2" y="5.2" width="3.6" height="4.6" fill="#C6363C"/></g>'
  },
  BG: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#ffffff"/><rect y="5.33" width="24" height="5.34" fill="#00966E"/><rect y="10.66" width="24" height="5.34" fill="#D62612"/>'
  },
  BA: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#002F6C"/><path d="M8 0H24V16z" fill="#FECB00"/><g fill="#ffffff"><circle cx="9" cy="1" r="0.7"/><circle cx="11" cy="3" r="0.7"/><circle cx="13" cy="5" r="0.7"/><circle cx="15" cy="7" r="0.7"/><circle cx="17" cy="9" r="0.7"/><circle cx="19" cy="11" r="0.7"/><circle cx="21" cy="13" r="0.7"/></g>'
  },
  SI: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#ffffff"/><rect y="5.33" width="24" height="5.34" fill="#005DA4"/><rect y="10.66" width="24" height="5.34" fill="#ED1C24"/><g><rect x="9" y="4" width="6" height="7" fill="#005DA4" stroke="#ffffff" stroke-width="0.5"/><rect x="11" y="6" width="2" height="3" fill="#ED1C24"/></g>'
  },
  AL: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#E41E20"/><path d="M12 4c-1 0-1.5.8-1.5 1.5 0 .6.3 1 .7 1.3L9 8l1 1-1.5 1.5L10 12l-1 2 1.5-.5.5 1.5 1-2 1 2 .5-1.5L15 14l-1-2 1.5-1.5L14 9l1-1-2.2-1.2c.4-.3.7-.7.7-1.3C13.5 4.8 13 4 12 4z" fill="#000000"/>'
  },
  MK: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#D20000"/><g fill="#FFE600"><circle cx="12" cy="8" r="2.2"/><path d="M12 0l1.5 5h-3zM12 16l1.5-5h-3zM0 8l5 1.5v-3zM24 8l-5 1.5v-3zM3 2l4.5 3.5-2.2 2.2zM21 14l-4.5-3.5 2.2-2.2zM21 2l-4.5 3.5 2.2 2.2zM3 14l4.5-3.5-2.2-2.2z"/></g>'
  },
  ME: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#C40308"/><rect x="1" y="1" width="22" height="14" fill="none" stroke="#D4AF3A" stroke-width="0.8"/><path d="M12 4l1 1.5h1.8l-1.4 1.1.5 1.7L12 7.3l-1.9 1 .5-1.7-1.4-1.1H11z" fill="#D4AF3A"/><path d="M9 9h6l-1 4h-4z" fill="#D4AF3A"/>'
  },
  EE: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#0072CE"/><rect y="5.33" width="24" height="5.34" fill="#000000"/><rect y="10.66" width="24" height="5.34" fill="#ffffff"/>'
  },
  LV: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="6.4" fill="#9E3039"/><rect y="6.4" width="24" height="3.2" fill="#ffffff"/><rect y="9.6" width="24" height="6.4" fill="#9E3039"/>'
  },
  LT: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#FDB913"/><rect y="5.33" width="24" height="5.34" fill="#006A44"/><rect y="10.66" width="24" height="5.34" fill="#C1272D"/>'
  },
  SK: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#ffffff"/><rect y="5.33" width="24" height="5.34" fill="#0B4EA2"/><rect y="10.66" width="24" height="5.34" fill="#EE1C25"/><g><rect x="8.5" y="4" width="7" height="7" rx="1" fill="#EE1C25" stroke="#ffffff" stroke-width="0.5"/><path d="M10 7h4M12 5.2v5" stroke="#ffffff" stroke-width="0.8"/></g>'
  },
  UA: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="8" fill="#0057B7"/><rect y="8" width="24" height="8" fill="#FFD700"/>'
  },
  MD: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="8" height="16" fill="#0046AE"/><rect x="8" width="8" height="16" fill="#FFD200"/><rect x="16" width="8" height="16" fill="#CC092F"/><g><rect x="10" y="5" width="4" height="6" fill="#CC092F" stroke="#FFD200" stroke-width="0.4"/><path d="M11 6.5h2M12 5.5v4" stroke="#FFD200" stroke-width="0.6"/></g>'
  },
  BY: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="10.66" fill="#C8313E"/><rect y="10.66" width="24" height="5.34" fill="#4AA657"/><g fill="#ffffff"><rect x="1" y="1" width="1.2" height="14"/><rect x="3.5" y="1" width="1.2" height="14"/><path d="M1 3l2.5 2L1 7l2.5 2L1 11l2.5 2" stroke="#ffffff" stroke-width="0.8" fill="none"/></g>'
  },
  IS: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#02529C"/><rect x="6" width="4" height="16" fill="#ffffff"/><rect y="6" width="24" height="4" fill="#ffffff"/><rect x="7" width="2" height="16" fill="#DC1E35"/><rect y="7" width="24" height="2" fill="#DC1E35"/>'
  },
  LU: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#ED2939"/><rect y="5.33" width="24" height="5.34" fill="#ffffff"/><rect y="10.66" width="24" height="5.34" fill="#00A1DE"/>'
  },
  MT: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="12" height="16" fill="#ffffff"/><rect x="12" width="12" height="16" fill="#CF142B"/><g><rect x="2" y="2" width="5" height="5" fill="#ffffff" stroke="#CF142B" stroke-width="0.6"/><path d="M4.5 3v3M3 4.5h3" stroke="#CF142B" stroke-width="0.6"/></g>'
  },
  CY: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#ffffff"/><path d="M9 7l3-2 3 2-1 4h-4z" fill="#D57800"/><path d="M6 11c1 1 2 1.5 3 1.5M18 11c-1 1-2 1.5-3 1.5" stroke="#4E5B31" stroke-width="0.7" fill="none"/>'
  },
  KR: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#ffffff"/><circle cx="12" cy="8" r="4" fill="#CD2E3A"/><path d="M12 4a4 4 0 0 0 0 8 2 2 0 0 1 0-4 2 2 0 0 0 0-4z" fill="#0047A0"/><g fill="#0f172a"><rect x="3" y="3" width="4" height="1.1" transform="rotate(-33 5 3.5)"/><rect x="3" y="5" width="4" height="1.1" transform="rotate(-33 5 5.5)"/><rect x="17" y="11" width="4" height="1.1" transform="rotate(-33 19 11.5)"/><rect x="17" y="13" width="4" height="1.1" transform="rotate(-33 19 13.5)"/></g>'
  },
  RU: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="5.34" fill="#ffffff"/><rect y="5.33" width="24" height="5.34" fill="#0039A6"/><rect y="10.66" width="24" height="5.34" fill="#D52B1E"/>'
  },
  AU: {
    viewBox: '0 0 24 16',
    ratio: 1.5,
    shapes: '<rect width="24" height="16" fill="#012169"/><g transform="scale(0.4)"><rect width="60" height="30" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#ffffff" stroke-width="6"/><path d="M30 0v30M0 15h60" stroke="#ffffff" stroke-width="8"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="5"/></g><g fill="#ffffff"><circle cx="6" cy="12" r="0.8"/><circle cx="17" cy="4" r="0.8"/><circle cx="20" cy="8" r="0.8"/><circle cx="17" cy="12" r="0.8"/><circle cx="20" cy="14" r="0.7"/></g>'
},
  TR: {
    ratio: 1.5,
    viewBox: '0 0 1200 800',
    shapes: '<rect width="1200" height="800" fill="#e30a17"/><circle cx="425" cy="400" r="230" fill="#fff"/><circle cx="470" cy="400" r="185" fill="#e30a17"/><polygon points="625,400 647,458 708,458 658,494 677,553 625,517 573,553 592,494 542,458 603,458" fill="#fff"/>'
  },
};

const COUNTRY_CODES = {
  'France': 'FR',
  'Allemagne': 'DE',
  'Italie': 'IT',
  'Espagne': 'ES',
  'Royaume-Uni': 'GB',
  'Angleterre': 'GB',
  'Écosse': 'GB',
  'Japon': 'JP',
  'États-Unis': 'US',
  'Brésil': 'BR',
  'Canada': 'CA',
  'Suède': 'SE',
  'Pays-Bas': 'NL',
  'Autriche': 'AT',
  'Tchéquie': 'CZ',
  'République tchèque': 'CZ',
  'Irlande': 'IE',
  'Danemark': 'DK',
  'Pologne': 'PL',
  'Turquie': 'TR',
  'Belgique': 'BE',
  'Norvège': 'NO',
  'Finlande': 'FI',
  'Grèce': 'GR',
  'Roumanie': 'RO',
  'Hongrie': 'HU',
  'Croatie': 'HR',
  'Serbie': 'RS',
  'Bulgarie': 'BG',
  'Bosnie-Herzégovine': 'BA',
  'Slovénie': 'SI',
  'Albanie': 'AL',
  'Macédoine du Nord': 'MK',
  'Monténégro': 'ME',
  'Estonie': 'EE',
  'Lettonie': 'LV',
  'Lituanie': 'LT',
  'Slovaquie': 'SK',
  'Ukraine': 'UA',
  'Moldavie': 'MD',
  'Biélorussie': 'BY',
  'Islande': 'IS',
  'Luxembourg': 'LU',
  'Malte': 'MT',
  'Chypre': 'CY',
  'Suisse': 'CH',
  'Corée du Sud': 'KR',
  'Russie': 'RU',
  'Australie': 'AU'

};function countryCodeFromName(name) {
  return COUNTRY_CODES[String(name || '').trim()] || '';
}function countryFlagSVG(code, height = 28) {
  const flag = FLAGS[code] || FLAGS.FR;
  const width = Math.round(height * flag.ratio);
  return `<svg class="country-flag-svg" width="${width}" height="${height}" viewBox="${flag.viewBox}" aria-hidden="true" focusable="false">${flag.shapes}</svg>`;
}


  window.EFM = window.EFM || {};
  window.EFM.flags = { FLAGS, COUNTRY_CODES, countryCodeFromName, countryFlagSVG };
})();
