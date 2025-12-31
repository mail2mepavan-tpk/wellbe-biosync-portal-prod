-- Fix permissions for Recent Client Activity viewer
-- Run this in Supabase SQL Editor to allow the activity viewer to read from all necessary tables

-- 1. Patient Forms - Allow reading
CREATE POLICY "Allow anon to read patient_forms" ON patient_forms
FOR SELECT TO anon USING (true);

-- 2. Notes table (create if doesn't exist, then add policy)
CREATE TABLE IF NOT EXISTS notes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID,
    content TEXT,
    created_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE POLICY "Allow anon to read notes" ON notes
FOR SELECT TO anon USING (true);

-- 3. Master Patient Labs - Allow reading
CREATE POLICY "Allow anon to read master_patient_labs" ON master_patient_labs
FOR SELECT TO anon USING (true);

-- 4. Billing Inquiry Attachments - Allow reading
CREATE POLICY "Allow anon to read billing_inquiry_attachments" ON billing_inquiry_attachments
FOR SELECT TO anon USING (true);

-- 5. For billing_inquiries and master_patients, check if policies already exist
-- If you get errors that policies already exist, you can skip these
DO $$ 
BEGIN
    -- Try to create policy for billing_inquiries if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'billing_inquiries' 
        AND policyname = 'Allow anon to select billing_inquiries'
    ) THEN
        CREATE POLICY "Allow anon to select billing_inquiries" ON billing_inquiries
        FOR SELECT TO anon USING (true);
    END IF;
    
    -- Try to create policy for master_patients if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'master_patients' 
        AND policyname = 'Allow anon to select master_patients'
    ) THEN
        CREATE POLICY "Allow anon to select master_patients" ON master_patients
        FOR SELECT TO anon USING (true);
    END IF;
END $$;

-- Grant necessary permissions
GRANT SELECT ON patient_forms TO anon;
GRANT SELECT ON notes TO anon;
GRANT SELECT ON master_patient_labs TO anon;
GRANT SELECT ON billing_inquiry_attachments TO anon;
GRANT SELECT ON billing_inquiries TO anon;
GRANT SELECT ON master_patients TO anon;

-- Verify the policies were created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE tablename IN (
    'patient_forms', 
    'notes', 
    'master_patient_labs', 
    'billing_inquiry_attachments',
    'billing_inquiries',
    'master_patients'
)
ORDER BY tablename;