import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Star,
  UserCheck,
} from 'lucide-react';
import type { Companion, Page } from '@/types';
import { CompanionCard } from '@/components/CompanionCard';
import { experienceImages, heroImage } from '@/lib/images';

interface HomePageProps {
  companions: Companion[];
  loadingCompanions: boolean;
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onView: (id: string) => void;
  onQuickView: (companion: Companion) => void;
  onExplore: (city?: string, query?: string) => void;
  onNavigate: (page: Page) => void;
}

const experiences = [
  {
    title: 'Café & dinner company',
    subtitle: 'Conversations & evenings',
    text: 'A warm, respectful plus-one for weekend dinners, Telibandha cafés, or family gatherings.',
    img: experienceImages.dinner,
    query: 'café',
  },
  {
    title: 'City & lakefront walks',
    subtitle: 'Outdoor & sightseeing',
    text: 'Evening Marine Drive Raipur strolls, Maitri Bagh visits, and candid photos to keep.',
    img: experienceImages.beach,
    query: 'walk',
  },
  {
    title: 'Weddings & festive events',
    subtitle: 'Celebrations & galas',
    text: 'Sangeet nights, receptions, and office events across Chhattisgarh — poised and dependable.',
    img: experienceImages.wedding,
    query: 'wedding',
  },
];

const steps = [
  {
    num: '01',
    icon: UserCheck,
    title: 'Browse verified profiles',
    text: 'Explore companions across Raipur, Bilaspur, Durg-Bhilai, and Korba by city, interests, languages, and transparent INR rate.',
  },
  {
    num: '02',
    icon: CalendarCheck,
    title: 'Book with clarity',
    text: 'Select your public venue activity, date, time slot, and duration. Pay via UPI, Card, or directly at the public meetup.',
  },
  {
    num: '03',
    icon: ShieldCheck,
    title: 'Meet safely in public',
    text: 'Every outing is strictly platonic and 18+ only, backed by ID checks, in-app chat, and instant report or block tools.',
  },
];

const trustPillars = [
  {
    icon: BadgeCheck,
    title: 'Government ID Review',
    text: 'Companions submit Aadhaar, PAN, or Driving License details reviewed before receiving an ID Verified badge.',
  },
  {
    icon: ShieldCheck,
    title: 'Public Venues Only',
    text: 'All bookings are restricted to well-lit cafés, restaurants, malls, parks, and hosted social events.',
  },
  {
    icon: Star,
    title: 'Verified Booking Reviews',
    text: 'Only authenticated customers with confirmed or completed bookings can post ratings and reviews.',
  },
  {
    icon: ShieldAlert,
    title: 'Report & Block Controls',
    text: 'One-click report and block tools are built into every profile, alongside India emergency helplines (112 / 1091).',
  },
];

const cgCities = [
  { name: 'Raipur', vibe: 'Marine Drive & Cafés' },
  { name: 'Bilaspur', vibe: 'Events & City Outings' },
  { name: 'Durg-Bhilai', vibe: 'Maitri Bagh & Dinners' },
  { name: 'Korba', vibe: 'Festive & Family Events' },
  { name: 'Raigarh', vibe: 'Cultural Gatherings' },
  { name: 'Jagdalpur', vibe: 'Heritage & Walks' },
  { name: 'Ambikapur', vibe: 'Weekend Socials' },
];

export function HomePage({
  companions,
  loadingCompanions,
  favourites,
  onToggleFavourite,
  onView,
  onQuickView,
  onExplore,
  onNavigate,
}: HomePageProps) {
  const sorted = [...companions].sort((a, b) => b.rating - a.rating);
  const top = sorted.slice(0, 4);
  const rated = companions.filter((c) => Number.isFinite(c.rating) && c.rating > 0);
  const avgRatingLabel =
    rated.length > 0
      ? `${(rated.reduce((sum, c) => sum + c.rating, 0) / rated.length).toFixed(1)} avg rating`
      : 'Community-reviewed';
  const minRate =
    companions.length > 0 ? Math.min(...companions.map((c) => c.hourly_rate)) : null;
  const verifiedCount = companions.filter((c) => c.verification_status === 'verified').length;

  return (
    <div className="bg-canvas">
      {/* Editorial Split Hero */}
      <section className="relative overflow-hidden border-b border-stoneLine/70">
        <div className="editorial-container grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-12 lg:gap-14 lg:py-20">
          <div className="animate-fade-up lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-stoneLine bg-white px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-secondary shadow-subtle">
              <MapPin className="h-3.5 w-3.5 text-brand" />
              Chhattisgarh · Strictly Platonic · 18+
            </span>

            <h1 className="editorial-heading mt-6 text-5xl leading-[1.03] sm:text-6xl lg:text-[4.25rem]">
              Thoughtful company,
              <span className="mt-1 block italic text-brand">across Chhattisgarh.</span>
            </h1>

            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-ink-secondary sm:text-base">
              Book a polite, ID-verified platonic companion for weddings, family celebrations,
              café evenings, or city strolls across Raipur, Bilaspur, Durg-Bhilai, and Korba.
              Transparent INR pricing — strictly non-sexual.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button type="button" onClick={() => onExplore()} className="btn-primary px-7 py-3.5">
                Explore companions <ArrowRight className="h-4 w-4" />
              </button>
              <a href="#how-it-works" className="btn-secondary px-7 py-3.5">
                How it works
              </a>
            </div>

            {/* Strictly Factual Summary Bar */}
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-stoneLine pt-6">
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  Coverage
                </dt>
                <dd className="mt-1 whitespace-nowrap font-display text-xl font-semibold text-ink sm:text-2xl">
                  7 Cities
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  Listings
                </dt>
                <dd className="mt-1 whitespace-nowrap font-display text-xl font-semibold text-ink sm:text-2xl">
                  {loadingCompanions
                    ? '—'
                    : verifiedCount > 0
                      ? `${verifiedCount} Verified`
                      : companions.length > 0
                        ? `${companions.length} Listed`
                        : 'ID Verified'}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  Rates
                </dt>
                <dd className="mt-1 whitespace-nowrap font-display text-xl font-semibold text-ink sm:text-2xl">
                  {minRate !== null ? `From ₹${minRate}` : 'INR / hr'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="animate-fade-up-delay-1 relative lg:col-span-6">
            <div className="relative overflow-hidden rounded-[2rem] border border-stoneLine bg-linen shadow-elevated">
              <img
                src={heroImage}
                alt="Two adults enjoying a polite platonic café conversation"
                className="aspect-[4/4.3] w-full object-cover sm:aspect-[4/3.6]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-ink/55 via-ink/15 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-3 rounded-2xl border border-white/25 bg-white/95 px-5 py-3.5 shadow-elevated backdrop-blur-md">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    Raipur · Bilaspur · Bhilai
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-ink">
                    {minRate !== null
                      ? `Transparent rates from ₹${minRate} / hour`
                      : '100% Platonic · Public Venues Only'}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-linen px-3 py-1.5 text-xs font-semibold text-ink">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {avgRatingLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* City Collection Strip */}
      <section className="border-b border-stoneLine/70 bg-white">
        <div className="editorial-container py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="editorial-eyebrow">Local Presence</p>
              <h2 className="editorial-heading mt-1 text-3xl sm:text-4xl">Browse by city</h2>
            </div>
            <button
              type="button"
              onClick={() => onExplore()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:text-brand"
            >
              All cities <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="no-scrollbar mt-6 flex gap-3 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible">
            {cgCities.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => onExplore(c.name)}
                className="group flex min-w-[150px] shrink-0 flex-col rounded-2xl border border-stoneLine bg-canvas px-4 py-3.5 text-left transition-all duration-300 ease-editorial hover:-translate-y-0.5 hover:border-ink hover:bg-ink hover:text-white lg:min-w-0"
              >
                <span className="text-sm font-semibold">{c.name}</span>
                <span className="mt-1 text-[11px] text-ink-muted transition-colors group-hover:text-white/75">
                  {c.vibe}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Companions */}
      <section className="editorial-container py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="editorial-eyebrow">Curated Directory</p>
            <h2 className="editorial-heading mt-1 text-3xl sm:text-4xl">
              Featured companions
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Identity-checked, community-reviewed, strictly platonic.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onExplore()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:text-brand"
          >
            View all profiles <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {loadingCompanions ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-2xl border border-stoneLine bg-white"
              >
                <div className="aspect-[3/4] animate-pulse bg-linen" />
                <div className="space-y-2.5 p-4">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-linen" />
                  <div className="h-3 w-full animate-pulse rounded bg-linen" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-linen" />
                </div>
              </div>
            ))}
          </div>
        ) : top.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-stoneLine bg-white p-12 text-center sm:p-16">
            <p className="editorial-eyebrow">Directory Opening</p>
            <h3 className="editorial-heading mt-2 text-3xl">No companions listed yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-secondary">
              Verified independent companions across Chhattisgarh will appear here as soon as
              their profiles are created and approved.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => onNavigate('auth')} className="btn-primary">
                Apply as a companion <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => onNavigate('safety')} className="btn-secondary">
                Read safety policy
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {top.map((c) => (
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
        )}
      </section>

      {/* Experiences Editorial Trio */}
      <section className="border-y border-stoneLine/70 bg-linen/60 py-16 sm:py-20">
        <div className="editorial-container">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="editorial-eyebrow">Occasions</p>
              <h2 className="editorial-heading mt-1 text-3xl sm:text-4xl">
                Experiences to book
              </h2>
            </div>
            <p className="max-w-sm text-sm text-ink-secondary">
              Every occasion takes place in a public setting with respectful, transparent terms.
            </p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {experiences.map((e) => (
              <button
                key={e.title}
                type="button"
                onClick={() => onExplore(undefined, e.query)}
                className="group relative aspect-[4/4.6] overflow-hidden rounded-3xl bg-ink text-left shadow-card transition-all duration-500 ease-editorial hover:-translate-y-1 hover:shadow-cardHover"
              >
                <img
                  src={e.img}
                  alt={e.title}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-editorial group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-7">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/75">
                    {e.subtitle}
                  </p>
                  <h3 className="mt-1 font-display text-3xl font-semibold text-white">
                    {e.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-white/85">{e.text}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white underline-offset-4 group-hover:underline">
                    Browse matching <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="editorial-container scroll-mt-24 py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="editorial-eyebrow">Simple &amp; Transparent</p>
          <h2 className="editorial-heading mt-1 text-3xl sm:text-5xl">How DUOZA works</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary sm:text-base">
            Designed around mutual respect, clear INR rates, and public-venue comfort from the
            first message to the end of your outing.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.num}
              className="editorial-card flex flex-col p-7"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-4xl font-semibold text-brand/80">{s.num}</span>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-linen text-ink">
                  <s.icon className="h-5 w-5" />
                </span>
              </div>
              <h3 className="mt-6 text-lg font-semibold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust & Safety Pillars */}
      <section className="border-t border-stoneLine/70 bg-white py-16 sm:py-20">
        <div className="editorial-container">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <p className="editorial-eyebrow">Our Standard</p>
              <h2 className="editorial-heading mt-2 text-3xl sm:text-5xl">
                Built on trust, dignity &amp; boundaries.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-secondary sm:text-base">
                DUOZA Chhattisgarh exists for honest, strictly platonic social company — whether
                you need a respectful wedding plus-one or a relaxed conversation over coffee. We
                enforce zero tolerance for unsafe or non-platonic behavior.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={() => onNavigate('safety')} className="btn-secondary">
                  Read full Safety Policy
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {trustPillars.map((p) => (
                <div
                  key={p.title}
                  className="rounded-2xl border border-stoneLine bg-canvas p-5 transition-colors hover:border-ink/25"
                >
                  <p.icon className="h-5 w-5 text-brand" />
                  <h3 className="mt-3 text-sm font-semibold text-ink">{p.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Closing CTA */}
      <section className="editorial-container py-16 sm:py-20">
        <div className="flex flex-col items-start justify-between gap-8 rounded-[2rem] bg-ink px-8 py-12 text-white shadow-elevated sm:px-12 sm:py-14 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-300">
              18+ Adults Only · Chhattisgarh
            </p>
            <h2 className="mt-2 font-display text-4xl font-semibold leading-tight sm:text-5xl">
              Ready for your next outing?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              Browse verified profiles with upfront INR rates, or register as an independent
              platonic companion in your city.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onExplore()}
              className="btn-accent px-7 py-3.5"
            >
              Browse companions <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-ink"
            >
              Join as companion
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
