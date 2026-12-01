/*
 * Base joueurs FootLord dans IndexedDB.
 * Le jeu ne charge pas 45 000 joueurs en mémoire : il interroge la base
 * par index et ne récupère que la page demandée.
 */
(function () {
  'use strict';
  const DB_NAME = 'efm-footlord';
  const DB_VERSION = 9;
  const STORE = 'players';
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
        const store = req.transaction.objectStore(STORE);
        const keep = new Set(['overall', 'role_ovr', 'league_ovr', 'nation_ovr', 'surname', 'name']);
        for (const name of Array.from(store.indexNames)) {
          if (!keep.has(name)) store.deleteIndex(name);
          else if (name === 'surname' && store.index(name).keyPath !== 'sl') store.deleteIndex(name);
          else if (name === 'name' && store.index(name).keyPath !== 'nl') store.deleteIndex(name);
          else if (name === 'nation_ovr' && JSON.stringify(store.index(name).keyPath) !== JSON.stringify(['pn', 'o'])) store.deleteIndex(name);
        }
        const add = (name, keyPath) => {
          if (!store.indexNames.contains(name)) store.createIndex(name, keyPath, { unique: false });
        };
        add('overall', 'o');
        add('role_ovr', ['p', 'o']);
        add('league_ovr', ['lg', 'o']);
        add('nation_ovr', ['pn', 'o']);
        add('surname', 'sl');
        add('name', 'nl');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
  }

  async function count() {
    const db = await open();
    return new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function clear() {
    const db = await open();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    await txDone(tx);
  }

  function decodeRows(rows) {
    if (!Array.isArray(rows) || !rows.length || !Array.isArray(rows[0])) return rows;
    const teams = window.FOOTLORD_TEAMS || [];
    const leagues = window.FOOTLORD_LEAGUES || [];
    return rows.map(r => {
      const league = leagues[r[7]] || [];
      return {
        id: r[0], n: r[1], a: r[2], nat: r[3], p: r[4], o: r[5],
        t: teams[r[6]] || '', l: league[1] || '', lg: league[0] || '',
        c: r[8], h: r[9], f: r[10]
      };
    });
  }

  async function importAll(rows, onProgress) {
    if (!Array.isArray(rows) || !rows.length) return { imported: 0, skipped: true };
    rows = decodeRows(rows);
    const existing = await count();
    if (existing === rows.length) {
      const first = await getById(rows[0].id);
      if (first && first.sl && first.nl) return { imported: 0, skipped: true, total: existing };
      await clear();
    } else {
      await clear();
    }
    const db = await open();
    const BATCH = 1000;
    for (let i = 0; i < rows.length; i += BATCH) {
      const slice = rows.slice(i, i + BATCH);
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      for (const row of slice) {
        if (!row.s) row.s = String(row.n || '').trim().split(' ').slice(-1)[0];
        row.sl = String(row.s || '').toLowerCase();
        row.nl = String(row.n || '').toLowerCase();
        if (!row.pn) row.pn = window.EFM && window.EFM.data ? window.EFM.data.nationName(row.nat) : (row.nat || '');
        store.put(row);
      }
      await txDone(tx);
      if (onProgress) onProgress(Math.min(rows.length, i + slice.length), rows.length);
    }
    return { imported: rows.length, skipped: false, total: rows.length };
  }

  function collect(source, range, direction) {
    return new Promise((resolve, reject) => {
      const out = [];
      const req = source.openCursor(range, direction);
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) { resolve(out); return; }
        out.push(cursor.value);
        cursor.continue();
      };
      req.onerror = () => reject(req.error);
    });
  }

  function collectLimited(source, range, direction, match, max) {
    return new Promise((resolve, reject) => {
      const out = [];
      const req = source.openCursor(range, direction);
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) { resolve(out); return; }
        const row = cursor.value;
        if (match(row)) out.push(row);
        if (out.length >= max) { resolve(out); return; }
        cursor.continue();
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function search(filters) {
    const f = filters || {};
    const db = await open();
    const limit = Math.max(1, Math.min(500, Number(f.limit) || 50));
    const offset = Math.max(0, Number(f.offset) || 0);
    const minOvr = Number.isFinite(Number(f.minOvr)) ? Number(f.minOvr) : 0;
    const maxAge = Number.isFinite(Number(f.maxAge)) ? Number(f.maxAge) : 99;
    const minAge = Number.isFinite(Number(f.minAge)) ? Number(f.minAge) : 0;
    const prefix = String(f.name || '').trim().toLowerCase();
    const match = row => row.o >= minOvr
      && row.a >= minAge && row.a <= maxAge
      && (!f.role || f.role === 'all' || row.p === f.role)
      && (!f.league || f.league === 'all' || row.lg === f.league)
      && (!f.nation || f.nation === 'all' || row.pn === f.nation);

    const tx = db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);

    if (prefix) {
      const range = IDBKeyRange.bound(prefix, prefix + '\uffff');
      const [bySurname, byName] = await Promise.all([
        collect(store.index('surname'), range, 'next'),
        collect(store.index('name'), range, 'next')
      ]);
      const map = new Map();
      for (const row of bySurname.concat(byName)) map.set(row.id, row);
      return [...map.values()]
        .filter(match)
        .sort((a, b) => b.o - a.o)
        .slice(offset, offset + limit);
    }

    let source;
    let range;
    if (f.league && f.league !== 'all') {
      source = store.index('league_ovr');
      range = IDBKeyRange.bound([f.league, minOvr], [f.league, 99.9]);
    } else if (f.role && f.role !== 'all') {
      source = store.index('role_ovr');
      range = IDBKeyRange.bound([f.role, minOvr], [f.role, 99.9]);
    } else if (f.nation && f.nation !== 'all') {
      source = store.index('nation_ovr');
      range = IDBKeyRange.bound([f.nation, minOvr], [f.nation, 99.9]);
    } else {
      source = store.index('overall');
      range = IDBKeyRange.bound(minOvr, 99.9);
    }
    const rows = await collectLimited(source, range, 'prev', match, offset + limit);
    return rows.slice(offset, offset + limit);
  }

  async function getById(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(Number(id));
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function stats() {
    const total = await count();
    let usage = null;
    if (navigator.storage && navigator.storage.estimate) {
      try { usage = await navigator.storage.estimate(); } catch (e) { usage = null; }
    }
    return { total, usage };
  }

  window.EFM = window.EFM || {};
  window.EFM.footlordDB = { open, importAll, search, count, clear, getById, stats };
})();
