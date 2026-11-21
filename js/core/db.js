// ═══════════════════════════════════════════════════
// DATABASE LAYER — IndexedDB with in-memory fallback
// ═══════════════════════════════════════════════════
let DB_MODE = 'memory';
let memStore = { sessions: [], exercises: [], kv: [], nextId: { sessions: 1, exercises: 1 } };
let idbDB = null;
const KEYS = { sessions: 'id', exercises: 'id', kv: 'k' };
const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));

async function initDB() {
  try {
    idbDB = await new Promise((resolve, reject) => {
      const req = indexedDB.open('gymtracker_v1', 2);
      req.onupgradeneeded = e => {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('sessions')) {
          const s = d.createObjectStore('sessions', { keyPath: 'id', autoIncrement: true });
          s.createIndex('date', 'date');
        }
        if (!d.objectStoreNames.contains('exercises'))
          d.createObjectStore('exercises', { keyPath: 'id', autoIncrement: true });
        if (!d.objectStoreNames.contains('kv'))
          d.createObjectStore('kv', { keyPath: 'k' });
      };
      req.onsuccess = e => resolve(e.target.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Database upgrade blocked by another open tab'));
    });
    DB_MODE = 'idb';
  } catch(e) {
    console.warn('IndexedDB unavailable, using memory:', e);
    DB_MODE = 'memory';
  }
}

function idbTx(store, mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = idbDB.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function dbGetAll(store) {
  if (DB_MODE === 'idb') return idbTx(store, 'readonly', s => s.getAll());
  return clone(memStore[store]);
}

async function dbGet(store, id) {
  if (DB_MODE === 'idb') return idbTx(store, 'readonly', s => s.get(id));
  return clone(memStore[store].find(r => r[KEYS[store]] === id));
}

async function dbAdd(store, item) {
  if (DB_MODE === 'idb') return idbTx(store, 'readwrite', s => s.add(item));
  const id = memStore.nextId[store]++;
  memStore[store].push({ ...clone(item), id });
  return id;
}

async function dbPut(store, item) {
  if (DB_MODE === 'idb') return idbTx(store, 'readwrite', s => s.put(item));
  const k = KEYS[store], idx = memStore[store].findIndex(r => r[k] === item[k]);
  if (idx >= 0) memStore[store][idx] = clone(item); else memStore[store].push(clone(item));
  return item[k];
}

async function dbDelete(store, id) {
  if (DB_MODE === 'idb') return idbTx(store, 'readwrite', s => { s.delete(id); });
  memStore[store] = memStore[store].filter(r => r[KEYS[store]] !== id);
}

// Many writes in a single transaction (one per row made the first load slow)
async function dbBulk(store, items, op = 'put') {
  if (!items.length) return;
  if (DB_MODE === 'idb') return idbTx(store, 'readwrite', s => { items.forEach(it => s[op](it)); });
  for (const it of items) op === 'add' ? await dbAdd(store, it) : await dbPut(store, it);
}

async function dbClear(store) {
  if (DB_MODE === 'idb') return idbTx(store, 'readwrite', s => { s.clear(); });
  memStore[store] = [];
}

async function kvGet(k, def) { const r = await dbGet('kv', k); return r ? r.v : def; }
function kvSet(k, v) { return dbPut('kv', { k, v: clone(v) }); }

