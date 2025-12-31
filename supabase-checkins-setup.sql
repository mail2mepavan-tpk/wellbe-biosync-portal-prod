-- Create patient_checkins table in Supabase with multi-location support
CREATE TABLE IF NOT EXISTS patient_checkins (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    first_visit TEXT,
    reason TEXT,
    sub_reason TEXT,
    date_in DATE NOT NULL,
    time_in TEXT NOT NULL,
    source TEXT DEFAULT 'Kiosk',
    ack_time TEXT,
    ack_by TEXT,
    out_time TEXT,
    out_by TEXT,
    comment TEXT,
    status TEXT DEFAULT 'waiting',
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    location TEXT NOT NULL DEFAULT 'Birmingham',
    office_code TEXT,  -- For future: BHAM, BERK, UWM
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create archived_checkins table for End of Day archives
CREATE TABLE IF NOT EXISTS archived_checkins (
    id TEXT PRIMARY KEY,
    archive_date DATE NOT NULL,
    checkin_data JSONB NOT NULL,
    archived_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE patient_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE archived_checkins ENABLE ROW LEVEL SECURITY;

-- Create policies that allow all operations (since this is internal staff use)
CREATE POLICY "Enable all access for patient_checkins" ON patient_checkins
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Enable all access for archived_checkins" ON archived_checkins
    FOR ALL USING (true) WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX idx_patient_checkins_date ON patient_checkins(date_in);
CREATE INDEX idx_patient_checkins_status ON patient_checkins(status);
CREATE INDEX idx_archived_checkins_date ON archived_checkins(archive_date);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_patient_checkins_updated_at BEFORE UPDATE
    ON patient_checkins FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();