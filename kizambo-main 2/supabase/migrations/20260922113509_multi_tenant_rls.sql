/*
# Multi-tenant: add user_id + authenticated-only RLS

## Overview
Transforms the app from single-tenant (anon access, shared data) to multi-tenant SaaS
where each authenticated user has their own hermetic workspace.

## Changes

### 1. Add user_id column to ALL tables (nullable first, backfill, then NOT NULL)
- `establishment`: added `user_id uuid` (nullable, then set NOT NULL after backfill)
- `disciplines`: added `user_id uuid`
- `students`: added `user_id uuid`
- `grades`: added `user_id uuid`

### 2. Replace anon policies with authenticated-only RLS
- Dropped all existing `anon_*` policies (which used `USING (true)`)
- Created 4 new policies per table (SELECT/INSERT/UPDATE/DELETE)
  scoped to `TO authenticated` with `auth.uid() = user_id` checks
- Anon role can no longer access any data

### 3. Backfill existing rows
- Existing rows get user_id = NULL. We delete old test data since
  it was created under the anon-key single-tenant model and has no owner.
  This clears the way for NOT NULL constraint.

## Security
- RLS remains enabled on all tables
- All policies now require authentication (TO authenticated)
- Ownership check: auth.uid() = user_id on every policy
- anon role has NO access to any table
*/

-- Add user_id to all tables (nullable first)
ALTER TABLE establishment ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE disciplines ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE students ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE grades ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Delete old test data that has no owner (was created under anon-key single-tenant model)
DELETE FROM grades WHERE user_id IS NULL;
DELETE FROM students WHERE user_id IS NULL;
DELETE FROM disciplines WHERE user_id IS NULL;
DELETE FROM establishment WHERE user_id IS NULL;

-- Now set NOT NULL with DEFAULT auth.uid()
ALTER TABLE establishment ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE establishment ALTER COLUMN user_id SET DEFAULT auth.uid();
ALTER TABLE disciplines ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE disciplines ALTER COLUMN user_id SET DEFAULT auth.uid();
ALTER TABLE students ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE students ALTER COLUMN user_id SET DEFAULT auth.uid();
ALTER TABLE grades ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE grades ALTER COLUMN user_id SET DEFAULT auth.uid();

-- Create index for user_id filtering
CREATE INDEX IF NOT EXISTS idx_establishment_user_id ON establishment(user_id);
CREATE INDEX IF NOT EXISTS idx_disciplines_user_id ON disciplines(user_id);
CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id);
CREATE INDEX IF NOT EXISTS idx_grades_user_id ON grades(user_id);

-- ============ ESTABLISHMENT ============
DROP POLICY IF EXISTS "anon_select_establishment" ON establishment;
DROP POLICY IF EXISTS "anon_insert_establishment" ON establishment;
DROP POLICY IF EXISTS "anon_update_establishment" ON establishment;
DROP POLICY IF EXISTS "anon_delete_establishment" ON establishment;

CREATE POLICY "select_own_establishment" ON establishment FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_establishment" ON establishment FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_establishment" ON establishment FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_establishment" ON establishment FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============ DISCIPLINES ============
DROP POLICY IF EXISTS "anon_select_disciplines" ON disciplines;
DROP POLICY IF EXISTS "anon_insert_disciplines" ON disciplines;
DROP POLICY IF EXISTS "anon_update_disciplines" ON disciplines;
DROP POLICY IF EXISTS "anon_delete_disciplines" ON disciplines;

CREATE POLICY "select_own_disciplines" ON disciplines FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_disciplines" ON disciplines FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_disciplines" ON disciplines FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_disciplines" ON disciplines FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============ STUDENTS ============
DROP POLICY IF EXISTS "anon_select_students" ON students;
DROP POLICY IF EXISTS "anon_insert_students" ON students;
DROP POLICY IF EXISTS "anon_update_students" ON students;
DROP POLICY IF EXISTS "anon_delete_students" ON students;

CREATE POLICY "select_own_students" ON students FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_students" ON students FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_students" ON students FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_students" ON students FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============ GRADES ============
DROP POLICY IF EXISTS "anon_select_grades" ON grades;
DROP POLICY IF EXISTS "anon_insert_grades" ON grades;
DROP POLICY IF EXISTS "anon_update_grades" ON grades;
DROP POLICY IF EXISTS "anon_delete_grades" ON grades;

CREATE POLICY "select_own_grades" ON grades FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_grades" ON grades FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_grades" ON grades FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_grades" ON grades FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
