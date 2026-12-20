/*
# Create tasks table (single-tenant, no auth)

1. Plain-English explanation
   This app is a task manager with no sign-in. Anyone using the site shares one
   task list. This migration creates the single table needed to store tasks.

2. New Tables
   - `tasks`
     - `id` (uuid, primary key, auto-generated)
     - `title` (text, not null) - the task description
     - `notes` (text, nullable) - optional longer description
     - `completed` (boolean, default false) - done or not
     - `priority` (text, default 'medium') - one of 'low' | 'medium' | 'high'
     - `due_date` (date, nullable) - optional due date
     - `created_at` (timestamp, default now)
     - `completed_at` (timestamp, nullable) - when it was marked done
     - `sort_order` (numeric, default 0) - manual ordering
3. Security
   - Enable RLS on `tasks`.
   - Grant SELECT, INSERT, UPDATE, DELETE to `anon` + `authenticated` so the
     Data API can reach the table.
   - Allow anon + authenticated CRUD because the data is intentionally
     shared/public for this single-tenant app with no sign-in.
*/

CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  notes text,
  completed boolean NOT NULL DEFAULT false,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  due_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  sort_order double precision NOT NULL DEFAULT 0
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON tasks TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_tasks" ON tasks;
CREATE POLICY "anon_select_tasks" ON tasks FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_tasks" ON tasks;
CREATE POLICY "anon_insert_tasks" ON tasks FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_tasks" ON tasks;
CREATE POLICY "anon_update_tasks" ON tasks FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_tasks" ON tasks;
CREATE POLICY "anon_delete_tasks" ON tasks FOR DELETE
TO anon, authenticated USING (true);