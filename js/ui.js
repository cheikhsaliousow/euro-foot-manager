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
  let squadFilter = 'all';
  let matchTimer = null;
let matchHalfTimer = null;
  let liveMoveTimer = null;
  let liveFlashTimer = null;
  let liveGoalTimer = null;
  let liveRaf = null;

  const VIEWS = {
    accueil: ['Tableau de bord', 'Votre club en un coup d\'œil'],
    effectif: ['Effectif', 'Les hommes forts de votre vestiaire'],
    tactique: ['Tactique', 'Composez votre onze et choisissez vos consignes'],
    matchs: ['Matchs', 'Calendrier, résultats et prochaine rencontre'],
    plus: ['Plus', 'Tous les outils du manager'],
    transferts: ['Transferts', 'Recrutez et vendez sur le marché'],
    classement: ['Classement', 'La course au titre, journée après journée'],
    finances: ['Finances', 'Budget, salaires et résultats'],
    entrainement: ['Entraînement', 'Faites progresser votre groupe'],
    club: ['Mon club', 'Infrastructures, objectif et histoire'],
    parametres: ['Paramètres', 'Sauvegarde et préférences']
  };
  const MORE_VIEWS = ['plus', 'transferts', 'classement', 'finances', 'entrainement', 'club', 'parametres'];

  /* ── Petits helpers ─────────────────────────────────────── */
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clubOf = (id) => D.CLUB_BY_ID[id];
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
    return '<span class="club-crest club-crest--' + (size || 'sm') + ' ' + (extra || '') + '" style="--c1:' + club.c1 + ';--c2:' + club.c2 + ';--ink:' + inkFor(club) + '">' + club.short + '</span>';
  }
  function posBadge(pos) {
    const cat = D.posCategory(pos);
    return '<span class="pos-badge pos-' + cat + '">' + pos + '</span>';
  }
  function natLabel(nat) {
    const flag = D.NAT_FLAGS[nat] || '🏳️';
    return flag + ' ' + (nat === 'AF' ? 'INT' : nat);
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
  function avRating(p) {
    return p.apps ? (p.ratingSum / p.apps).toFixed(2).replace('.', ',') : '—';
  }
  function fmtDateRound(roundNo) {
    return 'Journée ' + roundNo + ' / ' + E.roundsOf(state);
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
    const anyOpen = ['player-modal', 'match-modal', 'news-modal', 'live-pitch'].some(mid => {
      const m = document.getElementById(mid);
      return m && !m.classList.contains('hidden');
    });
    if (!anyOpen) document.body.style.overflow = '';
  }

  function refreshIcons() { if (window.lucide) lucide.createIcons(); }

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
    topCrest.textContent = club.short;
    $('#top-club-name').textContent = club.short + ' · ' + club.country;
    $('#topSeason').textContent = 'Saison ' + E.seasonLabel(state);
    $('#topRound').textContent = state.seasonOver ? 'Saison terminée' : 'Journée ' + Math.min(state.round + 1, E.roundsOf(state)) + ' / ' + E.roundsOf(state);
    $('#budgetAmount').textContent = money(state.budget);
    const unread = E.unreadCount(state);
    const badge = $('#news-badge');
    badge.textContent = unread;
    badge.classList.toggle('hidden', unread === 0);
  }

  /* ── Navigation ─────────────────────────────────────────── */
  const PAGE_BACKGROUNDS = { accueil: 'accueil', effectif: 'effectif', tactique: 'tactique', matchs: 'matchs' };

  function showView(name) {
    if (!VIEWS[name]) name = 'accueil';
    currentView = name;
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
    date.textContent = hide ? '' : 'Saison ' + E.seasonLabel(state) + (state.seasonOver ? ' · saison terminée' : ' · journée ' + Math.min(state.round + 1, E.roundsOf(state)) + ' / ' + E.roundsOf(state));
    date.classList.toggle('hidden', !date.textContent);
  }

  function renderView(name) {
    switch (name) {
      case 'accueil': renderAccueil(); break;
      case 'effectif': renderEffectif(); break;
      case 'tactique': renderTactique(); break;
      case 'matchs': renderMatchs(); break;
      case 'plus': renderPlus(); break;
      case 'transferts': renderTransferts(); break;
      case 'classement': renderClassement(); break;
      case 'finances': renderFinances(); break;
      case 'entrainement': renderEntrainement(); break;
      case 'club': renderClub(); break;
      case 'parametres': renderParametres(); break;
    }
  }
  function renderCurrent() { renderView(currentView); renderHeader(); updatePageDate(); refreshIcons(); }

  /* ── Cartes réutilisables ───────────────────────────────── */
  function nextMatchCard(compact) {
    const fx = E.nextFixture(state);
    if (!fx) {
      if (state.seasonOver) {
        const row = E.userRow(state);
        const table = E.tableView(state);
        return '<div class="panel p-6 text-center">' +
          '<div class="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-600 grid place-items-center"><i data-lucide="trophy" class="w-6 h-6"></i></div>' +
          '<h3 class="mt-3 text-[16px] font-semibold">Saison terminée</h3>' +
          '<p class="mt-1 text-[11px] text-slate-600">Vous terminez ' + ord(row.pos) + ' avec ' + row.pts + ' points. Champion : ' + table[0].club.name + '.</p>' +
          '<button type="button" data-action="new-season" class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-semibold text-white"><i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Lancer la saison suivante</button>' +
          '</div>';
      }
      return '<div class="panel p-6 text-center text-[11px] text-slate-500">Aucun match programmé.</div>';
    }
    const home = clubOf(fx.home), away = clubOf(fx.away);
    const isHome = fx.home === state.clubId;
    const opp = isHome ? away : home;
    const myForm = E.formOf(state, state.clubId);
    const oppForm = E.formOf(state, opp.id);
    const row = E.userRow(state);

    return '<div class="panel overflow-hidden">' +
      '<div class="panel-head"><div class="flex items-center gap-2"><i data-lucide="calendar-clock" class="w-4 h-4 text-slate-500"></i><div><p class="panel-title">Prochain match</p><p class="panel-sub">' + fmtDateRound(fx.round) + (isHome ? ' · à domicile' : ' · à l\'extérieur') + '</p></div></div>' +
      '<span class="ml-auto chip-stat bg-slate-100 text-slate-700">' + (isHome ? 'Vous recevez' : 'Déplacement') + '</span></div>' +
      '<div class="p-4 md:p-5">' +
        '<div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2">' +
          '<div class="flex flex-col items-center gap-1.5 text-center">' + crest(home, 'lg') + '<p class="text-[12px] font-semibold text-slate-900 leading-tight">' + esc(home.name) + '</p><p class="text-[9px] text-slate-500">' + esc(home.stadiumName) + '</p><div class="flex gap-1">' + formPills(E.formOf(state, home.id), 5) + '</div></div>' +
          '<div class="text-center px-1"><p class="text-[9px] font-bold uppercase tracking-widest text-slate-400">vs</p><p class="mt-1 text-[11px] font-semibold text-slate-700 tabular-nums">J' + fx.round + '</p></div>' +
          '<div class="flex flex-col items-center gap-1.5 text-center">' + crest(away, 'lg') + '<p class="text-[12px] font-semibold text-slate-900 leading-tight">' + esc(away.name) + '</p><p class="text-[9px] text-slate-500">' + esc(away.stadiumName) + '</p><div class="flex gap-1">' + formPills(E.formOf(state, away.id), 5) + '</div></div>' +
        '</div>' +
        '<div class="mt-4 grid grid-cols-3 gap-2 text-center">' +
          '<div class="rounded-lg bg-slate-50 border border-slate-100 px-2 py-2"><p class="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Votre place</p><p class="text-[14px] font-bold text-slate-900 mt-0.5">' + ord(row.pos) + '</p></div>' +
          '<div class="rounded-lg bg-slate-50 border border-slate-100 px-2 py-2"><p class="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Forme</p><div class="flex justify-center gap-0.5 mt-1.5">' + formPills(myForm, 5) + '</div></div>' +
          '<div class="rounded-lg bg-slate-50 border border-slate-100 px-2 py-2"><p class="text-[8px] font-semibold uppercase tracking-wider text-slate-500">Adversaire</p><p class="text-[14px] font-bold text-slate-900 mt-0.5">' + opp.rating + ' OVR</p></div>' +
        '</div>' +
        (compact ? '' : '<button type="button" data-action="play-match" class="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-3 text-[12px] font-bold text-white transition"><i data-lucide="play" class="w-4 h-4"></i> Jouer le match</button>') +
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
        '<td class="w-5 text-[9px] font-bold text-slate-400 tabular-nums">' + r.pos + '</td>' +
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

    const boardTone = state.board >= 70 ? 'emerald' : state.board >= 45 ? 'amber' : 'rose';

    const hero =
      '<div class="hero p-5 md:p-6 mb-4 fade-up">' +
        '<div class="relative z-[1] flex flex-wrap items-start gap-4 md:gap-6">' +
          crest(club, 'xl') +
          '<div class="min-w-[180px] flex-1">' +
            '<p class="text-[9px] font-bold uppercase tracking-[.2em] text-amber-300">Saison ' + E.seasonLabel(state) + ' · ' + (state.seasonOver ? 'Terminée' : 'Journée ' + Math.min(state.round + 1, E.roundsOf(state)) + ' / ' + E.roundsOf(state)) + '</p>' +
            '<h3 class="text-[22px] md:text-[26px] leading-tight font-bold mt-1">' + esc(club.name) + '</h3>' +
            '<p class="text-[11px] text-slate-300 mt-1">' + esc(club.stadiumName) + ' · ' + club.stadium.toLocaleString('fr-FR') + ' places · ' + esc(leagueNameOf(state)) + '</p>' +
            '<div class="flex flex-wrap items-center gap-1.5 mt-3">' +
              '<span class="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/10 px-2.5 py-1 text-[9.5px] font-semibold text-slate-200"><i data-lucide="user-round" class="w-3 h-3"></i>' + esc(state.manager) + '</span>' +
              '<span class="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-400/30 px-2.5 py-1 text-[9.5px] font-semibold text-amber-200"><i data-lucide="target" class="w-3 h-3"></i> Objectif : ' + objective.label + '</span>' +
              '<span class="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/10 px-2.5 py-1 text-[9.5px] font-semibold text-slate-200"><i data-lucide="shield" class="w-3 h-3"></i> Réputation ' + state.reputation + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2 w-full lg:w-[300px]">' +
            heroStat('Classement', ord(row.pos), ptsLabel(row.pts)) +
            heroStat('Budget', money(state.budget), 'disponible') +
            heroStat('Moral', state.morale + ' %', state.morale >= 70 ? 'Vestiaire soudé' : state.morale >= 45 ? 'Sous tension' : 'Crise') +
            heroStat('Conseil', state.board + ' %', 'confiance') +
          '</div>' +
        '</div>' +
        '<div class="relative z-[1] mt-4">' +
          '<div class="flex items-center justify-between text-[9px] font-semibold text-slate-300 mb-1"><span>Confiance du conseil d\'administration</span><span>' + state.board + ' / 100</span></div>' +
          '<div class="bar bar--' + boardTone + ' bg-white/10"><span style="width:' + state.board + '%"></span></div>' +
        '</div>' +
      '</div>';

    const left =
      '<div class="lg:col-span-2 space-y-4">' +
        nextMatchCard() +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Derniers résultats</p><p class="panel-sub">Vos cinq dernières rencontres</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + state.stats.wins + 'V · ' + state.stats.draws + 'N · ' + state.stats.losses + 'D</span></div>' +
          '<div class="px-4 py-2">' + userResults(5) + '</div></div>' +
      '</div>';

    const right =
      '<div class="space-y-4">' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Classement</p><p class="panel-sub">Top 6 · ' + E.roundsOf(state) + ' journées</p></div><button type="button" data-action="nav" data-view="classement" class="ml-auto text-[10px] font-semibold text-slate-500 hover:text-slate-900">Tout voir</button></div><div class="px-3 py-2">' + miniTable() + '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Actualités du club</p><p class="panel-sub">Le fil des dernières nouvelles</p></div><button type="button" data-action="news-open" class="ml-auto text-[10px] font-semibold text-slate-500 hover:text-slate-900">Tout voir</button></div><div class="px-4 py-2">' +
          (news.length ? news.map(n => '<div class="news-item"><span class="news-dot" style="background:' + (n.tone === 'good' ? '#10b981' : n.tone === 'bad' ? '#f43f5e' : '#64748b') + '"></span><div class="min-w-0"><p class="text-[10.5px] font-semibold text-slate-900 leading-snug">' + esc(n.title) + '</p><p class="text-[9px] text-slate-500 mt-0.5 line-clamp-2">' + esc(n.body) + '</p></div></div>').join('') : '<p class="text-[11px] text-slate-500 py-2">Pas encore d\'actualité.</p>') +
        '</div></div>' +
      '</div>';

    $('#view-accueil').innerHTML = hero + '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4">' + left + right + '</div>';
  }

  function heroStat(label, value, sub) {
    return '<div class="hero-stat"><p class="hero-stat__label">' + label + '</p><p class="hero-stat__value">' + value + '</p><p class="hero-stat__sub">' + sub + '</p></div>';
  }

  /* ── Effectif ───────────────────────────────────────────── */
  function renderEffectif() {
    const squad = E.squadOf(state).slice().sort((a, b) => b.overall - a.overall);
    const filtered = squadFilter === 'all' ? squad : squad.filter(p => p.posCat === squadFilter);
    const starters = new Set(state.lineup.filter(Boolean));
    const avg = squad.length ? Math.round(squad.reduce((a, p) => a + p.overall, 0) / squad.length) : 0;
    const avgAge = squad.length ? (squad.reduce((a, p) => a + p.age, 0) / squad.length).toFixed(1) : '—';
    const wage = squad.reduce((a, p) => a + p.wage, 0);

    const filters = [
      ['all', 'Tous', squad.length],
      ['GK', 'Gardiens', squad.filter(p => p.posCat === 'GK').length],
      ['DEF', 'Défense', squad.filter(p => p.posCat === 'DEF').length],
      ['MIL', 'Milieu', squad.filter(p => p.posCat === 'MIL').length],
      ['ATT', 'Attaque', squad.filter(p => p.posCat === 'ATT').length]
    ];

    const rows = filtered.map(p => {
      const isStarter = starters.has(p.id);
      return '<tr class="row-btn" data-action="open-player" data-pid="' + p.id + '" data-context="squad">' +
        '<td><div class="flex items-center gap-2"><span class="w-5 text-[9px] font-bold text-slate-400 tabular-nums text-right">' + p.shirt + '</span><div><p class="text-[11px] font-semibold text-slate-900">' + esc(p.name) + (p.injury ? ' <i data-lucide="cross" class="inline w-3 h-3 text-rose-500"></i>' : '') + '</p><p class="text-[8.5px] text-slate-400">' + natLabel(p.nat) + ' · ' + D.ROLE_NAMES[p.pos] + '</p></div></div></td>' +
        '<td>' + posBadge(p.pos) + '</td>' +
        '<td class="num">' + p.age + '</td>' +
        '<td class="ctr">' + ovrBadge(p.overall) + '</td>' +
        '<td class="ctr"><span class="text-[10px] font-semibold ' + (p.form >= 70 ? 'text-emerald-600' : p.form >= 50 ? 'text-slate-700' : 'text-rose-600') + '">' + Math.round(p.form) + '</span></td>' +
        '<td class="ctr">' + bar(p.fitness, p.fitness >= 75 ? 'bar--emerald' : p.fitness >= 55 ? 'bar--amber' : 'bar--rose') + '</td>' +
        '<td class="num whitespace-nowrap">' + money(p.value) + '</td>' +
        '<td class="num whitespace-nowrap text-[9.5px] text-slate-500">' + money(p.wage) + '/sem</td>' +
        '<td class="ctr">' + (p.injury ? '<span class="text-[8px] font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-full px-1.5 py-0.5">BLESSÉ</span>' : isStarter ? '<span class="text-[8px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-1.5 py-0.5">TITULAIRE</span>' : '<span class="text-[8px] font-bold text-slate-500 bg-slate-100 border border-slate-200 rounded-full px-1.5 py-0.5">BANC</span>') + '</td>' +
      '</tr>';
    }).join('');

    $('#view-effectif').innerHTML =
      '<div class="page-bar">' +
        '<div class="seg">' + filters.map(f => '<button type="button" data-action="squad-filter" data-filter="' + f[0] + '" class="' + (squadFilter === f[0] ? 'is-on' : '') + '">' + f[1] + ' <span class="text-[8px] text-slate-400">' + f[2] + '</span></button>').join('') + '</div>' +
        '<div class="flex items-center gap-2 text-[10px] text-slate-500"><i data-lucide="users" class="w-3.5 h-3.5"></i>' + squad.length + ' joueurs · ' + avg + ' OVR moy. · ' + avgAge + ' ans · ' + money(wage) + '/sem</div>' +
      '</div>' +
      '<div class="panel overflow-hidden"><div class="overflow-x-auto"><table class="data-table min-w-[760px]"><thead><tr>' +
        '<th>Joueur</th><th>Poste</th><th class="num">Âge</th><th class="ctr">Note</th><th class="ctr">Forme</th><th class="ctr">Condition</th><th class="num">Valeur</th><th class="num">Salaire</th><th class="ctr">Statut</th>' +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="9" class="text-center text-slate-500 py-8">Aucun joueur dans ce secteur.</td></tr>') + '</tbody></table></div></div>' +
      '<p class="mt-2 text-[10px] text-slate-500">Cliquez sur un joueur pour voir sa fiche, ses attributs et le vendre.</p>';
  }

  /* ── Tactique ───────────────────────────────────────────── */
  function renderTactique() {
    const formation = E.formationOf(state);
    const players = E.lineupPlayers(state);
    const starters = players.filter(Boolean);
    const bench = E.squadOf(state).filter(p => !state.lineup.includes(p.id) && p.injury === 0).sort((a, b) => b.overall - a.overall).slice(0, 8);
    const avg = starters.length ? Math.round(starters.reduce((a, p) => a + p.overall, 0) / starters.length) : 0;
    const fit = starters.length ? Math.round(starters.reduce((a, p) => a + p.fitness, 0) / starters.length) : 0;
    const strengths = E.strengthFor(state, state.clubId, true);

    const slots = formation.slots.map((slot, i) => {
      const p = players[i];
      return '<div class="pitch-slot" style="left:' + slot.x + '%;top:' + slot.y + '%">' +
        '<button type="button" class="player-token ' + (p ? '' : 'empty') + '" data-action="slot-open" data-slot="' + i + '" title="' + (p ? esc(p.name) : 'Choisir un joueur') + '">' +
          '<span class="tok-role">' + slot.label + '</span>' +
          (p ? p.shirt : '+') +
          (p ? '<span class="tok-ovr">' + p.overall + '</span>' : '') +
        '</button>' +
        '<span class="slot-name">' + (p ? esc(shortName(p)) : '—') + '</span>' +
        '<span class="slot-morale">' + (p ? 'FOR ' + Math.round(p.form) + (p.fitness < 60 ? ' · FATIGUÉ' : '') : 'Poste à pourvoir') + '</span>' +
      '</div>';
    }).join('');

    const pitch =
      '<div class="panel p-3 md:p-4">' +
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
      '</div>';

    const mentalities = [['defensif', 'Défensif', 'Bloc bas, transitions directes'], ['equilibre', 'Équilibré', 'Jeu maîtrisé, risque calculé'], ['offensif', 'Offensif', 'Pressing haut, prise de risque']];

    const side =
      '<div class="space-y-4">' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Système de jeu</p><p class="panel-sub">' + formation.desc + '</p></div></div>' +
          '<div class="p-3 grid grid-cols-2 gap-2">' +
            Object.keys(D.FORMATIONS).map(key => '<button type="button" data-action="set-formation" data-formation="' + key + '" class="rounded-xl border px-3 py-2.5 text-left transition ' + (key === state.tactics.formation ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700') + '"><span class="block text-[13px] font-bold">' + key + '</span><span class="block text-[8.5px] ' + (key === state.tactics.formation ? 'text-slate-300' : 'text-slate-500') + '">' + D.FORMATIONS[key].desc.split('·')[0].trim() + '</span></button>').join('') +
          '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Consignes</p><p class="panel-sub">État d\'esprit de l\'équipe</p></div></div>' +
          '<div class="p-3 space-y-2">' +
            mentalities.map(m => '<button type="button" data-action="set-mentality" data-mentality="' + m[0] + '" class="w-full flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ' + (state.tactics.mentality === m[0] ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white hover:bg-slate-50') + '"><span class="w-8 h-8 rounded-lg grid place-items-center ' + (state.tactics.mentality === m[0] ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-500') + '"><i data-lucide="' + (m[0] === 'offensif' ? 'swords' : m[0] === 'defensif' ? 'shield' : 'scale') + '" class="w-4 h-4"></i></span><span class="min-w-0"><span class="block text-[11px] font-semibold text-slate-900">' + m[1] + '</span><span class="block text-[9px] text-slate-500">' + m[2] + '</span></span>' + (state.tactics.mentality === m[0] ? '<i data-lucide="check" class="ml-auto w-4 h-4 text-amber-600"></i>' : '') + '</button>').join('') +
          '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Rendement du onze</p><p class="panel-sub">Estimation de votre force</p></div></div>' +
          '<div class="p-4 space-y-3">' +
            statLine('Note moyenne', avg) + statLine('Attaque', Math.round(strengths.attack)) + statLine('Défense', Math.round(strengths.defense)) + statLine('Condition', fit, 'bar--emerald') +
            '<button type="button" data-action="auto-lineup" class="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2.5 text-[11px] font-semibold text-white transition"><i data-lucide="wand-2" class="w-3.5 h-3.5"></i> Composition automatique</button>' +
          '</div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Sur le banc</p><p class="panel-sub">Les meilleures options</p></div></div><div class="p-2">' +
          (bench.length ? bench.map(p => '<button type="button" data-action="open-player" data-pid="' + p.id + '" data-context="squad" class="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 text-left"><span class="w-5 text-[9px] font-bold text-slate-400 text-right">' + p.shirt + '</span>' + ovrBadge(p.overall) + '<span class="min-w-0 flex-1"><span class="block text-[10.5px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</span><span class="block text-[8.5px] text-slate-400">' + D.ROLE_NAMES[p.pos] + ' · ' + Math.round(p.form) + ' FOR</span></span>' + posBadge(p.pos) + '</button>').join('') : '<p class="text-[10px] text-slate-500 p-2">Aucun remplaçant disponible.</p>') +
        '</div></div>' +
      '</div>';

    $('#view-tactique').innerHTML = '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4"><div class="xl:col-span-2">' + pitch + '</div>' + side + '</div>';
  }

  function statLine(label, value, color) {
    return '<div><div class="flex items-center justify-between mb-1"><span class="text-[10px] font-semibold text-slate-600">' + label + '</span><span class="text-[11px] font-bold text-slate-900 tabular-nums">' + value + '</span></div>' + bar(value, color || '') + '</div>';
  }

  /* ── Matchs ─────────────────────────────────────────────── */
  function renderMatchs() {
    const table = E.userRow(state);
    const from = showAllCalendar ? 1 : Math.max(1, state.round - 1);
    const to = showAllCalendar ? E.roundsOf(state) : Math.min(E.roundsOf(state), state.round + 2);

    let roundsHtml = '';
    for (let r = from; r <= to; r++) {
      const fixtures = state.fixtures.filter(f => f.round === r);
      const isNext = r === state.round + 1 && !state.seasonOver;
      roundsHtml += '<div class="border-b border-slate-100 last:border-0">' +
        '<div class="flex items-center gap-2 px-4 py-2 ' + (isNext ? 'bg-amber-50/60' : 'bg-slate-50/60') + '"><span class="text-[9px] font-bold uppercase tracking-wider text-slate-500">Journée ' + r + '</span>' + (isNext ? '<span class="text-[8px] font-bold text-amber-700 bg-amber-100 border border-amber-200 rounded-full px-1.5 py-0.5">À VENIR</span>' : '') + '<span class="ml-auto text-[8.5px] text-slate-400">' + fixtures.filter(f => f.played).length + '/' + fixtures.length + ' joués</span></div>' +
        fixtures.map(f => {
          const home = clubOf(f.home), away = clubOf(f.away);
          const mine = f.home === state.clubId || f.away === state.clubId;
          return '<div class="flex items-center gap-2 px-4 py-1.5 border-t border-slate-50 ' + (mine ? 'bg-amber-50/40' : '') + '">' +
            '<div class="flex items-center gap-1.5 flex-1 min-w-0 justify-end text-right">' + (mine && f.home === state.clubId ? '<i data-lucide="chevron-right" class="w-3 h-3 text-amber-500"></i>' : '') + '<span class="text-[10px] font-semibold text-slate-700 truncate">' + esc(home.name) + '</span>' + crest(home, 'xs') + '</div>' +
            '<div class="w-[52px] text-center shrink-0"><span class="text-[10px] font-bold text-slate-900 tabular-nums">' + (f.played ? f.hg + ' - ' + f.ag : '—') + '</span></div>' +
            '<div class="flex items-center gap-1.5 flex-1 min-w-0">' + crest(away, 'xs') + '<span class="text-[10px] font-semibold text-slate-700 truncate">' + esc(away.name) + '</span>' + (mine && f.away === state.clubId ? '<i data-lucide="chevron-left" class="w-3 h-3 text-amber-500"></i>' : '') + '</div>' +
          '</div>';
        }).join('') +
      '</div>';
    }

    $('#view-matchs').innerHTML =
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 space-y-4">' + nextMatchCard() +
          '<div class="panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">Calendrier</p><p class="panel-sub">' + leagueNameOf(state) + ' · ' + E.roundsOf(state) + ' journées</p></div><button type="button" data-action="toggle-calendar" class="ml-auto text-[10px] font-semibold text-slate-600 hover:text-slate-900">' + (showAllCalendar ? 'Réduire' : 'Tout afficher') + '</button></div>' + roundsHtml + '</div>' +
        '</div>' +
        '<div class="space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Votre saison</p><p class="panel-sub">Bilan en cours</p></div></div><div class="p-3">' +
            '<div class="grid grid-cols-2 gap-2">' +
              miniStat('Position', ord(table.pos)) + miniStat('Points', table.pts) + miniStat('Buts marqués', table.gf) + miniStat('Buts encaissés', table.ga) + miniStat('Différence', (table.gd > 0 ? '+' : '') + table.gd) + miniStat('Matchs joués', table.mp) +
            '</div>' +
            '<div class="mt-3 flex items-center justify-between text-[9px] font-semibold text-slate-500"><span>Objectif : ' + state.objective.label + '</span><span>' + (table.pos <= state.objective.target ? 'Dans les temps' : 'En retard') + '</span></div>' +
            '<div class="mt-1.5">' + bar(Math.max(0, 100 - Math.abs(table.pos - state.objective.target) * 18), table.pos <= state.objective.target ? 'bar--emerald' : 'bar--amber') + '</div>' +
          '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Résultats récents</p></div></div><div class="px-4 py-2">' + userResults(5) + '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Classement</p></div><button type="button" data-action="nav" data-view="classement" class="ml-auto text-[10px] font-semibold text-slate-500 hover:text-slate-900">Détail</button></div><div class="px-3 py-2">' + miniTable() + '</div></div>' +
        '</div>' +
      '</div>';
  }

  function miniStat(label, value) {
    return '<div class="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2"><p class="text-[8px] font-semibold uppercase tracking-wider text-slate-500">' + label + '</p><p class="text-[14px] font-bold text-slate-900 mt-0.5 tabular-nums">' + value + '</p></div>';
  }

  /* ── Hub Plus ───────────────────────────────────────────── */
  function renderPlus() {
    const cards = [
      ['transferts', 'arrow-left-right', 'emerald', 'Transferts', 'Recrutez sur le marché et vendez vos indésirables.', E.marketList(state).length + ' joueurs disponibles'],
      ['classement', 'trophy', 'amber', 'Classement', 'Suivez la course au titre et vos concurrents.', 'Vous êtes ' + ord(E.userRow(state).pos)],
      ['finances', 'landmark', 'blue', 'Finances', 'Budget, masse salariale et compte de résultat.', money(state.budget) + ' en caisse'],
      ['entrainement', 'dumbbell', 'violet', 'Entraînement', 'Une séance par journée pour faire progresser le groupe.', state.training.usedRound === state.round ? 'Séance déjà effectuée' : 'Séance disponible'],
      ['club', 'shield', 'indigo', 'Mon club', 'Infrastructures, objectif du président et historique.', 'Stade niveau ' + state.facilities.stade],
      ['parametres', 'settings', 'slate', 'Paramètres', 'Sauvegarde, export et nouvelle carrière.', 'Sauvegarde automatique']
    ];
    const colorMap = {
      emerald: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700',
      blue: 'bg-blue-50 text-blue-700', violet: 'bg-violet-50 text-violet-700',
      indigo: 'bg-indigo-50 text-indigo-700', slate: 'bg-slate-100 text-slate-600'
    };
    $('#view-plus').innerHTML =
      '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">' +
        cards.map(c => '<button type="button" data-action="nav" data-view="' + c[0] + '" class="hub-card group"><div class="flex items-start justify-between gap-3"><div class="hub-icon ' + colorMap[c[2]] + '"><i data-lucide="' + c[1] + '" class="w-5 h-5"></i></div><i data-lucide="arrow-up-right" class="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition"></i></div><h3 class="text-[14px] font-semibold text-slate-900 mt-4">' + c[3] + '</h3><p class="text-[11px] text-slate-600 mt-1">' + c[4] + '</p><p class="text-[9.5px] font-semibold text-slate-500 mt-2">' + c[5] + '</p></button>').join('') +
      '</div>';
  }

  /* ── Classement ─────────────────────────────────────────── */
  function renderClassement() {
    const table = E.tableView(state);
    const rows = table.map(r => {
      const me = r.club.id === state.clubId;
      return '<tr class="' + (me ? 'bg-amber-50' : '') + '">' +
        '<td class="text-center"><span class="inline-grid place-items-center w-6 h-6 rounded-md text-[10px] font-bold ' + (r.pos === 1 ? 'bg-amber-400 text-slate-950' : r.pos <= 3 ? 'bg-emerald-50 text-emerald-700' : r.pos >= 11 ? 'bg-rose-50 text-rose-600' : 'text-slate-500') + '">' + r.pos + '</span></td>' +
        '<td><div class="crest-line">' + crest(r.club, 'xs') + '<span class="text-[11px] font-semibold text-slate-900 truncate">' + esc(r.club.name) + (me ? ' <span class="text-[8px] font-bold text-amber-600">VOUS</span>' : '') + '</span></div></td>' +
        '<td class="ctr num">' + r.mp + '</td><td class="ctr num">' + r.w + '</td><td class="ctr num">' + r.d + '</td><td class="ctr num">' + r.l + '</td>' +
        '<td class="ctr num">' + r.gf + '</td><td class="ctr num">' + r.ga + '</td><td class="ctr num">' + (r.gd > 0 ? '+' : '') + r.gd + '</td>' +
        '<td class="ctr"><span class="text-[12px] font-bold text-slate-900 tabular-nums">' + r.pts + '</span></td>' +
        '<td class="ctr"><div class="flex justify-center gap-0.5">' + formPills(r.form, 5) + '</div></td>' +
      '</tr>';
    }).join('');

    const scorers = E.squadOf(state).filter(p => p.pos !== 'GK').sort((a, b) => {
      const catRank = (p) => p.posCat === 'ATT' ? 3 : p.posCat === 'MIL' ? 2 : 1;
      return b.goals - a.goals || catRank(b) - catRank(a) || b.overall - a.overall;
    }).slice(0, 5);

    $('#view-classement').innerHTML =
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">' + leagueNameOf(state) + ' · Saison ' + E.seasonLabel(state) + '</p><p class="panel-sub">Victoire 3 pts · nul 1 pt · les deux derniers sont relégués</p></div></div><div class="overflow-x-auto"><table class="data-table min-w-[680px]"><thead><tr><th class="ctr">#</th><th>Club</th><th class="ctr">J</th><th class="ctr">V</th><th class="ctr">N</th><th class="ctr">D</th><th class="ctr">BP</th><th class="ctr">BC</th><th class="ctr">Diff</th><th class="ctr">Pts</th><th class="ctr">Forme</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
        '<div class="space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Vos buteurs</p><p class="panel-sub">Cette saison</p></div></div><div class="p-3">' +
            (scorers.length ? scorers.map(p => '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' + ovrBadge(p.overall) + '<div class="min-w-0 flex-1"><p class="text-[10.5px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</p><p class="text-[8.5px] text-slate-400">' + D.ROLE_NAMES[p.pos] + '</p></div><span class="text-[12px] font-bold text-slate-900 tabular-nums">' + p.goals + '</span></div>').join('') : '<p class="text-[10px] text-slate-500">Aucun but marqué.</p>') +
          '</div></div>' +
          '<div class="panel p-4"><p class="text-[10px] font-semibold text-slate-700">Légende</p><div class="mt-2 space-y-1.5 text-[9.5px] text-slate-500"><p class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-amber-400"></span> Champion</p><p class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span> Podium</p><p class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-rose-500"></span> Zone de relégation</p></div></div>' +
        '</div>' +
      '</div>';
  }

  /* ── Transferts ─────────────────────────────────────────── */
  function renderTransferts() {
    const market = E.marketList(state).sort((a, b) => b.player.overall - a.player.overall);
    const squad = E.squadOf(state).slice().sort((a, b) => b.value - a.value);
    const starters = new Set(state.lineup.filter(Boolean));

    const cards = market.map(m => {
      const p = m.player;
      const from = p.clubId === '__free__' ? null : clubOf(p.clubId);
      const canAfford = state.budget >= m.price;
      return '<div class="panel p-3">' +
        '<div class="flex items-start gap-2.5">' + ovrBadge(p.overall) +
          '<div class="min-w-0 flex-1"><p class="text-[11.5px] font-semibold text-slate-900 truncate">' + esc(p.name) + '</p><p class="text-[8.5px] text-slate-500">' + natLabel(p.nat) + ' · ' + p.age + ' ans · ' + D.ROLE_NAMES[p.pos] + '</p></div>' +
          posBadge(p.pos) +
        '</div>' +
        '<div class="mt-2 flex items-center gap-1.5 text-[8.5px] text-slate-500">' + (from ? crest(from, 'xs') + '<span class="truncate">' + esc(from.name) + '</span>' : '<span class="chip-stat bg-emerald-50 text-emerald-700">Agent libre</span>') + '</div>' +
        '<div class="mt-2.5 flex items-center justify-between gap-2"><div><p class="text-[8px] uppercase tracking-wider text-slate-400 font-semibold">Prix</p><p class="text-[12px] font-bold text-slate-900 tabular-nums">' + money(m.price) + '</p>' + (canAfford ? '' : '<p class="text-[8px] font-semibold text-rose-500 mt-0.5">Budget insuffisant</p>') + '</div><button type="button" data-action="buy-player" data-pid="' + p.id + '" class="rounded-lg px-3 py-2 text-[10px] font-bold transition ' + (canAfford ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200') + '" title="' + (canAfford ? 'Recruter ce joueur' : 'Budget insuffisant') + '">Recruter</button></div>' +
      '</div>';
    }).join('');

    const sellRows = squad.map(p => '<tr class="row-btn" data-action="open-player" data-pid="' + p.id + '" data-context="squad">' +
      '<td><div class="flex items-center gap-2"><span class="w-5 text-[9px] font-bold text-slate-400 text-right">' + p.shirt + '</span><span class="text-[10.5px] font-semibold text-slate-900">' + esc(p.name) + '</span></div></td>' +
      '<td>' + posBadge(p.pos) + '</td><td class="ctr">' + ovrBadge(p.overall) + '</td>' +
      '<td class="num">' + p.age + '</td><td class="num">' + money(p.value) + '</td>' +
      '<td class="ctr">' + (starters.has(p.id) ? '<span class="text-[8px] font-bold text-emerald-700">XI</span>' : '<span class="text-[8px] text-slate-400">Banc</span>') + '</td>' +
      '<td class="ctr"><span class="text-[9px] font-semibold text-slate-600">' + money(Math.round(p.value * 0.78 / 10000) * 10000) + '</span></td></tr>').join('');

    $('#view-transferts').innerHTML =
      '<div class="page-bar"><div class="flex items-center gap-2"><span class="chip-stat bg-emerald-50 text-emerald-800"><i data-lucide="wallet" class="w-3.5 h-3.5"></i> Budget : ' + money(state.budget) + '</span><span class="chip-stat bg-slate-100 text-slate-600">' + E.squadOf(state).length + ' / 26 joueurs</span></div>' +
        '<button type="button" data-action="refresh-market" class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-[10px] font-semibold text-slate-700"><i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> Actualiser le marché</button></div>' +
      '<h3 class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Joueurs disponibles</h3>' +
      '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">' + (cards || '<p class="text-[11px] text-slate-500">Le marché est vide.</p>') + '</div>' +
      '<div class="panel mt-5 overflow-hidden"><div class="panel-head"><div><p class="panel-title">Vendre un joueur</p><p class="panel-sub">Prix de vente estimé · 78 % de la valeur</p></div><span class="ml-auto text-[9px] text-slate-400">Minimum 17 joueurs dans l\'effectif</span></div>' +
        '<div class="overflow-x-auto"><table class="data-table min-w-[620px]"><thead><tr><th>Joueur</th><th>Poste</th><th class="ctr">Note</th><th class="num">Âge</th><th class="num">Valeur</th><th class="ctr">Statut</th><th class="num">Offre</th></tr></thead><tbody>' + sellRows + '</tbody></table></div></div>';
  }

  /* ── Finances ───────────────────────────────────────────── */
  function renderFinances() {
    const club = clubOf(state.clubId);
    const squad = E.squadOf(state);
    const wages = squad.reduce((a, p) => a + p.wage, 0);
    const value = squad.reduce((a, p) => a + p.value, 0);
    const attend = Math.round(club.stadium * 0.78 * (1 + 0.08 * (state.facilities.stade - 1)));
    const gate = Math.round(attend * club.ticket * 0.55);
    const tx = state.transactions.slice(0, 24);

    const txRows = tx.length ? tx.map(t => {
      const positive = t.amount >= 0;
      return '<div class="flex items-center gap-2.5 py-2 border-b border-slate-100 last:border-0">' +
        '<span class="w-7 h-7 rounded-lg grid place-items-center ' + (positive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600') + '"><i data-lucide="' + (t.icon || 'euro') + '" class="w-3.5 h-3.5"></i></span>' +
        '<div class="min-w-0 flex-1"><p class="text-[10.5px] font-semibold text-slate-800 truncate">' + esc(t.label) + '</p><p class="text-[8px] text-slate-400">Journée ' + t.round + '</p></div>' +
        '<span class="text-[11px] font-bold tabular-nums ' + (positive ? 'text-emerald-600' : 'text-rose-600') + '">' + (positive ? '+' : '') + money(t.amount) + '</span>' +
      '</div>';
    }).join('') : '<p class="text-[11px] text-slate-500 py-3">Aucune opération pour le moment. Jouez un match pour générer des revenus.</p>';

    $('#view-finances').innerHTML =
      '<div class="grid grid-cols-2 xl:grid-cols-4 gap-2.5 mb-4">' +
        financeTile('Budget disponible', money(state.budget), 'Trésorerie du club', 'wallet', 'emerald') +
        financeTile('Masse salariale', money(wages), 'par semaine', 'users', 'amber') +
        financeTile('Valeur de l\'effectif', money(value), squad.length + ' joueurs sous contrat', 'trending-up', 'blue') +
        financeTile('Recette domicile', money(gate), attend.toLocaleString('fr-FR') + ' spectateurs', 'ticket', 'violet') +
      '</div>' +
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 panel overflow-hidden"><div class="panel-head"><div><p class="panel-title">Compte de résultat</p><p class="panel-sub">Les dernières opérations du club</p></div><span class="ml-auto chip-stat bg-slate-100 text-slate-600">' + state.transactions.length + ' écritures</span></div><div class="px-4 py-2 max-h-[520px] overflow-y-auto">' + txRows + '</div></div>' +
        '<div class="space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Budget transferts</p></div></div><div class="p-4"><p class="text-[26px] font-bold text-slate-900 leading-none">' + money(state.budget) + '</p><p class="text-[9.5px] text-slate-500 mt-1">Disponible immédiatement</p><div class="mt-3">' + bar(Math.min(100, state.budget / 20000000 * 100), 'bar--emerald') + '</div><div class="mt-3 space-y-1.5 text-[9.5px] text-slate-500"><div class="flex justify-between"><span>Salaires / semaine</span><span class="font-semibold text-slate-800">' + money(wages) + '</span></div><div class="flex justify-between"><span>Sponsors / match</span><span class="font-semibold text-emerald-600">+' + money(105000 + club.rating * 2600) + '</span></div><div class="flex justify-between"><span>Billetterie / match</span><span class="font-semibold text-emerald-600">+' + money(gate) + '</span></div></div></div></div>' +
          '<div class="panel p-4"><div class="flex items-center gap-2"><i data-lucide="info" class="w-4 h-4 text-slate-400"></i><p class="text-[10px] font-semibold text-slate-700">Comment gagner de l\'argent ?</p></div><p class="text-[9.5px] text-slate-500 mt-1.5 leading-relaxed">Les matchs à domicile rapportent la billetterie. Les sponsors versent une somme à chaque journée. Vendez des joueurs ou montez au classement pour décrocher de grosses primes de fin de saison.</p></div>' +
        '</div>' +
      '</div>';
  }

  function financeTile(label, value, sub, icon, color) {
    const colors = { emerald: 'text-emerald-700 bg-emerald-50', amber: 'text-amber-700 bg-amber-50', blue: 'text-blue-700 bg-blue-50', violet: 'text-violet-700 bg-violet-50' };
    return '<div class="panel p-3.5"><div class="flex items-start gap-2.5"><span class="w-8 h-8 rounded-lg grid place-items-center ' + colors[color] + '"><i data-lucide="' + icon + '" class="w-4 h-4"></i></span><div class="min-w-0"><p class="text-[8.5px] font-semibold uppercase tracking-wider text-slate-500">' + label + '</p><p class="text-[15px] font-bold text-slate-900 mt-0.5 tabular-nums truncate">' + value + '</p><p class="text-[8.5px] text-slate-400 mt-0.5">' + sub + '</p></div></div></div>';
  }

  /* ── Entraînement ───────────────────────────────────────── */
  function renderEntrainement() {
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

    const conditionRows = squad.slice(0, 12).map(p => '<div class="flex items-center gap-2 py-1.5 border-b border-slate-100 last:border-0">' + ovrBadge(p.overall) + '<div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><p class="text-[10px] font-semibold text-slate-800 truncate">' + esc(p.name) + '</p><span class="text-[9px] font-bold tabular-nums ' + (p.fitness >= 75 ? 'text-emerald-600' : p.fitness >= 55 ? 'text-amber-600' : 'text-rose-600') + '">' + p.fitness + '%</span></div><div class="mt-1">' + bar(p.fitness, p.fitness >= 75 ? 'bar--emerald' : p.fitness >= 55 ? 'bar--amber' : 'bar--rose') + '</div></div>' + (p.injury ? '<span class="text-[7.5px] font-bold text-rose-600">BLESSÉ</span>' : '') + '</div>').join('');

    $('#view-entrainement').innerHTML =
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 space-y-4">' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Programme de la semaine</p><p class="panel-sub">Choisissez un axe de travail prioritaire</p></div><span class="ml-auto chip-stat ' + (used ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700') + '">' + (used ? 'Séance effectuée' : 'Séance disponible') + '</span></div><div class="p-3 grid grid-cols-2 md:grid-cols-3 gap-2">' + focusCards + '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Intensité</p><p class="panel-sub">Plus intense = plus de progrès, mais plus de fatigue</p></div></div><div class="p-3"><div class="seg">' + intensities.map(i => '<button type="button" data-action="set-training-intensity" data-intensity="' + i[0] + '" class="' + (state.training.intensity === i[0] ? 'is-on' : '') + '">' + i[1] + '</button>').join('') + '</div><div class="mt-3 flex flex-wrap items-center justify-between gap-2"><p class="text-[10px] text-slate-500">Focus : <b class="text-slate-800">' + f.label + '</b> · ' + (state.training.intensity === 'intense' ? '+2 attributs, fatigue élevée' : state.training.intensity === 'leger' ? '+1 attribut, récupération douce' : '+1 attribut, fatigue modérée') + '</p><button type="button" data-action="train" class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-[11px] font-bold text-white transition ' + (used ? 'opacity-50 cursor-not-allowed' : '') + '"><i data-lucide="play" class="w-3.5 h-3.5"></i> ' + (used ? 'Séance déjà faite' : 'Lancer la séance') + '</button></div></div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Condition physique</p><p class="panel-sub">Les joueurs les plus entamés</p></div></div><div class="px-4 py-2">' + conditionRows + '</div></div>' +
        '</div>' +
        '<div class="space-y-4">' +
          '<div class="panel p-4"><div class="flex items-center gap-2"><i data-lucide="lightbulb" class="w-4 h-4 text-amber-500"></i><p class="text-[10px] font-semibold text-slate-800">Conseil du préparateur</p></div><p class="text-[9.5px] text-slate-500 mt-1.5 leading-relaxed">Faites tourner votre effectif : un joueur à moins de 60 % de condition perd en efficacité le jour du match. Le centre d\'entraînement (niveau ' + state.facilities.entrainement + ') améliore les gains.</p></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Progression</p></div></div><div class="p-4 space-y-3">' + statLine('Séances effectuées', state.training.sessions, 'bar--emerald') + statLine('Niveau du centre', state.facilities.entrainement + ' / 5', 'bar--amber') + '<p class="text-[9px] text-slate-500">Bilan du groupe : ' + Math.round(squad.reduce((a, p) => a + p.overall, 0) / Math.max(1, squad.length)) + ' OVR moyen · ' + Math.round(squad.reduce((a, p) => a + p.fitness, 0) / Math.max(1, squad.length)) + ' % de condition.</p></div></div>' +
        '</div>' +
      '</div>';
  }

  /* ── Mon club ───────────────────────────────────────────── */
  function renderClub() {
    const club = clubOf(state.clubId);
    const row = E.userRow(state);
    const facilityKeys = Object.keys(E.FACILITIES);
    const facilities = facilityKeys.map(key => {
      const f = E.FACILITIES[key];
      const lvl = state.facilities[key];
      const cost = E.facilityCost(state, key);
      const max = lvl >= 5;
      return '<div class="panel p-4"><div class="flex items-start gap-3"><span class="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 grid place-items-center"><i data-lucide="' + f.icon + '" class="w-4 h-4"></i></span><div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><p class="text-[11.5px] font-semibold text-slate-900">' + f.label + '</p><span class="text-[9px] font-bold text-slate-500">Niv. ' + lvl + ' / 5</span></div><p class="text-[9px] text-slate-500 mt-1">' + f.desc + '</p><div class="mt-2">' + bar(lvl * 20, 'bar--emerald') + '</div><div class="mt-2.5 flex items-center justify-between"><span class="text-[9.5px] text-slate-500">' + (max ? 'Niveau maximal' : 'Prochain niveau : ' + money(cost)) + '</span><button type="button" data-action="upgrade" data-facility="' + key + '" class="rounded-lg px-2.5 py-1.5 text-[9.5px] font-bold transition ' + (max ? 'bg-slate-100 text-slate-400' : state.budget >= cost ? 'bg-slate-900 hover:bg-slate-800 text-white' : 'bg-slate-100 text-slate-400') + '" ' + (max ? 'disabled' : '') + '>' + (max ? 'Max' : 'Améliorer') + '</button></div></div></div></div>';
    }).join('');

    const history = state.history.length ? state.history.slice().reverse().map(h => '<div class="flex items-center gap-2 py-2 border-b border-slate-100 last:border-0"><span class="text-[10px] font-bold text-slate-400 tabular-nums w-12">' + h.season + '</span><span class="text-[10px] font-semibold text-slate-800 flex-1">' + ordPlace(h.pos) + ' place</span><span class="text-[9px] text-slate-500">' + ptsLabel(h.pts) + '</span><span class="text-[9px] text-slate-400">' + money(h.prize) + '</span></div>').join('') : '<p class="text-[10px] text-slate-500 py-2">Votre première saison est en cours.</p>';

    $('#view-club').innerHTML =
      '<div class="hero p-5 mb-4"><div class="relative z-[1] flex flex-wrap items-center gap-4">' + crest(club, 'xl') + '<div class="flex-1 min-w-[200px]"><p class="text-[9px] font-bold uppercase tracking-[.2em] text-amber-300">' + club.country + ' · ' + leagueNameOf(state) + '</p><h3 class="text-[22px] font-bold mt-1">' + esc(club.name) + '</h3><p class="text-[11px] text-slate-300 mt-1">Manager : ' + esc(state.manager) + ' · Réputation ' + state.reputation + ' · ' + ptsLabel(row.pts) + ' cette saison</p></div><div class="grid grid-cols-2 gap-2 w-full lg:w-auto"><div class="hero-stat"><p class="hero-stat__label">Objectif</p><p class="hero-stat__value">' + state.objective.label + '</p><p class="hero-stat__sub">' + ord(state.objective.target) + ' minimum</p></div><div class="hero-stat"><p class="hero-stat__label">Conseil</p><p class="hero-stat__value">' + state.board + ' %</p><p class="hero-stat__sub">confiance</p></div></div></div></div>' +
      '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4">' +
        '<div class="xl:col-span-2 space-y-4"><div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' + facilities + '</div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Le mot du président</p><p class="panel-sub">Attentes pour la saison</p></div></div><div class="p-4 text-[10.5px] text-slate-600 leading-relaxed"><p>« ' + state.objective.text + ' Nous vous avons donné les moyens de vos ambitions : ' + money(state.budget) + ' de budget et un effectif de ' + E.squadOf(state).length + ' joueurs. Le conseil suivra vos résultats de près. »</p><p class="mt-2 text-[9px] text-slate-400">— La direction du ' + esc(club.name) + '</p></div></div>' +
        '</div>' +
        '<div class="space-y-4"><div class="panel"><div class="panel-head"><div><p class="panel-title">Palmarès du club</p><p class="panel-sub">Vos saisons</p></div></div><div class="px-4 py-2">' + history + '</div></div>' +
          '<div class="panel"><div class="panel-head"><div><p class="panel-title">Infos club</p></div></div><div class="p-4 space-y-2 text-[10px]"><div class="flex justify-between"><span class="text-slate-500">Stade</span><span class="font-semibold text-slate-800 text-right">' + esc(club.stadiumName) + '<br><span class="text-slate-500 font-normal">' + club.stadium.toLocaleString('fr-FR') + ' places</span></span></div><div class="flex justify-between"><span class="text-slate-500">Prix des places</span><span class="font-semibold text-slate-800">' + club.ticket + ' €</span></div><div class="flex justify-between"><span class="text-slate-500">Couleurs</span><span class="font-semibold text-slate-800 inline-flex items-center gap-1"><i class="w-3 h-3 rounded-sm inline-block border border-slate-200" style="background:' + club.c1 + '"></i><i class="w-3 h-3 rounded-sm inline-block border border-slate-200" style="background:' + club.c2 + '"></i></span></div><div class="flex justify-between"><span class="text-slate-500">Championnat</span><span class="font-semibold text-slate-800">' + esc(leagueNameOf(state)) + '</span></div><div class="flex justify-between"><span class="text-slate-500">Saison</span><span class="font-semibold text-slate-800">' + E.seasonLabel(state) + '</span></div></div></div></div>' +
      '</div>';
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
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Carrière</p><p class="panel-sub">Informations du manager</p></div></div><div class="p-4 space-y-2 text-[10.5px]"><div class="flex justify-between"><span class="text-slate-500">Manager</span><span class="font-semibold text-slate-800">' + esc(state.manager) + '</span></div><div class="flex justify-between"><span class="text-slate-500">Club</span><span class="font-semibold text-slate-800">' + esc(clubOf(state.clubId).name) + '</span></div><div class="flex justify-between"><span class="text-slate-500">Saison</span><span class="font-semibold text-slate-800">' + E.seasonLabel(state) + '</span></div><div class="flex justify-between"><span class="text-slate-500">Journée</span><span class="font-semibold text-slate-800">' + Math.min(state.round + 1, E.roundsOf(state)) + ' / ' + E.roundsOf(state) + '</span></div></div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">Nouvelle carrière</p><p class="panel-sub">Cette action efface la partie en cours</p></div></div><div class="p-4"><p class="text-[10px] text-slate-500">Commencez avec un autre club ou un autre manager. La sauvegarde actuelle sera supprimée définitivement.</p><button type="button" data-action="reset-game" class="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-2 text-[10.5px] font-bold text-white"><i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i> Recommencer une carrière</button></div></div>' +
        '<div class="panel"><div class="panel-head"><div><p class="panel-title">À propos</p></div></div><div class="p-4 text-[10px] text-slate-500 space-y-1.5"><p><b class="text-slate-800">Euro Foot Manager</b> · version 1.0</p><p>Jeu de gestion de football inspiré de l\'interface d\'Euro Coach Manager.</p><p>20 championnats européens, 379 clubs, stades et capacités réelles. Aucune donnée n\'est envoyée sur Internet.</p></div></div>' +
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
    const club = p.clubId === '__free__' ? null : clubOf(p.clubId);
    const isMine = p.clubId === state.clubId;
    const marketEntry = state.market.find(m => m.pid === pid);
    D.ensureProfile(p);

    let action = '';
    if (isMine) {
      action = '<button type="button" data-action="sell-player" data-pid="' + p.id + '" class="efm-outline efm-outline--danger">Vendre pour ' + money(Math.round(p.value * 0.78 / 10000) * 10000) + '</button>';
    } else if (marketEntry) {
      action = '<button type="button" data-action="buy-player" data-pid="' + p.id + '" class="efm-outline">Recruter pour ' + money(marketEntry.price) + '</button>';
    }

    const a = p.attributes || {};
    const block = (title, obj) => obj
      ? '<div class="efm-profile__block"><p class="efm-profile__title">' + title + '</p>' +
        Object.entries(obj).map(([key, value]) => profileBar(key, value)).join('') +
      '</div>'
      : '';
    const rating = p.apps ? avRating(p) : '—';

    $('#player-modal-card').innerHTML =
      '<div class="efm-profile">' +
        '<div class="efm-profile__head">' +
          '<div>' +
            '<p class="efm-profile__num">#' + p.shirt + ' · ' + (p.detail || p.pos) + '</p>' +
            '<h2 class="efm-profile__name">' + esc(p.name) + '</h2>' +
            '<p class="efm-profile__meta">' + p.age + ' ans · ' + esc(p.nationality || natLabel(p.nat)) + ' · ' + p.height + ' cm · ' + p.weight + ' kg · pied ' + esc(p.foot || 'Droit') + '</p>' +
          '</div>' +
          '<div class="efm-profile__ovr"><b>' + p.overall + '</b><span>POT ' + p.potential + '</span></div>' +
        '</div>' +

        '<div class="efm-profile__grid">' +
          block('Technique', a.technique) +
          block('Mental', a.mental) +
          block('Physique', a.physique) +
          block('Gardien', a.gardien) +
        '</div>' +

        '<div class="efm-profile__stats">' +
          '<div><span>Matchs</span><b>' + (p.apps || 0) + '</b></div>' +
          '<div><span>Buts</span><b>' + (p.goals || 0) + '</b></div>' +
          '<div><span>Passes D.</span><b>' + (p.assists || 0) + '</b></div>' +
          '<div><span>Note moy.</span><b>' + rating + '</b></div>' +
        '</div>' +

        '<div class="efm-profile__foot">' +
          '<span>Valeur <b>' + money(p.value) + '</b></span>' +
          '<span>Salaire <b>' + money(p.wage) + '/mois</b></span>' +
          '<span>Contrat <b>' + p.contract + ' an' + (p.contract > 1 ? 's' : '') + '</b></span>' +
          '<span>Forme <b>' + Math.round(p.form) + '%</b></span>' +
        '</div>' +

        (action ? '<div class="efm-profile__actions">' + action + '</div>' : '') +
        '<button type="button" class="efm-primary" data-action="modal-close" id="efm-profile-close">Fermer</button>' +
      '</div>';

    showModal('player-modal');
  }

  function openSlotPicker(index) {
    const formation = E.formationOf(state);
    const slot = formation.slots[index];
    if (!slot) return;
    const squad = E.squadOf(state).filter(p => p.injury === 0);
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
    if (p.injury > 0) { toast('Ce joueur est blessé.', 'error'); return; }
    const existing = state.lineup.indexOf(pid);
    const previous = state.lineup[index];
    state.lineup[index] = pid;
    if (existing !== -1 && existing !== index) state.lineup[existing] = previous;
    E.save(state);
    hideModal('player-modal');
    renderCurrent();
    toast(p.name + ' placé dans le onze.');
  }

  /* ── Match animé ────────────────────────────────────────── */
  function playMatch() {
    if (state.seasonOver) { toast('La saison est terminée.', 'warn'); return; }
    const res = E.playRound(state);
    if (res.error) { toast(res.error, 'error'); return; }
    E.save(state);
    if (res.bye) {
      toast('Journée ' + res.round + ' : repos, vous ne jouez pas.', 'warn');
      renderCurrent();
      renderHeader();
      return;
    }
    openMatchModal(res);
    renderHeader();
  }

  /* ── Match : terrain animé (joueurs avec comportement) ──── */
  function openMatchModal(res) {
    const home = clubOf(res.fixture.home);
    const away = clubOf(res.fixture.away);
    const result = res.result;
    const SPEED = 200;
    const HALF_PAUSE = 2600;

    const overlay = $('#live-pitch');
    if (!overlay) return;
    overlay.classList.remove('hidden');
    document.body.classList.add('live-open');

    $('#live-comp').textContent = leagueNameOf(state) + ' · Journée ' + res.fixture.round;
    $('#live-home-crest').innerHTML = crest(home, 'sm');
    $('#live-away-crest').innerHTML = crest(away, 'sm');
    $('#live-home-name').textContent = home.name;
    $('#live-away-name').textContent = away.name;
    $('#live-home').textContent = '0';
    $('#live-away').textContent = '0';
    $('#live-clock').textContent = "0'";
    $('#live-phase').textContent = '1<sup>re</sup> mi-temps';
    $('#live-phase').className = 'live-phase';
    $('#live-ticker').textContent = "Coup d'envoi";
    $('#live-summary').classList.add('hidden');
    $('#live-summary').innerHTML = '';
    $('#live-continue').classList.add('hidden');
    $('#live-skip').classList.remove('hidden');
    $('#live-halftime').classList.add('hidden');
    $('#live-flash').classList.add('hidden');
    $('#live-goal-left').classList.remove('is-hit');
    $('#live-goal-right').classList.remove('is-hit');
    if ($('#live-pos-home')) $('#live-pos-home').style.width = '50%';
    if ($('#live-ratings')) {
      $('#live-ratings').classList.add('hidden');
      $('#live-ratings').innerHTML = '';
    }
    if ($('#live-pos-away')) $('#live-pos-away').style.width = '50%';

    /* ── Points des joueurs ───────────────────────────────── */
    const field = $('#live-players');
    field.innerHTML = '';
    const entries = [];

    const addTeam = (players, club, side) => {
      const groups = { GK: [], DEF: [], MIL: [], ATT: [] };
      (players || []).forEach(player => {
        if (!player) return;
        const cat = groups[player.posCat] ? player.posCat : 'MIL';
        groups[cat].push(player);
      });
      const baseX = { GK: 5, DEF: 20, MIL: 38, ATT: 60 };
      Object.keys(groups).forEach(cat => {
        groups[cat].forEach((player, index) => {
          const n = groups[cat].length;
          const y = n === 1 ? 50 : 16 + (68 * index) / (n - 1);
          let x = baseX[cat];
          if (side === 'away') x = 100 - x;
          const dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'live-dot';
          dot.dataset.name = player.name + ' · ' + (D.ROLE_NAMES[player.pos] || player.pos);
          dot.style.background = club.c1;
          dot.style.color = inkFor(club);
          dot.style.left = x + '%';
          dot.style.top = y + '%';
          dot.innerHTML = '<span>' + (player.shirt || '') + '</span>';
          dot.addEventListener('click', () => { $('#live-ticker').textContent = dot.dataset.name; });
          field.appendChild(dot);
          entries.push({
            dot, side, cat, player,
            baseX: x, baseY: y,
            x, y,
            speed: cat === 'ATT' ? 13.5 : cat === 'MIL' ? 13 : cat === 'DEF' ? 12 : 10
          });
        });
      });
    };

    addTeam(result.homeLineup, home, 'home');
    addTeam(result.awayLineup, away, 'away');

    /* ── Ballon et joueurs : moteur de jeu ────────────────── */
    const ballEl = $('#live-ball');
    const ball = { mode: 'carried', x: 50, y: 50, vx: 0, vy: 0, shot: false, side: null, receiver: null, tx: 50, ty: 50, cross: false, duel: null, header: null };
    const stats = { shots: { home: 0, away: 0 }, possession: { home: 0, away: 0 } };
    const bySide = { home: entries.filter(e => e.side === 'home'), away: entries.filter(e => e.side === 'away') };
    const dirOf = (side) => (side === 'home' ? 1 : -1);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    let possession = 'home';
    let carrier = null;
    let goalScript = null;
    let pausedHalf = false;
    let lastDecision = 0;
    let lastFrame = 0;
    let lastPosUpdate = 0;
    let firstKickoff = Math.random() < 0.5 ? 'home' : 'away';
    let transitionUntil = 0;
    let transitionSide = null;
    let restart = null;
    let lastPass = null;
    let noOffsideUntil = 0;
    let kickoffSeq = null;
    let chain = [];
    let comboUntil = 0;

    const gkOf = (side) => bySide[side].find(e => e.cat === 'GK') || bySide[side][0];
    const nearestOf = (entry, side) => {
      let best = null, bestD = 1e9;
      bySide[side].forEach(other => {
        const d = dist(entry, other);
        if (d < bestD) { bestD = d; best = other; }
      });
      return { entry: best, d: bestD };
    };

    const setCarrier = (entry) => {
      if (!entry) return;
      const previous = possession;
      carrier = entry;
      possession = entry.side;
      ball.lastTouch = entry.side;
      if (entry.side !== previous) {
        transitionSide = entry.side;
        transitionUntil = performance.now() + 2600;
      }
      ball.mode = 'carried';
      ball.shot = false;
      ball.receiver = null;
      ball.vx = 0; ball.vy = 0;
      ballEl.classList.remove('is-shot');
    };

    const choosePass = (from, preferDef) => {
      if (!from) return null;
      const d = dirOf(from.side);
      const fromProgress = d > 0 ? from.x : 100 - from.x;
      let best = null, bestScore = -1e9;
      bySide[from.side].forEach(mate => {
        if (mate === from || mate.cat === 'GK') return;
        if (preferDef && mate.cat !== 'DEF') return;

        const mateProgress = d > 0 ? mate.x : 100 - mate.x;
        const forward = mateProgress - fromProgress;
        if (forward < -6) return;
        /* près du but : on ne passe que si le partenaire est nettement mieux placé */
        if (fromProgress >= 74 && mateProgress < fromProgress + 5) return;

        const range = Math.abs(dist(from, mate) - 20);
        const pressure = nearestOf(mate, mate.side === 'home' ? 'away' : 'home').d;
        const score = forward * 1.35 - range * 0.6 + Math.min(pressure, 8) * 0.8 + Math.random() * 7;
        if (score > bestScore) { bestScore = score; best = mate; }
      });
      return best;
    };

    const passTo = (target, isCross, lead) => {
      if (!target || !carrier) return;

      /* Hors-jeu sur une passe vers l'avant */
      const passDir = dirOf(carrier.side);
      const defendingSide = carrier.side === 'home' ? 'away' : 'home';
      const offsideLineNow = offsideLineOf(defendingSide);
      const forward = passDir * (target.x - carrier.x);
      if (!isCross && forward > 6 && performance.now() > noOffsideUntil && progOf(target.x, target.side) > offsideLineNow + 2) {
        startRestart('freekick', defendingSide, target.x, target.y, 0.8);
        ticker('Hors-jeu !');
        return;
      }

      /* Une-deux détecté */
      if (lastPass && lastPass.from === target && performance.now() - lastPass.time < 2200) {
        ticker('Une-deux ' + target.dot.dataset.name + ' / ' + carrier.dot.dataset.name + ' !');
      }
      /* Combinaison à trois : trois joueurs différents en moins de 4 s */
      const now = performance.now();
      chain = chain.filter(item => now - item.time < 4000);
      chain.push({ player: carrier, time: now, short: carrier.dot.dataset.name.split(' · ')[0] });
      if (chain.length >= 3) {
        const lastThree = chain.slice(-3);
        const names = lastThree.map(item => item.short);
        if (new Set(names).size === 3) {
          comboUntil = now + 2600;
          ticker('Combinaison ' + names.join(' - ') + ' !');
        }
        chain = [];
      }

      lastPass = { from: carrier, to: target, time: now };
      ball.lastTouch = carrier.side;
      ball.cross = Boolean(isCross);
      ball.lead = lead ? dirOf(target.side) * 6.5 : 0;
      ball.duel = null;
      ball.header = null;
      ball.mode = 'pass';
      ball.shot = false;
      ball.receiver = target;
      ball.x = carrier.x + dirOf(carrier.side) * 1.7;
      ball.y = carrier.y + 0.9;
      ball.vx = 0; ball.vy = 0;
      carrier = null;
      lastDecision = 0;
    };

    const shoot = (side, onTarget) => {
      const d = dirOf(side);

      /* Le gardien ferme l'angle : il peut contrer le tir */
      if (!onTarget && carrier) {
        const keeper = gkOf(side === 'home' ? 'away' : 'home');
        if (keeper && dist(carrier, keeper) < 4.5 && Math.random() < 0.55) {
          looseBall(keeper.x + (Math.random() - 0.5) * 6, keeper.y + (Math.random() - 0.5) * 6, d * 9, (Math.random() - 0.5) * 10);
          ticker('Tir contré par ' + keeper.dot.dataset.name + ' !');
          return;
        }
      }

      stats.shots[side] += 1;
      ball.mode = 'shot';
      ball.shot = true;
      ball.side = side;
      ball.receiver = null;
      if (carrier) { ball.x = carrier.x + d * 1.8; ball.y = carrier.y; }
      ball.tx = d > 0 ? 104 : -4;

      const keeper = gkOf(side === 'home' ? 'away' : 'home');
      if (onTarget) {
        const away = keeper.y >= 50 ? -1 : 1;
        ball.ty = 50 + away * (3 + Math.random() * 3);
      } else if (Math.random() < 0.62) {
        /* cadré sur le gardien : il captera */
        ball.ty = keeper.y + (Math.random() * 2 - 1);
      } else {
        ball.ty = 50 + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 9);
      }
      ball.vx = 0; ball.vy = 0;
      ballEl.classList.add('is-shot');
    };

    const mostAdvanced = (side, exclude) => {
      const d = dirOf(side);
      let best = null, bestProgress = -1;
      bySide[side].forEach(mate => {
        if (mate === exclude || mate.cat === 'GK') return;
        const progress = d > 0 ? mate.x : 100 - mate.x;
        if (progress > bestProgress) { bestProgress = progress; best = mate; }
      });
      return best;
    };

    const nearestTo = (side, point) => bySide[side]
      .filter(e => e.cat !== 'GK')
      .sort((a, b) => dist(a, point) - dist(b, point))[0] || bySide[side][0];

    const startRestart = (type, side, x, y, delay) => {
      if (goalScript || pausedHalf || kickoffSeq) return;
      const corner = type === 'corner';
      const px = corner ? (side === 'home' ? 97 : 3) : clamp(x, 3, 97);
      const py = corner ? (y < 50 ? 3 : 97) : clamp(y, 2, 98);
      let wait = delay || 0.9;
      if (type === 'freekick' && progOf(px, side) > 58) wait = 1.5;
      restart = { type, side, x: px, y: py, timer: wait };
      ball.mode = 'hold';
      ball.x = px; ball.y = py;
      carrier = null;
      const label = type === 'throw' ? 'Touche' : type === 'corner' ? 'Corner' : type === 'freekick' ? 'Coup franc' : 'Sortie de but';
      ticker(label + ' pour ' + (side === 'home' ? home.short : away.short) + '.');
    };

    const executeRestart = () => {
      const r = restart;
      restart = null;
      if (!r) return;

      if (r.type === 'goalkick') {
        const keeper = gkOf(r.side);
        possession = r.side;
        setCarrier(keeper);
        ball.x = keeper.x; ball.y = keeper.y;
        return;
      }

      const taker = nearestTo(r.side, r);
      possession = r.side;
      taker.x = clamp(r.x, 4, 96);
      taker.y = clamp(r.y, 5, 95);
      setCarrier(taker);
      ball.x = r.x; ball.y = r.y;

      if (r.type === 'corner') {
        noOffsideUntil = performance.now() + 1400;
        let target = null, bestScore = -1e9;
        bySide[r.side].forEach(mate => {
          if (mate === taker || mate.cat === 'GK' || mate.cat === 'DEF') return;
          const far = Math.abs(mate.y - r.y);
          const progress = progOf(mate.x, r.side);
          const score = far * 0.7 + progress * 0.6 + (mate.cat === 'ATT' ? 10 : 0);
          if (score > bestScore) { bestScore = score; target = mate; }
        });
        if (target) {
          ticker(taker.dot.dataset.name + ' centre au second poteau vers ' + target.dot.dataset.name + ' !');
          passTo(target, true);
        }
        return;
      }

      decideTimer = 0;
      decide();
    };

    const crossTarget = (side, exclude) => {
      const d = dirOf(side);
      let best = null, bestScore = -1e9;
      bySide[side].forEach(mate => {
        if (mate === exclude || mate.cat === 'GK' || mate.cat === 'DEF') return;
        const central = Math.abs(mate.y - 50) < 22;
        const progress = d > 0 ? mate.x : 100 - mate.x;
        const score = progress + (central ? 14 : 0) + (mate.cat === 'ATT' ? 8 : 0);
        if (score > bestScore) { bestScore = score; best = mate; }
      });
      return best;
    };

    const looseBall = (x, y, vx, vy) => {
      ball.mode = 'loose';
      ball.shot = false;
      ball.receiver = null;
      ball.x = x; ball.y = y;
      ball.vx = vx; ball.vy = vy;
      carrier = null;
    };

    const draw = () => {
      entries.forEach(entry => {
        entry.dot.style.left = entry.x + '%';
        entry.dot.style.top = entry.y + '%';
      });
      ballEl.style.left = ball.x + '%';
      ballEl.style.top = ball.y + '%';
    };

    const scoreUp = (side) => {
      const el = side === 'home' ? $('#live-home') : $('#live-away');
      const value = (side === 'home' ? Number($('#live-home').textContent) : Number($('#live-away').textContent)) + 1;
      if (side === 'home') sh += 1; else sa += 1;
      el.textContent = value;
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    };

    let sh = 0, sa = 0;

    const flash = (text, ms) => {
      const el = $('#live-flash');
      el.textContent = text;
      el.classList.remove('hidden');
      if (liveFlashTimer) { clearTimeout(liveFlashTimer); liveFlashTimer = null; }
      liveFlashTimer = setTimeout(() => el.classList.add('hidden'), ms || 1600);
    };

    const ticker = (text) => { $('#live-ticker').textContent = text; };

    /* ── But : le joueur part balle au pied et conclut ────── */
    const startGoal = (event) => {
      restart = null;
      const team = bySide[event.side];
      const scorer = team.find(e => e.dot.dataset.name.indexOf(event.playerName) === 0)
        || team.filter(e => e.cat === 'ATT')[0]
        || team[0];
      possession = event.side;
      setCarrier(scorer);
      goalScript = { event, phase: 'run', t: 0, scorer };
      if (matchTimer) { clearInterval(matchTimer); matchTimer = null; }
      ticker(event.min + "' · " + event.playerName + ' part seul vers le but !');
    };

    const scoreGoal = () => {
      const event = goalScript.event;
      const side = event.side;
      const d = dirOf(side);
      ball.mode = 'hold';
      ball.x = d > 0 ? 99 : 1;
      ball.y = clamp(ball.ty, 43, 57);
      ballEl.style.left = ball.x + '%';
      ballEl.style.top = ball.y + '%';
      const net = side === 'home' ? $('#live-goal-right') : $('#live-goal-left');
      net.classList.add('is-hit');
      setTimeout(() => net.classList.remove('is-hit'), 1200);
      scoreUp(side);
      flash('BUT ! ' + event.min + "' - " + event.playerName + ' (' + (side === 'home' ? home.short : away.short) + ')', 1800);
      ticker(event.min + "' · But de " + event.playerName + (event.assistName ? ' (passe de ' + event.assistName + ')' : ''));
      goalScript.phase = 'celebrate';
      goalScript.t = 0;
      if (goalScript.scorer) {
        goalScript.scorer.dot.classList.add('is-scorer');
        setTimeout(() => goalScript && goalScript.scorer && goalScript.scorer.dot.classList.remove('is-scorer'), 1800);
      }
    };

    const endGoal = () => {
      const side = goalScript.event.side;
      goalScript = null;
      if (minute >= 90) { finish(); return; }
      kickoff(side === 'home' ? 'away' : 'home');
    };

    const kickoff = (side) => {
      restart = null;
      entries.forEach(entry => {
        entry.x = entry.baseX; entry.y = entry.baseY;
        entry.vx = 0; entry.vy = 0;
        entry.tx = entry.baseX; entry.ty = entry.baseY;
      });

      possession = side || (Math.random() < 0.5 ? 'home' : 'away');
      const d = dirOf(possession);
      const team = bySide[possession].filter(e => e.cat === 'ATT' || e.cat === 'MIL');
      const taker = team[0] || bySide[possession][0];
      const receiver = team[1] || taker;

      taker.x = 50 - d * 1.4;
      taker.y = 49.5;
      receiver.x = 50 - d * 3.6;
      receiver.y = 51.5;

      setCarrier(taker);
      ball.cross = false;
      ball.duel = null;
      ball.header = null;
      ball.x = taker.x + d * 1.4;
      ball.y = 50;

      kickoffSeq = { side: possession, taker, receiver, phase: 'wait', t: 0 };
      draw();
      if (matchTimer) { clearInterval(matchTimer); matchTimer = null; }
    };

    /* ── Déplacements : formation, pressing, appels ───────── */
    const progOf = (x, side) => (side === 'home' ? x : 100 - x);
    const offsideLineOf = (defSide) => {
      const list = bySide[defSide].map(e => progOf(e.x, defSide)).sort((a, b) => a - b);
      const second = list.length > 1 ? list[1] : (list[0] != null ? list[0] : 20);
      return 100 - second;
    };
    const xFromProg = (prog, side) => (side === 'home' ? prog : 100 - prog);

    const distToNearestOpponent = (entry, oppSide) => {
      let best = 1e9;
      bySide[oppSide].forEach(other => {
        if (other === entry) return;
        const dd = dist(entry, other);
        if (dd < best) best = dd;
      });
      return best;
    };

    const laneClearance = (a, b, oppSide) => {
      let best = 1e9;
      bySide[oppSide].forEach(opp => {
        if (opp.cat === 'GK') return;
        const dx = b.x - a.x, dy = b.y - a.y;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((opp.x - a.x) * dx + (opp.y - a.y) * dy) / len2;
        t = Math.max(0.05, Math.min(0.95, t));
        const px = a.x + dx * t, py = a.y + dy * t;
        const dd = Math.hypot(opp.x - px, opp.y - py);
        if (dd < best) best = dd;
      });
      return Math.min(best, 15);
    };

    const spaceAhead = (entry, d) => {
      let best = 1e9;
      entries.forEach(other => {
        if (other.side === entry.side) return;
        const forward = (other.x - entry.x) * d;
        if (forward <= 0 || forward > 24) return;
        if (Math.abs(other.y - entry.y) > 13) return;
        const dd = Math.hypot(other.x - entry.x, other.y - entry.y);
        if (dd < best) best = dd;
      });
      return best === 1e9 ? 24 : best;
    };

    const updateTargets = (dt) => {
      const defSide = possession === 'home' ? 'away' : 'home';
      const attackers = bySide[possession].filter(e => e.cat !== 'GK');
      const defenders = bySide[defSide].filter(e => e.cat !== 'GK');

      /* Mur sur coup franc dans le dernier tiers */
      const wall = new Set();
      if (restart && restart.type === 'freekick') {
        const attackDir = dirOf(restart.side);
        const spot = progOf(restart.x, restart.side);
        if (spot > 58) {
          bySide[restart.side === 'home' ? 'away' : 'home']
            .filter(entry => entry.cat !== 'GK')
            .sort((a, b) => dist(a, restart) - dist(b, restart))
            .slice(0, 3)
            .forEach((entry, index) => {
              wall.add(entry);
              entry.tx = clamp(restart.x + attackDir * 9, 5, 95);
              entry.ty = clamp(restart.y + (index - 1) * 3.2, 6, 94);
            });
        }
      }

      /* Un presseur, les autres marquent au plus près */
      let presser = null, pressD = 1e9;
      defenders.forEach(def => {
        const dd = dist(def, carrier || ball);
        if (dd < pressD) { pressD = dd; presser = def; }
      });

      let cover = null;
      let coverD = 1e9;
      defenders.forEach(def => {
        if (def === presser) return;
        const dd = dist(def, presser || ball);
        if (dd < coverD) { coverD = dd; cover = def; }
      });

      const marks = new Map();
      const taken = new Set();
      const priority = attackers.slice().sort((a, b) => progOf(b.x, possession) - progOf(a.x, possession));
      defenders
        .filter(def => def !== presser && def !== cover)
        .sort((a, b) => dist(a, ball) - dist(b, ball))
        .forEach(def => {
          let mark = null, best = 1e9;
          priority.forEach(att => {
            if (taken.has(att)) return;
            const dd = dist(def, att);
            if (dd < best && dd < 34) { best = dd; mark = att; }
          });
          if (mark) { taken.add(mark); marks.set(def, mark); }
        });

      if (goalScript && goalScript.phase === 'celebrate') {
        const scorer = goalScript.scorer;
        entries.forEach(entry => {
          if (entry === scorer) { entry.tx = entry.x; entry.ty = entry.y; return; }
          if (entry.side === goalScript.event.side && entry.cat !== 'GK') {
            entry.tx = clamp(scorer.x + (Math.random() - 0.5) * 12, 6, 94);
            entry.ty = clamp(scorer.y + (Math.random() - 0.5) * 12, 8, 92);
          } else {
            entry.tx = clamp(entry.baseX, 5, 95);
            entry.ty = clamp(entry.baseY, 6, 94);
          }
        });
        return;
      }

      const ballProg = progOf(ball.x, possession);
      const ballProgDef = progOf(ball.x, defSide);

      let support = [];
      if (carrier) {
        const pressure = nearestOf(carrier, defSide).d;
        if (pressure < 9) {
          support = bySide[possession]
            .filter(e => e !== carrier && e.cat !== 'GK')
            .sort((a, b) => dist(a, carrier) - dist(b, carrier))
            .slice(0, 2);
        }
      }
      const offsideLine = offsideLineOf(defSide);

      entries.forEach(entry => {
        const d = dirOf(entry.side);
        const attacking = entry.side === possession;

        if (wall.has(entry)) return;

        if (entry.cat === 'GK') {
          const goalX = entry.side === 'home' ? 0 : 100;
          const distBall = Math.hypot(ball.x - goalX, ball.y - 50) || 1;
          const ux = (ball.x - goalX) / distBall;
          const uy = (ball.y - 50) / distBall;

          if (ball.mode === 'shot' && ball.side !== entry.side) {
            entry.tx = clamp(goalX + ux * 2.6, 3, 97);
            entry.ty = clamp(ball.ty, 40, 60);
            return;
          }

          let offLine = clamp(1.8 + (36 - distBall) * 0.32, 1.2, 11);
          if (ball.mode === 'loose' && distBall < 20) offLine = Math.max(offLine, 9);

          entry.tx = clamp(goalX + ux * offLine, 3, 97);
          entry.ty = clamp(50 + uy * offLine * 1.15, 38, 62);
          return;
        }

        if (entry === goalScript?.scorer) {
          entry.tx = d > 0 ? 86 : 14;
          entry.ty = 50;
          return;
        }

        if (entry === carrier && (!goalScript || goalScript.phase === 'run')) {
          /* Dribble : choisir la direction qui offre le plus d'espace vers le but */
          const oppSide = entry.side === 'home' ? 'away' : 'home';
          let bestY = entry.y;
          let bestScore = -1e9;
          [-9, -4.5, 0, 4.5, 9].forEach(offset => {
            const ny = clamp(entry.y + offset, 10, 90);
            const nx = clamp(entry.x + d * 7, 8, 92);
            let space = 14;
            bySide[oppSide].forEach(opp => {
              const dd = Math.hypot(opp.x - nx, opp.y - ny);
              if (dd < space) space = dd;
            });
            const angle = 1 - Math.abs(ny - 50) / 65;
            const score = space * 0.9 + angle * 6;
            if (score > bestScore) { bestScore = score; bestY = ny; }
          });
          entry.tx = clamp(entry.x + d * 7, 8, 92);
          entry.ty = bestY;
          return;
        }

        if (attacking) {
          if (support.includes(entry)) {
            entry.tx = clamp(carrier.x - d * 5, 6, 94);
            entry.ty = clamp(carrier.y + (entry.baseY >= 50 ? 8 : -8), 6, 94);
            return;
          }
          const counter = transitionSide === entry.side && performance.now() < transitionUntil;
          if (entry.cat === 'ATT') {
            const runTo = Math.min(ballProg + (counter ? 24 : 14), offsideLine + 1);
            entry.tx = clamp(xFromProg(Math.max(ballProg - 2, runTo), entry.side), 6, 94);
            entry.ty = clamp(entry.baseY + (ball.y - 50) * 0.12, 10, 90);
          } else if (entry.cat === 'MIL') {
            entry.tx = clamp(xFromProg(Math.max(18, ballProg - 8), entry.side), 6, 94);
            entry.ty = clamp(entry.baseY + (ball.y - 50) * 0.25, 8, 92);
          } else {
            entry.tx = clamp(xFromProg(Math.max(10, ballProg - 24), entry.side), 5, 95);
            entry.ty = clamp(entry.baseY + (ball.y - 50) * 0.3, 6, 94);
          }

          /* Démarquage : on s'écarte du marqueur le plus proche */
          const marker = nearestOf(entry, defSide);
          if (marker.d < 5 && marker.entry) {
            entry.ty = clamp(entry.ty + (entry.y >= marker.entry.y ? 1 : -1) * 6, 6, 94);
            entry.tx = clamp(entry.tx + d * 3, 5, 95);
          }
          return;
        }

        if (entry === presser) {
          entry.tx = clamp(ball.x - d * 1.8, 4, 96);
          entry.ty = clamp(ball.y, 6, 94);
          return;
        }

        if (entry === cover && presser) {
          entry.tx = clamp(presser.x - d * 4.5, 4, 96);
          entry.ty = clamp(presser.y + (presser.y - 50) * 0.2, 6, 94);
          return;
        }

        const mark = marks.get(entry);
        if (mark) {
          entry.tx = clamp(mark.x - d * 2.2, 5, 95);
          entry.ty = clamp(mark.y + (mark.y - 50) * 0.06, 6, 94);
          return;
        }

        entry.tx = clamp(xFromProg(Math.max(8, ballProgDef - 12), entry.side), 5, 95);
        entry.ty = clamp(entry.baseY + (ball.y - 50) * 0.3, 6, 94);
      });
    };

    const moveEntries = (dt) => {
      entries.forEach(entry => {
        if (goalScript && goalScript.phase === 'celebrate' && entry === goalScript.scorer) return;
        const counter = transitionSide === entry.side && performance.now() < transitionUntil;
        let baseSpeed = entry.speed + (entry === carrier ? 3.5 : 0) + (counter && entry.cat === 'ATT' ? 3 : 0);
        if (entry.cat === 'GK' && ball.mode === 'shot' && ball.side !== entry.side) baseSpeed = 22;
        const speed = goalScript && entry === goalScript.scorer ? 20 : baseSpeed;
        let dx = entry.tx - entry.x;
        let dy = entry.ty - entry.y;
        const length = Math.hypot(dx, dy) || 1;

        let desiredVx = (dx / length) * speed;
        let desiredVy = (dy / length) * speed;
        if (length < 0.5) { desiredVx = 0; desiredVy = 0; }

        const blend = Math.min(1, dt * 9);
        entry.vx += (desiredVx - entry.vx) * blend;
        entry.vy += (desiredVy - entry.vy) * blend;
        entry.x = clamp(entry.x + entry.vx * dt, 4, 96);
        entry.y = clamp(entry.y + entry.vy * dt, 5, 95);
      });

      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          const a = entries[i], b = entries[j];
          if (a.side !== b.side) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 0 && d < 3.2) {
            const push = (3.2 - d) * 0.12;
            a.x = clamp(a.x - (dx / d) * push, 4, 96);
            a.y = clamp(a.y - (dy / d) * push, 5, 95);
            b.x = clamp(b.x + (dx / d) * push, 4, 96);
            b.y = clamp(b.y + (dy / d) * push, 5, 95);
          }
        }
      }
    };

    /* ── Ballon : porté, passe, tir, ballon libre ─────────── */
    const updateBall = (dt) => {
      if (ball.mode === 'carried') {
        if (!carrier) setCarrier(bySide[possession][0]);
        if (carrier) {
          ball.x = carrier.x + dirOf(carrier.side) * 1.7;
          ball.y = carrier.y + 0.9;
        }
        return;
      }

      if (ball.mode === 'hold') return;

      if (ball.mode === 'recover') {
        const keeper = ball.receiver;
        if (!keeper) { ball.mode = 'loose'; return; }
        const dx = keeper.x - ball.x;
        const dy = keeper.y - ball.y;
        const len = Math.hypot(dx, dy);
        if (len < 1.6) { setCarrier(keeper); return; }
        const step = Math.min(len, 36 * dt);
        ball.x += (dx / len) * step;
        ball.y += (dy / len) * step;
        return;
      }

      if (ball.mode === 'duel') {
        if (!ball.duel) { ball.mode = 'loose'; return; }
        ball.duel.t += dt;
        if (ball.duel.t < 0.4) return;

        const { attacker, defender, side } = ball.duel;
        const heightOf = entry => (entry && entry.player && entry.player.height) || 180;
        const scoreOf = entry => heightOf(entry) * 0.09 + ((entry && entry.player && entry.player.overall) || 65) * 0.55 + Math.random() * 9;
        const attackScore = scoreOf(attacker);
        const defenceScore = defender ? scoreOf(defender) : -1;
        ball.duel = null;

        if (attackScore >= defenceScore) {
          ticker('Tête de ' + attacker.dot.dataset.name + ' !');
          ball.mode = 'shot';
          ball.shot = true;
          ball.side = side;
          ball.header = true;
          ball.x = attacker.x;
          ball.y = attacker.y;
          const d = dirOf(side);
          ball.tx = d > 0 ? 104 : -4;
          ball.ty = 50 + (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 7);
          ballEl.classList.add('is-shot');
        } else {
          const d = dirOf(defender.side);
          looseBall(defender.x, defender.y, d * (14 + Math.random() * 8), (Math.random() - 0.5) * 12);
          ticker('Dégagement de la tête de ' + defender.dot.dataset.name + ' !');
        }
        return;
      }

      if (ball.mode === 'loose') {
        ball.x = clamp(ball.x + ball.vx * dt, 2, 98);
        ball.y = clamp(ball.y + ball.vy * dt, 2, 98);
        ball.vx *= 0.965;
        ball.vy *= 0.965;
        let nearest = null, nearestD = 1e9;
        entries.forEach(entry => {
          const d = dist(entry, ball);
          if (d < nearestD) { nearestD = d; nearest = entry; }
        });
        if (nearest && nearestD < 1.6) {
          setCarrier(nearest);
          ticker(nearest.dot.dataset.name + ' récupère le ballon.');
        }
        return;
      }

      if (ball.mode !== 'shot' && (ball.x < 0.5 || ball.x > 99.5 || ball.y < 1 || ball.y > 99)) {
        const last = ball.lastTouch || (possession === 'home' ? 'away' : 'home');
        if (ball.y < 1 || ball.y > 99) {
          startRestart('throw', last === 'home' ? 'away' : 'home', ball.x, ball.y < 50 ? 2 : 98);
        } else {
          const attackSide = ball.x > 50 ? 'home' : 'away';
          if (last === attackSide) startRestart('goalkick', attackSide === 'home' ? 'away' : 'home', ball.x, ball.y);
          else startRestart('corner', attackSide, ball.x, ball.y);
        }
        return;
      }

      if (ball.mode === 'pass') {
        const target = ball.receiver;
        if (!target) { ball.mode = 'loose'; return; }
        ball.tx = clamp(target.x + (ball.lead || 0), 2, 98);
        ball.ty = clamp(target.y + (ball.lead ? 1.5 : 0), 2, 98);
        const dx = ball.tx - ball.x, dy = ball.ty - ball.y;
        const length = Math.hypot(dx, dy);
        if (length < 2.2) {
          if (ball.cross) {
            const defender = nearestOf(target, target.side === 'home' ? 'away' : 'home').entry;
            ball.mode = 'duel';
            ball.x = target.x;
            ball.y = target.y;
            ball.duel = { t: 0, attacker: target, defender, side: target.side };
            ball.cross = false;
            target.dot.classList.add('is-jump');
            if (defender) defender.dot.classList.add('is-jump');
            setTimeout(() => {
              target.dot.classList.remove('is-jump');
              if (defender) defender.dot.classList.remove('is-jump');
            }, 520);
            ticker('Duel aérien : ' + target.dot.dataset.name + ' contre ' + (defender ? defender.dot.dataset.name : 'la défense') + ' !');
            return;
          }
          if (ball.lead) {
            const leadDist = Math.hypot(ball.x - target.x, ball.y - target.y);
            if (leadDist < 6) {
              const receiveDir = dirOf(target.side);
              ball.x = target.x + receiveDir * 1.7;
              ball.y = target.y + 0.9;
              setCarrier(target);
            } else {
              looseBall(ball.x, ball.y, 2, (Math.random() - 0.5) * 6);
              ticker('Ballon dans la profondeur, ' + target.dot.dataset.name + ' n\'a pas suivi.');
            }
            ball.lead = 0;
            return;
          }
          const receiveDir = dirOf(target.side);
          ball.x = target.x + receiveDir * 1.7;
          ball.y = target.y + 0.9;
          setCarrier(target);
          return;
        }

        const step = Math.min(length, (ball.cross ? 40 : 55) * dt);
        ball.x += (dx / length) * step;
        ball.y += (dy / length) * step;

        let thief = null, thiefD = 1e9;
        entries.forEach(entry => {
          if (entry.side === target.side) return;
          const d = dist(entry, ball);
          if (d < thiefD) { thiefD = d; thief = entry; }
        });
        if (thief && thiefD < 1.5 && Math.random() < dt * 2.2) {
          looseBall(ball.x, ball.y, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
          ticker(thief.dot.dataset.name + ' intercepte !');
        }
        return;
      }

      if (ball.mode === 'shot') {
        const dx = ball.tx - ball.x, dy = ball.ty - ball.y;
        const length = Math.hypot(dx, dy) || 1;
        const step = Math.min(length, 74 * dt);
        ball.x += (dx / length) * step;
        ball.y += (dy / length) * step;

        const defending = ball.side === 'home' ? 'away' : 'home';
        const keeper = gkOf(defending);
        const line = ball.side === 'home' ? 98 : 2;

        if ((ball.side === 'home' && ball.x >= line) || (ball.side === 'away' && ball.x <= line)) {
          if (goalScript && goalScript.phase === 'shot') return;
          const saved = Math.abs(ball.y - keeper.y) < 5.5;
          keeper.dot.classList.add('is-save');
          setTimeout(() => keeper.dot.classList.remove('is-save'), 620);
          if (saved && Math.random() < 0.4) {
            ticker('Parade du gardien, corner !');
            startRestart('corner', ball.side, ball.x, ball.y, 1.0);
            return;
          }
          possession = defending;
          ball.mode = 'recover';
          ball.receiver = keeper;
          ball.shot = false;
          ball.side = null;
          ticker(saved ? 'Arrêt du gardien !' : 'Le gardien relance.');
        }
        return;
      }
    };

    /* ── Décisions : passes, tirs, tacles ─────────────────── */
    let decideTimer = 0;

    const decide = () => {
      if (!carrier) return;
      const d = dirOf(carrier.side);
      const oppSide = carrier.side === 'home' ? 'away' : 'home';
      const progress = progOf(carrier.x, carrier.side);
      const goal = { x: d > 0 ? 100 : 0, y: 50 };

      /* Joueur excentré dans le dernier tiers : centre régulier */
      if (Math.abs(carrier.y - 50) > 22 && progress > 62 && Math.random() < 0.55) {
        const target = crossTarget(carrier.side, carrier);
        if (target) {
          ticker(carrier.dot.dataset.name + ' centre vers ' + target.dot.dataset.name + ' !');
          passTo(target, true);
          return;
        }
      }
      const keeper = gkOf(oppSide);

      /* Score de tir : distance, angle, joueurs sur la trajectoire */
      const distGoal = Math.hypot(goal.x - carrier.x, (50 - carrier.y) * 0.55);
      const angle = 1 - Math.min(0.75, Math.abs(carrier.y - 50) / 70);
      let blockers = 0;
      bySide[oppSide].forEach(opp => {
        if (opp.cat === 'GK') return;
        const t = ((opp.x - carrier.x) * d) / Math.max(1, Math.abs(goal.x - carrier.x));
        if (t > 0.05 && t < 0.95) {
          const lineY = carrier.y + (50 - carrier.y) * t;
          if (Math.abs(opp.y - lineY) < 4.5) blockers += 1;
        }
      });
      let shootScore = Math.max(0, 56 - distGoal * 2.0) * angle * (blockers > 0 ? 0.22 : 1);
      if (performance.now() < comboUntil) shootScore += 5;
      if (progress >= 84) shootScore += 20;
      shootScore *= Math.abs(carrier.y - keeper.y) > 7 ? 1.2 : 0.85;

      /* Score de passe : progression, démarquage, couloir libre */
      let bestPass = null, bestPassScore = 0;
      bySide[carrier.side].forEach(mate => {
        if (mate === carrier || mate.cat === 'GK') return;
        const mateProgress = progOf(mate.x, carrier.side);
        const forward = mateProgress - progress;
        if (forward < -6) return;
        if (progress >= 84 && forward < 3) return;

        const openness = Math.min(distToNearestOpponent(mate, oppSide), 14);
        const lane = laneClearance(carrier, mate, oppSide);
        const range = dist(carrier, mate);
        let score = 8 + forward * 1.25 + openness * 1.15 + lane * 1.15 - Math.abs(range - 16) * 0.45;

        const mateOnside = progOf(mate.x, mate.side) <= offsideLineOf(oppSide) + 1;
        const throughBall = mate.cat === 'ATT' && mateOnside && openness > 6 && forward > 8;
        if (throughBall) score += 6;
        const carrierPressure = nearestOf(carrier, oppSide).d;
        if (carrierPressure < 6) score += 7;
        if (lastPass && lastPass.from === mate && performance.now() - lastPass.time < 2200) score += 8;
        if (transitionSide === carrier.side && performance.now() < transitionUntil) score += forward * 0.5;

        const wide = Math.abs(carrier.y - 50) > 22;
        const central = Math.abs(mate.y - 50) < 16;
        if (wide && progress > 68 && central && forward > 4) score += 9;

        if (score > bestPassScore) { bestPassScore = score; bestPass = mate; }
      });

      /* Score de dribble : espace devant soi */
      const space = spaceAhead(carrier, d);
      const dribbleScore = 4 + space * 0.4 + (progress > 65 ? 2 : 0);

      const options = [
        { type: 'shoot', score: shootScore + Math.random() * 3 },
        { type: 'pass', score: bestPassScore + Math.random() * 3, target: bestPass },
        { type: 'dribble', score: dribbleScore + Math.random() * 3 }
      ].sort((a, b) => b.score - a.score);

      const best = options[0];
      if (best.type === 'shoot' && shootScore >= 10) {
        shoot(carrier.side, false);
        ticker(carrier.dot.dataset.name + (progress >= 84 ? ' tire dans la surface !' : ' tente sa chance !'));
        return;
      }
      if (best.type === 'pass' && best.target && bestPassScore >= 10) {
        const wide = Math.abs(carrier.y - 50) > 22;
        const inBox = Math.abs(best.target.y - 50) < 18 && progOf(best.target.x, best.target.side) > 76;
        if (wide && inBox && progress > 66) {
          ticker(carrier.dot.dataset.name + ' centre vers ' + best.target.dot.dataset.name + ' !');
          passTo(best.target, true);
        } else {
          const mateProgress = progOf(best.target.x, best.target.side);
          const deep = best.target.cat === 'ATT'
            && mateProgress > progress + 8
            && distToNearestOpponent(best.target, oppSide) > 6;
          if (deep) {
            ticker(carrier.dot.dataset.name + ' lance ' + best.target.dot.dataset.name + ' en profondeur !');
            passTo(best.target, false, true);
          } else {
            ticker(carrier.dot.dataset.name + ' sert ' + best.target.dot.dataset.name + '.');
            passTo(best.target);
          }
        }
        return;
      }
      decideTimer = 0;
    };

    const decisions = (dt) => {
      if (!carrier) return;

      const pressure = nearestOf(carrier, carrier.side === 'home' ? 'away' : 'home');
      if (pressure.d < 1.9 && pressure.entry && Math.random() < dt * 0.9) {
        if (Math.random() < 0.45) {
          const fouled = carrier;
          startRestart('freekick', fouled.side, fouled.x, fouled.y, 0.8);
          ticker('Faute sur ' + fouled.dot.dataset.name + ' ! Coup franc.');
        } else {
          looseBall(carrier.x, carrier.y, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
          ball.lastTouch = pressure.entry.side;
          ticker(pressure.entry.dot.dataset.name + ' tacle et récupère !');
        }
        return;
      }

      if (carrier.cat === 'GK') {
        decideTimer += dt;
        if (decideTimer > 0.45) {
          decideTimer = 0;
          const oppSide = carrier.side === 'home' ? 'away' : 'home';
          const pressHigh = bySide[oppSide].filter(e => progOf(e.x, oppSide) < 55).length >= 3;
          if (pressHigh) {
            const long = mostAdvanced(carrier.side, carrier);
            if (long) passTo(long);
          } else {
            const short = choosePass(carrier, true) || choosePass(carrier);
            if (short) passTo(short);
          }
        }
        return;
      }

      decideTimer += dt;
      if (decideTimer >= 0.22) {
        decideTimer = 0;
        decide();
      }
    };

    /* ── Séquence de but ─────────────────────────────────── */
    const stepGoal = (dt) => {
      goalScript.t += dt;
      const d = dirOf(goalScript.event.side);

      if (goalScript.phase === 'run') {
        const scorer = goalScript.scorer;
        if (scorer) {
          ball.x = scorer.x + d * 1.7;
          ball.y = scorer.y + 0.9;
          const progress = d > 0 ? scorer.x : 100 - scorer.x;
          if (progress >= 82 || goalScript.t > 2.2) {
            goalScript.phase = 'shot';
            goalScript.shotT = 0;
            shoot(goalScript.event.side, true);
            ticker(goalScript.event.playerName + ' frappe au but !');
          }
        }
        return;
      }

      if (goalScript.phase === 'shot') {
        const dx = ball.tx - ball.x, dy = ball.ty - ball.y;
        const length = Math.hypot(dx, dy) || 1;
        const step = Math.min(length, 92 * dt);
        ball.x += (dx / length) * step;
        ball.y += (dy / length) * step;
        goalScript.shotT = (goalScript.shotT || 0) + dt;
        if ((d > 0 && ball.x >= 97) || (d < 0 && ball.x <= 3) || goalScript.shotT > 1.0) scoreGoal();
        return;
      }

      if (goalScript.phase === 'celebrate' && goalScript.t > 1.2) { endGoal(); return; }
      if (goalScript && goalScript.t > 9) {
        if (goalScript.phase === 'celebrate') endGoal();
        else scoreGoal();
      }
    };

    /* ── Boucle ───────────────────────────────────────────── */
    const frame = () => {
      if (!liveRaf) return;
      const now = performance.now();
      const dt = Math.min(0.06, (now - lastFrame) / 1000 || 0.016);
      lastFrame = now;

      if (!pausedHalf && kickoffSeq) {
        kickoffSeq.t += dt;
        const d = dirOf(kickoffSeq.side);

        if (kickoffSeq.phase === 'wait') {
          if (kickoffSeq.t > 0.9) {
            kickoffSeq.phase = 'pass';
            kickoffSeq.t = 0;
            ball.mode = 'pass';
            ball.receiver = kickoffSeq.receiver;
            ball.x = kickoffSeq.taker.x + d * 1.4;
            ball.y = kickoffSeq.taker.y;
            ball.lastTouch = kickoffSeq.side;
            ticker('Coup d\'envoi !');
          }
        } else if (kickoffSeq.phase === 'pass') {
          const target = kickoffSeq.receiver;
          const dx = target.x - ball.x;
          const dy = target.y - ball.y;
          const len = Math.hypot(dx, dy);
          if (len < 2) {
            ball.x = target.x + d * 1.7;
            ball.y = target.y + 0.9;
            setCarrier(target);
            kickoffSeq.phase = 'done';
            kickoffSeq.t = 0;
          } else {
            const step = Math.min(len, 48 * dt);
            ball.x += (dx / len) * step;
            ball.y += (dy / len) * step;
          }
        } else if (kickoffSeq.phase === 'done' && kickoffSeq.t > 0.45) {
          kickoffSeq = null;
          if (!pausedHalf && !matchTimer) matchTimer = setInterval(tick, SPEED);
        }

        entries.forEach(entry => {
          entry.dot.style.left = entry.x + '%';
          entry.dot.style.top = entry.y + '%';
        });
        ballEl.style.left = ball.x + '%';
        ballEl.style.top = ball.y + '%';
      } else if (!pausedHalf && restart) {
        restart.timer -= dt;
        ball.mode = 'hold';
        ball.x = restart.x;
        ball.y = restart.y;
        updateTargets(dt);
        moveEntries(dt);
        ballEl.style.left = ball.x + '%';
        ballEl.style.top = ball.y + '%';
        entries.forEach(entry => { entry.dot.style.left = entry.x + '%'; entry.dot.style.top = entry.y + '%'; });
        if (restart.timer <= 0) executeRestart();
      } else if (!pausedHalf) {
        stats.possession[possession] += dt;
        if (now - lastPosUpdate > 350) {
          lastPosUpdate = now;
          const total = stats.possession.home + stats.possession.away || 1;
          const homePct = Math.round(stats.possession.home / total * 100);
          const posHome = $('#live-pos-home');
          const posAway = $('#live-pos-away');
          if (posHome) posHome.style.width = homePct + '%';
          if (posAway) posAway.style.width = (100 - homePct) + '%';
        }
        updateTargets(dt);
        moveEntries(dt);
        if (goalScript) stepGoal(dt);
        else { updateBall(dt); decisions(dt); }
        draw();
      }
    };

    /* ── Horloge et faits ─────────────────────────────────── */
    const events = result.events.slice().sort((a, b) => a.min - b.min);
    let idx = 0, minute = 0, htDone = false, htHome = 0, htAway = 0;

    const applyUntil = (target, instant) => {
      while (idx < events.length && events[idx].min <= target) {
        const e = events[idx++];
        if (e.type === 'goal') {
          if (instant) { sh += e.side === 'home' ? 1 : 0; sa += e.side === 'away' ? 1 : 0; continue; }
          startGoal(e);
        } else if (e.type === 'yellow') $('#live-ticker').textContent = e.min + "' · Carton jaune — " + e.playerName;
        else if (e.type === 'red') $('#live-ticker').textContent = e.min + "' · Carton rouge — " + e.playerName;
        else $('#live-ticker').textContent = e.min + "' · Blessure — " + e.playerName;
      }
    };

    const stopTimers = () => {
      if (matchTimer) { clearInterval(matchTimer); matchTimer = null; }
      if (matchHalfTimer) { clearTimeout(matchHalfTimer); matchHalfTimer = null; }
      if (liveFlashTimer) { clearTimeout(liveFlashTimer); liveFlashTimer = null; }
    };

    const finish = () => {
      pendingHalf = false;
      pendingEnd = false;
      whistleSide = null;
      stopTimers();
      if (liveRaf) { clearInterval(liveRaf); liveRaf = null; }
      goalScript = null;
      restart = null;
      kickoffSeq = null;
      minute = 90;
      sh = result.hg;
      sa = result.ag;
      $('#live-home').textContent = sh;
      $('#live-away').textContent = sa;
      $('#live-clock').textContent = "90'";
      $('#live-phase').textContent = 'Terminé';
      $('#live-phase').className = 'live-phase is-over';
      $('#live-halftime').classList.add('hidden');
      $('#live-flash').classList.add('hidden');

      const userHome = res.userHome;
      const gf = userHome ? result.hg : result.ag;
      const ga = userHome ? result.ag : result.hg;
      const outcome = gf > ga ? 'Victoire' : gf === ga ? 'Match nul' : 'Défaite';
      const summary = $('#live-summary');
      stats.shots.home = Math.max(stats.shots.home, result.hg);
      stats.shots.away = Math.max(stats.shots.away, result.ag);
      const totalPos = stats.possession.home + stats.possession.away || 1;
      const userPos = Math.round(stats.possession[userHome ? 'home' : 'away'] / totalPos * 100);
      summary.innerHTML = '<b>' + outcome + ' ' + gf + ' - ' + ga + '</b>' +
        '<span>Mi-temps ' + htHome + ' : ' + htAway + '</span>' +
        '<span>Tirs ' + stats.shots.home + ' - ' + stats.shots.away + ' · Possession ' + userPos + ' %</span>';
      summary.classList.remove('hidden');

      /* Notes des joueurs */
      const userSide = userHome ? 'home' : 'away';
      const lineup = (userSide === 'home' ? result.homeLineup : result.awayLineup) || [];
      const goalsBy = {};
      const assistsBy = {};
      const cardsBy = {};
      result.events.forEach(event => {
        if (event.type === 'goal' && event.playerId) goalsBy[event.playerId] = (goalsBy[event.playerId] || 0) + 1;
        if (event.type === 'goal' && event.assistName) assistsBy[event.assistName] = (assistsBy[event.assistName] || 0) + 1;
        if (event.playerId && (event.type === 'yellow' || event.type === 'red')) cardsBy[event.playerId] = (cardsBy[event.playerId] || 0) + 1;
      });
      const notes = lineup.filter(Boolean).map(player => {
        let note = 6.1;
        note += 1.1 * (goalsBy[player.id] || 0);
        note += 0.6 * (assistsBy[player.name] || 0);
        note -= 0.4 * (cardsBy[player.id] || 0);
        note += gf > ga ? 0.4 : gf === ga ? 0.15 : -0.2;
        note += Math.random() * 0.5 - 0.25;
        return { name: player.name, note: Math.max(4, Math.min(10, note)) };
      }).sort((a, b) => b.note - a.note);

      const ratings = $('#live-ratings');
      if (ratings && notes.length) {
        const best = notes[0];
        ratings.innerHTML = '<p class="live-ratings__title">Notes · Homme du match : ' + esc(best.name) + ' (' + (Math.round(best.note * 10) / 10).toFixed(1) + ')</p><div class="live-ratings__grid">' +
          notes.map(item => '<span class="live-rating"><b>' + (Math.round(item.note * 10) / 10).toFixed(1) + '</b>' + esc(item.name) + '</span>').join('') +
        '</div>';
        ratings.classList.remove('hidden');
      }

      $('#live-skip').classList.add('hidden');
      $('#live-continue').classList.remove('hidden');
      renderHeader();
    };

    let pendingHalf = false;
    let pendingEnd = false;
    let whistleWait = 0;
    let whistleSide = null;

    const canWhistle = () => {
      /* jamais pendant un geste : tir, passe, duel, engagement */
      if (goalScript || kickoffSeq) return false;
      if (ball.mode === 'shot' || ball.mode === 'pass' || ball.mode === 'duel') return false;

      /* ballon mort : sortie, corner, touche, coup franc, gardien qui a le ballon */
      if (restart) return true;
      if (ball.mode === 'recover') return true;

      /* changement de possession : fin naturelle de l'action */
      if (whistleSide && possession !== whistleSide) return true;

      /* balle encore vivante dans le camp adverse : on attend */
      return false;
    };

    const doHalfTime = () => {
      pendingHalf = false;
      pendingEnd = false;
      whistleWait = 0;
      whistleSide = null;
      htDone = true;
      htHome = sh; htAway = sa;
      if (matchTimer) { clearInterval(matchTimer); matchTimer = null; }
      pausedHalf = true;
      $('#live-phase').textContent = 'Mi-temps';
      $('#live-phase').className = 'live-phase is-half';
      $('#live-ht').textContent = sh + ' : ' + sa;
      $('#live-halftime').classList.remove('hidden');

      matchHalfTimer = setTimeout(() => {
        matchHalfTimer = null;
        if ($('#live-pitch').classList.contains('hidden')) return;
        pausedHalf = false;
        lastFrame = performance.now();
        $('#live-halftime').classList.add('hidden');
        $('#live-phase').textContent = '2<sup>e</sup> mi-temps';
        $('#live-phase').className = 'live-phase';
        kickoff(firstKickoff === 'home' ? 'away' : 'home');
      }, HALF_PAUSE);
    };

    const tick = () => {
      if (pendingHalf || pendingEnd) {
        whistleWait += SPEED / 1000;
        if (canWhistle() || whistleWait > 6) {
          if (pendingHalf) doHalfTime();
          else finish();
        }
        return;
      }

      if (minute >= 90) { pendingEnd = true; whistleWait = 0; whistleSide = possession; return; }

      minute += 1;
      $('#live-clock').textContent = minute + "'";
      applyUntil(minute, false);
      if (goalScript) return;

      if (minute >= 45 && !htDone) {
        pendingHalf = true;
        whistleWait = 0;
        whistleSide = possession;
        return;
      }
    };

    $('#live-skip').onclick = finish;
    $('#live-continue').onclick = closeLive;
    $('#live-close').onclick = closeLive;

    firstKickoff = Math.random() < 0.5 ? 'home' : 'away';
    kickoff(firstKickoff);
    lastFrame = performance.now();
    liveRaf = setInterval(frame, 45);
  }

  function closeLive() {
    if (matchTimer) { clearInterval(matchTimer); matchTimer = null; }
    if (liveRaf) { clearInterval(liveRaf); liveRaf = null; }
    if (matchHalfTimer) { clearTimeout(matchHalfTimer); matchHalfTimer = null; }
    if (liveMoveTimer) { clearInterval(liveMoveTimer); liveMoveTimer = null; }
    if (liveFlashTimer) { clearTimeout(liveFlashTimer); liveFlashTimer = null; }
    if (liveGoalTimer) { clearTimeout(liveGoalTimer); liveGoalTimer = null; }
    const overlay = $('#live-pitch');
    if (overlay) overlay.classList.add('hidden');
    document.body.classList.remove('live-open');
    renderCurrent();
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
    list.innerHTML = countriesOf().map(country => {
      const active = country.name === selectedCountry;
      return '<button type="button" data-country="' + esc(country.name) + '" title="' + esc(country.name) + '" class="start-choice ' + (active ? 'start-choice--active' : '') + ' relative aspect-square rounded-md p-1 flex flex-col items-center justify-center gap-0.5 text-center transition overflow-hidden">' +
        '<span class="inline-flex items-center justify-center overflow-hidden rounded-[3px] border border-black/10 shadow-sm bg-white">' + flagSVG(country.code) + '</span>' +
        '<span class="block text-[8px] font-semibold leading-[1.05] break-words px-0.5">' + esc(country.name) + '</span>' +
        '<span class="block text-[7px] leading-none ' + (active ? 'text-slate-300' : 'text-slate-500') + '">' + country.leagues.length + ' division' + (country.leagues.length > 1 ? 's' : '') + '</span>' +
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
        '<span class="w-7 h-7 rounded-lg grid place-items-center text-[9px] font-bold ' + (active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600') + '">' + (league.division === 1 ? 'D1' : 'D2') + '</span>' +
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
        '<p class="text-[9.5px] text-slate-500 mt-3">Manager : <b class="text-slate-700">' + esc(name) + '</b> · Saison 2026-2027 · ' + (league ? league.clubs.length : 0) + ' clubs</p>' +
      '</div>';
  }

  function kickoff() {
    const name = ($('#manager-name').value || '').trim() || 'Alex Moreau';
    if (!selectedClubId) { showStartError('Choisissez un club.'); return; }
    D.setActiveLeague(selectedLeagueId);
    state = E.newGame(name, selectedClubId, selectedLeagueId);
    E.save(state);
    startGame();
    toast('Bienvenue, ' + state.manager + ' ! La saison commence.');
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
    document.addEventListener('click', (e) => {
      const modalClose = e.target.closest('[data-action="modal-close"]');
      if (modalClose) { hideModal('player-modal'); return; }
      const newsClose = e.target.closest('[data-action="news-close"]');
      if (newsClose) { hideModal('news-modal'); return; }

      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        const action = actionEl.dataset.action;
        switch (action) {
          case 'nav': showView(actionEl.dataset.view); return;
          case 'news-open': openNews(); return;
          case 'open-player': openPlayer(actionEl.dataset.pid, actionEl.dataset.context); return;
          case 'slot-open': openSlotPicker(Number(actionEl.dataset.slot)); return;
          case 'assign-player': assignSlot(Number(actionEl.dataset.slot), actionEl.dataset.pid); return;
          case 'auto-lineup':
            state.lineup = E.autoLineup(state); save(); renderCurrent(); toast('Composition automatique appliquée.'); return;
          case 'set-formation':
            state.tactics.formation = actionEl.dataset.formation;
            state.lineup = E.autoLineup(state); save(); renderCurrent(); toast('Système : ' + state.tactics.formation); return;
          case 'set-mentality':
            state.tactics.mentality = actionEl.dataset.mentality; save(); renderCurrent(); return;
          case 'squad-filter': squadFilter = actionEl.dataset.filter; renderCurrent(); return;
          case 'toggle-calendar': showAllCalendar = !showAllCalendar; renderCurrent(); return;
          case 'play-match': playMatch(); return;
          case 'buy-player': {
            const res = E.buyPlayer(state, actionEl.dataset.pid);
            if (res.error) toast(res.error, 'error');
            else { hideModal('player-modal'); renderCurrent(); toast(res.player.name + ' rejoint le club pour ' + money(res.price) + '.'); }
            return;
          }
          case 'sell-player': {
            const p = E.playerById(state, actionEl.dataset.pid);
            if (!p) return;
            const price = Math.round(p.value * 0.78 / 10000) * 10000;
            if (!window.confirm('Vendre ' + p.name + ' pour ' + money(price) + ' ?')) return;
            const res = E.sellPlayer(state, p.id);
            if (res.error) toast(res.error, 'error');
            else { hideModal('player-modal'); renderCurrent(); toast('Vente de ' + p.name + ' : ' + money(res.price) + '.'); }
            return;
          }
          case 'refresh-market':
            state.market = E.generateMarket(state); save(); renderCurrent(); toast('Le marché a été actualisé.'); return;
          case 'train': {
            const res = E.doTraining(state);
            if (res.error) toast(res.error, 'warn');
            else { save(); renderCurrent(); toast('Séance terminée : ' + res.improved + ' joueur(s) en progrès.'); }
            return;
          }
          case 'set-training-focus': state.training.focus = actionEl.dataset.focus; save(); renderCurrent(); return;
          case 'set-training-intensity': state.training.intensity = actionEl.dataset.intensity; save(); renderCurrent(); return;
          case 'upgrade': {
            const res = E.upgradeFacility(state, actionEl.dataset.facility);
            if (res.error) toast(res.error, 'error');
            else { save(); renderCurrent(); toast('Travaux terminés (' + money(res.cost) + ').'); }
            return;
          }
          case 'new-season':
            E.newSeason(state); E.save(state); renderCurrent(); toast('Nouvelle saison lancée !'); return;
          case 'save-now': save(); toast('Partie sauvegardée.'); return;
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
            if (window.confirm('Effacer cette carrière et repartir de zéro ?')) {
              E.clearSave(); state = null; selectedClubId = null; selectedCountry = '';
              selectedLeagueId = (D.LEAGUES.find(l => l.id === 'fr') || D.LEAGUES[0] || {}).id || 'fr';
              $('#app-header').classList.add('hidden');
              const nav = $('#bottom-nav'); nav.classList.add('hidden'); nav.classList.remove('flex');
              $('#start-screen').classList.remove('hidden');
              document.body.dataset.background = '';
              $('#manager-name').value = 'Alex Moreau';
              showStartStep(1);
              window.scrollTo(0, 0);
            }
            return;
          case 'match-close':
            closeLive();
            return;
        }
      }

      const viewBtn = e.target.closest('[data-view]');
      if (viewBtn && !actionEl) { showView(viewBtn.dataset.view); }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!$('#live-pitch').classList.contains('hidden')) {
        closeLive();
      } else if (!$('#player-modal').classList.contains('hidden')) hideModal('player-modal');
      else if (!$('#news-modal').classList.contains('hidden')) hideModal('news-modal');
    });
  }

  /* ── Démarrage ──────────────────────────────────────────── */
  function boot() {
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
      return;
    }

    // Mode démonstration : ?demo=1 (facultatif, sans sauvegarde existante).
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      const wantedClub = params.get('club');
      const anyClub = D.LEAGUES.reduce((found, l) => found || l.clubs.find(c => c.id === wantedClub), null);
      const club = anyClub || D.CLUBS[0];
      selectedLeagueId = club.leagueId || selectedLeagueId;
      state = E.newGame('Alex Moreau', club.id, selectedLeagueId);
      E.save(state);
      startGame();
      return;
    }

    $('#start-screen').classList.remove('hidden');
    showStartStep(1);
    refreshIcons();
  }

  window.EFM.ui = { boot, showView, openPlayer, toast, get state() { return state; } };
})();
