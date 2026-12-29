import { useEffect, useSyncExternalStore } from 'react';
import { api } from '../api/client';

// What this account has seen of the guide. Kept on the account, so a new phone doesn't replay it, with a
// device copy for offline. null = not known yet: show nothing rather than repeat what was dismissed.
const KEY = 'ttp.guideSeen';

function cached(): Set<string> | null {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? new Set(JSON.parse(saved) as string[]) : null;
  } catch {
    return null;
  }
}

let seen: Set<string> | null = null;
let loading: Promise<void> | undefined;
const listeners = new Set<() => void>();

function publish(next: Set<string>) {
  seen = next;
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {
    /* storage blocked: the account still has it */
  }
  listeners.forEach((l) => l());
}

function load() {
  loading ??= api<{ seen: string[] }>('GET', '/settings/guide').then(
    // joined with the device's: something dismissed offline stays dismissed
    (r) => publish(new Set([...r.seen, ...(cached() ?? []), ...(seen ?? [])])),
    () => {
      const copy = cached();
      if (copy) publish(copy);
      loading = undefined; // ask again next time
    },
  );
}

export function markSeen(keys: string[]) {
  if (keys.every((k) => seen?.has(k))) return;
  publish(new Set([...(seen ?? []), ...keys]));
  void api('PUT', '/settings/guide', { add: keys }).catch(console.error);
}

/** Another account signs in: it must not get this one's. */
export function forgetGuide() {
  seen = null;
  loading = undefined;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function useGuideSeen(): ReadonlySet<string> | null {
  useEffect(load, []);
  return useSyncExternalStore(
    (listener) => (listeners.add(listener), () => listeners.delete(listener)),
    () => seen,
  );
}
