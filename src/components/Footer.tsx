import { Heart, Mail, MapPin, ShieldAlert } from 'lucide-react';
import type { Page } from '@/types';

interface FooterProps {
  onNavigate: (page: Page, options?: { city?: string }) => void;
}

const CITIES = ['Raipur', 'Bilaspur', 'Durg-Bhilai', 'Korba', 'Raigarh', 'Jagdalpur', 'Ambikapur'];

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-auto border-t border-stoneLine bg-ink text-white">
      <div className="editorial-container py-14 sm:py-16">
        {/* Strictly Platonic Compliance Banner */}
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-white/15 bg-white/[0.04] p-5 sm:flex-row sm:items-center sm:gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-amber-300">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <p className="text-xs leading-relaxed text-white/80">
            <strong className="font-semibold text-white">
              Strictly Platonic Companionship Only (18+):
            </strong>{' '}
            DUOZA Chhattisgarh connects adults exclusively for respectful, public social outings
            (cafés, dinners, weddings, family gatherings, and city walks). Escort, sexual, or any
            illegal services are strictly prohibited under Indian law and lead to permanent bans.
          </p>
        </div>

        {/* Multi-column editorial links */}
        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white">
                <Heart className="h-4 w-4 fill-current" />
              </span>
              <span className="font-display text-2xl font-semibold tracking-[0.04em] text-white">
                DUO<span className="text-rose-400">ZA</span>
              </span>
            </button>
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-white/65">
              Chhattisgarh&apos;s verified marketplace for polite, dependable, strictly platonic
              companionship with transparent INR hourly rates.
            </p>
            <div className="mt-5 space-y-2 text-xs text-white/70">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-rose-400" />
                Pandri, Raipur · Chhattisgarh, India
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-rose-400" />
                support@duoza.in
              </p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
              Cities
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-white/75">
              {CITIES.map((city) => (
                <li key={city}>
                  <button
                    type="button"
                    onClick={() => onNavigate('explore', { city })}
                    className="transition-colors hover:text-white"
                  >
                    Companions in {city}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
              Platform
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="transition-colors hover:text-white"
                >
                  Explore All Companions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('bookings')}
                  className="transition-colors hover:text-white"
                >
                  My Bookings &amp; Receipts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="transition-colors hover:text-white"
                >
                  Sign In / Join as Companion
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="transition-colors hover:text-white"
                >
                  Contact Support
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
              Trust &amp; Policies
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-white/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('safety')}
                  className="transition-colors hover:text-white"
                >
                  Safety &amp; Platonic Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="transition-colors hover:text-white"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="transition-colors hover:text-white"
                >
                  Privacy Policy (DPDP)
                </button>
              </li>
              <li className="pt-2 text-[11px] leading-relaxed text-white/50">
                India Emergency: <strong className="text-white/80">112</strong> · Women Helpline:{' '}
                <strong className="text-white/80">1091</strong> · Police:{' '}
                <strong className="text-white/80">100</strong>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-[11px] text-white/55 sm:flex-row">
          <p>
            © {new Date().getFullYear()} DUOZA Chhattisgarh. All companions are independent
            verified contractors.
          </p>
          <p>Transparent INR (₹) pricing · Public venues only · 18+</p>
        </div>
      </div>
    </footer>
  );
}
