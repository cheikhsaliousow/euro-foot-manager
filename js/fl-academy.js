/* ============================================================
   EURO FOOT MANAGER — académie, staff et progression FootLord
   Reproduit les formules extraites de FootLord (Godot 4.5) :
   - 22 infrastructures, 20 niveaux, intégrité sur 1 825 jours ;
   - coachs, coachs académie et scouts (7 compétences) ;
   - progression tous les 30 jours, plafonnée à 50 jours ;
   - candidats de scouting (3 par scout), académie limitée à 25 ;
   - progression par note de match.
   ============================================================ */
(function () {
  'use strict';

  const EFM = window.EFM = window.EFM || {};
  const D = EFM.data;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const ATTRS = ['DEF', 'PAS', 'SHO', 'PAC', 'PHY', 'MEN', 'GKP'];
  const TRAINING_INTERVAL_DAYS = 30;
  const MAX_TRAINING_DAYS_CAP = 50;
  const MAX_LEVEL = 20;
  const INTEGRITY_DECAY_DAYS = 1825;

  /* ── Rôles (mêmes multiplicateurs que FootLord) ─────────── */
  const ROLE_MOD = {
    GK: { DEF: 0.3, PAS: 0.5, SHO: 0.1, PAC: 0.7, PHY: 0.8, MEN: 1.0, GKP: 1.0 },
    CD: { DEF: 1.0, PAS: 0.9, SHO: 0.7, PAC: 0.9, PHY: 1.0, MEN: 1.0, GKP: 0.0 },
    LB: { DEF: 0.9, PAS: 0.9, SHO: 0.8, PAC: 1.0, PHY: 0.9, MEN: 1.0, GKP: 0.0 },
    RB: { DEF: 0.9, PAS: 0.9, SHO: 0.8, PAC: 1.0, PHY: 0.9, MEN: 1.0, GKP: 0.0 },
    CDM: { DEF: 0.85, PAS: 1.0, SHO: 0.85, PAC: 0.85, PHY: 0.95, MEN: 1.0, GKP: 0.0 },
    CM: { DEF: 0.8, PAS: 1.0, SHO: 0.9, PAC: 0.9, PHY: 0.9, MEN: 1.0, GKP: 0.0 },
    CAM: { DEF: 0.8, PAS: 1.0, SHO: 0.9, PAC: 0.9, PHY: 0.9, MEN: 1.0, GKP: 0.0 },
    LM: { DEF: 0.8, PAS: 1.0, SHO: 0.9, PAC: 1.0, PHY: 0.8, MEN: 1.0, GKP: 0.0 },
    RM: { DEF: 0.8, PAS: 1.0, SHO: 0.9, PAC: 1.0, PHY: 0.8, MEN: 1.0, GKP: 0.0 },
    LW: { DEF: 0.8, PAS: 0.9, SHO: 1.0, PAC: 1.0, PHY: 0.8, MEN: 1.0, GKP: 0.0 },
    RW: { DEF: 0.8, PAS: 0.9, SHO: 1.0, PAC: 1.0, PHY: 0.8, MEN: 1.0, GKP: 0.0 },
    ST: { DEF: 0.7, PAS: 0.9, SHO: 1.0, PAC: 0.9, PHY: 1.0, MEN: 1.0, GKP: 0.0 }
  };

  function roleMods(role, secondRole) {
    const first = ROLE_MOD[role] || ROLE_MOD.CM;
    if (!secondRole || secondRole === role) return Object.assign({}, first);
    const second = ROLE_MOD[secondRole] || first;
    const out = {};
    ATTRS.forEach(attr => {
      out[attr] = ((first[attr] != null ? first[attr] : 0) + (second[attr] != null ? second[attr] : first[attr])) / 2;
    });
    return out;
  }

  /* ── Infrastructures ────────────────────────────────────── */
  const CATS = [
    { id: 'academy', label: 'Académie', icon: 'graduation-cap' },
    { id: 'training', label: 'Entraînement', icon: 'dumbbell' },
    { id: 'club', label: 'Club', icon: 'shield' },
    { id: 'store', label: 'Boutique', icon: 'shopping-bag' },
    { id: 'stadium', label: 'Stade', icon: 'landmark' }
  ];

  /* start = valeur de départ d'un bonus d'entraînement (60 dans FootLord). */
  const STRUCTURES = {
    academy_pitch: {
      cat: 'academy', label: 'Terrain d\'entraînement', icon: 'trees', base: 75000, exp: 1.2,
      benefits: [{ b: 'youth_training_general', per: 2.0, exp: 1.04 }]
    },
    youth_residence: {
      cat: 'academy', label: 'Résidence des jeunes', icon: 'home', base: 75000, exp: 1.2,
      benefits: [{ b: 'youth_morale', per: 1.0, exp: 1.02 }]
    },
    academy_perf: {
      cat: 'academy', label: 'Centre de performance', icon: 'activity', base: 50000, exp: 1.2,
      benefits: [{ b: 'youth_physical', per: 2.0, exp: 1.0, start: 60 }]
    },
    academy_shooting: {
      cat: 'academy', label: 'Stand de tir', icon: 'target', base: 50000, exp: 1.2,
      benefits: [{ b: 'youth_attack', per: 2.0, exp: 1.0, start: 60 }]
    },
    academy_passing: {
      cat: 'academy', label: 'Terrain de passes', icon: 'arrow-right', base: 50000, exp: 1.2,
      benefits: [{ b: 'youth_passing', per: 2.0, exp: 1.0, start: 60 }]
    },
    academy_defense: {
      cat: 'academy', label: 'Zone défensive', icon: 'shield', base: 50000, exp: 1.2,
      benefits: [{ b: 'youth_defending', per: 2.0, exp: 1.0, start: 60 }]
    },
    academy_gk: {
      cat: 'academy', label: 'Zone gardiens', icon: 'hand', base: 50000, exp: 1.2,
      benefits: [{ b: 'youth_gk', per: 2.0, exp: 1.0, start: 60 }]
    },
    academy_mental: {
      cat: 'academy', label: 'Salon bien-être', icon: 'brain', base: 50000, exp: 1.2,
      benefits: [
        { b: 'youth_mental', per: 2.0, exp: 1.0, start: 60 },
        { b: 'youth_morale', per: 0.5, exp: 1.0 }
      ]
    },
    club_pitch: {
      cat: 'training', label: 'Terrain d\'entraînement', icon: 'trees', base: 100000, exp: 1.2,
      benefits: [{ b: 'first_training_general', per: 2.0, exp: 1.04 }]
    },
    club_perf: {
      cat: 'training', label: 'Centre de performance', icon: 'activity', base: 100000, exp: 1.2,
      benefits: [
        { b: 'first_physical', per: 2.0, exp: 1.0, start: 60 },
        { b: 'first_injury_resistance', per: 0.1, exp: 1.05 },
        { b: 'first_fitness', per: 0.2, exp: 1.05 }
      ]
    },
    club_shooting: {
      cat: 'training', label: 'Stand de tir', icon: 'target', base: 75000, exp: 1.2,
      benefits: [{ b: 'first_attack', per: 2.0, exp: 1.0, start: 60 }]
    },
    club_passing: {
      cat: 'training', label: 'Terrain de passes', icon: 'arrow-right', base: 75000, exp: 1.2,
      benefits: [{ b: 'first_passing', per: 2.0, exp: 1.0, start: 60 }]
    },
    club_defense: {
      cat: 'training', label: 'Zone défensive', icon: 'shield', base: 75000, exp: 1.2,
      benefits: [{ b: 'first_defending', per: 2.0, exp: 1.0, start: 60 }]
    },
    club_gk: {
      cat: 'training', label: 'Zone gardiens', icon: 'hand', base: 75000, exp: 1.2,
      benefits: [{ b: 'first_gk', per: 2.0, exp: 1.0, start: 60 }]
    },
    medical: {
      cat: 'club', label: 'Centre médical', icon: 'heart-pulse', base: 100000, exp: 1.2,
      benefits: [
        { b: 'first_injury_recovery', per: 0.2, exp: 1.05 },
        { b: 'first_injury_resistance', per: 0.1, exp: 1.05 }
      ]
    },
    club_residence: {
      cat: 'club', label: 'Résidence', icon: 'bed', base: 100000, exp: 1.2,
      benefits: [
        { b: 'first_morale', per: 0.8, exp: 1.0 },
        { b: 'first_settling', per: 1.2, exp: 1.05 }
      ]
    },
    club_mental: {
      cat: 'club', label: 'Salon bien-être', icon: 'brain', base: 100000, exp: 1.2,
      benefits: [
        { b: 'first_mental', per: 2.0, exp: 1.0, start: 60 },
        { b: 'first_morale', per: 0.2, exp: 1.0 },
        { b: 'first_settling', per: 0.5, exp: 1.05 }
      ]
    },
    store: {
      cat: 'store', label: 'Boutique', icon: 'shopping-bag', base: 100000, exp: 1.2,
      benefits: [{ b: 'merchandise', per: 2.0, exp: 1.05 }]
    },
    pitch: {
      cat: 'stadium', label: 'Pelouse', icon: 'sprout', base: 100000, exp: 1.2,
      benefits: [
        { b: 'stadium_injury_resistance', per: 0.2, exp: 1.05 },
        { b: 'home_advantage', per: 0.208, exp: 1.05 }
      ]
    },
    lighting: {
      cat: 'stadium', label: 'Éclairage', icon: 'lightbulb', base: 50000, exp: 1.2,
      benefits: [{ b: 'tv_rights', per: 1.0, exp: 1.0 }]
    },
    seating: {
      cat: 'stadium', label: 'Tribunes', icon: 'users', base: 100000, exp: 1.2,
      benefits: [{ b: 'attendance', per: 2.0, exp: 1.0 }]
    },
    services: {
      cat: 'stadium', label: 'Services', icon: 'utensils', base: 100000, exp: 1.2,
      benefits: [
        { b: 'services_revenue', per: 2.0, exp: 1.05 },
        { b: 'attendance', per: 1.0, exp: 1.0 }
      ]
    }
  };

  const STRUCTURE_IDS = Object.keys(STRUCTURES);

  const BENEFIT_LABELS = {
    youth_training_general: 'Progression jeunes',
    youth_morale: 'Moral des jeunes',
    youth_physical: 'Physique jeunes',
    youth_attack: 'Attaque jeunes',
    youth_passing: 'Passe jeunes',
    youth_defending: 'Défense jeunes',
    youth_gk: 'Gardiens jeunes',
    youth_mental: 'Mental jeunes',
    first_training_general: 'Progression pros',
    first_injury_resistance: 'Résistance blessures',
    first_injury_recovery: 'Récupération blessures',
    first_morale: 'Moral',
    first_settling: 'Intégration',
    first_fitness: 'Forme physique',
    first_physical: 'Physique',
    first_attack: 'Attaque',
    first_passing: 'Passe',
    first_defending: 'Défense',
    first_gk: 'Gardiens',
    first_mental: 'Mental',
    merchandise: 'Merchandising',
    attendance: 'Affluence',
    stadium_injury_resistance: 'Blessures à domicile',
    home_advantage: 'Avantage domicile',
    tv_rights: 'Droits TV',
    services_revenue: 'Recettes buvette'
  };

  const BENEFIT_PREFIX = {
    youth_training_general: 'Jeunes · ',
    youth_morale: 'Jeunes · ',
    youth_physical: 'Jeunes · ',
    youth_attack: 'Jeunes · ',
    youth_passing: 'Jeunes · ',
    youth_defending: 'Jeunes · ',
    youth_gk: 'Jeunes · ',
    youth_mental: 'Jeunes · ',
    first_injury_resistance: 'Pros · ',
    first_injury_recovery: 'Pros · ',
    first_settling: 'Club · ',
    first_fitness: 'Pros · ',
    first_physical: 'Pros · ',
    first_attack: 'Pros · ',
    first_passing: 'Pros · ',
    first_defending: 'Pros · ',
    first_gk: 'Pros · ',
    first_mental: 'Pros · ',
    merchandise: 'Boutique · ',
    attendance: 'Stade · ',
    stadium_injury_resistance: 'Stade · ',
    home_advantage: 'Stade · ',
    tv_rights: 'Média · ',
    services_revenue: 'Stade · '
  };

  function standardLevelFromValue(value) {
    const lv = Math.floor((Number(value) - 60) / 38 * MAX_LEVEL);
    return clamp(lv, 1, MAX_LEVEL);
  }

  function upgradeCost(id, currentLevel) {
    const s = STRUCTURES[id];
    if (!s) return 0;
    const level = clamp(Number(currentLevel) || 1, 1, MAX_LEVEL);
    return Math.round(s.base * level * Math.pow(s.exp, level - 1));
  }

  function benefitsAtLevel(id, level) {
    const s = STRUCTURES[id];
    if (!s) return {};
    const out = {};
    const lv = clamp(Number(level) || 1, 1, MAX_LEVEL);
    s.benefits.forEach(def => {
      const start = def.start != null ? def.start : 0;
      const value = start + def.per * (lv - 1) * Math.pow(def.exp, lv - 1);
      out[def.b] = (out[def.b] || 0) + value;
    });
    return out;
  }

  function computeBenefits(levels) {
    const out = {};
    STRUCTURE_IDS.forEach(id => {
      const lv = levels && levels[id] ? levels[id] : 1;
      const b = benefitsAtLevel(id, lv);
      Object.keys(b).forEach(key => { out[key] = (out[key] || 0) + b[key]; });
    });
    return out;
  }

  /* Niveau estimé pour un club IA, comme FootLord (valeur de l'équipe). */
  function levelsForValue(value) {
    const level = standardLevelFromValue(value);
    const levels = {};
    STRUCTURE_IDS.forEach(id => { levels[id] = level; });
    return levels;
  }

  function integrity(lastDateISO, currentISO) {
    if (!lastDateISO || !currentISO) return 1;
    const a = Date.parse(lastDateISO + 'T00:00:00Z');
    const b = Date.parse(currentISO + 'T00:00:00Z');
    if (!isFinite(a) || !isFinite(b)) return 1;
    const elapsed = Math.max(0, Math.round((b - a) / 86400000));
    return clamp(1 - elapsed / INTEGRITY_DECAY_DAYS, 0, 1);
  }

  function repairCost(id, level, integrityValue) {
    const cost = upgradeCost(id, level);
    return Math.round(cost * (1 - clamp(integrityValue, 0, 1)) / 2);
  }

  /* ── Staff ──────────────────────────────────────────────── */
  const STAFF_TYPES = {
    coach: { label: 'Entraîneur', short: 'Pros', icon: 'users', salaryMod: 0.5, ageMin: 30, ageMax: 60 },
    academy_coach: { label: 'Entraîneur académie', short: 'Jeunes', icon: 'graduation-cap', salaryMod: 0.25, ageMin: 30, ageMax: 60 },
    scout: { label: 'Scout', short: 'Scout', icon: 'search', salaryMod: 0.25, ageMin: 25, ageMax: 55 }
  };
  const STAFF_TYPE_KEYS = Object.keys(STAFF_TYPES);
  const SKILL_KEYS = ['DEF', 'PAS', 'SHO', 'PAC', 'PHY', 'MEN', 'GKP'];
  const SKILL_LABELS = { DEF: 'DEF', PAS: 'PAS', SHO: 'SHO', PAC: 'PAC', PHY: 'PHY', MEN: 'MEN', GKP: 'GKP' };
  const SCOUT_ROLES = ['GK', 'CD', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'];
  const ROLE_TO_POS = {
    GK: 'GK', CD: 'DC', LB: 'DG', RB: 'DD', CDM: 'MDF', CM: 'MC',
    CAM: 'MOC', LM: 'MG', RM: 'MD', LW: 'AG', RW: 'AD', ST: 'BU'
  };

  function staffSalaryBase(value, age) {
    let s = Math.max(1, Number(value) || 1);
    for (let i = 0; i < 11; i += 1) s = s * (Number(value) || 1) / 25;
    s /= 15;
    const modAge = age >= 16 ? Math.pow(Math.max(1, age - 15), 0.25) : 1 / Math.sqrt(Math.max(1, 17 - age));
    let salary = Math.round(s * modAge);
    if (salary < 100000) salary += Math.round((100000 - salary) / 5);
    return Math.max(1000, salary);
  }

  function staffSalary(type, value, age) {
    const def = STAFF_TYPES[type] || STAFF_TYPES.coach;
    const overall = clamp(Number(value) || 60, 40, 95);
    const fake = { overall, age: Number(age) || 40, potential: overall, contract: 3 };
    let annual = 0;
    if (D.playerValue && D.playerWage) {
      const marketValue = D.playerValue(fake);
      fake.value = marketValue;
      annual = D.playerWage(fake) * 52;
    } else {
      annual = staffSalaryBase(value, age);
    }
    return Math.max(12000, Math.round(annual * def.salaryMod / 1000) * 1000);
  }

  function staffValue(skills) {
    const vals = SKILL_KEYS.map(k => Number(skills && skills[k]) || 0);
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }

  /* ── Progression ────────────────────────────────────────── */
  const BENEFIT_TO_ATTRS_YOUTH = {
    youth_physical: ['PAC', 'PHY'],
    youth_attack: ['SHO'],
    youth_passing: ['PAS'],
    youth_gk: ['GKP'],
    youth_defending: ['DEF'],
    youth_mental: ['MEN']
  };
  const BENEFIT_TO_ATTRS_FIRST = {
    first_physical: ['PAC', 'PHY'],
    first_attack: ['SHO'],
    first_passing: ['PAS'],
    first_gk: ['GKP'],
    first_defending: ['DEF'],
    first_mental: ['MEN']
  };

  function normalizedAttrBenefits(benefits, pValue, academy) {
    const map = academy ? BENEFIT_TO_ATTRS_YOUTH : BENEFIT_TO_ATTRS_FIRST;
    const totals = { DEF: 0, PAS: 0, SHO: 0, PAC: 0, PHY: 0, MEN: 0, GKP: 0 };
    Object.keys(map).forEach(key => {
      const v = Number(benefits && benefits[key]) || 0;
      if (!v) return;
      map[key].forEach(attr => { totals[attr] += v; });
    });
    const out = {};
    ATTRS.forEach(attr => {
      const bv = totals[attr];
      const diff = bv - pValue;
      const mod = diff > 0 ? diff * 2 : diff;
      out[attr] = mod / 100 + 1;
    });
    return out;
  }

  function trainingDeltas(opts) {
    const o = opts || {};
    const days = Math.max(0, Number(o.days) || 0);
    if (days <= 0) return {};
    const academy = !!o.academy;
    const neutral = !!o.neutral;
    const pValue = Math.max(1, Number(o.pValue) || 1) + (academy ? 15 : 0);
    const age = Number(o.age) || 24;
    const role = o.role || 'CM';
    const secondRole = o.secondRole || '';
    const benefits = o.benefits || {};
    const coach = o.coach || null;
    const morale = Number(o.morale);
    const injured = !!o.injured;

    let mod = 7.5;
    const mImpact = 1.0;
    const tImpact = 0.25;
    const aMod = 0.33;
    const normalizer = days / 375;

    const trainingKey = academy ? 'youth_training_general' : 'first_training_general';
    let trainingGeneral = neutral ? 0.6 : 1 + (Number(benefits[trainingKey]) || 0) / 100;
    if (neutral) trainingGeneral = 1;
    const injuredMod = injured && !neutral ? 0.5 : 1;
    const baseValue = clamp((pValue - 50) / 50, 0, 1);
    const valueMod = 1.2 - baseValue * 0.4;
    const moraleMod = neutral || !isFinite(morale) ? 1 : 1 + 0.12 * (morale - 62) / 100;
    const multiplierMod = trainingGeneral * injuredMod * valueMod * moraleMod;
    mod *= 1 + (multiplierMod - 1) * mImpact;

    const values = {};
    ATTRS.forEach(attr => { values[attr] = mod; });

    if (neutral) {
      ATTRS.forEach(attr => { values[attr] = (values[attr] - 1) * tImpact + 1; });
    } else {
      const attrBenefits = normalizedAttrBenefits(benefits, pValue, academy);
      ATTRS.forEach(attr => {
        const c = coach ? Number(coach[attr]) / pValue : (pValue - 10) / pValue;
        const s = attrBenefits[attr];
        values[attr] = (values[attr] * c * s - 1) * tImpact + 1;
      });
    }

    const yearsOver15 = Math.max(0, age - 15);
    const ageMod = -Math.pow(yearsOver15, 0.85);
    const additiveMod = ageMod * aMod;
    const roleMod = roleMods(role, secondRole);

    const deltas = {};
    ATTRS.forEach(attr => {
      deltas[attr] = (values[attr] + additiveMod) * normalizer * (roleMod[attr] || 0);
    });

    if (!neutral && injured) {
      const loss = 0.2 * days / TRAINING_INTERVAL_DAYS;
      ATTRS.forEach(attr => { deltas[attr] = Math.min(deltas[attr], 0) - loss; });
    }
    return deltas;
  }

  /* Progression liée à la note de match (formule FootLord). */
  function matchDeltas(opts) {
    const o = opts || {};
    const rating = Number(o.rating);
    const isHome = !!o.isHome;
    const role = o.role || 'CM';
    const secondRole = o.secondRole || '';
    let teamValue = Number(o.teamValue) || 60;
    let oppValue = Number(o.oppValue) || 60;
    let pValue = Number(o.pValue) || 60;
    if (isHome) {
      teamValue *= 1.05;
      pValue *= 1.05;
    } else {
      oppValue *= 1.05;
    }
    let effRating = rating;
    if (oppValue > teamValue && rating >= 0) {
      if (rating < 4) effRating += 1;
      else if (rating < 5) effRating += 0.5 + (5 - rating) / 2;
      else if (rating < 6) effRating += (6 - rating) / 2;
    }
    let mod = 0;
    if (rating < 0) {
      mod += -0.525 / 50;
      if (role === 'GK') mod /= 2.5;
    } else {
      const base = effRating <= 6
        ? (effRating - 3) / 3 * 8 - 8
        : (effRating - 6) / 4 * 8;
      mod += (base + 0.5) / 50;
      if (oppValue > pValue) {
        let k = 0;
        while (oppValue > pValue + k && k < 100) { mod += 0.1 / 30; k += 1; }
      } else if (oppValue < pValue) {
        let k = 0;
        while (oppValue < pValue - k && k < 100) { mod -= 0.1 / 30; k += 1; }
      }
      if (role === 'GK') mod /= 1.5;
    }
    let valueMod;
    if (pValue >= 60) valueMod = 1;
    else {
      valueMod = 1 + (pValue - 60) / 50;
      if (mod > 0) valueMod = 1 / valueMod;
    }
    valueMod = clamp(valueMod, 0.5, 1.5);
    mod *= 2 * valueMod;
    mod = clamp(mod, -0.1, 0.1);
    const roleMod = roleMods(role, secondRole);
    const out = {};
    ATTRS.forEach(attr => { out[attr] = clamp((roleMod[attr] || 0) * mod, -1, 1); });
    return out;
  }

  function bestSecondRole(player) {
    if (!player || !Array.isArray(player.altPos) || !player.altPos.length) return '';
    return D.POS_TO_ROLE[player.altPos[0]] || '';
  }

  function roleOf(player) {
    if (!player) return 'CM';
    return D.POS_TO_ROLE[player.pos] || 'CM';
  }

  /* Skills explicites : les formules FootLord travaillent sur 7 notes. */
  function ensureSkills(player) {
    if (!player) return null;
    if (player.skills && player.skillsVersion === 2) return player.skills;
    const s = D.playerSkills ? D.playerSkills(player) : { DEF: 50, PAS: 50, SHO: 50, PAC: 50, PHY: 50, MEN: 50, GKP: 0 };
    player.skills = {
      DEF: clamp(Number(s.DEF) || 0, 1, 99),
      PAS: clamp(Number(s.PAS) || 0, 1, 99),
      SHO: clamp(Number(s.SHO) || 0, 1, 99),
      PAC: clamp(Number(s.PAC) || 0, 1, 99),
      PHY: clamp(Number(s.PHY) || 0, 1, 99),
      MEN: clamp(Number(s.MEN) || 0, 1, 99),
      GKP: clamp(Number(s.GKP) || 0, 0, 99)
    };
    player.skillsVersion = 2;
    return player.skills;
  }

  function weightedSkillValue(player) {
    ensureSkills(player);
    const role = roleOf(player);
    const s = player.skills;
    if (role === 'GK') {
      const fam = D.FAMILIARITY ? D.FAMILIARITY[clamp((player.rolesLevel && player.rolesLevel.GK) || 10, 0, 10)] : 1;
      return s.GKP * fam;
    }
    const weights = D.ROLE_WEIGHTS && D.ROLE_WEIGHTS[role];
    if (!weights) return (s.DEF + s.PAS + s.SHO + s.PAC + s.PHY + s.MEN) / 6;
    const vals = [s.DEF, s.PAS, s.SHO, s.PAC, s.PHY, s.MEN];
    const total = weights.reduce((a, b) => a + b, 0);
    const score = weights.reduce((sum, w, i) => sum + w * vals[i], 0) / total;
    const level = player.rolesLevel && player.rolesLevel[role] != null ? player.rolesLevel[role] : 10;
    const fam = D.FAMILIARITY ? D.FAMILIARITY[clamp(level, 0, 10)] : 1;
    return score * fam;
  }

  function syncSkillAttributes(player, deltas) {
    ensureSkills(player);
    const before = weightedSkillValue(player);
    const a = player.attrs || (player.attrs = {});
    const nested = player.attributes || (player.attributes = {});
    const tech = nested.technique || (nested.technique = {});
    const mental = nested.mental || (nested.mental = {});
    const phys = nested.physique || (nested.physique = {});
    const keeper = nested.gardien || (nested.gardien = {});
    const bump = (obj, key, delta, min, max) => {
      if (obj[key] == null) return;
      obj[key] = clamp(Number(obj[key]) + delta, min, max);
    };
    ATTRS.forEach(attr => {
      const delta = Number(deltas[attr]) || 0;
      if (!delta) return;
      player.skills[attr] = clamp(player.skills[attr] + delta, attr === 'GKP' ? 0 : 1, 99);
      const flatDelta = delta;
      if (attr === 'DEF') {
        bump(a, 'defend', flatDelta, 20, 95);
        bump(mental, 'placement', flatDelta, 20, 95);
      } else if (attr === 'PAS') {
        bump(a, 'pass', flatDelta, 20, 95);
        bump(tech, 'passe', flatDelta, 20, 95);
      } else if (attr === 'SHO') {
        bump(a, 'shoot', flatDelta, 20, 95);
        bump(tech, 'finition', flatDelta, 20, 95);
      } else if (attr === 'PAC') {
        bump(a, 'pace', flatDelta, 20, 95);
        bump(phys, 'vitesse', flatDelta, 20, 95);
      } else if (attr === 'PHY') {
        bump(a, 'physical', flatDelta, 20, 95);
        bump(phys, 'force', flatDelta, 20, 95);
        bump(phys, 'endurance', flatDelta, 20, 95);
        bump(phys, 'detente', flatDelta, 20, 95);
      } else if (attr === 'MEN') {
        ['vision', 'decision', 'sang_froid', 'agressivite', 'placement'].forEach(k => bump(mental, k, flatDelta, 20, 95));
      } else if (attr === 'GKP') {
        bump(a, 'reflexes', flatDelta, 20, 95);
        bump(a, 'handling', flatDelta, 20, 95);
        bump(keeper, 'reflexe', flatDelta, 20, 95);
        bump(keeper, 'plongeon', flatDelta, 20, 95);
        bump(keeper, 'main', flatDelta, 20, 95);
        bump(keeper, 'relance', flatDelta, 20, 95);
      }
    });
    const after = weightedSkillValue(player);
    const change = after - before;
    player.overallExact = clamp((Number(player.overallExact) || Number(player.overall) || 60) + change, 40, 95);
    player.overall = clamp(Math.round(player.overallExact), 40, 95);
    if (player.potential != null && player.overall > player.potential) player.potential = player.overall;
    if (D.playerValue) player.value = D.playerValue(player);
    return change;
  }

  function applyTraining(player, days, context) {
    const c = context || {};
    const deltas = trainingDeltas({
      days,
      age: player.age,
      pValue: Number(c.pValue != null ? c.pValue : weightedSkillValue(player)),
      role: roleOf(player),
      secondRole: bestSecondRole(player),
      academy: !!player.academy,
      benefits: c.benefits || {},
      coach: c.coach || null,
      morale: player.morale != null ? player.morale : 62,
      injured: c.injured != null ? !!c.injured : Number(player.injury) > 0,
      neutral: !!c.neutral
    });
    return syncSkillAttributes(player, deltas);
  }

  function applyMatch(player, opts) {
    const o = opts || {};
    const deltas = matchDeltas({
      rating: o.rating,
      isHome: o.isHome,
      role: roleOf(player),
      secondRole: bestSecondRole(player),
      teamValue: o.teamValue,
      oppValue: o.oppValue,
      pValue: Number(o.pValue != null ? o.pValue : weightedSkillValue(player))
    });
    return syncSkillAttributes(player, deltas);
  }

  function compressYouthValue(value) {
    const v = Number(value) || 0;
    if (v >= 75) return 72.5 + (v - 75) / 4;
    if (v >= 70) return 70 + (v - 70) / 2;
    return v;
  }

  function scoutAnchorValue(scoutValue, rand) {
    const sv = Number(scoutValue) || 50;
    const k = clamp((sv - 50) / 2, 0, 25);
    const r = rand == null ? Math.random() : rand;
    return sv - (k - 2 + r * 4);
  }

  EFM.fl = {
    ATTRS,
    TRAINING_INTERVAL_DAYS,
    MAX_TRAINING_DAYS_CAP,
    MAX_LEVEL,
    INTEGRITY_DECAY_DAYS,
    CATS,
    STRUCTURES,
    STRUCTURE_IDS,
    BENEFIT_LABELS,
    BENEFIT_PREFIX,
    STAFF_TYPES,
    STAFF_TYPE_KEYS,
    SKILL_KEYS,
    SKILL_LABELS,
    SCOUT_ROLES,
    ROLE_TO_POS,
    ROLE_MOD,
    roleMods,
    standardLevelFromValue,
    upgradeCost,
    benefitsAtLevel,
    computeBenefits,
    levelsForValue,
    integrity,
    repairCost,
    staffSalaryBase,
    staffSalary,
    staffValue,
    trainingDeltas,
    matchDeltas,
    bestSecondRole,
    roleOf,
    ensureSkills,
    weightedSkillValue,
    syncSkillAttributes,
    applyTraining,
    applyMatch,
    compressYouthValue,
    scoutAnchorValue
  };
})();
