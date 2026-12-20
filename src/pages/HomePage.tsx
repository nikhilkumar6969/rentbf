import { Heart, MapPin, ShieldAlert, ShieldCheck, Sparkles, Star } from 'lucide-react';
import type { Companion, Page } from '@/types';
import { CompanionCard } from '@/components/CompanionCard';
import { experienceImages, heroImage } from '@/lib/images';

interface HomePageProps {
  companions: Companion[];
  favourites: string[];
  onToggleFavourite: (id: string) => void;
  onView: (id: string) => void;
  onExplore: (city?: string) => void;
  onNavigate: (page: Page) => void;
}

const experiences = [
  {
    title: 'Café & dinner company',
    text: 'A warm, respectful plus-one for weekend dinners, Telibandha cafés, or family gatherings.',
    img: experienceImages.dinner,
  },
  {
    title: 'City & lakefront walks',
    text: 'Evening Marine Drive Raipur strolls, Maitri Bagh visits, and candid photos you will want to keep.',
    img: experienceImages.beach,
  },
  {
    title: 'Weddings & festive events',
    text: 'Sangeet nights, receptions, and office galas across Chhattisgarh — poised, polite, and dependable.',
    img: experienceImages.wedding,
  },
];

const steps = [
  {
    icon: Sparkles,
    title: 'Browse verified profiles',
    text: 'Filter companions across Raipur, Bilaspur, Durg-Bhilai, Korba, and more by interests and INR rate.',
  },
  {
    icon: Heart,
    title: 'Book & pay securely',
    text: 'Pick your date, time, duration, and activity. Pay via UPI, Card, or at public meetup.',
  },
  {
    icon: ShieldCheck,
    title: 'Meet safely in public',
    text: 'Strictly platonic, 18+ only, with ID-verified companions and 24/7 safety reporting.',
  },
];

const cgCities = ['Raipur', 'Bilaspur', 'Durg-Bhilai', 'Korba', 'Raigarh', 'Jagdalpur', 'Ambikapur'];

export function HomePage({
  companions,
  favourites,
  onToggleFavourite,
  onView,
  onExplore,
  onNavigate,
}: HomePageProps) {
  const top = companions.slice(0, 4);
  const rated = companions.filter((c) => Number.isFinite(c.rating) && c.rating > 0);
  const avgRatingLabel =
    rated.length > 0
      ? `${(rated.reduce((sum, c) => sum + c.rating, 0) / rated.length).toFixed(1)} average rating`
      : 'Community-reviewed companions';
  const minRate =
    companions.length > 0 ? Math.min(...companions.map((c) => c.hourly_rate)) : null;

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
              <MapPin className="h-3.5 w-3.5" /> Chhattisgarh&apos;s 100% Platonic Companionship Platform
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Thoughtful company,
              <span className="block bg-gradient-to-r from-rose-500 to-orange-400 bg-clip-text text-transparent">
                across Chhattisgarh.
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600">
              Book a polite, ID-verified platonic boyfriend for weddings, family functions, café
              evenings, or city strolls in Raipur, Bilaspur, Durg-Bhilai, and Korba. Transparent
              INR pricing, strictly non-sexual, 18+ only.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onExplore()}
                className="rounded-full bg-rose-500 px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/30 transition-colors hover:bg-rose-600 active:scale-95"
              >
                Find your companion
              </button>
              <a
                href="#how-it-works"
                className="rounded-full border border-slate-200 bg-white px-7 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                How it works
              </a>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {avgRatingLabel}
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" /> Aadhaar / PAN verified
              </span>
              <button
                type="button"
                onClick={() => onNavigate('safety')}
                className="flex items-center gap-1.5 font-medium text-rose-600 hover:underline"
              >
                <ShieldAlert className="h-4 w-4" /> Platonic-only pledge
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-rose-100 via-transparent to-orange-100 blur-2xl" />
            <img
              src={heroImage}
              alt="Two people having a pleasant platonic café conversation"
              className="relative aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl shadow-rose-900/15"
            />
            <div className="absolute -bottom-5 left-6 rounded-2xl border border-slate-100 bg-white px-5 py-3 shadow-xl">
              <p className="text-xs font-medium text-slate-500">Raipur · Bilaspur · Bhilai</p>
              <p className="text-sm font-bold text-slate-900">
                {minRate !== null ? `Starting at ₹${minRate} / hour` : '100% Platonic · 18+ Only'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <span className="px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Browse by city:
          </span>
          {cgCities.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onExplore(c)}
              className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-600"
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Top-rated companions in Chhattisgarh
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Identity-checked, community-reviewed, strictly platonic.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onExplore()}
            className="shrink-0 text-sm font-semibold text-rose-600 hover:text-rose-700"
          >
            View all →
          </button>
        </div>
        {top.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-white/80 p-10 text-center">
            <p className="font-semibold text-slate-800">No companions listed yet</p>
            <p className="mt-1 text-sm text-slate-600">
              Verified companions across Chhattisgarh will appear here as soon as they join.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="mt-4 rounded-full bg-rose-500 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-600"
            >
              Join as companion
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {top.map((c) => (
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
      </section>

      <section id="how-it-works" className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900">
            How DUOZA works
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {steps.map((s, i) => (
              <div
                key={s.title}
                className="relative rounded-2xl border border-slate-200/70 bg-slate-50/70 p-6 text-center"
              >
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                  <s.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">
                  <span className="mr-1.5 text-rose-500">{i + 1}.</span>
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Experiences to book</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {experiences.map((e) => (
            <button
              key={e.title}
              type="button"
              onClick={() => onExplore()}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl text-left shadow-sm"
            >
              <img
                src={e.img}
                alt={e.title}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <h3 className="font-bold text-white">{e.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/90">{e.text}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
