-- Add template_id column to email_campaigns table
-- This fixes the error: "Could not find the 'template_id' column of 'email_campaigns' in the schema cache"

-- Add the template_id column with foreign key reference to email_templates
ALTER TABLE email_campaigns 
ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES email_templates(id) ON DELETE SET NULL;

-- Add comment for documentation
COMMENT ON COLUMN email_campaigns.template_id IS 'Reference to the template used for this campaign (optional)';

-- Grant permissions for the new column
GRANT UPDATE (template_id) ON email_campaigns TO anon;
GRANT UPDATE (template_id) ON email_campaigns TO authenticated;

-- Refresh the schema cache (this helps Supabase recognize the new column immediately)
NOTIFY pgrst, 'reload schema';