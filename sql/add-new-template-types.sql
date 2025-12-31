-- Add new template types to email_templates table

-- First, check current template_type values
SELECT DISTINCT template_type FROM email_templates;

-- Check if template_type has a constraint
SELECT 
    tc.constraint_name, 
    tc.constraint_type,
    cc.check_clause
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.check_constraints cc 
    ON tc.constraint_name = cc.constraint_name
WHERE tc.table_name = 'email_templates' 
    AND tc.constraint_type = 'CHECK';

-- If template_type is an ENUM or has a CHECK constraint, we need to update it
-- Option 1: If it's a CHECK constraint, drop and recreate it
ALTER TABLE email_templates DROP CONSTRAINT IF EXISTS email_templates_template_type_check;

-- Option 2: If template_type is just a text field, we can insert directly
-- But let's add a new CHECK constraint with all the template types
ALTER TABLE email_templates ADD CONSTRAINT email_templates_template_type_check 
CHECK (template_type IN (
    'business_to_business',
    'existing_clients',
    'monthly_special',
    'weekly_special', 
    'daily_special',
    'new_patient',
    'returning_patient',
    'win_back',
    'newsletter',
    'promotional',
    'reminder',
    'follow_up',
    'custom'
));

-- Alternative: If you want no restrictions on template_type, just make it a text field
-- ALTER TABLE email_templates ALTER COLUMN template_type TYPE TEXT;

-- Update any existing templates that might have the old values
UPDATE email_templates 
SET template_type = 'custom' 
WHERE template_type NOT IN (
    'business_to_business',
    'existing_clients',
    'monthly_special',
    'weekly_special', 
    'daily_special',
    'new_patient',
    'returning_patient',
    'win_back',
    'newsletter',
    'promotional',
    'reminder',
    'follow_up',
    'custom'
);