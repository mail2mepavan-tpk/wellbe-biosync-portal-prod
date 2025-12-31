-- Pre-deployment Database Check for Marketing R&D
-- Run these queries first to ensure no conflicts

-- 1. Check if any of our tables already exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'marketing_campaigns',
    'marketing_ideas',
    'marketing_sops',
    'marketing_notes',
    'marketing_analytics'
);

-- 2. Check for any existing functions with same name
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name = 'update_updated_at_column';

-- 3. List all existing tables (for reference)
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- If all checks pass, proceed with the main schema file