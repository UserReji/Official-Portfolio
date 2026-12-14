export type StorageKind = "local" | "session";

const memoryStorage: Record<StorageKind, Map<string, string>> = {
  local: new Map<string, string>(),
  session: new Map<string, string>(),
};

function getNativeStorage(kind: StorageKind): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function safeGetItem(
  key: string,
  kind: StorageKind = "local"
): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const fallbackMap = memoryStorage[kind];
  if (fallbackMap.has(key)) {
    return fallbackMap.get(key) ?? null;
  }

  const storage = getNativeStorage(kind);
  if (!storage) {
    return null;
  }

  try {
    return storage.getItem(key);
  } catch {
    return fallbackMap.get(key) ?? null;
  }
}

export function safeSetItem(
  key: string,
  value: string,
  kind: StorageKind = "local"
): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  const fallbackMap = memoryStorage[kind];
  const storage = getNativeStorage(kind);

  if (storage) {
    try {
      storage.setItem(key, value);
      fallbackMap.delete(key);
      return true;
    } catch {
      // Fall back to in-memory storage when quota is exceeded or storage is blocked.
    }
  }

  fallbackMap.set(key, value);
  return false;
}

export function safeRemoveItem(
  key: string,
  kind: StorageKind = "local"
): void {
  if (typeof window === "undefined") {
    return;
  }

  memoryStorage[kind].delete(key);

  const storage = getNativeStorage(kind);
  if (!storage) {
    return;
  }

  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage removal errors when blocked.
  }
}

export function safeGetJSON<T>(
  key: string,
  fallback: T,
  kind: StorageKind = "local"
): T {
  const raw = safeGetItem(key, kind);
  if (raw === null) {
    return fallback;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed === undefined ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
}

export function safeSetJSON<T>(
  key: string,
  value: T,
  kind: StorageKind = "local"
): boolean {
  try {
    const serialized = JSON.stringify(value);
    if (typeof serialized !== "string") {
      return false;
    }
    return safeSetItem(key, serialized, kind);
  } catch {
    return false;
  }
}
