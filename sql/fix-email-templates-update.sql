-- Fix email_templates table to allow updates
-- Check if template_id column exists and add if missing

-- First, let's check the current structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'email_templates'
ORDER BY ordinal_position;

-- If you see that template_id is missing, run this:
-- ALTER TABLE email_templates ADD COLUMN IF NOT EXISTS template_id UUID;

-- However, more likely the issue is that we need to ensure all required fields have defaults
-- Let's add defaults for fields that might be causing issues:
ALTER TABLE email_templates 
ALTER COLUMN signature SET DEFAULT '',
ALTER COLUMN is_active SET DEFAULT true;

-- Ensure updated_at is set automatically
ALTER TABLE email_templates 
ALTER COLUMN updated_at SET DEFAULT NOW();

-- Create a function to auto-update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger if it doesn't exist
DROP TRIGGER IF EXISTS update_email_templates_updated_at ON email_templates;
CREATE TRIGGER update_email_templates_updated_at 
BEFORE UPDATE ON email_templates 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();

-- Test query to verify the table structure
SELECT * FROM email_templates LIMIT 1;