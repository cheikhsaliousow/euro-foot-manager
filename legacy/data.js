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

  /* ── Les 12 clubs ───────────────────────────────────────── */
  const CLUBS = [
    { id: 'valmy',      name: 'Olympique de Valmy',   short: 'VAL', city: 'Lyon',       country: 'France',   flag: '🇫🇷', c1: '#1d4ed8', c2: '#ffffff', rating: 80, budget: 15000000, stadium: 48000, ticket: 38 },
    { id: 'alcazar',    name: 'Real Alcázar',         short: 'ALC', city: 'Séville',    country: 'Espagne',  flag: '🇪🇸', c1: '#c9a227', c2: '#ffffff', rating: 79, budget: 13500000, stadium: 52000, ticket: 36 },
    { id: 'lombardia',  name: 'AC Lombardia',         short: 'LOM', city: 'Milan',      country: 'Italie',   flag: '🇮🇹', c1: '#b91c1c', c2: '#0f172a', rating: 78, budget: 12000000, stadium: 61000, ticket: 34 },
    { id: 'rheinstadt', name: 'FC Rheinstadt',        short: 'RHE', city: 'Cologne',    country: 'Allemagne',flag: '🇩🇪', c1: '#facc15', c2: '#111827', rating: 77, budget: 11000000, stadium: 50000, ticket: 33 },
    { id: 'douro',      name: 'Atlético Douro',       short: 'DOU', city: 'Porto',      country: 'Portugal', flag: '🇵🇹', c1: '#15803d', c2: '#ffffff', rating: 75, budget: 8200000,  stadium: 42000, ticket: 29 },
    { id: 'amstel',     name: 'Amstel Rovers',        short: 'AMS', city: 'Amsterdam',  country: 'Pays-Bas', flag: '🇳🇱', c1: '#ea580c', c2: '#ffffff', rating: 73, budget: 6600000,  stadium: 39000, ticket: 27 },
    { id: 'meuse',      name: 'Royal Meuse',          short: 'MEU', city: 'Liège',      country: 'Belgique', flag: '🇧🇪', c1: '#111827', c2: '#facc15', rating: 71, budget: 5200000,  stadium: 30000, ticket: 25 },
    { id: 'nordvik',    name: 'AFC Nordvik',          short: 'NOR', city: 'Copenhague', country: 'Danemark', flag: '🇩🇰', c1: '#0284c7', c2: '#ffffff', rating: 70, budget: 4600000,  stadium: 26000, ticket: 24 },
    { id: 'krakow',     name: 'Kraków United',        short: 'KRA', city: 'Cracovie',   country: 'Pologne',  flag: '🇵🇱', c1: '#dc2626', c2: '#ffffff', rating: 68, budget: 3600000,  stadium: 24000, ticket: 20 },
    { id: 'panellinios',name: 'Panellinios Athènes',  short: 'PAN', city: 'Athènes',    country: 'Grèce',    flag: '🇬🇷', c1: '#1e40af', c2: '#93c5fd', rating: 66, budget: 3000000,  stadium: 21000, ticket: 18 },
    { id: 'beograd',    name: 'Beograd 1921',         short: 'BEO', city: 'Belgrade',   country: 'Serbie',   flag: '🇷🇸', c1: '#7f1d1d', c2: '#d1d5db', rating: 64, budget: 2200000,  stadium: 19000, ticket: 15 },
    { id: 'caledonia',  name: 'Caledonia FC',         short: 'CAL', city: 'Édimbourg',  country: 'Écosse',   flag: '🏴', c1: '#166534', c2: '#f8fafc', rating: 62, budget: 1600000,  stadium: 17000, ticket: 14 }
  ];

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
    AF: { first: ['Ibrahim','Moussa','Amadou','Youssef','Karim','Ismaël','Cheikh','Adama','Souleymane','Ousmane'], last: ['Diallo','Traoré','Koné','Camara','Touré','Keita','Diop','Ndiaye','Cissé','Coulibaly'] }
  };

  const FOREIGN_POOL = ['BR', 'AF', 'ENG', 'ES', 'PT', 'FR', 'DE', 'NL', 'IT'];

  /* ── Postes ─────────────────────────────────────────────── */
  const POSITIONS = ['GK','DC','DD','DG','MDF','MC','MOC','AD','AG','BU'];
  const POS_CAT = { GK: 'GK', DC: 'DEF', DD: 'DEF', DG: 'DEF', MDF: 'MIL', MC: 'MIL', MOC: 'MIL', AD: 'ATT', AG: 'ATT', BU: 'ATT' };
  const NAT_FLAGS = { FR: '🇫🇷', ES: '🇪🇸', IT: '🇮🇹', DE: '🇩🇪', PT: '🇵🇹', NL: '🇳🇱', BE: '🇧🇪', DK: '🇩🇰', PL: '🇵🇱', GR: '🇬🇷', RS: '🇷🇸', ENG: '🏴', BR: '🇧🇷', AF: '🌍' };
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
    }
  };

  /* ── Construction d'un joueur ───────────────────────────── */
  const clamp = (v, min, max) => Math.max(min, Math.min(max, Math.round(v)));

  function buildPlayer(r, club, index, pos, overall, usedNames) {
    const used = usedNames || new Set();
    const localNat = club.flag === '🇫🇷' ? 'FR'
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
      : 'ENG';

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
  const CLUB_BY_ID = {};
  CLUBS.forEach(c => { CLUB_BY_ID[c.id] = c; });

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
    CLUBS, CLUB_BY_ID, NAMES, POSITIONS, POS_CAT, NAT_FLAGS, ROLE_NAMES, FORMATIONS,
    makeRng, rnd, pick, generateWorld, buildSquad,
    money, moneyFull, posCategory, ovrClass
  };
})();
