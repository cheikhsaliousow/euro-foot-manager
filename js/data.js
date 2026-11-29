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
      size: clubs.length,
      clubs
    };
  }

  const REAL = (window.EFM && window.EFM.real) || { LEAGUES: [] };
  const LEAGUE_LIST = REAL.LEAGUES.map(legacyLeague);
  const LEAGUE_BY_ID = {};
  LEAGUE_LIST.forEach(l => { LEAGUE_BY_ID[l.id] = l; });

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

  function activeLeagueOf() { return activeLeague; }

  function findClub(id) {
    for (let i = 0; i < LEAGUE_LIST.length; i += 1) {
      const club = LEAGUE_LIST[i].clubs.find(c => c.id === id);
      if (club) return club;
    }
    return CLUB_BY_ID[id] || null;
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

  const FOREIGN_POOL = ['BR', 'MA', 'SN', 'NG', 'ENG', 'ES', 'PT', 'FR', 'DE', 'NL', 'IT'];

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
    RS: 'Serbie', ENG: 'Angleterre', BR: 'Brésil', AF: 'Afrique', TR: 'Turquie'
  };

  function hashString(value) {
    let h = 2166136261;
    const text = String(value);
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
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

  function ensureProfile(p) {
    if (!p) return p;
    if (!p.detail) p.detail = DETAIL_BY_POS[p.pos] || p.pos;
    if (!p.nationality) p.nationality = NAT_NAMES[p.nat] || p.nat;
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
    return p;
  }

  function buildPlayer(r, club, index, pos, overall, usedNames) {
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

    const nat = r() < 0.62 ? localNat : pick(r, FOREIGN_POOL);
    const pool = NAMES[nat] || NAMES.EN;
    let first = pick(r, pool.first);
    let last = pick(r, pool.last);
    let fullName = first + ' ' + last;
    let guard = 0;
    while (used.has(fullName) && guard++ < 60) {
      first = pick(r, pool.first);
      last = pick(r, pool.last);
      fullName = first + ' ' + last;
    }
    used.add(fullName);
    const name = fullName;
    const cat = POS_CAT[pos];
    const age = rnd(r, 18, 35);

    const attr = (bonus) => clamp(overall + bonus + rnd(r, -5, 5), 30, 95);
    const attrs = {
      pace: attr(cat === 'ATT' ? 7 : cat === 'DEF' ? -2 : 1),
      shoot: attr(cat === 'ATT' ? 8 : cat === 'MIL' ? 1 : -10),
      pass: attr(cat === 'MIL' ? 7 : cat === 'ATT' ? 1 : -6),
      dribble: attr(cat === 'ATT' ? 6 : cat === 'MIL' ? 2 : -5),
      defend: attr(cat === 'DEF' ? 8 : cat === 'MIL' ? 2 : -12),
      physical: attr(cat === 'DEF' ? 7 : cat === 'ATT' ? 3 : 2),
      // gardien
      reflexes: pos === 'GK' ? clamp(overall + rnd(r, -3, 5), 40, 95) : 20,
      handling: pos === 'GK' ? clamp(overall + rnd(r, -5, 4), 40, 95) : 20
    };

    const value = Math.round(Math.pow(Math.max(0, overall - 51), 2.38) * 4200 + rnd(r, 0, 60000));
    const wage = Math.round((value * 0.00042 + Math.pow(Math.max(0, overall - 50), 2) * 7) / 500) * 500;
    const potential = age <= 22 ? clamp(overall + rnd(r, 3, 11), overall, 92)
      : age <= 26 ? clamp(overall + rnd(r, 1, 5), overall, 90)
      : overall;

    const detail = DETAIL_BY_POS[pos] || pos;
    const attributes = buildAttributes(clamp(overall, 45, 90), detail, r);
    const height = detail === 'GK' ? 188 + rnd(r, 0, 10) : 172 + rnd(r, 0, 18);
    const weight = Math.round(height - 100 + (r() - 0.5) * 8);
    const foot = r() > 0.74 ? 'Gauche' : 'Droit';
    const nationality = NAT_NAMES[nat] || nat;

    return {
      id: club.id + '-' + index,
      clubId: club.id,
      first, last,
      name: first + ' ' + last,
      nat,
      pos,
      posCat: cat,
      age,
      overall: clamp(overall, 45, 90),
      potential,
      attrs,
      detail,
      nationality,
      attributes,
      height,
      weight,
      foot,
      value,
      wage,
      contract: rnd(r, 1, 4),
      form: rnd(r, 52, 82),
      morale: rnd(r, 58, 90),
      fitness: rnd(r, 86, 100),
      shirt: 0,
      goals: 0, assists: 0, apps: 0, ratingSum: 0,
      injury: 0
    };
  }

  function buildSquad(club, seed, usedNames) {
    const r = makeRng(seed);
    const players = [];
    let index = 0;
    const base = club.rating;

    // Les titulaires sont générés en premier (meilleure note),
    // puis les remplaçants, pour un effectif réaliste.
    SQUAD_TEMPLATE.forEach((pos, i) => {
      const rank = i / SQUAD_TEMPLATE.length;
      const overall = clamp(base + 6 - rank * 15 + rnd(r, -2, 2), 48, 90);
      players.push(buildPlayer(r, club, index++, pos, overall, usedNames));
    });

    // Tri par note décroissante puis numéros de maillot
    players.sort((a, b) => b.overall - a.overall);
    const used = new Set();
    players.forEach((p) => {
      if (p.pos === 'GK') {
        const gkNum = [1, 12, 30].find(n => !used.has(n));
        p.shirt = gkNum || 1;
      } else {
        let n = rnd(r, 2, 29);
        let guard = 0;
        while (used.has(n) && guard++ < 60) n = rnd(r, 2, 29);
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
    CLUBS, CLUB_BY_ID, LEAGUES: LEAGUE_LIST, LEAGUE_BY_ID, setActiveLeague, activeLeagueOf, leagueClubs, findClub,
    NAMES, POSITIONS, POS_CAT, NAT_FLAGS, ROLE_NAMES, FORMATIONS,
    makeRng, rnd, pick, generateWorld, buildSquad, ensureProfile, buildAttributes,
    money, moneyFull, posCategory, ovrClass
  };
})();
