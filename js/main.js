/* ============================================================
   Euro Foot Manager — base v2
   Splash → championnat → manager → club → effectif.
   L'ancien gameplay est archivé dans legacy/.
   ============================================================ */

import { LEAGUES } from './data-leagues.js';
import { generateSquad, squadStrength, squadValue } from './data-squads.js';
import { countryFlagSVG } from './country-flags.js';
import { clearSlot, formatSaveDate, listSlots, migrateLegacySave, readSlot, writeSlot } from './save.js';
import { computeTable, createCareer, fixtureOfRound, isSeasonOver, moneyLabel, playRound, totalRounds, userFixture } from './career.js';

const state = {
  slot: 1,
  country: null,
  leagueId: null,
  manager: '',
  clubId: null,
  squad: []
};

const $ = selector => document.querySelector(selector);

function runSplash() {
  const splash = document.getElementById('studio-splash');
  if (!splash) return;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    splash.classList.add('is-done');
    setTimeout(() => { if (splash.parentElement) splash.remove(); }, 560);
  };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(close, reduce ? 1500 : 4000);
  const skipAt = performance.now() + 600;
  window.addEventListener('pointerdown', () => { if (performance.now() >= skipAt) close(); }, { once: true });
  window.addEventListener('keydown', () => { if (performance.now() >= skipAt) close(); }, { once: true });
}

function shell(content) {
  return `
    <div class="start-bg" aria-hidden="true"></div>
    <div class="efm-topbar">
      <div class="efm-brand">
        <span class="efm-brand__bar"></span>
        <div>
          <p class="efm-brand__title">Euro Foot Manager</p>
          <p class="efm-brand__sub">Football · Gestion</p>
        </div>
      </div>
      <div class="efm-topright">
        <span class="efm-chip"><span aria-hidden="true">🇫🇷</span> Français</span>
        <span class="efm-chip efm-chip--ghost">Se connecter</span>
      </div>
    </div>
    <main class="efm-main">${content}</main>`;
}

function show(html) {
  const screen = $('#start-screen');
  if (!screen) return;
  screen.innerHTML = html;
  screen.classList.remove('hidden');
  screen.scrollTop = 0;
}


/* ── 0. Emplacements de sauvegarde (style Euro Coach) ── */
function stepSlots() {
  migrateLegacySave();
  const slots = listSlots((leagueId, clubId) => {
    const league = LEAGUES.find(l => l.id === leagueId);
    return league ? league.clubs.find(c => c.id === clubId) : null;
  });

  const cards = slots.map(entry => {
    if (entry.empty) {
      return `<div class="start-subpanel rounded-2xl p-4 flex flex-col shrink-0 w-[240px] aspect-square sm:w-auto">
        <div class="flex items-start justify-between gap-2">
          <p class="text-[9px] font-bold uppercase tracking-[.12em] text-slate-900 whitespace-nowrap">Partie ${entry.slot}</p>
          <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">Vide</span>
        </div>
        <div class="flex-1 flex items-center">
          <p class="text-[12px] text-slate-600 leading-relaxed">Aucune partie enregistrée ici.</p>
        </div>
        <button type="button" data-new="${entry.slot}" class="start-primary w-full rounded-lg px-3 py-2.5 text-[11px] font-semibold">Nouvelle partie</button>
      </div>`;
    }
    return `<div class="start-subpanel rounded-2xl p-4 flex flex-col shrink-0 w-[240px] aspect-square sm:w-auto">
      <div class="flex items-start justify-between gap-2">
        <p class="text-[9px] font-bold uppercase tracking-[.12em] text-slate-900 whitespace-nowrap">Partie ${entry.slot}</p>
        <div class="flex items-center gap-1.5">
          <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">Enregistrée</span>
          <button type="button" data-delete="${entry.slot}" class="start-delete" aria-label="Supprimer la partie ${entry.slot}" title="Supprimer">✕</button>
        </div>
      </div>
      <p class="text-[15px] font-semibold text-slate-900 mt-3 truncate">${entry.clubName}</p>
      <p class="text-[11px] text-slate-600 mt-0.5 truncate">${entry.manager} · ${entry.leagueName}</p>
      <p class="text-[10px] text-slate-700 mt-1 truncate">${formatSaveDate(entry.date)}</p>
      <div class="mt-auto space-y-2">
        <button type="button" data-load="${entry.slot}" class="start-primary w-full rounded-lg px-3 py-2.5 text-[11px] font-semibold">Charger</button>
      </div>
    </div>`;
  }).join('');

  show(shell(`
    <p class="efm-eyebrow">Vos parties</p>
    <h1 class="efm-title">Choisissez une partie</h1>
    <p class="efm-sub">Trois parties disponibles, chacune indépendante.</p>
    <div id="start-slots" class="mt-5 flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible">${cards}</div>`));

  document.querySelectorAll('[data-new]').forEach(button => {
    button.addEventListener('click', () => {
      state.slot = Number(button.dataset.new);
      stepCountry();
    });
  });
  document.querySelectorAll('[data-load]').forEach(button => {
    button.addEventListener('click', () => loadCareer(Number(button.dataset.load)));
  });
  document.querySelectorAll('[data-delete]').forEach(button => {
    button.addEventListener('click', () => {
      clearSlot(Number(button.dataset.delete));
      stepSlots();
    });
  });
}



/* ── Tableau de bord de carrière ── */
function persistCareer() {
  if (!state.career) return;
  writeSlot(state.slot, { ...state.career, squad: state.squad });
}

function renderDashboard() {
  const league = LEAGUES.find(l => l.id === state.career.leagueId);
  const club = league ? league.clubs.find(c => c.id === state.career.clubId) : null;
  if (!league || !club) { stepSlots(); return; }
  const table = computeTable(state.career, league);
  const row = table.find(r => r.clubId === club.id) || { points: 0, played: 0 };
  const pos = table.findIndex(r => r.clubId === club.id) + 1;
  const fixture = userFixture(state.career);
  const rival = fixture ? league.clubs.find(c => c.id === (fixture.home === club.id ? fixture.away : fixture.home)) : null;
  const color = LEAGUE_COLORS[league.id] || '#0f172a';
  const over = isSeasonOver(state.career);
  const mini = table.slice(0, 6).map((line, index) => {
    const me = line.clubId === club.id;
    return `<div class="efm-rank ${me ? 'is-me' : ''}"><span>${index + 1}</span><b>${line.name}</b><em>${line.points}</em></div>`;
  }).join('');

  show(shell(`
    ${dockHTML('accueil')}
    <button type="button" class="efm-back" id="efm-back-slots">← Mes parties</button>
    <div class="efm-dash__head" style="--club:${color}">
      <div class="efm-crest" style="background:linear-gradient(140deg, ${color}, #0f172a)">${initialsOf(club.name)}</div>
      <div>
        <p class="efm-eyebrow">${countryFlagSVG(league.code, 12)} ${league.name} · Saison ${state.career.season}</p>
        <h1 class="efm-title">${club.name}</h1>
        <p class="efm-sub">${state.career.manager} · ${club.stadium} · ${state.career.round > totalRounds(state.career) ? 'Saison terminée' : 'Journée ' + state.career.round + ' / ' + totalRounds(state.career)}</p>
      </div>
    </div>

    <div class="efm-stats">
      <div class="efm-stat"><span>Classement</span><b>${pos}${pos === 1 ? 'er' : 'e'}</b></div>
      <div class="efm-stat"><span>Points</span><b>${row.points}</b></div>
      <div class="efm-stat"><span>Matchs</span><b>${row.played}</b></div>
      <div class="efm-stat"><span>Budget</span><b>${moneyLabel(state.career.money)}</b></div>
    </div>

    <div class="efm-card">
      <p class="efm-profile__title">Prochain match</p>
      ${over ? '<p class="efm-sub">Saison terminée — prépare la suivante.</p>' : `
        <div class="efm-next">
          <div><b>${club.name}</b><span>domicile</span></div>
          <div class="efm-next__vs">VS</div>
          <div><b>${rival ? rival.name : '—'}</b><span>extérieur</span></div>
        </div>`}
      <div class="efm-dash__actions">
        <button type="button" class="efm-primary" id="efm-play"${over ? ' disabled' : ''}>${over ? 'Saison terminée' : 'Jouer la journée'}</button>
        <button type="button" class="efm-primary efm-primary--ghost" id="efm-squad">Voir l'effectif</button>
        <button type="button" class="efm-primary efm-primary--ghost" id="efm-calendar">Calendrier</button>
      </div>
    </div>

    <div class="efm-card">
      <p class="efm-profile__title">Classement</p>
      <div class="efm-ranklist">${mini}</div>
    </div>
  `));

  bindDock();
  document.getElementById('efm-back-slots')?.addEventListener('click', () => stepSlots());
  document.getElementById('efm-squad')?.addEventListener('click', () => { state.squadOnly = true; stepSquad(); state.squadOnly = false; });
  document.getElementById('efm-calendar')?.addEventListener('click', () => renderMatches());
  document.getElementById('efm-play')?.addEventListener('click', () => {
    const outcome = playRound(state.career, league);
    if (!outcome.played) return;
    persistCareer();
    const m = outcome.userMatch;
    const home = league.clubs.find(c => c.id === m.home);
    const away = league.clubs.find(c => c.id === m.away);
    toast(`${home ? home.name : ''} ${m.homeGoals} - ${m.awayGoals} ${away ? away.name : ''}`);
    renderDashboard();
  });
}

function loadCareer(slot) {
  const saved = readSlot(slot);
  if (!saved) { stepSlots(); return; }
  state.slot = slot;
  state.leagueId = saved.leagueId;
  state.clubId = saved.clubId;
  state.manager = saved.manager || '';
  state.squad = Array.isArray(saved.squad) ? saved.squad : [];
  if (!Array.isArray(saved.fixtures)) {
    const lg = LEAGUES.find(l => l.id === saved.leagueId);
    const cl = lg ? lg.clubs.find(c => c.id === saved.clubId) : null;
    state.career = lg && cl ? createCareer(lg, cl, saved.manager || '') : null;
    if (!state.career) { stepSlots(); return; }
  } else {
    state.career = saved;
  }
  if (!state.squad.length) {
    const league = LEAGUES.find(l => l.id === saved.leagueId);
    const club = league ? league.clubs.find(c => c.id === saved.clubId) : null;
    if (club) state.squad = generateSquad(club);
  }
  renderDashboard();
}



/* ── Calendrier / suivi des matchs ── */
function renderMatches() {
  const league = LEAGUES.find(l => l.id === state.career.leagueId);
  if (!league) { stepSlots(); return; }
  const club = league.clubs.find(c => c.id === state.career.clubId);
  const byId = Object.fromEntries(league.clubs.map(c => [c.id, c]));
  const results = new Map();
  (state.career.results || []).forEach(r => results.set(r.round + ':' + r.home + ':' + r.away, r));
  const current = Math.min(state.career.round, state.career.fixtures.length);

  const rounds = state.career.fixtures.map((games, index) => {
    const round = index + 1;
    const rows = games.map(game => {
      const result = results.get(round + ':' + game.home + ':' + game.away);
      const mine = game.home === state.career.clubId || game.away === state.career.clubId;
      const home = byId[game.home];
      const away = byId[game.away];
      return `<div class="efm-fixture ${mine ? 'is-me' : ''}">
        <span class="efm-fixture__home">${home ? home.name : game.home}</span>
        <span class="efm-fixture__score">${result ? result.homeGoals + ' - ' + result.awayGoals : '—'}</span>
        <span class="efm-fixture__away">${away ? away.name : game.away}</span>
      </div>`;
    }).join('');
    return `<div class="efm-round ${round === current ? 'is-current' : ''}" id="efm-round-${round}">
      <div class="efm-round__head">
        <span>Journée ${round}</span>
        <em>${round < current ? 'Terminée' : round === current ? 'À jouer' : 'À venir'}</em>
      </div>
      ${rows}
    </div>`;
  }).join('');

  show(shell(`
    ${dockHTML('matchs')}
    <button type="button" class="efm-back" id="efm-back-dash">← Tableau de bord</button>
    <p class="efm-eyebrow">${countryFlagSVG(league.code, 12)} ${league.name} · Saison ${state.career.season}</p>
    <h1 class="efm-title">Calendrier</h1>
    <p class="efm-sub">${club ? club.name : ''} · ${state.career.fixtures.length} journées</p>
    <div class="efm-rounds">${rounds}</div>
  `));

  bindDock();
  document.getElementById('efm-back-dash')?.addEventListener('click', () => renderDashboard());
  requestAnimationFrame(() => {
    document.getElementById('efm-round-' + current)?.scrollIntoView({ block: 'center' });
  });
}


/* ── Menu du jeu (dock) ── */
const DOCK_ITEMS = [
  ['accueil', 'Accueil', 'map'],
  ['effectif', 'Effectif', 'users'],
  ['matchs', 'Matchs', 'calendar-days'],
  ['plus', 'Plus', 'layout-grid']
];

/* Barre de navigation : structure et classes d'Euro Coach. */
function dockHTML(active) {
  return `<header class="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
    <div class="max-w-[1400px] mx-auto px-3 sm:px-4 md:px-8 h-14 flex items-center gap-2 sm:gap-3 md:gap-4">
      <nav class="top-dock flex items-center">
        ${DOCK_ITEMS.map(([id, label, icon]) => `<button type="button" data-dock="${id}" class="nav-item ${id === active ? 'active' : ''} flex flex-col items-center justify-center">
          <i data-lucide="${icon}" class="nav-icon"></i>
          <span>${label}</span>
        </button>`).join('')}
      </nav>
    </div>
  </header>`;
}

function bindDock() {
  document.querySelectorAll('[data-dock]').forEach(button => {
    button.addEventListener('click', () => {
      const target = button.dataset.dock;
      if (target === 'accueil') renderDashboard();
      else if (target === 'effectif') { state.squadOnly = true; stepSquad(); state.squadOnly = false; }
      else if (target === 'matchs') renderMatches();
      else if (target === 'plus') renderPlus();
    });
  });
}

/* ── Page Plus : hub de cartes ── */
function renderPlus() {
  const league = LEAGUES.find(l => l.id === state.career.leagueId);
  const club = league ? league.clubs.find(c => c.id === state.career.clubId) : null;
  const cards = [
    ['classement', 'trophy', 'amber', 'Classement', 'Le classement complet du championnat.'],
    ['finances', 'landmark', 'emerald', 'Finances', 'Budget, billetterie et résultats.'],
    ['parties', 'save', 'indigo', 'Mes parties', 'Changer de club ou reprendre une sauvegarde.'],
    ['parametres', 'settings', 'slate', 'Paramètres', 'Réglages du jeu (bientôt).']
  ].map(([id, icon, color, title, desc]) => `
    <button type="button" class="efm-card-btn" data-plus="${id}">
      <span class="efm-card-btn__icon efm-icon--${color}"><i data-lucide="${icon}" class="w-4 h-4"></i></span>
      <span class="efm-card-btn__body"><b>${title}</b><em>${desc}</em></span>
    </button>`).join('');

  show(shell(`
    ${dockHTML('plus')}
    <p class="efm-eyebrow">Menu</p>
    <h1 class="efm-title">Plus</h1>
    <p class="efm-sub">${club ? club.name : ''} · ${league ? league.name : ''} · Saison ${state.career.season}</p>
    <div class="efm-plus">${cards}</div>`));

  bindDock();
  document.querySelectorAll('[data-plus]').forEach(button => {
    button.addEventListener('click', () => {
      const id = button.dataset.plus;
      if (id === 'parties') stepSlots();
      else if (id === 'classement') renderStandings();
      else if (id === 'finances') renderFinances();
      else toast('Bientôt disponible');
    });
  });
}

function renderStandings() {
  const league = LEAGUES.find(l => l.id === state.career.leagueId);
  const table = computeTable(state.career, league);
  const rows = table.map((line, index) => `
    <div class="efm-rank ${line.clubId === state.career.clubId ? 'is-me' : ''}">
      <span>${index + 1}</span><b>${line.name}</b><em>${line.points}</em>
    </div>`).join('');
  show(shell(`
    ${dockHTML('plus')}
    <button type="button" class="efm-back" id="efm-back-plus">← Plus</button>
    <p class="efm-eyebrow">${league.name}</p>
    <h1 class="efm-title">Classement</h1>
    <div class="efm-card"><div class="efm-ranklist">${rows}</div></div>`));
  bindDock();
  document.getElementById('efm-back-plus')?.addEventListener('click', () => renderPlus());
}

function renderFinances() {
  show(shell(`
    ${dockHTML('plus')}
    <button type="button" class="efm-back" id="efm-back-plus">← Plus</button>
    <p class="efm-eyebrow">Trésorerie</p>
    <h1 class="efm-title">Finances</h1>
    <div class="efm-stats">
      <div class="efm-stat"><span>Budget</span><b>${moneyLabel(state.career.money)}</b></div>
      <div class="efm-stat"><span>Saison</span><b>${state.career.season}</b></div>
      <div class="efm-stat"><span>Journée</span><b>${Math.min(state.career.round, state.career.fixtures.length)} / ${state.career.fixtures.length}</b></div>
    </div>`));
  bindDock();
  document.getElementById('efm-back-plus')?.addEventListener('click', () => renderPlus());
}

/* ── 1. Choix du pays ── */
function stepCountry() {
  const countries = [];
  LEAGUES.forEach(league => {
    let entry = countries.find(c => c.country === league.country);
    if (!entry) {
      entry = { country: league.country, code: league.code, leagues: 0, clubs: 0 };
      countries.push(entry);
    }
    entry.leagues += 1;
    entry.clubs += league.clubs.length;
  });

  const cards = countries.map(item => `
    <button type="button" class="efm-league" data-country="${item.country}">
      <span class="efm-league__flag">${countryFlagSVG(item.code, 40)}</span>
      <span class="efm-league__name">${item.country}</span>
      <span class="efm-league__sub">${item.leagues} championnat · ${item.clubs} clubs</span>
      <span class="efm-league__go">Choisir</span>
    </button>`).join('');

  show(shell(`
    <p class="efm-eyebrow">Europe · Football</p>
    <h1 class="efm-title">Choisissez votre pays</h1>
    <p class="efm-sub">${countries.length} pays disponibles. Vous choisirez ensuite le championnat.</p>
    <div class="efm-leagues">${cards}</div>`));

  document.querySelectorAll('.efm-league[data-country]').forEach(button => {
    button.addEventListener('click', () => {
      state.country = button.dataset.country;
      stepLeague();
    });
  });
}

/* ── 2. Choix du championnat du pays ── */
function stepLeague() {
  const list = LEAGUES.filter(league => league.country === state.country);
  const cards = list.map(league => `
    <button type="button" class="efm-league" data-league="${league.id}">
      <span class="efm-league__flag">${countryFlagSVG(league.code, 40)}</span>
      <span class="efm-league__name">${league.name}</span>
      <span class="efm-league__sub">D${league.division} · ${league.clubs.length} clubs</span>
      <span class="efm-league__go">Choisir</span>
    </button>`).join('');

  show(shell(`
    <button type="button" class="efm-back" id="efm-back-slots">← Mes parties</button>
    <button type="button" class="efm-back" id="efm-back-country">← Changer de pays</button>
    <p class="efm-eyebrow">${countryFlagSVG(list[0].code, 14)} ${state.country}</p>
    <h1 class="efm-title">Choisissez votre championnat</h1>
    <p class="efm-sub">${list.length} championnat${list.length > 1 ? 's' : ''} dans ce pays.</p>
    <div class="efm-leagues">${cards}</div>`));

  document.getElementById('efm-back-country').addEventListener('click', () => {
    state.country = null;
    stepCountry();
  });

  document.querySelectorAll('.efm-league[data-league]').forEach(button => {
    button.addEventListener('click', () => {
      state.leagueId = button.dataset.league;
      stepManager();
    });
  });
}

/* ── 2. Nom du manager ── */
function stepManager() {
  const league = LEAGUES.find(l => l.id === state.leagueId);
  show(shell(`
    <button type="button" class="efm-back" id="efm-back-league">← Changer de championnat</button>
    <p class="efm-eyebrow">${countryFlagSVG(league.code, 14)} ${league.country}</p>
    <h1 class="efm-title">Qui êtes-vous, coach ?</h1>
    <p class="efm-sub">Votre nom apparaîtra dans les médias et l'histoire du club.</p>
    <div class="efm-card">
      <label class="efm-label" for="efm-manager">Nom du manager</label>
      <input id="efm-manager" class="efm-input" maxlength="28" autocomplete="off" placeholder="Ex. Alex Moreau" value="${state.manager}">
      <button type="button" id="efm-next" class="efm-primary">Continuer</button>
    </div>`));

  const input = $('#efm-manager');
  const next = () => {
    const value = (input.value || '').trim();
    if (value.length < 2) { input.focus(); return; }
    state.manager = value;
    stepClub();
  };
  $('#efm-back-league')?.addEventListener('click', () => { state.country = null; stepCountry(); });
  $('#efm-next').addEventListener('click', next);
  input.addEventListener('keydown', event => { if (event.key === 'Enter') next(); });
  setTimeout(() => input.focus(), 80);
}

/* ── 3. Choix du club ── */
function stepClub() {
  const league = LEAGUES.find(l => l.id === state.leagueId);
  const cards = league.clubs.map(club => `
    <button type="button" class="efm-club" data-club="${club.id}">
      <span class="efm-club__name">${club.name}</span>
      <span class="efm-club__city">${club.stadium}</span>
      <span class="efm-club__meta">${club.capacity ? club.capacity.toLocaleString('fr-FR') + ' places' : 'capacité n.c.'} · ${club.budgetM} M€ · force ${club.strength}</span>
    </button>`).join('');

  show(shell(`
    <button type="button" class="efm-back" id="efm-back-manager">← Changer de nom</button>
    <p class="efm-eyebrow">${countryFlagSVG(league.code, 14)} ${league.name}</p>
    <h1 class="efm-title">Choisissez votre club</h1>
    <p class="efm-sub">${league.clubs.length} clubs, ${league.clubs.length} défis. Le budget et l'objectif dépendent de votre choix.</p>
    <div class="efm-clubs">${cards}</div>`));

  $('#efm-back-manager')?.addEventListener('click', () => stepManager());
  document.querySelectorAll('.efm-club').forEach(button => {
    button.addEventListener('click', () => {
      state.clubId = button.dataset.club;
      stepSquad();
    });
  });
}


/* ── Profil joueur (v2) ── */
const LEAGUE_COLORS = {
  fr: '#1e40af', en: '#b91c1c', es: '#b45309', it: '#15803d', de: '#111827',
  pt: '#047857', nl: '#ea580c', be: '#7c3aed', tr: '#dc2626', pl: '#be123c'
};
const POSITION_COLORS = { GK: '#f59e0b', DF: '#2563eb', MF: '#16a34a', FW: '#dc2626' };

function initialsOf(name) {
  return String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function ratingColor(value) {
  if (value >= 85) return '#d4a017';
  if (value >= 75) return '#94a3b8';
  return '#b45309';
}

function bar(label, value, strong) {
  const color = value >= 80 ? '#16a34a' : value >= 65 ? '#f59e0b' : '#ef4444';
  return `<div class="efm-attr ${strong ? 'is-strong' : ''}"><span>${label}</span><i><b style="width:${value}%;background:${color}"></b></i><em>${value}</em></div>`;
}

function radarSVG(player) {
  const a = player.attributes || {};
  const t = a.technique || {};
  const m = a.mental || {};
  const p = a.physique || {};
  const axes = [
    ['VIT', p.vitesse || 50],
    ['TIR', t.finition || 50],
    ['PAS', t.passe || 50],
    ['DRI', t.dribble || 50],
    ['DEF', Math.round(((m.placement || 50) + (p.force || 50)) / 2)],
    ['PHY', Math.round(((p.endurance || 50) + (p.force || 50)) / 2)]
  ];
  const cx = 90, cy = 84, r = 62;
  const point = (index, ratio) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
    return [cx + Math.cos(angle) * r * ratio, cy + Math.sin(angle) * r * ratio];
  };
  const rings = [0.33, 0.66, 1].map(ratio => {
    const pts = axes.map((_, i) => point(i, ratio).map(v => v.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="#e2e8f0" stroke-width="1"/>`;
  }).join('');
  const spokes = axes.map((_, i) => {
    const [x, y] = point(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#eef2f7" stroke-width="1"/>`;
  }).join('');
  const shape = axes.map(([, value], i) => point(i, Math.max(0.15, value / 100)).map(v => v.toFixed(1)).join(',')).join(' ');
  const labels = axes.map(([label], i) => {
    const [x, y] = point(i, 1.24);
    return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#94a3b8" font-weight="700">${label}</text>`;
  }).join('');
  const dots = axes.map(([label, value], i) => {
    const [x, y] = point(i, Math.max(0.15, value / 100));
    return `<g class="efm-radar__dot" data-label="${label}" data-value="${value}" tabindex="0">
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="transparent" class="efm-radar__hit"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#0f172a" class="efm-radar__point"/>
    </g>`;
  }).join('');

  return `<svg class="efm-radar" viewBox="0 0 180 170" aria-hidden="true">
    <g class="efm-radar__grid">${rings}${spokes}</g>
    <polygon class="efm-radar__shape" points="${shape}" fill="rgba(15,23,42,.16)" stroke="#0f172a" stroke-width="1.6"/>
    ${dots}
    ${labels}
    <text class="efm-radar__value" x="${cx}" y="${cy + 3}" text-anchor="middle" font-size="9" font-weight="800" fill="#0f172a" opacity="0">50</text>
  </svg>`;
}

function bindRadar(root) {
  const svg = root.querySelector('.efm-radar');
  if (!svg) return;
  const value = svg.querySelector('.efm-radar__value');
  const shape = svg.querySelector('.efm-radar__shape');
  svg.querySelectorAll('.efm-radar__dot').forEach(dot => {
    const show = () => {
      const v = dot.dataset.value;
      value.textContent = v;
      value.setAttribute('opacity', '1');
      dot.querySelector('.efm-radar__point').setAttribute('r', '4.5');
      dot.querySelector('.efm-radar__point').setAttribute('fill', '#16a34a');
      shape.setAttribute('fill', 'rgba(22,163,74,.18)');
    };
    const hide = () => {
      value.setAttribute('opacity', '0');
      dot.querySelector('.efm-radar__point').setAttribute('r', '2.6');
      dot.querySelector('.efm-radar__point').setAttribute('fill', '#0f172a');
      shape.setAttribute('fill', 'rgba(15,23,42,.16)');
    };
    dot.addEventListener('mouseenter', show);
    dot.addEventListener('mouseleave', hide);
    dot.addEventListener('click', show);
    dot.addEventListener('focus', show);
    dot.addEventListener('blur', hide);
  });
}

function toast(text) {
  const el = document.createElement('div');
  el.className = 'efm-toast';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function openPlayerProfile(player) {
  document.getElementById('efm-player-modal')?.remove();
  const league = LEAGUES.find(l => l.id === state.leagueId);
  const club = league ? league.clubs.find(c => c.id === state.clubId) : null;
  const color = LEAGUE_COLORS[state.leagueId] || '#0f172a';
  const a = player.attributes || {};
  const s = player.season || {};
  const positionColor = POSITION_COLORS[player.pos] || '#475569';

  const all = [
    ...Object.entries(a.technique || {}).map(([k, v]) => ({ k, v })),
    ...Object.entries(a.mental || {}).map(([k, v]) => ({ k, v })),
    ...Object.entries(a.physique || {}).map(([k, v]) => ({ k, v }))
  ];
  const top = new Set(all.sort((x, y) => y.v - x.v).slice(0, 3).map(item => item.k));
  const block = (title, obj) => obj ? `
    <div class="efm-profile__block">
      <p class="efm-profile__title">${title}</p>
      ${Object.entries(obj).map(([k, v]) => bar(k.replace(/_/g, ' '), v, top.has(k))).join('')}
    </div>` : '';

  const form = [0, 1, 2].map(i => `<span class="efm-form-dot" style="opacity:${0.35 + i * 0.25}"></span>`).join('');
  const scoreColor = ratingColor(player.overall);

  const modal = document.createElement('div');
  modal.id = 'efm-player-modal';
  modal.className = 'efm-modal';
  modal.innerHTML = `
    <div class="efm-profile" style="--club:${color}">
      <button type="button" class="efm-profile__close" id="efm-profile-close" aria-label="Fermer">✕</button>

      <div class="efm-profile__head">
        <div class="efm-crest" style="background:linear-gradient(140deg, ${color}, #0f172a)">
          ${initialsOf(club ? club.name : '')}
        </div>
        <div class="efm-profile__id">
          <p class="efm-profile__num">#${player.number} <span class="efm-posbadge" style="background:${positionColor}">${player.detail || player.pos}</span></p>
          <h2 class="efm-profile__name">${player.name}</h2>
          <p class="efm-profile__club">${club ? club.name : ''} · ${league ? league.name : ''}</p>
          <p class="efm-profile__meta">
            ${countryFlagSVG(player.nationCode, 12)} ${player.nationality}
            <span>·</span> ${player.age} ans
            <span>·</span> ${player.height} cm
            <span>·</span> ${player.weight} kg
            <span>·</span> pied ${player.foot}
          </p>
        </div>
        <div class="efm-ring" style="--ring:${scoreColor}; --pct:${player.overall}">
          <div class="efm-ring__inner"><b>${player.overall}</b><span>POT ${player.potential}</span></div>
        </div>
      </div>

      <div class="efm-profile__body">
        <div class="efm-profile__radar">
          ${radarSVG(player)}
          <p class="efm-radar__caption">Profil de qualités</p>
        </div>
        <div class="efm-profile__grid">
          ${block('Technique', a.technique)}
          ${block('Mental', a.mental)}
          ${block('Physique', a.physique)}
          ${block('Gardien', a.gardien)}
        </div>
      </div>

      <div class="efm-profile__stats">
        <div><span>Matchs</span><b>${s.apps || 0}</b></div>
        <div><span>Buts</span><b>${s.goals || 0}</b></div>
        <div><span>Passes D.</span><b>${s.assists || 0}</b></div>
        <div><span>Minutes</span><b>${s.minutes || 0}</b></div>
        <div><span>Cartons</span><b>${(s.yellow || 0) + (s.red || 0)}</b></div>
        <div><span>Note moy.</span><b>${s.rating ? s.rating.toFixed(1) : '—'}</b></div>
      </div>

      <div class="efm-profile__foot">
        <span class="efm-chipinfo">Valeur <b>${player.valueM.toFixed(1)} M€</b></span>
        <span class="efm-chipinfo">Salaire <b>${player.wageK} k€/mois</b></span>
        <span class="efm-chipinfo">Contrat <b>${player.contractYears} an${player.contractYears > 1 ? 's' : ''}</b></span>
        <span class="efm-chipinfo">Forme <b>${player.form}%</b> ${form}</span>
      </div>

      <div class="efm-profile__actions">
        <button type="button" data-act="lineup">Titulariser</button>
        <button type="button" data-act="renew">Renouveler</button>
        <button type="button" data-act="sell">Mettre en vente</button>
        <button type="button" data-act="compare">Comparer</button>
      </div>
    </div>`;
  document.body.appendChild(modal);
  modal.addEventListener('click', event => { if (event.target === modal) modal.remove(); });
  modal.querySelector('#efm-profile-close').addEventListener('click', () => modal.remove());
  bindRadar(modal);
  modal.querySelectorAll('[data-act]').forEach(button => {
    button.addEventListener('click', () => toast('Bientôt disponible : ' + button.textContent.trim()));
  });
}

function bindPlayerRows() {
  document.querySelectorAll('.efm-row').forEach(row => {
    row.addEventListener('click', () => {
      const player = state.squad.find(p => p.id === row.dataset.player);
      if (player) openPlayerProfile(player);
    });
  });
}

/* ── 4. Effectif généré ── */
function stepSquad() {
  const league = LEAGUES.find(l => l.id === state.leagueId);
  const club = league.clubs.find(c => c.id === state.clubId);
  state.squad = generateSquad(club);
  state.career = createCareer(league, club, state.manager);
  writeSlot(state.slot, { ...state.career, squad: state.squad });
  const strength = squadStrength(state.squad);
  const value = squadValue(state.squad);

  const group = pos => state.squad.filter(p => p.pos === pos);
  const row = p => `
    <tr class="efm-row" data-player="${p.id}">
      <td class="efm-num">${p.number}</td>
      <td><b>${p.name}</b><span class="efm-pos">${p.detail || p.pos}</span></td>
      <td class="efm-num">${p.age}</td>
      <td class="efm-num efm-ovr">${p.overall}</td>
      <td class="efm-num">${p.valueM.toFixed(1)}</td>
      <td class="efm-num">${p.wageK}</td>
    </tr>`;

  const section = (title, list) => list.length ? `
    <h3 class="efm-squad__title">${title}</h3>
    <div class="efm-table-wrap"><table class="efm-table">
      <thead><tr><th>#</th><th>Joueur</th><th>Âge</th><th>Note</th><th>Valeur</th><th>Salaire</th></tr></thead>
      <tbody>${list.map(row).join('')}</tbody>
    </table></div>` : '';

  show(shell(`
    <p class="efm-eyebrow">${countryFlagSVG(league.code, 14)} ${league.name}</p>
    <h1 class="efm-title">${club.name}</h1>
    <p class="efm-sub">${club.stadium} · ${club.capacity ? club.capacity.toLocaleString('fr-FR') + ' places' : 'capacité n.c.'} · ${club.budgetM} M€ de budget</p>

    <div class="efm-stats">
      <div class="efm-stat"><span>Manager</span><b>${state.manager}</b></div>
      <div class="efm-stat"><span>Effectif</span><b>${state.squad.length} joueurs</b></div>
      <div class="efm-stat"><span>Force</span><b>${strength}</b></div>
      <div class="efm-stat"><span>Valeur</span><b>${value.toFixed(1)} M€</b></div>
    </div>

    <div class="efm-card">
      ${section('Gardiens', group('GK'))}
      ${section('Défenseurs', group('DF'))}
      ${section('Milieux', group('MF'))}
      ${section('Attaquants', group('FW'))}
      <button type="button" class="efm-primary" id="efm-restart">Changer de club</button>
    </div>`));

  bindPlayerRows();
  if (!state.squadOnly) { renderDashboard(); return; }
  bindDock();
  $('#efm-restart').addEventListener('click', () => stepClub());
  document.getElementById('efm-back-slots')?.addEventListener('click', () => stepSlots());
}

function start() {
  runSplash();
  stepSlots();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start);
} else {
  start();
}
