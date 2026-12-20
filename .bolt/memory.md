# Project memory

## Product intent & audience

- **"Rent-a-Boyfriend" marketplace, branded CherAmi** (replaced the earlier task-list app; old version recoverable via Version History).
- Client-facing web app: browse companion profiles, view details (bio, interests, languages, ratings, reviews), book dates (name, email, date, activity, duration with live price total), view bookings with status badges (pending/confirmed/etc.), favourite companions (persisted on-device).
- User shared an ambitious monorepo plan (web + separate API + provider dashboard + admin panel + payments). Assistant scoped to the client web app first; provider dashboard, admin panel, and payments are explicitly planned next steps — Stripe payments suggested as the first follow-up.
- Audience: clients booking companions; future roles (provider, admin) anticipated in structure.

## Brand personality & voice

- Warm, romantic-but-tasteful marketplace tone; polished and premium rather than generic directory.
- Concise, friendly UI copy; trust signals emphasized (ratings, reviews, verification concepts).

## Visual design & UX direction

- Real photography throughout (hero, companion profiles, experiences section).
- Tailwind CSS + lucide-react icons; `@/` path alias.
- Key patterns: search with live filtering (city filter, price slider), star ratings, status badges on bookings, heart/favourite toggle, booking panel with live price calculation.
- Home sections: hero, top-rated companions, "how it works", bookable experiences (dinner dates, beach strolls, event plus-ones).
- Shared header/footer layout; bespoke, non-cookie-cutter design per user's global aesthetic expectations.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react; Supabase for database (companions, bookings, reviews tables) — replaces the old tasks table/app.
- Companion catalog seeded in database (9 profiles).
- Full monorepo structure (separate API, provider/admin apps, Prisma, shared packages) deemed out of scope for this project; single web app instead.
- Client-facing only: no auth, no payments yet; bookings store requester name/email.
- Favourites stored locally on device, not in DB.
- Build and type checks pass; leftover task-app files removed.

## Open questions & assumptions

- Which next step does the user want: Stripe payments (recommended first), provider dashboard, or admin panel?
- No authentication yet — anyone can book; assume acceptable for MVP.
- Payments, provider verification, commissions, notifications from the original plan are unimplemented.
- Supabase credentials/config live in the project's secure storage, never in code or memory.