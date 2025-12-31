-- Migration script to add missing columns to existing biosync_uploaded_files table
-- Run this if the table already exists but is missing columns

-- Add missing columns if they don't exist
ALTER TABLE biosync_uploaded_files 
ADD COLUMN IF NOT EXISTS patient_email TEXT,
ADD COLUMN IF NOT EXISTS file_path TEXT,
ADD COLUMN IF NOT EXISTS mime_type TEXT,
ADD COLUMN IF NOT EXISTS ai_analysis_status TEXT DEFAULT 'not_applicable';

-- Populate file_url from metadata if it's empty
UPDATE biosync_uploaded_files 
SET file_url = metadata->>'public_url'
WHERE file_url IS NULL 
  AND metadata->>'public_url' IS NOT NULL;

-- Populate file_path from metadata if needed
UPDATE biosync_uploaded_files 
SET file_path = metadata->>'path'
WHERE file_path IS NULL 
  AND metadata->>'path' IS NOT NULL;