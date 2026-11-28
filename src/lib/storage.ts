const DB = "strategy-diary";
const STORE = "kv";
const KEY = "appdata";
const LS_KEY = "strategy-diary:appdata";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadRaw(): Promise<unknown | null> {
  try {
    const db = await openDb();
    const v = await new Promise<unknown>((resolve, reject) => {
      const r = db.transaction(STORE).objectStore(STORE).get(KEY);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    db.close();
    if (v) return v;
  } catch {
    /* fallback ниже */
  }
  try {
    const s = localStorage.getItem(LS_KEY);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

export async function saveRaw(data: unknown): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(data, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(data));
    } catch {
      /* квота исчерпана — данные остаются в памяти */
    }
  }
}

export async function clearAll(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    /* ignore */
  }
  try {
    localStorage.removeItem(LS_KEY);
  } catch {
    /* ignore */
  }
  clearEmergency();
}

const EM_KEY = "strategy-diary:emergency";

/** Синхронная аварийная копия при закрытии вкладки (IndexedDB асинхронна и может не успеть). */
export function saveEmergency(data: unknown): void {
  try {
    localStorage.setItem(EM_KEY, JSON.stringify(data));
  } catch {
    /* квота — ничего не поделать */
  }
}
export function takeEmergency(): unknown | null {
  try {
    const s = localStorage.getItem(EM_KEY);
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}
export function clearEmergency(): void {
  try {
    localStorage.removeItem(EM_KEY);
  } catch {
    /* ignore */
  }
}
