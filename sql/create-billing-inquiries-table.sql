-- Create billing_inquiries table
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
    resolution_note TEXT
);

-- Create indexes for better performance
CREATE INDEX idx_billing_inquiries_patient_id ON billing_inquiries(patient_id);
CREATE INDEX idx_billing_inquiries_status ON billing_inquiries(status);
CREATE INDEX idx_billing_inquiries_created_at ON billing_inquiries(created_at DESC);

-- Add RLS policies
ALTER TABLE billing_inquiries ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to view billing inquiries
CREATE POLICY "Staff can view all billing inquiries" ON billing_inquiries
    FOR SELECT
    USING (true);

-- Allow all authenticated users to create billing inquiries
CREATE POLICY "Staff can create billing inquiries" ON billing_inquiries
    FOR INSERT
    WITH CHECK (true);

-- Allow all authenticated users to update billing inquiries
CREATE POLICY "Staff can update billing inquiries" ON billing_inquiries
    FOR UPDATE
    USING (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_billing_inquiries_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_billing_inquiries_timestamp
    BEFORE UPDATE ON billing_inquiries
    FOR EACH ROW
    EXECUTE FUNCTION update_billing_inquiries_updated_at();

-- Grant permissions
GRANT ALL ON billing_inquiries TO authenticated;
GRANT ALL ON billing_inquiries TO anon;