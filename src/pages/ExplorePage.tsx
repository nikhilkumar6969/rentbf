import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { Companion } from '@/types';
import { CompanionCard } from '@/components/CompanionCard';

interface ExplorePageProps {
  companions: Companion[];
  favourites: string[];
  initialCity?: string;
  onToggleFavourite: (id: string) => void;
  onView: (id: string) => void;
}

type SortOption = 'rating' | 'price-asc' | 'price-desc';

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

export function ExplorePage({
  companions,
  favourites,
  initialCity = 'all',
  onToggleFavourite,
  onView,
}: ExplorePageProps) {
  const [query, setQuery] = useState('');
  const [maxRate, setMaxRate] = useState<number>(2000);
  const [city, setCity] = useState(initialCity);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('rating');

  useEffect(() => {
    setCity(initialCity || 'all');
  }, [initialCity]);

  const cities = useMemo(() => {
    const set = new Set<string>(CG_CITIES);
    companions.forEach((c) => set.add(c.city));
    return Array.from(set);
  }, [companions]);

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
      return matchesQuery && matchesCity && matchesAvail && c.hourly_rate <= maxRate;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.hourly_rate - b.hourly_rate);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.hourly_rate - a.hourly_rate);
    }
    return [...list].sort((a, b) => b.rating - a.rating);
  }, [companions, query, city, availableOnly, maxRate, sortBy]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Explore Chhattisgarh companions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {filtered.length} {filtered.length === 1 ? 'companion' : 'companions'} available for
            platonic outings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-rose-500"
            />
            Available now
          </label>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-500" />
            <select
              aria-label="Sort companions"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100"
            >
              <option value="rating">Top rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Search companions by name, city, language, or interest"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, Raipur, Hindi, coffee…"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-rose-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-100 transition-colors"
          />
        </div>
        <select
          aria-label="Filter by city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100"
        >
          {cities.map((c) => (
            <option key={c} value={c}>
              {c === 'all' ? 'All Chhattisgarh cities' : c}
            </option>
          ))}
        </select>
        <label className="flex items-center justify-between gap-3 text-sm text-slate-600 sm:justify-start">
          <span className="whitespace-nowrap">Up to ₹{maxRate}/hr</span>
          <input
            type="range"
            aria-label="Maximum hourly rate"
            min={300}
            max={2000}
            step={50}
            value={maxRate}
            onChange={(e) => setMaxRate(Number(e.target.value))}
            className="w-28 accent-rose-500"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {cities.map((c) => {
          const active = city.toLowerCase() === c.toLowerCase();
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCity(c)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {c === 'all' ? 'All Cities' : c}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-200 bg-white/80 p-14 text-center">
          <p className="font-medium text-slate-600">
            {companions.length === 0
              ? 'No companions have registered yet.'
              : 'No companions match your filters.'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {companions.length === 0
              ? 'Verified companions across Chhattisgarh will appear here once they join.'
              : 'Try widening your INR budget or selecting All Cities.'}
          </p>
          {companions.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCity('all');
                setAvailableOnly(false);
                setMaxRate(2000);
              }}
              className="mt-4 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((c) => (
            <CompanionCard
              key={c.id}
              companion={c}
              isFavourite={favourites.includes(c.id)}
              onToggleFavourite={onToggleFavourite}
              onView={onView}
            />
          ))}
        </div>
      )}
    </div>
  );
}
