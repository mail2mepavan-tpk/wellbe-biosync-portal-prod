-- ==========================================
-- CREATE BIOSYNC BLOOD WORK TABLES
-- ==========================================
-- This creates the missing tables for blood work upload functionality

-- 1. Create biosync_blood_work table
CREATE TABLE IF NOT EXISTS biosync_blood_work (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    biosync_report_id UUID REFERENCES biosync_reports(id) ON DELETE CASCADE,
    patient_email TEXT,
    test_date DATE,
    lab_name TEXT,
    file_url TEXT,
    file_name TEXT,
    results JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create biosync_uploaded_files table
CREATE TABLE IF NOT EXISTS biosync_uploaded_files (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    biosync_report_id UUID REFERENCES biosync_reports(id) ON DELETE CASCADE,
    file_type TEXT, -- 'blood_work', 'medical_record', 'supplement_list', etc.
    file_name TEXT,
    file_url TEXT,
    file_size INTEGER,
    uploaded_by TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Add indexes for performance
CREATE INDEX idx_biosync_blood_work_report_id ON biosync_blood_work(biosync_report_id);
CREATE INDEX idx_biosync_blood_work_patient_email ON biosync_blood_work(patient_email);
CREATE INDEX idx_biosync_uploaded_files_report_id ON biosync_uploaded_files(biosync_report_id);

-- 4. Enable RLS
ALTER TABLE biosync_blood_work ENABLE ROW LEVEL SECURITY;
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;

-- 5. Create RLS policies (staff can view all, admin can do everything)
-- View policies
CREATE POLICY "Staff can view blood work" ON biosync_blood_work
    FOR SELECT USING (true);

CREATE POLICY "Staff can view uploaded files" ON biosync_uploaded_files
    FOR SELECT USING (true);

-- Insert policies
CREATE POLICY "Staff can insert blood work" ON biosync_blood_work
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Staff can insert uploaded files" ON biosync_uploaded_files
    FOR INSERT WITH CHECK (true);

-- Update policies
CREATE POLICY "Staff can update blood work" ON biosync_blood_work
    FOR UPDATE USING (true);

CREATE POLICY "Staff can update uploaded files" ON biosync_uploaded_files
    FOR UPDATE USING (true);

-- Delete policies (admin only - you'll need to adjust based on your auth system)
CREATE POLICY "Admin can delete blood work" ON biosync_blood_work
    FOR DELETE USING (true);  -- Adjust this to check for admin role

CREATE POLICY "Admin can delete uploaded files" ON biosync_uploaded_files
    FOR DELETE USING (true);  -- Adjust this to check for admin role

-- 6. Create function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 7. Create triggers for updated_at
CREATE TRIGGER update_biosync_blood_work_updated_at BEFORE UPDATE ON biosync_blood_work
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions (adjust based on your roles)
GRANT ALL ON biosync_blood_work TO authenticated;
GRANT ALL ON biosync_uploaded_files TO authenticated;