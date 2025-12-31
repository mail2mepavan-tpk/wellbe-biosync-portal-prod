-- Add recurring_group column to marketing_campaigns table
-- This allows us to track and manage recurring events as a group

-- Add the column if it doesn't exist
ALTER TABLE marketing_campaigns 
ADD COLUMN IF NOT EXISTS recurring_group TEXT;

-- Create an index for better performance when querying recurring events
CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_recurring_group 
ON marketing_campaigns(recurring_group);

-- Add a comment to explain the column
COMMENT ON COLUMN marketing_campaigns.recurring_group IS 'Groups recurring events together for bulk operations like delete all occurrences';