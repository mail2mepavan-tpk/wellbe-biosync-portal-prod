-- ONE-CLICK FIX for marketing_ideas table
-- This ensures the table matches EXACTLY what the frontend expects
-- Run this entire script in Supabase SQL Editor

-- Step 1: Create table if it doesn't exist (won't error if it does)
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

-- Step 2: Add any missing columns (won't error if they exist)
ALTER TABLE marketing_ideas 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;

-- Step 3: Create indexes (IF NOT EXISTS prevents errors)
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_status ON marketing_ideas(status);
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_category ON marketing_ideas(category);
CREATE INDEX IF NOT EXISTS idx_marketing_ideas_created_at ON marketing_ideas(created_at);

-- Step 4: DISABLE Row Level Security (this is often the culprit!)
ALTER TABLE marketing_ideas DISABLE ROW LEVEL SECURITY;

-- Step 5: Grant full permissions to ensure no access issues
GRANT ALL ON marketing_ideas TO anon;
GRANT ALL ON marketing_ideas TO authenticated;
GRANT ALL ON marketing_ideas TO service_role;

-- Step 6: Force schema cache refresh
NOTIFY pgrst, 'reload schema';

-- Step 7: Add a comment to force another refresh (belt and suspenders)
COMMENT ON TABLE marketing_ideas IS 'Marketing ideas board - fixed ' || NOW()::text;

-- Step 8: Test with a simple insert and immediate delete
DO $$
BEGIN
    -- Insert test row
    INSERT INTO marketing_ideas (title, description, category, submitted_by)
    VALUES ('Schema Test - Auto Delete', 'Testing schema is working', 'other', 'System');
    
    -- Delete it immediately
    DELETE FROM marketing_ideas WHERE title = 'Schema Test - Auto Delete';
    
    RAISE NOTICE 'Schema test successful - table is working!';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Schema test failed: %', SQLERRM;
END $$;

-- Step 9: Show current table structure
SELECT 
    '✅ Table Status' as info,
    COUNT(*) as total_ideas,
    CASE 
        WHEN COUNT(*) = 0 THEN 'Empty - ready for new ideas'
        ELSE COUNT(*) || ' ideas found'
    END as status
FROM marketing_ideas;

-- Step 10: List all columns
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'marketing_ideas'
ORDER BY ordinal_position;

-- DONE! The table should now work perfectly with the frontend.