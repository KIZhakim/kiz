/*
# SOLLE - School Report Card Management System Schema

## Overview
Creates the complete database schema for SOLLE, a school report card management application
for Burkina Faso schools. The app manages establishment settings, disciplines (subjects),
students, and their grades across three trimesters. It generates bulletins (report cards),
discipline reports, and class rankings with PDF export.

## New Tables

### establishment
- `id` (uuid, primary key)
- `name` (text, school name)
- `logo_url` (text, URL to school logo)
- `address` (text)
- `phone` (text)
- `school_year` (text, e.g. "2025-2026")
- `class_name` (text, e.g. "CM2")
- `teacher_name` (text, teacher's full name)
- `director_name` (text, director or supervisor)
- `motto` (text, devise or appréciation)
- `created_at` (timestamptz)

### disciplines
- `id` (uuid, primary key)
- `name` (text, discipline name, e.g. "Français")
- `coefficient` (integer, coefficient/weight, default 1)
- `display_order` (integer, ordering for display)
- `created_at` (timestamptz)

### students
- `id` (uuid, primary key)
- `first_name` (text, not null)
- `last_name` (text, not null)
- `matricule` (text, student ID number, nullable)
- `created_at` (timestamptz)

### grades
- `id` (uuid, primary key)
- `student_id` (uuid, FK to students)
- `discipline_id` (uuid, FK to disciplines)
- `trimester` (integer, 1, 2, or 3)
- `note` (numeric(5,2), grade value on 10 or 20 scale)
- `created_at` (timestamptz)
- Unique constraint on (student_id, discipline_id, trimester)

## Security
- RLS enabled on all tables
- Single-tenant app (no sign-in): all policies use `TO anon, authenticated` with `USING (true)`
  because the data is intentionally shared/public within the school administration context.
*/

-- Establishment table (single-row settings)
CREATE TABLE IF NOT EXISTS establishment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Mon Établissement',
  logo_url text,
  address text,
  phone text,
  school_year text NOT NULL DEFAULT '2025-2026',
  class_name text,
  teacher_name text,
  director_name text,
  motto text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE establishment ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_establishment" ON establishment;
CREATE POLICY "anon_select_establishment" ON establishment FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_establishment" ON establishment;
CREATE POLICY "anon_insert_establishment" ON establishment FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_establishment" ON establishment;
CREATE POLICY "anon_update_establishment" ON establishment FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_establishment" ON establishment;
CREATE POLICY "anon_delete_establishment" ON establishment FOR DELETE
  TO anon, authenticated USING (true);

-- Disciplines table
CREATE TABLE IF NOT EXISTS disciplines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  coefficient integer NOT NULL DEFAULT 1,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE disciplines ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_disciplines" ON disciplines;
CREATE POLICY "anon_select_disciplines" ON disciplines FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_disciplines" ON disciplines;
CREATE POLICY "anon_insert_disciplines" ON disciplines FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_disciplines" ON disciplines;
CREATE POLICY "anon_update_disciplines" ON disciplines FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_disciplines" ON disciplines;
CREATE POLICY "anon_delete_disciplines" ON disciplines FOR DELETE
  TO anon, authenticated USING (true);

-- Students table
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  matricule text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_students" ON students;
CREATE POLICY "anon_select_students" ON students FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_students" ON students;
CREATE POLICY "anon_insert_students" ON students FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_students" ON students;
CREATE POLICY "anon_update_students" ON students FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_students" ON students;
CREATE POLICY "anon_delete_students" ON students FOR DELETE
  TO anon, authenticated USING (true);

-- Grades table
CREATE TABLE IF NOT EXISTS grades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  discipline_id uuid NOT NULL REFERENCES disciplines(id) ON DELETE CASCADE,
  trimester integer NOT NULL CHECK (trimester IN (1, 2, 3)),
  note numeric(5,2) NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, discipline_id, trimester)
);

ALTER TABLE grades ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_grades" ON grades;
CREATE POLICY "anon_select_grades" ON grades FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_grades" ON grades;
CREATE POLICY "anon_insert_grades" ON grades FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_grades" ON grades;
CREATE POLICY "anon_update_grades" ON grades FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_grades" ON grades;
CREATE POLICY "anon_delete_grades" ON grades FOR DELETE
  TO anon, authenticated USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_grades_student ON grades(student_id);
CREATE INDEX IF NOT EXISTS idx_grades_discipline ON grades(discipline_id);
CREATE INDEX IF NOT EXISTS idx_grades_trimester ON grades(trimester);
CREATE INDEX IF NOT EXISTS idx_disciplines_order ON disciplines(display_order);

-- Seed a default establishment row if none exists
INSERT INTO establishment (name)
SELECT 'Mon Établissement'
WHERE NOT EXISTS (SELECT 1 FROM establishment);
