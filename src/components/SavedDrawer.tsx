import { useEffect } from 'react';
import { ArrowRight, Heart, MapPin, Star, X } from 'lucide-react';
import type { Companion } from '@/types';

interface SavedDrawerProps {
  open: boolean;
  companions: Companion[];
  favourites: string[];
  onClose: () => void;
  onToggleFavourite: (id: string) => void;
  onView: (id: string) => void;
  onExplore: () => void;
}

export function SavedDrawer({
  open,
  companions,
  favourites,
  onClose,
  onToggleFavourite,
  onView,
  onExplore,
}: SavedDrawerProps) {
  useEffect(() => {
    if (!open) return;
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
  }, [open, onClose]);

  if (!open) return null;

  const savedCompanions = companions.filter((c) => favourites.includes(c.id));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Saved companions"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="animate-fade-in fixed inset-0 z-0 cursor-pointer bg-ink/45 backdrop-blur-[2px]"
      />

      <aside className="animate-drawer-in relative z-10 flex h-full w-full max-w-md flex-col bg-canvas shadow-elevated">
        <div className="flex items-center justify-between border-b border-stoneLine bg-white px-6 py-5">
          <div>
            <p className="editorial-eyebrow">Shortlist</p>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-ink">
              Saved companions ({savedCompanions.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-stoneLine text-ink-secondary transition-colors hover:border-ink hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="editorial-scroll flex-1 overflow-y-auto px-6 py-5">
          {savedCompanions.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-linen text-ink-muted">
                <Heart className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-2xl font-semibold text-ink">
                No saved profiles yet
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-secondary">
                Tap the heart icon on any companion card to keep your shortlist ready before booking.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExplore();
                }}
                className="btn-primary mt-6"
              >
                Explore companions <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {savedCompanions.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-3.5 rounded-2xl border border-stoneLine bg-white p-3 shadow-subtle transition-colors hover:border-ink/20"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onView(c.id);
                    }}
                    className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-linen"
                  >
                    <img
                      src={c.photo_url}
                      alt={c.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onView(c.id);
                      }}
                      className="block truncate text-left text-sm font-semibold text-ink hover:text-brand"
                    >
                      {c.name}, {c.age}
                    </button>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-secondary">
                      <MapPin className="h-3 w-3 shrink-0" /> {c.city}
                      <span className="mx-1 text-stoneLine">·</span>
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {Number(c.rating).toFixed(1)}
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-ink">
                      ₹{c.hourly_rate}
                      <span className="text-xs font-normal text-ink-muted"> / hr</span>
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button
                      type="button"
                      aria-label={`Remove ${c.name} from saved`}
                      onClick={() => onToggleFavourite(c.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-brand transition-colors hover:bg-brand hover:text-white"
                    >
                      <Heart className="h-3.5 w-3.5 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onView(c.id);
                      }}
                      className="text-xs font-semibold text-ink underline-offset-4 hover:text-brand hover:underline"
                    >
                      View
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {savedCompanions.length > 0 && (
          <div className="border-t border-stoneLine bg-white px-6 py-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onExplore();
              }}
              className="btn-secondary w-full"
            >
              Continue exploring
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
