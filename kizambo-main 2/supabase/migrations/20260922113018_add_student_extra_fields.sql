/*
# Add birth_date, order_number, observation columns to students

## Overview
Adds three new columns to the `students` table to support additional student information.

## Changes
- `birth_date` (date, nullable): student's date of birth
- `order_number` (integer, nullable): student's order/sequence number
- `observation` (text, nullable): free-text observations about the student

## Security
- No RLS policy changes needed. Existing policies cover the new columns.
*/

ALTER TABLE students
  ADD COLUMN IF NOT EXISTS birth_date date,
  ADD COLUMN IF NOT EXISTS order_number integer,
  ADD COLUMN IF NOT EXISTS observation text;
