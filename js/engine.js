/* ============================================================
   EURO FOOT MANAGER — moteur de jeu
   État, calendrier, simulation de match, transferts, finances.
   ============================================================ */
(function () {
  'use strict';

  const D = window.EFM.data;
  const FL = window.EFM.fl;
  const SAVE_KEY = 'efm.save.v1';
  const ROUNDS = 22; /* conservé pour compatibilité */

  function roundsFor(size) {
    const n = Math.max(2, size || 2);
    return (n % 2 === 0 ? n - 1 : n) * 2;
  }

  function roundsOf(state) {
    if (!state) return ROUNDS;
    if (state.rounds) return state.rounds;
    const max = Array.isArray(state.fixtures)
      ? state.fixtures.reduce((m, f) => Math.max(m, f.round || 0), 0)
      : 0;
    return max || ROUNDS;
  }

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const round = (v) => Math.round(v);
  const ordPos = (n) => (n === 1 ? '1er' : n + 'e');
  const ordPlace = (n) => (n === 1 ? '1re' : n + 'e');
  const uid = () => Math.random().toString(36).slice(2, 10);

  /* ── Objectifs du président ─────────────────────────────── */
  function objectiveFor(club) {
    const rank = D.CLUBS.slice().sort((a, b) => b.rating - a.rating).findIndex(c => c.id === club.id) + 1;
    const size = D.CLUBS.length;
    const top = Math.max(3, Math.min(6, Math.round(size * 0.25)));
    const keep = size - Math.max(3, Math.round(size * 0.2));
    if (rank <= 3) return { rank, target: top, label: 'Podium', text: 'Terminer sur le podium du championnat.' };
    if (rank <= Math.ceil(size / 2)) return { rank, target: top + 2, label: 'Top ' + (top + 2), text: 'Terminer dans la première moitié du championnat.' };
    return { rank, target: keep, label: 'Maintien', text: 'Assurer le maintien et éviter la zone rouge.' };
  }

  /* ── Calendrier (aller-retour, méthode du cercle) ───────── */
  function buildFixtures(clubIds, seed) {
    const rng = D.makeRng(seed || 4242);
    const teams = clubIds.slice();
    for (let i = teams.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [teams[i], teams[j]] = [teams[j], teams[i]];
    }
    if (teams.length % 2 === 1) teams.push('__bye__');
    const n = teams.length;
    const arr = teams.slice();
    const first = [];
    for (let r = 0; r < n - 1; r++) {
      const pairs = [];
      for (let i = 0; i < n / 2; i++) {
        let home = arr[i], away = arr[n - 1 - i];
        if (home === '__bye__' || away === '__bye__') continue;
        if ((r + i) % 2 === 1) { const t = home; home = away; away = t; }
        pairs.push({ home, away });
      }
      first.push(pairs);
      arr.splice(1, 0, arr.pop());
    }
    const fixtures = [];
    let id = 0;
    first.forEach((pairs, r) => {
      pairs.forEach(p => fixtures.push({ id: ++id, round: r + 1, home: p.home, away: p.away, hg: null, ag: null, played: false }));
    });
    first.forEach((pairs, r) => {
      pairs.forEach(p => fixtures.push({ id: ++id, round: n + r, home: p.away, away: p.home, hg: null, ag: null, played: false }));
    });
    return fixtures;
  }

  /* ── Nouvelle carrière ──────────────────────────────────── */
  function findClubAnywhere(clubId) {
    for (let i = 0; i < D.LEAGUES.length; i++) {
      const league = D.LEAGUES[i];
      const club = league.clubs.find(c => c.id === clubId);
      if (club) return { league, club };
    }
    return null;
  }

  function newGame(managerName, clubId, leagueId, profile) {
    const found = findClubAnywhere(clubId);
    const league = (leagueId && D.LEAGUE_BY_ID[leagueId]) || (found && found.league) || D.LEAGUES[0];
    D.setActiveLeague(league.id);
    const club = league.clubs.find(c => c.id === clubId) || league.clubs[0];
    if (!club) throw new Error('Club inconnu');
    const prof = profile || {};
    const formation = D.FORMATIONS[prof.formation] ? prof.formation : '4-3-3';
    const style = ['offensif', 'defensif', 'equilibre'].indexOf(prof.style) >= 0 ? prof.style : 'equilibre';
    const world = D.generateWorld(2026);
    const state = {
      version: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      manager: (managerName || 'Alex Moreau').trim().slice(0, 28),
      managerNat: prof.nationality || 'FR',
      managerAge: Math.max(25, Math.min(75, Number(prof.age) || 40)),
      managerStyle: style,
      clubId: club.id,
      leagueId: league.id,
      leagueName: league.name,
      rounds: roundsFor(league.clubs.length),
      season: 2026,
      round: 0,
      date: '2026-07-01',
      marketVersion: 5,
      seasonOver: false,
      budget: club.budget,
      morale: 72,
      board: 64,
      reputation: club.rating,
      players: world.players,
      fixtures: buildFixtures(D.CLUBS.map(c => c.id), 2026),
      tactics: { formation: formation, mentality: style },
      lineup: [],
      lineupSeason: 2026,
      captain: null,
      bench: [],
      ticketPrice: club.ticket,
      sponsor: null,
      sponsors: {},
      sponsorOffers: [],
      sponsorCycle: null,
      sponsorOfferVersion: 3,
      clubSponsors: {},
      mail: [],
      offers: [],
      negotiations: {},
      settings: { autoSubs: false },
      training: { focus: 'attaque', intensity: 'normal', usedRound: -1, sessions: 0, plans: {} },
      facilities: { stade: 1, entrainement: 1, formation: 1, medical: 1, boutique: 1, media: 1 },
      market: [],
      news: [],
      transactions: [],
      history: [],
      lastResult: null,
      objective: objectiveFor(club),
      stats: { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0 }
    };

    /* Effectifs de l'autre division du pays pour la coupe nationale */
    const countryName = club.country;
    const otherClubs = [];
    D.LEAGUES.forEach(l => {
      if (l.country === countryName && l.id !== league.id) otherClubs.push(...l.clubs);
    });
    const usedNames = new Set(state.players.map(p => p.name));
    otherClubs.forEach((otherClub, index) => {
      state.players.push(...D.buildSquad(otherClub, (2026 * 313 + index * 977 + otherClub.id.length) >>> 0, usedNames));
    });

    repairGenericNationalities(state);
    state.divisionsCountry = league.country;
    state.divisions = {};
    D.LEAGUES.filter(l => l.country === league.country).forEach(l => {
      state.divisions[l.id] = l.clubs.map(c => c.id);
    });
    state.nextPlayerSerial = 100000;
    state.splitPhase = (league.format || '') === 'apertura_clausura' ? 'apertura' : null;
    state.lineup = autoLineup(state, clubId);
    state.captain = pickCaptain(state);
    state.bench = autoBench(state, 7);
    state.sponsorCycle = state.season;
    state.sponsorOfferVersion = 3;
    state.sponsorOffers = generateSponsorOffers(state);
    generateClubSponsors(state);
    syncSponsorMail(state);
    runAiTransfers(state);
    state.market = generateMarket(state);
    ensureWageBudget(state);
    state.saleOffers = {};
    state.cups = createAllCups(state);
    state.cup = state.cups[userCupId(state)] || createCup(state);
    state.europe = createEurope(state);
    state.europa = createEuropa(state);
    initContinentalState(state);
    state.caf = createClubContinental(state, 'caf');
    state.libertadores = createClubContinental(state, 'libertadores');
    state.afc = createClubContinental(state, 'afc');
    state.concacaf = createClubContinental(state, 'concacaf');
    state.nations = createNations(state);
    state.euro = createEuro(state);
    state.worldCup = createWorldCup(state);
    state.afcon = createContinental(state, 'afcon');
    state.copa = createContinental(state, 'copa');
    state.asianCup = createContinental(state, 'asian');
    state.calendar = buildSeasonCalendar(state, state.season, state.rounds);
    ensurePlayerMarketFields(state);
    state.__lastOfferTick = state.date;
    state.__lastFinanceMonth = state.date.slice(0, 7);
    state.lastTrainingDate = state.date;
    ensureStructures(state);
    ensureStaffState(state);
    initUserAcademy(state);
    ensurePreseasonFriendlies(state);
    ensureManagerCareer(state);
    ensureInjuryFields(state);
    ensureTactics(state);
    ensureMoraleState(state);
    ensureSquadRoles(state);
    ensureSocial(state);
    processOffers(state);

    addNews(state, 'Bienvenue sur le banc !',
      'Les clés du club vous sont confiées pour la saison ' + seasonLabel(state) + '. Votre objectif : ' + state.objective.text.toLowerCase(), 'info');
    addNews(state, 'Le mercato est ouvert',
      'Votre cellule de recrutement a identifié plusieurs joueurs disponibles. Direction l\'onglet Transferts pour renforcer l\'effectif.', 'info');

    return state;
  }

  function seasonLabel(state) {
    return state.season + '-' + String((state.season + 1) % 100).padStart(2, '0');
  }

  /* ── Accès aux données ──────────────────────────────────── */
  function playerById(state, id) { return state.players.find(p => p.id === id) || null; }
  function squadOf(state, clubId) {
    return state.players.filter(p => p.clubId === (clubId || state.clubId) && !p.academy);
  }
  function academyPlayers(state, clubId) {
    return state.players.filter(p => p.clubId === (clubId || state.clubId) && p.academy);
  }
  function promoteAcademy(state, pid) {
    const p = playerById(state, pid);
    if (!p || !p.academy) return { error: 'Joueur introuvable dans le centre de formation.' };
    if (squadOf(state).length >= 25) return { error: 'Effectif complet : libérez une place avant de promouvoir un jeune.' };
    p.academy = false;
    p.youth = (p.age || 18) <= 19;
    p.contract = Math.max(2, p.contract || 0);
    p.settlingFactor = 0.9;
    p.joinedSeason = state.season;
    p.wage = D.playerWage(p);
    addNews(state, 'Jeune promu', p.name + ' rejoint l\'équipe première. Il a signé un contrat de ' + p.contract + ' saisons.', 'good');
    return { ok: true, player: p };
  }
  function releaseAcademy(state, pid) {
    const p = playerById(state, pid);
    if (!p || !p.academy) return { error: 'Joueur introuvable dans le centre de formation.' };
    const index = state.players.indexOf(p);
    if (index >= 0) state.players.splice(index, 1);
    addNews(state, 'Jeune libéré', p.name + ' quitte le centre de formation. Il est libre de signer ailleurs.', 'info');
    return { ok: true, player: p };
  }
  function clubOf(state) { return (D.findClub ? D.findClub(state.clubId) : D.CLUB_BY_ID[state.clubId]); }

  /* ── Infrastructures, staff et académie (modèle FootLord) ── */
  function legacyFacilityLevel(state, key) {
    return clamp(Number(state.facilities && state.facilities[key]) || 1, 1, 6);
  }

  function ensureStructures(state) {
    if (!state || !FL) return;
    if (state.structures && state.structuresVersion >= 1) {
      FL.STRUCTURE_IDS.forEach(id => {
        const s = state.structures[id];
        if (!s) state.structures[id] = { level: 1, lastDate: state.date };
        else {
          s.level = clamp(Number(s.level) || 1, 1, FL.MAX_LEVEL);
          if (!s.lastDate) s.lastDate = state.date;
        }
      });
      return;
    }
    const club = clubOf(state);
    const base = FL.standardLevelFromValue(club ? club.rating : 60);
    const boost = (key, mult) => Math.round((legacyFacilityLevel(state, key) - 1) * mult);
    const levels = {};
    FL.STRUCTURE_IDS.forEach(id => { levels[id] = base; });
    levels.academy_pitch += boost('formation', 2);
    levels.academy_perf += boost('entrainement', 1);
    levels.academy_shooting += boost('entrainement', 1);
    levels.academy_passing += boost('entrainement', 1);
    levels.academy_defense += boost('entrainement', 1);
    levels.academy_gk += boost('entrainement', 1);
    levels.academy_mental += boost('entrainement', 1);
    levels.club_pitch += boost('entrainement', 2);
    levels.club_perf += boost('entrainement', 1);
    levels.club_shooting += boost('entrainement', 1);
    levels.club_passing += boost('entrainement', 1);
    levels.club_defense += boost('entrainement', 1);
    levels.club_gk += boost('entrainement', 1);
    levels.club_mental += boost('entrainement', 1);
    levels.medical += boost('medical', 3);
    levels.store += boost('boutique', 2);
    levels.pitch += boost('stade', 2);
    levels.seating += boost('stade', 2);
    levels.services += boost('stade', 2);
    levels.lighting += boost('media', 3);
    state.structures = {};
    FL.STRUCTURE_IDS.forEach(id => {
      state.structures[id] = { level: clamp(levels[id], 1, FL.MAX_LEVEL), lastDate: state.date };
    });
    state.structuresVersion = 1;
  }

  function syncLegacyFacilities(state) {
    if (!state || !state.structures) return;
    const lv = id => (state.structures[id] ? state.structures[id].level : 1);
    state.facilities = state.facilities || {};
    state.facilities.stade = clamp(Math.round(lv('seating') / 3), 1, 6);
    state.facilities.entrainement = clamp(Math.round(lv('club_pitch') / 3), 1, 6);
    state.facilities.formation = clamp(Math.round(lv('academy_pitch') / 3), 1, 6);
    state.facilities.medical = clamp(Math.round(lv('medical') / 4), 1, 4);
    state.facilities.boutique = clamp(Math.round(lv('store') / 3), 1, 6);
    state.facilities.media = clamp(Math.round(lv('lighting') / 3), 1, 6);
  }

  function structureLevel(state, id) {
    ensureStructures(state);
    const s = state.structures && state.structures[id];
    return s ? clamp(Number(s.level) || 1, 1, FL.MAX_LEVEL) : 1;
  }

  function structureLevels(state) {
    ensureStructures(state);
    const out = {};
    FL.STRUCTURE_IDS.forEach(id => { out[id] = structureLevel(state, id); });
    return out;
  }

  const structureBenefitsCache = new Map();
  function structureBenefitsForClub(state, clubId) {
    const isUser = clubId && clubId === state.clubId;
    const levels = isUser ? structureLevels(state) : null;
    const aiClub = isUser ? null : ((D.findClub ? D.findClub(clubId) : D.CLUB_BY_ID[clubId]) || {});
    const signature = isUser
      ? FL.STRUCTURE_IDS.map(id => levels[id]).join(',')
      : String(aiClub.rating || 60);
    const key = String(clubId) + '|' + (state.season || 0) + '|' + signature;
    if (structureBenefitsCache.has(key)) return structureBenefitsCache.get(key);
    const benefits = isUser
      ? FL.computeBenefits(levels)
      : FL.computeBenefits(FL.levelsForValue(Number(signature) || 60));
    if (structureBenefitsCache.size > 4000) structureBenefitsCache.clear();
    structureBenefitsCache.set(key, benefits);
    return benefits;
  }

  function structureIntegrity(state, id) {
    ensureStructures(state);
    const s = state.structures[id];
    return FL.integrity(s && s.lastDate, state.date);
  }

  function structureRepairCost(state, id) {
    return FL.repairCost(id, structureLevel(state, id), structureIntegrity(state, id));
  }

  function structureCost(state, id) {
    return FL.upgradeCost(id, structureLevel(state, id));
  }

  function structureEffectText(state, id) {
    const def = FL.STRUCTURES[id];
    if (!def) return '';
    const values = FL.benefitsAtLevel(id, structureLevel(state, id));
    const parts = [];
    Object.keys(values).forEach(key => {
      const value = values[key];
      const label = FL.BENEFIT_LABELS[key] || key;
      const prefix = FL.BENEFIT_PREFIX[key] || '';
      if (key.indexOf('_general') >= 0) parts.push(prefix + label + ' +' + Math.round(value) + ' %');
      else if (['youth_physical', 'youth_attack', 'youth_passing', 'youth_gk', 'youth_defending', 'youth_mental', 'first_physical', 'first_attack', 'first_passing', 'first_gk', 'first_defending', 'first_mental'].indexOf(key) >= 0) {
        parts.push(prefix + 'cible ' + label.toLowerCase() + ' ' + Math.round(value));
      } else {
        parts.push(prefix + label + ' +' + (Math.round(value * 10) / 10) + ' %');
      }
    });
    return parts.join(' · ');
  }

  function upgradeStructure(state, id) {
    if (!FL.STRUCTURES[id]) return { error: 'Installation inconnue.' };
    ensureStructures(state);
    const level = structureLevel(state, id);
    if (level >= FL.MAX_LEVEL) return { error: 'Niveau maximal atteint.' };
    const cost = FL.upgradeCost(id, level);
    if (state.budget < cost) return { error: 'Budget insuffisant (' + D.money(cost) + ' nécessaires).' };
    state.budget -= cost;
    state.structures[id] = { level: level + 1, lastDate: state.date };
    structureBenefitsCache.clear();
    syncLegacyFacilities(state);
    addTx(state, 'Travaux · ' + FL.STRUCTURES[id].label + ' niv. ' + (level + 1), -cost, FL.STRUCTURES[id].icon);
    addNews(state, FL.STRUCTURES[id].label + ' amélioré', 'Vos installations passent au niveau ' + (level + 1) + ' / ' + FL.MAX_LEVEL + '. ' + structureEffectText(state, id) + '.', 'good');
    state.updatedAt = Date.now();
    return { ok: true, cost, level: level + 1 };
  }

  function checkStructureIntegrity(state) {
    ensureStructures(state);
    const fallen = [];
    FL.STRUCTURE_IDS.forEach(id => {
      const level = structureLevel(state, id);
      if (level <= 1) return;
      if (structureIntegrity(state, id) > 0) return;
      state.structures[id] = { level: level - 1, lastDate: state.date };
      fallen.push(FL.STRUCTURES[id].label + ' (niv. ' + (level - 1) + ')');
    });
    if (fallen.length) {
      structureBenefitsCache.clear();
      syncLegacyFacilities(state);
      addNews(state, 'Infrastructures dégradées',
        fallen.join(' · ') + ' perd' + (fallen.length > 1 ? 'ent' : '') + ' un niveau faute d\'entretien. Réparez les installations dans Mon club.', 'bad');
    }
    return fallen;
  }

  function repairStructure(state, id) {
    if (!FL.STRUCTURES[id]) return { error: 'Installation inconnue.' };
    ensureStructures(state);
    const integ = structureIntegrity(state, id);
    if (integ >= 0.999) return { error: 'Cette installation est déjà en parfait état.' };
    const cost = structureRepairCost(state, id);
    if (state.budget < cost) return { error: 'Budget insuffisant (' + D.money(cost) + ' nécessaires).' };
    state.budget -= cost;
    state.structures[id].lastDate = state.date;
    structureBenefitsCache.clear();
    addTx(state, 'Réparation · ' + FL.STRUCTURES[id].label, -cost, 'wrench');
    addNews(state, FL.STRUCTURES[id].label + ' réparé', 'L\'intégrité de l\'installation est restaurée à 100 %.', 'good');
    state.updatedAt = Date.now();
    return { ok: true, cost };
  }

  /* ── Staff ──────────────────────────────────────────────── */
  function nextStaffId(state) {
    state.nextStaffId = (Number(state.nextStaffId) || 0) + 1;
    return state.nextStaffId;
  }

  function randomStaffName(nat) {
    const code = nat && D.NAMES[nat] ? nat : (Object.keys(D.NAMES)[0] || 'ENG');
    const pool = D.NAMES[code] || D.NAMES.ENG || { first: ['Alex'], last: ['Martin'] };
    const first = pool.first[Math.floor(Math.random() * pool.first.length)];
    const last = pool.last[Math.floor(Math.random() * pool.last.length)];
    return { name: first, surname: last, nationality: code };
  }

  function makeStaffMember(state, type, value, opts) {
    const o = opts || {};
    const def = FL.STAFF_TYPES[type] || FL.STAFF_TYPES.coach;
    const nation = o.nation || (clubOf(state) && clubOf(state).nat) || 'FR';
    const person = randomStaffName(nation);
    const age = Math.floor(def.ageMin + Math.random() * (def.ageMax - def.ageMin + 1));
    const skills = {};
    FL.SKILL_KEYS.forEach(key => {
      skills[key] = Math.round(clamp((Number(value) || 60) + (Math.random() * 20 - 10), 1, 99));
    });
    const staffValue = FL.staffValue(skills);
    return {
      id: nextStaffId(state),
      type,
      name: person.name,
      surname: person.surname,
      nationality: person.nationality,
      age,
      skills,
      skillsVersion: 1,
      salary: FL.staffSalary(type, staffValue, age),
      contractUntil: (state.season || 2026) + 5,
      nation: type === 'scout' ? (person.nationality || nation) : '',
      roles: type === 'scout' ? FL.SCOUT_ROLES.slice() : []
    };
  }

  function ensureStaffState(state) {
    if (!state || !FL) return;
    if (!Array.isArray(state.staff)) {
      state.staff = [];
      const rating = (clubOf(state) && clubOf(state).rating) || 60;
      state.staff.push(makeStaffMember(state, 'coach', rating));
      state.staff.push(makeStaffMember(state, 'academy_coach', rating));
      state.staff.push(makeStaffMember(state, 'scout', rating));
      state.staffInitialized = true;
    }
    state.staff.forEach(s => {
      if (!FL.STAFF_TYPES[s.type]) s.type = 'coach';
      if (!s.skills || s.skillsVersion !== 1) {
        const base = Number(s.skills && s.skills.DEF) || 60;
        s.skills = {};
        FL.SKILL_KEYS.forEach(key => { s.skills[key] = Math.round(clamp(base + (Math.random() * 20 - 10), 1, 99)); });
        s.skillsVersion = 1;
      }
      if (!s.salary) s.salary = FL.staffSalary(s.type, FL.staffValue(s.skills), s.age || 40);
      if (!s.contractUntil) s.contractUntil = (state.season || 2026) + 3;
      if (s.type === 'scout') {
        if (!s.nation) s.nation = s.nationality || 'FR';
        if (!Array.isArray(s.roles) || !s.roles.length) s.roles = FL.SCOUT_ROLES.slice();
      }
    });
    if (!Array.isArray(state.staffMarket) || state.staffMarketSeason !== state.season) {
      state.staffMarket = [];
      const rating = (clubOf(state) && clubOf(state).rating) || 60;
      const cap = clamp(rating + 10, 45, 96);
      FL.STAFF_TYPE_KEYS.forEach(type => {
        for (let i = 0; i < 8; i += 1) {
          const value = 40 + Math.random() * Math.max(5, cap - 40);
          state.staffMarket.push(makeStaffMember(state, type, value));
        }
      });
      state.staffMarketSeason = state.season;
    }
  }

  function staffAverageSkills(state, type) {
    const members = (state.staff || []).filter(s => s.type === type);
    if (!members.length) return null;
    const out = {};
    FL.SKILL_KEYS.forEach(key => {
      out[key] = members.reduce((sum, s) => sum + (Number(s.skills && s.skills[key]) || 0), 0) / members.length;
    });
    return out;
  }

  function staffWageMonthly(state) {
    return Math.round((state.staff || []).reduce((sum, s) => sum + (Number(s.salary) || 0), 0) / 12);
  }

  function hireStaff(state, id) {
    ensureStaffState(state);
    const index = (state.staffMarket || []).findIndex(s => String(s.id) === String(id));
    if (index < 0) return { error: 'Candidat introuvable.' };
    const staff = state.staffMarket[index];
    state.staffMarket.splice(index, 1);
    staff.contractUntil = (state.season || 2026) + 5;
    state.staff.push(staff);
    addNews(state, 'Nouveau staff', staff.name + ' ' + staff.surname + ' rejoint le club comme ' + FL.STAFF_TYPES[staff.type].label.toLowerCase() + '.', 'good');
    state.updatedAt = Date.now();
    return { ok: true, staff };
  }

  function releaseStaff(state, id) {
    ensureStaffState(state);
    const index = state.staff.findIndex(s => String(s.id) === String(id));
    if (index < 0) return { error: 'Membre du staff introuvable.' };
    const staff = state.staff[index];
    const cost = Math.round((Number(staff.salary) || 0) / 12);
    if (state.budget < cost) return { error: 'Budget insuffisant pour le licenciement (' + D.money(cost) + ').' };
    state.budget -= cost;
    state.staff.splice(index, 1);
    addTx(state, 'Licenciement · ' + staff.name + ' ' + staff.surname, -cost, 'user-minus');
    addNews(state, 'Départ du staff', staff.name + ' ' + staff.surname + ' quitte le club. Indemnité : ' + D.money(cost) + '.', 'info');
    state.updatedAt = Date.now();
    return { ok: true, cost };
  }

  /* ── Contrats du staff (règles FootLord) ────────────────── */
  function staffContractYears(age) {
    const years = Number(age) || 40;
    if (years < 50) return 5;
    if (years < 60) return 4;
    if (years < 65) return 3;
    if (years < 70) return 2;
    return 1;
  }

  function staffRenewalYears(staff, season) {
    const current = Number(season) || 2026;
    const remaining = Math.max(0, (Number(staff && staff.contractUntil) || current) - current);
    const total = staffContractYears(staff && staff.age);
    const delta = total - remaining;
    if (remaining === 2 || remaining === 3) return Math.max(delta, 1);
    if (remaining <= 1) return Math.max(delta, 2);
    return Math.max(delta, 0);
  }

  function staffRenewalAsk(staff) {
    const type = (staff && staff.type) || 'coach';
    const value = FL.staffValue(staff && staff.skills);
    const base = FL.staffSalary(type, value, (staff && staff.age) || 40);
    return Math.max(10000, Math.round(base * 1.2 / 1000) * 1000);
  }

  function staffRenewalReluctant(state, staff) {
    const rating = Number((clubOf(state) && clubOf(state).rating) || 60);
    return FL.staffValue(staff && staff.skills) > rating + 5 && rating < 86;
  }

  function expiringStaff(state) {
    ensureStaffState(state);
    const season = Number(state.season) || 2026;
    return (state.staff || [])
      .filter(s => Number(s.contractUntil) - season <= 1)
      .sort((a, b) => (Number(a.contractUntil) || 0) - (Number(b.contractUntil) || 0));
  }

  function renewStaffContract(state, id, offer) {
    ensureStaffState(state);
    const staff = (state.staff || []).find(s => String(s.id) === String(id));
    if (!staff) return { error: 'Membre du staff introuvable.' };
    const season = Number(state.season) || 2026;
    const name = staff.name + ' ' + staff.surname;
    if (Number(staff.contractUntil) > season + 1) {
      return { error: 'Ce contrat ne se termine pas en fin de saison.' };
    }
    if (staffRenewalReluctant(state, staff)) {
      return { status: 'rejected', message: name + ' ne souhaite pas prolonger : il vise un club plus huppé.' };
    }
    const ask = staffRenewalAsk(staff);
    const required = staffRenewalYears(staff, season);
    const years = Math.max(1, Math.round(Number(offer && offer.years) || required));
    const salary = Math.max(1000, Math.round((Number(offer && offer.salary) || 0) / 500) * 500);
    if (years > required + 1) {
      return { status: 'rejected', message: name + ' trouve le contrat trop long : ' + (required + 1) + ' saisons maximum.' };
    }
    if (years < required - 1) {
      return { status: 'rejected', message: name + ' trouve le contrat trop court : ' + Math.max(1, required - 1) + ' saisons minimum.' };
    }
    if (salary > Number(state.budget || 0)) {
      return { status: 'rejected', message: 'Budget insuffisant : ' + D.money(salary) + ' par an demandés.' };
    }
    if (salary < ask * 0.8) {
      return { status: 'rejected', message: name + ' refuse : il demande ' + D.money(ask) + ' / an.' };
    }
    if (salary < ask * 0.97) {
      return { status: 'counter', counterSalary: ask, message: name + ' demande ' + D.money(ask) + ' / an.' };
    }
    const baseUntil = Math.max(Number(staff.contractUntil) || season, season);
    staff.salary = salary;
    staff.contractUntil = baseUntil + years;
    staff.renewalDismissedSeason = null;
    addNews(state, 'Contrat prolongé',
      name + ' prolonge son contrat de ' + years + ' saison' + (years > 1 ? 's' : '') +
      ' à ' + D.money(salary) + ' / an (jusqu\'en ' + staff.contractUntil + ').', 'good');
    state.updatedAt = Date.now();
    return { status: 'accepted', staff, salary, years };
  }

  function letStaffLeave(state, id) {
    ensureStaffState(state);
    const staff = (state.staff || []).find(s => String(s.id) === String(id));
    if (!staff) return { error: 'Membre du staff introuvable.' };
    staff.renewalDismissedSeason = Number(state.season) || 2026;
    addNews(state, 'Départ annoncé',
      staff.name + ' ' + staff.surname + ' quittera le club à la fin de la saison, son contrat n\'étant pas prolongé.', 'info');
    state.updatedAt = Date.now();
    return { ok: true };
  }

  function processStaffContracts(state) {
    ensureStaffState(state);
    const season = Number(state.season) || 2026;
    const expired = (state.staff || []).filter(s => Number(s.contractUntil) <= season);
    if (expired.length) {
      state.staff = state.staff.filter(s => expired.indexOf(s) < 0);
      addNews(state, 'Fins de contrat dans le staff',
        expired.map(s => s.name + ' ' + s.surname).join(' · ') +
        ' quitte' + (expired.length > 1 ? 'nt' : '') + ' le club en fin de contrat. Pensez à recruter.', 'info');
    }
    (state.staff || []).forEach(s => { s.age = (Number(s.age) || 40) + 1; });
    const expiring = (state.staff || []).filter(s => Number(s.contractUntil) === season + 1);
    if (expiring.length) {
      addNews(state, 'Contrats du staff à renouveler',
        expiring.map(s => s.name + ' ' + s.surname).join(' · ') +
        ' arrive' + (expiring.length > 1 ? 'nt' : '') +
        ' au terme de son contrat. Prolongez-les depuis l\'onglet Staff de Mon club.', 'info');
    }
  }

  function setScoutNation(state, id, nation) {
    const scout = (state.staff || []).find(s => String(s.id) === String(id) && s.type === 'scout');
    if (!scout) return { error: 'Scout introuvable.' };
    scout.nation = nation || scout.nationality || 'FR';
    state.updatedAt = Date.now();
    return { ok: true, scout };
  }

  function setScoutRoles(state, id, roles) {
    const scout = (state.staff || []).find(s => String(s.id) === String(id) && s.type === 'scout');
    if (!scout) return { error: 'Scout introuvable.' };
    const list = (roles || []).filter(r => FL.SCOUT_ROLES.indexOf(r) >= 0);
    scout.roles = list.length && list.length < FL.SCOUT_ROLES.length ? list : FL.SCOUT_ROLES.slice();
    state.updatedAt = Date.now();
    return { ok: true, scout };
  }

  /* ── Académie ───────────────────────────────────────────── */
  const ACADEMY_LIMIT = 25;

  function initUserAcademy(state, force) {
    if (state.academyInitialized && !force) return;
    if (academyPlayers(state).length) { state.academyInitialized = true; return; }
    const club = clubOf(state);
    const used = new Set(state.players.map(p => p.name));
    const cycle = ['GK', 'DC', 'DC', 'DD', 'DG', 'MDF', 'MC', 'MC', 'MOC', 'AD', 'AG', 'BU', 'DC', 'MC', 'BU'];
    cycle.forEach((pos, i) => {
      const serial = nextPlayerSerial(state);
      const r = D.makeRng(((state.season || 2026) * 104729 + serial * 37) >>> 0);
      const age = D.rnd(r, 14, 18);
      const anchor = Math.max(20, (club.rating || 60) + D.rnd(r, -4, 0) - Math.abs(age - 28));
      const overall = Math.round(FL.compressYouthValue(anchor));
      const potential = clamp(Math.round(overall + (22 - age) * 1.5 + D.rnd(r, 0, 6)), overall, 95);
      const p = D.buildPlayer(r, club, 'y' + serial, pos, overall, used, {
        age,
        potential,
        youth: true,
        nat: club.nat || 'FR',
        foreignChance: 0.08
      });
      p.academy = true;
      p.contract = 3;
      p.joinedSeason = state.season;
      p.settlingFactor = 0.9;
      state.players.push(p);
    });
    state.academyInitialized = true;
  }

  function academyCount(state) {
    return academyPlayers(state).length;
  }

  function generateScoutCandidates(state) {
    ensureStaffState(state);
    const scouts = (state.staff || []).filter(s => s.type === 'scout');
    if (!scouts.length) return { error: 'Aucun scout. Recrutez un scout dans l\'onglet Staff.' };
    if (state.scoutReportSeason === state.season) return { error: 'Vos scouts ont déjà rendu leur rapport cette saison.' };
    const club = clubOf(state);
    const used = new Set(state.players.map(p => p.name));
    (state.academyCandidates || []).forEach(p => used.add(p.name));
    const candidates = [];
    scouts.forEach(scout => {
      const scoutValue = FL.staffValue(scout.skills);
      const roles = (Array.isArray(scout.roles) && scout.roles.length) ? scout.roles.slice() : FL.SCOUT_ROLES.slice();
      const picks = [];
      const pool = roles.slice();
      for (let i = 0; i < 3; i += 1) {
        const role = pool.length ? pool.splice(Math.floor(Math.random() * pool.length), 1)[0] : roles[Math.floor(Math.random() * roles.length)];
        picks.push(role);
      }
      picks.forEach(role => {
        const serial = nextPlayerSerial(state);
        const r = D.makeRng(((state.season || 2026) * 7919 + serial * 131 + 17) >>> 0);
        const age = D.rnd(r, 14, 18);
        const anchor = FL.scoutAnchorValue(scoutValue, r());
        const overall = Math.round(FL.compressYouthValue(anchor));
        const potential = clamp(Math.round(overall + (22 - age) * 1.5 + D.rnd(r, 0, 6) + (scoutValue - 50) * 0.15), overall, 95);
        const nat = scout.nation || scout.nationality || club.nat || 'FR';
        const p = D.buildPlayer(r, club, 'c' + serial, FL.ROLE_TO_POS[role] || 'MC', overall, used, {
          age,
          potential,
          youth: true,
          nat,
          foreignChance: 0.9
        });
        p.id = club.id + '-c' + serial;
        p.clubId = null;
        if (p.rolesLevel) p.rolesLevel[role] = 10;
        p.candidate = true;
        p.scoutId = scout.id;
        p.scoutName = scout.name + ' ' + scout.surname;
        p.anchor = Math.round(anchor * 10) / 10;
        p.contract = 0;
        p.wage = 0;
        candidates.push(p);
      });
    });
    state.academyCandidates = candidates;
    state.scoutReportSeason = state.season;
    addNews(state, 'Rapport de scouting',
      scouts.length + ' scout' + (scouts.length > 1 ? 's' : '') + ' ont identifié ' + candidates.length + ' jeunes. Ils sont à signer ou à ignorer dans Mon club → Académie.', 'info');
    state.updatedAt = Date.now();
    return { ok: true, candidates };
  }

  function signAcademyCandidate(state, pid) {
    const list = state.academyCandidates || [];
    const index = list.findIndex(p => String(p.id) === String(pid));
    if (index < 0) return { error: 'Candidat introuvable.' };
    if (academyPlayers(state).length >= ACADEMY_LIMIT) return { error: 'Académie complète (' + ACADEMY_LIMIT + ' joueurs). Libérez une place.' };
    const p = list[index];
    delete p.candidate;
    p.clubId = state.clubId;
    p.academy = true;
    p.contract = 4;
    p.joinedSeason = state.season;
    p.settlingFactor = 0.9;
    p.wage = D.playerWage(p);
    p.value = D.playerValue(p);
    state.players.push(p);
    list.splice(index, 1);
    addNews(state, 'Jeune signé', p.name + ' (' + p.pos + ', ' + p.age + ' ans) rejoint l\'académie.', 'good');
    state.updatedAt = Date.now();
    return { ok: true, player: p };
  }

  function discardAcademyCandidate(state, pid) {
    const list = state.academyCandidates || [];
    const index = list.findIndex(p => String(p.id) === String(pid));
    if (index < 0) return { error: 'Candidat introuvable.' };
    const p = list[index];
    list.splice(index, 1);
    state.updatedAt = Date.now();
    return { ok: true, player: p };
  }

  /* ── Progression mensuelle ──────────────────────────────── */
  function trainingContextForClub(state, clubId, cache) {
    if (cache && cache.has(clubId)) return cache.get(clubId);
    const benefits = structureBenefitsForClub(state, clubId);
    const coach = clubId === state.clubId
      ? staffAverageSkills(state, 'coach')
      : null;
    const academyCoach = clubId === state.clubId
      ? staffAverageSkills(state, 'academy_coach')
      : null;
    const ctx = { benefits, coach, academyCoach };
    if (cache) cache.set(clubId, ctx);
    return ctx;
  }

  function runMonthlyTraining(state, days, atDate) {
    if (!FL) return;
    ensureStructures(state);
    ensureStaffState(state);
    const cache = new Map();
    state.players.forEach(p => {
      if (!p || !p.clubId || p.clubId === '__free__' || String(p.clubId).indexOf('nt-') === 0) return;
      const ctx = trainingContextForClub(state, p.clubId, cache);
      FL.ensureSkills(p);
      const before = FL.weightedSkillValue(p);
      FL.applyTraining(p, days, {
        benefits: ctx.benefits,
        coach: p.academy ? ctx.academyCoach : ctx.coach,
        injured: isInjured(state, p)
      });
      const after = FL.weightedSkillValue(p);
      if (p.clubId === state.clubId) {
        p.lastTrainingGain = Math.round((after - before) * 100) / 100;
        p.lastTrainingDate = atDate || state.date;
        const moraleKey = p.academy ? 'youth_morale' : 'first_morale';
        const moraleBoost = Number(ctx.benefits[moraleKey]) || 0;
        if (moraleBoost) p.morale = clamp((Number(p.morale) || 65) + moraleBoost * 0.05, 20, 99);
        const settleKey = 'first_settling';
        const settleBoost = Number(ctx.benefits[settleKey]) || 0;
        if (p.settlingFactor != null && p.settlingFactor < 1) {
          p.settlingFactor = clamp(p.settlingFactor + 0.03 + settleBoost / 1000, p.settlingFactor, 1);
        }
      }
    });
    state.lastTrainingDate = atDate || state.date;
    state.updatedAt = Date.now();
    return true;
  }

  /* ── Pyramide nationale et montée/descente ──────────────── */
  function countryOfState(state) {
    const club = clubOf(state);
    return club ? club.country : '';
  }

  function promotionTiers(country) {
    /* Chaque niveau peut contenir plusieurs ligues (groupes). */
    const byDivision = {};
    D.LEAGUES.forEach(league => {
      if (league.country !== country) return;
      const div = Number(league.division) || 1;
      if (!byDivision[div]) byDivision[div] = [];
      byDivision[div].push(league);
    });
    return Object.keys(byDivision)
      .map(Number).sort((a, b) => a - b)
      .map(div => ({ division: div, leagues: byDivision[div].slice().sort((a, b) => String(a.id).localeCompare(String(b.id))) }))
      .filter(tier => tier.leagues.length > 0);
  }

  function leagueRanking(state, league) {
    if (league.id === state.leagueId) return tableView(state).map(r => r.club.id);
    return divisionIds(state, league.id).slice()
      .sort((a, b) => clubRating(b) - clubRating(a) || String(a).localeCompare(String(b)));
  }

  function simulatePromotionPlayoff(state, league, seeds) {
    if (!seeds || seeds.length < 4) return null;
    const rounds = [];
    const semis = [];
    [[seeds[0], seeds[3]], [seeds[1], seeds[2]]].forEach(pair => {
      const res = simulateMatch(state, pair[0], pair[1], 'promotion');
      let winner = pair[0];
      let pens = false;
      if (res.hg > res.ag) winner = pair[0];
      else if (res.ag > res.hg) winner = pair[1];
      else { winner = penaltyWinner(pair[0], pair[1]); pens = true; }
      semis.push({ home: pair[0], away: pair[1], hg: res.hg, ag: res.ag, winner, pens });
    });
    rounds.push({ label: 'Demi-finales', ties: semis });
    const finalists = semis.map(t => t.winner);
    const res = simulateMatch(state, finalists[0], finalists[1], 'promotion');
    let winner = finalists[0];
    let pens = false;
    if (res.hg > res.ag) winner = finalists[0];
    else if (res.ag > res.hg) winner = finalists[1];
    else { winner = penaltyWinner(finalists[0], finalists[1]); pens = true; }
    rounds.push({ label: 'Finale', ties: [{ home: finalists[0], away: finalists[1], hg: res.hg, ag: res.ag, winner, pens }] });
    return { leagueId: league.id, leagueName: league.name, seeds, rounds, winner };
  }

  function ensureDivisions(state) {
    const country = countryOfState(state);
    if (!country) return;
    if (!state.divisions || state.divisionsCountry !== country) {
      state.divisions = {};
      state.divisionsCountry = country;
    }
    D.LEAGUES.forEach(league => {
      if (league.country !== country) return;
      const current = state.divisions[league.id];
      if (!Array.isArray(current) || !current.length) {
        state.divisions[league.id] = league.clubs.map(c => c.id);
        return;
      }
      const known = new Set(league.clubs.map(c => c.id));
      state.divisions[league.id] = current.filter(id => known.has(id) || D.findClub(id));
    });
  }

  function divisionIds(state, leagueId) {
    ensureDivisions(state);
    const ids = state.divisions[leagueId];
    if (Array.isArray(ids) && ids.length) return ids;
    const league = D.LEAGUE_BY_ID[leagueId];
    return league ? league.clubs.map(c => c.id) : [];
  }

  function divisionClubs(state, leagueId) {
    return divisionIds(state, leagueId).map(id => D.findClub(id)).filter(Boolean);
  }

  function clubRating(clubId) {
    const club = D.findClub(clubId);
    return club ? (club.rating || 55) : 55;
  }

  function applyPendingDivision(state) {
    if (state.pendingDivisions) {
      state.divisions = state.pendingDivisions;
      state.pendingDivisions = null;
    }
    ensureDivisions(state);
    const targetId = state.pendingLeagueId || state.leagueId;
    const league = D.LEAGUE_BY_ID[targetId];
    if (!league) return;
    state.leagueId = league.id;
    state.leagueName = league.name;
    const ids = divisionIds(state, league.id);
    state.rounds = roundsFor(ids.length);
    D.setActiveClubs(league.id, ids);
    state.pendingLeagueId = null;
  }

  function userPromotionPlayoffSetup(state) {
    ensureDivisions(state);
    const tiers = promotionTiers(state.divisionsCountry);
    for (let i = 0; i < tiers.length - 1; i += 1) {
      const upperTier = tiers[i];
      const lowerTier = tiers[i + 1];
      if (upperTier.leagues.length !== 1 || lowerTier.leagues.length !== 1) continue;
      const lower = lowerTier.leagues[0];
      if (lower.id !== state.leagueId) continue;
      const upper = upperTier.leagues[0];
      const upIds = leagueRanking(state, upper);
      const lowIds = leagueRanking(state, lower);
      const slots = Math.min(3, Math.floor(lowIds.length / 4), Math.floor(upIds.length / 4));
      if (slots < 2 || lowIds.length < 8) return null;
      const autoUp = Math.max(1, slots - 1);
      const seeds = lowIds.slice(autoUp, autoUp + 4);
      if (seeds.length < 4) return null;
      const pos = lowIds.indexOf(state.clubId);
      if (pos < autoUp || pos >= autoUp + 4) return null;
      return { upper, lower, upIds, lowIds, slots, autoUp, seeds };
    }
    return null;
  }

  function createUserPromotionPlayoff(state) {
    const setup = userPromotionPlayoffSetup(state);
    if (!setup) return false;
    const { upper, lower, seeds, autoUp } = setup;
    const pairs = [[seeds[0], seeds[3]], [seeds[1], seeds[2]]];
    const ties = pairs.map(pair => {
      const home = pair[0];
      const away = pair[1];
      if (home === state.clubId || away === state.clubId) {
        return { home, away, hg: null, ag: null, winner: null, pens: false, pending: true };
      }
      const res = simulateMatch(state, home, away, 'promotion');
      let winner = home;
      let pens = false;
      if (res.hg > res.ag) winner = home;
      else if (res.ag > res.hg) winner = away;
      else { winner = penaltyWinner(home, away); pens = true; }
      return { home, away, hg: res.hg, ag: res.ag, winner, pens, pending: false };
    });
    const playoff = {
      leagueId: lower.id,
      leagueName: lower.name,
      toLeagueId: upper.id,
      toLeagueName: upper.name,
      seeds,
      startPosition: autoUp + 1,
      rounds: [{ label: 'Demi-finales', ties }, { label: 'Finale', ties: [] }],
      winner: null,
      pending: true
    };
    state.promotionPlayoffs = { [lower.id]: playoff };
    state.promotionPending = true;
    addNews(
      state,
      'Barrages de promotion à jouer',
      'Votre club termine ' + ordPlace(lowIdsPosition(setup, state)) + ' et doit disputer les barrages pour monter en ' + upper.name + '. Rendez-vous dans le Classement pour jouer votre match.',
      'info'
    );
    return true;
  }

  function lowIdsPosition(setup, state) {
    return setup.lowIds.indexOf(state.clubId) + 1;
  }

  function playPromotionPlayoffRound(state) {
    if (!state.promotionPlayoffs) return { error: 'Aucun barrage de promotion en cours.' };
    const playoff = Object.keys(state.promotionPlayoffs)
      .map(id => state.promotionPlayoffs[id])
      .find(p => p.pending) || null;
    if (!playoff) return { error: 'Les barrages sont déjà terminés.' };

    const semis = playoff.rounds[0].ties;
    const userSemi = semis.find(t => t.pending && (t.home === state.clubId || t.away === state.clubId));
    if (userSemi) {
      const res = simulateMatch(state, userSemi.home, userSemi.away, 'promotion');
      let winner = userSemi.home;
      let pens = false;
      if (res.hg > res.ag) winner = userSemi.home;
      else if (res.ag > res.hg) winner = userSemi.away;
      else { winner = penaltyWinner(userSemi.home, userSemi.away); pens = true; }
      userSemi.hg = res.hg;
      userSemi.ag = res.ag;
      userSemi.winner = winner;
      userSemi.pens = pens;
      userSemi.pending = false;

      const finalists = semis.map(t => t.winner).filter(Boolean);
      if (winner === state.clubId) {
        const opponent = finalists.find(id => id !== state.clubId);
        playoff.rounds[1].ties = [{ home: winner, away: opponent, hg: null, ag: null, winner: null, pens: false, pending: true }];
        addNews(state, 'Barrages de promotion', 'Votre club se qualifie pour la finale des barrages.', 'good');
        state.updatedAt = Date.now();
        return {
          tie: { homeId: userSemi.home, awayId: userSemi.away, hg: res.hg, ag: res.ag, winner, pens },
          stage: 'semi', done: false, playoff
        };
      }

      const finalTie = { home: finalists[0], away: finalists[1] };
      const fres = simulateMatch(state, finalTie.home, finalTie.away, 'promotion');
      let fwinner = finalTie.home;
      let fpens = false;
      if (fres.hg > fres.ag) fwinner = finalTie.home;
      else if (fres.ag > fres.hg) fwinner = finalTie.away;
      else { fwinner = penaltyWinner(finalTie.home, finalTie.away); fpens = true; }
      finalTie.hg = fres.hg; finalTie.ag = fres.ag; finalTie.winner = fwinner; finalTie.pens = fpens; finalTie.pending = false;
      playoff.rounds[1].ties = [finalTie];
      playoff.winner = fwinner;
      playoff.pending = false;
      state.promotionPending = false;
      applyPromotionRelegation(state, { [playoff.leagueId]: fwinner });
      return {
        tie: { homeId: userSemi.home, awayId: userSemi.away, hg: res.hg, ag: res.ag, winner, pens },
        stage: 'semi', done: true, playoff
      };
    }

    const finalTie = playoff.rounds[1].ties.find(t => t.pending && (t.home === state.clubId || t.away === state.clubId));
    if (finalTie) {
      const res = simulateMatch(state, finalTie.home, finalTie.away, 'promotion');
      let winner = finalTie.home;
      let pens = false;
      if (res.hg > res.ag) winner = finalTie.home;
      else if (res.ag > res.hg) winner = finalTie.away;
      else { winner = penaltyWinner(finalTie.home, finalTie.away); pens = true; }
      finalTie.hg = res.hg; finalTie.ag = res.ag; finalTie.winner = winner; finalTie.pens = pens; finalTie.pending = false;
      playoff.winner = winner;
      playoff.pending = false;
      state.promotionPending = false;
      applyPromotionRelegation(state, { [playoff.leagueId]: winner });
      if (winner === state.clubId) {
        addNews(state, 'Barrages de promotion remportés !', 'Votre club gagne la finale des barrages et monte en ' + playoff.toLeagueName + '.', 'good');
      }
      return {
        tie: { homeId: finalTie.home, awayId: finalTie.away, hg: res.hg, ag: res.ag, winner, pens },
        stage: 'final', done: true, playoff
      };
    }
    return { error: 'Aucun match de barrage à jouer.' };
  }

  function applyPromotionRelegation(state, resolved) {
    if (state.divisionSeason === state.season) return;
    ensureDivisions(state);
    const tiers = promotionTiers(state.divisionsCountry);
    if (tiers.length < 2) {
      state.divisionSeason = state.season;
      state.divisionChange = null;
      state.pendingDivisions = null;
      state.promotionPlayoffs = null;
      return;
    }

    const rankings = {};
    tiers.forEach(tier => tier.leagues.forEach(league => {
      rankings[league.id] = leagueRanking(state, league);
    }));

    const movesUp = {};
    const movesDown = {};
    const incomingUp = {};
    const incomingDown = {};
    const playoffs = {};
    const changes = [];
    const addTo = (map, key, values) => {
      if (!values || !values.length) return;
      map[key] = (map[key] || []).concat(values);
    };

    for (let i = 0; i < tiers.length - 1; i += 1) {
      const upperTier = tiers[i];
      const lowerTier = tiers[i + 1];
      /* Un niveau supérieur composé de plusieurs groupes (ex. MLS) ne
         reçoit pas de montée : il joue son propre barrage. */
      if (upperTier.leagues.length !== 1) continue;
      const upper = upperTier.leagues[0];
      const upIds = rankings[upper.id] || [];
      if (!upIds.length) continue;

      if (lowerTier.leagues.length === 1) {
        const lower = lowerTier.leagues[0];
        const lowIds = rankings[lower.id] || [];
        if (!lowIds.length) continue;
        const slots = Math.min(3, Math.floor(lowIds.length / 4), Math.floor(upIds.length / 4));
        if (slots < 1) continue;

        const autoUp = Math.max(1, slots - 1);
        const promoted = lowIds.slice(0, autoUp);
        let playoff = null;
        if (slots >= 2 && lowIds.length >= 8) {
          const seeds = lowIds.slice(autoUp, autoUp + 4);
          if (seeds.length === 4) {
            const existing = state.promotionPlayoffs && state.promotionPlayoffs[lower.id];
            if (existing && existing.seeds.join('|') === seeds.join('|')) {
              playoff = existing;
            } else {
              playoff = simulatePromotionPlayoff(state, lower, seeds);
            }
            if (playoff) {
              playoff.startPosition = autoUp + 1;
              playoff.toLeagueId = upper.id;
              playoff.toLeagueName = upper.name;
              if (resolved && resolved[lower.id]) playoff.winner = resolved[lower.id];
              playoffs[lower.id] = playoff;
              if (playoff.winner && promoted.indexOf(playoff.winner) < 0) promoted.push(playoff.winner);
            }
          }
        }
        let cursor = promoted.length;
        while (promoted.length < slots && cursor < lowIds.length) {
          const candidate = lowIds[cursor];
          cursor += 1;
          if (promoted.indexOf(candidate) < 0) promoted.push(candidate);
        }
        const relegated = upIds.slice(-slots);

        addTo(movesUp, lower.id, promoted);
        addTo(movesDown, upper.id, relegated);
        addTo(incomingUp, upper.id, promoted);
        addTo(incomingDown, lower.id, relegated);

        promoted.forEach(id => {
          if (id === state.clubId) {
            changes.push({
              direction: 'up', from: lower, to: upper,
              pos: lowIds.indexOf(id) + 1,
              viaPlayoff: !!(playoff && playoff.winner === id)
            });
          }
        });
        relegated.forEach(id => {
          if (id === state.clubId) {
            changes.push({
              direction: 'down', from: upper, to: lower,
              pos: upIds.indexOf(id) + 1
            });
          }
        });
      } else {
        /* Niveau inférieur en groupes : un promu par groupe, et un relégué
           de l'étage supérieur réparti dans chaque groupe. */
        const groups = lowerTier.leagues.filter(league => (rankings[league.id] || []).length);
        if (!groups.length) continue;
        const promoted = [];
        groups.forEach(group => {
          const winner = rankings[group.id][0];
          if (winner && promoted.indexOf(winner) < 0) promoted.push(winner);
        });
        if (!promoted.length) continue;
        const relegated = upIds.slice(-promoted.length);
        if (relegated.length < promoted.length) continue;

        promoted.forEach(id => {
          const group = groups.find(g => rankings[g.id].indexOf(id) >= 0);
          if (!group) return;
          addTo(movesUp, group.id, [id]);
          addTo(incomingUp, upper.id, [id]);
          if (id === state.clubId) {
            changes.push({
              direction: 'up', from: group, to: upper,
              pos: rankings[group.id].indexOf(id) + 1
            });
          }
        });
        relegated.forEach((id, index) => {
          const group = groups[index % groups.length];
          addTo(movesDown, upper.id, [id]);
          addTo(incomingDown, group.id, [id]);
          if (id === state.clubId) {
            changes.push({
              direction: 'down', from: upper, to: group,
              pos: upIds.indexOf(id) + 1
            });
          }
        });
      }
    }

    const nextDivisions = {};
    Object.keys(state.divisions).forEach(id => { nextDivisions[id] = state.divisions[id].slice(); });
    tiers.forEach(tier => tier.leagues.forEach(league => {
      const original = state.divisions[league.id] || [];
      const out = new Set((movesUp[league.id] || []).concat(movesDown[league.id] || []));
      const kept = original.filter(id => !out.has(id));
      const incoming = (incomingUp[league.id] || []).concat(incomingDown[league.id] || []);
      nextDivisions[league.id] = kept.concat(incoming);
    }));

    state.divisionSeason = state.season;
    state.promotionPending = false;
    /* La nouvelle composition n'est appliquée qu'au lancement de la
       saison suivante : le classement et les barrages restent lisibles
       si le joueur recharge la sauvegarde avant de continuer. */
    state.pendingDivisions = nextDivisions;
    state.promotionPlayoffs = Object.keys(playoffs).length ? playoffs : null;

    const change = changes[0] || null;
    const userPlayoff = state.promotionPlayoffs
      ? Object.keys(state.promotionPlayoffs)
        .map(id => state.promotionPlayoffs[id])
        .find(p => p.seeds.indexOf(state.clubId) >= 0)
      : null;

    if (change) {
      state.pendingLeagueId = change.to.id;
      state.divisionChange = {
        season: state.season,
        from: change.from.name,
        fromId: change.from.id,
        to: change.to.name,
        toId: change.to.id,
        direction: change.direction,
        pos: change.pos,
        viaPlayoff: !!change.viaPlayoff
      };
      addNews(
        state,
        change.direction === 'up' ? 'Montée en ' + change.to.name + ' !' : 'Relégation en ' + change.to.name,
        change.direction === 'up'
          ? 'Votre club termine ' + ordPlace(change.pos) + (change.viaPlayoff ? ' et remporte les barrages de promotion' : '') + '. Il monte en ' + change.to.name + '. Les infrastructures et le budget devront suivre le niveau.'
          : 'Votre club termine ' + ordPlace(change.pos) + ' et descend en ' + change.to.name + '. Il faudra remonter dès la saison prochaine.',
        change.direction === 'up' ? 'good' : 'bad'
      );
    } else {
      state.divisionChange = null;
      if (userPlayoff) {
        const pos = (userPlayoff.startPosition || 3) + userPlayoff.seeds.indexOf(state.clubId);
        addNews(
          state,
          'Barrages de promotion : éliminé',
          'Votre club termine ' + ordPlace(pos) + ' et s\'incline en barrages. Il reste en ' + userPlayoff.leagueName + '.',
          'bad'
        );
      }
    }
  }

  function addNews(state, title, body, tone) {
    state.news.unshift({ id: uid(), round: state.round, season: state.season, date: state.date, title, body, tone: tone || 'info', read: false });
    if (state.news.length > 45) state.news.length = 45;
  }
  function unreadCount(state) { return state.news.filter(n => !n.read).length; }
  function markNewsRead(state) { state.news.forEach(n => { n.read = true; }); }

  function addTx(state, label, amount, icon) {
    state.transactions.unshift({ id: uid(), round: state.round, label, amount, icon: icon || 'euro' });
    if (state.transactions.length > 70) state.transactions.length = 70;
  }

  /* ── Composition ────────────────────────────────────────── */
  function formationOf(state) { return D.FORMATIONS[state.tactics.formation] || D.FORMATIONS['4-3-3']; }

  function pickForSlot(pool, used, slot) {
    const slotCat = D.POS_CAT[slot.pos[0]] || 'MIL';
    let best = null, bestScore = -1e9;
    for (const p of pool) {
      if (used.has(p.id)) continue;
      let score = p.overall + p.form * 0.07 + p.fitness * 0.03;
      const posRank = slot.pos.indexOf(p.pos);
      if (posRank === 0) score += 8;
      else if (posRank > 0) score += Math.max(2, 6 - (posRank - 1) * 2);
      else if (p.posCat === slotCat) score -= 5;
      else score -= 30;
      if (isInjured(state, p)) score -= 250;
      if (p.called > 0) score -= 250;
      if (p.fitness < 55) score -= 10;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best;
  }

  function autoLineupFor(state, clubId, formationKey, compKey) {
    const formation = D.FORMATIONS[formationKey] || D.FORMATIONS['4-3-3'];
    const pool = squadOf(state, clubId);
    if (!pool.length) return formation.slots.map(() => null);
    const suspensionKey = compKey || 'league';
    const slots = formation.slots;
    const roles = slots.map(slot => D.slotRole ? D.slotRole(slot) : 'CM');
    const ratingCache = new Map();
    const ratingFor = (p, role) => {
      if (!p) return 0;
      const key = p.id + '|' + role;
      if (!ratingCache.has(key)) ratingCache.set(key, D.roleRating ? D.roleRating(p, role) : (p.overall || 60));
      return ratingCache.get(key);
    };
    const scoreFor = (p, role) => {
      if (!p) return -1e9;
      let score = ratingFor(p, role);
      score += (p.form || 60) * 0.05 + (p.fitness || 90) * 0.02;
      if (isInjured(state, p)) score -= 250;
      if (p.called > 0) score -= 250;
      if (isSuspended(p, suspensionKey)) score -= 250;
      return score;
    };
    const used = new Set();
    const picks = new Array(slots.length).fill(null);
    const order = slots.map((_, i) => i).sort((a, b) => (roles[a] === 'GK' ? -1 : roles[b] === 'GK' ? 1 : a - b));
    order.forEach(i => {
      let best = null;
      let bestScore = -1e9;
      pool.forEach(p => {
        if (used.has(p.id)) return;
        const score = scoreFor(p, roles[i]);
        if (score > bestScore) { bestScore = score; best = p; }
      });
      if (best) { picks[i] = best; used.add(best.id); }
    });

    /* Amélioration par remplacement puis échanges, sans jamais séparer
       familiarité et note de rôle. */
    for (let iter = 0; iter < 60; iter += 1) {
      let improved = false;
      for (let i = 0; i < slots.length; i += 1) {
        const current = picks[i];
        for (const p of pool) {
          if (used.has(p.id)) continue;
          if (scoreFor(p, roles[i]) > scoreFor(current, roles[i]) + 0.01) {
            if (current) used.delete(current.id);
            picks[i] = p;
            used.add(p.id);
            improved = true;
            break;
          }
        }
      }
      for (let i = 0; i < slots.length; i += 1) {
        for (let j = i + 1; j < slots.length; j += 1) {
          const a = picks[i];
          const b = picks[j];
          if (!a || !b) continue;
          const before = scoreFor(a, roles[i]) + scoreFor(b, roles[j]);
          const after = scoreFor(b, roles[i]) + scoreFor(a, roles[j]);
          if (after > before + 0.01) {
            picks[i] = b;
            picks[j] = a;
            improved = true;
          }
        }
      }
      if (!improved) break;
    }
    return picks.map(p => p ? p.id : null);
  }
  function autoLineup(state, compKey) { return autoLineupFor(state, state.clubId, state.tactics.formation, compKey); }

  function lineupPlayers(state) {
    const slots = formationOf(state).slots;
    return slots.map((slot, i) => {
      const p = playerById(state, state.lineup[i]);
      return p && p.clubId === state.clubId && !p.academy ? p : null;
    });
  }

  function pickCaptain(state) {
    const starters = lineupPlayers(state).filter(Boolean);
    const pool = starters.length ? starters : squadOf(state);
    const sorted = pool.slice().sort((a, b) => {
      const la = (a.personality && a.personality.leadership) || 8;
      const lb = (b.personality && b.personality.leadership) || 8;
      return lb - la || b.overall - a.overall;
    });
    return sorted[0] ? sorted[0].id : null;
  }

  function autoBench(state, count, compKey) {
    const size = count || 7;
    const suspensionKey = compKey || 'league';
    const lineup = new Set((state.lineup || []).filter(Boolean));
    const squad = squadOf(state).filter(p => !lineup.has(p.id) && !isInjured(state, p) && !isSuspended(p, suspensionKey));
    const picks = [];
    const gk = squad.find(p => p.pos === 'GK');
    if (gk) picks.push(gk.id);
    squad.slice().sort((a, b) => b.overall - a.overall).forEach(p => {
      if (picks.length < size && picks.indexOf(p.id) < 0) picks.push(p.id);
    });
    return picks.slice(0, size);
  }

  function syncBench(state, compKey) {
    const suspensionKey = compKey || 'league';
    const squad = squadOf(state);
    const valid = new Set(squad.map(p => p.id));
    const lineup = new Set((state.lineup || []).filter(Boolean));
    state.bench = (state.bench || []).filter(id => valid.has(id) && !lineup.has(id));
    if (state.bench.length < 7) {
      autoBench(state, 7, suspensionKey).forEach(id => {
        if (state.bench.length < 7 && state.bench.indexOf(id) < 0 && !lineup.has(id)) state.bench.push(id);
      });
    }
    state.bench = state.bench.slice(0, 7);
    return state.bench;
  }

  function ensureLineup(state, compKey) {
    const suspensionKey = compKey || 'league';
    const squad = squadOf(state);
    if (!squad.length) {
      state.lineup = [];
      state.bench = [];
      return state.lineup;
    }
    const valid = new Set(squad.map(p => p.id));
    const seen = new Set();
    const lineup = [];
    (state.lineup || []).forEach(id => {
      const p = playerById(state, id);
      if (valid.has(id) && p && !isInjured(state, p) && !isSuspended(p, suspensionKey) && !seen.has(id)) { seen.add(id); lineup.push(id); }
    });
    if (lineup.length < 11) {
      autoLineup(state, suspensionKey).forEach(id => {
        if (lineup.length < 11 && valid.has(id) && !seen.has(id)) { seen.add(id); lineup.push(id); }
      });
    }
    state.lineup = lineup.slice(0, 11);
    if (!state.lineup.includes(state.captain)) state.captain = pickCaptain(state);
    syncBench(state, suspensionKey);
    return state.lineup;
  }

  function recordSubstitutes(state, ids) {
    (ids || []).forEach(id => {
      const p = playerById(state, id);
      if (!p || p.clubId !== state.clubId) return;
      const rating = clamp(6.0 + ((p.overall || 65) - 65) * 0.02 + (Math.random() * 0.9 - 0.45), 4.5, 9.5);
      p.apps = (p.apps || 0) + 1;
      p.ratingSum = (p.ratingSum || 0) + rating;
      p.fitness = clamp((p.fitness || 90) - 7, 30, 100);
      p.form = clamp(Math.round((p.form || 60) * 0.85 + rating * 1.5), 20, 96);
      p.morale = clamp((p.morale || 65) + 2, 20, 99);
    });
    return { ok: true };
  }

  /* ── Sponsors et billetterie ─────────────────────────────── */
  /* ── Sponsors et billetterie ─────────────────────────────── */
  function sponsorCatalog() {
    if (D.SPONSORS && D.SPONSORS.length) return D.SPONSORS;
    if (window.EFM && window.EFM.sponsors && window.EFM.sponsors.LIST) return window.EFM.sponsors.LIST;
    return [];
  }

  function sponsorSlots() {
    if (D.SPONSOR_SLOTS && D.SPONSOR_SLOTS.length) return D.SPONSOR_SLOTS;
    if (window.EFM && window.EFM.sponsors && window.EFM.sponsors.SLOTS) return window.EFM.sponsors.SLOTS;
    return [{ id: 'main', label: 'Maillot principal', short: 'Maillot', badge: 'Maillot', offerText: 'sponsor maillot principal', icon: 'shirt', weight: 1, matchFactor: 1, offerWeight: 1, sectors: null }];
  }

  function sponsorSlot(id) {
    return sponsorSlots().find(s => s.id === id) || sponsorSlots()[0];
  }

  function legacySlotForOffer(offer, used) {
    const slots = sponsorSlots();
    const available = slots.filter(s => !used.has(s.id));
    const pool = available.length ? available : slots;
    const sector = String((offer && offer.sector) || '').toLowerCase();
    const preferred = [];
    if (/équipement sportif|chaussures de sport/.test(sector)) preferred.push('kit');
    if (/agriculture|agro|food|eau|santé|médical|aliment/.test(sector)) preferred.push('training');
    if (/audio|électron|technolog|télécom|logiciel|jeu vidéo/.test(sector)) preferred.push('sleeve');
    if (/construction|banque|finance|aérien|automobile|énergie/.test(sector)) preferred.push('stadium');
    preferred.push('main', 'sleeve', 'official', 'training', 'stadium', 'kit', 'back', 'shorts');
    for (const id of preferred) {
      const slot = pool.find(s => s.id === id);
      if (slot) return slot;
    }
    return pool[0] || slots[0];
  }

  function ensureSponsorState(state) {
    if (!state) return;
    if (!state.sponsors || typeof state.sponsors !== 'object') state.sponsors = {};
    if (state.sponsor) {
      state.sponsor.slot = 'main';
      if (!state.sponsors.main) state.sponsors.main = Object.assign({}, state.sponsor, { slot: 'main' });
    }
    Object.keys(state.sponsors).forEach(slotId => {
      const sponsor = state.sponsors[slotId];
      if (!sponsor) { delete state.sponsors[slotId]; return; }
      sponsor.slot = slotId;
      if (!sponsor.until) sponsor.until = state.season + (sponsor.years || 1);
    });
    state.sponsor = state.sponsors.main || null;
    if (state.sponsorCycle == null) state.sponsorCycle = state.season;

    const used = new Set(Object.keys(state.sponsors).filter(slotId => state.sponsors[slotId]));
    if (!Array.isArray(state.sponsorOffers)) state.sponsorOffers = [];
    state.sponsorOffers.forEach(offer => {
      if (offer.slot && sponsorSlots().some(s => s.id === offer.slot)) { used.add(offer.slot); return; }
      const slot = legacySlotForOffer(offer, used);
      offer.slot = slot.id;
      used.add(slot.id);
    });
    state.sponsorOffers = state.sponsorOffers.filter(offer => !state.sponsors[offer.slot]);
    if (Array.isArray(state.mail)) {
      state.mail.forEach(mail => {
        if (mail.fromType !== 'sponsor') return;
        const offer = mail.offerId ? state.sponsorOffers.find(o => o.id === mail.offerId) : null;
        if (!mail.slot) mail.slot = offer ? offer.slot : 'main';
      });
    }
  }

  function sponsorMailSubject(brand, slot, years) {
    return 'Partenariat ' + brand + ' · ' + slot.short + ' · ' + years + ' saison' + (years > 1 ? 's' : '');
  }

  function sponsorMailBody(clubName, slot, offer) {
    const years = offer.years || 2;
    const payType = Number(offer.payType) || 0;
    const value = Number(offer.value) || 0;
    const amount = payType === 2
      ? D.money(Math.round(value / 12)) + ' par mois'
      : payType === 1
        ? D.money(value) + ' par saison'
        : D.money(value) + ' versés immédiatement';
    return 'Nous souhaitons devenir votre ' + slot.offerText + ' pour ' + years +
      ' saison' + (years > 1 ? 's' : '') + ' : ' + amount +
      ' (' + sponsorPayLabel(payType).toLowerCase() + ').';
  }

  const SPONSOR_PAY_LABELS = ['Versement immédiat', 'Versement annuel', 'Versement mensuel'];

  function sponsorPayLabel(payType) {
    return SPONSOR_PAY_LABELS[Number(payType) || 0] || SPONSOR_PAY_LABELS[0];
  }

  /* Refonte FootLord : 3 offres par emplacement (immédiat, annuel,
     mensuel), durée 2 à 4 saisons, valeur basée sur la masse salariale
     annuelle et le poids de l'emplacement. */
  function generateSponsorOffers(state, onlySlot) {
    ensureSponsorState(state);
    const club = clubOf(state);
    const catalog = sponsorCatalog();
    if (!catalog.length) return state.sponsorOffers || [];
    const annualWages = Math.max(1, Number(wageBill(state)) || 0) * 52;
    const today = todayISO(state);
    const seasonEnd = (Number(state.season) + 1) + '-06-30';
    const daysToEnd = Math.max(1, daysBetween(today, seasonEnd));

    const activeSlots = new Set(Object.keys(state.sponsors || {}).filter(slotId => state.sponsors[slotId]));
    const existingSlots = new Set((state.sponsorOffers || []).map(o => o.slot).filter(Boolean));
    const usedBrands = new Set([
      ...Object.values(state.sponsors || {}).filter(Boolean).map(s => s.code),
      ...(state.sponsorOffers || []).map(o => o.code)
    ]);
    let openSlots = sponsorSlots().filter(slot => !activeSlots.has(slot.id) && !existingSlots.has(slot.id));
    if (onlySlot) openSlots = openSlots.filter(slot => slot.id === onlySlot);
    else openSlots = openSlots.slice(0, 1);
    if (!openSlots.length) return state.sponsorOffers || [];

    const offers = (state.sponsorOffers || []).slice();
    openSlots.forEach((slot, index) => {
      const slotRng = D.makeRng(((state.season || 2026) * 8191 + (club ? club.rating : 70) * 97 + slot.id.charCodeAt(0) * 31 + index * 13) >>> 0);
      const slotPct = 0.10 * (Number(slot.weight) || 1);
      const base = annualWages * slotPct;
      const duration = 2 + Math.floor(slotRng() * 3);
      for (let payType = 0; payType < 3; payType += 1) {
        let pool = catalog.filter(brand => !usedBrands.has(brand.code));
        if (slot.sectors && slot.sectors.length) {
          const fit = pool.filter(brand => slot.sectors.includes(brand.sector));
          if (fit.length) pool = fit;
        }
        if (!pool.length) pool = catalog.filter(brand => !usedBrands.has(brand.code));
        if (!pool.length) pool = catalog.slice();
        const brand = pool[Math.floor(slotRng() * pool.length)];
        usedBrands.add(brand.code);
        let value = base * [0.75, 1.0, 1.25][payType] * [1.0, 1.1, 1.2][duration - 2];
        if (payType === 0) value *= (daysToEnd + 365 * (duration - 1)) / 365;
        value = Math.max(50000, Math.round(value / 10000) * 10000);
        offers.push({
          id: 'sp-' + brand.code + '-' + (state.season || 2026) + '-' + slot.id + '-' + payType,
          code: brand.code,
          name: brand.name,
          sector: brand.sector,
          tagline: brand.tagline,
          c1: brand.c1,
          c2: brand.c2,
          logo: brand.logo,
          slot: slot.id,
          payType,
          value,
          signing: payType === 2 ? 0 : value,
          monthly: payType === 2 ? Math.round(value / 12) : 0,
          match: 0,
          years: duration,
          duration,
          desc: brand.sector + ' · ' + brand.tagline,
          season: state.season
        });
      }
    });
    return offers.sort((a, b) => b.value - a.value);
  }

  /* Comme FootLord : le manager démarche un emplacement précis et reçoit
     trois propositions (immédiat, annuel, mensuel). */
  function requestSponsorOffers(state, slotId) {
    ensureSponsorState(state);
    const slot = sponsorSlot(slotId);
    if (!slot || slot.id !== slotId) return { error: 'Emplacement inconnu.' };
    if ((state.sponsors || {})[slotId]) return { error: 'Cet emplacement est déjà pourvu.' };
    if ((state.sponsorOffers || []).some(o => o.slot === slotId)) {
      return { error: 'Des offres sont déjà en messagerie pour cet emplacement.' };
    }
    const known = new Set((state.sponsorOffers || []).map(o => o.id));
    state.sponsorOffers = generateSponsorOffers(state, slotId);
    const added = (state.sponsorOffers || []).filter(o => !known.has(o.id));
    syncSponsorMail(state);
    state.updatedAt = Date.now();
    return { ok: true, slot, offers: added };
  }
  function hashClubId(id) {
    let h = 2166136261;
    const text = String(id);
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function generateClubSponsors(state) {
    const catalog = sponsorCatalog();
    if (!catalog.length) return;
    ensureSponsorState(state);
    state.clubSponsors = state.clubSponsors || {};
    D.LEAGUES.forEach(league => {
      league.clubs.forEach(club => {
        if (club.id === state.clubId) return;
        const rng = D.makeRng((hashClubId(club.id) + (state.season || 2026) * 97) >>> 0);
        const brand = catalog[Math.floor(rng() * catalog.length)];
        state.clubSponsors[club.id] = brand.code;
      });
    });
    const active = Object.values(state.sponsors || {}).filter(Boolean);
    const main = state.sponsors.main;
    state.clubSponsors[state.clubId] = main ? main.code : (active[0] ? active[0].code : null);
  }

  function syncSponsorMail(state) {
    if (!Array.isArray(state.mail)) state.mail = [];
    ensureSponsorState(state);
    const offers = state.sponsorOffers || [];
    const offerIds = new Set(offers.map(o => o.id));
    const club = clubOf(state);
    state.mail.forEach(m => {
      if (m.fromType !== 'sponsor' || !m.offerId) return;
      const offer = offers.find(o => o.id === m.offerId);
      if (m.status === 'pending' && !offer) { m.status = 'expired'; return; }
      if (!offer) return;
      const slot = sponsorSlot(offer.slot);
      const years = m.years || offer.years || 2;
      m.slot = slot.id;
      m.years = years;
      m.signing = offer.signing;
      m.match = offer.match;
      m.payType = offer.payType;
      m.value = offer.value;
      if (m.status === 'pending') {
        m.subject = sponsorMailSubject(m.from, slot, years);
        m.body = sponsorMailBody(club ? club.name : 'votre club', slot, offer);
      }
    });
    const known = new Set(state.mail.filter(m => m.offerId).map(m => m.offerId));
    offers.forEach(offer => {
      if (known.has(offer.id)) return;
      const slot = sponsorSlot(offer.slot);
      const years = offer.years || 2;
      state.mail.unshift({
        id: 'mail-' + offer.id,
        offerId: offer.id,
        from: offer.name,
        fromType: 'sponsor',
        subject: sponsorMailSubject(offer.name, slot, years),
        body: sponsorMailBody(club ? club.name : 'votre club', slot, offer),
        date: todayISO(state),
        read: false,
        status: 'pending',
        slot: slot.id,
        sector: offer.sector,
        logo: offer.logo,
        years,
        signing: offer.signing,
        match: offer.match,
        payType: offer.payType,
        value: offer.value
      });
      known.add(offer.id);
    });
    state.mail = state.mail.slice(0, 80);
  }

  function rejectSponsorOffer(state, offerId) {
    const offer = (state.sponsorOffers || []).find(o => o.id === offerId);
    if (!offer) return { error: 'Offre de sponsor introuvable.' };
    state.sponsorOffers = state.sponsorOffers.filter(o => o.id !== offerId);
    const mail = (state.mail || []).find(m => m.offerId === offerId);
    if (mail) mail.status = 'refused';
    state.updatedAt = Date.now();
    return { ok: true };
  }

  function markMailRead(state, id) {
    const mail = (state.mail || []).find(m => m.id === id);
    if (!mail) return;
    mail.read = true;
    state.updatedAt = Date.now();
  }

  function unreadMailCount(state) {
    return (state.mail || []).filter(m => !m.read && m.status === 'pending').length;
  }

  function markMailUnread(state, id) {
    const mail = (state.mail || []).find(m => m.id === id);
    if (!mail) return;
    mail.read = false;
    state.updatedAt = Date.now();
  }

  function markAllMailRead(state) {
    (state.mail || []).forEach(m => {
      if (m.status === 'pending') m.read = true;
    });
    state.updatedAt = Date.now();
  }

  function deleteMail(state, id) {
    const mail = (state.mail || []).find(m => m.id === id);
    if (!mail) return { error: 'Message introuvable.' };
    state.mail = (state.mail || []).filter(m => m.id !== id);
    if (mail.offerId) {
      const hadOffer = (state.sponsorOffers || []).some(o => o.id === mail.offerId);
      state.sponsorOffers = (state.sponsorOffers || []).filter(o => o.id !== mail.offerId);
      if (hadOffer) state.updatedAt = Date.now();
    }
    state.updatedAt = Date.now();
    return { ok: true, mail };
  }

  function sponsorMatchIncome(state) {
    ensureSponsorState(state);
    return Object.values(state.sponsors || {}).reduce((total, sponsor) => total + (Number(sponsor && sponsor.match) || 0), 0);
  }

  function signSponsor(state, offerId) {
    ensureSponsorState(state);
    const offer = (state.sponsorOffers || []).find(o => o.id === offerId);
    if (!offer) return { error: 'Offre de sponsor introuvable.' };
    const slot = sponsorSlot(offer.slot);
    if (state.sponsors[slot.id]) return { error: 'Cet emplacement est déjà pourvu par ' + state.sponsors[slot.id].name + '.' };
    const years = offer.years || 2;
    const legacy = offer.payType == null;
    const payType = legacy ? null : (Number(offer.payType) || 0);
    const value = Number(legacy ? offer.signing : offer.value) || 0;
    const signed = Object.assign({}, offer, {
      slot: slot.id,
      signedSeason: state.season,
      paidSeason: payType === 1 ? state.season : null,
      until: state.season + years
    });
    state.sponsors[slot.id] = signed;
    state.sponsor = state.sponsors.main || null;
    state.clubSponsors = state.clubSponsors || {};
    const main = state.sponsors.main;
    state.clubSponsors[state.clubId] = main ? main.code : (Object.values(state.sponsors).filter(Boolean)[0] || {}).code || null;
    const immediate = legacy ? value : (payType === 2 ? 0 : value);
    if (immediate) {
      state.budget += immediate;
      addTx(state, 'Sponsor ' + slot.short + ' · ' + offer.name, immediate, 'handshake');
    }
    addNews(state, 'Nouveau sponsor · ' + slot.label,
      offer.name + ' devient le ' + slot.offerText + ' du club pour ' + years + ' saison' + (years > 1 ? 's' : '') +
      '. ' + (legacy
        ? 'Prime de signature : ' + D.money(value) + (offer.match ? ', revenu par match : ' + D.money(offer.match) : '')
        : sponsorPayLabel(payType) + ' : ' + (payType === 2 ? D.money(Math.round(value / 12)) + ' par mois' : payType === 1 ? D.money(value) + ' par saison' : D.money(value))) + '.', 'good');
    (state.mail || []).forEach(m => {
      if (m.fromType !== 'sponsor') return;
      if (m.offerId === offerId) { m.status = 'accepted'; m.slot = slot.id; m.until = signed.until; }
      else if (m.status === 'pending' && m.slot === slot.id) m.status = 'closed';
    });
    state.sponsorOffers = (state.sponsorOffers || []).filter(o => o.id !== offerId && o.slot !== slot.id);
    state.updatedAt = Date.now();
    return { ok: true, offer: signed, slot };
  }

  function setTicketPrice(state, price) {
    const club = clubOf(state);
    const base = club ? club.ticket : 20;
    const next = clamp(Math.round(Number(price) || base), 5, 200);
    state.ticketPrice = next;
    state.updatedAt = Date.now();
    return { ok: true, price: next, attendance: projectedAttendance(state), gate: projectedGate(state) };
  }

  function stadiumCapacity(state, club) {
    return Math.round(Number(club && club.stadium) || 15000);
  }

  function projectedAttendance(state) {
    const club = clubOf(state);
    if (!club) return 0;
    const base = club.ticket || 20;
    const price = state.ticketPrice || base;
    const ratio = price / base;
    const demand = clamp(1.18 - (ratio - 1) * 0.75, 0.42, 1.18);
    const capacity = stadiumCapacity(state, club);
    const benefits = structureBenefitsForClub(state, state.clubId);
    const boost = 1 + clamp(Number(benefits.attendance) || 0, 0, 120) / 100;
    const fanMood = state.social ? clamp(Number(state.social.fanMood) || 65, 0, 100) : 65;
    const fanFactor = 0.92 + fanMood / 800;
    return Math.min(capacity, Math.round(capacity * 0.78 * demand * boost * fanFactor));
  }

  function projectedGate(state) {
    const club = clubOf(state);
    if (!club) return 0;
    const price = state.ticketPrice || club.ticket || 20;
    const attendance = projectedAttendance(state);
    const capacity = stadiumCapacity(state, club);
    const benefits = structureBenefitsForClub(state, state.clubId);
    const services = 1 + clamp(Number(benefits.services_revenue) || 0, 0, 150) / 100;
    return Math.round(attendance * price + attendance * 2.5 * services - capacity * 12);
  }

  /* ── Offres entrantes pour les joueurs du club ───────────── */
  function incomingWindow(state) {
    const info = mercatoInfo(state);
    return { label: info.label, open: info.openDate, close: info.closeDate };
  }

  function normalizeIncomingOfferDates(state) {
    if (!Array.isArray(state.offers)) state.offers = [];
    const today = todayISO(state);
    const win = incomingWindow(state);
    state.offers.forEach(o => {
      if (!o.kind) o.kind = 'transfer';
      if (o.status !== 'pending') return;
      /* FootLord conserve la date d'arrivée réelle de l'offre et ne la
         révèle pas avant cette date. La validité est de 7 jours après
         l'arrivée, jamais prolongée. */
      if (!o.date) o.date = today;
      const maxExpire = addDays(o.date, 7);
      let expire = o.expire || maxExpire;
      if (expire > maxExpire) expire = maxExpire;
      if (win && win.close && expire > win.close) expire = win.close;
      o.expire = expire;
    });
  }

  function ensureIncomingOffers(state) {
    normalizeIncomingOfferDates(state);
  }

  function ensurePlayerMarketFields(state) {
    (state.players || []).forEach(p => {
      if (D.ensureRoleLevels) D.ensureRoleLevels(p);
      if (typeof p.transferListed !== 'boolean') p.transferListed = false;
      if (typeof p.loanListed !== 'boolean') p.loanListed = false;
      if (typeof p.blockOffers !== 'boolean') p.blockOffers = false;
      if (p.blockOffers) {
        p.transferListed = false;
        p.loanListed = false;
      }
    });
  }

  function setPlayerMarketFlag(state, pid, key, value) {
    const p = playerById(state, pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    const on = !!value;
    if (key === 'transfer') {
      const was = !!p.transferListed;
      p.transferListed = on;
      if (on) p.blockOffers = false;
      if (on && !was) p.morale = Math.max(0, Number(p.morale || 70) - 2);
    } else if (key === 'loan') {
      p.loanListed = on;
      if (on) p.blockOffers = false;
    } else if (key === 'block') {
      p.blockOffers = on;
      if (on) {
        p.transferListed = false;
        p.loanListed = false;
      }
    } else {
      return { error: 'Action inconnue.' };
    }
    state.updatedAt = Date.now();
    return { ok: true, player: p };
  }

  function generateIncomingOffers(state, window, maxCount, options) {
    if (!Array.isArray(state.offers)) state.offers = [];
    const opts = options || {};
    const win = window || incomingWindow(state);
    if (!win || !win.open || !win.close) return [];
    const today = opts.date || todayISO(state);
    if (today > win.close) return [];
    if (today < win.open) return [];
    const seed = (((state.season || 2026) * 7919 + Number(String(win.open).replace(/-/g, '')) + (opts.date ? Number(String(opts.date).replace(/-/g, '')) : 0)) >>> 0);
    const rng = D.makeRng(seed);
    const alreadyOffered = new Set((state.offers || []).filter(o => o.status === 'pending' && (!o.expire || o.expire >= today)).map(o => o.pid));
    const base = squadOf(state).filter(p => !p.loanFrom && p.age >= 18 && !alreadyOffered.has(p.id));
    const recentlyTransferred = p => Number(p.lastTransferDate) > 0 && daysBetween(p.lastTransferDate, today) < 100;
    const transferCandidates = base.filter(p => p.transferListed && !p.blockOffers && !recentlyTransferred(p));
    const loanCandidates = base.filter(p => p.loanListed && !p.blockOffers && !recentlyTransferred(p));
    const normalCandidates = base.filter(p => !p.transferListed && !p.loanListed && !p.blockOffers && !recentlyTransferred(p) && p.overall >= 58 && p.joinedSeason !== state.season);
    const clubs = [];
    D.LEAGUES.forEach(l => l.clubs.forEach(c => { if (c.id !== state.clubId) clubs.push(c); }));
    const picked = [];
    const chosen = new Set();
    const pickFrom = (list, kind, chance) => {
      const pool = (list || []).filter(p => !chosen.has(p.id));
      if (!pool.length) return false;
      if (rng() > chance) return false;
      const p = pool[Math.floor(rng() * pool.length)];
      chosen.add(p.id);
      picked.push({ p, kind });
      return true;
    };

    if (opts.daily) {
      /* Cadence FootLord : chaque jour, 20 % par joueur listé et une
         probabilité faible par joueur normal. */
      const pending = (state.offers || []).filter(o => o.status === 'pending' && (!o.expire || o.expire >= today)).length;
      const cap = 12;
      const push = (p, kind) => {
        if (!p || chosen.has(p.id) || pending + picked.length >= cap) return false;
        chosen.add(p.id);
        picked.push({ p, kind });
        return true;
      };
      transferCandidates.forEach(p => { if (rng() < 0.20) push(p, 'transfer'); });
      loanCandidates.forEach(p => { if (rng() < 0.20) push(p, 'loan'); });
      const normalPool = normalCandidates.filter(p => !chosen.has(p.id));
      normalPool.forEach(p => {
        if (rng() < 1 / Math.max(1, normalPool.length * 3.5)) push(p, 'transfer');
      });
    } else if (maxCount) {
      /* Une journée d'avancement : un joueur listé attire les clubs. */
      pickFrom(transferCandidates, 'transfer', 0.65);
      pickFrom(loanCandidates, 'loan', 0.65);
      if (!picked.length) pickFrom(normalCandidates, 'transfer', 0.65);
    } else {
      /* Ouverture du mercato : plusieurs clubs se manifestent. */
      const target = 2 + Math.floor(rng() * 3);
      let guard = 0;
      while (picked.length < target && guard++ < 8) {
        const before = picked.length;
        if (transferCandidates.length && picked.length < target) pickFrom(transferCandidates, 'transfer', 0.85);
        if (loanCandidates.length && picked.length < target) pickFrom(loanCandidates, 'loan', 0.85);
        if (picked.length === before && picked.length < target) pickFrom(normalCandidates, 'transfer', 0.75);
        if (picked.length === before) break;
      }
    }
    if (!picked.length) return [];

    const created = [];
    picked.forEach(({ p, kind }) => {
      const baseFee = Math.max(10000, Math.round(transferValueFor(p) * (0.8 + rng() * 0.6) / 10000) * 10000);
      const needed = kind === 'loan'
        ? Math.max(10000, Math.round((Number(p.wage) || 5000) * 52 * 0.75))
        : baseFee * 1.1;
      const eligible = clubs.filter(c => c.rating >= Math.max(58, p.overall - 6) && c.rating <= 92 && Number(c.budget || 0) >= needed);
      if (!eligible.length) return;
      const buyer = eligible[Math.floor(rng() * eligible.length)];
      /* L'offre arrive aujourd'hui : elle n'existe pas avant que le
         calendrier n'atteigne cette date. */
      const date = today;
      const expireRaw = addDays(today, 7);
      const expire = expireRaw > win.close ? win.close : expireRaw;
      const offer = {
        id: 'off-' + uid(),
        pid: p.id,
        clubId: buyer.id,
        kind: kind === 'loan' ? 'loan' : 'transfer',
        date,
        expire,
        status: 'pending',
        notified: false,
        created: today,
        window: win.label
      };
      if (offer.kind === 'loan') {
        offer.fee = 0;
        offer.loanWageShare = [50, 75, 100][Math.floor(rng() * 3)];
        const roll = rng();
        offer.loanClause = roll < 0.4 ? 0 : roll < 0.8 ? 1 : 2;
        offer.loanOptionFee = offer.loanClause
          ? Math.max(10000, Math.round(transferValueFor(p) * (0.95 + rng() * 0.3) / 10000) * 10000)
          : 0;
      } else {
        offer.fee = baseFee;
      }
      created.push(offer);
    });

    state.offers.push(...created);
    state.offers = state.offers.slice(-40);
    return created;
  }

  function processOffers(state) {
    if (!Array.isArray(state.offers)) { state.offers = []; return; }
    const today = todayISO(state);
    let arrived = 0;
    let expired = 0;
    state.offers.forEach(o => {
      if (o.status !== 'pending') return;
      if (!o.notified && o.date <= today) {
        o.notified = true;
        arrived += 1;
      }
      if (o.expire < today || (o.date && o.expire < o.date) || (o.date && daysBetween(o.date, today) > 7)) {
        o.status = 'expired';
        expired += 1;
      }
    });
    /* Les offres arrivent directement dans la messagerie avec le joueur,
       le club acheteur et les boutons d'action. Pas d'annonce générique. */
    if (state.offers.length > 60) state.offers = state.offers.slice(-60);
    state.offers = state.offers.filter(o => o.status === 'pending' || daysBetween(o.date, today) < 30);
  }

  function acceptIncomingOffer(state, id, feeOverride) {
    const offer = (state.offers || []).find(o => o.id === id && o.status === 'pending');
    if (!offer) return { error: 'Offre introuvable.' };
    if (offer.kind === 'loan') return { error: 'Utilisez l\'offre de prêt.' };
    if (!isMercatoOpen(state)) return { error: 'Le mercato est fermé.' };
    const p = playerById(state, offer.pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (squadOf(state).length <= 17) return { error: 'Effectif trop court : conservez au moins 17 joueurs.' };
    const buyer = D.findClub ? D.findClub(offer.clubId) : null;
    const fee = Math.max(0, Math.round(Number(feeOverride) || Number(offer.fee) || 0));
    p.clubId = offer.clubId;
    p.contract = 3;
    p.joinedSeason = state.season;
    p.lastTransferDate = todayISO(state);
    p.transferListed = false;
    p.loanListed = false;
    p.blockOffers = false;
    state.budget += fee;
    if (state.aiBudgets && state.aiBudgets[offer.clubId] != null) {
      state.aiBudgets[offer.clubId] = Math.max(0, Number(state.aiBudgets[offer.clubId]) - fee);
    }
    addTx(state, 'Vente · ' + p.name, fee, 'user-minus');
    addNews(state, 'Départ de ' + p.name,
      'Le joueur rejoint ' + (buyer ? buyer.name : 'un autre club') + ' pour ' + D.money(fee) + '.', 'info');
    socialTransferPost(state, p, fee, 'out');
    logTransfer(state, {
      dir: 'out', kind: 'transfer', fee, pid: p.id, name: p.name, pos: p.pos,
      age: p.age, overall: p.overall, otherId: offer.clubId,
      otherName: buyer ? buyer.name : 'Club inconnu'
    });
    state.offers = state.offers.filter(o => o.id !== id);
    if (state.saleOffers) delete state.saleOffers[p.id];
    state.market = (state.market || []).filter(m => m.pid !== p.id);
    state.lineup = autoLineup(state);
    state.bench = autoBench(state, 7);
    if (state.captain === p.id) state.captain = pickCaptain(state);
    offer.fee = fee;
    state.updatedAt = Date.now();
    return { ok: true, player: p, offer, fee };
  }

  function acceptIncomingLoan(state, id) {
    const offer = (state.offers || []).find(o => o.id === id && o.status === 'pending');
    if (!offer) return { error: 'Offre introuvable.' };
    if (offer.kind !== 'loan') return { error: 'Cette offre n\'est pas un prêt.' };
    if (!isMercatoOpen(state)) return { error: 'Le mercato est fermé.' };
    const p = playerById(state, offer.pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (p.loanFrom) return { error: 'Un joueur déjà prêté ne peut pas repartir en prêt.' };
    if (squadOf(state).length <= 17) return { error: 'Effectif trop court : conservez au moins 17 joueurs.' };
    const buyer = D.findClub ? D.findClub(offer.clubId) : null;
    p.clubId = offer.clubId;
    p.loanFrom = state.clubId;
    p.loanOut = true;
    p.loanShare = Math.max(0, Math.min(100, Number(offer.loanWageShare) || 100));
    p.loanSeason = state.season;
    p.loanClause = Math.max(0, Math.min(2, Number(offer.loanClause) || 0));
    p.loanOptionFee = p.loanClause > 0 ? Math.max(0, Number(offer.loanOptionFee) || 0) : 0;
    p.lastTransferDate = todayISO(state);
    p.transferListed = false;
    p.loanListed = false;
    p.blockOffers = false;
    state.offers = state.offers.filter(o => o.id !== id);
    state.lineup = autoLineup(state);
    state.bench = autoBench(state, 7);
    if (state.captain === p.id) state.captain = pickCaptain(state);
    addNews(state, 'Prêt conclu : ' + p.name,
      (buyer ? buyer.name : 'Un club') + ' accueille le joueur en prêt. Salaire pris en charge à ' + p.loanShare + ' %' +
      (p.loanClause === 1 ? ', option d\'achat ' + D.money(p.loanOptionFee) : p.loanClause === 2 ? ', obligation d\'achat ' + D.money(p.loanOptionFee) : '') + '.', 'good');
    logTransfer(state, {
      dir: 'out', kind: 'loan', fee: 0, pid: p.id, name: p.name, pos: p.pos,
      age: p.age, overall: p.overall, otherId: offer.clubId,
      otherName: buyer ? buyer.name : 'Club inconnu'
    });
    state.updatedAt = Date.now();
    return { ok: true, player: p, offer };
  }

  function rejectIncomingOffer(state, id) {
    const offer = (state.offers || []).find(o => o.id === id && o.status === 'pending');
    if (!offer) return { error: 'Offre introuvable.' };
    offer.status = 'rejected';
    state.updatedAt = Date.now();
    return { ok: true };
  }

  function roundOfferFee(value) {
    return Math.max(10000, Math.round((Number(value) || 0) / 10000) * 10000);
  }

  function pickWeighted(weights) {
    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < weights.length; i += 1) {
      roll -= weights[i];
      if (roll < 0) return i;
    }
    return weights.length - 1;
  }

  function counterIncomingOffer(state, id, amount) {
    const offer = (state.offers || []).find(o => o.id === id && o.status === 'pending');
    if (!offer) return { error: 'Offre introuvable.' };
    if (offer.kind === 'loan') return { error: 'La négociation des prêts arrivera séparément.' };
    if (!isMercatoOpen(state)) return { error: 'Le mercato est fermé.' };
    const p = playerById(state, offer.pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (squadOf(state).length <= 17) return { error: 'Effectif trop court : conservez au moins 17 joueurs.' };
    const ask = roundOfferFee(amount);
    if (ask <= Number(offer.fee || 0)) {
      const res = acceptIncomingOffer(state, id);
      return Object.assign({}, res, {
        accepted: true,
        message: res.error ? res.error : 'Vente conclue pour ' + D.money(res.fee) + '.'
      });
    }
    const lastAsk = Number(offer.negLastAsk) || 0;
    if (lastAsk > 0 && ask > lastAsk) {
      offer.status = 'rejected';
      addNews(state, 'Négociation rompue',
        'Vous avez augmenté votre demande : le club retire son offre pour ' + p.name + '.', 'warn');
      state.updatedAt = Date.now();
      return { ok: true, rejected: true, message: 'Votre demande a augmenté : le club retire son offre.' };
    }
    if (lastAsk > 0 && ask === lastAsk && Number(offer.negNoChange) > 0) {
      offer.status = 'rejected';
      addNews(state, 'Négociation rompue',
        'Vous avez répété la même demande : le club retire son offre pour ' + p.name + '.', 'warn');
      state.updatedAt = Date.now();
      return { ok: true, rejected: true, message: 'Même demande répétée : le club retire son offre.' };
    }

    const pct = (1 - Number(offer.fee || 0) / Math.max(ask, 1)) * 100;
    let weights;
    if (pct < 5) weights = [1, 3, 16, 80];
    else if (pct < 10) weights = [5, 10, 20, 65];
    else if (pct < 15) weights = [10, 25, 25, 35];
    else if (pct < 20) weights = [15, 30, 30, 25];
    else if (pct < 25) weights = [25, 35, 25, 15];
    else if (pct < 30) weights = [40, 30, 25, 5];
    else if (pct < 50) weights = [60, 30, 8, 2];
    else if (pct < 75) weights = [90, 8, 2, 0];
    else weights = [100, 0, 0, 0];

    const buyer = D.findClub ? D.findClub(offer.clubId) : null;
    const budget = Number(state.aiBudgets && state.aiBudgets[offer.clubId]);
    const cap = Math.max(Number(offer.fee || 0), Math.min(budget > 0 ? budget : Infinity, Number(offer.fee || 0) * 3));
    if (ask > cap) weights = [100, 0, 0, 0];
    const outcome = pickWeighted(weights);
    let tension = Number(offer.negTension) || 0;
    let counter = Number(offer.fee || 0);
    let status = 'not_accepted';
    if (outcome === 3) {
      const res = acceptIncomingOffer(state, id, ask);
      return Object.assign({}, res, {
        accepted: true,
        message: res.error ? res.error : 'Vente conclue pour ' + D.money(res.fee) + '.'
      });
    }
    if (outcome === 2) {
      counter = Number(offer.fee || 0) + (ask - Number(offer.fee || 0)) * (0.3 + Math.random() * 0.4);
      status = 'good';
    } else if (outcome === 1) {
      counter = Number(offer.fee || 0) + (ask - Number(offer.fee || 0)) * (0.1 + Math.random() * 0.2);
      status = 'bad';
      tension += 0.2;
    } else {
      tension += 0.4;
    }
    tension = Math.min(1, tension);
    offer.negTension = tension;
    offer.negNoChange = lastAsk === ask ? (Number(offer.negNoChange) || 0) + 1 : 0;
    offer.negLastAsk = ask;
    if (tension >= 1) {
      offer.status = 'rejected';
      addNews(state, 'Négociation rompue',
        'Le club met fin aux discussions pour ' + p.name + '.', 'warn');
      state.updatedAt = Date.now();
      return { ok: true, rejected: true, message: 'Le club met fin aux négociations.' };
    }
    offer.fee = roundOfferFee(Math.min(counter, cap));
    state.updatedAt = Date.now();
    const text = status === 'good'
      ? 'Le club se rapproche : ' + D.money(offer.fee) + '.'
      : status === 'bad'
        ? 'Le club augmente un peu : ' + D.money(offer.fee) + '.'
        : 'Le club maintient son offre : ' + D.money(offer.fee) + '.';
    return { ok: true, countered: true, status, fee: offer.fee, tension, message: text };
  }

  function counterIncomingLoan(state, id, share, optionFee) {
    const offer = (state.offers || []).find(o => o.id === id && o.status === 'pending');
    if (!offer) return { error: 'Offre introuvable.' };
    if (offer.kind !== 'loan') return { error: 'Cette offre n\'est pas un prêt.' };
    if (!isMercatoOpen(state)) return { error: 'Le mercato est fermé.' };
    const p = playerById(state, offer.pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (p.loanFrom) return { error: 'Un joueur déjà prêté ne peut pas repartir en prêt.' };
    if (squadOf(state).length <= 17) return { error: 'Effectif trop court : conservez au moins 17 joueurs.' };
    const clause = Math.max(0, Math.min(2, Number(offer.loanClause) || 0));
    const roundShare = v => Math.max(0, Math.min(100, Math.round((Number(v) || 0) / 5) * 5));
    let wantShare = roundShare(share);
    let wantFee = clause > 0 ? roundOfferFee(optionFee) : 0;
    const currentShare = roundShare(offer.loanWageShare);
    const currentFee = clause > 0 ? roundOfferFee(offer.loanOptionFee) : 0;
    wantShare = Math.max(currentShare, wantShare);
    if (clause > 0) wantFee = Math.max(currentFee, wantFee);

    if (wantShare <= currentShare && (clause === 0 || wantFee <= currentFee)) {
      offer.loanWageShare = wantShare;
      offer.loanOptionFee = wantFee;
      const res = acceptIncomingLoan(state, id);
      return Object.assign({}, res, {
        accepted: true,
        message: res.error ? res.error : 'Prêt accepté : ' + (Number(wantShare)) + ' % du salaire' + (clause > 0 ? ' et option à ' + D.money(wantFee) : '') + '.'
      });
    }

    const lastShare = Number(offer.loanNegLastShare) || 0;
    const lastFee = Number(offer.loanNegLastFee) || 0;
    if ((lastShare > 0 && wantShare > lastShare) || (clause > 0 && lastFee > 0 && wantFee > lastFee)) {
      offer.status = 'rejected';
      addNews(state, 'Négociation de prêt rompue',
        'Vous avez augmenté votre demande : le club retire son offre de prêt pour ' + p.name + '.', 'warn');
      state.updatedAt = Date.now();
      return { ok: true, rejected: true, message: 'Votre demande a augmenté : le club retire son offre.' };
    }
    if (lastShare > 0 && lastShare === wantShare && (clause === 0 || lastFee === wantFee) && Number(offer.loanNegNoChange) > 0) {
      offer.status = 'rejected';
      addNews(state, 'Négociation de prêt rompue',
        'Vous avez répété la même demande : le club retire son offre de prêt pour ' + p.name + '.', 'warn');
      state.updatedAt = Date.now();
      return { ok: true, rejected: true, message: 'Même demande répétée : le club retire son offre.' };
    }

    const evalAspect = (current, want) => {
      if (want <= current) return { status: 3, counter: want, delta: 0 };
      const pct = (1 - current / Math.max(want, 1)) * 100;
      let weights;
      if (pct < 5) weights = [1, 3, 16, 80];
      else if (pct < 10) weights = [5, 10, 20, 65];
      else if (pct < 15) weights = [10, 25, 25, 35];
      else if (pct < 20) weights = [15, 30, 30, 25];
      else if (pct < 25) weights = [25, 35, 25, 15];
      else if (pct < 30) weights = [40, 30, 25, 5];
      else if (pct < 50) weights = [60, 30, 8, 2];
      else if (pct < 75) weights = [90, 8, 2, 0];
      else weights = [100, 0, 0, 0];
      const outcome = pickWeighted(weights);
      if (outcome === 3) return { status: 3, counter: want, delta: 0 };
      if (outcome === 2) return { status: 2, counter: current + (want - current) * (0.3 + Math.random() * 0.4), delta: 0 };
      if (outcome === 1) return { status: 1, counter: current + (want - current) * (0.1 + Math.random() * 0.2), delta: 0.2 };
      return { status: 0, counter: current, delta: 0.4 };
    };
    const shareEval = evalAspect(currentShare, wantShare);
    const feeEval = clause > 0 ? evalAspect(currentFee, wantFee) : { status: 3, counter: 0, delta: 0 };
    let tension = Math.min(1, (Number(offer.loanNegTension) || 0) + shareEval.delta + feeEval.delta);
    offer.loanNegTension = tension;
    offer.loanNegNoChange = lastShare === wantShare && (clause === 0 || lastFee === wantFee)
      ? (Number(offer.loanNegNoChange) || 0) + 1
      : 0;
    offer.loanNegLastShare = wantShare;
    offer.loanNegLastFee = clause > 0 ? wantFee : 0;
    if (tension >= 1) {
      offer.status = 'rejected';
      addNews(state, 'Négociation de prêt rompue',
        'Le club met fin aux discussions de prêt pour ' + p.name + '.', 'warn');
      state.updatedAt = Date.now();
      return { ok: true, rejected: true, message: 'Le club met fin aux négociations.' };
    }
    const finalStatus = shareEval.status === 0 || feeEval.status === 0 ? 0
      : shareEval.status === 1 || feeEval.status === 1 ? 1
        : shareEval.status === 2 || feeEval.status === 2 ? 2 : 3;
    if (finalStatus === 3) {
      offer.loanWageShare = wantShare;
      offer.loanOptionFee = wantFee;
      const res = acceptIncomingLoan(state, id);
      return Object.assign({}, res, {
        accepted: true,
        message: res.error ? res.error : 'Prêt accepté : ' + wantShare + ' % du salaire' + (clause > 0 ? ' et option à ' + D.money(wantFee) : '') + '.'
      });
    }
    offer.loanWageShare = roundShare(Math.min(shareEval.counter, wantShare));
    if (clause > 0) offer.loanOptionFee = roundOfferFee(Math.min(feeEval.counter, wantFee));
    state.updatedAt = Date.now();
    const parts = [];
    parts.push(offer.loanWageShare + ' % du salaire');
    if (clause > 0) parts.push('option à ' + D.money(offer.loanOptionFee));
    const text = finalStatus === 2
      ? 'Le club se rapproche : ' + parts.join(' et ') + '.'
      : finalStatus === 1
        ? 'Le club augmente un peu : ' + parts.join(' et ') + '.'
        : 'Le club maintient son offre : ' + parts.join(' et ') + '.';
    return { ok: true, countered: true, status: finalStatus === 2 ? 'good' : finalStatus === 1 ? 'bad' : 'not_accepted', share: offer.loanWageShare, fee: offer.loanOptionFee, tension, message: text };
  }

  const INDIVIDUAL_FOCUS = {
    finition: { label: 'Finition', attrs: ['shoot'], icon: 'target' },
    passe: { label: 'Passe', attrs: ['pass'], icon: 'git-branch' },
    dribble: { label: 'Dribble', attrs: ['dribble'], icon: 'move' },
    vitesse: { label: 'Vitesse', attrs: ['pace'], icon: 'zap' },
    defense: { label: 'Défense', attrs: ['defend'], icon: 'shield' },
    physique: { label: 'Physique', attrs: ['physical'], icon: 'dumbbell' },
    gardien: { label: 'Gardien', attrs: ['reflexes', 'handling'], icon: 'hand' }
  };

  /* ── Force d'une équipe ─────────────────────────────────── */
  function strengthFor(state, clubId, isUser) {
    if (String(clubId).indexOf('nt-') === 0) {
      const code = String(clubId).slice(3);
      const nation = state.nations && state.nations[code];
      const rating = nation ? (nation.strength || 70) : 70;
      return { attack: rating, defense: rating, overall: rating, fit: 1 };
    }
    const formation = isUser ? formationOf(state) : D.FORMATIONS['4-3-3'];
    const ids = isUser ? state.lineup : autoLineupFor(state, clubId, '4-3-3');
    const club = D.findClub ? D.findClub(clubId) : D.CLUB_BY_ID[clubId];
    const players = ids.map(id => playerById(state, id)).filter(p => p && p.clubId === clubId);

    if (!players.length) {
      /* Club sans effectif chargé (autre pays, coupe de fond) : on utilise
         sa réputation pour éviter que tous les matchs finissent 55-55. */
      const rating = club ? Math.max(42, Math.min(88, club.rating || 60)) : 55;
      return { attack: rating, defense: rating, overall: rating, fit: 1 };
    }

    const byCat = { GK: [], DEF: [], MIL: [], ATT: [] };
    formation.slots.forEach((slot, i) => {
      const p = playerById(state, ids[i]);
      if (!p) return;
      const role = D.slotRole ? D.slotRole(slot) : 'CM';
      const rating = D.roleRating ? D.roleRating(p, role) : (p.overall || 60);
      const cat = role === 'GK' ? 'GK'
        : ['CD', 'LB', 'RB'].indexOf(role) >= 0 ? 'DEF'
          : ['ST', 'LW', 'RW'].indexOf(role) >= 0 ? 'ATT' : 'MIL';
      byCat[cat].push(rating);
    });
    const avg = (arr, fallback) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : fallback;

    const gk = avg(byCat.GK, avg(byCat.DEF, 62) - 2);
    const def = avg(byCat.DEF, 62);
    const mid = avg(byCat.MIL, 62);
    const att = avg(byCat.ATT, 62);
    const fit = 1;

    const avgFitness = players.reduce((a, p) => a + p.fitness, 0) / players.length;
    const avgForm = players.reduce((a, p) => a + p.form, 0) / players.length;

    let attack = att * 0.52 + mid * 0.32 + def * 0.16;
    let defense = def * 0.46 + gk * 0.30 + mid * 0.24;

    attack *= 0.95 + (avgForm - 60) * 0.0015;
    defense *= 0.95 + (avgForm - 60) * 0.0015;
    attack *= 0.95 + (avgFitness - 88) * 0.003;
    defense *= 0.95 + (avgFitness - 88) * 0.003;

    if (isUser) {
      attack *= 0.96 + state.morale * 0.0006;
      defense *= 0.96 + state.morale * 0.0006;

      const cap = state.captain ? playerById(state, state.captain) : null;
      if (cap && players.some(p => p.id === cap.id)) {
        const lead = ((cap.personality && cap.personality.leadership) || 8) / 20;
        attack *= 1 + lead * 0.018;
        defense *= 1 + lead * 0.018;
      }
    }

    attack *= fit;
    defense *= fit;

    return {
      attack: clamp(attack, 35, 96),
      defense: clamp(defense, 35, 96),
      overall: clamp((attack + defense) / 2, 35, 96),
      fit
    };
  }

  /* ── Aléas ──────────────────────────────────────────────── */
  function forceFromAverage(average) {
    let force = clamp(Number(average) || 60, 20, 95);
    for (let i = 0; i < 4; i += 1) force = Math.pow(force, 1.75) / 20;
    return force;
  }

  function matchForceFor(state, clubId, isUser) {
    const formation = isUser ? formationOf(state) : D.FORMATIONS['4-3-3'];
    const ids = isUser ? state.lineup : autoLineupFor(state, clubId, '4-3-3');
    const values = [];
    formation.slots.forEach((slot, i) => {
      const p = playerById(state, ids[i]);
      if (!p || p.clubId !== clubId) return;
      const role = D.slotRole ? D.slotRole(slot) : 'CM';
      const base = D.roleRating ? D.roleRating(p, role) : (p.overall || 60);
      const value = base - 10
        + (Number(p.fitness) - 80) / 10
        + ((Number(p.form) || 60) - 60) * 0.05
        + ((Number(p.morale) || 65) - 65) * 0.03;
      values.push(clamp(value, 20, 95));
    });
    if (!values.length) {
      const club = D.findClub ? D.findClub(clubId) : D.CLUB_BY_ID[clubId];
      return forceFromAverage(club ? (club.rating || 60) : 55);
    }
    const average = values.reduce((sum, v) => sum + v, 0) / values.length;
    let force = forceFromAverage(average);
    const missing = Math.max(0, 11 - values.length);
    if (missing) force *= Math.pow(0.6, missing);
    return force;
  }

  /* ── Consignes (styles FootLord) ─────────────────────────── */
  const TACTIC_STYLES = [
    { key: 'contre', label: 'Contre', icon: 'zap' },
    { key: 'possession', label: 'Possession', icon: 'layers' },
    { key: 'direct', label: 'Jeu direct', icon: 'move-right' },
    { key: 'pressing', label: 'Pressing', icon: 'wind' },
    { key: 'equilibre', label: 'Équilibré', icon: 'scale' },
    { key: 'long', label: 'Jeu long', icon: 'arrow-up' },
    { key: 'tikitaka', label: 'Tiki-taka', icon: 'repeat' },
    { key: 'bus', label: 'Bus défensif', icon: 'shield' }
  ];
  const TACTIC_MENTALITIES = [0.2, 0.35, 0.5, 0.65, 0.8];
  const TACTIC_MENTALITY_LABELS = ['Très défensif', 'Défensif', 'Neutre', 'Offensif', 'Très offensif'];

  function ensureTactics(state) {
    if (!state) return null;
    if (!state.tactics) state.tactics = { formation: '4-3-3', mentality: 'equilibre' };
    const t = state.tactics;
    if (!TACTIC_STYLES.some(s => s.key === t.style)) t.style = 'equilibre';
    if (['bas', 'equilibre', 'haut'].indexOf(t.shots) < 0) t.shots = 'equilibre';
    if (['tot', 'normal', 'tardif', 'jamais'].indexOf(t.subs) < 0) t.subs = 'normal';
    if (t.mentalityLevel == null) {
      t.mentalityLevel = t.mentality === 'offensif' ? 3 : t.mentality === 'defensif' ? 1 : 2;
    }
    t.mentalityLevel = clamp(Number(t.mentalityLevel) || 0, 0, 4);
    t.mentality = ['defensif', 'defensif', 'equilibre', 'offensif', 'offensif'][t.mentalityLevel];
    return t;
  }

  function tacticMentalityValue(state) {
    ensureTactics(state);
    return TACTIC_MENTALITIES[clamp(Number(state.tactics.mentalityLevel) || 0, 0, 4)];
  }

  /* ── Tireurs (penalty, coup franc, corner) ──────────────── */
  const SET_PIECE_ROLES = [
    { key: 'penalty', label: 'Penalty' },
    { key: 'freekick', label: 'Coup franc' },
    { key: 'corner', label: 'Corner' }
  ];

  function setPieceScore(p, role) {
    const attrs = (p && p.attrs) || {};
    const overall = Number(p && p.overall) || 60;
    if (role === 'penalty') return ((Number(attrs.shoot) || overall) + 2 * overall) / 3;
    if (role === 'freekick') return Number(attrs.shoot) || overall;
    return Number(attrs.pass) || overall;
  }

  function ensureSetPieceRoles(state) {
    if (!state) return null;
    if (!state.setPieceRoles || typeof state.setPieceRoles !== 'object') state.setPieceRoles = {};
    const roles = state.setPieceRoles;
    const pool = squadOf(state).filter(p => !isInjured(state, p));
    SET_PIECE_ROLES.forEach(def => {
      if (!Array.isArray(roles[def.key])) roles[def.key] = [];
      roles[def.key] = roles[def.key]
        .map(String)
        .filter(id => pool.some(p => String(p.id) === id))
        .slice(0, 5);
      if (!roles[def.key].length) {
        roles[def.key] = pool
          .filter(p => p.posCat !== 'GK')
          .slice()
          .sort((a, b) => setPieceScore(b, def.key) - setPieceScore(a, def.key))
          .slice(0, 5)
          .map(p => String(p.id));
      }
    });
    return roles;
  }

  function setPieceTakers(state, role) {
    const roles = ensureSetPieceRoles(state);
    const ids = (roles && roles[role]) || [];
    const out = [];
    ids.forEach(id => {
      const p = playerById(state, id);
      if (p && p.clubId === state.clubId && out.indexOf(p) < 0) out.push(p);
    });
    return out;
  }

  function addSetPieceTaker(state, role, pid) {
    if (!SET_PIECE_ROLES.some(r => r.key === role)) return { error: 'Rôle inconnu.' };
    const p = playerById(state, pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (p.posCat === 'GK') return { error: 'Un gardien ne peut pas être tireur.' };
    const roles = ensureSetPieceRoles(state);
    const list = roles[role].slice();
    if (list.indexOf(String(pid)) >= 0) return { error: 'Ce joueur figure déjà dans la liste.' };
    if (list.length >= 5) return { error: 'Cinq tireurs maximum.' };
    list.push(String(pid));
    roles[role] = list;
    state.updatedAt = Date.now();
    return { ok: true, role, list };
  }

  function removeSetPieceTaker(state, role, pid) {
    const roles = ensureSetPieceRoles(state);
    if (!roles[role]) return { error: 'Rôle inconnu.' };
    roles[role] = roles[role].filter(id => String(id) !== String(pid));
    state.updatedAt = Date.now();
    return { ok: true, role, list: roles[role] };
  }

  function clubAttrAverage(state, clubId, attrs, isUser) {
    const ids = isUser ? state.lineup : autoLineupFor(state, clubId, '4-3-3');
    const players = (ids || []).map(id => playerById(state, id)).filter(p => p && p.clubId === clubId);
    let total = 0;
    let count = 0;
    players.forEach(p => {
      const a = p.attrs || {};
      attrs.forEach(key => {
        const v = Number(a[key] != null ? a[key] : (p.overall || 60));
        if (isFinite(v)) { total += v; count += 1; }
      });
    });
    return count ? total / count : 62;
  }

  /* Modificateurs de style et de mentalité inspirés de FootLord :
     contre, possession, jeu direct, pressing, équilibré, jeu long,
     tiki-taka et bus défensif, avec une mentalité de 0,2 à 0,8. */
  function tacticModsFor(state, opponentId) {
    ensureTactics(state);
    const style = state.tactics.style;
    const mine = attrs => clubAttrAverage(state, state.clubId, attrs, true);
    const theirs = attrs => clubAttrAverage(state, opponentId, attrs, false);
    const ratio = (a, b, exp) => clamp(Math.pow(a / Math.max(1, b), exp == null ? 0.5 : exp), 0.88, 1.12);
    const m = tacticMentalityValue(state);
    const mentalityAttack = 1 + (m - 0.5) * 0.5;
    const mentalityDefense = 1 - (m - 0.5) * 0.45;
    let atk = 1;
    let def = 1;
    if (style === 'contre') { atk *= ratio(mine(['pace']), theirs(['pace']), 0.6); def *= 1.04; }
    else if (style === 'possession') { atk *= ratio(mine(['pass']), theirs(['pass']), 0.5); def *= 1.02; }
    else if (style === 'direct') { atk *= 1.05; def *= 0.97; }
    else if (style === 'pressing') { atk *= ratio(mine(['physical']), theirs(['physical']), 0.5) * 1.03; def *= 1.02; }
    else if (style === 'long') { atk *= 0.97; def *= 1.03; }
    else if (style === 'tikitaka') { atk *= ratio(mine(['pass', 'dribble']), theirs(['pass', 'defend']), 0.5); def *= 0.98; }
    else if (style === 'bus') { atk *= 0.85; def *= 1.15; }
    const goals = (state.tactics.shots === 'bas' ? 0.92 : state.tactics.shots === 'haut' ? 1.08 : 1)
      * (1 + Math.abs(m - 0.5) * 0.12);
    return {
      attack: clamp(mentalityAttack * atk, 0.8, 1.2),
      defense: clamp(mentalityDefense * def, 0.8, 1.2),
      goals: clamp(goals, 0.85, 1.2)
    };
  }

  function matchLambdas(state, homeId, awayId) {
    const nationForce = (id) => {
      const code = String(id).slice(3);
      const nation = state.nations && state.nations[code];
      return forceFromAverage(nation ? (nation.strength || 70) : 70);
    };
    let forceH = String(homeId).indexOf('nt-') === 0
      ? nationForce(homeId)
      : matchForceFor(state, homeId, homeId === state.clubId);
    let forceA = String(awayId).indexOf('nt-') === 0
      ? nationForce(awayId)
      : matchForceFor(state, awayId, awayId === state.clubId);
    const homeAdvantage = String(homeId).indexOf('nt-') === 0
      ? 0
      : (Number(structureBenefitsForClub(state, homeId).home_advantage) || 0);
    forceH *= 1.05 * (1 + clamp(homeAdvantage, 0, 30) / 100);
    let goalsH = 1;
    let goalsA = 1;
    if (homeId === state.clubId) {
      const mods = tacticModsFor(state, awayId);
      forceH *= mods.attack;
      forceA /= mods.defense;
      goalsH *= mods.goals;
    } else if (awayId === state.clubId) {
      const mods = tacticModsFor(state, homeId);
      forceA *= mods.attack;
      forceH /= mods.defense;
      goalsA *= mods.goals;
    }
    const total = forceH + forceA || 1;
    const lambdaH = clamp(5.5 * Math.pow(forceH / total, 1.3) * goalsH, 0.12, 4.6);
    const lambdaA = clamp(5.5 * Math.pow(forceA / total, 1.3) * goalsA, 0.12, 4.6);
    return { lambdaH, lambdaA, forceH, forceA };
  }

  function simulateGoalsFromLambda(lambda) {
    let goals = 0;
    for (let minute = 1; minute <= 90; minute += 1) {
      if (Math.random() < (lambda / 90) * Math.pow(0.667, goals)) goals += 1;
    }
    return Math.min(7, goals);
  }

  function poisson(lambda) {
    const L = Math.exp(-Math.max(0.05, lambda));
    let k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > L);
    return k - 1;
  }
  function weightedPick(items, weightFn) {
    let total = 0;
    const weights = items.map(it => { const w = Math.max(0, weightFn(it)); total += w; return w; });
    if (total <= 0) return items[Math.floor(Math.random() * items.length)] || null;
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
    return items[items.length - 1];
  }

  function simulateMatch(state, homeId, awayId, compKey) {
    const userHome = homeId === state.clubId;
    const userAway = awayId === state.clubId;
    const userSide = userHome ? 'home' : userAway ? 'away' : null;
    const suspensionKey = compKey || 'league';
    const suspensionActive = suspensionKey !== 'friendly';
    if (userSide) ensureSetPieceRoles(state);
    const { lambdaH, lambdaA } = matchLambdas(state, homeId, awayId);
    const homeSuspendedBefore = suspensionActive ? squadOf(state, homeId).filter(p => isSuspended(p, suspensionKey)) : [];
    const awaySuspendedBefore = suspensionActive ? squadOf(state, awayId).filter(p => isSuspended(p, suspensionKey)) : [];
    if (userSide && suspensionActive) ensureLineup(state, suspensionKey);

    const homeLineup = (userHome ? lineupPlayers(state) : autoLineupFor(state, homeId, '4-3-3', suspensionKey).map(id => playerById(state, id))).filter(p => p && (!suspensionActive || !isSuspended(p, suspensionKey)));
    const awayLineup = (userAway ? lineupPlayers(state) : autoLineupFor(state, awayId, '4-3-3', suspensionKey).map(id => playerById(state, id))).filter(p => p && (!suspensionActive || !isSuspended(p, suspensionKey)));

    const homeGoalMinutes = [];
    const awayGoalMinutes = [];
    let hg = 0;
    let ag = 0;
    for (let minute = 1; minute <= 90; minute += 1) {
      if (Math.random() < (lambdaH / 90) * Math.pow(0.667, hg)) {
        hg += 1;
        homeGoalMinutes.push(minute);
      }
      if (Math.random() < (lambdaA / 90) * Math.pow(0.667, ag)) {
        ag += 1;
        awayGoalMinutes.push(minute);
      }
    }

    const events = [];
    const ratings = { home: {}, away: {} };
    homeLineup.forEach(p => { ratings.home[p.id] = 6.0; });
    awayLineup.forEach(p => { ratings.away[p.id] = 6.0; });
    const goalWeight = p => p.posCat === 'ATT' ? 9 : p.posCat === 'MIL' ? 3.4 : p.posCat === 'DEF' ? 1.1 : 0.02;
    const assistWeight = p => p.posCat === 'MIL' ? 5 : p.posCat === 'ATT' ? 3 : p.posCat === 'GK' ? 0.08 : 1.4;
    const roleTaker = (side, lineup, role) => {
      const explicit = side === userSide && state.setPieceRoles ? (state.setPieceRoles[role] || []) : [];
      for (let i = 0; i < explicit.length; i += 1) {
        const found = lineup.find(p => String(p.id) === String(explicit[i]));
        if (found && found.posCat !== 'GK') return found;
      }
      return lineup
        .filter(p => p.posCat !== 'GK')
        .slice()
        .sort((a, b) => setPieceScore(b, role) - setPieceScore(a, role))[0] || null;
    };

    const addGoal = (minute, side, added, half) => {
      const lineup = side === 'home' ? homeLineup : awayLineup;
      let scorer = weightedPick(lineup, goalWeight);
      const assistPool = lineup.filter(p => !scorer || p.id !== scorer.id);
      let assist = Math.random() < (side === 'home' ? 0.72 : 0.68) ? weightedPick(assistPool, assistWeight) : null;
      let variant = null;
      const setPiece = Math.random();
      if (setPiece < 0.08) {
        const taker = roleTaker(side, lineup, 'penalty');
        if (taker) { scorer = taker; assist = null; variant = 'penalty'; }
      } else if (setPiece < 0.15) {
        const taker = roleTaker(side, lineup, 'freekick');
        if (taker) { scorer = taker; assist = null; variant = 'freekick'; }
      } else if (setPiece < 0.24) {
        const taker = roleTaker(side, lineup, 'corner');
        const headerPool = lineup.filter(p => !taker || p.id !== taker.id);
        const header = weightedPick(headerPool, p => p.posCat === 'ATT' ? 6 : p.posCat === 'DEF' ? 4 : p.posCat === 'MIL' ? 3 : 0.1);
        if (taker && header) { scorer = header; assist = taker; variant = 'corner'; }
      }
      events.push({
        min: minute,
        added: added || 0,
        half: half || 1,
        side,
        type: 'goal',
        playerId: scorer ? scorer.id : null,
        playerName: scorer ? scorer.name : 'But contre son camp',
        assistId: assist ? assist.id : null,
        assistName: assist ? assist.name : null,
        variant
      });
      const own = ratings[side];
      const opp = ratings[side === 'home' ? 'away' : 'home'];
      Object.keys(own).forEach(id => { own[id] += 0.5; });
      Object.keys(opp).forEach(id => { opp[id] -= 0.5; });
      if (scorer) own[scorer.id] += 0.35;
      if (assist) own[assist.id] += 0.3;
    };
    homeGoalMinutes.forEach(m => addGoal(m.min != null ? m.min : m, 'home', m.added || 0, m.half || 1));
    awayGoalMinutes.forEach(m => addGoal(m.min != null ? m.min : m, 'away', m.added || 0, m.half || 1));

    const addCards = (lineup, side) => {
      const count = Math.random() < 0.62 ? 1 + Math.floor(Math.random() * 3) : 0;
      const carded = new Set();
      for (let i = 0; i < count; i += 1) {
        const pool = lineup.filter(pl => !carded.has(pl.id));
        const p = weightedPick(pool, pl => pl.posCat === 'DEF' ? 5 : pl.posCat === 'MIL' ? 4 : 2);
        if (!p) break;
        carded.add(p.id);
        const red = Math.random() < 0.015;
        const doubleYellow = red && Math.random() < 0.35;
        events.push({ min: 10 + Math.floor(Math.random() * 80), side, type: red ? 'red' : 'yellow', doubleYellow, playerId: p.id, playerName: p.name });
        ratings[side][p.id] += red ? -1.2 : -0.9;
      }
    };
    addCards(homeLineup, 'home');
    addCards(awayLineup, 'away');

    const addShots = (lineup, side, otherLineup, lambda) => {
      const count = Math.max(3, Math.round(4 + lambda * 2.2));
      const keeper = otherLineup.find(p => p.posCat === 'GK') || null;
      for (let i = 0; i < count; i += 1) {
        const p = weightedPick(lineup, pl => pl.posCat === 'ATT' ? 7 : pl.posCat === 'MIL' ? 3 : 1);
        if (!p) break;
        const roll = Math.random();
        const min = 1 + Math.floor(Math.random() * 89);
        if (roll < 0.42) {
          events.push({ min, side, type: 'miss', variant: Math.random() < 0.18 ? 'post' : 'out', playerId: p.id, playerName: p.name });
        } else if (roll < 0.76) {
          events.push({ min, side, type: 'save', playerId: p.id, playerName: p.name, gkName: keeper ? keeper.name : 'le gardien' });
        } else {
          const taker = roleTaker(side, lineup, 'corner');
          events.push({ min, side, type: 'corner', playerId: taker ? taker.id : null, playerName: taker ? taker.name : '' });
        }
      }
    };
    addShots(homeLineup, 'home', awayLineup, lambdaH);
    addShots(awayLineup, 'away', homeLineup, lambdaA);

    /* ── Temps additionnel ───────────────────────────────────
       FootLord n'a pas de système de temps additionnel. EFM en ajoute un,
       calculé sur les faits du match : buts, cartons, blessures et écart
       au score. Les buts marqués dans ce temps comptent réellement. */
    const firstGoals = events.filter(e => e.type === 'goal' && e.min <= 45).length;
    const firstCards = events.filter(e => (e.type === 'yellow' || e.type === 'red') && e.min <= 45).length;
    const secondGoals = events.filter(e => e.type === 'goal' && e.min > 45).length;
    const secondCards = events.filter(e => (e.type === 'yellow' || e.type === 'red') && e.min > 45).length;
    const addedFirst = clamp(1 + firstGoals + Math.floor(firstCards / 2) + (Math.random() < 0.25 ? 1 : 0), 1, 6);
    const addedSecond = clamp(
      2 + secondGoals + Math.floor(secondCards / 2) + (Math.abs(hg - ag) <= 1 ? 1 : 0) + (Math.random() < 0.35 ? 1 : 0),
      2,
      8
    );

    const addStoppageGoals = (side, lambda, half, added) => {
      let goals = side === 'home' ? hg : ag;
      for (let i = 1; i <= added; i += 1) {
        const chance = (lambda / 90) * 0.42 * Math.pow(0.667, goals);
        if (Math.random() >= chance) continue;
        goals += 1;
        const minute = half === 1 ? 45 : 90;
        if (side === 'home') hg += 1;
        else ag += 1;
        addGoal(minute, side, i, half);
      }
    };
    addStoppageGoals('home', lambdaH, 1, addedFirst);
    addStoppageGoals('away', lambdaA, 1, addedFirst);
    addStoppageGoals('home', lambdaH, 2, addedSecond);
    addStoppageGoals('away', lambdaA, 2, addedSecond);

    const cleanSheet = (side, conceded) => {
      if (conceded !== 0) return;
      const lineup = side === 'home' ? homeLineup : awayLineup;
      lineup.forEach(p => {
        if (p.posCat === 'GK' || p.posCat === 'DEF') ratings[side][p.id] += 0.5;
        else if (p.posCat === 'MIL') ratings[side][p.id] += 0.4;
      });
    };
    cleanSheet('home', ag);
    cleanSheet('away', hg);

    homeLineup.forEach(p => { ratings.home[p.id] = clamp(ratings.home[p.id] + 0.15 + Math.random() * 0.55, 3, 10); });
    awayLineup.forEach(p => { ratings.away[p.id] = clamp(ratings.away[p.id] + 0.15 + Math.random() * 0.55, 3, 10); });
    Object.keys(ratings.home).forEach(id => { ratings.home[id] = Math.round(ratings.home[id] * 10) / 10; });
    Object.keys(ratings.away).forEach(id => { ratings.away[id] = Math.round(ratings.away[id] * 10) / 10; });

    events.sort((a, b) => a.min - b.min || (a.type === 'goal' ? -1 : 1));

    /* Cartons rouges : 1 match pour un second jaune, 2 pour un rouge
       direct. Les joueurs déjà suspendus purgent un match. */
    if (suspensionActive) {
      const applyCardBans = (side, suspendedBefore) => {
        events.filter(e => e.side === side && e.type === 'red' && e.playerId).forEach(e => {
          const p = playerById(state, e.playerId);
          if (!p) return;
          const ban = e.doubleYellow ? 1 : 2;
          applySuspension(p, ban, suspensionKey);
          if (p.clubId === state.clubId) {
            addNews(state, 'Suspension : ' + p.name,
              (e.doubleYellow ? 'Second carton jaune' : 'Carton rouge') + ' · ' + ban +
              ' match' + (ban > 1 ? 's' : '') + ' de suspension en ' + suspensionLabel(state, suspensionKey).toLowerCase() + '.', 'bad');
          }
        });
        suspendedBefore.forEach(p => tickSuspension(p, suspensionKey));
      };
      applyCardBans('home', homeSuspendedBefore);
      applyCardBans('away', awaySuspendedBefore);
      if (userSide) ensureLineup(state, suspensionKey);
    }

    const countSide = (side, type) => events.filter(e => e.side === side && e.type === type).length;
    const shotsH = Math.max(3, countSide('home', 'goal') + countSide('home', 'save') + countSide('home', 'miss'));
    const shotsA = Math.max(3, countSide('away', 'goal') + countSide('away', 'save') + countSide('away', 'miss'));
    const possH = clamp(Math.round(100 * (lambdaH / Math.max(0.01, lambdaH + lambdaA))), 25, 75);
    const stats = {
      possH,
      shotsH,
      shotsA,
      onTargetH: Math.min(shotsH, hg + countSide('home', 'save')),
      onTargetA: Math.min(shotsA, ag + countSide('away', 'save')),
      xgH: Math.round(lambdaH * 10) / 10,
      xgA: Math.round(lambdaA * 10) / 10,
      cornersH: countSide('home', 'corner'),
      cornersA: countSide('away', 'corner')
    };

    return {
      hg, ag, events, homeLineup, awayLineup, ratings, stats,
      addedFirst, addedSecond,
      xgH: Math.round(lambdaH * 10) / 10,
      xgA: Math.round(lambdaA * 10) / 10,
      homeId, awayId
    };
  }

  /* Statistiques des clubs IA : sans simulation détaillée, on attribue
     les buts et passes aux titulaires probables pour alimenter les
     classements de buteurs et passeurs du championnat. */
  function creditQuickMatchStats(state, clubId, goals) {
    if (!state || !clubId || goals <= 0) return;
    const squad = state.players.filter(p => p.clubId === clubId && !p.academy);
    if (!squad.length) return;
    const starters = squad
      .slice()
      .sort((a, b) => (Number(b.overall) || 0) - (Number(a.overall) || 0))
      .slice(0, 11);
    if (!starters.length) return;
    starters.forEach(p => { p.apps = (Number(p.apps) || 0) + 1; });
    const goalWeight = p => p.posCat === 'ATT' ? 8 : p.posCat === 'MIL' ? 3.5 : p.posCat === 'DEF' ? 1 : 0.1;
    const assistWeight = p => p.posCat === 'MIL' ? 5 : p.posCat === 'ATT' ? 3 : p.posCat === 'GK' ? 0.05 : 1.3;
    const scorers = [];
    for (let i = 0; i < goals; i += 1) {
      const scorer = weightedPick(starters, goalWeight);
      if (!scorer) break;
      scorer.goals = (Number(scorer.goals) || 0) + 1;
      scorer.roundGoals = (Number(scorer.roundGoals) || 0) + 1;
      scorers.push(scorer);
    }
    const assistCount = Math.max(0, Math.round(goals * 0.62));
    for (let i = 0; i < assistCount; i += 1) {
      const scorer = scorers[i % Math.max(1, scorers.length)];
      const pool = starters.filter(p => p.posCat !== 'GK' && (!scorer || p.id !== scorer.id));
      const assist = weightedPick(pool, assistWeight);
      if (!assist) break;
      assist.assists = (Number(assist.assists) || 0) + 1;
      assist.roundAssists = (Number(assist.roundAssists) || 0) + 1;
    }
  }

  function recordQuickRoundRatings(state, fixture, hg, ag) {
    [[fixture.home, hg, ag], [fixture.away, ag, hg]].forEach(entry => {
      const [clubId, gf, ga] = entry;
      const lineup = autoLineupFor(state, clubId, '4-3-3')
        .map(id => playerById(state, id))
        .filter(Boolean);
      lineup.forEach(p => {
        const base = 6.0 +
          (gf > ga ? 0.45 : gf === ga ? 0.05 : -0.45) +
          (Number(p.roundGoals) || 0) * 0.45 +
          (Number(p.roundAssists) || 0) * 0.25 +
          (Math.random() * 0.8 - 0.4);
        p.roundRating = Math.round(clamp(base, 3, 10) * 10) / 10;
      });
    });
  }

  function recordOpponentRoundRatings(state, result, userSide) {
    const side = userSide === 'home' ? 'away' : 'home';
    const lineup = side === 'home' ? result.homeLineup : result.awayLineup;
    const ratings = (result.ratings && result.ratings[side]) || {};
    (lineup || []).filter(Boolean).forEach(p => {
      if (p.roundRating > 0) return;
      p.roundRating = Number(ratings[p.id]) || 6;
    });
    (result.events || []).filter(e => e.type === 'goal' && e.side === side && e.playerId).forEach(e => {
      const p = playerById(state, e.playerId);
      if (p) p.roundGoals = (Number(p.roundGoals) || 0) + 1;
    });
  }

  function computeWeeklyAwards(state, roundNo) {
    const leagueIds = new Set(D.CLUBS.map(c => c.id));
    const players = state.players.filter(p =>
      p.clubId && leagueIds.has(p.clubId) && Number(p.roundRating) > 0);
    if (!players.length) {
      state.players.forEach(p => { p.roundRating = 0; p.roundGoals = 0; p.roundAssists = 0; });
      return null;
    }
    const score = p => (Number(p.roundRating) || 0) +
      (Number(p.roundGoals) || 0) * 0.5 +
      (Number(p.roundAssists) || 0) * 0.25;
    const sorted = players.slice().sort((a, b) => score(b) - score(a));
    const info = p => ({
      id: p.id,
      name: p.name,
      pos: p.pos,
      posCat: p.posCat,
      clubId: p.clubId,
      rating: Math.round((Number(p.roundRating) || 0) * 10) / 10,
      goals: Number(p.roundGoals) || 0,
      assists: Number(p.roundAssists) || 0
    });
    const team = [];
    [['GK', 1], ['DEF', 4], ['MIL', 3], ['ATT', 3]].forEach(entry => {
      const [cat, count] = entry;
      let picked = 0;
      for (const p of sorted) {
        if (picked >= count) break;
        if (p.posCat !== cat || team.indexOf(p) >= 0) continue;
        team.push(p);
        picked += 1;
      }
    });
    sorted.forEach(p => { if (team.length < 11 && team.indexOf(p) < 0) team.push(p); });
    const entry = {
      season: state.season,
      round: roundNo,
      date: todayISO(state),
      player: info(sorted[0]),
      team: team.slice(0, 11).map(info)
    };
    state.weeklyAwards = (state.weeklyAwards || [])
      .filter(a => !(a.season === state.season && a.round === roundNo));
    state.weeklyAwards.push(entry);
    if (state.weeklyAwards.length > 38) state.weeklyAwards = state.weeklyAwards.slice(-38);

    const monthKey = entry.date.slice(0, 7);
    if (state.__lastWeeklyMonth && state.__lastWeeklyMonth !== monthKey) {
      computeMonthlyAward(state, state.__lastWeeklyMonth);
      state.players.forEach(p => {
        p.monthKey = monthKey;
        p.monthRatingSum = 0;
        p.monthApps = 0;
        p.monthGoals = 0;
        p.monthAssists = 0;
      });
    } else if (!state.__lastWeeklyMonth) {
      state.players.forEach(p => {
        p.monthKey = monthKey;
        p.monthRatingSum = 0;
        p.monthApps = 0;
        p.monthGoals = 0;
        p.monthAssists = 0;
      });
    }
    players.forEach(p => {
      if (p.monthKey !== monthKey) {
        p.monthKey = monthKey;
        p.monthRatingSum = 0;
        p.monthApps = 0;
        p.monthGoals = 0;
        p.monthAssists = 0;
      }
      p.monthRatingSum = (Number(p.monthRatingSum) || 0) + (Number(p.roundRating) || 0);
      p.monthApps = (Number(p.monthApps) || 0) + 1;
      p.monthGoals = (Number(p.monthGoals) || 0) + (Number(p.roundGoals) || 0);
      p.monthAssists = (Number(p.monthAssists) || 0) + (Number(p.roundAssists) || 0);
    });
    state.__lastWeeklyMonth = monthKey;

    state.players.forEach(p => { p.roundRating = 0; p.roundGoals = 0; p.roundAssists = 0; });
    return entry;
  }

  const MONTH_NAMES = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  function computeMonthlyAward(state, monthKey) {
    if (!monthKey) return null;
    const leagueIds = new Set(D.CLUBS.map(c => c.id));
    const candidates = state.players.filter(p =>
      p.clubId && leagueIds.has(p.clubId) &&
      p.monthKey === monthKey && Number(p.monthApps) > 0);
    if (!candidates.length) return null;
    const avg = p => (Number(p.monthRatingSum) || 0) / Math.max(1, Number(p.monthApps) || 1);
    const score = p => avg(p) +
      (Number(p.monthGoals) || 0) * 0.5 +
      (Number(p.monthAssists) || 0) * 0.25;
    const best = candidates.slice().sort((a, b) => score(b) - score(a))[0];
    const monthIndex = Number(monthKey.slice(5, 7)) - 1;
    const label = (MONTH_NAMES[monthIndex] || monthKey) + ' ' + monthKey.slice(0, 4);
    const entry = {
      season: state.season,
      month: monthKey,
      label,
      player: {
        id: best.id,
        name: best.name,
        pos: best.pos,
        clubId: best.clubId,
        rating: Math.round(avg(best) * 10) / 10,
        apps: Number(best.monthApps) || 0,
        goals: Number(best.monthGoals) || 0,
        assists: Number(best.monthAssists) || 0
      }
    };
    state.monthlyAwards = (state.monthlyAwards || [])
      .filter(a => !(a.season === state.season && a.month === monthKey));
    state.monthlyAwards.push(entry);
    if (state.monthlyAwards.length > 24) state.monthlyAwards = state.monthlyAwards.slice(-24);
    return entry;
  }

  function quickResult(state, homeId, awayId, creditStats, compKey) {
    const { lambdaH, lambdaA } = matchLambdas(state, homeId, awayId);
    const hg = simulateGoalsFromLambda(lambdaH);
    const ag = simulateGoalsFromLambda(lambdaA);
    if (creditStats !== false) {
      creditQuickMatchStats(state, homeId, hg);
      creditQuickMatchStats(state, awayId, ag);
      const suspensionKey = compKey || 'league';
      tickSuspensionsForClub(state, homeId, suspensionKey);
      tickSuspensionsForClub(state, awayId, suspensionKey);
    }
    return { hg, ag };
  }

  /* ── Classement ─────────────────────────────────────────── */
  /* ── Zones de classement (règles réelles 2026-27) ──────── */
  const ZONE_META = {
    ucl: { label: 'Ligue des champions', color: '#2563eb' },
    uclq: { label: 'Ligue des champions · 3e tour', color: '#60a5fa' },
    uel: { label: 'Ligue Europa', color: '#ea580c' },
    uecl: { label: 'Ligue Europa Conférence', color: '#16a34a' },
    promotion: { label: 'Promotion', color: '#059669' },
    promotionPlayoff: { label: 'Barrages de promotion', color: '#0284c7' },
    relegationPlayoff: { label: 'Barrages de relégation', color: '#d97706' },
    relegation: { label: 'Relégation', color: '#dc2626' }
  };

  const LEAGUE_ZONES = {
    en: { ucl: [1, 2, 3, 4], uel: [5], relegation: [18, 19, 20] },
    en2: { promotion: [1, 2], promotionPlayoff: [3, 4, 5, 6], relegation: [22, 23, 24] },
    es: { ucl: [1, 2, 3, 4], uel: [5], uecl: [6], relegation: [18, 19, 20] },
    es2: { promotion: [1, 2], promotionPlayoff: [3, 4, 5, 6], relegation: [19, 20, 21, 22] },
    it: { ucl: [1, 2, 3, 4], uel: [5], uecl: [6], relegation: [18, 19, 20] },
    it2: { promotion: [1, 2], promotionPlayoff: [3, 4, 5, 6, 7, 8], relegation: [18, 19, 20] },
    de: { ucl: [1, 2, 3, 4], uel: [5], uecl: [6], relegationPlayoff: [16], relegation: [17, 18] },
    de2: { promotion: [1, 2], promotionPlayoff: [3], relegation: [17, 18] },
    fr: { ucl: [1, 2, 3], uclq: [4], uel: [5], uecl: [6], relegationPlayoff: [16], relegation: [17, 18] },
    fr2: { promotion: [1, 2], promotionPlayoff: [3, 4, 5], relegation: [17, 18] },
    pt: { ucl: [1], uclq: [2], uel: [3], uecl: [4], relegationPlayoff: [16], relegation: [17, 18] },
    pt2: { promotion: [1, 2], promotionPlayoff: [3], relegation: [17, 18] },
    nl: { ucl: [1, 2], uclq: [3], uel: [4], uecl: [5, 6, 7, 8], relegationPlayoff: [16], relegation: [17, 18] },
    nl2: { promotion: [1], promotionPlayoff: [2, 3, 4, 5, 6, 7, 8, 9] },
    be: { ucl: [1], uclq: [2], uel: [3], uecl: [4], relegationPlayoff: [16], relegation: [17, 18] },
    be2: { promotion: [1], promotionPlayoff: [2, 3, 4, 5, 6], relegation: [15] },
    tr: { ucl: [1], uclq: [2], uel: [3], uecl: [4], relegation: [16, 17, 18] },
    tr2: { promotion: [1, 2], promotionPlayoff: [3, 4, 5, 6], relegation: [17, 18, 19, 20] },
    pl: { ucl: [1], uclq: [2], uel: [3], uecl: [4], relegation: [16, 17, 18] },
    pl2: { promotion: [1, 2], promotionPlayoff: [3, 4, 5, 6], relegation: [16, 17, 18] }
  };

  const ZONE_ORDER = ['ucl', 'uclq', 'uel', 'uecl', 'promotion', 'promotionPlayoff', 'relegationPlayoff', 'relegation'];

  function leagueZone(state, pos) {
    const config = LEAGUE_ZONES[state && state.leagueId] || {};
    for (let i = 0; i < ZONE_ORDER.length; i += 1) {
      const key = ZONE_ORDER[i];
      if ((config[key] || []).indexOf(pos) >= 0) {
        return { key, label: ZONE_META[key].label, color: ZONE_META[key].color };
      }
    }
    return null;
  }

  function leagueLegend(state) {
    const config = LEAGUE_ZONES[state && state.leagueId] || {};
    return ZONE_ORDER
      .filter(key => (config[key] || []).length)
      .map(key => ({ key, label: ZONE_META[key].label, color: ZONE_META[key].color, count: config[key].length }));
  }

  function tableView(state, fromRound, toRound) {
    const rows = D.CLUBS.map(club => ({
      club, mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, form: []
    }));
    const byId = {};
    rows.forEach(r => { byId[r.club.id] = r; });
    const played = state.fixtures.filter(f => f.played
      && (fromRound == null || f.round >= fromRound)
      && (toRound == null || f.round <= toRound)).sort((a, b) => a.round - b.round || a.id - b.id);
    played.forEach(f => {
      const h = byId[f.home], a = byId[f.away];
      if (!h || !a) return;
      h.mp++; a.mp++;
      h.gf += f.hg; h.ga += f.ag;
      a.gf += f.ag; a.ga += f.hg;
      if (f.hg > f.ag) { h.w++; a.l++; h.pts += 3; h.form.push('W'); a.form.push('L'); }
      else if (f.hg < f.ag) { a.w++; h.l++; a.pts += 3; a.form.push('W'); h.form.push('L'); }
      else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('D'); a.form.push('D'); }
    });
    rows.forEach(r => { r.gd = r.gf - r.ga; r.form = r.form.slice(-5); });
    rows.sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || y.club.rating - x.club.rating || x.club.name.localeCompare(y.club.name));
    rows.forEach((r, i) => { r.pos = i + 1; });
    return rows;
  }

  function userRow(state) { return tableView(state).find(r => r.club.id === state.clubId); }

  function userFixtureForRound(state, roundNo) {
    return state.fixtures.find(f => f.round === roundNo && (f.home === state.clubId || f.away === state.clubId)) || null;
  }
  function nextFixture(state) {
    if (state.seasonOver) return null;
    const total = roundsOf(state);
    for (let round = state.round + 1; round <= total; round++) {
      const fixture = userFixtureForRound(state, round);
      if (fixture) return fixture;
    }
    return null;
  }

  function formOf(state, clubId) {
    const rows = tableView(state);
    const row = rows.find(r => r.club.id === clubId);
    return row ? row.form : [];
  }

  /* ── Jouer une journée ──────────────────────────────────── */
  function playRound(state) {
    if (state.seasonOver) return { error: 'La saison est terminée.' };
    if (state.round >= roundsOf(state)) return { error: 'La saison est terminée.' };
    const roundNo = state.round + 1;
    const fixture = userFixtureForRound(state, roundNo);
    if (!fixture) {
      /* Journée de repos (championnat à nombre impair de clubs). */
      state.fixtures.forEach(f => {
        if (f.round === roundNo && !f.played) {
          const q = quickResult(state, f.home, f.away);
          f.hg = q.hg; f.ag = q.ag; f.played = true;
          recordQuickRoundRatings(state, f, q.hg, q.ag);
        }
      });
      state.round = roundNo;
      state.morale = clamp(state.morale + 1, 15, 99);
      advanceSplitPhase(state);
      computeWeeklyAwards(state, roundNo);
      state.updatedAt = Date.now();
      if (state.round >= roundsOf(state)) endSeason(state);
      return { bye: true, round: roundNo };
    }
    if (fixture.played) return { error: 'Ce match est déjà joué.' };
    const roundDate = ensureCalendar(state).league[roundNo];
    if (roundDate && todayISO(state) < roundDate) {
      return { error: 'Ce match est prévu le ' + fmtDateLong(roundDate) + '. Utilisez Continuer pour avancer.' };
    }

    applyCallups(state);
    ensureLineup(state);
    const userHome = fixture.home === state.clubId;
    const result = simulateMatch(state, fixture.home, fixture.away, 'league');

    fixture.hg = result.hg;
    fixture.ag = result.ag;
    fixture.played = true;

    // Les autres matchs de la journée
    state.fixtures.forEach(f => {
      if (f.round === roundNo && !f.played) {
        const q = quickResult(state, f.home, f.away);
        f.hg = q.hg; f.ag = q.ag; f.played = true;
        recordQuickRoundRatings(state, f, q.hg, q.ag);
      }
    });

    state.round = roundNo;
    advanceSplitPhase(state);
    touchDate(state, ensureCalendar(state).league[roundNo]);
    squadOf(state).forEach(player => { if (player.called > 0) player.called -= 1; });
    applyUserMatch(state, result, userHome);
    recordOpponentRoundRatings(state, result, userHome ? 'home' : 'away');
    computeWeeklyAwards(state, roundNo);
    state.lastResult = { round: roundNo, homeId: fixture.home, awayId: fixture.away, hg: result.hg, ag: result.ag };

    applyFinances(state, userHome);

    if (state.round >= roundsOf(state)) endSeason(state);

    state.updatedAt = Date.now();
    return { fixture, result, userHome };
  }

  function forfeitRound(state) {
    if (state.seasonOver) return { error: 'La saison est terminée.' };
    if (state.round >= roundsOf(state)) return { error: 'La saison est terminée.' };
    const roundNo = state.round + 1;
    const fixture = userFixtureForRound(state, roundNo);
    if (!fixture) return { error: 'Aucun match à abandonner.' };
    if (fixture.played) return { error: 'Ce match est déjà joué.' };
    const userHome = fixture.home === state.clubId;

    state.fixtures.forEach(f => {
      if (f.round === roundNo && !f.played && f !== fixture) {
        const q = quickResult(state, f.home, f.away);
        f.hg = q.hg;
        f.ag = q.ag;
        f.played = true;
        recordQuickRoundRatings(state, f, q.hg, q.ag);
      }
    });
    fixture.hg = userHome ? 0 : 3;
    fixture.ag = userHome ? 3 : 0;
    fixture.played = true;

    state.round = roundNo;
    advanceSplitPhase(state);
    touchDate(state, ensureCalendar(state).league[roundNo]);
    squadOf(state).forEach(player => { if (player.called > 0) player.called -= 1; });

    const result = {
      hg: fixture.hg,
      ag: fixture.ag,
      events: [],
      homeLineup: (fixture.home === state.clubId
        ? lineupPlayers(state)
        : autoLineupFor(state, fixture.home, '4-3-3').map(id => playerById(state, id))).filter(Boolean),
      awayLineup: (fixture.away === state.clubId
        ? lineupPlayers(state)
        : autoLineupFor(state, fixture.away, '4-3-3').map(id => playerById(state, id))).filter(Boolean),
      xgH: 0,
      xgA: 0,
      homeId: fixture.home,
      awayId: fixture.away,
      forfeit: true
    };
    tickSuspensionsForClub(state, fixture.home, 'league');
    tickSuspensionsForClub(state, fixture.away, 'league');
    ensureLineup(state, 'league');
    applyUserMatch(state, result, userHome, true);
    computeWeeklyAwards(state, roundNo);
    state.lastResult = { round: roundNo, homeId: fixture.home, awayId: fixture.away, hg: fixture.hg, ag: fixture.ag, forfeit: true };
    applyFinances(state, userHome);
    if (state.round >= roundsOf(state)) endSeason(state);
    state.updatedAt = Date.now();
    return { fixture, result, userHome, forfeit: true };
  }

  function applyCallups(state) {
    if (!state.nations) return;
    const windowRounds = [5, 13, 21, 29, 37];
    if (windowRounds.indexOf(state.round + 1) === -1) return;
    const called = [];
    squadOf(state).forEach(player => {
      if (player.called > 0) return;
      const nation = state.nations[player.nat];
      if (!nation) return;
      const chance = clamp((player.overall - 70) / 35, 0.05, 0.55);
      if (Math.random() < chance) {
        player.called = 2;
        called.push(player.name);
      }
    });
    if (called.length) {
      state.lineup = autoLineup(state);
      addNews(state, 'Sélections nationales', called.length + ' joueur(s) appelé(s) en sélection : ' + called.slice(0, 4).join(', ') + (called.length > 4 ? '…' : '') + '.', 'info');
    }
  }

  function applyUserMatch(state, result, userHome, forfeit) {
    const userSide = userHome ? 'home' : 'away';
    const gf = userHome ? result.hg : result.ag;
    const ga = userHome ? result.ag : result.hg;
    const win = gf > ga, draw = gf === ga;
    const opponentId = userHome ? result.awayId : result.homeId;
    const opponent = D.findClub ? D.findClub(opponentId) : D.CLUB_BY_ID[opponentId];

    state.stats.played++;
    state.stats.gf += gf;
    state.stats.ga += ga;
    if (win) { state.stats.wins++; state.stats.points += 3; }
    else if (draw) { state.stats.draws++; state.stats.points += 1; }
    else state.stats.losses++;

    state.morale = clamp(state.morale + (win ? 5 : draw ? 0 : -6), 15, 99);
    state.board = clamp(state.board + (win ? 5 : draw ? 1 : -6), 5, 99);
    const recordCareer = ensureManagerCareer(state);
    if (recordCareer) {
      recordCareer.record = recordCareer.record || { w: 0, d: 0, l: 0 };
      recordCareer.record[win ? 'w' : draw ? 'd' : 'l'] += 1;
    }
    socialMatchPost(state, opponent && opponent.name ? opponent.name : 'l\'adversaire', gf, ga);
    maybePressQuestion(state);

    const lineup = lineupPlayers(state).filter(Boolean);
    const goalsByPlayer = {};
    const assistsByPlayer = {};
    (result.events || []).filter(e => e.type === 'goal' && e.side === userSide).forEach(e => {
      if (e.playerId) goalsByPlayer[e.playerId] = (goalsByPlayer[e.playerId] || 0) + 1;
      if (e.assistId) assistsByPlayer[e.assistId] = (assistsByPlayer[e.assistId] || 0) + 1;
    });

    const injuryBenefits = structureBenefitsForClub(state, state.clubId);
    const injuryResistance = clamp((Number(injuryBenefits.first_injury_resistance) || 0) + (Number(injuryBenefits.stadium_injury_resistance) || 0), 0, 70);
    const injuryRecovery = clamp(Number(injuryBenefits.first_injury_recovery) || 0, 0, 40);
    const fitnessMaintenance = clamp(Number(injuryBenefits.first_fitness) || 0, 0, 30);
    if (!forfeit) {
      const officialRatings = result.ratings && result.ratings[userSide] ? result.ratings[userSide] : {};
      const growthLineup = userSide === 'home' ? result.homeLineup : result.awayLineup;
      const oppLineup = userSide === 'home' ? result.awayLineup : result.homeLineup;
      const avgSkill = arr => {
        if (!arr || !arr.length) return 60;
        return arr.reduce((sum, pl) => sum + FL.weightedSkillValue(pl), 0) / arr.length;
      };
      const teamValue = avgSkill(growthLineup);
      const oppValue = avgSkill(oppLineup);
      lineup.forEach(p => {
        const fallback = 6.3 + (p.overall - 65) * 0.02 + (win ? 0.45 : draw ? 0.05 : -0.35) + (Math.random() * 0.9 - 0.45);
        const rating = clamp(Number(officialRatings[p.id]) || fallback, 3, 10);
        p.apps++;
        p.ratingSum += rating;
        p.form = clamp(Math.round(p.form * 0.72 + rating * 10 * 0.28), 20, 96);
        p.fitness = clamp(p.fitness - Math.max(2, (6 + Math.floor(Math.random() * 9)) * (1 - fitnessMaintenance / 100)), 30, 100);
        p.goals += goalsByPlayer[p.id] || 0;
        p.assists += assistsByPlayer[p.id] || 0;
        p.roundRating = rating;
        p.roundGoals = goalsByPlayer[p.id] || 0;
        p.roundAssists = assistsByPlayer[p.id] || 0;
        p.morale = clamp(p.morale + (win ? 3 : draw ? 0 : -4) + Math.round((rating - 6.5) * 1.4), 20, 99);
        FL.applyMatch(p, {
          rating,
          isHome: userSide === 'home',
          teamValue,
          oppValue
        });
      });
      processInjuriesForResult(state, result);
    }

    // Récupération des remplaçants
    squadOf(state).forEach(p => {
      if (!lineup.some(l => l.id === p.id)) {
        p.fitness = clamp(p.fitness + 7 + Math.floor(fitnessMaintenance / 4), 30, 100);
        p.form = clamp(p.form + 1, 20, 96);
      }
    });
    tickInjuries(state);

    (result.events || []).sort((a, b) => a.min - b.min);
    const score = gf + '-' + ga;
    if (forfeit) {
      addNews(state, 'Forfait 0-3 contre ' + opponent.name,
        'Vous avez quitté le match. Le score est entériné à 3-0 pour l\'adversaire. Votre équipe pointe désormais à la ' + ordPlace(userRow(state).pos) + ' place.',
        'bad');
    } else {
      const verb = win ? 'Victoire' : draw ? 'Match nul' : 'Défaite';
      addNews(state,
        verb + ' ' + score + ' contre ' + opponent.name,
        (win ? 'Belle performance de vos hommes. ' : draw ? 'Un point pris au forceps. ' : 'Il faudra réagir dès la prochaine journée. ') +
        'Votre équipe pointe désormais à la ' + ordPlace(userRow(state).pos) + ' place.',
        win ? 'good' : draw ? 'info' : 'bad');
    }
    ensureLineup(state);
  }

  function leaguePositionFactor(state, club) {
    const leagueSize = (D.CLUBS && D.CLUBS.length) || 20;
    const row = userRow(state);
    const pos = row ? row.pos : (state.previousPos || Math.round(leagueSize * 0.55));
    return clamp(1.25 - (pos - 1) / Math.max(1, leagueSize - 1) * 0.5, 0.75, 1.25);
  }

  function monthlyTvIncome(state) {
    const club = clubOf(state);
    if (!club) return 0;
    const base = 80000 + Math.pow(Math.max(0, club.rating - 40), 2) * 220;
    const benefits = structureBenefitsForClub(state, state.clubId);
    const boost = 1 + clamp(Number(benefits.tv_rights) || 0, 0, 100) / 100;
    return Math.round(base * leaguePositionFactor(state, club) * boost / 1000) * 1000;
  }

  function monthlyMerchIncome(state) {
    const club = clubOf(state);
    if (!club) return 0;
    const base = 20000 + Math.pow(Math.max(0, club.rating - 45), 2) * 260;
    const benefits = structureBenefitsForClub(state, state.clubId);
    const boost = 1 + clamp(Number(benefits.merchandise) || 0, 0, 150) / 100;
    return Math.round(base * leaguePositionFactor(state, club) * boost / 1000) * 1000;
  }

  function addMonthKey(key) {
    const year = Number(String(key).slice(0, 4));
    const month = Number(String(key).slice(5, 7));
    const nextYear = month >= 12 ? year + 1 : year;
    const nextMonth = month >= 12 ? 1 : month + 1;
    return nextYear + '-' + String(nextMonth).padStart(2, '0');
  }

  function applyMonthlyFinances(state, monthKey) {
    const tv = monthlyTvIncome(state);
    const merch = monthlyMerchIncome(state);
    if (tv) {
      state.budget += tv;
      addTx(state, 'Droits TV · ' + monthKey, tv, 'tv');
    }
    if (merch) {
      state.budget += merch;
      addTx(state, 'Merchandising · ' + monthKey, merch, 'shopping-bag');
    }
    const staffWages = staffWageMonthly(state);
    if (staffWages > 0) {
      state.budget -= staffWages;
      addTx(state, 'Salaires du staff · ' + monthKey, -staffWages, 'users');
    }
    const monthlySponsors = Object.values(state.sponsors || {}).filter(Boolean)
      .filter(s => Number(s.payType) === 2 && (!s.until || Number(s.until) >= Number(state.season)))
      .reduce((sum, s) => sum + Math.round((Number(s.value) || 0) / 12), 0);
    if (monthlySponsors > 0) {
      state.budget += monthlySponsors;
      addTx(state, 'Sponsors · ' + monthKey, monthlySponsors, 'handshake');
    }
    const loan = ensureBankLoan(state);
    if (loan) {
      const remaining = loanRemaining(loan);
      const due = Math.min(Number(loan.monthly) || 0, remaining);
      if (due > 0) {
        state.budget -= due;
        loan.paid = (Number(loan.paid) || 0) + due;
        addTx(state, 'Remboursement du prêt · ' + monthKey, -due, 'landmark');
      }
      if (loanRemaining(loan) <= 0) state.bankLoan = null;
    }
    state.updatedAt = Date.now();
    return { tv, merch, staffWages, total: tv + merch - staffWages };
  }

  function applyFinances(state, userHome) {
    const club = clubOf(state);
    const attendance = userHome ? projectedAttendance(state) : 0;
    const gate = userHome ? projectedGate(state) : 0;
    const sponsor = Math.round(105000 + club.rating * 2600) + sponsorMatchIncome(state);
    const wages = wageBill(state);
    const other = 28000;

    if (gate > 0) addTx(state, 'Billetterie · ' + attendance.toLocaleString('fr-FR') + ' spectateurs', gate, 'ticket');
    addTx(state, 'Sponsors et droits TV', sponsor, 'handshake');
    addTx(state, 'Salaires de l\'effectif', -wages, 'users');
    addTx(state, 'Frais de fonctionnement', -other, 'building');

    state.budget += gate + sponsor - wages - other;
  }

  /* ── Fin de saison / nouvelle saison ────────────────────── */
  function computeAwards(state) {
    const leagueIds = D.CLUBS.map(c => c.id);
    const players = state.players.filter(p => p.apps > 0 && leagueIds.indexOf(p.clubId) >= 0);
    const avg = p => p.ratingSum / Math.max(1, p.apps);
    const byRating = players.slice().sort((a, b) => avg(b) - avg(a) || b.goals - a.goals);
    const info = p => p ? {
      id: p.id,
      name: p.name,
      pos: p.pos,
      clubId: p.clubId,
      rating: Math.round(avg(p) * 10) / 10,
      goals: p.goals,
      assists: p.assists
    } : null;

    const outfield = players.filter(p => p.posCat !== 'GK');
    const scoreOf = p => avg(p) + p.goals * 0.12 + p.assists * 0.08;
    const mvp = outfield.slice().sort((a, b) => scoreOf(b) - scoreOf(a))[0] || byRating[0] || null;
    const scorer = players.slice().sort((a, b) => b.goals - a.goals || avg(b) - avg(a))[0] || null;
    const assister = outfield.slice().sort((a, b) => b.assists - a.assists || avg(b) - avg(a))[0] || null;
    const young = players.filter(p => p.age <= 21).sort((a, b) => avg(b) - avg(a))[0] || null;
    const keeper = players.filter(p => p.posCat === 'GK').sort((a, b) => avg(b) - avg(a))[0] || null;
    const bestOf = (cat, count) => players.filter(p => p.posCat === cat).sort((a, b) => avg(b) - avg(a)).slice(0, count);

    const team = [];
    if (keeper) team.push(info(keeper));
    ['DEF', 'MIL', 'ATT'].forEach(cat => {
      const count = cat === 'DEF' ? 4 : 3;
      bestOf(cat, count).forEach(p => team.push(info(p)));
    });

    return {
      season: state.season,
      mvp: info(mvp),
      scorer: info(scorer),
      assister: info(assister),
      young: info(young),
      keeper: info(keeper),
      team: team.filter(Boolean)
    };
  }

  function leagueFormatOf(state) {
    const league = D.LEAGUE_BY_ID[state.leagueId];
    return league ? (league.format || 'round_robin') : 'round_robin';
  }

  function splitInfo(state) {
    if (leagueFormatOf(state).indexOf('apertura') !== 0) return null;
    const rounds = roundsOf(state);
    const half = Math.floor(rounds / 2);
    const stage = (state.round || 0) >= half ? 'clausura' : 'apertura';
    return {
      half,
      stage,
      apertura: tableView(state, 1, half),
      clausura: tableView(state, half + 1, rounds)
    };
  }

  function advanceSplitPhase(state) {
    if (leagueFormatOf(state).indexOf('apertura') !== 0) return;
    if (state.splitPhase === 'clausura') return;
    const rounds = roundsOf(state);
    const half = Math.floor(rounds / 2);
    if ((state.round || 0) < half) return;
    state.splitPhase = 'clausura';
    const split = splitInfo(state);
    const top = split ? split.apertura[0] : null;
    addNews(
      state,
      'Clausura : les compteurs sont remis à zéro',
      'L’Apertura est terminé' + (top ? ' (' + top.club.name + ' en tête)' : '') + '. Le Clausura démarre avec un classement vierge ; le vainqueur de chaque phase disputera la finale du championnat.',
      'info'
    );
  }

  function finishSplitSeason(state) {
    const split = splitInfo(state);
    if (!split || !split.apertura.length || !split.clausura.length) return;
    const aperturaWinner = split.apertura[0].club.id;
    const clausuraWinner = split.clausura[0].club.id;
    const result = simulateMatch(state, aperturaWinner, clausuraWinner, 'league');
    let winner = aperturaWinner;
    let pens = false;
    if (result.hg > result.ag) winner = aperturaWinner;
    else if (result.ag > result.hg) winner = clausuraWinner;
    else { winner = Math.random() < 0.5 ? aperturaWinner : clausuraWinner; pens = true; }
    state.splitFinal = {
      aperturaWinner, clausuraWinner, home: aperturaWinner, away: clausuraWinner,
      hg: result.hg, ag: result.ag, winner, pens
    };
    const wc = D.findClub(winner);
    addNews(state, 'Finale Apertura / Clausura', (wc ? wc.name : 'Le vainqueur') + ' remporte la finale du championnat.', winner === state.clubId ? 'good' : 'info');
    if (winner === state.clubId) {
      state.budget += 3000000;
      addTx(state, 'Prime · Finale Apertura / Clausura', 3000000, 'trophy');
      state.history.push({ season: state.season, cup: 'Finale Apertura / Clausura', pos: 1, prize: 3000000 });
    }
  }

  function finishGroupPlayoff(state) {
    const league = D.LEAGUE_BY_ID[state.leagueId];
    if (!league || league.format !== 'group_stage' || !league.groupBase) return;
    const table = tableView(state);
    const teams = table.slice(0, 4).map(r => r.club.id);
    D.LEAGUES.filter(l => l.groupBase === league.groupBase && l.id !== league.id).forEach(sibling => {
      divisionClubs(state, sibling.id).slice().sort((a, b) => b.rating - a.rating).slice(0, 4).forEach(club => {
        if (teams.indexOf(club.id) < 0) teams.push(club.id);
      });
    });
    if (teams.length < 4) return;
    let pool = teams.slice(0, 16);
    const rounds = [];
    const playTies = (list, label) => {
      const winners = [];
      const ties = [];
      for (let i = 0; i < list.length; i += 2) {
        const home = list[i];
        const away = list[i + 1];
        if (away == null) { winners.push(home); continue; }
        const res = simulateMatch(state, home, away, 'league');
        let winner = home;
        let pens = false;
        if (res.hg > res.ag) winner = home;
        else if (res.ag > res.hg) winner = away;
        else { winner = Math.random() < 0.5 ? home : away; pens = true; }
        ties.push({ home, away, hg: res.hg, ag: res.ag, winner, pens });
        winners.push(winner);
      }
      rounds.push({ label, ties });
      return winners;
    };
    const target = pool.length <= 8 ? 8 : 16;
    const byes = Math.max(0, target - pool.length);
    if (byes > 0) {
      const seeds = pool.slice(0, byes);
      const prelim = playTies(pool.slice(byes), 'Barrages');
      pool = seeds.concat(prelim);
    }
    let stage = pool.length >= 16 ? '1/8 de finale' : 'Quarts de finale';
    while (pool.length > 1) {
      pool = playTies(pool, stage);
      stage = stage === '1/8 de finale' ? 'Quarts de finale' : stage === 'Quarts de finale' ? 'Demi-finales' : 'Finale';
    }
    const winner = pool[0];
    state.groupPlayoff = { base: league.groupBase, teams: teams.slice(0, 16), rounds, winner };
    const wc = D.findClub(winner);
    addNews(state, 'Barrages de groupe', (wc ? wc.name : 'Le vainqueur') + ' remporte les barrages du groupe ' + league.groupBase.toUpperCase() + '.', winner === state.clubId ? 'good' : 'info');
    if (winner === state.clubId) {
      state.budget += 2000000;
      addTx(state, 'Prime · Barrages de groupe', 2000000, 'trophy');
      state.history.push({ season: state.season, cup: 'Barrages de groupe', pos: 1, prize: 2000000 });
    }
  }

  function endSeason(state) {
    if (state.seasonOver) return;
    state.seasonOver = true;
    if (state.cups) {
      const lastCupDate = Object.values(state.cups).reduce((max, cup) => maxISO(max, cup.finalDate || ''), null);
      if (lastCupDate) touchDate(state, lastCupDate);
      Object.values(state.cups).filter(cup => cup.manual && !cup.winner).forEach(cup => {
        let guard = 0;
        while (!cup.winner && guard++ < 12) {
          const meta = cupMetaFor(state, cup);
          if (!meta || !meta.due) break;
          playCupRoundFor(state, cup, true);
        }
      });
    }
    const table = tableView(state);
    const me = table.find(r => r.club.id === state.clubId);
    const champion = table[0];
    const size = table.length;
    const factor = Math.max(0.6, size / 18);
    const prize = me.pos === 1 ? Math.round(6000000 * factor) : Math.max(200000, Math.round((size + 1 - me.pos) * 320000 * factor));
    state.budget += prize;
    addTx(state, 'Prime de classement (P' + me.pos + ')', prize, 'trophy');
    state.history.push({ season: state.season, pos: me.pos, pts: me.pts, gf: me.gf, ga: me.ga, champion: champion.club.id, prize });

    if (me.pos === 1) {
      addNews(state, 'CHAMPIONS ! 🏆', 'Votre club remporte l\'Euro Ligue ' + seasonLabel(state) + '. Le président vous remercie et la ville est en fête.', 'good');
      socialTrophyPost(state, 'Champion ' + seasonLabel(state));
    } else {
      addNews(state, 'Saison terminée — ' + ordPlace(me.pos) + ' place',
        'Vous terminez avec ' + me.pts + ' points. Objectif fixé : ' + state.objective.label + '. Prime de classement : ' + D.money(prize) + '.', me.pos <= state.objective.target ? 'good' : 'bad');
    }
    if (me.pos > table.length - 3) {
      addNews(state, 'Assemblée générale tendue', 'Le conseil d\'administration attend une réaction immédiate la saison prochaine.', 'bad');
    }

    const awards = computeAwards(state);
    state.awards = state.awards || [];
    state.awards.push(awards);
    recordClubLegends(state);
    addNews(
      state,
      'Palmarès de la saison',
      'Ballon d\'Or : ' + (awards.mvp ? awards.mvp.name : '—') +
        ' · Meilleur buteur : ' + (awards.scorer ? awards.scorer.name + ' (' + awards.scorer.goals + ')' : '—') +
        ' · Meilleur gardien : ' + (awards.keeper ? awards.keeper.name : '—') + '.',
      'info'
    );

    if (state.__lastWeeklyMonth) computeMonthlyAward(state, state.__lastWeeklyMonth);
    finishSplitSeason(state);
    finishGroupPlayoff(state);
    finishClubContinentals(state);
    awardContinentalPoints(state);
    applyContinentalCoefficients(state);
    const pendingPromotionPlayoff = createUserPromotionPlayoff(state);
    if (!pendingPromotionPlayoff) applyPromotionRelegation(state);
  }

  function developPlayers(state) {
    state.players.forEach(p => {
      const isNation = String(p.clubId).indexOf('nt-') === 0;
      const age = p.age || 24;
      if (!p.personality) p.personality = { professionalism: 10, ambition: 10, consistency: 10, injuryProne: 8, leadership: 8 };
      if (!p.growth) p.growth = { peak: 27, rate: 1 };

      if (!isNation) {
        /* La progression est désormais mensuelle (modèle FootLord).
           La fin de saison ne fait qu'archiver l'âge et les contrats. */
        p.contract = Math.max(0, (p.contract || 2) - 1);
        const projected = clamp(Math.round(p.overall + Math.max(0, 24 - age) * 1.4 + (p.potential || p.overall) * 0.05), p.overall, 95);
        if (age <= 24) p.potential = Math.max(p.potential || p.overall, projected);
        p.value = D.playerValue(p);
        p.wage = D.playerWage(p);
      }

      p.age = age + 1;
      if (p.apps) {
        if (!Array.isArray(p.seasonHistory)) p.seasonHistory = [];
        p.seasonHistory.push({
          season: state.season,
          apps: p.apps,
          goals: p.goals || 0,
          assists: p.assists || 0,
          rating: p.apps ? Math.round((p.ratingSum || 0) / p.apps * 100) / 100 : 0
        });
        if (p.seasonHistory.length > 18) p.seasonHistory = p.seasonHistory.slice(-18);
      }
      p.apps = 0; p.goals = 0; p.assists = 0; p.ratingSum = 0;
      p.suspended = {};
      p.suspendedMatches = 0;
      p.fitness = 92; p.injured = 0; p.injury = ''; p.injuryEnd = ''; p.injuryType = ''; p.form = 60;
    });
  }

  /* ── Retraites et renouvellement des effectifs ───────────── */
  /* Chances reprises du modèle FootLord (next_season_helper.gd) :
     la retraite est vérifiée à l'expiration du contrat, avec une
     chance croissante de 33 à 39 ans et une retraite forcée à 40. */
  const RETIREMENT_CHANCE = { 33: 0.10, 34: 0.18, 35: 0.30, 36: 0.45, 37: 0.60, 38: 0.75, 39: 0.90 };
  const RETIREMENT_LAST_AGE = 40;

  function retirementChance(age) {
    if (age >= RETIREMENT_LAST_AGE) return 1;
    return RETIREMENT_CHANCE[age] || 0;
  }

  function nextPlayerSerial(state) {
    state.nextPlayerSerial = (Number(state.nextPlayerSerial) || 100000) + 1;
    return state.nextPlayerSerial;
  }

  function buildRegenYouth(state, clubId, opts) {
    const club = D.findClub(clubId) || clubOf(state);
    if (!club) return null;
    const o = opts || {};
    const used = new Set(state.players.map(p => p.name));
    (state.retirements || []).forEach(r => { if (r && r.name) used.add(r.name); });
    const serial = nextPlayerSerial(state);
    const r = D.makeRng(((state.season || 2026) * 104729 + serial * 37) >>> 0);
    const pos = youthPosition(state, clubId);
    const base = clamp(Number(o.overall) || clubRating(clubId), 40, 74);
    const overall = clamp(base - D.rnd(r, 2, 8), 40, 70);
    const potential = clamp(overall + D.rnd(r, 11, 23), overall, 94);
    const player = D.buildPlayer(r, club, 'y' + serial, pos, overall, used, {
      age: o.age || D.rnd(r, 16, 19),
      potential,
      youth: true,
      foreignChance: 0.10
    });
    player.contract = o.contract || 4;
    state.players.push(player);
    return player;
  }

  function processRetirements(state) {
    const userRetired = [];
    const userExpired = [];
    const promoted = [];
    const academy = [];
    const aiRetirements = [];
    let removed = 0;

    for (let i = state.players.length - 1; i >= 0; i -= 1) {
      const p = state.players[i];
      if (!p || p.academy) continue;
      if (String(p.clubId).indexOf('nt-') === 0) continue;
      if (p.clubId === '__free__') continue;
      const age = p.age || 24;
      if ((p.contract || 0) > 0) continue;
      const isUser = p.clubId === state.clubId;
      if (age < 33) {
        /* Contrats IA : renouvelés automatiquement, comme FootLord.
           Contrats du joueur : ils expirent réellement, le manager doit
           prolonger ses joueurs avant la fin de la saison. */
        if (isUser) {
          p.clubId = '__free__';
          userExpired.push(p);
        } else {
          /* FootLord renouvelle tous les contrats IA dans l'année. */
          p.contract = 1 + Math.floor(Math.random() * 3);
        }
        continue;
      }

      if (Math.random() >= retirementChance(age)) {
        if (isUser) {
          p.clubId = '__free__';
          userExpired.push(p);
        } else {
          p.contract = 1;
        }
        continue;
      }

      state.players.splice(i, 1);
      removed += 1;
      const rec = { name: p.name, age, pos: p.pos, overall: p.overall, clubId: p.clubId };
      if (!state.retirements) state.retirements = [];
      state.retirements.push(Object.assign({ season: state.season }, rec));
      if (state.retirements.length > 80) state.retirements.splice(0, state.retirements.length - 80);

      if (p.clubId === state.clubId) {
        userRetired.push(rec);
      } else {
        aiRetirements.push(p.clubId);
      }
    }

    if (userExpired.length) {
      addNews(state, 'Fins de contrat : ' + userExpired.length + ' départ' + (userExpired.length > 1 ? 's' : ''),
        userExpired.map(p => p.name + ' (' + p.age + ' ans, ' + p.pos + ')').join(' · ') +
        ' quitte' + (userExpired.length > 1 ? 'nt' : '') + ' le club librement, faute de prolongation. Pensez à renouveler vos contrats pendant la saison.', 'info');
      userExpired.forEach(p => logTransfer(state, {
        dir: 'out', kind: 'free', fee: 0, pid: p.id, name: p.name, pos: p.pos,
        age: p.age, overall: p.overall, otherId: '__free__', otherName: 'Agent libre'
      }));
    }

    /* Les clubs IA remplacent immédiatement chaque retraité par un jeune
       du même rôle, comme Team._create_promoted_youth dans FootLord. */
    aiRetirements.forEach(clubId => {
      const youth = buildRegenYouth(state, clubId, { contract: 4 });
      if (youth) youth.academy = false;
    });

    userRetired.forEach(rec => {
      const squadSize = squadOf(state).length;
      const youth = buildRegenYouth(state, state.clubId, {
        overall: clubRating(state.clubId) - 3,
        age: 16 + Math.floor(Math.random() * 3),
        contract: 4
      });
      if (!youth) return;
      if (squadSize < 18) {
        youth.academy = false;
        youth.youth = true;
        promoted.push(youth);
      } else if (academyPlayers(state).length < ACADEMY_LIMIT) {
        youth.academy = true;
        youth.contract = 3;
        academy.push(youth);
      } else {
        youth.academy = false;
        youth.clubId = '__free__';
      }
    });

    if (userRetired.length) {
      addNews(
        state,
        'Retraites : ' + userRetired.length + ' départ' + (userRetired.length > 1 ? 's' : ''),
        userRetired.map(r => r.name + ' (' + r.age + ' ans, ' + r.pos + ')').join(' · ') +
          '. Le centre de formation a été prévenu : des jeunes arrivent pour prendre la relève.',
        'info'
      );
    }

    /* FootLord garantit un effectif valide : on complète avec les jeunes
       du centre, puis avec des promotions si nécessaire. */
    if (squadOf(state).length < 18) {
      const added = promoteAcademyForSquad(state, 18 - squadOf(state).length);
      let guard = 0;
      while (squadOf(state).length < 18 && guard < 10) {
        guard += 1;
        const youth = buildRegenYouth(state, state.clubId, {
          overall: clubRating(state.clubId) - 6,
          age: 18,
          contract: 3
        });
        if (!youth) break;
        youth.academy = false;
        youth.youth = true;
        added.push(youth);
      }
      if (added.length) {
        addNews(state, 'Effectif complété',
          added.map(p => p.name + ' (' + p.pos + ', ' + p.overall + ' OVR)').join(' · ') +
          ' intègre' + (added.length > 1 ? 'nt' : '') + ' le groupe pour maintenir un effectif compétitif.', 'good');
      }
    }
    if (promoted.length) {
      addNews(
        state,
        'Jeunes promus après les retraites',
        promoted.map(p => p.name + ' (' + p.pos + ', ' + p.age + ' ans, ' + p.overall + ' OVR)').join(' · ') + ' intègre' + (promoted.length > 1 ? 'nt' : '') + ' le groupe professionnel.',
        'good'
      );
    }
    if (academy.length) {
      addNews(
        state,
        'Nouveaux jeunes au centre',
        academy.map(p => p.name + ' (' + p.pos + ', ' + p.age + ' ans, potentiel ' + p.potential + ')').join(' · ') + '. À promouvoir ou à libérer dans Mon club.',
        'info'
      );
    }
    return { removed, userRetired, promoted, academy };
  }

  function academyOveragePlayers(state) {
    if (!state.players) return [];
    return state.players
      .filter(p => p.clubId === state.clubId && p.academy && (p.age || 0) > 21)
      .sort((a, b) => (b.potential || b.overall || 0) - (a.potential || a.overall || 0));
  }

  function promoteAcademyForSquad(state, maxCount) {
    const limit = Math.max(0, Number(maxCount) || 0);
    if (!limit) return [];
    const candidates = academyPlayers(state)
      .filter(p => (p.age || 0) >= 16)
      .sort((a, b) => {
        const ga = a.pos === 'GK' ? 1 : 0;
        const gb = b.pos === 'GK' ? 1 : 0;
        if (ga !== gb) return gb - ga;
        if ((b.age || 0) !== (a.age || 0)) return (b.age || 0) - (a.age || 0);
        return (b.overall || 0) - (a.overall || 0);
      })
      .slice(0, limit);
    const promoted = [];
    candidates.forEach(p => {
      if (squadOf(state).length >= 25) return;
      p.academy = false;
      p.youth = (p.age || 18) <= 19;
      p.contract = Math.max(2, p.contract || 0);
      p.settlingFactor = 0.9;
      p.joinedSeason = state.season;
      p.wage = D.playerWage(p);
      promoted.push(p);
    });
    if (promoted.length) {
      addNews(state, 'Jeunes promus dans l\'effectif',
        promoted.map(p => p.name + ' (' + p.pos + ', ' + p.age + ' ans, ' + p.overall + ' OVR)').join(' · ') +
        ' intègre' + (promoted.length > 1 ? 'nt' : '') + ' le groupe professionnel pour compléter l\'effectif.', 'good');
    }
    return promoted;
  }

  function academyOverage(state) {
    const overage = academyOveragePlayers(state);
    if (!overage.length) return [];
    const promoted = [];
    const released = [];
    overage.forEach(p => {
      if (squadOf(state).length < 25) {
        p.academy = false;
        p.youth = (p.age || 18) <= 19;
        p.contract = Math.max(2, p.contract || 2);
        promoted.push(p);
      } else {
        const index = state.players.indexOf(p);
        if (index >= 0) state.players.splice(index, 1);
        released.push(p);
      }
    });
    if (promoted.length) {
      addNews(state, 'Fin de formation : ' + promoted.length + ' jeune' + (promoted.length > 1 ? 's' : '') + ' promu' + (promoted.length > 1 ? 's' : ''),
        promoted.map(p => p.name + ' (' + p.pos + ', ' + p.age + ' ans)').join(' · ') + ' passe' + (promoted.length > 1 ? 'nt' : '') + ' dans l\'effectif professionnel.', 'good');
    }
    if (released.length) {
      addNews(state, 'Fin de formation : ' + released.length + ' départ' + (released.length > 1 ? 's' : ''),
        released.map(p => p.name).join(' · ') + ' quitte' + (released.length > 1 ? 'nt' : '') + ' le centre faute de place.', 'info');
    }
    return { promoted, released };
  }

  function youthPosition(state, clubId) {
    const counts = { GK: 0, DEF: 0, MIL: 0, ATT: 0 };
    state.players.filter(p => p.clubId === clubId).forEach(p => { counts[p.posCat] = (counts[p.posCat] || 0) + 1; });
    const pools = [];
    if (counts.GK < 2) pools.push('GK');
    if (counts.DEF < 7) pools.push('DC', 'DD', 'DG');
    if (counts.MIL < 7) pools.push('MDF', 'MC', 'MOC');
    if (counts.ATT < 5) pools.push('AD', 'AG', 'BU');
    return pools.length ? pools[Math.floor(Math.random() * pools.length)] : 'MC';
  }

  function youthIntake(state) {
    const used = new Set(state.players.map(p => p.name));
    const promoted = [];
    const academyNews = [];
    const formationLevel = Math.max(1, Number(state.facilities && state.facilities.formation) || 1);
    const country = countryOfState(state);
    const clubs = [];
    const seenClub = new Set();
    if (state.divisions && country) {
      D.LEAGUES.forEach(league => {
        if (league.country !== country) return;
        divisionClubs(state, league.id).forEach(club => {
          if (seenClub.has(club.id)) return;
          seenClub.add(club.id);
          clubs.push(club);
        });
      });
    }
    if (!clubs.length) D.CLUBS.forEach(club => clubs.push(club));
    clubs.forEach((club, ci) => {
      const isUser = club.id === state.clubId;
      let firstTeam = state.players.filter(p => p.clubId === club.id && !p.academy).length;
      /* Tous les clubs de la pyramide nationale gardent un effectif jouable,
         y compris après une montée/descente. */
      const minimum = 20;
      const needed = Math.max(0, minimum - firstTeam);
      /* FootLord complète d'abord l'effectif avec les jeunes de l'académie
         (gardiens puis joueurs les plus âgés) avant de générer de nouveaux
         joueurs. */
      if (isUser && needed > 0) {
        firstTeam += promoteAcademyForSquad(state, needed).length;
      }
      const room = Math.max(0, 25 - firstTeam);
      const stillNeeded = Math.max(0, minimum - firstTeam);
      const count = Math.min(room, isUser ? stillNeeded : (needed > 0 ? needed + (Math.random() < 0.35 ? 1 : 0) : 0));
      for (let i = 0; i < count; i += 1) {
        const r = D.makeRng((state.season * 7919 + ci * 131 + i * 17) >>> 0);
        const pos = youthPosition(state, club.id);
        const overall = clamp(club.rating - D.rnd(r, 8, 16 + i * 2), 42, 68);
        const potential = clamp(overall + D.rnd(r, 10, 22), overall, 93);
        const index = 9000 + state.season * 50 + ci * 3 + i;
        const player = D.buildPlayer(r, club, index, pos, overall, used, {
          age: D.rnd(r, 16, 18),
          potential,
          youth: true,
          foreignChance: 0.12
        });
        state.players.push(player);
        if (isUser) promoted.push(player);
      }

      if (!isUser) return;
      /* Les jeunes de l'utilisateur passent par le scouting :
         3 candidats par scout, académie limitée à 25 joueurs. */
    });
    if (promoted.length) {
      addNews(
        state,
        'Centre de formation : ' + promoted.length + ' jeune' + (promoted.length > 1 ? 's' : '') + ' promu' + (promoted.length > 1 ? 's' : ''),
        promoted.slice(0, 8).map(p => p.name + ' (' + p.pos + ', ' + p.overall + ' OVR, potentiel élevé)').join(' · ') + (promoted.length > 8 ? ' · +' + (promoted.length - 8) + ' autres' : '') + '.',
        'good'
      );
    }
    if (academyNews.length) {
      addNews(
        state,
        'Centre de formation : ' + academyNews.length + ' nouvelle' + (academyNews.length > 1 ? 's' : '') + ' recrue' + (academyNews.length > 1 ? 's' : ''),
        academyNews.slice(0, 8).map(p => p.name + ' (' + p.pos + ', ' + p.age + ' ans, ' + p.overall + ' OVR, potentiel ' + p.potential + ')').join(' · ') + '. Ils sont à promouvoir ou à libérer dans Mon club.',
        'info'
      );
    }
  }

  function newSeason(state, loanDecisions) {
    if (state.promotionPending) return false;
    if (state.__lastWeeklyMonth) computeMonthlyAward(state, state.__lastWeeklyMonth);
    state.players.forEach(p => {
      p.monthKey = null;
      p.monthRatingSum = 0;
      p.monthApps = 0;
      p.monthGoals = 0;
      p.monthAssists = 0;
    });
    state.__lastWeeklyMonth = null;
    state.season += 1;
    state.weeklyAwards = [];
    state.splitFinal = null;
    state.groupPlayoff = null;
    state.promotionPlayoffs = null;
    state.previousStats = Object.assign({}, state.stats || {});
    const lastRow = userRow(state);
    state.previousPos = lastRow ? lastRow.pos : null;
    processLoans(state, loanDecisions);
    applyPendingDivision(state);
    repairNationFreeAgents(state);
    repairGenericNationalities(state);
    state.round = 0;
    state.seasonOver = false;
    state.lastResult = null;
    state.splitPhase = leagueFormatOf(state) === 'apertura_clausura' ? 'apertura' : null;
    state.stats = { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0 };
    state.morale = 68;
    state.fixtures = buildFixtures(D.CLUBS.map(c => c.id), 2026 + state.season);
    state.date = state.season + '-07-01';
    state.calendar = buildSeasonCalendar(state, state.season, roundsOf(state));
    state.offers = [];
    ensurePlayerMarketFields(state);
    state.__lastOfferTick = state.date;
    state.__lastFinanceMonth = state.date.slice(0, 7);
    state.lastTrainingDate = state.date;
    ensurePreseasonFriendlies(state);
    processOffers(state);
    finishBackgroundCups(state);
    state.cups = createAllCups(state);
    state.cup = state.cups[userCupId(state)] || createCup(state);
    state.afcon = createContinental(state, 'afcon');
    state.copa = createContinental(state, 'copa');
    state.asianCup = createContinental(state, 'asian');
    state.euro = createEuro(state);
    state.worldCup = createWorldCup(state);
    initContinentalState(state);
    state.caf = createClubContinental(state, 'caf');
    state.libertadores = createClubContinental(state, 'libertadores');
    state.afc = createClubContinental(state, 'afc');
    state.concacaf = createClubContinental(state, 'concacaf');
    state.training.usedRound = -1;
    state.training.sessions = 0;

    developPlayers(state);
    processRetirements(state);
    academyOverage(state);
    youthIntake(state);
    ensureStructures(state);
    processStaffContracts(state);
    ensureStaffState(state);
    generateScoutCandidates(state);

    const expiring = squadOf(state).filter(p => Number(p.contract) === 1).sort((a, b) => b.overall - a.overall);
    if (expiring.length) {
      addNews(state, 'Contrats à renouveler',
        expiring.slice(0, 6).map(p => p.name + ' (' + p.overall + ' OVR)').join(' · ') +
        (expiring.length > 6 ? ' · +' + (expiring.length - 6) + ' autres' : '') +
        '. Ouvrez leur fiche pour renouveler avant la fin de saison.', 'info');
    }

    addNews(state, 'Coup d\'envoi de la saison ' + seasonLabel(state), 'Les joueurs sont de retour à l\'entraînement. Le mercato est ouvert et votre effectif a évolué.', 'info');
    state.lineup = autoLineup(state);
    state.captain = pickCaptain(state);
    state.bench = autoBench(state, 7);
    ensureSponsorState(state);
    Object.keys(state.sponsors).forEach(slotId => {
      const sponsor = state.sponsors[slotId];
      if (!sponsor) return;
      const slot = sponsorSlot(slotId);
      if (!sponsor.until || sponsor.until < state.season) {
        addNews(state, 'Fin de contrat sponsor', sponsor.name + ' arrive au terme de son contrat (' + slot.label + '). La direction cherche un nouveau partenaire.', 'info');
        delete state.sponsors[slotId];
        return;
      }
      if (Number(sponsor.payType) === 1) {
        const amount = Number(sponsor.value) || 0;
        if (amount > 0) {
          state.budget += amount;
          addTx(state, 'Sponsor ' + slot.short + ' · ' + sponsor.name, amount, 'handshake');
          sponsor.paidSeason = state.season;
        }
      }
    });
    state.sponsor = state.sponsors.main || null;
    state.sponsorOffers = [];
    state.sponsorCycle = state.season;
    state.sponsorOfferVersion = 3;
    state.sponsorOffers = generateSponsorOffers(state);
    generateClubSponsors(state);
    syncSponsorMail(state);
    state.ticketPrice = state.ticketPrice || (clubOf(state) ? clubOf(state).ticket : 20);
    runAiTransfers(state);
    state.market = generateMarket(state);
    ensureWageBudget(state);
    state.saleOffers = {};
    state.objective = objectiveFor(clubOf(state));

    /* Contrat du manager : renouvellement ou fin de contrat. */
    const career = ensureManagerCareer(state);
    if (career.endSeason < state.season) {
      const conf = managerConfidence(state);
      if (conf >= MANAGER_RENEW_CONFIDENCE) {
        career.seasons = managerOfferSeasons(career.skill, clubOf(state));
        career.startSeason = state.season;
        career.endSeason = state.season + career.seasons - 1;
        addNews(state, 'Contrat renouvelé',
          'Le conseil vous renouvelle sa confiance pour ' + career.seasons +
          ' saison' + (career.seasons > 1 ? 's' : '') + ' (confiance ' + conf + ' %).', 'good');
      } else {
        career.status = 'expired';
        career.offers = [];
        generateManagerOffers(state, 'expired');
        addNews(state, 'Fin de contrat',
          'Votre contrat arrive à son terme et le conseil ne le renouvelle pas (confiance ' + conf +
          ' %). Votre agent a reçu des propositions : choisissez votre prochain club dans l\'espace Carrière.', 'bad');
      }
    }
    career.graceUntil = (state.round || 0) + 5;
    state.updatedAt = Date.now();
  }

  /* ── Marché des transferts ──────────────────────────────── */
  function transferValueFor(p) {
    const years = p.contract || 2;
    const factor = years <= 1 ? 0.65 : years === 2 ? 0.85 : years === 3 ? 1 : 1.1;
    return Math.max(10000, Math.round(p.value * factor / 10000) * 10000);
  }

  function wageDemandFor(state, p) {
    const reputation = state.reputation || 70;
    const ambition = Math.max(0, p.overall - reputation);
    const factor = 1 + ambition * 0.025;
    return Math.round((p.wage || 5000) * factor / 500) * 500;
  }

  function wageBill(state) {
    const own = squadOf(state).reduce((sum, p) => {
      const share = p.loanFrom ? (p.loanShare == null ? 100 : p.loanShare) : 100;
      return sum + Math.round(p.wage * share / 100);
    }, 0);
    const out = (state.players || []).filter(p => p.loanOut && p.loanFrom === state.clubId).reduce((sum, p) => {
      const paidByBuyer = Math.max(0, Math.min(100, Number(p.loanShare) || 0));
      return sum + Math.round(p.wage * (100 - paidByBuyer) / 100);
    }, 0);
    return own + out;
  }

  function ensureWageBudget(state) {
    if (!state.wageBudget) {
      state.wageBudget = Math.max(60000, Math.round(wageBill(state) * 1.35 / 1000) * 1000);
    }
    return state.wageBudget;
  }

  function loanCount(state) {
    return squadOf(state).filter(p => p.loanFrom).length;
  }

  function repairNationFreeAgents(state) {
    state.players.forEach(p => {
      if (p.clubId !== '__free__') return;
      const match = /^nt-([A-Z]+)-\d+$/.exec(p.id || '');
      if (match) p.clubId = 'nt-' + match[1];
    });
  }

  const GENERIC_NATS = [['MA', 'Maroc'], ['SN', 'Sénégal'], ['NG', 'Nigeria'], ['EG', 'Égypte'], ['DZ', 'Algérie'], ['TN', 'Tunisie']];

  function repairGenericNationalities(state) {
    state.players.forEach(p => {
      if (p.nat !== 'AF') return;
      let hash = 0;
      const id = String(p.id || '');
      for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
      const nation = GENERIC_NATS[hash % GENERIC_NATS.length];
      p.nat = nation[0];
      p.nationality = nation[1];
    });
  }

  function ensureFreeAgents(state) {
    const TARGET = 60;
    const CAP = 96;
    let frees = state.players.filter(p => p.clubId === '__free__' && String(p.id).indexOf('nt-') !== 0);
    const trim = () => {
      if (frees.length <= CAP) return;
      const drop = new Set(
        frees.slice()
          .sort((a, b) => (a.overall - b.overall) || (b.age - a.age))
          .slice(0, frees.length - CAP)
          .map(p => p.id)
      );
      state.players = state.players.filter(p => !drop.has(p.id));
      frees = frees.filter(p => !drop.has(p.id));
    };
    frees.forEach(p => { p.contract = 0; });
    trim();

    const userClub = clubOf(state);
    let guard = 0;
    while (frees.length < TARGET && guard++ < 6) {
      const used = new Set(state.players.map(p => p.name));
      const seed = (((state.season || 2026) * 3571 + state.players.length + frees.length * 17 + guard * 7919) >>> 0);
      const fake = {
        id: '__free' + seed,
        name: 'Agents libres',
        short: 'FREE',
        country: userClub ? userClub.country : 'France',
        flag: userClub ? userClub.flag : '🇫🇷',
        nat: userClub ? userClub.nat : null,
        c1: '#0f172a',
        c2: '#ffffff',
        rating: 76
      };
      const squad = D.buildSquad(fake, seed, used).slice(0, 24);
      squad.forEach(p => {
        p.clubId = '__free__';
        p.contract = 0;
        p.value = D.playerValue(p);
        p.wage = D.playerWage(p);
      });
      state.players.push(...squad);
      frees = frees.concat(squad);
      trim();
    }
  }

  function pendingLoanOptions(state) {
    return state.players
      .filter(p => p.loanFrom && !p.loanOut && Number(p.loanClause) === 1 && Number(p.loanSeason) <= state.season)
      .map(p => ({
        pid: p.id,
        name: p.name,
        overall: p.overall,
        age: p.age,
        pos: p.pos,
        fee: Number(p.loanOptionFee) || 0,
        affordable: state.budget >= (Number(p.loanOptionFee) || 0)
      }));
  }

  function processLoans(state, decisions) {
    state.players.forEach(p => {
      if (!p.loanFrom) return;
      if (p.loanSeason === state.season) return;

      const clause = Number(p.loanClause) || 0;
      const optionFee = Number(p.loanOptionFee) || 0;
      if (p.loanOut) {
        /* Prêt sortant : le club acheteur décide de lever son option. */
        const buyerId = p.clubId;
        const userInvolved = p.loanFrom === state.clubId;
        const buyer = D.findClub ? D.findClub(buyerId) : null;
        const buyerBudget = Number(state.aiBudgets && state.aiBudgets[buyerId]) || Number(buyer && buyer.budget) || 0;
        const exercise = clause === 2 || (clause === 1 && optionFee > 0 && p.overall >= 74 && buyerBudget >= optionFee);
        if (exercise && optionFee > 0) {
          if (userInvolved) {
            state.budget += optionFee;
            addTx(state, 'Option d\'achat · ' + p.name, optionFee, 'user-minus');
            addNews(state, (clause === 2 ? 'Obligation d\'achat levée : ' : 'Option d\'achat levée : ') + p.name,
              (buyer ? buyer.name : 'Le club acheteur') + ' conserve le joueur pour ' + D.money(optionFee) + '.', 'good');
          }
          if (state.aiBudgets && state.aiBudgets[buyerId] != null) {
            state.aiBudgets[buyerId] = Math.max(0, Number(state.aiBudgets[buyerId]) - optionFee);
          }
          p.lastTransferDate = todayISO(state);
          p.contract = 3;
          p.joinedSeason = state.season;
          delete p.loanFrom;
          delete p.loanOut;
          delete p.loanShare;
          delete p.loanSeason;
          delete p.loanClause;
          delete p.loanOptionFee;
          return;
        }
        p.clubId = p.loanFrom;
        p.lastTransferDate = todayISO(state);
        delete p.loanFrom;
        delete p.loanOut;
        delete p.loanShare;
        delete p.loanSeason;
        delete p.loanClause;
        delete p.loanOptionFee;
        if (userInvolved) {
          state.lineup = autoLineup(state);
          state.bench = autoBench(state, 7);
          addNews(state, 'Retour de prêt : ' + p.name,
            'Le joueur revient au club après son prêt à ' + (buyer ? buyer.name : 'un autre club') + '.', 'info');
        }
        return;
      }
      if (clause === 2) {
        // Obligation d'achat : le transfert devient définitif.
        state.budget -= optionFee;
        delete p.loanFrom;
        delete p.loanShare;
        delete p.loanSeason;
        delete p.loanClause;
        delete p.loanOptionFee;
        addTx(state, 'Achat obligatoire · ' + p.name, -optionFee, 'user-plus');
        addNews(state, 'Option obligatoire levée : ' + p.name,
          'Le prêt se transforme en transfert définitif pour ' + D.money(optionFee) + '.', 'info');
        return;
      }
      if (clause === 1) {
        const chosen = decisions && Object.prototype.hasOwnProperty.call(decisions, String(p.id))
          ? !!decisions[String(p.id)]
          : (p.overall >= 76 && state.budget >= optionFee && squadOf(state).length < 25);
        if (chosen && state.budget >= optionFee) {
          state.budget -= optionFee;
          delete p.loanFrom;
          delete p.loanShare;
          delete p.loanSeason;
          delete p.loanClause;
          delete p.loanOptionFee;
          addTx(state, 'Option d\'achat levée · ' + p.name, -optionFee, 'user-plus');
          addNews(state, 'Option d\'achat levée : ' + p.name,
            'Le club conserve le joueur pour ' + D.money(optionFee) + '.', 'good');
          return;
        }
      }

      p.clubId = p.loanFrom;
      delete p.loanFrom;
      delete p.loanShare;
      delete p.loanSeason;
      delete p.loanClause;
      delete p.loanOptionFee;
    });
  }

  /* Structure du marché : 300 joueurs, répartis par poste et par type.
     Le marché se renouvelle tout seul à l'ouverture des fenêtres. */
  const MARKET_SLOTS = {
    transfer: [['GK', 12], ['DC', 26], ['DD', 17], ['DG', 17], ['MDF', 17], ['MC', 29], ['MOC', 17], ['AD', 17], ['AG', 14], ['BU', 14]],
    loan: [['GK', 3], ['DC', 8], ['DD', 5], ['DG', 5], ['MDF', 5], ['MC', 11], ['MOC', 5], ['AD', 5], ['AG', 5], ['BU', 8]],
    free: [['GK', 4], ['DC', 9], ['DD', 5], ['DG', 5], ['MDF', 5], ['MC', 9], ['MOC', 5], ['AD', 5], ['AG', 5], ['BU', 8]]
  };
  let marketPlayerSeq = 0;

  function randomForeignClub(state, r) {
    const userClub = clubOf(state);
    const country = userClub ? userClub.country : null;
    const leagues = D.LEAGUES.filter(l => l.id !== state.leagueId && (!country || l.country !== country));
    if (!leagues.length) return null;
    const league = D.pick(r, leagues);
    return D.pick(r, league.clubs);
  }

  function buildForeignMarketPlayer(state, pos, overall, age, r, usedNames, nat) {
    const club = randomForeignClub(state, r);
    if (!club) return null;
    marketPlayerSeq += 1;
    let index = 50000 + marketPlayerSeq;
    while (state.players.some(x => x.id === club.id + '-' + index)) {
      marketPlayerSeq += 1;
      index = 50000 + marketPlayerSeq;
    }
    const potential = age <= 21
      ? clamp(overall + D.rnd(r, 5, 16), overall, 93)
      : clamp(overall + D.rnd(r, 0, 4), overall, 93);
    const player = D.buildPlayer(r, club, index, pos, clamp(overall, 48, 90), usedNames, {
      age,
      potential,
      youth: false,
      foreignChance: 0.3,
      nat: nat || null
    });
    player.marketOnly = true;
    player.value = D.playerValue(player);
    player.wage = D.playerWage(player);
    state.players.push(player);
    return player;
  }

  function buildFreeCoveragePlayer(state, pos, nat, r, usedNames) {
    marketPlayerSeq += 1;
    const fake = {
      id: '__cov' + (state.season || 2026) + '-' + marketPlayerSeq,
      nat,
      country: D.NAT_NAMES[nat] || nat,
      flag: '🏳️',
      rating: 72
    };
    const overall = clamp(62 + D.rnd(r, -8, 16), 50, 84);
    const age = D.rnd(r, 19, 35);
    const potential = age <= 21
      ? clamp(overall + D.rnd(r, 6, 18), overall, 93)
      : clamp(overall + D.rnd(r, 0, 4), overall, 93);
    const player = D.buildPlayer(r, fake, 0, pos, overall, usedNames, {
      age,
      potential,
      youth: false,
      foreignChance: 1,
      nat
    });
    player.clubId = '__free__';
    player.contract = 0;
    player.value = D.playerValue(player);
    player.wage = D.playerWage(player);
    state.players.push(player);
    return player;
  }

  function ensureAiBudgets(state) {
    if (!state.aiBudgets || typeof state.aiBudgets !== 'object') state.aiBudgets = {};
    D.LEAGUES.forEach(l => l.clubs.forEach(c => {
      if (state.aiBudgets[c.id] == null) state.aiBudgets[c.id] = Number(c.budget) || 10000000;
    }));
  }

  function runAiTransfers(state) {
    ensureAiBudgets(state);
    const league = D.LEAGUE_BY_ID[state.leagueId]
      || D.LEAGUES.find(l => l.clubs.some(c => c.id === state.clubId));
    if (!league) return 0;
    const clubs = league.clubs.filter(c => c.id !== state.clubId);
    let moves = 0;

    for (const buyer of clubs) {
      if (moves >= 10) break;
      const budget = Number(state.aiBudgets[buyer.id]) || 0;
      if (budget < 8000000) continue;
      const squad = state.players.filter(p => p.clubId === buyer.id && !p.loanFrom);
      if (squad.length < 18 || squad.length >= 26) continue;
      const avg = squad.reduce((a, p) => a + p.overall, 0) / Math.max(1, squad.length);

      let best = null;
      let bestSeller = null;
      for (const seller of clubs) {
        if (seller.id === buyer.id) continue;
        const sellerSquad = state.players.filter(p => p.clubId === seller.id && !p.loanFrom);
        if (sellerSquad.length <= 18) continue;
        for (const p of sellerSquad) {
          if (p.joinedSeason === state.season) continue;
          if (p.age > 31 || p.overall <= avg + 3) continue;
          if (p.value > budget * 0.45) continue;
          if (!best || p.overall > best.overall || (p.overall === best.overall && p.value < best.value)) {
            best = p;
            bestSeller = seller;
          }
        }
      }
      if (!best || !bestSeller) continue;

      const fee = best.value;
      state.aiBudgets[buyer.id] = budget - fee;
      state.aiBudgets[bestSeller.id] = (Number(state.aiBudgets[bestSeller.id]) || 0) + fee;
      best.clubId = buyer.id;
      best.joinedSeason = state.season;
      best.contract = Math.max(2, Number(best.contract) || 2);
      best.morale = 72;
      moves += 1;
    }

    let loans = 0;
    for (const buyer of clubs) {
      if (loans >= 4) break;
      const budget = Number(state.aiBudgets[buyer.id]) || 0;
      if (budget < 3000000) continue;
      const buyerSquad = state.players.filter(p => p.clubId === buyer.id && !p.loanFrom);
      if (buyerSquad.length < 19 || buyerSquad.length >= 26) continue;
      for (const seller of clubs) {
        if (seller.id === buyer.id) continue;
        const sellerSquad = state.players.filter(p => p.clubId === seller.id && !p.loanFrom && !p.loanOut);
        if (sellerSquad.length <= 19) continue;
        const target = sellerSquad
          .filter(p => p.age <= 23 && p.overall >= 52 && p.overall <= 82 && p.joinedSeason !== state.season)
          .sort((a, b) => b.potential - a.potential || b.overall - a.overall)[0];
        if (!target) continue;
        target.clubId = buyer.id;
        target.loanFrom = seller.id;
        target.loanOut = true;
        target.loanShare = 75;
        target.loanSeason = state.season;
        target.loanClause = 0;
        target.loanOptionFee = 0;
        target.joinedSeason = state.season;
        target.morale = 72;
        loans += 1;
        break;
      }
    }
    /* Les mouvements des clubs IA restent internes : le joueur ne voit
       que ce qui concerne son club (offres reçues, départs, arrivées). */
    state.updatedAt = Date.now();
    return moves + loans;
  }

  function marketAvailability(p, state, listed) {
    let a;
    if (p.overall <= 68) a = 1.0;
    else if (p.overall <= 72) a = 0.95;
    else if (p.overall <= 76) a = 0.85;
    else if (p.overall <= 80) a = 0.72;
    else if (p.overall <= 83) a = 0.55;
    else if (p.overall <= 85) a = 0.42;
    else if (p.overall <= 87) a = 0.30;
    else if (p.overall <= 89) a = 0.20;
    else a = 0.12;

    const club = D.findClub ? D.findClub(p.clubId) : null;
    if (club) {
      if (club.rating > p.overall + 5) a -= 0.10;
      else if (club.rating < p.overall - 5) a += 0.05;
    }
    if ((p.contract || 0) <= 1) a += 0.15;
    if (p.age >= 33) a += 0.10;
    if (listed) a += 0.18;
    return clamp(a, 0.05, 1);
  }

  function marketImportancePrice(p, listed) {
    const base = transferValueFor(p);
    const club = D.findClub ? D.findClub(p.clubId) : null;
    const clubRating = club ? club.rating : 60;
    const mod1 = clamp(0.5 + 0.025 * (p.overall - clubRating), 0, 1);
    const tot = mod1 - 0.5;
    const clubFactor = tot < 0 ? (1 - Math.abs(tot)) : 1 / (1 - tot);
    const ageFactor = p.age < 28
      ? 1 + 0.035 * (28 - p.age)
      : 1 / (1 + 0.035 * (p.age - 28));
    let price = base * 1.2 * ageFactor * clubFactor;
    if (listed) price *= 0.82;
    return Math.max(10000, Math.round(price / 10000) * 10000);
  }

  function generateMarket(state) {
    /* Les anciens joueurs "vitrine" ne sont plus utilisés. */
    if (state.players.some(p => p.marketOnly)) {
      state.players = state.players.filter(p => !(p.marketOnly && p.clubId !== state.clubId));
    }
    ensureFreeAgents(state);

    const seed = ((state.season || 2026) * 7919 + (state.round || 0) * 131 + String(state.clubId || '').length) >>> 0;
    const rng = D.makeRng(seed);
    const entries = [];
    const seen = new Set();

    const pool = state.players.filter(p =>
      p &&
      p.clubId !== state.clubId &&
      p.clubId !== '__scout__' &&
      String(p.clubId).indexOf('nt-') !== 0 &&
      !p.marketOnly &&
      !p.loanFrom &&
      !p.academy &&
      p.age >= 16 && p.age <= 40 &&
      p.overall >= 48
    );

    for (const p of pool) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);

      const free = p.clubId === '__free__';
      const listed = !free && rng() < 0.12;
      const avail = free ? 1 : marketAvailability(p, state, listed);
      if (!free && rng() > avail) continue;

      let kind = 'transfer';
      if (free) kind = 'free';
      else if (p.age <= 23 && p.overall <= 80 && rng() < 0.30) kind = 'loan';
      else if (p.age <= 26 && p.overall <= 84 && rng() < 0.16) kind = 'loan';

      if (kind === 'free') {
        entries.push({ pid: p.id, clubId: p.clubId, kind: 'free', price: 0, listed: false });
      } else if (kind === 'loan') {
        entries.push({
          pid: p.id,
          clubId: p.clubId,
          kind: 'loan',
          price: Math.max(10000, Math.round(transferValueFor(p) * (0.02 + rng() * 0.04) / 10000) * 10000),
          wageShare: D.pick(rng, [50, 75, 100]),
          listed,
          loanListed: rng() < 0.65,
          importance: 1
        });
      } else {
        entries.push({
          pid: p.id,
          clubId: p.clubId,
          kind: 'transfer',
          price: marketImportancePrice(p, listed),
          listed,
          importance: 1
        });
      }
    }

    /* Le marché reste lisible : on garde les meilleurs profils + les agents libres. */
    entries.sort((a, b) => {
      const pa = playerById(state, a.pid);
      const pb = playerById(state, b.pid);
      return (pb ? pb.overall : 0) - (pa ? pa.overall : 0);
    });
    const frees = entries.filter(e => e.kind === 'free');
    const others = entries.filter(e => e.kind !== 'free').slice(0, 420 - frees.length);
    return frees.concat(others);
  }

  function marketList(state) {
    return (state.market || [])
      .map(m => ({ ...m, player: playerById(state, m.pid) }))
      .filter(m => m.player
        && m.player.clubId !== state.clubId
        && (m.kind === 'free' || String(m.player.clubId) === String(m.clubId)));
  }

  function marketEntryFor(state, pid) {
    const entry = (state.market || []).find(m => m.pid === pid);
    if (!entry) return null;
    const p = playerById(state, pid);
    if (!p) return null;
    if (entry.kind !== 'free' && entry.clubId && String(p.clubId) !== String(entry.clubId)) return null;
    return entry;
  }

  function checkOfferBasics(state, p, wage) {
    if (!p) return { error: 'Joueur introuvable.' };
    if (p.clubId === state.clubId) return { error: 'Ce joueur est déjà dans votre effectif.' };
    if (squadOf(state).length >= 25) return { error: 'Effectif complet : 25 joueurs maximum (règle de la liste).' };
    if (wageBill(state) + wage > ensureWageBudget(state)) {
      return { error: 'Masse salariale dépassée : budget de ' + D.money(state.wageBudget) + ' / semaine.' };
    }
    return null;
  }

  function playerWageDecision(state, p, wage, bonus, years, rolePromise) {
    const rankOf = role => ({ star: 4, first: 3, rotation: 2, sub: 1, prospect: 0 })[role] ?? 3;
    const expected = p.overall >= 82 ? 4 : p.overall >= 76 ? 3 : p.overall >= 68 ? 2 : p.overall >= 60 ? 1 : 0;
    const promised = rankOf(rolePromise || 'first');
    if (promised < expected - 1) {
      return { status: 'rejected', message: p.name + ' refuse un rôle de ' + (rolePromise === 'sub' ? 'remplaçant' : rolePromise === 'rotation' ? 'rotation' : 'espoir') + ' : il attend mieux.' };
    }
    let demand = wageDemandFor(state, p);
    if (promised < expected) demand = Math.max(demand, Math.round(wageDemandFor(state, p) * 1.15 / 500) * 500);
    const weeklyBonus = bonus / (52 * Math.max(1, years));
    const effective = wage + weeklyBonus;
    if (effective < demand * 0.85) {
      return { status: 'rejected', message: p.name + ' demande au moins ' + D.money(demand) + ' / semaine.' };
    }
    if (effective < demand) {
      return { status: 'counter', counterWage: demand, message: p.name + ' réclame ' + D.money(demand) + ' / semaine.' };
    }
    return { status: 'ok' };
  }

  function renewContract(state, pid, offer) {
    const p = playerById(state, pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (p.loanFrom) return { error: 'Un joueur prêté ne peut pas être prolongé par votre club.' };
    if (p.academy) return { error: 'Proposez d\'abord un contrat professionnel au jeune.' };
    const wage = Math.max(500, Math.round(Number(offer.wage) || 0));
    const years = Math.min(5, Math.max(1, Math.round(Number(offer.years) || 2)));
    const bonus = Math.max(0, Math.round(Number(offer.bonus) || 0));
    const role = offer.role || p.rolePromise || 'first';
    const decision = playerWageDecision(state, p, wage, bonus, years, role);
    if (decision.status !== 'ok') return decision;
    const agent = Math.max(10000, Math.round(wage * 52 * years * 0.03 / 10000) * 10000);
    if (bonus + agent > state.budget) {
      return { error: 'Budget insuffisant : ' + D.money(bonus + agent) + ' pour la prime et la commission.' };
    }
    state.budget -= bonus + agent;
    p.wage = wage;
    p.contract = years;
    p.rolePromise = role;
    p.morale = clamp((p.morale || 65) + 3, 20, 99);
    p.lastRenewSeason = state.season;
    addTx(state, 'Renouvellement · ' + p.name, -(bonus + agent), 'user-plus');
    addNews(state, 'Contrat prolongé : ' + p.name,
      'Nouveau contrat de ' + years + ' an' + (years > 1 ? 's' : '') + ' à ' + D.money(wage) + ' / semaine' +
      (bonus ? ', prime de ' + D.money(bonus) : '') + '. Rôle promis : ' + role + '.', 'good');
    state.updatedAt = Date.now();
    return { status: 'accepted', wage, years, bonus, agent, role, player: p };
  }

  /* ── Négociation de transfert (modèle FootLord) ─────────── */
  function negotiationFor(state, pid) {
    if (!state.negotiations || typeof state.negotiations !== 'object') state.negotiations = {};
    if (!state.negotiations[pid]) {
      state.negotiations[pid] = { tension: 0, lastFee: 0, noChange: 0, ask: 0, agreedFee: 0 };
    }
    return state.negotiations[pid];
  }

  function transferAskPrice(state, pid) {
    const entry = marketEntryFor(state, pid);
    const p = playerById(state, pid);
    if (!entry || !p) return 0;
    const neg = negotiationFor(state, pid);
    if (!neg.ask) {
      let h = 0;
      const text = String(p.id) + '-' + (state.season || 0);
      for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0;
      const variance = 1.06 + (h % 9) / 100;
      neg.ask = Math.max(10000, Math.round(entry.price * variance / 10000) * 10000);
    }
    return neg.ask;
  }

  function feeResponseWeights(pct) {
    if (pct < 5) return [1, 3, 16, 80];
    if (pct < 10) return [5, 10, 20, 65];
    if (pct < 15) return [10, 25, 25, 35];
    if (pct < 20) return [15, 30, 30, 25];
    if (pct < 25) return [25, 35, 25, 15];
    if (pct < 30) return [40, 30, 25, 5];
    if (pct < 50) return [60, 30, 8, 2];
    if (pct < 75) return [90, 8, 2, 0];
    return [100, 0, 0, 0];
  }

  function pickWeightedIndex(weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < weights.length; i += 1) {
      roll -= weights[i];
      if (roll < 0) return i;
    }
    return weights.length - 1;
  }

  function submitFeeOffer(state, pid, fee) {
    const entry = marketEntryFor(state, pid);
    const p = playerById(state, pid);
    if (!entry || !p || entry.kind !== 'transfer') return { error: 'Joueur indisponible.' };
    if (!isMercatoOpen(state)) {
      const info = mercatoInfo(state);
      return { error: 'Mercato fermé. Ouverture le ' + fmtDateLong(info.openDate) + '.' };
    }
    const ask = transferAskPrice(state, pid);
    const neg = negotiationFor(state, pid);
    const value = Math.max(0, Math.round(Number(fee) / 10000) * 10000);
    if (!(value > 0)) return { error: 'Montant invalide.' };
    if (value + Math.round(value * 0.06) > state.budget) {
      return { error: 'Budget insuffisant pour cette indemnité (commission incluse).' };
    }
    if (neg.lastFee > 0 && value < neg.lastFee) {
      neg.tension = 1;
      return { status: 'rejected', tension: 1, message: 'Le club se sent insulté : votre nouvelle offre est inférieure à la précédente.' };
    }
    const same = neg.lastFee > 0 && value === neg.lastFee;
    if (same && neg.noChange > 0) {
      neg.tension = 1;
      return { status: 'rejected', tension: 1, message: 'Vous avez déjà proposé ce montant. Le club met fin aux discussions.' };
    }
    neg.lastFee = value;
    neg.noChange = same ? neg.noChange + 1 : 0;

    if (value >= ask * 0.99) {
      neg.agreedFee = value;
      neg.tension = Math.max(0, neg.tension - 0.2);
      return { status: 'accepted', fee: value, tension: neg.tension };
    }

    const pct = (1 - value / Math.max(ask, 1)) * 100;
    const base = feeResponseWeights(pct);
    const t = neg.tension;
    const mods = t >= 0.8 ? [1.8, 1.4, 1 / 1.4, 1 / 1.8]
      : t >= 0.6 ? [1.6, 1.3, 1 / 1.3, 1 / 1.6]
      : t >= 0.4 ? [1.4, 1.2, 1 / 1.2, 1 / 1.4]
      : t >= 0.2 ? [1.2, 1.1, 1 / 1.1, 1 / 1.2]
      : [1, 1, 1, 1];
    const weights = base.map((w, i) => w * mods[i]);
    const outcome = pickWeightedIndex(weights);
    let delta = 0;
    let status = 'rejected';
    let counter = ask;
    if (outcome === 3) { status = 'accepted'; counter = value; delta = 0; }
    else if (outcome === 2) { status = 'good_counter'; counter = Math.round((ask - (ask - value) * (0.3 + Math.random() * 0.4)) / 10000) * 10000; delta = 0.1; }
    else if (outcome === 1) { status = 'bad_counter'; counter = Math.round((ask - (ask - value) * (0.1 + Math.random() * 0.2)) / 10000) * 10000; delta = 0.2; }
    else { status = 'not_accepted'; counter = ask; delta = 0.4; }
    neg.tension = Math.min(1, neg.tension + delta);
    if (neg.tension >= 1) {
      return { status: 'rejected', tension: 1, message: 'Les discussions sont rompues. Le club ne veut plus négocier.' };
    }
    if (status === 'accepted') {
      neg.agreedFee = value;
      return { status: 'accepted', fee: value, tension: neg.tension };
    }
    return {
      status,
      counter,
      tension: neg.tension,
      message: status === 'good_counter'
        ? 'Le club est proche d\'un accord et demande ' + D.money(counter) + '.'
        : status === 'bad_counter'
          ? 'Le club refuse mais reste ouvert à ' + D.money(counter) + '.'
          : 'Offre très éloignée des attentes. Le club demande ' + D.money(counter) + '.'
    };
  }

  /* ── Historique des transferts (FootLord team_transfers) ─── */
  const TRANSFER_KIND_LABELS = { transfer: 'Transfert', loan: 'Prêt', free: 'Agent libre', youth: 'Formation' };

  function ensureTransferHistory(state) {
    if (!Array.isArray(state.transferHistory)) state.transferHistory = [];
    return state.transferHistory;
  }

  function logTransfer(state, entry) {
    const list = ensureTransferHistory(state);
    const row = {
      id: 'tr-' + (Number(state.season) || 2026) + '-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
      season: Number(entry.season || state.season) || 2026,
      date: entry.date || todayISO(state),
      dir: entry.dir === 'out' ? 'out' : 'in',
      kind: entry.kind || 'transfer',
      fee: Math.max(0, Math.round(Number(entry.fee) || 0)),
      pid: entry.pid != null ? entry.pid : null,
      name: entry.name || '',
      pos: entry.pos || '',
      age: Number(entry.age) || 0,
      overall: Number(entry.overall) || 0,
      otherId: entry.otherId || '',
      otherName: entry.otherName || ''
    };
    list.unshift(row);
    if (list.length > 400) list.length = 400;
    return row;
  }

  function transferHistorySeasons(state) {
    const seasons = new Set([Number(state.season) || 2026]);
    ensureTransferHistory(state).forEach(e => seasons.add(Number(e.season) || 0));
    return Array.from(seasons).filter(Boolean).sort((a, b) => b - a);
  }

  function transferHistoryOf(state, season) {
    const target = Number(season) || Number(state.season) || 2026;
    return ensureTransferHistory(state).filter(e => Number(e.season) === target);
  }

  function makeTransferOffer(state, pid, offer) {
    const entry = marketEntryFor(state, pid);
    const p = playerById(state, pid);
    if (!entry || !p || entry.kind !== 'transfer') return { error: 'Joueur indisponible.' };
    if (!isMercatoOpen(state)) {
      const info = mercatoInfo(state);
      return { error: 'Mercato fermé. Ouverture le ' + fmtDateLong(info.openDate) + '.' };
    }

    const fee = Math.max(0, Math.round(Number(offer.fee) || 0));
    const wage = Math.max(0, Math.round(Number(offer.wage) || 0));
    const years = Math.min(5, Math.max(1, Math.round(Number(offer.years) || 3)));
    const bonus = Math.max(0, Math.round(Number(offer.bonus) || 0));
    const agent = Math.max(10000, Math.round(fee * 0.06 / 10000) * 10000);

    const basics = checkOfferBasics(state, p, wage);
    if (basics) return basics;
    if (fee + bonus + agent > state.budget) {
      return { error: 'Budget insuffisant : ' + D.money(fee + bonus + agent) + ' nécessaires (frais + prime + commission).' };
    }

    const asking = entry.price;
    if (!offer.skipFeeCheck) {
      if (fee < asking * 0.75) {
        return { status: 'rejected', message: 'Le club juge l\'offre trop basse. Il demande ' + D.money(asking) + '.' };
      }
      if (fee < asking * 0.95) {
        return { status: 'counter', counterFee: asking, message: 'Offre refusée. Le club accepte de discuter à ' + D.money(asking) + '.' };
      }
    }

    const playerDecision = playerWageDecision(state, p, wage, bonus, years, offer.role);
    if (playerDecision.status !== 'ok') return playerDecision;
    if ((state.reputation || 70) < p.overall - 10 && Math.random() < 0.35) {
      return { status: 'rejected', message: p.name + ' souhaite rejoindre un club plus ambitieux.' };
    }

    const fromId = p.clubId;
    const fromClub = D.findClub ? D.findClub(fromId) : null;
    state.budget -= fee + bonus + agent;
    delete p.marketOnly;
    p.clubId = state.clubId;
    p.contract = years;
    p.wage = wage;
    p.value = Math.max(p.value, Math.round(fee / 10000) * 10000);
    p.morale = 82;
    p.form = 72;
    p.joinedSeason = state.season;
    p.lastTransferDate = todayISO(state);
    p.rolePromise = offer.role || 'first';
    p.transferListed = false;
    p.loanListed = false;
    p.blockOffers = false;
    state.market = state.market.filter(m => m.pid !== pid);
    if (state.negotiations) delete state.negotiations[pid];
    addTx(state, 'Transfert · ' + p.name, -(fee + bonus + agent), 'user-plus');
    addNews(state, 'Transfert conclu : ' + p.name,
      D.ROLE_NAMES[p.pos] + ' de ' + p.age + ' ans (' + p.overall + ' OVR) signe ' + years + ' ans pour ' + D.money(fee) +
      (bonus ? ' + ' + D.money(bonus) + ' de prime' : '') + '. Salaire : ' + D.money(wage) + ' / semaine.', 'good');
    socialTransferPost(state, p, fee, 'in');
    logTransfer(state, {
      dir: 'in', kind: 'transfer', fee, pid: p.id, name: p.name, pos: p.pos,
      age: p.age, overall: p.overall, otherId: fromId,
      otherName: fromClub ? fromClub.name : 'Club inconnu'
    });
    state.lineup = autoLineup(state);
    state.updatedAt = Date.now();
    return { status: 'accepted', fee, wage, years, bonus, agent, player: p };
  }

  function makeLoanOffer(state, pid, offer) {
    const entry = marketEntryFor(state, pid);
    const p = playerById(state, pid);
    if (!entry || !p || entry.kind !== 'loan') return { error: 'Joueur indisponible au prêt.' };
    if (!isMercatoOpen(state)) {
      const info = mercatoInfo(state);
      return { error: 'Mercato fermé. Ouverture le ' + fmtDateLong(info.openDate) + '.' };
    }
    if (loanCount(state) >= 3) return { error: 'Trois prêts maximum dans l\'effectif.' };

    const clause = Math.max(0, Math.min(2, Number(offer.clause) || 0));
    const fee = Math.max(0, Math.round(Number(offer.fee) || 0));
    const share = Math.min(100, Math.max(0, Math.round(Number(offer.share) || 100)));
    const wageCost = Math.round(p.wage * share / 100);
    const basics = checkOfferBasics(state, p, wageCost);
    if (basics) return basics;
    if (fee > state.budget) return { error: 'Budget insuffisant pour l\'indemnité de prêt.' };

    if (share < 50) return { status: 'rejected', message: 'Le club exige au moins 50 % du salaire.' };
    if (fee < entry.price * 0.8) {
      return { status: 'counter', counterFee: entry.price, message: 'Indemnité de prêt refusée. Le club demande ' + D.money(entry.price) + '.' };
    }

    const loanListed = !!entry.loanListed;
    const transferListed = !!entry.listed;
    if (clause === 0 && !loanListed) {
      return { status: 'rejected', message: 'Le club refuse un prêt simple : il faut une option ou une obligation d\'achat.' };
    }
    if (clause === 1 && !loanListed && !transferListed) {
      return { status: 'rejected', message: 'Le club refuse l\'option d\'achat : le joueur n\'est pas listé.' };
    }

    const defaultOption = Math.max(10000, Math.round(p.value * 1.1 / 10000) * 10000);
    const optionFee = Math.max(0, Math.round(Number(offer.optionFee) || defaultOption));
    if (clause === 1 && optionFee < p.value * 0.9) {
      return { status: 'rejected', message: 'Option d\'achat trop basse : le club demande au moins ' + D.money(Math.round(p.value * 0.9 / 10000) * 10000) + '.' };
    }
    if (clause === 2 && optionFee < p.value * 0.95) {
      return { status: 'rejected', message: 'Obligation d\'achat trop basse : le club demande au moins ' + D.money(Math.round(p.value * 0.95 / 10000) * 10000) + '.' };
    }

    const upfront = clause === 2 ? Math.round(fee * 1.20) : clause === 1 ? Math.round(fee * 1.10) : fee;
    if (upfront > state.budget) return { error: 'Budget insuffisant pour l\'indemnité de prêt avec clause.' };

    const fromId = p.clubId;
    const fromClub = D.findClub ? D.findClub(fromId) : null;
    state.budget -= upfront;
    p.loanFrom = p.clubId;
    p.loanShare = share;
    p.loanSeason = state.season;
    p.loanClause = clause;
    p.loanOptionFee = clause > 0 ? optionFee : 0;
    p.clubId = state.clubId;
    p.morale = 76;
    p.lastTransferDate = todayISO(state);
    p.transferListed = false;
    p.loanListed = false;
    p.blockOffers = false;
    state.market = state.market.filter(m => m.pid !== pid);
    addTx(state, 'Prêt · ' + p.name, -upfront, 'user-plus');
    addNews(state, 'Prêt conclu : ' + p.name,
      'Le joueur arrive en prêt jusqu\'à la fin de la saison. Indemnité : ' + D.money(upfront) + ', salaire pris en charge à ' + share + ' %' +
      (clause === 1 ? ', option d\'achat à ' + D.money(optionFee) : clause === 2 ? ', obligation d\'achat à ' + D.money(optionFee) : '') + '.', 'good');
    logTransfer(state, {
      dir: 'in', kind: 'loan', fee: upfront, pid: p.id, name: p.name, pos: p.pos,
      age: p.age, overall: p.overall, otherId: fromId,
      otherName: fromClub ? fromClub.name : 'Club inconnu'
    });
    state.lineup = autoLineup(state);
    state.updatedAt = Date.now();
    return { status: 'accepted', fee: upfront, share, clause, optionFee: clause > 0 ? optionFee : 0, player: p };
  }

  function signFreeAgent(state, pid, offer) {
    const entry = marketEntryFor(state, pid);
    const p = playerById(state, pid);
    if (!entry || !p || entry.kind !== 'free') return { error: 'Joueur indisponible.' };

    const wage = Math.max(0, Math.round(Number(offer.wage) || 0));
    const years = Math.min(5, Math.max(1, Math.round(Number(offer.years) || 3)));
    const bonus = Math.max(0, Math.round(Number(offer.bonus) || 0));
    const agent = Math.max(10000, Math.round(wage * 52 * years * 0.05 / 10000) * 10000);

    const basics = checkOfferBasics(state, p, wage);
    if (basics) return basics;
    if (bonus + agent > state.budget) {
      return { error: 'Budget insuffisant : ' + D.money(bonus + agent) + ' de prime et commission.' };
    }

    const playerDecision = playerWageDecision(state, p, wage, bonus, years, offer.role);
    if (playerDecision.status !== 'ok') return playerDecision;

    const fromId = p.clubId;
    const fromClub = fromId && fromId !== '__free__' && D.findClub ? D.findClub(fromId) : null;
    state.budget -= bonus + agent;
    p.clubId = state.clubId;
    p.contract = years;
    p.wage = wage;
    p.morale = 80;
    p.form = 70;
    p.joinedSeason = state.season;
    p.lastTransferDate = todayISO(state);
    p.rolePromise = offer.role || 'first';
    p.transferListed = false;
    p.loanListed = false;
    p.blockOffers = false;
    state.market = state.market.filter(m => m.pid !== pid);
    addTx(state, 'Agent libre · ' + p.name, -(bonus + agent), 'user-plus');
    addNews(state, 'Signature : ' + p.name,
      'Le joueur libre s\'engage ' + years + ' ans. Prime à la signature : ' + D.money(bonus) + ', salaire : ' + D.money(wage) + ' / semaine.', 'good');
    logTransfer(state, {
      dir: 'in', kind: 'free', fee: 0, pid: p.id, name: p.name, pos: p.pos,
      age: p.age, overall: p.overall, otherId: fromId,
      otherName: fromClub ? fromClub.name : 'Agent libre'
    });
    state.lineup = autoLineup(state);
    state.updatedAt = Date.now();
    return { status: 'accepted', wage, years, bonus, agent, player: p };
  }

  function generateSaleOffers(state, pid) {
    const p = playerById(state, pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (p.loanFrom) return { error: 'Un joueur prêté ne peut pas être vendu.' };
    if (!isMercatoOpen(state)) {
      const info = mercatoInfo(state);
      return { error: 'Mercato fermé. Ouverture le ' + fmtDateLong(info.openDate) + '.' };
    }
    const base = transferValueFor(p);
    const buyers = D.CLUBS
      .filter(c => c.id !== state.clubId && c.rating >= 58)
      .sort(() => Math.random() - 0.5)
      .slice(0, 1 + (Math.random() < 0.65 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0));
    const offers = buyers.map(c => ({
      clubId: c.id,
      fee: Math.max(10000, Math.round(base * (0.68 + Math.random() * 0.42) / 10000) * 10000)
    }));
    state.saleOffers = state.saleOffers || {};
    state.saleOffers[pid] = offers;
    state.updatedAt = Date.now();
    return { offers };
  }

  function acceptSaleOffer(state, pid, index) {
    const offers = state.saleOffers && state.saleOffers[pid];
    const offer = offers && offers[index];
    if (!offer) return { error: 'Offre introuvable.' };
    const p = playerById(state, pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (squadOf(state).length <= 17) return { error: 'Effectif trop court : conservez au moins 17 joueurs.' };

    state.budget += offer.fee;
    p.clubId = offer.clubId;
    p.morale = 70;

    const before = state.lineup.slice();
    const filled = autoLineup(state);
    const used = new Set();
    state.lineup = before.map(id => {
      if (id && id !== pid) { used.add(id); return id; }
      const next = filled.find(fid => fid && fid !== pid && !used.has(fid) && !before.includes(fid));
      if (next) { used.add(next); return next; }
      return null;
    });

    delete state.saleOffers[pid];
    addTx(state, 'Vente · ' + p.name, offer.fee, 'user-minus');
    const buyerClub = D.findClub(offer.clubId) || null;
    addNews(state, 'Départ de ' + p.name,
      'Le joueur rejoint ' + ((buyerClub || {}).name || 'un autre club') + ' pour ' + D.money(offer.fee) + '.', 'info');
    logTransfer(state, {
      dir: 'out', kind: 'transfer', fee: offer.fee, pid: p.id, name: p.name, pos: p.pos,
      age: p.age, overall: p.overall, otherId: offer.clubId,
      otherName: buyerClub ? buyerClub.name : 'Club inconnu'
    });
    state.updatedAt = Date.now();
    return { ok: true, player: p, fee: offer.fee, clubId: offer.clubId };
  }

  /* ── Entraînement ───────────────────────────────────────── */
  const TRAINING_FOCUS = {
    attaque: { label: 'Attaque', desc: 'Finition, dribble et mouvements offensifs.', attrs: ['shoot', 'dribble', 'pace'], icon: 'target' },
    defense: { label: 'Défense', desc: 'Placement, duels et relance défensive.', attrs: ['defend', 'physical'], icon: 'shield' },
    physique: { label: 'Physique', desc: 'Endurance, vitesse et puissance.', attrs: ['physical', 'pace'], icon: 'dumbbell' },
    technique: { label: 'Technique', desc: 'Passe, contrôle et conservation du ballon.', attrs: ['pass', 'dribble'], icon: 'sparkles' },
    gardiens: { label: 'Gardiens', desc: 'Réflexes, sorties et jeu au pied.', attrs: ['reflexes', 'handling'], icon: 'hand' }
  };

  function doTraining(state) {
    if (state.training.usedRound === state.round) return { error: 'Une seule séance par journée. Jouez le match pour débloquer la suivante.' };
    const focus = TRAINING_FOCUS[state.training.focus] || TRAINING_FOCUS.attaque;
    const intensity = state.training.intensity || 'normal';
    const trainingBenefits = structureBenefitsForClub(state, state.clubId);
    const trainingBoost = 1 + clamp(Number(trainingBenefits.first_training_general) || 0, 0, 100) / 200;
    const formGain = (intensity === 'intense' ? 5 : intensity === 'leger' ? 2 : 3) * trainingBoost;
    const fatigue = intensity === 'intense' ? 10 : intensity === 'leger' ? 4 : 7;
    const squad = squadOf(state).filter(p => !isInjured(state, p));
    if (!squad.length) return { error: 'Aucun joueur disponible à l\'entraînement.' };

    const source = focus === 'gardiens' ? squad.filter(p => p.pos === 'GK') : squad;
    if (!source.length) return { error: 'Aucun gardien disponible à l\'entraînement.' };
    const pool = source.slice().sort(() => Math.random() - 0.5).slice(0, focus === 'gardiens' ? 3 : 6);
    let improved = 0;
    pool.forEach(p => {
      if (focus === 'gardiens' && p.pos !== 'GK') return;
      p.form = clamp((Number(p.form) || 60) + formGain, 20, 96);
      p.morale = clamp((Number(p.morale) || 65) + 2, 20, 99);
      improved++;
      p.fitness = clamp(p.fitness - fatigue + Math.floor(Math.random() * 3), 30, 100);
    });

    squadOf(state).forEach(p => {
      if (!pool.includes(p)) p.fitness = clamp(p.fitness - Math.max(1, fatigue - 4), 30, 100);
    });

    /* Plans individuels : un peu de travail spécifique en plus. */
    const plans = state.training.plans || {};
    Object.keys(plans).forEach(pid => {
      const p = playerById(state, pid);
      const spec = INDIVIDUAL_FOCUS[plans[pid]];
      if (!p || !spec || isInjured(state, p)) return;
      if (spec === INDIVIDUAL_FOCUS.gardien && p.pos !== 'GK') return;
      p.form = clamp((Number(p.form) || 60) + 2, 20, 96);
      p.morale = clamp((Number(p.morale) || 65) + 1, 20, 99);
      p.fitness = clamp(p.fitness - 2, 30, 100);
    });

    let academyImproved = 0;
    academyPlayers(state).forEach(p => {
      if (isInjured(state, p)) return;
      p.form = clamp((Number(p.form) || 60) + 2, 20, 96);
      p.morale = clamp((Number(p.morale) || 65) + 1, 20, 99);
      academyImproved++;
    });

    state.morale = clamp(state.morale + (intensity === 'intense' ? -1 : 2), 15, 99);
    state.training.usedRound = state.round;
    state.training.sessions++;
    addNews(state, 'Séance d\'entraînement : ' + focus.label,
      'Intensité ' + intensity + '. ' + improved + ' joueur(s) préparés pour le prochain match.' +
      (academyImproved ? ' ' + academyImproved + ' jeune(s) du centre de formation ont aussi travaillé.' : '') +
      ' La progression principale reste mensuelle (staff + installations). Surveillez la fraîcheur physique.', 'info');
    state.updatedAt = Date.now();
    return { ok: true, improved, academyImproved, players: pool };
  }

  /* ── Infrastructures ────────────────────────────────────── */
  const FACILITIES = {
    stade: {
      label: 'Stade', icon: 'landmark', base: 2500000, max: 6,
      desc: 'Agrandit la capacité et augmente la billetterie.'
    },
    entrainement: {
      label: 'Centre d\'entraînement', icon: 'dumbbell', base: 1500000, max: 6,
      desc: 'Accélère la progression à l\'entraînement et en fin de saison.'
    },
    formation: {
      label: 'Centre de formation', icon: 'graduation-cap', base: 1200000, max: 6,
      desc: 'Améliore la qualité des jeunes et leur développement.'
    },
    medical: {
      label: 'Centre médical', icon: 'heart-pulse', base: 1000000, max: 4,
      desc: 'Réduit les blessures et accélère la récupération.'
    },
    boutique: {
      label: 'Boutique du club', icon: 'shopping-bag', base: 900000, max: 6,
      desc: 'Développe les revenus de merchandising chaque mois.'
    },
    media: {
      label: 'Pôle média', icon: 'radio', base: 1200000, max: 6,
      desc: 'Augmente les droits TV et la visibilité du club.'
    }
  };
  function facilityCost(state, key) {
    const f = FACILITIES[key];
    if (!f) return 0;
    const level = Math.max(1, Number(state.facilities[key]) || 1);
    return Math.round(f.base * level * Math.pow(1.15, level - 1) / 10000) * 10000;
  }
  function facilityEffect(state, key) {
    const level = Math.max(1, Number(state.facilities && state.facilities[key]) || 1);
    const steps = level - 1;
    if (steps <= 0) {
      if (key === 'stade') return 'Capacité de base';
      if (key === 'entrainement') return 'Progression standard';
      if (key === 'formation') return 'Qualité standard';
      if (key === 'medical') return 'Risque normal';
    }
    if (key === 'stade') return '+' + (steps * 6) + '% de capacité';
    if (key === 'entrainement') return '+' + (steps * 10) + '% de progression';
    if (key === 'formation') return '+' + (steps * 8) + '% de qualité des jeunes';
    if (key === 'medical') return '-' + (steps * 5) + '% de risque de blessure';
    if (key === 'boutique') return '+' + (steps * 12) + '% de merchandising';
    if (key === 'media') return '+' + (steps * 10) + '% de droits TV';
    return '';
  }
  function upgradeFacility(state, key) {
    const f = FACILITIES[key];
    if (!f) return { error: 'Installation inconnue.' };
    if (!state.facilities[key]) state.facilities[key] = 1;
    const lvl = Math.max(1, Number(state.facilities[key]) || 1);
    if (lvl >= f.max) return { error: 'Niveau maximal atteint.' };
    const cost = facilityCost(state, key);
    if (state.budget < cost) return { error: 'Budget insuffisant (' + D.money(cost) + ' nécessaires).' };
    state.budget -= cost;
    state.facilities[key] = lvl + 1;
    addTx(state, 'Travaux · ' + f.label + ' niv. ' + (lvl + 1), -cost, f.icon);
    addNews(state, f.label + ' amélioré', 'Vos installations passent au niveau ' + (lvl + 1) + '. ' + facilityEffect(state, key) + '.', 'good');
    state.updatedAt = Date.now();
    return { ok: true, cost, level: lvl + 1 };
  }

  /* ── Sauvegarde ─────────────────────────────────────────── */
  /* Écrire 1,5 à 3 Mo à chaque clic bloquait l'interface. On regroupe
     les écritures : l'action est immédiate, la sauvegarde part peu
     après. Un flush est forcé à la fermeture de la page. */
  const SAVE_DEBOUNCE_MS = 700;
  let saveTimer = null;
  let pendingSaveState = null;

  function writeSave(state) {
    try {
      state.updatedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn('Sauvegarde impossible', err);
      return false;
    }
  }

  function save(state) {
    if (!state) return false;
    pendingSaveState = state;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      const target = pendingSaveState;
      pendingSaveState = null;
      if (target) writeSave(target);
    }, SAVE_DEBOUNCE_MS);
    return true;
  }

  function saveNow(state) {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    const target = state || pendingSaveState;
    pendingSaveState = null;
    return target ? writeSave(target) : true;
  }

  function flushSave() {
    return saveNow(pendingSaveState);
  }
  function load() {
    try {
      const parseSave = text => {
        try {
          const value = text ? JSON.parse(text) : null;
          return value && value.version === 1 && value.clubId && Array.isArray(value.players) ? value : null;
        } catch (e) {
          return null;
        }
      };
      let raw = localStorage.getItem(SAVE_KEY);
      let s = parseSave(raw);
      let fromBackup = false;
      if (!s) {
        const backupRaw = localStorage.getItem(SAVE_KEY + '.bak');
        const backup = parseSave(backupRaw);
        if (backup) { raw = backupRaw; s = backup; fromBackup = true; }
      }
      if (!s) return null;
      /* Filet de sécurité : on garde une copie de la sauvegarde chargée.
         Si la sauvegarde principale disparaît ou est corrompue, elle est
         restaurée automatiquement au prochain démarrage. */
      try {
        if (fromBackup) {
          localStorage.setItem(SAVE_KEY, raw);
        } else if (raw.length <= 2000000) {
          localStorage.setItem(SAVE_KEY + '.bak', raw);
        } else {
          localStorage.removeItem(SAVE_KEY + '.bak');
        }
      } catch (e) { /* quota de stockage atteint */ }
      if (!s.leagueId) {
        const found = findClubAnywhere(s.clubId);
        s.leagueId = found ? found.league.id : 'fr';
      }
      D.setActiveLeague(s.leagueId);
      if (!(D.findClub ? D.findClub(s.clubId) : D.CLUB_BY_ID[s.clubId])) return null;
      if (!s.divisions) ensureDivisions(s);
      if (s.divisions && s.divisions[s.leagueId]) {
        const ids = divisionIds(s, s.leagueId);
        if (ids.length) {
          s.rounds = roundsFor(ids.length);
          D.setActiveClubs(s.leagueId, ids);
        }
      }
      if (!s.nextPlayerSerial) s.nextPlayerSerial = 100000;
      if (!s.splitPhase) {
        s.splitPhase = (D.LEAGUE_BY_ID[s.leagueId] || {}).format === 'apertura_clausura'
          ? ((s.round || 0) >= Math.floor(roundsOf(s) / 2) ? 'clausura' : 'apertura')
          : null;
      }
      if (!s.rounds) s.rounds = roundsFor(D.CLUBS.length);
      if (!s.cup) s.cup = createCup(s);
      const hadCups = !!s.cups;
      if (!s.cups) {
        const allCups = createAllCups(s);
        if (s.cup && s.cup.id && allCups[s.cup.id]) allCups[s.cup.id] = s.cup;
        s.cups = allCups;
      } else {
        const allCups = createAllCups(s);
        Object.keys(allCups).forEach(id => { if (!s.cups[id]) s.cups[id] = allCups[id]; });
      }
      Object.values(s.cups).forEach(cup => {
        if (!cup.initialSize) cup.initialSize = cup.kind === 'league' ? cup.pool.length : cupCountryClubs(s, cup.country).length;
        if (cup.manual === undefined) {
          const club = clubOf(s);
          cup.manual = cup.kind === 'league'
            ? !!(club && club.country === cup.country && cup.pool.indexOf(s.clubId) >= 0)
            : cup.id === (s.cup && s.cup.id);
        }
      });
      if (s.cup) {
        if (!s.cup.totalRounds) s.cup.totalRounds = (s.cup.schedule || []).length || 6;
        if (!s.cup.dates) s.cup.dates = cupRoundDates(s.season || 2026, s.cup.totalRounds, s.cup.finalMD);
        s.cups[s.cup.id] = s.cup;
      }
      if (!s.europe) s.europe = createEurope(s);
      if (!s.europa) s.europa = createEuropa(s);
      if (!s.nations) s.nations = createNations(s);
      else ensureNations(s);
      /* Anciennes sauvegardes : les effectifs nationaux générés ne sont
         plus stockés. Les sélections sont reconstruites à la demande. */
      s.players = s.players.filter(p => String(p.clubId).indexOf('nt-') !== 0);
      if (s.nations) {
        Object.keys(s.nations).forEach(code => {
          if (s.nations[code]) s.nations[code].players = [];
        });
      }
      s.nationalSquadVersion = 2;
      if (!s.euro) s.euro = createEuro(s);
      if (!s.worldCup) s.worldCup = createWorldCup(s);
      if (!s.afcon) s.afcon = createContinental(s, 'afcon');
      if (!s.copa) s.copa = createContinental(s, 'copa');
      if (!s.asianCup) s.asianCup = createContinental(s, 'asian');
      ensureNationalFormat(s);
      if (!s.caf) s.caf = createClubContinental(s, 'caf');
      if (!s.libertadores) s.libertadores = createClubContinental(s, 'libertadores');
      if (!s.afc) s.afc = createClubContinental(s, 'afc');
      if (!s.concacaf) s.concacaf = createClubContinental(s, 'concacaf');
      ['caf', 'libertadores', 'afc', 'concacaf'].forEach(kind => {
        if (s[kind] && !s[kind].groups) s[kind] = createClubContinental(s, kind);
      });
      initContinentalState(s);
      repairNationFreeAgents(s);
      repairGenericNationalities(s);
      ensureCalendar(s);
      if (!s.date) {
        s.date = (s.round || 0) >= roundsOf(s) ? s.calendar.end : (s.calendar.league[(s.round || 0) + 1] || s.calendar.start);
      }
      if (!Array.isArray(s.offers)) s.offers = [];
      if (!s.negotiations || typeof s.negotiations !== 'object') s.negotiations = {};
      ensurePlayerMarketFields(s);
      ensureIncomingOffers(s);
      processOffers(s);
      processLoans(s);
      s.market = (s.market || []).map(m => Object.assign({ kind: 'transfer' }, m));
      /* Marché élargi : les sauvegardes existantes sont migrées une seule fois. */
      if ((s.marketVersion || 1) < 5) {
        s.market = generateMarket(s);
        s.marketVersion = 5;
        saveNow(s);
      }
      ensureWageBudget(s);
      ensurePreseasonFriendlies(s);
      ensureManagerCareer(s);
      ensureBankLoan(s);
      ensureInjuryFields(s);
      ensureTactics(s);
      ensureMoraleState(s);
      ensureSquadRoles(s);
      ensureSocial(s);
      if (!s.training) s.training = { focus: 'attaque', intensity: 'normal', usedRound: -1, sessions: 0, plans: {} };
      if (!s.training.plans) s.training.plans = {};
      if (!s.facilities) s.facilities = { stade: 1, entrainement: 1, formation: 1, medical: 1 };
      ['stade', 'entrainement', 'formation', 'medical', 'boutique', 'media'].forEach(key => {
        const max = (FACILITIES[key] && FACILITIES[key].max) || 6;
        s.facilities[key] = clamp(Number(s.facilities[key]) || 1, 1, max);
      });
      ensureStructures(s);
      ensureStaffState(s);
      if (!s.academyInitialized) s.academyInitialized = true;
      if (!Array.isArray(s.academyCandidates)) s.academyCandidates = [];
      if (!s.lastTrainingDate) s.lastTrainingDate = s.date || s.season + '-07-01';
      if (!s.settings) s.settings = { autoSubs: false };
      if (typeof s.settings.autoSubs !== 'boolean') s.settings.autoSubs = false;
      if (!s.managerNat) s.managerNat = 'FR';
      if (!s.managerAge) s.managerAge = 40;
      if (!s.managerStyle) s.managerStyle = s.tactics && s.tactics.mentality || 'equilibre';
      if (!s.ticketPrice) s.ticketPrice = (D.findClub(s.clubId) || {}).ticket || 20;
      if (s.sponsor && !s.sponsor.logo) {
        const brand = sponsorCatalog().find(b => b.name === s.sponsor.name);
        if (brand) s.sponsor = Object.assign({}, s.sponsor, brand);
        else s.sponsor = null;
      }
      if (s.sponsors && typeof s.sponsors === 'object') {
        Object.keys(s.sponsors).forEach(slotId => {
          const sponsor = s.sponsors[slotId];
          if (!sponsor || sponsor.logo) return;
          const brand = sponsorCatalog().find(b => b.name === sponsor.name);
          if (brand) s.sponsors[slotId] = Object.assign({}, sponsor, brand, { slot: slotId });
          else delete s.sponsors[slotId];
        });
      }
      const hadOffers = !!(s.sponsorOffers && s.sponsorOffers.length);
      const hadCycle = s.sponsorCycle != null;
      ensureSponsorState(s);
      if (s.sponsorOfferVersion !== 3) {
        /* Refonte FootLord : les anciennes offres (une par emplacement)
           sont remplacées par 3 propositions pour le premier emplacement
           libre. Une démarche par emplacement se fait depuis Finances. */
        s.sponsorOffers = [];
        s.mail = (s.mail || []).filter(m => m.fromType !== 'sponsor');
        s.sponsorOfferVersion = 3;
        s.sponsorCycle = s.season;
        s.sponsorOffers = generateSponsorOffers(s);
        syncSponsorMail(s);
      } else if (!Array.isArray(s.sponsorOffers)) {
        s.sponsorOffers = [];
      }
      if (!s.clubSponsors) s.clubSponsors = {};
      generateClubSponsors(s);
      if (!Array.isArray(s.mail)) s.mail = [];
      syncSponsorMail(s);
      if (!s.captain || !playerById(s, s.captain) || (s.lineup || []).indexOf(s.captain) < 0) s.captain = pickCaptain(s);
      if (!Array.isArray(s.bench) || !s.bench.length) s.bench = autoBench(s, 7);
      s.bench = s.bench.filter(id => playerById(s, id) && (s.lineup || []).indexOf(id) < 0).slice(0, 7);
      if (s.bench.length < 7) {
        autoBench(s, 7).forEach(id => {
          if (s.bench.length < 7 && s.bench.indexOf(id) < 0 && (s.lineup || []).indexOf(id) < 0) s.bench.push(id);
        });
      }
      if (!s.saleOffers) s.saleOffers = {};
      if (!hadCups && (s.round || 0) >= roundsOf(s)) {
        const lastCupDate = Object.values(s.cups).reduce((max, cup) => maxISO(max, cup.finalDate || ''), null);
        if (lastCupDate) s.date = maxISO(s.date, lastCupDate);
        simulateCups(s);
        Object.values(s.cups).filter(cup => cup.manual && !cup.winner).forEach(cup => {
          let guard = 0;
          while (!cup.winner && guard++ < 12) {
            const meta = cupMetaFor(s, cup);
            if (!meta || !meta.due) break;
            playCupRoundFor(s, cup, true);
          }
        });
      }
      return s;
    } catch (err) {
      console.warn('Chargement impossible', err);
      return null;
    }
  }
  function clearSave() {
    try {
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
      pendingSaveState = null;
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(SAVE_KEY + '.bak');
    } catch (e) { /* stockage indisponible */ }
  }

  /* ── Coupe nationale ────────────────────────────────────── */
  function cupCountryClubs(state, country) {
    const list = [];
    D.LEAGUES.forEach(league => {
      if (league.country !== country) return;
      const ids = state && state.divisionsCountry === country && state.divisions && state.divisions[league.id];
      if (Array.isArray(ids) && ids.length) {
        ids.forEach(id => {
          const club = D.findClub(id);
          if (club) list.push(club);
        });
      } else {
        list.push(...league.clubs);
      }
    });
    return list;
  }

  function createCupFor(state, country) {
    const cupDef = window.EFM.cups ? window.EFM.cups.forCountry(country) : null;
    if (!cupDef) return null;

    const ids = cupCountryClubs(state, country).map(c => c.id);
    const rng = D.makeRng(((state.season || 2026) * 7919 + ids.length + country.charCodeAt(0) * 131) >>> 0);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
    }

    const totalRounds = Math.ceil(Math.log2(Math.max(2, ids.length)));
    const leagueRounds = roundsOf(state) || 34;
    const start = 3;
    const step = Math.max(2, Math.floor((leagueRounds - start - 2) / Math.max(1, totalRounds)));
    const schedule = [];
    for (let i = 0; i < totalRounds; i += 1) schedule.push(start + i * step);

    return {
      id: cupDef.id,
      kind: 'national',
      name: cupDef.name,
      country: cupDef.country || country,
      initialSize: ids.length,
      manual: cupDef.id === userCupId(state),
      finalMD: cupDef.finalMD || null,
      finalVenue: cupDef.finalVenue || '',
      finalDate: cupDef.finalMD ? seasonMD(state.season || 2026, cupDef.finalMD) : null,
      twoLegged: cupDef.twoLegged || [],
      pool: ids,
      totalRounds,
      roundIndex: 0,
      schedule,
      dates: cupRoundDates(state.season || 2026, totalRounds, cupDef.finalMD),
      history: [],
      winner: null,
      userOut: false
    };
  }

  function createCup(state) {
    const club = clubOf(state);
    return club ? createCupFor(state, club.country) : null;
  }

  function userCupId(state) {
    const club = clubOf(state);
    const def = club && window.EFM.cups ? window.EFM.cups.forCountry(club.country) : null;
    return def ? def.id : null;
  }

  function createLeagueCup(state, def) {
    const season = state.season || 2026;
    const ids = [];
    if (def.pool === 'all') {
      cupCountryClubs(state, def.country).forEach(c => ids.push(c.id));
    } else {
      const first = D.LEAGUES.find(l => l.country === def.country && l.division === 1);
      const second = D.LEAGUES.find(l => l.country === def.country && l.division === 2);
      if (first) ids.push(...divisionClubs(state, first.id).sort((a, b) => b.rating - a.rating).slice(0, 6).map(c => c.id));
      if (second) ids.push(...divisionClubs(state, second.id).sort((a, b) => b.rating - a.rating).slice(0, 2).map(c => c.id));
    }
    if (ids.length < 2) return null;

    const rng = D.makeRng((season * 4211 + def.id.charCodeAt(0) * 89) >>> 0);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
    }

    const totalRounds = Math.ceil(Math.log2(ids.length));
    const slots = (def.slots || []).slice(0, totalRounds);
    while (slots.length < totalRounds) slots.push(def.finalMD);
    const dates = slots.map(md => seasonMD(season, md));
    const leagueRounds = roundsOf(state) || 34;
    const schedule = [];
    for (let i = 0; i < totalRounds; i += 1) {
      schedule.push(Math.max(1, Math.round((i + 1) * leagueRounds / (totalRounds + 1))));
    }
    const club = clubOf(state);

    return {
      id: def.id,
      kind: 'league',
      name: def.name,
      country: def.country,
      finalMD: def.finalMD || null,
      finalVenue: def.finalVenue || '',
      finalDate: def.finalMD ? seasonMD(season, def.finalMD) : null,
      twoLegged: def.twoLegged || [],
      pool: ids,
      initialSize: ids.length,
      totalRounds,
      roundIndex: 0,
      schedule,
      dates,
      history: [],
      winner: null,
      userOut: false,
      manual: !!(club && club.country === def.country && ids.indexOf(state.clubId) >= 0)
    };
  }

  function createAllCups(state) {
    const cups = {};
    const seen = {};
    D.LEAGUES.forEach(league => {
      if (seen[league.country]) return;
      seen[league.country] = true;
      const cup = createCupFor(state, league.country);
      if (cup) cups[cup.id] = cup;
    });
    if (window.EFM.cups && window.EFM.cups.LEAGUE_CUPS) {
      Object.values(window.EFM.cups.LEAGUE_CUPS).forEach(def => {
        const cup = createLeagueCup(state, def);
        if (cup) cups[cup.id] = cup;
      });
    }
    return cups;
  }

  function pow2floor(n) {
    let p = 1;
    while (p * 2 <= n) p *= 2;
    return p;
  }

  function cupMetaFor(state, cup) {
    if (!cup || cup.winner) return null;
    const n = cup.pool.length;
    if (n < 2) return null;
    const next = pow2floor(n - 1);
    const matchCount = n - next;
    const fixtures = [];
    for (let i = 0; i < matchCount; i += 1) {
      fixtures.push({ home: cup.pool[i * 2], away: cup.pool[i * 2 + 1] });
    }
    const byes = cup.pool.slice(matchCount * 2);
    const isPowerOfTwo = (n & (n - 1)) === 0;
    const label = isPowerOfTwo
      ? (window.EFM.cups ? window.EFM.cups.labelFor(n) : ('Tour à ' + n))
      : 'Tour préliminaire';
    const twoLegged = n === 4 && cup.twoLegged.indexOf('sf') >= 0;
    const dates = cup.dates || ensureCalendar(state).cup;
    const cupDate = dates[cup.roundIndex] || null;
    const due = cupDate ? todayISO(state) >= cupDate : (state.round || 0) >= (cup.schedule[cup.roundIndex] || 0);
    return {
      label, next, fixtures, byes, twoLegged, due,
      roundNo: cup.roundIndex,
      scheduled: cup.schedule[cup.roundIndex] || 0,
      date: cupDate,
      totalRounds: cup.totalRounds || cup.schedule.length
    };
  }

  function cupCurrentMeta(state) {
    return cupMetaFor(state, state.cup);
  }

  function cupUserTieFor(state, cup) {
    const meta = cupMetaFor(state, cup);
    if (!meta) return null;
    const tie = meta.fixtures.find(f => f.home === state.clubId || f.away === state.clubId);
    if (tie) return { type: 'match', home: tie.home, away: tie.away };
    if (meta.byes.indexOf(state.clubId) >= 0) return { type: 'bye' };
    return null;
  }

  function cupUserTie(state) {
    return cupUserTieFor(state, state.cup);
  }

  function penaltyWinner(homeId, awayId) {
    const a = D.findClub ? D.findClub(homeId) : null;
    const b = D.findClub ? D.findClub(awayId) : null;
    const diff = ((a ? a.rating : 70) - (b ? b.rating : 70)) * 0.012;
    return Math.random() < 0.5 + diff ? homeId : awayId;
  }

  function simulateCupTie(state, homeId, awayId, twoLegged, compKey) {
    const first = simulateMatch(state, homeId, awayId, compKey);
    let hg = first.hg;
    let ag = first.ag;
    let legs = null;
    let result = first;

    if (twoLegged) {
      const second = simulateMatch(state, awayId, homeId, compKey);
      legs = [
        { home: homeId, away: awayId, hg: first.hg, ag: first.ag },
        { home: awayId, away: homeId, hg: second.hg, ag: second.ag }
      ];
      hg = first.hg + second.ag;
      ag = first.ag + second.hg;
      result = second;
    }

    let winner = null;
    let pens = false;
    if (hg > ag) winner = homeId;
    else if (ag > hg) winner = awayId;
    else { winner = penaltyWinner(homeId, awayId); pens = true; }

    return { homeId, awayId, hg, ag, winner, pens, legs, result };
  }

  function playCupRoundFor(state, cup, auto) {
    if (!cup) return { error: 'Aucune coupe cette saison.' };
    if (cup.winner) return { error: 'La coupe est déjà terminée.' };
    const meta = cupMetaFor(state, cup);
    if (!meta) return { error: 'Aucun tour disponible.' };
    if (!meta.due) return { error: 'Ce tour est prévu le ' + fmtDateLong(meta.date || todayISO(state)) + '.' };

    const results = [];
    const winners = [];
    meta.fixtures.forEach(tie => {
      const sim = simulateCupTie(state, tie.home, tie.away, meta.twoLegged, 'cup:' + cup.id);
      results.push(sim);
      winners.push(sim.winner);
    });

    const userResult = !auto && cup.manual
      ? (results.find(r => r.homeId === state.clubId || r.awayId === state.clubId) || null)
      : null;
    if (userResult && userResult.result) processInjuriesForResult(state, userResult.result);
    if (userResult && userResult.winner !== state.clubId) cup.userOut = true;

    cup.history.push({
      label: meta.label,
      results: results.map(r => ({
        home: r.homeId, away: r.awayId, hg: r.hg, ag: r.ag,
        winner: r.winner, pens: r.pens, legs: r.legs,
        events: (r.result && r.result.events) || []
      }))
    });

    cup.pool = winners.concat(meta.byes);
    cup.roundIndex += 1;
    const cupDates = cup.dates || ensureCalendar(state).cup;
    touchDate(state, cupDates[meta.roundNo]);

    if (cup.pool.length === 1) {
      cup.winner = cup.pool[0];
      if (!auto || cup.manual) {
        const winnerClub = D.findClub ? D.findClub(cup.winner) : null;
        addNews(state, cup.name + ' : vainqueur', (winnerClub ? winnerClub.name : 'Le vainqueur') + ' remporte la ' + cup.name + '.', cup.winner === state.clubId ? 'good' : 'info');
        if (cup.winner === state.clubId) {
          state.budget += 3000000;
          addTx(state, 'Prime de vainqueur · ' + cup.name, 3000000, 'trophy');
          state.history.push({ season: state.season, cup: cup.name, pos: 1, prize: 3000000 });
          addNews(state, 'Coupe remportée !', 'Votre club soulève la ' + cup.name + '. Le président est ravi.', 'good');
          socialTrophyPost(state, cup.name);
        }
      }
    } else if (userResult && userResult.winner === state.clubId) {
      addNews(state, meta.label + ' de ' + cup.name, 'Votre équipe se qualifie pour le tour suivant.', 'good');
    }

    state.updatedAt = Date.now();
    return { meta, results, userResult, cup };
  }

  function playCupRound(state, cupId) {
    const cup = cupId && state.cups ? state.cups[cupId] : state.cup;
    if (!cup) return { error: 'Aucune coupe cette saison.' };
    if (!cup.manual && cup !== state.cup) return { error: 'Cette coupe n\'est pas jouable.' };
    return playCupRoundFor(state, cup, false);
  }

  function quickTieResult(homeId, awayId) {
    const rH = clubRating(homeId);
    const rA = clubRating(awayId);
    const xgH = clamp(1.25 * Math.pow(rH / Math.max(30, rA), 3.1) * 1.10, 0.16, 4.4);
    const xgA = clamp(1.25 * Math.pow(rA / Math.max(30, rH), 3.1) * 0.95, 0.16, 4.4);
    const hg = Math.min(7, poisson(xgH));
    const ag = Math.min(7, poisson(xgA));
    if (hg > ag) return { hg, ag, winner: homeId, pens: false };
    if (ag > hg) return { hg, ag, winner: awayId, pens: false };
    const pHome = 1 / (1 + Math.pow(10, (rA - rH) / 30));
    return { hg, ag, winner: Math.random() < pHome ? homeId : awayId, pens: true };
  }

  function quickClubScorerName(clubId) {
    const club = D.findClub(clubId);
    if (!club) return 'Joueur';
    try {
      const squad = D.footlordSquadFor ? D.footlordSquadFor(clubId) : null;
      if (squad && squad.length) {
        const player = squad[Math.floor(Math.random() * squad.length)];
        const parts = String(player.n || '').trim().split(' ');
        return parts.length > 1 ? parts.slice(1).join(' ') : (parts[0] || 'Joueur');
      }
    } catch (e) { /* base mondiale non chargée */ }
    const pool = D.NAMES[club.nat] || D.NAMES.AF || D.NAMES.FR;
    return (pool && pool.last && pool.last[Math.floor(Math.random() * pool.last.length)]) || 'Joueur';
  }

  function quickCupEvents(homeId, awayId, hg, ag) {
    const events = [];
    const minutes = new Set();
    const nextMinute = () => {
      let minute = 1 + Math.floor(Math.random() * 90);
      let guard = 0;
      while (minutes.has(minute) && guard++ < 120) minute = 1 + Math.floor(Math.random() * 90);
      minutes.add(minute);
      return minute;
    };
    for (let i = 0; i < hg; i += 1) {
      events.push([1, 'goal', quickClubScorerName(homeId), nextMinute()]);
    }
    for (let i = 0; i < ag; i += 1) {
      events.push([2, 'goal', quickClubScorerName(awayId), nextMinute()]);
    }
    const cardCount = Math.random() < 0.55 ? Math.floor(Math.random() * 3) : 0;
    for (let i = 0; i < cardCount; i += 1) {
      const side = Math.random() < 0.5 ? 1 : 2;
      const clubId = side === 1 ? homeId : awayId;
      events.push([side, Math.random() < 0.1 ? 'red' : 'yellow', quickClubScorerName(clubId), nextMinute()]);
    }
    events.sort((a, b) => a[3] - b[3]);
    return events;
  }

  /* Coupe de fond : chaque tour est réellement joué (préliminaires, byes,
     quarts, finale) et l'historique compact (score, buteurs, cartons) est
     conservé pour l'écran Coupes. */
  function quickCupRound(state, cup) {
    const meta = cupMetaFor(state, cup);
    if (!meta || !meta.due) return false;
    const results = meta.fixtures.map(t => {
      const res = quickTieResult(t.home, t.away);
      const events = quickCupEvents(t.home, t.away, res.hg, res.ag);
      return [t.home, t.away, res.hg, res.ag, res.winner, res.pens ? 1 : 0, events];
    });
    cup.history.push({ label: meta.label, results });
    const winners = results.map(r => r[4]);
    cup.pool = winners.concat(meta.byes);
    cup.roundIndex += 1;
    if (cup.pool.length === 1) cup.winner = cup.pool[0];
    return true;
  }

  function finishBackgroundCups(state) {
    if (!state.cups) return;
    Object.keys(state.cups).forEach(id => {
      const cup = state.cups[id];
      if (!cup || cup.manual || cup.winner) return;
      let guard = 0;
      while (!cup.winner && guard++ < 14) {
        if (!quickCupRound(state, cup)) break;
      }
    });
  }

  function simulateCups(state) {
    if (!state.cups || state.__simulatingCups) return;
    state.__simulatingCups = true;
    try {
      Object.keys(state.cups).forEach(id => {
        const cup = state.cups[id];
        if (!cup || cup.winner) return;
        if (!cup.manual) {
          let guard = 0;
          while (!cup.winner && guard++ < 14) {
            if (!quickCupRound(state, cup)) break;
          }
          return;
        }
        if (!cup.userOut) return;
        let guard = 0;
        while (guard++ < 12) {
          const meta = cupMetaFor(state, cup);
          if (!meta || !meta.due) break;
          playCupRoundFor(state, cup, true);
        }
      });
    } finally {
      state.__simulatingCups = false;
    }
  }

  /* ── Sélections nationales ──────────────────────────────── */
  const EXTRA_NATIONS = {
    CI: { name: "Côte d'Ivoire", strength: 83, conf: 'CAF' },
    GH: { name: 'Ghana', strength: 81, conf: 'CAF' },
    CM: { name: 'Cameroun', strength: 82, conf: 'CAF' },
    ZA: { name: 'Afrique du Sud', strength: 78, conf: 'CAF' },
    ML: { name: 'Mali', strength: 80, conf: 'CAF' },
    BF: { name: 'Burkina Faso', strength: 78, conf: 'CAF' },
    JM: { name: 'Jamaïque', strength: 75, conf: 'CONCACAF' },
    CN: { name: 'Chine', strength: 76, conf: 'AFC' },
    IQ: { name: 'Irak', strength: 75, conf: 'AFC' },
    AE: { name: 'Émirats arabes unis', strength: 76, conf: 'AFC' },
    UZ: { name: 'Ouzbékistan', strength: 74, conf: 'AFC' },
    JO: { name: 'Jordanie', strength: 74, conf: 'AFC' },
    TH: { name: 'Thaïlande', strength: 73, conf: 'AFC' },
    CD: { name: 'RD Congo', strength: 77, conf: 'CAF' },
    GN: { name: 'Guinée', strength: 76, conf: 'CAF' },
    CV: { name: 'Cap-Vert', strength: 74, conf: 'CAF' },
    AO: { name: 'Angola', strength: 74, conf: 'CAF' },
    ZM: { name: 'Zambie', strength: 73, conf: 'CAF' },
    KE: { name: 'Kenya', strength: 72, conf: 'CAF' },
    UG: { name: 'Ouganda', strength: 72, conf: 'CAF' },
    TZ: { name: 'Tanzanie', strength: 71, conf: 'CAF' },
    SD: { name: 'Soudan', strength: 70, conf: 'CAF' },
    MZ: { name: 'Mozambique', strength: 70, conf: 'CAF' },
    GQ: { name: 'Guinée équatoriale', strength: 71, conf: 'CAF' },
    GA: { name: 'Gabon', strength: 72, conf: 'CAF' },
    VN: { name: 'Vietnam', strength: 73, conf: 'AFC' },
    OM: { name: 'Oman', strength: 72, conf: 'AFC' },
    BH: { name: 'Bahreïn', strength: 71, conf: 'AFC' },
    SY: { name: 'Syrie', strength: 70, conf: 'AFC' },
    PS: { name: 'Palestine', strength: 70, conf: 'AFC' },
    IN: { name: 'Inde', strength: 69, conf: 'AFC' },
    ID: { name: 'Indonésie', strength: 70, conf: 'AFC' },
    MY: { name: 'Malaisie', strength: 71, conf: 'AFC' },
    KG: { name: 'Kirghizistan', strength: 69, conf: 'AFC' },
    LB: { name: 'Liban', strength: 69, conf: 'AFC' },
    KW: { name: 'Koweït', strength: 68, conf: 'AFC' },
    TJ: { name: 'Tadjikistan', strength: 70, conf: 'AFC' },
    PE: { name: 'Pérou', strength: 77, conf: 'CONMEBOL' },
    CL: { name: 'Chili', strength: 76, conf: 'CONMEBOL' },
    BO: { name: 'Bolivie', strength: 72, conf: 'CONMEBOL' },
    VE: { name: 'Venezuela', strength: 73, conf: 'CONMEBOL' }
  };

  function ensureNationTeam(state, code, name, strength, conf) {
    if (state.nations && state.nations[code]) return state.nations[code];
    state.nations = state.nations || {};
    /* Les sélections ajoutées pour élargir un tournoi n'ont pas besoin
       d'un effectif complet : leur force nationale est utilisée pour la
       simulation. Cela évite d'ajouter des centaines de joueurs. */
    state.nations[code] = {
      code,
      name,
      conf: conf || 'International',
      strength,
      clubId: 'nt-' + code,
      players: []
    };
    return state.nations[code];
  }

  function nationInfo(code) {
    const base = window.EFM.nations ? window.EFM.nations.LIST.find(n => n.code === code) : null;
    const extra = EXTRA_NATIONS[code];
    return {
      code,
      name: base ? base.name : (extra ? extra.name : (D.NAT_NAMES[code] || code)),
      strength: base ? base.strength : (extra ? extra.strength : 75),
      conf: base ? base.conf : (extra ? extra.conf : 'International')
    };
  }

  /* ── Sélections : effectifs à la demande depuis les 45 622 ── */
  const NATIONAL_SQUAD_SIZE = 23;
  let nationalSquadCache = new Map();
  let nationalSquadSeason = null;

  function nationalSeed(code, season, index) {
    let h = 2166136261;
    const s = String(code) + ':' + season + ':' + index;
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function nationalScore(p) {
    const age = p.age || 24;
    const youthBonus = age <= 23 ? Math.min(3, Math.max(0, (p.potential || p.overall) - p.overall)) * 0.18 : 0;
    const agePenalty = Math.max(0, age - 31) * 1.2;
    return p.overall + youthBonus - agePenalty;
  }

  function nationalCohortPlayer(code, cohortSeason, index, strength, season, usedNames) {
    const age = 18 + Math.max(0, season - cohortSeason);
    if (age > 39) return null;
    const rng = D.makeRng(nationalSeed(code, cohortSeason, index));
    const roll = rng();
    const pos = roll < 0.09 ? 'GK'
      : roll < 0.45 ? D.pick(rng, ['DC', 'DD', 'DG'])
      : roll < 0.78 ? D.pick(rng, ['MDF', 'MC', 'MOC'])
      : D.pick(rng, ['AD', 'AG', 'BU']);
    const base18 = clamp(strength - D.rnd(rng, 8, 18) - 3, 40, 70);
    const potential = clamp(base18 + D.rnd(rng, 8, 22), base18, 93);
    let overall;
    if (age <= 27) overall = base18 + (potential - base18) * ((age - 18) / 9);
    else if (age <= 30) overall = potential - (age - 27) * 2;
    else overall = potential - 6 - (age - 30) * 2.5;
    overall = clamp(Math.round(overall), 40, 94);

    const pools = D.footlordNamePools ? D.footlordNamePools(code) : { first: [], last: [] };
    const fallback = D.NAMES[code] || D.NAMES.AF || D.NAMES.FR || { first: ['Alex'], last: ['Martin'] };
    const firstPool = (pools.first && pools.first.length) ? pools.first : fallback.first;
    const lastPool = (pools.last && pools.last.length) ? pools.last : fallback.last;
    let first = D.pick(rng, firstPool);
    let last = D.pick(rng, lastPool);
    let name = first + ' ' + last;
    let guard = 0;
    while ((usedNames.has(name) || usedNames.has('#' + last)) && guard++ < 80) {
      first = D.pick(rng, firstPool);
      last = D.pick(rng, lastPool);
      name = first + ' ' + last;
    }
    usedNames.add(name);
    usedNames.add('#' + last);

    const gk = pos === 'GK';
    const attrs = {
      pace: gk ? 30 : clamp(overall + D.rnd(rng, -5, 5), 20, 95),
      shoot: gk ? 25 : clamp(overall + D.rnd(rng, -5, 5), 20, 95),
      pass: clamp(overall + D.rnd(rng, -5, 5), 20, 95),
      dribble: gk ? 30 : clamp(overall + D.rnd(rng, -5, 5), 20, 95),
      defend: gk ? 30 : clamp(overall + D.rnd(rng, -5, 5), 20, 95),
      physical: clamp(overall + D.rnd(rng, -5, 5), 20, 95),
      reflexes: gk ? clamp(overall + D.rnd(rng, -4, 4), 40, 95) : 20,
      handling: gk ? clamp(overall + D.rnd(rng, -4, 4), 40, 95) : 20
    };
    const player = {
      id: 'nt-' + code + '-gen-' + cohortSeason + '-' + index,
      clubId: 'nt-' + code,
      first,
      last,
      name,
      nat: code,
      nationality: D.NAT_NAMES[code] || code,
      pos,
      posCat: D.POS_CAT[pos] || 'MIL',
      detail: pos,
      altPos: [],
      age,
      overall,
      potential,
      attrs,
      attributes: {},
      height: gk ? D.rnd(rng, 185, 198) : D.rnd(rng, 168, 190),
      weight: 75,
      foot: rng() < 0.2 ? 'Gauche' : 'Droit',
      value: 0,
      wage: 0,
      contract: 2,
      personality: {
        professionalism: D.rnd(rng, 6, 18),
        ambition: D.rnd(rng, 6, 18),
        consistency: D.rnd(rng, 6, 18),
        injuryProne: D.rnd(rng, 2, 12),
        leadership: D.rnd(rng, 4, 16)
      },
      growth: { peak: 27, rate: 1 },
      traits: [],
      youth: age <= 19,
      form: 70,
      morale: 75,
      fitness: 95,
      shirt: 0,
      goals: 0, assists: 0, apps: 0, ratingSum: 0, injury: 0
    };
    player.value = D.playerValue(player);
    player.wage = D.playerWage(player);
    return player;
  }

  function buildNationalSquad(state, code) {
    const season = state.season || 2026;
    const nation = (state.nations && state.nations[code]) || nationInfo(code);
    const strength = nation.strength || 70;
    const used = new Set();
    const candidates = [];

    /* Joueurs réels de la base FootLord, vieillis selon la saison. On ne
       construit que les meilleurs par poste pour rester rapide. */
    const rows = D.footlordRowsByNation ? (D.footlordRowsByNation().get(code) || []) : [];
    const byCat = { GK: [], DEF: [], MIL: [], ATT: [] };
    rows.forEach(row => {
      const age = (Number(row.a) || 24) + Math.max(0, season - 2026);
      if (age > 39) return;
      const decline = age <= 26 ? 0 : age <= 30 ? (age - 26) * 0.8 : 3.2 + (age - 30) * 1.8;
      const overall = clamp(Math.round((Number(row.o) || 55) - decline), 40, 94);
      const cat = D.POS_CAT[row.p] || 'MIL';
      (byCat[cat] || byCat.MIL).push({ row, age, overall });
    });
    const limits = { GK: 3, DEF: 12, MIL: 12, ATT: 10 };
    Object.keys(byCat).forEach(cat => {
      byCat[cat].sort((a, b) => b.overall - a.overall || a.age - b.age);
      byCat[cat].slice(0, limits[cat]).forEach(item => {
        const p = D.buildExternalPlayer(item.row);
        p.id = 'nt-' + code + '-fl-' + item.row.id;
        p.clubId = 'nt-' + code;
        p.age = item.age;
        p.overall = item.overall;
        p.potential = Math.max(item.overall, Math.min(95, (Number(item.row.o) || item.overall) + (item.row.a <= 18 ? 12 : item.row.a <= 21 ? 8 : 4)));
        p.foreignClub = '';
        p.foreignLeague = '';
        p.youth = item.age <= 19;
        p.value = D.playerValue(p);
        p.wage = D.playerWage(p);
        if (!used.has(p.name)) {
          used.add(p.name);
          p._natReal = true;
          candidates.push(p);
        }
      });
    });

    /* Joueurs actuels des clubs (y compris les jeunes générés par EFM). */
    state.players.forEach(p => {
      if (p.nat !== code || p.academy || (p.age || 0) > 39) return;
      if (String(p.clubId).indexOf('nt-') === 0) return;
      const clone = Object.assign({}, p, {
        id: 'nt-' + code + '-club-' + p.id,
        clubId: 'nt-' + code,
        foreignClub: '',
        foreignLeague: ''
      });
      if (!used.has(clone.name)) {
        used.add(clone.name);
        clone._natReal = true;
        candidates.push(clone);
      }
    });

    /* Nouvelles générations : cohortes déterministes, sans stockage. */
    const from = Math.max(2026, season - 20);
    for (let cohort = from; cohort <= season; cohort += 1) {
      const count = 2 + (Math.abs(nationalSeed(code, cohort, 99)) % 2);
      for (let i = 0; i < count; i += 1) {
        const p = nationalCohortPlayer(code, cohort, i, strength, season, used);
        if (p) candidates.push(p);
      }
    }

    const pool = candidates.slice().sort((a, b) => {
      const ra = a._natReal ? 1 : 0;
      const rb = b._natReal ? 1 : 0;
      return rb - ra || nationalScore(b) - nationalScore(a);
    });
    const picked = [];
    const take = (cat, count) => {
      let n = 0;
      for (const p of pool) {
        if (n >= count || picked.length >= NATIONAL_SQUAD_SIZE) break;
        if (picked.indexOf(p) >= 0 || p.posCat !== cat) continue;
        picked.push(p);
        n += 1;
      }
    };
    take('GK', 2);
    take('DEF', 5);
    take('MIL', 5);
    take('ATT', 3);
    for (const p of pool) {
      if (picked.length >= NATIONAL_SQUAD_SIZE) break;
      if (picked.indexOf(p) < 0) picked.push(p);
    }
    let serial = 0;
    while (picked.length < NATIONAL_SQUAD_SIZE) {
      const p = nationalCohortPlayer(code, season, 100 + serial, strength, season, used);
      serial += 1;
      if (!p) break;
      picked.push(p);
    }
    const order = { GK: 0, DEF: 1, MIL: 2, ATT: 3 };
    picked.sort((a, b) => (order[a.posCat] || 2) - (order[b.posCat] || 2) || b.overall - a.overall);
    let gkShirt = 0;
    picked.forEach(p => {
      if (p.posCat === 'GK') { p.shirt = [1, 12, 23][gkShirt++] || 1; }
    });
    return picked;
  }

  function resetNationalSquads() {
    nationalSquadCache = new Map();
    nationalSquadSeason = null;
  }

  function nationalSquadFor(state, code) {
    if (nationalSquadSeason !== state.season) {
      nationalSquadCache = new Map();
      nationalSquadSeason = state.season;
    }
    if (nationalSquadCache.has(code)) return nationalSquadCache.get(code);
    const squad = buildNationalSquad(state, code);
    nationalSquadCache.set(code, squad);
    return squad;
  }

  function withNationalSquads(state, codes, fn) {
    const unique = Array.from(new Set((codes || []).filter(Boolean)));
    const existing = new Set(state.players.map(p => p.id));
    const added = [];
    unique.forEach(code => {
      nationalSquadFor(state, code).forEach(p => {
        if (existing.has(p.id)) return;
        existing.add(p.id);
        added.push(p);
        state.players.push(p);
      });
    });
    try {
      return fn();
    } finally {
      if (added.length) {
        const remove = new Set(added);
        state.players = state.players.filter(p => !remove.has(p));
      }
    }
  }

  function ensureNations(state) {
    if (!window.EFM.nations) return state.nations || {};
    state.nations = state.nations || {};
    window.EFM.nations.LIST.forEach(nation => {
      const existing = state.nations[nation.code];
      if (existing) {
        existing.players = [];
        return;
      }
      state.nations[nation.code] = {
        code: nation.code,
        name: nation.name,
        conf: nation.conf,
        strength: nation.strength,
        clubId: 'nt-' + nation.code,
        players: []
      };
    });
    state.nationalSquadVersion = 2;
    return state.nations;
  }

  function createNations(state) {
    return ensureNations(state);
  }

  function shuffleCodes(codes, seed) {
    const rng = D.makeRng(seed >>> 0);
    for (let i = codes.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const t = codes[i]; codes[i] = codes[j]; codes[j] = t;
    }
    return codes;
  }

  function groupFixtures(groups) {
    return groups.map(g => ([
      [{ home: g[0], away: g[1] }, { home: g[2], away: g[3] }],
      [{ home: g[0], away: g[2] }, { home: g[1], away: g[3] }],
      [{ home: g[0], away: g[3] }, { home: g[1], away: g[2] }]
    ]));
  }

  const NATIONAL_COMPS = {
    afcon: { cycle: 2, phase: 2026 },
    asian: { cycle: 4, phase: 2026 },
    copa: { cycle: 4, phase: 2027 },
    euro: { cycle: 4, phase: 2027 },
    wc: { cycle: 4, phase: 2029 }
  };

  function positiveMod(n, m) {
    return ((n % m) + m) % m;
  }

  function nationalEditionInfo(kind, season) {
    const cfg = NATIONAL_COMPS[kind];
    if (!cfg) return { active: true, edition: season + 1, nextEdition: season + 1, editionSeason: season };
    const diff = positiveMod(season - cfg.phase, cfg.cycle);
    const active = diff === 0;
    const nextSeason = active ? season + cfg.cycle : season + (cfg.cycle - diff);
    return {
      active,
      edition: active ? season + 1 : nextSeason + 1,
      nextEdition: nextSeason + 1,
      editionSeason: active ? season : nextSeason
    };
  }

  function nationalDates(kind, edition) {
    const source = {
      afcon: { groups: ['01-10', '01-14', '01-18'], r16: '01-22', qf: '01-26', sf: '01-30', final: '02-03' },
      asian: { groups: ['01-10', '01-14', '01-18'], r16: '01-22', qf: '01-26', sf: '01-30', final: '02-03' },
      copa: { groups: ['05-02', '05-06', '05-10'], qf: '05-18', sf: '05-22', final: '05-26' },
      euro: { groups: ['05-02', '05-06', '05-10'], r16: '05-14', qf: '05-18', sf: '05-22', final: '05-26' },
      wc: { groups: ['05-01', '05-05', '05-09'], r32: '05-13', r16: '05-16', qf: '05-19', sf: '05-22', final: '05-26' }
    }[kind] || {};
    const out = { groups: (source.groups || []).map(md => edition + '-' + md) };
    Object.keys(source).forEach(key => {
      if (key !== 'groups') out[key] = edition + '-' + source[key];
    });
    return out;
  }

  function nationalNextDate(comp) {
    if (!comp || !comp.dates || !comp.active) return null;
    if (comp.stage === 'groups') return (comp.dates.groups || [])[comp.matchday] || null;
    if (comp.knockout) return comp.dates[comp.knockout.stage] || null;
    return null;
  }

  function ensureNationalFormat(state) {
    const season = state.season || 2026;
    const entries = [
      ['afcon', 'afcon'],
      ['copa', 'copa'],
      ['asian', 'asianCup'],
      ['euro', 'euro'],
      ['wc', 'worldCup']
    ];
    entries.forEach(([kind, key]) => {
      const comp = state[key];
      if (!comp) return;
      const info = nationalEditionInfo(kind, season);
      const progress = (comp.matchday || 0) > 0 || (comp.stage && comp.stage !== 'groups' && comp.stage !== 'waiting') || !!comp.winner;
      const makeFresh = () => {
        if (key === 'euro') state[key] = createEuro(state);
        else if (key === 'worldCup') state[key] = createWorldCup(state);
        else state[key] = createContinental(state, kind);
      };

      if (comp.active === undefined) {
        if (progress) {
          comp.active = true;
          comp.edition = comp.edition || season + 1;
          comp.nextEdition = comp.nextEdition || comp.edition + (NATIONAL_COMPS[kind].cycle || 4);
        } else if (info.active) {
          comp.active = true;
          comp.edition = info.edition;
          comp.nextEdition = info.nextEdition;
        } else {
          comp.active = false;
          comp.stage = 'waiting';
          comp.groups = [];
          comp.fixtures = [];
          comp.results = [[], [], []];
          comp.knockout = null;
          comp.winner = null;
          comp.edition = info.nextEdition;
          comp.nextEdition = info.nextEdition;
          comp.dates = null;
        }
      } else if (!comp.active && info.active && (!comp.groups || !comp.groups.length)) {
        makeFresh();
        return;
      } else if (comp.active && !info.active && !progress) {
        comp.active = false;
        comp.stage = 'waiting';
        comp.groups = [];
        comp.fixtures = [];
        comp.results = [[], [], []];
        comp.knockout = null;
        comp.winner = null;
        comp.edition = info.nextEdition;
        comp.nextEdition = info.nextEdition;
        comp.dates = null;
      }

      const target = state[key];
      if (target && target.active) {
        target.nextEdition = target.nextEdition || info.nextEdition;
        target.edition = target.edition || info.edition;
        if (!target.dates) target.dates = nationalDates(kind, target.edition);
      } else if (target) {
        target.nextEdition = target.nextEdition || info.nextEdition;
      }
    });
  }

  function simulateNationalTournaments(state) {
    if (!state || state.__simulatingNationals) return;
    state.__simulatingNationals = true;
    try {
      const today = todayISO(state);
      const entries = [
        ['afcon', 'afcon'],
        ['copa', 'copa'],
        ['asian', 'asianCup'],
        ['euro', 'euro'],
        ['wc', 'worldCup']
      ];
      entries.forEach(([kind, key]) => {
        const comp = state[key];
        if (!comp || !comp.active || comp.stage === 'waiting' || comp.stage === 'done') return;
        let guard = 0;
        while (comp.stage !== 'done' && guard++ < 22) {
          const date = nationalNextDate(comp);
          if (!date || today < date) break;
          if (kind === 'afcon' || kind === 'copa' || kind === 'asian') playContinentalRound(state, comp);
          else playTournamentRound(state, comp);
        }
      });
    } finally {
      state.__simulatingNationals = false;
    }
  }


  function createEuro(state) {
    if (!window.EFM.nations) return null;
    const season = state.season || 2026;
    const info = nationalEditionInfo('euro', season);
    const labels = { r16: '8es de finale', qf: 'Quarts de finale', sf: 'Demi-finales', final: 'Finale' };
    if (!info.active) {
      return {
        name: 'Euro', season, edition: info.nextEdition, nextEdition: info.nextEdition,
        active: false, stage: 'waiting', groups: [], fixtures: [], results: [[], [], []],
        matchday: 0, knockout: null, winner: null, thirdCount: 4, firstStage: 'r16',
        labels, newsTitle: 'Euro : vainqueur', winText: 'remporte l\'Euro', history: [], dates: null
      };
    }
    const edition = info.edition;
    const codes = shuffleCodes(
      window.EFM.nations.LIST.filter(n => n.conf === 'UEFA').map(n => n.code),
      season * 3571 + 29
    );
    const groups = [];
    for (let i = 0; i < 6; i += 1) groups.push(codes.slice(i * 4, i * 4 + 4));
    return {
      name: 'Euro',
      season: state.season,
      edition,
      nextEdition: info.nextEdition,
      active: true,
      dates: nationalDates('euro', edition),
      groups,
      fixtures: groupFixtures(groups),
      results: [[], [], []],
      matchday: 0,
      stage: 'groups',
      knockout: null,
      winner: null,
      thirdCount: 4,
      firstStage: 'r16',
      labels,
      newsTitle: 'Euro : vainqueur',
      winText: 'remporte l\'Euro',
      history: []
    };
  }

  function createWorldCup(state) {
    if (!window.EFM.nations) return null;
    const season = state.season || 2026;
    const info = nationalEditionInfo('wc', season);
    const labels = { r32: '16es de finale', r16: '8es de finale', qf: 'Quarts de finale', sf: 'Demi-finales', final: 'Finale' };
    if (!info.active) {
      return {
        name: 'Coupe du monde', season, year: info.nextEdition, edition: info.nextEdition,
        nextEdition: info.nextEdition, active: false, stage: 'waiting', groups: [], fixtures: [],
        results: [[], [], []], matchday: 0, knockout: null, winner: null,
        thirdCount: 8, firstStage: 'r32', labels,
        newsTitle: 'Coupe du monde : vainqueur', winText: 'remporte la Coupe du monde', history: [], dates: null
      };
    }
    const edition = info.edition;
    const codes = shuffleCodes(
      window.EFM.nations.LIST.map(n => n.code),
      season * 7919 + 13
    );
    const groups = [];
    for (let i = 0; i < 12; i += 1) groups.push(codes.slice(i * 4, i * 4 + 4));
    return {
      name: 'Coupe du monde',
      season: state.season,
      year: edition,
      edition,
      nextEdition: info.nextEdition,
      active: true,
      dates: nationalDates('wc', edition),
      groups,
      fixtures: groupFixtures(groups),
      results: [[], [], []],
      matchday: 0,
      stage: 'groups',
      knockout: null,
      winner: null,
      thirdCount: 8,
      firstStage: 'r32',
      labels,
      newsTitle: 'Coupe du monde : vainqueur',
      winText: 'remporte la Coupe du monde',
      history: []
    };
  }

  function groupTable(comp, groupIndex) {
    const group = comp.groups[groupIndex];
    const rows = group.map(code => ({ code, mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 }));
    const byCode = {};
    rows.forEach(row => { byCode[row.code] = row; });
    comp.results.forEach(day => {
      day.forEach(match => {
        if (match.group !== groupIndex) return;
        const home = byCode[match.home];
        const away = byCode[match.away];
        if (!home || !away) return;
        home.mp += 1; away.mp += 1;
        home.gf += match.hg; home.ga += match.ag;
        away.gf += match.ag; away.ga += match.hg;
        if (match.hg > match.ag) { home.w += 1; away.l += 1; home.pts += 3; }
        else if (match.hg < match.ag) { away.w += 1; home.l += 1; away.pts += 3; }
        else { home.d += 1; away.d += 1; home.pts += 1; away.pts += 1; }
      });
    });
    rows.forEach(row => { row.gd = row.gf - row.ga; });
    rows.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || b.w - a.w);
    rows.forEach((row, index) => { row.pos = index + 1; });
    return rows;
  }

  function euroGroupTable(state, groupIndex) {
    return groupTable(state.euro, groupIndex);
  }

  function wcGroupTable(state, groupIndex) {
    return groupTable(state.worldCup, groupIndex);
  }

  function tournamentMeta(comp, state) {
    if (!comp) return null;
    if (!comp.active || comp.stage === 'waiting') {
      return { label: 'Prochaine édition : ' + (comp.nextEdition || comp.edition || ''), date: null, due: false, waiting: true };
    }
    if (comp.stage === 'groups') {
      const date = (comp.dates && comp.dates.groups || [])[comp.matchday] || null;
      return {
        label: 'Phase de groupes · Journée ' + (comp.matchday + 1) + ' / 3',
        date,
        due: date && state ? todayISO(state) >= date : true
      };
    }
    if (comp.stage === 'done') return null;
    const stage = comp.knockout ? comp.knockout.stage : null;
    const date = stage && comp.dates ? comp.dates[stage] : null;
    return {
      label: comp.knockout ? comp.knockout.label : 'Phase finale',
      date,
      due: date && state ? todayISO(state) >= date : true
    };
  }

  function euroMeta(state) {
    return tournamentMeta(state.euro, state);
  }

  function worldCupMeta(state) {
    return tournamentMeta(state.worldCup, state);
  }

  function buildKnockout(state, comp) {
    const groupCount = comp.groups.length;
    const qualified = [];
    for (let g = 0; g < groupCount; g += 1) {
      const table = groupTable(comp, g);
      for (let r = 0; r < 3; r += 1) {
        const row = table[r];
        qualified.push({ code: row.code, rank: r + 1, group: g, pts: row.pts, gd: row.gd, gf: row.gf });
      }
    }
    const thirds = qualified
      .filter(t => t.rank === 3)
      .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf)
      .slice(0, comp.thirdCount);
    const top = qualified.filter(t => t.rank !== 3).concat(thirds);
    top.sort((a, b) => (a.rank - b.rank) || (b.pts - a.pts) || (b.gd - a.gd) || (b.gf - a.gf));
    const ties = [];
    const half = top.length / 2;
    for (let i = 0; i < half; i += 1) {
      ties.push({ a: top[i].code, b: top[top.length - 1 - i].code });
    }
    comp.knockout = { stage: comp.firstStage, label: comp.labels[comp.firstStage], ties };
    comp.stage = comp.firstStage;
  }

  const NEXT_STAGE = { r32: 'r16', r16: 'qf', qf: 'sf', sf: 'final' };

  function advanceTournament(state, comp) {
    const k = comp.knockout;
    const winners = k.ties.map(t => t.winner);
    comp.history = comp.history || [];
    comp.history.push({
      stage: k.stage,
      label: k.label,
      ties: k.ties.map(t => ({
        a: t.a, b: t.b, hg: t.hg, ag: t.ag,
        winner: t.winner, pens: t.pens, events: t.events || []
      }))
    });
    if (k.stage === 'final') {
      comp.winner = winners[0];
      comp.stage = 'done';
      if (window.EFM.data) {
        const nation = state.nations ? state.nations[comp.winner] : null;
        addNews(state, comp.newsTitle, (nation ? nation.name : comp.winner) + ' ' + comp.winText + '.', 'info');
        state.history.push({ season: state.season, cup: comp.name, pos: 1, prize: 0 });
      }
      return;
    }
    const ties = [];
    for (let i = 0; i < winners.length; i += 2) {
      ties.push({ a: winners[i], b: winners[i + 1] });
    }
    const next = NEXT_STAGE[k.stage];
    comp.knockout = { stage: next, label: comp.labels[next], ties };
    comp.stage = next;
  }

  function playTournamentRound(state, comp) {
    if (!comp) return { error: 'Pas de tournoi.' };
    if (comp.stage === 'done') return { error: 'Le tournoi est terminé.' };

    if (comp.stage === 'groups') {
      const day = withNationalSquads(state, comp.groups.flat(), () => comp.fixtures.map((groupDays, g) => groupDays[comp.matchday].map(pair => {
        const res = simulateMatch(state, 'nt-' + pair.home, 'nt-' + pair.away, 'national');
        return { group: g, home: pair.home, away: pair.away, hg: res.hg, ag: res.ag, events: res.events };
      })).flat());
      comp.results[comp.matchday] = day;
      const played = comp.matchday + 1;
      comp.matchday += 1;
      if (comp.matchday >= 3) buildKnockout(state, comp);
      state.updatedAt = Date.now();
      return { meta: { label: 'Phase de groupes · Journée ' + played + ' / 3' }, results: day };
    }

    const k = comp.knockout;
    const result = withNationalSquads(state, k.ties.flatMap(t => [t.a, t.b]), () => {
      k.ties.forEach(tie => {
        if (tie.winner) return;
        const res = simulateMatch(state, 'nt-' + tie.a, 'nt-' + tie.b, 'national');
        tie.hg = res.hg; tie.ag = res.ag; tie.events = res.events;
        if (tie.hg > tie.ag) tie.winner = tie.a;
        else if (tie.ag > tie.hg) tie.winner = tie.b;
        else { tie.winner = Math.random() < 0.5 ? tie.a : tie.b; tie.pens = true; }
      });
      return { meta: { label: k.label }, ties: k.ties };
    });
    advanceTournament(state, comp);
    state.updatedAt = Date.now();
    return result;
  }

  function playEuroRound(state) {
    return playTournamentRound(state, state.euro);
  }

  function playWorldCupRound(state) {
    return playTournamentRound(state, state.worldCup);
  }

  function createContinental(state, kind) {
    const season = state.season || 2026;
    const def = kind === 'afcon'
      ? {
          name: 'CAN', conf: 'CAF', edition: 2027 + 2 * Math.floor(Math.max(0, season - 2026) / 2),
          groups: 6, thirds: 4, firstStage: 'r16',
          codes: ['MA', 'SN', 'NG', 'EG', 'DZ', 'TN', 'CI', 'GH', 'CM', 'ZA', 'ML', 'BF',
            'CD', 'GN', 'CV', 'AO', 'ZM', 'KE', 'UG', 'TZ', 'SD', 'MZ', 'GQ', 'GA'],
          winText: 'remporte la CAN'
        }
      : kind === 'asian'
        ? {
            name: "Coupe d'Asie", conf: 'AFC', edition: 2027 + 4 * Math.floor(Math.max(0, season - 2026) / 4),
            groups: 6, thirds: 4, firstStage: 'r16',
            codes: ['JP', 'KR', 'IR', 'SA', 'QA', 'AU', 'CN', 'IQ', 'AE', 'UZ', 'JO', 'TH',
              'VN', 'OM', 'BH', 'SY', 'PS', 'IN', 'ID', 'MY', 'KG', 'LB', 'KW', 'TJ'],
            winText: "remporte la Coupe d'Asie"
          }
        : {
            name: 'Copa América', conf: 'CONMEBOL', edition: 2028 + 4 * Math.floor(Math.max(0, season - 2026) / 4),
            groups: 4, thirds: 0, firstStage: 'qf',
            codes: ['BR', 'AR', 'UY', 'CO', 'EC', 'PY', 'PE', 'CL', 'BO', 'VE',
              'US', 'MX', 'CA', 'CR', 'PA', 'JM'],
            winText: 'remporte la Copa América'
          };
    const info = nationalEditionInfo(kind, season);
    const labels = def.firstStage === 'r16'
      ? { r16: '8es de finale', qf: 'Quarts de finale', sf: 'Demi-finales', final: 'Finale' }
      : { qf: 'Quarts de finale', sf: 'Demi-finales', final: 'Finale' };
    if (!info.active) {
      return {
        kind,
        name: def.name,
        conf: def.conf,
        season,
        edition: info.nextEdition,
        nextEdition: info.nextEdition,
        active: false,
        stage: 'waiting',
        groups: [],
        fixtures: [],
        results: [[], [], []],
        matchday: 0,
        knockout: null,
        winner: null,
        thirdCount: def.thirds,
        firstStage: def.firstStage,
        labels,
        newsTitle: def.name + ' : vainqueur',
        winText: def.winText,
        history: [],
        dates: null
      };
    }
    const edition = info.edition;
    def.codes.forEach(code => {
      const infoNation = nationInfo(code);
      ensureNationTeam(state, code, infoNation.name, infoNation.strength, infoNation.conf);
    });
    const codes = shuffleCodes(def.codes.slice(), season * 3571 + (kind === 'afcon' ? 31 : 97));
    const groups = [];
    for (let i = 0; i < def.groups; i += 1) groups.push(codes.slice(i * 4, i * 4 + 4));
    return {
      kind,
      name: def.name,
      conf: def.conf,
      season,
      edition,
      nextEdition: info.nextEdition,
      active: true,
      dates: nationalDates(kind, edition),
      groups,
      fixtures: groupFixtures(groups),
      results: [[], [], []],
      matchday: 0,
      stage: 'groups',
      knockout: null,
      winner: null,
      thirdCount: def.thirds,
      firstStage: def.firstStage,
      labels,
      newsTitle: def.name + ' : vainqueur',
      winText: def.winText,
      history: []
    };
  }

  function ensureContinentalFormat(state, kind) {
    const key = kind === 'copa' ? 'copa' : kind === 'afcon' ? 'afcon' : 'asianCup';
    const comp = state[key];
    if (!comp) return;
    const expected = kind === 'copa' ? 4 : 6;
    if (comp.groups && comp.groups.length === expected) return;
    if (comp.stage === 'groups' && !comp.winner && (comp.matchday || 0) === 0) {
      state[key] = createContinental(state, kind);
    }
  }

  function buildContinentalKnockout(comp) {
    const qualified = [];
    const thirds = [];
    comp.groups.forEach((group, gi) => {
      const table = groupTable(comp, gi);
      table.slice(0, 2).forEach(row => qualified.push({ code: row.code, pts: row.pts, gd: row.gd, gf: row.gf }));
      if (table[2]) thirds.push({ code: table[2].code, pts: table[2].pts, gd: table[2].gd, gf: table[2].gf });
    });
    thirds.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
    const top = qualified.concat(thirds.slice(0, 2));
    top.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
    const ties = [];
    for (let i = 0; i < top.length / 2; i += 1) {
      ties.push({ a: top[i].code, b: top[top.length - 1 - i].code });
    }
    comp.knockout = { stage: 'qf', label: comp.labels.qf, ties };
    comp.stage = 'qf';
  }

  function playContinentalRound(state, comp) {
    if (!comp) return { error: 'Pas de compétition continentale.' };
    if (comp.stage === 'done') return { error: 'La compétition est terminée.' };

    if (comp.stage === 'groups') {
      const day = withNationalSquads(state, comp.groups.flat(), () => comp.fixtures.map((groupDays, gi) => groupDays[comp.matchday].map(pair => {
        const res = simulateMatch(state, 'nt-' + pair.home, 'nt-' + pair.away, 'national');
        return { group: gi, home: pair.home, away: pair.away, hg: res.hg, ag: res.ag, events: res.events };
      })).flat());
      comp.results[comp.matchday] = day;
      const played = comp.matchday + 1;
      comp.matchday += 1;
      if (comp.matchday >= 3) buildKnockout(state, comp);
      state.updatedAt = Date.now();
      return { meta: { label: 'Phase de groupes · Journée ' + played + ' / 3' }, results: day };
    }

    const k = comp.knockout;
    if (!k) return { error: 'Phase finale indisponible.' };
    const result = withNationalSquads(state, k.ties.flatMap(t => [t.a, t.b]), () => {
      k.ties.forEach(tie => {
        if (tie.winner) return;
        const res = simulateMatch(state, 'nt-' + tie.a, 'nt-' + tie.b, 'national');
        tie.hg = res.hg;
        tie.ag = res.ag;
        tie.events = res.events;
        if (tie.hg > tie.ag) tie.winner = tie.a;
        else if (tie.ag > tie.hg) tie.winner = tie.b;
        else { tie.winner = Math.random() < 0.5 ? tie.a : tie.b; tie.pens = true; }
      });
      return { meta: { label: k.label }, ties: k.ties };
    });
    advanceTournament(state, comp);
    state.updatedAt = Date.now();
    return result;
  }

  function playAfconRound(state) {
    if (!state.afcon) state.afcon = createContinental(state, 'afcon');
    return playContinentalRound(state, state.afcon);
  }

  function playCopaRound(state) {
    if (!state.copa) state.copa = createContinental(state, 'copa');
    return playContinentalRound(state, state.copa);
  }

  function playAsianRound(state) {
    if (!state.asianCup) state.asianCup = createContinental(state, 'asian');
    return playContinentalRound(state, state.asianCup);
  }

  function afconGroupTable(state, index) {
    return groupTable(state.afcon, index);
  }

  function copaGroupTable(state, index) {
    return groupTable(state.copa, index);
  }

  function asianGroupTable(state, index) {
    return groupTable(state.asianCup, index);
  }

  function afconMeta(state) {
    return tournamentMeta(state.afcon, state);
  }

  function copaMeta(state) {
    return tournamentMeta(state.copa, state);
  }

  function asianMeta(state) {
    return tournamentMeta(state.asianCup, state);
  }

  /* ── Compétitions européennes (36 clubs, 8 journées) ────── */
  const EUROPE_ORDER = ['Angleterre', 'Espagne', 'Italie', 'Allemagne', 'France', 'Portugal', 'Pays-Bas', 'Belgique', 'Turquie', 'Pologne'];
  const UCL_PLACES = [4, 4, 4, 4, 4, 3, 2, 2, 2, 2];
  const UEL_PLACES = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3];

  function countryOfClub(clubId) {
    const club = D.findClub ? D.findClub(clubId) : null;
    return club ? club.country : '';
  }

  function uclParticipants(state) {
    const picked = [];
    EUROPE_ORDER.forEach((country, index) => {
      const league = D.LEAGUES.find(l => l.country === country && l.division === 1);
      if (!league) return;
      league.clubs.slice().sort((a, b) => b.rating - a.rating)
        .slice(0, UCL_PLACES[index])
        .forEach(club => picked.push(club.id));
    });
    if (picked.length < 36) {
      const all = [];
      D.LEAGUES.filter(l => l.division === 1).forEach(l => l.clubs.forEach(c => all.push(c)));
      all.filter(c => picked.indexOf(c.id) < 0)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 36 - picked.length)
        .forEach(c => picked.push(c.id));
    }
    return picked.slice(0, 36);
  }

  function uelParticipants(state) {
    const ucl = state.europe ? state.europe.teams : uclParticipants(state);
    const picked = [];
    EUROPE_ORDER.forEach((country, index) => {
      const league = D.LEAGUES.find(l => l.country === country && l.division === 1);
      if (!league) return;
      league.clubs.slice().sort((a, b) => b.rating - a.rating)
        .filter(c => ucl.indexOf(c.id) < 0 && picked.indexOf(c.id) < 0)
        .slice(0, UEL_PLACES[index])
        .forEach(club => picked.push(club.id));
    });
    if (picked.length < 36) {
      const all = [];
      D.LEAGUES.filter(l => l.division === 1).forEach(l => l.clubs.forEach(c => all.push(c)));
      all.filter(c => ucl.indexOf(c.id) < 0 && picked.indexOf(c.id) < 0)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 36 - picked.length)
        .forEach(c => picked.push(c.id));
    }
    return picked.slice(0, 36);
  }

  function europeSchedule(teams, seed) {
    const rng = D.makeRng(seed >>> 0);
    const pool = teams.slice();
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    const n = pool.length;
    const arr = pool.slice();
    const rounds = [];
    for (let r = 0; r < 8; r += 1) {
      const pairs = [];
      for (let i = 0; i < n / 2; i += 1) {
        let home = arr[i];
        let away = arr[n - 1 - i];
        if ((r + i) % 2 === 1) { const t = home; home = away; away = t; }
        pairs.push({ home, away });
      }
      for (let i = 0; i < pairs.length; i += 1) {
        if (countryOfClub(pairs[i].home) !== countryOfClub(pairs[i].away)) continue;
        for (let j = i + 1; j < pairs.length; j += 1) {
          const a = pairs[i];
          const b = pairs[j];
          if (countryOfClub(a.home) !== countryOfClub(b.away) && countryOfClub(b.home) !== countryOfClub(a.away)) {
            const t = a.away; a.away = b.away; b.away = t;
            break;
          }
        }
      }
      rounds.push(pairs);
      arr.splice(1, 0, arr.pop());
    }
    return rounds;
  }

  function createComp(state, kind) {
    const teams = kind === 'uel' ? uelParticipants(state) : uclParticipants(state);
    const schedule = [];
    const total = roundsOf(state) || 34;
    const step = Math.max(2, Math.floor((total - 6) / 8));
    for (let i = 0; i < 8; i += 1) schedule.push(3 + i * step);

    return {
      kind,
      name: kind === 'uel' ? 'Ligue Europa' : 'Ligue des champions',
      teams,
      matchdays: europeSchedule(teams, (state.season || 2026) * 104729 + (kind === 'uel' ? 911 : 17)),
      schedule,
      matchday: 0,
      results: [],
      stage: 'league',
      knockout: null,
      userOut: false,
      winner: null,
      history: []
    };
  }

  function compTable(state, comp) {
    if (!comp) return [];
    const rows = comp.teams.map(id => ({ id, mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 }));
    const byId = {};
    rows.forEach(row => { byId[row.id] = row; });
    comp.results.forEach(match => {
      const home = byId[match.home];
      const away = byId[match.away];
      if (!home || !away) return;
      home.mp += 1; away.mp += 1;
      home.gf += match.hg; home.ga += match.ag;
      away.gf += match.ag; away.ga += match.hg;
      if (match.hg > match.ag) { home.w += 1; away.l += 1; home.pts += 3; }
      else if (match.hg < match.ag) { away.w += 1; home.l += 1; away.pts += 3; }
      else { home.d += 1; away.d += 1; home.pts += 1; away.pts += 1; }
    });
    rows.forEach(row => { row.gd = row.gf - row.ga; });
    rows.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || b.w - a.w);
    rows.forEach((row, index) => { row.pos = index + 1; });
    return rows;
  }

  function compMeta(state, comp) {
    if (!comp) return null;
    const kind = comp.kind || 'ucl';
    const cal = ensureCalendar(state);
    if (comp.stage === 'league') {
      const mdDate = cal.europe[kind].md[comp.matchday] || null;
      const due = mdDate ? todayISO(state) >= mdDate : (state.round || 0) >= (comp.schedule[comp.matchday] || 0);
      return {
        stage: 'league',
        label: 'Journée ' + (comp.matchday + 1) + ' / 8',
        due,
        date: mdDate,
        scheduled: comp.schedule[comp.matchday] || 0,
        matchday: comp.matchday
      };
    }
    if (comp.stage === 'done') return null;
    const stageKeys = { playoff: 'playoff2', r16: 'r16b', qf: 'qfb', sf: 'sfb', final: 'final' };
    const stageDate = stageKeys[comp.stage] ? cal.europe[kind].ko[stageKeys[comp.stage]] : null;
    const koDue = stageDate ? todayISO(state) >= stageDate : true;
    return { stage: comp.stage, label: comp.knockout ? comp.knockout.label : 'Phase finale', due: koDue, date: stageDate, scheduled: 0 };
  }

  function compUserMatch(state, comp) {
    if (!comp) return null;
    if (comp.stage === 'league') {
      const pairs = comp.matchdays[comp.matchday] || [];
      const pair = pairs.find(p => p.home === state.clubId || p.away === state.clubId);
      return pair ? { type: 'match', home: pair.home, away: pair.away } : null;
    }
    if (comp.knockout) {
      const tie = comp.knockout.ties.find(t => t.a === state.clubId || t.b === state.clubId);
      return tie ? { type: 'match', home: tie.a, away: tie.b } : null;
    }
    return null;
  }

  function buildCompPlayoff(state, comp) {
    const table = compTable(state, comp);
    const seeds = table.slice(0, 8).map(r => r.id);
    const playoff = table.slice(8, 24).map(r => r.id);
    const ties = [];
    for (let i = 0; i < 8; i += 1) {
      ties.push({ a: playoff[i], b: playoff[15 - i] });
    }
    comp.knockout = { stage: 'playoff', label: 'Barrages', ties, seeds };
    comp.stage = 'playoff';
  }

  function nextCompStage(state, comp) {
    const k = comp.knockout;
    const winners = k.ties.map(t => t.winner);
    const labels = { playoff: '1/8 de finale', r16: 'Quarts de finale', qf: 'Demi-finales', sf: 'Finale', final: null };
    if (k.stage === 'final') {
      comp.winner = winners[0];
      comp.stage = 'done';
      const winnerClub = D.findClub ? D.findClub(comp.winner) : null;
      addNews(state, comp.name + ' : vainqueur', (winnerClub ? winnerClub.name : 'Le vainqueur') + ' remporte la ' + comp.name + '.', comp.winner === state.clubId ? 'good' : 'info');
      if (comp.winner === state.clubId) {
        const prize = comp.kind === 'uel' ? 6000000 : 12000000;
        state.budget += prize;
        addTx(state, 'Prime · ' + comp.name, prize, 'trophy');
        addNews(state, comp.name + ' remportée !', 'Votre club soulève le trophée européen.', 'good');
        state.history.push({ season: state.season, cup: comp.name, pos: 1, prize });
      }
      return;
    }

    let ties = [];
    if (k.stage === 'playoff') {
      const seeds = k.seeds;
      ties = seeds.map((seed, index) => ({ a: seed, b: winners[7 - index] }));
    } else {
      for (let i = 0; i < winners.length; i += 2) {
        ties.push({ a: winners[i], b: winners[i + 1] });
      }
    }
    const label = labels[k.stage];
    comp.knockout = { stage: k.stage === 'playoff' ? 'r16' : k.stage === 'r16' ? 'qf' : k.stage === 'qf' ? 'sf' : 'final', label, ties, seeds: k.seeds };
    comp.stage = comp.knockout.stage;
  }

  function playCompRound(state, comp) {
    if (!comp) return { error: 'Pas de compétition européenne.' };
    const cal = ensureCalendar(state);
    const kind = comp.kind || 'ucl';
    const stageBefore = comp.stage;
    const mdBefore = comp.matchday;
    if (comp.stage === 'done') return { error: 'La compétition est terminée.' };
    const dueMeta = compMeta(state, comp);
    if (dueMeta && !dueMeta.due) return { error: 'Cette échéance est prévue le ' + fmtDateLong(dueMeta.date || todayISO(state)) + '.' };

    if (comp.stage === 'league') {
      const pairs = comp.matchdays[comp.matchday];
      if (!pairs) return { error: 'Journée indisponible.' };
      const results = pairs.map(pair => {
        const res = simulateMatch(state, pair.home, pair.away, kind);
        return { home: pair.home, away: pair.away, hg: res.hg, ag: res.ag, result: res };
      });
      comp.results.push(...results.map(r => ({ home: r.home, away: r.away, hg: r.hg, ag: r.ag })));
      const userResult = results.find(r => r.home === state.clubId || r.away === state.clubId) || null;
      if (userResult && userResult.result) processInjuriesForResult(state, userResult.result);
      const played = comp.matchday + 1;
      comp.matchday += 1;
      if (comp.matchday >= 8) buildCompPlayoff(state, comp);
      touchDate(state, cal.europe[kind].md[mdBefore]);
      state.updatedAt = Date.now();
      return { meta: { label: 'Journée ' + played + ' / 8' }, results, userResult, comp };
    }

    const k = comp.knockout;
    if (!k) return { error: 'Phase finale indisponible.' };
    const twoLegged = k.stage !== 'final';

    k.ties.forEach(tie => {
      if (tie.winner) return;
      if (twoLegged) {
        const first = simulateMatch(state, tie.b, tie.a, kind);
        const second = simulateMatch(state, tie.a, tie.b, kind);
        tie.legs = [
          { home: tie.b, away: tie.a, hg: first.hg, ag: first.ag },
          { home: tie.a, away: tie.b, hg: second.hg, ag: second.ag }
        ];
        tie.hg = first.ag + second.hg;
        tie.ag = first.hg + second.ag;
        tie.lastResult = second;
        if (tie.hg > tie.ag) tie.winner = tie.a;
        else if (tie.ag > tie.hg) tie.winner = tie.b;
        else { tie.winner = Math.random() < 0.5 ? tie.a : tie.b; tie.pens = true; }
      } else {
        const only = simulateMatch(state, tie.a, tie.b, kind);
        tie.legs = [{ home: tie.a, away: tie.b, hg: only.hg, ag: only.ag }];
        tie.hg = only.hg; tie.ag = only.ag;
        tie.lastResult = only;
        if (tie.hg > tie.ag) tie.winner = tie.a;
        else if (tie.ag > tie.hg) tie.winner = tie.b;
        else { tie.winner = Math.random() < 0.5 ? tie.a : tie.b; tie.pens = true; }
      }
    });

    const userTie = k.ties.find(t => t.a === state.clubId || t.b === state.clubId) || null;
    if (userTie && userTie.lastResult) processInjuriesForResult(state, userTie.lastResult);
    if (userTie && userTie.winner !== state.clubId) comp.userOut = true;
    if (userTie && userTie.winner === state.clubId) {
      addNews(state, k.label + ' de ' + comp.name, 'Votre équipe passe le tour.', 'good');
    }
    const koKeys = { playoff: 'playoff2', r16: 'r16b', qf: 'qfb', sf: 'sfb', final: 'final' };
    if (koKeys[stageBefore]) touchDate(state, cal.europe[kind].ko[koKeys[stageBefore]]);
    const result = {
      meta: { label: k.label },
      userResult: userTie ? { homeId: userTie.a, awayId: userTie.b, hg: userTie.hg, ag: userTie.ag, winner: userTie.winner, pens: userTie.pens, legs: userTie.legs, result: userTie.lastResult } : null,
      comp
    };
    nextCompStage(state, comp);
    state.updatedAt = Date.now();
    return result;
  }

  function superCupInfo(state) {
    const ucl = state.europe;
    const uel = state.europa;
    const ready = !!(ucl && uel && ucl.winner && uel.winner);
    return {
      ready,
      uclWinner: ucl ? ucl.winner : null,
      uelWinner: uel ? uel.winner : null,
      played: !!state.supercup,
      winner: state.supercup ? state.supercup.winner : null,
      match: state.supercup || null
    };
  }

  function playSuperCup(state) {
    const info = superCupInfo(state);
    if (!info.ready) return { error: 'La Supercoupe se joue quand les deux finales sont terminées.' };
    if (info.played) return { error: 'Supercoupe déjà jouée.' };
    const home = info.uclWinner;
    const away = info.uelWinner;
    const res = simulateMatch(state, home, away, 'supercup');
    processInjuriesForResult(state, res);
    let winner = null;
    let pens = false;
    if (res.hg > res.ag) winner = home;
    else if (res.ag > res.hg) winner = away;
    else { winner = Math.random() < 0.5 ? home : away; pens = true; }
    state.supercup = { home, away, hg: res.hg, ag: res.ag, pens, winner, result: res };
    touchDate(state, ensureCalendar(state).supercup);
    const winnerClub = D.findClub ? D.findClub(winner) : null;
    addNews(state, 'Supercoupe UEFA', (winnerClub ? winnerClub.name : 'Le vainqueur') + ' remporte la Supercoupe.', winner === state.clubId ? 'good' : 'info');
    if (winner === state.clubId) {
      state.budget += 5000000;
      addTx(state, 'Prime · Supercoupe UEFA', 5000000, 'trophy');
      state.history.push({ season: state.season, cup: 'Supercoupe UEFA', pos: 1, prize: 5000000 });
    }
    state.updatedAt = Date.now();
    return { info: superCupInfo(state), match: state.supercup };
  }

  /* wrappers */
  function createEurope(state) { return createComp(state, 'ucl'); }
  function createEuropa(state) { return createComp(state, 'uel'); }
  function europeTable(state) { return compTable(state, state.europe); }
  function europaTable(state) { return compTable(state, state.europa); }
  function europeMeta(state) { return compMeta(state, state.europe); }
  function europaMeta(state) { return compMeta(state, state.europa); }
  function europeUserMatch(state) { return compUserMatch(state, state.europe); }
  function europaUserMatch(state) { return compUserMatch(state, state.europa); }
  function playEuropeRound(state) { return playCompRound(state, state.europe); }
  function playEuropaRound(state) { return playCompRound(state, state.europa); }

  /* ── Coupes continentales de clubs (CAF, CONMEBOL, AFC) ─── */
  const CLUB_CONTINENTALS = {
    caf: { name: 'CAF Champions League', continent: 'AF', prize: 6000000, short: 'CAF', size: 32, groups: 8 },
    libertadores: { name: 'CONMEBOL Libertadores', continent: 'SA', prize: 8000000, short: 'CONMEBOL', size: 32, groups: 8 },
    afc: { name: 'AFC Champions League', continent: 'AS', prize: 6000000, short: 'AFC', size: 32, groups: 8 },
    concacaf: { name: 'CONCACAF Champions Cup', continent: 'NA', prize: 5000000, short: 'CONCACAF', size: 32, groups: 8 }
  };
  const CLUB_KO_LABELS = { r16: '1/8 de finale', qf: 'Quarts de finale', sf: 'Demi-finales', final: 'Finale' };
  const CLUB_KO_ORDER = ['r16', 'qf', 'sf', 'final'];
  const GROUP_MATCHDAYS = 6;

  const CONTINENTAL_COUNTRY_SLOTS = {
    AF: { 'Égypte': 6, 'Maroc': 6, 'Afrique du Sud': 5, 'Algérie': 5, 'Tunisie': 5, 'Nigeria': 5 },
    SA: { 'Argentine': 6, 'Brésil': 6, 'Colombie': 4, 'Équateur': 4, 'Pérou': 3, 'Chili': 3, 'Paraguay': 2, 'Uruguay': 2, 'Bolivie': 1, 'Venezuela': 1 },
    AS: { 'Arabie saoudite': 4, 'Japon': 4, 'Qatar': 3, 'Émirats arabes unis': 3, 'Thaïlande': 3, 'Iran': 3, 'Australie': 3, 'Corée du Sud': 3, 'Malaisie': 2, 'Indonésie': 2, 'Chine': 1, 'Inde': 1 },
    NA: { 'Mexique': 16, 'États-Unis': 16 }
  };

  function continentalCountries(continent) {
    const out = [];
    D.LEAGUES.forEach(league => {
      if (league.continent === continent && out.indexOf(league.country) < 0) out.push(league.country);
    });
    return out;
  }

  function allocateContinentalSlots(continent, coefficients) {
    const countries = continentalCountries(continent);
    const slots = {};
    if (!countries.length) return slots;
    const base = 32;
    countries.forEach(country => { slots[country] = 1; });
    const pool = base - countries.length;
    if (pool <= 0) return slots;
    const weights = countries.map(country => Math.max(1, Number(coefficients && coefficients[country]) || 1));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let remaining = pool;
    const raw = countries.map((country, i) => {
      const exact = pool * weights[i] / total;
      const whole = Math.floor(exact);
      slots[country] += whole;
      remaining -= whole;
      return { country, frac: exact - whole };
    });
    raw.sort((a, b) => b.frac - a.frac || a.country.localeCompare(b.country));
    for (let i = 0; i < remaining; i += 1) slots[raw[i % raw.length].country] += 1;
    return slots;
  }

  function initContinentalState(state) {
    if (!state.countryCoefficients || !state.continentalSlots) {
      state.countryCoefficients = {};
      state.continentalSlots = {};
      Object.keys(CONTINENTAL_COUNTRY_SLOTS).forEach(continent => {
        const table = CONTINENTAL_COUNTRY_SLOTS[continent] || {};
        const countries = continentalCountries(continent);
        const coeff = {};
        const slots = {};
        countries.forEach(country => {
          coeff[country] = (table[country] || 1) * 10;
          slots[country] = table[country] || 1;
        });
        state.countryCoefficients[continent] = coeff;
        state.continentalSlots[continent] = slots;
      });
    }
    if (!state.continentalSeasonPoints) state.continentalSeasonPoints = {};
    if (!state.continentalCoefficientHistory) {
      state.continentalCoefficientHistory = {};
      Object.keys(CONTINENTAL_COUNTRY_SLOTS).forEach(continent => {
        const table = CONTINENTAL_COUNTRY_SLOTS[continent] || {};
        const seed = {};
        continentalCountries(continent).forEach(country => { seed[country] = table[country] || 1; });
        state.continentalCoefficientHistory[continent] = Array.from({ length: 5 }, () => ({ season: null, points: { ...seed } }));
      });
    }
  }

  function awardContinentalPoints(state) {
    if (!state.continentalSeasonPoints) state.continentalSeasonPoints = {};
    Object.keys(CLUB_CONTINENTALS).forEach(kind => {
      const comp = state[kind];
      if (!comp || comp.stage !== 'done' || !comp.teams || !comp.teams.length || comp.pointsAwarded) return;
      const continent = comp.continent;
      const bucket = state.continentalSeasonPoints[continent] || (state.continentalSeasonPoints[continent] = {});
      const add = (clubId, points) => {
        if (!clubId) return;
        const club = D.findClub(clubId);
        if (club) bucket[club.country] = (bucket[club.country] || 0) + points;
      };
      comp.teams.forEach(id => add(id, 1));
      comp.history.forEach((round, index) => {
        const points = index === 0 ? 2 : index === 1 ? 3 : index === 2 ? 4 : 5;
        round.ties.forEach(tie => {
          add(tie.a, points);
          add(tie.b, points);
        });
      });
      if (comp.winner) add(comp.winner, 6);
      comp.pointsAwarded = true;
    });
  }

  function applyContinentalCoefficients(state) {
    if (!state.countryCoefficients || !state.continentalCoefficientHistory) initContinentalState(state);
    Object.keys(CLUB_CONTINENTALS).forEach(kind => {
      const continent = CLUB_CONTINENTALS[kind].continent;
      const points = (state.continentalSeasonPoints || {})[continent] || {};
      const history = state.continentalCoefficientHistory[continent] || [];
      history.push({ season: state.season, points: { ...points } });
      while (history.length > 5) history.shift();
      state.continentalCoefficientHistory[continent] = history;
      const coeff = {};
      continentalCountries(continent).forEach(country => {
        coeff[country] = history.reduce((sum, entry) => sum + (Number(entry.points && entry.points[country]) || 0), 0);
      });
      state.countryCoefficients[continent] = coeff;
      state.continentalSlots[continent] = allocateContinentalSlots(continent, coeff);
    });
    state.continentalSeasonPoints = {};
  }

  function continentalClubs(state, continent, size) {
    const active = window.EFM.data.activeLeagueOf ? window.EFM.data.activeLeagueOf() : null;
    const activeId = active ? active.id : null;
    const countries = continentalCountries(continent);
    const slots = (state && state.continentalSlots && state.continentalSlots[continent])
      || CONTINENTAL_COUNTRY_SLOTS[continent] || {};
    const picked = [];

    const addFromCountry = (country, count) => {
      if (count <= 0) return;
      const clubs = [];
      D.LEAGUES
        .filter(league => league.country === country)
        .sort((a, b) => (a.division || 1) - (b.division || 1))
        .forEach(league => {
          const source = league.id === activeId && window.EFM.data.CLUBS.length ? window.EFM.data.CLUBS : league.clubs;
          source.forEach(club => {
            if (picked.indexOf(club.id) < 0 && !clubs.some(c => c.id === club.id)) clubs.push(club);
          });
        });
      clubs.sort((a, b) => b.rating - a.rating).slice(0, count).forEach(club => {
        if (picked.indexOf(club.id) < 0) picked.push(club.id);
      });
    };

    /* Les pays avec des places fixes d'abord, puis les autres pays
       du continent avec une place minimum. */
    Object.keys(slots).forEach(country => {
      if (countries.indexOf(country) >= 0) addFromCountry(country, slots[country]);
    });
    countries.forEach(country => {
      if (slots[country] == null) addFromCountry(country, 1);
    });

    if (picked.length < size) {
      const rest = [];
      D.LEAGUES.filter(league => league.continent === continent).forEach(league => {
        const source = league.id === activeId && window.EFM.data.CLUBS.length ? window.EFM.data.CLUBS : league.clubs;
        source.forEach(club => {
          if (picked.indexOf(club.id) < 0 && !rest.some(c => c.id === club.id)) rest.push(club);
        });
      });
      rest.sort((a, b) => b.rating - a.rating).forEach(club => {
        if (picked.length < size) picked.push(club.id);
      });
    }
    return picked.slice(0, size);
  }

  function blankGroupRow(clubId) {
    return { id: clubId, mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 };
  }

  function continentalGroupPairs(teams) {
    const [a, b, c, d] = teams;
    return [
      [[a, b], [c, d]],
      [[a, c], [d, b]],
      [[a, d], [b, c]],
      [[b, a], [d, c]],
      [[c, a], [b, d]],
      [[d, a], [c, b]]
    ];
  }

  function buildContinentalGroups(teams, count) {
    const sorted = teams.slice().sort((a, b) => clubRating(b) - clubRating(a));
    const groups = [];
    for (let i = 0; i < count; i += 1) {
      groups.push({ name: String.fromCharCode(65 + i), teams: [], table: {} });
    }
    sorted.forEach((id, index) => {
      const row = Math.floor(index / count);
      const col = index % count;
      const slot = row % 2 === 0 ? col : count - 1 - col;
      const group = groups[slot];
      group.teams.push(id);
      group.table[id] = blankGroupRow(id);
    });
    groups.forEach(group => {
      group.pairs = continentalGroupPairs(group.teams);
    });
    return groups;
  }

  function continentalGroupRows(group) {
    return Object.keys(group.table).map(id => group.table[id])
      .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || clubRating(b.id) - clubRating(a.id));
  }

  function continentalApplyResult(group, homeId, awayId, hg, ag) {
    const h = group.table[homeId];
    const a = group.table[awayId];
    if (!h || !a) return;
    h.mp += 1; a.mp += 1;
    h.gf += hg; h.ga += ag;
    a.gf += ag; a.ga += hg;
    h.gd = h.gf - h.ga;
    a.gd = a.gf - a.ga;
    if (hg > ag) { h.w += 1; a.l += 1; h.pts += 3; }
    else if (ag > hg) { a.w += 1; h.l += 1; a.pts += 3; }
    else { h.d += 1; a.d += 1; h.pts += 1; a.pts += 1; }
  }

  function createClubContinental(state, kind) {
    const conf = CLUB_CONTINENTALS[kind];
    const teams = continentalClubs(state, conf.continent, conf.size);
    const groups = buildContinentalGroups(teams, conf.groups);
    return {
      kind,
      name: conf.name,
      continent: conf.continent,
      teams,
      stage: 'groups',
      matchday: 0,
      groups,
      userOut: teams.indexOf(state.clubId) < 0,
      winner: null,
      history: []
    };
  }

  /* Le club du joueur est passé en argument pour éviter une variable globale. */
  function continentalGroupOfUser(comp, clubId) {
    if (!comp || !comp.groups) return null;
    return comp.groups.find(group => group.teams.indexOf(clubId) >= 0) || null;
  }

  function clubContinentalMeta(state, comp) {
    if (!comp || comp.stage === 'done') return null;
    const cal = ensureCalendar(state).clubContinental || {};
    const conf = cal[comp.kind] || {};
    if (comp.stage === 'groups') {
      const md = Math.min(comp.matchday || 0, GROUP_MATCHDAYS - 1);
      const date = (conf.groups || [])[md] || null;
      return {
        stage: 'groups',
        label: 'Phase de groupes · Journée ' + (md + 1) + ' / ' + GROUP_MATCHDAYS,
        date,
        due: date ? todayISO(state) >= date : true
      };
    }
    const key = { r16: 'r16b', qf: 'qfb', sf: 'sfb', final: 'final' }[comp.stage];
    const date = key ? conf[key] : null;
    return {
      stage: comp.stage,
      label: comp.knockout ? comp.knockout.label : CLUB_KO_LABELS[comp.stage],
      date: date || null,
      due: date ? todayISO(state) >= date : true
    };
  }

  function continentalUserFixture(comp, clubId) {
    if (!comp || comp.stage !== 'groups') return null;
    const group = continentalGroupOfUser(comp, clubId);
    if (!group) return null;
    const pairs = (group.pairs || [])[comp.matchday] || [];
    const match = pairs.find(pair => pair.indexOf(clubId) >= 0);
    return match ? { a: match[0], b: match[1] } : null;
  }

  function qualifyContinental(state, comp) {
    const winners = [];
    const runners = [];
    comp.groups.forEach(group => {
      const rows = continentalGroupRows(group);
      winners.push(rows[0].id);
      runners.push(rows[1].id);
    });
    const ties = [];
    for (let i = 0; i < comp.groups.length; i += 2) {
      ties.push({ a: winners[i], b: runners[i + 1] });
      ties.push({ a: winners[i + 1], b: runners[i] });
    }
    comp.groupWinners = winners;
    comp.groupRunners = runners;
    comp.knockout = { stage: 'r16', label: CLUB_KO_LABELS.r16, ties };
    comp.stage = 'r16';
    const userQualified = winners.indexOf(state.clubId) >= 0 || runners.indexOf(state.clubId) >= 0;
    if (!userQualified && comp.teams.indexOf(state.clubId) >= 0) {
      comp.userOut = true;
      addNews(state, comp.name, 'Votre club est éliminé en phase de groupes.', 'bad');
    } else if (userQualified) {
      addNews(state, comp.name, 'Votre club se qualifie pour les 1/8 de finale.', 'good');
    }
  }

  function playClubContinentalRound(state, kind, auto) {
    const comp = state[kind];
    if (!comp || comp.stage === 'done') return { error: 'Compétition terminée.' };
    const meta = clubContinentalMeta(state, comp);
    if (meta && !meta.due) return { error: 'Ce tour est prévu le ' + fmtDateLong(meta.date || todayISO(state)) + '.' };

    if (comp.stage === 'groups') {
      const matchday = comp.matchday || 0;
      let userTie = null;
      comp.groups.forEach(group => {
        const pairs = group.pairs[matchday] || [];
        pairs.forEach(pair => {
          const res = simulateMatch(state, pair[0], pair[1], kind);
          continentalApplyResult(group, pair[0], pair[1], res.hg, res.ag);
          if (!userTie && (pair[0] === state.clubId || pair[1] === state.clubId)) {
            userTie = {
              a: pair[0], b: pair[1], hg: res.hg, ag: res.ag,
              winner: res.hg > res.ag ? pair[0] : res.ag > res.hg ? pair[1] : (Math.random() < 0.5 ? pair[0] : pair[1]),
              result: res
            };
          }
        });
      });
      comp.matchday = matchday + 1;
      if (userTie && userTie.result && !auto) processInjuriesForResult(state, userTie.result);
      const cal = ensureCalendar(state).clubContinental || {};
      const conf = cal[kind] || {};
      const date = (conf.groups || [])[matchday];
      if (date) touchDate(state, date);
      if (comp.matchday >= GROUP_MATCHDAYS) qualifyContinental(state, comp);
      state.updatedAt = Date.now();
      return { meta, comp, userTie };
    }

    const ties = comp.knockout.ties;
    const twoLegged = comp.stage !== 'final';
    ties.forEach(tie => {
      if (tie.winner) return;
      if (twoLegged) {
        const first = simulateMatch(state, tie.b, tie.a, kind);
        const second = simulateMatch(state, tie.a, tie.b, kind);
        tie.legs = [
          { home: tie.b, away: tie.a, hg: first.hg, ag: first.ag },
          { home: tie.a, away: tie.b, hg: second.hg, ag: second.ag }
        ];
        tie.hg = first.ag + second.hg;
        tie.ag = first.hg + second.ag;
        tie.lastResult = second;
        if (tie.hg > tie.ag) tie.winner = tie.a;
        else if (tie.ag > tie.hg) tie.winner = tie.b;
        else { tie.winner = penaltyWinner(tie.a, tie.b); tie.pens = true; }
      } else {
        const only = simulateMatch(state, tie.a, tie.b, kind);
        tie.legs = [{ home: tie.a, away: tie.b, hg: only.hg, ag: only.ag }];
        tie.hg = only.hg; tie.ag = only.ag;
        tie.lastResult = only;
        if (tie.hg > tie.ag) tie.winner = tie.a;
        else if (tie.ag > tie.hg) tie.winner = tie.b;
        else { tie.winner = penaltyWinner(tie.a, tie.b); tie.pens = true; }
      }
    });
    const userTie = ties.find(t => t.a === state.clubId || t.b === state.clubId) || null;
    if (!auto && userTie && userTie.lastResult) processInjuriesForResult(state, userTie.lastResult);
    if (!auto && userTie && userTie.winner !== state.clubId) comp.userOut = true;
    if (!auto && userTie && userTie.winner === state.clubId) addNews(state, comp.name, 'Votre équipe passe le tour.', 'good');
    comp.history.push({
      stage: comp.stage,
      label: comp.knockout.label,
      ties: ties.map(t => ({ a: t.a, b: t.b, hg: t.hg, ag: t.ag, winner: t.winner, pens: t.pens, legs: t.legs }))
    });
    const idx = CLUB_KO_ORDER.indexOf(comp.stage);
    if (comp.stage === 'final') {
      comp.winner = ties[0] ? ties[0].winner : null;
      comp.stage = 'done';
      const winnerClub = comp.winner ? D.findClub(comp.winner) : null;
      addNews(state, comp.name + ' : vainqueur', (winnerClub ? winnerClub.name : 'Le vainqueur') + ' remporte la ' + comp.name + '.', comp.winner === state.clubId ? 'good' : 'info');
      if (comp.winner === state.clubId) {
        const prize = CLUB_CONTINENTALS[kind].prize;
        state.budget += prize;
        addTx(state, 'Prime · ' + comp.name, prize, 'trophy');
        addNews(state, comp.name + ' remportée !', 'Votre club soulève le trophée continental.', 'good');
        state.history.push({ season: state.season, cup: comp.name, pos: 1, prize });
      }
    } else {
      const next = CLUB_KO_ORDER[idx + 1];
      const winners = ties.map(t => t.winner);
      const nextTies = [];
      for (let i = 0; i < winners.length; i += 2) nextTies.push({ a: winners[i], b: winners[i + 1] });
      comp.stage = next;
      comp.knockout = { stage: next, label: CLUB_KO_LABELS[next], ties: nextTies };
    }
    const cal = ensureCalendar(state).clubContinental || {};
    const conf = cal[kind] || {};
    const key = { r16: 'r16b', qf: 'qfb', sf: 'sfb', final: 'final' }[comp.history[comp.history.length - 1].stage];
    if (key && conf[key]) touchDate(state, conf[key]);
    state.updatedAt = Date.now();
    return { meta, comp, userTie };
  }

  function clubContinentalTable(state, kind) {
    const comp = state[kind];
    if (!comp) return [];
    if (comp.groups) {
      const group = continentalGroupOfUser(comp, state.clubId);
      return group ? continentalGroupRows(group) : [];
    }
    return compTable(state, comp);
  }
  function clubContinentalMetaFor(state, kind) {
    return clubContinentalMeta(state, state[kind]);
  }
  function clubContinentalUserTie(state, kind) {
    const comp = state[kind];
    if (!comp) return null;
    if (comp.stage === 'groups') return continentalUserFixture(comp, state.clubId);
    if (!comp.knockout) return null;
    return comp.knockout.ties.find(t => t.a === state.clubId || t.b === state.clubId) || null;
  }
  function playClubContinental(state, kind) {
    return playClubContinentalRound(state, kind, false);
  }

  function finishClubContinentals(state) {
    Object.keys(CLUB_CONTINENTALS).forEach(kind => {
      const comp = state[kind];
      if (!comp || comp.stage === 'done') return;
      let guard = 0;
      while (comp.stage !== 'done' && guard++ < 24) {
        const meta = clubContinentalMeta(state, comp);
        if (!meta || !meta.due) break;
        playClubContinentalRound(state, kind, true);
      }
    });
  }

  function simulateClubContinentals(state) {
    Object.keys(CLUB_CONTINENTALS).forEach(kind => {
      const comp = state[kind];
      if (!comp || comp.stage === 'done') return;
      const userIn = comp.teams.indexOf(state.clubId) >= 0 && !comp.userOut;
      if (userIn) return;
      let guard = 0;
      while (guard++ < 22) {
        const meta = clubContinentalMeta(state, comp);
        if (!meta || !meta.due) break;
        playClubContinentalRound(state, kind, true);
      }
    });
  }

  /* ── Calendrier de la saison ────────────────────────────── */
  const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const DAYS_SHORT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

  function parseISO(iso) {
    const parts = String(iso || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return new Date(Date.UTC(2026, 0, 1));
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  }

  function isoOf(date) {
    return date.toISOString().slice(0, 10);
  }

  function addDays(iso, n) {
    return isoOf(new Date(parseISO(iso).getTime() + n * 86400000));
  }

  function daysBetween(a, b) {
    return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
  }

  function maxISO(a, b) {
    if (!a) return b;
    if (!b) return a;
    return a > b ? a : b;
  }

  function nthWeekday(year, month, weekday, n) {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const shift = (weekday - first.getUTCDay() + 7) % 7;
    return isoOf(new Date(Date.UTC(year, month - 1, 1 + shift + (n - 1) * 7)));
  }

  function lastWeekday(year, month, weekday) {
    const last = new Date(Date.UTC(year, month, 0));
    const shift = (last.getUTCDay() - weekday + 7) % 7;
    return isoOf(new Date(Date.UTC(year, month - 1, last.getUTCDate() - shift)));
  }

  function fmtDateLong(iso) {
    const d = parseISO(iso);
    return DAYS_SHORT[d.getUTCDay()] + ' ' + (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + ' ' + MONTHS_FR[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }

  function fmtDateShort(iso) {
    const d = parseISO(iso);
    return DAYS_SHORT[d.getUTCDay()] + ' ' + (d.getUTCDate() === 1 ? '1er' : d.getUTCDate()) + ' ' + MONTHS_SHORT[d.getUTCMonth()];
  }

  function seasonMD(year, md) {
    const month = Number(md.slice(0, 2));
    return (month <= 7 ? year + 1 : year) + '-' + md;
  }

  function cupRoundLabels(size) {
    const labels = [];
    let n = size;
    if ((n & (n - 1)) !== 0) {
      labels.push('Tour préliminaire');
      n = pow2floor(n - 1);
    }
    while (n >= 2) {
      labels.push(window.EFM.cups ? window.EFM.cups.labelFor(n) : 'Tour à ' + n + ' équipes');
      n = Math.floor(n / 2);
    }
    return labels;
  }

  function cupRoundDates(year, rounds, finalMD) {
    const templates = {
      3: ['02-13', '04-03', '05-22'],
      4: ['01-09', '02-13', '04-03', '05-22'],
      5: ['11-07', '01-09', '02-13', '04-03', '05-22'],
      6: ['11-07', '12-05', '01-09', '02-13', '04-03', '05-22'],
      7: ['11-07', '12-05', '01-09', '02-13', '03-06', '04-03', '05-22']
    };
    const slots = (templates[rounds] || templates[6].slice(0, Math.max(1, rounds))).slice(0, rounds);
    if (finalMD && slots.length) slots[slots.length - 1] = finalMD;
    return slots.map(md => seasonMD(year, md));
  }

  function buildSeasonCalendar(state, season, rounds) {
    const year = season;
    const next = season + 1;
    const start = addDays(nthWeekday(year, 8, 5, 3), 1);
    const end = lastWeekday(next, 5, 6);

    const breaks = [
      { from: year + '-09-07', to: year + '-09-13', label: 'Trêve internationale' },
      { from: year + '-10-05', to: year + '-10-11', label: 'Trêve internationale' },
      { from: year + '-11-09', to: year + '-11-15', label: 'Trêve internationale' },
      { from: next + '-03-22', to: next + '-03-28', label: 'Trêve internationale' }
    ];
    const winter = { from: year + '-12-21', to: next + '-01-03', label: 'Trêve hivernale' };

    const blocked = iso => breaks.some(b => iso >= b.from && iso <= b.to) || (iso >= winter.from && iso <= winter.to);

    /* Coupe nationale : dates de référence (FA Cup / Coupe de France) */
    const cupSize = state.cup && state.cup.pool ? state.cup.pool.length : 128;
    const cupRounds = Math.max(1, Math.ceil(Math.log2(Math.max(2, cupSize))));
    const cup = cupRoundDates(year, cupRounds, state.cup && state.cup.finalMD);

    const cupDates = new Set(cup);

    /* Samedis disponibles, hors trêves */
    const saturdays = [];
    for (let d = start; d <= end; d = addDays(d, 7)) {
      if (!blocked(d) && !cupDates.has(d)) saturdays.push(d);
    }

    /* Journées de championnat : week-end, quelques journées en semaine */
    const dates = [];
    if (saturdays.length >= rounds) {
      for (let i = 0; i < rounds; i += 1) {
        const idx = rounds === 1 ? 0 : Math.round(i * (saturdays.length - 1) / (rounds - 1));
        dates.push(saturdays[idx]);
      }
    } else {
      const extra = rounds - saturdays.length;
      const step = Math.max(1, Math.floor(saturdays.length / (extra + 1)));
      let used = 0;
      saturdays.forEach((sat, i) => {
        if (used < extra && i > 0 && i % step === 0) {
          dates.push(addDays(sat, -3));
          used += 1;
        }
        dates.push(sat);
      });
      while (dates.length < rounds) dates.push(addDays(dates[dates.length - 1] || end, -4));
    }
    const league = {};
    dates.sort().forEach((d, i) => { league[i + 1] = d; });

    /* Coupes d'Europe : calendrier UEFA 2026-27 */
    const uclMD = ['09-08', '10-13', '10-20', '11-03', '11-24', '12-08', '01-19', '01-27'].map(md => seasonMD(year, md));
    const uelMD = ['09-10', '10-15', '10-22', '11-05', '11-26', '12-10', '01-21', '01-28'].map(md => seasonMD(year, md));
    const uclKO = {
      playoff1: seasonMD(year, '02-16'), playoff2: seasonMD(year, '02-23'),
      r16a: seasonMD(year, '03-09'), r16b: seasonMD(year, '03-16'),
      qfa: seasonMD(year, '04-06'), qfb: seasonMD(year, '04-13'),
      sfa: seasonMD(year, '04-27'), sfb: seasonMD(year, '05-04'),
      final: seasonMD(year, '06-05')
    };
    const uelKO = {
      playoff1: seasonMD(year, '02-18'), playoff2: seasonMD(year, '02-25'),
      r16a: seasonMD(year, '03-11'), r16b: seasonMD(year, '03-18'),
      qfa: seasonMD(year, '04-08'), qfb: seasonMD(year, '04-15'),
      sfa: seasonMD(year, '04-29'), sfb: seasonMD(year, '05-06'),
      final: seasonMD(year, '05-26')
    };

    /* Mercato : fenêtres européennes */
    const england = String(state.leagueId || '').indexOf('en') === 0;
    const summerOpen = england ? year + '-06-15' : year + '-07-01';
    const winterClose = england ? next + '-02-01' : next + '-02-02';
    const windows = [
      { open: summerOpen, close: year + '-09-01', label: 'Mercato d\'été' },
      { open: next + '-01-01', close: winterClose, label: 'Mercato d\'hiver' }
    ];

    const clubContinental = {};
    const continentalDates = {
      caf: { groups: ['02-16', '03-02', '03-16', '03-30', '04-13', '04-27'], ko: ['05-04', '05-07', '05-11', '05-14', '05-18', '05-21', '05-24'] },
      libertadores: { groups: ['02-17', '03-03', '03-17', '03-31', '04-14', '04-28'], ko: ['05-05', '05-08', '05-12', '05-15', '05-19', '05-22', '05-25'] },
      afc: { groups: ['02-15', '03-01', '03-15', '03-29', '04-12', '04-26'], ko: ['05-03', '05-06', '05-10', '05-13', '05-17', '05-20', '05-23'] },
      concacaf: { groups: ['02-18', '03-04', '03-18', '04-01', '04-15', '04-29'], ko: ['05-06', '05-09', '05-13', '05-16', '05-20', '05-23', '05-26'] }
    };
    Object.keys(continentalDates).forEach(kind => {
      const conf = continentalDates[kind];
      const d = conf.ko.map(md => seasonMD(year, md));
      clubContinental[kind] = {
        groups: conf.groups.map(md => seasonMD(year, md)),
        r16a: d[0], r16b: d[1], qfa: d[2], qfb: d[3],
        sfa: d[4], sfb: d[5], final: d[6]
      };
    });

    return {
      season,
      start,
      end,
      league,
      cup,
      cupRounds,
      clubCalendarVersion: 2,
      europe: { ucl: { md: uclMD, ko: uclKO }, uel: { md: uelMD, ko: uelKO } },
      clubContinental,
      supercup: year + '-08-12',
      windows,
      breaks,
      winter
    };
  }

  function ensureCalendar(state) {
    if (!state.calendar || state.calendar.season !== state.season || !state.calendar.clubContinental
      || !state.calendar.clubContinental.caf || !state.calendar.clubContinental.caf.groups
      || (state.calendar.clubCalendarVersion || 1) < 2) {
      state.calendar = buildSeasonCalendar(state, state.season, roundsOf(state));
    }
    return state.calendar;
  }

  function todayISO(state) {
    const cal = ensureCalendar(state);
    return state.date || cal.start;
  }

  function mercatoInfo(state) {
    const cal = ensureCalendar(state);
    const date = todayISO(state);
    for (let i = 0; i < cal.windows.length; i += 1) {
      const w = cal.windows[i];
      if (date >= w.open && date <= w.close) {
        return { open: true, label: w.label, openDate: w.open, closeDate: w.close, days: daysBetween(date, w.close) };
      }
      if (date < w.open) {
        return { open: false, label: w.label, openDate: w.open, closeDate: w.close, days: daysBetween(date, w.open) };
      }
    }
    /* Après la dernière fenêtre : on annonce le mercato d'été suivant */
    const nextYear = cal.season + 1;
    const england = String(state.leagueId || '').indexOf('en') === 0;
    const nextOpen = england ? nextYear + '-06-15' : nextYear + '-07-01';
    return {
      open: false,
      label: 'Mercato d\'été',
      openDate: nextOpen,
      closeDate: nextYear + '-09-01',
      days: daysBetween(date, nextOpen)
    };
  }

  function isMercatoOpen(state) {
    return mercatoInfo(state).open;
  }

  function touchDate(state, iso) {
    if (!iso) return;
    const before = state.date;
    state.date = maxISO(before, iso);
    if (!before || before === state.date) return;
    if (!state.__lastFinanceMonth) state.__lastFinanceMonth = before.slice(0, 7);
    let financeMonth = state.__lastFinanceMonth;
    let financeGuard = 0;
    while (financeMonth < state.date.slice(0, 7) && financeGuard++ < 24) {
      financeMonth = addMonthKey(financeMonth);
      applyMonthlyFinances(state, financeMonth);
    }
    state.__lastFinanceMonth = financeMonth;
    if (!state.lastTrainingDate) state.lastTrainingDate = before;
    let trainDate = state.lastTrainingDate;
    let trainGuard = 0;
    while (daysBetween(trainDate, state.date) >= FL.TRAINING_INTERVAL_DAYS && trainGuard++ < 36) {
      trainDate = addDays(trainDate, FL.TRAINING_INTERVAL_DAYS);
      runMonthlyTraining(state, FL.TRAINING_INTERVAL_DAYS, trainDate);
    }
    state.lastTrainingDate = trainDate;
    tickInjuries(state);
    tickMorale(state);
    checkStructureIntegrity(state);
    const cal = ensureCalendar(state);
    cal.windows.forEach(w => {
      if (before < w.open && state.date >= w.open) {
        runAiTransfers(state);
        state.market = generateMarket(state);
        addNews(state, w.label + ' : ouverture',
          'Le ' + w.label.toLowerCase() + ' est ouvert jusqu\'au ' + fmtDateLong(w.close) + '. ' + state.market.length + ' joueurs sont disponibles.', 'good');
      }
      if (before <= w.close && state.date > w.close) {
        addNews(state, w.label + ' : fermeture',
          'Les transferts sont bloqués jusqu\'à la prochaine fenêtre de transferts.', 'info');
      }
    });

    /* Cadence quotidienne FootLord : on simule chaque jour traversé, même
       quand le joueur avance de plusieurs semaines d'un coup. */
    const offerCal = ensureCalendar(state);
    let offerDay = maxISO(state.__lastOfferTick || before || state.date, before || state.date);
    if (offerDay < state.date) {
      let guard = 0;
      while (offerDay < state.date && guard++ < 800) {
        offerDay = addDays(offerDay, 1);
        const win = (offerCal.windows || []).find(w => offerDay >= w.open && offerDay <= w.close);
        if (win) {
          generateIncomingOffers(state, { label: win.label, open: win.open, close: win.close }, 0, { daily: true, date: offerDay });
        }
      }
    }
    state.__lastOfferTick = state.date;
    maybeManagerOffer(state);

    processOffers(state);
    if (!state.__simulatingCups) simulateCups(state);
    simulateClubContinentals(state);
    simulateNationalTournaments(state);
  }

  function ensurePreseasonFriendlies(state) {
    if (!state || state.seasonOver) return;
    if (state.friendliesSeason === state.season && Array.isArray(state.friendlies)) return;
    /* Les sauvegardes déjà lancées ne reçoivent pas d'amicaux rétroactifs. */
    if ((state.round || 0) > 0) {
      state.friendliesSeason = state.season;
      if (!Array.isArray(state.friendlies)) state.friendlies = [];
      return;
    }
    const club = clubOf(state);
    if (!club) return;
    const pool = D.CLUBS
      .filter(c => c.id !== state.clubId)
      .sort((a, b) => Math.abs((a.rating || 60) - (club.rating || 60)) - Math.abs((b.rating || 60) - (club.rating || 60)))
      .slice(0, 14)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const dates = [
      state.season + '-07-12',
      state.season + '-07-19',
      state.season + '-07-26'
    ];
    state.friendlies = pool.map((opp, i) => ({
      id: 'fr-' + state.season + '-' + i,
      date: dates[i],
      home: i % 2 === 0 ? state.clubId : opp.id,
      away: i % 2 === 0 ? opp.id : state.clubId,
      played: false,
      hg: 0,
      ag: 0
    }));
    state.friendliesSeason = state.season;
  }

  function rerollFriendly(state, id) {
    ensurePreseasonFriendlies(state);
    const f = (state.friendlies || []).find(x => x.id === id);
    if (!f) return { error: 'Match amical introuvable.' };
    if (f.played) return { error: 'Ce match amical est déjà joué.' };
    const club = clubOf(state);
    const currentOpp = f.home === state.clubId ? f.away : f.home;
    const pool = D.CLUBS
      .filter(c => c.id !== state.clubId && c.id !== currentOpp)
      .sort((a, b) => Math.abs((a.rating || 60) - (club.rating || 60)) - Math.abs((b.rating || 60) - (club.rating || 60)))
      .slice(0, 24);
    const opp = pool[Math.floor(Math.random() * pool.length)];
    if (!opp) return { error: 'Aucun adversaire disponible.' };
    if (f.home === state.clubId) f.away = opp.id;
    else f.home = opp.id;
    f.played = false;
    f.hg = 0;
    f.ag = 0;
    state.updatedAt = Date.now();
    return { ok: true, friendly: f, opponent: opp };
  }

  function playFriendly(state, id) {
    ensurePreseasonFriendlies(state);
    const f = (state.friendlies || []).find(x => x.id === id);
    if (!f) return { error: 'Match amical introuvable.' };
    if (f.played) return { error: 'Ce match amical est déjà joué.' };
    if (f.date && todayISO(state) < f.date) {
      return { error: 'Ce match amical est prévu le ' + fmtDateLong(f.date) + '.' };
    }
    const userHome = f.home === state.clubId;
    ensureLineup(state, 'friendly');
    const result = simulateMatch(state, f.home, f.away, 'friendly');
    processInjuriesForResult(state, result);
    f.hg = result.hg;
    f.ag = result.ag;
    f.played = true;
    const users = squadOf(state);
    users.forEach(p => {
      p.fitness = clamp((p.fitness || 90) - 5, 30, 100);
      p.form = clamp((p.form || 60) + 1, 20, 96);
      p.morale = clamp((p.morale || 65) + 1, 20, 99);
    });
    const opp = D.findClub(userHome ? f.away : f.home);
    addNews(state, 'Match amical : ' + result.hg + '-' + result.ag,
      'Votre équipe a affronté ' + (opp ? opp.name : 'un adversaire') + ' en préparation. ' +
      (result.hg === result.ag ? 'Match nul.' : (userHome ? result.hg > result.ag : result.ag > result.hg) ? 'Victoire.' : 'Défaite.') +
      ' Les automatismes montent avant la reprise.', 'info');
    state.updatedAt = Date.now();
    return {
      fixture: { home: f.home, away: f.away, round: 0, friendly: true, id: f.id, date: f.date },
      result,
      userHome,
      friendly: true
    };
  }

  function calendarEvents(state) {
    const cal = ensureCalendar(state);
    const today = todayISO(state);
    const events = [];
    const rounds = roundsOf(state);

    for (let r = 1; r <= rounds; r += 1) {
      const fx = state.fixtures.find(f => f.round === r && (f.home === state.clubId || f.away === state.clubId));
      let detail = 'Championnat';
      if (fx) {
        const oppId = fx.home === state.clubId ? fx.away : fx.home;
        const opp = D.findClub ? D.findClub(oppId) : D.CLUB_BY_ID[oppId];
        detail = (fx.home === state.clubId ? 'vs ' : '@ ') + (opp ? opp.name : oppId);
      }
      events.push({ date: cal.league[r], type: 'league', label: 'Journée ' + r, detail, played: !!(fx && fx.played), round: r, mine: true });
    }

    if (state.cup && cal.cup) {
      const labels = cupRoundLabels(state.cup.pool.length);
      cal.cup.forEach((date, i) => {
        events.push({
          date,
          type: 'cup',
          label: state.cup.name,
          detail: labels[i] || ('Tour ' + (i + 1)),
          played: i < state.cup.roundIndex,
          mine: !state.cup.userOut,
          note: state.cup.userOut ? 'Éliminé' : ''
        });
      });
    }

    const comps = [
      ['ucl', state.europe, 'Ligue des champions'],
      ['uel', state.europa, 'Ligue Europa']
    ];
    comps.forEach(entry => {
      const kind = entry[0];
      const comp = entry[1];
      const name = entry[2];
      if (!comp || !cal.europe[kind]) return;
      const inComp = comp.teams.indexOf(state.clubId) >= 0;
      const note = !inComp ? 'Non qualifié' : comp.userOut ? 'Éliminé' : '';
      const mine = inComp && !comp.userOut;
      cal.europe[kind].md.forEach((date, i) => {
        events.push({ date, type: kind, label: name, detail: 'Phase de ligue · Journée ' + (i + 1), played: comp.matchday > i, mine, note });
      });
      const ko = cal.europe[kind].ko;
      const stages = [
        ['playoff1', 'Barrages · aller'], ['playoff2', 'Barrages · retour'],
        ['r16a', '1/8 de finale · aller'], ['r16b', '1/8 de finale · retour'],
        ['qfa', 'Quarts · aller'], ['qfb', 'Quarts · retour'],
        ['sfa', 'Demi-finales · aller'], ['sfb', 'Demi-finales · retour'],
        ['final', 'Finale']
      ];
      stages.forEach(stage => {
        events.push({
          date: ko[stage[0]],
          type: kind,
          label: name,
          detail: stage[1],
          played: comp.stage === 'done' && stage[0] === 'final',
          mine,
          note
        });
      });
    });

    Object.keys(CLUB_CONTINENTALS).forEach(kind => {
      const comp = state[kind];
      const dates = (cal.clubContinental || {})[kind];
      if (!comp || !dates) return;
      const inComp = comp.teams.indexOf(state.clubId) >= 0;
      const note = !inComp ? 'Non qualifié' : comp.userOut ? 'Éliminé' : '';
      const mine = inComp && !comp.userOut;
      const groupDates = dates.groups || [];
      groupDates.forEach((date, i) => {
        events.push({
          date,
          type: kind,
          label: CLUB_CONTINENTALS[kind].name,
          detail: 'Phase de groupes · Journée ' + (i + 1),
          played: (comp.matchday || 0) > i,
          mine,
          note
        });
      });
      const stageOrder = ['r16', 'qf', 'sf', 'final'];
      const current = comp.stage === 'done' ? 4 : stageOrder.indexOf(comp.stage);
      const stages = [
        ['r16a', '1/8 de finale · aller', 0], ['r16b', '1/8 de finale · retour', 0],
        ['qfa', 'Quarts · aller', 1], ['qfb', 'Quarts · retour', 1],
        ['sfa', 'Demi-finales · aller', 2], ['sfb', 'Demi-finales · retour', 2],
        ['final', 'Finale', 3]
      ];
      stages.forEach(stage => {
        events.push({
          date: dates[stage[0]],
          type: kind,
          label: CLUB_CONTINENTALS[kind].name,
          detail: stage[1],
          played: comp.stage === 'done' || current > stage[2],
          mine,
          note
        });
      });
    });

    [['afcon', 'afcon'], ['copa', 'copa'], ['asian', 'asianCup'], ['euro', 'euro'], ['wc', 'worldCup']].forEach(([kind, key]) => {
      const comp = state[key];
      if (!comp || !comp.active || !comp.dates) return;
      (comp.dates.groups || []).forEach((date, i) => {
        events.push({
          date,
          type: 'national',
          label: comp.name,
          detail: 'Phase de groupes · Journée ' + (i + 1),
          played: (comp.matchday || 0) > i,
          mine: false,
          note: 'Sélections'
        });
      });
      const stageList = comp.firstStage === 'r32'
        ? [['r32', '16es de finale'], ['r16', '8es de finale'], ['qf', 'Quarts de finale'], ['sf', 'Demi-finales'], ['final', 'Finale']]
        : comp.firstStage === 'r16'
          ? [['r16', '8es de finale'], ['qf', 'Quarts de finale'], ['sf', 'Demi-finales'], ['final', 'Finale']]
          : [['qf', 'Quarts de finale'], ['sf', 'Demi-finales'], ['final', 'Finale']];
      stageList.forEach(([stage, label]) => {
        if (!comp.dates[stage]) return;
        events.push({
          date: comp.dates[stage],
          type: 'national',
          label: comp.name,
          detail: label,
          played: comp.stage === 'done',
          mine: false,
          note: 'Sélections'
        });
      });
    });

    Object.values(state.cups || {}).filter(cup => cup.kind === 'league').forEach(cup => {
      const labels = cupRoundLabels(cup.initialSize || cup.pool.length);
      cup.dates.forEach((date, i) => {
        events.push({
          date,
          type: 'cup',
          label: cup.name,
          detail: labels[i] || ('Tour ' + (i + 1)),
          played: i < cup.roundIndex,
          mine: !!cup.manual && !cup.userOut,
          note: cup.manual && cup.userOut ? 'Éliminé' : ''
        });
      });
    });

    events.push({
      date: cal.supercup,
      type: 'supercup',
      label: 'Supercoupe UEFA',
      detail: state.supercup ? 'Jouée' : 'À venir',
      played: !!state.supercup,
      mine: !!state.supercup && (state.supercup.home === state.clubId || state.supercup.away === state.clubId)
    });

    /* Une offre ne se voit dans le calendrier qu'une fois arrivée. Avant sa
       date, elle n'existe pas pour le joueur : aucun nom ni montant n'est
       annoncé à l'avance. */
    (state.offers || []).filter(o => o.status === 'pending' && o.date <= today && (!o.expire || o.expire >= today)).forEach(o => {
      events.push({
        date: o.date,
        type: 'offer',
        label: 'Offre',
        detail: '',
        offerId: o.id,
        played: false,
        mine: true
      });
    });

    cal.windows.forEach(w => {
      events.push({ date: w.open, type: 'mercato', label: w.label, detail: 'Ouverture des transferts', played: today >= w.open });
      events.push({ date: w.close, type: 'mercato', label: w.label, detail: 'Fermeture des transferts', played: today > w.close });
    });

    cal.breaks.forEach(b => {
      events.push({ date: b.from, type: 'break', label: b.label, detail: 'Du ' + fmtDateShort(b.from) + ' au ' + fmtDateShort(b.to), played: today > b.to });
    });

    (state.friendlies || []).forEach(f => {
      const userHome = f.home === state.clubId;
      const oppId = userHome ? f.away : f.home;
      const opp = D.findClub ? D.findClub(oppId) : D.CLUB_BY_ID[oppId];
      events.push({
        date: f.date,
        type: 'friendly',
        label: 'Match amical',
        detail: (userHome ? 'vs ' : '@ ') + (opp ? opp.name : oppId),
        played: !!f.played,
        mine: true,
        friendlyId: f.id
      });
    });

    return events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  function leagueDue(state) {
    if (!state || state.seasonOver) return false;
    const roundDate = ensureCalendar(state).league[state.round + 1];
    return !roundDate || todayISO(state) >= roundDate;
  }

  /* Match de l'utilisateur réellement dû aujourd'hui, toutes compétitions
     confondues. Évite que Continuer saute une coupe ou une coupe d'Europe. */
  function dueMatchInfo(state) {
    if (!state || state.seasonOver) return null;
    const today = todayISO(state);
    const list = [];
    const add = (info) => {
      if (!info) return;
      if (info.date && info.date > today) return;
      list.push(info);
    };

    (state.friendlies || []).forEach(f => {
      if (f.played || (f.date && f.date > today)) return;
      add({
        kind: 'friendly', friendlyId: f.id, date: f.date,
        label: 'Match amical · Préparation',
        short: 'Jouer l\'amical',
        home: f.home, away: f.away
      });
    });

    const leagueFx = userFixtureForRound(state, state.round + 1);
    const leagueDate = ensureCalendar(state).league[state.round + 1];
    if (leagueFx && !leagueFx.played && (!leagueDate || today >= leagueDate)) {
      add({
        kind: 'league', date: leagueDate,
        label: 'Championnat · Journée ' + (state.round + 1),
        short: 'Jouer la journée',
        home: leagueFx.home, away: leagueFx.away
      });
    }

    Object.values(state.cups || {}).forEach(cup => {
      if (!cup || !cup.manual || cup.winner || cup.userOut) return;
      const meta = cupMetaFor(state, cup);
      if (!meta || !meta.due) return;
      const tie = cupUserTieFor(state, cup);
      if (!tie || tie.type !== 'match') return;
      add({
        kind: 'cup', cupId: cup.id, date: meta.date,
        label: cup.name + ' · ' + meta.label,
        short: 'Jouer la coupe',
        home: tie.home, away: tie.away
      });
    });

    [['ucl', state.europe, 'Ligue des champions'], ['uel', state.europa, 'Ligue Europa']].forEach(pair => {
      const kind = pair[0];
      const comp = pair[1];
      const name = pair[2];
      if (!comp || comp.stage === 'done' || comp.userOut) return;
      if (comp.teams.indexOf(state.clubId) < 0) return;
      const meta = compMeta(state, comp);
      if (!meta || !meta.due) return;
      const m = compUserMatch(state, comp);
      if (!m || m.type !== 'match') return;
      add({
        kind, date: meta.date, label: name + ' · ' + meta.label,
        short: 'Jouer ' + (kind === 'ucl' ? 'la LDC' : 'l\'Europa'),
        home: m.home, away: m.away
      });
    });

    Object.keys(CLUB_CONTINENTALS).forEach(kind => {
      const comp = state[kind];
      if (!comp || comp.stage === 'done' || comp.userOut) return;
      if (comp.teams.indexOf(state.clubId) < 0) return;
      const meta = clubContinentalMetaFor(state, kind);
      if (!meta || !meta.due) return;
      const tie = clubContinentalUserTie(state, kind);
      const home = tie && (tie.home || tie.a);
      const away = tie && (tie.away || tie.b);
      if (!home || !away) return;
      add({
        kind: 'continental', compKind: kind, date: meta.date,
        label: CLUB_CONTINENTALS[kind].name + ' · ' + meta.label,
        short: 'Jouer le match',
        home, away
      });
    });

    list.sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (a.kind === 'league' ? -1 : 1));
    return list[0] || null;
  }

  function nextStopDate(state) {
    const today = todayISO(state);
    const cal = ensureCalendar(state);
    const dates = [];

    /* Comme FootLord, l'avancement s'arrête aux ouvertures et fermetures
       du mercato pour ne pas les manquer. */
    (cal.windows || []).forEach(w => {
      if (w.open > today) dates.push(w.open);
      if (w.close > today) dates.push(w.close);
    });

    (state.friendlies || []).forEach(f => {
      if (!f.played && f.date > today) dates.push(f.date);
    });

    if (!state.seasonOver && state.round + 1 <= roundsOf(state)) {
      dates.push(cal.league[state.round + 1]);
    }

    const cups = state.cups ? Object.values(state.cups) : (state.cup ? [state.cup] : []);
    cups.forEach(cup => {
      if (!cup.manual || cup.winner || cup.userOut) return;
      const date = (cup.dates || cal.cup)[cup.roundIndex];
      if (date) dates.push(date);
    });

    [['ucl', state.europe], ['uel', state.europa]].forEach(pair => {
      const kind = pair[0];
      const comp = pair[1];
      if (!comp || comp.stage === 'done' || comp.userOut) return;
      if (comp.teams.indexOf(state.clubId) < 0) return;
      if (comp.stage === 'league') {
        dates.push(cal.europe[kind].md[comp.matchday]);
      } else if (comp.knockout) {
        const keys = { playoff: 'playoff2', r16: 'r16b', qf: 'qfb', sf: 'sfb', final: 'final' };
        const key = keys[comp.knockout.stage];
        if (key) dates.push(cal.europe[kind].ko[key]);
      }
    });

    Object.keys(CLUB_CONTINENTALS).forEach(kind => {
      const comp = state[kind];
      const datesConf = (cal.clubContinental || {})[kind];
      if (!comp || !datesConf || comp.stage === 'done' || comp.userOut) return;
      if (comp.teams.indexOf(state.clubId) < 0) return;
      if (comp.stage === 'groups') {
        const date = (datesConf.groups || [])[comp.matchday || 0];
        if (date) dates.push(date);
        return;
      }
      const key = { r16: 'r16b', qf: 'qfb', sf: 'sfb', final: 'final' }[comp.stage];
      if (key && datesConf[key]) dates.push(datesConf[key]);
    });

    [['afcon', 'afcon'], ['copa', 'copa'], ['asian', 'asianCup'], ['euro', 'euro'], ['wc', 'worldCup']].forEach(([kind, key]) => {
      const comp = state[key];
      if (!comp || !comp.active || !comp.dates) return;
      (comp.dates.groups || []).forEach(date => dates.push(date));
      Object.keys(comp.dates).forEach(stage => {
        if (stage !== 'groups' && comp.dates[stage]) dates.push(comp.dates[stage]);
      });
    });

    cal.windows.forEach(w => {
      dates.push(w.open);
      dates.push(w.close);
    });

    const future = dates.filter(d => d && d > today).sort();
    const stepAhead = addDays(today, 4);
    if (stepAhead && (future.length === 0 || stepAhead < future[0])) return stepAhead;
    return future[0] || null;
  }

  function advanceTo(state, iso) {
    if (!iso) return;
    touchDate(state, iso);
    state.updatedAt = Date.now();
  }

  function nextEvent(state) {
    const today = todayISO(state);
    return calendarEvents(state).find(e => !e.played && e.date >= today && e.type !== 'mercato' && e.type !== 'break' && e.mine !== false) || null;
  }

  /* ── Carrière du manager : contrat, confiance, limogeage ── */
  const MANAGER_SACK_THRESHOLD = 50;
  const MANAGER_RENEW_CONFIDENCE = 70;
  const MANAGER_MIN_MATCHES = 3;
  const MANAGER_MIN_DAYS = 30;

  function managerSkillBase(state) {
    const club = clubOf(state);
    const rating = club ? Number(club.rating) || 65 : 65;
    const bonus = Math.round(((Number(state.reputation) || rating) - rating) * 0.25);
    return clamp(rating + bonus, 25, 95);
  }

  function ensureManagerCareer(state) {
    if (!state) return null;
    if (!state.managerCareer || typeof state.managerCareer !== 'object') {
      state.managerCareer = {
        seasons: 2,
        startSeason: state.season,
        endSeason: state.season + 1,
        skill: managerSkillBase(state),
        status: 'active',
        offers: [],
        history: [],
        joinedDate: state.date || todayISO(state),
        graceUntil: (state.round || 0) + 5,
        lastOfferDate: null
      };
    }
    const mc = state.managerCareer;
    if (!Array.isArray(mc.offers)) mc.offers = [];
    if (!Array.isArray(mc.history)) mc.history = [];
    if (!mc.skill) mc.skill = managerSkillBase(state);
    if (!mc.status) mc.status = 'active';
    if (!mc.startSeason) mc.startSeason = state.season;
    if (!mc.joinedDate) mc.joinedDate = state.date || todayISO(state);
    if (mc.graceUntil == null) mc.graceUntil = (state.round || 0) + 5;
    mc.seasons = Math.max(1, Math.min(3, Number(mc.seasons) || 2));
    if (!mc.endSeason) mc.endSeason = mc.startSeason + mc.seasons - 1;
    return mc;
  }

  /* Score de l'objectif : FootLord pondère les objectifs du conseil.
     Ici on combine la confiance du conseil et l'écart au classement visé. */
  function managerObjectiveScore(state) {
    const row = userRow(state);
    if (!row || !state.objective || !row.mp) return 65;
    const gap = Number(state.objective.target) - row.pos;
    return clamp(65 + gap * 2.4, 8, 96);
  }

  function managerConfidence(state) {
    if (!state) return 60;
    const board = clamp(Number(state.board) || 60, 0, 100);
    const obj = managerObjectiveScore(state);
    return clamp(Math.round(board * 0.6 + obj * 0.4), 1, 99);
  }

  function managerContractInfo(state) {
    const mc = ensureManagerCareer(state);
    if (!mc) return null;
    return {
      seasons: mc.seasons,
      startSeason: mc.startSeason,
      endSeason: mc.endSeason,
      seasonsLeft: Math.max(0, mc.endSeason - state.season + 1),
      status: mc.status,
      confidence: managerConfidence(state),
      skill: mc.skill
    };
  }

  function seasonDaysLeft(state) {
    const cal = ensureCalendar(state);
    const end = cal && cal.end ? cal.end : (Number(state.season) + 1) + '-06-30';
    return daysBetween(todayISO(state), end);
  }

  function userMatchesLeft(state) {
    return Math.max(0, roundsOf(state) - (state.round || 0));
  }

  function sackAllowed(state) {
    const mc = ensureManagerCareer(state);
    if (!mc || mc.status !== 'active') return false;
    if (state.seasonOver) return false;
    if ((state.round || 0) < (Number(mc.graceUntil) || 0)) return false;
    if (Number(state.stats && state.stats.played) < 5) return false;
    if (managerConfidence(state) > MANAGER_SACK_THRESHOLD) return false;
    if (userMatchesLeft(state) < MANAGER_MIN_MATCHES) return false;
    if (seasonDaysLeft(state) < MANAGER_MIN_DAYS) return false;
    return true;
  }

  /* Appelé à chaque avancement : le conseil peut limoger le manager,
     exactement comme la vérification de confiance de FootLord. */
  function checkManagerStatus(state) {
    const mc = ensureManagerCareer(state);
    if (!mc || mc.status !== 'active') return null;
    if (!sackAllowed(state)) return null;
    mc.status = 'sacked';
    mc.sackedAt = todayISO(state);
    mc.offers = [];
    state.board = clamp((Number(state.board) || 60) - 6, 5, 99);
    const club = clubOf(state);
    addNews(state, 'Vous êtes limogé',
      'Le conseil d\'administration de ' + (club ? club.name : 'votre club') +
      ' met fin à votre contrat après une série de résultats insuffisants. Votre agent vous cherche un nouveau banc.',
      'bad');
    generateManagerOffers(state, 'sacked');
    state.updatedAt = Date.now();
    return { status: 'sacked', confidence: managerConfidence(state) };
  }

  function managerOfferPool(state) {
    const out = [];
    const seen = new Set();
    const counts = {};
    (state.players || []).forEach(p => { counts[p.clubId] = (counts[p.clubId] || 0) + 1; });
    D.LEAGUES.forEach(league => {
      if (!league || !Array.isArray(league.clubs)) return;
      if (Number(league.division) > 2) return;
      league.clubs.forEach(club => {
        if (!club || !club.id || seen.has(club.id)) return;
        if (club.id === state.clubId) return;
        if (!club.rating) return;
        /* Un effectif partiel rendrait le club injouable : on garde les
           clubs sans joueurs (effectif généré à la signature) ou complets. */
        const count = Number(counts[club.id] || 0);
        if (count > 0 && count < 18) return;
        seen.add(club.id);
        out.push({ club, league });
      });
    });
    return out;
  }

  function managerOfferSeasons(skill, club) {
    const gap = Number(skill) - (Number(club.rating) || 60);
    if (gap >= 5) return 3;
    if (gap >= -5) return 2;
    return 1;
  }

  function managerOfferBudget(club) {
    return Number(club.budget) || Math.round((2000000 + (Number(club.rating) || 60) * 420000) / 100000) * 100000;
  }

  function generateManagerOffers(state, reason) {
    const mc = ensureManagerCareer(state);
    if (!mc) return [];
    const skill = Number(mc.skill) || 65;
    const today = todayISO(state);
    const pool = managerOfferPool(state);

    const window = [];
    const lower = [];
    pool.forEach(item => {
      const rating = Number(item.club.rating) || 60;
      if (Math.abs(rating - skill) <= 8) window.push(item);
      if (rating < skill - 5) lower.push(item);
    });

    let spread = 8;
    while (window.length < 4 && spread < 45) {
      spread += 3;
      pool.forEach(item => {
        const rating = Number(item.club.rating) || 60;
        if (Math.abs(rating - skill) <= spread && window.indexOf(item) < 0) window.push(item);
      });
    }

    const take = (list, count) => {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
      }
      return copy.slice(0, count);
    };

    const picked = [];
    take(window, 4).forEach(item => picked.push(item));
    lower.sort((a, b) => (b.club.rating || 0) - (a.club.rating || 0));
    take(lower, 2).forEach(item => {
      if (picked.indexOf(item) < 0) picked.push(item);
    });

    const offers = [];
    picked.slice(0, 6).forEach(item => {
      const seasons = managerOfferSeasons(skill, item.club);
      offers.push({
        id: 'mo-' + item.club.id + '-' + uid(),
        clubId: item.club.id,
        leagueId: item.league.id,
        leagueName: item.league.name,
        seasons,
        budget: managerOfferBudget(item.club),
        objective: objectiveFor(item.club).label,
        date: today,
        expire: addDays(today, 21),
        reason: reason || 'offer',
        status: 'pending'
      });
    });

    /* Un manager encore en poste peut se voir proposer une prolongation. */
    if (reason === 'offer' && managerConfidence(state) >= MANAGER_RENEW_CONFIDENCE) {
      const club = clubOf(state);
      if (club && offers.length < 6) {
        offers.push({
          id: 'mo-renew-' + club.id + '-' + uid(),
          clubId: club.id,
          leagueId: state.leagueId,
          leagueName: state.leagueName,
          seasons: 2,
          budget: Number(state.budget) || 0,
          objective: state.objective ? state.objective.label : 'Maintien',
          date: today,
          expire: addDays(today, 21),
          reason: 'renew',
          status: 'pending'
        });
      }
    }

    mc.offers = offers;
    mc.lastOfferDate = today;
    mc.status = mc.status === 'active' ? 'active' : mc.status;
    return offers;
  }

  function pendingManagerOffers(state) {
    const mc = ensureManagerCareer(state);
    if (!mc) return [];
    const today = todayISO(state);
    mc.offers = (mc.offers || []).filter(o => o.status === 'pending' && (!o.expire || o.expire >= today));
    return mc.offers;
  }

  function acceptManagerOffer(state, offerId) {
    const mc = ensureManagerCareer(state);
    const offer = (mc.offers || []).find(o => o.id === offerId && o.status === 'pending');
    if (!offer) return { error: 'Cette offre n\'est plus valable.' };
    if (offer.clubId === state.clubId) {
      mc.seasons = Number(offer.seasons) || 2;
      mc.startSeason = state.season;
      mc.endSeason = state.season + mc.seasons - 1;
      mc.status = 'active';
      mc.offers = [];
      addNews(state, 'Contrat prolongé',
        'Vous prolongez votre contrat à ' + (clubOf(state) ? clubOf(state).name : 'votre club') +
        ' pour ' + mc.seasons + ' saison' + (mc.seasons > 1 ? 's' : '') + '.', 'good');
      state.updatedAt = Date.now();
      return { ok: true, renewed: true, seasons: mc.seasons };
    }
    return switchUserClub(state, offer.clubId, offer.seasons, offer.id);
  }

  function switchUserClub(state, clubId, seasons, offerId) {
    const found = findClubAnywhere(clubId);
    if (!found) return { error: 'Club introuvable.' };
    const club = found.club;
    const league = found.league;
    const mc = ensureManagerCareer(state);
    const oldClub = clubOf(state);
    const oldClubId = state.clubId;
    const today = todayISO(state);

    /* Changement de championnat : on recharge le contexte de la ligue. */
    if (state.leagueId !== league.id) {
      D.setActiveLeague(league.id);
      state.leagueId = league.id;
      state.leagueName = league.name;
      state.rounds = roundsFor(league.clubs.length);
      state.divisionsCountry = league.country;
      state.divisions = {};
      D.LEAGUES.filter(l => l.country === league.country).forEach(l => {
        state.divisions[l.id] = l.clubs.map(c => c.id);
      });
      state.splitPhase = (league.format || '') === 'apertura_clausura' ? 'apertura' : null;
    }

    state.clubId = club.id;
    state.objective = objectiveFor(club);
    state.reputation = Number(club.rating) || state.reputation || 70;
    state.budget = managerOfferBudget(club);
    state.ticketPrice = Number(club.ticket) || state.ticketPrice || 20;
    state.morale = 66;
    state.board = 62;
    state.bankLoan = null;

    /* Effectif du nouveau club : on génère l'effectif s'il n'existe pas. */
    const hasSquad = state.players.some(p => p.clubId === club.id);
    if (!hasSquad) {
      const usedNames = new Set(state.players.map(p => p.name));
      const seed = ((Number(state.season) || 2026) * 3571 + club.id.length * 977 + club.id.charCodeAt(0) * 31) >>> 0;
      state.players.push(...D.buildSquad(club, seed, usedNames));
    }

    ensurePlayerMarketFields(state);
    state.fixtures = buildFixtures(D.CLUBS.map(c => c.id), 2026 + (Number(state.season) || 0));
    state.calendar = buildSeasonCalendar(state, state.season, roundsOf(state));

    let roundsDone = 0;
    Object.keys(state.calendar.league || {}).forEach(roundNo => {
      const date = state.calendar.league[roundNo];
      if (date && date < today) roundsDone = Math.max(roundsDone, Number(roundNo));
    });
    state.round = Math.min(roundsDone, roundsOf(state));
    state.seasonOver = state.round >= roundsOf(state);
    state.fixtures.forEach(f => {
      if (f.round <= state.round) {
        const q = quickResult(state, f.home, f.away, false);
        f.hg = q.hg;
        f.ag = q.ag;
        f.played = true;
      }
    });

    state.stats = { played: 0, wins: 0, draws: 0, losses: 0, gf: 0, ga: 0, points: 0 };
    state.fixtures.filter(f => f.played && (f.home === club.id || f.away === club.id)).forEach(f => {
      const home = f.home === club.id;
      const gf = home ? f.hg : f.ag;
      const ga = home ? f.ag : f.hg;
      state.stats.played += 1;
      state.stats.gf += gf;
      state.stats.ga += ga;
      if (gf > ga) { state.stats.wins += 1; state.stats.points += 3; }
      else if (gf < ga) { state.stats.losses += 1; }
      else { state.stats.draws += 1; state.stats.points += 1; }
    });

    /* Nouvelles compétitions pour le nouveau club, puis rattrapage des
       tours déjà passés pour ne pas empiler les matchs en retard. */
    state.cups = createAllCups(state);
    state.cup = state.cups[userCupId(state)] || createCup(state);
    state.europe = createEurope(state);
    state.europa = createEuropa(state);
    initContinentalState(state);
    state.caf = createClubContinental(state, 'caf');
    state.libertadores = createClubContinental(state, 'libertadores');
    state.afc = createClubContinental(state, 'afc');
    state.concacaf = createClubContinental(state, 'concacaf');
    fastForwardCompetitionsToDate(state, today);

    state.friendlies = [];
    state.friendliesSeason = state.season;
    state.offers = [];
    state.lastResult = null;
    state.lineup = autoLineup(state);
    state.captain = pickCaptain(state);
    state.bench = autoBench(state, 7);
    state.market = generateMarket(state);
    ensureWageBudget(state);

    /* Le nouveau club a ses propres installations, son staff et ses sponsors. */
    state.structures = null;
    state.structuresVersion = 0;
    state.facilities = { stade: 1, entrainement: 1, formation: 1, medical: 1, boutique: 1, media: 1 };
    ensureStructures(state);
    state.staff = null;
    state.staffMarket = null;
    state.staffMarketSeason = null;
    ensureStaffState(state);
    state.academyCandidates = [];
    state.academyInitialized = true;
    initUserAcademy(state);
    state.sponsors = {};
    state.clubSponsors = {};
    state.sponsor = null;
    state.sponsorOffers = [];
    state.sponsorCycle = state.season;
    state.sponsorOfferVersion = 3;
    state.sponsorOffers = generateSponsorOffers(state);
    generateClubSponsors(state);
    syncSponsorMail(state);

    mc.seasons = Math.max(1, Math.min(3, Number(seasons) || managerOfferSeasons(mc.skill, club)));
    mc.startSeason = state.season;
    mc.endSeason = state.season + mc.seasons - 1;
    mc.status = 'active';
    mc.offers = [];
    mc.sackedAt = null;
    mc.resignedAt = null;
    mc.joinedDate = today;
    mc.graceUntil = (state.round || 0) + 5;
    mc.skill = clamp(Math.round((Number(mc.skill) || 65) * 0.75 + (Number(club.rating) || 65) * 0.25), 20, 95);
    mc.history = mc.history || [];
    mc.history.push({
      date: today,
      season: state.season,
      fromId: oldClubId,
      fromName: oldClub ? oldClub.name : '',
      toId: club.id,
      toName: club.name
    });
    if (mc.history.length > 24) mc.history = mc.history.slice(-24);

    addNews(state, 'Nouveau club : ' + club.name,
      'Vous prenez les rênes de ' + club.name + ' (' + league.name + ') pour ' +
      mc.seasons + ' saison' + (mc.seasons > 1 ? 's' : '') + '. Objectif : ' +
      state.objective.text.toLowerCase(), 'good');
    state.updatedAt = Date.now();
    return { ok: true, clubId: club.id, clubName: club.name, leagueName: league.name, seasons: mc.seasons };
  }

  function fastForwardCompetitionsToDate(state, today) {
    let guard = 0;
    let changed = true;
    while (changed && guard++ < 40) {
      changed = false;
      Object.values(state.cups || {}).forEach(cup => {
        if (!cup || cup.winner) return;
        const meta = cupMetaFor(state, cup);
        if (!meta || !meta.due) return;
        if (meta.date && meta.date >= today) return;
        playCupRoundFor(state, cup, true);
        changed = true;
      });
      [['ucl', state.europe], ['uel', state.europa]].forEach(pair => {
        const comp = pair[1];
        if (!comp || comp.stage === 'done') return;
        const meta = compMeta(state, comp);
        if (!meta || !meta.due) return;
        if (meta.date && meta.date >= today) return;
        playCompRound(state, comp);
        changed = true;
      });
      Object.keys(CLUB_CONTINENTALS).forEach(kind => {
        const comp = state[kind];
        if (!comp || comp.stage === 'done') return;
        const meta = clubContinentalMetaFor(state, kind);
        if (!meta || !meta.due) return;
        if (meta.date && meta.date >= today) return;
        playClubContinentalRound(state, kind, true);
        changed = true;
      });
    }
  }

  function resignBlocker(state) {
    const mc = ensureManagerCareer(state);
    if (!mc) return 'Carrière indisponible.';
    if (mc.status !== 'active') return 'Vous n\'entraînez aucun club.';
    const tenureDays = daysBetween(mc.joinedDate || todayISO(state), todayISO(state));
    if (Number(state.stats && state.stats.played) < 3 || tenureDays < 30) {
      return 'Le conseil refuse votre démission : vous venez d\'arriver. Attendez 30 jours et 3 matchs.';
    }
    if (userMatchesLeft(state) < 3 || seasonDaysLeft(state) < 30) {
      return 'Démission impossible en fin de saison : il reste trop peu de matchs et de jours.';
    }
    return '';
  }

  function resignManager(state) {
    const blocker = resignBlocker(state);
    if (blocker) return { error: blocker };
    const mc = ensureManagerCareer(state);
    const club = clubOf(state);
    mc.status = 'resigned';
    mc.resignedAt = todayISO(state);
    mc.offers = [];
    generateManagerOffers(state, 'resigned');
    addNews(state, 'Démission',
      'Vous quittez ' + (club ? club.name : 'votre club') + '. Votre agent étudie les propositions des autres clubs.',
      'info');
    state.updatedAt = Date.now();
    return { ok: true };
  }

  /* Offres spontanées d'autres clubs pendant la saison. */
  function maybeManagerOffer(state) {
    const mc = ensureManagerCareer(state);
    if (!mc || mc.status !== 'active') return null;
    const today = todayISO(state);
    const pending = pendingManagerOffers(state);
    if (pending.length) return null;
    if (mc.lastOfferDate === today) return null;
    const confidence = managerConfidence(state);
    const chance = confidence >= 80 ? 0.1 : confidence >= 65 ? 0.18 : 0.26;
    if (Math.random() > chance) return null;
    const offers = generateManagerOffers(state, 'offer');
    if (offers.length) {
      mc.lastOfferDate = today;
      addNews(state, 'Des clubs s\'intéressent à vous',
        offers.length + ' club(s) vous proposent un contrat. Consultez votre espace Carrière.', 'info');
    }
    return offers;
  }

  /* ── Prêts bancaires ────────────────────────────────────── */
  function ensureBankLoan(state) {
    if (!state) return null;
    if (state.bankLoan && state.bankLoan.expDate && todayISO(state) > state.bankLoan.expDate) {
      state.bankLoan = null;
    }
    return state.bankLoan || null;
  }

  function squadMarketValue(state) {
    return squadOf(state).reduce((sum, p) => sum + Math.max(0, Number(p.value) || 0), 0);
  }

  function loanLimit(state) {
    const bank = Math.max(0, Number(state.budget) || 0);
    const value = squadMarketValue(state);
    return Math.max(0, Math.round((value / 4 + bank / 2) / 100000) * 100000);
  }

  function loanInterestRate(amount, months, limit) {
    const amountPerc = clamp(limit > 0 ? Number(amount) / limit : 0, 0, 1);
    const termPerc = clamp((Number(months) - 3) / 21, 0, 1);
    return 0.05 * (1 + amountPerc * 1.5) * (1 + termPerc * 1.5);
  }

  function loanMonthlyPayment(amount, interest, months) {
    return Math.round((Number(amount) * (1 + Number(interest))) / Math.max(1, Number(months)));
  }

  function loanTotalDue(loan) {
    if (!loan) return 0;
    return Math.round(Number(loan.amount) * (1 + Number(loan.interest)));
  }

  function loanRemaining(loan) {
    if (!loan) return 0;
    return Math.max(0, loanTotalDue(loan) - (Number(loan.paid) || 0));
  }

  function addMonthsISO(iso, months) {
    const parts = String(iso).split('-').map(Number);
    let year = parts[0];
    let month = parts[1] + Number(months);
    while (month > 12) { month -= 12; year += 1; }
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const day = Math.min(parts[2] || 1, lastDay);
    return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  }

  function takeBankLoan(state, amount, months) {
    if (ensureBankLoan(state)) return { error: 'Vous avez déjà un prêt en cours.' };
    const limit = loanLimit(state);
    const value = Math.round(Number(amount) / 100000) * 100000;
    if (!(value > 0)) return { error: 'Montant invalide.' };
    if (value > limit) return { error: 'Le prêt maximum est de ' + D.money(limit) + '.' };
    const term = clamp(Math.round(Number(months) || 12), 3, 24);
    const interest = Math.round(loanInterestRate(value, term, limit) * 10000) / 10000;
    const start = todayISO(state);
    state.bankLoan = {
      amount: value,
      interest,
      startDate: start,
      expDate: addMonthsISO(start, term),
      months: term,
      monthly: loanMonthlyPayment(value, interest, term),
      paid: 0
    };
    state.budget += value;
    addTx(state, 'Prêt bancaire', value, 'landmark');
    addNews(state, 'Prêt bancaire accordé',
      D.money(value) + ' versés par la banque. Remboursement mensuel de ' +
      D.money(state.bankLoan.monthly) + ' jusqu\'au ' + fmtDateLong(state.bankLoan.expDate) + '.', 'info');
    state.updatedAt = Date.now();
    return { ok: true, loan: state.bankLoan };
  }

  function repayBankLoan(state) {
    const loan = ensureBankLoan(state);
    if (!loan) return { error: 'Aucun prêt en cours.' };
    const remaining = loanRemaining(loan);
    if (Number(state.budget) < remaining) {
      return { error: 'Trésorerie insuffisante : ' + D.money(remaining) + ' à rembourser.' };
    }
    state.budget -= remaining;
    addTx(state, 'Remboursement anticipé du prêt', -remaining, 'landmark');
    state.bankLoan = null;
    addNews(state, 'Prêt remboursé', 'Vous avez soldé votre prêt bancaire (' + D.money(remaining) + ').', 'good');
    state.updatedAt = Date.now();
    return { ok: true, paid: remaining };
  }

  /* ── Blessures (FootLord) ───────────────────────────────── */
  const INJURY_TYPES = [
    { key: 'muscle', label: 'Élongation musculaire', min: 5, max: 14 },
    { key: 'hamstring', label: 'Déchirure des ischio-jambiers', min: 21, max: 45 },
    { key: 'ankle', label: 'Entorse de la cheville', min: 10, max: 28 },
    { key: 'knee', label: 'Blessure au genou', min: 30, max: 90 },
    { key: 'rib', label: 'Côte froissée', min: 4, max: 10 },
    { key: 'concussion', label: 'Commotion cérébrale', min: 7, max: 14 },
    { key: 'shoulder', label: 'Luxation de l\'épaule', min: 14, max: 35 }
  ];

  function injuryTypeOf(key) {
    return INJURY_TYPES.find(t => t.key === key) || INJURY_TYPES[0];
  }

  function injuryLabel(p) {
    if (!p) return '';
    const key = p.injuryType || (String(p.injury || '').split('|')[0] || '');
    return injuryTypeOf(key).label;
  }

  function isInjured(state, p) {
    if (!p || Number(p.injured) !== 1 || !p.injuryEnd) return false;
    return todayISO(state) < p.injuryEnd;
  }

  function injuryDaysLeft(state, p) {
    if (!p || !p.injuryEnd) return 0;
    return Math.max(0, daysBetween(todayISO(state), p.injuryEnd));
  }

  /* ── Suspensions par compétition (cartons) ──────────────── */
  function ensureSuspensions(p) {
    if (!p) return {};
    if (!p.suspended || typeof p.suspended !== 'object' || Array.isArray(p.suspended)) {
      p.suspended = {};
    }
    const legacy = Number(p.suspendedMatches) || 0;
    if (legacy > 0 && !Object.keys(p.suspended).length) p.suspended.global = legacy;
    if (p.suspendedMatches != null) p.suspendedMatches = 0;
    return p.suspended;
  }

  function suspensionCount(p, key) {
    const map = ensureSuspensions(p);
    if (key) {
      return Math.max(0, Math.round(Math.max(Number(map[key]) || 0, Number(map.global) || 0)));
    }
    return Object.keys(map).reduce((max, k) => Math.max(max, Number(map[k]) || 0), 0);
  }

  function isSuspended(p, key) {
    return suspensionCount(p, key) > 0;
  }

  function applySuspension(p, matches, key) {
    if (!p) return 0;
    const map = ensureSuspensions(p);
    const k = key || 'league';
    const ban = Math.max(1, Math.round(Number(matches) || 1));
    map[k] = Math.max(Number(map[k]) || 0, ban);
    return map[k];
  }

  function tickSuspension(p, key) {
    const map = ensureSuspensions(p);
    if (key && Number(map[key]) > 0) {
      map[key] = Math.max(0, Math.round(Number(map[key])) - 1);
      if (!map[key]) delete map[key];
    }
    if (Number(map.global) > 0) {
      map.global = Math.max(0, Math.round(Number(map.global)) - 1);
      if (!map.global) delete map.global;
    }
    return suspensionCount(p, key);
  }

  function suspensionDetails(p) {
    const map = ensureSuspensions(p);
    return Object.keys(map)
      .filter(k => Number(map[k]) > 0)
      .map(k => ({ key: k, matches: Math.round(Number(map[k])) }));
  }

  function suspensionLabel(state, key) {
    if (!key || key === 'global') return 'Toutes compétitions';
    if (key === 'league') return 'Championnat';
    if (key === 'cup' || key.indexOf('cup:') === 0) {
      const id = key.indexOf('cup:') === 0 ? key.slice(4) : '';
      const cup = state && state.cups && state.cups[id];
      return cup ? cup.name : 'Coupe nationale';
    }
    if (key === 'ucl') return 'Ligue des champions';
    if (key === 'uel') return 'Ligue Europa';
    if (key === 'supercup') return 'Supercoupe';
    if (key === 'caf') return 'CAF Champions League';
    if (key === 'libertadores') return 'Libertadores';
    if (key === 'afc') return 'AFC Champions League';
    if (key === 'concacaf') return 'CONCACAF Champions Cup';
    if (key === 'national') return 'Sélection';
    if (key === 'friendly') return 'Match amical';
    return key;
  }

  function tickSuspensionsForClub(state, clubId, key) {
    if (!key || key === 'friendly') return;
    squadOf(state, clubId).forEach(p => { if (isSuspended(p, key)) tickSuspension(p, key); });
  }

  function injuryDurationText(days) {
    const d = Math.max(0, Math.round(Number(days) || 0));
    if (d <= 0) return 'quelques jours';
    if (d % 30 === 0) {
      const m = d / 30;
      return m + ' mois';
    }
    if (d >= 7 && d % 7 === 0) {
      const w = d / 7;
      return w + ' semaine' + (w > 1 ? 's' : '');
    }
    return d + ' jour' + (d > 1 ? 's' : '');
  }

  function injuryText(state, p) {
    if (!isInjured(state, p)) return 'Disponible';
    return injuryLabel(p) + ' · ' + injuryDurationText(injuryDaysLeft(state, p));
  }

  function applyInjury(state, p, cause, recoveryPct) {
    const type = INJURY_TYPES[Math.floor(Math.random() * INJURY_TYPES.length)];
    let days = type.min + Math.floor(Math.random() * (type.max - type.min + 1));
    const recovery = clamp(Number(recoveryPct) || 0, 0, 80);
    if (recovery > 0) days = Math.max(1, Math.round(days / (1 + recovery / 100)));
    const start = todayISO(state);
    const end = addDays(start, days);
    p.injured = 1;
    p.injuryType = type.key;
    p.injuryEnd = end;
    p.injury = type.key + '|' + end;
    p.injuryHistory = Array.isArray(p.injuryHistory) ? p.injuryHistory : [];
    p.injuryHistory.push({ type: type.key, start, end, days, cause: cause || '' });
    if (p.injuryHistory.length > 12) p.injuryHistory = p.injuryHistory.slice(-12);
    return { label: type.label, days, type: type.key };
  }

  function tickInjuries(state) {
    if (!state || !Array.isArray(state.players)) return 0;
    const today = todayISO(state);
    let healed = 0;
    state.players.forEach(p => {
      if (Number(p.injured) !== 1) return;
      if (!p.injuryEnd || today >= p.injuryEnd) {
        p.injured = 0;
        p.injury = '';
        p.injuryEnd = '';
        p.injuryType = '';
        healed += 1;
      }
    });
    return healed;
  }

  function ensureInjuryFields(state) {
    if (!state || !Array.isArray(state.players)) return;
    const today = todayISO(state);
    state.players.forEach(p => {
      if (typeof p.injury === 'number') {
        if (p.injury > 0) {
          const days = Math.max(3, Math.round(p.injury * 7));
          p.injured = 1;
          p.injuryType = 'muscle';
          p.injuryEnd = addDays(today, days);
          p.injury = 'muscle|' + p.injuryEnd;
        } else {
          p.injury = '';
          p.injured = 0;
        }
      }
      if (typeof p.injured === 'undefined') p.injured = 0;
      if (p.injury == null) p.injury = '';
      if (!Array.isArray(p.injuryHistory)) p.injuryHistory = [];
    });
  }

  /* Causes FootLord : faute grave (rouge) 7,2 %, faute (jaune) 1,5 %,
     contact de jeu 0,75 % par joueur présent. La résistance des
     installations divise les chances, la récupération raccourcit la durée. */
  function processInjuriesForResult(state, result) {
    if (!state || !result) return [];
    const benefits = structureBenefitsForClub(state, state.clubId);
    const userRes = clamp((Number(benefits.first_injury_resistance) || 0) + (Number(benefits.stadium_injury_resistance) || 0), 0, 70);
    const userRec = clamp(Number(benefits.first_injury_recovery) || 0, 0, 40);
    const cards = {};
    (result.events || []).forEach(e => {
      if ((e.type === 'yellow' || e.type === 'red') && e.playerId) {
        cards[e.playerId] = Math.max(cards[e.playerId] || 0, e.type === 'red' ? 2 : 1);
      }
    });
    const injured = [];
    [['home', result.homeLineup], ['away', result.awayLineup]].forEach(pair => {
      (pair[1] || []).forEach(p => {
        if (!p || isInjured(state, p)) return;
        const isUser = p.clubId === state.clubId;
        const resistance = isUser ? userRes : 0;
        const mult = 1 / (1 + resistance / 100);
        const severity = cards[p.id] || 0;
        const foulChance = severity === 2 ? 0.072 : severity === 1 ? 0.015 : 0;
        const chance = (0.0075 + foulChance) * mult;
        if (Math.random() >= chance) return;
        const cause = severity === 2 ? 'Tacle dangereux' : severity === 1 ? 'Faute rugueuse' : 'Contact de jeu';
        const out = applyInjury(state, p, cause, isUser ? userRec : 0);
        if (isUser) {
          (result.events || []).push({ min: 10 + Math.floor(Math.random() * 75), side: pair[0], type: 'injury', playerId: p.id, playerName: p.name });
          addNews(state, 'Blessure · ' + p.name,
            p.name + ' est blessé : ' + out.label + ', absent ' + injuryDurationText(out.days) +
            ' (jusqu\'au ' + fmtDateLong(p.injuryEnd) + '). Cause : ' + cause.toLowerCase() + '.', 'bad');
          socialInjuryPost(state, p, out.label, out.days);
          const latest = state.news[0];
          if (latest) { latest.pid = p.id; latest.injury = true; }
        }
        injured.push({ player: p, ...out, cause, isUser });
      });
    });
    return injured;
  }

  /* ── Rôles et moral (FootLord) ──────────────────────────── */
  const SQUAD_ROLES = [
    { key: 'star', label: 'Cadre', share: 0.8, sens: 30 },
    { key: 'first', label: 'Titulaire', share: 0.6, sens: 24 },
    { key: 'rotation', label: 'Rotation', share: 0.35, sens: 16 },
    { key: 'backup', label: 'Remplaçant', share: 0.12, sens: 8 },
    { key: 'prospect', label: 'Espoir', share: 0.25, sens: 14 },
    { key: 'young', label: 'Jeune', share: 0.05, sens: 4 },
    { key: 'surplus', label: 'Indésirable', share: 0, sens: 0 }
  ];
  const SQUAD_ROLE_BY_KEY = {};
  SQUAD_ROLES.forEach(r => { SQUAD_ROLE_BY_KEY[r.key] = r; });

  function squadRoleOf(p) {
    return SQUAD_ROLE_BY_KEY[p && p.squadRole] || SQUAD_ROLE_BY_KEY.rotation;
  }

  function ensureSquadRoles(state) {
    if (!state || !Array.isArray(state.players)) return;
    const squad = state.players.filter(p => p.clubId === state.clubId && !p.academy).slice().sort((a, b) => (b.overall || 0) - (a.overall || 0));
    squad.forEach((p, index) => {
      if (!p.squadRole) {
        if ((p.age || 20) <= 21) p.squadRole = 'prospect';
        else if (index < 3) p.squadRole = 'star';
        else if (index < 8) p.squadRole = 'first';
        else if (index < 16) p.squadRole = 'rotation';
        else p.squadRole = 'backup';
      }
      if (!SQUAD_ROLE_BY_KEY[p.squadRole]) p.squadRole = 'rotation';
    });
  }

  function moraleLevel(morale) {
    const m = Number(morale) || 0;
    if (m >= 80) return { index: 0, label: 'Excellent' };
    if (m >= 62) return { index: 1, label: 'Bon' };
    if (m >= 45) return { index: 2, label: 'Moyen' };
    if (m >= 25) return { index: 3, label: 'Faible' };
    return { index: 4, label: 'Crise' };
  }

  function moraleComponents(state, p) {
    ensureSquadRoles(state);
    const role = squadRoleOf(p);
    const teamMatches = Math.max(1, Number(state.stats && state.stats.played) || 1);
    const share = clamp((Number(p.apps) || 0) / teamMatches, 0, 1);
    let minutes = 0;
    if (role.share > 0) {
      if (share >= role.share) minutes = Math.min(3, 6 * (share - role.share));
      else minutes = -role.sens * Math.max(0, (role.share - share) / role.share - 0.15) / 0.85;
    }
    const avgRating = (Number(p.apps) || 0) ? (Number(p.ratingSum) || 0) / Number(p.apps) : 0;
    const form = avgRating ? clamp((avgRating - 6.3) * 5, -5, 6) : 0;
    const demand = Math.max(1, wageDemandFor(state, p));
    const salary = clamp((((Number(p.wage) || 0) - demand) / demand) * 20, -12, 8);
    const played = Math.max(1, Number(state.stats && state.stats.played) || 1);
    const ppm = ((Number(state.stats && state.stats.wins) || 0) * 3 + (Number(state.stats && state.stats.draws) || 0)) / played;
    const results = clamp((ppm - 1.35) * 3.5, -5, 5);
    const contract = (role.key === 'star' || role.key === 'first') && Number(p.contract) <= 1 ? -4 : 0;
    const captain = state.captain === p.id ? 3 : 0;
    const surplus = role.key === 'surplus' ? -10 : 0;
    const target = clamp(Math.round(62 + minutes + form + salary + results + contract + captain + surplus), 5, 99);
    return { target, share, minutes: Math.round(minutes * 10) / 10, form: Math.round(form * 10) / 10, salary: Math.round(salary * 10) / 10, results: Math.round(results * 10) / 10, contract, captain, surplus, role: role.key };
  }

  function ensureMoraleState(state) {
    if (!state) return;
    if (!state.playerRequests) state.playerRequests = [];
    if (!state.lastMoraleDate) state.lastMoraleDate = state.date;
  }

  function tickMorale(state) {
    if (!state || !Array.isArray(state.players)) return;
    ensureMoraleState(state);
    const today = todayISO(state);
    if (daysBetween(state.lastMoraleDate || today, today) < 7) return;
    state.lastMoraleDate = today;
    state.playerRequests.forEach(req => {
      if (req.status !== 'pending') return;
      if (req.deadline && today > req.deadline) {
        req.status = 'expired';
        const p = playerById(state, req.pid);
        if (p && p.clubId === state.clubId) p.morale = clamp((Number(p.morale) || 60) - 6, 5, 99);
      }
    });
    const squad = state.players.filter(p => p.clubId === state.clubId && !p.academy);
    squad.forEach(p => {
      const comps = moraleComponents(state, p);
      const current = Number(p.morale) || 60;
      p.morale = clamp(Math.round(current + (comps.target - current) * 0.35), 5, 99);
      p.moraleTarget = comps.target;
      const lastReq = (p.lastRequestDate && daysBetween(p.lastRequestDate, today) < 120) || p.requestCooldownUntil && today < p.requestCooldownUntil;
      const open = state.playerRequests.some(r => r.pid === p.id && r.status === 'pending');
      const openCount = state.playerRequests.filter(r => r.status === 'pending').length;
      if (!open && !lastReq && openCount < 3 && p.morale < 35 && (Number(p.apps) || 0) >= 3 && Math.random() < 0.55) {
        const kind = Math.random() < 0.6 ? 'minutes' : 'salary';
        const req = {
          id: 'req-' + uid(),
          pid: p.id,
          kind,
          date: today,
          deadline: addDays(today, 30),
          status: 'pending',
          createdAt: Date.now()
        };
        state.playerRequests.push(req);
        p.lastRequestDate = today;
      }
    });
    state.playerRequests = state.playerRequests.slice(-40);
  }

  function pendingPlayerRequests(state) {
    ensureMoraleState(state);
    return (state.playerRequests || []).filter(r => r.status === 'pending');
  }

  function acceptPlayerRequest(state, id) {
    ensureMoraleState(state);
    const req = (state.playerRequests || []).find(r => r.id === id && r.status === 'pending');
    if (!req) return { error: 'Demande introuvable.' };
    const p = playerById(state, req.pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (req.kind === 'salary') {
      const demand = Math.round(wageDemandFor(state, p) / 500) * 500;
      p.wage = Math.max(Number(p.wage) || 0, demand);
      p.morale = clamp((Number(p.morale) || 60) + 12, 5, 99);
      addNews(state, 'Salaire revalorisé', p.name + ' obtient ' + D.money(p.wage) + ' / semaine. Morale en hausse.', 'good');
    } else {
      const order = ['surplus', 'young', 'backup', 'prospect', 'rotation', 'first', 'star'];
      const index = order.indexOf(p.squadRole || 'rotation');
      p.squadRole = order[Math.min(order.length - 1, index + 1)];
      p.rolePromise = p.squadRole === 'star' ? 'star' : p.squadRole === 'first' ? 'first' : p.squadRole === 'rotation' ? 'rotation' : 'prospect';
      p.morale = clamp((Number(p.morale) || 60) + 10, 5, 99);
      p.minutesPromiseUntil = addDays(todayISO(state), 90);
      addNews(state, 'Temps de jeu promis', p.name + ' passe ' + (SQUAD_ROLE_BY_KEY[p.squadRole] || {}).label.toLowerCase() + ' et jouera davantage.', 'good');
    }
    req.status = 'accepted';
    state.updatedAt = Date.now();
    return { ok: true, request: req, player: p };
  }

  function refusePlayerRequest(state, id) {
    ensureMoraleState(state);
    const req = (state.playerRequests || []).find(r => r.id === id && r.status === 'pending');
    if (!req) return { error: 'Demande introuvable.' };
    const p = playerById(state, req.pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    p.morale = clamp((Number(p.morale) || 60) - 8, 5, 99);
    p.requestCooldownUntil = addDays(todayISO(state), 90);
    req.status = 'refused';
    addNews(state, 'Demande refusée', p.name + ' est déçu. Sa morale baisse et il ne redemandera pas avant 90 jours.', 'bad');
    state.updatedAt = Date.now();
    return { ok: true, request: req, player: p };
  }

  function setSquadRole(state, pid, roleKey) {
    const p = playerById(state, pid);
    if (!p || p.clubId !== state.clubId) return { error: 'Joueur introuvable.' };
    if (!SQUAD_ROLE_BY_KEY[roleKey]) return { error: 'Rôle inconnu.' };
    const before = p.squadRole;
    p.squadRole = roleKey;
    const rank = { surplus: 0, young: 1, backup: 2, prospect: 3, rotation: 4, first: 5, star: 6 };
    const diff = (rank[roleKey] || 0) - (rank[before] || 0);
    if (diff > 0) p.morale = clamp((Number(p.morale) || 60) + 6, 5, 99);
    else if (diff < 0) p.morale = clamp((Number(p.morale) || 60) - 10, 5, 99);
    p.rolePromise = roleKey === 'star' ? 'star' : roleKey === 'first' ? 'first' : roleKey === 'rotation' ? 'rotation' : roleKey === 'prospect' || roleKey === 'young' ? 'prospect' : 'sub';
    addNews(state, 'Rôle modifié', p.name + ' : ' + (SQUAD_ROLE_BY_KEY[roleKey] || {}).label + '.', diff >= 0 ? 'good' : 'bad');
    state.updatedAt = Date.now();
    return { ok: true, player: p };
  }

  function staffSalaryAsk(staff) {
    return Math.max(10000, Math.round((Number(staff && staff.salary) || 0) / 1000) * 1000);
  }

  function hireStaffNegotiated(state, id, offer) {
    ensureStaffState(state);
    const index = (state.staffMarket || []).findIndex(s => String(s.id) === String(id));
    if (index < 0) return { error: 'Candidat introuvable.' };
    const staff = state.staffMarket[index];
    const ask = staffSalaryAsk(staff);
    const salary = Math.max(1000, Math.round((Number(offer.salary) || 0) / 500) * 500);
    const years = Math.min(4, Math.max(1, Math.round(Number(offer.years) || 2)));
    const bonus = Math.max(0, Math.round(Number(offer.bonus) || 0));
    if (salary < ask * 0.8) {
      return { status: 'rejected', message: (staff.name + ' ' + staff.surname) + ' refuse : il demande ' + D.money(ask) + ' / an.' };
    }
    if (salary < ask * 0.97) {
      return { status: 'counter', counterSalary: ask, message: (staff.name + ' ' + staff.surname) + ' demande ' + D.money(ask) + ' / an.' };
    }
    if (bonus > state.budget) return { error: 'Budget insuffisant pour la prime de signature.' };
    state.budget -= bonus;
    state.staffMarket.splice(index, 1);
    const signed = Object.assign({}, staff, {
      salary,
      contractUntil: state.season + years,
      signingBonus: bonus,
      hiredSeason: state.season
    });
    state.staff.push(signed);
    addTx(state, 'Staff · ' + staff.name + ' ' + staff.surname, -bonus, 'users');
    addNews(state, 'Staff recruté', (staff.name + ' ' + staff.surname) + ' rejoint le club comme ' +
      ((FL.STAFF_TYPES[staff.type] || {}).label || staff.type) + ' pour ' + years + ' saison' + (years > 1 ? 's' : '') +
      ' à ' + D.money(salary) + ' / an.', 'good');
    state.updatedAt = Date.now();
    return { status: 'accepted', staff: signed, salary, years, bonus };
  }

  /* ── Réseaux sociaux et presse (FootLord) ───────────────── */
  function ensureSocial(state) {
    if (!state) return null;
    if (!state.social || typeof state.social !== 'object') {
      state.social = { posts: [], fanMood: 65, lastPressRound: -1, question: null };
    }
    const s = state.social;
    if (!Array.isArray(s.posts)) s.posts = [];
    s.fanMood = clamp(Number(s.fanMood) || 65, 0, 100);
    if (s.lastPressRound == null) s.lastPressRound = -1;
    return s;
  }

  function fanMoodShift(state, delta) {
    const s = ensureSocial(state);
    s.fanMood = clamp(Math.round(s.fanMood + Number(delta || 0)), 0, 100);
    return s.fanMood;
  }

  function addSocialPost(state, post) {
    const s = ensureSocial(state);
    s.posts.unshift({
      id: 'post-' + uid(),
      date: todayISO(state),
      likes: Math.max(0, Math.round(Number(post.likes) || 0)),
      tone: post.tone || 'info',
      author: post.author || 'Supporters',
      handle: post.handle || '@' + String(post.author || 'club').toLowerCase().replace(/[^a-z0-9]+/g, ''),
      text: post.text || ''
    });
    s.posts = s.posts.slice(0, 40);
    return s.posts[0];
  }

  function socialMatchPost(state, opponent, gf, ga) {
    const win = gf > ga;
    const draw = gf === ga;
    const s = ensureSocial(state);
    if (win) {
      fanMoodShift(state, 4);
      addSocialPost(state, {
        author: 'Ultras', tone: 'good', likes: 180 + Math.floor(Math.random() * 260),
        text: 'Grosse ambiance ! ' + gf + '-' + ga + ' contre ' + opponent + ', on y croit. 🔥'
      });
      addSocialPost(state, {
        author: 'Le Consultant', tone: 'good', likes: 60 + Math.floor(Math.random() * 120),
        text: 'Victoire maîtrisée face à ' + opponent + '. Le projet avance.'
      });
    } else if (draw) {
      fanMoodShift(state, -1);
      addSocialPost(state, {
        author: 'Supporters', tone: 'info', likes: 40 + Math.floor(Math.random() * 80),
        text: 'Match nul ' + gf + '-' + ga + ' contre ' + opponent + '. Il manque un déclic.'
      });
    } else {
      fanMoodShift(state, -4);
      addSocialPost(state, {
        author: 'La Tribune', tone: 'bad', likes: 120 + Math.floor(Math.random() * 180),
        text: 'Défaite ' + gf + '-' + ga + ' contre ' + opponent + '. Le vestiaire doit réagir, vite.'
      });
    }
    return s.fanMood;
  }

  function socialTransferPost(state, player, fee, direction) {
    if (!player) return;
    if (direction === 'in') {
      fanMoodShift(state, 3);
      addSocialPost(state, {
        author: 'Mercato Live', tone: 'good', likes: 200 + Math.floor(Math.random() * 300),
        text: player.name + ' signe pour ' + D.money(fee) + '. Belle recrue pour le club !'
      });
    } else {
      fanMoodShift(state, -3);
      addSocialPost(state, {
        author: 'Mercato Live', tone: 'bad', likes: 90 + Math.floor(Math.random() * 160),
        text: player.name + ' quitte le club pour ' + D.money(fee) + '. Les supporters sont partagés.'
      });
    }
  }

  function socialInjuryPost(state, player, label, days) {
    if (!player) return;
    addSocialPost(state, {
      author: 'Infirmerie', tone: 'bad', likes: 30 + Math.floor(Math.random() * 70),
      text: player.name + ' est blessé (' + label + ', ' + injuryDurationText(days) + '). Coup dur pour le groupe.'
    });
  }

  function socialTrophyPost(state, name) {
    fanMoodShift(state, 10);
    addSocialPost(state, {
      author: 'Club', tone: 'good', likes: 600 + Math.floor(Math.random() * 400),
      text: '🏆 ' + name + ' ! Merci aux supporters pour cette saison incroyable.'
    });
  }

  const PRESS_QUESTIONS = [
    {
      when: 'win',
      q: 'Votre équipe vient d\'enchaîner une bonne performance. Quel est l\'objectif maintenant ?',
      answers: [
        { text: 'Rester humble et continuer à travailler.', board: 3, morale: 2, fan: 1 },
        { text: 'On vise clairement le titre.', board: 1, morale: 3, fan: 4 },
        { text: 'Le calendrier va être difficile, prudence.', board: 2, morale: 0, fan: 0 }
      ]
    },
    {
      when: 'loss',
      q: 'La pression monte après cette défaite. Comment comptez-vous réagir ?',
      answers: [
        { text: 'Je protège mes joueurs, on va travailler.', board: 2, morale: 4, fan: -2 },
        { text: 'Certains joueurs doivent se remettre en question.', board: 1, morale: -4, fan: 3 },
        { text: 'Le problème est collectif, je assume.', board: 4, morale: -1, fan: 1 }
      ]
    },
    {
      when: 'any',
      q: 'Les supporters attendent des renforts. Quelle est votre position sur le mercato ?',
      answers: [
        { text: 'Nous allons nous renforcer intelligemment.', board: 2, morale: 1, fan: 3 },
        { text: 'Je fais confiance à l\'effectif actuel.', board: -1, morale: 3, fan: -2 },
        { text: 'Le budget décidera, pas moi.', board: 1, morale: -2, fan: 0 }
      ]
    }
  ];

  function maybePressQuestion(state) {
    const s = ensureSocial(state);
    if (s.question) return s.question;
    if ((state.round || 0) - (s.lastPressRound || -1) < 3) return null;
    const win = state.stats && state.stats.wins > state.stats.losses;
    const pool = PRESS_QUESTIONS.filter(p => p.when === 'any' || (win ? p.when === 'win' : p.when === 'loss'));
    const chosen = pool[Math.floor(Math.random() * pool.length)] || PRESS_QUESTIONS[2];
    s.question = {
      id: 'press-' + uid(),
      date: todayISO(state),
      q: chosen.q,
      answers: chosen.answers.slice(),
      round: state.round || 0
    };
    return s.question;
  }

  function answerPress(state, index) {
    const s = ensureSocial(state);
    const question = s.question;
    if (!question) return { error: 'Aucune conférence de presse en cours.' };
    const answer = question.answers[Number(index)];
    if (!answer) return { error: 'Réponse invalide.' };
    state.board = clamp((Number(state.board) || 60) + Number(answer.board || 0), 5, 99);
    state.morale = clamp((Number(state.morale) || 60) + Number(answer.morale || 0), 5, 99);
    fanMoodShift(state, Number(answer.fan || 0) * 2);
    addSocialPost(state, {
      author: 'Presse', tone: Number(answer.fan) >= 0 ? 'good' : 'bad',
      likes: 40 + Math.floor(Math.random() * 120),
      text: '« ' + answer.text + ' » — conférence de presse.'
    });
    s.lastPressRound = question.round;
    s.question = null;
    state.updatedAt = Date.now();
    return { ok: true, answer };
  }

  /* ── Histoire du club (FootLord) ────────────────────────── */
  function clubRecords(state) {
    const history = (state.history || []).filter(h => h && h.pos);
    const best = history.slice().sort((a, b) => a.pos - b.pos)[0] || null;
    const played = (state.fixtures || []).filter(f => f.played && (f.home === state.clubId || f.away === state.clubId));
    let biggestWin = null;
    let biggestLoss = null;
    played.forEach(f => {
      const home = f.home === state.clubId;
      const gf = home ? f.hg : f.ag;
      const ga = home ? f.ag : f.hg;
      const oppId = home ? f.away : f.home;
      const opp = D.findClub ? D.findClub(oppId) : null;
      const entry = { gf, ga, opponent: opp ? opp.name : oppId, round: f.round, diff: gf - ga };
      if (gf > ga && (!biggestWin || entry.diff > biggestWin.diff)) biggestWin = entry;
      if (gf < ga && (!biggestLoss || -entry.diff > -biggestLoss.diff)) biggestLoss = entry;
    });
    const squad = (state.players || []).filter(p => p.clubId === state.clubId && !p.academy);
    const scorer = squad.slice().sort((a, b) => (b.goals || 0) - (a.goals || 0))[0] || null;
    const apps = squad.slice().sort((a, b) => (b.apps || 0) - (a.apps || 0))[0] || null;
    const trophies = (state.history || []).filter(h => h && (h.pos === 1 || h.cup)).length;
    return {
      seasons: history.length,
      best,
      biggestWin,
      biggestLoss,
      scorer,
      apps,
      trophies
    };
  }

  function recordClubLegends(state) {
    const squad = (state.players || []).filter(p => p.clubId === state.clubId && !p.academy && (p.apps || 0) > 0);
    const legacy = p => (p.apps || 0) + (p.goals || 0) * 8 + (p.assists || 0) * 4 + ((p.ratingSum || 0) / Math.max(1, p.apps || 1)) * 10;
    const top = squad.slice().sort((a, b) => legacy(b) - legacy(a)).slice(0, 5);
    state.clubLegends = Array.isArray(state.clubLegends) ? state.clubLegends : [];
    top.forEach(p => {
      const entry = {
        id: p.id,
        name: p.name,
        pos: p.pos,
        season: state.season,
        apps: p.apps || 0,
        goals: p.goals || 0,
        assists: p.assists || 0,
        rating: Math.round(((p.ratingSum || 0) / Math.max(1, p.apps || 1)) * 10) / 10,
        legacy: Math.round(legacy(p))
      };
      const index = state.clubLegends.findIndex(x => x.id === p.id);
      if (index < 0) state.clubLegends.push(entry);
      else if (entry.legacy > (state.clubLegends[index].legacy || 0)) state.clubLegends[index] = entry;
    });
    state.clubLegends.sort((a, b) => (b.legacy || 0) - (a.legacy || 0));
    state.clubLegends = state.clubLegends.slice(0, 25);
  }

  function hallOfFame(state) {
    return (state.clubLegends || []).slice().sort((a, b) => (b.legacy || 0) - (a.legacy || 0)).slice(0, 10);
  }

  function teamOfSeason(state) {
    const avg = p => (Number(p.apps) || 0) ? (Number(p.ratingSum) || 0) / Number(p.apps) : 0;
    const pool = (state.players || []).filter(p => p.clubId && p.clubId !== '__free__' && !p.academy && String(p.clubId).indexOf('nt-') !== 0 && (Number(p.apps) || 0) >= 5);
    const pick = (cat, count) => pool.filter(p => p.posCat === cat).sort((a, b) => avg(b) - avg(a)).slice(0, count);
    return [].concat(pick('GK', 1), pick('DEF', 4), pick('MIL', 3), pick('ATT', 3));
  }

  /* ── Sélection nationale : offres et convocations ────────── */
  function nationalJobOf(state) {
    return state.nationalJob || null;
  }

  function nationalSkillOf(state) {
    const mc = ensureManagerCareer(state);
    return clamp(Number(mc && mc.skill) || 65, 20, 95);
  }

  function nationalOffersList(state) {
    return Array.isArray(state.nationalOffers) ? state.nationalOffers : [];
  }

  function generateNationalOffers(state) {
    ensureNations(state);
    const nations = (window.EFM.nations && window.EFM.nations.LIST) || [];
    const skill = nationalSkillOf(state);
    const current = nationalJobOf(state);
    const pool = nations
      .filter(n => n && n.code && (!current || n.code !== current.code))
      .map(n => ({ code: n.code, name: n.name, conf: n.conf, strength: Number(n.strength) || 70 }))
      .filter(n => n.strength <= skill + 4 && n.strength >= skill - 28);
    const strong = pool.filter(n => n.strength <= skill && n.strength > skill - 6).sort(() => Math.random() - 0.5).slice(0, 4);
    const low = pool.filter(n => n.strength < skill - 6).sort((a, b) => b.strength - a.strength).slice(0, 5);
    const offers = [];
    strong.concat(low).forEach((n, i) => {
      const seasons = n.strength >= skill - 2 ? 2 : 1;
      offers.push({
        id: 'nat-' + n.code + '-' + (state.season || 0) + '-' + i,
        code: n.code,
        name: n.name,
        conf: n.conf,
        strength: n.strength,
        seasons,
        date: todayISO(state),
        expire: addDays(todayISO(state), 45),
        status: 'pending'
      });
    });
    state.nationalOffers = offers;
    state.nationalOfferSeason = state.season;
    state.updatedAt = Date.now();
    return offers;
  }

  function acceptNationalJob(state, code) {
    const offer = nationalOffersList(state).find(o => o.code === code && o.status === 'pending');
    if (!offer) return { error: 'Offre de sélection introuvable.' };
    if (nationalJobOf(state)) return { error: 'Vous entraînez déjà une sélection.' };
    state.nationalJob = {
      code: offer.code,
      name: offer.name,
      conf: offer.conf,
      since: todayISO(state),
      startSeason: state.season,
      seasons: offer.seasons,
      confidence: 62,
      strength: offer.strength
    };
    state.nationalOffers = [];
    state.nationalCallups = [];
    ensureNationalCallups(state, true);
    updateNationalStrength(state);
    addNews(state, 'Nouvelle sélection : ' + offer.name,
      'Vous devenez sélectionneur de ' + offer.name + '. Composez votre liste de 23 joueurs depuis l\'onglet Sélections.', 'good');
    state.updatedAt = Date.now();
    return { ok: true, job: state.nationalJob };
  }

  function resignNationalJob(state) {
    const job = nationalJobOf(state);
    if (!job) return { error: 'Vous n\'entraînez aucune sélection.' };
    addNews(state, 'Sélection quittée', 'Vous quittez le poste de sélectionneur de ' + job.name + '.', 'info');
    state.nationalJob = null;
    state.nationalCallups = [];
    state.updatedAt = Date.now();
    return { ok: true };
  }

  function nationalCallupPool(state) {
    const job = nationalJobOf(state);
    if (!job) return [];
    return nationalSquadFor(state, job.code)
      .slice()
      .sort((a, b) => (b.overall || 0) - (a.overall || 0));
  }

  function ensureNationalCallups(state, force) {
    const job = nationalJobOf(state);
    if (!job) return [];
    if (!Array.isArray(state.nationalCallups)) state.nationalCallups = [];
    if (!force && state.nationalCallupSeason === state.season && state.nationalCallups.length) return state.nationalCallups;
    const pool = nationalCallupPool(state);
    state.nationalCallups = pool.slice(0, 23).map(p => p.id);
    state.nationalCallupSeason = state.season;
    return state.nationalCallups;
  }

  function toggleNationalCallup(state, pid) {
    const job = nationalJobOf(state);
    if (!job) return { error: 'Aucune sélection.' };
    ensureNationalCallups(state);
    const id = String(pid);
    const list = state.nationalCallups.map(String);
    const index = list.indexOf(id);
    if (index >= 0) {
      if (list.length <= 16) return { error: 'Gardez au moins 16 joueurs convoqués.' };
      state.nationalCallups = list.filter((_, i) => i !== index);
    } else {
      if (list.length >= 23) return { error: '23 joueurs maximum.' };
      state.nationalCallups = list.concat(id);
    }
    updateNationalStrength(state);
    state.updatedAt = Date.now();
    return { ok: true, callups: state.nationalCallups };
  }

  function updateNationalStrength(state) {
    const job = nationalJobOf(state);
    if (!job || !state.nations || !state.nations[job.code]) return;
    const pool = nationalCallupPool(state);
    const picked = (state.nationalCallups || []).map(String);
    const squad = pool.filter(p => picked.indexOf(String(p.id)) >= 0);
    if (squad.length < 11) return;
    const top11 = squad.slice(0, 11);
    const avg = top11.reduce((sum, p) => sum + (Number(p.overall) || 65), 0) / top11.length;
    const base = Number(state.nations[job.code].strength) || 70;
    const next = clamp(Math.round(base * 0.35 + avg * 0.65), 40, 96);
    state.nations[job.code].strength = next;
    job.strength = next;
  }

  /* ── Export ─────────────────────────────────────────────── */
  window.EFM.engine = {
    ROUNDS, roundsFor, roundsOf, SAVE_KEY, saveNow, flushSave, TRAINING_FOCUS, FACILITIES, splitInfo, leagueFormatOf,
    newGame, seasonLabel, objectiveFor, computeAwards, applyCallups, developPlayers, youthIntake, createAllCups, cupMetaFor, cupUserTieFor, simulateCups,
    processRetirements, academyOverage, academyOveragePlayers, applyPromotionRelegation, divisionIds, divisionClubs, promotionTiers, playPromotionPlayoffRound, createUserPromotionPlayoff, nationalSquadFor,
    ensureCalendar, todayISO, fmtDateLong, fmtDateShort, parseISO, isoOf, addDays, daysBetween,
    leagueDue, dueMatchInfo, nextStopDate, ensurePreseasonFriendlies, playFriendly, rerollFriendly, advanceTo,
    calendarEvents, nextEvent, mercatoInfo, isMercatoOpen, touchDate, createNations, ensureNations, createEuro, createWorldCup, euroGroupTable, wcGroupTable, euroMeta, worldCupMeta, playEuroRound, playWorldCupRound, createContinental, playAfconRound, playCopaRound, playAsianRound, afconGroupTable, copaGroupTable, asianGroupTable, afconMeta, copaMeta, asianMeta, createCup, cupCurrentMeta, cupUserTie, playCupRound, createEurope, createEuropa, europeTable, europeMeta, europeUserMatch, playEuropeRound, europaTable, europaMeta, europaUserMatch, playEuropaRound, superCupInfo, playSuperCup,
    CLUB_CONTINENTALS, clubContinentalMetaFor, clubContinentalUserTie, playClubContinental, continentalGroupRows, continentalGroupOfUser,
    playerById, squadOf, academyPlayers, promoteAcademy, releaseAcademy, clubOf, lineupPlayers, autoLineup, formationOf,
    pickCaptain, autoBench, recordSubstitutes,
    generateSponsorOffers, sponsorPayLabel, requestSponsorOffers, generateClubSponsors, ensureSponsorState, sponsorSlots, sponsorSlot, sponsorMatchIncome, syncSponsorMail, rejectSponsorOffer, markMailRead, markMailUnread, markAllMailRead, deleteMail, unreadMailCount, signSponsor, setTicketPrice, projectedAttendance, projectedGate, INDIVIDUAL_FOCUS,
    generateIncomingOffers, processOffers, ensureIncomingOffers, acceptIncomingOffer, acceptIncomingLoan, counterIncomingOffer, counterIncomingLoan, rejectIncomingOffer, setPlayerMarketFlag, ensurePlayerMarketFields,
    strengthFor, tableView, userRow, nextFixture, userFixtureForRound, formOf,
    playRound, forfeitRound, simulateMatch, newSeason,
    leagueZone, leagueLegend, monthlyTvIncome, monthlyMerchIncome, applyMonthlyFinances,
    STRUCTURES: FL.STRUCTURES, STRUCTURE_CATS: FL.CATS, STRUCTURE_IDS: FL.STRUCTURE_IDS, MAX_STRUCTURE_LEVEL: FL.MAX_LEVEL,
    ensureStructures, structureLevel, structureLevels, structureCost, structureRepairCost, structureIntegrity,
    structureBenefitsForClub, structureEffectText, upgradeStructure, repairStructure, checkStructureIntegrity,
    STAFF_TYPES: FL.STAFF_TYPES, SCOUT_ROLES: FL.SCOUT_ROLES, SKILL_KEYS: FL.SKILL_KEYS,
    ensureStaffState, staffAverageSkills, staffWageMonthly, hireStaff, hireStaffNegotiated, staffSalaryAsk, releaseStaff, setScoutNation, setScoutRoles,
    staffContractYears, staffRenewalYears, staffRenewalAsk, staffRenewalReluctant, expiringStaff, renewStaffContract, letStaffLeave,
    ACADEMY_LIMIT, academyCount, initUserAcademy, generateScoutCandidates, signAcademyCandidate, discardAcademyCandidate, promoteAcademyForSquad, runMonthlyTraining,
    marketList, generateMarket, marketEntryFor,
    transferValueFor, wageDemandFor, wageBill, ensureWageBudget, loanCount, stadiumCapacity, facilityEffect,
    makeTransferOffer, makeLoanOffer, signFreeAgent, renewContract, generateSaleOffers, acceptSaleOffer, processLoans, pendingLoanOptions,
    submitFeeOffer, transferAskPrice, negotiationFor,
    TRANSFER_KIND_LABELS, ensureTransferHistory, logTransfer, transferHistorySeasons, transferHistoryOf,
    doTraining, facilityCost, upgradeFacility,
    addNews, unreadCount, markNewsRead,
    ensureManagerCareer, managerConfidence, managerContractInfo, managerObjectiveScore,
    checkManagerStatus, sackAllowed, generateManagerOffers, pendingManagerOffers,
    acceptManagerOffer, switchUserClub, resignManager, resignBlocker, maybeManagerOffer,
    loanLimit, loanInterestRate, loanMonthlyPayment, ensureBankLoan, takeBankLoan,
    repayBankLoan, loanRemaining, loanTotalDue, addMonthsISO,
    INJURY_TYPES, injuryLabel, isInjured, injuryDaysLeft, injuryDurationText, injuryText,
    suspensionCount, isSuspended, applySuspension, tickSuspension, suspensionDetails, suspensionLabel, tickSuspensionsForClub,
    tickInjuries, ensureInjuryFields, processInjuriesForResult,
    TACTIC_STYLES, TACTIC_MENTALITY_LABELS, ensureTactics, tacticMentalityValue, tacticModsFor,
    SET_PIECE_ROLES, setPieceScore, ensureSetPieceRoles, setPieceTakers, addSetPieceTaker, removeSetPieceTaker,
    SQUAD_ROLES, squadRoleOf, ensureSquadRoles, moraleLevel, moraleComponents, ensureMoraleState,
    tickMorale, pendingPlayerRequests, acceptPlayerRequest, refusePlayerRequest, setSquadRole,
    ensureSocial, addSocialPost, fanMoodShift, socialMatchPost, socialTransferPost, socialInjuryPost,
    socialTrophyPost, maybePressQuestion, answerPress,
    clubRecords, recordClubLegends, hallOfFame, teamOfSeason,
    nationalJobOf, nationalSkillOf, nationalOffersList, generateNationalOffers,
    acceptNationalJob, resignNationalJob, nationalCallupPool, ensureNationalCallups,
    toggleNationalCallup, updateNationalStrength, resetNationalSquads,
    save, load, clearSave
  };
})();
