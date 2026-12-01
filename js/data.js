/* ============================================================
   EURO FOOT MANAGER — données statiques (clubs, noms, joueurs)
   ============================================================ */
window.EFM = window.EFM || {};

(function () {
  'use strict';

  /* ── Générateur pseudo-aléatoire déterministe ───────────── */
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = (r, min, max) => min + Math.floor(r() * (max - min + 1));
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

  /* ── Championnats européens (20 divisions, 379 clubs) ───── */
  const COUNTRY_FLAG = {
    'Angleterre': '🏴', 'Écosse': '🏴', 'Espagne': '🇪🇸', 'Italie': '🇮🇹',
    'Allemagne': '🇩🇪', 'France': '🇫🇷', 'Portugal': '🇵🇹', 'Pays-Bas': '🇳🇱',
    'Belgique': '🇧🇪', 'Turquie': '🇹🇷', 'Pologne': '🇵🇱', 'Suisse': '🇨🇭', 'Grèce': '🇬🇷'
  };

  const KITS = [
    ['#1d4ed8', '#ffffff'], ['#b91c1c', '#0f172a'], ['#15803d', '#ffffff'],
    ['#facc15', '#111827'], ['#0f172a', '#f8fafc'], ['#ea580c', '#ffffff'],
    ['#7c3aed', '#ffffff'], ['#0891b2', '#0f172a'], ['#be123c', '#ffffff'],
    ['#4d7c0f', '#ffffff'], ['#1e3a8a', '#93c5fd'], ['#c2410c', '#111827']
  ];

  /* Écussons réels fournis pour certains clubs. */
  const CLUB_LOGOS = Object.assign({
    en2: 'assets/clubs/arsenall.png',
    fr1: 'assets/clubs/auxerre.png',
    fr10: 'assets/clubs/marseille.png',
    fr12: 'assets/clubs/psg.png',
    fr13: 'assets/clubs/lens.png'
  }, (window.EFM && window.EFM.clubLogos) || {});

  function shortOfClub(name) {
    const clean = name
      .replace(/\b(FC|CF|AC|AS|SC|SK|AFC|CD|UD|SV|VfB|VfL|TSG|FSV|BK|IF|FK|CS|US|RC|RCD|CA|SS|SSC|SSV|1\.)$/gi, ' ')
      .replace(/[^\p{L}\s]/gu, ' ')
      .trim();
    const words = clean.split(/\s+/).filter(Boolean);
    const strip = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (words.length >= 2) {
      const initials = (words[0][0] + words[1][0] + (words[2] ? words[2][0] : '')).toUpperCase();
      if (initials.length >= 3) return strip(initials);
    }
    const longest = words.slice().sort((a, b) => b.length - a.length)[0] || name;
    return strip(longest).slice(0, 3).toUpperCase();
  }

  function legacyLeague(league, index) {
    const flag = COUNTRY_FLAG[league.country] || '🏳️';
    const clubs = league.clubs.map((club, i) => {
      const kit = KITS[(index * 3 + i) % KITS.length];
      return {
        id: club.id,
        name: club.name,
        short: shortOfClub(club.name),
        city: club.city,
        country: club.country,
        flag,
        c1: kit[0],
        c2: kit[1],
        rating: club.strength,
        budget: Math.round(club.budgetM * 1000000),
        stadium: club.capacity || 15000,
        stadiumName: club.stadium || (club.city + ' Arena'),
        ticket: Math.round(12 + club.strength / 5),
        logo: CLUB_LOGOS[club.id] || null,
        leagueId: league.id,
        leagueName: league.name
      };
    });
    return {
      id: league.id,
      name: league.name,
      country: league.country,
      code: league.code,
      division: league.division,
      continent: 'EU',
      format: 'round_robin',
      groupBase: '',
      size: clubs.length,
      clubs
    };
  }

  /* Ligues FootLord absentes du monde EFM d'origine : 71 championnats,
     1 114 clubs, métadonnées seulement (les effectifs sont chargés à la
     demande depuis la base compacte). */
  function legacyExternalLeague(league) {
    const flag = COUNTRY_FLAG[league.country] || '🏳️';
    const clubs = (league.clubs || []).map(c => {
      const strength = Math.max(40, Math.min(92, Math.round(Number(c.strength) || 55)));
      return {
        id: c.id,
        name: c.name,
        short: c.short || shortOfClub(c.name),
        city: league.country,
        country: league.country,
        flag,
        nat: league.nat || undefined,
        c1: c.c1 || '#1e293b',
        c2: c.c2 || '#f8fafc',
        rating: strength,
        budget: Math.round((Number(c.budgetM) || 5) * 1000000),
        stadium: Math.max(1000, Number(c.capacity) || 15000),
        stadiumName: c.stadiumName || (c.name + ' Stadium'),
        ticket: Math.round(12 + strength / 5),
        logo: null,
        leagueId: league.id,
        leagueName: league.name,
        flTeamId: Number(c.flTeamId) || 0
      };
    });
    return {
      id: league.id,
      name: league.name,
      country: league.country,
      code: league.code || 'XX',
      division: Number(league.division) || 1,
      continent: league.continent || 'EU',
      format: league.format || 'round_robin',
      groupBase: league.groupBase || '',
      size: clubs.length,
      clubs
    };
  }

  const REAL = (window.EFM && window.EFM.real) || { LEAGUES: [] };
  const FL_WORLD = (window.EFM && window.EFM.footlordWorld) || {};
  const FL_CLUB_MAP = FL_WORLD.clubMap || {};
  const LEAGUE_LIST = REAL.LEAGUES.map(legacyLeague)
    .concat((FL_WORLD.leagues || []).map(legacyExternalLeague));
  const FL_CLUB_NAMES = FL_WORLD.clubNames || {};
  LEAGUE_LIST.forEach(league => {
    league.clubs.forEach(club => {
      const realName = FL_CLUB_NAMES[club.id];
      if (realName && realName !== club.name) {
        club.name = realName;
        club.short = shortOfClub(realName);
      }
    });
  });
  const LEAGUE_BY_ID = {};
  LEAGUE_LIST.forEach(l => { LEAGUE_BY_ID[l.id] = l; });
  const ALL_CLUB_BY_ID = {};
  LEAGUE_LIST.forEach(l => l.clubs.forEach(c => { ALL_CLUB_BY_ID[c.id] = c; }));

  const CLUBS = [];
  const CLUB_BY_ID = {};
  let activeLeague = LEAGUE_LIST.find(l => l.id === 'fr') || LEAGUE_LIST[0];

  function setActiveLeague(id) {
    const league = LEAGUE_BY_ID[id] || LEAGUE_LIST[0];
    if (!league) return null;
    activeLeague = league;
    CLUBS.length = 0;
    Object.keys(CLUB_BY_ID).forEach(key => { delete CLUB_BY_ID[key]; });
    league.clubs.forEach(club => {
      CLUBS.push(club);
      CLUB_BY_ID[club.id] = club;
    });
    return league;
  }

  /* Composition dynamique : la montée/descente change les clubs d'une
     division sans modifier les données statiques du pack. */
  function setActiveClubs(id, clubIds) {
    const league = LEAGUE_BY_ID[id] || activeLeague;
    if (!league) return null;
    const clubs = (clubIds || [])
      .map(cid => ALL_CLUB_BY_ID[cid] || null)
      .filter(Boolean);
    if (!clubs.length) return setActiveLeague(id);
    activeLeague = league;
    CLUBS.length = 0;
    Object.keys(CLUB_BY_ID).forEach(key => { delete CLUB_BY_ID[key]; });
    clubs.forEach(club => {
      CLUBS.push(club);
      CLUB_BY_ID[club.id] = club;
    });
    return league;
  }

  function activeLeagueOf() { return activeLeague; }

  function findClub(id) {
    return ALL_CLUB_BY_ID[id] || CLUB_BY_ID[id] || null;
  }

  function leagueClubs(id) {
    const league = LEAGUE_BY_ID[id] || activeLeague;
    return league ? league.clubs : [];
  }

  /* ── Noms par nationalité ───────────────────────────────── */
  const NAMES = {
    FR: { first: ['Lucas','Hugo','Théo','Enzo','Mathis','Nathan','Yanis','Rayan','Noé','Ilan'], last: ['Martin','Bernard','Dubois','Moreau','Laurent','Petit','Roux','Fournier','Girard','Lambert'] },
    ES: { first: ['Álvaro','Iker','Sergio','Pablo','Diego','Javi','Nico','Marco','Aitor','Unai'], last: ['García','Fernández','López','Ramos','Torres','Navarro','Iglesias','Molina','Ortega','Serrano'] },
    IT: { first: ['Lorenzo','Matteo','Andrea','Davide','Luca','Marco','Simone','Alessio','Federico','Giorgio'], last: ['Rossi','Bianchi','Romano','Conti','Ricci','Greco','Gallo','Fontana','Moretti','De Luca'] },
    DE: { first: ['Lukas','Jonas','Felix','Leon','Tim','Niklas','Elias','Max','Finn','Tobias'], last: ['Müller','Schmidt','Weber','Fischer','Wagner','Becker','Hoffmann','Schulz','Koch','Richter'] },
    PT: { first: ['João','Rui','Tiago','Diogo','André','Pedro','Bruno','Nuno','Gonçalo','Vasco'], last: ['Silva','Santos','Ferreira','Costa','Oliveira','Pereira','Almeida','Carvalho','Ribeiro','Matos'] },
    NL: { first: ['Daan','Sem','Luuk','Bram','Joris','Thijs','Ruben','Stijn','Sven','Kees'], last: ['de Vries','Jansen','Bakker','Visser','Smit','Meijer','Mulder','Bos','de Boer','Kuipers'] },
    BE: { first: ['Arne','Louis','Emile','Noah','Jules','Milan','Senne','Wout','Lars','Bas'], last: ['Peeters','Janssens','Maes','Willems','Claes','Goossens','Lambert','Dubois','Vermeulen','Declercq'] },
    DK: { first: ['Emil','Magnus','Frederik','Oscar','Villads','Mikkel','Jonas','Anders','Søren','Rasmus'], last: ['Nielsen','Jensen','Hansen','Pedersen','Andersen','Christensen','Larsen','Sørensen','Madsen','Kristensen'] },
    PL: { first: ['Jakub','Kamil','Piotr','Michał','Bartosz','Adam','Mateusz','Szymon','Wojtek','Tomasz'], last: ['Nowak','Kowalski','Wiśniewski','Lewandowski','Zieliński','Szymański','Wójcik','Kamiński','Kowalczyk','Zając'] },
    GR: { first: ['Giorgos','Nikos','Kostas','Dimitris','Yannis','Petros','Stavros','Alexis','Thanasis','Manolis'], last: ['Papadopoulos','Nikolaidis','Georgiou','Dimitriou','Ioannou','Vlachos','Pappas','Karas','Rallis','Sideris'] },
    RS: { first: ['Nikola','Marko','Stefan','Luka','Miloš','Dušan','Aleksa','Filip','Nemanja','Vuk'], last: ['Jovanović','Petrović','Nikolić','Marković','Đorđević','Stojanović','Ilić','Pavlović','Milovanović','Todorović'] },
    ENG: { first: ['Jack','Harry','Ollie','Callum','Reece','Mason','Toby','Lewis','Alfie','Ben'], last: ['Smith','Taylor','Brown','Wilson','Walker','Wright','Robinson','Clarke','Hall','Green'] },
    BR: { first: ['Gabriel','Rafael','Vinícius','Matheus','Caio','Bruno','Igor','Léo','Felipe','João'], last: ['Souza','Lima','Alves','Rocha','Dias','Nunes','Mendes','Barbosa','Cardoso','Teixeira'] },
    TR: { first: ['Emre','Mehmet','Kerem','Burak','Cenk','Hakan','Serdar','Umut','Arda','Okan'], last: ['Yılmaz','Kaya','Demir','Şahin','Çelik','Yıldız','Aydın','Öztürk','Arslan','Doğan'] },
    AF: { first: ['Ibrahim','Moussa','Amadou','Youssef','Karim','Ismaël','Cheikh','Adama','Souleymane','Ousmane'], last: ['Diallo','Traoré','Koné','Camara','Touré','Keita','Diop','Ndiaye','Cissé','Coulibaly'] }
  };

  const FOREIGN_POOL = ['BR', 'AR', 'PT', 'FR', 'ES', 'NL', 'BE', 'DE', 'IT', 'ENG', 'MA', 'SN', 'NG', 'EG', 'DZ', 'TN', 'HR', 'RS', 'TR', 'JP', 'KR', 'US', 'MX', 'CO', 'UY'];

  /* ── Postes ─────────────────────────────────────────────── */
  const POSITIONS = ['GK','DC','DD','DG','MDF','MC','MOC','AD','AG','BU'];
  const POS_CAT = { GK: 'GK', DC: 'DEF', DD: 'DEF', DG: 'DEF', MDF: 'MIL', MC: 'MIL', MOC: 'MIL', AD: 'ATT', AG: 'ATT', BU: 'ATT' };
  const NAT_FLAGS = { FR: '🇫🇷', ES: '🇪🇸', IT: '🇮🇹', DE: '🇩🇪', PT: '🇵🇹', NL: '🇳🇱', BE: '🇧🇪', DK: '🇩🇰', PL: '🇵🇱', GR: '🇬🇷', RS: '🇷🇸', ENG: '🏴', BR: '🇧🇷', AF: '🌍', TR: '🇹🇷' };
  const ROLE_NAMES = { GK: 'Gardien', DC: 'Défenseur central', DD: 'Latéral droit', DG: 'Latéral gauche', MDF: 'Milieu défensif', MC: 'Milieu central', MOC: 'Meneur de jeu', AD: 'Ailier droit', AG: 'Ailier gauche', BU: 'Buteur' };

  const SQUAD_TEMPLATE = ['GK','GK','GK','DC','DC','DC','DC','DD','DD','DG','DG','MDF','MDF','MC','MC','MC','MOC','AD','AG','BU','BU'];

  /* ── Formations ─────────────────────────────────────────── */
  const FORMATIONS = {
    '4-3-3': {
      label: '4-3-3', desc: 'Équilibré · jeu de possession', style: 'equilibre',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'],  x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','MD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','MG'], x: 16, y: 72 },
        { key: 'mdf', label: 'MDF', pos: ['MDF','MC','DC'], x: 50, y: 57 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 69, y: 47 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 31, y: 47 },
        { key: 'ad',  label: 'AD',  pos: ['AD','AG','MOC','BU'], x: 82, y: 26 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 17 },
        { key: 'ag',  label: 'AG',  pos: ['AG','AD','MOC','BU'], x: 18, y: 26 }
      ]
    },
    '4-4-2': {
      label: '4-4-2', desc: 'Solide · transitions rapides', style: 'equilibre',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','MD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','MG'], x: 16, y: 72 },
        { key: 'md',  label: 'MD',  pos: ['AD','MC','DD'], x: 84, y: 48 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 62, y: 50 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 38, y: 50 },
        { key: 'mg',  label: 'MG',  pos: ['AG','MC','DG'], x: 16, y: 48 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 40, y: 19 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 60, y: 19 }
      ]
    },
    '4-2-3-1': {
      label: '4-2-3-1', desc: 'Contrôle · bloc médian', style: 'possession',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','MD'], x: 84, y: 73 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 76 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 76 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','MG'], x: 16, y: 73 },
        { key: 'mdf1',label: 'MDF', pos: ['MDF','MC','DC'], x: 62, y: 59 },
        { key: 'mdf2',label: 'MDF', pos: ['MDF','MC','DC'], x: 38, y: 59 },
        { key: 'mod', label: 'MOD', pos: ['AD','MOC','MC'], x: 78, y: 36 },
        { key: 'moc', label: 'MOC', pos: ['MOC','MC','AD','AG'], x: 50, y: 35 },
        { key: 'mog', label: 'MOG', pos: ['AG','MOC','MC'], x: 22, y: 36 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 16 }
      ]
    },
    '3-5-2': {
      label: '3-5-2', desc: 'Agressif · pistons hauts', style: 'offensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 71, y: 76 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 50, y: 78 },
        { key: 'dc3', label: 'DC',  pos: ['DC','MDF'], x: 29, y: 76 },
        { key: 'dd',  label: 'PD',  pos: ['DD','AD','MC'], x: 88, y: 50 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 64, y: 50 },
        { key: 'mdf', label: 'MDF', pos: ['MDF','MC','DC'], x: 50, y: 58 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 36, y: 50 },
        { key: 'dg',  label: 'PG',  pos: ['DG','AG','MC'], x: 12, y: 50 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 41, y: 20 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 59, y: 20 }
      ]
    },
    '4-1-4-1': {
      label: '4-1-4-1', desc: 'Compact · bloc médian', style: 'defensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mdf', label: 'MDF', pos: ['MDF','MC','DC'], x: 50, y: 60 },
        { key: 'md',  label: 'MD',  pos: ['AD','MC','DD'], x: 84, y: 45 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 62, y: 47 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 38, y: 47 },
        { key: 'mg',  label: 'MG',  pos: ['AG','MC','DG'], x: 16, y: 45 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 18 }
      ]
    },
    '4-3-1-2': {
      label: '4-3-1-2', desc: 'Narrow · jeu axial', style: 'equilibre',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 66, y: 50 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 50, y: 55 },
        { key: 'mc3', label: 'MC',  pos: ['MC','MDF','MOC'], x: 34, y: 50 },
        { key: 'moc', label: 'MOC', pos: ['MOC','MC','AD','AG'], x: 50, y: 36 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 41, y: 17 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 59, y: 17 }
      ]
    },
    '4-1-2-1-2': {
      label: '4-1-2-1-2', desc: 'Losange · contrôle', style: 'possession',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mdf', label: 'MDF', pos: ['MDF','MC','DC'], x: 50, y: 60 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 68, y: 48 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 32, y: 48 },
        { key: 'moc', label: 'MOC', pos: ['MOC','MC','AD','AG'], x: 50, y: 36 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 41, y: 17 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 59, y: 17 }
      ]
    },
    '4-2-2-2': {
      label: '4-2-2-2', desc: 'Rectangle magique', style: 'equilibre',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mdf1',label: 'MDF', pos: ['MDF','MC','DC'], x: 62, y: 58 },
        { key: 'mdf2',label: 'MDF', pos: ['MDF','MC','DC'], x: 38, y: 58 },
        { key: 'ad',  label: 'AD',  pos: ['AD','MOC','MC'], x: 80, y: 36 },
        { key: 'ag',  label: 'AG',  pos: ['AG','MOC','MC'], x: 20, y: 36 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 41, y: 17 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 59, y: 17 }
      ]
    },
    '4-3-2-1': {
      label: '4-3-2-1', desc: 'Sapin · jeu axial', style: 'possession',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 66, y: 52 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 50, y: 56 },
        { key: 'mc3', label: 'MC',  pos: ['MC','MDF','MOC'], x: 34, y: 52 },
        { key: 'moc1',label: 'MOC', pos: ['MOC','MC','AD','AG'], x: 66, y: 34 },
        { key: 'moc2',label: 'MOC', pos: ['MOC','MC','AD','AG'], x: 34, y: 34 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 16 }
      ]
    },
    '4-5-1': {
      label: '4-5-1', desc: 'Bloc bas · contre', style: 'defensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'md',  label: 'MD',  pos: ['AD','MC','DD'], x: 84, y: 48 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 64, y: 50 },
        { key: 'mdf', label: 'MDF', pos: ['MDF','MC','DC'], x: 50, y: 58 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 36, y: 50 },
        { key: 'mg',  label: 'MG',  pos: ['AG','MC','DG'], x: 16, y: 48 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 17 }
      ]
    },
    '4-4-1-1': {
      label: '4-4-1-1', desc: 'Compact · appui', style: 'equilibre',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'md',  label: 'MD',  pos: ['AD','MC','DD'], x: 84, y: 50 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 62, y: 52 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 38, y: 52 },
        { key: 'mg',  label: 'MG',  pos: ['AG','MC','DG'], x: 16, y: 50 },
        { key: 'moc', label: 'MOC', pos: ['MOC','MC','BU'], x: 50, y: 34 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 17 }
      ]
    },
    '3-4-3': {
      label: '3-4-3', desc: 'Pressing · largeur', style: 'offensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 66, y: 76 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 50, y: 78 },
        { key: 'dc3', label: 'DC',  pos: ['DC','MDF'], x: 34, y: 76 },
        { key: 'dd',  label: 'PD',  pos: ['DD','AD','MC'], x: 86, y: 52 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 62, y: 50 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 38, y: 50 },
        { key: 'dg',  label: 'PG',  pos: ['DG','AG','MC'], x: 14, y: 52 },
        { key: 'ad',  label: 'AD',  pos: ['AD','AG','MOC'], x: 78, y: 28 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 16 },
        { key: 'ag',  label: 'AG',  pos: ['AG','AD','MOC'], x: 22, y: 28 }
      ]
    },
    '3-4-1-2': {
      label: '3-4-1-2', desc: 'Axial · pistons', style: 'offensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 66, y: 76 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 50, y: 78 },
        { key: 'dc3', label: 'DC',  pos: ['DC','MDF'], x: 34, y: 76 },
        { key: 'dd',  label: 'PD',  pos: ['DD','AD','MC'], x: 86, y: 54 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 62, y: 50 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 38, y: 50 },
        { key: 'dg',  label: 'PG',  pos: ['DG','AG','MC'], x: 14, y: 54 },
        { key: 'moc', label: 'MOC', pos: ['MOC','MC','BU'], x: 50, y: 35 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 41, y: 17 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 59, y: 17 }
      ]
    },
    '5-3-2': {
      label: '5-3-2', desc: 'Bloc bas · contre', style: 'defensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 66, y: 76 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 50, y: 78 },
        { key: 'dc3', label: 'DC',  pos: ['DC','MDF'], x: 34, y: 76 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 64, y: 52 },
        { key: 'mdf', label: 'MDF', pos: ['MDF','MC','DC'], x: 50, y: 58 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 36, y: 52 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 41, y: 18 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 59, y: 18 }
      ]
    },
    '5-2-2-1': {
      label: '5-2-2-1', desc: 'Compact · contre', style: 'defensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 66, y: 76 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 50, y: 78 },
        { key: 'dc3', label: 'DC',  pos: ['DC','MDF'], x: 34, y: 76 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mdf1',label: 'MDF', pos: ['MDF','MC','DC'], x: 62, y: 58 },
        { key: 'mdf2',label: 'MDF', pos: ['MDF','MC','DC'], x: 38, y: 58 },
        { key: 'moc1',label: 'MOC', pos: ['MOC','AD','MC'], x: 66, y: 36 },
        { key: 'moc2',label: 'MOC', pos: ['MOC','AG','MC'], x: 34, y: 36 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 16 }
      ]
    },
    '5-4-1': {
      label: '5-4-1', desc: 'Bloc bas · verrou', style: 'defensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 66, y: 76 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 50, y: 78 },
        { key: 'dc3', label: 'DC',  pos: ['DC','MDF'], x: 34, y: 76 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'md',  label: 'MD',  pos: ['AD','MC','DD'], x: 84, y: 48 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 62, y: 50 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 38, y: 50 },
        { key: 'mg',  label: 'MG',  pos: ['AG','MC','DG'], x: 16, y: 48 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 17 }
      ]
    },
    '4-2-4': {
      label: '4-2-4', desc: 'Offensif · largeur', style: 'offensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mdf1',label: 'MDF', pos: ['MDF','MC','DC'], x: 62, y: 58 },
        { key: 'mdf2',label: 'MDF', pos: ['MDF','MC','DC'], x: 38, y: 58 },
        { key: 'ad',  label: 'AD',  pos: ['AD','AG','MOC'], x: 82, y: 30 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 56, y: 17 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 44, y: 17 },
        { key: 'ag',  label: 'AG',  pos: ['AG','AD','MOC'], x: 18, y: 30 }
      ]
    },
    '4-2-1-3': {
      label: '4-2-1-3', desc: 'Moderne · pression', style: 'offensif',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mdf1',label: 'MDF', pos: ['MDF','MC','DC'], x: 62, y: 58 },
        { key: 'mdf2',label: 'MDF', pos: ['MDF','MC','DC'], x: 38, y: 58 },
        { key: 'moc', label: 'MOC', pos: ['MOC','MC','AD','AG'], x: 50, y: 38 },
        { key: 'ad',  label: 'AD',  pos: ['AD','AG','MOC'], x: 82, y: 25 },
        { key: 'bu',  label: 'BU',  pos: ['BU','AD','AG'], x: 50, y: 16 },
        { key: 'ag',  label: 'AG',  pos: ['AG','AD','MOC'], x: 18, y: 25 }
      ]
    },
    '3-1-4-2': {
      label: '3-1-4-2', desc: 'Contrôle · pistons', style: 'possession',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 66, y: 76 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 50, y: 78 },
        { key: 'dc3', label: 'DC',  pos: ['DC','MDF'], x: 34, y: 76 },
        { key: 'mdf', label: 'MDF', pos: ['MDF','MC','DC'], x: 50, y: 60 },
        { key: 'dd',  label: 'PD',  pos: ['DD','AD','MC'], x: 86, y: 42 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 62, y: 44 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 38, y: 44 },
        { key: 'dg',  label: 'PG',  pos: ['DG','AG','MC'], x: 14, y: 42 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 41, y: 17 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 59, y: 17 }
      ]
    },
    '4-1-3-2': {
      label: '4-1-3-2', desc: 'Axial · appui', style: 'equilibre',
      slots: [
        { key: 'gk',  label: 'GK',  pos: ['GK'], x: 50, y: 90 },
        { key: 'dd',  label: 'DD',  pos: ['DD','DC','AD'], x: 84, y: 72 },
        { key: 'dc1', label: 'DC',  pos: ['DC','MDF'], x: 62, y: 75 },
        { key: 'dc2', label: 'DC',  pos: ['DC','MDF'], x: 38, y: 75 },
        { key: 'dg',  label: 'DG',  pos: ['DG','DC','AG'], x: 16, y: 72 },
        { key: 'mdf', label: 'MDF', pos: ['MDF','MC','DC'], x: 50, y: 60 },
        { key: 'mc1', label: 'MC',  pos: ['MC','MDF','MOC'], x: 70, y: 44 },
        { key: 'moc', label: 'MOC', pos: ['MOC','MC','AD','AG'], x: 50, y: 40 },
        { key: 'mc2', label: 'MC',  pos: ['MC','MDF','MOC'], x: 30, y: 44 },
        { key: 'bu1', label: 'BU',  pos: ['BU','AD','AG'], x: 41, y: 17 },
        { key: 'bu2', label: 'BU',  pos: ['BU','AD','AG'], x: 59, y: 17 }
      ]
    }
  };

  /* ── Construction d'un joueur ───────────────────────────── */
  const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.round(v)));

  const DETAIL_BY_POS = { GK: 'GK', DC: 'CB', DD: 'RB', DG: 'LB', MDF: 'CDM', MC: 'CM', MOC: 'CAM', AD: 'RW', AG: 'LW', BU: 'ST' };
  const NAT_NAMES = {
    FR: 'France', ES: 'Espagne', IT: 'Italie', DE: 'Allemagne', PT: 'Portugal',
    NL: 'Pays-Bas', BE: 'Belgique', DK: 'Danemark', PL: 'Pologne', GR: 'Grèce',
    RS: 'Serbie', ENG: 'Angleterre', BR: 'Brésil', TR: 'Turquie',
    HR: 'Croatie', CH: 'Suisse', AT: 'Autriche', SCO: 'Écosse', UA: 'Ukraine',
    CZ: 'Tchéquie', SE: 'Suède', NO: 'Norvège', HU: 'Hongrie', RO: 'Roumanie',
    IE: 'Irlande', AR: 'Argentine', UY: 'Uruguay', CO: 'Colombie', EC: 'Équateur',
    PY: 'Paraguay', US: 'États-Unis', MX: 'Mexique', CA: 'Canada', CR: 'Costa Rica',
    PA: 'Panama', MA: 'Maroc', SN: 'Sénégal', NG: 'Nigeria', EG: 'Égypte',
    DZ: 'Algérie', TN: 'Tunisie', JP: 'Japon', KR: 'Corée du Sud', IR: 'Iran',
    AU: 'Australie', SA: 'Arabie saoudite', QA: 'Qatar', NZ: 'Nouvelle-Zélande',
    AF: 'International'
  };

  let regionNames = null;
  try { regionNames = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) { regionNames = null; }
  const nationNameCache = Object.create(null);
  function nationName(code) {
    const key = String(code || '').toUpperCase();
    if (!key) return 'International';
    if (nationNameCache[key]) return nationNameCache[key];
    let name = NAT_NAMES[key] || '';
    if (!name && regionNames) {
      try { name = regionNames.of(key) || ''; } catch (e) { name = ''; }
    }
    nationNameCache[key] = name || key;
    return nationNameCache[key];
  }

  function hashString(value) {
    let h = 2166136261;
    const text = String(value);
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* ── Archétypes de poste ────────────────────────────────── */
  const ARCHETYPES = {
    GK: { label: 'Gardien', height: [188, 199], pace: -22, shoot: -28, pass: -14, dribble: -20, defend: -8, physical: 4, reflexes: 9, handling: 8, footLeft: 0.16 },
    DC: { label: 'Défenseur central', height: [183, 196], pace: -3, shoot: -18, pass: -5, dribble: -9, defend: 10, physical: 9, footLeft: 0.22 },
    DD: { label: 'Latéral droit', height: [172, 184], pace: 8, shoot: -10, pass: 4, dribble: 3, defend: 5, physical: 0, footLeft: 0.16 },
    DG: { label: 'Latéral gauche', height: [172, 184], pace: 8, shoot: -10, pass: 4, dribble: 3, defend: 5, physical: 0, footLeft: 0.58 },
    MDF: { label: 'Milieu défensif', height: [176, 188], pace: -2, shoot: -8, pass: 7, dribble: 1, defend: 8, physical: 7, footLeft: 0.28 },
    MC: { label: 'Milieu central', height: [172, 186], pace: 0, shoot: 0, pass: 9, dribble: 6, defend: 1, physical: 2, footLeft: 0.32 },
    MOC: { label: 'Meneur de jeu', height: [168, 182], pace: 4, shoot: 5, pass: 10, dribble: 9, defend: -9, physical: -4, footLeft: 0.3 },
    AD: { label: 'Ailier droit', height: [168, 181], pace: 10, shoot: 6, pass: 3, dribble: 10, defend: -10, physical: -3, footLeft: 0.18 },
    AG: { label: 'Ailier gauche', height: [168, 181], pace: 10, shoot: 6, pass: 3, dribble: 10, defend: -10, physical: -3, footLeft: 0.55 },
    BU: { label: 'Buteur', height: [176, 191], pace: 5, shoot: 11, pass: -3, dribble: 5, defend: -12, physical: 5, footLeft: 0.24 }
  };

  const ALT_POS = {
    GK: [], DC: ['MDF'], DD: ['DG', 'AD'], DG: ['DD', 'AG'], MDF: ['MC', 'DC'],
    MC: ['MDF', 'MOC'], MOC: ['MC', 'AD', 'AG'], AD: ['AG', 'MOC'], AG: ['AD', 'MOC'], BU: ['AD', 'AG']
  };

  const TRAITS = {
    GK: ['Relance au pied', 'Sorties aériennes', 'Réflexes'],
    DC: ['Jeu de tête', 'Anticipation', 'Duel physique'],
    DD: ['Montées offensives', 'Centre', 'Vitesse'],
    DG: ['Montées offensives', 'Centre', 'Vitesse'],
    MDF: ['Récupération', 'Pressing', 'Passes courtes'],
    MC: ['Passes longues', 'Vision de jeu', 'Tempérament'],
    MOC: ['Dernière passe', 'Vision de jeu', 'Frappe de loin'],
    AD: ['Dribble', 'Vitesse', 'Centre'],
    AG: ['Dribble', 'Vitesse', 'Centre'],
    BU: ['Finition', 'Appels en profondeur', 'Jeu de tête']
  };

  function playerValue(p) {
    const overall = p.overall || 65;
    const potential = Math.max(overall, p.potential || overall);
    const age = p.age || 24;
    const contract = p.contract || 2;
    const ageFactor = age <= 20 ? 1.2 : age <= 23 ? 1.15 : age <= 26 ? 1.05 : age <= 29 ? 0.9 : age <= 32 ? 0.6 : 0.35;
    const potentialFactor = 1 + Math.max(0, potential - overall) * 0.014;
    const contractFactor = contract <= 1 ? 0.65 : contract === 2 ? 0.85 : 1;
    const base = Math.pow(Math.max(0, overall - 50), 2.4) * 2800;
    return Math.max(10000, Math.round(base * ageFactor * potentialFactor * contractFactor / 10000) * 10000);
  }

  function playerWage(p) {
    const overall = p.overall || 65;
    const value = p.value || playerValue(p);
    return Math.max(500, Math.round((value * 0.0005 + Math.pow(Math.max(0, overall - 50), 2) * 6) / 500) * 500);
  }

  function personalityLabel(p) {
    const q = p.personality || {};
    if ((q.professionalism || 10) >= 16 && (q.ambition || 10) >= 14) return 'Professionnel ambitieux';
    if ((q.leadership || 10) >= 16) return 'Leader';
    if ((q.professionalism || 10) <= 7) return 'Fantaisiste';
    if ((q.injuryProne || 5) >= 14) return 'Fragile';
    if ((q.ambition || 10) >= 16) return 'Ambitieux';
    return 'Équilibré';
  }

  function growthLabel(p) {
    const peak = p.growth ? p.growth.peak : 27;
    return peak <= 26 ? 'Précoce' : peak >= 29 ? 'Tardive' : 'Normale';
  }

  function buildAttributes(overall, detail, r) {
    const attacking = ['ST', 'LW', 'RW', 'CAM'].includes(detail);
    const defensive = ['CB', 'LB', 'RB', 'CDM'].includes(detail);
    const vary = (base, spread) => clamp(base + (r() - 0.5) * spread, 25, 99);
    return {
      technique: {
        finition: vary(overall + (attacking ? 8 : -6), 14),
        passe: vary(overall + (detail === 'CAM' || detail === 'CM' ? 7 : 0), 12),
        dribble: vary(overall + (attacking ? 6 : 0), 14),
        centre: vary(overall + (detail === 'LW' || detail === 'RW' || detail === 'LB' || detail === 'RB' ? 7 : -4), 14),
        controle: vary(overall, 12)
      },
      mental: {
        vision: vary(overall + (detail === 'CAM' ? 8 : 0), 14),
        decision: vary(overall, 14),
        sang_froid: vary(overall + (attacking ? 4 : 0), 14),
        agressivite: vary(overall + (defensive ? 8 : -4), 16),
        placement: vary(overall + (defensive ? 6 : 0), 12)
      },
      physique: {
        vitesse: vary(overall + (attacking ? 6 : 0), 16),
        endurance: vary(overall, 14),
        force: vary(overall + (defensive ? 6 : -2), 16),
        detente: vary(overall + (detail === 'GK' || detail === 'CB' ? 6 : 0), 16)
      },
      gardien: detail === 'GK' ? {
        reflexe: vary(overall + 4, 12),
        plongeon: vary(overall, 14),
        main: vary(overall, 12),
        relance: vary(overall - 6, 16)
      } : null
    };
  }

  /* ── Rôles et familiarité (modèle FootLord) ─────────────── */
  const ROLE_KEYS = ['GK', 'CD', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'];
  const POS_TO_ROLE = {
    GK: 'GK', DC: 'CD', DD: 'RB', DG: 'LB', MDF: 'CDM', MC: 'CM', MOC: 'CAM',
    AD: 'RW', AG: 'LW', BU: 'ST', MD: 'RW', MG: 'LW', MOD: 'RW', MOG: 'LW',
    PD: 'RB', PG: 'LB'
  };
  const SLOT_ROLE = {
    GK: 'GK', DC: 'CD', DD: 'RB', DG: 'LB', MDF: 'CDM', MC: 'CM', MOC: 'CAM',
    AD: 'RW', AG: 'LW', BU: 'ST', MD: 'RW', MG: 'LW', MOD: 'RW', MOG: 'LW',
    PD: 'RB', PG: 'LB'
  };
  const ROLE_WEIGHTS = {
    CD: [10, 2, 1, 2, 7, 5],
    LB: [8, 3, 1, 8, 7, 5], RB: [8, 3, 1, 8, 7, 5],
    CDM: [6, 10, 4, 1, 4, 5],
    CM: [5, 10, 5, 3, 6, 5],
    CAM: [3, 9, 7, 4, 3, 5],
    LM: [2, 7, 5, 10, 2, 5], RM: [2, 7, 5, 10, 2, 5],
    LW: [1, 7, 7, 10, 2, 5], RW: [1, 7, 7, 10, 2, 5],
    ST: [1, 5, 10, 6, 6, 5]
  };
  const FAMILIARITY = [0.10, 0.175, 0.25, 0.325, 0.40, 0.55, 0.70, 0.80, 0.90, 0.95, 1.00];
  const POSITION_ROLE_BASE = {
    GK: { GK: 10 },
    DC: { CD: 10, CDM: 6, RB: 2, LB: 2, CM: 2 },
    DD: { RB: 10, RM: 7, LB: 6, CDM: 5, CM: 4, RW: 5 },
    DG: { LB: 10, LM: 7, RB: 6, CDM: 5, CM: 4, LW: 5 },
    MDF: { CDM: 10, CM: 8, CD: 6, CAM: 5, RB: 4, LB: 4 },
    MC: { CM: 10, CDM: 8, CAM: 8, RM: 6, LM: 6, CD: 4, ST: 3 },
    MOC: { CAM: 10, CM: 8, RW: 7, LW: 7, RM: 7, LM: 7, ST: 6, CDM: 4 },
    AD: { RW: 10, RM: 8, LW: 7, ST: 6, CAM: 6, LM: 6 },
    AG: { LW: 10, LM: 8, RW: 7, ST: 6, CAM: 6, RM: 6 },
    BU: { ST: 10, RW: 7, LW: 7, CAM: 6, CM: 4 }
  };

  function playerSkills(p) {
    const a = p.attributes || {};
    const tech = a.technique || {};
    const mental = a.mental || {};
    const physical = a.physique || {};
    const keeper = a.gardien || {};
    const raw = p.attrs || {};
    if (p.skills && p.skillsVersion === 2) {
      return {
        DEF: Number(p.skills.DEF) || 0,
        PAS: Number(p.skills.PAS) || 0,
        SHO: Number(p.skills.SHO) || 0,
        PAC: Number(p.skills.PAC) || 0,
        PHY: Number(p.skills.PHY) || 0,
        MEN: Number(p.skills.MEN) || 0,
        GKP: Number(p.skills.GKP) || 0
      };
    }
    const avg = (obj) => {
      const vals = Object.values(obj || {}).filter(v => typeof v === 'number');
      return vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : 0;
    };
    return {
      DEF: Math.round(((mental.placement || raw.defend || 0) + (physical.force || raw.physical || 0)) / 2),
      PAS: tech.passe ?? raw.pass ?? 0,
      SHO: tech.finition ?? raw.shoot ?? 0,
      PAC: physical.vitesse ?? raw.pace ?? 0,
      PHY: Math.round(((physical.force || raw.physical || 0) + (physical.endurance || 0) + (physical.detente || 0)) / 3),
      MEN: avg(mental),
      GKP: p.pos === 'GK' ? (avg(keeper) || Math.round(((raw.reflexes || 0) + (raw.handling || 0)) / 2)) : 0
    };
  }

  function ensureRoleLevels(p) {
    if (!p) return p;
    if (p.rolesLevel && p.rolesLevelVersion === 2) return p;
    const r = makeRng(hashString(String(p.id || p.name || 'x') + ':roles'));
    const levels = {};
    ROLE_KEYS.forEach(role => { levels[role] = 0; });
    const primary = POS_TO_ROLE[p.pos] || 'CM';
    const base = POSITION_ROLE_BASE[p.pos] || POSITION_ROLE_BASE.MC;
    Object.keys(base).forEach(role => { levels[role] = Math.max(levels[role], base[role]); });
    levels[primary] = 10;
    (p.altPos || []).forEach(pos => {
      const role = POS_TO_ROLE[pos];
      if (role) levels[role] = Math.max(levels[role], 8);
    });
    ROLE_KEYS.forEach(role => {
      if (role === primary || levels[role] >= 8) return;
      if (levels[role] > 0 && r() < 0.55) levels[role] = clamp(levels[role] + (r() < 0.5 ? -1 : 1), 0, 9);
    });
    p.rolesLevel = levels;
    p.rolesLevelVersion = 2;
    return p;
  }

  function slotRole(slot) {
    if (!slot) return 'CM';
    const first = (slot.pos || [])[0] || slot.label || 'MC';
    return SLOT_ROLE[first] || SLOT_ROLE[slot.label] || 'CM';
  }

  function roleRating(p, role) {
    if (!p) return 0;
    ensureRoleLevels(p);
    const level = p.rolesLevel && p.rolesLevel[role] != null ? p.rolesLevel[role] : 0;
    const fam = FAMILIARITY[Math.max(0, Math.min(10, level))] || 0.10;
    if (role === 'GK') return Math.round((playerSkills(p).GKP || 0) * fam);
    const weights = ROLE_WEIGHTS[role];
    if (!weights) return 0;
    const s = playerSkills(p);
    const vals = [s.DEF, s.PAS, s.SHO, s.PAC, s.PHY, s.MEN];
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const score = weights.reduce((sum, w, i) => sum + w * vals[i], 0) / totalWeight;
    return Math.round(score * fam);
  }

  function ensureProfile(p) {
    if (!p) return p;
    if (!p.detail) p.detail = DETAIL_BY_POS[p.pos] || p.pos;
    if (NAT_NAMES[p.nat]) p.nationality = NAT_NAMES[p.nat];
    else if (!p.nationality) p.nationality = p.nat;
    if (!p.attributes) {
      p.attributes = buildAttributes(p.overall || 65, p.detail, makeRng(hashString(p.id)));
    }
    if (!p.height) {
      const hr = makeRng(hashString(p.id + ':size'));
      p.height = p.detail === 'GK' ? 188 + rnd(hr, 0, 10) : 172 + rnd(hr, 0, 18);
      p.weight = Math.round(p.height - 100 + (hr() - 0.5) * 8);
      p.foot = hr() > 0.74 ? 'Gauche' : 'Droit';
    }
    if (!p.foot) p.foot = 'Droit';
    if (!p.personality) {
      const pr = makeRng(hashString(p.id + ':pers'));
      p.personality = {
        professionalism: rnd(pr, 6, 19),
        ambition: rnd(pr, 5, 19),
        consistency: rnd(pr, 5, 19),
        injuryProne: rnd(pr, 1, 14),
        leadership: rnd(pr, 3, 18)
      };
    }
    if (!p.growth) {
      const gr = makeRng(hashString(p.id + ':growth'));
      const peakBase = p.pos === 'GK' ? 30 : p.pos === 'DC' ? 29 : p.pos === 'MDF' ? 28 : 27;
      p.growth = { peak: clamp(peakBase + rnd(gr, -2, 2), 24, 32), rate: 0.75 + gr() * 0.5 };
    }
    if (!p.altPos) {
      const ar = makeRng(hashString(p.id + ':alt'));
      const alts = (ALT_POS[p.pos] || []).filter(x => x !== p.pos);
      p.altPos = alts.length && ar() < 0.55 ? [alts[Math.floor(ar() * alts.length)]] : [];
    }
    if (!p.traits) {
      const tr = makeRng(hashString(p.id + ':trait'));
      const pool = (TRAITS[p.pos] || []).slice();
      p.traits = [];
      const count = 1 + (tr() < 0.35 ? 1 : 0);
      for (let i = 0; i < count && pool.length; i += 1) {
        p.traits.push(pool.splice(Math.floor(tr() * pool.length), 1)[0]);
      }
    }
    if (p.potential == null) p.potential = Math.max(p.overall || 65, (p.overall || 65) + (p.age <= 22 ? 6 : 0));
    if (!p.value) p.value = playerValue(p);
    if (!p.wage) p.wage = playerWage(p);
    ensureRoleLevels(p);
    return p;
  }

  function buildPlayer(r, club, index, pos, overall, usedNames, options) {
    const opts = options || {};
    const used = usedNames || new Set();
    const localNat = club.nat || (club.flag === '🇫🇷' ? 'FR'
      : club.flag === '🇪🇸' ? 'ES'
      : club.flag === '🇮🇹' ? 'IT'
      : club.flag === '🇩🇪' ? 'DE'
      : club.flag === '🇵🇹' ? 'PT'
      : club.flag === '🇳🇱' ? 'NL'
      : club.flag === '🇧🇪' ? 'BE'
      : club.flag === '🇩🇰' ? 'DK'
      : club.flag === '🇵🇱' ? 'PL'
      : club.flag === '🇬🇷' ? 'GR'
      : club.flag === '🇷🇸' ? 'RS'
      : 'ENG');

    const foreignChance = opts.foreignChance != null ? opts.foreignChance : 0.35;
    const nat = opts.nat || (r() < (1 - foreignChance) ? localNat : pick(r, FOREIGN_POOL));
    const pool = NAMES[nat] || NAMES.ENG || NAMES.FR;
    let first = pick(r, pool.first);
    let last = pick(r, pool.last);
    let fullName = first + ' ' + last;
    let guard = 0;
    while (used.has(fullName) && guard++ < 80) {
      first = pick(r, pool.first);
      last = pick(r, pool.last);
      fullName = first + ' ' + last;
    }
    used.add(fullName);

    const cat = POS_CAT[pos] || 'MIL';
    const youth = opts.youth != null ? !!opts.youth : r() < 0.14;
    const age = opts.age != null ? opts.age : (youth ? rnd(r, 16, 19) : (r() < 0.18 ? rnd(r, 30, 34) : rnd(r, 19, 29)));
    const arch = ARCHETYPES[pos] || ARCHETYPES.MC;
    const gk = pos === 'GK';

    const attrs = {
      pace: gk ? rnd(r, 20, 42) : clamp(overall + (arch.pace || 0) + rnd(r, -5, 5), 20, 95),
      shoot: gk ? rnd(r, 15, 35) : clamp(overall + (arch.shoot || 0) + rnd(r, -5, 5), 20, 95),
      pass: gk ? rnd(r, 30, 55) : clamp(overall + (arch.pass || 0) + rnd(r, -5, 5), 20, 95),
      dribble: gk ? rnd(r, 20, 45) : clamp(overall + (arch.dribble || 0) + rnd(r, -5, 5), 20, 95),
      defend: gk ? rnd(r, 20, 40) : clamp(overall + (arch.defend || 0) + rnd(r, -5, 5), 20, 95),
      physical: clamp(overall + (arch.physical || 0) + rnd(r, -5, 5), 20, 95),
      reflexes: gk ? clamp(overall + (arch.reflexes || 0) + rnd(r, -4, 4), 40, 95) : 20,
      handling: gk ? clamp(overall + (arch.handling || 0) + rnd(r, -4, 4), 40, 95) : 20
    };

    const potential = opts.potential != null
      ? clamp(opts.potential, overall, 96)
      : clamp(overall + (age <= 18 ? rnd(r, 10, 22) : age <= 21 ? rnd(r, 6, 15) : age <= 24 ? rnd(r, 2, 8) : age <= 27 ? rnd(r, 0, 4) : 0), overall, 95);

    const personality = {
      professionalism: rnd(r, 6, 19),
      ambition: rnd(r, 5, 19),
      consistency: rnd(r, 5, 19),
      injuryProne: rnd(r, 1, 14),
      leadership: rnd(r, 3, 18)
    };

    const peakBase = pos === 'GK' ? 30 : pos === 'DC' ? 29 : pos === 'MDF' ? 28 : 27;
    const growth = {
      peak: clamp(peakBase + rnd(r, -2, 2), 24, 32),
      rate: 0.75 + r() * 0.5
    };

    const detail = DETAIL_BY_POS[pos] || pos;
    const attributes = buildAttributes(clamp(overall, 45, 92), detail, r);
    const height = rnd(r, arch.height[0], arch.height[1]);
    const weight = Math.round(height - 100 + (r() - 0.5) * 9);
    const foot = r() < (arch.footLeft || 0.2) ? 'Gauche' : 'Droit';
    const alts = (ALT_POS[pos] || []).filter(x => x !== pos);
    const altPos = alts.length && r() < 0.55 ? [alts[Math.floor(r() * alts.length)]] : [];
    const traitPool = (TRAITS[pos] || []).slice();
    const traits = [];
    const traitCount = 1 + (r() < 0.35 ? 1 : 0);
    for (let i = 0; i < traitCount && traitPool.length; i += 1) {
      traits.push(traitPool.splice(Math.floor(r() * traitPool.length), 1)[0]);
    }

    const contract = youth ? rnd(r, 1, 3) : rnd(r, 1, 4);
    const player = {
      id: club.id + '-' + index,
      clubId: club.id,
      first, last,
      name: first + ' ' + last,
      nat,
      nationality: NAT_NAMES[nat] || nat,
      pos,
      posCat: cat,
      detail,
      altPos,
      age,
      overall: clamp(overall, 40, 95),
      potential,
      attrs,
      attributes,
      height,
      weight,
      foot,
      value: 0,
      wage: 0,
      contract,
      personality,
      growth,
      traits,
      youth,
      form: rnd(r, 52, 82),
      morale: rnd(r, 58, 90),
      fitness: rnd(r, 86, 100),
      shirt: 0,
      goals: 0, assists: 0, apps: 0, ratingSum: 0,
      injury: 0
    };
    player.value = playerValue(player);
    player.wage = playerWage(player);
    ensureRoleLevels(player);
    return player;
  }

  const ROSTER_PLAN = [
    ['GK', 3], ['DC', 4], ['DD', 2], ['DG', 2], ['MDF', 2],
    ['MC', 3], ['MOC', 2], ['AD', 2], ['AG', 2], ['BU', 2]
  ];

  /* ── Base réelle FootLord ──────────────────────────────── */
  function footlordRowToRaw(row) {
    const age = clamp(Number(row.a) || 24, 16, 40);
    const overall = clamp(Number(row.o) || 40, 40, 95);
    const bonus = age <= 18 ? 12 : age <= 21 ? 8 : age <= 24 ? 4 : age <= 27 ? 2 : 0;
    return {
      id: Number(row.id),
      n: row.n || 'Joueur',
      a: age,
      p: POS_CAT[row.p] ? row.p : 'MC',
      o: overall,
      po: Math.min(95, overall + bonus),
      nat: row.nat || 'AF',
      nationality: nationName(row.nat),
      c: clamp(Number(row.c) || 2, 1, 5),
      h: clamp(Number(row.h) || 180, 155, 210),
      f: row.f === 1 || row.f === 'Gauche' ? 'Gauche' : row.f === 2 || row.f === 'Ambidextre' ? 'Ambidextre' : 'Droit',
      alt: []
    };
  }

  function footlordSquadIndex() {
    if (window.__efmFlSquads) return window.__efmFlSquads;
    const ids = window.FOOTLORD_TEAM_IDS || [];
    const teamIndex = new Map();
    for (let i = 0; i < ids.length; i += 1) teamIndex.set(Number(ids[i]), i);
    const byTeam = new Map();
    const rows = window.FOOTLORD_ALL || [];
    for (const row of rows) {
      if (row._ti === undefined) continue;
      if (!byTeam.has(row._ti)) byTeam.set(row._ti, []);
      byTeam.get(row._ti).push(row);
    }
    window.__efmFlSquads = { teamIndex, byTeam, cache: new Map() };
    return window.__efmFlSquads;
  }

  function footlordSquadFor(clubId) {
    const club = findClub(clubId);
    const flTeamId = Number((club && club.flTeamId) || FL_CLUB_MAP[clubId] || 0);
    if (!flTeamId || !window.FOOTLORD_ALL || !window.FOOTLORD_ALL.length) return null;
    const index = footlordSquadIndex();
    const team = index.teamIndex.get(flTeamId);
    if (team === undefined) return null;
    let raw = index.cache.get(team);
    if (!raw) {
      raw = (index.byTeam.get(team) || []).map(footlordRowToRaw);
      index.cache.set(team, raw);
    }
    return raw.length ? raw : null;
  }

  /* ── Index mondial par nationalité (sélections) ──────────── */
  let _flRows = null;
  let _flByNation = null;
  const _flNamePools = new Map();

  function footlordRows() {
    if (_flRows) return _flRows;
    const raw = window.FOOTLORD_ALL;
    if (!raw || !raw.length) return [];
    if (!Array.isArray(raw[0])) {
      _flRows = raw;
      raw.forEach(row => { if (!row._pn) row._pn = nationName(row.nat); });
      return _flRows;
    }
    const teams = window.FOOTLORD_TEAMS || [];
    const leagues = window.FOOTLORD_LEAGUES || [];
    _flRows = raw.map(r => {
      const league = leagues[r[7]] || [];
      return {
        id: r[0],
        n: r[1],
        a: r[2],
        nat: r[3],
        p: r[4],
        o: r[5],
        t: teams[r[6]] || '',
        _ti: r[6],
        l: league[1] || '',
        lg: league[0] || '',
        c: r[8],
        h: r[9],
        f: r[10],
        _pn: nationName(r[3])
      };
    });
    window.FOOTLORD_ALL = _flRows;
    return _flRows;
  }

  function footlordRowsByNation() {
    const allRows = footlordRows();
    if (_flByNation && (_flByNation.size || allRows.length === 0)) return _flByNation;
    const map = new Map();
    allRows.forEach(row => {
      if (!row.nat) return;
      if (!map.has(row.nat)) map.set(row.nat, []);
      map.get(row.nat).push(row);
    });
    map.forEach(rows => {
      rows.sort((a, b) => (b.o || 0) - (a.o || 0) || (a.a || 0) - (b.a || 0));
    });
    _flNamePools.clear();
    _flByNation = map;
    return map;
  }

  function footlordNamePools(code) {
    if (_flNamePools.has(code)) return _flNamePools.get(code);
    const first = new Set();
    const last = new Set();
    const rows = footlordRowsByNation().get(code) || [];
    rows.forEach(row => {
      const parts = String(row.n || '').trim().split(/\s+/).filter(Boolean);
      if (parts.length > 1) {
        first.add(parts[0]);
        last.add(parts.slice(1).join(' '));
      } else if (parts.length === 1) {
        last.add(parts[0]);
      }
    });
    const pool = { first: Array.from(first), last: Array.from(last) };
    _flNamePools.set(code, pool);
    return pool;
  }

  function splitFullName(fullName) {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return { first: '', last: parts[0] || '' };
    return { first: parts[0], last: parts.slice(1).join(' ') };
  }

  function buildFootlordPlayer(club, raw, index) {
    const pos = POS_CAT[raw.p] ? raw.p : 'MC';
    const cat = POS_CAT[pos] || 'MIL';
    const overall = clamp(Number(raw.o) || 40, 40, 95);
    const age = clamp(Number(raw.a) || 24, 16, 40);
    const name = splitFullName(raw.n);
    const r = makeRng((hashString('fl-' + raw.id + '-' + index) ^ 0x9e3779b9) >>> 0);
    const arch = ARCHETYPES[pos] || ARCHETYPES.MC;
    const gk = pos === 'GK';

    const attrs = {
      pace: gk ? rnd(r, 20, 42) : clamp(overall + (arch.pace || 0) + rnd(r, -5, 5), 20, 95),
      shoot: gk ? rnd(r, 15, 35) : clamp(overall + (arch.shoot || 0) + rnd(r, -5, 5), 20, 95),
      pass: gk ? rnd(r, 30, 55) : clamp(overall + (arch.pass || 0) + rnd(r, -5, 5), 20, 95),
      dribble: gk ? rnd(r, 20, 45) : clamp(overall + (arch.dribble || 0) + rnd(r, -5, 5), 20, 95),
      defend: gk ? rnd(r, 20, 40) : clamp(overall + (arch.defend || 0) + rnd(r, -5, 5), 20, 95),
      physical: clamp(overall + (arch.physical || 0) + rnd(r, -5, 5), 20, 95),
      reflexes: gk ? clamp(overall + (arch.reflexes || 0) + rnd(r, -4, 4), 40, 95) : 20,
      handling: gk ? clamp(overall + (arch.handling || 0) + rnd(r, -4, 4), 40, 95) : 20
    };

    const potential = clamp(Number(raw.po) || overall, overall, 95);
    const personality = {
      professionalism: rnd(r, 6, 19),
      ambition: rnd(r, 5, 19),
      consistency: rnd(r, 5, 19),
      injuryProne: rnd(r, 1, 14),
      leadership: rnd(r, 3, 18)
    };
    const peakBase = pos === 'GK' ? 30 : pos === 'DC' ? 29 : pos === 'MDF' ? 28 : 27;
    const growth = {
      peak: clamp(peakBase + rnd(r, -2, 2), 24, 32),
      rate: 0.75 + r() * 0.5
    };
    const detail = DETAIL_BY_POS[pos] || pos;
    const attributes = buildAttributes(clamp(overall, 45, 92), detail, r);
    const height = clamp(Number(raw.h) || rnd(r, arch.height[0], arch.height[1]), 155, 210);
    const weight = Math.round(height - 100 + (r() - 0.5) * 9);
    const foot = raw.f === 'Gauche' ? 'Gauche' : raw.f === 'Ambidextre' ? 'Ambidextre' : 'Droit';
    const altPos = (raw.alt || []).map(p => POS_CAT[p] ? p : null).filter(Boolean).filter(p => p !== pos).slice(0, 2);
    const traitPool = (TRAITS[pos] || []).slice();
    const traits = [];
    const traitCount = 1 + (r() < 0.35 ? 1 : 0);
    for (let i = 0; i < traitCount && traitPool.length; i += 1) {
      traits.push(traitPool.splice(Math.floor(r() * traitPool.length), 1)[0]);
    }

    const player = {
      id: club.id + '-fl-' + raw.id,
      clubId: club.id,
      first: name.first,
      last: name.last,
      name: raw.n,
      nat: raw.nat || 'AF',
      nationality: raw.nationality || NAT_NAMES[raw.nat] || raw.nat || 'International',
      pos,
      posCat: cat,
      detail,
      altPos,
      age,
      overall,
      potential,
      attrs,
      attributes,
      height,
      weight,
      foot,
      value: 0,
      wage: 0,
      contract: clamp(Number(raw.c) || 2, 1, 5),
      personality,
      growth,
      traits,
      youth: age <= 19,
      form: rnd(r, 52, 82),
      morale: rnd(r, 58, 90),
      fitness: rnd(r, 86, 100),
      shirt: 0,
      goals: 0, assists: 0, apps: 0, ratingSum: 0,
      injury: 0
    };
    player.value = playerValue(player);
    player.wage = playerWage(player);
    ensureRoleLevels(player);
    return player;
  }

  function buildExternalPlayer(row) {
    const raw = footlordRowToRaw(row);
    const player = buildFootlordPlayer({ id: '__scout__' }, raw, 0);
    player.clubId = '__scout__';
    player.foreignClub = row.t || '';
    player.foreignLeague = row.l || '';
    player.foreignLeagueId = row.lg || '';
    return player;
  }

  function buildFootlordSquad(club, rawList, usedNames) {
    const players = rawList.map((raw, i) => buildFootlordPlayer(club, raw, i));
    const used = new Set();
    const r = makeRng(hashString('shirts-' + club.id));
    players.sort((a, b) => b.overall - a.overall || a.age - b.age);
    if (usedNames) players.forEach(p => usedNames.add(p.name));
    if (players.length > 25) {
      const reserve = players.slice(25);
      players.splice(25);
      if (players.filter(p => p.posCat === 'GK').length < 2) {
        const extraGk = reserve.find(p => p.posCat === 'GK');
        if (extraGk) players[players.length - 1] = extraGk;
      }
    }

    /* Certains clubs du pack n'ont qu'un gardien ou 4 milieux.
       On complète avec de jeunes joueurs, sans dépasser 25. */
    const mins = { GK: 2, DEF: 5, MIL: 5, ATT: 3 };
    const fillPos = { GK: 'GK', DEF: 'DC', MIL: 'MC', ATT: 'BU' };
    const countCats = () => {
      const c = { GK: 0, DEF: 0, MIL: 0, ATT: 0 };
      for (const p of players) c[p.posCat]++;
      return c;
    };
    let missing = [];
    let cats = countCats();
    for (const key of Object.keys(mins)) {
      for (let i = cats[key]; i < mins[key]; i += 1) missing.push(key);
    }
    while (missing.length && players.length + missing.length > 25) {
      cats = countCats();
      let idx = -1;
      for (let i = players.length - 1; i >= 0; i -= 1) {
        const p = players[i];
        if (cats[p.posCat] > mins[p.posCat]) { idx = i; break; }
      }
      if (idx < 0) idx = players.length - 1;
      players.splice(idx, 1);
    }
    missing.forEach((key, i) => {
      const pos = fillPos[key];
      const overall = clamp(52 + rnd(r, 0, 12), 50, 66);
      const age = rnd(r, 18, 21);
      const p = buildPlayer(r, club, 1000 + i, pos, overall, usedNames, {
        age,
        potential: clamp(overall + rnd(r, 6, 14), overall, 80),
        youth: true
      });
      p.clubId = club.id;
      players.push(p);
    });

    players.forEach((p) => {
      if (p.pos === 'GK') {
        const gkNum = [1, 12, 30].find(n => !used.has(n));
        p.shirt = gkNum || 1;
      } else {
        let n = rnd(r, 2, 29);
        let guard = 0;
        while (used.has(n) && guard++ < 80) n = rnd(r, 2, 29);
        p.shirt = n;
      }
      used.add(p.shirt);
      if (usedNames) usedNames.add(p.name);
    });
    return players;
  }

  function buildSquad(club, seed, usedNames) {
    const real = footlordSquadFor(club.id);
    if (real && real.length >= 18) return buildFootlordSquad(club, real, usedNames);

    const r = makeRng(seed);
    const positions = [];
    ROSTER_PLAN.forEach(item => {
      for (let i = 0; i < item[1]; i += 1) positions.push(item[0]);
    });
    const base = club.rating;
    const isNation = String(club.id).indexOf('nt-') === 0;
    const players = positions.map((pos, i) => {
      const rank = i / positions.length;
      const youth = !isNation && r() < 0.16;
      const age = isNation ? rnd(r, 21, 33) : (youth ? rnd(r, 16, 19) : (i < 11 ? rnd(r, 24, 30) : rnd(r, 20, 29)));
      let overall = clamp(base + 6 - rank * 14 + rnd(r, -2, 2), 46, 90);
      if (youth) overall = clamp(overall - rnd(r, 5, 11), 42, 70);
      const potential = youth ? clamp(overall + rnd(r, 12, 22), overall, 93) : undefined;
      return buildPlayer(r, club, i, pos, overall, usedNames, { age, potential, youth, foreignChance: isNation ? 0 : 0.35 });
    });

    players.sort((a, b) => b.overall - a.overall);
    const used = new Set();
    players.forEach((p) => {
      if (p.pos === 'GK') {
        const gkNum = [1, 12, 30].find(n => !used.has(n));
        p.shirt = gkNum || 1;
      } else {
        let n = rnd(r, 2, 29);
        let guard = 0;
        while (used.has(n) && guard++ < 80) n = rnd(r, 2, 29);
        p.shirt = n;
      }
      used.add(p.shirt);
    });
    return players;
  }

  /* ── Génération du monde ────────────────────────────────── */
  setActiveLeague(activeLeague ? activeLeague.id : 'fr');

  function generateWorld(seed) {
    const all = [];
    const usedNames = new Set();
    CLUBS.forEach((club, i) => {
      all.push(...buildSquad(club, (seed || 2026) * 31 + i * 977, usedNames));
    });
    return { clubs: CLUBS, players: all };
  }

  /* ── Helpers d'affichage ────────────────────────────────── */
  function money(v) {
    const n = Math.round(v || 0);
    const a = Math.abs(n);
    if (a >= 1000000) return (n / 1000000).toFixed(a >= 10000000 ? 0 : 1).replace('.', ',') + ' M€';
    if (a >= 1000) return Math.round(n / 1000) + ' k€';
    return n + ' €';
  }
  function moneyFull(v) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v || 0);
  }
  function posCategory(pos) { return POS_CAT[pos] || 'MIL'; }
  function ovrClass(o) { return o >= 80 ? 'ovr--elite' : o >= 72 ? 'ovr--good' : o >= 64 ? 'ovr--ok' : 'ovr--low'; }

  window.EFM.data = {
    CLUBS, CLUB_BY_ID, LEAGUES: LEAGUE_LIST, LEAGUE_BY_ID, setActiveLeague, setActiveClubs, activeLeagueOf, leagueClubs, findClub,
    NAMES, NAT_NAMES, nationName, FOREIGN_POOL, POSITIONS, POS_CAT, NAT_FLAGS, ROLE_NAMES, FORMATIONS,
    makeRng, rnd, pick, generateWorld, buildSquad, buildPlayer, buildExternalPlayer, footlordSquadFor, footlordRows, footlordRowsByNation, footlordNamePools, ensureProfile, buildAttributes, ROLE_KEYS, POS_TO_ROLE, slotRole, ensureRoleLevels, roleRating, playerSkills, ROLE_WEIGHTS, FAMILIARITY,
    playerValue, playerWage, personalityLabel, growthLabel, ARCHETYPES, ROSTER_PLAN,
    money, moneyFull, posCategory, ovrClass
  };
})();
