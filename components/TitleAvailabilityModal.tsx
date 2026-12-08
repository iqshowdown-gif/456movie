'use client';

import {Bookmark, Check, ExternalLink, Film, Globe, X} from 'lucide-react';
import Image from 'next/image';
import {useEffect, useState} from 'react';
import {SITE_CONFIG, openMainWebsite} from '@/lib/site-config';
import type {
  RegionalWatchAvailability,
  TmdbTitle,
  WatchProviderItem,
} from '@/lib/tmdb';
import {
  WATCHLIST_PRIORITIES,
  type WatchlistPriority,
  addTitleToWatchlist,
} from '@/lib/watchlist-store';

const COUNTRY_OPTIONS = [
  {code: 'US', label: 'United States (US)'},
  {code: 'GB', label: 'United Kingdom (GB)'},
  {code: 'CA', label: 'Canada (CA)'},
  {code: 'AU', label: 'Australia (AU)'},
  {code: 'LK', label: 'Sri Lanka (LK)'},
  {code: 'IN', label: 'India (IN)'},
  {code: 'SG', label: 'Singapore (SG)'},
  {code: 'DE', label: 'Germany (DE)'},
  {code: 'FR', label: 'France (FR)'},
  {code: 'JP', label: 'Japan (JP)'},
];

interface TitleAvailabilityModalProps {
  title: TmdbTitle | null;
  onClose: () => void;
}

function ProviderGroup({
  heading,
  items,
}: {
  heading: string;
  items: WatchProviderItem[];
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="text-xs font-semibold text-slate-400">{heading}</h4>
      <ul className="mt-2 flex flex-wrap gap-2.5">
        {items.map((provider) => (
          <li
            key={provider.providerId}
            className="flex items-center gap-2 rounded-md border border-white/10 bg-[#0A0C10] px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC]"
          >
            {provider.logoUrl && (
              <Image
                src={provider.logoUrl}
                alt={provider.providerName}
                width={20}
                height={20}
                referrerPolicy="no-referrer"
                className="h-5 w-5 rounded object-cover"
              />
            )}
            <span>{provider.providerName}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function TitleAvailabilityModal({
  title,
  onClose,
}: TitleAvailabilityModalProps) {
  const [country, setCountry] = useState('US');
  const [priority, setPriority] = useState<WatchlistPriority>('Watch soon');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availability, setAvailability] =
    useState<RegionalWatchAvailability | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!title) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [title, onClose]);

  useEffect(() => {
    if (!title) return;
    let cancelled = false;
    const activeTitle = title;

    async function loadProviders() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/tmdb/providers?type=${activeTitle.mediaType}&id=${activeTitle.id}&country=${country}`
        );
        if (!res.ok) {
          throw new Error('Failed to load availability');
        }
        const data = (await res.json()) as RegionalWatchAvailability;
        if (!cancelled) {
          setAvailability(data);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load regional provider data right now.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProviders();
    return () => {
      cancelled = true;
    };
  }, [title, country]);

  if (!title) return null;

  function handleSaveWatchlist() {
    if (!title) return;
    const format = title.mediaType === 'tv' ? 'TV Series' : 'Movie';
    addTitleToWatchlist(`${title.title} (${title.year})`, format, priority);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }

  const hasAnyProvider =
    availability &&
    (availability.flatrate.length > 0 ||
      availability.free.length > 0 ||
      availability.ads.length > 0 ||
      availability.rent.length > 0 ||
      availability.buy.length > 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="availability-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl sm:rounded-xl border border-white/12 bg-[#131720] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-start gap-4">
            <div className="relative hidden sm:flex h-24 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-white/10 bg-[#0A0C10]">
              {title.posterUrl ? (
                <Image
                  src={title.posterUrl}
                  alt={title.title}
                  fill
                  sizes="64px"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              ) : (
                <Film className="h-5 w-5 text-slate-500" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="availability-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]"
              >
                {title.title}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-400 tabular-nums">
                {title.year}
                <span aria-hidden="true"> · </span>
                {title.mediaType === 'tv' ? 'TV Series' : 'Movie'}
                {title.runtimeLabel && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{title.runtimeLabel}</span>
                  </>
                )}
                {title.rating > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{title.rating.toFixed(1)} / 10</span>
                  </>
                )}
                {title.genres.length > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{title.genres.join(', ')}</span>
                  </>
                )}
              </p>
              {(title.director || title.cast.length > 0) && (
                <p className="mt-1.5 text-xs text-slate-400">
                  {title.director && <span>Directed by {title.director}</span>}
                  {title.director && title.cast.length > 0 && (
                    <span aria-hidden="true"> · </span>
                  )}
                  {title.cast.length > 0 && (
                    <span>Starring {title.cast.join(', ')}</span>
                  )}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close availability modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/5 hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {title.overview && (
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            {title.overview}
          </p>
        )}

        {/* Regional Country Selector */}
        <div className="mt-5 rounded-lg border border-white/10 bg-[#0A0C10]/60 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              <Globe className="h-4 w-4 text-[#E50914]" aria-hidden="true" />
              <span>Regional Viewing Availability</span>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-400">
              <span>Country:</span>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                aria-label="Select country for streaming availability"
                className="h-9 rounded-md border border-white/12 bg-[#131720] px-2.5 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#E50914] focus:outline-none"
              >
                {COUNTRY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4">
            {loading ? (
              <p className="text-xs sm:text-sm text-slate-400">
                Checking regional watch providers...
              </p>
            ) : error ? (
              <p className="text-xs sm:text-sm text-amber-300">{error}</p>
            ) : !hasAnyProvider ? (
              <p className="text-xs sm:text-sm text-slate-400">
                No active streaming, rental, or purchase providers are listed on
                TMDB for {country} right now. Try selecting another region or
                explore the main {SITE_CONFIG.brandName} catalog.
              </p>
            ) : (
              <div className="space-y-4">
                <ProviderGroup heading="Stream (Subscription)" items={availability.flatrate} />
                <ProviderGroup heading="Free Streaming" items={availability.free} />
                <ProviderGroup heading="Ad-Supported Streaming" items={availability.ads} />
                <ProviderGroup heading="Digital Rental" items={availability.rent} />
                <ProviderGroup heading="Digital Purchase" items={availability.buy} />
                {availability.tmdbWatchLink && (
                  <p className="pt-1 text-[11px] text-slate-400">
                    Regional watch data sourced via TMDB / JustWatch.{' '}
                    <a
                      href={availability.tmdbWatchLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-300 underline underline-offset-2 hover:text-[#F8FAFC]"
                    >
                      <span>View TMDB region sheet</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/10 pt-4">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as WatchlistPriority)}
              aria-label="Watchlist priority tier"
              className="h-11 sm:h-10 rounded-md border border-white/12 bg-[#0A0C10] px-3 text-xs sm:text-sm text-[#F8FAFC] focus:border-[#E50914] focus:outline-none"
            >
              {WATCHLIST_PRIORITIES.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSaveWatchlist}
              className="inline-flex h-11 sm:h-10 items-center justify-center gap-2 rounded-md border border-white/12 bg-white/8 px-4 text-xs sm:text-sm font-medium text-[#F8FAFC] hover:bg-white/14 transition-colors whitespace-nowrap cursor-pointer"
            >
              {savedNotice ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                  <span>Add to Watchlist</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={openMainWebsite}
            className="inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center rounded-md bg-[#E50914] px-5 text-sm font-semibold text-[#F8FAFC] hover:bg-[#f6121d] transition-colors whitespace-nowrap cursor-pointer"
          >
            Explore on {SITE_CONFIG.brandName} →
          </button>
        </div>
      </div>
    </div>
  );
}
