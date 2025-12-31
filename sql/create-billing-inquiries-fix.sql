-- Create billing_inquiries table if it doesn't exist
CREATE TABLE IF NOT EXISTS billing_inquiries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id) ON DELETE CASCADE,
    note TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'pending')),
    created_by VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_by VARCHAR(255),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_notes TEXT
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_billing_inquiries_patient_id ON billing_inquiries(patient_id);
CREATE INDEX IF NOT EXISTS idx_billing_inquiries_status ON billing_inquiries(status);
CREATE INDEX IF NOT EXISTS idx_billing_inquiries_created_at ON billing_inquiries(created_at DESC);

-- Set up Row Level Security (RLS)
ALTER TABLE billing_inquiries ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Enable read for all authenticated users" ON billing_inquiries;
DROP POLICY IF EXISTS "Enable insert for all authenticated users" ON billing_inquiries;
DROP POLICY IF EXISTS "Enable update for all authenticated users" ON billing_inquiries;

-- Since Be Well uses localStorage auth, we need to allow anonymous access
-- In production, you might want to use proper authentication
DROP POLICY IF EXISTS "Enable read for anonymous users" ON billing_inquiries;
DROP POLICY IF EXISTS "Enable insert for anonymous users" ON billing_inquiries;
DROP POLICY IF EXISTS "Enable update for anonymous users" ON billing_inquiries;

-- Create policies for anonymous access (since Be Well uses localStorage)
CREATE POLICY "Enable read for anonymous users" ON billing_inquiries
    FOR SELECT TO anon
    USING (true);

CREATE POLICY "Enable insert for anonymous users" ON billing_inquiries
    FOR INSERT TO anon
    WITH CHECK (true);

CREATE POLICY "Enable update for anonymous users" ON billing_inquiries
    FOR UPDATE TO anon
    USING (true)
    WITH CHECK (true);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to call the function
DROP TRIGGER IF EXISTS update_billing_inquiries_updated_at ON billing_inquiries;
CREATE TRIGGER update_billing_inquiries_updated_at 
    BEFORE UPDATE ON billing_inquiries 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions to anonymous users
GRANT ALL ON billing_inquiries TO anon;
GRANT USAGE ON SEQUENCE billing_inquiries_id_seq TO anon;

-- Also ensure master_patients table allows anonymous reads
GRANT SELECT ON master_patients TO anon;