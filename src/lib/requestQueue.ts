import { currentUserId } from '../utils/storage';

export interface QueuedRequest {
  id: string;
  url: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body: unknown;
  headers: Record<string, string>;
  retryCount: number;
  maxRetries: number;
  createdAt: string;
  tags?: string[];
  /** Who made the write. It is only ever replayed while that user is signed in. */
  ownerId?: string;
  /** The server kept refusing it. It stays, so the user can be told. */
  failed?: boolean;
}

type EnqueueInput = Omit<QueuedRequest, 'id' | 'retryCount' | 'createdAt' | 'ownerId'>;

// ─── IndexedDB helpers ────────────────────────────────────────────────────────

const DB_NAME = 'mana-request-queue';
const STORE = 'requests';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll(): Promise<QueuedRequest[]> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result as QueuedRequest[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return lsGetAll();
  }
}

async function idbPut(entry: QueuedRequest): Promise<void> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).put(entry);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    lsPut(entry);
  }
}

async function idbDelete(id: string): Promise<void> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    lsDelete(id);
  }
}

async function idbClear(): Promise<void> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    localStorage.removeItem(DB_NAME);
  }
}

// ─── localStorage fallback ────────────────────────────────────────────────────

function lsGetAll(): QueuedRequest[] {
  try {
    return JSON.parse(localStorage.getItem(DB_NAME) ?? '[]') as QueuedRequest[];
  } catch {
    return [];
  }
}

// Throws when storage is full: the caller must not report the write as saved.
function lsPut(entry: QueuedRequest): void {
  const all = lsGetAll().filter(r => r.id !== entry.id);
  localStorage.setItem(DB_NAME, JSON.stringify([...all, entry]));
}

function lsDelete(id: string): void {
  try {
    localStorage.setItem(DB_NAME, JSON.stringify(lsGetAll().filter(r => r.id !== id)));
  } catch { /* ignore */ }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** The server did not judge the write: offline, signed out or a server fault. Try again later. */
function isTemporary(err: unknown): boolean {
  const e = err as { status?: number; statusCode?: number } | null;
  const status = e?.status ?? e?.statusCode;
  return !status || status === 401 || status === 408 || status === 429 || status >= 500;
}

let processing: Promise<void> | null = null;

async function replay(executor: (req: QueuedRequest) => Promise<void>): Promise<void> {
  const owner = currentUserId();
  if (!owner) return;
  const all = (await idbGetAll()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const req of all) {
    // Written before owners were recorded: nobody can safely send it.
    if (!req.ownerId) {
      await idbDelete(req.id);
      continue;
    }
    if (req.ownerId !== owner || req.failed) continue;
    try {
      await executor(req);
      await idbDelete(req.id);
    } catch (err) {
      if (isTemporary(err)) break;
      const updated = { ...req, retryCount: req.retryCount + 1 };
      await idbPut({ ...updated, failed: updated.retryCount >= updated.maxRetries });
    }
  }
}

export const requestQueue = {
  async enqueue(input: EnqueueInput): Promise<string> {
    const entry: QueuedRequest = {
      ...input,
      id: crypto.randomUUID(),
      ownerId: currentUserId(),
      retryCount: 0,
      createdAt: new Date().toISOString(),
    };
    await idbPut(entry);
    return entry.id;
  },

  /** Sends the signed-in user's queued writes, oldest first. One run at a time. */
  processQueue(executor: (req: QueuedRequest) => Promise<void>): Promise<void> {
    processing ??= replay(executor).finally(() => { processing = null; });
    return processing;
  },

  async remove(id: string): Promise<void> {
    await idbDelete(id);
  },

  /** The signed-in user's pending writes. */
  async getAll(): Promise<QueuedRequest[]> {
    const owner = currentUserId();
    return (await idbGetAll()).filter(r => r.ownerId === owner && !r.failed);
  },

  /** The signed-in user's writes the server would not accept. */
  async getFailed(): Promise<QueuedRequest[]> {
    const owner = currentUserId();
    return (await idbGetAll()).filter(r => r.ownerId === owner && r.failed);
  },

  async clear(): Promise<void> {
    await idbClear();
  },
};

// ─── Reconnect sync ───────────────────────────────────────────────────────────

type Executor = (req: QueuedRequest) => Promise<void>;
let _executor: Executor | null = null;

/** Sends the backlog now, for example right after sign-in. */
export function flushRequestQueue(): void {
  if (_executor) requestQueue.processQueue(_executor).catch(() => {});
}

export function initRequestQueueSync(executor: Executor): void {
  _executor = executor;
  window.addEventListener('online', flushRequestQueue);
  // A backlog left by a reload or a crash would otherwise wait for the network to drop again.
  if (navigator.onLine !== false) flushRequestQueue();
}
