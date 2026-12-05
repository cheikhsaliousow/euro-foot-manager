/* ============================================================
   EURO FOOT MANAGER — interface
   ============================================================ */
(function () {
  'use strict';

  const D = window.EFM.data;
  const E = window.EFM.engine;

  let state = null;
  let currentView = 'accueil';
  let selectedClubId = null;
  let showAllCalendar = false;
  let matchRound = null;
let matchLiveTimer = null;
let matchLiveHalfTimer = null;
  let matchLiveActive = false;
  let matchLiveFinished = false;
  let matchSnapshot = null;
  let postMatchData = null;
  let postMatchTab = 'summary';
  let postMatchOpenedAt = 0;
  let confirmCallback = null;
  let squadFilter = 'all';
  let mailSelected = null;
  let mailFilter = 'all';
  let mailQuery = '';
  let mailMobileOpen = false;
  let clubTab = 'club';
  let transferHistorySeason = null;
  let clubStructureCat = 'academy';
  let staffTab = 'coach';
  let loanDraft = null;
  
  const VIEWS = {
    accueil: ['Tableau de bord', 'Votre club en un coup d\'œil'],
    effectif: ['Effectif', 'Les hommes forts de votre vestiaire'],
    tactique: ['Tactique', 'Composez votre onze et choisissez vos consignes'],
    matchs: ['Résultats', 'Résultats, forme et prochaine rencontre'],
    calendrier: ['Calendrier', 'Toutes les échéances de la saison'],
    plus: ['Plus', 'Tous les outils du manager'],
    transferts: ['Transferts', 'Recrutez et vendez sur le marché'],
    mail: ['Messagerie', 'Messages des sponsors et du club'],
    classement: ['Classement', 'La course au titre, journée après journée'],
    finances: ['Finances', 'Budget, salaires et résultats'],
    entrainement: ['Entraînement', 'Faites progresser votre groupe'],
    club: ['Mon club', 'Infrastructures, objectif et histoire'],
    carriere: ['Carrière', 'Contrat, confiance et offres des clubs'],
    social: ['Réseaux', 'Supporters, presse et réactions'],
    coupes: ['Coupes', 'Les 66 coupes nationales et les coupes de la Ligue'],
    europe: ['Europe', 'La Ligue des champions, journée après journée'],
    monde: ['Monde', 'CAF, Libertadores, AFC et CONCACAF'],
    recompenses: ['Récompenses', 'Le palmarès de la saison'],
    selections: ['Sélections', 'L\'Euro et la Coupe du monde des nations'],
    parametres: ['Paramètres', 'Sauvegarde et préférences']
  };
  const MORE_VIEWS = ['plus', 'calendrier', 'transferts', 'mail', 'classement', 'finances', 'entrainement', 'club', 'carriere', 'social', 'coupes', 'europe', 'monde', 'selections', 'recompenses', 'parametres'];

  /* ── Petits helpers ─────────────────────────────────────── */
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clubOf = (id) => (D.findClub ? D.findClub(id) : D.CLUB_BY_ID[id]);
  let selectedLeagueId = (D.LEAGUES.find(l => l.id === 'fr') || D.LEAGUES[0] || {}).id || 'fr';
  const leagueOf = (s) => (s && D.LEAGUE_BY_ID[s.leagueId]) || D.LEAGUE_BY_ID[selectedLeagueId] || D.LEAGUES[0] || { name: 'Championnat', clubs: D.CLUBS, country: '' };
  const leagueNameOf = (s) => leagueOf(s).name;
  const money = D.money;
  const ord = (n) => (n === 1 ? '1er' : n + 'e');
  const ordPlace = (n) => (n === 1 ? '1re' : n + 'e');
  const ptsLabel = (n) => n + (n === 1 ? ' pt' : ' pts');
  const roundTag = (n) => (n > 0 ? 'J' + n : 'Avant-saison');

  function inkFor(club) {
    const hex = (club.c1 || '#0f172a').replace('#', '');
    const r = parseInt(hex.slice(0, 2), 16) || 15;
    const g = parseInt(hex.slice(2, 4), 16) || 23;
    const b = parseInt(hex.slice(4, 6), 16) || 42;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.62 ? '#0f172a' : '#ffffff';
  }

  function crest(club, size, extra) {
    if (!club) return '';
    const cls = 'club-crest club-crest--' + (size || 'sm') + (club.logo ? ' club-crest--logo' : '') + ' ' + (extra || '');
    const style = '--c1:' + club.c1 + ';--c2:' + club.c2 + ';--ink:' + inkFor(club);
    if (club.logo) return '<span class="' + cls + '" style="' + style + '"><img src="' + club.logo + '" alt="' + esc(club.name) + '" loading="lazy"></span>';
    return '<span class="' + cls + '" style="' + style + '">' + club.short + '</span>';
  }
  function sponsorLogo(sponsor, size) {
    if (!sponsor) return '';
    const cls = 'sponsor-logo sponsor-logo--' + (size || 'md');
    if (sponsor.logo) return '<span class="' + cls + '"><img src="' + sponsor.logo + '" alt="' + esc(sponsor.name) + '"></span>';
    return '<span class="' + cls + ' sponsor-logo--text">' + esc(String(sponsor.name || '?').slice(0, 2).toUpperCase()) + '</span>';
  }
  function sponsorSlots() {
    if (D.SPONSOR_SLOTS && D.SPONSOR_SLOTS.length) return D.SPONSOR_SLOTS;
    if (window.EFM && window.EFM.sponsors && window.EFM.sponsors.SLOTS) return window.EFM.sponsors.SLOTS;
    return [];
  }
  function sponsorSlot(id) {
    const slots = sponsorSlots();
    return slots.find(s => s.id === id) || slots[0] || { id: 'main', label: 'Sponsor', short: 'Sponsor', badge: 'Sponsor', icon: 'handshake' };
  }
  function posBadge(pos) {
    const cat = D.posCategory(pos);
    return '<span class="pos-badge pos-' + cat + '">' + pos + '</span>';
  }
  const FLAG_CODES = {
    FR: 'fr', ES: 'es', IT: 'it', DE: 'de', PT: 'pt', NL: 'nl', BE: 'be', DK: 'dk',
    PL: 'pl', GR: 'gr', RS: 'rs', ENG: 'gb-eng', SCO: 'gb-sct', WAL: 'gb-wls', NIR: 'gb-nir',
    BR: 'br', TR: 'tr', HR: 'hr', CH: 'ch',
    AT: 'at', UA: 'ua', CZ: 'cz', SE: 'se', NO: 'no', HU: 'hu', RO: 'ro',
    IE: 'ie', AR: 'ar', UY: 'uy', CO: 'co', EC: 'ec', PY: 'py', US: 'us', MX: 'mx',
    CA: 'ca', CR: 'cr', PA: 'pa', MA: 'ma', SN: 'sn', NG: 'ng', EG: 'eg', DZ: 'dz',
    TN: 'tn', JP: 'jp', KR: 'kr', IR: 'ir', AU: 'au', SA: 'sa', QA: 'qa', NZ: 'nz'
  };

  function flagHTML(nat) {
    if (!nat || nat === 'AF') return '<span class="flag-icon flag-icon--int">🌍</span>';
    const code = (window.EFM.world && window.EFM.world.FLAGS && window.EFM.world.FLAGS[nat]) || FLAG_CODES[nat]
      || (String(nat).length === 2 ? String(nat).toLowerCase() : null);
    if (!code) return '<span class="flag-icon flag-icon--int">🌍</span>';
    return '<img src="assets/flags/' + code + '.png" alt="' + esc(nat) + '" class="flag-icon" loading="lazy">';
  }

  function natLabel(nat) {
    return flagHTML(nat) + ' <span>' + (nat === 'AF' ? 'INT' : esc(nat)) + '</span>';
  }
  function shortName(p) {
    return (p.first ? p.first.charAt(0) + '. ' : '') + p.last;
  }
  function ovrBadge(o) {
    return '<span class="ovr ' + D.ovrClass(o) + '">' + o + '</span>';
  }
  function formPills(form, max) {
    if (!form || !form.length) return '<span class="text-[10px] text-slate-400">—</span>';
    return form.slice(-(max || 5)).map(f => '<span class="form-pill form-' + f + '">' + (f === 'W' ? 'V' : f === 'D' ? 'N' : 'D') + '</span>').join(' ');
  }
  function stars(rating) {
    const n = Math.max(1, Math.min(5, Math.round((rating - 55) / 6.5)));
    let out = '';
    for (let i = 0; i < 5; i++) {
      out += '<svg class="quality-star ' + (i < n ? 'text-amber-400' : 'text-slate-600') + '" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z"/></svg>';
    }
    return '<span class="inline-flex items-center gap-0.5">' + out + '</span>';
  }
  function bar(value, color, max) {
    const pct = Math.max(0, Math.min(100, value / (max || 100) * 100));
    return '<div class="bar ' + (color || '') + '"><span style="width:' + pct.toFixed(1) + '%"></span></div>';
  }
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  function avRating(p) {
    return p.apps ? (p.ratingSum / p.apps).toFixed(2).replace('.', ',') : '—';
  }
  function fmtDateRound(roundNo) {
    const iso = E.ensureCalendar(state).league[roundNo];
    return 'Journée ' + roundNo + ' / ' + E.roundsOf(state) + (iso ? ' · ' + E.fmtDateShort(iso) : '');
  }

  function toast(message, tone) {
    const wrap = $('#toast');
    const txt = $('#toastText');
    const icon = $('#toastIcon');
    txt.textContent = message;
    icon.className = 'w-4 h-4 shrink-0 ' + (tone === 'error' ? 'text-rose-400' : tone === 'warn' ? 'text-amber-400' : 'text-emerald-400');
    wrap.classList.remove('hidden');
    wrap.classList.remove('toast-in');
    void wrap.offsetWidth;
    wrap.classList.add('toast-in');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => wrap.classList.add('hidden'), 3200);
  }

  function showModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    if (window.lucide) lucide.createIcons();
  }
  function hideModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    const anyOpen = ['player-modal', 'match-modal', 'news-modal'].some(mid => {
      const m = document.getElementById(mid);
      return m && !m.classList.contains('hidden');
    });
    if (!anyOpen) document.body.style.overflow = '';
  }

  function refreshIcons() { if (window.lucide) lucide.createIcons(); }

  /* Voile de chargement : la signature d'un club peut prendre quelques
     secondes (effectif, championnat, coupes). On laisse le navigateur
     peindre le voile avant le calcul. */
  function withBusy(label, fn) {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(15,23,42,.55);display:grid;place-items:center;backdrop-filter:blur(2px)';
    el.innerHTML = '<div style="background:#0f172a;color:#fff;border-radius:14px;padding:18px 22px;font-weight:700;font-size:13px;display:flex;gap:10px;align-items:center"><span class="busy-spin"></span>' + esc(label) + '</div>';
    document.body.appendChild(el);
    setTimeout(() => {
      try { fn(); } finally { el.remove(); }
    }, 100);
  }

  function save() {
    if (!state) return;
    E.save(state);
    renderHeader();
  }

  /* ── En-tête ────────────────────────────────────────────── */
  function renderHeader() {
    if (!state) return;
    const club = clubOf(state.clubId);
    const topCrest = $('#top-club-crest');
    topCrest.style.setProperty('--c1', club.c1);
    topCrest.style.setProperty('--c2', club.c2);
    topCrest.style.setProperty('--ink', inkFor(club));
    if (club.logo) {
      topCrest.style.background = 'transparent';
      topCrest.innerHTML = '<img src="' + club.logo + '" alt="' + esc(club.name) + '" style="width:100%;height:100%;object-fit:contain;display:block">';
    } else {
      topCrest.style.background = '#0f172a';
      topCrest.textContent = club.short;
    }
    $('#top-club-name').textContent = club.short + ' · ' + club.country;
    $('#topSeason').textContent = 'Saison ' + E.seasonLabel(state);
    const gameDate = document.getElementById('gameDate');
    const gameClock = document.getElementById('gameClock');
    if (gameDate) gameDate.textContent = E.fmtDateLong(E.todayISO(state));
    if (gameClock) gameClock.textContent = state.seasonOver ? 'Fin' : 'J' + Math.min(state.round + 1, E.roundsOf(state));
    const topRound = document.getElementById('topRound');
    if (topRound) topRound.textContent = state.seasonOver ? 'Saison terminée' : 'Journée ' + Math.min(state.round + 1, E.roundsOf(state)) + ' / ' + E.roundsOf(state);
    const budgetEl = document.getElementById('budgetAmount');
    if (budgetEl) budgetEl.textContent = money(state.budget);
    const unread = E.unreadCount(state);
    const badge = $('#news-badge');
    if (badge) {
      badge.textContent = unread;
      badge.classList.toggle('hidden', unread === 0);
    }
    const unreadOffers = (state.offers || []).filter(o => o.status === 'pending' && !o.read && (!o.date || o.date <= E.todayISO(state))).length;
    const unreadRequests = (state.playerRequests || []).filter(r => r.status === 'pending' && !r.read).length;
    const unreadMail = E.unreadMailCount(state) + unread + unreadOffers + unreadRequests;
    const mailBadge = $('#mail-badge');
    if (mailBadge) {
      mailBadge.textContent = unreadMail;
      mailBadge.classList.toggle('hidden', unreadMail === 0);
    }
    const gift = document.getElementById('gift-btn');
    if (gift) gift.classList.toggle('hidden', !(state.seasonOver || (state.awards && state.awards.length)));
  }

  /* ── Navigation ─────────────────────────────────────────── */
  const PAGE_BACKGROUNDS = { accueil: 'accueil', effectif: 'effectif', tactique: 'tactique', matchs: 'matchs' };

  function showView(name) {
    if (!VIEWS[name]) name = 'accueil';
    currentView = name;
    if (name !== 'mail') mailMobileOpen = false;
    const heading = document.getElementById('pageHeading');
    if (heading) heading.classList.toggle('hidden', name === 'accueil' || name === 'mail');
    if (name === 'calendrier') {
      calMonth = null;
      calSelected = null;
    }
    if (name === 'matchs') matchRound = null;
    document.body.dataset.background = MORE_VIEWS.includes(name) ? 'plus' : (PAGE_BACKGROUNDS[name] || '');
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('hidden', v.dataset.viewName !== name));
    document.querySelectorAll('.nav-item[data-view]').forEach(btn => btn.classList.toggle('active', btn.dataset.view === name));
    const inMore = MORE_VIEWS.includes(name);
    const more = $('#more-menu-btn');
    const moreM = $('#more-menu-btn-mobile');
    if (more) more.classList.toggle('active', inMore);
    if (moreM) moreM.classList.toggle('active', inMore);

    const meta = VIEWS[name];
    $('#pageTitle').textContent = meta[0];
    $('#pageSubtitle').textContent = meta[1];
    $('#mobile-view-title').textContent = meta[0];
    updatePageDate();

    renderView(name);
    renderHeader();
    window.scrollTo(0, 0);
    refreshIcons();
  }

  function updatePageDate() {
    if (!state) return;
    const date = $('#pageDate');
    const hide = currentView === 'plus' || currentView === 'parametres';
    date.textContent = hide ? '' : 'Saison ' + E.seasonLabel(state) + ' · ' + E.fmtDateLong(E.todayISO(state)) + (state.seasonOver ? ' · saison terminée' : ' · journée ' + Math.min(state.round + 1, E.roundsOf(state)) + ' / ' + E.roundsOf(state));
    date.classList.toggle('hidden', !date.textContent);
  }

  function renderView(name) {
    switch (name) {
      case 'accueil': renderAccueil(); break;
      case 'effectif': renderEffectif(); break;
      case 'tactique': renderTactique(); break;
      case 'matchs': renderMatchs(); break;
      case 'calendrier': renderCalendrier(); break;
      case 'plus': renderPlus(); break;
      case 'transferts': renderTransferts(); break;
      case 'mail': renderMail(); break;
      case 'classement': renderClassement(); break;
      case 'finances': renderFinances(); break;
      case 'entrainement': renderEntrainement(); break;
      case 'club': renderClub(); break;
      case 'carriere': renderCarriere(); break;
      case 'social': renderSocial(); break;
      case 'coupes': renderCoupes(); break;
      case 'europe': renderEurope(); break;
      case 'monde': renderMonde(); break;
      case 'recompenses': renderRecompenses(); break;
      case 'selections': renderSelections(); break;
      case 'parametres': renderParametres(); break;
    }
  }
  function renderCurrent() { renderView(currentView); renderHeader(); updatePageDate(); refreshIcons(); }

  /* ── Cartes réutilisables ───────────────────────────────── */
  function nextMatchCard(compact) {
    const dueNow = E.dueMatchInfo(state);
    const leagueFx = E.nextFixture(state);
    const fx = dueNow && dueNow.home && dueNow.away
      ? {
          home: dueNow.home,
          away: dueNow.away,
          round: dueNow.kind === 'league' ? (state.round || 0) + 1 : (leagueFx ? leagueFx.round : 0)
        }
      : leagueFx;
    if (!fx) {
      if (state.seasonOver) {
        if (state.promotionPending) {
          return '<div class="panel p-6 text-center">' +
            '<div class="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-600 grid place-items-center"><i data-lucide="trophy" class="w-6 h-6"></i></div>' +
            '<h3 class="mt-3 text-[16px] font-semibold">Barrages de promotion</h3>' +
            '<p class="mt-1 text-[11px] text-slate-600">Votre club doit disputer les barrages pour valider sa montée. Jouez votre match avant de lancer la saison suivante.</p>' +
            '<button type="button" data-action="play-promotion-playoff" class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-semibold text-white"><i data-lucide="play" class="w-3.5 h-3.5"></i> Jouer le barrage</button>' +
            '</div>';
        }
        const row = E.userRow(state);
        const table = E.tableView(state);
        const change = state.divisionChange;
        const changeLine = change
          ? '<p class="mt-1 text-[11px] font-semibold ' + (change.direction === 'up' ? 'text-emerald-700' : 'text-rose-700') + '">' +
            (change.direction === 'up' ? 'Montée en ' : 'Relégation en ') + esc(change.to) + (change.viaPlayoff ? ' via les barrages' : '') + ' pour la saison prochaine.</p>'
          : '';
        return '<div class="panel p-6 text-center">' +
          '<div class="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-600 grid place-items-center"><i data-lucide="trophy" class="w-6 h-6"></i></div>' +
          '<h3 class="mt-3 text-[16px] font-semibold">Saison terminée</h3>' +
          '<p class="mt-1 text-[11px] text-slate-600">Vous terminez ' + ord(row.pos) + ' avec ' + row.pts + ' points. Champion : ' + table[0].club.name + '.</p>' +
          changeLine +
          '<button type="button" data-action="new-season" class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-semibold text-white"><i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Lancer la saison suivante</button>' +
          '</div>';
      }
      return '<div class="panel p-6 text-center text-[11px] text-slate-500">Aucun match programmé.</div>';
    }
    const due = dueNow;
    const home = clubOf(fx.home), away = clubOf(fx.away);
    const isHome = fx.home === state.clubId;
    const opp = isHome ? away : home;
    const myForm = E.formOf(state, state.clubId);
    const oppForm = E.formOf(state, opp.id);
    const row = E.userRow(state);
    const matchDate = due && due.date ? due.date : (leagueFx ? E.ensureCalendar(state).league[leagueFx.round] : null);
    const daysTo = matchDate ? E.daysBetween(E.todayISO(state), matchDate) : null;
    const countdown = daysTo == null ? '' : daysTo <= 0 ? 'Aujourd\'hui' : 'J-' + daysTo;
    const compLine = due
      ? esc(due.label) + (due.date ? ' · ' + E.fmtDateShort(due.date) : '') + (isHome ? ' · à domicile' : ' · à l\'extérieur')
      : fmtDateRound(fx.round) + (isHome ? ' · à domicile' : ' · à l\'extérieur');
    const centerTag = due
      ? (due.kind === 'league' ? 'J' + ((state.round || 0) + 1)
        : due.kind === 'friendly' ? 'Amical'
        : due.kind === 'cup' ? 'Coupe'
        : due.kind === 'ucl' ? 'LDC'
        : due.kind === 'uel' ? 'UEL' : 'Match')
      : 'J' + fx.round;

    return '<div class="panel overflow-hidden">' +
      '<div class="panel-head"><div class="flex items-center gap-2"><i data-lucide="calendar-clock" class="w-4 h-4 text-slate-500"></i><div><p class="panel-title">Prochain match</p><p class="panel-sub">' + compLine + '</p></div></div>' +
      '<span class="ml-auto chip-stat bg-slate-100 text-slate-700">' + (countdown ? countdown + ' · ' : '') + (isHome ? 'Vous recevez' : 'Déplacement') + '</span></div>' +
      '<div class="p-4 md:p-5">' +
        '<div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">' +
          '<div class="flex flex-col items-center gap-1.5 text-center">' + crest(home, 'lg') + '<p class="text-[12px] font-semibold text-slate-900 leading-tight">' + esc(home.name) + '</p><p class="text-[9px] text-slate-500">' + esc(home.stadiumName) + '</p><div class="flex gap-1">' + formPills(E.formOf(state, home.id), 5) + '</div></div>' +
          '<div class="text-center px-1"><p class="text-[9px] font-bold uppercase tracking-widest text-slate-400">vs</p><p class="mt-1 text-[11px] font-semibold text-slate-700 tabular-nums">' + esc(centerTag) + '</p></div>' +
          '<div class="flex flex-col items-center gap-1.5 text-center">' + crest(away, 'lg') + '<p class="text-[12px] font-semibold text-slate-900 leading-tight">' + esc(away.name) + '</p><p class="text-[9px] text-slate-500">' + esc(away.stadiumName) + '</p><div class="flex gap-1">' + formPills(E.formOf(state, away.id), 5) + '</div></div>' +
        '</div>' +
        '<div class="mt-4 grid grid-cols-3 gap-2 text-center">' +
          '<div class="rounded-lg bg-slate-50 border border-slate-100 px-2 py-2"><p class="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Votre place</p><p class="text-[14px] font-bold text-slate-900 mt-0.5">' + ord(row.pos) + '</p></div>' +
          '<div class="rounded-lg bg-slate-50 border border-slate-100 px-2 py-2"><p class="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Forme</p><div class="flex justify-center gap-0.5 mt-1.5">' + formPills(myForm, 5) + '</div></div>' +
          '<div class="rounded-lg bg-slate-50 border border-slate-100 px-2 py-2"><p class="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Adversaire</p><p class="text-[14px] font-bold text-slate-900 mt-0.5">' + opp.rating + ' OVR</p></div>' +
        '</div>' +
        (compact ? '' : (due
          ? '<button type="button" data-action="play-due-match" class="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-3 text-[12px] font-bold text-white transition"><i data-lucide="play" class="w-4 h-4"></i> ' + esc(due.short) + '</button>'
          : '<button type="button" data-action="continue-time" class="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-3 text-[12px] font-bold text-white transition"><i data-lucide="fast-forward" class="w-4 h-4"></i> Continuer jusqu\'au match</button>')) +
      '</div></div>';
  }

  function userResults(limit) {
    const list = state.fixtures
      .filter(f => f.played && (f.home === state.clubId || f.away === state.clubId))
      .sort((a, b) => b.round - a.round)
      .slice(0, limit || 5);
    if (!list.length) return '<p class="text-[11px] text-slate-500">Aucun match joué pour le moment.</p>';
    return list.map(f => {
      const home = clubOf(f.home), away = clubOf(f.away);
      const isHome = f.home === state.clubId;
      const gf = isHome ? f.hg : f.ag, ga = isHome ? f.ag : f.hg;
      const res = gf > ga ? 'W' : gf === ga ? 'D' : 'L';
      const opp = isHome ? away : home;
      return '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' +
        '<span class="form-pill form-' + res + '">' + (res === 'W' ? 'V' : res === 'D' ? 'N' : 'D') + '</span>' +
        crest(opp, 'xs') +
        '<div class="min-w-0 flex-1"><p class="text-[10.5px] font-semibold text-slate-800 truncate">' + esc(opp.name) + '</p><p class="text-[8px] text-slate-400">J' + f.round + ' · ' + (isHome ? 'domicile' : 'extérieur') + '</p></div>' +
        '<span class="text-[11px] font-bold text-slate-900 tabular-nums">' + gf + ' - ' + ga + '</span>' +
      '</div>';
    }).join('');
  }

  function miniTable() {
    const table = E.tableView(state);
    let rows = table.slice(0, 6);
    const me = table.find(r => r.club.id === state.clubId);
    if (me && !rows.includes(me)) rows = rows.concat([me]);
    return '<table class="mini-table"><tbody>' + rows.map(r =>
      '<tr class="' + (r.club.id === state.clubId ? 'bg-amber-50/70' : '') + '">' +
        '<td class="w-5 text-[9px] font-bold text-slate-400 tabular-nums"><span class="inline-block w-1.5 h-1.5 rounded-full mr-1" style="background:' + ((E.leagueZone(state, r.pos) || {}).color || 'transparent') + '"></span>' + r.pos + '</td>' +
        '<td><div class="crest-line">' + crest(r.club, 'xs') + '<span class="text-[10.5px] font-semibold text-slate-800 truncate">' + esc(r.club.short) + '</span></div></td>' +
        '<td class="text-right text-[9px] text-slate-500 tabular-nums">' + r.mp + '</td>' +
        '<td class="text-right text-[10px] font-bold text-slate-900 tabular-nums">' + r.pts + '</td>' +
      '</tr>').join('') + '</tbody></table>';
  }

  /* ── Tableau de bord ────────────────────────────────────── */
  function renderAccueil() {
    const club = clubOf(state.clubId);
    const row = E.userRow(state);
    const table = E.tableView(state);
    const objective = state.objective;
    const news = state.news.slice(0, 3);
    const squad = E.squadOf(state);
    const todayIso = E.todayISO(state);
    const dueHome = E.dueMatchInfo(state);

    const heroStat = (label, value, sub, tone) =>
      '<div class="hero-stat"><p class="hero-stat__label">' + label + '</p><p class="hero-stat__value ' + (tone || '') + '">' + value + '</p><p class="hero-stat__sub">' + sub + '</p></div>';
    const posTone = row.pos <= (objective ? objective.target : 6) ? 'text-violet-600' : row.pos <= (objective ? objective.target : 6) + 5 ? 'text-amber-600' : 'text-rose-600';
    const budgetTone = state.budget < 0 ? 'text-rose-600' : state.budget < 5000000 ? 'text-amber-600' : 'text-emerald-600';
    const moraleTone = state.morale >= 70 ? 'text-sky-600' : state.morale >= 45 ? 'text-amber-600' : 'text-rose-600';
    const boardTone = state.board >= 60 ? 'text-amber-600' : state.board >= 45 ? 'text-orange-600' : 'text-rose-600';

    const hero =
      '<div class="hero p-4 md:p-5 mb-4 fade-up">' +
        '<div class="hero-top">' +
          crest(club, 'lg') +
          '<div class="hero-id">' +
            '<p class="hero-eyebrow">Saison ' + E.seasonLabel(state) + ' · ' + (state.seasonOver ? 'Terminée' : 'Journée ' + Math.min(state.round + 1, E.roundsOf(state)) + ' / ' + E.roundsOf(state)) + '</p>' +
            '<h3 class="hero-name">' + esc(club.name) + '</h3>' +
            '<p class="hero-meta">' + esc(club.stadiumName) + ' · ' + E.stadiumCapacity(state, club).toLocaleString('fr-FR') + ' places · ' + esc(leagueNameOf(state)) + '</p>' +
            '<div class="hero-chips">' +
              '<span class="hero-chip"><i data-lucide="user-round" class="w-3 h-3"></i>' + esc(state.manager) + '</span>' +
              '<span class="hero-chip hero-chip--accent"><i data-lucide="target" class="w-3 h-3"></i>Objectif : ' + objective.label + '</span>' +
              '<span class="hero-chip"><i data-lucide="shield" class="w-3 h-3"></i>Réputation ' + state.reputation + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hero-stats">' +
          heroStat('Classement', ord(row.pos), ptsLabel(row.pts), posTone) +
          heroStat('Budget', money(state.budget), 'disponible', budgetTone) +
          heroStat('Moral', state.morale + ' %', state.morale >= 70 ? 'Vestiaire soudé' : state.morale >= 45 ? 'Sous tension' : 'Crise', moraleTone) +
          heroStat('Conseil', state.board + ' %', 'confiance', boardTone) +
        '</div>' +
      '</div>';

    const career = E.managerContractInfo(state);
    const unemployed = career && career.status !== 'active';
    const actions =
      '<div class="quick-actions">' +
        (unemployed
          ? '<button type="button" data-action="nav" data-view="carriere" class="qa qa--primary" style="background:#b45309;color:#fff"><i data-lucide="briefcase-business" class="w-3.5 h-3.5"></i>Choisir un club</button>'
          : state.seasonOver
            ? '<button type="button" data-action="new-season" class="qa qa--primary"><i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>Nouvelle saison</button>'
            : advancing
              ? '<button type="button" data-action="stop-time" class="qa qa--primary" style="background:#e11d48;color:#fff"><i data-lucide="square" class="w-3.5 h-3.5"></i>Stop</button>'
              : dueHome
                ? '<button type="button" data-action="play-due-match" class="qa qa--primary"><i data-lucide="play" class="w-3.5 h-3.5"></i>' + esc(dueHome.short) + '</button>'
                : '<button type="button" data-action="continue-time" class="qa qa--primary"><i data-lucide="fast-forward" class="w-3.5 h-3.5"></i>Continuer</button>') +
        '<button type="button" data-action="nav" data-view="entrainement" class="qa"><i data-lucide="dumbbell" class="w-3.5 h-3.5"></i>Entraînement</button>' +
        '<button type="button" data-action="nav" data-view="carriere" class="qa"><i data-lucide="briefcase-business" class="w-3.5 h-3.5"></i>Carrière</button>' +
      '</div>';

    /* ── Barre de calendrier cliquable (ouvre le calendrier complet) ── */
    const homeRibbon =
      '<div class="panel mb-4 cursor-pointer select-none hover:bg-slate-50 transition" data-action="nav" data-view="calendrier" role="button" tabindex="0" aria-label="Ouvrir le calendrier complet">' +
        '<div class="px-4 py-3">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<p class="text-[9px] font-bold uppercase tracking-[.16em] text-slate-500">Calendrier</p>' +
            '<span class="flex items-center gap-1 text-[9px] font-semibold text-slate-600"><span id="home-ribbon-date">' + E.fmtDateLong(todayIso) + '</span><i data-lucide="chevron-right" class="w-3 h-3"></i></span>' +
          '</div>' +
          '<div id="home-ribbon" class="ribbon-track mt-2">' + ribbonHTML(todayIso) + '</div>' +
        '</div>' +
      '</div>';

    const resultsPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Derniers résultats</p><p class="panel-sub">Vos cinq dernières rencontres</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + state.stats.wins + 'V · ' + state.stats.draws + 'N · ' + state.stats.losses + 'D</span></div>' +
        '<div class="px-4 py-2">' + userResults(5) + '</div></div>';

    const mercatoHome = E.mercatoInfo(state);
    const nextWindow = mercatoHome.open ? mercatoHome.closeDate : mercatoHome.openDate;
    const statTile = (label, value, tone) => '<div class="rounded-md bg-slate-50 py-1.5"><p class="text-[7px] font-bold uppercase tracking-wider text-slate-400">' + label + '</p><p class="text-[11px] font-bold ' + (tone || 'text-slate-900') + '">' + value + '</p></div>';
    const diff = state.stats.gf - state.stats.ga;

    const careerOffers = E.pendingManagerOffers(state);
    const confTone = career && career.confidence >= 60 ? 'text-emerald-600' : career && career.confidence >= 45 ? 'text-amber-600' : 'text-rose-600';
    const careerCard =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Carrière</p><p class="panel-sub">Contrat et confiance du conseil</p></div>' +
        '<button type="button" data-action="nav" data-view="carriere" class="ml-auto text-[10px] font-semibold text-slate-500 hover:text-slate-900">Gérer</button></div>' +
        '<div class="p-4 space-y-2 text-[10px]">' +
          '<div class="flex justify-between"><span class="text-slate-500">Contrat</span><span class="font-semibold text-slate-900">' + (career ? 'jusqu\'en ' + career.endSeason : '—') + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Confiance</span><span class="font-bold ' + confTone + '">' + (career ? career.confidence : state.board) + ' %</span></div>' +
          bar(career ? career.confidence : state.board, career && career.confidence >= 60 ? 'bar--emerald' : career && career.confidence >= 45 ? 'bar--amber' : 'bar--rose') +
          '<p class="text-[9px] text-slate-500">' + (unemployed
            ? '<b class="text-amber-700">Sans club</b> · ' + careerOffers.length + ' offre(s) à étudier'
            : careerOffers.length
              ? '<b class="text-amber-700">' + careerOffers.length + ' club(s)</b> vous veulent'
              : 'Statut : ' + (career ? career.status === 'active' ? 'en poste' : career.status : 'en poste')) + '</p>' +
        '</div></div>';

    const bilanPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Bilan</p><p class="panel-sub">Saison en cours</p></div>' +
        '<span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + state.stats.played + ' match' + (state.stats.played > 1 ? 's' : '') + '</span></div>' +
        '<div class="grid grid-cols-3 gap-1.5 p-3 text-center">' +
          statTile('V', state.stats.wins, 'text-emerald-600') +
          statTile('N', state.stats.draws, 'text-slate-900') +
          statTile('D', state.stats.losses, 'text-rose-600') +
          statTile('BP', state.stats.gf, 'text-slate-900') +
          statTile('BC', state.stats.ga, 'text-slate-900') +
          statTile('Diff', (diff > 0 ? '+' : '') + diff, diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-rose-600' : 'text-slate-900') +
        '</div></div>';

    const left =
      '<div class="md:col-span-2 space-y-4">' +
        nextMatchCard() +
        resultsPanel +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + careerCard + bilanPanel + '</div>' +
      '</div>';

    const right =
      '<div class="space-y-4">' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Classement</p><p class="panel-sub">Top 6 · ' + E.roundsOf(state) + ' journées</p></div><button type="button" data-action="nav" data-view="classement" class="ml-auto text-[10px] font-semibold text-slate-500 hover:text-slate-900">Tout voir</button></div><div class="px-3 py-2">' + miniTable() + '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Mercato</p><p class="panel-sub">Fenêtre de transferts</p></div><span class="chip-stat ' + (mercatoHome.open ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600') + '">' + (mercatoHome.open ? 'Ouvert' : 'Fermé') + '</span></div><div class="p-4 space-y-2 text-[10px]">' +
          '<div class="flex justify-between"><span class="text-slate-500">Budget transferts</span><span class="font-semibold text-slate-900">' + money(state.budget) + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Masse salariale</span><span class="font-semibold text-slate-900">' + money(E.wageBill(state)) + ' / ' + money(E.ensureWageBudget(state)) + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">' + (mercatoHome.open ? 'Fermeture' : 'Ouverture') + '</span><span class="font-semibold text-slate-900">' + E.fmtDateShort(nextWindow) + '</span></div>' +
          '<button type="button" data-action="nav" data-view="transferts" class="mt-2 w-full rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2 text-[9.5px] font-bold text-white">Ouvrir le marché</button>' +
        '</div></div>' +
      '</div>';

    $('#view-accueil').innerHTML = hero + homeRibbon + actions + '<div class="grid grid-cols-1 md:grid-cols-3 gap-4">' + left + right + '</div>';
  }

  let advancing = false;
  let advanceTimer = null;
  let advanceIso = null;
  let advanceTarget = null;
  let advanceDays = null;
  let advanceStartedAt = 0;
  let openingMatch = false;

  function ribbonEventInfo(list) {
    if (!list.length) return null;
    const order = { friendly: -1, league: 0, ucl: 1, uel: 2, cup: 3, offer: 4, supercup: 5, mercato: 6, break: 7 };
    const sorted = list.slice().sort((a, b) => (order[a.type] == null ? 9 : order[a.type]) - (order[b.type] == null ? 9 : order[b.type]));
    const main = sorted[0];
    const typeLabels = { friendly: 'AMICAL', league: 'CHAMP.', cup: 'COUPE', ucl: 'LDC', uel: 'UEL', supercup: 'SUPERC.', mercato: 'MERCATO', break: 'TRÊVE', offer: 'OFFRE' };
    let detail = main.detail || main.label || '';
    let venue = null;
    let venueTone = '';
    let result = null;
    if (main.type === 'league') {
      const fx = state.fixtures.find(f => f.round === main.round && (f.home === state.clubId || f.away === state.clubId));
      if (fx) {
        const userHome = fx.home === state.clubId;
        venue = userHome ? 'DOM.' : 'EXT.';
        venueTone = userHome ? 'home' : 'away';
        if (fx.played) {
          const gf = userHome ? fx.hg : fx.ag;
          const ga = userHome ? fx.ag : fx.hg;
          result = gf > ga ? 'win' : gf === ga ? 'draw' : 'loss';
          detail = gf + '-' + ga + ' ' + detail;
        }
      }
      if (!fx && main.detail) detail = main.detail;
    } else if (main.type === 'ucl' || main.type === 'uel' || main.type === 'cup') {
      detail = detail.replace('Phase de ligue · ', '').replace('Phase de ligue', 'Ligue');
      if (/aller/i.test(detail)) { venue = 'ALLER'; venueTone = 'home'; }
      else if (/retour/i.test(detail)) { venue = 'RETOUR'; venueTone = 'away'; }
    } else if (main.type === 'offer') {
      /* Juste « OFFRE » : les détails se découvrent en ouvrant l'offre. */
      detail = '';
    } else if (main.type === 'mercato') {
      detail = detail.indexOf('Ouverture') === 0 ? 'Ouverture' : detail.indexOf('Fermeture') === 0 ? 'Fermeture' : detail;
    } else if (main.type === 'break') {
      detail = 'Internationale';
    }
    const mine = main.mine !== false;
    if (!mine && (main.type === 'ucl' || main.type === 'uel' || main.type === 'cup')) {
      venue = 'SANS VOUS';
      venueTone = 'muted';
    }
    return {
      type: main.type,
      typeLabel: typeLabels[main.type] || 'INFO',
      detail,
      extra: sorted.length - 1,
      venue,
      venueTone,
      result,
      mine,
      note: main.note || '',
      title: main.label + (main.detail ? ' · ' + main.detail : '') + (main.note ? ' · ' + main.note : '')
    };
  }

  function ribbonHTML(centerISO, activeISO) {
    const active = activeISO || E.todayISO(state);
    const events = E.calendarEvents(state);
    const byDate = {};
    events.forEach(e => {
      if (!byDate[e.date]) byDate[e.date] = [];
      byDate[e.date].push(e);
    });
    const weekdays = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
    let html = '';
    for (let i = -3; i <= 3; i += 1) {
      const iso = E.addDays(centerISO, i);
      const date = E.parseISO(iso);
      const list = byDate[iso] || [];
      const info = ribbonEventInfo(list);
      html += '<button type="button" class="ribbon-day' + (iso === active ? ' is-today' : '') + (info ? ' has-event' : '') + (info && info.result ? ' is-' + info.result : '') + (info && info.type === 'offer' ? ' is-offer' : '') + (info && info.mine === false ? ' is-out' : '') + '" data-action="open-cal-day" data-date="' + iso + '" title="' + esc(info ? info.title : E.fmtDateLong(iso)) + '">' +
        '<span class="ribbon-wd">' + weekdays[date.getUTCDay()] + '</span>' +
        '<span class="ribbon-num">' + date.getUTCDate() + '</span>' +
        (info
          ? '<span class="ribbon-info"><span class="ribbon-tags"><span class="ribbon-type ribbon-type--' + info.type + '">' + esc(info.typeLabel) + '</span>' +
              (info.venue ? '<span class="ribbon-venue ribbon-venue--' + info.venueTone + '">' + esc(info.venue) + '</span>' : '') +
            '</span><span class="ribbon-detail">' + esc(info.detail) + (info.extra > 0 ? ' <b>+' + info.extra + '</b>' : '') + '</span></span>'
          : '<span class="ribbon-none">Libre</span>') +
      '</button>';
    }
    return html;
  }

  function setAdvanceButton(stop) {
    document.querySelectorAll('[data-action="continue-time"], [data-action="stop-time"]').forEach(btn => {
      if (stop) {
        btn.dataset.action = 'stop-time';
        btn.style.background = '#e11d48';
        btn.style.color = '#fff';
        btn.style.borderColor = '#e11d48';
        btn.innerHTML = '<i data-lucide="square" class="w-3.5 h-3.5"></i>Stop';
      } else {
        btn.dataset.action = 'continue-time';
        btn.style.background = '';
        btn.style.color = '';
        btn.style.borderColor = '';
      }
    });
    refreshIcons();
  }

  function paintAdvance(iso) {
    const ribbon = document.getElementById('home-ribbon');
    if (ribbon) ribbon.innerHTML = ribbonHTML(iso, iso);
    const label = document.getElementById('home-ribbon-date');
    if (label) label.textContent = E.fmtDateLong(iso);
    const gameDate = document.getElementById('gameDate');
    if (gameDate) gameDate.textContent = E.fmtDateLong(iso);
  }

  function stopAdvance() {
    if (!advancing) return;
    if (advanceTimer) clearInterval(advanceTimer);
    advanceTimer = null;
    advancing = false;
    const iso = advanceIso || E.todayISO(state);
    hideModal('sim-modal');
    advanceDays = null;
    advanceTarget = null;
    E.advanceTo(state, iso);
    E.save(state);
    renderCurrent();
    toast('Arrêté au ' + E.fmtDateLong(iso) + '.', 'success');
  }

  const SIM_MATCH_TYPES = ['league', 'ucl', 'uel', 'cup', 'supercup', 'afcon', 'copa', 'asian', 'wc'];

  function simulationInfo(iso, list) {
    const match = list.find(e => SIM_MATCH_TYPES.indexOf(e.type) >= 0 && e.mine !== false);
    const market = list.find(e => e.type === 'mercato');
    const eos = state.calendar && state.calendar.end === iso;
    let matchLabel = '';
    if (match) {
      if (match.type === 'league' && match.round) matchLabel = 'J' + match.round;
      else matchLabel = calTypeLabel(match.type);
    }
    return {
      match,
      market,
      eos,
      tag: match ? matchLabel : market ? 'MERCATO' : eos ? 'FIN' : ''
    };
  }

  function paintSimulation(iso) {
    const card = $('#sim-modal-card');
    if (!card) return;
    const dateEl = $('#sim-date');
    const subEl = $('#sim-sub');
    const strip = $('#sim-strip');
    const bar = $('#sim-progress');
    if (dateEl) dateEl.textContent = E.fmtDateLong(iso);
    if (advanceDays) {
      const index = advanceDays.findIndex(d => d.iso === iso);
      const info = index >= 0 ? advanceDays[index].info : null;
      const total = Math.max(1, advanceDays.length);
      const pos = Math.max(0, index);
      if (subEl) {
        const bits = ['Jour ' + (pos + 1) + ' / ' + total];
        if (info && info.match) bits.push(info.match.label);
        else if (info && info.eos) bits.push('Fin de saison');
        else if (info && info.market) bits.push(info.market.label);
        subEl.textContent = bits.join(' · ');
      }
      if (bar) bar.style.width = ((pos + 1) / total * 100) + '%';
      if (strip) {
        strip.querySelectorAll('.sim-day').forEach(cell => {
          const d = cell.dataset.date;
          cell.classList.toggle('is-today', d === iso);
          cell.classList.toggle('is-past', d < iso);
        });
        const active = strip.querySelector('.sim-day.is-today');
        if (active) {
          strip.scrollLeft = Math.max(0, active.offsetLeft - strip.clientWidth / 2 + active.offsetWidth / 2);
        }
      }
    }
  }

  function finishAdvance(target) {
    if (!advancing) return;
    if (advanceTimer) clearInterval(advanceTimer);
    advanceTimer = null;
    const iso = target || advanceTarget || advanceIso || E.todayISO(state);
    /* Laisse le temps de voir le dernier jour et le trajet du calendrier. */
    const wait = Math.max(0, 1250 - (Date.now() - (advanceStartedAt || Date.now())));
    if (wait > 0) {
      advanceIso = iso;
      paintSimulation(iso);
      setTimeout(() => finishAdvance(iso), wait);
      return;
    }
    advancing = false;
    hideModal('sim-modal');
    advanceDays = null;
    advanceTarget = null;
    E.advanceTo(state, iso);
    afterAdvance(iso);
  }

  function openSimulation(start, target) {
    const events = E.calendarEvents(state);
    const byDate = {};
    events.forEach(e => {
      if (!byDate[e.date]) byDate[e.date] = [];
      byDate[e.date].push(e);
    });
    const days = [];
    let iso = start;
    let guard = 0;
    while (iso <= target && guard++ < 400) {
      days.push({ iso, info: simulationInfo(iso, byDate[iso] || []) });
      iso = E.addDays(iso, 1);
    }
    advanceDays = days;
    advanceTarget = target;
    advanceIso = start;
    advanceStartedAt = Date.now();

    const weekday = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
    const cells = days.map(d => {
      const info = d.info;
      const date = E.parseISO(d.iso);
      return '<div class="sim-day' +
        (info.match ? ' is-match' : '') +
        (info.market ? ' is-market' : '') +
        (info.eos ? ' is-eos' : '') +
        '" data-date="' + d.iso + '">' +
        '<span class="sim-day__wd">' + weekday[date.getUTCDay()] + '</span>' +
        '<span class="sim-day__num">' + date.getUTCDate() + '</span>' +
        (info.tag ? '<span class="sim-day__tag">' + esc(info.tag) + '</span>' : '<span class="sim-day__tag">&nbsp;</span>') +
      '</div>';
    }).join('');

    $('#sim-modal-card').innerHTML =
      '<div class="sim-head"><p class="sim-eyebrow">Avancement du calendrier</p><p class="sim-title" id="sim-date">' + E.fmtDateLong(start) + '</p><p class="sim-sub" id="sim-sub">Jour 1 / ' + days.length + '</p></div>' +
      '<div class="sim-strip" id="sim-strip">' + cells + '</div>' +
      '<div class="sim-foot"><div class="sim-progress"><span id="sim-progress" style="width:' + (1 / Math.max(1, days.length) * 100) + '%"></span></div><button type="button" class="sim-stop" id="sim-stop">Arrêter</button></div>';

    showModal('sim-modal');
    paintSimulation(start);
    const stop = $('#sim-stop');
    if (stop) stop.onclick = stopAdvance;

    setAdvanceButton(true);
    advanceTimer = setInterval(() => {
      const next = E.addDays(advanceIso, 1);
      if (!next || next >= advanceTarget) {
        advanceIso = advanceTarget;
        finishAdvance(advanceTarget);
        return;
      }
      advanceIso = next;
      paintSimulation(next);
    }, 100);
  }

  async function continueTime() {
    if (advancing) { stopAdvance(); return; }
    const careerNow = E.managerContractInfo(state);
    if (careerNow && careerNow.status !== 'active') {
      showView('carriere');
      toast('Vous êtes sans club : signez une offre pour continuer.', 'warn');
      return;
    }
    if (!window.FOOTLORD_ALL) {
      toast('Chargement des sélections en arrière-plan…');
      ensureScoutRows().catch(() => {});
    }
    if (E.dueMatchInfo(state)) {
      toast('Un match vous attend : jouez-le avant d\'avancer.', 'warn');
      return;
    }
    const target = E.nextStopDate(state);
    if (!target) {
      toast('Aucun événement à venir.', 'warn');
      return;
    }
    const start = E.todayISO(state);
    const total = E.daysBetween(start, target);
    if (total <= 1) {
      E.advanceTo(state, target);
      afterAdvance(target);
      return;
    }

    advancing = true;
    advanceIso = start;
    advanceTarget = target;
    setAdvanceButton(true);
    paintAdvance(start);

    advanceTimer = setInterval(() => {
      const next = E.addDays(advanceIso, 1);
      if (!next || next > target) {
        clearInterval(advanceTimer);
        advanceTimer = null;
        advancing = false;
        advanceTarget = null;
        advanceDays = null;
        E.advanceTo(state, target);
        afterAdvance(target);
        return;
      }
      advanceIso = next;
      paintAdvance(next);
    }, 900);
  }

  function afterAdvance(iso) {
    const out = E.checkManagerStatus(state);
    E.save(state);
    renderCurrent();
    if (out && out.status === 'sacked') {
      toast('Le conseil vous a limogé.', 'error');
      showView('carriere');
      return;
    }
    toast('Nous sommes le ' + E.fmtDateLong(iso) + '.', 'success');
  }

  function heroStat(label, value, sub) {
    return '<div class="hero-stat"><p class="hero-stat__label">' + label + '</p><p class="hero-stat__value">' + value + '</p><p class="hero-stat__sub">' + sub + '</p></div>';
  }

  /* ── Effectif ───────────────────────────────────────────── */
  function suspensionText(p) {
    const details = E.suspensionDetails ? E.suspensionDetails(p) : [];
    if (!details.length) return '';
    return details.map(d => E.suspensionLabel(state, d.key) + ' · ' + d.matches + ' match' + (d.matches > 1 ? 's' : '')).join(' · ');
  }

  function renderEffectif() {
    const squad = E.squadOf(state).slice().sort((a, b) => b.overall - a.overall);
    const filtered = squadFilter === 'all' ? squad : squad.filter(p => p.posCat === squadFilter);
    const starters = new Set(state.lineup.filter(Boolean));
    const avg = squad.length ? Math.round(squad.reduce((a, p) => a + p.overall, 0) / squad.length) : 0;
    const avgAge = squad.length ? (squad.reduce((a, p) => a + p.age, 0) / squad.length).toFixed(1) : '—';
    const totalValue = squad.reduce((a, p) => a + p.value, 0);
    const wage = E.wageBill(state);
    const wageBudget = E.ensureWageBudget(state);
    const injuries = squad.filter(p => E.isInjured(state, p)).length;
    const called = squad.filter(p => p.called > 0).length;
    const loans = E.loanCount(state);
    const avgForm = squad.length ? Math.round(squad.reduce((a, p) => a + p.form, 0) / squad.length) : 0;
    const avgFitness = squad.length ? Math.round(squad.reduce((a, p) => a + p.fitness, 0) / squad.length) : 0;

    const statTile = (label, value, sub, icon, tone) => '<div class="panel p-3"><div class="flex items-start gap-2.5"><span class="w-7 h-7 rounded-lg grid place-items-center shrink-0 ' + tone + '"><i data-lucide="' + icon + '" class="w-3.5 h-3.5"></i></span><div class="min-w-0"><p class="text-[7.5px] font-semibold uppercase tracking-wider text-slate-500">' + label + '</p><p class="text-[14px] font-bold text-slate-900 tabular-nums truncate">' + value + '</p><p class="text-[8px] text-slate-400 truncate">' + sub + '</p></div></div></div>';

    const filters = [
      ['all', 'Tous', squad.length],
      ['GK', 'Gardiens', squad.filter(p => p.posCat === 'GK').length],
      ['DEF', 'Défense', squad.filter(p => p.posCat === 'DEF').length],
      ['MIL', 'Milieu', squad.filter(p => p.posCat === 'MIL').length],
      ['ATT', 'Attaque', squad.filter(p => p.posCat === 'ATT').length]
    ];

    const rows = filtered.map(p => {
      const isStarter = starters.has(p.id);
      const susp = E.suspensionDetails(p);
      const suspShort = susp.length === 1 ? E.suspensionLabel(state, susp[0].key) : susp.length + ' compétitions';
      return '<tr class="row-btn" data-action="open-player" data-pid="' + p.id + '" data-context="squad">' +
        '<td><div class="flex items-center gap-2"><span class="w-5 text-[9px] font-bold text-slate-400 tabular-nums text-right">' + p.shirt + '</span><div><p class="text-[11px] font-semibold text-slate-900">' + esc(p.name) + (E.isInjured(state, p) ? ' <i data-lucide="cross" class="inline w-3 h-3 text-rose-500"></i>' : '') + (E.isSuspended(p) ? ' <span class="sel-tag">SUSP.</span>' : '') + (p.called ? ' <span class="sel-tag">Sél.</span>' : '') + (p.loanFrom ? ' <span class="sel-tag">Prêt</span>' : '') + (p.blockOffers ? ' <span class="sel-tag">BLOQUÉ</span>' : p.transferListed ? ' <span class="sel-tag">LISTÉ</span>' : p.loanListed ? ' <span class="sel-tag">PRÊT</span>' : '') + (p.id === state.captain ? ' <span class="sel-tag">CAP</span>' : '') + (p.youth ? ' <span class="sel-tag">JEUNE</span>' : '') + '</p><p class="text-[8.5px] text-slate-400 flex items-center gap-1">' + natLabel(p.nat) + '<span>·</span><span>' + D.ROLE_NAMES[p.pos] + '</span>' + (p.age <= 21 ? '<span>·</span><span>POT ' + p.potential + '</span>' : '') + '</p></div></div></td>' +
        '<td>' + posBadge(p.pos) + '</td>' +
        '<td class="num">' + p.age + '</td>' +
        '<td class="ctr">' + ovrBadge(p.overall) + '</td>' +
        '<td class="ctr"><span class="text-[10px] font-semibold ' + (p.form >= 70 ? 'text-emerald-600' : p.form >= 50 ? 'text-slate-700' : 'text-rose-600') + '">' + Math.round(p.form) + '</span></td>' +
        '<td class="ctr">' + bar(p.fitness, p.fitness >= 75 ? 'bar--emerald' : p.fitness >= 55 ? 'bar--amber' : 'bar--rose') + '</td>' +
        '<td class="num whitespace-nowrap">' + money(p.value) + '</td>' +
        '<td class="num whitespace-nowrap text-[9.5px] text-slate-500">' + money(p.wage) + '/sem<div class="text-[8px] text-slate-400">contrat ' + p.contract + ' an' + (p.contract > 1 ? 's' : '') + '</div></td>' +
        '<td class="ctr">' + (E.isSuspended(p) ? '<span class="text-[8px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-1.5 py-0.5" title="' + esc(suspensionText(p)) + '">SUSPENDU · ' + esc(suspShort) + '</span>' : E.isInjured(state, p) ? '<span class="text-[8px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-full px-1.5 py-0.5">BLESSÉ · ' + E.injuryDurationText(E.injuryDaysLeft(state, p)) + '</span>' : p.called ? '<span class="text-[8px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full px-1.5 py-0.5">SÉLECTION</span>' : isStarter ? '<span class="text-[8px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-1.5 py-0.5">TITULAIRE</span>' : '<span class="text-[8px] font-bold text-slate-500 bg-slate-100 border border-slate-200 rounded-full px-1.5 py-0.5">BANC</span>') + '</td>' +
      '</tr>';
    }).join('');

    const total = Math.max(1, squad.length);
    const distribution = [['GK', 'Gardiens', 'bar--amber'], ['DEF', 'Défense', 'bar--blue'], ['MIL', 'Milieu', 'bar--emerald'], ['ATT', 'Attaque', 'bar--rose']].map(item => {
      const count = squad.filter(p => p.posCat === item[0]).length;
      return '<div class="flex items-center gap-2 py-1.5"><span class="w-16 text-[9px] font-semibold text-slate-600">' + item[1] + '</span><div class="flex-1">' + bar(count / total * 100, item[2]) + '</div><span class="w-5 text-right text-[9px] font-bold text-slate-800 tabular-nums">' + count + '</span></div>';
    }).join('');

    const expiring = squad.filter(p => p.contract <= 1).sort((a, b) => b.overall - a.overall);
    const contractChips = [1, 2, 3].map(years => {
      const count = years === 3 ? squad.filter(p => p.contract >= 3).length : squad.filter(p => p.contract === years).length;
      return '<div class="flex-1 rounded-lg bg-slate-50 py-2 text-center"><p class="text-[13px] font-bold text-slate-900">' + count + '</p><p class="text-[7.5px] font-semibold uppercase tracking-wider text-slate-400">' + (years === 3 ? '3 ans et +' : years + ' an' + (years > 1 ? 's' : '')) + '</p></div>';
    }).join('');
    const expiringRows = expiring.map(p => '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' +
      '<span class="w-10 text-[8px] font-bold text-slate-400">' + p.pos + '</span>' +
      '<div class="min-w-0 flex-1"><p class="text-[10px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</p>' +
      '<p class="text-[8px] text-slate-400">' + p.age + ' ans · ' + p.overall + ' OVR · ' + money(p.wage) + '/sem</p></div>' +
      '<button type="button" data-action="open-renew" data-pid="' + p.id + '" class="shrink-0 rounded-lg bg-slate-900 px-2 py-1 text-[8px] font-bold text-white">Prolonger</button></div>').join('');

    const stateLine = (label, value, tone) => '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0"><span class="text-[9px] text-slate-500">' + label + '</span><span class="text-[10px] font-bold ' + (tone || 'text-slate-800') + '">' + value + '</span></div>';

    $('#view-effectif').innerHTML =
      '<div class="grid grid-cols-2 md:grid-cols-5 gap-2.5 mb-4">' +
        statTile('Effectif', squad.length + ' / 25', filters[1][2] + ' gardiens · ' + filters[2][2] + ' défenseurs', 'users', 'bg-emerald-50 text-emerald-700') +
        statTile('Note moyenne', avg, 'OVR du groupe', 'bar-chart-3', 'bg-blue-50 text-blue-700') +
        statTile('Âge moyen', avgAge + ' ans', 'Expérience', 'calendar', 'bg-violet-50 text-violet-700') +
        statTile('Valeur', money(totalValue), 'Effectif sous contrat', 'trending-up', 'bg-amber-50 text-amber-700') +
        statTile('Salaires', money(wage) + ' / sem', 'sur ' + money(wageBudget), 'wallet', 'bg-slate-100 text-slate-600') +
      '</div>' +
      '<div class="page-bar">' +
        '<div class="seg">' + filters.map(f => '<button type="button" data-action="squad-filter" data-filter="' + f[0] + '" class="' + (squadFilter === f[0] ? 'is-on' : '') + '">' + f[1] + ' <span class="text-[8px] text-slate-400">' + f[2] + '</span></button>').join('') + '</div>' +
        '<div class="flex items-center gap-2 text-[10px] text-slate-500"><i data-lucide="users" class="w-3.5 h-3.5"></i>' + filtered.length + ' affiché' + (filtered.length > 1 ? 's' : '') + ' · ' + squad.length + ' au total</div>' +
      '</div>' +
      '<div class="panel overflow-hidden"><div class="overflow-x-auto"><table class="data-table min-w-[780px]"><thead><tr>' +
        '<th>Joueur</th><th>Poste</th><th class="num">Âge</th><th class="ctr">Note</th><th class="ctr">Forme</th><th class="ctr">Condition</th><th class="num">Valeur</th><th class="num">Salaire</th><th class="ctr">Statut</th>' +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="9" class="text-center text-slate-500 py-8">Aucun joueur dans ce secteur.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Répartition</p><p class="panel-sub">Par secteur de jeu</p></div></div><div class="px-4 py-2">' + distribution + '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Contrats</p><p class="panel-sub">' + expiring.length + ' fin' + (expiring.length > 1 ? 's' : '') + ' de contrat</p></div></div><div class="p-3"><div class="flex gap-1.5">' + contractChips + '</div>' +
          (expiring.length
            ? '<p class="mt-2 text-[8.5px] font-semibold text-rose-600">Sans prolongation, ils partiront libres en fin de saison.</p><div class="mt-1 max-h-[240px] overflow-y-auto">' + expiringRows + '</div>'
            : '<p class="mt-2 py-2 text-[10px] text-slate-500">Aucun contrat à échéance.</p>') +
        '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">État du groupe</p><p class="panel-sub">Disponibilité</p></div></div><div class="px-4 py-2">' +
          stateLine('Forme moyenne', avgForm, avgForm >= 70 ? 'text-emerald-600' : avgForm >= 50 ? 'text-slate-800' : 'text-rose-600') +
          stateLine('Condition moyenne', avgFitness + ' %', avgFitness >= 75 ? 'text-emerald-600' : avgFitness >= 55 ? 'text-amber-600' : 'text-rose-600') +
          stateLine('Blessés', injuries, injuries ? 'text-rose-600' : 'text-slate-800') +
          stateLine('Sélectionnés', called, called ? 'text-indigo-600' : 'text-slate-800') +
          stateLine('Prêts en cours', loans + ' / 3', loans ? 'text-blue-600' : 'text-slate-800') +
        '</div></div>' +
      '</div>' +
      '<p class="mt-3 text-[10px] text-slate-500">Cliquez sur un joueur pour voir sa fiche, ses attributs et le vendre.</p>';
  }
  /* ── Tactique ───────────────────────────────────────────── */
  function openFormations() {
    formationChoice = state.tactics.formation;
    renderFormations();
    showModal('formation-modal');
  }

  function renderFormations() {
    const current = D.FORMATIONS[formationChoice] ? formationChoice : state.tactics.formation;
    const keys = Object.keys(D.FORMATIONS);
    const cards = keys.map(key => {
      const on = key === current;
      const tone = formationTone(key);
      return '<button type="button" data-action="formation-pick" data-formation="' + key + '" aria-pressed="' + (on ? 'true' : 'false') + '" class="rounded-lg border py-4 text-center transition hover:shadow-sm ' + (on ? tone.active + ' shadow-sm' : tone.idle) + '">' +
        '<span class="flex items-center justify-center gap-1.5 text-[12px] font-bold tabular-nums">' +
          '<span class="inline-block w-2 h-2 rounded-full ' + (on ? 'bg-white/80' : tone.dot) + '"></span>' + key +
        '</span>' +
        '<span class="mt-0.5 block text-[7.5px] font-semibold uppercase tracking-wider ' + (on ? 'text-white/80' : 'text-slate-400') + '">' + (on ? 'Actuel' : '') + '</span>' +
      '</button>';
    }).join('');
    $('#formation-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-blue-700">Tactique</p>' +
          '<h3 class="text-[18px] font-bold text-slate-900 mt-1">Système de jeu</h3>' +
          '<p class="text-[10px] text-slate-500 mt-0.5">' + keys.length + ' dispositifs · choisissez puis appliquez</p></div>' +
        '<button type="button" data-action="formation-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
      '</div></div>' +
      '<div class="p-3 grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-[62vh] overflow-y-auto">' + cards + '</div>' +
      '<div class="p-4 border-t border-slate-100 flex items-center justify-end gap-2">' +
        '<button type="button" data-action="formation-close" class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[10px] font-semibold text-slate-700">Annuler</button>' +
        '<button type="button" data-action="formation-confirm" class="rounded-lg bg-slate-900 px-5 py-2.5 text-[11px] font-bold text-white">Appliquer</button>' +
      '</div>';
    refreshIcons();
  }

  function applyFormation(formation) {
    if (!D.FORMATIONS[formation]) return;
    state.tactics.formation = formation;
    state.lineup = E.autoLineup(state);
    save();
    hideModal('formation-modal');
    renderCurrent();
    refreshPrematchIfOpen();
    toast('Système : ' + formation);
  }

  function renderTactique() {
    const formation = E.formationOf(state);
    const players = E.lineupPlayers(state);
    const starters = players.filter(Boolean);
    const benchIds = Array.isArray(state.bench) && state.bench.length ? state.bench : E.autoBench(state, 7);
    const bench = benchIds.map(id => E.playerById(state, id)).filter(p => p && !state.lineup.includes(p.id) && !E.isInjured(state, p)).slice(0, 7);
    const captain = E.playerById(state, state.captain);
    const avg = starters.length ? Math.round(starters.reduce((a, p) => a + p.overall, 0) / starters.length) : 0;
    const fit = starters.length ? Math.round(starters.reduce((a, p) => a + p.fitness, 0) / starters.length) : 0;
    const moraleAvg = starters.length ? Math.round(starters.reduce((a, p) => a + p.morale, 0) / starters.length) : 0;
    const strengths = E.strengthFor(state, state.clubId, true);

    let fitPoints = 0;
    players.forEach((p, i) => {
      if (!p || !formation.slots[i]) return;
      const slot = formation.slots[i];
      if (slot.pos.includes(p.pos)) fitPoints += 1;
      else if (D.POS_CAT[slot.pos[0]] === p.posCat) fitPoints += 0.6;
    });
    const familiarity = Math.round((fitPoints / 11) * 60 + (moraleAvg / 100) * 20 + (fit / 100) * 20);

    const tiles = [
      ['Système', state.tactics.formation, formation.desc.split('·')[0].trim(), 'layout-grid', 'bg-blue-50 text-blue-700'],
      ['Note du XI', avg, starters.length + ' titulaires', 'star', 'bg-amber-50 text-amber-700'],
      ['Attaque', Math.round(strengths.attack), 'Force offensive', 'swords', 'bg-rose-50 text-rose-600'],
      ['Défense', Math.round(strengths.defense), 'Force défensive', 'shield', 'bg-emerald-50 text-emerald-700'],
      ['Condition', fit + ' %', 'Forme physique', 'activity', 'bg-violet-50 text-violet-700']
    ].map(t => '<div class="panel p-3"><div class="flex items-start gap-2.5"><span class="w-7 h-7 rounded-lg grid place-items-center shrink-0 ' + t[4] + '"><i data-lucide="' + t[3] + '" class="w-3.5 h-3.5"></i></span><div class="min-w-0"><p class="text-[7.5px] font-semibold uppercase tracking-wider text-slate-500">' + t[0] + '</p><p class="text-[14px] font-bold text-slate-900 tabular-nums truncate">' + t[1] + '</p><p class="text-[8px] text-slate-400 truncate">' + t[2] + '</p></div></div></div>').join('');

    const slots = formation.slots.map((slot, i) => {
      const p = players[i];
      return '<div class="pitch-slot" style="left:' + slot.x + '%;top:' + slot.y + '%">' +
        '<button type="button" class="player-token ' + (p ? '' : 'empty') + '" data-action="slot-open" data-slot="' + i + '" title="' + (p ? esc(p.name) : 'Choisir un joueur') + '">' +
          '<span class="tok-role">' + slot.label + '</span>' +
          (p ? p.shirt : '+') +
          (p ? '<span class="tok-ovr">' + p.overall + '</span>' : '') +
          (p && p.id === state.captain ? '<span class="tok-cap">C</span>' : '') +
        '</button>' +
        '<span class="slot-name">' + (p ? esc(shortName(p)) : '—') + '</span>' +
        '<span class="slot-morale">' + (p ? 'FOR ' + Math.round(p.form) + (p.fitness < 60 ? ' · FATIGUÉ' : '') : 'Poste à pourvoir') + '</span>' +
      '</div>';
    }).join('');

    const pitchPanel =
      '<div class="panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">XI de départ</p><p class="panel-sub">' + state.tactics.formation + ' · ' + avg + ' OVR moyen · ' + starters.length + ' / 11</p></div><span class="chip-stat bg-slate-100 text-slate-600">Cliquez pour changer</span></div><div class="p-3 md:p-4">' +
        '<div class="pitch">' +
          '<svg class="lines" viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true">' +
            '<rect x="2" y="2" width="96" height="116" fill="none" stroke="rgba(255,255,255,.38)" stroke-width=".6"/>' +
            '<line x1="2" y1="60" x2="98" y2="60" stroke="rgba(255,255,255,.38)" stroke-width=".6"/>' +
            '<circle cx="50" cy="60" r="11" fill="none" stroke="rgba(255,255,255,.38)" stroke-width=".6"/>' +
            '<circle cx="50" cy="60" r="1.4" fill="rgba(255,255,255,.55)"/>' +
            '<rect x="26" y="2" width="48" height="17" fill="none" stroke="rgba(255,255,255,.38)" stroke-width=".6"/>' +
            '<rect x="38" y="2" width="24" height="7" fill="none" stroke="rgba(255,255,255,.38)" stroke-width=".6"/>' +
            '<rect x="26" y="101" width="48" height="17" fill="none" stroke="rgba(255,255,255,.38)" stroke-width=".6"/>' +
            '<rect x="38" y="111" width="24" height="7" fill="none" stroke="rgba(255,255,255,.38)" stroke-width=".6"/>' +
          '</svg>' + slots +
        '</div>' +
        '<p class="mt-2 text-center text-[9px] text-slate-500">Cliquez sur un joueur pour le changer · les consignes modifient la force offensive et défensive.</p>' +
      '</div></div>';

    const mentalities = [['defensif', 'Défensif', 'Bloc bas, transitions directes'], ['equilibre', 'Équilibré', 'Jeu maîtrisé, risque calculé'], ['offensif', 'Offensif', 'Pressing haut, prise de risque']];

    const tacticStyle = (state.tactics && state.tactics.style) || 'equilibre';
    const mentalityLevel = state.tactics && state.tactics.mentalityLevel != null ? Number(state.tactics.mentalityLevel) : 2;
    const shotsMode = (state.tactics && state.tactics.shots) || 'equilibre';
    const mValue = E.tacticMentalityValue(state);
    const atkPct = Math.round(((1 + (mValue - 0.5) * 0.5) - 1) * 100);
    const defPct = Math.round(((1 - (mValue - 0.5) * 0.45) - 1) * 100);
    const consignesPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Consignes</p><p class="panel-sub">Style et état d\'esprit</p></div></div>' +
        '<div class="p-3 space-y-2.5">' +
          '<p class="text-[8px] font-bold uppercase tracking-[.14em] text-slate-400">Style de jeu</p>' +
          '<div class="grid grid-cols-2 gap-1.5">' +
            E.TACTIC_STYLES.map(s => '<button type="button" data-action="set-tactic-style" data-style="' + s.key + '" class="flex items-center gap-1.5 rounded-lg border px-2 py-2 text-left transition ' + (tacticStyle === s.key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white hover:bg-slate-50') + '">' +
              '<i data-lucide="' + s.icon + '" class="w-3.5 h-3.5 ' + (tacticStyle === s.key ? 'text-amber-300' : 'text-slate-400') + '"></i>' +
              '<span class="text-[9.5px] font-semibold truncate">' + s.label + '</span></button>').join('') +
          '</div>' +
          '<p class="text-[8px] font-bold uppercase tracking-[.14em] text-slate-400 pt-1">État d\'esprit</p>' +
          '<div class="seg">' +
            E.TACTIC_MENTALITY_LABELS.map((label, i) => '<button type="button" data-action="set-tactic-mentality" data-level="' + i + '" class="' + (mentalityLevel === i ? 'is-on' : '') + '">' + label.replace('Très ', 'Très ') + '</button>').join('') +
          '</div>' +
          '<p class="text-[8px] font-bold uppercase tracking-[.14em] text-slate-400 pt-1">Tirs</p>' +
          '<div class="seg">' +
            [['bas', 'Bas'], ['equilibre', 'Équilibré'], ['haut', 'Haut']].map(x => '<button type="button" data-action="set-tactic-shots" data-shots="' + x[0] + '" class="' + (shotsMode === x[0] ? 'is-on' : '') + '">' + x[1] + '</button>').join('') +
          '</div>' +
          '<p class="text-[8px] font-bold uppercase tracking-[.14em] text-slate-400 pt-1">Remplacements</p>' +
          '<div class="seg">' +
            [['tot', 'Tôt'], ['normal', 'Normal'], ['tardif', 'Tardif'], ['jamais', 'Jamais']].map(x => '<button type="button" data-action="set-tactic-subs" data-subs="' + x[0] + '" class="' + ((state.tactics.subs || 'normal') === x[0] ? 'is-on' : '') + '">' + x[1] + '</button>').join('') +
          '</div>' +
          '<div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-[9px] text-slate-600 leading-relaxed">' +
            'Impact : <b class="' + (atkPct >= 0 ? 'text-emerald-600' : 'text-rose-600') + '">' + (atkPct >= 0 ? '+' : '') + atkPct + ' %</b> en attaque · ' +
            '<b class="' + (defPct >= 0 ? 'text-emerald-600' : 'text-rose-600') + '">' + (defPct >= 0 ? '+' : '') + defPct + ' %</b> en défense · ' +
            (shotsMode === 'haut' ? 'plus de tirs' : shotsMode === 'bas' ? 'moins de tirs' : 'tirs équilibrés') + '.' +
          '</div>' +
        '</div></div>';

    const formationPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Système de jeu</p><p class="panel-sub">' + Object.keys(D.FORMATIONS).length + ' dispositifs</p></div></div>' +
        '<div class="p-3 flex items-center gap-3"><div class="min-w-0 flex-1"><p class="text-[20px] font-bold text-slate-900 leading-none">' + state.tactics.formation + '</p><p class="text-[8.5px] text-slate-500 mt-1">' + formation.desc + '</p></div>' +
          '<button type="button" data-action="open-formations" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-[9.5px] font-bold text-slate-700">Changer</button>' +
        '</div></div>';

    const captainOptions = starters.map(p => [p.id, p.name + ' · ' + p.pos + ' · ' + p.overall]);
    const captainPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Capitaine</p><p class="panel-sub">Le bras droit du coach</p></div><span class="chip-stat bg-amber-50 text-amber-700">C</span></div>' +
        '<div class="p-3">' +
          '<div class="flex items-center gap-2 mb-2">' + (captain ? ovrBadge(captain.overall) + posBadge(captain.pos) + '<span class="min-w-0 flex-1"><span class="block text-[11px] font-semibold text-slate-900 truncate">' + esc(captain.name) + '</span><span class="block text-[8.5px] text-slate-500">Leadership ' + ((captain.personality && captain.personality.leadership) || 10) + ' / 20</span></span>' : '<span class="text-[10px] text-slate-500">Aucun capitaine</span>') + '</div>' +
          (starters.length ? '<select id="captain-select" class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[11px] font-semibold text-slate-800 outline-none focus:border-slate-400">' + starters.map(p => '<option value="' + p.id + '"' + (state.captain === p.id ? ' selected' : '') + '>' + esc(p.name) + ' · ' + p.pos + ' · ' + p.overall + '</option>').join('') + '</select>' : '') +
          '<p class="mt-2 text-[8.5px] text-slate-500">Le capitaine apporte un petit bonus de leadership à l\'équipe.</p>' +
        '</div></div>';

    const setPieces = E.ensureSetPieceRoles(state);
    const takerPool = starters.concat(bench).filter((p, i, arr) => p && p.posCat !== 'GK' && arr.findIndex(x => x && x.id === p.id) === i);
    const setPieceRolesPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Tireurs</p><p class="panel-sub">Penalty · coup franc · corner</p></div><span class="chip-stat bg-sky-50 text-sky-700">≤ 5</span></div>' +
        '<div class="p-3 space-y-2">' +
          E.SET_PIECE_ROLES.map(role => {
            const ids = (setPieces && setPieces[role.key]) || [];
            const chips = ids.map((id, index) => {
              const p = E.playerById(state, id);
              if (!p) return '';
              return '<span class="inline-flex items-center gap-1 rounded bg-slate-100 pl-1.5 pr-0.5 py-0.5 text-[8.5px] font-semibold text-slate-700"><b class="text-slate-400 tabular-nums">' + (index + 1) + '</b>' + esc(shortName(p)) +
                '<button type="button" data-action="set-piece-remove" data-role="' + role.key + '" data-pid="' + p.id + '" class="w-4 h-4 grid place-items-center rounded hover:bg-slate-200 text-slate-400" aria-label="Retirer"><i data-lucide="x" class="w-2.5 h-2.5"></i></button></span>';
            }).join('');
            const options = takerPool.filter(p => ids.indexOf(String(p.id)) < 0)
              .map(p => '<option value="' + p.id + '">' + esc(p.name) + ' · ' + p.pos + '</option>').join('');
            return '<div class="rounded-lg border border-slate-100 p-2">' +
              '<div class="flex items-center justify-between"><span class="text-[8px] font-bold uppercase tracking-[.14em] text-slate-400">' + role.label + '</span><span class="text-[7.5px] text-slate-400">1er disponible</span></div>' +
              '<div class="mt-1 flex flex-wrap gap-1">' + (chips || '<span class="text-[8.5px] text-slate-400">Aucun tireur</span>') + '</div>' +
              (takerPool.length > ids.length
                ? '<div class="mt-1.5 flex items-center gap-1"><select id="set-piece-add-' + role.key + '" class="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[8.5px] font-semibold text-slate-700 outline-none"><option value="">Ajouter un tireur…</option>' + options + '</select>' +
                  '<button type="button" data-action="set-piece-add" data-role="' + role.key + '" class="w-6 h-6 grid place-items-center rounded-lg bg-slate-900 text-white" aria-label="Ajouter"><i data-lucide="plus" class="w-3 h-3"></i></button></div>'
                : '') +
            '</div>';
          }).join('') +
          '<p class="text-[8.5px] text-slate-500">Le premier tireur disponible sur le terrain s\'occupe des penalties, coups francs et corners. Les buts sur ces phases sont crédités au tireur.</p>' +
        '</div></div>';

    const side =
      '<div class="space-y-4">' +
        formationPanel +
        captainPanel +
        setPieceRolesPanel +
        consignesPanel +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Automatismes</p><p class="panel-sub">Cohésion du onze</p></div><span class="chip-stat ' + (familiarity >= 75 ? 'bg-emerald-50 text-emerald-700' : familiarity >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600') + '">' + familiarity + ' %</span></div>' +
          '<div class="p-4 space-y-3">' +
            '<div class="flex items-center justify-between"><span class="text-[10px] font-semibold text-slate-600">Postes adaptés</span><span class="text-[11px] font-bold text-slate-900 tabular-nums">' + Math.round(fitPoints) + ' / 11</span></div>' +
            statLine('Moral moyen', moraleAvg) +
            statLine('Condition', fit, 'bar--emerald') +
            '<p class="text-[9px] leading-relaxed text-slate-500">' + (familiarity >= 75 ? 'Le groupe maîtrise bien le système.' : familiarity >= 50 ? 'Le système est en place, mais certains joueurs ne sont pas à leur poste.' : 'Trop de joueurs hors de leur poste : l\'équipe manque d\'automatismes.') + '</p>' +
            '<button type="button" data-action="auto-lineup" class="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2.5 text-[11px] font-semibold text-white transition"><i data-lucide="wand-2" class="w-3.5 h-3.5"></i> Composition automatique</button>' +
          '</div></div>' +
      '</div>';

    const sectorAvg = cat => {
      const list = starters.filter(p => p.posCat === cat);
      return list.length ? Math.round(list.reduce((a, p) => a + p.overall, 0) / list.length) : 0;
    };
    const sectors = [['GK', 'Gardiens', 'bar--amber'], ['DEF', 'Défense', 'bar--blue'], ['MIL', 'Milieu', 'bar--emerald'], ['ATT', 'Attaque', 'bar--rose']];
    const analysis =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Analyse par secteur</p><p class="panel-sub">Note moyenne du onze</p></div></div><div class="px-4 py-2">' +
        sectors.map(item => '<div class="flex items-center gap-2 py-1.5"><span class="w-16 text-[9px] font-semibold text-slate-600">' + item[1] + '</span><div class="flex-1">' + bar(sectorAvg(item[0]), item[2]) + '</div><span class="w-6 text-right text-[9.5px] font-bold text-slate-800 tabular-nums">' + sectorAvg(item[0]) + '</span></div>').join('') +
        '<div class="mt-2 flex items-center justify-between border-t border-slate-100 pt-2"><span class="text-[9px] text-slate-500">Équilibre</span><span class="text-[9.5px] font-bold text-slate-800">' + Math.round(strengths.attack) + ' attaque · ' + Math.round(strengths.defense) + ' défense</span></div>' +
      '</div></div>';

    const benchPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Banc de touche</p><p class="panel-sub">7 joueurs · cliquez pour modifier</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + bench.length + ' / 7</span></div><div class="p-2 grid grid-cols-1 sm:grid-cols-2 gap-1">' +
        Array.from({ length: 7 }).map((_, index) => {
          const p = bench[index];
          return '<button type="button" data-action="bench-open" data-slot="' + index + '" class="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 text-left border border-transparent hover:border-slate-200">' +
            (p ? '<span class="w-5 text-[9px] font-bold text-slate-400 text-right">' + p.shirt + '</span>' + ovrBadge(p.overall) + '<span class="min-w-0 flex-1"><span class="block text-[10.5px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</span><span class="block text-[8.5px] text-slate-400">' + D.ROLE_NAMES[p.pos] + ' · ' + Math.round(p.form) + ' FOR</span></span>' + posBadge(p.pos)
              : '<span class="w-5 text-[9px] font-bold text-slate-300 text-right">' + (index + 1) + '</span><span class="w-7 h-7 rounded-lg bg-slate-100 text-slate-400 grid place-items-center"><i data-lucide="plus" class="w-3 h-3"></i></span><span class="text-[9.5px] text-slate-400">Choisir un remplaçant</span>') +
          '</button>';
        }).join('') +
      '</div></div>';

    $('#view-tactique').innerHTML =
      '<div class="grid grid-cols-2 md:grid-cols-5 gap-2.5 mb-4">' + tiles + '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-3 gap-4">' +
        '<div class="md:col-span-2">' + pitchPanel + '</div>' +
        side +
      '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">' + analysis + benchPanel + '</div>';
  }

  function statLine(label, value, color) {
    return '<div><div class="flex items-center justify-between mb-1"><span class="text-[10px] font-semibold text-slate-600">' + label + '</span><span class="text-[11px] font-bold text-slate-900 tabular-nums">' + value + '</span></div>' + bar(value, color || '') + '</div>';
  }

  /* ── Matchs ─────────────────────────────────────────────── */
  function renderMatchs() {
    const table = E.userRow(state);
    const rounds = E.roundsOf(state);
    if (!matchRound) matchRound = state.seasonOver ? rounds : Math.min(rounds, state.round + 1);
    const round = Math.max(1, Math.min(rounds, matchRound));
    const roundDate = E.ensureCalendar(state).league[round];
    const fixtures = state.fixtures.filter(f => f.round === round);
    const playedCount = fixtures.filter(f => f.played).length;

    const rows = fixtures.map(f => {
      const home = clubOf(f.home), away = clubOf(f.away);
      const mine = f.home === state.clubId || f.away === state.clubId;
      const ug = f.home === state.clubId ? f.hg : f.ag;
      const og = f.home === state.clubId ? f.ag : f.hg;
      const tone = !f.played || !mine ? 'text-slate-900' : ug > og ? 'text-emerald-600' : ug < og ? 'text-rose-600' : 'text-slate-500';
      return '<div class="flex items-center gap-2 px-4 py-1.5 border-t border-slate-50 ' + (mine ? 'bg-amber-50/40' : '') + '">' +
        '<div class="flex items-center gap-1.5 flex-1 min-w-0 justify-end text-right">' + (mine && f.home === state.clubId ? '<i data-lucide="chevron-right" class="w-3 h-3 text-amber-500"></i>' : '') + '<span class="text-[10px] font-semibold text-slate-700 truncate">' + esc(home.name) + '</span>' + crest(home, 'xs') + '</div>' +
        '<div class="w-[52px] text-center shrink-0"><span class="text-[10px] font-bold tabular-nums ' + tone + '">' + (f.played ? f.hg + ' - ' + f.ag : '—') + '</span></div>' +
        '<div class="flex items-center gap-1.5 flex-1 min-w-0">' + crest(away, 'xs') + '<span class="text-[10px] font-semibold text-slate-700 truncate">' + esc(away.name) + '</span>' + (mine && f.away === state.clubId ? '<i data-lucide="chevron-left" class="w-3 h-3 text-amber-500"></i>' : '') + '</div>' +
      '</div>';
    }).join('');

    const calendarPanel =
      '<div class="panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">Calendrier</p><p class="panel-sub">Journée ' + round + (roundDate ? ' · ' + E.fmtDateLong(roundDate) : '') + ' · ' + playedCount + '/' + fixtures.length + ' joués</p></div>' +
        '<div class="ml-auto flex items-center gap-1">' +
          '<button type="button" data-action="match-round" data-dir="-1" class="cal-nav" ' + (round <= 1 ? 'disabled' : '') + ' aria-label="Journée précédente"><i data-lucide="chevron-left" class="w-3.5 h-3.5"></i></button>' +
          '<button type="button" data-action="match-round-current" class="cal-nav px-2">Actuelle</button>' +
          '<button type="button" data-action="match-round" data-dir="1" class="cal-nav" ' + (round >= rounds ? 'disabled' : '') + ' aria-label="Journée suivante"><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i></button>' +
        '</div></div>' + rows + '</div>';

    const statTile = (label, value, sub, icon, tone) => '<div class="panel p-3"><div class="flex items-start gap-2.5"><span class="w-7 h-7 rounded-lg grid place-items-center shrink-0 ' + tone + '"><i data-lucide="' + icon + '" class="w-3.5 h-3.5"></i></span><div class="min-w-0"><p class="text-[7.5px] font-semibold uppercase tracking-wider text-slate-500">' + label + '</p><p class="text-[14px] font-bold text-slate-900 tabular-nums truncate">' + value + '</p><p class="text-[8px] text-slate-400 truncate">' + sub + '</p></div></div></div>';
    const formText = state.stats.wins + 'V ' + state.stats.draws + 'N ' + state.stats.losses + 'D';
    const objectiveOk = table.pos <= state.objective.target;

    const tiles =
      statTile('Classement', ord(table.pos), table.pts + ' pts', 'trophy', 'bg-amber-50 text-amber-700') +
      statTile('Points', table.pts, table.mp + ' matchs joués', 'star', 'bg-blue-50 text-blue-700') +
      statTile('Forme', formText, 'Cette saison', 'activity', 'bg-emerald-50 text-emerald-700') +
      statTile('Buts', table.gf + ' - ' + table.ga, 'Diff ' + (table.gd > 0 ? '+' : '') + table.gd, 'swords', 'bg-rose-50 text-rose-600') +
      statTile('Objectif', state.objective.label, ord(state.objective.target) + ' minimum', 'target', 'bg-violet-50 text-violet-700');

    const objectivePanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Objectif</p><p class="panel-sub">' + state.objective.label + '</p></div><span class="chip-stat ' + (objectiveOk ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700') + '">' + (objectiveOk ? 'Dans les temps' : 'En retard') + '</span></div>' +
        '<div class="p-4"><div class="flex items-end justify-between"><p class="text-[22px] font-bold text-slate-900 leading-none">' + ord(table.pos) + '</p><p class="text-[9px] text-slate-500">cible : ' + ord(state.objective.target) + '</p></div>' +
        '<div class="mt-2">' + bar(Math.max(0, 100 - Math.abs(table.pos - state.objective.target) * 18), objectiveOk ? 'bar--emerald' : 'bar--amber') + '</div>' +
        '<p class="text-[9px] text-slate-500 mt-2 leading-relaxed">' + state.objective.text + '</p></div></div>';

    $('#view-matchs').innerHTML =
      '<div class="grid grid-cols-2 md:grid-cols-5 gap-2.5 mb-4">' + tiles + '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-3 gap-4">' +
        '<div class="md:col-span-2 space-y-4">' + nextMatchCard() + calendarPanel + '</div>' +
        '<div class="space-y-4">' +
          objectivePanel +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Résultats récents</p><p class="panel-sub">Vos cinq dernières rencontres</p></div></div><div class="px-4 py-2">' + userResults(5) + '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Classement</p><p class="panel-sub">Top 6</p></div><button type="button" data-action="nav" data-view="classement" class="ml-auto text-[10px] font-semibold text-slate-500 hover:text-slate-900">Détail</button></div><div class="px-3 py-2">' + miniTable() + '</div></div>' +
        '</div>' +
      '</div>';
  }

  function miniStat(label, value) {
    return '<div class="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2"><p class="text-[8px] font-semibold uppercase tracking-wider text-slate-500">' + label + '</p><p class="text-[14px] font-bold text-slate-900 mt-0.5 tabular-nums">' + value + '</p></div>';
  }

  /* ── Hub Plus ───────────────────────────────────────────── */
  function renderPlus() {
    const cards = [
      ['calendrier', 'calendar-days', 'blue', 'Calendrier', 'Journées, coupes, Europe et fenêtres de transferts.', E.fmtDateShort(E.todayISO(state)) + ' · ' + (state.seasonOver ? 'Saison terminée' : 'Journée ' + (state.round + 1))],
      ['transferts', 'arrow-left-right', 'emerald', 'Transferts', 'Recrutez sur le marché et vendez vos indésirables.', (E.mercatoInfo(state).open ? 'Mercato ouvert' : 'Mercato fermé') + ' · ' + E.marketList(state).length + ' joueurs'],
      ['mail', 'mail', 'blue', 'Messagerie', 'Offres de sponsoring et messages du club.', E.unreadMailCount(state) ? E.unreadMailCount(state) + ' message(s) non lu(s)' : 'Boîte à jour'],
      ['classement', 'trophy', 'amber', 'Classement', 'Suivez la course au titre et vos concurrents.', 'Vous êtes ' + ord(E.userRow(state).pos)],
      ['finances', 'landmark', 'blue', 'Finances', 'Budget, masse salariale et compte de résultat.', money(state.budget) + ' en caisse'],
      ['entrainement', 'dumbbell', 'violet', 'Entraînement', 'Progression mensuelle automatique du groupe.', 'Prochain point dans ' + Math.max(0, E.daysBetween(E.todayISO(state), E.addDays(state.lastTrainingDate || state.date, 30))) + ' j'],
      ['club', 'shield', 'indigo', 'Mon club', 'Infrastructures, objectif du président et historique.', 'Stade niveau ' + state.facilities.stade],
      ['carriere', 'briefcase-business', 'amber', 'Carrière', 'Contrat, confiance du conseil, offres et démission.', 'Confiance ' + E.managerConfidence(state) + ' % · contrat jusqu\'en ' + (E.managerContractInfo(state) || {}).endSeason],
      ['social', 'message-circle', 'blue', 'Réseaux', 'Supporters, presse et réactions après les matchs.', 'Ambiance ' + (E.ensureSocial(state).fanMood) + ' %'],
      ['coupes', 'trophy', 'amber', 'Coupes', 'Les 66 coupes nationales et les coupes de la Ligue.', state.cup ? state.cup.name : 'Coupe nationale'],
      ['europe', 'globe', 'blue', 'Europe', 'La Ligue des champions : phase de ligue et phase finale.', state.europe ? (state.europe.stage === 'league' ? 'Journée ' + (state.europe.matchday + 1) + ' / 8' : state.europe.stage === 'done' ? 'Terminée' : 'Phase finale') : 'Ligue des champions'],
      ['monde', 'globe', 'emerald', 'Monde', 'CAF, Libertadores, AFC et CONCACAF : groupes puis phase finale.', state.caf && state.caf.stage !== 'done' ? (state.caf.stage === 'groups' ? 'CAF · J' + Math.min((state.caf.matchday || 0) + 1, 6) + ' / 6' : 'CAF · ' + state.caf.stage.toUpperCase()) : 'Compétitions continentales'],
      ['selections', 'flag', 'blue', 'Sélections', 'L\'Euro et la Coupe du monde : groupes et phase finale.', state.worldCup && state.worldCup.stage !== 'done' ? 'Mondial · ' + (state.worldCup.stage === 'groups' ? 'J' + (state.worldCup.matchday + 1) + ' / 3' : 'Phase finale') : state.euro ? (state.euro.stage === 'done' ? 'Terminé' : state.euro.stage === 'groups' ? 'Euro · J' + (state.euro.matchday + 1) + ' / 3' : 'Euro · phase finale') : 'Euro'],
      ['recompenses', 'award', 'amber', 'Récompenses', 'Ballon d\'Or, Golden Boy, Golden Glove et équipe-type.', state.awards && state.awards.length ? 'Saison ' + state.awards[state.awards.length - 1].season : 'Fin de saison'],
      ['parametres', 'settings', 'slate', 'Paramètres', 'Sauvegarde, export et nouvelle carrière.', 'Sauvegarde automatique']
    ];
    const awardsReady = state.seasonOver || (state.awards && state.awards.length);
    const visibleCards = cards.filter(c => c[0] !== 'recompenses' || awardsReady);
    const colorMap = {
      emerald: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700',
      blue: 'bg-blue-50 text-blue-700', violet: 'bg-violet-50 text-violet-700',
      indigo: 'bg-indigo-50 text-indigo-700', slate: 'bg-slate-100 text-slate-600'
    };
    $('#view-plus').innerHTML =
      '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">' +
        visibleCards.map(c => '<button type="button" data-action="nav" data-view="' + c[0] + '" class="hub-card group"><div class="flex items-start justify-between gap-3"><div class="hub-icon ' + colorMap[c[2]] + '"><i data-lucide="' + c[1] + '" class="w-5 h-5"></i></div><i data-lucide="arrow-up-right" class="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition"></i></div><h3 class="text-[14px] font-semibold text-slate-900 mt-4">' + c[3] + '</h3><p class="text-[11px] text-slate-600 mt-1">' + c[4] + '</p><p class="text-[9.5px] font-semibold text-slate-500 mt-2">' + c[5] + '</p></button>').join('') +
      '</div>';
  }

  /* ── Classement ─────────────────────────────────────────── */
  function renderClassement() {
    const split = E.splitInfo(state);
    const rounds = E.roundsOf(state);
    const activeStage = split
      ? (classementStage === 'stage' || !classementStage ? split.stage : classementStage)
      : 'general';
    let table = E.tableView(state);
    if (split && activeStage === 'apertura') table = split.apertura;
    if (split && activeStage === 'clausura') table = split.clausura;
    const legend = E.leagueLegend(state);
    const stageTotal = split && (activeStage === 'apertura' || activeStage === 'clausura') ? split.half : rounds;
    let stagePlayed;
    if (activeStage === 'clausura') stagePlayed = Math.max(0, Math.min(state.round || 0, rounds) - split.half);
    else if (activeStage === 'apertura') stagePlayed = Math.min(state.round || 0, split.half);
    else stagePlayed = Math.min(state.round || 0, rounds);
    if (state.seasonOver) stagePlayed = stageTotal;
    const shown = stagePlayed;
    const stageTabs = split
      ? '<div class="euro-tabs mb-3">' + [['stage', 'Phase en cours'], ['apertura', 'Apertura'], ['clausura', 'Clausura'], ['general', 'Année']].map(x => '<button type="button" data-action="classement-stage" data-stage="' + x[0] + '" class="euro-tab ' + (classementStage === x[0] ? 'is-on' : '') + '">' + x[1] + '</button>').join('') + '</div>'
      : '';
    const splitFinal = state.splitFinal
      ? '<div class="panel mb-3"><div class="panel-head"><div><p class="panel-title">Finale Apertura / Clausura</p><p class="panel-sub">' + esc((clubOf(state.splitFinal.aperturaWinner) || {}).name) + ' vs ' + esc((clubOf(state.splitFinal.clausuraWinner) || {}).name) + '</p></div><span class="chip-stat bg-amber-50 text-amber-700">' + esc((clubOf(state.splitFinal.winner) || {}).name) + ' · ' + state.splitFinal.hg + '-' + state.splitFinal.ag + (state.splitFinal.pens ? ' (tab)' : '') + '</span></div></div>'
      : '';
    const groupPlayoff = state.groupPlayoff
      ? '<div class="panel mb-3"><div class="panel-head"><div><p class="panel-title">Barrages de groupe</p><p class="panel-sub">' + (state.groupPlayoff.teams.length) + ' équipes · vainqueur : ' + esc((clubOf(state.groupPlayoff.winner) || {}).name) + '</p></div></div><div class="px-4 py-2">' + state.groupPlayoff.rounds.map(r => '<div class="mini-row"><span class="mini-row__tag">' + esc(r.label) + '</span><div class="min-w-0 flex-1">' + r.ties.slice(0, 8).map(t => '<p class="mini-row__main">' + esc((clubOf(t.home) || {}).short) + ' ' + t.hg + '-' + t.ag + ' ' + esc((clubOf(t.away) || {}).short) + '</p>').join('') + '</div></div>').join('') + '</div></div>'
      : '';
    const promoList = state.promotionPlayoffs ? Object.keys(state.promotionPlayoffs).map(id => state.promotionPlayoffs[id]) : [];
    const promo = promoList.find(p => p.seeds.indexOf(state.clubId) >= 0) || promoList.find(p => p.leagueId === state.leagueId) || null;
    const promotionPlayoff = promo
      ? '<div class="panel mb-3"><div class="panel-head"><div><p class="panel-title">Barrages de promotion · ' + esc(promo.leagueName) + '</p><p class="panel-sub">' + (promo.pending ? 'Votre club doit jouer son barrage' : 'vainqueur : ' + esc((clubOf(promo.winner) || {}).name) + (promo.toLeagueName ? ' · promu en ' + esc(promo.toLeagueName) : '')) + '</p></div>' +
        (promo.pending
          ? '<button type="button" data-action="play-promotion-playoff" class="rounded-lg bg-slate-900 px-3 py-2 text-[10px] font-bold text-white hover:bg-slate-800">Jouer le barrage</button>'
          : '<span class="chip-stat bg-emerald-50 text-emerald-700">' + (promo.winner === state.clubId ? 'Promu' : 'Terminé') + '</span>') +
        '</div><div class="px-4 py-2">' + promo.rounds.map(r => '<div class="mini-row"><span class="mini-row__tag">' + esc(r.label) + '</span><div class="min-w-0 flex-1">' + r.ties.map(t => '<p class="mini-row__main">' + esc((clubOf(t.home) || {}).short) + ' ' + (t.hg != null ? t.hg + '-' + t.ag : 'vs') + ' ' + esc((clubOf(t.away) || {}).short) + (t.pens ? ' (tab)' : '') + (t.pending ? ' · à jouer' : '') + '</p>').join('') + '</div></div>').join('') + '</div></div>'
      : '';
    const rows = table.map(r => {
      const me = r.club.id === state.clubId;
      const zone = E.leagueZone(state, r.pos);
      return '<tr class="' + (me ? 'bg-amber-50' : '') + '">' +
        '<td class="text-center"><span class="inline-grid place-items-center w-6 h-6 rounded-md text-[10px] font-bold" style="' + (zone ? 'background:' + zone.color + '1a;color:' + zone.color : 'color:#64748b') + '">' + r.pos + '</span></td>' +
        '<td><div class="crest-line">' + crest(r.club, 'xs') + '<span class="text-[11px] font-semibold text-slate-900 truncate">' + esc(r.club.name) + (me ? ' <span class="text-[8px] font-bold text-amber-600">VOUS</span>' : '') + '</span></div></td>' +
        '<td class="ctr num">' + r.mp + '</td><td class="ctr num">' + r.w + '</td><td class="ctr num">' + r.d + '</td><td class="ctr num">' + r.l + '</td>' +
        '<td class="ctr num">' + r.gf + '</td><td class="ctr num">' + r.ga + '</td><td class="ctr num">' + (r.gd > 0 ? '+' : '') + r.gd + '</td>' +
        '<td class="ctr"><span class="text-[12px] font-bold text-slate-900 tabular-nums">' + r.pts + '</span></td>' +
      '</tr>';
    }).join('');

    const leagueIds = D.CLUBS.map(c => c.id);
    const leaguePlayers = state.players.filter(p => p.apps > 0 && p.posCat !== 'GK' && leagueIds.indexOf(p.clubId) >= 0);
    const topScorers = leaguePlayers.slice().sort((a, b) =>
      (Number(b.goals) || 0) - (Number(a.goals) || 0) ||
      (Number(b.assists) || 0) - (Number(a.assists) || 0) ||
      (Number(b.overall) || 0) - (Number(a.overall) || 0)).slice(0, 8);
    const topAssists = leaguePlayers.slice().sort((a, b) =>
      (Number(b.assists) || 0) - (Number(a.assists) || 0) ||
      (Number(b.goals) || 0) - (Number(a.goals) || 0) ||
      (Number(b.overall) || 0) - (Number(a.overall) || 0)).slice(0, 8);
    const leaguePlayerRow = (p, value, unit, rank) => {
      const c = clubOf(p.clubId);
      return '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' +
        '<span class="w-4 text-[9px] font-bold text-slate-400 tabular-nums text-right">' + rank + '</span>' +
        (c ? crest(c, 'xs') : '') +
        '<div class="min-w-0 flex-1"><p class="text-[10.5px] font-semibold text-slate-800 truncate">' + esc(p.name) + (p.clubId === state.clubId ? ' <span class="text-[7.5px] font-bold text-amber-600">VOUS</span>' : '') + '</p>' +
        '<p class="text-[8px] text-slate-400">' + esc(c ? c.short : '—') + ' · ' + esc(D.ROLE_NAMES[p.pos] || p.pos) + '</p></div>' +
        '<span class="text-[12px] font-bold text-slate-900 tabular-nums">' + value + '<span class="text-[8px] font-semibold text-slate-400 ml-0.5">' + unit + '</span></span></div>';
    };

    const legendRows = legend.map(z => '<p class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm shrink-0" style="background:' + z.color + '"></span><span>' + esc(z.label) + '</span><span class="ml-auto text-[8.5px] text-slate-400">' + z.count + ' place' + (z.count > 1 ? 's' : '') + '</span></p>').join('');

    $('#view-classement').innerHTML = stageTabs + splitFinal + groupPlayoff + promotionPlayoff +
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">' + leagueNameOf(state) + (split && activeStage !== 'general' ? ' · ' + (activeStage === 'clausura' ? 'Clausura' : 'Apertura') : '') + ' · Saison ' + E.seasonLabel(state) + '</p><p class="panel-sub">Victoire 3 pts · nul 1 pt · ' + (state.seasonOver ? 'saison terminée' : shown === 0 ? 'avant la 1re journée' : 'après la journée ' + shown + ' / ' + stageTotal) + (split && activeStage === 'clausura' ? ' · points du Clausura remis à zéro' : '') + '</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + (state.seasonOver ? 'Final' : 'En cours') + '</span></div><div><table class="data-table w-full"><thead><tr><th class="ctr">#</th><th>Club</th><th class="ctr">J</th><th class="ctr">V</th><th class="ctr">N</th><th class="ctr">D</th><th class="ctr">BP</th><th class="ctr">BC</th><th class="ctr">Diff</th><th class="ctr">Pts</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
        '<div class="space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Buteurs</p><p class="panel-sub">Championnat · cette saison</p></div></div><div class="p-3">' +
            (topScorers.length ? topScorers.map((p, i) => leaguePlayerRow(p, Number(p.goals) || 0, 'buts', i + 1)).join('') : '<p class="text-[10px] text-slate-500">Aucun but marqué.</p>') +
          '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Passeurs</p><p class="panel-sub">Championnat · cette saison</p></div></div><div class="p-3">' +
            (topAssists.length ? topAssists.map((p, i) => leaguePlayerRow(p, Number(p.assists) || 0, 'passes', i + 1)).join('') : '<p class="text-[10px] text-slate-500">Aucune passe décisive.</p>') +
          '</div></div>' +
          '<div class="panel p-4"><p class="text-[10px] font-semibold text-slate-700">Légende</p><div class="mt-2 space-y-1.5 text-[9.5px] text-slate-500">' + legendRows + '</div></div>' +
          '<div class="panel p-4"><p class="text-[10px] font-semibold text-slate-700">Barème</p><div class="mt-2 space-y-1 text-[9.5px] text-slate-500"><p class="flex justify-between"><span>Victoire</span><span class="font-semibold text-slate-800">3 points</span></p><p class="flex justify-between"><span>Match nul</span><span class="font-semibold text-slate-800">1 point</span></p><p class="flex justify-between"><span>Défaite</span><span class="font-semibold text-slate-800">0 point</span></p><p class="flex justify-between"><span>Départage</span><span class="font-semibold text-slate-800">Diff. de buts</span></p></div></div>' +
        '</div>' +
      '</div>';
  }
  /* ── Transferts : marché, négociations, ventes ─────────── */
  let marketFilter = 'all';
  let marketPage = 0;
  let marketPos = 'all';
  let marketAge = 'all';
  let marketOvr = 'all';
  let marketPot = 'all';
  let marketContract = 'all';
  let marketNat = 'all';
  let marketName = '';
  let marketClub = 'all';
  let marketSort = 'ovr';
  let marketSource = 'world';
  let playerTab = 'general';
  let worldRows = [];
  let worldLoading = false;
  const SCOUT_DATA_SRC = 'js/data-footlord-all.js?v=20261208';
  let scoutRows = [];
  let scoutPage = 0;
  let scoutLoading = false;
  let scoutIndex = null;
  const MARKET_PER_PAGE = 24;
  let offerPid = null;
  let offerNegStep = 'fee';
  let offerAgreedFee = 0;
  let offerTension = 0;
  let eosStep = 'summary';
  let eosLoans = {};
  let staffOfferId = null;
  let staffRenewId = null;
  let prematchDue = null;
  let prematchTacticsOpen = false;
  let formationChoice = null;
  let awardWeek = null;

  const UI_TONES = {
    sky: { idle: 'border-sky-200 bg-sky-50 text-sky-800', active: 'border-sky-600 bg-sky-600 text-white', dot: 'bg-sky-500', icon: 'text-sky-500', chip: 'border-sky-200 bg-sky-50 text-sky-700' },
    emerald: { idle: 'border-emerald-200 bg-emerald-50 text-emerald-800', active: 'border-emerald-600 bg-emerald-600 text-white', dot: 'bg-emerald-500', icon: 'text-emerald-500', chip: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
    teal: { idle: 'border-teal-200 bg-teal-50 text-teal-800', active: 'border-teal-600 bg-teal-600 text-white', dot: 'bg-teal-500', icon: 'text-teal-500', chip: 'border-teal-200 bg-teal-50 text-teal-700' },
    amber: { idle: 'border-amber-200 bg-amber-50 text-amber-800', active: 'border-amber-500 bg-amber-500 text-white', dot: 'bg-amber-500', icon: 'text-amber-500', chip: 'border-amber-200 bg-amber-50 text-amber-700' },
    orange: { idle: 'border-orange-200 bg-orange-50 text-orange-800', active: 'border-orange-600 bg-orange-600 text-white', dot: 'bg-orange-500', icon: 'text-orange-500', chip: 'border-orange-200 bg-orange-50 text-orange-700' },
    rose: { idle: 'border-rose-200 bg-rose-50 text-rose-800', active: 'border-rose-600 bg-rose-600 text-white', dot: 'bg-rose-500', icon: 'text-rose-500', chip: 'border-rose-200 bg-rose-50 text-rose-700' },
    blue: { idle: 'border-blue-200 bg-blue-50 text-blue-800', active: 'border-blue-600 bg-blue-600 text-white', dot: 'bg-blue-500', icon: 'text-blue-500', chip: 'border-blue-200 bg-blue-50 text-blue-700' },
    indigo: { idle: 'border-indigo-200 bg-indigo-50 text-indigo-800', active: 'border-indigo-600 bg-indigo-600 text-white', dot: 'bg-indigo-500', icon: 'text-indigo-500', chip: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
    violet: { idle: 'border-violet-200 bg-violet-50 text-violet-800', active: 'border-violet-600 bg-violet-600 text-white', dot: 'bg-violet-500', icon: 'text-violet-500', chip: 'border-violet-200 bg-violet-50 text-violet-700' },
    slate: { idle: 'border-slate-200 bg-slate-50 text-slate-700', active: 'border-slate-800 bg-slate-800 text-white', dot: 'bg-slate-500', icon: 'text-slate-500', chip: 'border-slate-200 bg-slate-100 text-slate-700' }
  };
  const STYLE_TONES = { contre: 'sky', possession: 'emerald', direct: 'amber', pressing: 'rose', equilibre: 'slate', long: 'violet', tikitaka: 'teal', bus: 'blue' };
  const MENTALITY_TONES = ['blue', 'sky', 'amber', 'orange', 'rose'];
  const SHOT_TONES = { bas: 'sky', equilibre: 'amber', haut: 'rose' };
  const SUBS_TONES = { tot: 'amber', normal: 'indigo', tardif: 'violet', jamais: 'slate' };
  function uiTone(name) { return UI_TONES[name] || UI_TONES.slate; }
  function styleTone(key) { return uiTone(STYLE_TONES[key] || 'slate'); }
  function formationTone(key) {
    const style = (D.FORMATIONS[key] || {}).style;
    return uiTone({ defensif: 'blue', equilibre: 'emerald', possession: 'teal', offensif: 'rose' }[style] || 'slate');
  }
  function pillTone(on, name) {
    const tone = uiTone(name);
    return 'rounded-lg border px-2 py-1.5 text-[8.5px] font-bold transition ' + (on ? tone.active : tone.idle + ' hover:shadow-sm');
  }
  let salePid = null;
  let incomingOfferId = null;
  let incomingOfferStep = 0;
  let incomingOfferAsk = 0;
  let incomingLoanShare = 0;
  let incomingLoanFee = 0;
  let incomingOfferStatus = null;

  function offerInput(id, value, min, step) {
    return '<input id="' + id + '" type="number" min="' + (min || 0) + '" step="' + (step || 1000) + '" value="' + value + '" class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-900 outline-none focus:border-slate-400">';
  }

  function offerField(label, inner) {
    return '<div class="block"><span class="text-[8px] font-bold uppercase tracking-wider text-slate-500">' + label + '</span>' + inner + '</div>';
  }

  /* ── Liste déroulante personnalisée ───────────────────── */
  function dropdownHTML(opts) {
    const options = opts.options || [];
    const current = options.find(o => String(o[0]) === String(opts.value)) || options[0] || ['', ''];
    const hidden = opts.id
      ? '<input type="hidden" id="' + opts.id + '" value="' + esc(String(current[0])) + '"' +
        (opts.param ? ' data-market-param="' + opts.param + '"' : '') +
        (opts.data ? ' ' + opts.data : '') + '>'
      : '<input type="hidden" data-market-param="' + opts.param + '" value="' + esc(String(current[0])) + '">';
    const search = options.length > 12
      ? '<div class="efm-dd__searchwrap"><input type="text" class="efm-dd__search" placeholder="Rechercher..." autocomplete="off"></div>'
      : '';
    return '<div class="efm-dd' + (opts.compact ? ' efm-dd--sm' : '') + '" data-dd>' +
      hidden +
      '<button type="button" class="efm-dd__btn" data-dd-toggle aria-haspopup="listbox" aria-expanded="false">' +
        '<span class="efm-dd__label">' + esc(current[1]) + '</span>' +
        '<span class="efm-dd__chev" aria-hidden="true"></span>' +
      '</button>' +
      '<div class="efm-dd__menu" role="listbox">' +
        search +
        options.map(o => {
          const on = String(o[0]) === String(current[0]);
          return '<button type="button" class="efm-dd__opt' + (on ? ' is-on' : '') + '" data-dd-value="' + esc(String(o[0])) + '" role="option" aria-selected="' + on + '">' + esc(o[1]) + '</button>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function closeAllDropdowns() {
    const open = Array.from(document.querySelectorAll('.efm-dd.is-open'));
    open.forEach(dd => {
      dd.classList.remove('is-open');
      const btn = dd.querySelector('[data-dd-toggle]');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      const menu = dd.querySelector('.efm-dd__menu');
      if (menu) {
        menu.style.top = '';
        menu.style.bottom = '';
        menu.style.left = '';
        menu.style.width = '';
        menu.style.maxHeight = '';
      }
    });
    return open.length > 0;
  }

  function positionDropdownMenu(btn, menu) {
    const rect = btn.getBoundingClientRect();
    const gap = 6;
    const margin = 8;
    const width = Math.min(Math.max(rect.width, 160), window.innerWidth - margin * 2);
    const left = Math.min(Math.max(rect.left, margin), window.innerWidth - width - margin);
    const below = window.innerHeight - rect.bottom - gap - margin;
    const above = rect.top - gap - margin;
    const openUp = below < 190 && above > below;
    menu.style.width = width + 'px';
    menu.style.left = left + 'px';
    menu.style.maxHeight = Math.max(120, Math.min(320, openUp ? above : below)) + 'px';
    if (openUp) {
      menu.style.top = 'auto';
      menu.style.bottom = (window.innerHeight - rect.top + gap) + 'px';
    } else {
      menu.style.bottom = 'auto';
      menu.style.top = (rect.bottom + gap) + 'px';
    }
  }

  function openDropdown(dd) {
    if (!dd) return;
    const btn = dd.querySelector('[data-dd-toggle]');
    const menu = dd.querySelector('.efm-dd__menu');
    if (!btn || !menu) return;
    closeAllDropdowns();
    dd.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    positionDropdownMenu(btn, menu);
    const search = menu.querySelector('.efm-dd__search');
    if (search) {
      search.value = '';
      menu.querySelectorAll('.efm-dd__opt').forEach(o => { o.style.display = ''; });
      if (window.innerWidth > 768) {
        setTimeout(() => search.focus({ preventScroll: true }), 30);
      }
    }
  }

  function toggleDropdown(dd) {
    if (!dd) return;
    if (dd.classList.contains('is-open')) closeAllDropdowns();
    else openDropdown(dd);
  }

  function chooseDropdownOption(opt) {
    const dd = opt.closest('.efm-dd');
    if (!dd) return;
    const hidden = dd.querySelector('input[type="hidden"]');
    const label = dd.querySelector('.efm-dd__label');
    if (label) label.textContent = opt.textContent;
    dd.querySelectorAll('.efm-dd__opt').forEach(o => {
      const on = o === opt;
      o.classList.toggle('is-on', on);
      o.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    closeAllDropdowns();
    if (hidden) {
      hidden.value = opt.dataset.ddValue;
      hidden.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function openLoanOptions() {
    const options = E.pendingLoanOptions(state);
    if (!options.length) return false;
    const rows = options.map(o => {
      const checked = o.overall >= 76 && o.affordable && E.squadOf(state).length < 25;
      return '<label class="flex items-center gap-2.5 py-2.5 border-b border-slate-100 last:border-0 cursor-pointer">' +
        '<input type="checkbox" data-loan-option-pid="' + o.pid + '" ' + (checked ? 'checked' : '') + ' class="w-4 h-4 accent-emerald-600">' +
        '<span class="min-w-0 flex-1"><span class="block text-[11px] font-semibold text-slate-900">' + esc(o.name) + '</span>' +
        '<span class="block text-[8.5px] text-slate-500">' + o.age + ' ans · ' + esc(D.ROLE_NAMES[o.pos]) + ' · ' + o.overall + ' OVR</span></span>' +
        '<span class="text-[10.5px] font-bold tabular-nums ' + (o.affordable ? 'text-slate-900' : 'text-rose-600') + '">' + money(o.fee) + '</span>' +
        '</label>';
    }).join('');
    $('#loan-options-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3"><div>' +
        '<p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">Fin de saison</p>' +
        '<h3 class="text-[18px] font-bold text-slate-900 mt-1">Options d\'achat</h3>' +
        '<p class="text-[10px] text-slate-500 mt-0.5">Choisis les joueurs à conserver. Les autres retournent dans leur club.</p>' +
      '</div><button type="button" data-action="loan-options-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button></div></div>' +
      '<div class="p-5"><div class="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 mb-3 text-[9.5px] text-slate-600">' +
        'Budget : <b class="text-slate-900">' + money(state.budget) + '</b> · Effectif : <b class="text-slate-900">' + E.squadOf(state).length + ' / 25</b>' +
      '</div>' + rows +
      '<div class="mt-4 flex items-center gap-2"><button type="button" data-action="confirm-loan-options" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Lancer la nouvelle saison</button>' +
      '<button type="button" data-action="loan-options-close" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[11px] font-semibold text-slate-700">Annuler</button></div></div>';
    showModal('loan-options-modal');
    refreshIcons();
    return true;
  }

  function submitLoanOptions() {
    const decisions = {};
    document.querySelectorAll('[data-loan-option-pid]').forEach(el => {
      decisions[String(el.dataset.loanOptionPid)] = !!el.checked;
    });
    E.newSeason(state, decisions);
    E.save(state);
    hideModal('loan-options-modal');
    renderCurrent();
    toast('Nouvelle saison lancée !');
  }

  /* ── Fin de saison (flux FootLord) ──────────────────────── */
  function eosSteps() {
    const steps = ['summary'];
    if (E.pendingLoanOptions(state).length) steps.push('loans');
    if (E.academyOveragePlayers(state).length) steps.push('academy');
    steps.push('board');
    return steps;
  }

  function openEndOfSeason() {
    if (state.promotionPending) { toast('Jouez d\'abord les barrages de promotion.', 'warn'); return; }
    const careerNow = E.managerContractInfo(state);
    if (careerNow && careerNow.status !== 'active') {
      showView('carriere');
      toast('Choisissez un club avant de lancer la nouvelle saison.', 'warn');
      return;
    }
    eosStep = 'summary';
    eosLoans = {};
    E.pendingLoanOptions(state).forEach(o => {
      eosLoans[String(o.pid)] = o.overall >= 76 && o.affordable && E.squadOf(state).length < 25;
    });
    renderEOS();
    showModal('season-modal');
  }

  function collectEosLoans() {
    document.querySelectorAll('[data-eos-loan-pid]').forEach(el => {
      eosLoans[String(el.dataset.eosLoanPid)] = !!el.checked;
    });
  }

  function eosGo(delta) {
    const steps = eosSteps();
    const index = Math.max(0, steps.indexOf(eosStep));
    const next = Math.max(0, Math.min(steps.length - 1, index + delta));
    eosStep = steps[next];
    renderEOS();
  }

  function renderEOS() {
    const steps = eosSteps();
    if (steps.indexOf(eosStep) < 0) eosStep = steps[steps.length - 1];
    const row = E.userRow(state) || { pos: 0, pts: 0, mp: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
    const objective = state.objective || { label: '—', target: 99 };
    const achieved = row.pos > 0 && row.pos <= (objective.target || 99);
    const lastHist = (state.history || []).slice(-1)[0] || {};
    const prize = Number(lastHist.prize) || 0;
    const scorer = E.squadOf(state).slice().sort((a, b) => (b.goals || 0) - (a.goals || 0))[0];
    const keeper = E.squadOf(state).filter(p => p.posCat === 'GK').sort((a, b) => (b.ratingSum / Math.max(1, b.apps)) - (a.ratingSum / Math.max(1, a.apps)))[0];
    const stepIndex = steps.indexOf(eosStep);
    const dots = steps.map((s, i) => '<span class="w-2 h-2 rounded-full ' + (i === stepIndex ? 'bg-slate-900' : i < stepIndex ? 'bg-emerald-500' : 'bg-slate-200') + '"></span>').join('');
    const stepLabels = { summary: 'Bilan', loans: 'Options d\'achat', academy: 'Académie', board: 'Conseil' };
    const head = '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
      '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">Fin de saison · ' + E.seasonLabel(state) + '</p>' +
        '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + (stepLabels[eosStep] || 'Bilan') + '</h3>' +
        '<div class="flex items-center gap-1.5 mt-2">' + dots + '<span class="ml-2 text-[8.5px] font-semibold text-slate-400">Étape ' + (stepIndex + 1) + ' / ' + steps.length + '</span></div></div>' +
      '<button type="button" data-action="eos-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
    '</div></div>';

    let body = '';
    let footer = '';

    if (eosStep === 'summary') {
      body = '<div class="p-5 space-y-3">' +
        '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Classement</p><p class="text-[16px] font-bold text-slate-900">' + ord(row.pos) + '</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Points</p><p class="text-[16px] font-bold text-slate-900">' + row.pts + '</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Bilan</p><p class="text-[16px] font-bold text-slate-900">' + row.w + '-' + row.d + '-' + row.l + '</p></div>' +
          '<div class="rounded-lg ' + (achieved ? 'bg-emerald-50' : 'bg-rose-50') + ' p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider ' + (achieved ? 'text-emerald-700' : 'text-rose-700') + '">Objectif</p><p class="text-[16px] font-bold ' + (achieved ? 'text-emerald-700' : 'text-rose-700') + '">' + (achieved ? 'Atteint' : 'Manqué') + '</p></div>' +
        '</div>' +
        '<div class="rounded-xl border border-slate-100 p-3 text-[10px] text-slate-600 space-y-1">' +
          '<div class="flex justify-between"><span>Objectif du conseil</span><b class="text-slate-900">' + esc(objective.label) + '</b></div>' +
          '<div class="flex justify-between"><span>Prime de classement</span><b class="text-emerald-600">+' + money(prize) + '</b></div>' +
          '<div class="flex justify-between"><span>Meilleur buteur</span><b class="text-slate-900">' + esc(scorer ? scorer.name + ' · ' + (scorer.goals || 0) + ' buts' : '—') + '</b></div>' +
          '<div class="flex justify-between"><span>Meilleur gardien</span><b class="text-slate-900">' + esc(keeper && keeper.apps ? keeper.name : '—') + '</b></div>' +
        '</div>' +
      '</div>';
      footer = '<div class="p-4 flex items-center justify-end gap-2 border-t border-slate-100"><button type="button" data-action="eos-next" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Continuer</button></div>';
    } else if (eosStep === 'loans') {
      const options = E.pendingLoanOptions(state);
      body = '<div class="p-5">' +
        '<div class="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 mb-3 text-[9.5px] text-slate-600">Budget : <b class="text-slate-900">' + money(state.budget) + '</b> · Effectif : <b class="text-slate-900">' + E.squadOf(state).length + ' / 25</b></div>' +
        options.map(o => '<label class="flex items-center gap-2.5 py-2.5 border-b border-slate-100 last:border-0 cursor-pointer">' +
          '<input type="checkbox" data-eos-loan-pid="' + o.pid + '" ' + (eosLoans[String(o.pid)] ? 'checked' : '') + ' class="w-4 h-4 accent-emerald-600">' +
          '<span class="min-w-0 flex-1"><span class="block text-[11px] font-semibold text-slate-900">' + esc(o.name) + '</span>' +
          '<span class="block text-[8.5px] text-slate-500">' + o.age + ' ans · ' + esc(D.ROLE_NAMES[o.pos]) + ' · ' + o.overall + ' OVR</span></span>' +
          '<span class="text-[10.5px] font-bold tabular-nums ' + (o.affordable ? 'text-slate-900' : 'text-rose-600') + '">' + money(o.fee) + '</span>' +
        '</label>').join('') +
        '<p class="mt-2 text-[9px] text-slate-500">Les joueurs non cochés retournent dans leur club.</p>' +
      '</div>';
      footer = '<div class="p-4 flex items-center justify-between gap-2 border-t border-slate-100"><button type="button" data-action="eos-back" class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-semibold text-slate-700">Retour</button><button type="button" data-action="eos-next" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Continuer</button></div>';
    } else if (eosStep === 'academy') {
      const players = E.academyOveragePlayers(state);
      body = '<div class="p-5">' +
        '<p class="text-[9.5px] text-slate-500 mb-2">Ces jeunes ont dépassé 21 ans. Promouvez-les en équipe première ou libérez-les.</p>' +
        players.map(p => '<div class="flex items-center gap-2.5 py-2.5 border-b border-slate-100 last:border-0">' +
          ovrBadge(p.overall) + posBadge(p.pos) +
          '<span class="min-w-0 flex-1"><span class="block text-[11px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</span>' +
          '<span class="block text-[8.5px] text-slate-500">' + p.age + ' ans · potentiel ' + (p.potential || p.overall) + '</span></span>' +
          '<button type="button" data-action="promote-academy" data-pid="' + p.id + '" class="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Promouvoir</button>' +
          '<button type="button" data-action="release-academy" data-pid="' + p.id + '" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[8.5px] font-semibold text-slate-600">Libérer</button>' +
        '</div>').join('') +
      '</div>';
      footer = '<div class="p-4 flex items-center justify-between gap-2 border-t border-slate-100"><button type="button" data-action="eos-back" class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-semibold text-slate-700">Retour</button><button type="button" data-action="eos-next" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Continuer</button></div>';
    } else {
      const career = E.managerContractInfo(state) || {};
      const eosExpiring = E.squadOf(state).filter(p => Number(p.contract) <= 1).sort((a, b) => b.overall - a.overall);
      body = '<div class="p-5 space-y-3">' +
        '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Confiance</p><p class="text-[16px] font-bold ' + (career.confidence >= 60 ? 'text-emerald-600' : career.confidence >= 45 ? 'text-amber-600' : 'text-rose-600') + '">' + (career.confidence != null ? career.confidence : state.board) + ' %</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Contrat</p><p class="text-[16px] font-bold text-slate-900">' + (career.endSeason ? 'Juin ' + career.endSeason : '—') + '</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Budget</p><p class="text-[16px] font-bold text-slate-900">' + money(state.budget) + '</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Effectif</p><p class="text-[16px] font-bold text-slate-900">' + E.squadOf(state).length + ' / 25</p></div>' +
        '</div>' +
        '<div class="rounded-xl border border-slate-100 p-3 text-[10px] text-slate-600 space-y-1">' +
          '<div class="flex justify-between"><span>Prochaine saison</span><b class="text-slate-900">' + (state.season + 1) + ' / ' + (state.season + 2) + '</b></div>' +
          '<div class="flex justify-between"><span>Objectif actuel</span><b class="text-slate-900">' + esc(objective.label) + '</b></div>' +
          '<div class="flex justify-between"><span>Statut du manager</span><b class="' + (career.status === 'active' ? 'text-emerald-600' : 'text-amber-700') + '">' + (career.status === 'active' ? 'En poste' : 'À régler dans Carrière') + '</b></div>' +
        '</div>' +
        (career.status === 'active'
          ? ''
          : '<p class="text-[9.5px] text-amber-700">Votre contrat doit être réglé dans l\'espace Carrière avant de lancer la saison.</p>') +
        (eosExpiring.length
          ? '<div class="rounded-xl border border-rose-100 bg-rose-50 p-3"><p class="text-[8px] font-bold uppercase tracking-wider text-rose-700">Contrats à échéance</p>' +
            '<p class="mt-1 text-[9.5px] text-rose-700">' + eosExpiring.length + ' joueur' + (eosExpiring.length > 1 ? 's' : '') + ' quitter' + (eosExpiring.length > 1 ? 'ont' : 'a') + ' le club librement : ' +
            esc(eosExpiring.slice(0, 6).map(p => p.name).join(' · ')) + (eosExpiring.length > 6 ? ' · +' + (eosExpiring.length - 6) + ' autres' : '') +
            '. Prolongez-les depuis l\'onglet Effectif avant de lancer la saison.</p></div>'
          : '') +
      '</div>';
      footer = '<div class="p-4 flex items-center justify-between gap-2 border-t border-slate-100"><button type="button" data-action="eos-back" class="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-semibold text-slate-700">Retour</button>' +
        '<button type="button" data-action="eos-launch" class="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-[11px] font-bold text-white">Lancer la saison ' + (state.season + 1) + '</button></div>';
    }

    $('#season-modal-card').innerHTML = head + body + footer;
    refreshIcons();
  }

  function openStaffOffer(id) {
    const staff = (state.staffMarket || []).find(s => String(s.id) === String(id));
    if (!staff) { toast('Candidat introuvable.', 'warn'); return; }
    staffOfferId = staff.id;
    const ask = E.staffSalaryAsk(staff);
    const type = E.STAFF_TYPES[staff.type] || {};
    $('#offer-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-indigo-700">Négociation du staff</p>' +
          '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(staff.name + ' ' + staff.surname) + '</h3>' +
          '<p class="text-[10px] text-slate-500 mt-0.5">' + esc(type.label || staff.type) + ' · ' + staff.age + ' ans · moyenne ' + Math.round(E.SKILL_KEYS.reduce((sum, k) => sum + (Number(staff.skills && staff.skills[k]) || 0), 0) / E.SKILL_KEYS.length) + '</p></div>' +
        '<button type="button" data-action="offer-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
      '</div></div>' +
      '<div class="p-5">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          offerField('Salaire annuel (€)', offerInput('staff-salary', ask, 5000, 5000)) +
          offerField('Durée du contrat', dropdownHTML({ id: 'staff-years', value: 2, options: [1, 2, 3, 4].map(v => [v, v + ' an' + (v > 1 ? 's' : '')]) })) +
          offerField('Prime de signature (€)', offerInput('staff-bonus', 0, 0, 10000)) +
        '</div>' +
        '<p class="text-[10px] text-slate-600 mt-3">Le candidat attend environ <b>' + money(ask) + ' / an</b>. Une offre trop basse le fera refuser.</p>' +
        '<p id="offer-message" class="mt-3 hidden text-[10px] font-semibold"></p>' +
        '<div class="mt-4 flex items-center gap-2">' +
          '<button type="button" data-action="submit-staff-offer" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Proposer le contrat</button>' +
          '<button type="button" data-action="offer-close" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[11px] font-semibold text-slate-700">Annuler</button>' +
        '</div>' +
      '</div>';
    showModal('offer-modal');
    refreshIcons();
  }

  function submitStaffOffer() {
    const val = id => { const el = document.getElementById(id); return el ? Number(el.value) || 0 : 0; };
    const out = E.hireStaffNegotiated(state, staffOfferId, {
      salary: val('staff-salary'),
      years: val('staff-years'),
      bonus: val('staff-bonus')
    });
    if (out.error) { offerMessage(out.error, 'bad'); return; }
    if (out.status === 'accepted') {
      E.save(state);
      hideModal('offer-modal');
      renderCurrent();
      toast('Staff recruté : ' + out.staff.name + ' ' + out.staff.surname + '.', 'success');
      return;
    }
    if (out.status === 'counter') {
      const el = document.getElementById('staff-salary');
      if (el && out.counterSalary) el.value = out.counterSalary;
      offerMessage(out.message, 'warn');
      return;
    }
    offerMessage(out.message || 'Le candidat refuse.', 'bad');
  }

  function openStaffRenewal(id) {
    const staff = (state.staff || []).find(s => String(s.id) === String(id));
    if (!staff) { toast('Membre du staff introuvable.', 'warn'); return; }
    staffRenewId = staff.id;
    const ask = E.staffRenewalAsk(staff);
    const required = E.staffRenewalYears(staff, state.season);
    const reluctant = E.staffRenewalReluctant(state, staff);
    const minYears = Math.max(1, required - 1);
    const maxYears = Math.min(7, required + 1);
    const options = [];
    for (let y = minYears; y <= maxYears; y += 1) options.push(y);
    const avg = Math.round(E.SKILL_KEYS.reduce((sum, k) => sum + (Number(staff.skills && staff.skills[k]) || 0), 0) / E.SKILL_KEYS.length);
    $('#staff-renew-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-amber-700">Renouvellement du staff</p>' +
          '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(staff.name + ' ' + staff.surname) + '</h3>' +
          '<p class="text-[10px] text-slate-500 mt-0.5">' + esc((E.STAFF_TYPES[staff.type] || {}).label || staff.type) + ' · ' + staff.age + ' ans · moyenne ' + avg + '</p></div>' +
        '<button type="button" data-action="staff-renew-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
      '</div></div>' +
      '<div class="p-5">' +
        '<div class="grid grid-cols-2 gap-2">' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Salaire actuel</p><p class="text-[12px] font-bold text-slate-900">' + money(staff.salary) + ' / an</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Contrat</p><p class="text-[12px] font-bold text-slate-900">jusqu\'en ' + (staff.contractUntil || '—') + '</p></div>' +
        '</div>' +
        (reluctant
          ? '<p class="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[10px] font-semibold text-rose-700">Ce membre ne souhaite pas prolonger : il vise un club plus huppé.</p>'
          : '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">' +
              offerField('Salaire annuel proposé (€)', offerInput('staff-renew-salary', ask, 5000, 5000)) +
              offerField('Durée (saisons)', dropdownHTML({ id: 'staff-renew-years', value: required, options: options.map(v => [v, v + ' saison' + (v > 1 ? 's' : '')]) })) +
            '</div>' +
            '<p class="text-[10px] text-slate-600 mt-3">Il demande environ <b>' + money(ask) + ' / an</b> et souhaite <b>' + required + ' saison' + (required > 1 ? 's' : '') + '</b> de plus. Une offre trop basse le fera refuser.</p>' +
            '<p id="staff-renew-message" class="mt-3 hidden text-[10px] font-semibold"></p>' +
            '<div class="mt-4 flex items-center gap-2">' +
              '<button type="button" data-action="submit-staff-renew" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Proposer la prolongation</button>' +
              '<button type="button" data-action="staff-renew-close" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[11px] font-semibold text-slate-700">Annuler</button>' +
            '</div>') +
      '</div>';
    showModal('staff-renew-modal');
    refreshIcons();
  }

  function submitStaffRenewal() {
    const val = id => { const el = document.getElementById(id); return el ? Number(el.value) || 0 : 0; };
    const out = E.renewStaffContract(state, staffRenewId, {
      salary: val('staff-renew-salary'),
      years: val('staff-renew-years')
    });
    if (out.error) { renewMessage(out.error, 'bad'); return; }
    if (out.status === 'accepted') {
      E.save(state);
      hideModal('staff-renew-modal');
      renderCurrent();
      toast('Contrat prolongé : ' + out.staff.name + ' ' + out.staff.surname + ' jusqu\'en ' + out.staff.contractUntil + '.', 'success');
      return;
    }
    if (out.status === 'counter') {
      const el = document.getElementById('staff-renew-salary');
      if (el && out.counterSalary) el.value = out.counterSalary;
      renewMessage(out.message, 'warn');
      return;
    }
    renewMessage(out.message || 'Le membre refuse de prolonger.', 'bad');
  }

  function renewMessage(text, tone) {
    const el = document.getElementById('staff-renew-message');
    if (!el) return;
    el.classList.remove('hidden');
    el.className = 'mt-3 text-[10px] font-semibold ' + (tone === 'warn' ? 'text-amber-600' : 'text-rose-600');
    el.textContent = text;
  }

  let scoutScriptPromise = null;

  function loadScriptOnce(src) {
    if (scoutScriptPromise) return scoutScriptPromise;
    scoutScriptPromise = new Promise((resolve, reject) => {
      if (document.querySelector('script[data-efm-src="' + src + '"]')) { resolve(); return; }
      const s = document.createElement('script');
      s.src = src;
      s.dataset.efmSrc = src;
      s.onload = () => resolve();
      s.onerror = () => {
        s.remove();
        scoutScriptPromise = null;
        reject(new Error('Impossible de charger ' + src));
      };
      document.head.appendChild(s);
    });
    return scoutScriptPromise;
  }

  function scoutLoadingCard(text, pct) {
    $('#scout-modal-card').innerHTML =
      '<div class="p-6"><p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">Scouting monde</p>' +
      '<h3 class="text-[20px] font-bold text-slate-900 mt-1">Trouver un joueur</h3>' +
      '<p class="text-[11px] text-slate-500 mt-1">' + esc(text) + '</p>' +
      '<div class="mt-4 h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-emerald-500 transition-all" style="width:' + Math.max(2, Math.min(100, pct || 0)) + '%"></div></div></div>';
  }

  function scoutNorm(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function decodeScoutRows(raw) {
    const teams = window.FOOTLORD_TEAMS || [];
    const leagues = window.FOOTLORD_LEAGUES || [];
    const rows = new Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) {
      const r = raw[i];
      const league = leagues[r[7]] || [];
      rows[i] = {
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
        f: r[10]
      };
    }
    return rows;
  }

  function scoutDataRows() {
    if (window.FOOTLORD_ALL && window.FOOTLORD_ALL.length && Array.isArray(window.FOOTLORD_ALL[0])) {
      window.FOOTLORD_ALL = decodeScoutRows(window.FOOTLORD_ALL);
    }
    return window.FOOTLORD_ALL;
  }

  function mergeFootlordNames() {
    const pools = window.FOOTLORD_NAMES;
    if (!pools) return;
    Object.keys(pools).forEach(code => {
      if (D.NAMES[code]) return;
      const pool = pools[code];
      if (pool && pool.f && pool.f.length && pool.l && pool.l.length) {
        D.NAMES[code] = { first: pool.f, last: pool.l };
      }
    });
  }

  function buildScoutIndex(rows) {
    const byRole = new Map();
    const byLeague = new Map();
    const byNation = new Map();
    const leagues = [];
    const leagueSeen = new Set();
    const nationSeen = new Set();
    const natCodes = new Set();
    const byOvr = rows.slice().sort((a, b) => b.o - a.o);
    for (const row of rows) {
      row._pn = D.nationName(row.nat);
      row._sn = scoutNorm(row.n);
      if (!leagueSeen.has(row.lg)) {
        leagueSeen.add(row.lg);
        leagues.push({ code: row.lg, name: row.l });
      }
      nationSeen.add(row._pn);
      if (row.nat) natCodes.add(row.nat);
    }
    for (const row of byOvr) {
      if (!byRole.has(row.p)) byRole.set(row.p, []);
      byRole.get(row.p).push(row);
      if (!byLeague.has(row.lg)) byLeague.set(row.lg, []);
      byLeague.get(row.lg).push(row);
      if (!byNation.has(row._pn)) byNation.set(row._pn, []);
      byNation.get(row._pn).push(row);
    }
    leagues.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    const nations = Array.from(nationSeen).sort((a, b) => a.localeCompare(b, 'fr'));
    return { byRole, byLeague, byNation, byOvr, leagues, nations, natCodes: Array.from(natCodes), total: rows.length };
  }

  function scoutPageSize() {
    return window.innerWidth < 900 ? 10 : 20;
  }

  let nationalDataLoading = false;
  function ensureNationalData() {
    if (window.FOOTLORD_ALL && window.FOOTLORD_ALL.length) return;
    if (nationalDataLoading) return;
    nationalDataLoading = true;
    ensureScoutRows().then(() => {
      E.resetNationalSquads();
      if (state.nationalJob) E.ensureNationalCallups(state, true);
      nationalDataLoading = false;
      if (currentView === 'selections' || currentView === 'carriere') renderCurrent();
    }).catch(() => { nationalDataLoading = false; });
  }

  async function ensureScoutRows() {
    if (window.FOOTLORD_ALL && window.FOOTLORD_ALL.length) {
      const rows = scoutDataRows();
      mergeFootlordNames();
      return rows;
    }
    await loadScriptOnce(SCOUT_DATA_SRC);
    if (!window.FOOTLORD_ALL || !window.FOOTLORD_ALL.length) {
      const stale = document.querySelector('script[data-efm-src="' + SCOUT_DATA_SRC + '"]');
      if (stale) stale.remove();
      scoutScriptPromise = null;
      throw new Error('Fichier joueurs introuvable.');
    }
    const rows = scoutDataRows();
    mergeFootlordNames();
    return rows;
  }

  async function ensureScoutDB() {
    scoutLoadingCard('Chargement de la base mondiale…', 20);
    await ensureScoutRows();
    if (!scoutIndex) {
      scoutLoadingCard('Préparation de la base mondiale…', 45);
      await new Promise(resolve => setTimeout(resolve, 16));
      const rows = scoutDataRows();
      scoutLoadingCard('Chargement des joueurs…', 65);
      await new Promise(resolve => setTimeout(resolve, 16));
      scoutIndex = buildScoutIndex(rows);
      scoutLoadingCard('Classement des joueurs…', 85);
      await new Promise(resolve => setTimeout(resolve, 16));
    }
    return { count: scoutIndex.total };
  }

  function scoutSearchRows(filters, page) {
    const f = filters || {};
    const minOvr = Number(f.minOvr) || 0;
    const role = f.role && f.role !== 'all' ? f.role : '';
    const league = String(f.league || '').trim();
    const nation = String(f.nation || '').trim();
    const name = scoutNorm(f.name).trim();
    let pool = scoutIndex.byOvr;
    if (league && scoutIndex.byLeague.has(league)) pool = scoutIndex.byLeague.get(league);
    else if (role && scoutIndex.byRole.has(role)) pool = scoutIndex.byRole.get(role);
    else if (nation && scoutIndex.byNation.has(nation)) pool = scoutIndex.byNation.get(nation);
    const out = [];
    const limit = scoutPageSize();
    const offset = Math.max(0, page) * limit;
    let matched = 0;
    let hasMore = false;
    for (const row of pool) {
      if (row.o < minOvr) break;
      if (role && row.p !== role) continue;
      if (league && row.lg !== league) continue;
      if (nation && row._pn !== nation) continue;
      if (name && !row._sn.includes(name)) continue;
      if (matched < offset) { matched += 1; continue; }
      if (out.length >= limit) { hasMore = true; break; }
      out.push(row);
      matched += 1;
    }
    return { rows: out, hasMore };
  }

  function scoutShell() {
    const roleOptions = ['GK','DC','DD','DG','MDF','MC','MOC','AD','AG','BU'];
    const leagueOptions = scoutIndex.leagues
      .map(l => '<option value="' + esc(l.code) + '">' + esc(l.name) + '</option>')
      .join('');
    const nationOptions = scoutIndex.nations
      .map(n => '<option value="' + esc(n) + '">' + esc(n) + '</option>')
      .join('');
    $('#scout-modal-card').innerHTML =
      '<div class="scout-head p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3"><div>' +
        '<p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">Scouting monde</p>' +
        '<h3 class="scout-title text-[20px] font-bold text-slate-900 mt-1">Trouver un joueur</h3>' +
        '<p class="scout-sub text-[10px] text-slate-500 mt-0.5">Filtrez par poste, note, ligue ou nationalité.</p>' +
      '</div><button type="button" data-action="scout-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button></div></div>' +
      '<div class="scout-body p-4">' +
        '<div class="scout-form grid grid-cols-2 md:grid-cols-3 gap-2">' +
          '<label class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">Nom</span><input id="scout-name" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px]" placeholder="Mbappé…"></label>' +
          '<label class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">Note min</span><input id="scout-min" type="number" value="70" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px]"></label>' +
          '<label class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">Rôle</span><select id="scout-role" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px]"><option value="all">Tous</option>' + roleOptions.map(r => '<option>' + r + '</option>').join('') + '</select></label>' +
          '<label class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">Ligue</span><select id="scout-league" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px]"><option value="">Toutes ligues</option>' + leagueOptions + '</select></label>' +
          '<label class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">Nationalité</span><select id="scout-nation" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px]"><option value="">Toutes nations</option>' + nationOptions + '</select></label>' +
          '<label class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">&nbsp;</span><button type="button" data-action="scout-search" class="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-[10px] font-bold text-white">Rechercher</button></label>' +
        '</div>' +
        '<div id="scout-info" class="mt-2 text-[9.5px] text-slate-500"></div>' +
        '<div id="scout-results" class="mt-2"></div>' +
        '<div id="scout-pager" class="mt-3 flex items-center justify-between gap-2"></div>' +
      '</div>';
    const nameInput = $('#scout-name');
    if (nameInput) {
      nameInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          runScoutSearch(0);
        }
      });
    }
    refreshIcons();
  }

  async function runScoutSearch(page) {
    if (scoutLoading) return;
    scoutLoading = true;
    const filters = {
      name: ($('#scout-name') || {}).value || '',
      minOvr: Number(($('#scout-min') || {}).value) || 0,
      role: ($('#scout-role') || {}).value || 'all',
      league: ($('#scout-league') || {}).value || '',
      nation: ($('#scout-nation') || {}).value || ''
    };
    scoutPage = Math.max(0, Number(page) || 0);
    try {
      const result = scoutSearchRows(filters, scoutPage);
      const rows = result.rows;
      scoutRows = rows;
      $('#scout-info').textContent = rows.length
        ? rows.length + ' résultat' + (rows.length > 1 ? 's' : '') + ' · page ' + (scoutPage + 1)
        : 'Aucun joueur trouvé.';
      $('#scout-results').innerHTML = rows.map((row, index) => {
        const p = D.buildExternalPlayer(row);
        const price = Math.max(10000, Math.round(E.transferValueFor(p) * 1.2 / 10000) * 10000);
        return '<div class="flex items-center gap-2.5 py-2 border-b border-slate-100 last:border-0">' +
          ovrBadge(row.o) +
          '<div class="min-w-0 flex-1"><p class="text-[11px] font-semibold text-slate-900 truncate">' + esc(row.n) + '</p>' +
          '<p class="text-[8.5px] text-slate-500">' + row.a + ' ans · ' + row.p + ' · ' + esc(row.t) + ' · ' + esc(row.l) + '</p></div>' +
          '<div class="text-right"><p class="text-[10px] font-bold text-slate-900">' + money(price) + '</p>' +
          '<button type="button" data-action="scout-offer" data-scout-index="' + index + '" class="mt-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Négocier</button></div>' +
          '</div>';
      }).join('');
      $('#scout-pager').innerHTML =
        '<button type="button" data-action="scout-page" data-page="' + Math.max(0, scoutPage - 1) + '" class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[9px] font-semibold ' + (scoutPage === 0 ? 'opacity-40' : '') + '" ' + (scoutPage === 0 ? 'disabled' : '') + '>Précédent</button>' +
        '<span class="text-[9px] text-slate-400">' + scoutRows.length + ' par page</span>' +
        '<button type="button" data-action="scout-page" data-page="' + (scoutPage + 1) + '" class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[9px] font-semibold ' + (result.hasMore ? '' : 'opacity-40') + '" ' + (result.hasMore ? '' : 'disabled') + '>Suivant</button>';
    } catch (e) {
      $('#scout-info').innerHTML = '<span class="text-rose-600">Erreur : ' + esc(String(e && e.message || e)) + '</span>';
    } finally {
      scoutLoading = false;
    }
  }

  async function openScout() {
    showModal('scout-modal');
    scoutLoadingCard('Préparation de la base mondiale…', 2);
    try {
      await ensureScoutDB();
      scoutShell();
      await runScoutSearch(0);
    } catch (e) {
      console.warn('Scouting indisponible', e);
      $('#scout-modal-card').innerHTML =
        '<div class="p-6"><p class="text-[9px] font-bold uppercase tracking-[.16em] text-rose-600">Scouting monde</p>' +
        '<h3 class="text-[18px] font-bold text-slate-900 mt-1">Recherche indisponible</h3>' +
        '<p class="text-[11px] text-slate-500 mt-1">La base de scouting n’a pas pu être chargée. Réessayez dans un instant.</p>' +
        '<button type="button" data-action="scout-close" class="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-[10px] font-bold text-white">Fermer</button></div>';
    }
  }

  function basePlayerFor(row) {
    const suffix = '-fl-' + row.id;
    for (const player of state.players) {
      if (player.id && player.id.endsWith(suffix)) return player;
    }
    return null;
  }

  function openExternalOffer(row, kind) {
    if (!row) return;
    let p = basePlayerFor(row);
    if (p && p.clubId === state.clubId) {
      toast('Ce joueur est déjà dans votre effectif.', 'warn');
      return;
    }
    if (!p) {
      p = E.playerById(state, '__scout__-fl-' + row.id);
      if (!p) {
        p = D.buildExternalPlayer(row);
        if (kind === 'free') { p.clubId = '__free__'; p.foreignClub = ''; p.foreignLeague = ''; }
        state.players.push(p);
      }
    }
    const actualKind = kind || (p.clubId === '__free__' ? 'free' : 'transfer');
    if (!state.market.some(m => m.pid === p.id)) {
      let price = 0;
      if (actualKind === 'loan') price = Math.max(10000, Math.round(E.transferValueFor(p) * 0.04 / 10000) * 10000);
      else if (actualKind !== 'free') price = Math.max(10000, Math.round(E.transferValueFor(p) * 1.2 / 10000) * 10000);
      state.market.push({
        pid: p.id,
        clubId: p.clubId,
        kind: actualKind,
        price,
        wageShare: actualKind === 'loan' ? 75 : 100,
        listed: false,
        foreign: !clubOf(p.clubId)
      });
    }
    openOffer(p.id);
  }

  function openScoutOffer(index) {
    const row = scoutRows[index];
    if (!row) return;
    hideModal('scout-modal');
    openExternalOffer(row, row.t ? 'transfer' : 'free');
  }

  /* ── Marché mondial FootLord (45 622 joueurs) ──────────── */
  function worldRowBonus(row) {
    return row.a <= 18 ? 12 : row.a <= 21 ? 8 : row.a <= 24 ? 4 : row.a <= 27 ? 2 : 0;
  }

  function worldRowPotential(row) {
    return Math.min(95, row.o + worldRowBonus(row));
  }

  function worldRowKind(row) {
    if (Number(row.id) % 97 === 0) return 'free';
    if (row.a <= 23 && Number(row.id) % 5 === 0) return 'loan';
    return 'transfer';
  }

  function worldRowValue(row) {
    return D.playerValue({
      overall: row.o,
      age: row.a,
      potential: worldRowPotential(row),
      contract: row.c || 2
    });
  }

  function worldAgeMatch(age) {
    if (marketAge === 'all') return true;
    if (marketAge === 'u21') return age <= 20;
    if (marketAge === '21-24') return age >= 21 && age <= 24;
    if (marketAge === '25-28') return age >= 25 && age <= 28;
    if (marketAge === '29-32') return age >= 29 && age <= 32;
    return age >= 33;
  }

  function worldMarketList() {
    if (!scoutIndex) return [];
    const minOvr = marketOvr !== 'all' ? Number(marketOvr) || 0 : 0;
    const minPot = marketPot !== 'all' ? Number(marketPot) || 0 : 0;
    const q = marketName.trim() ? scoutNorm(marketName) : '';
    const owned = new Set();
    state.players.forEach(p => {
      if (p.clubId !== state.clubId) return;
      const marker = String(p.id || '').split('-fl-')[1];
      if (marker) owned.add(marker);
    });
    const out = [];
    for (const row of scoutIndex.byOvr) {
      if (row.o < minOvr) break;
      if (owned.has(String(row.id))) continue;
      if (marketPos !== 'all' && row.p !== marketPos) continue;
      if (!worldAgeMatch(row.a)) continue;
      if (marketNat !== 'all' && row.nat !== marketNat) continue;
      if (q && row._sn.indexOf(q) < 0) continue;
      const kind = worldRowKind(row);
      if (marketFilter !== 'all' && kind !== marketFilter) continue;
      const po = worldRowPotential(row);
      if (minPot && po < minPot) continue;
      if (marketContract === 'expiring' && kind === 'free') { /* garder */ }
      else if (marketContract === 'expiring' && (row.c || 2) > 1) continue;
      if (marketContract === 'long' && (row.c || 2) < 3) continue;
      out.push({ row, kind, po });
    }
    const sort = marketSort;
    if (sort === 'price-asc' || sort === 'price-desc' || sort === 'value-asc') {
      out.forEach(item => { item.value = worldRowValue(item.row); });
    }
    if (sort === 'potential') out.sort((a, b) => b.po - a.po || b.row.o - a.row.o);
    else if (sort === 'price-asc' || sort === 'value-asc') out.sort((a, b) => a.value - b.value || b.row.o - a.row.o);
    else if (sort === 'price-desc') out.sort((a, b) => b.value - a.value || b.row.o - a.row.o);
    else if (sort === 'age-asc') out.sort((a, b) => a.row.a - b.row.a || b.row.o - a.row.o);
    else out.sort((a, b) => b.row.o - a.row.o || b.po - a.po);
    return out;
  }

  function loadWorldMarket() {
    if (worldLoading || scoutIndex) return;
    worldLoading = true;
    ensureScoutDB()
      .then(() => { worldLoading = false; renderCurrent(); })
      .catch(() => { worldLoading = false; renderCurrent(); });
  }

  function openWorldOffer(index) {
    const item = worldRows[index];
    if (!item) return;
    openExternalOffer(item.row, item.kind);
  }

  function marketCard(m, mercato, worldIndex) {
    const p = m.player;
    const kind = m.kind || 'transfer';
    const from = p.clubId === '__free__' ? null : clubOf(p.clubId);
    const fromName = p.foreignClub || (from ? from.name : '') || (m.row && m.row.t) || '';
    const demand = E.wageDemandFor(state, p);
    const kindBadge = '<span class="chip-stat ' + (kind === 'loan' ? 'bg-blue-50 text-blue-700' : kind === 'free' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600') + '">' + (kind === 'loan' ? 'Prêt' : kind === 'free' ? 'Libre' : 'Transfert') + '</span>' +
      (m.listed ? '<span class="chip-stat bg-amber-50 text-amber-700">Listé</span>' : '');
    const open = kind === 'free' || mercato.open;
    const priceLabel = kind === 'free' ? 'Sans indemnité' : kind === 'loan' ? 'Prêt · ' + money(m.price) : money(m.price);
    const contractLabel = kind === 'free' ? 'libre de tout contrat' : p.contract + ' an' + (p.contract > 1 ? 's' : '') + ' de contrat';
    const action = worldIndex != null
      ? 'data-action="world-offer" data-index="' + worldIndex + '"'
      : 'data-action="open-offer" data-pid="' + p.id + '"';
    return '<div class="panel p-3">' +
      '<div class="flex items-start gap-2.5">' + ovrBadge(p.overall) +
        '<div class="min-w-0 flex-1"><p class="text-[11.5px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</p><p class="text-[8.5px] text-slate-500">' + natLabel(p.nat) + ' · ' + p.age + ' ans · ' + D.ROLE_NAMES[p.pos] + ' · ' + contractLabel + '</p></div>' +
        posBadge(p.pos) +
      '</div>' +
      '<div class="mt-2 flex items-center gap-1.5 text-[8.5px] text-slate-500">' + (from ? crest(from, 'xs') + '<span class="truncate">' + esc(from.name) + '</span>' : fromName ? '<span class="truncate">' + esc(fromName) + '</span>' : '<span class="chip-stat bg-emerald-50 text-emerald-700">Agent libre</span>') + '<span class="ml-auto">' + kindBadge + '</span></div>' +
      '<div class="mt-2.5 flex items-end justify-between gap-2"><div>' +
        '<p class="text-[8px] uppercase tracking-wider text-slate-400 font-semibold">' + (kind === 'loan' ? 'Indemnité' : kind === 'free' ? 'Contrat' : 'Prix') + '</p>' +
        '<p class="text-[12px] font-bold text-slate-900 tabular-nums">' + priceLabel + '</p>' +
        '<p class="text-[8.5px] text-slate-500 mt-0.5">Salaire : ' + money(demand) + ' / sem</p>' +
        (!open ? '<p class="text-[8px] font-semibold text-rose-500 mt-0.5">Mercato fermé</p>' : '') +
      '</div>' +
      '<button type="button" ' + action + ' class="rounded-lg px-3 py-2 text-[10px] font-bold transition ' + (open ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200') + '" ' + (open ? '' : 'disabled') + '>' +
        (kind === 'loan' ? 'Négocier' : kind === 'free' ? 'Signer' : 'Négocier') +
      '</button></div>' +
    '</div>';
  }

  function openOffer(pid) {
    const entry = E.marketEntryFor(state, pid);
    const p = E.playerById(state, pid);
    if (!entry || !p) return;
    offerPid = pid;
    const kind = entry.kind || 'transfer';
    const club = p.clubId === '__free__' ? null : clubOf(p.clubId);
    const clubName = p.foreignClub || (club ? club.name : null);

    /* Étape 1 FootLord : négociation de l'indemnité. */
    if (kind === 'transfer' && offerNegStep === 'fee') {
      const neg = E.negotiationFor(state, pid);
      offerTension = Number(neg.tension) || 0;
      const suggested = Math.round(entry.price * 0.9 / 10000) * 10000;
      const tensionPct = Math.round(offerTension * 100);
      $('#offer-modal-card').innerHTML =
        '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
          '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">Négociation · étape 1</p>' +
            '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(p.name) + '</h3>' +
            '<p class="text-[10px] text-slate-500 mt-0.5">' + (clubName ? esc(clubName) + ' · ' : '') + p.age + ' ans · ' + esc(D.ROLE_NAMES[p.pos]) + ' · ' + p.overall + ' OVR</p></div>' +
          '<button type="button" data-action="offer-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
        '</div></div>' +
        '<div class="p-5">' +
          '<div class="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 mb-3"><span class="text-[9px] uppercase tracking-wider text-slate-500">Valeur du joueur</span><b class="text-[12px] text-slate-900">' + money(entry.price) + '</b></div>' +
          offerField('Indemnité de transfert (€)', offerInput('neg-fee', suggested, 10000, 100000)) +
          '<div class="mt-3" id="neg-tension"><div class="flex items-center justify-between text-[8.5px] text-slate-500 mb-1"><span>Tension des discussions</span><b class="' + (offerTension >= 0.6 ? 'text-rose-600' : offerTension >= 0.3 ? 'text-amber-600' : 'text-emerald-600') + '">' + tensionPct + ' %</b></div>' + bar(tensionPct, offerTension >= 0.6 ? 'bar--rose' : offerTension >= 0.3 ? 'bar--amber' : 'bar--emerald') + '</div>' +
          '<p class="text-[9px] text-slate-500 mt-2">Le club ne dévoile pas son prix. Proposez, il répondra par une contre-offre ou un refus. Une offre trop basse ou répétée fait monter la tension.</p>' +
          '<p id="offer-message" class="mt-3 hidden text-[10px] font-semibold"></p>' +
          '<div class="mt-4 flex items-center gap-2">' +
            '<button type="button" data-action="submit-offer" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Proposer l\'indemnité</button>' +
            '<button type="button" data-action="offer-close" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[11px] font-semibold text-slate-700">Annuler</button>' +
          '</div>' +
        '</div>';
      showModal('offer-modal');
      refreshIcons();
      return;
    }

    const demand = E.wageDemandFor(state, p);
    const years = p.age >= 30 ? 2 : 4;
    const kindLabel = kind === 'loan' ? 'Prêt' : kind === 'free' ? 'Agent libre' : 'Transfert';
    const share = entry.wageShare || 100;

    const feeField = kind === 'transfer'
      ? '<div class="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 sm:col-span-2"><p class="text-[8px] font-bold uppercase tracking-wider text-emerald-700">Indemnité acceptée</p><p class="text-[13px] font-bold text-emerald-800 mt-0.5">' + money(offerAgreedFee || entry.price) + '</p></div>'
      : kind === 'loan'
        ? offerField('Indemnité de prêt (€)', offerInput('offer-fee', entry.price))
        : '';
    const wageFields = kind === 'loan'
      ? offerField('Part du salaire pris en charge', dropdownHTML({
          id: 'offer-share',
          value: share,
          options: [50, 75, 100].map(v => [v, v + ' %'])
        })) +
        offerField('Clause de prêt', dropdownHTML({
          id: 'offer-clause',
          value: 0,
          options: [[0, 'Prêt simple'], [1, 'Option d\'achat'], [2, 'Obligation d\'achat']]
        })) +
        offerField('Prix de l\'option / obligation (€)', offerInput('offer-option-fee', Math.round(p.value * 1.1 / 10000) * 10000))
      : offerField('Salaire hebdomadaire (€)', offerInput('offer-wage', demand, 500, 500)) +
        offerField('Durée du contrat', dropdownHTML({
          id: 'offer-years',
          value: years,
          options: [1, 2, 3, 4, 5].map(v => [v, v + ' an' + (v > 1 ? 's' : '')])
        })) +
        offerField('Prime à la signature (€)', offerInput('offer-bonus', 0, 0, 10000));

    const roleField = kind === 'loan' ? '' : offerField('Rôle promis', dropdownHTML({
      id: 'offer-role',
      value: 'first',
      options: [['star', 'Cadre indispensable'], ['first', 'Titulaire'], ['rotation', 'Rotation'], ['sub', 'Remplaçant'], ['prospect', 'Espoir']]
    }));
    const askingText = kind === 'free'
      ? 'Joueur libre : aucune indemnité de transfert.'
      : kind === 'transfer'
        ? 'Indemnité convenue : ' + money(offerAgreedFee || entry.price) + '. Le joueur réclame ' + money(demand) + ' / semaine.'
        : 'Le club demande ' + money(entry.price) + '. Le joueur réclame ' + money(demand) + ' / semaine.';
    const agentText = kind === 'loan'
      ? 'Indemnité de prêt + salaire partagé.'
      : kind === 'free'
        ? 'Commission d\'agent : 5 % du salaire annuel.'
        : 'Commission d\'agent : 6 % de l\'indemnité.';

    $('#offer-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">' + (kind === 'loan' ? 'Négociation de prêt' : kind === 'free' ? 'Signature d\'un agent libre' : 'Négociation · étape 2') + '</p>' +
          '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(p.name) + '</h3>' +
          '<p class="text-[10px] text-slate-500 mt-0.5">' + (clubName ? esc(clubName) + ' · ' : '') + p.age + ' ans · ' + esc(D.ROLE_NAMES[p.pos]) + ' · ' + p.overall + ' OVR · contrat ' + p.contract + ' an' + (p.contract > 1 ? 's' : '') + '</p></div>' +
        '<button type="button" data-action="offer-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
      '</div></div>' +
      '<div class="p-5">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + feeField + wageFields + roleField + '</div>' +
        '<p class="text-[10px] text-slate-600 mt-3">' + esc(askingText) + '</p>' +
        '<p class="text-[9px] text-slate-500 mt-1">' + esc(agentText) + '</p>' +
        '<div class="mt-3 rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-[9.5px] text-slate-600">' +
          'Budget : <b class="text-slate-900">' + money(state.budget) + '</b> · Masse salariale : <b class="text-slate-900">' + money(E.wageBill(state)) + '</b> / ' + money(E.ensureWageBudget(state)) + ' par semaine' +
        '</div>' +
        '<p id="offer-message" class="mt-3 hidden text-[10px] font-semibold"></p>' +
        '<div class="mt-4 flex items-center gap-2">' +
          '<button type="button" data-action="submit-offer" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Envoyer l\'offre</button>' +
          '<button type="button" data-action="offer-close" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[11px] font-semibold text-slate-700">Annuler</button>' +
        '</div>' +
      '</div>';
    showModal('offer-modal');
    refreshIcons();
  }

  function openRenew(pid) {
    const p = E.playerById(state, pid);
    if (!p || p.clubId !== state.clubId || p.loanFrom) { toast('Joueur indisponible.', 'warn'); return; }
    const demand = E.wageDemandFor(state, p);
    const years = Math.max(1, Math.min(5, Number(p.contract) || 2));
    const role = p.rolePromise || 'first';
    const expiry = state.season + (Number(p.contract) || 0);
    $('#offer-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">Renouvellement de contrat</p>' +
          '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(p.name) + '</h3>' +
          '<p class="text-[10px] text-slate-500 mt-0.5">' + p.age + ' ans · ' + esc(D.ROLE_NAMES[p.pos]) + ' · ' + p.overall + ' OVR · fin juin ' + expiry + '</p></div>' +
        '<button type="button" data-action="offer-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
      '</div></div>' +
      '<div class="p-5">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
          offerField('Salaire hebdomadaire (€)', offerInput('renew-wage', Math.max(demand, p.wage), 500, 500)) +
          offerField('Durée du contrat', dropdownHTML({ id: 'renew-years', value: years, options: [1,2,3,4,5].map(v => [v, v + ' an' + (v > 1 ? 's' : '')]) })) +
          offerField('Prime à la signature (€)', offerInput('renew-bonus', 0, 0, 10000)) +
          offerField('Rôle promis', dropdownHTML({ id: 'renew-role', value: role, options: [['star','Cadre indispensable'],['first','Titulaire'],['rotation','Rotation'],['sub','Remplaçant'],['prospect','Espoir']] })) +
        '</div>' +
        '<p class="text-[10px] text-slate-600 mt-3">Salaire demandé : <b>' + money(demand) + ' / semaine</b>. Commission d\'agent : 3 % du salaire annuel.</p>' +
        '<p id="offer-message" class="mt-3 hidden text-[10px] font-semibold"></p>' +
        '<div class="mt-4 flex items-center gap-2">' +
          '<button type="button" data-action="submit-renew" data-pid="' + p.id + '" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Proposer le contrat</button>' +
          '<button type="button" data-action="offer-close" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[11px] font-semibold text-slate-700">Annuler</button>' +
        '</div>' +
      '</div>';
    showModal('offer-modal');
    refreshIcons();
  }

  function submitRenew(pid) {
    const val = id => { const el = document.getElementById(id); return el ? Number(el.value) || 0 : 0; };
    const roleEl = document.getElementById('renew-role');
    const out = E.renewContract(state, pid, {
      wage: val('renew-wage'), years: val('renew-years'), bonus: val('renew-bonus'),
      role: roleEl ? roleEl.value : 'first'
    });
    if (out.error) { offerMessage(out.error, 'bad'); return; }
    if (out.status === 'accepted') {
      E.save(state);
      hideModal('offer-modal');
      renderCurrent();
      toast('Contrat prolongé : ' + out.player.name + ' jusqu\'en juin ' + (state.season + out.years) + '.', 'success');
      openPlayer(pid, 'contract');
      return;
    }
    if (out.status === 'counter') {
      const wage = document.getElementById('renew-wage');
      if (wage && out.counterWage) wage.value = out.counterWage;
      offerMessage(out.message, 'warn');
      return;
    }
    offerMessage(out.message || 'Le joueur refuse le contrat.', 'bad');
  }

  function offerMessage(text, tone) {
    const el = document.getElementById('offer-message');
    if (!el) return;
    el.textContent = text;
    el.className = 'mt-3 text-[10px] font-semibold ' + (tone === 'good' ? 'text-emerald-700' : tone === 'warn' ? 'text-amber-700' : 'text-rose-600');
  }

  function submitOffer() {
    const entry = E.marketEntryFor(state, offerPid);
    if (!entry) { offerMessage('Joueur introuvable.', 'bad'); return; }
    const kind = entry.kind || 'transfer';
    const val = id => {
      const el = document.getElementById(id);
      return el ? Number(el.value) || 0 : 0;
    };

    /* Étape 1 : indemnité. */
    if (kind === 'transfer' && offerNegStep === 'fee') {
      const out = E.submitFeeOffer(state, offerPid, val('neg-fee'));
      if (out.error) { offerMessage(out.error, 'bad'); return; }
      offerTension = Number(out.tension) || 0;
      if (out.status === 'accepted') {
        offerAgreedFee = Number(out.fee) || 0;
        offerNegStep = 'contract';
        openOffer(offerPid);
        offerMessage('Indemnité acceptée : ' + money(offerAgreedFee) + '. Négociez maintenant le contrat.', 'good');
        return;
      }
      const field = document.getElementById('neg-fee');
      if (field && out.counter) field.value = out.counter;
      renderTension(out.tension);
      offerMessage(out.message || 'Offre refusée.', out.status === 'rejected' ? 'bad' : 'warn');
      return;
    }

    const roleEl = document.getElementById('offer-role');
    const role = roleEl ? roleEl.value : 'first';
    let out;
    if (kind === 'loan') {
      out = E.makeLoanOffer(state, offerPid, {
        fee: val('offer-fee'),
        share: val('offer-share'),
        clause: val('offer-clause'),
        optionFee: val('offer-option-fee')
      });
    } else if (kind === 'free') {
      out = E.signFreeAgent(state, offerPid, { wage: val('offer-wage'), years: val('offer-years'), bonus: val('offer-bonus'), role });
    } else {
      out = E.makeTransferOffer(state, offerPid, {
        fee: offerAgreedFee || val('offer-fee'),
        wage: val('offer-wage'), years: val('offer-years'), bonus: val('offer-bonus'), role,
        skipFeeCheck: !!offerAgreedFee
      });
    }

    if (out.error) { offerMessage(out.error, 'bad'); return; }
    if (out.status === 'accepted') {
      E.save(state);
      hideModal('offer-modal');
      offerNegStep = 'fee';
      offerAgreedFee = 0;
      offerTension = 0;
      toast(kind === 'loan' ? 'Prêt conclu' : kind === 'free' ? 'Joueur signé' : 'Transfert conclu', 'success');
      renderCurrent();
      return;
    }
    if (out.status === 'counter') {
      if (out.counterFee != null) { const el = document.getElementById('offer-fee'); if (el) el.value = out.counterFee; }
      if (out.counterWage != null) { const el = document.getElementById('offer-wage'); if (el) el.value = out.counterWage; }
      offerMessage(out.message, 'warn');
      return;
    }
    offerMessage(out.message || 'Offre refusée.', 'bad');
  }

  function renderTension(value) {
    const t = Math.max(0, Math.min(1, Number(value) || 0));
    const root = document.getElementById('neg-tension');
    if (!root) return;
    const pct = Math.round(t * 100);
    root.innerHTML = '<div class="flex items-center justify-between text-[8.5px] text-slate-500 mb-1"><span>Tension des discussions</span><b class="' + (t >= 0.6 ? 'text-rose-600' : t >= 0.3 ? 'text-amber-600' : 'text-emerald-600') + '">' + pct + ' %</b></div>' +
      bar(pct, t >= 0.6 ? 'bar--rose' : t >= 0.3 ? 'bar--amber' : 'bar--emerald');
  }

  function openSale(pid) {
    const res = E.generateSaleOffers(state, pid);
    if (res.error) { toast(res.error, 'warn'); return; }
    const p = E.playerById(state, pid);
    if (!p) return;
    salePid = pid;
    const rows = res.offers.map((o, index) => {
      const c = clubOf(o.clubId);
      return '<div class="flex items-center gap-2.5 py-2.5 border-b border-slate-100 last:border-0">' +
        crest(c, 'xs') +
        '<div class="min-w-0 flex-1"><p class="text-[11px] font-semibold text-slate-900 truncate">' + esc(c ? c.name : 'Club') + '</p><p class="text-[8.5px] text-slate-500">' + esc(c ? c.country : '') + ' · offre ferme</p></div>' +
        '<span class="text-[11px] font-bold text-slate-900 tabular-nums">' + money(o.fee) + '</span>' +
        '<button type="button" data-action="accept-sale" data-index="' + index + '" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-[9px] font-bold text-white">Accepter</button>' +
      '</div>';
    }).join('');

    $('#sale-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-rose-600">Vente</p>' +
          '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(p.name) + '</h3>' +
          '<p class="text-[10px] text-slate-500 mt-0.5">' + p.age + ' ans · ' + p.overall + ' OVR · valeur ' + money(p.value) + ' · salaire ' + money(p.wage) + '</p></div>' +
        '<button type="button" data-action="sale-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
      '</div></div>' +
      '<div class="p-5"><p class="text-[10px] text-slate-600 mb-2">' + res.offers.length + ' club(s) ont fait une offre. Les négociations sont fermes.</p>' +
        rows +
        '<div class="mt-4"><button type="button" data-action="sale-close" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[11px] font-semibold text-slate-700">Refuser les offres</button></div>' +
      '</div>';
    showModal('sale-modal');
    refreshIcons();
  }

  function acceptSale(index) {
    const out = E.acceptSaleOffer(state, salePid, index);
    if (out.error) { toast(out.error, 'warn'); return; }
    E.save(state);
    hideModal('sale-modal');
    toast('Vente conclue : ' + money(out.fee), 'success');
    renderCurrent();
  }

  function openIncomingOffer(id) {
    const offer = (state.offers || []).find(o => o.id === id && o.status === 'pending');
    if (!offer) { toast('Offre introuvable.', 'warn'); return; }
    incomingOfferId = id;
    incomingOfferStep = 0;
    incomingOfferAsk = Number(offer.fee) || 0;
    incomingLoanShare = Number(offer.loanWageShare) || 100;
    incomingLoanFee = Number(offer.loanOptionFee) || 0;
    incomingOfferStatus = null;
    renderIncomingOffer();
  }

  function renderIncomingOffer() {
    const offer = (state.offers || []).find(o => o.id === incomingOfferId && o.status === 'pending');
    if (!offer) { hideModal('sale-modal'); return; }
    const p = E.playerById(state, offer.pid);
    if (!p) { hideModal('sale-modal'); return; }
    const buyer = clubOf(offer.clubId);
    const loan = offer.kind === 'loan';
    const mercato = E.mercatoInfo(state);
    const today = E.todayISO(state);
    const canAccept = mercato.open && today >= offer.date && today <= offer.expire;
    const reason = !mercato.open ? 'Mercato fermé.' : today < offer.date ? 'Offre prévue le ' + E.fmtDateShort(offer.date) + '.' : today > offer.expire ? 'Offre expirée.' : '';
    const initials = String(p.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x.charAt(0)).join('').toUpperCase();
    const role = D.ROLE_NAMES[p.pos] || p.pos;
    const title = loan ? 'Offre de prêt' : 'Offre de transfert';
    const buyerName = buyer ? buyer.name : 'Un club';
    const stat = (label, value, sub) => '<div class="rounded-xl border border-slate-100 bg-slate-50 p-3"><p class="text-[8px] uppercase tracking-wider text-slate-500">' + label + '</p><p class="text-[15px] font-bold text-slate-900 mt-0.5 tabular-nums">' + value + '</p>' + (sub ? '<p class="text-[8px] text-slate-400">' + sub + '</p>' : '') + '</div>';
    const tone = incomingOfferStatus ? incomingOfferStatus.tone : 'blue';
    const toneClass = {
      blue: 'border-sky-200 bg-sky-50 text-sky-900',
      green: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      amber: 'border-amber-200 bg-amber-50 text-amber-900',
      red: 'border-rose-200 bg-rose-50 text-rose-900'
    }[tone] || 'border-sky-200 bg-sky-50 text-sky-900';
    const clauseLabel = Number(offer.loanClause) === 2 ? 'Obligation d\'achat ' + money(offer.loanOptionFee) : Number(offer.loanClause) === 1 ? 'Option d\'achat ' + money(offer.loanOptionFee) : 'Prêt simple';
    const tensionValue = Math.max(0, Math.min(1, Number(offer.negTension || offer.loanNegTension || 0)));
    const tensionPct = Math.round(tensionValue * 100);
    const tensionColor = tensionPct >= 75 ? '#e11d48' : tensionPct >= 40 ? '#f59e0b' : '#10b981';
    const tensionBlock = '<div class="rounded-xl border border-slate-200 bg-white p-3">' +
      '<div class="flex items-center justify-between"><span class="text-[8.5px] font-bold uppercase tracking-wider text-slate-500">Tension</span><b class="text-[10px] text-slate-800">' + tensionPct + ' %</b></div>' +
      '<div class="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden"><i class="block h-full rounded-full transition-all" style="width:' + tensionPct + '%;background:' + tensionColor + '"></i></div>' +
      '<p class="text-[8.5px] text-slate-400 mt-1">Plus la tension monte, plus le club peut rompre les discussions.</p>' +
    '</div>';
    const baseHero =
      '<div class="relative overflow-hidden bg-slate-900 p-5 text-white">' +
        '<button type="button" data-action="sale-close" class="absolute right-3 top-3 w-8 h-8 rounded-full grid place-items-center bg-white/10 hover:bg-white/20" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4"></i></button>' +
        '<div class="flex items-center gap-3 pr-8">' +
          '<div class="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-400 via-teal-500 to-sky-600 grid place-items-center text-[20px] font-black shrink-0">' + esc(initials) + '</div>' +
          '<div class="min-w-0">' +
            '<p class="text-[8.5px] font-bold uppercase tracking-[.18em] text-emerald-300">' + title + '</p>' +
            '<h2 class="text-[19px] font-bold leading-tight truncate">' + esc(p.name) + '</h2>' +
            '<div class="mt-1 flex items-center gap-1.5 text-[10px] text-slate-300">' + (buyer ? crest(buyer, 'xs') : '') + '<span class="truncate">' + esc(buyerName) + '</span></div>' +
            '<p class="text-[9px] text-slate-400 mt-0.5">' + esc(role) + ' · ' + p.age + ' ans · ' + p.overall + ' OVR</p>' +
          '</div>' +
        '</div>' +
      '</div>';

    let body = '';
    if (incomingOfferStep === 0) {
      const request = loan
        ? '<b>' + esc(buyerName) + '</b> veut <b>' + esc(p.name) + '</b> en prêt · salaire pris en charge à <b>' + (Number(offer.loanWageShare) || 100) + ' %</b> · ' + clauseLabel + '.'
        : '<b>' + esc(buyerName) + '</b> vous propose <b>' + money(offer.fee) + '</b> pour <b>' + esc(p.name) + '</b>.';
      body =
        '<div class="p-5 space-y-3">' +
          '<div class="rounded-xl border ' + toneClass + ' p-3 text-[10.5px] leading-relaxed">' + request + '</div>' +
          '<div class="grid grid-cols-3 gap-2">' +
            stat('Valeur', money(p.value), 'marché') +
            stat('Salaire', money(p.wage), 'par semaine') +
            stat('Réponse', E.fmtDateShort(offer.expire), 'avant expiration') +
          '</div>' +
          (loan ? '<p class="text-[10px] text-slate-500">Le joueur reste sous contrat avec votre club. Il reviendra à la fin de la saison si l\'option n\'est pas levée.</p>' : '<p class="text-[10px] text-slate-500">Le joueur quitterait le club immédiatement. Négociez l\'indemnité ou refusez l\'offre.</p>') +
          (reason ? '<p class="text-[10px] font-semibold text-rose-600">' + esc(reason) + '</p>' : '') +
          '<div class="flex flex-wrap gap-2 pt-1">' +
            '<button type="button" data-action="offer-negotiate" data-id="' + offer.id + '" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[10.5px] font-bold text-white ' + (canAccept ? '' : 'opacity-50 cursor-not-allowed') + '" ' + (canAccept ? '' : 'disabled') + '>Négocier</button>' +
            (loan ? '<button type="button" data-action="accept-incoming-offer" data-id="' + offer.id + '" class="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 text-[10.5px] font-bold text-emerald-800 ' + (canAccept ? '' : 'opacity-50 cursor-not-allowed') + '" ' + (canAccept ? '' : 'disabled') + '>Accepter le prêt</button>' : '') +
            '<button type="button" data-action="reject-incoming-offer" data-id="' + offer.id + '" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[10.5px] font-semibold text-slate-700">Refuser</button>' +
          '</div>' +
        '</div>';
    } else if (loan) {
      const clause = Number(offer.loanClause) || 0;
      const match = incomingLoanShare <= Number(offer.loanWageShare || 100) && (clause === 0 || incomingLoanFee <= Number(offer.loanOptionFee || 0));
      const statusText = incomingOfferStatus
        ? incomingOfferStatus.text
        : 'Fixez la part du salaire et, si le prêt le permet, le prix de l\'option. Le club peut accepter, augmenter ou refuser.';
      body =
        '<div class="p-5 space-y-3">' +
          '<div class="rounded-xl border ' + toneClass + ' p-3 text-[10.5px] leading-relaxed">' + statusText + '</div>' +
          tensionBlock +
          '<div class="rounded-xl border border-slate-200 bg-white p-3">' +
            '<p class="text-[9px] font-bold uppercase tracking-[.16em] text-slate-500">Part du salaire</p>' +
            '<div class="grid grid-cols-2 gap-2 mt-2">' +
              '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[8px] uppercase text-slate-500">Salaire</p><p class="text-[13px] font-bold text-slate-900">' + money(p.wage) + ' / sem</p></div>' +
              '<div class="rounded-lg bg-emerald-50 p-2.5"><p class="text-[8px] uppercase text-emerald-700">Leur offre</p><p class="text-[13px] font-bold text-emerald-900">' + (Number(offer.loanWageShare) || 100) + ' %</p></div>' +
            '</div>' +
            '<div class="mt-4 text-center"><p class="text-[9px] font-bold uppercase tracking-[.14em] text-slate-500">Votre demande</p>' +
              '<div class="mt-1 flex items-center justify-center gap-3">' +
                '<button type="button" data-action="offer-loan-share-down" class="w-9 h-9 rounded-full border border-slate-200 bg-white text-[18px] font-bold text-slate-700 hover:bg-slate-50">−</button>' +
                '<span class="text-[24px] font-black text-slate-900 tabular-nums min-w-[80px] text-center">' + incomingLoanShare + ' %</span>' +
                '<button type="button" data-action="offer-loan-share-up" class="w-9 h-9 rounded-full border border-slate-200 bg-white text-[18px] font-bold text-slate-700 hover:bg-slate-50">+</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          (clause > 0
            ? '<div class="rounded-xl border border-slate-200 bg-white p-3">' +
                '<p class="text-[9px] font-bold uppercase tracking-[.16em] text-slate-500">' + (clause === 2 ? 'Obligation d\'achat' : 'Option d\'achat') + '</p>' +
                '<div class="grid grid-cols-2 gap-2 mt-2">' +
                  '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[8px] uppercase text-slate-500">Valeur marché</p><p class="text-[13px] font-bold text-slate-900">' + money(p.value) + '</p></div>' +
                  '<div class="rounded-lg bg-emerald-50 p-2.5"><p class="text-[8px] uppercase text-emerald-700">Leur offre</p><p class="text-[13px] font-bold text-emerald-900">' + money(offer.loanOptionFee) + '</p></div>' +
                '</div>' +
                '<div class="mt-4 text-center"><p class="text-[9px] font-bold uppercase tracking-[.14em] text-slate-500">Votre demande</p>' +
                  '<div class="mt-1 flex items-center justify-center gap-3">' +
                    '<button type="button" data-action="offer-loan-fee-down" class="w-9 h-9 rounded-full border border-slate-200 bg-white text-[18px] font-bold text-slate-700 hover:bg-slate-50">−</button>' +
                    '<span class="text-[20px] font-black text-slate-900 tabular-nums min-w-[100px] text-center">' + money(incomingLoanFee) + '</span>' +
                    '<button type="button" data-action="offer-loan-fee-up" class="w-9 h-9 rounded-full border border-slate-200 bg-white text-[18px] font-bold text-slate-700 hover:bg-slate-50">+</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            : '') +
          '<div class="flex flex-wrap gap-2 pt-1">' +
            '<button type="button" data-action="' + (match ? 'accept-incoming-offer' : 'offer-loan-counter-send') + '" data-id="' + offer.id + '" class="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-[10.5px] font-bold text-white ' + (canAccept ? '' : 'opacity-50 cursor-not-allowed') + '" ' + (canAccept ? '' : 'disabled') + '>' + (match ? 'Accepter le prêt' : 'Envoyer la demande') + '</button>' +
            (match ? '' : '<button type="button" data-action="accept-incoming-offer" data-id="' + offer.id + '" class="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 text-[10.5px] font-bold text-emerald-800 ' + (canAccept ? '' : 'opacity-50 cursor-not-allowed') + '" ' + (canAccept ? '' : 'disabled') + '>Accepter l\'offre</button>') +
            '<button type="button" data-action="offer-back" data-id="' + offer.id + '" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[10.5px] font-semibold text-slate-700">Retour</button>' +
            '<button type="button" data-action="reject-incoming-offer" data-id="' + offer.id + '" class="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2.5 text-[10.5px] font-semibold text-rose-700">Refuser</button>' +
          '</div>' +
        '</div>';
    } else {
      const match = incomingOfferAsk <= Number(offer.fee || 0);
      const statusText = incomingOfferStatus
        ? incomingOfferStatus.text
        : 'Vous pouvez accepter l\'offre ou demander davantage. Le club peut accepter, augmenter ou refuser.';
      body =
        '<div class="p-5 space-y-3">' +
          '<div class="rounded-xl border ' + toneClass + ' p-3 text-[10.5px] leading-relaxed">' + statusText + '</div>' +
          tensionBlock +
          '<div class="rounded-xl border border-slate-200 bg-white p-3">' +
            '<p class="text-[9px] font-bold uppercase tracking-[.16em] text-slate-500">Indemnité de transfert</p>' +
            '<div class="grid grid-cols-2 gap-2 mt-2">' +
              '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[8px] uppercase text-slate-500">Valeur marché</p><p class="text-[13px] font-bold text-slate-900">' + money(p.value) + '</p></div>' +
              '<div class="rounded-lg bg-emerald-50 p-2.5"><p class="text-[8px] uppercase text-emerald-700">Leur offre</p><p class="text-[13px] font-bold text-emerald-900">' + money(offer.fee) + '</p></div>' +
            '</div>' +
            '<div class="mt-4 text-center">' +
              '<p class="text-[9px] font-bold uppercase tracking-[.14em] text-slate-500">Votre demande</p>' +
              '<div class="mt-1 flex items-center justify-center gap-3">' +
                '<button type="button" data-action="offer-ask-down" class="w-9 h-9 rounded-full border border-slate-200 bg-white text-[18px] font-bold text-slate-700 hover:bg-slate-50">−</button>' +
                '<span class="text-[24px] font-black text-slate-900 tabular-nums min-w-[100px] text-center">' + money(incomingOfferAsk) + '</span>' +
                '<button type="button" data-action="offer-ask-up" class="w-9 h-9 rounded-full border border-slate-200 bg-white text-[18px] font-bold text-slate-700 hover:bg-slate-50">+</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="flex flex-wrap gap-2 pt-1">' +
            '<button type="button" data-action="' + (match ? 'accept-incoming-offer' : 'offer-counter-send') + '" data-id="' + offer.id + '" class="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-[10.5px] font-bold text-white ' + (canAccept ? '' : 'opacity-50 cursor-not-allowed') + '" ' + (canAccept ? '' : 'disabled') + '>' + (match ? 'Accepter ' + money(offer.fee) : 'Envoyer la demande') + '</button>' +
            (match ? '' : '<button type="button" data-action="accept-incoming-offer" data-id="' + offer.id + '" class="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 text-[10.5px] font-bold text-emerald-800 ' + (canAccept ? '' : 'opacity-50 cursor-not-allowed') + '" ' + (canAccept ? '' : 'disabled') + '>Accepter ' + money(offer.fee) + '</button>') +
            '<button type="button" data-action="offer-back" data-id="' + offer.id + '" class="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-[10.5px] font-semibold text-slate-700">Retour</button>' +
            '<button type="button" data-action="reject-incoming-offer" data-id="' + offer.id + '" class="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-4 py-2.5 text-[10.5px] font-semibold text-rose-700">Refuser</button>' +
          '</div>' +
        '</div>';
    }
    $('#sale-modal-card').innerHTML = baseHero + body;
    showModal('sale-modal');
    refreshIcons();
  }

  function adjustIncomingOfferAsk(delta) {
    const offer = (state.offers || []).find(o => o.id === incomingOfferId && o.status === 'pending');
    if (!offer) return;
    const step = Math.max(100000, Math.round(Number(offer.fee || 0) * 0.05 / 100000) * 100000);
    incomingOfferAsk = Math.max(Number(offer.fee || 0), Math.min(Number(offer.fee || 0) * 3, incomingOfferAsk + delta * step));
    incomingOfferStatus = null;
    renderIncomingOffer();
  }

  function sendIncomingOfferCounter() {
    const offer = (state.offers || []).find(o => o.id === incomingOfferId && o.status === 'pending');
    if (!offer) return;
    const res = E.counterIncomingOffer(state, incomingOfferId, incomingOfferAsk);
    if (res.error) { toast(res.error, 'warn'); return; }
    if (res.accepted) {
      save();
      hideModal('sale-modal');
      renderCurrent();
      toast(res.message || 'Vente conclue.', 'success');
      return;
    }
    if (res.rejected) {
      save();
      hideModal('sale-modal');
      renderCurrent();
      toast(res.message || 'Négociation terminée.', 'warn');
      return;
    }
    const updated = (state.offers || []).find(o => o.id === incomingOfferId && o.status === 'pending');
    if (updated && incomingOfferAsk < Number(updated.fee || 0)) incomingOfferAsk = Number(updated.fee) || 0;
    incomingOfferStatus = {
      tone: res.status === 'good' ? 'green' : res.status === 'bad' ? 'amber' : 'red',
      text: res.message || 'Le club répond.'
    };
    save();
    renderCurrent();
    renderIncomingOffer();
  }

  function adjustIncomingLoanShare(delta) {
    const offer = (state.offers || []).find(o => o.id === incomingOfferId && o.status === 'pending');
    if (!offer) return;
    incomingLoanShare = Math.max(Number(offer.loanWageShare) || 100, Math.min(100, incomingLoanShare + delta * 5));
    incomingOfferStatus = null;
    renderIncomingOffer();
  }

  function adjustIncomingLoanFee(delta) {
    const offer = (state.offers || []).find(o => o.id === incomingOfferId && o.status === 'pending');
    if (!offer) return;
    const current = Number(offer.loanOptionFee) || 0;
    const step = Math.max(100000, Math.round(current * 0.05 / 100000) * 100000);
    incomingLoanFee = Math.max(current, Math.min(current * 3, incomingLoanFee + delta * step));
    incomingOfferStatus = null;
    renderIncomingOffer();
  }

  function sendIncomingLoanCounter() {
    const offer = (state.offers || []).find(o => o.id === incomingOfferId && o.status === 'pending');
    if (!offer) return;
    const res = E.counterIncomingLoan(state, incomingOfferId, incomingLoanShare, incomingLoanFee);
    if (res.error) { toast(res.error, 'warn'); return; }
    if (res.accepted) {
      save();
      hideModal('sale-modal');
      renderCurrent();
      toast(res.message || 'Prêt accepté.', 'success');
      return;
    }
    if (res.rejected) {
      save();
      hideModal('sale-modal');
      renderCurrent();
      toast(res.message || 'Négociation terminée.', 'warn');
      return;
    }
    const updated = (state.offers || []).find(o => o.id === incomingOfferId && o.status === 'pending');
    if (updated) {
      if (incomingLoanShare < Number(updated.loanWageShare || 0)) incomingLoanShare = Number(updated.loanWageShare) || 0;
      if (incomingLoanFee < Number(updated.loanOptionFee || 0)) incomingLoanFee = Number(updated.loanOptionFee) || 0;
    }
    incomingOfferStatus = {
      tone: res.status === 'good' ? 'green' : res.status === 'bad' ? 'amber' : 'red',
      text: res.message || 'Le club répond.'
    };
    save();
    renderCurrent();
    renderIncomingOffer();
  }

  function transferBanner(mercato) {
    return '<div class="panel mb-4 p-4"><div class="flex flex-wrap items-center gap-3">' +
      '<div class="w-9 h-9 rounded-xl grid place-items-center ' + (mercato.open ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600') + '"><i data-lucide="' + (mercato.open ? 'unlock' : 'lock') + '" class="w-4 h-4"></i></div>' +
      '<div class="min-w-0 flex-1"><p class="text-[12px] font-semibold text-slate-900">' + (mercato.open ? 'Mercato ouvert' : 'Mercato fermé') + '</p><p class="text-[10px] text-slate-600">' + (mercato.open ? 'Fermeture le ' + E.fmtDateLong(mercato.closeDate) + ' · encore ' + mercato.days + ' jour' + (mercato.days > 1 ? 's' : '') : 'Ouverture le ' + E.fmtDateLong(mercato.openDate) + ' · dans ' + mercato.days + ' jour' + (mercato.days > 1 ? 's' : '') + ' · les agents libres restent signables.') + '</p></div>' +
      '<button type="button" data-action="nav" data-view="calendrier" class="text-[10px] font-semibold text-slate-500 hover:text-slate-900">Voir le calendrier</button>' +
      '</div></div>';
  }

  function transferOffersPanel() {
    const incomingOffers = (state.offers || []).filter(o => o.status === 'pending' && o.date <= E.todayISO(state) && (!o.expire || o.expire >= E.todayISO(state))).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    const todayIso = E.todayISO(state);
    return '<div class="panel mb-3"><div class="panel-head"><div><p class="panel-title">Offres reçues</p><p class="panel-sub">' +
        (incomingOffers.length
          ? incomingOffers.length + ' offre' + (incomingOffers.length > 1 ? 's' : '') + ' à analyser'
          : 'Aucune offre pour le moment') +
        '</p></div><span class="chip-stat ' + (incomingOffers.length ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600') + '">' + incomingOffers.length + '</span></div><div class="p-2">' +
        (incomingOffers.length ? incomingOffers.slice(0, 6).map(o => {
          const p = E.playerById(state, o.pid);
          const buyer = clubOf(o.clubId);
          const active = o.date <= todayIso && o.expire >= todayIso;
          const when = (o.date ? 'Reçue le ' + E.fmtDateShort(o.date) : '') + (active ? ' · expire le ' + E.fmtDateShort(o.expire) : ' · expirée le ' + E.fmtDateShort(o.expire));
          return '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' +
            '<span class="w-1.5 h-6 rounded-full ' + (active ? 'bg-emerald-500' : 'bg-amber-400') + '"></span>' +
            (p ? ovrBadge(p.overall) + '<div class="min-w-0 flex-1"><p class="text-[10.5px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</p><p class="text-[8.5px] text-slate-500">' + esc(buyer ? buyer.name : 'Club') + ' · ' + when + '</p></div>' : '<div class="min-w-0 flex-1 text-[10px] text-slate-500">Joueur introuvable</div>') +
            '<span class="text-[10.5px] font-bold text-slate-900 tabular-nums">' + (o.kind === 'loan' ? 'Prêt · ' + (Number(o.loanWageShare) || 100) + ' %' : money(o.fee)) + '</span>' +
            '<button type="button" data-action="open-incoming-offer" data-id="' + o.id + '" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Voir</button>' +
          '</div>';
        }).join('') : '<p class="p-2 text-[10px] text-slate-500">Les clubs peuvent faire des offres pour vos joueurs pendant le mercato.</p>') +
        '</div></div>';
  }

  function transferSourceTabs(localCount) {
    const worldCount = scoutIndex ? scoutIndex.total : 45622;
    return '<div class="euro-tabs mb-3">' +
      '<button type="button" data-action="market-source" data-source="world" class="euro-tab ' + (marketSource === 'world' ? 'is-on' : '') + '">Tous les joueurs · ' + worldCount.toLocaleString('fr-FR') + '</button>' +
      '<button type="button" data-action="market-source" data-source="local" class="euro-tab ' + (marketSource === 'local' ? 'is-on' : '') + '">Mon pays · ' + localCount + '</button>' +
      '</div>';
  }

  function worldFilterOptions() {
    const posOptions = [
      ['all', 'Tous les postes'], ['GK', 'Gardien'], ['DC', 'Défenseur central'],
      ['DD', 'Latéral droit'], ['DG', 'Latéral gauche'], ['MDF', 'Milieu défensif'],
      ['MC', 'Milieu central'], ['MOC', 'Meneur de jeu'], ['AD', 'Ailier droit'],
      ['AG', 'Ailier gauche'], ['BU', 'Buteur']
    ];
    const ageOptions = [
      ['all', 'Tous les âges'], ['u21', '20 ans et moins'], ['21-24', '21-24 ans'],
      ['25-28', '25-28 ans'], ['29-32', '29-32 ans'], ['33+', '33 ans et plus']
    ];
    const ovrOptions = [
      ['all', 'Toutes les notes'], ['80', '80 et +'], ['75', '75 et +'],
      ['70', '70 et +'], ['65', '65 et +'], ['60', '60 et +']
    ];
    const potOptions = [
      ['all', 'Tous les potentiels'], ['90', '90 et +'], ['85', '85 et +'],
      ['80', '80 et +'], ['75', '75 et +']
    ];
    const contractOptions = [
      ['all', 'Tous les contrats'], ['expiring', 'Fin de contrat (≤ 1 an)'], ['long', '3 ans et plus']
    ];
    const natOptions = [['all', 'Toutes nationalités']].concat(
      ((scoutIndex && scoutIndex.natCodes) || []).slice().sort()
        .map(code => [code, D.NAT_NAMES[code] || code])
    );
    return { posOptions, ageOptions, ovrOptions, potOptions, contractOptions, natOptions };
  }

  function renderWorldMarket(mercato) {
    const squad = E.squadOf(state).slice().sort((a, b) => b.value - a.value);
    const starters = new Set(state.lineup.filter(Boolean));
    if (!scoutIndex) {
      loadWorldMarket();
      return transferBanner(mercato) + transferOffersPanel() + transferSourceTabs(E.marketList(state).length) +
        '<div class="panel p-6 text-center"><div class="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 grid place-items-center"><i data-lucide="globe-2" class="w-6 h-6"></i></div>' +
        '<p class="text-[13px] font-semibold mt-3">Chargement du marché mondial…</p>' +
        '<p class="text-[10px] text-slate-500 mt-1">45 622 joueurs FootLord. La première ouverture peut prendre quelques secondes.</p></div>';
    }
    const list = worldMarketList();
    const pageCount = Math.max(1, Math.ceil(list.length / MARKET_PER_PAGE));
    if (marketPage > pageCount - 1) marketPage = pageCount - 1;
    if (marketPage < 0) marketPage = 0;
    const pageItems = list.slice(marketPage * MARKET_PER_PAGE, (marketPage + 1) * MARKET_PER_PAGE);
    worldRows = pageItems.map(item => {
      const p = D.buildExternalPlayer(item.row);
      if (item.kind === 'free') { p.clubId = '__free__'; p.foreignClub = ''; p.foreignLeague = ''; }
      const price = item.kind === 'free' ? 0
        : item.kind === 'loan' ? Math.max(10000, Math.round(E.transferValueFor(p) * 0.04 / 10000) * 10000)
        : Math.max(10000, Math.round(E.transferValueFor(p) * 1.2 / 10000) * 10000);
      return { row: item.row, player: p, kind: item.kind, price, listed: false };
    });
    const counts = { transfer: 0, loan: 0, free: 0 };
    for (const row of scoutIndex.byOvr) counts[worldRowKind(row)] += 1;
    const tabs = [['all', 'Tous', scoutIndex.total], ['transfer', 'Transferts', counts.transfer], ['loan', 'Prêts', counts.loan], ['free', 'Agents libres', counts.free]];
    const filterBar = '<div class="euro-tabs mb-3">' + tabs.map(t =>
      '<button type="button" data-action="market-filter" data-tab="' + t[0] + '" class="euro-tab ' + (marketFilter === t[0] ? 'is-on' : '') + '">' + t[1] + ' · ' + t[2].toLocaleString('fr-FR') + '</button>'
    ).join('') + '</div>';
    const opts = worldFilterOptions();
    const selectField = (key, value, options, label) =>
      '<div class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">' + label + '</span>' +
        dropdownHTML({ param: key, value: value, options: options, compact: true }) +
      '</div>';
    const activeFilters = [marketPos, marketAge, marketOvr, marketPot, marketContract, marketNat].filter(v => v !== 'all').length
      + (marketName.trim() ? 1 : 0);
    const filterPanel = '<div class="panel p-3 mb-3">' +
      '<div class="grid grid-cols-2 md:grid-cols-3 gap-2.5">' +
        '<div class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">Nom</span>' +
          '<input type="search" data-market-param="name" value="' + esc(marketName) + '" placeholder="Rechercher un joueur…" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] text-slate-800 outline-none focus:border-slate-400">' +
        '</div>' +
        selectField('pos', marketPos, opts.posOptions, 'Poste') +
        selectField('age', marketAge, opts.ageOptions, 'Âge') +
        selectField('ovr', marketOvr, opts.ovrOptions, 'Note minimum') +
        selectField('pot', marketPot, opts.potOptions, 'Potentiel minimum') +
        selectField('contract', marketContract, opts.contractOptions, 'Contrat') +
        selectField('nat', marketNat, opts.natOptions, 'Nationalité') +
        selectField('sort', marketSort, [['ovr', 'Note'], ['potential', 'Potentiel'], ['price-asc', 'Prix croissant'], ['price-desc', 'Prix décroissant'], ['age-asc', 'Âge croissant'], ['value-asc', 'Valeur croissante']], 'Trier par') +
      '</div>' +
      '<div class="flex flex-wrap items-center gap-2 mt-2.5">' +
        '<span class="text-[9.5px] font-semibold text-slate-600">' + list.length.toLocaleString('fr-FR') + ' résultat' + (list.length > 1 ? 's' : '') + '</span>' +
        '<span class="text-[9px] text-slate-400">sur ' + scoutIndex.total.toLocaleString('fr-FR') + ' joueurs FootLord</span>' +
        (activeFilters ? '<span class="chip-stat bg-emerald-50 text-emerald-700">' + activeFilters + ' filtre' + (activeFilters > 1 ? 's' : '') + ' actif' + (activeFilters > 1 ? 's' : '') + '</span>' : '') +
        (activeFilters ? '<button type="button" data-action="market-reset-filters" class="ml-auto text-[9.5px] font-semibold text-slate-500 hover:text-slate-900">Réinitialiser les filtres</button>' : '') +
      '</div>' +
    '</div>';
    const pager = pageCount > 1
      ? '<div class="flex items-center justify-between gap-2 mb-3">' +
          '<p class="text-[9.5px] text-slate-500">' + list.length.toLocaleString('fr-FR') + ' joueurs · page ' + (marketPage + 1) + ' / ' + pageCount + '</p>' +
          '<div class="flex items-center gap-1.5">' +
            '<button type="button" data-action="market-page" data-page="' + (marketPage - 1) + '" class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9.5px] font-semibold text-slate-700 hover:bg-slate-50 ' + (marketPage === 0 ? 'opacity-40 cursor-not-allowed' : '') + '" ' + (marketPage === 0 ? 'disabled' : '') + '><i data-lucide="chevron-left" class="w-3 h-3"></i> Précédent</button>' +
            '<button type="button" data-action="market-page" data-page="' + (marketPage + 1) + '" class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9.5px] font-semibold text-slate-700 hover:bg-slate-50 ' + (marketPage >= pageCount - 1 ? 'opacity-40 cursor-not-allowed' : '') + '" ' + (marketPage >= pageCount - 1 ? 'disabled' : '') + '>Suivant <i data-lucide="chevron-right" class="w-3 h-3"></i></button>' +
          '</div>' +
        '</div>'
      : '';
    const cards = worldRows.map((m, i) => marketCard(m, mercato, i)).join('');
    return transferBanner(mercato) + transferOffersPanel() + transferSourceTabs(E.marketList(state).length) + filterBar + filterPanel + pager +
      '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">' + (cards || '<p class="text-[11px] text-slate-500">Aucun joueur ne correspond à ces filtres.</p>') + '</div>';
  }

  function renderTransferts() {
    const mercato = E.mercatoInfo(state);
    if (marketSource === 'world') {
      $('#view-transferts').innerHTML = renderWorldMarket(mercato);
      return;
    }
    const all = E.marketList(state).sort((a, b) => b.player.overall - a.player.overall);
    const counts = {
      transfer: all.filter(m => (m.kind || 'transfer') === 'transfer').length,
      loan: all.filter(m => m.kind === 'loan').length,
      free: all.filter(m => m.kind === 'free').length
    };
    const natCounts = {};
    const clubCounts = {};
    all.forEach(m => {
      natCounts[m.player.nat] = (natCounts[m.player.nat] || 0) + 1;
      const cid = m.player.clubId;
      if (cid && cid !== '__free__') clubCounts[cid] = (clubCounts[cid] || 0) + 1;
    });
    if (marketNat !== 'all' && !natCounts[marketNat]) marketNat = 'all';
    if (marketClub !== 'all' && !clubCounts[marketClub]) marketClub = 'all';

    let market = marketFilter === 'all' ? all.slice() : all.filter(m => (m.kind || 'transfer') === marketFilter);
    if (marketPos !== 'all') market = market.filter(m => m.player.pos === marketPos);
    if (marketAge !== 'all') {
      market = market.filter(m => {
        const age = m.player.age;
        if (marketAge === 'u21') return age <= 20;
        if (marketAge === '21-24') return age >= 21 && age <= 24;
        if (marketAge === '25-28') return age >= 25 && age <= 28;
        if (marketAge === '29-32') return age >= 29 && age <= 32;
        return age >= 33;
      });
    }
    if (marketOvr !== 'all') {
      const min = Number(marketOvr) || 0;
      market = market.filter(m => m.player.overall >= min);
    }
    if (marketPot !== 'all') {
      const min = Number(marketPot) || 0;
      market = market.filter(m => (m.player.potential || 0) >= min);
    }
    if (marketContract === 'expiring') market = market.filter(m => m.kind !== 'free' && (m.player.contract || 0) <= 1);
    if (marketContract === 'long') market = market.filter(m => (m.player.contract || 0) >= 3);
    if (marketNat !== 'all') market = market.filter(m => m.player.nat === marketNat);
    if (marketClub !== 'all') market = market.filter(m => String(m.player.clubId) === String(marketClub));
    if (marketName.trim()) {
      const q = marketName.trim().toLowerCase();
      market = market.filter(m => String(m.player.name || '').toLowerCase().includes(q));
    }

    market.sort((a, b) => {
      const pa = a.player, pb = b.player;
      if (marketSort === 'potential') return (pb.potential || 0) - (pa.potential || 0) || pb.overall - pa.overall;
      if (marketSort === 'price-asc') return (a.price || 0) - (b.price || 0) || pb.overall - pa.overall;
      if (marketSort === 'price-desc') return (b.price || 0) - (a.price || 0) || pb.overall - pa.overall;
      if (marketSort === 'age-asc') return pa.age - pb.age || pb.overall - pa.overall;
      if (marketSort === 'value-asc') return (pa.value || 0) - (pb.value || 0);
      return pb.overall - pa.overall || (pb.potential || 0) - (pa.potential || 0);
    });

    const pageCount = Math.max(1, Math.ceil(market.length / MARKET_PER_PAGE));
    if (marketPage > pageCount - 1) marketPage = pageCount - 1;
    if (marketPage < 0) marketPage = 0;
    const pagedMarket = market.slice(marketPage * MARKET_PER_PAGE, (marketPage + 1) * MARKET_PER_PAGE);
    const squad = E.squadOf(state).slice().sort((a, b) => b.value - a.value);
    const starters = new Set(state.lineup.filter(Boolean));
    const wageBill = E.wageBill(state);
    const wageBudget = E.ensureWageBudget(state);

    const mercatoBanner = '<div class="panel mb-4 p-4"><div class="flex flex-wrap items-center gap-3">' +
      '<div class="w-9 h-9 rounded-xl grid place-items-center ' + (mercato.open ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600') + '"><i data-lucide="' + (mercato.open ? 'unlock' : 'lock') + '" class="w-4 h-4"></i></div>' +
      '<div class="min-w-0 flex-1"><p class="text-[12px] font-semibold text-slate-900">' + (mercato.open ? 'Mercato ouvert' : 'Mercato fermé') + '</p><p class="text-[10px] text-slate-600">' + (mercato.open ? 'Fermeture le ' + E.fmtDateLong(mercato.closeDate) + ' · encore ' + mercato.days + ' jour' + (mercato.days > 1 ? 's' : '') : 'Ouverture le ' + E.fmtDateLong(mercato.openDate) + ' · dans ' + mercato.days + ' jour' + (mercato.days > 1 ? 's' : '') + ' · les agents libres restent signables.') + '</p></div>' +
      '<button type="button" data-action="nav" data-view="calendrier" class="text-[10px] font-semibold text-slate-500 hover:text-slate-900">Voir le calendrier</button>' +
      '</div></div>';

    const incomingOffers = (state.offers || []).filter(o => o.status === 'pending' && o.date <= E.todayISO(state) && (!o.expire || o.expire >= E.todayISO(state))).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    const todayIso = E.todayISO(state);
    const offersPanel = '<div class="panel mb-3"><div class="panel-head"><div><p class="panel-title">Offres reçues</p><p class="panel-sub">' +
        (incomingOffers.length
          ? incomingOffers.length + ' offre' + (incomingOffers.length > 1 ? 's' : '') + ' à analyser'
          : 'Aucune offre pour le moment') +
        '</p></div><span class="chip-stat ' + (incomingOffers.length ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600') + '">' + incomingOffers.length + '</span></div><div class="p-2">' +
        (incomingOffers.length ? incomingOffers.slice(0, 6).map(o => {
          const p = E.playerById(state, o.pid);
          const buyer = clubOf(o.clubId);
          const active = o.date <= todayIso && o.expire >= todayIso;
          const when = (o.date ? 'Reçue le ' + E.fmtDateShort(o.date) : '') + (active ? ' · expire le ' + E.fmtDateShort(o.expire) : ' · expirée le ' + E.fmtDateShort(o.expire));
          return '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' +
            '<span class="w-1.5 h-6 rounded-full ' + (active ? 'bg-emerald-500' : 'bg-amber-400') + '"></span>' +
            (p ? ovrBadge(p.overall) + '<div class="min-w-0 flex-1"><p class="text-[10.5px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</p><p class="text-[8.5px] text-slate-500">' + esc(buyer ? buyer.name : 'Club') + ' · ' + when + '</p></div>' : '<div class="min-w-0 flex-1 text-[10px] text-slate-500">Joueur introuvable</div>') +
            '<span class="text-[10.5px] font-bold text-slate-900 tabular-nums">' + (o.kind === 'loan' ? 'Prêt · ' + (Number(o.loanWageShare) || 100) + ' %' : money(o.fee)) + '</span>' +
            '<button type="button" data-action="open-incoming-offer" data-id="' + o.id + '" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Voir</button>' +
          '</div>';
        }).join('') : '<p class="p-2 text-[10px] text-slate-500">Les clubs peuvent faire des offres pour vos joueurs pendant le mercato.</p>') +
        '</div></div>';

    const tabs = [['all', 'Tous', all.length], ['transfer', 'Transferts', counts.transfer], ['loan', 'Prêts', counts.loan], ['free', 'Agents libres', counts.free]];
    const filterBar = '<div class="euro-tabs mb-3">' + tabs.map(t =>
      '<button type="button" data-action="market-filter" data-tab="' + t[0] + '" class="euro-tab ' + (marketFilter === t[0] ? 'is-on' : '') + '">' + t[1] + ' · ' + t[2] + '</button>'
    ).join('') + '</div>';

    const posOptions = [
      ['all', 'Tous les postes'], ['GK', 'Gardien'], ['DC', 'Défenseur central'],
      ['DD', 'Latéral droit'], ['DG', 'Latéral gauche'], ['MDF', 'Milieu défensif'],
      ['MC', 'Milieu central'], ['MOC', 'Meneur de jeu'], ['AD', 'Ailier droit'],
      ['AG', 'Ailier gauche'], ['BU', 'Buteur']
    ];
    const ageOptions = [
      ['all', 'Tous les âges'], ['u21', '20 ans et moins'], ['21-24', '21-24 ans'],
      ['25-28', '25-28 ans'], ['29-32', '29-32 ans'], ['33+', '33 ans et plus']
    ];
    const ovrOptions = [
      ['all', 'Toutes les notes'], ['80', '80 et +'], ['75', '75 et +'],
      ['70', '70 et +'], ['65', '65 et +'], ['60', '60 et +']
    ];
    const potOptions = [
      ['all', 'Tous les potentiels'], ['90', '90 et +'], ['85', '85 et +'],
      ['80', '80 et +'], ['75', '75 et +']
    ];
    const contractOptions = [
      ['all', 'Tous les contrats'], ['expiring', 'Fin de contrat (≤ 1 an)'], ['long', '3 ans et plus']
    ];
    const natOptions = [['all', 'Toutes nationalités']].concat(
      Object.keys(natCounts)
        .sort((a, b) => natCounts[b] - natCounts[a] || String(a).localeCompare(String(b)))
        .map(nat => [nat, D.NAT_NAMES[nat] || nat])
    );
    const clubOptions = [['all', 'Tous les clubs']].concat(
      Object.keys(clubCounts)
        .map(id => [id, (clubOf(id) || {}).name || id, clubCounts[id]])
        .sort((a, b) => b[2] - a[2] || String(a[1]).localeCompare(String(b[1])))
        .map(x => [x[0], x[1]])
    );
    const sortOptions = [
      ['ovr', 'Note'], ['potential', 'Potentiel'], ['price-asc', 'Prix croissant'],
      ['price-desc', 'Prix décroissant'], ['age-asc', 'Âge croissant'], ['value-asc', 'Valeur croissante']
    ];
    const activeFilters = [marketPos, marketAge, marketOvr, marketPot, marketContract, marketNat, marketClub].filter(v => v !== 'all').length
      + (marketName.trim() ? 1 : 0);

    const selectField = (key, value, options, label) =>
      '<div class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">' + label + '</span>' +
        dropdownHTML({ param: key, value: value, options: options, compact: true }) +
      '</div>';

    const filterPanel = '<div class="panel p-3 mb-3">' +
      '<div class="grid grid-cols-2 md:grid-cols-3 gap-2.5">' +
        '<div class="block"><span class="block text-[8px] uppercase tracking-wider text-slate-400 font-semibold mb-1">Nom</span>' +
          '<input type="search" data-market-param="name" value="' + esc(marketName) + '" placeholder="Rechercher un joueur…" class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] text-slate-800 outline-none focus:border-slate-400">' +
        '</div>' +
        selectField('club', marketClub, clubOptions, 'Club') +
        selectField('pos', marketPos, posOptions, 'Poste') +
        selectField('age', marketAge, ageOptions, 'Âge') +
        selectField('ovr', marketOvr, ovrOptions, 'Note minimum') +
        selectField('pot', marketPot, potOptions, 'Potentiel minimum') +
        selectField('contract', marketContract, contractOptions, 'Contrat') +
        selectField('nat', marketNat, natOptions, 'Nationalité') +
        selectField('sort', marketSort, sortOptions, 'Trier par') +
      '</div>' +
      '<div class="flex flex-wrap items-center gap-2 mt-2.5">' +
        '<span class="text-[9.5px] font-semibold text-slate-600">' + market.length + ' résultat' + (market.length > 1 ? 's' : '') + '</span>' +
        '<span class="text-[9px] text-slate-400">sur ' + all.length + ' joueurs suivis</span>' +
        (activeFilters ? '<span class="chip-stat bg-emerald-50 text-emerald-700">' + activeFilters + ' filtre' + (activeFilters > 1 ? 's' : '') + ' actif' + (activeFilters > 1 ? 's' : '') + '</span>' : '') +
        (activeFilters ? '<button type="button" data-action="market-reset-filters" class="ml-auto text-[9.5px] font-semibold text-slate-500 hover:text-slate-900">Réinitialiser les filtres</button>' : '') +
      '</div>' +
    '</div>';

    const pager = pageCount > 1
      ? '<div class="flex items-center justify-between gap-2 mb-3">' +
          '<p class="text-[9.5px] text-slate-500">' + market.length + ' joueurs disponibles · page ' + (marketPage + 1) + ' / ' + pageCount + '</p>' +
          '<div class="flex items-center gap-1.5">' +
            '<button type="button" data-action="market-page" data-page="' + (marketPage - 1) + '" class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9.5px] font-semibold text-slate-700 hover:bg-slate-50 ' + (marketPage === 0 ? 'opacity-40 cursor-not-allowed' : '') + '" ' + (marketPage === 0 ? 'disabled' : '') + '><i data-lucide="chevron-left" class="w-3 h-3"></i> Précédent</button>' +
            '<button type="button" data-action="market-page" data-page="' + (marketPage + 1) + '" class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9.5px] font-semibold text-slate-700 hover:bg-slate-50 ' + (marketPage >= pageCount - 1 ? 'opacity-40 cursor-not-allowed' : '') + '" ' + (marketPage >= pageCount - 1 ? 'disabled' : '') + '>Suivant <i data-lucide="chevron-right" class="w-3 h-3"></i></button>' +
          '</div>' +
        '</div>'
      : '';

    const cards = pagedMarket.map(m => {
      const p = m.player;
      const kind = m.kind || 'transfer';
      const from = p.clubId === '__free__' ? null : clubOf(p.clubId);
      const fromName = p.foreignClub || (from ? from.name : '');
      const demand = E.wageDemandFor(state, p);
      const kindBadge = '<span class="chip-stat ' + (kind === 'loan' ? 'bg-blue-50 text-blue-700' : kind === 'free' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600') + '">' + (kind === 'loan' ? 'Prêt' : kind === 'free' ? 'Libre' : 'Transfert') + '</span>' +
        (m.listed ? '<span class="chip-stat bg-amber-50 text-amber-700">Listé</span>' : '');
      const open = kind === 'free' || mercato.open;
      const priceLabel = kind === 'free' ? 'Sans indemnité' : kind === 'loan' ? 'Prêt · ' + money(m.price) : money(m.price);
      const contractLabel = kind === 'free' ? 'libre de tout contrat' : p.contract + ' an' + (p.contract > 1 ? 's' : '') + ' de contrat';
      return '<div class="panel p-3">' +
        '<div class="flex items-start gap-2.5">' + ovrBadge(p.overall) +
          '<div class="min-w-0 flex-1"><p class="text-[11.5px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</p><p class="text-[8.5px] text-slate-500">' + natLabel(p.nat) + ' · ' + p.age + ' ans · ' + D.ROLE_NAMES[p.pos] + ' · ' + contractLabel + '</p></div>' +
          posBadge(p.pos) +
        '</div>' +
        '<div class="mt-2 flex items-center gap-1.5 text-[8.5px] text-slate-500">' + (from ? crest(from, 'xs') + '<span class="truncate">' + esc(from.name) + '</span>' : fromName ? '<span class="truncate">' + esc(fromName) + '</span>' : '<span class="chip-stat bg-emerald-50 text-emerald-700">Agent libre</span>') + '<span class="ml-auto">' + kindBadge + '</span></div>' +
        '<div class="mt-2.5 flex items-end justify-between gap-2"><div>' +
          '<p class="text-[8px] uppercase tracking-wider text-slate-400 font-semibold">' + (kind === 'loan' ? 'Indemnité' : kind === 'free' ? 'Contrat' : 'Prix') + '</p>' +
          '<p class="text-[12px] font-bold text-slate-900 tabular-nums">' + priceLabel + '</p>' +
          '<p class="text-[8.5px] text-slate-500 mt-0.5">Salaire : ' + money(demand) + ' / sem</p>' +
          (!open ? '<p class="text-[8px] font-semibold text-rose-500 mt-0.5">Mercato fermé</p>' : '') +
        '</div>' +
        '<button type="button" data-action="open-offer" data-pid="' + p.id + '" class="rounded-lg px-3 py-2 text-[10px] font-bold transition ' + (open ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200') + '" ' + (open ? '' : 'disabled') + '>' +
          (kind === 'loan' ? 'Négocier' : kind === 'free' ? 'Signer' : 'Négocier') +
        '</button></div>' +
      '</div>';
    }).join('');

    $('#view-transferts').innerHTML = mercatoBanner +
      offersPanel +
      transferSourceTabs(all.length) +
      '<div class="page-bar"><div class="flex flex-wrap items-center gap-2">' +
        '<span class="chip-stat bg-emerald-50 text-emerald-800"><i data-lucide="wallet" class="w-3.5 h-3.5"></i> Transferts : ' + money(state.budget) + '</span>' +
        '<span class="chip-stat bg-slate-100 text-slate-600">Salaires : ' + money(wageBill) + ' / ' + money(wageBudget) + ' / sem</span>' +
        '<span class="chip-stat bg-slate-100 text-slate-600">' + E.squadOf(state).length + ' / 25 joueurs</span>' +
        '<span class="chip-stat bg-slate-100 text-slate-600">Prêts : ' + E.loanCount(state) + ' / 3</span>' +
        '<button type="button" data-action="open-scout" class="chip-stat bg-emerald-600 text-white hover:bg-emerald-700"><i data-lucide="globe-2" class="w-3.5 h-3.5"></i> Scouting monde</button>' +
      '</div><span class="chip-stat bg-slate-100 text-slate-600"><i data-lucide="users" class="w-3.5 h-3.5"></i> ' + all.length + ' joueurs suivis</span></div>' +
      filterBar +
      filterPanel +
      pager +
      '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">' + (cards || '<p class="text-[11px] text-slate-500">Aucun joueur ne correspond à ces filtres.</p>') + '</div>';
  }

  /* ── Messagerie ─────────────────────────────────────────── */
  function mailInitials(name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w.charAt(0)).join('').toUpperCase() || '?';
  }

  function mailAvatar(mail, size) {
    const cls = 'mail-avatar mail-avatar--' + (size || 'sm');
    if (mail && mail.logo) return '<span class="' + cls + '"><img src="' + mail.logo + '" alt=""></span>';
    return '<span class="' + cls + ' mail-avatar--text">' + esc(mailInitials(mail && mail.from)) + '</span>';
  }

  function mailAddress(mail) {
    const slug = String((mail && mail.from) || 'sponsor').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
    return 'partenariats@' + (slug || 'sponsor') + '.com';
  }

  function mailStatusLabel(status) {
    return { pending: 'À traiter', accepted: 'Accepté', refused: 'Refusé', expired: 'Expiré', closed: 'Clôturé' }[status] || status;
  }

  function mailYears(n) {
    const years = Number(n) || 1;
    return years + ' saison' + (years > 1 ? 's' : '');
  }

  const NEWS_TYPES = {
    match: { label: 'Match', icon: 'circle-dot', cls: 'mail-type--match' },
    transfer: { label: 'Transferts', icon: 'arrow-left-right', cls: 'mail-type--transfer' },
    finance: { label: 'Finances', icon: 'wallet', cls: 'mail-type--finance' },
    trophy: { label: 'Trophée', icon: 'trophy', cls: 'mail-type--trophy' },
    squad: { label: 'Effectif', icon: 'users', cls: 'mail-type--squad' },
    board: { label: 'Direction', icon: 'briefcase-business', cls: 'mail-type--board' },
    club: { label: 'Club', icon: 'info', cls: 'mail-type--club' }
  };

  function newsTypeOf(n) {
    const t = String(n.title || '').toLowerCase();
    if (/(limog|conseil|direction|président|objectif|démission|contrat renouvel|fin de contrat|bienvenue)/.test(t)) return NEWS_TYPES.board;
    if (/(transfert|mercato|offre|recrue|vente|prêt|départ|arrivée|liste)/.test(t)) return NEWS_TYPES.transfer;
    if (/(prime|budget|finance|salair|sponsor|recette|bénéfice|prêt bancaire|rembours)/.test(t)) return NEWS_TYPES.finance;
    if (/(troph|champion|vainqueur|coupe|supercoupe|promotion|montée)/.test(t)) return NEWS_TYPES.trophy;
    if (/(bless|moral|vestiaire|jeune|académ|staff|effectif|sélection)/.test(t)) return NEWS_TYPES.squad;
    if (/(but|victoire|défaite|nul|match|forfait|journée|résultat)/.test(t)) return NEWS_TYPES.match;
    return NEWS_TYPES.club;
  }

  function newsDateOf(n) {
    if (n.date) return n.date;
    const cal = E.ensureCalendar(state);
    if (Number(n.season) === Number(state.season) && cal.league && cal.league[n.round]) return cal.league[n.round];
    return n.season === state.season ? E.todayISO(state) : (n.season || state.season) + '-07-01';
  }

  function transferMailMessages() {
    const today = E.todayISO(state);
    return (state.offers || [])
      .filter(o => o.status === 'pending' && (!o.date || o.date <= today) && (!o.expire || o.expire >= today))
      .map(o => {
        const p = E.playerById(state, o.pid);
        const buyer = clubOf(o.clubId);
        const loan = o.kind === 'loan';
        return {
          id: 'offer-' + o.id,
          kind: 'transfer-offer',
          offerId: o.id,
          from: buyer ? buyer.name : 'Un club',
          buyer,
          player: p,
          offer: o,
          subject: (loan ? 'Prêt demandé · ' : 'Offre de transfert · ') + (p ? p.name : 'Joueur'),
          body: loan
            ? 'Nous souhaitons accueillir ' + (p ? p.name : 'ce joueur') + ' en prêt avec ' + (Number(o.loanWageShare) || 100) + ' % du salaire à notre charge' + (Number(o.loanClause) === 1 ? ', avec option d\'achat à ' + money(Number(o.loanOptionFee) || 0) : Number(o.loanClause) === 2 ? ', avec obligation d\'achat à ' + money(Number(o.loanOptionFee) || 0) : '') + '.'
            : 'Nous proposons ' + money(Number(o.fee) || 0) + ' pour ' + (p ? p.name : 'ce joueur') + '.',
          date: o.date,
          status: 'pending',
          read: !!o.read
        };
      });
  }

  function renderMail() {
    const view = $('#view-mail');
    const announcements = (state.news || []).map(n => {
      const type = newsTypeOf(n);
      return {
        id: 'news-' + n.id,
        kind: 'news',
        from: type.label,
        subject: n.title,
        body: n.body,
        date: newsDateOf(n),
        status: 'annonce',
        read: !!n.read,
        tone: n.tone,
        type,
        sector: type.label,
        newsId: n.id,
        pid: n.pid || null
      };
    });
    const transferMessages = transferMailMessages();
    const requestMessages = E.pendingPlayerRequests(state).map(r => {
      const p = E.playerById(state, r.pid);
      return {
        id: 'request-' + r.id,
        kind: 'request',
        requestId: r.id,
        pid: r.pid,
        player: p,
        request: r,
        from: 'Vestiaire',
        subject: (r.kind === 'salary' ? 'Revalorisation · ' : 'Temps de jeu · ') + (p ? p.name : 'Joueur'),
        body: p ? p.name + ' demande ' + (r.kind === 'salary' ? 'une revalorisation salariale.' : 'plus de temps de jeu.') + ' Réponse avant le ' + E.fmtDateShort(r.deadline) + '.' : '',
        date: r.date,
        status: 'pending',
        read: !!r.read
      };
    });
    const all = (state.mail || []).concat(announcements, transferMessages, requestMessages)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id).localeCompare(String(a.id)));
    const unread = all.filter(m => !m.read && (m.status === 'pending' || m.kind === 'news')).length;
    const pending = all.filter(m => m.status === 'pending').length;
    const counts = { all: all.length, unread, pending, history: all.length - pending };
    const filters = [
      ['all', 'Tous', 'inbox'],
      ['unread', 'Non lus', 'mail'],
      ['pending', 'À traiter', 'clock-3'],
      ['history', 'Historique', 'archive']
    ];
    const filterButtons = (extraClass) => '<div class="' + extraClass + '">' + filters.map(f =>
      '<button type="button" data-action="mail-filter" data-filter="' + f[0] + '" class="mail-filter' + (mailFilter === f[0] ? ' is-on' : '') + '">' +
        '<i data-lucide="' + f[2] + '"></i><span class="mail-filter__label">' + f[1] + '</span><span class="mail-filter__count">' + counts[f[0]] + '</span>' +
      '</button>').join('') + '</div>';

    const q = mailQuery.trim().toLowerCase();
    const filtered = all.filter(m => {
      if (mailFilter === 'unread' && (m.read || (m.status !== 'pending' && m.kind !== 'news'))) return false;
      if (mailFilter === 'pending' && m.status !== 'pending') return false;
      if (mailFilter === 'history' && m.status === 'pending') return false;
      if (q && !((m.from + ' ' + m.subject + ' ' + (m.body || '') + ' ' + (m.sector || '')).toLowerCase().includes(q))) return false;
      return true;
    });

    const chosen = all.find(m => m.id === mailSelected) || null;
    if (!chosen) mailSelected = null;
    if (mailMobileOpen && !chosen) mailMobileOpen = false;
    const desktop = window.matchMedia('(min-width: 768px)').matches;
    const selected = chosen && filtered.some(m => m.id === chosen.id)
      ? chosen
      : (!mailMobileOpen && desktop ? (filtered[0] || null) : null);
    const isReading = mailMobileOpen && !!selected;

    const rowFor = (m) => {
      const on = selected && selected.id === m.id;
      const isNews = m.kind === 'news';
      const isOffer = m.kind === 'transfer-offer';
      const isUnread = isNews ? !m.read : (!m.read && m.status === 'pending');
      const preview = String(m.body || '').replace(/\s+/g, ' ').trim();
      const slot = sponsorSlot(m.slot);
      let avatar;
      let fromName;
      let side;
      if (isNews) {
        avatar = '<span class="mail-avatar mail-avatar--sm ' + m.type.cls + '"><i data-lucide="' + m.type.icon + '"></i></span>';
        fromName = m.from;
        side = (isUnread ? '<span class="mail-unread-dot" title="Non lu"></span>' : '') +
          '<span class="mail-slot-badge ' + m.type.cls + '">' + esc(m.type.label) + '</span>';
      } else if (isOffer) {
        avatar = mailAvatar({ from: m.from, logo: m.buyer && m.buyer.logo }, 'sm');
        fromName = m.from;
        side = (isUnread ? '<span class="mail-unread-dot" title="Non lu"></span>' : '') +
          '<span class="mail-slot-badge ' + (m.offer.kind === 'loan' ? 'mail-type--squad' : 'mail-type--transfer') + '">' + (m.offer.kind === 'loan' ? 'Prêt' : 'Transfert') + '</span>' +
          '<span class="mail-label mail-label--pending">À traiter</span>';
      } else if (m.kind === 'request') {
        avatar = '<span class="mail-avatar mail-avatar--sm mail-type--board"><i data-lucide="message-circle"></i></span>';
        fromName = 'Vestiaire';
        side = (isUnread ? '<span class="mail-unread-dot" title="Non lu"></span>' : '') +
          '<span class="mail-slot-badge mail-type--board">Demande</span>' +
          '<span class="mail-label mail-label--pending">À traiter</span>';
      } else {
        avatar = mailAvatar(m, 'sm');
        fromName = m.from;
        side = (isUnread ? '<span class="mail-unread-dot" title="Non lu"></span>' : '') +
          '<span class="mail-slot-badge">' + esc(slot.badge || slot.short) + '</span>' +
          '<span class="mail-label mail-label--' + m.status + '">' + mailStatusLabel(m.status) + '</span>';
      }
      return '<button type="button" data-action="mail-select" data-id="' + m.id + '" class="mail-row' + (on ? ' is-on' : '') + (isUnread ? ' is-unread' : '') + '">' +
        avatar +
        '<span class="mail-row__body">' +
          '<span class="mail-row__top"><span class="mail-row__from">' + esc(fromName) + '</span><span class="mail-row__date">' + E.fmtDateShort(m.date) + '</span></span>' +
          '<span class="mail-row__subject">' + esc(m.subject) + '</span>' +
          '<span class="mail-row__preview">' + esc(preview) + '</span>' +
        '</span>' +
        '<span class="mail-row__side">' + side + '</span>' +
      '</button>';
    };

    let listRows = '';
    if (!filtered.length) {
      listRows = '<div class="mail-list__empty"><i data-lucide="' + (all.length ? 'search-x' : 'mail') + '"></i><p>' + (all.length ? 'Aucun message ne correspond à cette recherche.' : 'Votre boîte de réception est vide.') + '</p></div>';
    } else {
      const groups = new Map();
      filtered.forEach(m => {
        const label = m.date === E.todayISO(state) ? "Aujourd'hui" : E.fmtDateShort(m.date);
        if (!groups.has(label)) groups.set(label, []);
        groups.get(label).push(m);
      });
      listRows = Array.from(groups.entries()).map(([label, items]) =>
        '<div class="mail-group"><p class="mail-group__label">' + esc(label) + '</p>' + items.map(rowFor).join('') + '</div>').join('');
    }

    const listPane =
      '<section class="mail-listpane">' +
        '<div class="mail-listhead">' +
          '<div><p class="mail-listhead__title">Boîte de réception</p><p class="mail-listhead__sub">' + filtered.length + ' message' + (filtered.length > 1 ? 's' : '') + (q ? ' trouvé' + (filtered.length > 1 ? 's' : '') : '') + '</p></div>' +
          '<span class="mail-listhead__sort"><i data-lucide="arrow-down-wide-narrow"></i> Récents</span>' +
        '</div>' +
        filterButtons('mail-quickfilters') +
        '<div class="mail-list">' + listRows + '</div>' +
      '</section>';

    const activeSponsors = Object.values(state.sponsors || {}).filter(Boolean);
    const mainSponsor = (state.sponsors || {}).main || activeSponsors[0] || null;
    const rail =
      '<aside class="mail-rail">' +
        '<p class="mail-rail__label">Dossiers</p>' +
        filterButtons('mail-rail__nav') +
        '<p class="mail-rail__hint"><i data-lucide="info"></i><span>Les sponsors précisent l\'emplacement, le montant, la durée et les conditions.</span></p>' +
        '<div class="mail-rail__card">' +
          '<p class="mail-rail__cardlabel">Sponsors</p>' +
          (mainSponsor
            ? '<div class="mail-rail__sponsor">' + mailAvatar({ from: mainSponsor.name, logo: mainSponsor.logo }, 'sm') + '<div class="min-w-0"><p>' + esc(mainSponsor.name) + '</p><span>' + activeSponsors.length + ' actif' + (activeSponsors.length > 1 ? 's' : '') + ' · jusqu\'en ' + (mainSponsor.until || state.season + 1) + '</span></div></div>'
            : '<p class="mail-rail__empty">Aucun contrat signé.</p><button type="button" data-action="nav" data-view="finances" class="mail-rail__link">Voir les finances <i data-lucide="arrow-right"></i></button>') +
        '</div>' +
      '</aside>';

    const topbar =
      '<div class="mail-topbar">' +
        '<div class="mail-brand"><span class="mail-brand__mark"><i data-lucide="mail"></i></span><div><p class="mail-brand__name">Messagerie</p><p class="mail-brand__sub">' + (unread ? unread + ' non lu' + (unread > 1 ? 's' : '') : 'Boîte à jour') + '</p></div></div>' +
        '<label class="mail-search"><i data-lucide="search"></i><input id="mail-search" type="search" autocomplete="off" placeholder="Rechercher un sponsor, une offre…" value="' + esc(mailQuery) + '"></label>' +
        '<div class="mail-topbar__actions">' +
          (unread ? '<button type="button" class="mail-tool" data-action="mail-markall" title="Tout marquer comme lu"><i data-lucide="check-check"></i><span>Tout lire</span></button>' : '') +
          '<button type="button" class="mail-tool" data-action="nav" data-view="finances" title="Finances"><i data-lucide="wallet"></i><span>Finances</span></button>' +
        '</div>' +
      '</div>';

    const placeholder =
      '<section class="mail-reader mail-reader--empty">' +
        '<div class="mail-empty">' +
          '<span class="mail-empty__icon"><i data-lucide="' + (all.length ? 'mail-open' : 'inbox') + '"></i></span>' +
          '<h3>' + (all.length ? 'Aucun message sélectionné' : 'Votre boîte est vide') + '</h3>' +
          '<p>' + (all.length ? 'Choisissez une conversation dans la boîte de réception pour lire l\'offre du sponsor.' : 'Les offres de sponsoring et les messages du club apparaîtront ici.') + '</p>' +
          (pending ? '<div class="mail-empty__note"><b>' + pending + ' offre' + (pending > 1 ? 's' : '') + ' en attente</b><span>La durée du contrat, la prime de signature et le revenu par match sont indiqués dans chaque message.</span></div>' : '') +
        '</div>' +
      '</section>';

    const readerFor = (m) => {
      if (m.kind === 'transfer-offer') {
        const p = m.player;
        const o = m.offer;
        const loan = o.kind === 'loan';
        const avg = p && p.apps ? (p.ratingSum / p.apps).toFixed(2).replace('.', ',') : '—';
        const dl = clubOf(o.clubId);
        const dlLeague = dl ? ((D.LEAGUE_BY_ID[dl.leagueId] || {}).name || '') : '';
        const feeLine = loan
          ? 'Prêt · ' + (Number(o.loanWageShare) || 100) + ' % du salaire' + (Number(o.loanClause) === 1 ? ' · option ' + money(Number(o.loanOptionFee) || 0) : Number(o.loanClause) === 2 ? ' · obligation ' + money(Number(o.loanOptionFee) || 0) : '')
          : money(Number(o.fee) || 0);
        return '<section class="mail-reader">' +
          '<div class="mail-reader__bar">' +
            '<button type="button" class="mail-iconbtn mail-back" data-action="mail-back" title="Retour à la boîte"><i data-lucide="arrow-left"></i></button>' +
            '<span class="mail-reader__crumb">Offre de ' + esc(m.from) + '</span>' +
            '<div class="mail-reader__tools"><button type="button" class="mail-iconbtn" data-action="nav" data-view="transferts" title="Ouvrir les transferts"><i data-lucide="arrow-left-right"></i></button></div>' +
          '</div>' +
          '<div class="mail-reader__scroll"><div class="mail-reader__content">' +
            '<div class="mail-subjectrow"><h2 class="mail-subject">' + esc(m.subject) + '</h2><div class="mail-subjectrow__tags">' +
              '<span class="mail-slot-chip ' + (loan ? 'mail-type--squad' : 'mail-type--transfer') + '"><i data-lucide="' + (loan ? 'repeat' : 'arrow-left-right') + '"></i> ' + (loan ? 'Prêt' : 'Transfert') + '</span>' +
              '<span class="mail-label mail-label--pending">À traiter</span></div></div>' +
            '<div class="mail-senderrow">' + (m.buyer ? crest(m.buyer, 'sm') : '') +
              '<div class="mail-senderrow__main"><p class="mail-senderrow__name">' + esc(m.from) + '</p>' +
                '<p class="mail-senderrow__meta">' + esc(dlLeague) + ' · offre reçue le ' + E.fmtDateLong(m.date) + '</p></div>' +
              '<span class="mail-senderrow__sector">' + (loan ? 'Prêt' : 'Transfert') + '</span>' +
            '</div>' +
            '<div class="rounded-xl border border-slate-200 p-3 mt-3">' +
              '<div class="flex items-center gap-3">' +
                '<span class="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 grid place-items-center font-bold">' + esc(p ? p.shirt : '?') + '</span>' +
                '<div class="min-w-0 flex-1"><p class="text-[13px] font-bold text-slate-900 truncate">' + esc(p ? p.name : 'Joueur') + '</p>' +
                  '<p class="text-[9px] text-slate-500">' + esc(p ? (D.ROLE_NAMES[p.pos] || p.pos) : '') + ' · ' + (p ? p.age : '—') + ' ans · ' + (p ? p.overall : '—') + ' OVR · ' + (p ? p.apps : 0) + ' matchs · ' + (p ? p.goals : 0) + ' buts · note ' + avg + '</p></div>' +
                '<span class="chip-stat bg-slate-100 text-slate-700">' + money(p ? p.value : 0) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="mail-offer mt-3">' +
              '<div class="mail-offer__head"><p>Proposition</p><span>' + esc(dl ? dl.name : m.from) + '</span></div>' +
              '<div class="mail-offer__grid">' +
                '<div class="mail-offer__cell mail-offer__cell--strong"><span>Montant</span><b>' + feeLine + '</b></div>' +
                '<div class="mail-offer__cell"><span>Type</span><b>' + (loan ? 'Prêt' : 'Transfert définitif') + '</b></div>' +
                '<div class="mail-offer__cell"><span>Réponse avant</span><b>' + E.fmtDateShort(o.expire || m.date) + '</b></div>' +
                '<div class="mail-offer__cell"><span>Valeur du joueur</span><b>' + money(p ? p.value : 0) + '</b></div>' +
              '</div>' +
            '</div>' +
            '<div class="mail-decision">' +
              '<div class="mail-decision__copy"><p class="mail-decision__title">Répondre à l\'offre</p><p class="mail-decision__hint">Vous pouvez accepter, négocier le montant ou refuser. L\'offre disparaît de la messagerie après votre réponse.</p></div>' +
              '<div class="mail-decision__buttons">' +
                '<button type="button" class="mail-btn mail-btn--ghost" data-action="reject-incoming-offer" data-id="' + o.id + '">Refuser</button>' +
                '<button type="button" class="mail-btn" data-action="offer-negotiate" data-id="' + o.id + '">Négocier</button>' +
                '<button type="button" class="mail-btn mail-btn--primary" data-action="accept-incoming-offer" data-id="' + o.id + '"><i data-lucide="check"></i> Accepter</button>' +
              '</div>' +
            '</div>' +
          '</div></div></section>';
      }
      if (m.kind === 'request') {
        const p = m.player;
        const r = m.request;
        const roleLabel = p ? ((E.SQUAD_ROLES.find(x => x.key === p.squadRole) || {}).label || 'Rotation') : '';
        const comps = p ? E.moraleComponents(state, p) : null;
        const ask = r.kind === 'salary' && p ? E.wageDemandFor(state, p) : 0;
        return '<section class="mail-reader">' +
          '<div class="mail-reader__bar">' +
            '<button type="button" class="mail-iconbtn mail-back" data-action="mail-back" title="Retour à la boîte"><i data-lucide="arrow-left"></i></button>' +
            '<span class="mail-reader__crumb">Demande du vestiaire</span>' +
            '<div class="mail-reader__tools"><button type="button" class="mail-iconbtn" data-action="open-player" data-pid="' + (p ? p.id : '') + '" data-context="squad" title="Voir le joueur"><i data-lucide="user-round"></i></button></div>' +
          '</div>' +
          '<div class="mail-reader__scroll"><div class="mail-reader__content">' +
            '<div class="mail-subjectrow"><h2 class="mail-subject">' + esc(m.subject) + '</h2><div class="mail-subjectrow__tags">' +
              '<span class="mail-slot-chip mail-type--board"><i data-lucide="message-circle"></i> ' + (r.kind === 'salary' ? 'Salaire' : 'Temps de jeu') + '</span></div></div>' +
            '<div class="mail-senderrow"><span class="mail-avatar mail-avatar--md mail-type--board"><i data-lucide="message-circle"></i></span>' +
              '<div class="mail-senderrow__main"><p class="mail-senderrow__name">Vestiaire</p><p class="mail-senderrow__meta">Reçue le ' + E.fmtDateLong(m.date) + '</p></div>' +
              '<span class="mail-senderrow__sector">Demande</span>' +
            '</div>' +
            '<div class="rounded-xl border border-slate-200 p-3 mt-3">' +
              '<div class="flex items-center gap-3">' +
                (p ? ovrBadge(p.overall) : '') +
                '<div class="min-w-0 flex-1"><p class="text-[13px] font-bold text-slate-900 truncate">' + esc(p ? p.name : 'Joueur') + '</p>' +
                  '<p class="text-[9px] text-slate-500">' + esc(roleLabel) + ' · moral ' + (p ? Math.round(p.morale) : 0) + ' % · ' + (p ? p.apps : 0) + ' matchs</p></div>' +
                '<span class="chip-stat bg-slate-100 text-slate-700">' + (r.kind === 'salary' ? money(ask) + ' / sem' : 'Temps de jeu') + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="mail-body"><p>' + esc(m.body || '') + '</p></div>' +
            (comps ? '<div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5 text-[9px] text-slate-600">' +
              'Minutes : <b>' + Math.round(comps.share * 100) + ' %</b> · Forme : <b>' + (comps.form >= 0 ? '+' : '') + comps.form + '</b> · Salaire : <b>' + (comps.salary >= 0 ? '+' : '') + comps.salary + '</b> · Résultats : <b>' + (comps.results >= 0 ? '+' : '') + comps.results + '</b>' +
            '</div>' : '') +
            '<div class="mail-decision">' +
              '<div class="mail-decision__copy"><p class="mail-decision__title">Répondre à la demande</p><p class="mail-decision__hint">Accepter améliore la morale' + (r.kind === 'salary' ? ' mais augmente la masse salariale.' : ' et promet plus de temps de jeu.') + ' Refuser la fait baisser.</p></div>' +
              '<div class="mail-decision__buttons">' +
                '<button type="button" class="mail-btn mail-btn--ghost" data-action="request-refuse" data-id="' + r.id + '">Refuser</button>' +
                '<button type="button" class="mail-btn mail-btn--primary" data-action="request-accept" data-id="' + r.id + '"><i data-lucide="check"></i> Accepter</button>' +
              '</div>' +
            '</div>' +
          '</div></div></section>';
      }
      if (m.kind === 'news') {
        return '<section class="mail-reader">' +
          '<div class="mail-reader__bar">' +
            '<button type="button" class="mail-iconbtn mail-back" data-action="mail-back" title="Retour à la boîte"><i data-lucide="arrow-left"></i></button>' +
            '<span class="mail-reader__crumb">' + esc(m.type.label) + '</span>' +
            '<div class="mail-reader__tools">' +
              '<button type="button" class="mail-iconbtn mail-iconbtn--danger" data-action="mail-delete" data-id="' + m.id + '" title="Supprimer le message"><i data-lucide="trash-2"></i></button>' +
            '</div>' +
          '</div>' +
          '<div class="mail-reader__scroll"><div class="mail-reader__content">' +
            '<div class="mail-subjectrow"><h2 class="mail-subject">' + esc(m.subject) + '</h2><div class="mail-subjectrow__tags"><span class="mail-slot-chip ' + m.type.cls + '"><i data-lucide="' + m.type.icon + '"></i> ' + esc(m.type.label) + '</span></div></div>' +
            '<div class="mail-senderrow"><span class="mail-avatar mail-avatar--md ' + m.type.cls + '"><i data-lucide="' + m.type.icon + '"></i></span>' +
              '<div class="mail-senderrow__main"><p class="mail-senderrow__name">' + esc(m.type.label) + '<span class="mail-senderrow__mail">&lt;club@eurofootmanager.app&gt;</span></p>' +
                '<p class="mail-senderrow__meta">À : moi <span>·</span> ' + E.fmtDateLong(m.date) + '</p></div>' +
              '<span class="mail-senderrow__sector">' + esc(m.type.label) + '</span>' +
            '</div>' +
            '<div class="mail-body"><p>' + esc(m.body || '') + '</p></div>' +
            (m.pid ? '<div class="mail-decision"><div class="mail-decision__buttons"><button type="button" class="mail-btn mail-btn--primary" data-action="open-player" data-pid="' + m.pid + '" data-context="squad"><i data-lucide="user-round"></i> Voir le joueur</button></div></div>' : '') +
          '</div></div></section>';
      }
      const offer = (state.sponsorOffers || []).find(o => o.id === m.offerId);
      const slot = sponsorSlot(m.slot || (offer && offer.slot));
      const years = Number(m.years || (offer && offer.years) || 2);
      const payType = Number(m.payType != null ? m.payType : (offer && offer.payType) || 0);
      const value = Number(m.value != null ? m.value : (offer && offer.value) || m.signing || 0);
      const perPeriod = payType === 2 ? Math.round(value / 12) : value;
      const total = payType === 0 ? value : value * years;
      const currentForSlot = (state.sponsors || {})[slot.id] || null;
      const canSign = m.status === 'pending' && !!offer && !currentForSlot;

      let banner = '';
      if (m.status === 'accepted') {
        const signedSponsor = currentForSlot && currentForSlot.name === m.from ? currentForSlot : null;
        const until = (signedSponsor && signedSponsor.until) || m.until || (offer && offer.until) || state.season + years;
        banner = '<div class="mail-banner mail-banner--ok"><i data-lucide="badge-check"></i><div><b>Contrat signé</b><span>' + esc(m.from) + ' est votre ' + esc(slot.offerText) + ' jusqu\'en ' + until + '.</span></div><button type="button" class="mail-banner__link" data-action="nav" data-view="finances">Voir en finances</button></div>';
      } else if (m.status === 'refused') {
        banner = '<div class="mail-banner"><i data-lucide="x-circle"></i><div><b>Offre refusée</b><span>Vous avez refusé cette proposition de partenariat.</span></div></div>';
      } else if (m.status === 'expired') {
        banner = '<div class="mail-banner"><i data-lucide="clock"></i><div><b>Offre expirée</b><span>Cette proposition n\'est plus disponible.</span></div></div>';
      } else if (m.status === 'closed') {
        banner = '<div class="mail-banner"><i data-lucide="archive"></i><div><b>Conversation clôturée</b><span>Un autre sponsor a été signé pour cet emplacement.</span></div></div>';
      } else if (m.status === 'pending' && !offer) {
        banner = '<div class="mail-banner mail-banner--warn"><i data-lucide="clock"></i><div><b>Offre plus disponible</b><span>Cette proposition a expiré ou a été retirée.</span></div></div>';
      } else if (m.status === 'pending' && currentForSlot) {
        banner = '<div class="mail-banner mail-banner--warn"><i data-lucide="handshake"></i><div><b>Emplacement déjà pourvu</b><span>' + esc(currentForSlot.name) + ' occupe déjà le poste de ' + esc(slot.label.toLowerCase()) + '.</span></div></div>';
      }

      const actions = canSign
        ? '<div class="mail-decision">' +
            '<div class="mail-decision__copy"><p class="mail-decision__title">Répondre à l\'offre</p><p class="mail-decision__hint">En acceptant, le contrat démarre immédiatement pour l\'emplacement ' + esc(slot.label) + '. Les offres des autres emplacements restent disponibles.</p></div>' +
            '<div class="mail-decision__buttons"><button type="button" class="mail-btn mail-btn--ghost" data-action="mail-refuse" data-id="' + m.id + '">Refuser</button><button type="button" class="mail-btn mail-btn--primary" data-action="mail-accept" data-id="' + m.id + '"><i data-lucide="check"></i> Accepter l\'offre</button></div>' +
          '</div>'
        : '';

      return '<section class="mail-reader">' +
        '<div class="mail-reader__bar">' +
          '<button type="button" class="mail-iconbtn mail-back" data-action="mail-back" title="Retour à la boîte"><i data-lucide="arrow-left"></i></button>' +
          '<span class="mail-reader__crumb">Boîte de réception</span>' +
          '<div class="mail-reader__tools">' +
            '<button type="button" class="mail-iconbtn" data-action="mail-unread" data-id="' + m.id + '" title="Marquer comme non lu"' + (m.read ? '' : ' disabled') + '><i data-lucide="mail"></i></button>' +
            '<button type="button" class="mail-iconbtn mail-iconbtn--danger" data-action="mail-delete" data-id="' + m.id + '" title="Supprimer le message"><i data-lucide="trash-2"></i></button>' +
            '<button type="button" class="mail-iconbtn" data-action="nav" data-view="finances" title="Finances"><i data-lucide="wallet"></i></button>' +
          '</div>' +
        '</div>' +
        '<div class="mail-reader__scroll"><div class="mail-reader__content">' +
          '<div class="mail-subjectrow"><h2 class="mail-subject">' + esc(m.subject) + '</h2><div class="mail-subjectrow__tags"><span class="mail-slot-chip"><i data-lucide="' + slot.icon + '"></i> ' + esc(slot.label) + '</span><span class="mail-label mail-label--' + m.status + '">' + mailStatusLabel(m.status) + '</span></div></div>' +
          '<div class="mail-senderrow">' + mailAvatar(m, 'md') +
            '<div class="mail-senderrow__main"><p class="mail-senderrow__name">' + esc(m.from) + '<span class="mail-senderrow__mail">&lt;' + esc(mailAddress(m)) + '&gt;</span></p>' +
              '<p class="mail-senderrow__meta">À : moi <span>·</span> ' + E.fmtDateLong(m.date) + '</p></div>' +
            '<span class="mail-senderrow__sector">' + esc(m.sector || 'Sponsor') + '</span>' +
          '</div>' +
          banner +
          '<div class="mail-body">' +
            '<p>Bonjour,</p>' +
            '<p>' + esc(m.body || '') + '</p>' +
            '<p>Vous trouverez le détail de notre proposition ci-dessous. Nous restons disponibles pour en discuter.</p>' +
            '<p class="mail-signature">Cordialement,<br><b>' + esc(m.from) + '</b><br>' + esc(m.sector || 'Direction des partenariats') + '</p>' +
          '</div>' +
          '<div class="mail-offer">' +
            '<div class="mail-offer__head"><p>Conditions de l\'offre</p><span>' + esc(slot.label) + '</span></div>' +
            '<div class="mail-offer__grid">' +
              '<div class="mail-offer__cell mail-offer__cell--strong"><span>Durée du contrat</span><b>' + mailYears(years) + '</b></div>' +
              '<div class="mail-offer__cell"><span>Mode de paiement</span><b>' + esc(E.sponsorPayLabel(payType)) + '</b></div>' +
              '<div class="mail-offer__cell"><span>' + (payType === 2 ? 'Montant mensuel' : payType === 1 ? 'Montant annuel' : 'Montant immédiat') + '</span><b class="mail-offer__green">+' + money(perPeriod) + '</b></div>' +
              '<div class="mail-offer__cell"><span>Total sur la durée</span><b>' + money(total) + '</b></div>' +
            '</div>' +
            '<p class="mail-offer__note">' + (payType === 2
              ? 'Le montant est versé chaque mois pendant toute la durée du contrat.'
              : payType === 1
                ? 'Le montant est versé à la signature puis au début de chaque saison.'
                : 'Le montant est versé en une seule fois à la signature, au prorata de la saison en cours.') + '</p>' +
          '</div>' +
          actions +
        '</div></div>' +
      '</section>';
    };

    view.innerHTML =
      '<div class="mail-app' + (isReading ? ' is-reading' : '') + '">' +
        topbar +
        '<div class="mail-shell' + (isReading ? ' is-reading' : '') + '">' +
          rail + listPane + (selected ? readerFor(selected) : placeholder) +
        '</div>' +
      '</div>';
    refreshIcons();
  }

  /* ── Finances ───────────────────────────────────────────── */
  function renderFinances() {
    const club = clubOf(state.clubId);
    const squad = E.squadOf(state);
    const wages = E.wageBill(state);
    const wageBudget = E.ensureWageBudget(state);
    const value = squad.reduce((a, p) => a + p.value, 0);
    const ticketPrice = state.ticketPrice || club.ticket;
    const attend = E.projectedAttendance(state);
    const gate = E.projectedGate(state);
    const sponsorIncome = E.sponsorMatchIncome(state);
    const sponsorMonthly = Object.values(state.sponsors || {}).filter(Boolean)
      .reduce((sum, s) => sum + (Number(s.payType) === 2 ? Math.round((Number(s.value) || 0) / 12) : 0), 0);
    const monthlyTv = E.monthlyTvIncome(state);
    const monthlyMerch = E.monthlyMerchIncome(state);
    const monthlyIncome = monthlyTv + monthlyMerch + sponsorMonthly;
    const tx = state.transactions.slice(0, 24);

    const txRows = tx.length ? tx.map(t => {
      const positive = t.amount >= 0;
      return '<div class="flex items-center gap-2.5 py-2 border-b border-slate-100 last:border-0">' +
        '<span class="w-7 h-7 rounded-lg grid place-items-center ' + (positive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600') + '"><i data-lucide="' + (t.icon || 'euro') + '" class="w-3.5 h-3.5"></i></span>' +
        '<div class="min-w-0 flex-1"><p class="text-[10.5px] font-semibold text-slate-800 truncate">' + esc(t.label) + '</p><p class="text-[8px] text-slate-400">Journée ' + t.round + '</p></div>' +
        '<span class="text-[11px] font-bold tabular-nums ' + (positive ? 'text-emerald-600' : 'text-rose-600') + '">' + (positive ? '+' : '') + money(t.amount) + '</span>' +
      '</div>';
    }).join('') : '<p class="text-[11px] text-slate-500 py-3">Aucune opération pour le moment. Jouez un match pour générer des revenus.</p>';

    const sponsorSection = (() => {
      const slots = sponsorSlots();
      const sponsors = state.sponsors || {};
      const pendingOffers = state.sponsorOffers || [];
      const active = slots.map(slot => ({ slot, sponsor: sponsors[slot.id] })).filter(item => item.sponsor);
      const totalMatch = active.reduce((sum, item) => sum + (Number(item.sponsor.match) || 0), 0);
      const totalMonthly = active.reduce((sum, item) => sum + (Number(item.sponsor.payType) === 2 ? Math.round((Number(item.sponsor.value) || 0) / 12) : 0), 0);
      const totalAnnual = active.reduce((sum, item) => sum + (Number(item.sponsor.payType) === 1 ? (Number(item.sponsor.value) || 0) : 0), 0);
      return '<div class="mb-4">' +
        '<div class="flex flex-wrap items-center justify-between gap-2 mb-2">' +
          '<p class="text-[10px] font-bold uppercase tracking-[.14em] text-slate-700">Sponsors</p>' +
          '<div class="flex flex-wrap items-center gap-1.5">' +
            '<span class="chip-stat bg-white/70 text-slate-700">' + active.length + ' / ' + slots.length + ' actifs</span>' +
            (totalMatch ? '<span class="chip-stat bg-emerald-50 text-emerald-700">+' + money(totalMatch) + ' / match</span>' : '') +
            (totalMonthly ? '<span class="chip-stat bg-emerald-50 text-emerald-700">+' + money(totalMonthly) + ' / mois</span>' : '') +
            (totalAnnual ? '<span class="chip-stat bg-emerald-50 text-emerald-700">+' + money(totalAnnual) + ' / saison</span>' : '') +
            '<button type="button" data-action="nav" data-view="mail" class="chip-stat bg-slate-900 text-white hover:bg-slate-800">' + (pendingOffers.length ? pendingOffers.length + ' offre' + (pendingOffers.length > 1 ? 's' : '') + ' en messagerie' : 'Messagerie') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="grid grid-cols-2 lg:grid-cols-4 gap-2">' +
          slots.map(slot => {
            const sponsor = sponsors[slot.id];
            const offers = pendingOffers.filter(offer => offer.slot === slot.id).length;
            if (sponsor) {
              const payType = Number(sponsor.payType);
              const value = Number(sponsor.value) || 0;
              const amount = payType === 2
                ? '+' + money(Math.round(value / 12)) + ' / mois'
                : payType === 1
                  ? '+' + money(value) + ' / saison'
                  : sponsor.match
                    ? '+' + money(sponsor.match) + ' / match'
                    : '+' + money(Number(sponsor.signing) || value);
              const mode = payType === 2 ? 'Mensuel' : payType === 1 ? 'Annuel' : payType === 0 ? 'Immédiat' : '';
              return '<div class="sponsor-offer sponsor-slot-card">' +
                '<div class="flex items-center gap-2">' + sponsorLogo(sponsor, 'sm') + '<div class="min-w-0 flex-1"><p class="sponsor-slot-card__slot">' + esc(slot.label) + '</p><p class="sponsor-slot-card__name">' + esc(sponsor.name) + '</p></div></div>' +
                '<div class="sponsor-slot-card__meta"><span>Jusqu\'en ' + (sponsor.until || state.season + 1) + (mode ? ' · ' + mode : '') + '</span><b>' + amount + '</b></div>' +
              '</div>';
            }
            return '<div class="sponsor-slot-card sponsor-slot-card--empty">' +
              '<div class="flex items-center gap-2"><span class="sponsor-slot-card__icon"><i data-lucide="' + slot.icon + '"></i></span><div class="min-w-0 flex-1"><p class="sponsor-slot-card__slot">' + esc(slot.label) + '</p><p class="sponsor-slot-card__name">Emplacement libre</p></div></div>' +
              '<div class="sponsor-slot-card__meta"><span>' + (offers ? offers + ' offre' + (offers > 1 ? 's' : '') + ' en messagerie' : 'Aucune offre') + '</span>' + (offers ? '<button type="button" data-action="nav" data-view="mail" class="sponsor-slot-card__link">Voir <i data-lucide="arrow-right"></i></button>' : '<button type="button" data-action="find-sponsor" data-slot="' + slot.id + '" class="sponsor-slot-card__link">Chercher <i data-lucide="search"></i></button>') + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
    })();

    const ticketPanel = '<div class="panel"><div class="panel-head"><div><p class="panel-title">Prix des billets</p><p class="panel-sub">Ajustez le tarif et la fréquentation</p></div><span class="chip-stat bg-slate-100 text-slate-600">' + ticketPrice + ' €</span></div><div class="p-4">' +
      '<div class="flex items-center gap-2"><input id="ticket-price-input" type="number" min="5" max="200" step="1" value="' + ticketPrice + '" class="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[12px] font-bold text-slate-900 outline-none focus:border-slate-400"><span class="text-[10px] text-slate-500">€ / place</span><button type="button" data-action="set-ticket-price" class="ml-auto rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2 text-[9.5px] font-bold text-white">Appliquer</button></div>' +
      '<div class="mt-3 grid grid-cols-2 gap-2"><div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[8px] uppercase tracking-wider text-slate-500">Affluence estimée</p><p class="text-[13px] font-bold text-slate-900 mt-0.5">' + attend.toLocaleString('fr-FR') + '</p></div><div class="rounded-lg bg-emerald-50 p-2.5"><p class="text-[8px] uppercase tracking-wider text-emerald-700">Recette estimée</p><p class="text-[13px] font-bold text-emerald-700 mt-0.5">' + money(gate) + '</p></div></div>' +
      '<p class="mt-2 text-[8.5px] text-slate-400">Un prix trop élevé fait baisser la fréquentation. Prix de référence : ' + club.ticket + ' €.</p></div></div>';

    const loan = E.ensureBankLoan(state);
    const loanLimit = E.loanLimit(state);
    const bankPanel = '<div class="panel"><div class="panel-head"><div><p class="panel-title">Prêt bancaire</p><p class="panel-sub">Trésorerie immédiate, remboursement mensuel</p></div>' +
      '<span class="ml-auto chip-stat ' + (loan ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600') + '">' + (loan ? 'En cours' : 'Aucun prêt') + '</span></div>' +
      '<div class="p-4">' +
        (loan
          ? '<div class="flex items-end justify-between gap-2"><div><p class="text-[8px] font-bold uppercase tracking-wider text-slate-400">Capital emprunté</p><p class="text-[22px] font-bold text-slate-900 leading-none mt-0.5">' + money(loan.amount) + '</p></div><span class="chip-stat bg-amber-50 text-amber-700">' + (Math.round(Number(loan.interest) * 1000) / 10) + ' %</span></div>' +
            '<div class="mt-3 space-y-1.5 text-[9.5px] text-slate-500">' +
              '<div class="flex justify-between"><span>Mensualité</span><span class="font-semibold text-rose-600">-' + money(loan.monthly) + '</span></div>' +
              '<div class="flex justify-between"><span>Reste à rembourser</span><span class="font-semibold text-slate-800">' + money(E.loanRemaining(loan)) + '</span></div>' +
              '<div class="flex justify-between"><span>Échéance</span><span class="font-semibold text-slate-800">' + E.fmtDateShort(loan.expDate) + '</span></div>' +
            '</div>' +
            '<div class="mt-2">' + bar(100 - Math.round(E.loanRemaining(loan) / Math.max(1, E.loanTotalDue(loan)) * 100), 'bar--amber') + '</div>' +
            '<button type="button" data-action="repay-bank-loan" class="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-[9.5px] font-bold text-slate-700 hover:bg-slate-50">Rembourser par anticipation</button>'
          : '<p class="text-[9.5px] text-slate-500 leading-relaxed">La banque peut vous prêter jusqu\'à <b class="text-slate-800">' + money(loanLimit) + '</b>. Le taux dépend du montant et de la durée : plus le prêt est gros et long, plus il coûte cher.</p>' +
            '<button type="button" data-action="open-bank-loan" class="mt-3 w-full rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2.5 text-[9.5px] font-bold text-white">Demander un prêt</button>') +
      '</div></div>';

    $('#view-finances').innerHTML =
      '<div class="grid grid-cols-2 xl:grid-cols-5 gap-2.5 mb-4">' +
        financeTile('Budget disponible', money(state.budget), 'Trésorerie du club', 'wallet', 'emerald') +
        financeTile('Masse salariale', money(wages), 'sur ' + money(wageBudget) + ' autorisés', 'users', 'amber') +
        financeTile('Valeur de l\'effectif', money(value), squad.length + ' joueurs sous contrat', 'trending-up', 'blue') +
        financeTile('Revenus mensuels', money(monthlyIncome), 'TV + merchandising', 'calendar-clock', 'sky') +
        financeTile('Recette domicile', money(gate), attend.toLocaleString('fr-FR') + ' spectateurs', 'ticket', 'violet') +
      '</div>' +
      sponsorSection +
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">Compte de résultat</p><p class="panel-sub">Les dernières opérations du club</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + state.transactions.length + ' écritures</span></div><div class="px-4 py-2 max-h-[520px] overflow-y-auto">' + txRows + '</div></div>' +
        '<div class="space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Budget transferts</p></div></div><div class="p-4"><p class="text-[26px] font-bold text-slate-900 leading-none">' + money(state.budget) + '</p><p class="text-[9.5px] text-slate-500 mt-1">Disponible immédiatement</p><div class="mt-3">' + bar(Math.min(100, state.budget / 20000000 * 100), 'bar--emerald') + '</div><div class="mt-3 space-y-1.5 text-[9.5px] text-slate-500"><div class="flex justify-between"><span>Salaires / semaine</span><span class="font-semibold text-slate-800">' + money(wages) + ' / ' + money(wageBudget) + '</span></div><div class="flex justify-between"><span>Sponsors / match</span><span class="font-semibold text-emerald-600">+' + money(105000 + club.rating * 2600 + sponsorIncome) + '</span></div><div class="flex justify-between"><span>Billetterie / match</span><span class="font-semibold text-emerald-600">+' + money(gate) + '</span></div><div class="flex justify-between"><span>Droits TV / mois</span><span class="font-semibold text-emerald-600">+' + money(monthlyTv) + '</span></div><div class="flex justify-between"><span>Merchandising / mois</span><span class="font-semibold text-emerald-600">+' + money(monthlyMerch) + '</span></div><div class="flex justify-between"><span>Staff / mois</span><span class="font-semibold text-rose-600">-' + money(E.staffWageMonthly(state)) + '</span></div></div></div></div>' +
          ticketPanel +
          bankPanel +
          '<div class="panel p-4"><div class="flex items-center gap-2"><i data-lucide="info" class="w-4 h-4 text-slate-400"></i><p class="text-[10px] font-semibold text-slate-700">Comment gagner de l\'argent ?</p></div><p class="text-[9.5px] text-slate-500 mt-1.5 leading-relaxed">Les matchs à domicile rapportent la billetterie. Les sponsors versent une somme à chaque journée. Vendez des joueurs ou montez au classement pour décrocher de grosses primes de fin de saison.</p></div>' +
        '</div>' +
      '</div>';
  }

  function financeTile(label, value, sub, icon, color) {
    const colors = { emerald: 'text-emerald-700 bg-emerald-50', amber: 'text-amber-700 bg-amber-50', blue: 'text-blue-700 bg-blue-50', violet: 'text-violet-700 bg-violet-50', sky: 'text-sky-700 bg-sky-50' };
    return '<div class="panel p-3.5"><div class="flex items-start gap-2.5"><span class="w-8 h-8 rounded-lg grid place-items-center ' + colors[color] + '"><i data-lucide="' + icon + '" class="w-4 h-4"></i></span><div class="min-w-0"><p class="text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">' + label + '</p><p class="text-[15px] font-bold text-slate-900 mt-0.5 tabular-nums truncate">' + value + '</p><p class="text-[8.5px] text-slate-400 mt-0.5">' + sub + '</p></div></div></div>';
  }

  /* ── Entraînement ───────────────────────────────────────── */
  function setIndividualTraining(pid, focus) {
    const p = E.playerById(state, pid);
    if (!p || p.clubId !== state.clubId) return;
    state.training.plans = state.training.plans || {};
    if (focus === 'none') {
      delete state.training.plans[pid];
      save();
      renderCurrent();
      return;
    }
    if (!E.INDIVIDUAL_FOCUS[focus]) return;
    const others = Object.keys(state.training.plans).filter(id => id !== pid);
    if (others.length >= 5) {
      toast('5 plans individuels maximum. Retirez un plan avant d\'en ajouter un autre.', 'warn');
      renderCurrent();
      return;
    }
    state.training.plans[pid] = focus;
    save();
    renderCurrent();
    toast(p.name + ' : plan ' + E.INDIVIDUAL_FOCUS[focus].label + '.');
  }

  function renderEntrainementLegacy() {
    const used = state.training.usedRound === state.round;
    const squad = E.squadOf(state).slice().sort((a, b) => a.fitness - b.fitness);
    const focuses = Object.keys(E.TRAINING_FOCUS);
    const f = E.TRAINING_FOCUS[state.training.focus] || E.TRAINING_FOCUS.attaque;

    const focusCards = focuses.map(key => {
      const item = E.TRAINING_FOCUS[key];
      const on = state.training.focus === key;
      return '<button type="button" data-action="set-training-focus" data-focus="' + key + '" class="rounded-xl border p-3 text-left transition ' + (on ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white hover:bg-slate-50') + '"><div class="flex items-center gap-2"><span class="w-7 h-7 rounded-lg grid place-items-center ' + (on ? 'bg-white/10 text-amber-300' : 'bg-slate-100 text-slate-500') + '"><i data-lucide="' + item.icon + '" class="w-3.5 h-3.5"></i></span><span class="text-[11px] font-bold">' + item.label + '</span></div><p class="text-[8.5px] mt-1.5 ' + (on ? 'text-slate-300' : 'text-slate-500') + '">' + item.desc + '</p></button>';
    }).join('');

    const intensities = [['leger', 'Léger', 'Récupération'], ['normal', 'Normal', 'Progression'], ['intense', 'Intense', 'Risque de fatigue']];

    const conditionRows = squad.slice(0, 12).map(p => '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' + ovrBadge(p.overall) + '<div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><p class="text-[10px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</p><span class="text-[9px] font-bold tabular-nums ' + (p.fitness >= 75 ? 'text-emerald-600' : p.fitness >= 55 ? 'text-amber-600' : 'text-rose-600') + '">' + p.fitness + '%</span></div><div class="mt-1">' + bar(p.fitness, p.fitness >= 75 ? 'bar--emerald' : p.fitness >= 55 ? 'bar--amber' : 'bar--rose') + '</div></div>' + (E.isInjured(state, p) ? '<span class="text-[7.5px] font-bold text-rose-600">BLESSÉ · ' + E.injuryDurationText(E.injuryDaysLeft(state, p)) + '</span>' : '') + '</div>').join('');

    const planFocuses = [['none', 'Aucun']].concat(Object.keys(E.INDIVIDUAL_FOCUS).map(key => [key, E.INDIVIDUAL_FOCUS[key].label]));
    const plans = state.training.plans || {};
    const planPlayers = E.squadOf(state).slice().sort((a, b) => b.overall - a.overall);
    const planRows = planPlayers.map(p => {
      const current = plans[p.id] || 'none';
      return '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' + ovrBadge(p.overall) + posBadge(p.pos) +
        '<span class="min-w-0 flex-1"><span class="block text-[10px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</span><span class="block text-[8px] text-slate-400">' + D.ROLE_NAMES[p.pos] + ' · ' + p.age + ' ans</span></span>' +
        '<span class="w-[130px]">' + dropdownHTML({ id: 'plan-' + p.id, value: current, options: planFocuses, compact: true, data: 'data-plan-pid="' + p.id + '"' }) + '</span>' +
      '</div>';
    }).join('');
    const plansCount = Object.keys(plans).length;

    const individualPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Plans individuels</p><p class="panel-sub">Travail spécifique · 5 joueurs maximum</p></div><span class="ml-auto chip-stat ' + (plansCount >= 5 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600') + '">' + plansCount + ' / 5</span></div>' +
        '<div class="p-2 max-h-[430px] overflow-y-auto">' + (planRows || '<p class="p-3 text-[10px] text-slate-500">Aucun joueur.</p>') + '</div>' +
        '<div class="px-4 pb-3 text-[8.5px] text-slate-400">Les plans ajoutent de la forme et du moral pour le prochain match. La progression permanente est mensuelle : elle dépend du staff et des 22 installations.</div>' +
      '</div>';

    $('#view-entrainement').innerHTML =
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Programme de la semaine</p><p class="panel-sub">Choisissez un axe de travail prioritaire</p></div><span class="ml-auto chip-stat ' + (used ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700') + '">' + (used ? 'Séance effectuée' : 'Séance disponible') + '</span></div><div class="p-3 grid grid-cols-2 md:grid-cols-3 gap-2">' + focusCards + '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Intensité</p><p class="panel-sub">Plus intense = plus de progrès, mais plus de fatigue</p></div></div><div class="p-3"><div class="seg">' + intensities.map(i => '<button type="button" data-action="set-training-intensity" data-intensity="' + i[0] + '" class="' + (state.training.intensity === i[0] ? 'is-on' : '') + '">' + i[1] + '</button>').join('') + '</div><div class="mt-3 flex flex-wrap items-center justify-between gap-2"><p class="text-[10px] text-slate-500">Focus : <b class="text-slate-800">' + f.label + '</b> · ' + (state.training.intensity === 'intense' ? '+2 attributs, fatigue élevée' : state.training.intensity === 'leger' ? '+1 attribut, récupération douce' : '+1 attribut, fatigue modérée') + '</p><button type="button" data-action="train" class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white transition ' + (used ? 'opacity-50 cursor-not-allowed' : '') + '"><i data-lucide="play" class="w-3.5 h-3.5"></i> ' + (used ? 'Séance déjà faite' : 'Lancer la séance') + '</button></div></div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Condition physique</p><p class="panel-sub">Les joueurs les plus entamés</p></div></div><div class="px-4 py-2">' + conditionRows + '</div></div>' +
          individualPanel +
        '</div>' +
        '<div class="space-y-4">' +
          '<div class="panel p-4"><div class="flex items-center gap-2"><i data-lucide="lightbulb" class="w-4 h-4 text-amber-500"></i><p class="text-[10px] font-semibold text-slate-800">Conseil du préparateur</p></div><p class="text-[9.5px] text-slate-500 mt-1.5 leading-relaxed">Faites tourner votre effectif : un joueur à moins de 60 % de condition perd en efficacité le jour du match. Le terrain d\'entraînement (niv. ' + E.structureLevel(state, 'club_pitch') + ' / ' + E.MAX_STRUCTURE_LEVEL + ') accélère la progression mensuelle. Les jeunes s\'entraînent avec le terrain de l\'académie (niv. ' + E.structureLevel(state, 'academy_pitch') + ').</p></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Progression</p></div></div><div class="p-4 space-y-3">' + statLine('Séances effectuées', state.training.sessions, 'bar--emerald') + statLine('Terrain d\'entraînement', E.structureLevel(state, 'club_pitch') + ' / ' + E.MAX_STRUCTURE_LEVEL, 'bar--amber') + '<p class="text-[9px] text-slate-500">Bilan du groupe : ' + Math.round(squad.reduce((a, p) => a + p.overall, 0) / Math.max(1, squad.length)) + ' OVR moyen · ' + Math.round(squad.reduce((a, p) => a + p.fitness, 0) / Math.max(1, squad.length)) + ' % de condition.</p></div></div>' +
        '</div>' +
      '</div>';
  }

  /* ── Réseaux sociaux & presse ───────────────────────────── */
  function renderSocial() {
    const social = E.ensureSocial(state);
    const mood = social.fanMood;
    const moodTone = mood >= 70 ? 'emerald' : mood >= 45 ? 'amber' : 'rose';
    const moodClass = { emerald: 'text-emerald-600', amber: 'text-amber-600', rose: 'text-rose-600' }[moodTone];
    const moodBar = { emerald: 'bar--emerald', amber: 'bar--amber', rose: 'bar--rose' }[moodTone];
    const q = social.question;
    const canOpen = !q && (state.round || 0) - (social.lastPressRound || -1) >= 3;

    const pressPanel = q
      ? '<div class="panel mb-4 border-2 border-indigo-200"><div class="panel-head"><div><p class="panel-title">Conférence de presse</p><p class="panel-sub">Votre réponse a un impact</p></div><span class="chip-stat bg-indigo-50 text-indigo-700">Presse</span></div>' +
          '<div class="p-4"><p class="text-[12px] font-semibold text-slate-900 leading-snug">' + esc(q.q) + '</p>' +
            '<div class="mt-3 space-y-1.5">' + q.answers.map((a, i) => '<button type="button" data-action="press-answer" data-index="' + i + '" class="w-full rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2.5 text-left text-[10px] font-semibold text-slate-800">' + esc(a.text) + '</button>').join('') + '</div>' +
          '</div></div>'
      : '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">Conférence de presse</p><p class="panel-sub">Prochaine prise de parole</p></div></div><div class="p-4 text-[9.5px] text-slate-500">' +
          (canOpen ? 'La presse vous attend. <button type="button" data-action="press-open" class="ml-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-[9px] font-bold text-white">Ouvrir la conférence</button>' : 'Une conférence est proposée tous les 3 matchs. Continuez à jouer.') +
        '</div></div>';

    const posts = social.posts.length
      ? social.posts.map(p => '<div class="flex items-start gap-2.5 py-2.5 border-b border-slate-100 last:border-0">' +
          '<span class="w-8 h-8 rounded-full grid place-items-center shrink-0 ' + (p.tone === 'good' ? 'bg-emerald-50 text-emerald-700' : p.tone === 'bad' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600') + '"><i data-lucide="' + (p.tone === 'bad' ? 'flame' : p.tone === 'good' ? 'sparkles' : 'message-circle') + '" class="w-3.5 h-3.5"></i></span>' +
          '<div class="min-w-0 flex-1"><p class="text-[10px] font-bold text-slate-900">' + esc(p.author) + ' <span class="font-normal text-slate-400">' + esc(p.handle) + '</span> <span class="font-normal text-slate-400">· ' + E.fmtDateShort(p.date) + '</span></p>' +
            '<p class="text-[10px] text-slate-700 mt-0.5 leading-snug">' + esc(p.text) + '</p>' +
            '<p class="text-[8px] text-slate-400 mt-1 flex items-center gap-1"><i data-lucide="heart" class="w-3 h-3"></i>' + p.likes + ' j\'aime</p></div>' +
        '</div>').join('')
      : '<p class="py-4 text-[10px] text-slate-500">Aucune publication pour le moment. Jouez un match pour lancer les débats.</p>';

    $('#view-social').innerHTML =
      '<div class="grid grid-cols-2 xl:grid-cols-4 gap-2.5 mb-4">' +
        '<div class="panel p-3.5 col-span-2"><div class="flex items-center justify-between"><p class="text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">Ambiance des supporters</p><b class="text-[16px] font-bold ' + moodClass + '">' + mood + ' %</b></div><div class="mt-2">' + bar(mood, moodBar) + '</div><p class="text-[8px] text-slate-400 mt-1">' + (mood >= 70 ? 'La ferveur est là.' : mood >= 45 ? 'Les supporters attendent plus.' : 'La colère monte dans les tribunes.') + '</p></div>' +
        '<div class="panel p-3.5"><p class="text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">Publications</p><p class="text-[16px] font-bold text-slate-900 mt-0.5">' + social.posts.length + '</p><p class="text-[8px] text-slate-400">dans le fil</p></div>' +
        '<div class="panel p-3.5"><p class="text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">Dernière conférence</p><p class="text-[16px] font-bold text-slate-900 mt-0.5">' + (social.lastPressRound >= 0 ? 'J' + social.lastPressRound : '—') + '</p><p class="text-[8px] text-slate-400">tous les 3 matchs</p></div>' +
      '</div>' +
      pressPanel +
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Fil du club</p><p class="panel-sub">Supporters, presse et consultants</p></div><span class="chip-stat bg-slate-100 text-slate-600">' + social.posts.length + '</span></div><div class="px-4 py-1">' + posts + '</div></div>';
  }

  /* ── Carrière du manager ────────────────────────────────── */
  function renderCarriere() {
    const club = clubOf(state.clubId);
    const row = E.userRow(state) || { pos: 0, pts: 0 };
    if (state.nationalJob) ensureNationalData();
    const career = E.managerContractInfo(state) || { seasons: 2, endSeason: state.season + 1, seasonsLeft: 2, status: 'active', confidence: state.board, skill: 65 };
    const mc = E.ensureManagerCareer(state);
    const offers = E.pendingManagerOffers(state);
    const unemployed = career.status !== 'active';
    const conf = career.confidence;
    const confTone = conf >= 60 ? 'emerald' : conf >= 45 ? 'amber' : 'rose';
    const confBg = { emerald: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', rose: 'bg-rose-50 text-rose-700' }[confTone];
    const barTone = { emerald: 'bar--emerald', amber: 'bar--amber', rose: 'bar--rose' }[confTone];

    const statusLabel = {
      active: 'En poste', sacked: 'Limogé', resigned: 'Démissionnaire', expired: 'Fin de contrat'
    }[career.status] || career.status;

    const banner = unemployed
      ? '<div class="panel mb-4 border-2 border-amber-300"><div class="p-4">' +
          '<p class="text-[8px] font-bold uppercase tracking-[.16em] text-amber-700">' + esc(statusLabel) + '</p>' +
          '<h3 class="text-[17px] font-bold text-slate-900 mt-1">' + (career.status === 'sacked' ? 'Le conseil a mis fin à votre mission' : career.status === 'resigned' ? 'Vous avez quitté votre poste' : 'Votre contrat n\'a pas été renouvelé') + '</h3>' +
          '<p class="text-[10.5px] text-slate-600 mt-1">' + offers.length + ' club(s) vous proposent un contrat. Choisissez votre prochain banc pour reprendre la compétition.</p>' +
        '</div></div>'
      : '';

    const identity =
      '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">Votre contrat</p><p class="panel-sub">' + esc(state.manager) + ' · ' + esc(club ? club.name : '') + '</p></div>' +
        '<span class="chip-stat ' + (unemployed ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700') + '">' + esc(statusLabel) + '</span></div>' +
        '<div class="grid grid-cols-2 md:grid-cols-4 gap-2 p-3">' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Fin de contrat</p><p class="text-[13px] font-bold text-slate-900 mt-0.5">' + (unemployed ? '—' : 'Juin ' + career.endSeason) + '</p><p class="text-[8px] text-slate-400">' + (unemployed ? 'sans contrat' : career.seasonsLeft + ' saison' + (career.seasonsLeft > 1 ? 's' : '') + ' restante' + (career.seasonsLeft > 1 ? 's' : '')) + '</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Durée signée</p><p class="text-[13px] font-bold text-slate-900 mt-0.5">' + career.seasons + ' saison' + (career.seasons > 1 ? 's' : '') + '</p><p class="text-[8px] text-slate-400">depuis ' + (mc.startSeason || state.season) + '</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Réputation</p><p class="text-[13px] font-bold text-slate-900 mt-0.5">' + Math.round(career.skill) + '</p><p class="text-[8px] text-slate-400">niveau manager</p></div>' +
          '<div class="rounded-lg ' + confBg + ' p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider opacity-70">Confiance du conseil</p><p class="text-[13px] font-bold mt-0.5">' + conf + ' %</p><div class="mt-1">' + bar(conf, barTone) + '</div></div>' +
        '</div>' +
        '<div class="px-4 pb-3 text-[9px] text-slate-500">' + (conf <= 50 && !unemployed
          ? '<b class="text-rose-600">Avertissement :</b> sous 50 % de confiance, le conseil peut vous limoger au prochain avancement.'
          : conf < 60 ? 'Le conseil attend une réaction rapide.' : 'Le conseil soutient votre projet sportif.') + '</div>' +
      '</div>';

    const record = mc.record || { w: 0, d: 0, l: 0 };
    const seasonW = Number(state.stats && state.stats.wins) || 0;
    const seasonD = Number(state.stats && state.stats.draws) || 0;
    const seasonL = Number(state.stats && state.stats.losses) || 0;
    const honours = (state.history || []).filter(h => h && (h.pos === 1 || h.cup)).slice().reverse().slice(0, 8);
    const natName = state.managerNat || 'FR';
    const profilePanel =
      '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">Profil du manager</p><p class="panel-sub">Comme FootLord</p></div>' +
        '<span class="chip-stat bg-slate-100 text-slate-600">' + esc(natName) + '</span></div>' +
        '<div class="grid grid-cols-2 md:grid-cols-4 gap-2 p-3">' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Nom</p><p class="text-[12px] font-bold text-slate-900 mt-0.5 truncate">' + esc(state.manager) + '</p><p class="text-[8px] text-slate-400">' + (state.managerAge || 40) + ' ans</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Style</p><p class="text-[12px] font-bold text-slate-900 mt-0.5 capitalize">' + esc(state.managerStyle || 'équilibré') + '</p><p class="text-[8px] text-slate-400">préférence tactique</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Réputation</p><p class="text-[12px] font-bold text-slate-900 mt-0.5">' + Math.round(career.skill) + ' / 99</p><p class="text-[8px] text-slate-400">niveau manager</p></div>' +
          '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">Saisons</p><p class="text-[12px] font-bold text-slate-900 mt-0.5">' + Math.max(1, state.season - (mc.startSeason || state.season) + 1) + '</p><p class="text-[8px] text-slate-400">au club actuel</p></div>' +
        '</div>' +
      '</div>';

    const recordPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Bilan du manager</p><p class="panel-sub">Carrière et saison</p></div></div>' +
        '<div class="p-3">' +
          '<div class="grid grid-cols-3 gap-1.5 text-center">' +
            '<div class="rounded-lg bg-slate-50 py-2"><p class="text-[15px] font-bold text-emerald-600">' + (record.w + seasonW) + '</p><p class="text-[7px] font-semibold uppercase tracking-wider text-slate-400">Victoires</p></div>' +
            '<div class="rounded-lg bg-slate-50 py-2"><p class="text-[15px] font-bold text-slate-700">' + (record.d + seasonD) + '</p><p class="text-[7px] font-semibold uppercase tracking-wider text-slate-400">Nuls</p></div>' +
            '<div class="rounded-lg bg-slate-50 py-2"><p class="text-[15px] font-bold text-rose-600">' + (record.l + seasonL) + '</p><p class="text-[7px] font-semibold uppercase tracking-wider text-slate-400">Défaites</p></div>' +
          '</div>' +
          '<p class="text-[8.5px] text-slate-400 mt-2">Carrière : ' + (record.w + record.d + record.l) + ' matchs de championnat · saison : ' + (seasonW + seasonD + seasonL) + '.</p>' +
        '</div></div>';

    const objectivesPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Objectif du conseil</p><p class="panel-sub">Saison ' + E.seasonLabel(state) + '</p></div></div>' +
        '<div class="p-4">' +
          '<p class="text-[13px] font-bold text-slate-900">' + esc(state.objective ? state.objective.label : '—') + '</p>' +
          '<p class="text-[9.5px] text-slate-500 mt-1">' + esc(state.objective ? state.objective.text : '') + '</p>' +
          '<div class="mt-2 flex items-center justify-between text-[9.5px]"><span class="text-slate-500">Position actuelle</span><b class="' + (row.pos <= (state.objective ? state.objective.target : 6) ? 'text-emerald-600' : 'text-amber-600') + '">' + ord(row.pos) + '</b></div>' +
        '</div></div>';

    const honoursPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Palmarès</p><p class="panel-sub">Trophées remportés</p></div>' +
        '<span class="chip-stat bg-slate-100 text-slate-600">' + honours.length + '</span></div>' +
        '<div class="px-4 py-1">' +
          (honours.length
            ? honours.map(h => '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0"><i data-lucide="trophy" class="w-3.5 h-3.5 text-amber-500 shrink-0"></i><span class="min-w-0 flex-1 text-[9.5px] font-semibold text-slate-800 truncate">' + esc(h.cup || (h.pos === 1 ? 'Champion' : 'Trophée')) + '</span><b class="text-[8.5px] text-slate-500">' + esc(String(h.season || '')) + '</b></div>').join('')
            : '<p class="py-3 text-[9.5px] text-slate-500">Aucun trophée pour le moment.</p>') +
        '</div></div>';

    const offerRows = offers.length
      ? offers.map(o => {
          const c = clubOf(o.clubId) || { name: o.clubId, short: '?', c1: '#0f172a', c2: '#334155' };
          return '<div class="flex flex-wrap items-center gap-3 py-2.5 border-b border-slate-100 last:border-0">' +
            crest(c, 'sm') +
            '<div class="min-w-0 flex-1">' +
              '<p class="text-[11px] font-bold text-slate-900 truncate">' + esc(c.name) + (o.reason === 'renew' ? ' <span class="text-[8px] font-bold text-emerald-600">PROLONGATION</span>' : '') + '</p>' +
              '<p class="text-[8.5px] text-slate-500">' + esc(o.leagueName || '') + ' · Objectif ' + esc(o.objective || '—') + ' · Budget ' + money(o.budget || 0) + '</p>' +
            '</div>' +
            '<span class="chip-stat bg-slate-100 text-slate-700">' + o.seasons + ' saison' + (o.seasons > 1 ? 's' : '') + '</span>' +
            '<button type="button" data-action="accept-offer" data-id="' + esc(o.id) + '" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2 text-[9px] font-bold text-white">' + (o.reason === 'renew' ? 'Prolonger' : 'Signer') + '</button>' +
          '</div>';
        }).join('')
      : '<p class="py-4 text-[10px] text-slate-500">Aucune offre pour le moment. Continuez à gagner des matchs : les clubs vous remarqueront.</p>';

    const offersPanel =
      '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">' + (unemployed ? 'Offres à étudier' : 'Offres des clubs') + '</p><p class="panel-sub">' + (unemployed ? 'Obligatoire pour reprendre' : 'Propositions reçues') + '</p></div>' +
        '<span class="ml-auto chip-stat ' + (offers.length ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500') + '">' + offers.length + '</span></div>' +
        '<div class="px-4 py-1">' + offerRows + '</div></div>';

    const blocker = E.resignBlocker(state);
    const resignPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Décision</p><p class="panel-sub">Quitter le club</p></div></div>' +
        '<div class="p-4">' +
          (unemployed
            ? '<p class="text-[9.5px] text-slate-500">Vous êtes sans club. Signez une offre ci-dessus pour retrouver un banc.</p>'
            : '<p class="text-[9.5px] text-slate-500">' + (blocker ? esc(blocker) : 'Vous pouvez démissionner. Votre agent vous trouvera des offres immédiatement.') + '</p>' +
              '<button type="button" data-action="resign-manager" class="mt-3 w-full rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[9.5px] font-bold text-rose-700 hover:bg-rose-100 ' + (blocker ? 'opacity-50' : '') + '">Démissionner</button>') +
        '</div></div>';

    const nationalJob = E.nationalJobOf(state);
    const nationalOffers = E.nationalOffersList(state).filter(o => o.status === 'pending');
    const nationalPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Sélection nationale</p><p class="panel-sub">' +
        (nationalJob ? 'Sélectionneur en poste' : 'Devenir sélectionneur') + '</p></div>' +
        '<span class="chip-stat ' + (nationalJob ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600') + '">' + (nationalJob ? esc(nationalJob.code) : '—') + '</span></div>' +
        '<div class="p-4">' +
          (nationalJob
            ? '<p class="text-[12px] font-bold text-slate-900">' + esc(nationalJob.name) + '</p>' +
              '<p class="text-[9px] text-slate-500 mt-0.5">Force ' + Math.round(nationalJob.strength || 70) + ' · depuis ' + esc(String(nationalJob.startSeason || state.season)) + '</p>' +
              '<div class="mt-2 flex items-center gap-2"><button type="button" data-action="national-manage" class="rounded-lg bg-slate-900 px-3 py-2 text-[9px] font-bold text-white">Gérer la sélection</button>' +
              '<button type="button" data-action="national-resign" class="rounded-lg border border-rose-200 px-3 py-2 text-[9px] font-semibold text-rose-600">Démissionner</button></div>'
            : (nationalOffers.length
              ? nationalOffers.map(o => '<div class="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0">' +
                  '<div class="min-w-0 flex-1"><p class="text-[10px] font-bold text-slate-900">' + esc(o.name) + '</p><p class="text-[8px] text-slate-500">Force ' + Math.round(o.strength) + ' · ' + o.seasons + ' saison' + (o.seasons > 1 ? 's' : '') + '</p></div>' +
                  '<button type="button" data-action="national-accept" data-code="' + esc(o.code) + '" class="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Accepter</button></div>').join('')
              : '<p class="text-[9.5px] text-slate-500">Aucune offre en cours.</p>' +
                '<button type="button" data-action="national-search" class="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[9px] font-semibold text-slate-700">Chercher une sélection</button>')) +
        '</div></div>';

    const history = (mc.history || []).slice().reverse();
    const historyRows = history.length
      ? history.map(h => '<div class="mini-row"><span class="mini-row__tag">' + esc(String(h.season || '')) + '</span><div class="min-w-0 flex-1"><p class="mini-row__main">' + esc(h.fromName || '—') + ' → ' + esc(h.toName || '—') + '</p><p class="mini-row__sub">' + E.fmtDateLong(h.date) + '</p></div></div>').join('')
      : '<p class="py-3 text-[9.5px] text-slate-500">Aucun changement de club.</p>';

    const historyPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Parcours</p><p class="panel-sub">Vos clubs</p></div></div><div class="px-4 py-1">' + historyRows + '</div></div>';

    $('#view-carriere').innerHTML =
      banner +
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 space-y-4">' + identity + profilePanel + offersPanel + '</div>' +
        '<div class="space-y-4">' + recordPanel + objectivesPanel + nationalPanel + honoursPanel + resignPanel + historyPanel + '</div>' +
      '</div>';
  }

  /* ── Entraînement (progression automatique FootLord) ─────── */
  function renderEntrainement() {
    const squad = E.squadOf(state).slice().sort((a, b) => b.overall - a.overall);
    const coachSkills = E.staffAverageSkills(state, 'coach') || {};
    const coachValues = Object.values(coachSkills).filter(v => isFinite(Number(v)));
    const staffQuality = coachValues.length
      ? Math.round(coachValues.reduce((a, b) => a + Number(b), 0) / coachValues.length)
      : 0;
    const pitch = E.structureLevel(state, 'club_pitch');
    const academyPitch = E.structureLevel(state, 'academy_pitch');
    const interval = 30;
    const last = state.lastTrainingDate || state.date;
    const nextDate = E.addDays(last, interval);
    const daysLeft = Math.max(0, E.daysBetween(E.todayISO(state), nextDate));
    const injured = squad.filter(p => E.isInjured(state, p)).length;
    const avgMorale = squad.length ? Math.round(squad.reduce((a, p) => a + (Number(p.morale) || 0), 0) / squad.length) : 0;
    const avgGain = squad.filter(p => p.lastTrainingGain != null).reduce((a, p) => a + Number(p.lastTrainingGain), 0);
    const tracked = squad.filter(p => p.lastTrainingGain != null).length;

    const tile = (label, value, sub, icon, tone) =>
      '<div class="panel p-3.5"><div class="flex items-start gap-2.5"><span class="w-8 h-8 rounded-lg grid place-items-center ' + tone + '"><i data-lucide="' + icon + '" class="w-4 h-4"></i></span><div class="min-w-0"><p class="text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">' + label + '</p><p class="text-[15px] font-bold text-slate-900 mt-0.5 tabular-nums">' + value + '</p><p class="text-[8.5px] text-slate-400 mt-0.5">' + sub + '</p></div></div></div>';

    const skillKeys = [['DEF', 'Déf'], ['PAS', 'Pas'], ['SHO', 'Tir'], ['PAC', 'Vit'], ['PHY', 'Phy'], ['MEN', 'Men']];
    const rows = squad.map(p => {
      const skills = p.skills || (D.playerSkills ? D.playerSkills(p) : {});
      const gain = Number(p.lastTrainingGain) || 0;
      return '<tr>' +
        '<td><div class="flex items-center gap-2">' + ovrBadge(p.overall) + '<div class="min-w-0"><p class="text-[10px] font-semibold text-slate-900 truncate">' + esc(p.name) + (E.isInjured(state, p) ? ' <span class="text-[7.5px] font-bold text-rose-600">BLESSÉ</span>' : '') + '</p><p class="text-[8px] text-slate-400">' + p.pos + ' · ' + p.age + ' ans</p></div></div></td>' +
        skillKeys.map(k => '<td class="ctr text-[9px] font-semibold text-slate-600 tabular-nums">' + Math.round(Number(skills[k[0]]) || 0) + '</td>').join('') +
        '<td class="ctr text-[9.5px] font-bold tabular-nums ' + (gain > 0 ? 'text-emerald-600' : gain < 0 ? 'text-rose-600' : 'text-slate-400') + '">' + (gain > 0 ? '+' : '') + (tracked ? gain.toFixed(2) : '—') + '</td>' +
        '<td class="ctr">' + bar(p.fitness, p.fitness >= 75 ? 'bar--emerald' : p.fitness >= 55 ? 'bar--amber' : 'bar--rose') + '</td>' +
      '</tr>';
    }).join('');

    $('#view-entrainement').innerHTML =
      '<div class="grid grid-cols-2 xl:grid-cols-4 gap-2.5 mb-4">' +
        tile('Progression', 'Automatique', 'tous les ' + interval + ' jours', 'trending-up', 'bg-emerald-50 text-emerald-700') +
        tile('Prochain point', daysLeft === 0 ? 'Aujourd\'hui' : 'J-' + daysLeft, E.fmtDateShort(nextDate), 'calendar-clock', 'bg-blue-50 text-blue-700') +
        tile('Staff', staffQuality + ' / 99', 'qualité de l\'entraîneur', 'users', 'bg-violet-50 text-violet-700') +
        tile('Terrains', 'Niv. ' + pitch, 'académie niv. ' + academyPitch, 'layout-grid', 'bg-amber-50 text-amber-700') +
      '</div>' +
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">Progression de l\'effectif</p><p class="panel-sub">Attributs FootLord · dernier point mensuel</p></div><span class="chip-stat bg-slate-100 text-slate-600">' + squad.length + ' joueurs</span></div>' +
          '<div class="overflow-x-auto"><table class="w-full"><thead><tr class="text-[8px] uppercase tracking-wider text-slate-400"><th class="text-left">Joueur</th>' + skillKeys.map(k => '<th class="ctr">' + k[1] + '</th>').join('') + '<th class="ctr">Gain</th><th class="ctr">Condition</th></tr></thead><tbody>' + (rows || '<tr><td class="p-3 text-[10px] text-slate-500">Aucun joueur.</td></tr>') + '</tbody></table></div>' +
        '</div>' +
        '<div class="space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Programme</p><p class="panel-sub">Comme FootLord</p></div></div><div class="p-4 text-[9.5px] text-slate-600 leading-relaxed">' +
            'La progression est <b>automatique</b> : chaque joueur progresse tous les ' + interval + ' jours selon son âge, son rôle, son temps de jeu, le moral, le staff et les installations. ' +
            'Aucune séance à lancer : avancez le calendrier et le groupe travaille.' +
          '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Facteurs</p></div></div><div class="p-4 space-y-2 text-[9.5px]">' +
            '<div class="flex justify-between"><span class="text-slate-500">Moral moyen</span><b class="text-slate-800">' + avgMorale + ' %</b></div>' +
            '<div class="flex justify-between"><span class="text-slate-500">Gain du dernier point</span><b class="' + (avgGain >= 0 ? 'text-emerald-600' : 'text-rose-600') + '">' + (tracked ? (avgGain >= 0 ? '+' : '') + avgGain.toFixed(2) : '—') + '</b></div>' +
            '<div class="flex justify-between"><span class="text-slate-500">Joueurs blessés</span><b class="' + (injured ? 'text-rose-600' : 'text-slate-800') + '">' + injured + '</b></div>' +
            '<p class="text-[8.5px] text-slate-400 pt-1">Un joueur blessé progresse à moitié et perd un peu de niveau. Les jeunes de l\'académie suivent un programme séparé.</p>' +
          '</div></div>' +
        '</div>' +
      '</div>';
  }

  /* ── Mon club ───────────────────────────────────────────── */
  const STRUCTURE_TIER_LEVELS = [1, 2, 3, 6, 10, 15];
  const STRUCTURE_TONE = {
    academy: ['#34d399', '#064e3b'],
    training: ['#60a5fa', '#1e3a8a'],
    club: ['#a78bfa', '#4c1d95'],
    store: ['#fbbf24', '#78350f'],
    stadium: ['#fb7185', '#881337']
  };

  function structureSeed(text) {
    let h = 2166136261;
    const value = String(text);
    for (let i = 0; i < value.length; i += 1) {
      h ^= value.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function structureTier(level) {
    let tier = 1;
    STRUCTURE_TIER_LEVELS.forEach((threshold, index) => {
      if (Number(level) >= threshold) tier = index + 1;
    });
    return tier;
  }

  function structureVisual(id, def, level) {
    const tier = structureTier(level);
    const tones = STRUCTURE_TONE[def.cat] || ['#94a3b8', '#0f172a'];
    const accent = tones[0];
    const dark = tones[1];
    const seed = structureSeed(id);
    const count = 2 + tier;
    const step = 180 / count;
    let art = '';
    for (let i = 0; i < count; i += 1) {
      const width = step - 4;
      const height = 14 + ((seed >>> (i * 3)) % (10 + tier * 3));
      const x = 10 + i * step;
      const y = 54 - height;
      art += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + width.toFixed(1) + '" height="' + height.toFixed(1) + '" rx="2" fill="rgba(255,255,255,' + (0.09 + (i % 3) * 0.035).toFixed(3) + ')" stroke="rgba(255,255,255,.18)" stroke-width=".6"/>';
      const cols = Math.max(1, Math.floor(width / 11));
      const rows = Math.max(1, Math.floor(height / 13));
      for (let cx = 0; cx < cols; cx += 1) {
        for (let ry = 0; ry < rows; ry += 1) {
          if (((seed >>> (i + cx * 3 + ry * 5)) & 3) === 0) continue;
          const wx = x + 4 + cx * ((width - 8) / Math.max(1, cols));
          const wy = y + 4 + ry * ((height - 8) / Math.max(1, rows));
          art += '<rect x="' + wx.toFixed(1) + '" y="' + wy.toFixed(1) + '" width="2.6" height="2.1" rx=".5" fill="' + accent + '" opacity="' + (0.35 + tier * 0.07).toFixed(2) + '"/>';
        }
      }
      if (tier >= 3 && i === Math.floor(count / 2)) {
        art += '<line x1="' + (x + width / 2).toFixed(1) + '" y1="' + (y - 7).toFixed(1) + '" x2="' + (x + width / 2).toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="' + accent + '" stroke-width="1.2"/><circle cx="' + (x + width / 2).toFixed(1) + '" cy="' + (y - 8).toFixed(1) + '" r="1.6" fill="' + accent + '"/>';
      }
    }
    art += '<line x1="6" y1="54" x2="194" y2="54" stroke="rgba(255,255,255,.28)" stroke-width=".8"/>';
    if (tier >= 4) {
      for (let i = 0; i < tier; i += 1) {
        art += '<circle cx="' + (20 + i * 18) + '" cy="' + (10 + (i % 2) * 4) + '" r="1.1" fill="rgba(255,255,255,.55)"/>';
      }
    }
    if (tier >= 5) {
      art += '<circle cx="168" cy="14" r="7" fill="' + accent + '" opacity=".18"/><circle cx="168" cy="14" r="3" fill="' + accent + '" opacity=".6"/>';
    }
    if (tier === 6) {
      art += '<path d="M96 8l3 5 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L87 14l6-1z" fill="#fbbf24" opacity=".95"/>';
    }
    return '<div class="structure-visual" style="--tone:' + accent + ';--tone-dark:' + dark + '" aria-hidden="true">' +
      '<svg viewBox="0 0 200 56" preserveAspectRatio="none">' + art + '</svg>' +
      '<span class="structure-visual__badge"><i data-lucide="' + def.icon + '" class="w-3.5 h-3.5"></i></span>' +
      '<span class="structure-visual__tier">Palier ' + tier + ' / 6</span>' +
    '</div>';
  }

  function renderClub() {
    const club = clubOf(state.clubId);
    const row = E.userRow(state);
    const structureCatTabs = E.STRUCTURE_CATS.map(cat =>
      '<button type="button" data-action="club-structure-cat" data-cat="' + cat.id + '" class="euro-tab ' + (clubStructureCat === cat.id ? 'is-on' : '') + '">' + cat.label + '</button>'
    ).join('');
    const structures = E.STRUCTURE_IDS.filter(id => E.STRUCTURES[id].cat === clubStructureCat).map(id => {
      const def = E.STRUCTURES[id];
      const lvl = E.structureLevel(state, id);
      const cost = E.structureCost(state, id);
      const max = lvl >= E.MAX_STRUCTURE_LEVEL;
      const integ = E.structureIntegrity(state, id);
      const repair = E.structureRepairCost(state, id);
      const canUpgrade = !max && state.budget >= cost;
      const canRepair = integ < 0.999 && state.budget >= repair;
      return '<div class="panel p-3.5">' + structureVisual(id, def, lvl) + '<div class="flex items-start gap-2.5"><span class="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 grid place-items-center flex-none"><i data-lucide="' + def.icon + '" class="w-4 h-4"></i></span><div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><p class="text-[11px] font-semibold text-slate-900 truncate">' + def.label + '</p><span class="text-[8.5px] font-bold text-slate-500 flex-none">Niv. ' + lvl + ' / ' + E.MAX_STRUCTURE_LEVEL + '</span></div>' +
        '<p class="text-[8.5px] text-slate-500 mt-1 leading-snug">' + esc(E.structureEffectText(state, id)) + '</p>' +
        '<div class="mt-2">' + bar(Math.round(lvl / E.MAX_STRUCTURE_LEVEL * 100), 'bar--emerald') + '</div>' +
        '<div class="mt-1.5 flex items-center gap-1.5"><span class="text-[8px] text-slate-400">Intégrité</span><div class="flex-1">' + bar(Math.round(integ * 100), integ > 0.5 ? 'bar--emerald' : integ > 0.2 ? 'bar--amber' : 'bar--rose') + '</div><span class="text-[8px] font-bold tabular-nums ' + (integ > 0.5 ? 'text-emerald-600' : 'text-rose-600') + '">' + Math.round(integ * 100) + '%</span></div>' +
        '<div class="mt-2.5 flex items-center justify-between gap-1.5"><span class="text-[9px] text-slate-500">' + (max ? 'Niveau maximal' : 'Améliorer : ' + money(cost)) + '</span><div class="flex gap-1">' + (integ < 0.999 ? '<button type="button" data-action="repair-structure" data-structure="' + id + '" class="rounded-lg px-2 py-1.5 text-[8.5px] font-bold transition ' + (canRepair ? 'border border-slate-300 bg-white text-slate-700' : 'bg-slate-100 text-slate-400') + '" ' + (canRepair ? '' : 'disabled') + '>Réparer ' + money(repair) + '</button>' : '') + '<button type="button" data-action="upgrade-structure" data-structure="' + id + '" class="rounded-lg px-2.5 py-1.5 text-[8.5px] font-bold transition ' + (canUpgrade ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-slate-100 text-slate-400') + '" ' + (canUpgrade ? '' : 'disabled') + '>' + (max ? 'Max' : 'Améliorer') + '</button></div></div>' +
      '</div></div></div>';
    }).join('');
    const facilities = structureCatTabs + '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">' + structures + '</div>';

    const stadiumCap = E.stadiumCapacity(state, club);
    const allAcademy = E.academyPlayers(state).slice().sort((a, b) => (b.potential || 0) - (a.potential || 0));
    const overage = E.academyOveragePlayers(state);
    const overageIds = new Set(overage.map(p => p.id));
    const academy = allAcademy.filter(p => !overageIds.has(p.id));
    const overageRows = overage.map(p =>
      '<div class="flex items-center gap-2 py-2 border-b border-amber-100 last:border-0">' +
        ovrBadge(p.overall) + posBadge(p.pos) +
        '<span class="min-w-0 flex-1 cursor-pointer" data-action="open-player" data-pid="' + p.id + '" data-context="squad"><span class="block text-[10.5px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</span>' +
        '<span class="block text-[8.5px] text-amber-700">' + p.age + ' ans · potentiel ' + (p.potential || p.overall) + ' · ' + D.ROLE_NAMES[p.pos] + ' · plus de 21 ans</span></span>' +
        '<button type="button" data-action="promote-academy" data-pid="' + p.id + '" class="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Promouvoir</button>' +
        '<button type="button" data-action="release-academy" data-pid="' + p.id + '" class="rounded-lg border border-amber-300 px-2.5 py-1.5 text-[8.5px] font-semibold text-amber-700">Libérer</button>' +
      '</div>'
    ).join('');
    const overagePanel = overage.length
      ? '<div class="panel border-2 border-amber-300"><div class="panel-head bg-amber-50"><div><p class="panel-title text-amber-900">Fin de formation</p><p class="panel-sub text-amber-700">' + overage.length + ' jeune' + (overage.length > 1 ? 's' : '') + ' de plus de 21 ans · à résoudre avant la nouvelle saison</p></div><span class="ml-auto chip-stat bg-amber-100 text-amber-800">Action requise</span></div><div class="px-4 py-1">' + overageRows + '</div><div class="px-4 pb-3 text-[8.5px] text-amber-700">Comme dans FootLord, ces joueurs doivent être promus en équipe première ou libérés. La nouvelle saison reste bloquée tant qu\'il en reste.</div></div>'
      : '';
    const academyRows = academy.map(p =>
      '<div class="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0">' +
        ovrBadge(p.overall) + posBadge(p.pos) +
        '<span class="min-w-0 flex-1 cursor-pointer" data-action="open-player" data-pid="' + p.id + '" data-context="squad"><span class="block text-[10.5px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</span>' +
        '<span class="block text-[8.5px] text-slate-500">' + p.age + ' ans · potentiel ' + (p.potential || p.overall) + ' · ' + D.ROLE_NAMES[p.pos] + ' · ' + money(p.value || 0) + '</span></span>' +
        '<button type="button" data-action="promote-academy" data-pid="' + p.id + '" class="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Promouvoir</button>' +
        '<button type="button" data-action="release-academy" data-pid="' + p.id + '" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[8.5px] font-semibold text-slate-600">Libérer</button>' +
      '</div>'
    ).join('');
    const candidates = (state.academyCandidates || []).slice().sort((a, b) => (b.potential || 0) - (a.potential || 0));
    const scoutCount = (state.staff || []).filter(s => s.type === 'scout').length;
    const reportDone = state.scoutReportSeason === state.season;
    const candidateRows = candidates.map(p => {
      const full = E.academyCount(state) >= E.ACADEMY_LIMIT;
      return '<div class="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0">' +
        ovrBadge(p.overall) + posBadge(p.pos) +
        '<span class="min-w-0 flex-1"><span class="block text-[10.5px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</span>' +
        '<span class="block text-[8.5px] text-slate-500">' + p.age + ' ans · potentiel ' + (p.potential || p.overall) + ' · ' + esc(p.scoutName || 'Scout') + '</span></span>' +
        '<button type="button" data-action="sign-candidate" data-pid="' + p.id + '" class="rounded-lg px-2.5 py-1.5 text-[8.5px] font-bold ' + (full ? 'bg-slate-100 text-slate-400' : 'bg-emerald-600 text-white') + '" ' + (full ? 'disabled' : '') + '>Signer</button>' +
        '<button type="button" data-action="discard-candidate" data-pid="' + p.id + '" class="rounded-lg border border-slate-200 px-2 py-1.5 text-[8.5px] font-semibold text-slate-500">Ignorer</button>' +
      '</div>';
    }).join('');
    const academyPanel =
      '<div class="space-y-4">' +
        overagePanel +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Scouting</p><p class="panel-sub">' + scoutCount + ' scout' + (scoutCount > 1 ? 's' : '') + ' · 3 candidats par scout · rapport ' + (reportDone ? 'rendu' : 'à lancer') + '</p></div><button type="button" data-action="scout-report" class="ml-auto rounded-lg px-2.5 py-1.5 text-[9px] font-bold ' + (reportDone || !scoutCount ? 'bg-slate-100 text-slate-400' : 'bg-slate-900 text-white') + '" ' + (reportDone || !scoutCount ? 'disabled' : '') + '>' + (reportDone ? 'Rapport rendu' : 'Lancer le scouting') + '</button></div>' +
          '<div class="px-4 py-1">' + (candidateRows || '<p class="py-3 text-[10px] text-slate-500">' + (reportDone ? 'Aucun candidat en attente. Signez les joueurs qui vous intéressent dès le prochain rapport.' : 'Lancez le scouting pour recevoir trois candidats par scout.') + '</p>') + '</div>' +
          '<div class="px-4 pb-3 text-[8.5px] text-slate-400">Les candidats sont gratuits. L\'académie est limitée à ' + E.ACADEMY_LIMIT + ' joueurs et les jeunes de plus de 21 ans doivent partir.</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Centre de formation</p><p class="panel-sub">' + allAcademy.length + ' / ' + E.ACADEMY_LIMIT + ' jeunes · terrain niv. ' + E.structureLevel(state, 'academy_pitch') + '</p></div><span class="ml-auto chip-stat bg-emerald-50 text-emerald-700">' + esc(E.structureEffectText(state, 'academy_pitch').split(' · ')[0]) + '</span></div>' +
          '<div class="px-4 py-1 max-h-[420px] overflow-y-auto">' + (academyRows || '<div class="py-3"><p class="text-[10px] text-slate-500">Aucun jeune pour l\'instant. Créez une première génération ou lancez le scouting.</p><button type="button" data-action="seed-academy" class="mt-2 rounded-lg bg-slate-900 px-3 py-2 text-[9px] font-bold text-white">Créer la première génération (15 jeunes)</button></div>') + '</div>' +
          '<div class="px-4 pb-3 text-[8.5px] text-slate-400">Les jeunes ne comptent pas dans les 25 places de l\'effectif professionnel. Ils progressent chaque mois avec les installations de l\'académie.</div></div>' +
      '</div>';

    const staffTabs = [
      ['coach', 'Entraîneurs'],
      ['academy_coach', 'Académie'],
      ['scout', 'Scouts']
    ].map(item => '<button type="button" data-action="staff-tab" data-tab="' + item[0] + '" class="euro-tab ' + (staffTab === item[0] ? 'is-on' : '') + '">' + item[1] + '</button>').join('');
    const skillChips = staff => E.SKILL_KEYS.map(key =>
      '<span class="rounded bg-slate-100 px-1.5 py-0.5 text-[7.5px] font-bold text-slate-600 tabular-nums">' + key + ' ' + Math.round(Number(staff.skills && staff.skills[key]) || 0) + '</span>'
    ).join('');
    const staffValue = staff => Math.round(E.SKILL_KEYS.reduce((sum, key) => sum + (Number(staff.skills && staff.skills[key]) || 0), 0) / E.SKILL_KEYS.length);
    const nationOptions = selected => Object.keys(D.NAMES)
      .sort((a, b) => String(D.NAT_NAMES[a] || a).localeCompare(String(D.NAT_NAMES[b] || b)))
      .map(code => '<option value="' + code + '" ' + (code === selected ? 'selected' : '') + '>' + esc(D.NAT_NAMES[code] || code) + '</option>').join('');
    const roleChips = scout => E.SCOUT_ROLES.map(role => {
      const on = (scout.roles || []).indexOf(role) >= 0;
      return '<button type="button" data-action="scout-role" data-id="' + scout.id + '" data-role="' + role + '" class="rounded px-1.5 py-1 text-[7.5px] font-bold border ' + (on ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200') + '">' + role + '</button>';
    }).join('');
    const currentStaff = (state.staff || []).filter(s => s.type === staffTab);
    const marketStaff = (state.staffMarket || []).filter(s => s.type === staffTab).slice().sort((a, b) => staffValue(b) - staffValue(a)).slice(0, 8);
    const staffCards = currentStaff.map(s =>
      '<div class="panel p-3.5"><div class="flex items-start gap-2.5"><span class="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 grid place-items-center flex-none"><i data-lucide="' + E.STAFF_TYPES[s.type].icon + '" class="w-4 h-4"></i></span><div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><p class="text-[11px] font-bold text-slate-900 truncate">' + esc(s.name + ' ' + s.surname) + '</p><span class="text-[9px] font-bold text-slate-700 tabular-nums">' + staffValue(s) + '</span></div>' +
        '<p class="text-[8.5px] text-slate-500">' + (s.age || '—') + ' ans · ' + money(s.salary) + ' / an · contrat jusqu\'en ' + (s.contractUntil || '—') + '</p>' +
        '<div class="mt-1.5 flex flex-wrap gap-1">' + skillChips(s) + '</div>' +
        (s.type === 'scout' ? '<div class="mt-2 flex items-center gap-1.5"><span class="text-[8px] text-slate-500 flex-none">Pays</span><select data-scout-nation="' + s.id + '" class="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[8.5px] font-semibold text-slate-700 outline-none">' + nationOptions(s.nation || s.nationality) + '</select></div><div class="mt-1.5 flex flex-wrap gap-1">' + roleChips(s) + '</div>' : '') +
        '<div class="mt-2 flex justify-end"><button type="button" data-action="release-staff" data-id="' + s.id + '" class="rounded-lg border border-rose-200 px-2 py-1 text-[8px] font-bold text-rose-600">Licencier</button></div>' +
      '</div></div></div>'
    ).join('');
    const marketRows = marketStaff.map(s =>
      '<div class="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0">' +
        '<span class="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 grid place-items-center flex-none"><i data-lucide="' + E.STAFF_TYPES[s.type].icon + '" class="w-3.5 h-3.5"></i></span>' +
        '<span class="min-w-0 flex-1"><span class="block text-[10px] font-semibold text-slate-900 truncate">' + esc(s.name + ' ' + s.surname) + '</span><span class="block text-[8px] text-slate-500">' + staffValue(s) + ' de moyenne · ' + money(s.salary) + ' / an</span></span>' +
        '<button type="button" data-action="staff-offer" data-id="' + s.id + '" class="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Recruter</button>' +
      '</div>'
    ).join('');
    const expiringList = E.expiringStaff(state);
    const renewalRows = expiringList.map(s => {
      const ask = E.staffRenewalAsk(s);
      const years = E.staffRenewalYears(s, state.season);
      const reluctant = E.staffRenewalReluctant(state, s);
      const dismissed = Number(s.renewalDismissedSeason) === Number(state.season);
      const status = reluctant
        ? '<span class="chip-stat bg-rose-50 text-rose-600">Ne souhaite pas prolonger</span>'
        : dismissed
          ? '<span class="chip-stat bg-slate-100 text-slate-500">Départ en fin de saison</span>'
          : '<span class="flex gap-1.5"><button type="button" data-action="staff-renew" data-id="' + s.id + '" class="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[8.5px] font-bold text-white">Prolonger</button>' +
            '<button type="button" data-action="staff-let-go" data-id="' + s.id + '" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[8.5px] font-semibold text-slate-600">Laisser partir</button></span>';
      return '<div class="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0">' +
        '<span class="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 grid place-items-center flex-none"><i data-lucide="' + E.STAFF_TYPES[s.type].icon + '" class="w-3.5 h-3.5"></i></span>' +
        '<span class="min-w-0 flex-1"><span class="block text-[10px] font-semibold text-slate-900 truncate">' + esc(s.name + ' ' + s.surname) + ' · ' + esc(E.STAFF_TYPES[s.type].label) + '</span>' +
        '<span class="block text-[8px] text-slate-500">' + (s.age || '—') + ' ans · contrat jusqu\'en ' + (s.contractUntil || '—') + (reluctant ? '' : ' · demande ' + years + ' saison' + (years > 1 ? 's' : '') + ' à ' + money(ask) + ' / an') + '</span></span>' + status +
      '</div>';
    }).join('');
    const renewalPanel = expiringList.length
      ? '<div class="panel"><div class="panel-head"><div><p class="panel-title">Contrats à renouveler</p><p class="panel-sub">' + expiringList.length + ' membre' + (expiringList.length > 1 ? 's' : '') + ' arrive' + (expiringList.length > 1 ? 'nt' : '') + ' au terme de la saison</p></div><span class="ml-auto chip-stat bg-amber-50 text-amber-700">' + expiringList.length + '</span></div><div class="px-4 py-1">' + renewalRows + '</div>' +
        '<div class="px-4 pb-3 text-[8.5px] text-slate-400">Un membre non prolongé quitte le club à la fin de la saison. La durée et le salaire se négocient, comme dans FootLord.</div></div>'
      : '';
    const staffPanel =
      '<div class="space-y-4"><div class="flex flex-wrap gap-1.5">' + staffTabs + '</div>' + renewalPanel +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">' + (staffTab === 'coach' ? 'Entraîneurs' : staffTab === 'academy_coach' ? 'Entraîneurs académie' : 'Scouts') + ' du club</p><p class="panel-sub">' + currentStaff.length + ' membre' + (currentStaff.length > 1 ? 's' : '') + ' · ' + money(E.staffWageMonthly(state)) + ' / mois au total</p></div></div><div class="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">' + (staffCards || '<p class="text-[10px] text-slate-500 p-2">Aucun membre. Recrutez ci-dessous.</p>') + '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Marché du staff</p><p class="panel-sub">Candidats libres · renouvelé chaque saison</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + marketStaff.length + ' profils</span></div><div class="px-4 py-1 max-h-[380px] overflow-y-auto">' + (marketRows || '<p class="py-3 text-[10px] text-slate-500">Aucun candidat disponible.</p>') + '</div>' +
        '<div class="px-4 pb-3 text-[8.5px] text-slate-400">Les compétences des entraîneurs comptent dans la progression mensuelle. Plusieurs entraîneurs sont moyennés, comme dans FootLord. Les scouts produisent trois candidats par rapport.</div></div></div>';

    const history = state.history.length ? state.history.slice().reverse().map(h => '<div class="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0"><span class="text-[10px] font-bold text-slate-400 tabular-nums w-12">' + h.season + '</span><span class="text-[10px] font-semibold text-slate-800 flex-1">' + (h.cup ? esc(h.cup) : ordPlace(h.pos) + ' place') + '</span><span class="text-[9px] text-slate-500">' + (h.pts != null ? ptsLabel(h.pts) : '') + '</span><span class="text-[9px] text-slate-400">' + money(h.prize) + '</span></div>').join('') : '<p class="text-[10px] text-slate-500 py-2">Votre première saison est en cours.</p>';

    const sponsorSlotsList = sponsorSlots();
    const activeSponsorRows = sponsorSlotsList
      .map(slot => ({ slot, sponsor: (state.sponsors || {})[slot.id] }))
      .filter(item => item.sponsor);
    const sponsorCard = '<div class="sponsor-offer"><div class="flex items-center justify-between gap-2"><p class="text-[9px] font-bold uppercase tracking-[.14em] text-slate-600">Sponsors</p><span class="chip-stat bg-white/60 text-slate-600">' + activeSponsorRows.length + ' / ' + sponsorSlotsList.length + ' actifs</span></div>' +
      (activeSponsorRows.length
        ? '<div class="mt-2 space-y-1">' + activeSponsorRows.map(item =>
            '<div class="flex items-center gap-2 rounded-lg bg-white/35 px-2 py-1.5">' + sponsorLogo(item.sponsor, 'xs') +
              '<div class="min-w-0 flex-1"><p class="text-[8px] font-bold uppercase tracking-wider text-slate-500">' + esc(item.slot.label) + '</p><p class="text-[10px] font-semibold text-slate-900 truncate">' + esc(item.sponsor.name) + '</p></div>' +
              '<span class="text-[8px] text-slate-500 flex-none">jusqu\'en ' + (item.sponsor.until || state.season + 1) + '</span>' +
            '</div>').join('') + '</div>' +
          '<button type="button" data-action="nav" data-view="finances" class="mt-2 inline-flex items-center gap-1 text-[9px] font-bold text-slate-700 hover:text-slate-900">Gérer les sponsors <i data-lucide="arrow-right" class="w-3 h-3"></i></button>'
        : '<p class="text-[10px] text-slate-500 mt-2">Aucun sponsor sous contrat.</p><div class="mt-2 flex flex-wrap gap-2"><button type="button" data-action="nav" data-view="mail" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2 text-[9px] font-bold text-white">Ouvrir la messagerie</button><button type="button" data-action="nav" data-view="finances" class="rounded-lg border border-slate-300 bg-white/55 hover:bg-white px-3 py-2 text-[9px] font-semibold text-slate-700">Voir les emplacements</button></div>') +
      '</div>';

    const academyAlerts = E.academyOveragePlayers(state).length;
    const staffAlerts = expiringList.filter(s => Number(s.renewalDismissedSeason) !== Number(state.season) && !E.staffRenewalReluctant(state, s)).length;
    const clubTabs = [
      ['club', 'Club'],
      ['infrastructures', 'Infrastructures'],
      ['academie', 'Académie' + (academyAlerts ? ' · ' + academyAlerts : '')],
      ['staff', 'Staff' + (staffAlerts ? ' · ' + staffAlerts : '')],
      ['histoire', 'Histoire']
    ].map(item => '<button type="button" data-action="club-tab" data-tab="' + item[0] + '" class="euro-tab ' + (clubTab === item[0] ? 'is-on' : '') + '">' + item[1] + '</button>').join('');
    const clubHome =
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Le mot du président</p><p class="panel-sub">Attentes pour la saison</p></div></div><div class="p-4 text-[10.5px] text-slate-600 leading-relaxed"><p>« ' + state.objective.text + ' Nous vous avons donné les moyens de vos ambitions : ' + money(state.budget) + ' de budget et un effectif de ' + E.squadOf(state).length + ' joueurs. Le conseil suivra vos résultats de près. »</p><p class="mt-2 text-[9px] text-slate-400">— La direction du ' + esc(club.name) + '</p></div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Palmarès du club</p><p class="panel-sub">Vos saisons</p></div></div><div class="px-4 py-2">' + history + '</div></div>' +
        '</div>' +
        '<div class="space-y-4">' + sponsorCard +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Infos club</p></div></div><div class="p-4 space-y-2 text-[10px]"><div class="flex justify-between"><span class="text-slate-500">Stade</span><span class="font-semibold text-slate-800 text-right">' + esc(club.stadiumName) + '<br><span class="text-slate-500 font-normal">' + stadiumCap.toLocaleString('fr-FR') + ' places · tribunes niv. ' + E.structureLevel(state, 'seating') + '</span></span></div><div class="flex justify-between"><span class="text-slate-500">Prix des places</span><span class="font-semibold text-slate-800">' + (state.ticketPrice || club.ticket) + ' €</span></div><div class="flex justify-between"><span class="text-slate-500">Couleurs</span><span class="font-semibold text-slate-800 inline-flex items-center gap-1"><i class="w-3 h-3 rounded-sm inline-block border border-slate-200" style="background:' + club.c1 + '"></i><i class="w-3 h-3 rounded-sm inline-block border border-slate-200" style="background:' + club.c2 + '"></i></span></div><div class="flex justify-between"><span class="text-slate-500">Championnat</span><span class="font-semibold text-slate-800">' + esc(leagueNameOf(state)) + '</span></div><div class="flex justify-between"><span class="text-slate-500">Saison</span><span class="font-semibold text-slate-800">' + E.seasonLabel(state) + '</span></div></div></div></div>' +
      '</div>';
    const structuresBody =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Infrastructures</p><p class="panel-sub">' + E.STRUCTURE_IDS.length + ' installations · ' + E.MAX_STRUCTURE_LEVEL + ' niveaux · intégrité sur 5 ans</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + money(state.budget) + '</span></div><div class="p-3">' + facilities + '</div></div>' +
      '<p class="mt-2 text-[8.5px] text-slate-400">Les effets sont cumulés. Une installation laissée sans réparation perd un niveau lorsque son intégrité atteint 0 %. Réparer coûte la moitié de la prochaine amélioration au prorata de l\'usure.</p>';

    const records = E.clubRecords(state);
    const legends = E.hallOfFame(state);
    const bestXI = E.teamOfSeason(state);
    const recordTile = (label, value, sub) =>
      '<div class="rounded-lg bg-slate-50 p-2.5"><p class="text-[7.5px] font-bold uppercase tracking-wider text-slate-400">' + label + '</p><p class="text-[12px] font-bold text-slate-900 mt-0.5 leading-tight">' + value + '</p><p class="text-[8px] text-slate-400 mt-0.5">' + sub + '</p></div>';
    const transferSeasons = E.transferHistorySeasons(state);
    if (transferSeasons.indexOf(transferHistorySeason) < 0) transferHistorySeason = transferSeasons[0];
    const transferRows = E.transferHistoryOf(state, transferHistorySeason);
    const transferRow = e => {
      const label = E.TRANSFER_KIND_LABELS[e.kind] || 'Transfert';
      const feeLabel = e.kind === 'free' ? 'Gratuit' : e.kind === 'loan' && !e.fee ? 'Prêt' : money(e.fee);
      return '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' + posBadge(e.pos) +
        '<div class="min-w-0 flex-1"><p class="text-[10px] font-semibold text-slate-900 truncate">' + esc(e.name) + '</p>' +
        '<p class="text-[8px] text-slate-400">' + esc(e.otherName || '—') + ' · ' + label + (e.overall ? ' · ' + e.overall + ' OVR' : '') + '</p></div>' +
        '<span class="text-[9px] font-bold tabular-nums ' + (e.dir === 'in' ? 'text-rose-600' : 'text-emerald-600') + '">' + (e.dir === 'in' ? '−' : '+') + feeLabel + '</span></div>';
    };
    const transferList = dir => {
      const rows = transferRows.filter(e => e.dir === dir);
      return rows.length ? rows.map(transferRow).join('') : '<p class="py-2 text-[9.5px] text-slate-400">Aucun mouvement.</p>';
    };
    const transfersPanel =
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Transferts</p><p class="panel-sub">Arrivées et départs</p></div>' +
        '<select id="transfer-season" class="ml-auto rounded-lg border border-slate-200 bg-white px-2 py-1 text-[9px] text-slate-600">' +
          transferSeasons.map(s => '<option value="' + s + '"' + (s === transferHistorySeason ? ' selected' : '') + '>Saison ' + s + '/' + (s + 1) + '</option>').join('') +
        '</select></div>' +
        '<div class="px-4 py-2"><p class="text-[8px] font-bold uppercase tracking-wider text-emerald-700">Arrivées · ' + transferRows.filter(e => e.dir === 'in').length + '</p>' + transferList('in') + '</div>' +
        '<div class="px-4 py-2 border-t border-slate-100"><p class="text-[8px] font-bold uppercase tracking-wider text-rose-600">Départs · ' + transferRows.filter(e => e.dir === 'out').length + '</p>' + transferList('out') + '</div>' +
        '<div class="px-4 pb-3 text-[8.5px] text-slate-400">Transferts et prêts de votre club, saison par saison.</div></div>';
    const historyBody =
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Records du club</p><p class="panel-sub">Depuis votre arrivée</p></div><span class="chip-stat bg-slate-100 text-slate-600">' + records.seasons + ' saison' + (records.seasons > 1 ? 's' : '') + '</span></div>' +
            '<div class="grid grid-cols-2 md:grid-cols-3 gap-2 p-3">' +
              recordTile('Meilleur classement', records.best ? ord(records.best.pos) : '—', records.best ? 'saison ' + records.best.season : 'aucune saison') +
              recordTile('Trophées', records.trophies, 'ligue et coupes') +
              recordTile('Plus large victoire', records.biggestWin ? records.biggestWin.gf + '-' + records.biggestWin.ga : '—', records.biggestWin ? 'vs ' + records.biggestWin.opponent : '—') +
              recordTile('Plus lourde défaite', records.biggestLoss ? records.biggestLoss.gf + '-' + records.biggestLoss.ga : '—', records.biggestLoss ? 'vs ' + records.biggestLoss.opponent : '—') +
              recordTile('Meilleur buteur', records.scorer ? esc(records.scorer.name) : '—', records.scorer ? records.scorer.goals + ' buts cette saison' : '—') +
              recordTile('Plus de matchs', records.apps ? esc(records.apps.name) : '—', records.apps ? records.apps.apps + ' rencontres' : '—') +
            '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Équipe-type de la saison</p><p class="panel-sub">Meilleures notes du championnat</p></div><span class="chip-stat bg-indigo-50 text-indigo-700">XI</span></div>' +
            '<div class="px-4 py-2">' +
              (bestXI.length ? bestXI.map(p => {
                const c = clubOf(p.clubId);
                const avg = (Number(p.ratingSum) || 0) / Math.max(1, Number(p.apps) || 1);
                return '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' + posBadge(p.pos) + (c ? crest(c, 'xs') : '') +
                  '<div class="min-w-0 flex-1"><p class="text-[10px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</p><p class="text-[8px] text-slate-400">' + esc(c ? c.name : '') + ' · ' + p.apps + ' matchs</p></div>' +
                  '<b class="text-[10px] tabular-nums text-slate-700">' + avg.toFixed(2) + '</b></div>';
              }).join('') : '<p class="py-3 text-[10px] text-slate-500">Pas encore assez de matchs pour élire un onze.</p>') +
            '</div></div>' +
        '</div>' +
        '<div class="space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Hall of Fame</p><p class="panel-sub">Légendes du club</p></div><span class="chip-stat bg-amber-50 text-amber-700">' + legends.length + '</span></div>' +
            '<div class="px-4 py-1">' +
              (legends.length ? legends.map((l, i) => '<div class="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0">' +
                '<span class="w-5 text-[9px] font-bold text-slate-400 text-right">' + (i + 1) + '</span>' + posBadge(l.pos) +
                '<div class="min-w-0 flex-1"><p class="text-[10px] font-semibold text-slate-900 truncate">' + esc(l.name) + '</p><p class="text-[8px] text-slate-400">' + l.apps + ' matchs · ' + l.goals + ' buts · note ' + l.rating + '</p></div>' +
                '<i data-lucide="star" class="w-3 h-3 text-amber-400"></i></div>').join('')
                : '<p class="py-3 text-[10px] text-slate-500">Les légendes apparaissent à la fin de chaque saison.</p>') +
            '</div></div>' +
          transfersPanel +
        '</div>' +
      '</div>';
    const body = clubTab === 'infrastructures' ? structuresBody
      : clubTab === 'academie' ? academyPanel
      : clubTab === 'staff' ? staffPanel
      : clubTab === 'histoire' ? historyBody
      : clubHome;
    $('#view-club').innerHTML =
      '<div class="hero p-5 mb-4"><div class="relative z-[1] flex flex-wrap items-center gap-4">' + crest(club, 'xl') + '<div class="flex-1 min-w-[200px]"><p class="text-[9px] font-bold uppercase tracking-[.2em] text-amber-300">' + club.country + ' · ' + leagueNameOf(state) + '</p><h3 class="text-[22px] font-bold mt-1">' + esc(club.name) + '</h3><p class="text-[11px] text-slate-300 mt-1">Manager : ' + esc(state.manager) + ' · Réputation ' + state.reputation + ' · ' + ptsLabel(row.pts) + ' cette saison</p></div><div class="grid grid-cols-2 gap-2 w-full lg:w-auto"><div class="hero-stat"><p class="hero-stat__label">Objectif</p><p class="hero-stat__value">' + state.objective.label + '</p><p class="hero-stat__sub">' + ord(state.objective.target) + ' minimum</p></div><div class="hero-stat"><p class="hero-stat__label">Conseil</p><p class="hero-stat__value">' + state.board + ' %</p><p class="hero-stat__sub">confiance</p></div></div></div></div>' +
      '<div class="flex flex-wrap gap-1.5 mb-4">' + clubTabs + '</div>' +
      body;
  }

  /* ── Coupe nationale ────────────────────────────────────── */
  let cupTab = null;

  function cupTabs() {
    const cups = state.cups || {};
    const ids = Object.keys(cups);
    if (!cupTab || ids.indexOf(cupTab) < 0) cupTab = state.cup ? state.cup.id : ids[0];
    const primary = [];
    if (state.cup && cups[state.cup.id]) primary.push(state.cup.id);
    ids.forEach(id => { if (primary.length < 7 && primary.indexOf(id) < 0) primary.push(id); });
    const tabs = primary.map(id => {
      const cup = cups[id];
      return '<button type="button" data-action="cup-tab" data-tab="' + id + '" class="euro-tab ' + (cupTab === id ? 'is-on' : '') + '">' + esc(cup.kind === 'league' ? cup.name : cup.country) + (cup.winner ? ' · 🏆' : '') + '</button>';
    }).join('');
    const options = ids.map(id => {
      const cup = cups[id];
      const winner = cup.winner ? (clubOf(cup.winner) || {}).name : 'En cours';
      return '<option value="' + esc(id) + '" ' + (cupTab === id ? 'selected' : '') + '>' + esc(cup.country + ' · ' + cup.name + (cup.winner ? ' · ' + winner : '')) + '</option>';
    }).join('');
    return '<div class="flex flex-wrap items-center gap-2 mb-4"><div class="euro-tabs">' + tabs + '</div>' +
      '<select id="cup-select" class="ml-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[9.5px] text-slate-600">' + options + '</select></div>';
  }

  function renderCoupes() {
    const cups = state.cups || (state.cup ? { [state.cup.id]: state.cup } : null);
    if (!cups) {
      $('#view-coupes').innerHTML = '<div class="panel"><div class="panel-head"><div><p class="panel-title">Coupes</p></div></div><div class="p-5 text-[11px] text-slate-600">Aucune coupe nationale disponible.</div></div>';
      return;
    }

    const ids = Object.keys(cups);
    if (!cupTab || !cups[cupTab]) cupTab = state.cup ? state.cup.id : ids[0];
    const cup = cups[cupTab];
    const isMine = !!cup.manual;
    const meta = E.cupMetaFor(state, cup);
    const winnerClub = cup.winner ? clubOf(cup.winner) : null;
    const asResult = (r) => Array.isArray(r)
      ? { home: r[0], away: r[1], hg: r[2], ag: r[3], winner: r[4], pens: !!r[5], events: r[6] || [] }
      : r;
    const eventLine = (events) => {
      if (!events || !events.length) return '';
      return events.slice(0, 6).map(e => {
        const min = Array.isArray(e) ? e[3] : e.min;
        const type = Array.isArray(e) ? e[1] : e.type;
        const name = Array.isArray(e) ? e[2] : e.playerName;
        const icon = type === 'goal' ? '⚽' : type === 'red' ? '🟥' : '🟨';
        return min + "'" + icon + ' ' + name;
      }).join(' · ');
    };
    const status = cup.winner
      ? (cup.winner === state.clubId ? 'Vainqueur' : 'Terminée')
      : (isMine && cup.userOut ? 'Éliminé' : isMine ? 'En course' : 'Simulée');

    const tie = isMine ? E.cupUserTieFor(state, cup) : null;
    const tieText = tie && tie.type === 'match'
      ? (tie.home === state.clubId
          ? 'vs ' + ((clubOf(tie.away) || {}).name || '') + ' · domicile'
          : '@ ' + ((clubOf(tie.home) || {}).name || '') + ' · extérieur')
      : tie && tie.type === 'bye' ? 'Exempté à ce tour' : '';

    const canPlay = isMine && meta && meta.due && !cup.winner && !cup.userOut;
    const cupIso = meta ? (cup.dates || E.ensureCalendar(state).cup)[meta.roundNo] : null;
    const scheduleText = meta
      ? (meta.due
        ? (cupIso ? 'Prévu le ' + E.fmtDateLong(cupIso) : '')
        : 'Disponible le ' + E.fmtDateLong(cupIso || E.todayISO(state)))
      : '';
    const finalText = cup.finalDate
      ? 'Finale le ' + E.fmtDateLong(cup.finalDate) + (cup.finalVenue ? ' · ' + cup.finalVenue : '')
      : '';

    const fixtures = isMine && meta ? meta.fixtures.map(f => {
      const h = clubOf(f.home);
      const a = clubOf(f.away);
      const mine = isMine && (f.home === state.clubId || f.away === state.clubId);
      return '<div class="cup-fixture' + (mine ? ' is-me' : '') + '">' +
        '<span class="cup-fixture__team cup-fixture__team--home">' + esc(h ? h.name : '?') + '</span>' +
        '<span class="cup-fixture__vs">vs</span>' +
        '<span class="cup-fixture__team">' + esc(a ? a.name : '?') + '</span>' +
      '</div>';
    }).join('') : (cup.history.length
      ? cup.history[cup.history.length - 1].results.slice(0, 16).map(raw => {
        const r = asResult(raw);
        const h = clubOf(r.home);
        const a = clubOf(r.away);
        const mine = isMine && (r.home === state.clubId || r.away === state.clubId);
        const ev = eventLine(r.events);
        return '<div><div class="cup-fixture' + (mine ? ' is-me' : '') + '">' +
          '<span class="cup-fixture__team cup-fixture__team--home">' + esc(h ? h.name : '?') + '</span>' +
          '<span class="cup-fixture__vs">' + r.hg + ' - ' + r.ag + (r.pens ? ' (tab)' : '') + '</span>' +
          '<span class="cup-fixture__team">' + esc(a ? a.name : '?') + '</span>' +
        '</div>' + (ev ? '<p class="text-[8px] text-slate-400 px-1 pb-1 leading-tight">' + esc(ev) + '</p>' : '') + '</div>';
      }).join('')
      : '');

    const history = cup.history.length
      ? cup.history.slice().reverse().map(round => {
        let detail = '';
        if (isMine) {
          const raw = round.results.find(r => (Array.isArray(r) ? r[0] : r.home) === state.clubId || (Array.isArray(r) ? r[1] : r.away) === state.clubId);
          if (raw) {
            const mine = asResult(raw);
            const homeClub = clubOf(mine.home);
            const awayClub = clubOf(mine.away);
            const ev = eventLine(mine.events);
            detail = esc((homeClub ? homeClub.name : '') + ' ' + mine.hg + ' - ' + mine.ag + ' ' + (awayClub ? awayClub.name : '')) + (mine.pens ? ' (tab)' : '') + (ev ? ' · ' + esc(ev) : '');
          } else {
            detail = 'Exempté';
          }
        } else {
          detail = round.results.slice(0, 4).map(raw => {
            const r = asResult(raw);
            const h = clubOf(r.home);
            const a = clubOf(r.away);
            return esc((h ? h.short : '?') + ' ' + r.hg + '-' + r.ag + ' ' + (a ? a.short : '?')) + (r.pens ? ' (tab)' : '');
          }).join(' · ') + (round.results.length > 4 ? ' · +' + (round.results.length - 4) : '');
          const first = round.results[0] ? asResult(round.results[0]) : null;
          const ev = first ? eventLine(first.events) : '';
          if (ev) detail += '<br><span class="text-[8px] text-slate-400">' + esc(ev) + '</span>';
        }
        return '<div class="mini-row"><span class="mini-row__tag">' + esc(round.label.slice(0, 9)) + '</span><div class="min-w-0 flex-1"><p class="mini-row__main">' + esc(round.label) + '</p><p class="mini-row__sub">' + detail + '</p></div></div>';
      }).join('')
      : '<p class="py-3 text-[10px] text-slate-500">' + (cup.winner && winnerClub ? 'Vainqueur : ' + esc(winnerClub.name) + ' (coupe simulée tour par tour).' : (cup.roundIndex ? 'Tour ' + cup.roundIndex + ' / ' + (cup.totalRounds || '?') + ' · suite automatique.' : 'La coupe n\'a pas encore commencé.')) + '</p>';

    const palmares = ids.map(id => {
      const c = cups[id];
      const w = c.winner ? clubOf(c.winner) : null;
      return '<div class="mini-row"><span class="mini-row__tag">' + esc(c.id.toUpperCase()) + '</span><div class="min-w-0 flex-1"><p class="mini-row__main">' + esc(c.name) + '</p><p class="mini-row__sub">' + (w ? esc(w.name) : 'En cours') + '</p></div>' + (c.winner === state.clubId ? '<span class="chip-stat bg-amber-50 text-amber-700">Vous</span>' : '') + '</div>';
    }).join('');

    $('#view-coupes').innerHTML = cupTabs() +
      '<div class="panel mb-4"><div class="p-5">' +
        '<div class="flex flex-wrap items-start justify-between gap-3">' +
          '<div>' +
            '<p class="text-[9px] font-bold uppercase tracking-[.18em] text-amber-700">' + esc(cup.country) + ' · ' + (cup.kind === 'league' ? 'Coupe de la Ligue' : 'Coupe nationale') + '</p>' +
            '<h3 class="text-[22px] font-bold mt-1 text-slate-900">' + esc(cup.name) + '</h3>' +
            '<p class="text-[10px] text-slate-500 mt-1">' + (cup.initialSize || cup.pool.length) + ' clubs · première et deuxième division</p>' +
            '<p class="text-[11px] text-slate-600 mt-1">' + (meta ? 'Tour actuel : ' + esc(meta.label) + ' · ' + meta.fixtures.length + ' matchs' : (cup.winner ? 'Vainqueur : ' + esc(winnerClub ? winnerClub.name : '') : 'Terminée')) + '</p>' +
            (tieText ? '<p class="text-[11px] font-semibold text-slate-800 mt-2">' + esc(tieText) + '</p>' : '') +
            (scheduleText ? '<p class="text-[10px] text-slate-500 mt-1">' + esc(scheduleText) + '</p>' : '') +
            (finalText ? '<p class="text-[10px] text-slate-500 mt-1">' + esc(finalText) + '</p>' : '') +
            (!isMine ? '<p class="text-[10px] text-slate-500 mt-2">Coupe jouée automatiquement, tour par tour, avec les autres championnats.</p>' : '') +
          '</div>' +
          '<div class="text-right">' +
            '<span class="chip-stat bg-slate-100 text-slate-700">' + status + '</span>' +
            (isMine && !cup.winner && !cup.userOut
              ? '<div class="mt-3"><button type="button" data-action="play-cup" data-id="' + cup.id + '" class="rounded-lg px-4 py-2.5 text-[11px] font-bold transition ' + (canPlay ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-slate-100 text-slate-400 cursor-not-allowed') + '" ' + (canPlay ? '' : 'disabled') + '>Jouer le tour</button></div>'
              : '') +
          '</div>' +
        '</div>' +
      '</div></div>' +
      '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">' + (meta ? esc(meta.label) : 'Dernier tour') + '</p><p class="panel-sub">' + (meta ? meta.fixtures.length + ' matchs à venir' : (cup.history.length ? 'Résultats' : '')) + '</p></div></div><div class="px-4 py-2">' + (fixtures || '<p class="py-2 text-[10px] text-slate-500">Aucun match.</p>') + '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">' + (isMine ? 'Votre parcours' : 'Derniers tours') + '</p><p class="panel-sub">' + (isMine ? 'Les tours joués' : 'Résultats de la coupe') + '</p></div></div><div class="px-4 py-1">' + history + '</div></div>' +
      '</div>' +
      '<div class="panel mt-4"><div class="panel-head"><div><p class="panel-title">Palmarès des coupes</p><p class="panel-sub">Les ' + ids.length + ' coupes de la saison</p></div></div><div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 px-4 py-1">' + palmares + '</div></div>';
  }

  function openTieResult(competition, label, userResult, knockout) {
    const home = clubOf(userResult.homeId);
    const away = clubOf(userResult.awayId);
    const isUserHome = userResult.homeId === state.clubId;
    const gf = isUserHome ? userResult.hg : userResult.ag;
    const ga = isUserHome ? userResult.ag : userResult.hg;
    let tone;
    let outcomeText;
    const involvesUser = userResult.homeId === state.clubId || userResult.awayId === state.clubId;
    if (knockout) {
      if (!involvesUser) {
        tone = 'is-draw';
        outcomeText = 'Vainqueur : ' + (((clubOf(userResult.winner) || {}).name) || '');
      } else {
        const qualified = userResult.winner === state.clubId;
        tone = qualified ? 'is-win' : 'is-loss';
        outcomeText = (qualified ? 'Qualifié' : 'Éliminé') + (userResult.pens ? ' · aux tirs au but' : '');
      }
    } else {
      tone = gf > ga ? 'is-win' : gf === ga ? 'is-draw' : 'is-loss';
      outcomeText = (gf > ga ? 'Victoire' : gf === ga ? 'Match nul' : 'Défaite') + ' ' + gf + ' - ' + ga;
    }
    const legs = userResult.legs
      ? '<p class="text-[10px] text-slate-500 mt-2">Aller ' + userResult.legs[0].hg + ' - ' + userResult.legs[0].ag + ' · Retour ' + userResult.legs[1].hg + ' - ' + userResult.legs[1].ag + '</p>'
      : '';

    $('#match-modal-card').innerHTML =
      '<div class="result-head ' + tone + '">' +
        '<p class="result-comp">' + esc(competition) + ' · ' + esc(label) + '</p>' +
        '<div class="result-score">' +
          '<div class="result-team">' + crest(home, 'lg') + '<b>' + esc(home ? home.name : '') + '</b></div>' +
          '<div class="result-digits"><span>' + userResult.hg + '</span><i>:</i><span>' + userResult.ag + '</span></div>' +
          '<div class="result-team">' + crest(away, 'lg') + '<b>' + esc(away ? away.name : '') + '</b></div>' +
        '</div>' +
        '<p class="result-outcome">' + outcomeText + '</p>' +
      '</div>' +
      '<div class="result-body">' + legs +
        '<button type="button" data-action="match-close" class="result-close">Continuer</button>' +
      '</div>';
    showModal('match-modal');
  }

  let euroTab = 'ucl';
  let mondeTab = 'caf';
  let mondeGroup = 'user';
  let classementStage = 'stage';

  function euroTabs(superInfo) {
    const tabs = [
      ['ucl', 'Ligue des champions'],
      ['uel', 'Ligue Europa']
    ];
    if (superInfo && superInfo.ready) tabs.push(['super', 'Supercoupe']);
    return '<div class="euro-tabs">' + tabs.map(tab =>
      '<button type="button" data-action="euro-tab" data-tab="' + tab[0] + '" class="euro-tab ' + (euroTab === tab[0] ? 'is-on' : '') + '">' + tab[1] + '</button>'
    ).join('') + '</div>';
  }

  function renderEurope() {
    const superInfo = E.superCupInfo(state);
    const tabsHtml = euroTabs(superInfo);

    if (euroTab === 'super') {
      const info = superInfo;
      const home = info.match ? clubOf(info.match.home) : (info.uclWinner ? clubOf(info.uclWinner) : null);
      const away = info.match ? clubOf(info.match.away) : (info.uelWinner ? clubOf(info.uelWinner) : null);
      const body = info.played
        ? '<div class="result-body" style="padding:0"><p class="text-[11px] text-slate-600">' + esc(home ? home.name : '') + ' ' + info.match.hg + ' - ' + info.match.ag + ' ' + esc(away ? away.name : '') + (info.match.pens ? ' · aux tirs au but' : '') + '</p><p class="text-[11px] font-semibold text-slate-900 mt-1">Vainqueur : ' + esc((clubOf(info.winner) || {}).name || '') + '</p></div>'
        : '<p class="text-[11px] text-slate-600">' + (info.ready ? 'Les deux finales sont terminées. La Supercoupe peut être jouée.' : 'La Supercoupe se joue quand les deux compétitions européennes sont terminées.') + '</p>' +
          '<div class="mt-3 flex flex-wrap gap-2">' +
            '<span class="chip-stat bg-slate-100 text-slate-700">C1 : ' + esc(info.uclWinner ? (clubOf(info.uclWinner) || {}).name : '—') + '</span>' +
            '<span class="chip-stat bg-slate-100 text-slate-700">C3 : ' + esc(info.uelWinner ? (clubOf(info.uelWinner) || {}).name : '—') + '</span>' +
          '</div>';
      $('#view-europe').innerHTML = tabsHtml +
        '<div class="panel"><div class="p-5"><p class="text-[9px] font-bold uppercase tracking-[.18em] text-amber-700">UEFA</p>' +
          '<h3 class="text-[22px] font-bold mt-1 text-slate-900">Supercoupe UEFA</h3>' +
          '<p class="text-[11px] text-slate-600 mt-1">Vainqueur de la Ligue des champions contre vainqueur de la Ligue Europa.</p>' +
          '<p class="text-[10px] text-slate-500 mt-1">Prévue le ' + E.fmtDateLong(E.ensureCalendar(state).supercup) + '.</p>' +
          '<div class="mt-4">' + body + '</div>' +
          (!info.played ? '<div class="mt-4"><button type="button" data-action="play-supercup" class="rounded-lg px-4 py-2.5 text-[11px] font-bold ' + (info.ready ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-slate-100 text-slate-400 cursor-not-allowed') + '" ' + (info.ready ? '' : 'disabled') + '>Jouer la Supercoupe</button></div>' : '') +
        '</div></div>';
      return;
    }

    const comp = euroTab === 'uel' ? state.europa : state.europe;
    if (!comp) {
      $('#view-europe').innerHTML = tabsHtml + '<div class="panel"><div class="p-5 text-[11px] text-slate-600">Aucune compétition européenne.</div></div>';
      return;
    }

    const table = euroTab === 'uel' ? E.europaTable(state) : E.europeTable(state);
    const meta = euroTab === 'uel' ? E.europaMeta(state) : E.europeMeta(state);
    const userTie = euroTab === 'uel' ? E.europaUserMatch(state) : E.europeUserMatch(state);
    const inEurope = comp.teams.indexOf(state.clubId) >= 0;
    const status = !inEurope ? 'Non qualifié' : comp.winner === state.clubId ? 'Vainqueur' : comp.userOut ? 'Éliminé' : comp.winner ? 'Terminée' : 'En course';
    const canPlay = meta && meta.due && comp.stage !== 'done';
    const playAction = euroTab === 'uel' ? 'play-europa' : 'play-europe';
    const nextText = userTie && meta
      ? (userTie.home === state.clubId
          ? 'vs ' + ((clubOf(userTie.away) || {}).name || '') + ' · domicile'
          : '@ ' + ((clubOf(userTie.home) || {}).name || '') + ' · extérieur')
      : '';
    const euroKind = euroTab === 'uel' ? 'uel' : 'ucl';
    const cal = E.ensureCalendar(state);
    let stageDate = null;
    if (meta && meta.stage === 'league') stageDate = cal.europe[euroKind].md[comp.matchday];
    else if (comp.knockout) {
      const stageKeys = { playoff: 'playoff2', r16: 'r16b', qf: 'qfb', sf: 'sfb', final: 'final' };
      stageDate = stageKeys[comp.knockout.stage] ? cal.europe[euroKind].ko[stageKeys[comp.knockout.stage]] : null;
    }
    const scheduleText = meta
      ? (meta.due
        ? (stageDate ? 'Prévu le ' + E.fmtDateLong(stageDate) : '')
        : 'Disponible le ' + E.fmtDateLong(stageDate || E.todayISO(state)))
      : '';

    const rows = table.map(row => {
      const club = clubOf(row.id);
      const mine = row.id === state.clubId;
      const zone = row.pos <= 8 ? 'is-top' : row.pos <= 24 ? 'is-mid' : 'is-out';
      return '<div class="euro-row ' + zone + (mine ? ' is-me' : '') + '">' +
        '<span class="euro-row__pos">' + row.pos + '</span>' +
        '<span class="euro-row__name">' + esc(club ? club.name : row.id) + '</span>' +
        '<span class="euro-row__num">' + row.mp + '</span>' +
        '<span class="euro-row__num">' + (row.gd > 0 ? '+' : '') + row.gd + '</span>' +
        '<span class="euro-row__pts">' + row.pts + '</span>' +
      '</div>';
    }).join('');

    let bracket = '';
    if (comp.knockout && comp.knockout.ties) {
      bracket = '<div class="panel mt-4"><div class="panel-head"><div><p class="panel-title">' + esc(comp.knockout.label) + '</p><p class="panel-sub">' + comp.knockout.ties.length + ' affiche' + (comp.knockout.ties.length > 1 ? 's' : '') + '</p></div></div><div class="px-4 py-2">' +
        comp.knockout.ties.map(tie => {
          const a = clubOf(tie.a);
          const b = clubOf(tie.b);
          const mine = tie.a === state.clubId || tie.b === state.clubId;
          return '<div class="cup-fixture' + (mine ? ' is-me' : '') + '">' +
            '<span class="cup-fixture__team cup-fixture__team--home">' + esc(a ? a.name : '') + '</span>' +
            '<span class="cup-fixture__vs">' + (tie.hg != null ? tie.hg + ' - ' + tie.ag : 'vs') + '</span>' +
            '<span class="cup-fixture__team">' + esc(b ? b.name : '') + '</span>' +
          '</div>';
        }).join('') + '</div></div>';
    }

    $('#view-europe').innerHTML = tabsHtml +
      '<div class="panel mb-4"><div class="p-5"><div class="flex flex-wrap items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.18em] text-blue-700">UEFA · Compétition européenne</p>' +
          '<h3 class="text-[22px] font-bold mt-1 text-slate-900">' + esc(comp.name) + '</h3>' +
          '<p class="text-[11px] text-slate-600 mt-1">' + (meta ? esc(meta.label) : (comp.stage === 'done' ? 'Terminée' : '')) + '</p>' +
          (nextText ? '<p class="text-[11px] font-semibold text-slate-800 mt-2">' + esc(nextText) + '</p>' : '') +
          (scheduleText ? '<p class="text-[10px] text-slate-500 mt-1">' + esc(scheduleText) + '</p>' : '') +
          (!inEurope ? '<p class="text-[10px] text-slate-500 mt-2">Votre club ne s\'est pas qualifié cette saison.</p>' : '') +
          (inEurope && comp.userOut && comp.winner !== state.clubId ? '<p class="text-[10px] text-rose-600 mt-2">Votre club a été éliminé de la compétition.</p>' : '') +
        '</div>' +
        '<div class="text-right"><span class="chip-stat bg-slate-100 text-slate-700">' + status + '</span>' +
          '<div class="mt-3"><button type="button" data-action="' + playAction + '" class="rounded-lg px-4 py-2.5 text-[11px] font-bold transition ' + (canPlay ? 'bg-slate-900 text-white hover:bg-slate-800' : 'bg-slate-100 text-slate-400 cursor-not-allowed') + '" ' + (canPlay ? '' : 'disabled') + '>' + (!inEurope ? (meta && meta.stage === 'league' ? 'Simuler la journée' : 'Simuler le tour') : (meta && meta.stage === 'league' ? 'Jouer la journée' : 'Jouer le tour')) + '</button></div>' +
        '</div>' +
      '</div></div></div>' +
      '<div class="panel"><div class="panel-head"><div><p class="panel-title">Phase de ligue</p><p class="panel-sub">36 clubs · top 8 en huitièmes, 9-24 en barrages</p></div></div>' +
        '<div class="euro-head"><span>#</span><span>Club</span><span>J</span><span>Diff.</span><span>Pts</span></div>' +
        '<div class="euro-table">' + rows + '</div>' +
      '</div>' + bracket;
  }

  function renderMonde() {
    const defs = E.CLUB_CONTINENTALS;
    const kinds = Object.keys(defs);
    if (!state[mondeTab]) mondeTab = 'caf';
    const comp = state[mondeTab];
    if (!comp) { $('#view-monde').innerHTML = '<div class="panel p-5 text-[11px] text-slate-500">Compétitions continentales indisponibles.</div>'; return; }
    const tabs = kinds.map(kind => '<button type="button" data-action="monde-tab" data-tab="' + kind + '" class="euro-tab ' + (mondeTab === kind ? 'is-on' : '') + '">' + esc(defs[kind].short) + '</button>').join('');
    const meta = E.clubContinentalMetaFor(state, mondeTab);
    const inComp = comp.teams.indexOf(state.clubId) >= 0;
    const tie = E.clubContinentalUserTie(state, mondeTab);
    const canPlay = inComp && !comp.userOut && meta && meta.due && comp.stage !== 'done';
    const winner = comp.winner ? clubOf(comp.winner) : null;
    const status = comp.stage === 'done' ? (comp.winner === state.clubId ? 'Vainqueur' : 'Terminée') : !inComp ? 'Non qualifié' : comp.userOut ? 'Éliminé' : 'En course';
    const date = meta && meta.date ? ' · ' + E.fmtDateLong(meta.date) : '';
    const groups = comp.groups || [];
    const userGroup = E.continentalGroupOfUser(comp, state.clubId);
    const isGroups = comp.stage === 'groups';

    let body = '';
    let buttonLabel = 'Jouer le tour';
    if (isGroups) {
      buttonLabel = 'Jouer la journée';
      if (mondeGroup !== 'user' && !groups.some(g => g.name === mondeGroup)) {
        mondeGroup = userGroup ? userGroup.name : (groups[0] ? groups[0].name : 'A');
      }
      const selected = mondeGroup === 'user' && userGroup
        ? userGroup
        : (groups.find(g => g.name === mondeGroup) || userGroup || groups[0]);
      if (!selected) {
        body = '<div class="panel p-4 text-[10px] text-slate-500">Groupes indisponibles.</div>';
      } else {
        const rows = E.continentalGroupRows(selected).map((r, i) => {
          const c = clubOf(r.id);
          const me = r.id === state.clubId;
          return '<tr class="' + (me ? 'bg-amber-50' : '') + '">' +
            '<td class="text-center"><span class="inline-grid place-items-center w-5 h-5 rounded-md bg-slate-100 text-[9px] font-bold text-slate-600">' + (i + 1) + '</span></td>' +
            '<td><div class="crest-line">' + crest(c, 'xs') + '<span class="text-[10.5px] font-semibold text-slate-900 truncate">' + esc(c ? c.name : '?') + (me ? ' <span class="text-[8px] font-bold text-amber-600">VOUS</span>' : '') + '</span></div></td>' +
            '<td class="ctr num">' + r.mp + '</td><td class="ctr num">' + r.w + '</td><td class="ctr num">' + r.d + '</td><td class="ctr num">' + r.l + '</td>' +
            '<td class="ctr num">' + r.gf + '</td><td class="ctr num">' + r.ga + '</td><td class="ctr num">' + (r.gd > 0 ? '+' : '') + r.gd + '</td>' +
            '<td class="ctr"><span class="text-[11px] font-bold text-slate-900 tabular-nums">' + r.pts + '</span></td></tr>';
        }).join('');
        const pairs = (selected.pairs || [])[comp.matchday] || [];
        const pairRows = pairs.map(pair => {
          const a = clubOf(pair[0]);
          const b = clubOf(pair[1]);
          const mine = pair[0] === state.clubId || pair[1] === state.clubId;
          return '<div class="cup-fixture' + (mine ? ' is-me' : '') + '"><span class="cup-fixture__team cup-fixture__team--home">' + esc(a ? a.name : '?') + '</span><span class="cup-fixture__vs">vs</span><span class="cup-fixture__team">' + esc(b ? b.name : '?') + '</span></div>';
        }).join('');
        const groupTabs = groups.map(g => {
          const isUser = userGroup && g.name === userGroup.name;
          return '<button type="button" data-action="monde-group" data-group="' + g.name + '" class="euro-tab ' + (selected.name === g.name ? 'is-on' : '') + '">' + (isUser ? '★ ' : '') + 'Groupe ' + g.name + '</button>';
        }).join('');
        body = '<div class="euro-tabs mb-3">' + (userGroup ? '<button type="button" data-action="monde-group" data-group="user" class="euro-tab ' + (mondeGroup === 'user' ? 'is-on' : '') + '">Mon groupe</button>' : '') + groupTabs + '</div>' +
          '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
            '<div class="xl:col-span-2 panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">Groupe ' + esc(selected.name) + '</p><p class="panel-sub">Les 2 premiers passent en 1/8</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">J' + Math.min((comp.matchday || 0) + 1, 6) + ' / 6</span></div>' +
              '<div><table class="data-table w-full"><thead><tr><th class="ctr">#</th><th>Club</th><th class="ctr">J</th><th class="ctr">V</th><th class="ctr">N</th><th class="ctr">D</th><th class="ctr">BP</th><th class="ctr">BC</th><th class="ctr">Diff</th><th class="ctr">Pts</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
            '</div>' +
            '<div class="panel"><div class="panel-head"><div><p class="panel-title">Journée ' + Math.min((comp.matchday || 0) + 1, 6) + '</p><p class="panel-sub">' + pairs.length + ' match(s)</p></div></div><div class="px-4 py-2">' + (pairRows || '<p class="py-2 text-[10px] text-slate-500">Journée à venir.</p>') + '</div></div>' +
          '</div>';
      }
    } else {
      const ties = comp.knockout ? comp.knockout.ties : [];
      const tieRows = ties.map(t => {
        const a = clubOf(t.a);
        const b = clubOf(t.b);
        const score = t.legs ? (t.hg != null ? t.hg + ' - ' + t.ag : '') : '';
        const mine = t.a === state.clubId || t.b === state.clubId;
        return '<div class="cup-fixture' + (mine ? ' is-me' : '') + '"><span class="cup-fixture__team cup-fixture__team--home">' + esc(a ? a.name : '?') + '</span><span class="cup-fixture__vs">' + (score || 'vs') + '</span><span class="cup-fixture__team">' + esc(b ? b.name : '?') + '</span></div>';
      }).join('');
      const history = comp.history.length
        ? comp.history.slice().reverse().map(round => '<div class="mini-row"><span class="mini-row__tag">' + esc((round.label || '').slice(0, 9)) + '</span><div class="min-w-0 flex-1"><p class="mini-row__main">' + esc(round.label || '') + '</p><p class="mini-row__sub">' + round.ties.slice(0, 4).map(t => {
          const a = clubOf(t.a); const b = clubOf(t.b);
          return esc((a ? a.short : '?') + ' ' + (t.hg != null ? t.hg + '-' + t.ag : 'vs') + ' ' + (b ? b.short : '?'));
        }).join(' · ') + '</p></div></div>').join('')
        : '<p class="py-3 text-[10px] text-slate-500">La phase finale commence après les groupes.</p>';
      body = '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">' + esc(meta ? meta.label : 'Dernier tour') + '</p><p class="panel-sub">' + ties.length + ' confrontation(s)</p></div></div><div class="px-4 py-2">' + (tieRows || '<p class="py-2 text-[10px] text-slate-500">Aucune confrontation.</p>') + '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Tours précédents</p><p class="panel-sub">Résultats</p></div></div><div class="px-4 py-1">' + history + '</div></div>' +
        '</div>';
    }

    const formatLine = comp.groups && comp.groups.length
      ? comp.teams.length + ' clubs · 8 groupes de 4 · les 2 premiers en 1/8 de finale'
      : comp.teams.length + ' clubs · phase finale à élimination directe';
    const slotMap = (state.continentalSlots && state.continentalSlots[comp.continent]) || null;
    const slotText = slotMap
      ? Object.keys(slotMap).sort((a, b) => slotMap[b] - slotMap[a] || a.localeCompare(b)).map(country => esc(country) + ' ' + slotMap[country]).join(' · ')
      : '';
    const coeffMap = (state.countryCoefficients && state.countryCoefficients[comp.continent]) || {};
    const coeffText = Object.keys(coeffMap)
      .sort((a, b) => coeffMap[b] - coeffMap[a] || a.localeCompare(b))
      .slice(0, 8)
      .map(country => esc(country) + ' ' + Math.round(coeffMap[country]))
      .join(' · ');
    const tieText = tie
      ? (tie.a === state.clubId ? 'vs ' + ((clubOf(tie.b) || {}).name || '') : '@ ' + ((clubOf(tie.a) || {}).name || ''))
      : '';
    $('#view-monde').innerHTML =
      '<div class="euro-tabs mb-4">' + tabs + '</div>' +
      '<div class="panel mb-4"><div class="p-5"><div class="flex flex-wrap items-start justify-between gap-3"><div>' +
        '<p class="text-[9px] font-bold uppercase tracking-[.18em] text-emerald-700">' + esc(defs[mondeTab].short) + ' · ' + esc(comp.continent) + '</p>' +
        '<h3 class="text-[22px] font-bold mt-1 text-slate-900">' + esc(comp.name) + '</h3>' +
        '<p class="text-[10px] text-slate-500 mt-1">' + esc(formatLine) + ' · ' + esc(meta ? meta.label : 'Terminée') + date + '</p>' +
        (tieText ? '<p class="text-[11px] font-semibold text-slate-800 mt-2">' + esc(tieText) + (isGroups ? ' · ' + (tie.a === state.clubId ? 'à domicile' : 'à l\'extérieur') : '') + '</p>' : '') +
        '<p class="text-[10px] text-slate-500 mt-2">' + (inComp ? 'Votre club est qualifié.' : 'Votre club ne s\'est pas qualifié cette saison.') + (winner ? ' Vainqueur : ' + esc(winner.name) + '.' : '') + '</p>' +
      '</div><div class="text-right"><span class="chip-stat bg-slate-100 text-slate-700">' + status + '</span>' +
        (canPlay ? '<div class="mt-3"><button type="button" data-action="play-monde" data-kind="' + mondeTab + '" class="rounded-lg bg-slate-900 px-4 py-2.5 text-[11px] font-bold text-white hover:bg-slate-800">' + buttonLabel + '</button></div>' : '') +
      '</div></div></div></div>' +
      body +
      '<div class="panel mt-4 p-4 text-[9.5px] text-slate-500">Les meilleurs clubs du continent sont qualifiés. Phase de groupes puis élimination directe (aller-retour, finale sèche). Prime : ' + money(defs[mondeTab].prize) + ' pour le vainqueur.' +
        (slotText ? '<p class="mt-2 text-[9px] text-slate-400">Places par pays (recalculées chaque saison) : ' + slotText + '</p>' : '') +
        (coeffText ? '<p class="mt-1 text-[9px] text-slate-400">Coefficient sur 5 saisons : ' + coeffText + '</p>' : '') + '</div>';
  }

  function openCompetitionPostMatch(opts) {
    const result = opts.result || null;
    const stats = (result && result.stats) || {
      possH: 50, shotsH: 0, shotsA: 0, onTargetH: 0, onTargetA: 0,
      xgH: 0, xgA: 0, cornersH: 0, cornersA: 0
    };
    const home = clubOf(opts.homeId);
    const away = clubOf(opts.awayId);
    const userHome = opts.homeId === state.clubId;
    postMatchData = {
      result: result || { ratings: {}, events: [], homeLineup: [], awayLineup: [] },
      fixture: { home: opts.homeId, away: opts.awayId, round: 0 },
      home, away,
      userSide: userHome ? 'home' : 'away',
      userHome,
      score: { home: opts.hg, away: opts.ag },
      stats,
      compName: opts.compName,
      simple: true,
      penalties: !!opts.pens,
      winner: opts.winner || null
    };
    postMatchTab = 'summary';
    openPostMatch();
  }

  function playMondeAction(kind) {
    const comp = state[kind];
    const wasGroups = comp && comp.stage === 'groups';
    const out = E.playClubContinental(state, kind);
    if (out.error) { toast(out.error, 'warn'); return; }
    E.save(state);
    if (out.userTie) {
      const ur = out.userTie;
      openCompetitionPostMatch({
        compName: (state[mondeTab] ? state[mondeTab].name : 'Compétition') + ' · ' + out.meta.label,
        homeId: ur.a, awayId: ur.b, hg: ur.hg, ag: ur.ag,
        result: ur.result, pens: ur.pens, winner: ur.winner
      });
    } else {
      toast(wasGroups ? 'Journée continentale jouée.' : 'Tour continental joué.');
    }
    renderCurrent();
  }

  function playEuropeRoundAction() {
    const out = E.playEuropeRound(state);
    if (out.error) { toast(out.error, 'warn'); return; }
    E.save(state);
    if (out.userResult) {
      const ur = out.userResult;
      openCompetitionPostMatch({
        compName: 'Ligue des champions · ' + out.meta.label,
        homeId: ur.homeId || ur.home, awayId: ur.awayId || ur.away,
        hg: ur.hg, ag: ur.ag, result: ur.result, pens: ur.pens, winner: ur.winner
      });
    } else toast('Journée européenne jouée.');
    renderCurrent();
  }

  function playEuropaRoundAction() {
    const out = E.playEuropaRound(state);
    if (out.error) { toast(out.error, 'warn'); return; }
    E.save(state);
    if (out.userResult) {
      const ur = out.userResult;
      openCompetitionPostMatch({
        compName: 'Ligue Europa · ' + out.meta.label,
        homeId: ur.homeId || ur.home, awayId: ur.awayId || ur.away,
        hg: ur.hg, ag: ur.ag, result: ur.result, pens: ur.pens, winner: ur.winner
      });
    } else toast('Journée européenne jouée.');
    renderCurrent();
  }

  function playSuperCupAction() {
    const out = E.playSuperCup(state);
    if (out.error) { toast(out.error, 'warn'); return; }
    E.save(state);
    const match = out.match;
    openCompetitionPostMatch({
      compName: 'Supercoupe UEFA · Finale',
      homeId: match.home, awayId: match.away, hg: match.hg, ag: match.ag,
      result: match.result, pens: match.pens, winner: match.winner
    });
    renderCurrent();
  }

  function playDueMatch() {
    const career = E.managerContractInfo(state);
    if (career && career.status !== 'active') {
      showView('carriere');
      toast('Vous êtes sans club : choisissez d\'abord une nouvelle équipe.', 'warn');
      return;
    }
    const due = E.dueMatchInfo(state);
    if (!due) { toast('Aucun match à jouer pour le moment.', 'warn'); return; }
    prematchDue = due;
    prematchTacticsOpen = false;
    renderPreMatch();
    showModal('prematch-modal');
  }

  function refreshPrematchIfOpen() {
    if (prematchTacticsOpen && !$('#prematch-modal').classList.contains('hidden')) renderPreMatch();
  }

  function updatePrematchTacticsUI() {
    const card = $('#prematch-card');
    if (!card) return;
    const t = state.tactics;
    card.querySelectorAll('[data-action="set-tactic-style"]').forEach(btn => {
      const key = btn.dataset.style;
      const on = key === (t.style || 'equilibre');
      const tone = styleTone(key);
      btn.className = 'flex items-center gap-1.5 rounded-lg border px-2.5 py-2.5 text-left transition hover:shadow-sm ' + (on ? tone.active : tone.idle);
      const icon = btn.querySelector('i');
      if (icon) icon.className = 'w-3.5 h-3.5 ' + (on ? 'text-white/80' : tone.icon);
    });
    card.querySelectorAll('[data-action="set-tactic-mentality"]').forEach(btn => {
      const level = Number(btn.dataset.level);
      btn.className = pillTone(level === (t.mentalityLevel != null ? Number(t.mentalityLevel) : 2), MENTALITY_TONES[level]);
    });
    card.querySelectorAll('[data-action="set-tactic-shots"]').forEach(btn => {
      const key = btn.dataset.shots;
      btn.className = pillTone(key === (t.shots || 'equilibre'), SHOT_TONES[key]);
    });
    card.querySelectorAll('[data-action="set-tactic-subs"]').forEach(btn => {
      const key = btn.dataset.subs;
      btn.className = pillTone(key === (t.subs || 'normal'), SUBS_TONES[key]);
    });
    card.querySelectorAll('[data-action="prematch-formation"]').forEach(btn => {
      const key = btn.dataset.formation;
      const on = key === t.formation;
      const tone = formationTone(key);
      btn.className = 'rounded-lg border px-1 py-2.5 text-center text-[10px] font-bold transition hover:shadow-sm ' + (on ? tone.active : tone.idle);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      const dot = btn.querySelector('span span');
      if (dot) dot.className = 'inline-block w-1.5 h-1.5 rounded-full ' + (on ? 'bg-white/80' : tone.dot);
    });
    const chip = card.querySelector('[data-prematch-formation-chip]');
    if (chip) {
      const formation = D.FORMATIONS[t.formation] || {};
      chip.textContent = t.formation + ' · ' + (formation.desc || '');
    }
  }

  function afterTacticChange() {
    save();
    if (prematchTacticsOpen && !$('#prematch-modal').classList.contains('hidden')) updatePrematchTacticsUI();
    else renderCurrent();
  }

  function startDueMatch() {
    const due = prematchDue || E.dueMatchInfo(state);
    prematchDue = null;
    prematchTacticsOpen = false;
    hideModal('prematch-modal');
    if (!due) { toast('Aucun match à jouer pour le moment.', 'warn'); return; }
    if (due.kind === 'friendly') { playFriendlyAction(due.friendlyId); return; }
    if (due.kind === 'league') { playMatch(); return; }
    if (due.kind === 'cup') { playCupRoundAction(due.cupId); return; }
    if (due.kind === 'ucl') { playEuropeRoundAction(); return; }
    if (due.kind === 'uel') { playEuropaRoundAction(); return; }
    if (due.kind === 'continental') { playMondeAction(due.compKind); return; }
    toast('Compétition non reconnue.', 'warn');
  }

  function prematchCompKey(due) {
    if (!due) return 'league';
    if (due.kind === 'friendly') return 'friendly';
    if (due.kind === 'cup') return 'cup:' + (due.cupId || '');
    if (due.kind === 'ucl' || due.kind === 'uel') return due.kind;
    if (due.kind === 'continental') return due.compKind || 'continental';
    return 'league';
  }

  function renderPreMatch() {
    const due = prematchDue;
    if (!due) return;
    const compKey = prematchCompKey(due);
    const prematchCard = $('#prematch-card');
    if (prematchCard) prematchCard.classList.toggle('prematch-card--tactics', prematchTacticsOpen);
    const home = clubOf(due.home) || clubOf(state.clubId);
    const away = clubOf(due.away) || clubOf(state.clubId);
    const userHome = due.home === state.clubId;
    const table = E.tableView(state);
    const rowOf = id => table.find(r => r.club.id === id);
    const myRow = rowOf(state.clubId);
    const oppRow = rowOf(userHome ? due.away : due.home);
    const oppId = userHome ? due.away : due.home;
    const opp = clubOf(oppId);
    const squad = E.squadOf(state);
    const out = squad.filter(p => E.isInjured(state, p) || p.called > 0 || E.isSuspended(p, compKey));
    const avg = list => list.length ? Math.round(list.reduce((a, p) => a + p.overall, 0) / list.length) : 0;
    const star = list => list.slice().sort((a, b) => b.overall - a.overall)[0];
    const keyMine = star(squad);
    const oppSquad = state.players.filter(p => p.clubId === oppId);
    const keyOpp = star(oppSquad);

    if (prematchTacticsOpen) {
      E.ensureTactics(state);
      const t = state.tactics;
      const formation = D.FORMATIONS[t.formation] || D.FORMATIONS['4-3-3'];
      const style = t.style || 'equilibre';
      const mentality = t.mentalityLevel != null ? Number(t.mentalityLevel) : 2;
      const shots = t.shots || 'equilibre';
      const subs = t.subs || 'normal';
      const formationButtons = Object.keys(D.FORMATIONS).map(key => {
        const on = key === t.formation;
        const tone = formationTone(key);
        return '<button type="button" data-action="prematch-formation" data-formation="' + key + '" aria-pressed="' + (on ? 'true' : 'false') + '" class="rounded-lg border px-1 py-2.5 text-center text-[10px] font-bold transition hover:shadow-sm ' + (on ? tone.active : tone.idle) + '">' +
          '<span class="flex items-center justify-center gap-1"><span class="inline-block w-1.5 h-1.5 rounded-full ' + (on ? 'bg-white/80' : tone.dot) + '"></span>' + key + '</span></button>';
      }).join('');
      const styleButtons = E.TACTIC_STYLES.map(s => {
        const tone = styleTone(s.key);
        return '<button type="button" data-action="set-tactic-style" data-style="' + s.key + '" class="flex items-center gap-1.5 rounded-lg border px-2.5 py-2.5 text-left transition hover:shadow-sm ' + (style === s.key ? tone.active : tone.idle) + '"><i data-lucide="' + s.icon + '" class="w-3.5 h-3.5 ' + (style === s.key ? 'text-white/80' : tone.icon) + '"></i><span class="text-[9.5px] font-semibold truncate">' + s.label + '</span></button>';
      }).join('');
      const mentalButtons = E.TACTIC_MENTALITY_LABELS.map((label, i) =>
        '<button type="button" data-action="set-tactic-mentality" data-level="' + i + '" class="' + pillTone(mentality === i, MENTALITY_TONES[i]) + '">' + label + '</button>').join('');
      const shotButtons = [['bas', 'Bas'], ['equilibre', 'Équilibré'], ['haut', 'Haut']].map(x =>
        '<button type="button" data-action="set-tactic-shots" data-shots="' + x[0] + '" class="' + pillTone(shots === x[0], SHOT_TONES[x[0]]) + '">' + x[1] + '</button>').join('');
      const subButtons = [['tot', 'Tôt'], ['normal', 'Normal'], ['tardif', 'Tardif'], ['jamais', 'Jamais']].map(x =>
        '<button type="button" data-action="set-tactic-subs" data-subs="' + x[0] + '" class="' + pillTone(subs === x[0], SUBS_TONES[x[0]]) + '">' + x[1] + '</button>').join('');
      const tonePrewarm = Object.values(UI_TONES).map(tone =>
        '<span class="' + tone.idle + ' ' + tone.active + ' ' + tone.dot + ' ' + tone.icon + ' ' + tone.chip + '"></span>').join('') +
        '<span class="bg-white/80 text-white/80"></span>';
      $('#prematch-card').innerHTML =
        '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
          '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-blue-700">Avant-match · Tactique</p>' +
            '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(home.name) + ' - ' + esc(away.name) + '</h3>' +
            '<p class="text-[10px] text-slate-500 mt-0.5">' + esc(due.label) + (due.date ? ' · ' + E.fmtDateLong(due.date) : '') + '</p></div>' +
          '<button type="button" data-action="prematch-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
        '</div></div>' +
        '<div class="p-5 space-y-4">' +
          '<div>' +
            '<div class="flex items-center justify-between gap-2 mb-1.5">' +
              '<p class="text-[8px] font-bold uppercase tracking-wider text-slate-400">Système de jeu</p>' +
              '<span data-prematch-formation-chip class="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[8px] font-bold text-indigo-700">' + t.formation + ' · ' + esc(formation.desc || '') + '</span>' +
            '</div>' +
            '<div class="grid grid-cols-3 sm:grid-cols-5 gap-1.5">' + formationButtons + '</div>' +
          '</div>' +
          '<div class="hidden" aria-hidden="true">' + tonePrewarm + '</div>' +
          '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
            '<div class="space-y-3">' +
              '<div><p class="text-[8px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">État d\'esprit</p><div class="flex flex-wrap gap-1">' + mentalButtons + '</div></div>' +
              '<div><p class="text-[8px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Style de jeu</p><div class="grid grid-cols-2 gap-1.5">' + styleButtons + '</div></div>' +
            '</div>' +
            '<div class="space-y-3">' +
              '<div class="grid grid-cols-2 gap-3">' +
                '<div><p class="text-[8px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Tirs</p><div class="flex flex-wrap gap-1">' + shotButtons + '</div></div>' +
                '<div><p class="text-[8px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Remplacements</p><div class="flex flex-wrap gap-1">' + subButtons + '</div></div>' +
              '</div>' +
              '<p class="text-[8.5px] leading-relaxed text-slate-500">Les réglages sont appliqués immédiatement et conservés pour ce match et les suivants.</p>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-4 border-t border-slate-100 flex items-center gap-2">' +
          '<button type="button" data-action="prematch-tactics-back" class="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[10px] font-semibold text-slate-700">Retour</button>' +
          '<button type="button" data-action="prematch-start" class="flex-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white">Coup d\'envoi</button>' +
        '</div>';
      refreshIcons();
      return;
    }

    const teamCol = (club, row, key, side) =>
      '<div class="flex flex-col items-center gap-1 text-center min-w-0">' + crest(club, 'lg') +
        '<p class="text-[12px] font-bold text-slate-900 mt-1 truncate max-w-full">' + esc(club.name) + '</p>' +
        '<p class="text-[8.5px] text-slate-500">' + (row ? ord(row.pos) + ' · ' + row.pts + ' pts' : '') + '</p>' +
        '<div class="flex gap-0.5 mt-1">' + formPills(E.formOf(state, club.id), 5) + '</div>' +
        (key ? '<p class="text-[8px] text-slate-400 mt-1">' + esc(key.name) + ' · ' + key.overall + '</p>' : '') +
      '</div>';

    const styleLabel = (E.TACTIC_STYLES.find(s => s.key === (state.tactics.style || 'equilibre')) || {}).label || 'Équilibré';
    const mentalLabel = E.TACTIC_MENTALITY_LABELS[state.tactics.mentalityLevel != null ? state.tactics.mentalityLevel : 2] || 'Neutre';
    const subsLabel = ({ tot: 'Tôt', normal: 'Normal', tardif: 'Tardif', jamais: 'Jamais' })[state.tactics.subs || 'normal'] || 'Normal';
    const styleToneObj = styleTone(state.tactics.style || 'equilibre');
    const mentalToneObj = uiTone(MENTALITY_TONES[state.tactics.mentalityLevel != null ? state.tactics.mentalityLevel : 2]);
    const subsToneObj = uiTone(SUBS_TONES[state.tactics.subs || 'normal']);

    $('#prematch-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">Avant-match</p>' +
          '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(due.label) + '</h3>' +
          '<p class="text-[10px] text-slate-500 mt-0.5">' + (due.date ? E.fmtDateLong(due.date) : '') + ' · ' + esc((clubOf(due.home) || {}).stadiumName || '') + '</p></div>' +
        '<button type="button" data-action="prematch-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button>' +
      '</div></div>' +
      '<div class="p-5">' +
        '<div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">' +
          teamCol(home, myRow && userHome ? myRow : (oppRow && !userHome ? oppRow : null), userHome ? keyMine : keyOpp, 'home') +
          '<div class="text-center px-2"><p class="text-[9px] font-bold uppercase tracking-widest text-slate-400">vs</p><p class="mt-1 text-[9px] font-semibold text-slate-500">' + (userHome ? 'Domicile' : 'Extérieur') + '</p></div>' +
          teamCol(away, myRow && !userHome ? myRow : (oppRow && userHome ? oppRow : null), !userHome ? keyMine : keyOpp, 'away') +
        '</div>' +
        '<div class="grid grid-cols-3 gap-2 mt-4 text-center">' +
          '<div class="rounded-lg border border-blue-100 bg-blue-50 py-2"><p class="text-[13px] font-bold text-blue-900">' + avg(squad) + '</p><p class="text-[7px] font-semibold uppercase tracking-wider text-blue-500">Votre OVR</p></div>' +
          '<div class="rounded-lg border border-indigo-100 bg-indigo-50 py-2"><p class="text-[13px] font-bold text-indigo-900">' + state.tactics.formation + '</p><p class="text-[7px] font-semibold uppercase tracking-wider text-indigo-500">Système</p></div>' +
          '<div class="rounded-lg border py-2 ' + (out.length ? 'border-rose-100 bg-rose-50' : 'border-emerald-100 bg-emerald-50') + '"><p class="text-[13px] font-bold ' + (out.length ? 'text-rose-900' : 'text-emerald-900') + '">' + out.length + '</p><p class="text-[7px] font-semibold uppercase tracking-wider ' + (out.length ? 'text-rose-500' : 'text-emerald-500') + '">Indisponibles</p></div>' +
        '</div>' +
        '<div class="mt-3 rounded-xl border border-slate-100 p-3 text-[9.5px] text-slate-600 space-y-1.5">' +
          '<div class="flex items-center justify-between gap-2"><span>Style</span><span class="rounded-md border px-2 py-0.5 text-[8px] font-bold ' + styleToneObj.chip + '">' + esc(styleLabel) + '</span></div>' +
          '<div class="flex items-center justify-between gap-2"><span>État d\'esprit</span><span class="rounded-md border px-2 py-0.5 text-[8px] font-bold ' + mentalToneObj.chip + '">' + esc(mentalLabel) + '</span></div>' +
          '<div class="flex items-center justify-between gap-2"><span>Remplacements</span><span class="rounded-md border px-2 py-0.5 text-[8px] font-bold ' + subsToneObj.chip + '">' + esc(subsLabel) + '</span></div>' +
        '</div>' +
        (out.length ? '<div class="mt-3"><p class="text-[8px] font-bold uppercase tracking-wider text-slate-400 mb-1">Indisponibles</p>' + out.slice(0, 5).map(p => '<p class="text-[9px] text-slate-600">' + esc(p.name) + ' · ' + (E.isSuspended(p, compKey) ? 'suspendu ' + esc(E.suspensionLabel(state, compKey)) + ' (' + E.suspensionCount(p, compKey) + ' match' + (E.suspensionCount(p, compKey) > 1 ? 's' : '') + ')' : E.isInjured(state, p) ? E.injuryLabel(p) : 'sélection') + '</p>').join('') + '</div>' : '') +
        '<div class="mt-4 flex items-center gap-2">' +
          '<button type="button" data-action="prematch-start" class="flex-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-3 text-[12px] font-bold text-white">Coup d\'envoi</button>' +
          '<button type="button" data-action="prematch-tactics" class="rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-4 py-3 text-[11px] font-semibold text-indigo-700">Tactique</button>' +
        '</div>' +
      '</div>';
    refreshIcons();
  }

  function playFriendlyAction(id) {
    const out = E.playFriendly(state, id);
    if (out.error) { toast(out.error, 'warn'); return; }
    E.save(state);
    openMatchLive(out);
    renderHeader();
  }

  function playCupRoundAction(cupId) {
    const cup = (state.cups && state.cups[cupId]) || state.cup;
    const out = E.playCupRound(state, cupId);
    if (out.error) { toast(out.error, 'warn'); return; }
    E.save(state);
    if (out.userResult) {
      const ur = out.userResult;
      openCompetitionPostMatch({
        compName: (cup ? cup.name : 'Coupe') + ' · ' + out.meta.label,
        homeId: ur.homeId, awayId: ur.awayId, hg: ur.hg, ag: ur.ag,
        result: ur.result, pens: ur.pens, winner: ur.winner
      });
    } else {
      toast('Tour joué — vous êtes exempté.');
    }
    renderCurrent();
  }

  /* ── Récompenses de fin de saison ──────────────────────── */
  function renderRecompenses() {
    let awards = state.awards && state.awards.length ? state.awards[state.awards.length - 1] : null;
    if (!awards && state.seasonOver && E.computeAwards) {
      awards = E.computeAwards(state);
      state.awards = [awards];
      E.save(state);
    }

    const clubName = id => ((clubOf(id) || {}).name || '—');
    const weeks = (state.weeklyAwards || []).filter(w => w.season === state.season).slice().reverse();
    if (!awards && !weeks.length) {
      $('#view-recompenses').innerHTML = '<div class="panel"><div class="panel-head"><div><p class="panel-title">Récompenses</p><p class="panel-sub">Palmarès de la saison</p></div></div><div class="p-5 text-[11px] text-slate-600">Jouez une journée de championnat pour découvrir l\'équipe de la semaine. Le Ballon d\'Or, le Golden Boy et l\'équipe-type arrivent en fin de saison.</div></div>';
      return;
    }

    let weeklyPanel = '';
    if (weeks.length) {
      const selected = weeks.find(w => Number(w.round) === Number(awardWeek)) || weeks[0];
      const weekTabs = weeks.slice(0, 8).map(w =>
        '<button type="button" data-action="award-week" data-round="' + w.round + '" class="euro-tab ' + (selected.round === w.round ? 'is-on' : '') + '">J' + w.round + '</button>'
      ).join('');
      const weeklyTeam = (selected.team || []).map(p =>
        '<div class="mini-row"><span class="mini-row__tag">' + esc(p.pos) + '</span><div class="min-w-0 flex-1"><p class="mini-row__main truncate">' + esc(p.name) + '</p><p class="mini-row__sub">' + esc(clubName(p.clubId)) + '</p></div><span class="text-[10px] font-bold text-slate-900">' + Number(p.rating || 0).toFixed(1) + '</span></div>'
      ).join('');
      const best = selected.player || null;
      weeklyPanel =
        '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">Équipe de la semaine</p><p class="panel-sub">Journée ' + selected.round + ' · ' + E.fmtDateShort(selected.date || '') + '</p></div><div class="euro-tabs">' + weekTabs + '</div></div>' +
          '<div class="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-3 p-4">' +
            '<div class="rounded-xl border border-indigo-100 bg-indigo-50 p-3">' +
              '<p class="text-[8px] font-bold uppercase tracking-wider text-indigo-500">Joueur de la semaine</p>' +
              (best ? '<p class="text-[14px] font-bold text-indigo-950 mt-1">' + esc(best.name) + '</p><p class="text-[9px] text-indigo-700">' + esc(clubName(best.clubId)) + ' · ' + esc(best.pos) + ' · ' + Number(best.rating || 0).toFixed(1) + '</p><p class="text-[8.5px] text-indigo-600 mt-1">' + Number(best.goals || 0) + ' but(s) · ' + Number(best.assists || 0) + ' passe(s)</p>' : '<p class="text-[10px] text-indigo-700 mt-1">Non attribué</p>') +
            '</div>' +
            '<div class="px-1">' + (weeklyTeam || '<p class="text-[10px] text-slate-500">Équipe indisponible.</p>') + '</div>' +
          '</div></div>';
    }

    let monthlyPanel = '';
    const months = (state.monthlyAwards || []).filter(m => m.season === state.season).slice().reverse();
    if (months.length) {
      const latest = months[0];
      const p = latest.player || {};
      const history = months.slice(0, 6).map(m =>
        '<div class="mini-row"><span class="mini-row__tag">' + esc((m.label || '').split(' ')[0].slice(0, 4)) + '</span><div class="min-w-0 flex-1"><p class="mini-row__main truncate">' + esc(m.player ? m.player.name : '—') + '</p><p class="mini-row__sub">' + esc(clubName(m.player ? m.player.clubId : '')) + '</p></div><span class="text-[10px] font-bold text-slate-900">' + Number(m.player ? m.player.rating : 0).toFixed(1) + '</span></div>'
      ).join('');
      monthlyPanel =
        '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">Joueur du mois</p><p class="panel-sub">' + esc(latest.label || latest.month) + ' · championnat</p></div><span class="chip-stat bg-amber-50 text-amber-700">' + months.length + ' mois</span></div>' +
          '<div class="grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-3 p-4">' +
            '<div class="rounded-xl border border-amber-100 bg-amber-50 p-4">' +
              '<p class="text-[8px] font-bold uppercase tracking-wider text-amber-600">Meilleur joueur du mois</p>' +
              '<p class="text-[17px] font-bold text-amber-950 mt-1">' + esc(p.name || '—') + '</p>' +
              '<p class="text-[9.5px] text-amber-700">' + esc(clubName(p.clubId)) + ' · ' + esc(p.pos || '') + ' · note ' + Number(p.rating || 0).toFixed(2) + '</p>' +
              '<p class="text-[9px] text-amber-700 mt-1">' + Number(p.apps || 0) + ' match(s) · ' + Number(p.goals || 0) + ' but(s) · ' + Number(p.assists || 0) + ' passe(s)</p>' +
            '</div>' +
            '<div class="px-1">' + history + '</div>' +
          '</div></div>';
    }

    let seasonPanel = '';
    if (awards) {
      const card = (label, player, sub) => player
        ? '<div class="award-card"><p class="award-card__label">' + label + '</p><p class="award-card__name">' + esc(player.name) + '</p><p class="award-card__meta">' + esc(clubName(player.clubId)) + ' · ' + esc(player.pos) + '</p>' + (sub ? '<p class="award-card__value">' + sub + '</p>' : '') + '</div>'
        : '<div class="award-card"><p class="award-card__label">' + label + '</p><p class="award-card__meta">Non attribué</p></div>';
      const cards =
        card('Ballon d\'Or', awards.mvp, 'Note ' + (awards.mvp ? awards.mvp.rating : '')) +
        card('Golden Boy', awards.young, awards.young ? 'Note ' + awards.young.rating : '') +
        card('Golden Glove', awards.keeper, awards.keeper ? 'Note ' + awards.keeper.rating : '') +
        card('Meilleur buteur', awards.scorer, awards.scorer ? awards.scorer.goals + ' buts' : '') +
        card('Meilleur passeur', awards.assister, awards.assister ? awards.assister.assists + ' passes' : '');
      const team = awards.team && awards.team.length
        ? awards.team.map(player => '<div class="mini-row"><span class="mini-row__tag">' + esc(player.pos) + '</span><div class="min-w-0 flex-1"><p class="mini-row__main truncate">' + esc(player.name) + '</p><p class="mini-row__sub">' + esc(clubName(player.clubId)) + '</p></div><span class="text-[10px] font-bold text-slate-900">' + player.rating.toFixed(1) + '</span></div>').join('')
        : '<p class="py-2 text-[10px] text-slate-500">Équipe-type indisponible.</p>';
      const history = state.awards.slice().reverse().map(item =>
        '<div class="mini-row"><span class="mini-row__tag">S' + item.season + '</span><div class="min-w-0 flex-1"><p class="mini-row__main">' + esc(item.mvp ? item.mvp.name : '—') + '</p><p class="mini-row__sub">Ballon d\'Or · ' + esc(item.scorer ? item.scorer.name : '—') + ' meilleur buteur</p></div></div>'
      ).join('');
      seasonPanel =
        '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">Palmarès · Saison ' + awards.season + '</p><p class="panel-sub">Les meilleurs de la saison</p></div></div><div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 p-4">' + cards + '</div></div>' +
        '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Équipe-type</p><p class="panel-sub">4-3-3 de la saison</p></div></div><div class="px-4 py-1">' + team + '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Historique</p><p class="panel-sub">Les Ballons d\'Or du club et du championnat</p></div></div><div class="px-4 py-1">' + (history || '<p class="py-2 text-[10px] text-slate-500">Aucun historique.</p>') + '</div></div>' +
        '</div>';
    } else {
      seasonPanel = '<div class="panel"><div class="panel-head"><div><p class="panel-title">Palmarès de la saison</p><p class="panel-sub">En attente</p></div></div><div class="p-5 text-[10.5px] text-slate-600">Le Ballon d\'Or, le Golden Boy, le Golden Glove et l\'équipe-type seront attribués à la fin de la saison.</div></div>';
    }

    $('#view-recompenses').innerHTML = weeklyPanel + monthlyPanel + seasonPanel;
  }

  /* ── Sélections : Euro & Coupe du monde ─────────────────── */
  function nationName(code) {
    const nation = state.nations && state.nations[code];
    return nation ? nation.name : code;
  }

  let selectionsTab = 'euro';

  function selTabs() {
    const tabs = [
      ['euro', 'Euro'],
      ['copa', 'Copa América'],
      ['afcon', 'CAN'],
      ['asian', 'Coupe d\'Asie'],
      ['wc', 'Coupe du monde']
    ];
    return '<div class="euro-tabs mb-4">' + tabs.map(tab =>
      '<button type="button" data-action="sel-tab" data-tab="' + tab[0] + '" class="euro-tab ' + (selectionsTab === tab[0] ? 'is-on' : '') + '">' + tab[1] + '</button>'
    ).join('') + '</div>';
  }

  function renderTournament(comp, kind) {
    if (!comp) {
      return '<div class="panel"><div class="p-5 text-[11px] text-slate-600">Aucun tournoi international.</div></div>';
    }
    if (!comp.active || comp.stage === 'waiting') {
      const next = comp.nextEdition || comp.edition || '';
      const conf = kind === 'wc' ? 'FIFA · Coupe du monde'
        : kind === 'euro' ? 'UEFA · Euro'
        : kind === 'copa' ? 'CONMEBOL · Copa América'
        : kind === 'afcon' ? 'CAF · Coupe d\'Afrique des nations'
        : 'AFC · Coupe d\'Asie';
      return '<div class="panel mb-4"><div class="p-5">' +
        '<p class="text-[9px] font-bold uppercase tracking-[.18em] text-slate-500">' + conf + '</p>' +
        '<h3 class="text-[22px] font-bold mt-1 text-slate-900">' + esc(comp.name) + '</h3>' +
        '<p class="text-[11px] text-slate-600 mt-2">Prochaine édition : <b>' + esc(String(next)) + '</b></p>' +
        '<p class="text-[10px] text-slate-500 mt-1">La compétition se joue automatiquement à sa date du calendrier. Vous n’avez rien à déclencher.</p>' +
        '<span class="chip-stat bg-slate-100 text-slate-600 mt-3 inline-block">En attente</span>' +
        '</div></div>';
    }

    const isWc = kind === 'wc';
    const isContinental = kind === 'copa' || kind === 'afcon' || kind === 'asian';
    const meta = isWc ? E.worldCupMeta(state)
      : kind === 'euro' ? E.euroMeta(state)
      : kind === 'copa' ? E.copaMeta(state)
      : kind === 'afcon' ? E.afconMeta(state)
      : E.asianMeta(state);
    const confLabel = isWc ? 'FIFA · Coupe du monde'
      : kind === 'euro' ? 'UEFA · Euro'
      : kind === 'copa' ? 'CONMEBOL · Copa América'
      : kind === 'afcon' ? 'CAF · Coupe d\'Afrique des nations'
      : 'AFC · Coupe d\'Asie';
    const title = isWc ? 'Coupe du monde ' + comp.year
      : kind === 'euro' ? 'Euro ' + (comp.edition || comp.season)
      : comp.name + ' ' + comp.edition;
    const winner = comp.winner ? nationName(comp.winner) : null;
    const tableOf = (index) => (isWc ? E.wcGroupTable(state, index)
      : kind === 'euro' ? E.euroGroupTable(state, index)
      : kind === 'copa' ? E.copaGroupTable(state, index)
      : kind === 'afcon' ? E.afconGroupTable(state, index)
      : E.asianGroupTable(state, index));
    const scorerLine = (events) => {
      if (!events || !events.length) return '';
      return events.filter(e => e.type === 'goal').slice(0, 6).map(e => e.min + "' ⚽ " + e.playerName).join(' · ');
    };

    const groups = (comp.groups || []).map((group, index) => {
      const table = tableOf(index);
      const rows = table.map(row =>
        '<div class="euro-row ' + (row.pos <= 2 ? 'is-top' : row.pos === 3 ? 'is-mid' : 'is-out') + '">' +
          '<span class="euro-row__pos">' + row.pos + '</span>' +
          '<span class="euro-row__name">' + esc(nationName(row.code)) + '</span>' +
          '<span class="euro-row__num">' + row.mp + '</span>' +
          '<span class="euro-row__num">' + (row.gd > 0 ? '+' : '') + row.gd + '</span>' +
          '<span class="euro-row__pts">' + row.pts + '</span>' +
        '</div>'
      ).join('');
      return '<div class="panel"><div class="panel-head"><div><p class="panel-title">Groupe ' + String.fromCharCode(65 + index) + '</p></div></div>' +
        '<div class="euro-head"><span>#</span><span>Nation</span><span>J</span><span>Diff.</span><span>Pts</span></div>' +
        '<div>' + rows + '</div></div>';
    }).join('');

    const bracket = comp.knockout
      ? '<div class="panel mt-4"><div class="panel-head"><div><p class="panel-title">' + esc(comp.knockout.label) + '</p><p class="panel-sub">' + comp.knockout.ties.length + ' affiche' + (comp.knockout.ties.length > 1 ? 's' : '') + '</p></div></div><div class="px-4 py-2">' +
        comp.knockout.ties.map(tie =>
          '<div class="pt-1">' +
            '<div class="cup-fixture">' +
              '<span class="cup-fixture__team cup-fixture__team--home">' + esc(nationName(tie.a)) + '</span>' +
              '<span class="cup-fixture__vs">' + (tie.hg != null ? tie.hg + ' - ' + tie.ag + (tie.pens ? ' (tab)' : '') : 'vs') + '</span>' +
              '<span class="cup-fixture__team">' + esc(nationName(tie.b)) + '</span>' +
            '</div>' +
            (scorerLine(tie.events) ? '<p class="text-[8px] text-slate-400 px-1 pb-1 leading-tight">' + esc(scorerLine(tie.events)) + '</p>' : '') +
          '</div>'
        ).join('') + '</div></div>'
      : '';
    const lastDay = comp.stage === 'groups' && comp.matchday > 0 ? ((comp.results || [])[comp.matchday - 1] || []) : [];
    const resultsPanel = lastDay.length
      ? '<div class="panel mt-4"><div class="panel-head"><div><p class="panel-title">Résultats · Journée ' + comp.matchday + '</p><p class="panel-sub">' + lastDay.length + ' matchs</p></div></div><div class="px-4 py-2">' +
        lastDay.map(m => {
          const ev = scorerLine(m.events);
          return '<div class="pt-1"><div class="cup-fixture">' +
            '<span class="cup-fixture__team cup-fixture__team--home">' + esc(nationName(m.home)) + '</span>' +
            '<span class="cup-fixture__vs">' + m.hg + ' - ' + m.ag + '</span>' +
            '<span class="cup-fixture__team">' + esc(nationName(m.away)) + '</span>' +
          '</div>' + (ev ? '<p class="text-[8px] text-slate-400 px-1 pb-1 leading-tight">' + esc(ev) + '</p>' : '') + '</div>';
        }).join('') + '</div></div>'
      : '';
    const historyPanel = comp.history && comp.history.length
      ? '<div class="panel mt-4"><div class="panel-head"><div><p class="panel-title">Tours précédents</p><p class="panel-sub">Résultats et buteurs</p></div></div><div class="px-4 py-1">' +
        comp.history.slice().reverse().map(round =>
          '<div class="mini-row"><span class="mini-row__tag">' + esc((round.label || '').slice(0, 9)) + '</span><div class="min-w-0 flex-1"><p class="mini-row__main">' + esc(round.label || '') + '</p>' +
            round.ties.map(tie => '<p class="mini-row__sub">' + esc(nationName(tie.a)) + ' ' + tie.hg + '-' + tie.ag + ' ' + esc(nationName(tie.b)) + (tie.pens ? ' (tab)' : '') +
              (scorerLine(tie.events) ? '<br><span class="text-[8px] text-slate-400">' + esc(scorerLine(tie.events)) + '</span>' : '') + '</p>').join('') +
          '</div></div>').join('') + '</div></div>'
      : '';

    const columns = isWc || isContinental ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4' : 'grid grid-cols-1 lg:grid-cols-2 gap-4';

    return '<div class="panel mb-4"><div class="p-5"><div class="flex flex-wrap items-start justify-between gap-3">' +
        '<div><p class="text-[9px] font-bold uppercase tracking-[.18em] text-emerald-700">' + confLabel + '</p>' +
          '<h3 class="text-[22px] font-bold mt-1 text-slate-900">' + esc(title) + '</h3>' +
          '<p class="text-[11px] text-slate-600 mt-1">' + (meta ? esc(meta.label) : 'Terminé') + (meta && meta.date ? ' · ' + E.fmtDateLong(meta.date) : '') + ' · ' + (comp.groups || []).length + ' groupes de 4</p>' +
          (winner ? '<p class="text-[11px] font-semibold text-slate-900 mt-2">Vainqueur : ' + esc(winner) + '</p>' : '') +
        '</div>' +
        '<div class="text-right"><span class="chip-stat bg-slate-100 text-slate-700">' + (comp.stage === 'done' ? 'Terminé' : 'En cours') + '</span>' +
          '<p class="mt-2 text-[9px] font-semibold text-emerald-700">Simulation automatique</p>' +
          '<p class="text-[8.5px] text-slate-400">à la date du calendrier</p>' +
        '</div>' +
      '</div></div></div>' +
      '<div class="' + columns + '">' + groups + '</div>' + resultsPanel + bracket + historyPanel;
  }

  function nationalCoachPanel(job) {
    E.ensureNationalCallups(state);
    const pool = E.nationalCallupPool(state);
    const called = (state.nationalCallups || []).map(String);
    const squad = pool.filter(p => called.indexOf(String(p.id)) >= 0);
    const top = squad.slice(0, 11);
    return '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">Votre sélection · ' + esc(job.name) + '</p>' +
        '<p class="panel-sub">' + squad.length + ' convoqués · force ' + Math.round(job.strength || 70) + '</p></div>' +
        '<button type="button" data-action="callups-open" class="rounded-lg bg-slate-900 px-3 py-2 text-[9px] font-bold text-white">Composer la liste</button></div>' +
      '<div class="px-4 py-2 text-[9.5px] text-slate-600">' + top.map(p => esc(p.name) + ' (' + (p.overall || 0) + ')').join(' · ') + '</div>' +
    '</div>';
  }

  function renderSelections() {
    ensureNationalData();
    const kind = selectionsTab;
    const comp = kind === 'wc' ? state.worldCup
      : kind === 'euro' ? state.euro
      : kind === 'copa' ? state.copa
      : kind === 'afcon' ? state.afcon
      : state.asianCup;
    const job = E.nationalJobOf(state);
    $('#view-selections').innerHTML = (job ? nationalCoachPanel(job) : '') + selTabs() + renderTournament(comp, kind);
  }

  function openCallups() {
    const job = E.nationalJobOf(state);
    if (!job) { toast('Vous n\'entraînez aucune sélection.', 'warn'); return; }
    E.ensureNationalCallups(state);
    renderCallups();
    showModal('callups-modal');
    refreshIcons();
  }

  function renderCallups() {
    const job = E.nationalJobOf(state);
    if (!job) return;
    const pool = E.nationalCallupPool(state).slice(0, 40);
    const called = (state.nationalCallups || []).map(String);
    const rows = pool.map(p => {
      const on = called.indexOf(String(p.id)) >= 0;
      return '<label data-action="callup-toggle" data-pid="' + p.id + '" class="flex items-center gap-2.5 py-2 border-b border-slate-100 last:border-0 cursor-pointer">' +
        '<span class="w-5 h-5 rounded-md border-2 ' + (on ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white') + ' grid place-items-center shrink-0">' + (on ? '<i data-lucide="check" class="w-3 h-3 text-white"></i>' : '') + '</span>' +
        ovrBadge(p.overall) + posBadge(p.pos) +
        '<span class="min-w-0 flex-1"><span class="block text-[10px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</span>' +
        '<span class="block text-[8px] text-slate-400">' + esc(clubOf(p.clubId) ? clubOf(p.clubId).name : '') + ' · ' + p.age + ' ans</span></span>' +
      '</label>';
    }).join('');
    $('#callups-card').innerHTML =
      '<div class="p-5 border-b border-slate-100"><div class="flex items-start justify-between gap-3"><div>' +
        '<p class="text-[9px] font-bold uppercase tracking-[.16em] text-emerald-700">Liste des convoqués</p>' +
        '<h3 class="text-[18px] font-bold text-slate-900 mt-1">' + esc(job.name) + '</h3>' +
        '<p class="text-[10px] text-slate-500 mt-0.5">' + called.length + ' / 23 · la force de la sélection suit les 11 meilleurs.</p></div>' +
        '<button type="button" data-action="callups-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button></div></div>' +
      '<div class="p-4 max-h-[60vh] overflow-y-auto">' + rows + '</div>' +
      '<div class="p-4 border-t border-slate-100 flex items-center justify-end gap-2"><button type="button" data-action="callups-close" class="rounded-lg bg-slate-900 px-4 py-2.5 text-[11px] font-bold text-white">Valider</button></div>';
    refreshIcons();
  }

  async function playTournamentAction(kind) {
    if (!window.FOOTLORD_ALL) toast('Chargement des sélections…');
    try { await ensureScoutRows(); } catch (e) { /* la simulation utilisera les noms générés */ }
    const out = kind === 'wc' ? E.playWorldCupRound(state)
      : kind === 'euro' ? E.playEuroRound(state)
      : kind === 'copa' ? E.playCopaRound(state)
      : kind === 'afcon' ? E.playAfconRound(state)
      : E.playAsianRound(state);
    if (out.error) { toast(out.error, 'warn'); return; }
    E.save(state);
    toast(out.meta ? out.meta.label : 'Tournoi joué.');
    renderCurrent();
  }

  /* ── Calendrier ─────────────────────────────────────────── */
  let calMonth = null;
  let calSelected = null;
  let calMode = 'list';

  function calShiftMonth(delta) {
    if (!calMonth) calMonth = E.todayISO(state).slice(0, 7);
    const parts = calMonth.split('-').map(Number);
    const d = new Date(Date.UTC(parts[0], parts[1] - 1 + delta, 1));
    calMonth = d.toISOString().slice(0, 7);
    calSelected = null;
  }

  function calTypeLabel(type) {
    return {
      league: 'Championnat', cup: 'Coupe', ucl: 'LDC', uel: 'Europa',
      supercup: 'Supercoupe', mercato: 'Mercato', break: 'Trêve', offer: 'Offre',
      national: 'Sélections', friendly: 'Amical'
    }[type] || 'Match';
  }

  function renderCalendrier() {
    const today = E.todayISO(state);
    const cal = E.ensureCalendar(state);
    if (!calMonth) calMonth = today.slice(0, 7);
    const parts = calMonth.split('-').map(Number);
    const year = parts[0];
    const month = parts[1];
    const first = new Date(Date.UTC(year, month - 1, 1));
    const lead = (first.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const events = E.calendarEvents(state);
    const byDate = {};
    events.forEach(e => {
      if (!byDate[e.date]) byDate[e.date] = [];
      byDate[e.date].push(e);
    });

    const cells = [];
    for (let i = 0; i < lead; i += 1) cells.push('<div class="cal-cell cal-cell--empty"></div>');
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = calMonth + '-' + String(d).padStart(2, '0');
      const list = byDate[iso] || [];
      const info = list.length ? ribbonEventInfo(list) : null;
      const classes = 'cal-cell' +
        (iso === today ? ' is-today' : '') +
        (iso === calSelected ? ' is-selected' : '') +
        (info ? ' has-event' : '') +
        (info && info.result ? ' is-' + info.result : '') +
        (info && info.type === 'offer' ? ' is-offer' : '') +
        (info && info.mine === false ? ' is-out' : '');
      cells.push('<button type="button" class="' + classes + '" data-action="cal-day" data-date="' + iso + '">' +
        '<span class="cal-num">' + d + '</span>' +
        (info
          ? '<span class="cal-cell__event">' +
              '<span class="cal-cell__meta"><span class="cal-cell__tag cal-cell__tag--' + info.type + '">' + esc(info.typeLabel) + '</span>' +
                (info.venue ? '<span class="cal-cell__venue cal-cell__venue--' + info.venueTone + '">' + esc(info.venue) + '</span>' : '') +
                (info.extra > 0 ? '<span class="cal-cell__more">+' + info.extra + '</span>' : '') +
              '</span>' +
              '<span class="cal-cell__detail">' + esc(info.detail) + '</span>' +
            '</span>'
          : '') +
      '</button>');
    }
    while (cells.length % 7 !== 0) cells.push('<div class="cal-cell cal-cell--empty"></div>');

    const monthNames = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const monthName = monthNames[month - 1];
    const monthEvents = events.filter(e => e.date.slice(0, 7) === calMonth);
    const selectedEvents = calSelected ? (byDate[calSelected] || []) : null;
    const next = E.nextEvent(state);
    const mercato = E.mercatoInfo(state);

    const venueOf = (e) => {
      if (e.mine === false && (e.type === 'ucl' || e.type === 'uel' || e.type === 'cup')) {
        return [e.note === 'Éliminé' ? 'ÉLIMINÉ' : e.note === 'Non qualifié' ? 'NON QUALIFIÉ' : 'SANS VOUS', 'muted'];
      }
      if (e.type === 'league') {
        if (String(e.detail || '').indexOf('vs ') === 0) return ['DOM.', 'home'];
        if (String(e.detail || '').indexOf('@ ') === 0) return ['EXT.', 'away'];
      }
      if (/aller/i.test(e.detail || '')) return ['ALLER', 'home'];
      if (/retour/i.test(e.detail || '')) return ['RETOUR', 'away'];
      return null;
    };
    const eventRow = e => {
      const venue = venueOf(e);
      let detail = e.detail;
      if (e.type === 'league') {
        const fx = state.fixtures.find(f => f.round === e.round && (f.home === state.clubId || f.away === state.clubId));
        if (fx && fx.played) {
          const userHome = fx.home === state.clubId;
          const gf = userHome ? fx.hg : fx.ag;
          const ga = userHome ? fx.ag : fx.hg;
          detail = gf + '-' + ga + ' · ' + detail;
        }
      }
      return '<div class="cal-event cal-event--' + e.type + (e.played ? ' is-done' : '') + '">' +
        '<span class="cal-event__date">' + E.fmtDateShort(e.date) + '</span>' +
        '<span class="cal-event__tag">' + calTypeLabel(e.type) + '</span>' +
        (venue ? '<span class="cal-venue cal-venue--' + venue[1] + '">' + venue[0] + '</span>' : '') +
        '<div class="min-w-0 flex-1"><p class="cal-event__main">' + esc(e.label) + '</p><p class="cal-event__sub">' + esc(detail) + '</p></div>' +
        (e.offerId ? '<button type="button" data-action="open-incoming-offer" data-id="' + e.offerId + '" class="cal-offer-btn">Voir</button>' : '') +
        '<span class="cal-event__state">' + (e.played ? 'Joué' : e.date < today ? 'En attente' : (e.date === today ? 'Aujourd\'hui' : 'À venir')) + '</span>' +
      '</div>';
    };

    const dayPanel = selectedEvents
      ? '<div class="panel mb-4"><div class="panel-head"><div><p class="panel-title">' + E.fmtDateLong(calSelected) + '</p><p class="panel-sub">' + (selectedEvents.length ? selectedEvents.length + ' échéance' + (selectedEvents.length > 1 ? 's' : '') : 'Aucune échéance') + '</p></div><button type="button" data-action="cal-clear" class="ml-auto text-[10px] font-semibold text-slate-500 hover:text-slate-900">Fermer</button></div><div class="px-4 py-1">' +
        (selectedEvents.length ? selectedEvents.map(eventRow).join('') : '<p class="py-3 text-[10px] text-slate-500">Journée libre.</p>') + '</div></div>'
      : '';

    const upcoming = events.filter(e => !e.played && e.date >= today && e.type !== 'mercato' && e.type !== 'break').slice(0, 5);

    const playedEvents = events
      .filter(e => e.played && e.type !== 'mercato' && e.type !== 'break')
      .sort((a, b) => b.date.localeCompare(a.date));
    const futureEvents = events
      .filter(e => !e.played && e.date >= today && e.type !== 'break' && e.type !== 'mercato')
      .sort((a, b) => a.date.localeCompare(b.date));
    const mercatoPanel = '<div class="panel"><div class="panel-head"><div><p class="panel-title">Mercato</p><p class="panel-sub">Fenêtres de transferts</p></div></div><div class="px-4 py-2">' +
      cal.windows.map(w => '<div class="cal-event cal-event--mercato' + (today > w.close ? ' is-done' : '') + '"><span class="cal-event__date">' + E.fmtDateShort(w.open) + '</span><div class="min-w-0 flex-1"><p class="cal-event__main">' + esc(w.label) + '</p><p class="cal-event__sub">Du ' + E.fmtDateShort(w.open) + ' au ' + E.fmtDateShort(w.close) + '</p></div><span class="cal-event__state">' + (today >= w.open && today <= w.close ? 'Ouvert' : today < w.open ? 'À venir' : 'Fermé') + '</span></div>').join('') +
      '</div></div>';

    const listBody =
      '<div class="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] gap-4">' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Résultats</p><p class="panel-sub">' + playedEvents.length + ' rencontre' + (playedEvents.length > 1 ? 's' : '') + ' jouée' + (playedEvents.length > 1 ? 's' : '') + '</p></div><span class="chip-stat bg-slate-100 text-slate-600">Saison ' + E.seasonLabel(state) + '</span></div><div class="px-4 py-1">' +
          (playedEvents.length ? playedEvents.map(eventRow).join('') : '<p class="py-3 text-[10px] text-slate-500">Aucun résultat pour l\'instant.</p>') +
        '</div></div>' +
        '<div class="space-y-4"><div class="panel"><div class="panel-head"><div><p class="panel-title">À venir</p><p class="panel-sub">' + futureEvents.length + ' échéance' + (futureEvents.length > 1 ? 's' : '') + '</p></div></div><div class="px-4 py-1">' +
          (futureEvents.length ? futureEvents.map(eventRow).join('') : '<p class="py-3 text-[10px] text-slate-500">Aucune échéance à venir.</p>') +
        '</div></div>' + mercatoPanel + '</div>' +
      '</div>';

    const monthBody =
      dayPanel +
      '<div class="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-4">' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">' + monthName + ' ' + year + '</p><p class="panel-sub">' + monthEvents.length + ' échéance' + (monthEvents.length > 1 ? 's' : '') + ' ce mois</p></div></div>' +
          '<div class="cal-weekdays"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>' +
          '<div class="cal-grid">' + cells.join('') + '</div>' +
          '<div class="cal-legend"><span><i class="cal-dot cal-dot--league"></i>Championnat</span><span><i class="cal-dot cal-dot--cup"></i>Coupe</span><span><i class="cal-dot cal-dot--ucl"></i>LDC</span><span><i class="cal-dot cal-dot--uel"></i>Europa</span><span><i class="cal-dot cal-dot--offer"></i>Offre</span><span><i class="cal-dot cal-dot--mercato"></i>Mercato</span><span><i class="cal-dot cal-dot--break"></i>Trêve</span></div>' +
        '</div>' +
        '<div class="space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Prochaines échéances</p><p class="panel-sub">Les rendez-vous à venir</p></div></div><div class="px-4 py-1">' +
            (upcoming.length ? upcoming.map(eventRow).join('') : '<p class="py-3 text-[10px] text-slate-500">Aucune échéance à venir.</p>') +
          '</div></div>' + mercatoPanel +
        '</div>' +
      '</div>' +
      '<div class="panel mt-4"><div class="panel-head"><div><p class="panel-title">' + monthName + ' ' + year + '</p><p class="panel-sub">Toutes les échéances du mois</p></div></div><div class="px-4 py-1">' +
        (monthEvents.length ? monthEvents.map(eventRow).join('') : '<p class="py-3 text-[10px] text-slate-500">Aucune échéance.</p>') +
      '</div></div>';

    const modeTabs = '<div class="flex gap-1 mr-1">' +
      '<button type="button" data-action="cal-mode" data-mode="list" class="euro-tab ' + (calMode === 'list' ? 'is-on' : '') + '">Liste</button>' +
      '<button type="button" data-action="cal-mode" data-mode="month" class="euro-tab ' + (calMode === 'month' ? 'is-on' : '') + '">Mois</button>' +
      '</div>';

    const monthNav = '<button type="button" data-action="cal-prev" class="cal-nav" title="Mois précédent"><i data-lucide="chevron-left" class="w-3.5 h-3.5"></i></button>' +
      '<button type="button" data-action="cal-today" class="cal-nav px-2.5">Aujourd\'hui</button>' +
      '<button type="button" data-action="cal-next" class="cal-nav" title="Mois suivant"><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i></button>';

    $('#view-calendrier').innerHTML =
      '<div class="page-bar"><div class="flex flex-wrap items-center gap-2">' +
        '<span class="chip-stat bg-slate-900 text-white"><i data-lucide="calendar-days" class="w-3.5 h-3.5"></i> ' + E.fmtDateLong(today) + '</span>' +
        '<span class="chip-stat ' + (mercato.open ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700') + '">' + (mercato.open ? 'Mercato ouvert · ferme le ' + E.fmtDateShort(mercato.closeDate) : 'Mercato fermé · ouvre le ' + E.fmtDateShort(mercato.openDate)) + '</span>' +
        (next ? '<span class="chip-stat bg-slate-100 text-slate-600">Prochaine échéance : ' + E.fmtDateShort(next.date) + ' · ' + esc(next.label) + '</span>' : '') +
      '</div><div class="flex items-center gap-1">' +
        '<button type="button" data-action="continue-time" class="rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-[9px] font-bold text-white"><i data-lucide="fast-forward" class="w-3 h-3 inline"></i> Avancer</button>' +
        modeTabs +
        (calMode === 'month' ? monthNav : '') +
      '</div></div>' +
      (calMode === 'list' ? listBody : monthBody);
  }

  /* ── Paramètres ─────────────────────────────────────────── */
  function renderParametres() {
    $('#view-parametres').innerHTML =
      '<div class="grid grid-cols-1 xl:grid-cols-2 gap-4">' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Sauvegarde</p><p class="panel-sub">Votre partie est enregistrée dans ce navigateur</p></div></div><div class="p-4">' +
          '<div class="flex items-center gap-2 text-[10px] text-slate-600"><i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-500"></i> Sauvegarde automatique active</div>' +
          '<div class="mt-1 text-[9px] text-slate-400">Dernière sauvegarde : ' + new Date(state.updatedAt || Date.now()).toLocaleString('fr-FR') + '</div>' +
          '<div class="mt-4 flex flex-wrap gap-2"><button type="button" data-action="save-now" class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2 text-[10.5px] font-semibold text-white"><i data-lucide="save" class="w-3.5 h-3.5"></i> Sauvegarder</button>' +
          '<button type="button" data-action="export-save" class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-[10.5px] font-semibold text-slate-700"><i data-lucide="download" class="w-3.5 h-3.5"></i> Exporter</button></div>' +
        '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Carrière</p><p class="panel-sub">Informations du manager</p></div></div><div class="p-4 space-y-2 text-[10.5px]">' +
          '<div class="flex justify-between"><span class="text-slate-500">Manager</span><span class="font-semibold text-slate-800">' + esc(state.manager) + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Nationalité</span><span class="font-semibold text-slate-800 inline-flex items-center gap-1">' + flagHTML(state.managerNat || 'FR') + ' ' + esc(D.NAT_NAMES[state.managerNat || 'FR'] || 'France') + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Âge</span><span class="font-semibold text-slate-800">' + (state.managerAge || 40) + ' ans</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Style</span><span class="font-semibold text-slate-800 capitalize">' + esc(state.managerStyle || 'equilibre') + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Formation</span><span class="font-semibold text-slate-800">' + esc(state.tactics.formation) + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Club</span><span class="font-semibold text-slate-800">' + esc(clubOf(state.clubId).name) + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Saison</span><span class="font-semibold text-slate-800">' + E.seasonLabel(state) + '</span></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Journée</span><span class="font-semibold text-slate-800">' + Math.min(state.round + 1, E.roundsOf(state)) + ' / ' + E.roundsOf(state) + '</span></div>' +
        '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Match</p><p class="panel-sub">Options de simulation</p></div></div><div class="p-4"><div class="flex items-start justify-between gap-3"><div><p class="text-[11px] font-semibold text-slate-900">Remplacements automatiques</p><p class="text-[9px] text-slate-500 mt-0.5">Le staff suit le rythme choisi dans Tactique (tôt, normal, tardif) et adapte les minutes au score.</p></div><button type="button" data-action="toggle-auto-subs" class="rounded-full px-3 py-1.5 text-[9.5px] font-bold ' + (state.settings && state.settings.autoSubs ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500') + '">' + (state.settings && state.settings.autoSubs ? 'Activé' : 'Désactivé') + '</button></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Nouvelle carrière</p><p class="panel-sub">Cette action efface la partie en cours</p></div></div><div class="p-4"><p class="text-[10px] text-slate-500">Commencez avec un autre club ou un autre manager. La sauvegarde actuelle sera supprimée définitivement.</p><button type="button" data-action="reset-game" class="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-2 text-[10.5px] font-bold text-white"><i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Recommencer une carrière</button></div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">À propos</p></div></div><div class="p-4 text-[10px] text-slate-500 space-y-1.5"><p><b class="text-slate-800">Euro Foot Manager</b> · version 20261319</p><p>Jeu de gestion de football inspiré de l\'interface d\'Euro Coach Manager.</p><p>' + D.LEAGUES.length + ' ligues · ' + Object.keys(D.NAT_NAMES).length + ' nationalités · ' + state.players.length + ' joueurs dans la partie. Aucune donnée n\'est envoyée sur Internet.</p></div></div>' +
      '</div>';
  }

  /* ── Modale joueur ──────────────────────────────────────── */
  /* ── Fiche joueur (profil complet, version v2) ──────────── */
  function profileBar(label, value) {
    const color = value >= 80 ? '#16a34a' : value >= 65 ? '#f59e0b' : '#ef4444';
    return '<div class="efm-attr"><span>' + label.replace(/_/g, ' ') + '</span>' +
      '<i><b style="width:' + value + '%;background:' + color + '"></b></i>' +
      '<em>' + value + '</em></div>';
  }

  function openPlayer(pid, context) {
    const p = E.playerById(state, pid);
    if (!p) return;
    const tab = context === 'contract' ? 'contract' : context === 'market' ? 'market' : (playerTab || 'general');
    playerTab = tab;
    const club = p.clubId === '__free__' ? null : clubOf(p.clubId);
    const isMine = p.clubId === state.clubId;
    const marketEntry = state.market.find(m => m.pid === pid);
    D.ensureProfile(p);

    const mercatoOpen = E.isMercatoOpen(state);
    const entryKind = marketEntry ? (marketEntry.kind || 'transfer') : null;
    let action = '';
    let marketPanel = '';
    let contractBlock = '';
    if (isMine) {
      if (p.loanFrom) {
        action = '<span class="chip-stat bg-blue-50 text-blue-700">Joueur prêté</span>';
      } else {
        const toggle = (key, label, on, hint) =>
          '<label data-action="toggle-market" data-pid="' + p.id + '" data-key="' + key + '" class="w-full flex items-center justify-between gap-3 rounded-lg border ' +
            (on ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white') + ' px-3 py-2.5 cursor-pointer select-none">' +
            '<span class="flex items-start gap-2.5 min-w-0">' +
              '<span class="mt-0.5 w-5 h-5 rounded-md border-2 ' + (on ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white') + ' grid place-items-center shrink-0">' +
                (on ? '<i data-lucide="check" class="w-3 h-3 text-white"></i>' : '') +
              '</span>' +
              '<span class="min-w-0"><span class="block text-[10px] font-semibold ' + (on ? 'text-emerald-800' : 'text-slate-800') + '">' + label + '</span>' +
              '<span class="block text-[8.5px] ' + (on ? 'text-emerald-700' : 'text-slate-500') + '">' + hint + '</span></span>' +
            '</span>' +
          '</label>';
        const marketStatus = p.blockOffers ? 'Offres bloquées' : p.transferListed ? 'Sur la liste des transferts' : p.loanListed ? 'Sur la liste des prêts' : 'Disponible';
        const askingPrice = Math.max(Number(p.value) || 0, E.transferValueFor(p));
        marketPanel = '<div class="efm-profile__block"><p class="efm-profile__title">Marché</p>' +
          '<div class="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 mb-2"><span class="text-[9px] uppercase tracking-wider text-slate-500">Prix demandé</span><b class="text-[12px] text-slate-900">' + money(askingPrice) + '</b></div>' +
          '<p class="text-[9px] text-slate-500 mb-2">Statut : <b class="text-slate-800">' + marketStatus + '</b></p>' +
          '<div class="space-y-1.5">' +
            toggle('transfer', 'Liste des transferts', !!p.transferListed, p.transferListed ? 'Les clubs peuvent faire une offre' : 'Attirer les offres de transfert') +
            toggle('loan', 'Liste des prêts', !!p.loanListed, p.loanListed ? 'Les clubs peuvent demander un prêt' : 'Ouvrir les demandes de prêt') +
            toggle('block', 'Bloquer les offres', !!p.blockOffers, p.blockOffers ? 'Aucune offre ne sera écoutée' : 'Refuser toutes les approches') +
          '</div></div>';
        const contractEnd = state.season + (Number(p.contract) || 0);
        contractBlock = '<div class="efm-profile__block"><p class="efm-profile__title">Contrat</p>' +
          '<div class="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-100 px-3 py-2"><span class="text-[9px] uppercase tracking-wider text-slate-500">Fin de contrat</span><b class="text-[12px] text-slate-900">' + (Number(p.contract) > 0 ? 'Juin ' + contractEnd : 'Expiré') + '</b></div>' +
          '<div class="flex items-center justify-between px-3 py-1.5 text-[10px]"><span class="text-slate-500">Salaire actuel</span><b class="text-slate-800">' + money(p.wage) + ' / sem</b></div>' +
          '<button type="button" data-action="open-renew" data-pid="' + p.id + '" class="mt-2 w-full rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2.5 text-[10px] font-bold text-white">Renouveler le contrat</button>' +
        '</div>';
      }
    } else if (marketEntry) {
      const canDeal = entryKind === 'free' || mercatoOpen;

      action = canDeal
        ? '<button type="button" data-action="open-offer" data-pid="' + p.id + '" class="efm-outline">' + (entryKind === 'loan' ? 'Négocier le prêt' : entryKind === 'free' ? 'Signer le joueur' : 'Faire une offre') + '</button>'
        : '<button type="button" class="efm-outline opacity-60 cursor-not-allowed" disabled>Mercato fermé</button>';
    }

    const a = p.attributes || {};
    const skillSet = D.playerSkills ? D.playerSkills(p) : {};
    const skills = [
      ['Défense', skillSet.DEF || 0],
      ['Passe', skillSet.PAS || 0],
      ['Tir', skillSet.SHO || 0],
      ['Vitesse', skillSet.PAC || 0],
      ['Physique', skillSet.PHY || 0],
      ['Mental', skillSet.MEN || 0],
      ['Régularité', Math.round((p.personality?.consistency || 10) * 5)]
    ];
    if (skillSet.GKP > 0) skills.push(['Gardien', skillSet.GKP]);
    const roleLevels = p.rolesLevel || {};
    const roleChips = (D.ROLE_KEYS || []).filter(role => (roleLevels[role] || 0) > 0)
      .sort((x, y) => (roleLevels[y] || 0) - (roleLevels[x] || 0))
      .map(role => '<span class="chip-stat bg-slate-100 text-slate-700" title="Familiarité ' + roleLevels[role] + '/10 · note au poste ' + (D.roleRating ? D.roleRating(p, role) : '') + '">' + role + ' <b>' + roleLevels[role] + '</b></span>')
      .join('');
    const skillsBlock = '<div class="efm-profile__block"><p class="efm-profile__title">Compétences</p>' +
      '<div class="flex flex-wrap gap-1.5 mb-2">' +
        '<span class="chip-stat bg-slate-900 text-white">' + esc(p.pos) + '</span>' +
        (p.altPos || []).map(pos => '<span class="chip-stat bg-slate-100 text-slate-700">' + esc(pos) + '</span>').join('') +
      '</div>' +
      skills.map(([label, value]) => profileBar(label, value)).join('') +
      '<p class="text-[8px] font-bold uppercase tracking-wider text-slate-400 mt-3 mb-1">Rôles</p>' +
      '<div class="flex flex-wrap gap-1.5">' + (roleChips || '<span class="text-[9px] text-slate-400">Aucun rôle secondaire</span>') + '</div>' +
      '</div>';
    const rating = p.apps ? avRating(p) : '—';
    const pers = p.personality || {};
    const potLow = Math.max(p.overall, (p.potential || p.overall) - 4);
    const potText = potLow >= p.potential ? String(p.potential) : potLow + '–' + p.potential;
    const devBlock =
      '<div class="efm-profile__block"><p class="efm-profile__title">Développement</p>' +
        '<div class="flex flex-wrap gap-1.5 mb-2">' +
          '<span class="chip-stat bg-slate-100 text-slate-700">' + esc(D.personalityLabel(p)) + '</span>' +
          '<span class="chip-stat bg-slate-100 text-slate-700">Courbe ' + esc(D.growthLabel(p)) + '</span>' +
          '<span class="chip-stat bg-slate-100 text-slate-700">Potentiel ' + potText + '</span>' +
          (p.rolePromise ? '<span class="chip-stat bg-sky-50 text-sky-700">Rôle promis : ' + esc({ star: 'Cadre', first: 'Titulaire', rotation: 'Rotation', sub: 'Remplaçant', prospect: 'Espoir' }[p.rolePromise] || p.rolePromise) + '</span>' : '') +
          (p.altPos && p.altPos.length ? '<span class="chip-stat bg-slate-100 text-slate-700">' + esc([p.pos].concat(p.altPos).join(' / ')) + '</span>' : '') +
        '</div>' +
        profileBar('Professionnalisme', (pers.professionalism || 10) * 5) +
        profileBar('Ambition', (pers.ambition || 10) * 5) +
        profileBar('Résistance blessure', (20 - (pers.injuryProne || 8)) * 5) +
        (p.traits && p.traits.length ? '<p class="text-[9px] text-slate-500 mt-2">Traits : ' + esc(p.traits.join(' · ')) + '</p>' : '') +
      '</div>';

    const contractEnd = state.season + (Number(p.contract) || 0);
    const marketStatus = p.blockOffers ? 'Offres bloquées' : p.transferListed ? 'Sur la liste des transferts' : p.loanListed ? 'Sur la liste des prêts' : 'Disponible';
    const roleRows = (D.ROLE_KEYS || [])
      .filter(role => (p.rolesLevel && (p.rolesLevel[role] || 0)) > 0)
      .sort((x, y) => (p.rolesLevel[y] || 0) - (p.rolesLevel[x] || 0))
      .map(role => '<div class="flex items-center justify-between py-1 border-b border-slate-100 last:border-0"><span class="text-[10px] font-bold text-slate-700">' + role + '</span><span class="text-[9px] text-slate-500">Niveau ' + (p.rolesLevel[role] || 0) + '/10</span><b class="text-[11px] text-slate-900">' + (D.roleRating ? D.roleRating(p, role) : '-') + '</b></div>')
      .join('');
    const seasonHistory = (p.seasonHistory || []).slice().reverse();
    const historyTotal = (p.seasonHistory || []).reduce((sum, row) => ({
      apps: sum.apps + (row.apps || 0), goals: sum.goals + (row.goals || 0), assists: sum.assists + (row.assists || 0)
    }), { apps: 0, goals: 0, assists: 0 });
    const statsGrid = '<div class="efm-profile__stats">' +
      '<div><span>Matchs</span><b>' + (p.apps || 0) + '</b></div>' +
      '<div><span>Buts</span><b>' + (p.goals || 0) + '</b></div>' +
      '<div><span>Passes D.</span><b>' + (p.assists || 0) + '</b></div>' +
      '<div><span>Note moy.</span><b>' + rating + '</b></div>' +
    '</div>';
    const injuryHistory = Array.isArray(p.injuryHistory) ? p.injuryHistory.slice(-5).reverse() : [];
    const lastInjury = injuryHistory[0] || null;
    const injuryBlock = '<div class="efm-profile__block"><p class="efm-profile__title">Blessures</p>' +
      (E.isInjured(state, p)
        ? '<div class="rounded-lg bg-rose-50 border border-rose-200 p-2.5">' +
            '<p class="text-[11px] font-bold text-rose-700">' + esc(E.injuryLabel(p)) + '</p>' +
            '<p class="text-[9px] text-rose-600 mt-0.5">Absent ' + esc(E.injuryDurationText(E.injuryDaysLeft(state, p))) + ' · retour le ' + E.fmtDateShort(p.injuryEnd) + '</p>' +
            (lastInjury && lastInjury.cause ? '<p class="text-[9px] text-rose-500 mt-1">Cause : ' + esc(lastInjury.cause) + '</p>' : '') +
          '</div>'
        : '<p class="text-[9.5px] text-emerald-600">Aucune blessure en cours.</p>') +
      (injuryHistory.length
        ? '<p class="text-[8px] font-bold uppercase tracking-wider text-slate-400 mt-2 mb-1">Antécédents</p>' +
          injuryHistory.map(h => '<div class="flex items-center justify-between py-1 border-b border-slate-100 last:border-0 text-[9px]"><span class="text-slate-600">' + E.fmtDateShort(h.start) + ' · ' + esc(E.injuryLabel({ injuryType: h.type })) + (h.cause ? ' (' + esc(h.cause) + ')' : '') + '</span><b class="text-slate-500">' + esc(E.injuryDurationText(h.days)) + '</b></div>').join('')
        : '') +
    '</div>';

    const moraleInfo = E.moraleComponents(state, p);
    const roleKey = p.squadRole || 'rotation';
    const roleBlock = '<div class="efm-profile__block"><p class="efm-profile__title">Rôle et moral</p>' +
      '<div class="flex flex-wrap gap-1.5 mb-2">' +
        E.SQUAD_ROLES.map(r => '<button type="button" data-action="set-squad-role" data-pid="' + p.id + '" data-role="' + r.key + '" class="chip-stat ' + (roleKey === r.key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200') + '">' + r.label + '</button>').join('') +
      '</div>' +
      '<div class="space-y-1 text-[9px] text-slate-500">' +
        '<div class="flex justify-between"><span>Moral</span><b class="text-slate-800">' + Math.round(p.morale) + ' %</b></div>' +
        '<div class="flex justify-between"><span>Temps de jeu</span><b class="text-slate-800">' + Math.round(moraleInfo.share * 100) + ' %</b></div>' +
        '<div class="flex justify-between"><span>Forme</span><b class="' + (moraleInfo.form >= 0 ? 'text-emerald-600' : 'text-rose-600') + '">' + (moraleInfo.form >= 0 ? '+' : '') + moraleInfo.form + '</b></div>' +
        '<div class="flex justify-between"><span>Salaire vs attente</span><b class="' + (moraleInfo.salary >= 0 ? 'text-emerald-600' : 'text-rose-600') + '">' + (moraleInfo.salary >= 0 ? '+' : '') + moraleInfo.salary + '</b></div>' +
        '<div class="flex justify-between"><span>Résultats</span><b class="' + (moraleInfo.results >= 0 ? 'text-emerald-600' : 'text-rose-600') + '">' + (moraleInfo.results >= 0 ? '+' : '') + moraleInfo.results + '</b></div>' +
      '</div></div>';

    const generalSection =
      '<div class="efm-profile__foot">' +
        '<span>Valeur <b>' + money(p.value) + '</b></span>' +
        '<span>Salaire <b>' + money(p.wage) + '/sem</b></span>' +
        '<span>Contrat <b>' + (Number(p.contract) > 0 ? p.contract + ' an' + (p.contract > 1 ? 's' : '') : 'Expiré') + '</b></span>' +
        '<span>Forme <b>' + Math.round(p.form) + '%</b></span>' +
      '</div>' +
      statsGrid +
      injuryBlock +
      roleBlock +
      '<div class="efm-profile__block"><p class="efm-profile__title">Situation</p>' +
        '<div class="flex flex-wrap gap-1.5 mb-2">' +
          '<span class="chip-stat ' + (E.isSuspended(p) ? 'bg-amber-50 text-amber-700' : E.isInjured(state, p) ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700') + '">' +
            (E.isSuspended(p) ? 'Suspendu · ' + esc(suspensionText(p)) : E.isInjured(state, p) ? 'Blessé · ' + E.injuryDurationText(E.injuryDaysLeft(state, p)) : 'Disponible') + '</span>' +
          '<span class="chip-stat bg-slate-100 text-slate-700">' + esc(marketStatus) + '</span>' +
          '<span class="chip-stat bg-slate-100 text-slate-700">Moral ' + Math.round(p.morale) + ' %</span>' +
          '<span class="chip-stat bg-slate-100 text-slate-700">Condition ' + Math.round(p.fitness) + ' %</span>' +
          (p.called ? '<span class="chip-stat bg-indigo-50 text-indigo-700">En sélection</span>' : '') +
        '</div>' +
        profileBar('Moral', p.morale) +
        profileBar('Condition', p.fitness) +
      '</div>' +
      '<div class="efm-profile__block"><p class="efm-profile__title">Profil</p>' +
        '<div class="flex flex-wrap gap-1.5 mb-2">' +
          '<span class="chip-stat bg-slate-100 text-slate-700">' + esc(D.personalityLabel(p)) + '</span>' +
          '<span class="chip-stat bg-slate-100 text-slate-700">Courbe ' + esc(D.growthLabel(p)) + '</span>' +
          '<span class="chip-stat bg-slate-100 text-slate-700">Potentiel ' + potText + '</span>' +
          (p.rolePromise ? '<span class="chip-stat bg-sky-50 text-sky-700">Rôle promis : ' + esc({ star: 'Cadre', first: 'Titulaire', rotation: 'Rotation', sub: 'Remplaçant', prospect: 'Espoir' }[p.rolePromise] || p.rolePromise) + '</span>' : '') +
        '</div>' +
        (p.traits && p.traits.length ? '<p class="text-[9px] text-slate-500">Traits : ' + esc(p.traits.join(' · ')) + '</p>' : '') +
      '</div>';
    const attributesSection = skillsBlock + (roleRows ? '<div class="efm-profile__block"><p class="efm-profile__title">Notes par poste</p>' + roleRows + '</div>' : '') + devBlock;
    const statsSection = statsGrid +
      '<div class="efm-profile__block"><p class="efm-profile__title">Historique</p>' +
        (seasonHistory.length
          ? '<div class="text-[9px] text-slate-500 mb-2">Total carrière : ' + (historyTotal.apps + (p.apps || 0)) + ' matchs · ' + (historyTotal.goals + (p.goals || 0)) + ' buts · ' + (historyTotal.assists + (p.assists || 0)) + ' passes</div>' +
            seasonHistory.map(row => '<div class="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0 text-[9.5px]"><b class="text-slate-800">' + row.season + '-' + String((row.season + 1) % 100).padStart(2, '0') + '</b><span class="text-slate-500">' + (row.apps || 0) + ' M · ' + (row.goals || 0) + ' B · ' + (row.assists || 0) + ' PD</span><b class="text-slate-700">' + (row.rating ? row.rating.toFixed(2) : '-') + '</b></div>').join('')
          : '<p class="text-[10px] text-slate-500">Aucun historique de saison pour le moment.</p>') +
      '</div>' +
      '<div class="efm-profile__block"><p class="efm-profile__title">Saison en cours</p>' + statsGrid + '</div>';
    const contractSection = (contractBlock || '<div class="efm-profile__block"><p class="efm-profile__title">Contrat</p><p class="text-[10px] text-slate-500">' + (p.clubId === '__free__' ? 'Agent libre' : 'Contrat jusqu\'en juin ' + contractEnd) + '</p></div>') +
      (action && p.clubId !== state.clubId ? '<div class="efm-profile__actions">' + action + '</div>' : '');
    const marketSection = (marketPanel || '<div class="efm-profile__block"><p class="efm-profile__title">Marché</p>' +
      '<div class="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 mb-2"><span class="text-[9px] uppercase tracking-wider text-slate-500">Prix demandé</span><b class="text-[12px] text-slate-900">' + money(marketEntry ? marketEntry.price : p.value) + '</b></div>' +
      '<p class="text-[10px] text-slate-500">' + (marketEntry ? 'Disponible sur le marché.' : 'Ce joueur n\'est pas sur le marché.') + '</p></div>') +
      (action && p.clubId !== state.clubId ? '<div class="efm-profile__actions">' + action + '</div>' : '');
    const tabLabels = [['general', 'Général'], ['attributes', 'Attributs'], ['stats', 'Stats'], ['contract', 'Contrat'], ['market', 'Marché']];
    const tabBar = '<div class="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 pt-2 pb-2">' +
      tabLabels.map(([id, label]) => '<button type="button" data-action="player-tab" data-pid="' + p.id + '" data-tab="' + id + '" class="shrink-0 rounded-lg px-3 py-2 text-[8.5px] font-bold uppercase tracking-wider ' + (playerTab === id ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100') + '">' + label + '</button>').join('') +
    '</div>';
    const section = playerTab === 'attributes' ? attributesSection
      : playerTab === 'stats' ? statsSection
        : playerTab === 'contract' ? contractSection
          : playerTab === 'market' ? marketSection : generalSection;

    $('#player-modal-card').innerHTML =
      '<div class="efm-profile">' +
        '<div class="efm-profile__head">' +
          '<div>' +
            '<p class="efm-profile__num">#' + p.shirt + ' · ' + (p.detail || p.pos) + '</p>' +
            '<h2 class="efm-profile__name">' + esc(p.name) + '</h2>' +
            '<p class="efm-profile__meta">' + p.age + ' ans · ' + flagHTML(p.nat) + ' ' + esc(p.nationality || (p.nat === 'AF' ? 'International' : p.nat)) + ' · ' + p.height + ' cm · ' + p.weight + ' kg · pied ' + esc(p.foot || 'Droit') + ' · contrat ' + p.contract + ' an' + (p.contract > 1 ? 's' : '') + ' · ' + money(p.wage) + ' / sem' + (p.loanFrom ? ' · prêt' : '') + '</p>' +
          '</div>' +
          '<div class="efm-profile__ovr"><b>' + p.overall + '</b><span>POT ' + p.potential + '</span></div>' +
        '</div>' +
        tabBar +
        '<div class="p-4">' + section + '</div>' +
        '<div class="px-4 pb-4"><button type="button" class="efm-primary" data-action="modal-close" id="efm-profile-close">Fermer</button></div>' +
      '</div>';

    showModal('player-modal');
  }

  function openSlotPicker(index) {
    const formation = E.formationOf(state);
    const slot = formation.slots[index];
    if (!slot) return;
    const squad = E.squadOf(state).filter(p => !E.isInjured(state, p));
    const slotCat = D.POS_CAT[slot.pos[0]] || 'MIL';
    const sorted = squad.slice().sort((a, b) => {
      const score = (p) => p.overall + (slot.pos.includes(p.pos) ? 20 : p.posCat === slotCat ? 6 : -20) + p.form * 0.05;
      return score(b) - score(a);
    });
    const current = state.lineup[index];

    $('#player-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100 flex items-start gap-3"><div class="w-10 h-10 rounded-xl bg-slate-900 text-white grid place-items-center font-bold text-[12px]">' + slot.label + '</div><div class="flex-1"><p class="text-[13px] font-semibold text-slate-900">Choisir un joueur</p><p class="text-[10px] text-slate-500">Poste : ' + D.ROLE_NAMES[slot.pos[0]] + ' · cliquez pour placer</p></div><button type="button" data-action="modal-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button></div>' +
      '<div class="p-2 max-h-[60vh] overflow-y-auto">' +
        sorted.map(p => '<button type="button" data-action="assign-player" data-slot="' + index + '" data-pid="' + p.id + '" class="pick-row ' + (p.id === current ? 'is-current' : '') + '">' +
          ovrBadge(p.overall) + posBadge(p.pos) +
          '<span class="min-w-0 flex-1"><span class="block text-[11px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</span><span class="block text-[9px] text-slate-500">' + Math.round(p.form) + ' FOR · ' + p.fitness + '% cond. · ' + money(p.wage) + '/sem</span></span>' +
          (p.id === current ? '<i data-lucide="check" class="w-4 h-4 text-amber-600"></i>' : '') +
        '</button>').join('') +
      '</div>';
    showModal('player-modal');
  }

  function assignSlot(index, pid) {
    const p = E.playerById(state, pid);
    if (!p || p.clubId !== state.clubId) return;
    if (E.isInjured(state, p)) { toast('Ce joueur est blessé.', 'error'); return; }
    if (E.isSuspended(p)) { toast('Ce joueur est suspendu.', 'error'); return; }
    const existing = state.lineup.indexOf(pid);
    const previous = state.lineup[index];
    state.lineup[index] = pid;
    if (existing !== -1 && existing !== index) state.lineup[existing] = previous;
    if ((state.bench || []).indexOf(pid) >= 0) state.bench = state.bench.filter(id => id !== pid);
    if (state.captain && state.lineup.indexOf(state.captain) < 0) state.captain = E.pickCaptain(state);
    E.save(state);
    hideModal('player-modal');
    renderCurrent();
    toast(p.name + ' placé dans le onze.');
  }

  function openBenchPicker(index) {
    const bench = Array.isArray(state.bench) ? state.bench : [];
    const current = bench[index];
    const pool = E.squadOf(state)
      .filter(p => !state.lineup.includes(p.id) && !E.isInjured(state, p) && (p.id === current || bench.indexOf(p.id) < 0))
      .sort((a, b) => b.overall - a.overall);
    $('#player-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100 flex items-start gap-3"><div class="w-10 h-10 rounded-xl bg-slate-900 text-white grid place-items-center font-bold text-[12px]">' + (index + 1) + '</div><div class="flex-1"><p class="text-[13px] font-semibold text-slate-900">Banc · place ' + (index + 1) + '</p><p class="text-[10px] text-slate-500">Choisissez un remplaçant pour cette place</p></div><button type="button" data-action="modal-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button></div>' +
      '<div class="p-2 max-h-[60vh] overflow-y-auto">' +
        (pool.length ? pool.map(p => '<button type="button" data-action="assign-bench" data-slot="' + index + '" data-pid="' + p.id + '" class="pick-row ' + (p.id === current ? 'is-current' : '') + '">' +
          ovrBadge(p.overall) + posBadge(p.pos) +
          '<span class="min-w-0 flex-1"><span class="block text-[11px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</span><span class="block text-[9px] text-slate-500">' + D.ROLE_NAMES[p.pos] + ' · ' + Math.round(p.form) + ' FOR · ' + p.fitness + '% cond.</span></span>' +
          (p.id === current ? '<i data-lucide="check" class="w-4 h-4 text-amber-600"></i>' : '') +
        '</button>').join('') : '<p class="p-4 text-[11px] text-slate-500">Aucun joueur disponible.</p>') +
      '</div>';
    showModal('player-modal');
  }

  function assignBench(index, pid) {
    const p = E.playerById(state, pid);
    if (!p || p.clubId !== state.clubId || state.lineup.includes(p.id) || E.isInjured(state, p)) return;
    state.bench = Array.isArray(state.bench) ? state.bench : [];
    while (state.bench.length < 7) state.bench.push(null);
    const existing = state.bench.indexOf(pid);
    if (existing >= 0 && existing !== index) state.bench[existing] = state.bench[index];
    state.bench[index] = pid;
    state.bench = state.bench.filter(Boolean).slice(0, 7);
    E.save(state);
    hideModal('player-modal');
    renderCurrent();
    toast(p.name + ' sur le banc.');
  }

  /* ── Match animé ────────────────────────────────────────── */
  async function playMatch() {
    if (openingMatch) return;
    if (state.seasonOver) { toast('La saison est terminée.', 'warn'); return; }
    openingMatch = true;
    try {
      if (!window.FOOTLORD_ALL) {
        toast('Chargement des sélections en arrière-plan…');
        /* Ne jamais bloquer le coup d'envoi sur le gros fichier de noms.
           Les noms déjà générés restent utilisables pour ce match. */
        ensureScoutRows().catch(() => {});
      }
      matchSnapshot = JSON.parse(JSON.stringify(state));
      const res = E.playRound(state);
      if (res.error) {
        matchSnapshot = null;
        toast(res.error, 'error');
        return;
      }
      E.save(state);
      if (res.bye) {
        matchSnapshot = null;
        toast('Journée ' + res.round + ' : repos, vous ne jouez pas.', 'warn');
        renderCurrent();
        renderHeader();
        return;
      }
      openMatchLive(res);
      renderHeader();
    } finally {
      openingMatch = false;
    }
  }

  /* ── Match (score, chrono, fil) ────────────────────────── */
  function openMatchLive(res) {
    const home = clubOf(res.fixture.home);
    const away = clubOf(res.fixture.away);
    const result = res.result;
    if (!home || !away || !result) return;

    const userHome = home.id === state.clubId;
    const userAway = away.id === state.clubId;
    const userSide = userHome ? 'home' : 'away';
    const userTeam = userHome ? home : away;
    const oppTeam = userHome ? away : home;
    const orderLabels = { defensif: 'Défensif', equilibre: 'Neutre', offensif: 'Offensif' };
    const card = $('#match-modal-card');
    matchLiveActive = true;
    matchLiveFinished = false;

    /* Aléa stable : la même rencontre affiche toujours le même film. */
    const seedText = [home.id, away.id, state.season, res.fixture.round, result.hg, result.ag].join('|');
    let seed = 2166136261;
    for (let i = 0; i < seedText.length; i += 1) {
      seed ^= seedText.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    const rng = D.makeRng(seed >>> 0);
    const rand = (min, max) => min + Math.floor(rng() * (max - min + 1));
    const pickOne = (arr) => (arr.length ? arr[Math.floor(rng() * arr.length)] : null);
    const weighted = (arr, weightFn) => {
      if (!arr.length) return null;
      let total = 0;
      const weights = arr.map(item => { const w = Math.max(0, weightFn(item)); total += w; return w; });
      if (total <= 0) return pickOne(arr);
      let r = rng() * total;
      for (let i = 0; i < arr.length; i += 1) {
        r -= weights[i];
        if (r <= 0) return arr[i];
      }
      return arr[arr.length - 1];
    };

    const hg = result.hg;
    const ag = result.ag;
    const addedFirst = clamp(Number(result.addedFirst) || 1, 1, 6);
    const addedSecond = clamp(Number(result.addedSecond) || 2, 2, 8);
    const halfEndAbs = 45 + addedFirst;
    const fullAbs = 90 + addedFirst + addedSecond;
    const eventOrder = e => (Number(e && e.min) || 0) + (Number(e && e.added) || 0) / 100;
    const minuteLabel = e => (Number(e && e.added) > 0
      ? (Number(e.min) || 0) + '+' + Number(e.added)
      : String(Number(e && e.min) || 0)) + "'";
    const clockAt = (abs) => {
      const a = Math.max(0, Math.min(fullAbs, Number(abs) || 0));
      if (a <= 45) {
        return { label: a + "'", order: a, phase: '1re mi-temps', added: false, minute: a };
      }
      if (a <= halfEndAbs) {
        const n = a - 45;
        return { label: '45+' + n + "'", order: 45 + n / 100, phase: 'Temps additionnel', added: true, minute: 45 };
      }
      const second = a - addedFirst;
      if (second <= 90) {
        return { label: second + "'", order: second, phase: '2e mi-temps', added: false, minute: second };
      }
      const n = second - 90;
      return { label: '90+' + n + "'", order: 90 + n / 100, phase: 'Temps additionnel', added: true, minute: 90 };
    };
    const xgH = Number(result.xgH) || 0;
    const xgA = Number(result.xgA) || 0;
    const homeLineup = (result.homeLineup && result.homeLineup.length ? result.homeLineup : (userHome ? E.lineupPlayers(state) : [])).filter(Boolean);
    const awayLineup = (result.awayLineup && result.awayLineup.length ? result.awayLineup : (userAway ? E.lineupPlayers(state) : [])).filter(Boolean);
    const sH = E.strengthFor(state, home.id, userHome);
    const sA = E.strengthFor(state, away.id, userAway);

    const possH = Math.round(clamp(50 + (sH.attack - sA.attack) * 0.38 + (sH.defense - sA.defense) * 0.16 + rand(-4, 4), 34, 66));
    const shotsH = Math.round(clamp(hg + 3 + xgH * 2.6 + (possH - 50) * 0.12 + rand(-1, 3), hg, 24));
    const shotsA = Math.round(clamp(ag + 3 + xgA * 2.6 + (50 - possH) * 0.12 + rand(-1, 3), ag, 24));
    const onTargetH = Math.round(clamp(hg + 1 + xgH * 1.2 + rand(0, 2), hg, shotsH));
    const onTargetA = Math.round(clamp(ag + 1 + xgA * 1.2 + rand(0, 2), ag, shotsA));
    const savesH = Math.max(0, onTargetA - ag);
    const savesA = Math.max(0, onTargetH - hg);
    const cornersH = Math.round(clamp(shotsH * 0.35 + rand(-1, 2), 0, 12));
    const cornersA = Math.round(clamp(shotsA * 0.35 + rand(-1, 2), 0, 12));
    const foulsH = rand(6, 18);
    const foulsA = rand(6, 18);
    const offsidesH = rand(0, 5);
    const offsidesA = rand(0, 5);
    const passesH = Math.round(250 + possH * 7 + rand(-35, 35));
    const passesA = Math.round(250 + (100 - possH) * 7 + rand(-35, 35));
    const passAccH = Math.round(clamp(74 + (sH.attack + sH.defense - 140) * 0.35 + rand(-5, 5), 62, 92));
    const passAccA = Math.round(clamp(74 + (sA.attack + sA.defense - 140) * 0.35 + rand(-5, 5), 62, 92));

    const gkOf = (lineup) => lineup.find(p => p.pos === 'GK') || lineup[0] || null;
    const shooterOf = (lineup) => weighted(
      lineup.filter(p => p.pos !== 'GK'),
      p => p.posCat === 'ATT' ? 8 : p.posCat === 'MIL' ? 3.5 : p.posCat === 'DEF' ? 1 : 0.15
    );

    const timeline = [];
    const addEvent = (e) => timeline.push(e);

    addEvent({ min: 0, type: 'kickoff', visible: true });
    addEvent({ min: 46, type: 'resume', visible: true });

    (result.events || []).forEach(e => {
      if (!e || !e.type) return;
      if (e.type === 'goal') {
        addEvent({ min: e.min, added: e.added || 0, half: e.half || (e.min <= 45 ? 1 : 2), side: e.side, type: 'goal', visible: true, playerName: e.playerName, assistName: e.assistName, variant: e.variant || null });
      } else if (e.type === 'yellow' || e.type === 'red' || e.type === 'injury') {
        addEvent({ min: e.min, added: e.added || 0, side: e.side, type: e.type, visible: true, playerName: e.playerName, doubleYellow: !!e.doubleYellow });
      }
    });

    const addShots = (side, lineup, oppLineup, savedCount, missCount) => {
      for (let i = 0; i < savedCount; i += 1) {
        const shooter = shooterOf(lineup);
        const gk = gkOf(oppLineup);
        if (!shooter) break;
        addEvent({ min: rand(2, 89), side, type: 'save', visible: true, playerName: shooter.name, gkName: gk ? gk.name : '' });
      }
      for (let i = 0; i < missCount; i += 1) {
        const shooter = shooterOf(lineup);
        if (!shooter) break;
        addEvent({ min: rand(2, 89), side, type: 'miss', visible: true, playerName: shooter.name, variant: rng() < 0.16 ? 'post' : 'wide' });
      }
    };
    addShots('home', homeLineup, awayLineup, savesA, shotsH - onTargetH);
    addShots('away', awayLineup, homeLineup, savesH, shotsA - onTargetA);

    const cornerTakerFor = (side) => {
      if (side === 'home' ? !userHome : !userAway) return null;
      const list = E.setPieceTakers(state, 'corner');
      return list[0] || null;
    };
    const takerH = cornerTakerFor('home');
    const takerA = cornerTakerFor('away');
    for (let i = 0; i < cornersH; i += 1) addEvent({ min: rand(2, 89), side: 'home', type: 'corner', visible: true, playerName: takerH ? takerH.name : '' });
    for (let i = 0; i < cornersA; i += 1) addEvent({ min: rand(2, 89), side: 'away', type: 'corner', visible: true, playerName: takerA ? takerA.name : '' });

    /* Quelques actions dans le temps additionnel pour que le temps
       annoncé soit réellement joué dans le fil. */
    const addStoppageFlavor = (half, added) => {
      if (!added) return;
      const count = 1 + (rng() < 0.55 ? 1 : 0);
      for (let i = 0; i < count; i += 1) {
        const side = rng() < 0.5 ? 'home' : 'away';
        const lineup = side === 'home' ? homeLineup : awayLineup;
        const shooter = shooterOf(lineup);
        const type = rng() < 0.55 ? 'corner' : 'miss';
        addEvent({
          min: half === 1 ? 45 : 90,
          added: 1 + Math.floor(rng() * added),
          half,
          side,
          type,
          visible: true,
          playerName: shooter ? shooter.name : '',
          variant: 'wide'
        });
      }
    };
    addStoppageFlavor(1, addedFirst);
    addStoppageFlavor(2, addedSecond);
    for (let i = 0; i < foulsH; i += 1) addEvent({ min: rand(2, 89), side: 'home', type: 'foul', visible: false });
    for (let i = 0; i < foulsA; i += 1) addEvent({ min: rand(2, 89), side: 'away', type: 'foul', visible: false });
    for (let i = 0; i < offsidesH; i += 1) addEvent({ min: rand(2, 89), side: 'home', type: 'offside', visible: false });
    for (let i = 0; i < offsidesA; i += 1) addEvent({ min: rand(2, 89), side: 'away', type: 'offside', visible: false });

    addEvent({ min: 45, added: addedFirst, half: 1, type: 'added', visible: true });
    addEvent({ min: 45, added: addedFirst, half: 1, type: 'half', visible: true });
    addEvent({ min: 90, added: addedSecond, half: 2, type: 'added', visible: true });
    addEvent({ min: 90, added: addedSecond, half: 2, type: 'full', visible: true });

    const priority = (e) => {
      if (e.type === 'kickoff' || e.type === 'resume') return 0;
      if (e.type === 'goal') return 1;
      if (e.type === 'added') return 8;
      if (e.type === 'half' || e.type === 'full') return 9;
      return 5;
    };
    timeline.sort((a, b) => (eventOrder(a) - eventOrder(b)) || (priority(a) - priority(b)));

    let formationHome = userHome ? state.tactics.formation : '4-3-3';
    let formationAway = userAway ? state.tactics.formation : '4-3-3';

    /* Autres matchs de la journée : scores révélés au fil de la rencontre.
       Même logique que l'onglet « Live » de FootLord. */
    const roundNo = res.fixture.round;
    const otherMatches = state.fixtures
      .filter(f => f.round === roundNo && !(f.home === res.fixture.home && f.away === res.fixture.away))
      .map((f, index) => {
        const h = clubOf(f.home);
        const a = clubOf(f.away);
        if (!h || !a) return null;
        const rr = D.makeRng(((state.season || 2026) * 7919 + roundNo * 131 + index * 37) >>> 0);
        const goals = [];
        for (let i = 0; i < (Number(f.hg) || 0); i += 1) goals.push({ min: 1 + Math.floor(rr() * 90), side: 'home' });
        for (let i = 0; i < (Number(f.ag) || 0); i += 1) goals.push({ min: 1 + Math.floor(rr() * 90), side: 'away' });
        goals.sort((x, y) => x.min - y.min);
        return { home: h, away: a, hg: Number(f.hg) || 0, ag: Number(f.ag) || 0, goals };
      })
      .filter(Boolean);

    card.innerHTML =
      '<div class="ml-head">' +
        '<div class="ml-top">' +
          '<span class="ml-comp">' + (res.friendly ? 'Match amical · Préparation' : esc(leagueNameOf(state)) + ' · Journée ' + res.fixture.round) + '</span>' +
          '<span class="ml-top__right"><span class="ml-live" id="ml-live"><i></i> Direct</span><span class="ml-clock" id="ml-clock">0\'</span></span>' +
        '</div>' +
        '<div class="ml-score">' +
          '<div class="ml-team">' + crest(home, 'md') + '<b>' + esc(home.name) + '</b></div>' +
          '<div class="ml-center"><div class="ml-digits"><span id="ml-h">0</span><i>:</i><span id="ml-a">0</span></div><span class="ml-phase" id="ml-phase">1<sup>re</sup> mi-temps</span><span class="ml-order-chip" id="ml-order-chip">' + esc(orderLabels[state.tactics.mentality] || 'Neutre') + '</span></div>' +
          '<div class="ml-team">' + crest(away, 'md') + '<b>' + esc(away.name) + '</b></div>' +
        '</div>' +
        '<div class="ml-poss-live"><i id="ml-poss-h" style="background:' + (home.c1 || '#0f172a') + '"></i><i id="ml-poss-a" style="background:' + (away.c1 || '#94a3b8') + '"></i></div>' +
        '<div class="ml-bar"><span id="ml-bar"></span></div>' +
      '</div>' +
      '<div class="ml-main">' +
        '<div class="ml-rail">' +
          '<div class="ml-tabs">' +
            '<button type="button" class="ml-tab is-on" data-ml-tab="feed">Fil du match<span class="ml-tab__dot hidden" id="ml-feed-dot"></span></button>' +
            '<button type="button" class="ml-tab" data-ml-tab="others">Direct</button>' +
            '<button type="button" class="ml-tab" data-ml-tab="stats">Statistiques</button>' +
            '<button type="button" class="ml-tab" data-ml-tab="lineups">Compositions</button>' +
            '<button type="button" class="ml-tab" data-ml-tab="tactics">Tactique</button>' +
            '<button type="button" class="ml-tab hidden" data-ml-tab="notes" id="ml-tab-notes">Notes</button>' +
          '</div>' +
        '</div>' +
        '<div class="ml-body">' +
          '<div class="ml-pane" data-pane="feed">' +
            '<div class="ml-feed-legend">' +
              '<span class="ml-feed-legend__team"><i style="background:' + (home.c1 || '#0f172a') + '"></i>' + esc(home.short) + '</span>' +
              '<b>Fil du match</b>' +
              '<span class="ml-feed-legend__team ml-feed-legend__team--user"><i style="background:' + (away.c1 || '#94a3b8') + '"></i>' + esc(away.short) + '</span>' +
            '</div>' +
            '<div class="ml-feed" id="ml-feed"></div>' +
          '</div>' +
          '<div class="ml-pane hidden" data-pane="others"><div class="ml-others" id="ml-others"></div></div>' +
          '<div class="ml-pane hidden" data-pane="stats"><div class="ml-stats" id="ml-stats"></div></div>' +
          '<div class="ml-pane hidden" data-pane="lineups"><div class="ml-lineups" id="ml-lineups"></div></div>' +
          '<div class="ml-pane hidden" data-pane="tactics"><div class="ml-tactics" id="ml-tactics"></div></div>' +
          '<div class="ml-pane hidden" data-pane="notes"><div class="ml-notes-pane" id="ml-notes-pane"></div></div>' +
        '</div>' +
      '</div>' +
      '<div class="ml-footer">' +
        '<div class="ml-controls" id="ml-controls">' +
          '<button type="button" class="ml-ctrl" id="ml-pause">Pause</button>' +
          '<div class="ml-speed" id="ml-speed">' +
            '<button type="button" data-speed="1" class="is-on">1×</button>' +
            '<button type="button" data-speed="2">2×</button>' +
            '<button type="button" data-speed="4">4×</button>' +
          '</div>' +
        '</div>' +
        '<button type="button" id="ml-skip" class="ml-btn ml-btn--compact">Résultat</button>' +
        '<button type="button" id="ml-quit-btn" class="ml-btn ml-btn--quit">Quitter</button>' +
        '<button type="button" id="ml-close" class="ml-btn ml-btn--solid hidden" data-action="match-close">Retour au vestiaire</button>' +
      '</div>' +
      '<div id="ml-quit" class="ml-quit hidden">' +
        '<div class="ml-quit__box">' +
          '<p class="ml-quit__title">Quitter le match ?</p>' +
          '<p class="ml-quit__text">Le match sera compté comme un <b>forfait</b> et vous perdrez <b>3-0</b>. Le score et les statistiques de cette rencontre seront annulés.</p>' +
          '<div class="ml-quit__actions">' +
            '<button type="button" id="ml-quit-cancel" class="ml-quit__cancel">Annuler</button>' +
            '<button type="button" id="ml-quit-confirm" class="ml-quit__confirm">Confirmer le forfait</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    showModal('match-modal');

    const feed = $('#ml-feed');
    const clockEl = $('#ml-clock');
    const scoreH = $('#ml-h');
    const scoreA = $('#ml-a');
    const phaseEl = $('#ml-phase');
    const bar = $('#ml-bar');
    const possHBar = $('#ml-poss-h');
    const possABar = $('#ml-poss-a');
    const liveEl = $('#ml-live');
    const dot = $('#ml-feed-dot');
    const othersPane = $('#ml-others');
    const statsPane = $('#ml-stats');
    const lineupsPane = $('#ml-lineups');
    const notesPane = $('#ml-notes-pane');
    const tacticsPane = $('#ml-tactics');
    const pauseBtn = $('#ml-pause');

    let minute = 0;
    let absMinute = 0;
    let sh = 0;
    let sa = 0;
    let htDone = false;
    let finished = false;
    let eventIndex = 0;
    let mlTab = 'feed';
    let unreadFeed = 0;
    let speed = 1;
    let paused = false;
    let atHalf = false;

    let userLineup = (userHome ? homeLineup : awayLineup).slice();
    let benchPlayers = (state.bench && state.bench.length ? state.bench : E.autoBench(state, 7))
      .map(id => E.playerById(state, id))
      .filter(p => p && p.clubId === state.clubId && !userLineup.some(x => x.id === p.id))
      .slice(0, 7);
    let selectedSubId = null;
    let subsUsed = 0;
    let subsPlan = null;
    let activeCaptain = state.captain;

    const scoreAt = (order) => {
      let h = 0;
      let a = 0;
      timeline.forEach(e => {
        if (eventOrder(e) > order || e.type !== 'goal') return;
        if (e.side === 'home') h += 1;
        else if (e.side === 'away') a += 1;
      });
      return h + ' : ' + a;
    };

    const badgeFor = (e) => {
      switch (e.type) {
        case 'goal': return ['BUT', 'goal'];
        case 'yellow': return ['JAUNE', 'yellow'];
        case 'red': return ['ROUGE', 'red'];
        case 'injury': return ['BLESSURE', 'injury'];
        case 'save': return ['ARRÊT', 'save'];
        case 'miss': return ['TIR', 'miss'];
        case 'corner': return ['CORNER', 'corner'];
        case 'sub': return ['REMPL.', 'sub'];
        case 'added': return ['TEMPS ADD.', 'added'];
        case 'kickoff': return ['DÉBUT', 'neutral'];
        case 'resume': return ['REPRISE', 'neutral'];
        case 'half': return ['MI-TEMPS', 'half'];
        case 'full': return ['FIN', 'full'];
        default: return ['', 'neutral'];
      }
    };

    const eventText = (e) => {
      const team = e.side === 'home' ? home : e.side === 'away' ? away : null;
      switch (e.type) {
        case 'goal': {
          const how = e.variant === 'penalty' ? ' <em>sur penalty</em>'
            : e.variant === 'freekick' ? ' <em>sur coup franc direct</em>'
            : e.variant === 'corner' ? ' <em>sur corner</em>' : '';
          const assist = e.assistName && e.variant !== 'corner' ? ' <em>passe de ' + esc(e.assistName) + '</em>'
            : e.assistName && e.variant === 'corner' ? ' <em>centre de ' + esc(e.assistName) + '</em>' : '';
          return '<b>But de ' + esc(e.playerName || '') + '</b>' + how + assist;
        }
        case 'yellow': return 'Carton jaune · ' + esc(e.playerName || '');
        case 'red': return (e.doubleYellow ? 'Second carton jaune' : 'Carton rouge') + ' · ' + esc(e.playerName || '');
        case 'injury': return 'Blessure · ' + esc(e.playerName || '');
        case 'save': return 'Frappe de ' + esc(e.playerName || '') + ' repoussée par ' + esc(e.gkName || 'le gardien');
        case 'miss': return e.variant === 'post' ? esc(e.playerName || '') + ' trouve le poteau' : esc(e.playerName || '') + ' manque le cadre';
        case 'corner': return e.playerName ? 'Corner de ' + esc(e.playerName) : 'Corner';
        case 'sub': return '<b>' + esc(e.playerName || '') + '</b> remplace ' + esc(e.outName || '');
        case 'added': return '+' + Number(e.added) + ' minute' + (Number(e.added) > 1 ? 's' : '') + ' de temps additionnel';
        case 'kickoff': return "Coup d'envoi";
        case 'resume': return 'Reprise du match';
        case 'half': return 'Mi-temps · ' + scoreAt(eventOrder(e));
        case 'full': return 'Fin du match · ' + scoreAt(eventOrder(e));
        default: return '';
      }
    };

    const renderEvent = (e) => {
      const team = e.side === 'home' ? home : e.side === 'away' ? away : null;
      const badge = badgeFor(e);
      if (!team) {
        return '<div class="ml-fe ml-fe--neutral' + (e.type === 'added' ? ' ml-fe--added' : '') + '">' +
          '<span class="ml-fe__neutral"><em>' + minuteLabel(e) + '</em> <b>' + badge[0] + '</b> ' + eventText(e) + '</span>' +
        '</div>';
      }
      /* Même sens que le score et les compositions : l'équipe à domicile
         est toujours à gauche, l'équipe à l'extérieur toujours à droite. */
      const isHome = e.side === 'home';
      const card = '<div class="ml-fe__card ml-fe__card--' + badge[1] + '">' +
        '<span class="ml-fe__badge">' + badge[0] + '</span>' +
        '<span class="ml-fe__txt">' + eventText(e) + '</span>' +
      '</div>';
      return '<div class="ml-fe ' + (isHome ? 'ml-fe--home' : 'ml-fe--away') + '">' +
        '<div class="ml-fe__side ml-fe__side--left">' + (isHome ? card : '') + '</div>' +
        '<div class="ml-fe__min">' + minuteLabel(e) + '</div>' +
        '<div class="ml-fe__side ml-fe__side--right">' + (isHome ? '' : card) + '</div>' +
      '</div>';
    };

    const pop = (el) => {
      el.classList.remove('is-pop');
      void el.offsetWidth;
      el.classList.add('is-pop');
    };

    const appendVisible = (e) => {
      if (e.visible === false) return;
      const nearBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 48;
      feed.insertAdjacentHTML('beforeend', renderEvent(e));
      if (nearBottom || e.type === 'goal') feed.scrollTop = feed.scrollHeight;
    };

    const appendLiveEvent = (e) => {
      feed.insertAdjacentHTML('beforeend', renderEvent(e));
      feed.scrollTop = feed.scrollHeight;
    };

    const applyUntil = (target) => {
      while (eventIndex < timeline.length && eventOrder(timeline[eventIndex]) <= target) {
        const e = timeline[eventIndex];
        eventIndex += 1;
        if (e.type === 'goal') {
          if (e.side === 'home') { sh += 1; pop(scoreH); }
          else if (e.side === 'away') { sa += 1; pop(scoreA); }
          scoreH.textContent = String(sh);
          scoreA.textContent = String(sa);
          if (mlTab !== 'feed') {
            unreadFeed += 1;
            if (dot) dot.classList.remove('hidden');
          }
        }
        if (e.visible !== false) appendVisible(e);
      }
    };

    const stopTimer = () => {
      if (matchLiveTimer) {
        clearInterval(matchLiveTimer);
        matchLiveTimer = null;
      }
    };

    const speedMs = () => (speed === 1 ? 2000 : speed === 4 ? 500 : 1000);

    const startTimer = () => {
      stopTimer();
      if (finished || paused || atHalf) return;
      if ($('#match-modal').classList.contains('hidden')) return;
      matchLiveTimer = setInterval(tick, speedMs());
    };

    const statsAt = (abs) => {
      const view = clockAt(abs);
      const prog = clamp(abs / fullAbs, 0, 1);
      const ev = timeline.filter(e => eventOrder(e) <= view.order);
      const count = (side, types) => ev.filter(e => e.side === side && types.indexOf(e.type) >= 0).length;
      const goalsHNow = count('home', ['goal']);
      const goalsANow = count('away', ['goal']);
      const shotsHNow = count('home', ['goal', 'save', 'miss']);
      const shotsANow = count('away', ['goal', 'save', 'miss']);
      const onTargetHNow = count('home', ['goal', 'save']);
      const onTargetANow = count('away', ['goal', 'save']);
      const possHNow = Math.round(clamp(50 + (possH - 50) * prog + (view.minute < 90 ? Math.sin(view.minute / 8) * 1.8 : 0), 30, 70));
      return {
        goalsHNow,
        goalsANow,
        shotsHNow,
        shotsANow,
        onTargetHNow,
        onTargetANow,
        savesHNow: count('away', ['save']),
        savesANow: count('home', ['save']),
        cornersHNow: count('home', ['corner']),
        cornersANow: count('away', ['corner']),
        foulsHNow: count('home', ['foul']),
        foulsANow: count('away', ['foul']),
        offsidesHNow: count('home', ['offside']),
        offsidesANow: count('away', ['offside']),
        yellowHNow: count('home', ['yellow']),
        yellowANow: count('away', ['yellow']),
        redHNow: count('home', ['red']),
        redANow: count('away', ['red']),
        possHNow,
        possANow: 100 - possHNow,
        xgHNow: Math.round(xgH * prog * 100) / 100,
        xgANow: Math.round(xgA * prog * 100) / 100,
        passesHNow: Math.round(passesH * prog),
        passesANow: Math.round(passesA * prog),
        passAccH,
        passAccA
      };
    };

    const updatePossession = () => {
      const poss = statsAt(absMinute).possHNow;
      if (possHBar) possHBar.style.width = poss + '%';
      if (possABar) possABar.style.width = (100 - poss) + '%';
    };

    const updateStats = () => {
      const s = statsAt(absMinute);
      const ratio = (h, a) => {
        const total = Math.abs(h) + Math.abs(a);
        return total > 0 ? (Math.abs(h) / total) * 100 : 50;
      };
      const row = (label, h, a, suffix, hp, ap) => {
        const homePct = hp == null ? ratio(h, a) : hp;
        const awayPct = ap == null ? 100 - homePct : ap;
        return '<div class="ml-stat">' +
          '<div class="ml-stat__nums"><b>' + h + (suffix || '') + '</b><span>' + label + '</span><b>' + a + (suffix || '') + '</b></div>' +
          '<div class="ml-stat__bar">' +
            '<span class="ml-stat__side ml-stat__side--h"><i style="width:' + homePct.toFixed(1) + '%;background:' + (home.c1 || '#0f172a') + '"></i></span>' +
            '<span class="ml-stat__side ml-stat__side--a"><i style="width:' + awayPct.toFixed(1) + '%;background:' + (away.c1 || '#94a3b8') + '"></i></span>' +
          '</div>' +
        '</div>';
      };
      const accPct = clamp(50 + (s.passAccH - s.passAccA) * 2, 12, 88);
      statsPane.innerHTML =
        '<div class="ml-stats__top">' +
          '<div class="ml-poss__head"><span>' + s.possHNow + '%</span><em>Possession</em><span>' + s.possANow + '%</span></div>' +
          '<div class="ml-poss__bar"><i style="width:' + s.possHNow + '%;background:' + (home.c1 || '#0f172a') + '"></i><i style="width:' + s.possANow + '%;background:' + (away.c1 || '#94a3b8') + '"></i></div>' +
        '</div>' +
        row('Tirs', s.shotsHNow, s.shotsANow) +
        row('Tirs cadrés', s.onTargetHNow, s.onTargetANow) +
        row('xG', s.xgHNow.toFixed(2), s.xgANow.toFixed(2)) +
        row('Arrêts', s.savesHNow, s.savesANow) +
        row('Corners', s.cornersHNow, s.cornersANow) +
        row('Fautes', s.foulsHNow, s.foulsANow) +
        row('Hors-jeu', s.offsidesHNow, s.offsidesANow) +
        row('Passes', s.passesHNow, s.passesANow) +
        row('Précision', s.passAccH, s.passAccA, '%', accPct, 100 - accPct);
    };

    const lineupHTML = (team, lineup, formation, isUser, side) => {
      const avg = lineup.length ? Math.round(lineup.reduce((sum, p) => sum + (p.overall || 0), 0) / lineup.length) : 0;
      return '<div class="ml-lineup">' +
        '<div class="ml-lineup__head">' + crest(team, 'xs') +
          '<div><b>' + esc(team.name) + '</b><span>' + formation + (isUser ? ' · Votre équipe' : '') + '</span></div>' +
          '<em>' + avg + '</em>' +
        '</div>' +
        (lineup.length ? lineup.map(p => {
          const clickable = isUser && side === userSide && selectedSubId;
          return '<div class="ml-lineup__row' + (clickable ? ' is-clickable' : '') + '"' + (clickable ? ' data-sub-out="' + p.id + '"' : '') + '>' +
            '<span class="ml-lineup__pos">' + esc(p.pos || '') + '</span>' +
            '<span class="ml-lineup__num">' + (p.shirt || '') + '</span>' +
            '<span class="ml-lineup__name">' + esc(p.name || '') + (p.id === activeCaptain ? ' <b class="ml-cap">C</b>' : '') + '</span>' +
            '<b class="ml-lineup__ovr">' + (p.overall || '') + '</b>' +
          '</div>';
        }).join('') : '<p class="text-[10px] text-slate-400 py-3">Composition indisponible.</p>') +
      '</div>';
    };

    const pitchHTML = (team, lineup, formationKey, isUser) => {
      const formation = D.FORMATIONS[formationKey] || D.FORMATIONS['4-3-3'];
      return '<div class="ml-pitch-card">' +
        '<div class="ml-pitch-card__head">' + crest(team, 'xs') + '<b>' + esc(team.short) + '</b><span>' + formationKey + '</span></div>' +
        '<div class="ml-pitch">' +
          '<svg class="ml-pitch__lines" viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true">' +
            '<rect x="2" y="2" width="96" height="116" fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".7"/>' +
            '<line x1="2" y1="60" x2="98" y2="60" stroke="rgba(255,255,255,.28)" stroke-width=".7"/>' +
            '<circle cx="50" cy="60" r="12" fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".7"/>' +
            '<rect x="26" y="2" width="48" height="17" fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".7"/>' +
            '<rect x="38" y="2" width="24" height="7" fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".7"/>' +
            '<rect x="26" y="101" width="48" height="17" fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".7"/>' +
            '<rect x="38" y="111" width="24" height="7" fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".7"/>' +
          '</svg>' +
          formation.slots.map((slot, index) => {
            const p = lineup[index];
            if (!p) return '';
            return '<span class="ml-pitch__tok" style="left:' + slot.x + '%;top:' + slot.y + '%" title="' + esc(p.name) + ' · ' + esc(p.pos) + '">' + (p.shirt || '') + '</span>';
          }).join('') +
        '</div>' +
      '</div>';
    };

    const renderOthers = () => {
      if (!othersPane) return;
      if (!otherMatches.length) {
        othersPane.innerHTML = '<p class="ml-others__empty">Aucun autre match dans cette journée.</p>';
        return;
      }
      const liveMinute = finished ? 90 : minute;
      othersPane.innerHTML = otherMatches.map(m => {
        let h = 0;
        let a = 0;
        if (finished) {
          h = m.hg;
          a = m.ag;
        } else {
          m.goals.forEach(g => {
            if (g.min > liveMinute) return;
            if (g.side === 'home') h += 1;
            else a += 1;
          });
        }
        const leader = h > a ? 'is-home' : a > h ? 'is-away' : '';
        return '<div class="ml-other ' + leader + '">' +
          '<span class="ml-other__team ml-other__team--h">' + esc(m.home.name) + crest(m.home, 'xs') + '</span>' +
          '<span class="ml-other__score">' + h + ' <i>-</i> ' + a + '</span>' +
          '<span class="ml-other__team ml-other__team--a">' + crest(m.away, 'xs') + esc(m.away.name) + '</span>' +
        '</div>';
      }).join('');
    };
    renderOthers();

    const renderLineups = () => {
      const benchHTML = '<div class="ml-bench">' +
        '<div class="ml-bench__head"><span>Remplaçants</span><b>' + subsUsed + ' / 5</b></div>' +
        '<div class="ml-bench__list">' +
          (benchPlayers.length ? benchPlayers.map(p => '<button type="button" class="ml-bench__player' + (p.id === selectedSubId ? ' is-on' : '') + '" data-sub-in="' + p.id + '">' +
            '<span class="ml-bench__pos">' + esc(p.pos || '') + '</span>' +
            '<span class="ml-bench__name">' + esc(p.name || '') + '</span>' +
            '<b>' + (p.overall || '') + '</b>' +
          '</button>').join('') : '<p class="text-[9px] text-slate-400">Aucun remplaçant disponible.</p>') +
        '</div>' +
        '<p class="ml-bench__note">' + (subsUsed >= 5 ? 'Les 5 remplacements sont utilisés.' : (selectedSubId ? 'Choisissez le titulaire à remplacer.' : 'Choisissez un remplaçant, puis le joueur à sortir.')) + '</p>' +
      '</div>';
      lineupsPane.innerHTML = '<div class="ml-pitches">' +
        pitchHTML(home, userHome ? userLineup : homeLineup, formationHome, userHome) +
        pitchHTML(away, userAway ? userLineup : awayLineup, formationAway, userAway) +
      '</div>' +
      '<div class="ml-lineups-grid">' +
        lineupHTML(home, userHome ? userLineup : homeLineup, formationHome, userHome, 'home') +
        lineupHTML(away, userAway ? userLineup : awayLineup, formationAway, userAway, 'away') +
      '</div>' + benchHTML;
    };
    renderLineups();

    lineupsPane.addEventListener('click', (event) => {
      const inBtn = event.target.closest('[data-sub-in]');
      if (inBtn) {
        selectedSubId = inBtn.dataset.subIn;
        renderLineups();
        return;
      }
      const outRow = event.target.closest('[data-sub-out]');
      if (outRow && selectedSubId) {
        if (subsUsed >= 5) { toast('5 remplacements maximum.', 'warn'); return; }
        const outId = outRow.dataset.subOut;
        const inId = selectedSubId;
        const outIndex = userLineup.findIndex(p => p.id === outId);
        const benchIndex = benchPlayers.findIndex(p => p.id === inId);
        if (outIndex < 0 || benchIndex < 0) return;
        const outPlayer = userLineup[outIndex];
        const inPlayer = benchPlayers[benchIndex];
        userLineup[outIndex] = inPlayer;
        benchPlayers.splice(benchIndex, 1);
        subsUsed += 1;
        if (outPlayer.id === activeCaptain) {
          const next = userLineup.slice().sort((a, b) => ((b.personality && b.personality.leadership) || 0) - ((a.personality && a.personality.leadership) || 0) || b.overall - a.overall)[0];
          activeCaptain = next ? next.id : null;
        }
        E.recordSubstitutes(state, [inPlayer.id]);
        E.save(state);
        selectedSubId = null;
        renderLineups();
        toast(inPlayer.name + ' remplace ' + outPlayer.name + '.');
      }
    });

    const tryAutoSubs = () => {
      const style = (state.tactics && state.tactics.subs) || 'normal';
      if (style === 'jamais') return;
      if (finished || subsUsed >= 5 || !benchPlayers.length) return;
      if (!subsPlan && minute < 45) return;
      if (!subsPlan) {
        const range = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
        const diff = userHome ? (sh - sa) : (sa - sh);
        let f;
        let s;
        let t;
        if (style === 'tot') {
          if (diff < 0) { f = range(46, 55); s = range(55, 75); t = range(70, 89); }
          else if (diff > 0) { f = range(60, 75); s = range(70, 85); t = range(80, 89); }
          else { f = range(50, 65); s = range(60, 80); t = range(70, 89); }
        } else if (style === 'tardif') {
          if (diff < 0) { f = range(75, 80); s = range(75, 85); t = range(75, 89); }
          else if (diff > 0) { f = range(75, 89); s = range(75, 89); t = range(75, 89); }
          else { f = range(75, 80); s = range(75, 85); t = range(75, 89); }
        } else {
          if (diff < 0) { f = range(60, 65); s = range(60, 75); t = range(70, 89); }
          else if (diff > 0) { f = range(60, 75); s = range(70, 85); t = range(80, 89); }
          else { f = range(60, 70); s = range(65, 85); t = range(70, 89); }
        }
        /* FootLord : une seule entrée précoce quand on gagne, deux
           remplacements groupés ensuite. En cas de nul/défaite, deux
           entrées précoces. */
        subsPlan = (diff > 0 ? [f, s, s, t, t] : [f, f, s, s, t]).sort((a, b) => a - b);
      }
      let made = 0;
      while (subsPlan.length && minute >= subsPlan[0] && subsUsed < 5 && benchPlayers.length && !finished) {
        subsPlan.shift();
        const outfield = userLineup.filter(p => p.pos !== 'GK');
        const candidates = (outfield.length ? outfield : userLineup).slice().sort((a, b) => (a.fitness || 90) - (b.fitness || 90));
        const outP = candidates[0];
        if (!outP) break;
        let idx = benchPlayers.findIndex(p => p.posCat === outP.posCat && (outP.pos === 'GK' ? p.pos === 'GK' : p.pos !== 'GK'));
        if (idx < 0) idx = benchPlayers.findIndex(p => outP.pos === 'GK' ? p.pos === 'GK' : p.pos !== 'GK');
        if (idx < 0) break;
        const inP = benchPlayers[idx];
        const outIndex = userLineup.findIndex(p => p.id === outP.id);
        if (outIndex < 0) break;
        userLineup[outIndex] = inP;
        benchPlayers.splice(idx, 1);
        subsUsed += 1;
        made += 1;
        if (outP.id === activeCaptain) {
          const next = userLineup.slice().sort((a, b) => ((b.personality && b.personality.leadership) || 0) - ((a.personality && a.personality.leadership) || 0) || b.overall - a.overall)[0];
          activeCaptain = next ? next.id : null;
        }
        E.recordSubstitutes(state, [inP.id]);
        E.save(state);
        appendLiveEvent({ min: minute, side: userSide, type: 'sub', playerName: inP.name, outName: outP.name, visible: true });
      }
      if (made) renderLineups();
    };

    const renderTactics = () => {
      if (!tacticsPane) return;
      const currentFormation = userHome ? formationHome : formationAway;
      const formation = D.FORMATIONS[currentFormation] || D.FORMATIONS['4-3-3'];
      const order = state.tactics.mentality || 'equilibre';
      const orders = [
        ['defensif', 'Défensif', 'Bloc bas, transitions'],
        ['equilibre', 'Neutre', 'Jeu maîtrisé'],
        ['offensif', 'Offensif', 'Pressing haut, risque']
      ];
      tacticsPane.innerHTML = '<div class="ml-tactics__grid">' +
        '<div class="ml-tactics__block"><p class="ml-tactics__label">Formation</p>' +
          dropdownHTML({ id: 'ml-formation', value: currentFormation, options: Object.keys(D.FORMATIONS).map(key => [key, key]) }) +
          '<p class="ml-tactics__desc">' + esc(formation.desc || '') + '</p>' +
        '</div>' +
        '<div class="ml-tactics__block"><p class="ml-tactics__label">Consigne</p><div class="ml-orders">' +
          orders.map(item => '<button type="button" class="ml-order-btn' + (order === item[0] ? ' is-on' : '') + '" data-ml-order="' + item[0] + '"><b>' + item[1] + '</b><span>' + item[2] + '</span></button>').join('') +
        '</div></div>' +
      '</div>' +
      '<p class="ml-tactics__note">La formation et la consigne sont appliquées à l\'équipe et conservées pour la suite du match et le prochain match.</p>';
    };

    const applyFormation = (key) => {
      if (!D.FORMATIONS[key]) return;
      const slots = D.FORMATIONS[key].slots;
      const pool = userLineup.filter(Boolean).slice();
      const reshaped = slots.map(slot => {
        let best = -1;
        let bestScore = -Infinity;
        pool.forEach((p, index) => {
          const score = (slot.pos.includes(p.pos) ? 100 : (D.POS_CAT[slot.pos[0]] === p.posCat ? 40 : 0)) + (p.overall || 0);
          if (score > bestScore) { bestScore = score; best = index; }
        });
        return best >= 0 ? pool.splice(best, 1)[0] : null;
      }).filter(Boolean);
      if (reshaped.length < 11) {
        toast('Impossible de reformer le onze avec ce système.', 'warn');
        renderTactics();
        return;
      }
      userLineup = reshaped.slice(0, 11);
      if (userHome) formationHome = key;
      else formationAway = key;
      state.tactics.formation = key;
      state.lineup = userLineup.map(p => p.id);
      E.save(state);
      renderTactics();
      renderLineups();
      toast('Système : ' + key + '.');
    };

    const applyOrder = (order) => {
      if (!orderLabels[order]) return;
      state.tactics.mentality = order;
      state.tactics.mentalityLevel = order === 'offensif' ? 3 : order === 'defensif' ? 1 : 2;
      E.save(state);
      const chip = $('#ml-order-chip');
      if (chip) chip.textContent = orderLabels[order];
      renderTactics();
      toast('Consigne : ' + orderLabels[order] + '.');
    };

    tacticsPane.addEventListener('change', (e) => {
      if (e.target.id === 'ml-formation') applyFormation(e.target.value);
    });
    tacticsPane.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ml-order]');
      if (btn) applyOrder(btn.dataset.mlOrder);
    });
    renderTactics();

    const noteClass = (note) => (note >= 8 ? 'is-great' : note >= 7 ? 'is-good' : note < 6 ? 'is-bad' : '');

    const ratingsFor = (lineup, side) => {
      const gf = side === 'home' ? hg : ag;
      const ga = side === 'home' ? ag : hg;
      const goalsBy = {};
      const assistsBy = {};
      const cardsBy = {};
      (result.events || []).forEach(e => {
        if (e.side !== side) return;
        if (e.type === 'goal' && e.playerId) goalsBy[e.playerId] = (goalsBy[e.playerId] || 0) + 1;
        if (e.type === 'goal' && e.assistName) assistsBy[e.assistName] = (assistsBy[e.assistName] || 0) + 1;
        if ((e.type === 'yellow' || e.type === 'red') && e.playerId) cardsBy[e.playerId] = (cardsBy[e.playerId] || 0) + 1;
      });
      const official = result.ratings && result.ratings[side] ? result.ratings[side] : {};
      return lineup.map(p => {
        let note = official[p.id] != null ? Number(official[p.id]) : 5.9 + ((p.overall || 70) - 70) * 0.02;
        if (official[p.id] == null) {
          note += 1.3 * (goalsBy[p.id] || 0);
          note += 0.7 * (assistsBy[p.name] || 0);
          note -= 0.5 * (cardsBy[p.id] || 0);
          note += gf > ga ? 0.5 : gf === ga ? 0.1 : -0.4;
          note += (rng() * 0.8 - 0.4);
        }
        return { name: p.name, note: Math.round(clamp(note, 3, 10) * 10) / 10, pos: p.pos, team: side };
      }).sort((a, b) => b.note - a.note);
    };

    const buildNotes = () => {
      const gf = userHome ? hg : ag;
      const ga = userHome ? ag : hg;
      const outcome = gf > ga ? 'Victoire' : gf === ga ? 'Match nul' : 'Défaite';
      const tone = gf > ga ? 'is-win' : gf === ga ? '' : 'is-loss';
      const homeRatings = ratingsFor(userHome ? userLineup : homeLineup, 'home');
      const awayRatings = ratingsFor(userAway ? userLineup : awayLineup, 'away');
      const all = homeRatings.concat(awayRatings).sort((a, b) => b.note - a.note);
      const motm = all[0];
      const ratingRow = (r) => '<div class="ml-rating">' +
        '<span>' + esc(r.pos || '') + '</span>' +
        '<span>' + esc(r.name || '') + '</span>' +
        '<b class="' + noteClass(r.note) + '">' + r.note.toFixed(1) + '</b>' +
      '</div>';
      notesPane.innerHTML =
        '<div class="ml-result ' + tone + '">' +
          '<div><span>Résultat final</span><b>' + outcome + ' ' + gf + ' - ' + ga + '</b></div>' +
          '<div><span>xG</span><b>' + Number(result.xgH).toFixed(1) + ' - ' + Number(result.xgA).toFixed(1) + '</b></div>' +
        '</div>' +
        (motm ? '<div class="ml-motm"><span class="ml-motm__badge">MOTM</span><div><b>' + esc(motm.name) + '</b><span>Homme du match · ' + (motm.team === 'home' ? esc(home.name) : esc(away.name)) + '</span></div><em>' + motm.note.toFixed(1) + '</em></div>' : '') +
        '<div class="ml-ratings">' +
          '<div class="ml-ratings__col"><div class="ml-ratings__head">' + esc(home.name) + '</div>' + homeRatings.map(ratingRow).join('') + '</div>' +
          '<div class="ml-ratings__col"><div class="ml-ratings__head">' + esc(away.name) + '</div>' + awayRatings.map(ratingRow).join('') + '</div>' +
        '</div>';
    };

    const showTab = (name) => {
      mlTab = name;
      card.querySelectorAll('[data-ml-tab]').forEach(b => b.classList.toggle('is-on', b.dataset.mlTab === name));
      card.querySelectorAll('.ml-pane').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== name));
      if (name === 'stats') updateStats();
      if (name === 'others') renderOthers();
      if (name === 'feed' && dot) {
        unreadFeed = 0;
        dot.classList.add('hidden');
      }
    };

    const resumeSecondHalf = () => {
      if (finished || !atHalf) return;
      atHalf = false;
      paused = false;
      phaseEl.textContent = '2e mi-temps';
      phaseEl.className = 'ml-phase';
      pauseBtn.textContent = 'Pause';
      const banner = document.getElementById('ml-halftime');
      if (banner) banner.remove();
      startTimer();
    };

    const showHalftimeBanner = () => {
      const old = document.getElementById('ml-halftime');
      if (old) old.remove();
      const wrap = document.createElement('div');
      wrap.id = 'ml-halftime';
      wrap.className = 'ml-halftime';
      wrap.innerHTML = '<div><span>Mi-temps</span><b>' + sh + ' - ' + sa + '</b></div><button type="button" id="ml-resume">Reprendre la 2e mi-temps</button>';
      feed.appendChild(wrap);
      feed.scrollTop = feed.scrollHeight;
      const btn = wrap.querySelector('#ml-resume');
      if (btn) btn.onclick = resumeSecondHalf;
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      matchLiveFinished = true;
      postMatchData = {
        result,
        fixture: res.fixture,
        home,
        away,
        userSide,
        userHome,
        score: { home: sh, away: sa },
        compName: res.friendly ? 'Match amical · Préparation' : null,
        simple: !!res.friendly,
        stats: {
          possH,
          shotsH,
          shotsA,
          onTargetH,
          onTargetA,
          xgH: Math.round(xgH * 100) / 100,
          xgA: Math.round(xgA * 100) / 100,
          cornersH,
          cornersA
        }
      };
      stopTimer();
      if (matchLiveHalfTimer) {
        clearTimeout(matchLiveHalfTimer);
        matchLiveHalfTimer = null;
      }
      const halfway = document.getElementById('ml-halftime');
      if (halfway) halfway.remove();
      atHalf = false;
      absMinute = fullAbs;
      minute = 90;
      applyUntil(clockAt(fullAbs).order);
      sh = hg;
      sa = ag;
      if (postMatchData) postMatchData.score = { home: sh, away: sa };
      scoreH.textContent = String(sh);
      scoreA.textContent = String(sa);
      clockEl.textContent = clockAt(fullAbs).label;
      clockEl.classList.add('is-added');
      bar.style.width = '100%';
      phaseEl.textContent = 'Terminé';
      phaseEl.className = 'ml-phase is-over';
      liveEl.className = 'ml-live is-over';
      liveEl.innerHTML = 'Terminé';
      updateStats();
      updatePossession();
      renderOthers();
      buildNotes();
      $('#ml-tab-notes').classList.remove('hidden');
      $('#ml-controls').classList.add('hidden');
      $('#ml-skip').classList.add('hidden');
      $('#ml-quit-btn').classList.add('hidden');
      $('#ml-quit').classList.add('hidden');
      $('#ml-close').classList.remove('hidden');
      showTab('notes');
      renderHeader();
    };

    const tick = () => {
      if (finished || paused || atHalf) return;
      if (absMinute >= fullAbs) { finish(); return; }
      absMinute += 1;
      const view = clockAt(absMinute);
      minute = view.minute;
      clockEl.textContent = view.label;
      clockEl.classList.toggle('is-added', !!view.added);
      bar.style.width = (absMinute / fullAbs * 100) + '%';
      applyUntil(view.order);
      updatePossession();
      if (mlTab === 'stats') updateStats();
      if (mlTab === 'others') renderOthers();
      /* Les remplacements tombent à leur minute réelle, comme dans
         FootLord : on vérifie à chaque minute, pas seulement à la 70e. */
      tryAutoSubs();
      if (absMinute >= halfEndAbs && !htDone) {
        htDone = true;
        stopTimer();
        atHalf = true;
        phaseEl.textContent = 'Mi-temps';
        phaseEl.className = 'ml-phase is-half';
        pauseBtn.textContent = 'Reprendre';
        tryAutoSubs();
        showHalftimeBanner();
        return;
      }
      if (absMinute >= fullAbs) finish();
      else if (!view.added) {
        phaseEl.textContent = view.phase;
        phaseEl.className = 'ml-phase';
      } else {
        phaseEl.textContent = 'Temps additionnel';
        phaseEl.className = 'ml-phase is-added';
      }
    };

    card.querySelectorAll('[data-ml-tab]').forEach(btn => {
      btn.onclick = () => showTab(btn.dataset.mlTab);
    });

    pauseBtn.onclick = () => {
      if (finished) return;
      if (atHalf) {
        resumeSecondHalf();
        return;
      }
      if (paused) {
        paused = false;
        pauseBtn.textContent = 'Pause';
        startTimer();
      } else {
        paused = true;
        pauseBtn.textContent = 'Reprendre';
        stopTimer();
      }
    };

    $('#ml-speed').querySelectorAll('button').forEach(btn => {
      btn.onclick = () => {
        speed = Number(btn.dataset.speed) || 1;
        $('#ml-speed').querySelectorAll('button').forEach(b => b.classList.toggle('is-on', b === btn));
        if (!finished && !paused && !atHalf) startTimer();
      };
    });

    $('#ml-skip').onclick = () => { minute = 90; tryAutoSubs(); finish(); };

    const quitOverlay = $('#ml-quit');
    let quitWasPaused = false;
    let quitWasAtHalf = false;
    const closeQuit = () => {
      quitOverlay.classList.add('hidden');
      if (!finished && !quitWasPaused && !quitWasAtHalf && paused && !atHalf) {
        paused = false;
        pauseBtn.textContent = 'Pause';
        startTimer();
      }
    };
    $('#ml-quit-btn').onclick = () => {
      if (finished) return;
      quitWasPaused = paused;
      quitWasAtHalf = atHalf;
      if (!paused && !atHalf) {
        paused = true;
        stopTimer();
        pauseBtn.textContent = 'Reprendre';
      }
      quitOverlay.classList.remove('hidden');
    };
    $('#ml-quit-cancel').onclick = closeQuit;
    quitOverlay.addEventListener('click', (e) => { if (e.target === quitOverlay) closeQuit(); });
    $('#ml-quit-confirm').onclick = () => {
      if (finished) return;
      stopTimer();
      const snapshot = matchSnapshot;
      if (!snapshot) {
        toast('Impossible de récupérer le match.', 'error');
        closeQuit();
        return;
      }
      const out = E.forfeitRound(snapshot);
      if (out.error) {
        toast(out.error, 'error');
        closeQuit();
        return;
      }
      state = snapshot;
      E.save(state);
      const home = clubOf(out.fixture.home);
      const away = clubOf(out.fixture.away);
      postMatchData = {
        result: out.result,
        fixture: out.fixture,
        home,
        away,
        userSide: out.userHome ? 'home' : 'away',
        userHome: out.userHome,
        score: { home: out.result.hg, away: out.result.ag },
        stats: {
          possH: 50, shotsH: 0, shotsA: 0,
          onTargetH: 0, onTargetA: 0,
          xgH: 0, xgA: 0, cornersH: 0, cornersA: 0
        },
        forfeit: true
      };
      matchSnapshot = null;
      matchLiveActive = false;
      matchLiveFinished = false;
      hideModal('match-modal');
      renderHeader();
      openPostMatch();
      toast('Forfait 3-0. Le match est terminé.');
    };

    applyUntil(0);
    updateStats();
    updatePossession();
    showTab('feed');
    setTimeout(() => {
      if (finished || paused || $('#match-modal').classList.contains('hidden')) return;
      startTimer();
    }, 350);
  }


  function askConfirm(title, text, okLabel, onConfirm) {
    confirmCallback = onConfirm;
    $('#confirm-card').innerHTML =
      '<div class="confirm-body"><p class="confirm-title">' + esc(title) + '</p>' +
        '<p class="confirm-text">' + esc(text) + '</p>' +
        '<div class="confirm-actions"><button type="button" class="confirm-cancel" data-action="confirm-cancel">Annuler</button>' +
        '<button type="button" class="confirm-ok" data-action="confirm-ok">' + esc(okLabel || 'Confirmer') + '</button></div></div>';
    showModal('confirm-modal');
    refreshIcons();
  }

  /* ── Prêt bancaire ──────────────────────────────────────── */
  function openBankLoan() {
    const limit = E.loanLimit(state);
    if (!(limit > 0)) { toast('Votre club n\'a pas de capacité d\'emprunt.', 'warn'); return; }
    if (!loanDraft) loanDraft = { amount: Math.round(limit / 2 / 100000) * 100000, months: 12 };
    loanDraft.amount = Math.max(100000, Math.min(limit, Math.round(loanDraft.amount / 100000) * 100000));
    loanDraft.months = Math.max(3, Math.min(24, Math.round(loanDraft.months / 3) * 3));
    renderBankLoanModal();
    showModal('bank-loan-modal');
  }

  function renderBankLoanModal() {
    const limit = E.loanLimit(state);
    const draft = loanDraft || { amount: limit / 2, months: 12 };
    const interest = E.loanInterestRate(draft.amount, draft.months, limit);
    const monthly = E.loanMonthlyPayment(draft.amount, interest, draft.months);
    const total = Math.round(draft.amount * (1 + interest));
    const row = (label, value, decAction, incAction, sub) =>
      '<div class="rounded-xl border border-slate-200 p-3">' +
        '<p class="text-[7.5px] font-bold uppercase tracking-[.14em] text-slate-400 text-center">' + label + '</p>' +
        '<div class="mt-1 flex items-center justify-between gap-2">' +
          '<button type="button" data-action="' + decAction + '" class="w-8 h-8 rounded-lg border border-slate-200 text-slate-600 font-bold hover:bg-slate-50">−</button>' +
          '<div class="text-center"><p class="text-[15px] font-bold text-slate-900 leading-none tabular-nums">' + value + '</p>' + (sub ? '<p class="text-[7.5px] text-slate-400 mt-1">' + sub + '</p>' : '') + '</div>' +
          '<button type="button" data-action="' + incAction + '" class="w-8 h-8 rounded-lg border border-slate-200 text-slate-600 font-bold hover:bg-slate-50">+</button>' +
        '</div>' +
      '</div>';

    $('#bank-loan-card').innerHTML =
      '<div class="p-4">' +
        '<div class="flex items-start justify-between gap-2"><div><p class="text-[8px] font-bold uppercase tracking-[.16em] text-slate-400">Banque du club</p><h3 class="text-[17px] font-bold text-slate-900 mt-0.5">Prêt bancaire</h3></div>' +
          '<button type="button" data-action="bank-loan-close" class="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200">✕</button></div>' +
        '<p class="mt-1 text-[9.5px] text-slate-500">Capacité maximale : <b class="text-slate-800">' + money(limit) + '</b></p>' +
        '<div class="mt-3 grid grid-cols-2 gap-2">' +
          row('Montant', money(draft.amount), 'bank-loan-amount-dec', 'bank-loan-amount-inc', Math.round(draft.amount / Math.max(1, limit) * 100) + ' % du plafond') +
          row('Durée', draft.months + ' mois', 'bank-loan-term-dec', 'bank-loan-term-inc', 'de 3 à 24 mois') +
        '</div>' +
        '<div class="mt-3 rounded-xl bg-slate-900 p-3 text-white">' +
          '<div class="flex items-center justify-between"><div><p class="text-[7.5px] font-bold uppercase tracking-[.14em] text-slate-400">Taux d\'intérêt</p><p class="text-[18px] font-bold leading-none mt-0.5">' + (Math.round(interest * 1000) / 10).toFixed(1).replace('.', ',') + ' %</p></div>' +
            '<div class="text-right"><p class="text-[7.5px] font-bold uppercase tracking-[.14em] text-slate-400">Mensualité</p><p class="text-[18px] font-bold leading-none mt-0.5">' + money(monthly) + '</p></div></div>' +
          '<div class="mt-2 flex items-center justify-between text-[9px] text-slate-300"><span>Total à rembourser</span><span class="font-bold text-white">' + money(total) + '</span></div>' +
        '</div>' +
        '<button type="button" data-action="bank-loan-take" class="mt-3 w-full rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-3 text-[11px] font-bold text-slate-900">Signer le prêt</button>' +
        '<p class="mt-2 text-[8px] text-slate-400 text-center">La mensualité est prélevée chaque mois. Vous pouvez rembourser par anticipation à tout moment.</p>' +
      '</div>';
    refreshIcons();
  }

  function bankLoanStep() {
    const limit = E.loanLimit(state);
    return Math.max(100000, Math.round(limit / 10 / 100000) * 100000);
  }

  /* ── Après-match ────────────────────────────────────────── */
  function openPostMatch() {
    const d = postMatchData;
    if (!d) { renderCurrent(); return; }
    const ratings = d.result.ratings || {};
    let best = null;
    [['home', d.home], ['away', d.away]].forEach(pair => {
      const side = pair[0];
      const lineup = side === 'home' ? d.result.homeLineup : d.result.awayLineup;
      (lineup || []).forEach(p => {
        const rating = Number((ratings[side] || {})[p.id]);
        if (!best || (isFinite(rating) ? rating : 0) > best.rating) {
          best = { player: p, side, team: pair[1], rating: isFinite(rating) ? rating : 6 };
        }
      });
    });
    if (!best) {
      const fallback = (d.result.homeLineup && d.result.homeLineup[0]) || null;
      if (fallback) best = { player: fallback, side: 'home', team: d.home, rating: 6 };
    }
    let goals = 0;
    let assists = 0;
    if (best) {
      (d.result.events || []).forEach(e => {
        if (e.type === 'goal' && e.playerId === best.player.id) goals += 1;
        if (e.type === 'goal' && e.assistName === best.player.name) assists += 1;
      });
    }

    const userHome = d.userHome;
    const userGoals = d.userHome ? d.score.home : d.score.away;
    const oppGoals = d.userHome ? d.score.away : d.score.home;
    const verdict = d.forfeit ? 'Forfait'
      : d.penalties ? (d.winner === state.clubId ? 'Qualifié aux tirs au but' : 'Éliminé aux tirs au but')
      : userGoals > oppGoals ? 'Victoire' : userGoals < oppGoals ? 'Défaite' : 'Match nul';
    const verdictClass = d.forfeit ? ' is-loss'
      : d.penalties ? (d.winner === state.clubId ? ' is-win' : ' is-loss')
      : userGoals > oppGoals ? ' is-win' : userGoals < oppGoals ? ' is-loss' : '';

    const mvpCard = d.forfeit
      ? '<p class="post-empty">Match déclaré forfait 0-3. Aucun homme du match.</p>'
      : best
        ? '<div class="post-mvp"><span class="post-mvp__rating">' + (Math.round(clamp(best.rating, 3, 10) * 10) / 10).toFixed(1) + '</span><div class="min-w-0 flex-1"><p class="post-mvp__name">' + esc(best.player.name) + '</p><p class="post-mvp__meta">' + esc(best.team ? best.team.name : '') + ' · ' + esc(D.ROLE_NAMES[best.player.pos] || best.player.pos) + ' · Homme du match</p><div class="post-mvp__pills">' + (goals ? '<span class="post-mvp__pill">' + goals + ' but' + (goals > 1 ? 's' : '') + '</span>' : '') + (assists ? '<span class="post-mvp__pill">' + assists + ' passe' + (assists > 1 ? 's' : '') + ' décisive' + (assists > 1 ? 's' : '') + '</span>' : '') + '<span class="post-mvp__pill">Note ' + (Math.round(clamp(best.rating, 3, 10) * 10) / 10).toFixed(1) + '</span></div></div></div>'
        : '<p class="post-empty">Aucun homme du match disponible.</p>';

    const s = d.stats || {};
    const statRow = (label, h, a, suffix) => '<div class="post-stat"><b>' + h + (suffix || '') + '</b><span class="post-stat__label">' + label + '</span><b>' + a + (suffix || '') + '</b></div>';
    const summaryPane = mvpCard + (d.forfeit ? '' : '<div class="post-stats">' +
      statRow('Possession', s.possH + '%', (100 - s.possH) + '%') +
      statRow('Tirs', s.shotsH, s.shotsA) +
      statRow('Tirs cadrés', s.onTargetH, s.onTargetA) +
      statRow('xG', Number(s.xgH || 0).toFixed(2), Number(s.xgA || 0).toFixed(2)) +
      statRow('Corners', s.cornersH, s.cornersA) +
      '</div>');

    const roundNo = d.fixture.round;
    const resultsRows = state.fixtures.filter(f => f.round === roundNo).map(f => {
      const h = clubOf(f.home);
      const a = clubOf(f.away);
      const isUser = f.home === state.clubId || f.away === state.clubId;
      return '<div class="post-row' + (isUser ? ' is-user' : '') + '">' +
        '<span class="post-row__team post-row__team--h"><span>' + esc(h ? h.name : '?') + '</span>' + (h ? crest(h, 'xs') : '') + '</span>' +
        '<span class="post-row__score">' + (f.played ? f.hg + ' - ' + f.ag : '—') + '</span>' +
        '<span class="post-row__team post-row__team--a">' + (a ? crest(a, 'xs') : '') + '<span>' + esc(a ? a.name : '?') + '</span></span>' +
      '</div>';
    }).join('');

    const standings = E.tableView(state);
    const standingsRows = standings.map(r =>
      '<tr class="' + (r.club.id === state.clubId ? 'is-user' : '') + '"><td>' + r.pos + '</td><td>' + esc(r.club.name) + '</td><td>' + r.mp + '</td><td>' + (r.gd > 0 ? '+' : '') + r.gd + '</td><td>' + r.pts + '</td></tr>'
    ).join('');

    const panes = {
      summary: summaryPane,
      results: '<div class="post-results">' + (resultsRows || '<p class="post-empty">Aucun résultat.</p>') + '</div>',
      standings: '<table class="post-table"><thead><tr><th>#</th><th>Club</th><th>J</th><th>Diff</th><th>Pts</th></tr></thead><tbody>' + standingsRows + '</tbody></table>'
    };
    const simple = !!d.simple;
    const tab = !simple && panes[postMatchTab] ? postMatchTab : 'summary';
    const compLabel = d.compName || (leagueNameOf(state) + ' · Journée ' + roundNo);
    const tabsRow = simple ? '' :
      '<div class="post-tabs">' +
        '<button type="button" class="post-tab ' + (tab === 'summary' ? 'is-on' : '') + '" data-action="post-tab" data-tab="summary">Résumé</button>' +
        '<button type="button" class="post-tab ' + (tab === 'results' ? 'is-on' : '') + '" data-action="post-tab" data-tab="results">Résultats</button>' +
        '<button type="button" class="post-tab ' + (tab === 'standings' ? 'is-on' : '') + '" data-action="post-tab" data-tab="standings">Classement</button>' +
      '</div>';

    $('#post-match-card').innerHTML =
      '<div class="post-head"><p class="post-comp">' + esc(compLabel) + '</p>' +
        '<div class="post-score"><div class="post-team">' + crest(d.home, 'sm') + '<b>' + esc(d.home.name) + '</b></div>' +
          '<div class="post-digits">' + d.score.home + '<i>-</i>' + d.score.away + '</div>' +
          '<div class="post-team post-team--away">' + crest(d.away, 'sm') + '<b>' + esc(d.away.name) + '</b></div></div>' +
        '<span class="post-verdict' + verdictClass + '">' + verdict + '</span>' +
      '</div>' +
      tabsRow +
      '<div class="post-body">' + panes[tab] + '</div>' +
      '<div class="post-foot"><button type="button" class="post-continue" data-action="post-close">Continuer</button></div>';

    const postModal = document.getElementById('post-match-modal');
    if (postModal && postModal.classList.contains('hidden')) postMatchOpenedAt = Date.now();
    showModal('post-match-modal');
    refreshIcons();
  }

  /* ── Nouvelles ──────────────────────────────────────────── */
  function openNews() {
    const news = state.news;
    E.markNewsRead(state);
    E.save(state);
    renderHeader();
    $('#news-modal-card').innerHTML =
      '<div class="p-5 border-b border-slate-100 flex items-start gap-3"><div class="w-10 h-10 rounded-xl bg-slate-900 text-white grid place-items-center"><i data-lucide="bell" class="w-4 h-4"></i></div><div class="flex-1"><p class="text-[13px] font-semibold text-slate-900">Centre de nouvelles</p><p class="text-[10px] text-slate-500">Les dernières informations du club</p></div><button type="button" data-action="news-close" class="w-8 h-8 rounded-full grid place-items-center hover:bg-slate-100" aria-label="Fermer"><i data-lucide="x" class="w-4 h-4 text-slate-500"></i></button></div>' +
      '<div class="p-2 max-h-[66vh] overflow-y-auto">' + (news.length ? news.map(n => '<div class="p-3 rounded-xl hover:bg-slate-50 border-b border-slate-100 last:border-0"><div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full" style="background:' + (n.tone === 'good' ? '#10b981' : n.tone === 'bad' ? '#f43f5e' : '#94a3b8') + '"></span><p class="text-[11px] font-semibold text-slate-900">' + esc(n.title) + '</p><span class="ml-auto text-[8px] text-slate-400 whitespace-nowrap">' + roundTag(n.round) + '</span></div><p class="mt-1 text-[9.5px] text-slate-500 leading-relaxed">' + esc(n.body) + '</p></div>').join('') : '<p class="p-4 text-[11px] text-slate-500">Aucune nouvelle.</p>') + '</div>';
    showModal('news-modal');
  }

  /* ── Écran de démarrage (style Euro Coach) ──────────────── */
  let startStep = 1;
  let selectedCountry = '';
  let countryQuery = '';
  let selectedManagerStyle = 'equilibre';

  function countriesOf() {
    const list = [];
    D.LEAGUES.forEach(league => {
      let entry = list.find(item => item.name === league.country);
      if (!entry) {
        entry = {
          name: league.country,
          code: league.code,
          flag: league.clubs[0] ? league.clubs[0].flag : '',
          leagues: []
        };
        list.push(entry);
      }
      entry.leagues.push(league);
    });
    return list;
  }

  const leaguesOfCountry = (name) => D.LEAGUES.filter(league => league.country === name);

  function flagSVG(code) {
    const flags = window.EFM && window.EFM.flags;
    return flags ? flags.countryFlagSVG(code, 18) : '';
  }

  function showStartError(message) {
    const el = $('#start-error');
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
  }

  function hideStartError() {
    const el = $('#start-error');
    if (el) el.classList.add('hidden');
  }

  function renderCountries() {
    const list = $('#start-country-list');
    if (!list) return;
    const query = countryQuery.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const all = countriesOf();
    const shown = query
      ? all.filter(country => country.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes(query))
      : all;
    if (!shown.length) {
      list.innerHTML = '<p class="col-span-full py-4 text-center text-[10px] text-slate-500">Aucun pays ne correspond.</p>';
      return;
    }
    list.innerHTML = shown.map(country => {
      const active = country.name === selectedCountry;
      return '<button type="button" data-country="' + esc(country.name) + '" title="' + esc(country.name) + '" class="start-choice ' + (active ? 'start-choice--active' : '') + ' relative aspect-square rounded-md p-1 flex flex-col items-center justify-center gap-0.5 text-center transition overflow-hidden">' +
        '<span class="inline-flex items-center justify-center overflow-hidden rounded-[3px] border border-black/10 shadow-sm bg-white">' + flagSVG(country.code) + '</span>' +
        '<span class="block text-[8px] font-semibold leading-[1.05] break-words px-0.5">' + esc(country.name) + '</span>' +
        '<span class="block text-[7px] leading-none ' + (active ? 'text-slate-300' : 'text-slate-500') + '">' + country.leagues.length + ' ligue' + (country.leagues.length > 1 ? 's' : '') + '</span>' +
        '<span class="start-choice-check absolute right-0.5 top-0.5 w-2.5 h-2.5 rounded-full border-2 grid place-items-center ' + (active ? 'start-choice-check--on' : '') + '">' + (active ? '<i data-lucide="check" class="w-2 h-2"></i>' : '') + '</span>' +
      '</button>';
    }).join('');
    refreshIcons();
  }

  function renderLeagues() {
    const list = $('#start-league-list');
    if (!list) return;
    const leagues = leaguesOfCountry(selectedCountry);
    list.innerHTML = leagues.map(league => {
      const active = league.id === selectedLeagueId;
      return '<button type="button" data-league="' + league.id + '" class="start-choice ' + (active ? 'start-choice--active' : '') + ' rounded-xl px-3 py-2.5 text-left transition flex items-center gap-2.5">' +
        '<span class="w-7 h-7 rounded-lg grid place-items-center text-[9px] font-bold ' + (active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600') + '">D' + (league.division || 1) + '</span>' +
        '<span class="min-w-0 flex-1"><span class="block text-[11px] font-semibold ' + (active ? 'text-white' : 'text-slate-900') + ' truncate">' + esc(league.name) + '</span><span class="block text-[8.5px] ' + (active ? 'text-slate-300' : 'text-slate-500') + '">' + league.clubs.length + ' clubs</span></span>' +
        '<span class="start-choice-check w-4 h-4 rounded-full border-2 grid place-items-center ' + (active ? 'start-choice-check--on' : '') + '">' + (active ? '<i data-lucide="check" class="w-2.5 h-2.5"></i>' : '') + '</span>' +
      '</button>';
    }).join('');
    refreshIcons();
  }

  function renderClubGrid() {
    const grid = $('#start-club-grid');
    if (!grid) return;
    const league = D.LEAGUE_BY_ID[selectedLeagueId];
    if (!league) { grid.innerHTML = ''; return; }
    if (!state) D.setActiveLeague(league.id);
    const info = $('#start-league-info');
    if (info) {
      info.textContent = league.country + ' · ' + league.clubs.length + ' clubs · ' + league.name;
    }
    grid.innerHTML = league.clubs.map(club =>
      '<button type="button" class="club-pick ' + (selectedClubId === club.id ? 'is-selected' : '') + '" data-club-id="' + club.id + '">' +
        crest(club, 'sm') +
        '<span class="min-w-0 flex-1"><span class="club-pick__name block truncate">' + esc(club.name) + '</span><span class="club-pick__meta block truncate">' + esc(club.stadiumName) + '</span><span class="club-pick__meta block">' + club.stadium.toLocaleString('fr-FR') + ' places · ' + money(club.budget) + '</span><span class="block mt-0.5">' + stars(club.rating) + '</span></span>' +
      '</button>').join('');
  }

  function showStartStep(n) {
    startStep = n;
    document.querySelectorAll('[data-start-step]').forEach(el => el.classList.toggle('hidden', el.dataset.startStep !== String(n)));
    const labels = { 1: 'Le manager', 2: 'Le pays', 3: 'Le club', 4: 'L\'objectif' };
    const label = $('#start-step-label');
    if (label) label.textContent = 'Étape ' + n + ' sur 4 — ' + labels[n];
    const mobile = $('#start-mobile-step');
    if (mobile) mobile.textContent = n + ' / 4';
    document.querySelectorAll('#start-progress span').forEach((el, index) => {
      el.className = index < n ? 'start-progress-on' : 'start-progress-off';
    });
    const back = $('#start-back');
    const next = $('#start-next');
    if (back) back.classList.toggle('invisible', n === 1);
    if (next) next.textContent = n === 1 ? 'Choisir mon pays' : n === 2 ? 'Choisir mon club' : n === 3 ? 'Contrat du président' : 'Signer et commencer';

    hideStartError();
    if (n >= 2) ensureScoutRows().catch(() => {});
    if (n === 2) renderCountries();
    if (n === 3) { renderLeagues(); renderClubGrid(); }
    if (n === 4) renderRecap();
    refreshIcons();
  }

  function renderRecap() {
    const club = clubOf(selectedClubId);
    if (!club) return;
    const name = ($('#manager-name').value || '').trim() || 'Alex Moreau';
    const objective = E.objectiveFor(club);
    const league = D.LEAGUE_BY_ID[selectedLeagueId];
    $('#start-recap').innerHTML =
      '<div class="start-subpanel rounded-xl p-4">' +
        '<div class="flex items-center gap-3">' + crest(club, 'lg') +
          '<div class="min-w-0"><p class="text-[9px] font-semibold uppercase tracking-widest text-emerald-700">' + esc(club.country) + ' · ' + esc(league ? league.name : '') + '</p>' +
          '<p class="text-[15px] font-bold text-slate-900">' + esc(club.name) + '</p>' +
          '<p class="text-[10px] text-slate-500">' + stars(club.rating) + '</p></div>' +
        '</div>' +
        '<div class="mt-4 grid grid-cols-3 gap-2 text-center">' +
          '<div class="rounded-lg bg-white/70 border border-white/80 p-2"><p class="text-[8px] uppercase tracking-wider text-slate-500">Budget</p><p class="text-[12px] font-bold text-slate-900 mt-0.5">' + money(club.budget) + '</p></div>' +
          '<div class="rounded-lg bg-white/70 border border-white/80 p-2"><p class="text-[8px] uppercase tracking-wider text-slate-500">Stade</p><p class="text-[12px] font-bold text-slate-900 mt-0.5">' + club.stadium.toLocaleString('fr-FR') + '</p><p class="text-[7.5px] text-slate-500 truncate">' + esc(club.stadiumName) + '</p></div>' +
          '<div class="rounded-lg bg-white/70 border border-white/80 p-2"><p class="text-[8px] uppercase tracking-wider text-slate-500">Effectif</p><p class="text-[12px] font-bold text-slate-900 mt-0.5">21 joueurs</p></div>' +
        '</div>' +
        '<div class="mt-3 rounded-lg bg-amber-50 border border-amber-200 p-3"><p class="text-[9px] font-bold uppercase tracking-wider text-amber-700">Objectif du président</p><p class="text-[11px] text-slate-700 mt-1">' + objective.text + '</p></div>' +
        '<div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px] text-slate-500"><span>Manager : <b class="text-slate-700">' + esc(name) + '</b></span><span>' + flagHTML(($('#manager-nat') && $('#manager-nat').value) || 'FR') + ' ' + esc(D.NAT_NAMES[($('#manager-nat') && $('#manager-nat').value) || 'FR'] || 'France') + '</span><span>' + (Number($('#manager-age') && $('#manager-age').value) || 40) + ' ans</span><span>Style : <b class="text-slate-700">' + esc(selectedManagerStyle) + '</b></span><span>Formation : <b class="text-slate-700">' + esc(($('#manager-formation') && $('#manager-formation').value) || '4-3-3') + '</b></span></div>' +
        '<p class="text-[9.5px] text-slate-500 mt-1">Saison 2026-2027 · ' + (league ? league.clubs.length : 0) + ' clubs</p>' +
      '</div>';
  }

  async function kickoff() {
    const name = ($('#manager-name').value || '').trim() || 'Alex Moreau';
    if (!selectedClubId) { showStartError('Choisissez un club.'); return; }
    const kickoffStart = performance.now();
    const nextButton = $('#start-next');
    if (nextButton) {
      nextButton.disabled = true;
      nextButton.textContent = 'Chargement des effectifs…';
    }
    try {
      await ensureScoutRows();
      D.setActiveLeague(selectedLeagueId);
      const profile = {
        nationality: ($('#manager-nat') && $('#manager-nat').value) || 'FR',
        age: Number($('#manager-age') && $('#manager-age').value) || 40,
        style: selectedManagerStyle || 'equilibre',
        formation: ($('#manager-formation') && $('#manager-formation').value) || '4-3-3'
      };
      state = E.newGame(name, selectedClubId, selectedLeagueId, profile);
      E.save(state);
      startGame();
      window.__efmKickoffMs = Math.round(performance.now() - kickoffStart);
      toast('Bienvenue, ' + state.manager + ' ! La saison commence.');
    } catch (error) {
      console.warn('Effectifs indisponibles', error);
      showStartError('Impossible de charger les effectifs. Réessayez.');
    } finally {
      if (nextButton && !state) {
        nextButton.disabled = false;
        nextButton.textContent = 'Signer et commencer';
      }
    }
  }

  function startNext() {
    if (startStep === 1) {
      const name = ($('#manager-name').value || '').trim();
      if (!name) { showStartError('Indiquez le nom du manager.'); $('#manager-name').focus(); return; }
      showStartStep(2);
      return;
    }
    if (startStep === 2) {
      if (!selectedCountry) { showStartError('Choisissez un pays.'); return; }
      const leagues = leaguesOfCountry(selectedCountry);
      if (!leagues.some(league => league.id === selectedLeagueId)) selectedLeagueId = leagues[0].id;
      D.setActiveLeague(selectedLeagueId);
      showStartStep(3);
      return;
    }
    if (startStep === 3) {
      if (!selectedClubId) { showStartError('Choisissez un club.'); return; }
      showStartStep(4);
      return;
    }
    kickoff();
  }

  function startBack() {
    if (startStep <= 1) return;
    showStartStep(startStep - 1);
  }

  function bindStart() {
    const next = $('#start-next');
    if (next) next.addEventListener('click', startNext);
    const back = $('#start-back');
    if (back) back.addEventListener('click', startBack);

    const nameInput = $('#manager-name');
    if (nameInput) {
      nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') startNext(); });
      nameInput.addEventListener('input', hideStartError);
    }

    const countrySearch = $('#start-country-search');
    if (countrySearch) {
      countrySearch.addEventListener('input', () => {
        countryQuery = countrySearch.value || '';
        renderCountries();
      });
    }

    const natHost = $('#manager-nat-dd');
    if (natHost && !natHost.querySelector('.efm-dd')) {
      const natOptions = Object.keys(D.NAT_NAMES)
        .filter(code => code !== 'AF')
        .map(code => [code, D.NAT_NAMES[code]])
        .sort((a, b) => a[1].localeCompare(b[1], 'fr'));
      natHost.innerHTML = dropdownHTML({ id: 'manager-nat', value: 'FR', options: natOptions });
    }

    const formationHost = $('#manager-formation-dd');
    if (formationHost && !formationHost.querySelector('.efm-dd')) {
      formationHost.innerHTML = dropdownHTML({
        id: 'manager-formation',
        value: '4-3-3',
        options: Object.keys(D.FORMATIONS).map(key => [key, key])
      });
    }

    const styleList = $('#manager-style-list');
    if (styleList) {
      styleList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-start-style]');
        if (!btn) return;
        selectedManagerStyle = btn.dataset.startStyle;
        styleList.querySelectorAll('[data-start-style]').forEach(el => {
          const on = el.dataset.startStyle === selectedManagerStyle;
          el.classList.toggle('is-on', on);
          el.classList.toggle('border-slate-900', on);
          el.classList.toggle('bg-slate-900', on);
          el.classList.toggle('border-slate-200', !on);
          el.classList.toggle('bg-white', !on);
          const title = el.querySelector('span');
          const sub = el.querySelectorAll('span')[1];
          if (title) { title.classList.toggle('text-white', on); title.classList.toggle('text-slate-900', !on); }
          if (sub) { sub.classList.toggle('text-slate-300', on); sub.classList.toggle('text-slate-500', !on); }
        });
      });
    }

    const countries = $('#start-country-list');
    if (countries) {
      countries.addEventListener('click', (e) => {
        const button = e.target.closest('[data-country]');
        if (!button) return;
        selectedCountry = button.dataset.country;
        const leagues = leaguesOfCountry(selectedCountry);
        selectedLeagueId = leagues[0] ? leagues[0].id : selectedLeagueId;
        selectedClubId = null;
        hideStartError();
        renderCountries();
      });
    }

    const leagues = $('#start-league-list');
    if (leagues) {
      leagues.addEventListener('click', (e) => {
        const button = e.target.closest('[data-league]');
        if (!button) return;
        selectedLeagueId = button.dataset.league;
        selectedClubId = null;
        D.setActiveLeague(selectedLeagueId);
        renderLeagues();
        renderClubGrid();
        hideStartError();
      });
    }

    const clubs = $('#start-club-grid');
    if (clubs) {
      clubs.addEventListener('click', (e) => {
        const button = e.target.closest('[data-club-id]');
        if (!button) return;
        selectedClubId = button.dataset.clubId;
        renderClubGrid();
        hideStartError();
      });
    }
  }

  function startGame() {
    marketSource = 'world';
    if (state) {
      selectedLeagueId = state.leagueId || selectedLeagueId;
      D.setActiveLeague(selectedLeagueId);
    }
    $('#start-screen').classList.add('hidden');
    $('#app-header').classList.remove('hidden');
    const nav = $('#bottom-nav');
    nav.classList.remove('hidden');
    nav.classList.add('flex');
    $('#mainContent').classList.remove('hidden');
    renderClubGrid();
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get('view');
    showView(wanted && VIEWS[wanted] ? wanted : 'accueil');
    if (params.get('play') === '1') setTimeout(playMatch, 500);
  }

  /* ── Actions ────────────────────────────────────────────── */
  function bindActions() {
    document.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'cup-select') {
        cupTab = e.target.value;
        renderCurrent();
      }
      if (e.target && e.target.id === 'transfer-season') {
        transferHistorySeason = Number(e.target.value) || state.season;
        renderCurrent();
      }
    });
    document.addEventListener('click', (e) => {
      const modalClose = e.target.closest('[data-action="modal-close"]');
      if (modalClose) { hideModal('player-modal'); return; }
      const newsClose = e.target.closest('[data-action="news-close"]');
      if (newsClose) { hideModal('news-modal'); return; }

      const ddToggle = e.target.closest('[data-dd-toggle]');
      if (ddToggle) { toggleDropdown(ddToggle.closest('.efm-dd')); return; }
      const ddOption = e.target.closest('[data-dd-value]');
      if (ddOption) { chooseDropdownOption(ddOption); return; }
      if (!e.target.closest('.efm-dd')) closeAllDropdowns();

      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        const action = actionEl.dataset.action;
        switch (action) {
          case 'nav': showView(actionEl.dataset.view); return;
          case 'open-formations': openFormations(); return;
          case 'formation-close': hideModal('formation-modal'); return;
          case 'formation-pick': formationChoice = actionEl.dataset.formation; renderFormations(); return;
          case 'formation-confirm': applyFormation(formationChoice || state.tactics.formation); return;
          case 'continue-time': continueTime(); return;
          case 'stop-time': stopAdvance(); return;
          case 'market-source':
            marketSource = actionEl.dataset.source === 'world' ? 'world' : 'local';
            marketPage = 0;
            if (marketSource === 'world') loadWorldMarket();
            renderCurrent(); return;
          case 'world-offer': openWorldOffer(Number(actionEl.dataset.index)); return;
          case 'market-filter': marketFilter = actionEl.dataset.tab; marketPage = 0; renderCurrent(); return;
          case 'market-page': marketPage = Number(actionEl.dataset.page) || 0; renderCurrent(); return;
          case 'open-scout': openScout(); return;
          case 'scout-close': hideModal('scout-modal'); return;
          case 'scout-search': runScoutSearch(0); return;
          case 'scout-page': runScoutSearch(Number(actionEl.dataset.page) || 0); return;
          case 'scout-offer': openScoutOffer(Number(actionEl.dataset.scoutIndex)); return;
          case 'market-reset-filters':
            marketFilter = 'all'; marketPos = 'all'; marketAge = 'all'; marketOvr = 'all'; marketPot = 'all';
            marketContract = 'all'; marketNat = 'all'; marketClub = 'all'; marketName = ''; marketSort = 'ovr'; marketPage = 0;
            renderCurrent(); return;
          case 'open-offer': offerNegStep = 'fee'; offerAgreedFee = 0; offerTension = 0; openOffer(actionEl.dataset.pid); return;
          case 'submit-offer': submitOffer(); return;
          case 'offer-close': offerNegStep = 'fee'; offerAgreedFee = 0; offerTension = 0; hideModal('offer-modal'); return;
          case 'open-sale': openSale(actionEl.dataset.pid); return;
          case 'accept-sale': acceptSale(Number(actionEl.dataset.index)); return;
          case 'sale-close': hideModal('sale-modal'); return;
          case 'open-incoming-offer': openIncomingOffer(actionEl.dataset.id); return;
          case 'accept-incoming-offer': {
            const offer = (state.offers || []).find(o => o.id === actionEl.dataset.id && o.status === 'pending');
            const res = offer && offer.kind === 'loan'
              ? E.acceptIncomingLoan(state, actionEl.dataset.id)
              : E.acceptIncomingOffer(state, actionEl.dataset.id);
            if (res.error) toast(res.error, 'warn');
            else {
              save();
              hideModal('sale-modal');
              renderCurrent();
              toast(offer && offer.kind === 'loan'
                ? 'Prêt accepté : ' + res.player.name + ' rejoint ' + (clubOf(offer.clubId) || {}).name
                : 'Vente acceptée : ' + res.player.name + ' · ' + money(res.offer.fee));
            }
            return;
          }
          case 'offer-negotiate': {
            const offer = (state.offers || []).find(o => o.id === actionEl.dataset.id && o.status === 'pending');
            if (!offer) return;
            incomingOfferId = offer.id;
            incomingOfferStep = 1;
            incomingOfferAsk = Number(offer.fee) || 0;
            incomingLoanShare = Number(offer.loanWageShare) || 100;
            incomingLoanFee = Number(offer.loanOptionFee) || 0;
            incomingOfferStatus = null;
            renderIncomingOffer();
            return;
          }
          case 'offer-loan-share-down': adjustIncomingLoanShare(-1); return;
          case 'offer-loan-share-up': adjustIncomingLoanShare(1); return;
          case 'offer-loan-fee-down': adjustIncomingLoanFee(-1); return;
          case 'offer-loan-fee-up': adjustIncomingLoanFee(1); return;
          case 'offer-loan-counter-send': sendIncomingLoanCounter(); return;
          case 'offer-back': {
            incomingOfferStep = 0;
            incomingOfferStatus = null;
            renderIncomingOffer();
            return;
          }
          case 'offer-ask-down': adjustIncomingOfferAsk(-1); return;
          case 'offer-ask-up': adjustIncomingOfferAsk(1); return;
          case 'offer-counter-send': sendIncomingOfferCounter(); return;
          case 'reject-incoming-offer': {
            const res = E.rejectIncomingOffer(state, actionEl.dataset.id);
            if (res.error) toast(res.error, 'warn');
            else { save(); hideModal('sale-modal'); renderCurrent(); toast('Offre refusée.'); }
            return;
          }
          case 'open-cal-day':
            calMonth = actionEl.dataset.date.slice(0, 7);
            calSelected = actionEl.dataset.date;
            showView('calendrier');
            renderCurrent();
            return;
          case 'cal-mode': calMode = actionEl.dataset.mode === 'month' ? 'month' : 'list'; renderCurrent(); return;
          case 'cal-prev': calShiftMonth(-1); renderCurrent(); return;
          case 'cal-next': calShiftMonth(1); renderCurrent(); return;
          case 'cal-today': calMonth = E.todayISO(state).slice(0, 7); calSelected = null; renderCurrent(); return;
          case 'cal-day': calSelected = actionEl.dataset.date; renderCurrent(); return;
          case 'cal-clear': calSelected = null; renderCurrent(); return;
          case 'cup-tab': cupTab = actionEl.dataset.tab; renderCurrent(); return;
          case 'news-open': openNews(); return;
          case 'open-player': openPlayer(actionEl.dataset.pid, actionEl.dataset.context); return;
          case 'player-tab': playerTab = actionEl.dataset.tab || 'general'; openPlayer(actionEl.dataset.pid, actionEl.dataset.tab); return;
          case 'open-renew': openRenew(actionEl.dataset.pid); return;
          case 'submit-renew': submitRenew(actionEl.dataset.pid); return;
          case 'toggle-market': {
            const pid = actionEl.dataset.pid;
            const key = actionEl.dataset.key;
            const player = E.playerById(state, pid);
            if (!player) return;
            const card = document.getElementById('player-modal-card');
            const cardScroll = card ? card.scrollTop : 0;
            const pageScroll = window.scrollY;
            const current = key === 'transfer' ? !!player.transferListed : key === 'loan' ? !!player.loanListed : !!player.blockOffers;
            const res = E.setPlayerMarketFlag(state, pid, key, !current);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            openPlayer(pid, 'market');
            const card2 = document.getElementById('player-modal-card');
            if (card2) card2.scrollTop = cardScroll;
            renderView(currentView);
            window.scrollTo(0, pageScroll);
            refreshIcons();
            return;
          }
          case 'slot-open': openSlotPicker(Number(actionEl.dataset.slot)); return;
          case 'assign-player': assignSlot(Number(actionEl.dataset.slot), actionEl.dataset.pid); return;
          case 'bench-open': openBenchPicker(Number(actionEl.dataset.slot)); return;
          case 'assign-bench': assignBench(Number(actionEl.dataset.slot), actionEl.dataset.pid); return;
          case 'auto-lineup':
            state.lineup = E.autoLineup(state); state.bench = E.autoBench(state, 7); state.captain = E.pickCaptain(state); save(); renderCurrent(); toast('Composition automatique appliquée.'); return;
          case 'set-formation': applyFormation(actionEl.dataset.formation); return;
          case 'set-mentality':
            state.tactics.mentality = actionEl.dataset.mentality;
            save(); renderCurrent(); return;
          case 'request-accept': {
            const res = E.acceptPlayerRequest(state, actionEl.dataset.id);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            renderCurrent();
            toast('Demande acceptée : ' + res.player.name + ' est soulagé.');
            return;
          }
          case 'request-refuse': {
            const res = E.refusePlayerRequest(state, actionEl.dataset.id);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            renderCurrent();
            toast('Demande refusée : la morale de ' + res.player.name + ' baisse.');
            return;
          }
          case 'set-squad-role': {
            const res = E.setSquadRole(state, actionEl.dataset.pid, actionEl.dataset.role);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            const card = document.getElementById('player-modal-card');
            const scroll = card ? card.scrollTop : 0;
            openPlayer(res.player.id, 'general');
            const card2 = document.getElementById('player-modal-card');
            if (card2) card2.scrollTop = scroll;
            toast('Rôle : ' + (E.SQUAD_ROLES.find(r => r.key === res.player.squadRole) || {}).label + '.');
            return;
          }
          case 'press-answer': {
            const res = E.answerPress(state, Number(actionEl.dataset.index));
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            renderCurrent();
            toast('Conférence : conseil ' + (res.answer.board >= 0 ? '+' : '') + res.answer.board + ' · moral ' + (res.answer.morale >= 0 ? '+' : '') + res.answer.morale + ' · supporters ' + (res.answer.fan >= 0 ? '+' : '') + (res.answer.fan * 2) + '.');
            return;
          }
          case 'press-open': {
            const q = E.maybePressQuestion(state);
            save();
            renderCurrent();
            toast(q ? 'Conférence de presse ouverte.' : 'Pas encore de conférence disponible.', q ? 'success' : 'warn');
            return;
          }
          case 'staff-offer': openStaffOffer(actionEl.dataset.id); return;
          case 'submit-staff-offer': submitStaffOffer(); return;
          case 'set-piece-add': {
            const role = actionEl.dataset.role;
            const sel = document.getElementById('set-piece-add-' + role);
            const pid = sel ? sel.value : '';
            if (!pid) { toast('Choisissez un joueur.', 'warn'); return; }
            const res = E.addSetPieceTaker(state, role, pid);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            renderCurrent();
            return;
          }
          case 'set-piece-remove': {
            const res = E.removeSetPieceTaker(state, actionEl.dataset.role, actionEl.dataset.pid);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            renderCurrent();
            return;
          }
          case 'set-tactic-style': {
            E.ensureTactics(state);
            state.tactics.style = actionEl.dataset.style || 'equilibre';
            afterTacticChange();
            const label = (E.TACTIC_STYLES.find(s => s.key === state.tactics.style) || {}).label || '';
            toast('Style : ' + label + '.');
            return;
          }
          case 'set-tactic-mentality': {
            E.ensureTactics(state);
            const level = Math.max(0, Math.min(4, Number(actionEl.dataset.level) || 0));
            state.tactics.mentalityLevel = level;
            state.tactics.mentality = ['defensif', 'defensif', 'equilibre', 'offensif', 'offensif'][level];
            afterTacticChange();
            toast('État d\'esprit : ' + (E.TACTIC_MENTALITY_LABELS[level] || 'Neutre') + '.');
            return;
          }
          case 'set-tactic-shots': {
            E.ensureTactics(state);
            state.tactics.shots = actionEl.dataset.shots || 'equilibre';
            afterTacticChange();
            toast('Tirs : ' + (state.tactics.shots === 'haut' ? 'haut' : state.tactics.shots === 'bas' ? 'bas' : 'équilibré') + '.');
            return;
          }
          case 'set-tactic-subs': {
            E.ensureTactics(state);
            state.tactics.subs = actionEl.dataset.subs || 'normal';
            afterTacticChange();
            toast('Remplacements : ' + ({ tot: 'tôt', normal: 'normal', tardif: 'tardif', jamais: 'jamais' }[state.tactics.subs]) + '.');
            return;
          }
          case 'award-week': awardWeek = Number(actionEl.dataset.round) || null; renderCurrent(); return;
          case 'squad-filter': squadFilter = actionEl.dataset.filter; renderCurrent(); return;
          case 'match-round': {
            const base = matchRound || (state.seasonOver ? E.roundsOf(state) : Math.min(E.roundsOf(state), state.round + 1));
            matchRound = Math.max(1, Math.min(E.roundsOf(state), base + Number(actionEl.dataset.dir)));
            renderCurrent(); return;
          }
          case 'match-round-current': matchRound = state.seasonOver ? E.roundsOf(state) : Math.min(E.roundsOf(state), state.round + 1); renderCurrent(); return;
          case 'play-match': playMatch(); return;
          case 'play-due-match': playDueMatch(); return;
          case 'play-friendly': playFriendlyAction(actionEl.dataset.id); return;
          case 'reroll-friendly': {
            const out = E.rerollFriendly(state, actionEl.dataset.id);
            if (out.error) toast(out.error, 'warn');
            else { save(); renderCurrent(); toast('Adversaire changé : ' + out.opponent.name + '.'); }
            return;
          }
          case 'play-cup': playCupRoundAction(actionEl.dataset.id); return;
          case 'play-europe': playEuropeRoundAction(); return;
          case 'monde-tab': mondeTab = actionEl.dataset.tab; mondeGroup = 'user'; renderCurrent(); return;
          case 'monde-group': mondeGroup = actionEl.dataset.group; renderCurrent(); return;
          case 'classement-stage': classementStage = actionEl.dataset.stage || 'general'; renderCurrent(); return;
          case 'play-monde': playMondeAction(actionEl.dataset.kind); return;
          case 'play-europa': playEuropaRoundAction(); return;
          case 'play-supercup': playSuperCupAction(); return;
          case 'euro-tab': euroTab = actionEl.dataset.tab; renderCurrent(); return;
          case 'sel-tab': selectionsTab = actionEl.dataset.tab; renderCurrent(); return;
          case 'play-euro': playTournamentAction('euro'); return;
          case 'play-copa': playTournamentAction('copa'); return;
          case 'play-afcon': playTournamentAction('afcon'); return;
          case 'play-asian': playTournamentAction('asian'); return;
          case 'play-wc': playTournamentAction('wc'); return;
          case 'promote-academy': {
            const res = E.promoteAcademy(state, actionEl.dataset.pid);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast(res.player.name + ' promu en équipe première.'); }
            if (!document.getElementById('season-modal').classList.contains('hidden')) renderEOS();
            return;
          }
          case 'release-academy': {
            const res = E.releaseAcademy(state, actionEl.dataset.pid);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast(res.player.name + ' libéré du centre de formation.'); }
            if (!document.getElementById('season-modal').classList.contains('hidden')) renderEOS();
            return;
          }
          case 'set-training-focus':
          case 'set-training-intensity':
            toast('L\'entraînement est automatique : il n\'y a plus de séance à lancer.', 'warn');
            return;
          case 'sign-sponsor': {
            const res = E.signSponsor(state, actionEl.dataset.id);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast('Sponsor signé : ' + res.offer.name + '.'); }
            return;
          }
          case 'mail-filter':
            mailFilter = actionEl.dataset.filter || 'all';
            mailMobileOpen = false;
            renderCurrent();
            return;
          case 'mail-back':
            mailMobileOpen = false;
            renderCurrent();
            return;
          case 'mail-select': {
            const id = actionEl.dataset.id;
            mailSelected = id;
            mailMobileOpen = true;
            if (id.indexOf('news-') === 0) {
              const n = (state.news || []).find(x => x.id === id.slice(5));
              if (n) n.read = true;
              save();
            } else if (id.indexOf('offer-') === 0) {
              const o = (state.offers || []).find(x => x.id === id.slice(6));
              if (o) o.read = true;
              save();
            } else if (id.indexOf('request-') === 0) {
              const r = (state.playerRequests || []).find(x => x.id === id.slice(8));
              if (r) r.read = true;
              save();
            } else {
              E.markMailRead(state, id);
              save();
            }
            renderCurrent();
            return;
          }
          case 'mail-unread': {
            const id = actionEl.dataset.id;
            if (id.indexOf('news-') === 0) {
              const n = (state.news || []).find(x => x.id === id.slice(5));
              if (n) n.read = false;
              save();
            } else if (id.indexOf('offer-') === 0) {
              const o = (state.offers || []).find(x => x.id === id.slice(6));
              if (o) o.read = false;
              save();
            } else if (id.indexOf('request-') === 0) {
              const r = (state.playerRequests || []).find(x => x.id === id.slice(8));
              if (r) r.read = false;
              save();
            } else {
              E.markMailUnread(state, id);
              save();
            }
            renderCurrent();
            toast('Message marqué comme non lu.');
            return;
          }
          case 'mail-delete': {
            const id = actionEl.dataset.id;
            if (id.indexOf('news-') === 0) {
              state.news = (state.news || []).filter(n => n.id !== id.slice(5));
              if (mailSelected === id) {
                mailSelected = null;
                mailMobileOpen = false;
              }
              save();
              renderCurrent();
              toast('Message supprimé.');
              return;
            }
            if (id.indexOf('offer-') === 0) {
              E.rejectIncomingOffer(state, id.slice(6));
              if (mailSelected === id) {
                mailSelected = null;
                mailMobileOpen = false;
              }
              save();
              renderCurrent();
              toast('Offre refusée.');
              return;
            }
            if (id.indexOf('request-') === 0) {
              const res = E.refusePlayerRequest(state, id.slice(8));
              if (res.error) { toast(res.error, 'warn'); return; }
              if (mailSelected === id) {
                mailSelected = null;
                mailMobileOpen = false;
              }
              save();
              renderCurrent();
              toast('Demande refusée.');
              return;
            }
            const mail = (state.mail || []).find(m => m.id === id);
            if (!mail) return;
            const res = E.deleteMail(state, mail.id);
            if (res.error) { toast(res.error, 'warn'); return; }
            if (mailSelected === mail.id) {
              mailSelected = null;
              mailMobileOpen = false;
            }
            save();
            renderCurrent();
            toast(mail.status === 'pending' ? 'Message supprimé · offre retirée.' : 'Message supprimé.');
            return;
          }
          case 'mail-markall':
            E.markAllMailRead(state);
            (state.news || []).forEach(n => { n.read = true; });
            (state.offers || []).forEach(o => { if (o.status === 'pending') o.read = true; });
            (state.playerRequests || []).forEach(r => { if (r.status === 'pending') r.read = true; });
            save();
            renderCurrent();
            toast('Tous les messages sont marqués comme lus.');
            return;
          case 'mail-accept': {
            const mail = (state.mail || []).find(m => m.id === actionEl.dataset.id);
            if (!mail) return;
            const res = E.signSponsor(state, mail.offerId);
            if (res.error) toast(res.error, 'warn');
            else {
              mailSelected = mail.id;
              mailMobileOpen = true;
              mailFilter = 'all';
              save();
              renderCurrent();
              toast('Contrat signé : ' + res.offer.name + ' · ' + (res.slot ? res.slot.label : 'sponsor') + ' · ' + (res.offer.years || 2) + ' saison(s).');
            }
            return;
          }
          case 'mail-refuse': {
            const mail = (state.mail || []).find(m => m.id === actionEl.dataset.id);
            if (!mail) return;
            const res = E.rejectSponsorOffer(state, mail.offerId);
            if (res.error) toast(res.error, 'warn');
            else {
              mailFilter = 'all';
              save();
              renderCurrent();
              toast('Offre de sponsoring refusée.');
            }
            return;
          }
          case 'find-sponsor': {
            const res = E.requestSponsorOffers(state, actionEl.dataset.slot);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            renderCurrent();
            toast(res.offers.length + ' offres reçues pour ' + res.slot.label + '.');
            showView('mail');
            return;
          }
          case 'set-ticket-price': {
            const input = $('#ticket-price-input');
            const res = E.setTicketPrice(state, input ? input.value : state.ticketPrice);
            save(); renderCurrent();
            toast('Billets à ' + res.price + ' € · affluence estimée ' + res.attendance.toLocaleString('fr-FR') + '.');
            return;
          }
          case 'upgrade': {
            const res = E.upgradeFacility(state, actionEl.dataset.facility);
            if (res.error) toast(res.error, 'error');
            else { save(); renderCurrent(); toast('Travaux terminés (' + money(res.cost) + ').'); }
            return;
          }
          case 'club-tab': clubTab = actionEl.dataset.tab || 'club'; renderCurrent(); return;
          case 'club-structure-cat': clubStructureCat = actionEl.dataset.cat || 'academy'; renderCurrent(); return;
          case 'upgrade-structure': {
            const res = E.upgradeStructure(state, actionEl.dataset.structure);
            if (res.error) toast(res.error, 'error');
            else { save(); renderCurrent(); toast('Travaux terminés : niveau ' + res.level + ' (' + money(res.cost) + ').'); }
            return;
          }
          case 'repair-structure': {
            const res = E.repairStructure(state, actionEl.dataset.structure);
            if (res.error) toast(res.error, 'error');
            else { save(); renderCurrent(); toast('Installation réparée (' + money(res.cost) + ').'); }
            return;
          }
          case 'staff-tab': staffTab = actionEl.dataset.tab || 'coach'; renderCurrent(); return;
          case 'staff-renew': openStaffRenewal(actionEl.dataset.id); return;
          case 'submit-staff-renew': submitStaffRenewal(); return;
          case 'staff-renew-close': hideModal('staff-renew-modal'); return;
          case 'staff-let-go': {
            const res = E.letStaffLeave(state, actionEl.dataset.id);
            if (res.error) { toast(res.error, 'warn'); return; }
            save(); renderCurrent();
            toast('Départ annoncé en fin de saison.');
            return;
          }
          case 'hire-staff': {
            const res = E.hireStaff(state, actionEl.dataset.id);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast(res.staff.name + ' ' + res.staff.surname + ' rejoint le club.'); }
            return;
          }
          case 'release-staff': {
            const res = E.releaseStaff(state, actionEl.dataset.id);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast('Membre du staff licencié (' + money(res.cost) + ').'); }
            return;
          }
          case 'scout-role': {
            const scout = (state.staff || []).find(s => String(s.id) === String(actionEl.dataset.id));
            if (!scout) return;
            const roles = (scout.roles || []).slice();
            const role = actionEl.dataset.role;
            const at = roles.indexOf(role);
            if (at >= 0) roles.splice(at, 1);
            else roles.push(role);
            E.setScoutRoles(state, scout.id, roles);
            save(); renderCurrent();
            return;
          }
          case 'seed-academy': {
            E.initUserAcademy(state, true);
            save(); renderCurrent(); toast('Première génération de 15 jeunes créée.');
            return;
          }
          case 'scout-report': {
            const res = E.generateScoutCandidates(state);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast(res.candidates.length + ' jeunes détectés par vos scouts.'); }
            return;
          }
          case 'sign-candidate': {
            const res = E.signAcademyCandidate(state, actionEl.dataset.pid);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast(res.player.name + ' rejoint l\'académie.'); }
            return;
          }
          case 'discard-candidate': {
            const res = E.discardAcademyCandidate(state, actionEl.dataset.pid);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast('Candidat ignoré.'); }
            return;
          }
          case 'play-promotion-playoff': {
            const out = E.playPromotionPlayoffRound(state);
            if (out.error) { toast(out.error, 'warn'); return; }
            E.save(state);
            if (out.tie) openTieResult('Barrages de promotion', out.stage === 'final' ? 'Finale' : 'Demi-finale', out.tie, true);
            renderCurrent();
            return;
          }
          case 'new-season': openEndOfSeason(); return;
          case 'national-search': {
            const offers = E.generateNationalOffers(state);
            save();
            renderCurrent();
            toast(offers.length ? offers.length + ' sélection(s) vous proposent un poste.' : 'Aucune sélection disponible pour le moment.', offers.length ? 'success' : 'warn');
            return;
          }
          case 'national-accept': {
            const res = E.acceptNationalJob(state, actionEl.dataset.code);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            renderCurrent();
            toast('Vous êtes sélectionneur de ' + res.job.name + '.');
            return;
          }
          case 'national-resign': {
            askConfirm('Quitter la sélection ?', 'Vous abandonnerez votre poste de sélectionneur.', 'Démissionner', () => {
              const res = E.resignNationalJob(state);
              if (res.error) { toast(res.error, 'warn'); return; }
              save();
              renderCurrent();
              toast('Vous avez quitté la sélection.');
            });
            return;
          }
          case 'national-manage': showView('selections'); return;
          case 'callups-open': openCallups(); return;
          case 'callups-close': hideModal('callups-modal'); showView('selections'); return;
          case 'callup-toggle': {
            const res = E.toggleNationalCallup(state, actionEl.dataset.pid);
            if (res.error) { toast(res.error, 'warn'); return; }
            save();
            renderCallups();
            return;
          }
          case 'prematch-start': startDueMatch(); return;
          case 'prematch-close': prematchTacticsOpen = false; hideModal('prematch-modal'); return;
          case 'prematch-tactics': prematchTacticsOpen = true; renderPreMatch(); return;
          case 'prematch-tactics-back': prematchTacticsOpen = false; renderPreMatch(); return;
          case 'prematch-formation': {
            const formation = actionEl.dataset.formation;
            if (!D.FORMATIONS[formation]) return;
            state.tactics.formation = formation;
            state.lineup = E.autoLineup(state);
            save();
            updatePrematchTacticsUI();
            return;
          }
          case 'eos-next': collectEosLoans(); eosGo(1); return;
          case 'eos-back': collectEosLoans(); eosGo(-1); return;
          case 'eos-close': hideModal('season-modal'); return;
          case 'eos-launch': {
            collectEosLoans();
            const careerNow = E.managerContractInfo(state);
            if (state.promotionPending) { toast('Jouez d\'abord les barrages de promotion.', 'warn'); return; }
            if (careerNow && careerNow.status !== 'active') {
              hideModal('season-modal');
              showView('carriere');
              toast('Réglez votre contrat avant de lancer la saison.', 'warn');
              return;
            }
            E.newSeason(state, eosLoans);
            E.save(state);
            hideModal('season-modal');
            eosStep = 'summary';
            renderCurrent();
            showView('accueil');
            toast('Saison ' + E.seasonLabel(state) + ' lancée !', 'success');
            return;
          }
          case 'accept-offer': {
            const offerId = actionEl.dataset.id;
            withBusy('Signature en cours…', () => {
              const out = E.acceptManagerOffer(state, offerId);
              if (out.error) { toast(out.error, 'warn'); return; }
              E.save(state);
              renderCurrent();
              toast(out.renewed ? 'Contrat prolongé jusqu\'en ' + E.managerContractInfo(state).endSeason + '.' : 'Bienvenue à ' + out.clubName + ' !');
              showView('accueil');
            });
            return;
          }
          case 'resign-manager': {
            const blocker = E.resignBlocker(state);
            if (blocker) { toast(blocker, 'warn'); return; }
            askConfirm('Démissionner ?', 'Vous quitterez votre club immédiatement. Votre agent vous proposera des offres d\'autres clubs.',
              'Démissionner', () => {
                withBusy('Démission…', () => {
                  const out = E.resignManager(state);
                  if (out.error) { toast(out.error, 'warn'); return; }
                  E.save(state);
                  renderCurrent();
                  showView('carriere');
                  toast('Vous avez démissionné. Étudiez les offres reçues.');
                });
              });
            return;
          }
          case 'loan-options-close': hideModal('loan-options-modal'); return;
          case 'confirm-loan-options': submitLoanOptions(); return;
          case 'open-bank-loan': openBankLoan(); return;
          case 'bank-loan-close': hideModal('bank-loan-modal'); loanDraft = null; return;
          case 'bank-loan-amount-dec': {
            if (!loanDraft) return;
            loanDraft.amount = Math.max(0, loanDraft.amount - bankLoanStep());
            renderBankLoanModal();
            return;
          }
          case 'bank-loan-amount-inc': {
            if (!loanDraft) return;
            const limit = E.loanLimit(state);
            loanDraft.amount = Math.min(limit, loanDraft.amount + bankLoanStep());
            renderBankLoanModal();
            return;
          }
          case 'bank-loan-term-dec': {
            if (!loanDraft) return;
            loanDraft.months = Math.max(3, loanDraft.months - 3);
            renderBankLoanModal();
            return;
          }
          case 'bank-loan-term-inc': {
            if (!loanDraft) return;
            loanDraft.months = Math.min(24, loanDraft.months + 3);
            renderBankLoanModal();
            return;
          }
          case 'bank-loan-take': {
            if (!loanDraft) return;
            const out = E.takeBankLoan(state, loanDraft.amount, loanDraft.months);
            if (out.error) { toast(out.error, 'warn'); return; }
            hideModal('bank-loan-modal');
            loanDraft = null;
            E.save(state);
            renderCurrent();
            toast('Prêt de ' + money(out.loan.amount) + ' accordé.');
            return;
          }
          case 'repay-bank-loan': {
            const loan = E.ensureBankLoan(state);
            if (!loan) { toast('Aucun prêt en cours.', 'warn'); return; }
            const remaining = E.loanRemaining(loan);
            if (Number(state.budget) < remaining) {
              toast('Trésorerie insuffisante : ' + money(remaining) + ' à rembourser.', 'warn');
              return;
            }
            askConfirm('Rembourser le prêt ?', 'Vous allez payer ' + money(remaining) + ' pour solder le prêt bancaire.',
              'Rembourser', () => {
                const res = E.repayBankLoan(state);
                if (res.error) { toast(res.error, 'warn'); return; }
                E.save(state);
                renderCurrent();
                toast('Prêt soldé : ' + money(res.paid) + '.');
              });
            return;
          }
          case 'save-now': save(); toast('Partie sauvegardée.'); return;
          case 'toggle-auto-subs':
            state.settings = state.settings || { autoSubs: false };
            state.settings.autoSubs = !state.settings.autoSubs;
            save();
            renderCurrent();
            toast(state.settings.autoSubs ? 'Remplacements automatiques activés.' : 'Remplacements automatiques désactivés.');
            return;
          case 'export-save': {
            try {
              const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'euro-foot-manager-saison-' + state.season + '.json';
              document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => URL.revokeObjectURL(a.href), 1500);
              toast('Sauvegarde exportée.');
            } catch (err) { toast('Export impossible.', 'error'); }
            return;
          }
          case 'reset-game':
            askConfirm(
              'Recommencer une carrière ?',
              'La sauvegarde actuelle sera supprimée définitivement. Le jeu reviendra à l’écran de création de carrière.',
              'Recommencer',
              () => {
                E.clearSave();
                state = null;
                selectedClubId = null;
                selectedCountry = '';
                selectedLeagueId = (D.LEAGUES.find(l => l.id === 'fr') || D.LEAGUES[0] || {}).id || 'fr';
                postMatchData = null;
                matchSnapshot = null;
                advancing = false;
                if (advanceTimer) clearInterval(advanceTimer);
                advanceTimer = null;
                if (matchLiveTimer) clearInterval(matchLiveTimer);
                matchLiveTimer = null;
                if (matchLiveHalfTimer) clearTimeout(matchLiveHalfTimer);
                matchLiveHalfTimer = null;
                ['match-modal', 'post-match-modal', 'player-modal', 'news-modal', 'confirm-modal', 'sim-modal'].forEach(id => {
                  const el = document.getElementById(id);
                  if (el) el.classList.add('hidden');
                });
                document.body.style.overflow = '';
                document.body.dataset.background = '';
                const header = document.getElementById('app-header');
                if (header) header.classList.add('hidden');
                const nav = document.getElementById('bottom-nav');
                if (nav) { nav.classList.add('hidden'); nav.classList.remove('flex'); }
                const start = document.getElementById('start-screen');
                if (start) start.classList.remove('hidden');
                const name = document.getElementById('manager-name');
                if (name) name.value = 'Alex Moreau';
                const age = document.getElementById('manager-age');
                if (age) age.value = '40';
                const natInput = document.getElementById('manager-nat');
                if (natInput) natInput.value = 'FR';
                const natLabel = document.querySelector('#manager-nat-dd .efm-dd__label');
                if (natLabel) natLabel.textContent = 'France';
                const formInput = document.getElementById('manager-formation');
                if (formInput) formInput.value = '4-3-3';
                const formLabel = document.querySelector('#manager-formation-dd .efm-dd__label');
                if (formLabel) formLabel.textContent = '4-3-3';
                selectedManagerStyle = 'equilibre';
                document.querySelector('[data-start-style="equilibre"]')?.click();
                showStartStep(1);
                window.scrollTo(0, 0);
              }
            );
            return;
          case 'confirm-cancel':
            hideModal('confirm-modal');
            confirmCallback = null;
            return;
          case 'confirm-ok': {
            const cb = confirmCallback;
            confirmCallback = null;
            hideModal('confirm-modal');
            if (cb) setTimeout(cb, 30);
            return;
          }
          case 'post-tab':
            if (Date.now() - postMatchOpenedAt < 450) return;
            postMatchTab = actionEl.dataset.tab || 'summary';
            openPostMatch();
            return;
          case 'post-close':
            /* Évite le double événement tactile qui referme la fenêtre
               immédiatement après le clic sur « Retour au vestiaire ». */
            if (Date.now() - postMatchOpenedAt < 450) return;
            hideModal('post-match-modal');
            postMatchData = null;
            postMatchTab = 'summary';
            showView('accueil');
            renderHeader();
            return;
          case 'match-close':
            if (matchLiveActive && !matchLiveFinished) {
              toast('Le match est en cours. Utilisez Pause ou Passer au résultat.', 'warn');
              return;
            }
            matchLiveActive = false;
            matchLiveFinished = false;
            matchSnapshot = null;
            if (matchLiveTimer) { clearInterval(matchLiveTimer); matchLiveTimer = null; }
            if (matchLiveHalfTimer) { clearTimeout(matchLiveHalfTimer); matchLiveHalfTimer = null; }
            hideModal('match-modal');
            if (postMatchData) openPostMatch();
            else showView('accueil');
            return;
        }
      }

      const viewBtn = e.target.closest('[data-view]');
      if (viewBtn && !actionEl) { showView(viewBtn.dataset.view); }
    });

    document.addEventListener('input', (e) => {
      if (e.target.id === 'mail-search') {
        mailQuery = e.target.value;
        renderMail();
        const input = $('#mail-search');
        if (input) {
          input.focus();
          const end = input.value.length;
          try { input.setSelectionRange(end, end); } catch (err) { /* certains navigateurs refusent search */ }
        }
        return;
      }
      const search = e.target.closest('.efm-dd__search');
      if (!search) return;
      const menu = search.closest('.efm-dd__menu');
      if (!menu) return;
      const q = search.value.trim().toLowerCase();
      menu.querySelectorAll('.efm-dd__opt').forEach(o => {
        o.style.display = (!q || o.textContent.toLowerCase().includes(q)) ? '' : 'none';
      });
    });

    document.addEventListener('change', (e) => {
      if (e.target.id === 'captain-select') {
        const p = E.playerById(state, e.target.value);
        if (p && state.lineup.includes(p.id)) {
          state.captain = p.id;
          save();
          renderCurrent();
          toast(p.name + ' est le nouveau capitaine.');
        }
        return;
      }
      if (e.target.dataset && e.target.dataset.planPid) {
        setIndividualTraining(e.target.dataset.planPid, e.target.value);
        return;
      }
      if (e.target.dataset && e.target.dataset.scoutNation) {
        E.setScoutNation(state, e.target.dataset.scoutNation, e.target.value);
        save();
        renderCurrent();
        return;
      }
      const sel = e.target.closest('[data-market-param]');
      if (!sel) return;
      const key = sel.dataset.marketParam;
      if (key === 'pos') marketPos = sel.value;
      else if (key === 'age') marketAge = sel.value;
      else if (key === 'ovr') marketOvr = sel.value;
      else if (key === 'pot') marketPot = sel.value;
      else if (key === 'contract') marketContract = sel.value;
      else if (key === 'nat') marketNat = sel.value;
      else if (key === 'club') marketClub = sel.value;
      else if (key === 'name') marketName = sel.value;
      else if (key === 'sort') marketSort = sel.value;
      marketPage = 0;
      renderCurrent();
    });

    const closeOnScroll = (event) => {
      if (event && event.target && event.target.closest && event.target.closest('.efm-dd__menu')) return;
      closeAllDropdowns();
    };
    window.addEventListener('scroll', closeOnScroll, true);
    window.addEventListener('resize', closeAllDropdowns);

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (closeAllDropdowns()) return;
      if (!$('#match-modal').classList.contains('hidden')) {
        if (matchLiveActive && !matchLiveFinished) {
          toast('Le match est en cours. Utilisez Pause ou Passer au résultat.', 'warn');
          return;
        }
        matchLiveActive = false;
        matchLiveFinished = false;
        matchSnapshot = null;
        if (matchLiveTimer) { clearInterval(matchLiveTimer); matchLiveTimer = null; }
        if (matchLiveHalfTimer) { clearTimeout(matchLiveHalfTimer); matchLiveHalfTimer = null; }
        hideModal('match-modal');
        renderCurrent();
      } else if (!$('#player-modal').classList.contains('hidden')) hideModal('player-modal');
      else if (!$('#news-modal').classList.contains('hidden')) hideModal('news-modal');
    });
  }

  /* ── Démarrage ──────────────────────────────────────────── */
  async function boot() {
    if (!window.__efmSaveFlushBound) {
      window.__efmSaveFlushBound = true;
      const flush = () => { try { E.flushSave(); } catch (e) {} };
      window.addEventListener('pagehide', flush);
      window.addEventListener('beforeunload', flush);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    }
    bindStart();
    bindActions();
    renderClubGrid();

    if (!D.LEAGUE_BY_ID[selectedLeagueId]) selectedLeagueId = (D.LEAGUES[0] || {}).id || 'fr';
    D.setActiveLeague(selectedLeagueId);
    const saved = E.load();
    if (saved) {
      state = saved;
      if (!state.lineup || !state.lineup.filter(Boolean).length) state.lineup = E.autoLineup(state);
      startGame();
      window.__efmBootMs = Math.round(performance.now());
      return;
    }

    // Mode démonstration : ?demo=1 (facultatif, sans sauvegarde existante).
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      const wantedClub = params.get('club');
      const anyClub = D.LEAGUES.reduce((found, l) => found || l.clubs.find(c => c.id === wantedClub), null);
      const club = anyClub || D.CLUBS[0];
      selectedLeagueId = club.leagueId || selectedLeagueId;
      try { await ensureScoutRows(); } catch (error) { console.warn('Effectifs de démo indisponibles', error); }
      state = E.newGame('Alex Moreau', club.id, selectedLeagueId);
      E.save(state);
      startGame();
      window.__efmBootMs = Math.round(performance.now());
      return;
    }

    $('#start-screen').classList.remove('hidden');
    showStartStep(1);
    refreshIcons();
    window.__efmBootMs = Math.round(performance.now());
  }

  window.EFM.ui = { boot, showView, openPlayer, toast, get state() { return state; } };
})();
