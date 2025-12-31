-- Ensure gender column exists in students table
ALTER TABLE students ADD COLUMN IF NOT EXISTS gender text;
