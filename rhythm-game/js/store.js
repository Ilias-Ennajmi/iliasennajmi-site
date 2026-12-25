// Storage: songs and analysis in IndexedDB, settings and scores in
// localStorage. Both can be missing (private mode, sandboxed viewers), so every
// call falls back to memory and the game still works for the session.

const DB = 'pulse-lanes', STORES = ['songs', 'audio', 'features'];
const mem = Object.fromEntries(STORES.map(s => [s, new Map()]));
let dbp = null;
export let persistent = true;

function open() {
  if (dbp) return dbp;
  dbp = new Promise(res => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
      r.onsuccess = () => res(r.result);
      r.onerror = r.onblocked = () => { persistent = false; res(null); };
    } catch { persistent = false; res(null); }
  });
  return dbp;
}
const wrap = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

async function run(store, mode, fn, fallback) {
  const d = await open();
  if (d) { try { return await wrap(fn(d.transaction(store, mode).objectStore(store))); } catch (e) { console.warn('storage', e); persistent = false; } }
  return fallback(mem[store]);
}

export const db = {
  get: (s, k) => run(s, 'readonly', o => o.get(k), m => m.get(k)),
  put: (s, k, v) => run(s, 'readwrite', o => o.put(v, k), m => { m.set(k, v); }),
  del: (s, k) => run(s, 'readwrite', o => o.delete(k), m => { m.delete(k); }),
  all: s => run(s, 'readonly', o => o.getAll(), m => [...m.values()])
};

export function loadJSON(key, def) {
  try { const v = localStorage.getItem(key); if (v) return { ...def, ...JSON.parse(v) }; } catch {}
  return JSON.parse(JSON.stringify(def));
}
export function saveJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }

export async function sha256(buf) {
  try {
    const h = await crypto.subtle.digest('SHA-256', buf);
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}
