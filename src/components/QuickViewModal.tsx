import { useEffect } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Globe,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import type { Companion } from '@/types';

interface QuickViewModalProps {
  companion: Companion | null;
  isFavourite: boolean;
  onClose: () => void;
  onToggleFavourite: (id: string) => void;
  onViewProfile: (id: string) => void;
}

export function QuickViewModal({
  companion,
  isFavourite,
  onClose,
  onToggleFavourite,
  onViewProfile,
}: QuickViewModalProps) {
  useEffect(() => {
    if (!companion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [companion, onClose]);

  if (!companion) return null;

  const isVerified = companion.verification_status === 'verified';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${companion.name}`}
    >
      <button
        type="button"
        aria-label="Close quick view"
        onClick={onClose}
        className="animate-fade-in fixed inset-0 bg-ink/55 backdrop-blur-[3px]"
      />

      <div className="animate-modal-in relative grid max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-3xl border border-stoneLine bg-white shadow-elevated md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view modal"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-ink shadow-subtle backdrop-blur transition-colors hover:bg-ink hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative aspect-[4/3] bg-linen md:aspect-auto">
          <img
            src={companion.photo_url}
            alt={`${companion.name} in ${companion.city}`}
            className="h-full w-full object-cover object-top"
          />
          <div className="absolute left-4 top-4 flex flex-col gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide backdrop-blur ${
                isVerified
                  ? 'bg-emerald-950/80 text-emerald-100'
                  : 'bg-amber-950/80 text-amber-100'
              }`}
            >
              {isVerified ? (
                <>
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" /> ID Verified
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5 text-amber-300" /> Pending Verification
                </>
              )}
            </span>
            {!companion.is_available && (
              <span className="inline-flex w-fit rounded-full bg-ink/85 px-3 py-1 text-[11px] font-semibold text-white">
                Bookings paused
              </span>
            )}
          </div>
        </div>

        <div className="editorial-scroll flex flex-col overflow-y-auto p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
                <MapPin className="h-3.5 w-3.5" /> {companion.city}
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-ink">
                {companion.name}, {companion.age}
              </h2>
            </div>
            <span className="mt-6 flex shrink-0 items-center gap-1 rounded-full bg-linen px-2.5 py-1 text-xs font-semibold text-ink">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {Number(companion.rating).toFixed(1)}
              {companion.reviews_count > 0 && (
                <span className="font-normal text-ink-muted">({companion.reviews_count})</span>
              )}
            </span>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink-secondary">{companion.bio}</p>

          <div className="mt-5 space-y-2.5 border-y border-stoneLine py-4 text-xs text-ink-secondary">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-ink-muted" />
              <span>
                {companion.is_available
                  ? `Available ${companion.available_hours} (${(companion.available_days ?? []).join(', ') || 'All week'})`
                  : 'Currently paused for new requests'}
              </span>
            </div>
            {companion.languages.length > 0 && (
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-ink-muted" />
                <span>Speaks {companion.languages.join(', ')}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              <span>Strictly platonic public outings · 18+ only</span>
            </div>
          </div>

          {companion.interests.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {companion.interests.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-stoneLine bg-canvas px-3 py-1 text-[11px] font-medium text-ink-soft"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto pt-6">
            <div className="mb-4 flex items-baseline justify-between">
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-ink-muted">
                Transparent rate
              </span>
              <p className="text-ink">
                <span className="font-display text-3xl font-semibold">₹{companion.hourly_rate}</span>
                <span className="text-sm text-ink-muted"> / hr</span>
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewProfile(companion.id);
                }}
                className="btn-primary flex-1"
              >
                Full profile &amp; book <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={isFavourite ? 'Remove from saved' : 'Save companion'}
                onClick={() => onToggleFavourite(companion.id)}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors ${
                  isFavourite
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-stoneLine bg-white text-ink hover:border-ink'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
