-- Add signature column to email_templates table
ALTER TABLE email_templates 
ADD COLUMN IF NOT EXISTS signature TEXT;

-- Update any existing templates to have empty signature
UPDATE email_templates 
SET signature = '' 
WHERE signature IS NULL;