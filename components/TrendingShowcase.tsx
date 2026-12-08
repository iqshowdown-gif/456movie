'use client';

import {Bookmark, Check, Film, Globe} from 'lucide-react';
import Image from 'next/image';
import {useMemo, useState} from 'react';
import TitleAvailabilityModal from '@/components/TitleAvailabilityModal';
import {SITE_CONFIG} from '@/lib/site-config';
import type {TmdbTitle} from '@/lib/tmdb';
import {addTitleToWatchlist} from '@/lib/watchlist-store';

type ShowcaseTab = 'trending' | 'releases2026' | 'popularTv';

interface TrendingShowcaseProps {
  trendingMovies: TmdbTitle[];
  releases2026: TmdbTitle[];
  popularTv: TmdbTitle[];
}

export default function TrendingShowcase({
  trendingMovies,
  releases2026,
  popularTv,
}: TrendingShowcaseProps) {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('trending');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [selectedTitle, setSelectedTitle] = useState<TmdbTitle | null>(null);
  const [savedIds, setSavedIds] = useState<Record<number, boolean>>({});
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});

  const baseItems = useMemo(() => {
    if (activeTab === 'releases2026') return releases2026;
    if (activeTab === 'popularTv') return popularTv;
    return trendingMovies;
  }, [activeTab, trendingMovies, releases2026, popularTv]);

  const availableGenres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of baseItems) {
      for (const g of item.genres) {
        counts.set(g, (counts.get(g) ?? 0) + 1);
      }
    }
    return ['All', ...Array.from(counts.keys()).slice(0, 7)];
  }, [baseItems]);

  const filteredItems = useMemo(() => {
    if (selectedGenre === 'All') return baseItems;
    return baseItems.filter((item) => item.genres.includes(selectedGenre));
  }, [baseItems, selectedGenre]);

  if (
    trendingMovies.length === 0 &&
    releases2026.length === 0 &&
    popularTv.length === 0
  ) {
    return null;
  }

  function handleTabChange(nextTab: ShowcaseTab) {
    setActiveTab(nextTab);
    setSelectedGenre('All');
  }

  function handleSave(item: TmdbTitle) {
    const format = item.mediaType === 'tv' ? 'TV Series' : 'Movie';
    addTitleToWatchlist(`${item.title} (${item.year})`, format, 'Watch soon');
    setSavedIds((prev) => ({...prev, [item.id]: true}));
    setTimeout(() => {
      setSavedIds((prev) => ({...prev, [item.id]: false}));
    }, 1800);
  }

  return (
    <section
      aria-labelledby="trending-showcase-heading"
      className="border-b border-white/10 bg-[#0A0C10]"
    >
      <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h2
              id="trending-showcase-heading"
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]"
            >
              Live Trending, 2026 Releases &amp; Popular TV
            </h2>
            <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-300">
              Preview real-time titles, ratings, runtimes, credits, and regional
              streaming options before browsing {SITE_CONFIG.brandName}.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Discovery catalog tabs"
            className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto rounded-lg border border-white/10 bg-[#131720] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'trending'}
              onClick={() => handleTabChange('trending')}
              className={`min-h-[40px] sm:min-h-0 rounded-md px-2 sm:px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'trending'
                  ? 'bg-[#E50914] text-[#F8FAFC]'
                  : 'text-slate-300 hover:text-[#F8FAFC]'
              }`}
            >
              Trending
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'releases2026'}
              onClick={() => handleTabChange('releases2026')}
              className={`min-h-[40px] sm:min-h-0 rounded-md px-2 sm:px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'releases2026'
                  ? 'bg-[#E50914] text-[#F8FAFC]'
                  : 'text-slate-300 hover:text-[#F8FAFC]'
              }`}
            >
              2026 Releases
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'popularTv'}
              onClick={() => handleTabChange('popularTv')}
              className={`min-h-[40px] sm:min-h-0 rounded-md px-2 sm:px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'popularTv'
                  ? 'bg-[#E50914] text-[#F8FAFC]'
                  : 'text-slate-300 hover:text-[#F8FAFC]'
              }`}
            >
              Popular TV
            </button>
          </div>
        </div>

        {/* Interactive Genre Filter Bar */}
        {availableGenres.length > 1 && (
          <div
            role="group"
            aria-label="Filter by genre"
            className="mt-5 flex flex-nowrap overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible items-center gap-1.5"
          >
            {availableGenres.map((genre) => {
              const isSelected = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={`min-h-[38px] sm:min-h-0 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'border-[#E50914] bg-[#E50914]/15 text-[#F8FAFC]'
                      : 'border-white/10 bg-[#131720] text-slate-300 hover:border-white/25 hover:text-[#F8FAFC]'
                  }`}
                >
                  {genre === 'All' ? 'All Genres' : genre}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const isSaved = Boolean(savedIds[item.id]);
            const showPoster = item.posterUrl && !brokenImages[item.id];

            return (
              <article
                key={`${activeTab}-${item.mediaType}-${item.id}`}
                className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#131720] transition-colors hover:border-white/20"
              >
                <div className="flex gap-4 p-4">
                  <button
                    type="button"
                    onClick={() => setSelectedTitle(item)}
                    className="relative aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0A0C10] text-left cursor-pointer group"
                  >
                    {showPoster ? (
                      <Image
                        src={item.posterUrl as string}
                        alt={`${item.title} poster`}
                        fill
                        sizes="96px"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({...prev, [item.id]: true}))
                        }
                        className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-2 text-center">
                        <Film className="h-5 w-5 text-slate-500" aria-hidden="true" />
                        <span className="text-[11px] font-medium text-slate-400 line-clamp-2">
                          {item.title}
                        </span>
                      </div>
                    )}
                  </button>

                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#F8FAFC] line-clamp-2 leading-snug">
                        {item.title}
                      </h3>

                      <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                        {item.year}
                        {item.rating > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{item.rating.toFixed(1)} ★</span>
                          </>
                        )}
                        {item.runtimeLabel && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{item.runtimeLabel}</span>
                          </>
                        )}
                      </p>

                      {item.genres.length > 0 && (
                        <p className="mt-1 text-xs text-slate-400 line-clamp-1">
                          {item.genres.join(' · ')}
                        </p>
                      )}

                      {item.overview && (
                        <p className="mt-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-300 line-clamp-3">
                          {item.overview}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {(item.director || item.cast.length > 0) && (
                  <div className="border-t border-white/8 px-4 py-2.5 text-[11px] text-slate-400 line-clamp-1">
                    {item.director && (
                      <span>
                        {item.mediaType === 'tv' ? 'Creator: ' : 'Dir: '}
                        <span className="text-slate-300">{item.director}</span>
                      </span>
                    )}
                    {item.director && item.cast.length > 0 && (
                      <span aria-hidden="true"> · </span>
                    )}
                    {item.cast.length > 0 && (
                      <span>
                        Cast:{' '}
                        <span className="text-slate-300">
                          {item.cast.join(', ')}
                        </span>
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-auto flex items-center gap-2 border-t border-white/8 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSelectedTitle(item)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-white/8 px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-white/14 transition-colors whitespace-nowrap cursor-pointer min-h-[44px] sm:min-h-[36px]"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Where to Watch</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSave(item)}
                    aria-label={`Save ${item.title} to watchlist`}
                    className="inline-flex min-h-[44px] sm:min-h-[36px] items-center justify-center gap-1.5 rounded-md border border-white/10 bg-[#0A0C10] px-3.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-[#F8FAFC] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Saved</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>Save</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <TitleAvailabilityModal
        title={selectedTitle}
        onClose={() => setSelectedTitle(null)}
      />
    </section>
  );
}
