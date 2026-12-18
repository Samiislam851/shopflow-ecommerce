import { useSyncExternalStore } from "react";

/**
 * Minimal external store for `useSyncExternalStore`. With a `storageKey` the
 * value is persisted in localStorage (and kept in sync across tabs); without
 * one it lives in memory only.
 *
 * The server snapshot is always `initial`, so server and first client render
 * agree and there is no hydration mismatch.
 */
export function createStore<T>(initial: T, storageKey?: string) {
  let cache: T | undefined;
  const listeners = new Set<() => void>();

  function read(): T {
    if (cache !== undefined) return cache;
    cache = initial;
    if (storageKey && typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) cache = JSON.parse(raw) as T;
      } catch {
        cache = initial; // corrupt or unavailable storage: start fresh
      }
    }
    return cache;
  }

  function emit() {
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    function onStorage(e: StorageEvent) {
      if (e.key === storageKey) {
        cache = undefined; // re-read on next snapshot
        emit();
      }
    }
    if (storageKey) window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      if (storageKey) window.removeEventListener("storage", onStorage);
    };
  }

  function set(updater: (current: T) => T) {
    cache = updater(read());
    if (storageKey) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(cache));
      } catch {
        // Storage full or blocked: keep working in memory.
      }
    }
    emit();
  }

  function useStore(): T {
    return useSyncExternalStore(subscribe, read, () => initial);
  }

  return { useStore, set };
}
