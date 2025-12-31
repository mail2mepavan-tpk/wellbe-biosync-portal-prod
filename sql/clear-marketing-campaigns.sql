-- Clear Marketing Campaigns (Calendar Events) Table
-- Created: 2025-08-13
-- Purpose: Remove all marketing calendar events from the marketing_campaigns table

-- First, let's check how many records exist
SELECT COUNT(*) as total_events FROM marketing_campaigns;

-- Show a sample of events that will be deleted (for verification)
SELECT id, title, event_type, start_date, location, status, created_by 
FROM marketing_campaigns 
LIMIT 10;

-- Delete all records from the marketing_campaigns table
-- This will remove all calendar events but preserve the table structure
DELETE FROM marketing_campaigns;

-- Verify deletion was successful
SELECT COUNT(*) as remaining_events FROM marketing_campaigns;

-- Optional: If you want to also reset the auto-generated UUIDs sequence
-- (This is not necessary for UUID primary keys, but included for completeness)
-- ALTER SEQUENCE marketing_campaigns_id_seq RESTART WITH 1;

-- Note: This operation cannot be undone unless you have a backup
-- Consider creating a backup first with:
-- CREATE TABLE marketing_campaigns_backup AS SELECT * FROM marketing_campaigns;