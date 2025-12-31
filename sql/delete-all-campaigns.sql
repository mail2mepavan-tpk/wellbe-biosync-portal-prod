-- Delete ALL marketing campaigns
DELETE FROM marketing_campaigns;

-- Verify they're all gone
SELECT COUNT(*) as remaining_campaigns FROM marketing_campaigns;