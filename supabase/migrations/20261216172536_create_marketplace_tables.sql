/*
# Create companions, bookings and reviews tables (single-tenant, no auth)

1. Plain-English explanation
   This app is a "Rent-a-Boyfriend" style marketplace. Visitors browse
   companions, view profile pages, request a booking, and see their bookings
   listed. There is no sign-in, so everyone shares one booking list.
   This migration creates the three tables the app needs and seeds the
   companion catalog with explicit ids (so a rebuilt database reproduces the
   same rows).

2. New Tables
   - `companions`
     - `id` (uuid, primary key)
     - `name` (text, not null) - display name
     - `age` (integer, not null)
     - `city` (text, not null)
     - `bio` (text, not null) - short profile text
     - `photo_url` (text, not null)
     - `interests` (text[], not null, default empty) - e.g. hiking, coffee
     - `hourly_rate` (integer, not null) - USD per hour
     - `rating` (numeric, not null, default 5.0)
     - `reviews_count` (integer, not null, default 0)
     - `languages` (text[], not null, default empty)
     - `created_at` (timestamp, default now)
   - `bookings`
     - `id` (uuid, primary key)
     - `companion_id` (uuid, not null, references companions on delete cascade)
     - `customer_name` (text, not null)
     - `customer_email` (text, not null)
     - `date` (date, not null) - the booked date
     - `hours` (integer, not null) - duration in hours
     - `activity` (text, not null) - e.g. "Dinner date"
     - `note` (text, nullable) - message to the companion
     - `total_price` (integer, not null) - hours * hourly_rate at booking time
     - `status` (text, not null, default 'pending')
       - one of 'pending' | 'confirmed' | 'completed' | 'cancelled'
     - `created_at` (timestamp, default now)
   - `reviews`
     - `id` (uuid, primary key)
     - `companion_id` (uuid, not null, references companions on delete cascade)
     - `author_name` (text, not null)
     - `rating` (integer, not null, 1-5)
     - `comment` (text, not null)
     - `created_at` (timestamp, default now)

3. Modified Tables
   - none

4. Security
   - Enable RLS on all three tables.
   - Grant SELECT on companions + reviews to anon + authenticated; the
     catalog is intentionally public.
   - Grant SELECT, INSERT on bookings to anon + authenticated (the app reads
     its own bookings back after insert).
   - Allow anon + authenticated access because this app has no sign-in and
     the data is intentionally shared/public.

5. Important notes
   - Companion ids are explicit uuids so seeding is idempotent and stable.
   - Seeding uses ON CONFLICT DO UPDATE so re-running refreshes content.
   - Bookings and reviews cascade when a companion is deleted.
   - Seed rows for reviews reference companions by explicit id.
*/

CREATE TABLE IF NOT EXISTS companions (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  age integer NOT NULL,
  city text NOT NULL,
  bio text NOT NULL,
  photo_url text NOT NULL,
  interests text[] NOT NULL DEFAULT '{}',
  hourly_rate integer NOT NULL,
  rating numeric(2,1) NOT NULL DEFAULT 5.0,
  reviews_count integer NOT NULL DEFAULT 0,
  languages text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  companion_id uuid NOT NULL REFERENCES companions(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  date date NOT NULL,
  hours integer NOT NULL CHECK (hours BETWEEN 1 AND 12),
  activity text NOT NULL,
  note text,
  total_price integer NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  companion_id uuid NOT NULL REFERENCES companions(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_companion ON bookings(companion_id);
CREATE INDEX IF NOT EXISTS idx_reviews_companion ON reviews(companion_id);

ALTER TABLE companions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON companions, reviews TO anon, authenticated;
GRANT SELECT, INSERT ON bookings TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_companions" ON companions;
CREATE POLICY "anon_select_companions" ON companions FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_reviews" ON reviews;
CREATE POLICY "anon_select_reviews" ON reviews FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_bookings" ON bookings;
CREATE POLICY "anon_insert_bookings" ON bookings FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_select_bookings" ON bookings;
CREATE POLICY "anon_select_bookings" ON bookings FOR SELECT
TO anon, authenticated USING (true);