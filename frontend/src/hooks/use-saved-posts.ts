'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * Device-local tuition shortlist.
 *
 * Backed by localStorage rather than the API — there is no SavedPost table, so
 * these do not sync between devices (the UI says as much). Kept in a single
 * module-level store so the navbar badge and every bookmark button re-render
 * from the same snapshot instead of drifting apart.
 */

const PREFIX = 'mytutor:saved-posts:';
const EMPTY: readonly string[] = [];

let currentKey: string | null = null;
let snapshot: readonly string[] = EMPTY;
const listeners = new Set<() => void>();

function storageKey(userId?: string | null) {
  return userId ? `${PREFIX}${userId}` : null;
}

function read(key: string | null): readonly string[] {
  if (!key || typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : EMPTY;
  } catch {
    return EMPTY;
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

/**
 * Point the store at a user's bucket. Returns whether it changed, so the caller
 * can notify other subscribers from an effect — emitting during render would
 * mean setting state on a component that is currently rendering.
 */
function sync(key: string | null): boolean {
  if (key === currentKey) return false;
  currentKey = key;
  snapshot = read(key);
  return true;
}

function write(next: readonly string[]) {
  snapshot = next;
  if (currentKey && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(currentKey, JSON.stringify(next));
    } catch {
      // Quota or private-mode failure — in-memory state still updates.
    }
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === currentKey) {
      snapshot = read(currentKey);
      emit();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useSavedPosts(userId?: string | null) {
  // Re-point the store before reading so a user switch never shows the
  // previous account's shortlist.
  const changed = sync(storageKey(userId));

  const saved = useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => EMPTY,
  );

  // Components that don't depend on `user` won't have re-rendered above, so
  // tell them the bucket moved.
  useEffect(() => {
    if (changed) emit();
  }, [changed]);

  const toggle = useCallback((postId: string) => {
    const next = snapshot.includes(postId)
      ? snapshot.filter((id) => id !== postId)
      : [postId, ...snapshot];
    write(next);
    return next.includes(postId);
  }, []);

  const isSaved = useCallback((postId: string) => saved.includes(postId), [saved]);

  const clear = useCallback(() => write(EMPTY), []);

  return { saved, count: saved.length, isSaved, toggle, clear };
}
