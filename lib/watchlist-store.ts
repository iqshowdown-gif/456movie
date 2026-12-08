export type WatchlistPriority =
  | 'Watch soon'
  | 'Weekend picks'
  | 'Watch with family'
  | 'Explore later';

export interface WatchlistEntry {
  id: string;
  title: string;
  format: 'Movie' | 'TV Series';
  priority: WatchlistPriority;
  watched: boolean;
}

export const WATCHLIST_PRIORITIES: WatchlistPriority[] = [
  'Watch soon',
  'Weekend picks',
  'Watch with family',
  'Explore later',
];

export const INITIAL_WATCHLIST_ENTRIES: WatchlistEntry[] = [
  {
    id: 'w-1',
    title: 'Orbital Horizon (2026)',
    format: 'Movie',
    priority: 'Watch soon',
    watched: false,
  },
  {
    id: 'w-2',
    title: 'The Quiet Archive — Season 2',
    format: 'TV Series',
    priority: 'Weekend picks',
    watched: false,
  },
  {
    id: 'w-3',
    title: 'Lantern Valley Chronicles',
    format: 'Movie',
    priority: 'Watch with family',
    watched: false,
  },
  {
    id: 'w-4',
    title: 'Midnight Express Restoration (4K)',
    format: 'Movie',
    priority: 'Explore later',
    watched: false,
  },
];

export const INITIAL_WATCHLIST_JSON = JSON.stringify(INITIAL_WATCHLIST_ENTRIES);
export const WATCHLIST_STORAGE_KEY = 'cinema_gateway_watchlist_v1';
export const WATCHLIST_EVENT = 'cinema_gateway_watchlist_change';

export function subscribeWatchlist(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(WATCHLIST_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(WATCHLIST_EVENT, callback);
  };
}

export function getWatchlistSnapshot(): string {
  try {
    return window.localStorage.getItem(WATCHLIST_STORAGE_KEY) ?? INITIAL_WATCHLIST_JSON;
  } catch {
    return INITIAL_WATCHLIST_JSON;
  }
}

export function getWatchlistServerSnapshot(): string {
  return INITIAL_WATCHLIST_JSON;
}

export function readWatchlistEntries(): WatchlistEntry[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return INITIAL_WATCHLIST_ENTRIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fallback
  }
  return INITIAL_WATCHLIST_ENTRIES;
}

export function writeWatchlistEntries(next: WatchlistEntry[]) {
  try {
    window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(WATCHLIST_EVENT));
  } catch {
    // Ignore restricted storage errors
  }
}

export function addTitleToWatchlist(
  title: string,
  format: 'Movie' | 'TV Series',
  priority: WatchlistPriority = 'Watch soon'
): boolean {
  const cleaned = title.trim();
  if (!cleaned) return false;
  const current = readWatchlistEntries();
  const exists = current.some(
    (entry) => entry.title.toLowerCase() === cleaned.toLowerCase()
  );
  if (exists) return false;

  const entry: WatchlistEntry = {
    id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleaned,
    format,
    priority,
    watched: false,
  };
  writeWatchlistEntries([entry, ...current]);
  return true;
}
