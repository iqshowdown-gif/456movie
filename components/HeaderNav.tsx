'use client';

import {Film, Menu, Search, X} from 'lucide-react';
import Image from 'next/image';
import {useEffect, useMemo, useRef, useState} from 'react';
import TitleAvailabilityModal from '@/components/TitleAvailabilityModal';
import {NAV_ITEMS, SEARCHABLE_SECTIONS, SITE_CONFIG} from '@/lib/site-config';
import type {TmdbTitle} from '@/lib/tmdb';

export default function HeaderNav() {
  const [query, setQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [tmdbResults, setTmdbResults] = useState<TmdbTitle[]>([]);
  const [isSearchingTmdb, setIsSearchingTmdb] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState<TmdbTitle | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const filteredSections = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return SEARCHABLE_SECTIONS.slice(0, 4);
    return SEARCHABLE_SECTIONS.filter(
      (item) =>
        item.title.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(normalized))
    ).slice(0, 4);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearchingTmdb(true);
      try {
        const res = await fetch(
          `/api/tmdb/search?q=${encodeURIComponent(trimmed)}`,
          {signal: controller.signal}
        );
        if (res.ok) {
          const data = (await res.json()) as {results?: TmdbTitle[]};
          setTmdbResults(Array.isArray(data.results) ? data.results : []);
        }
      } catch {
        // Ignore aborted or failed requests cleanly
      } finally {
        setIsSearchingTmdb(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const activeTmdbResults = query.trim().length >= 2 ? tmdbResults : [];

  function navigateToSection(id: string) {
    setIsSearchOpen(false);
    setIsMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeTmdbResults.length > 0) {
      setIsSearchOpen(false);
      setSelectedTitle(activeTmdbResults[0]);
      return;
    }
    if (filteredSections.length > 0) {
      navigateToSection(filteredSections[0].id);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0C10]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1200px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Logo */}
          <a
            href="#top"
            aria-label={`${SITE_CONFIG.brandName} home`}
            className="inline-flex items-center shrink-0 transition-opacity hover:opacity-90"
          >
            <Image
              src="/logo.png"
              alt={`${SITE_CONFIG.brandName} logo`}
              width={154}
              height={44}
              priority
              referrerPolicy="no-referrer"
              className="h-9 sm:h-11 w-auto object-contain"
            />
          </a>

          {/* Zone 2: Clean Anchor Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-300 hover:text-[#F8FAFC] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: Subtle Search Bar + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <div ref={searchContainerRef} className="relative">
              <form
                onSubmit={handleSearchSubmit}
                role="search"
                className="relative flex items-center"
              >
                <Search
                  className="pointer-events-none absolute left-2.5 sm:left-3 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onFocus={() => setIsSearchOpen(true)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQuery(val);
                    setIsSearchOpen(true);
                    if (val.trim().length < 2) {
                      setIsSearchingTmdb(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsSearchOpen(false);
                    }
                  }}
                  placeholder="Search..."
                  aria-label="Search movies, TV shows, or guide sections"
                  className="h-10 sm:h-9 w-32 min-[380px]:w-44 sm:w-52 lg:w-60 rounded-md border border-white/12 bg-[#131720] pl-8 pr-2.5 sm:pr-3 text-xs sm:text-sm text-[#F8FAFC] placeholder:text-slate-400 focus:border-[#E50914] focus:outline-none transition-colors"
                />
              </form>

              {isSearchOpen && (
                <div
                  role="listbox"
                  aria-label="Search results"
                  className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 max-h-[75vh] sm:w-96 overflow-y-auto rounded-lg border border-white/12 bg-[#131720] p-2 shadow-2xl shadow-black/75 z-50"
                >
                  {query.trim().length >= 2 && (
                    <div className="mb-2 border-b border-white/10 pb-2">
                      <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                        {isSearchingTmdb
                          ? 'Searching TMDB catalog...'
                          : 'Movies & TV Shows'}
                      </p>

                      {!isSearchingTmdb && activeTmdbResults.length === 0 ? (
                        <p className="px-2.5 py-1.5 text-xs text-slate-400">
                          No matching titles found on TMDB.
                        </p>
                      ) : (
                        <ul className="space-y-0.5">
                          {activeTmdbResults.map((item) => (
                            <li key={`${item.mediaType}-${item.id}`}>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsSearchOpen(false);
                                  setSelectedTitle(item);
                                }}
                                className="flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-white/5 cursor-pointer"
                              >
                                <div className="relative flex h-11 w-8 shrink-0 items-center justify-center overflow-hidden rounded border border-white/10 bg-[#0A0C10]">
                                  {item.posterUrl ? (
                                    <Image
                                      src={item.posterUrl}
                                      alt={item.title}
                                      fill
                                      sizes="32px"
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
                                    {item.mediaType === 'tv'
                                      ? 'TV Series'
                                      : 'Movie'}
                                    {item.rating > 0
                                      ? ` · ${item.rating.toFixed(1)} ★`
                                      : ''}
                                  </span>
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                      Guide Sections
                    </p>
                    {filteredSections.length === 0 ? (
                      <p className="px-2.5 py-2 text-xs text-slate-400">
                        No matching guide sections.
                      </p>
                    ) : (
                      <ul className="divide-y divide-white/5">
                        {filteredSections.map((section) => (
                          <li key={section.id}>
                            <button
                              type="button"
                              onClick={() => navigateToSection(section.id)}
                              className="flex w-full flex-col items-start rounded px-2.5 py-2 text-left transition-colors hover:bg-white/5 cursor-pointer"
                            >
                              <span className="text-[11px] font-medium text-slate-400">
                                {section.category}
                              </span>
                              <span className="text-xs sm:text-sm font-medium text-[#F8FAFC] line-clamp-1">
                                {section.title}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-expanded={isMobileMenuOpen}
              aria-label={
                isMobileMenuOpen
                  ? 'Close navigation menu'
                  : 'Open navigation menu'
              }
              className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-md border border-white/12 bg-[#131720] text-slate-200 hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              {isMobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-white/10 bg-[#0A0C10] px-4 py-2 md:hidden"
          >
            <div className="grid grid-cols-4 gap-2">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-md text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-[#F8FAFC] whitespace-nowrap transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <TitleAvailabilityModal
        title={selectedTitle}
        onClose={() => setSelectedTitle(null)}
      />
    </>
  );
}
