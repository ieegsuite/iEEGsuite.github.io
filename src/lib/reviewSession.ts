// The iEEGreview page keeps its working copy in IndexedDB ("ieegrev" / store "s" / key "current").
// Both pages are on the same origin, so the welcome page can check, clear or fill it.
const DB = "ieegrev", STORE = "s", KEY = "current";

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}

async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open();
  return new Promise((ok, no) => {
    const t = d.transaction(STORE, mode);
    const q = f(t.objectStore(STORE));
    t.oncomplete = () => { d.close(); ok(q.result); };
    t.onerror = () => no(t.error as DOMException);
  });
}

export async function hasReviewSession(): Promise<boolean> {
  try { return (await run("readonly", (s) => s.count(KEY))) > 0; } catch { return false; }
}

export async function clearReviewSession(): Promise<void> {
  await run("readwrite", (s) => s.delete(KEY));
}

/** Stores a .ieegrev file as the working copy. The file name is never read. */
export async function importReviewSession(file: File): Promise<void> {
  const u = new Uint8Array(await file.arrayBuffer());
  const head = new TextDecoder("latin1").decode(u.subarray(0, 120));
  if (!(u[0] === 0x50 && u[1] === 0x4b && head.includes("manifest.json"))) {
    throw new Error("File does not look like an iEEGreview (.ieegrev) session.");
  }
  await run("readwrite", (s) => s.put(u, KEY));
}
