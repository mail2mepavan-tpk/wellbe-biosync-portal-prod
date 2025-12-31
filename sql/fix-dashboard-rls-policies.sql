-- Fix RLS policies for Unified Dashboard
-- This allows anonymous access to dashboard data

-- 1. Appointments table
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to appointments" ON appointments;
CREATE POLICY "Allow all access to appointments" ON appointments FOR ALL USING (true);

-- 2. Notes table (for tasks)
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to notes" ON notes;
CREATE POLICY "Allow all access to notes" ON notes FOR ALL USING (true);

-- 3. Billing inquiries table
ALTER TABLE billing_inquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to billing_inquiries" ON billing_inquiries;
CREATE POLICY "Allow all access to billing_inquiries" ON billing_inquiries FOR ALL USING (true);

-- 4. Marketing campaigns table
ALTER TABLE marketing_campaigns ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to marketing_campaigns" ON marketing_campaigns;
CREATE POLICY "Allow all access to marketing_campaigns" ON marketing_campaigns FOR ALL USING (true);

-- 5. Patient check-ins table (if not already done)
ALTER TABLE patient_check_ins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to patient_check_ins" ON patient_check_ins;
CREATE POLICY "Allow all access to patient_check_ins" ON patient_check_ins FOR ALL USING (true);

-- 6. Activity logs table (if not already done)
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to activity_logs" ON activity_logs;
CREATE POLICY "Allow all access to activity_logs" ON activity_logs FOR ALL USING (true);

-- 7. Leads table (if not already done)
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to leads" ON leads;
CREATE POLICY "Allow all access to leads" ON leads FOR ALL USING (true);

-- 8. Verify the policies are working
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('appointments', 'notes', 'billing_inquiries', 'marketing_campaigns', 'patient_check_ins', 'activity_logs', 'leads')
ORDER BY tablename, policyname;

-- 9. Test query to verify access
SELECT 'Testing appointments access' as test, COUNT(*) as count FROM appointments WHERE balance_due > 0
UNION ALL
SELECT 'Testing notes access', COUNT(*) FROM notes WHERE category = 'task'
UNION ALL  
SELECT 'Testing billing access', COUNT(*) FROM billing_inquiries
UNION ALL
SELECT 'Testing marketing access', COUNT(*) FROM marketing_campaigns;