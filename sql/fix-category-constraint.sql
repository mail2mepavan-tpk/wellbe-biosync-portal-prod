-- Fix category column to allow NULL values
ALTER TABLE services 
ALTER COLUMN category DROP NOT NULL;