-- Simple creation script for marketing_ideas table
-- Run this in Supabase SQL editor

-- Drop the table if it exists (BE CAREFUL - this will delete all data!)
-- Uncomment the next line only if you want to start fresh
-- DROP TABLE IF EXISTS marketing_ideas CASCADE;

-- Create the table with minimal fields
CREATE TABLE IF NOT EXISTS marketing_ideas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    priority VARCHAR(20) DEFAULT 'low',
    status VARCHAR(50) DEFAULT 'new',
    submitted_by VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create basic indexes
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_status ON marketing_ideas(status);
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_created_at ON marketing_ideas(created_at);

-- IMPORTANT: Disable Row Level Security for now
ALTER TABLE marketing_ideas DISABLE ROW LEVEL SECURITY;

-- Test that it works with a simple insert
INSERT INTO marketing_ideas (title, description, category, submitted_by)
VALUES ('Test Idea - Please Delete', 'This is a test to verify the table works', 'other', 'System Test');

-- Check if it worked
SELECT * FROM marketing_ideas WHERE title = 'Test Idea - Please Delete';

-- Clean up the test
DELETE FROM marketing_ideas WHERE title = 'Test Idea - Please Delete';

-- Grant permissions (just in case)
GRANT ALL ON marketing_ideas TO anon;
GRANT ALL ON marketing_ideas TO authenticated;

-- Show final status
SELECT 
    'Table exists: ' || CASE WHEN EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'marketing_ideas'
    ) THEN 'YES' ELSE 'NO' END as status,
    COUNT(*) as row_count
FROM marketing_ideas;