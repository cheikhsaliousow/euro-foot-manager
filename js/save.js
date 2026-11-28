/* Sauvegardes — même principe qu'Euro Coach : 3 emplacements indépendants. */

const PREFIX = 'efm.career.slot';
const LEGACY_KEY = 'efm.save.v1';
export const SLOT_COUNT = 3;

export function slotKey(slot) {
  return `${PREFIX}${slot}`;
}

export function normalizeSlot(value) {
  const n = Math.round(Number(value));
  return n >= 1 && n <= SLOT_COUNT ? n : 1;
}

export function readSlot(slot) {
  try {
    const raw = localStorage.getItem(slotKey(normalizeSlot(slot)));
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch (error) {
    return null;
  }
}

export function writeSlot(slot, career) {
  try {
    const payload = { ...career, updatedAt: Date.now() };
    localStorage.setItem(slotKey(normalizeSlot(slot)), JSON.stringify(payload));
    return payload;
  } catch (error) {
    return null;
  }
}

export function clearSlot(slot) {
  try {
    localStorage.removeItem(slotKey(normalizeSlot(slot)));
  } catch (error) { /* stockage indisponible */ }
}

export function listSlots(clubResolver) {
  return Array.from({ length: SLOT_COUNT }, (_, index) => {
    const slot = index + 1;
    const career = readSlot(slot);
    if (!career) return { slot, empty: true };
    const club = clubResolver ? clubResolver(career.leagueId, career.clubId) : null;
    return {
      slot,
      empty: false,
      career,
      clubName: club ? club.name : career.clubName || 'Club',
      manager: career.manager || 'Manager',
      leagueName: career.leagueName || '',
      date: career.updatedAt || career.createdAt || 0
    };
  });
}

/* Reprise de l'ancienne sauvegarde unique (efm.save.v1) vers le slot 1. */
export function migrateLegacySave() {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return false;
    if (localStorage.getItem(slotKey(1))) return false;
    localStorage.setItem(slotKey(1), raw);
    localStorage.removeItem(LEGACY_KEY);
    return true;
  } catch (error) {
    return false;
  }
}

export function formatSaveDate(timestamp) {
  if (!timestamp) return '';
  try {
    return new Date(timestamp).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch (error) {
    return '';
  }
}
