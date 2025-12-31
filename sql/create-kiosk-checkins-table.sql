-- Create separate table for kiosk check-ins
-- This allows review before pushing to main patient_check_ins table

CREATE TABLE IF NOT EXISTS kiosk_checkins (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    patient_name TEXT,
    phone TEXT NOT NULL,
    first_visit TEXT,
    reason TEXT,
    sub_reason TEXT,
    date_in TEXT NOT NULL,
    time_in TEXT NOT NULL,
    check_in_time TEXT,
    source TEXT DEFAULT 'Kiosk',
    location TEXT NOT NULL,
    status TEXT DEFAULT 'pending_review',
    pushed_to_front_desk BOOLEAN DEFAULT FALSE,
    pushed_at TIMESTAMP WITH TIME ZONE,
    pushed_by TEXT,
    master_patient_id UUID,
    is_new_patient BOOLEAN,
    comment TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_location CHECK (location IN ('Birmingham', 'Berkley', 'UWM'))
);

-- Create indexes for performance
CREATE INDEX idx_kiosk_checkins_date ON kiosk_checkins(date_in);
CREATE INDEX idx_kiosk_checkins_location ON kiosk_checkins(location);
CREATE INDEX idx_kiosk_checkins_status ON kiosk_checkins(status);
CREATE INDEX idx_kiosk_checkins_pushed ON kiosk_checkins(pushed_to_front_desk);

-- Enable Row Level Security
ALTER TABLE kiosk_checkins ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (kiosks can insert, staff can read/update)
CREATE POLICY "Kiosks can insert check-ins" ON kiosk_checkins
    FOR INSERT TO anon, authenticated
    WITH CHECK (true);

CREATE POLICY "Staff can view all check-ins" ON kiosk_checkins
    FOR SELECT TO anon, authenticated
    USING (true);

CREATE POLICY "Staff can update check-ins" ON kiosk_checkins
    FOR UPDATE TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- Create function to push kiosk check-in to main table
CREATE OR REPLACE FUNCTION push_kiosk_to_front_desk(kiosk_id TEXT, pushed_by_user TEXT DEFAULT 'System')
RETURNS BOOLEAN AS $$
DECLARE
    kiosk_record RECORD;
    new_id TEXT;
BEGIN
    -- Get the kiosk check-in record
    SELECT * INTO kiosk_record FROM kiosk_checkins WHERE id = kiosk_id;
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Generate new ID for patient_check_ins if needed
    new_id := COALESCE(kiosk_record.id, 'pushed_' || gen_random_uuid()::TEXT);
    
    -- Insert into patient_check_ins
    INSERT INTO patient_check_ins (
        id,
        patient_name,
        phone,
        first_visit,
        reason,
        sub_reason,
        date_in,
        check_in_time,
        source,
        location,
        status,
        master_patient_id,
        is_new_patient,
        comment,
        created_at
    ) VALUES (
        new_id,
        kiosk_record.patient_name,
        kiosk_record.phone,
        kiosk_record.first_visit,
        kiosk_record.reason,
        kiosk_record.sub_reason,
        kiosk_record.date_in,
        kiosk_record.check_in_time,
        'Kiosk',
        kiosk_record.location,
        'waiting',
        kiosk_record.master_patient_id,
        kiosk_record.is_new_patient,
        COALESCE(kiosk_record.comment, '') || ' [Pushed from kiosk]',
        kiosk_record.created_at
    );
    
    -- Update kiosk record as pushed
    UPDATE kiosk_checkins 
    SET 
        pushed_to_front_desk = TRUE,
        pushed_at = NOW(),
        pushed_by = pushed_by_user,
        status = 'pushed'
    WHERE id = kiosk_id;
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

-- Create view for unpushed kiosk check-ins
CREATE OR REPLACE VIEW pending_kiosk_checkins AS
SELECT 
    k.*,
    CASE 
        WHEN k.master_patient_id IS NOT NULL THEN 'Linked'
        ELSE 'Not Linked'
    END as patient_status
FROM kiosk_checkins k
WHERE k.pushed_to_front_desk = FALSE
AND k.date_in = CURRENT_DATE::TEXT
ORDER BY k.created_at DESC;