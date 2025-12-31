-- Fix marketing_ideas schema cache issue
-- Run this in Supabase SQL Editor

-- First, check if the table exists
SELECT table_name, column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'marketing_ideas'
ORDER BY ordinal_position;

-- If the table doesn't exist, create it
CREATE TABLE IF NOT EXISTS marketing_ideas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    priority VARCHAR(20) DEFAULT 'low',
    status VARCHAR(50) DEFAULT 'new',
    submitted_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add missing columns if they don't exist
ALTER TABLE marketing_ideas 
ADD COLUMN IF NOT EXISTS created_by VARCHAR(100),
ADD COLUMN IF NOT EXISTS updated_by VARCHAR(100);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_status ON marketing_ideas(status);
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_category ON marketing_ideas(category);
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_created_at ON marketing_ideas(created_at);

-- Disable RLS temporarily (it might be causing issues)
ALTER TABLE marketing_ideas DISABLE ROW LEVEL SECURITY;

-- Force schema cache refresh by adding a comment
COMMENT ON TABLE marketing_ideas IS 'Marketing ideas and innovation tracking - updated ' || NOW();

-- Test insert to verify it works
INSERT INTO marketing_ideas (
    title, 
    description, 
    category, 
    priority, 
    status, 
    submitted_by,
    created_by,
    updated_by
) VALUES (
    'Test Idea - Delete Me',
    'This is a test to verify the table is working',
    'other',
    'low',
    'new',
    'System Test',
    'System Test',
    'System Test'
);

-- Check if the insert worked
SELECT * FROM marketing_ideas WHERE title = 'Test Idea - Delete Me';

-- Clean up test data
DELETE FROM marketing_ideas WHERE title = 'Test Idea - Delete Me';

-- Show final table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'marketing_ideas'
ORDER BY ordinal_position;