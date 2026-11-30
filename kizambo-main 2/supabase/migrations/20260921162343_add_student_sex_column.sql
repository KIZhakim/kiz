/*
# Add gender column to students table

## Overview
Adds a `sex` column to the `students` table to track the gender of each student.
This column is nullable to preserve existing student records.

## Changes
- Added `sex` column (text, nullable) to `students` table.
  Values: 'M' for male (Masculin), 'F' for female (Féminin).
- No data is lost; existing rows get NULL which the UI will display as "Non précisé".

## Security
- No RLS policy changes. Existing policies already cover the new column.
*/

ALTER TABLE students ADD COLUMN IF NOT EXISTS sex text CHECK (sex IN ('M', 'F'));
