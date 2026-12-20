import { Heart, ShieldAlert } from 'lucide-react';
import type { Page } from '@/types';

interface FooterProps {
  onNavigate: (page: Page) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-center text-xs leading-relaxed text-amber-900">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="h-4 w-4 text-amber-700" />
            Strictly Platonic Companionship Only (18+):
          </span>{' '}
          DUOZA Chhattisgarh connects adults for public social companionship (dinners, cafés, weddings, city outings). Escort, sexual, romantic-coercion, or any illegal services are strictly prohibited under Indian law and result in permanent bans.
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-6 sm:flex-row">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500">
              <Heart className="h-4 w-4 fill-white text-white" />
            </span>
            <span className="font-bold text-slate-900">
              DUO<span className="text-rose-500">ZA</span>{' '}
              <span className="text-xs font-medium text-slate-500">Chhattisgarh</span>
            </span>
          </button>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="hover:text-rose-600"
            >
              Explore Companions
            </button>
            <button
              type="button"
              onClick={() => onNavigate('safety')}
              className="hover:text-rose-600"
            >
              Safety &amp; Platonic Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('terms')}
              className="hover:text-rose-600"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="hover:text-rose-600"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="hover:text-rose-600"
            >
              Contact Support
            </button>
          </nav>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Serving Raipur, Bilaspur, Durg-Bhilai, Korba, Raigarh, Jagdalpur &amp; Ambikapur · ©{' '}
          {new Date().getFullYear()} DUOZA Chhattisgarh. All companions are verified independent contractors.
        </p>
      </div>
    </footer>
  );
}
