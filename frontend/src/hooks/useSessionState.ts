import { Dispatch, SetStateAction, useEffect, useState } from "react";

/**
 * Reads a JSON value from sessionStorage, falling back to `fallback` when
 * the key is missing or the stored value cannot be parsed. Never throws —
 * a storage failure (private browsing, a corrupted value written by an
 * older version of the app) just means the caller starts from `fallback`
 * instead of crashing.
 */
export function readSessionStorageValue<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`Failed to read session storage key "${key}":`, error);
    return fallback;
  }
}

/**
 * Writes a value to sessionStorage as JSON. Never throws — a write failure
 * (storage quota, private browsing) is logged and otherwise ignored, so it
 * cannot crash the caller's render.
 */
export function writeSessionStorageValue<T>(key: string, value: T): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Failed to write session storage key "${key}":`, error);
  }
}

/**
 * Removes a key from sessionStorage. Never throws, for the same reason as
 * the read/write helpers above.
 */
export function clearSessionStorageValue(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch (error) {
    console.warn(`Failed to clear session storage key "${key}":`, error);
  }
}

/**
 * A useState whose value is mirrored to sessionStorage under `key`, so it
 * survives a page refresh within the same tab but not a new session. Used
 * for state that should behave like a tab-scoped preference rather than
 * app data with its own load/save lifecycle — see useTickets.ts for a
 * hook that persists richer, fetched data using the
 * read/write/clear primitives above directly instead of this hook.
 */
export function useSessionState<T>(key: string, initialValue: T): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => readSessionStorageValue(key, initialValue));

  useEffect(() => {
    writeSessionStorageValue(key, state);
  }, [key, state]);

  return [state, setState];
}
