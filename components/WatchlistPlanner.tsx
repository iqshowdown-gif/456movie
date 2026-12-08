'use client';

import {Check, Film, Plus, Search, Trash2} from 'lucide-react';
import Image from 'next/image';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type {TmdbTitle} from '@/lib/tmdb';
import {
  INITIAL_WATCHLIST_ENTRIES,
  WATCHLIST_PRIORITIES,
  type WatchlistEntry,
  type WatchlistPriority,
  addTitleToWatchlist,
  getWatchlistServerSnapshot,
  getWatchlistSnapshot,
  subscribeWatchlist,
  writeWatchlistEntries,
} from '@/lib/watchlist-store';

export default function WatchlistPlanner() {
  const [activePriority, setActivePriority] =
    useState<WatchlistPriority>('Watch soon');
  const rawJson = useSyncExternalStore(
    subscribeWatchlist,
    getWatchlistSnapshot,
    getWatchlistServerSnapshot
  );
  const [newTitle, setNewTitle] = useState('');
  const [newFormat, setNewFormat] = useState<'Movie' | 'TV Series'>('Movie');
  const [suggestions, setSuggestions] = useState<TmdbTitle[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const entries = useMemo<WatchlistEntry[]>(() => {
    try {
      const parsed = JSON.parse(rawJson);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // Fallback to defaults
    }
    return INITIAL_WATCHLIST_ENTRIES;
  }, [rawJson]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = newTitle.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(trimmed)}`,
          {signal: controller.signal}
        );
        if (res.ok) {
          const data = (await res.json()) as {results?: TmdbTitle[]};
          setSuggestions(Array.isArray(data.results) ? data.results : []);
        }
      } catch {
        // Ignore aborted requests
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [newTitle]);

  const activeSuggestions = newTitle.trim().length >= 2 ? suggestions : [];

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newTitle.trim();
    if (!cleaned) return;
    addTitleToWatchlist(cleaned, newFormat, activePriority);
    setNewTitle('');
    setShowDropdown(false);
  }

  function handlePickSuggestion(item: TmdbTitle) {
    const format: 'Movie' | 'TV Series' =
      item.mediaType === 'tv' ? 'TV Series' : 'Movie';
    addTitleToWatchlist(`${item.title} (${item.year})`, format, activePriority);
    setNewTitle('');
    setShowDropdown(false);
  }

  function toggleWatched(id: string) {
    writeWatchlistEntries(
      entries.map((entry) =>
        entry.id === id ? {...entry, watched: !entry.watched} : entry
      )
    );
  }

  function removeEntry(id: string) {
    writeWatchlistEntries(entries.filter((entry) => entry.id !== id));
  }

  const visibleEntries = entries.filter(
    (entry) => entry.priority === activePriority
  );

  return (
    <div className="mt-8 rounded-xl border border-white/10 bg-[#131720] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <h3 className="font-display text-base sm:text-lg font-semibold text-[#F8FAFC]">
            Interactive Watchlist Priority Organizer
          </h3>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-400">
            Search real movies and TV series via TMDB or add your own picks
            across the four priority tiers.
          </p>
        </div>
        <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
          {entries.length} {entries.length === 1 ? 'title' : 'titles'} saved
          locally
        </span>
      </div>

      {/* Priority Tabs */}
      <div
        role="tablist"
        aria-label="Watchlist priority levels"
        className="mt-4 grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 rounded-lg bg-[#0A0C10] p-1 border border-white/8"
      >
        {WATCHLIST_PRIORITIES.map((priority) => {
          const isActive = activePriority === priority;
          const count = entries.filter((e) => e.priority === priority).length;
          return (
            <button
              key={priority}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActivePriority(priority)}
              className={`min-h-[42px] sm:min-h-0 px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#E50914] text-[#F8FAFC]'
                  : 'text-slate-300 hover:text-[#F8FAFC] hover:bg-white/5'
              }`}
            >
              {priority}{' '}
              <span className="ml-1 opacity-75 tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Search & Add Title Form */}
      <div ref={dropdownRef} className="relative mt-4">
        <form
          onSubmit={handleAdd}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={newTitle}
              onFocus={() => setShowDropdown(true)}
              onChange={(e) => {
                const val = e.target.value;
                setNewTitle(val);
                setShowDropdown(true);
                if (val.trim().length < 2) {
                  setIsSearching(false);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setShowDropdown(false);
                }
              }}
              placeholder={`Search TMDB or add to "${activePriority}"...`}
              aria-label="Search TMDB or enter title name"
              className="h-11 sm:h-10 w-full rounded-md border border-white/12 bg-[#0A0C10] pl-9 pr-3.5 text-sm text-[#F8FAFC] placeholder:text-slate-500 focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex gap-2.5">
            <select
              value={newFormat}
              onChange={(e) =>
                setNewFormat(e.target.value as 'Movie' | 'TV Series')
              }
              aria-label="Format"
              className="h-11 sm:h-10 rounded-md border border-white/12 bg-[#0A0C10] px-3 text-sm text-[#F8FAFC] focus:border-[#E50914] focus:outline-none"
            >
              <option value="Movie">Movie</option>
              <option value="TV Series">TV Series</option>
            </select>

            <button
              type="submit"
              className="inline-flex h-11 sm:h-10 items-center justify-center gap-1.5 rounded-md border border-white/15 bg-white/8 px-4 text-sm font-medium text-[#F8FAFC] hover:bg-white/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add to Queue</span>
            </button>
          </div>
        </form>

        {showDropdown && newTitle.trim().length >= 2 && (
          <div className="absolute left-0 right-0 z-20 mt-1.5 max-h-64 overflow-y-auto rounded-lg border border-white/12 bg-[#0A0C10] p-1.5 shadow-2xl">
            <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
              {isSearching
                ? 'Searching TMDB...'
                : `Select a match to add to "${activePriority}"`}
            </p>
            {!isSearching && activeSuggestions.length === 0 ? (
              <p className="px-2.5 py-2 text-xs text-slate-400">
                No TMDB matches — press &quot;Add to Queue&quot; to save it as a
                custom title.
              </p>
            ) : (
              <ul className="divide-y divide-white/5">
                {activeSuggestions.map((item) => (
                  <li key={`wl-${item.mediaType}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() => handlePickSuggestion(item)}
                      className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <div className="relative flex h-10 w-7 shrink-0 items-center justify-center overflow-hidden rounded border border-white/10 bg-[#131720]">
                        {item.posterUrl ? (
                          <Image
                            src={item.posterUrl}
                            alt={item.title}
                            fill
                            sizes="28px"
                            referrerPolicy="no-referrer"
                            className="object-cover"
                          />
                        ) : (
                          <Film
                            className="h-3.5 w-3.5 text-slate-500"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-xs sm:text-sm font-medium text-[#F8FAFC]">
                          {item.title}
                        </span>
                        <span className="block text-[11px] text-slate-400 tabular-nums">
                          {item.year} ·{' '}
                          {item.mediaType === 'tv' ? 'TV Series' : 'Movie'}
                          {item.rating > 0
                            ? ` · ${item.rating.toFixed(1)} ★`
                            : ''}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-[#E50914] whitespace-nowrap">
                        + {activePriority}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Queue List */}
      <ul className="mt-4 divide-y divide-white/8">
        {visibleEntries.length === 0 ? (
          <li className="py-6 text-center text-sm text-slate-400">
            No titles queued under {activePriority} yet. Search above or save
            from Live Discovery.
          </li>
        ) : (
          visibleEntries.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-3 py-3"
            >
              <button
                type="button"
                onClick={() => toggleWatched(entry.id)}
                className="flex items-center gap-3 text-left group cursor-pointer"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    entry.watched
                      ? 'border-[#E50914] bg-[#E50914] text-[#F8FAFC]'
                      : 'border-white/25 bg-[#0A0C10] group-hover:border-white/50'
                  }`}
                >
                  {entry.watched && <Check className="h-3.5 w-3.5" />}
                </span>
                <div>
                  <span
                    className={`block text-sm font-medium ${
                      entry.watched
                        ? 'text-slate-500 line-through'
                        : 'text-[#F8FAFC]'
                    }`}
                  >
                    {entry.title}
                  </span>
                  <span className="text-xs text-slate-400">
                    {entry.format} · {entry.priority}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => removeEntry(entry.id)}
                aria-label={`Remove ${entry.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-white/5 hover:text-[#F8FAFC] transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
