import { BadgeCheck, Clock, Eye, Heart, MapPin, Star } from 'lucide-react';
import type { Companion } from '@/types';

interface CompanionCardProps {
  companion: Companion;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
  onView: (id: string) => void;
  onQuickView?: (companion: Companion) => void;
}

export function CompanionCard({
  companion,
  isFavourite,
  onToggleFavourite,
  onView,
  onQuickView,
}: CompanionCardProps) {
  const isVerified = companion.verification_status === 'verified';

  return (
    <article className="editorial-card-interactive group flex h-full flex-col overflow-hidden">
      <div className="relative aspect-[3/4] overflow-hidden bg-linen">
        <button
          type="button"
          onClick={() => onView(companion.id)}
          aria-label={`View ${companion.name}'s profile`}
          className="block h-full w-full text-left"
        >
          <img
            src={companion.photo_url}
            alt={`${companion.name}, platonic companion in ${companion.city}`}
            loading="lazy"
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-editorial group-hover:scale-[1.05]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent" />
        </button>

        {/* Top-left Status Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide backdrop-blur-md ${
              isVerified
                ? 'bg-emerald-950/75 text-emerald-100'
                : 'bg-amber-950/75 text-amber-100'
            }`}
          >
            {isVerified ? (
              <>
                <BadgeCheck className="h-3 w-3 text-emerald-300" /> ID Verified
              </>
            ) : (
              <>
                <Clock className="h-3 w-3 text-amber-300" /> Pending ID
              </>
            )}
          </span>
          {!companion.is_available && (
            <span className="inline-flex w-fit rounded-full bg-ink/80 px-2.5 py-0.5 text-[10px] font-semibold text-white/90 backdrop-blur-md">
              Paused
            </span>
          )}
        </div>

        {/* Top-right Action Buttons */}
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onToggleFavourite(companion.id)}
            aria-label={isFavourite ? `Remove ${companion.name} from saved` : `Save ${companion.name}`}
            aria-pressed={isFavourite}
            className={`flex h-9 w-9 items-center justify-center rounded-full shadow-subtle backdrop-blur-md transition-all duration-200 hover:scale-105 active:scale-95 ${
              isFavourite
                ? 'bg-brand text-white'
                : 'bg-white/95 text-ink hover:bg-white hover:text-brand'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
          </button>

          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(companion)}
              aria-label={`Quick view ${companion.name}`}
              title="Quick view"
              className="flex h-9 w-9 translate-y-1 items-center justify-center rounded-full bg-white/95 text-ink opacity-0 shadow-subtle backdrop-blur-md transition-all duration-300 ease-editorial hover:bg-ink hover:text-white focus:translate-y-0 focus:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Bottom Identity Scrim */}
        <div className="pointer-events-none absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <h3 className="truncate font-display text-2xl font-semibold leading-tight tracking-tight">
              {companion.name}, {companion.age}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-white/85">
              <MapPin className="h-3 w-3 shrink-0" /> {companion.city}
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-ink/55 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md">
            <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
            {Number(companion.rating).toFixed(1)}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-secondary">
          {companion.bio}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {companion.interests.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-stoneLine bg-canvas px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-ink-soft"
            >
              {tag}
            </span>
          ))}
          {companion.interests.length > 2 && (
            <span className="text-[10px] font-medium text-ink-muted">
              +{companion.interests.length - 2}
            </span>
          )}
        </div>

        <p className="mt-2.5 text-[11px] text-ink-muted">
          {companion.is_available ? `Hours · ${companion.available_hours}` : 'Temporarily unavailable'}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-stoneLine/80 pt-3.5">
          <div>
            <span className="font-display text-2xl font-semibold text-ink">
              ₹{companion.hourly_rate}
            </span>
            <span className="text-xs text-ink-muted"> / hr</span>
          </div>
          <button
            type="button"
            onClick={() => onView(companion.id)}
            className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition-all duration-300 ease-editorial hover:bg-brand active:scale-95"
          >
            View profile
          </button>
        </div>
      </div>
    </article>
  );
}
