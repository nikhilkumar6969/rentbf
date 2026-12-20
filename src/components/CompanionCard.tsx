import { BadgeCheck, Clock, Heart, MapPin, Star } from 'lucide-react';
import type { Companion } from '@/types';

interface CompanionCardProps {
  companion: Companion;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
  onView: (id: string) => void;
}

export function CompanionCard({
  companion,
  isFavourite,
  onToggleFavourite,
  onView,
}: CompanionCardProps) {
  const isVerified = companion.verification_status === 'verified';

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-rose-900/10">
      <div className="relative aspect-[3/4] overflow-hidden">
        <img
          src={companion.photo_url}
          alt={`${companion.name} in ${companion.city}`}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <button
          type="button"
          onClick={() => onToggleFavourite(companion.id)}
          aria-label={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          className="absolute right-3 top-3 rounded-full bg-white/95 p-2 shadow-sm backdrop-blur transition-transform hover:scale-110 active:scale-95"
        >
          <Heart
            className={`h-4 w-4 ${isFavourite ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`}
          />
        </button>
        <div className="absolute left-3 top-3 flex flex-col gap-1">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur ${
              isVerified
                ? 'bg-emerald-950/75 text-emerald-200'
                : 'bg-amber-950/75 text-amber-200'
            }`}
          >
            {isVerified ? (
              <>
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" /> ID Verified
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 text-amber-300" /> Pending ID
              </>
            )}
          </span>
          {!companion.is_available && (
            <span className="inline-flex w-fit rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur">
              Paused
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold leading-tight">
              {companion.name}, {companion.age}
            </h3>
            <p className="flex items-center gap-1 text-xs text-white/90">
              <MapPin className="h-3 w-3 shrink-0" /> {companion.city}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-xs font-semibold backdrop-blur">
            <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
            {Number(companion.rating).toFixed(1)}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">{companion.bio}</p>
        <p className="mt-2 text-[11px] font-medium text-slate-500">
          {companion.is_available ? `Hours: ${companion.available_hours}` : 'Temporarily unavailable'}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {companion.interests.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-medium text-rose-700"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center justify-between pt-4">
          <p className="text-sm">
            <span className="text-lg font-bold text-slate-900">₹{companion.hourly_rate}</span>
            <span className="text-slate-500"> / hr</span>
          </p>
          <button
            type="button"
            onClick={() => onView(companion.id)}
            className="rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-rose-600 active:scale-95"
          >
            View profile
          </button>
        </div>
      </div>
    </article>
  );
}
