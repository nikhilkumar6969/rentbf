import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import type { Companion } from '@/types';
import { CompanionCard } from '@/components/CompanionCard';

interface ExplorePageProps {
  companions: Companion[];
  loadingCompanions: boolean;
  favourites: string[];
  initialCity?: string;
  initialQuery?: string;
  onToggleFavourite: (id: string) => void;
  onView: (id: string) => void;
  onQuickView: (companion: Companion) => void;
}

type SortOption = 'rating' | 'reviews' | 'price-asc' | 'price-desc';

const CG_CITIES = [
  'all',
  'Raipur',
  'Bilaspur',
  'Durg-Bhilai',
  'Korba',
  'Raigarh',
  'Jagdalpur',
  'Ambikapur',
];

const PAGE_SIZE = 12;

export function ExplorePage({
  companions,
  loadingCompanions,
  favourites,
  initialCity = 'all',
  initialQuery = '',
  onToggleFavourite,
  onView,
  onQuickView,
}: ExplorePageProps) {
  const maxAvailableRate = useMemo(() => {
    const highest = companions.reduce((m, c) => Math.max(m, c.hourly_rate), 2000);
    return Math.max(2000, Math.ceil(highest / 100) * 100);
  }, [companions]);

  const [query, setQuery] = useState(initialQuery);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [city, setCity] = useState(initialCity);
  const [maxRate, setMaxRate] = useState<number>(maxAvailableRate);
  const [minRating, setMinRating] = useState<number>(0);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedInterest, setSelectedInterest] = useState<string>('all');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('rating');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showFilters, setShowFilters] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCity(initialCity || 'all');
  }, [initialCity]);

  useEffect(() => {
    setQuery(initialQuery || '');
  }, [initialQuery]);

  useEffect(() => {
    setMaxRate((prev) => (prev < maxAvailableRate ? maxAvailableRate : prev));
  }, [maxAvailableRate]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, city, maxRate, minRating, availableOnly, verifiedOnly, selectedInterest, selectedLanguage, sortBy]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const cities = useMemo(() => {
    const set = new Set<string>(CG_CITIES);
    companions.forEach((c) => set.add(c.city));
    return Array.from(set);
  }, [companions]);

  const allInterests = useMemo(() => {
    const counts = new Map<string, number>();
    companions.forEach((c) =>
      c.interests.forEach((i) => counts.set(i, (counts.get(i) ?? 0) + 1))
    );
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [companions]);

  const allLanguages = useMemo(() => {
    const set = new Set<string>();
    companions.forEach((c) => c.languages.forEach((l) => set.add(l)));
    return Array.from(set).sort();
  }, [companions]);

  // Live search suggestions derived strictly from real companion data
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || q.length < 1) return [];
    const results: { label: string; type: 'Profile' | 'City' | 'Interest' | 'Language'; value: string; cityFilter?: string }[] = [];
    const seen = new Set<string>();
    const add = (item: (typeof results)[number]) => {
      const k = `${item.type}:${item.label.toLowerCase()}`;
      if (!seen.has(k) && results.length < 7) {
        seen.add(k);
        results.push(item);
      }
    };
    companions.forEach((c) => {
      if (c.name.toLowerCase().includes(q)) {
        add({ label: `${c.name} (${c.city})`, type: 'Profile', value: c.name });
      }
      if (c.city.toLowerCase().includes(q)) {
        add({ label: c.city, type: 'City', value: '', cityFilter: c.city });
      }
      c.interests.forEach((i) => {
        if (i.toLowerCase().includes(q)) {
          add({ label: i, type: 'Interest', value: i });
        }
      });
      c.languages.forEach((l) => {
        if (l.toLowerCase().includes(q)) {
          add({ label: l, type: 'Language', value: l });
        }
      });
    });
    return results;
  }, [companions, query]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = companions.filter((c) => {
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.bio.toLowerCase().includes(q) ||
        c.interests.some((i) => i.toLowerCase().includes(q)) ||
        c.languages.some((l) => l.toLowerCase().includes(q));
      const matchesCity = city === 'all' || c.city.toLowerCase() === city.toLowerCase();
      const matchesAvail = !availableOnly || c.is_available;
      const matchesVerified = !verifiedOnly || c.verification_status === 'verified';
      const matchesRating = c.rating >= minRating;
      const matchesInterest =
        selectedInterest === 'all' ||
        c.interests.some((i) => i.toLowerCase() === selectedInterest.toLowerCase());
      const matchesLanguage =
        selectedLanguage === 'all' ||
        c.languages.some((l) => l.toLowerCase() === selectedLanguage.toLowerCase());
      return (
        matchesQuery &&
        matchesCity &&
        matchesAvail &&
        matchesVerified &&
        matchesRating &&
        matchesInterest &&
        matchesLanguage &&
        c.hourly_rate <= maxRate
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.hourly_rate - b.hourly_rate);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.hourly_rate - a.hourly_rate);
    }
    if (sortBy === 'reviews') {
      return [...list].sort((a, b) => b.reviews_count - a.reviews_count || b.rating - a.rating);
    }
    return [...list].sort((a, b) => b.rating - a.rating);
  }, [
    companions,
    query,
    city,
    availableOnly,
    verifiedOnly,
    minRating,
    selectedInterest,
    selectedLanguage,
    maxRate,
    sortBy,
  ]);

  const activeFilters = [
    query.trim() ? { key: 'query', label: `Search: "${query.trim()}"`, clear: () => setQuery('') } : null,
    city !== 'all' ? { key: 'city', label: `City: ${city}`, clear: () => setCity('all') } : null,
    availableOnly ? { key: 'avail', label: 'Available now', clear: () => setAvailableOnly(false) } : null,
    verifiedOnly ? { key: 'verified', label: 'ID Verified only', clear: () => setVerifiedOnly(false) } : null,
    minRating > 0 ? { key: 'rating', label: `${minRating.toFixed(1)}+ stars`, clear: () => setMinRating(0) } : null,
    selectedInterest !== 'all'
      ? { key: 'interest', label: `Interest: ${selectedInterest}`, clear: () => setSelectedInterest('all') }
      : null,
    selectedLanguage !== 'all'
      ? { key: 'lang', label: `Language: ${selectedLanguage}`, clear: () => setSelectedLanguage('all') }
      : null,
    maxRate < maxAvailableRate
      ? { key: 'rate', label: `Up to ₹${maxRate}/hr`, clear: () => setMaxRate(maxAvailableRate) }
      : null,
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const resetAll = () => {
    setQuery('');
    setCity('all');
    setAvailableOnly(false);
    setVerifiedOnly(false);
    setMinRating(0);
    setSelectedInterest('all');
    setSelectedLanguage('all');
    setMaxRate(maxAvailableRate);
  };

  const paginated = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  return (
    <div className="bg-canvas">
      {/* Header Band */}
      <div className="border-b border-stoneLine/80 bg-white">
        <div className="editorial-container py-10 sm:py-12">
          <p className="editorial-eyebrow">Chhattisgarh Directory</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="editorial-heading text-4xl sm:text-5xl">
                {city === 'all' ? 'Explore companions' : `Companions in ${city}`}
              </h1>
              <p className="mt-2 text-sm text-ink-secondary">
                {loadingCompanions
                  ? 'Loading verified listings…'
                  : `${filtered.length} ${filtered.length === 1 ? 'companion' : 'companions'} matching your criteria`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowFilters((s) => !s)}
                aria-expanded={showFilters}
                className="inline-flex items-center gap-2 rounded-full border border-stoneLine bg-canvas px-4 py-2 text-xs font-semibold text-ink transition-colors hover:border-ink"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters
                {activeFilters.length > 0 && (
                  <span className="flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                    {activeFilters.length}
                  </span>
                )}
              </button>

              <select
                aria-label="Sort companions"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-full border border-stoneLine bg-canvas px-4 py-2 text-xs font-semibold text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
              >
                <option value="rating">Sort: Top rated</option>
                <option value="reviews">Sort: Most reviewed</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Search Bar with Live Suggestions */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div ref={searchRef} className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                aria-label="Search companions by name, city, language, or interest"
                value={query}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search name, city, café, wedding, Hindi…"
                className="input-editorial rounded-full py-3 pl-11 pr-10"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-muted hover:bg-linen hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {showSuggestions && suggestions.length > 0 && (
                <ul
                  role="listbox"
                  className="animate-modal-in absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-stoneLine bg-white py-1.5 shadow-elevated"
                >
                  {suggestions.map((s) => (
                    <li key={`${s.type}:${s.label}`}>
                      <button
                        type="button"
                        onClick={() => {
                          if (s.cityFilter) {
                            setCity(s.cityFilter);
                            setQuery('');
                          } else {
                            setQuery(s.value);
                          }
                          setShowSuggestions(false);
                        }}
                        className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs transition-colors hover:bg-linen"
                      >
                        <span className="font-medium text-ink">{s.label}</span>
                        <span className="rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                          {s.type}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <select
              aria-label="Filter by city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-full border border-stoneLine bg-canvas px-4 py-3 text-sm font-medium text-ink focus:border-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-ink/10 sm:w-52"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Chhattisgarh cities' : c}
                </option>
              ))}
            </select>
          </div>

          {/* City Quick Pills */}
          <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
            {cities.map((c) => {
              const active = city.toLowerCase() === c.toLowerCase();
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCity(c)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-ink text-white shadow-subtle'
                      : 'border border-stoneLine bg-white text-ink-secondary hover:border-ink hover:text-ink'
                  }`}
                >
                  {c === 'all' ? 'All Cities' : c}
                </button>
              );
            })}
          </div>

          {/* Collapsible Advanced Filters Panel */}
          {showFilters && (
            <div className="animate-fade-in mt-5 grid gap-5 rounded-2xl border border-stoneLine bg-canvas p-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Max budget · ₹{maxRate}/hr
                </label>
                <input
                  type="range"
                  aria-label="Maximum hourly rate"
                  min={300}
                  max={maxAvailableRate}
                  step={50}
                  value={maxRate}
                  onChange={(e) => setMaxRate(Number(e.target.value))}
                  className="mt-3 w-full accent-brand"
                />
                <div className="mt-1 flex justify-between text-[10px] text-ink-muted">
                  <span>₹300</span>
                  <span>₹{maxAvailableRate}</span>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Minimum rating
                </label>
                <div className="mt-2.5 flex gap-1.5">
                  {[0, 4, 4.5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMinRating(r)}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        minRating === r
                          ? 'border-ink bg-ink text-white'
                          : 'border-stoneLine bg-white text-ink-secondary hover:border-ink'
                      }`}
                    >
                      {r === 0 ? 'Any' : (
                        <>
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {r}+
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Status &amp; Verification
                </label>
                <div className="mt-2.5 flex flex-col gap-2 text-xs text-ink-secondary">
                  <label className="flex cursor-pointer items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={verifiedOnly}
                      onChange={(e) => setVerifiedOnly(e.target.checked)}
                      className="h-4 w-4 rounded accent-brand"
                    />
                    <BadgeCheck className="h-3.5 w-3.5 text-emerald-700" /> ID Verified only
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={availableOnly}
                      onChange={(e) => setAvailableOnly(e.target.checked)}
                      className="h-4 w-4 rounded accent-brand"
                    />
                    Available now
                  </label>
                </div>
              </div>

              <div className="space-y-3">
                {allInterests.length > 0 && (
                  <div>
                    <label
                      htmlFor="filter-interest"
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
                    >
                      Interest
                    </label>
                    <select
                      id="filter-interest"
                      value={selectedInterest}
                      onChange={(e) => setSelectedInterest(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-stoneLine bg-white px-3 py-2 text-xs font-medium text-ink focus:border-ink focus:outline-none"
                    >
                      <option value="all">All interests</option>
                      {allInterests.map((i) => (
                        <option key={i} value={i}>
                          {i}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {allLanguages.length > 0 && (
                  <div>
                    <label
                      htmlFor="filter-language"
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted"
                    >
                      Language
                    </label>
                    <select
                      id="filter-language"
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-stoneLine bg-white px-3 py-2 text-xs font-medium text-ink focus:border-ink focus:outline-none"
                    >
                      <option value="all">All languages</option>
                      {allLanguages.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Filter Chips */}
          {activeFilters.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={f.clear}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stoneLine bg-linen px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-ink"
                >
                  {f.label}
                  <X className="h-3 w-3 text-ink-muted" />
                </button>
              ))}
              <button
                type="button"
                onClick={resetAll}
                className="text-xs font-semibold text-brand underline-offset-4 hover:underline"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Results Grid */}
      <div className="editorial-container py-10 sm:py-12">
        {loadingCompanions ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-2xl border border-stoneLine bg-white"
              >
                <div className="aspect-[3/4] animate-pulse bg-linen" />
                <div className="space-y-2.5 p-4">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-linen" />
                  <div className="h-3 w-full animate-pulse rounded bg-linen" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stoneLine bg-white p-14 text-center">
            <h2 className="editorial-heading text-3xl">
              {companions.length === 0
                ? 'No companions have registered yet'
                : 'No profiles match your filters'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary">
              {companions.length === 0
                ? 'Verified companions across Chhattisgarh will appear here once they join.'
                : 'Try widening your INR budget, removing a tag, or selecting All Cities.'}
            </p>
            {companions.length > 0 && (
              <button type="button" onClick={resetAll} className="btn-secondary mt-6">
                Reset all filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {paginated.map((c) => (
                <CompanionCard
                  key={c.id}
                  companion={c}
                  isFavourite={favourites.includes(c.id)}
                  onToggleFavourite={onToggleFavourite}
                  onView={onView}
                  onQuickView={onQuickView}
                />
              ))}
            </div>

            {hasMore && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                  className="btn-secondary px-8"
                >
                  Load more ({filtered.length - paginated.length} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
