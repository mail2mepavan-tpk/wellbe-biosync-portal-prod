-- Clear Marketing Campaigns Table with Backup
-- Created: 2025-08-13
-- Purpose: Safely remove all marketing calendar events with backup

-- Step 1: Create a backup table with timestamp
CREATE TABLE IF NOT EXISTS marketing_campaigns_backup_20250813 AS 
SELECT * FROM marketing_campaigns;

-- Step 2: Verify backup was created successfully
SELECT COUNT(*) as backed_up_events FROM marketing_campaigns_backup_20250813;

-- Step 3: Show summary of what will be deleted
SELECT 
    COUNT(*) as total_events,
    COUNT(CASE WHEN status = 'active' THEN 1 END) as active_events,
    COUNT(CASE WHEN status = 'scheduled' THEN 1 END) as scheduled_events,
    COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_events,
    COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_events
FROM marketing_campaigns;

-- Step 4: Delete all records from the marketing_campaigns table
DELETE FROM marketing_campaigns;

-- Step 5: Verify deletion was successful
SELECT COUNT(*) as remaining_events FROM marketing_campaigns;

-- To restore from backup if needed:
-- INSERT INTO marketing_campaigns SELECT * FROM marketing_campaigns_backup_20250813;

-- To drop the backup table after confirming everything is working:
-- DROP TABLE marketing_campaigns_backup_20250813;