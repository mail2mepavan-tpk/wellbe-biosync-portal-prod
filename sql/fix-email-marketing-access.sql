-- Fix Email Marketing Access Issues
-- This ensures the tables are accessible

-- 1. Grant permissions to anon role (for frontend access)
GRANT ALL ON email_campaigns TO anon;
GRANT ALL ON email_recipients TO anon;
GRANT ALL ON email_lists TO anon;
GRANT ALL ON email_list_members TO anon;
GRANT ALL ON email_templates TO anon;
GRANT ALL ON email_tracking_events TO anon;
GRANT ALL ON email_unsubscribes TO anon;
GRANT ALL ON email_campaign_analytics TO anon;

-- 2. Grant access to master_patients for reading patient data
GRANT SELECT ON master_patients TO anon;

-- 3. Ensure RLS is disabled (as originally intended)
ALTER TABLE email_campaigns DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_recipients DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_lists DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_list_members DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_templates DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_tracking_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_unsubscribes DISABLE ROW LEVEL SECURITY;
ALTER TABLE email_campaign_analytics DISABLE ROW LEVEL SECURITY;

-- 4. Also ensure master_patients is accessible
ALTER TABLE master_patients DISABLE ROW LEVEL SECURITY;

-- 5. Grant usage on sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Test query to verify access
SELECT COUNT(*) FROM email_templates;